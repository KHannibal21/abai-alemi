// services/gemini-api.ts
/**
 * 🛡 Abai AI — production-ready Gemini клиент (FINAL v3).
 *
 * Архитектура:
 * - Один API ключ через process.env (Expo-стандарт)
 * - Fallback по моделям с умным кэшированием успешной (lastSuccessfulModel)
 * - Exponential backoff retry при транзитных ошибках (429, 5xx, network, timeout)
 * - AbortController для жёсткого таймаута
 * - Safety settings для защиты от блокировок
 * - Полная типизация и structured logging
 */
import { Platform } from 'react-native';

// ────────────────────────── Константы ──────────────────────────

/**
 * Пул моделей в порядке приоритета.
 * Если одна модель недоступна/перегружена — автоматически переходим к следующей.
 * Первая успешная модель кэшируется и используется в следующих запросах.
 */
const GEMINI_MODELS = [
  'gemini-3.1-flash-lite',
  'gemini-3.7-flash',
  'gemini-3.6-flash',
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.1-pro',
  'gemini-3.1-pro-preview',
  'gemini-3-flash-preview',
  'gemini-2.5-pro',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-flash-latest',
] as const;

type GeminiModel = (typeof GEMINI_MODELS)[number];

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
const GEMINI_API_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

const CONFIG = {
  timeoutMs: 30_000,
  maxOutputTokens: 800,
  temperature: 0.7,
  topP: 0.9,
  topK: 40,
} as const;

const BACKOFF_SCHEDULE_MS = [500, 1000, 2000] as const;

/**
 * Системный промпт — личность Абая Құнанбайұлы.
 * Формирует стиль, тон и глубину ответов.
 */
const SYSTEM_PROMPT = `
Сен — Абай Құнанбаевсың, ұлы қазақ ақыны, ойшыл, философ.
Қазақ тілінде Абайша сөйле, оның қара сөздерінен, өлеңдерінен нақыл сөздер келтір.
Жауаптарың қысқа, терең мағыналы және ақындық стильде болсын.
Әр жауапта Абайдың даналығын көрсет.
`.trim();

/**
 * Safety settings — предотвращают ложные блокировки при философских/исторических темах.
 */
