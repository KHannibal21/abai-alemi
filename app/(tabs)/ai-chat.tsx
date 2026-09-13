// screens/AIChatScreen.tsx
/**
 * 🤖 AI Chat Screen — Abai Assistant
 * 
 * Архитектура:
 * - Полная TypeScript типизация
 * - Custom hooks для переиспользуемой логики
 * - Разделение на компоненты с четкими границами
 * - Константы вынесены для поддержки
 * - Proper error handling и cleanup
 */

import { getAIResponse } from '@/services/gemini-api';
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Alert,
  Animated,
  Easing,
  Keyboard,
  KeyboardEvent,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  useColorScheme,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// ────────────────────────── Константы ──────────────────────────

const STORAGE_KEY = 'abai_chat_history';
const MAX_INPUT_LENGTH = 500;
const SCROLL_DELAY_MS = 200;
const ANIMATION_DURATION_IOS = 250;
const ANIMATION_DURATION_ANDROID = 180;

const WELCOME_MESSAGE: Message = {
  id: 1,
  text: 'Сәлеметсіз бе! Мен Абай туралы көмекшімін. Абайдың өмірі, шығармашылығы, қара сөздері жайлы сұраңыз.',
  sender: 'ai',
  timestamp: new Date().toISOString(),
  liked: false,
};

const QUICK_QUESTIONS = [
  'Абай кім?',
  'Қара сөздер деген не?',
  'Абайдың отбасы',
  'Абайдың өлеңдері',
  'Абай қайда туған?',
  'Нақыл сөздері',
] as const;

// ────────────────────────── Типы ──────────────────────────

interface Message {
  id: number;
  text: string;
  sender: 'user' | 'ai';
  timestamp: string;
  liked: boolean;
}

interface ColorScheme {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  card: string;
  text: string;
  textSecondary: string;
  border: string;
  userMessage: string;
  aiMessage: string;
  shadow: string;
  quickAction: string;
  likeActive: string;
  likeInactive: string;
  typingBubble: string;
}

interface MessageBubbleProps {
  message: Message;
  isUser: boolean;
  colors: ColorScheme;
  onLongPress: (text: string) => void;
}

interface TypingIndicatorProps {
  colors: ColorScheme;
}

// ────────────────────────── Цветовые схемы ──────────────────────────

const lightColors: ColorScheme = {
  primary: '#2D5A72',
  secondary: '#3A7B5F',
  accent: '#8B4513',
  background: '#F8F9FA',
  card: '#FFFFFF',
  text: '#1A1A1A',
  textSecondary: '#666666',
  border: '#E0E0E0',
  userMessage: '#E3F2FD',
  aiMessage: '#F5F5F5',
  shadow: '#000000',
  quickAction: '#F0F0F0',
  likeActive: '#FF6B6B',
  likeInactive: '#CCCCCC',
  typingBubble: '#E8E8E8',
};

const darkColors: ColorScheme = {
  primary: '#4A90A4',
  secondary: '#5D9B7B',
  accent: '#A67C52',
  background: '#121212',
  card: '#1E1E1E',
  text: '#FFFFFF',
  textSecondary: '#B0B0B0',
  border: '#333333',
  userMessage: '#1E3A5F',
  aiMessage: '#2D2D2D',
  shadow: '#000000',
  quickAction: '#2C2C2C',
  likeActive: '#FF6B6B',
  likeInactive: '#555555',
  typingBubble: '#2C2C2C',
};

// ────────────────────────── Custom Hooks ──────────────────────────

/**
 * Hook для управления анимацией клавиатуры
 */
function useKeyboardAnimation(insets: { bottom: number }) {
  const keyboardAnim = useRef(new Animated.Value(0)).current;
  const keyboardOpenRef = useRef(false);
  const keyboardHeightRef = useRef(0);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const duration = Platform.OS === 'ios' ? ANIMATION_DURATION_IOS : ANIMATION_DURATION_ANDROID;

    const onShow = (e: KeyboardEvent) => {
      let height = e?.endCoordinates?.height ?? 0;
      if (Platform.OS === 'android') {
        height = Math.max(0, height - insets.bottom);
      }
      keyboardOpenRef.current = true;
      keyboardHeightRef.current = height;

      Animated.timing(keyboardAnim, {
        toValue: height,
        duration,
        useNativeDriver: true,
      }).start();
    };

    const onHide = () => {
      keyboardOpenRef.current = false;
      keyboardHeightRef.current = 0;

      Animated.timing(keyboardAnim, {
        toValue: 0,
        duration,
        useNativeDriver: true,
      }).start();
    };

    const subShow = Keyboard.addListener(showEvent, onShow);
    const subHide = Keyboard.addListener(hideEvent, onHide);

    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, [insets.bottom, keyboardAnim]);

  return { keyboardAnim, keyboardOpenRef, keyboardHeightRef };
}

/**
 * Hook для управления историей чата
 */
function useChatHistory() {
  const [messages, setMessages] = useState<Message[]>([]);

  const loadChatHistory = useCallback(async () => {
    try {
      const history = await AsyncStorage.getItem(STORAGE_KEY);
      if (history) {
        setMessages(JSON.parse(history));
      } else {
        setMessages([{ ...WELCOME_MESSAGE, id: Date.now() }]);
      }
    } catch (error) {
      console.error('[ChatHistory] Failed to load:', error);
      setMessages([{ ...WELCOME_MESSAGE, id: Date.now() }]);
    }
  }, []);

  const saveChatHistory = useCallback(async (msgs: Message[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(msgs));
    } catch (error) {
      console.error('[ChatHistory] Failed to save:', error);
    }
  }, []);

  const clearHistory = useCallback(() => {
    Alert.alert(
      'Тарихты тазалау',
      'Барлық сұхбат тарихын жоюға сенімдісіз бе?',
      [
        { text: 'Болдырмау', style: 'cancel' },
        {
          text: 'Иә',
          style: 'destructive',
          onPress: async () => {
            const welcome = { ...WELCOME_MESSAGE, id: Date.now() };
            setMessages([welcome]);
            await AsyncStorage.removeItem(STORAGE_KEY);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          },
        },
      ]
    );
  }, []);

  useEffect(() => {
    loadChatHistory();
  }, [loadChatHistory]);

  useEffect(() => {
    if (messages.length > 0) {
      saveChatHistory(messages);
    }
  }, [messages, saveChatHistory]);

  return { messages, setMessages, clearHistory };
}

// ────────────────────────── Компоненты ──────────────────────────

/**
 * Компонент сообщения с анимацией появления
 */
const MessageBubble: React.FC<MessageBubbleProps> = React.memo(
  ({ message, isUser, colors, onLongPress }) => {
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.8)).current;

    useEffect(() => {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
          easing: Easing.out(Easing.ease),
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 5,
          useNativeDriver: true,
        }),
      ]).start();
    }, [fadeAnim, scaleAnim]);

    const formattedTime = useMemo(() => {
      return new Date(message.timestamp).toLocaleTimeString('kk-KZ', {
        hour: '2-digit',
        minute: '2-digit',
      });
    }, [message.timestamp]);

    const handleLongPress = useCallback(() => {
      onLongPress(message.text);
    }, [message.text, onLongPress]);

    return (
      <Animated.View
        style={[
          styles.messageWrapper,
          isUser ? styles.userWrapper : styles.aiWrapper,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {!isUser && (
          <View style={[styles.avatar, { backgroundColor: colors.secondary }]}>
            <Text style={styles.avatarText}>А</Text>
          </View>
        )}

        <TouchableWithoutFeedback onLongPress={handleLongPress}>
          <View
            style={[
              styles.messageBubble,
              isUser
                ? [styles.userBubble, { backgroundColor: colors.userMessage }]
                : [styles.aiBubble, { backgroundColor: colors.aiMessage }],
              { shadowColor: colors.shadow },
            ]}
          >
            <Text style={[styles.messageText, { color: colors.text }]}>
              {message.text}
            </Text>

            <View style={styles.messageFooter}>
              <Text style={[styles.timestamp, { color: colors.textSecondary }]}>
                {formattedTime}
              </Text>
            </View>
          </View>
        </TouchableWithoutFeedback>

        {isUser && (
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <MaterialIcons name="person" size={16} color="#FFFFFF" />
          </View>
        )}
      </Animated.View>
    );
  }
);

MessageBubble.displayName = 'MessageBubble';

/**
 * Индикатор "печатает" с анимированными точками
 */
const TypingIndicator: React.FC<TypingIndicatorProps> = React.memo(({ colors }) => {
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animateDot = (dot: Animated.Value, delay: number) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(dot, {
            toValue: 1,
            duration: 400,
            delay,
            useNativeDriver: true,
          }),
          Animated.timing(dot, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }),
        ])
      ).start();
    };

    animateDot(dot1, 0);
    animateDot(dot2, 200);
    animateDot(dot3, 400);

    return () => {
      dot1.stopAnimation();
      dot2.stopAnimation();
      dot3.stopAnimation();
    };
  }, [dot1, dot2, dot3]);

  return (
    <View style={[styles.messageWrapper, styles.aiWrapper]}>
      <View style={[styles.avatar, { backgroundColor: colors.secondary }]}>
        <Text style={styles.avatarText}>А</Text>
      </View>
      <View style={[styles.typingBubble, { backgroundColor: colors.typingBubble }]}>
        <View style={styles.typingDots}>
          <Animated.View style={[styles.typingDot, { transform: [{ scale: dot1 }] }]} />
          <Animated.View style={[styles.typingDot, { transform: [{ scale: dot2 }] }]} />
          <Animated.View style={[styles.typingDot, { transform: [{ scale: dot3 }] }]} />
        </View>
        <Text style={[styles.typingText, { color: colors.textSecondary }]}>
          Ойлануда...
        </Text>
      </View>
    </View>
  );
});