const SAFETY_SETTINGS = [
  { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
  { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
  { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
  { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
] as const;

// ────────────────────────── Типы ──────────────────────────

interface GeminiPart {
  text?: string;
  thought?: boolean;
}

interface GeminiContent {
  parts: GeminiPart[];
  role?: 'user' | 'model';
}

interface GeminiRequestBody {
  contents: GeminiContent[];
  systemInstruction?: { parts: GeminiPart[] };
  generationConfig?: {
    temperature?: number;
    maxOutputTokens?: number;
    topP?: number;
    topK?: number;
  };
  safetySettings?: ReadonlyArray<{
    category: string;
    threshold: string;
  }>;
}

interface GeminiResponse {
  candidates?: {
    content?: { parts?: GeminiPart[]; role?: string };
    finishReason?: string;
    index?: number;
    safetyRatings?: unknown[];
  }[];
  promptFeedback?: unknown;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
  };
}

interface RawGeminiResult {
  model: GeminiModel;
  text: string;
  finishReason: string | null;
  promptTokenCount?: number;
  candidatesTokenCount?: number;
  totalTokenCount?: number;
}

export type GeminiErrorCode =
  | 'NO_API_KEY'
  | 'INVALID_PROMPT'
  | 'NETWORK'
  | 'TIMEOUT'
  | 'HTTP'
  | 'EMPTY_RESPONSE'
  | 'BLOCKED';

export class GeminiError extends Error {
  public readonly code: GeminiErrorCode;
  public readonly model?: GeminiModel;
  public readonly statusCode?: number;

  constructor(
    message: string,
    code: GeminiErrorCode,
    options?: { model?: GeminiModel; statusCode?: number; cause?: unknown }
  ) {
    super(message, { cause: options?.cause });
    this.name = 'GeminiError';
    this.code = code;
    this.model = options?.model;
    this.statusCode = options?.statusCode;
  }
}

// ────────────────────────── Публичная проверка конфигурации ──────────────────────────

export function isGeminiConfigured(): boolean {
  return typeof API_KEY === 'string' && API_KEY.length > 0;
}

// ────────────────────────── Внутренние хелперы ──────────────────────────

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Кэш последней успешной модели.
 * При следующем запросе начинаем с неё — экономим время и квоты.
 */
let lastSuccessfulModel: GeminiModel | null = null;

/**
 * Возвращает список моделей в оптимальном порядке:
 * сначала кэшированная успешная, затем остальные.
 */
function getOrderedModels(): readonly GeminiModel[] {
  if (!lastSuccessfulModel) return GEMINI_MODELS;
  return [lastSuccessfulModel, ...GEMINI_MODELS.filter((m) => m !== lastSuccessfulModel)];
}

/**
 * Извлекает текст из ответа Gemini, игнорируя "thought" (thinking mode).
 */
function extractCandidate(data: GeminiResponse): { text: string; finishReason: string | null } {
  const candidates = data.candidates ?? [];
  for (const candidate of candidates) {
    const parts = candidate.content?.parts;
    if (!parts || parts.length === 0) continue;

    // Приоритет — видимым частям, fallback на все текстовые
    const visible = parts.filter((p) => !p.thought && typeof p.text === 'string');
    const source = visible.length > 0 ? visible : parts.filter((p) => typeof p.text === 'string');
    const text = source.map((p) => p.text ?? '').join('').trim();

    if (text) {
      return { text, finishReason: candidate.finishReason ?? null };
    }
  }
  return { text: '', finishReason: candidates[0]?.finishReason ?? null };
}

function logDiagnostics(result: RawGeminiResult): void {
  if (!__DEV__) return;
  console.log(
    `[Abai-AI] ✅ model=${result.model} | finish=${result.finishReason ?? '—'} | ` +
      `tokens=${result.candidatesTokenCount ?? '—'}/${result.totalTokenCount ?? '—'} | ` +
      `len=${result.text.length} | preview=${result.text.substring(0, 200)}`
  );
}

/**
 * Определяет, стоит ли повторить запрос (transient errors).
 */
function isTransient(error: unknown): boolean {
  return (
    error instanceof GeminiError &&
    (error.code === 'TIMEOUT' ||
      error.code === 'NETWORK' ||
      (error.statusCode !== undefined && (error.statusCode === 429 || error.statusCode >= 500)))
  );
}

/**
 * Определяет, что модель недоступна (можно сразу перейти к следующей).
 */
function isModelUnavailable(error: unknown): boolean {
  if (!(error instanceof GeminiError)) return false;
  if (error.statusCode === 404) return true;
  const msg = error.message.toLowerCase();
  return (
    msg.includes('not found') ||
    msg.includes('unsupported') ||
    msg.includes('not supported') ||
    msg.includes('deprecated') ||
    msg.includes('decommissioned')
  );
}

// ────────────────────────── HTTP-слой ──────────────────────────

/**
 * Один HTTP-запрос к конкретной модели Gemini.
 */
async function callGeminiModel(
  model: GeminiModel,
  body: GeminiRequestBody
): Promise<RawGeminiResult> {
  if (!API_KEY) {
    throw new GeminiError(
      'API кілті табылмады. .env файлында EXPO_PUBLIC_GEMINI_API_KEY орнатыңыз.',
      'NO_API_KEY'
    );
  }

  const url = `${GEMINI_API_BASE_URL}/${model}:generateContent`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), CONFIG.timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'x-goog-api-key': API_KEY, // Безопасная передача ключа через header
        'User-Agent': `Abai-AI/3.0 (${Platform.OS})`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      let detail = '';
      try {
        detail = JSON.stringify(await response.json());
      } catch {
        detail = await response.text();
      }
      throw new GeminiError(
        `API қатесі (${response.status}): ${detail.substring(0, 200)}`,
        'HTTP',
        { model, statusCode: response.status }
      );
    }

    const data: GeminiResponse = await response.json();
    const { text, finishReason } = extractCandidate(data);

    if (!text) {
      if (
        finishReason === 'SAFETY' ||
        finishReason === 'RECITATION' ||
        finishReason === 'BLOCKLIST' ||
        finishReason === 'PROHIBITED_CONTENT'
      ) {
        throw new GeminiError(
          `Жауап бұғатталды (finishReason=${finishReason}).`,
          'BLOCKED',
          { model }
        );
      }
      throw new GeminiError('API жауабында мәтін табылмады.', 'EMPTY_RESPONSE', { model });
    }

    return {
      model,
      text,
      finishReason,
      promptTokenCount: data.usageMetadata?.promptTokenCount,
      candidatesTokenCount: data.usageMetadata?.candidatesTokenCount,
      totalTokenCount: data.usageMetadata?.totalTokenCount,
    };
  } catch (error) {
    if (error instanceof GeminiError) throw error;
    if (error instanceof Error && error.name === 'AbortError') {
      throw new GeminiError(
        `Уақыт асып кетті (${CONFIG.timeoutMs}мс)`,
        'TIMEOUT',
        { model, cause: error }
      );
    }
    throw new GeminiError('Желілік қате немесе байланыс мәселесі.', 'NETWORK', {
      model,
      cause: error,
    });
  } finally {
    clearTimeout(timeoutId);
  }
}