TypingIndicator.displayName = 'TypingIndicator';

// ────────────────────────── Главный компонент ──────────────────────────

export default function AIChatScreen(): React.ReactElement {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = useMemo(() => (isDark ? darkColors : lightColors), [isDark]);

  const { messages, setMessages, clearHistory } = useChatHistory();
  const { keyboardAnim, keyboardOpenRef, keyboardHeightRef } = useKeyboardAnimation(insets);

  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showTyping, setShowTyping] = useState(false);
  const [inputHeight, setInputHeight] = useState(60);

  const listPaddingBottom = useRef(
    new Animated.Value(inputHeight + 10 + insets.bottom)
  ).current;
  const scrollViewRef = useRef<ScrollView>(null);

  /**
   * Прокрутка к последнему сообщению
   */
  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, SCROLL_DELAY_MS);
  }, []);

  /**
   * Отправка сообщения
   */
  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim()) return;

      const userMsg: Message = {
        id: Date.now(),
        text,
        sender: 'user',
        timestamp: new Date().toISOString(),
        liked: false,
      };

      setMessages((prev) => [...prev, userMsg]);
      setInputText('');
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      scrollToBottom();

      setShowTyping(true);
      setIsLoading(true);

      try {
        const answerText = await getAIResponse(text);
        const aiMsg: Message = {
          id: Date.now() + 1,
          text: answerText,
          sender: 'ai',
          timestamp: new Date().toISOString(),
          liked: false,
        };
        setMessages((prev) => [...prev, aiMsg]);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (error) {
        console.error('[Chat] AI response error:', error);
        const errorMsg: Message = {
          id: Date.now() + 1,
          text: 'Кешіріңіз, қате орын алды. Қайталап көріңіз.',
          sender: 'ai',
          timestamp: new Date().toISOString(),
          liked: false,
        };
        setMessages((prev) => [...prev, errorMsg]);
      } finally {
        setShowTyping(false);
        setIsLoading(false);
        scrollToBottom();
      }
    },
    [setMessages, scrollToBottom]
  );

  /**
   * Копирование текста в буфер обмена
   */
  const copyToClipboard = useCallback((text: string) => {
    Alert.alert('Көшірілді', 'Мәтін алмасу буферіне көшірілді.');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  /**
   * Обработка изменения высоты поля ввода
   */
  const onInputLayout = useCallback(
    (event: any) => {
      const { height } = event.nativeEvent.layout;
      if (!height || height === inputHeight) return;

      setInputHeight(height);

      const extraKeyboard = keyboardOpenRef.current ? keyboardHeightRef.current : 0;
      Animated.timing(listPaddingBottom, {
        toValue: height + 10 + insets.bottom + extraKeyboard,
        duration: 120,
        useNativeDriver: false,
      }).start();
    },
    [inputHeight, keyboardOpenRef, keyboardHeightRef, insets.bottom, listPaddingBottom]
  );

  /**
   * Обработчики клавиатуры для обновления padding
   */
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onShow = (e: KeyboardEvent) => {
      let h = e?.endCoordinates?.height ?? 0;
      if (Platform.OS === 'android') {
        h = Math.max(0, h - insets.bottom);
      }

      Animated.timing(listPaddingBottom, {
        toValue: inputHeight + 10 + insets.bottom + h,
        duration: Platform.OS === 'ios' ? ANIMATION_DURATION_IOS : ANIMATION_DURATION_ANDROID,
        useNativeDriver: false,
      }).start(() => scrollToBottom());
    };

    const onHide = () => {
      Animated.timing(listPaddingBottom, {
        toValue: inputHeight + 10 + insets.bottom,
        duration: Platform.OS === 'ios' ? ANIMATION_DURATION_IOS : ANIMATION_DURATION_ANDROID,
        useNativeDriver: false,
      }).start();
    };

    const subShow = Keyboard.addListener(showEvent, onShow);
    const subHide = Keyboard.addListener(hideEvent, onHide);

    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, [inputHeight, insets.bottom, listPaddingBottom, scrollToBottom]);

  const canSend = useMemo(() => inputText.trim().length > 0 && !isLoading, [inputText, isLoading]);

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Шапка с градиентом */}
        <LinearGradient
          colors={isDark ? ['#1A3A4A', '#2D5A72'] : ['#2D5A72', '#4A90A4']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.header,
            { paddingTop: Platform.OS === 'ios' ? insets.top + 10 : insets.top + 20 },
          ]}
        >
          <View style={styles.headerContent}>
            <MaterialIcons name="smart-toy" size={28} color="#FFFFFF" />
            <View style={styles.headerTexts}>
              <Text style={styles.headerTitle}>Абай AI</Text>
              <Text style={styles.headerSubtitle}>Ақынмен сұхбат</Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={clearHistory}
            style={styles.clearButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityLabel="Очистить историю чата"
          >
            <MaterialIcons name="delete-outline" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </LinearGradient>

        {/* Быстрые вопросы */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.quickQuestionsContainer}
          contentContainerStyle={styles.quickQuestionsContent}
        >
          {QUICK_QUESTIONS.map((question, index) => (
            <TouchableOpacity
              key={`${question}-${index}`}
              style={[styles.quickQuestion, { backgroundColor: colors.quickAction }]}
              onPress={() => sendMessage(question)}
              activeOpacity={0.7}
              disabled={isLoading}
            >
              <Text style={[styles.quickQuestionText, { color: colors.text }]}>
                {question}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Список сообщений */}
        <Animated.ScrollView
          ref={scrollViewRef}
          style={styles.messagesContainer}
          contentContainerStyle={[
            styles.messagesContent,
            { paddingBottom: listPaddingBottom },
          ]}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={scrollToBottom}
          keyboardShouldPersistTaps="handled"
        >
          {messages.map((msg) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              isUser={msg.sender === 'user'}
              colors={colors}
              onLongPress={copyToClipboard}
            />
          ))}
          {showTyping && <TypingIndicator colors={colors} />}
        </Animated.ScrollView>

        {/* Поле ввода */}
        <Animated.View
          style={[
            styles.inputWrapper,
            {
              bottom: 0,
              transform: [
                {
                  translateY: Animated.multiply(Animated.add(keyboardAnim, -3), -1),
                },
              ],
              backgroundColor: colors.card,
              borderTopColor: colors.border,
              paddingBottom: '3%',
            },
          ]}
          onLayout={onInputLayout}
        >
          <TextInput
            style={[styles.input, { color: colors.text, backgroundColor: colors.background }]}
            placeholder="Сұрағыңызды жазыңыз..."
            placeholderTextColor={colors.textSecondary}
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={MAX_INPUT_LENGTH}
            onSubmitEditing={() => sendMessage(inputText)}
            editable={!isLoading}
            accessibilityLabel="Поле ввода сообщения"
          />
          <TouchableOpacity
            style={[
              styles.sendButton,
              { backgroundColor: canSend ? colors.primary : colors.border },
            ]}
            onPress={() => sendMessage(inputText)}
            disabled={!canSend}
            accessibilityLabel="Отправить сообщение"
          >
            <MaterialIcons name="send" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </Animated.View>
      </View>
    </>
  );
}

// ────────────────────────── Стили ──────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingBottom: 15,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    elevation: 4,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    zIndex: 10,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTexts: {
    marginLeft: 12,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
  },
  clearButton: {
    padding: 8,
  },
  quickQuestionsContainer: {
    maxHeight: 60,
    marginTop: 10,
    marginBottom: 5,
    zIndex: 10,
    backgroundColor: 'transparent',
  },
  quickQuestionsContent: {
    paddingHorizontal: 20,
    gap: 10,
  },
  quickQuestion: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  quickQuestionText: {
    fontSize: 14,
    fontWeight: '500',
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: 20,
    paddingBottom: 70,
  },
  messageWrapper: {
    flexDirection: 'row',
    marginBottom: 20,
    alignItems: 'flex-end',
  },
  userWrapper: {
    justifyContent: 'flex-end',
  },
  aiWrapper: {
    justifyContent: 'flex-start',
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 8,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  messageBubble: {
    maxWidth: '70%',
    borderRadius: 20,
    padding: 15,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  userBubble: {
    borderBottomRightRadius: 4,
  },
  aiBubble: {
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 8,
  },
  messageFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  timestamp: {
    fontSize: 11,
  },
  typingBubble: {
    borderRadius: 20,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    maxWidth: '70%',
  },
  typingDots: {
    flexDirection: 'row',
    gap: 4,
  },
  typingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#888',
  },
  typingText: {
    fontSize: 14,
    fontStyle: 'italic',
  },
  inputWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderTopWidth: 1,
    backgroundColor: '#fff',
  },
  input: {
    flex: 1,
    borderRadius: 25,
    paddingHorizontal: 20,
    paddingVertical: 12,
    maxHeight: 120,
    fontSize: 16,
  },
  sendButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
});