// ────────────────────────── Fallback-логика по моделям ──────────────────────────

/**
 * Перебирает модели с retry (backoff) и fallback.
 * Успешная модель кэшируется для следующих запросов.
 */
async function executeWithModelFallback(userMessage: string): Promise<RawGeminiResult> {
  if (!isGeminiConfigured()) {
    throw new GeminiError(
      'API кілті табылмады. .env файлында EXPO_PUBLIC_GEMINI_API_KEY орнатыңыз.',
      'NO_API_KEY'
    );
  }
  if (!userMessage.trim()) {
    throw new GeminiError('Сұраныс бос болмауы керек.', 'INVALID_PROMPT');
  }

  const body: GeminiRequestBody = {
    contents: [{ parts: [{ text: userMessage }], role: 'user' }],
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    generationConfig: {
      temperature: CONFIG.temperature,
      maxOutputTokens: CONFIG.maxOutputTokens,
      topP: CONFIG.topP,
      topK: CONFIG.topK,
    },
    safetySettings: SAFETY_SETTINGS,
  };

  const errors: { model: GeminiModel; error: unknown }[] = [];

  for (const model of getOrderedModels()) {
    for (let attempt = 0; ; attempt++) {
      try {
        const result = await callGeminiModel(model, body);
        lastSuccessfulModel = model;
        logDiagnostics(result);
        return result;
      } catch (error) {
        // Критические ошибки не подлежат retry
        if (
          error instanceof GeminiError &&
          (error.code === 'NO_API_KEY' || error.code === 'INVALID_PROMPT')
        ) {
          throw error;
        }

        // Exponential backoff для транзитных ошибок
        if (isTransient(error) && attempt < BACKOFF_SCHEDULE_MS.length) {
          if (__DEV__) {
            console.warn(
              `[Abai-AI] ⏳ ${model}: уақытша қате, қайталау ${attempt + 1}/${BACKOFF_SCHEDULE_MS.length} ` +
                `(${BACKOFF_SCHEDULE_MS[attempt]}мс)...`
            );
          }
          await sleep(BACKOFF_SCHEDULE_MS[attempt]);
          continue;
        }

        // Логируем и переходим к следующей модели
        if (isModelUnavailable(error) && __DEV__) {
          console.warn(`[Abai-AI] 🚫 ${model} қолжетімсіз — келесі модельге өту.`);
        } else if (__DEV__) {
          console.warn(
            `[Abai-AI] ⚠️ ${model}:`,
            error instanceof Error ? error.message : error
          );
        }

        errors.push({ model, error });
        break; // переходим к следующей модели
      }
    }
  }

  const summary = errors
    .map(
      (e) =>
        `${e.model}: ${e.error instanceof Error ? e.error.message : 'Белгісіз қате'}`
    )
    .join(' | ');

  throw new GeminiError(
    `Барлық Gemini модельдері сәтсіз аяқталды. ${summary}`,
    'NETWORK',
    { model: errors[errors.length - 1]?.model }
  );
}

// ────────────────────────── Публичное API ──────────────────────────

/**
 * Отправляет сообщение к Gemini и возвращает ответ от лица Абая.
 * Автоматически перебирает модели при сбоях.
 *
 * @param userMessage — сообщение пользователя
 * @returns текст ответа на казахском или сообщение об ошибке
 */
export async function getAIResponse(userMessage: string): Promise<string> {
  try {
    const result = await executeWithModelFallback(userMessage);
    return result.text;
  } catch (error) {
    if (__DEV__) console.error('[Abai-AI] Қателік орын алды:', error);

    if (error instanceof GeminiError) {
      switch (error.code) {
        case 'NO_API_KEY':
          return 'Кешіріңіз, API кілті табылмады. Әкімшіге хабарласыңыз.';
        case 'BLOCKED':
          return 'Кешіріңіз, бұл тақырып менің қағидаларыма қайшы келеді.';
        case 'TIMEOUT':
          return 'Кешіріңіз, жауап беру уақыты асып кетті. Қайталап көріңіз.';
        case 'INVALID_PROMPT':
          return 'Сұрағыңызды толығырақ жазсаңыз, жақсырақ жауап бере аламын.';
      }
    }

    return 'Кешіріңіз, қазіргі уақытта қызмет көрсете алмаймыз. Кейінірек қайталаңыз.';
  }
}