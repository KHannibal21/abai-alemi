// screens/QuotesScreen.tsx
/**
 * 📜 QuotesScreen — коллекция цитат Абая с фильтрацией, поиском и избранным
 *
 * Архитектура:
 * - Custom hooks: useQuotesFavorites, useQuotesFilters, useQuoteOfTheDay, useDebouncedValue
 * - Презентационные компоненты с React.memo
 * - Мемоизация вычислений через useMemo
 * - Debounce для поиска (300мс)
 * - Proper separation: data layer → business logic → UI
 * - Accessibility labels для скринридеров
 */

import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useColorScheme,
  useWindowDimensions,
  View,
} from 'react-native';

// ────────────────────────── Константы ──────────────────────────

const STORAGE_KEY_FAVORITES = 'abai_favorites';
const BREAKPOINT_SMALL = 375;
const SEARCH_DEBOUNCE_MS = 300;

type CategoryId =
  | 'all'
  | 'education'
  | 'wisdom'
  | 'life'
  | 'ethics'
  | 'language'
  | 'nation'
  | 'work';

interface Category {
  readonly id: CategoryId;
  readonly name: string;
  readonly icon: string;
}

const CATEGORIES: readonly Category[] = [
  { id: 'all', name: 'Барлығы', icon: '📜' },
  { id: 'education', name: 'Білім', icon: '🎓' },
  { id: 'wisdom', name: 'Даналық', icon: '🧠' },
  { id: 'life', name: 'Өмір', icon: '🌱' },
  { id: 'ethics', name: 'Адамгершілік', icon: '❤️' },
  { id: 'language', name: 'Тіл', icon: '🗣️' },
  { id: 'nation', name: 'Ұлт', icon: '🏛️' },
  { id: 'work', name: 'Еңбек', icon: '⚒️' },
] as const;

interface Quote {
  readonly id: number;
  readonly text: string;
  readonly category: Exclude<CategoryId, 'all'>;
  readonly explanation: string;
}

const QUOTES_DATA: readonly Quote[] = [
  // Білім
  { id: 1, category: 'education', text: 'Оқығанға көңілің толмайды, оқымағанның көңілі қалай толсын?', explanation: 'Білім шексіз, оқыған адам әлі көп нәрсені білмегенін түсінеді.' },
  { id: 2, category: 'education', text: 'Жақсы кітап - жақсы дос.', explanation: 'Кітап адамның ең сенімді досы.' },
  { id: 3, category: 'education', text: 'Ғылымсыз өнер жоқ, өнерсіз ғылым да жоқ.', explanation: 'Ғылым мен өнер бір-бірін толықтырады.' },
  { id: 4, category: 'education', text: 'Білімсіз өмір - күнсіз түн.', explanation: 'Білімсіз өмір қараңғы және мақсатсыз.' },
  // Даналық
  { id: 5, category: 'wisdom', text: 'Адам баласына ең ауыр жаза - надандық.', explanation: 'Надандықтан құтылу - ең үлкен бақыт.' },
  { id: 6, category: 'wisdom', text: 'Ақылдың басты белгісі - өзін-өзі тану.', explanation: 'Өзін білмейтін адам еш нәрсені білмейді.' },
  { id: 7, category: 'wisdom', text: 'Уақыт - ақылдың сынауы.', explanation: 'Уақыт барлық нәрсенің шынайылығын анықтайды.' },
  // Өмір
  { id: 8, category: 'life', text: 'Өнер - бір күннің ісі емес, бір өмірдің ісі.', explanation: 'Өнерге өмір бойы ұмтылу керек.' },
  { id: 9, category: 'life', text: 'Табиғатпен бірге бол, ол сені ешқашан алдамайды.', explanation: 'Табиғат - адамның ең адал серігі.' },
  { id: 10, category: 'life', text: 'Жақсының жақсысы - сабыр.', explanation: 'Сабыр ету - ең үздік қасиет.' },
  { id: 11, category: 'life', text: 'Өмір - сынақ, оны бағалап өт.', explanation: 'Өмірдің әр сәті құнды.' },
  // Адамгершілік
  { id: 12, category: 'ethics', text: 'Адамның адамға жарасатыны, ақылы мен ілімі, білімі мен тәлімі, ар-ожданы мен абыройы.', explanation: 'Адамды адам ететін қасиеттер.' },
  { id: 13, category: 'ethics', text: 'Адал бол, адалдық - адамның күнәсінен арылуы.', explanation: 'Адалдық барлық күнәнің есігі.' },
  { id: 14, category: 'ethics', text: 'Өзгеге жақсылық істегенің өзіңе істегендігіңдей.', explanation: 'Жақсылық әрдайым иесіне қайтады.' },
  { id: 15, category: 'ethics', text: 'Адамды адам ететін - мейірімділік.', explanation: 'Мейірімділік - адамның ең жоғарғы қасиеті.' },
  // Тіл
  { id: 16, category: 'language', text: 'Тіл - ұлттың байлығы.', explanation: 'Тілді сақтау - ұлтты сақтау.' },
  { id: 17, category: 'language', text: 'Кісінің кісілігі - сөзінде.', explanation: 'Адамның қадір-қасиеті сөзінен белгілі.' },
  { id: 18, category: 'language', text: 'Өз тіліңді білмейтін өз еліңді де білмейсің.', explanation: 'Тіл - ұлттың рухани байлығы.' },
  // Ұлт
  { id: 19, category: 'nation', text: 'Ұлттың байлығы - білімді жастар.', explanation: 'Білімді жастар ұлттың болашағы.' },
  { id: 20, category: 'nation', text: 'Әр ұлттың өз дәстүрі бар.', explanation: 'Дәстүрлер ұлттың тірегі.' },
  { id: 21, category: 'nation', text: 'Ұлттың күші - бірлікте.', explanation: 'Бірлік - ұлттың негізгі күші.' },
  { id: 22, category: 'nation', text: 'Тарихын білмейтін ұлттың болашағы болмайды.', explanation: 'Тарих - ұлттың жад тамыры.' },
  // Еңбек
  { id: 23, category: 'work', text: 'Еңбек етсең, ерінбей, Жетеді жаныңа мәңгілік.', explanation: 'Еңбек етмей жақсы өмір сүру мүмкін емес.' },
  { id: 24, category: 'work', text: 'Еңбекті сүйгеннің өмірі мол.', explanation: 'Еңбек етуші адамның өмірі бай.' },
  { id: 25, category: 'work', text: 'Жер еңбек сүйеді, еңбек жеміс береді.', explanation: 'Еңбек еткен жерден түсім мол болады.' },
  { id: 26, category: 'work', text: 'Өнерлі еңбек - өмірдің мағынасы.', explanation: 'Өнермен қосатын еңбек құнды.' },
] as const;

const INFO_CARD_TEXT =
  '«Қара сөздер» (Слова назидания) - Абайдың 45 философиялық шығармасының жинағы. ' +
  'Бұл шығармаларда ақын адамзаттың мәңгілік мәселелері: білім, тәрбие, адамгершілік, ' +
  'өмір мағынасы туралы ой толғайды.';

// ────────────────────────── Типы ──────────────────────────

interface ColorScheme {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  card: string;
  text: string;
  textSecondary: string;
  border: string;
  shadow: string;
  favorite: string;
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
  shadow: '#000000',
  favorite: '#E74C3C',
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
  shadow: '#000000',
  favorite: '#FF6B6B',
};

// ────────────────────────── Custom Hooks ──────────────────────────

/**
 * Адаптивные размеры на основе ширины окна
 */
function useResponsiveLayout(width: number) {
  return useMemo(() => {
    const isSmall = width < BREAKPOINT_SMALL;
    return {
      padding: isSmall ? 16 : 20,
      cardWidth: (width - (isSmall ? 48 : 60)) / 2,
    };
  }, [width]);
}

/**
 * Debounce для значения (для поиска)
 */
function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

/**
 * Управление цитатой дня (детерминированный выбор по дате)
 */
function useQuoteOfTheDay(): Quote {
  return useMemo(() => {
    const dayOfMonth = new Date().getDate();
    const index = dayOfMonth % QUOTES_DATA.length;
    return QUOTES_DATA[index];
  }, []);
}

/**
 * Управление избранными цитатами с персистентностью через AsyncStorage
 */
function useQuotesFavorites() {
  const [favoriteIds, setFavoriteIds] = useState<Set<number>>(new Set());
  const [isLoaded, setIsLoaded] = useState(false);

  // Загрузка из AsyncStorage при монтировании
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY_FAVORITES);
        if (!cancelled && saved) {
          const ids: number[] = JSON.parse(saved);
          setFavoriteIds(new Set(ids));
        }
      } catch (error) {
        if (__DEV__) console.error('[QuotesFavorites] Load error:', error);
      } finally {
        if (!cancelled) setIsLoaded(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Сохранение в AsyncStorage при изменении
  useEffect(() => {
    if (!isLoaded) return;

    const persist = async () => {
      try {
        await AsyncStorage.setItem(
          STORAGE_KEY_FAVORITES,
          JSON.stringify(Array.from(favoriteIds))
        );
      } catch (error) {
        if (__DEV__) console.error('[QuotesFavorites] Save error:', error);
      }
    };

    persist();
  }, [favoriteIds, isLoaded]);

  const toggleFavorite = useCallback((id: number): boolean => {
    let added = false;
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        added = false;
      } else {
        next.add(id);
        added = true;
      }
      return next;
    });
    return added;
  }, []);

  const isFavorite = useCallback((id: number) => favoriteIds.has(id), [favoriteIds]);

  return { favoriteIds, isFavorite, toggleFavorite, isLoaded };
}

/**
 * Фильтрация цитат по категории, поиску и избранному
 */
function useQuotesFilters(
  category: CategoryId,
  searchQuery: string,
  favoritesOnly: boolean,
  isFavorite: (id: number) => boolean
) {
  const debouncedQuery = useDebouncedValue(searchQuery, SEARCH_DEBOUNCE_MS);

  return useMemo(() => {
    const normalizedQuery = debouncedQuery.trim().toLowerCase();

    return QUOTES_DATA.filter((quote) => {
      if (category !== 'all' && quote.category !== category) return false;
      if (favoritesOnly && !isFavorite(quote.id)) return false;
      if (!normalizedQuery) return true;

      return (
        quote.text.toLowerCase().includes(normalizedQuery) ||
        quote.explanation.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [category, debouncedQuery, favoritesOnly, isFavorite]);
}

/**
 * Форматированная дата для цитаты дня
 */
function useFormattedToday(): string {
  return useMemo(
    () =>
      new Date().toLocaleDateString('kk-KZ', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    []
  );
}

// ────────────────────────── Компоненты ──────────────────────────

interface HeaderProps {
  colors: ColorScheme;
}

const Header: React.FC<HeaderProps> = React.memo(({ colors }) => (
  <View style={[styles.header, { backgroundColor: colors.primary }]}>
    <Text style={styles.headerTitle}>Нақыл сөздер</Text>
    <Text style={styles.headerSubtitle}>Абайдың даналық сөздері</Text>
  </View>
));
Header.displayName = 'Header';

interface SearchBarProps {
  colors: ColorScheme;
  query: string;
  onQueryChange: (value: string) => void;
  onClear: () => void;
}

const SearchBar: React.FC<SearchBarProps> = React.memo(
  ({ colors, query, onQueryChange, onClear }) => (
    <View style={[styles.searchInputContainer, { backgroundColor: colors.card, shadowColor: colors.shadow }]}>
      <MaterialIcons name="search" size={24} color={colors.textSecondary} />
      <TextInput
        style={[styles.searchInput, { color: colors.text }]}
        placeholder="Іздеу..."
        placeholderTextColor={colors.textSecondary}
        value={query}
        onChangeText={onQueryChange}
        returnKeyType="search"
        accessibilityLabel="Поле поиска цитат"
      />
      {query.length > 0 && (
        <TouchableOpacity
          onPress={onClear}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityLabel="Очистить поиск"
        >
          <MaterialIcons name="close" size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      )}
    </View>
  )
);
SearchBar.displayName = 'SearchBar';

interface QuoteOfTheDayCardProps {
  colors: ColorScheme;
  quote: Quote;
  formattedDate: string;
}

const QuoteOfTheDayCard: React.FC<QuoteOfTheDayCardProps> = React.memo(
  ({ colors, quote, formattedDate }) => (
    <View style={[styles.quoteOfDayCard, { backgroundColor: colors.secondary, shadowColor: colors.shadow }]}>
      <View style={styles.quoteOfDayHeader}>
        <Text style={styles.quoteOfDayBadge}>Күннің нақылы</Text>
        <Text style={styles.quoteOfDayDate}>{formattedDate}</Text>
      </View>
      <Text style={styles.quoteOfDayText}>«{quote.text}»</Text>
      <Text style={styles.quoteOfDayAuthor}>— Абай Құнанбайұлы</Text>
      <Text style={styles.quoteOfDayExplanation}>{quote.explanation}</Text>
    </View>
  )
);
QuoteOfTheDayCard.displayName = 'QuoteOfTheDayCard';

interface QuickFiltersProps {
  colors: ColorScheme;
  favoritesOnly: boolean;
  onToggleFavorites: () => void;
  onReset: () => void;
}

const QuickFilters: React.FC<QuickFiltersProps> = React.memo(
  ({ colors, favoritesOnly, onToggleFavorites, onReset }) => (
    <View style={styles.quickFilters}>
      <TouchableOpacity
        style={[
          styles.quickFilterButton,
          {
            backgroundColor: favoritesOnly ? colors.favorite : colors.card,
            borderColor: favoritesOnly ? colors.favorite : colors.border,
          },
        ]}
        onPress={onToggleFavorites}
        accessibilityLabel={favoritesOnly ? 'Показать все цитаты' : 'Показать только избранные'}
      >
        <MaterialIcons
          name={favoritesOnly ? 'favorite' : 'favorite-border'}
          size={20}
          color={favoritesOnly ? '#FFFFFF' : colors.textSecondary}
        />
        <Text style={[styles.quickFilterText, { color: favoritesOnly ? '#FFFFFF' : colors.text }]}>
          Таңдаулылар
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.quickFilterButton, { backgroundColor: colors.card, borderColor: colors.border }]}
        onPress={onReset}
        accessibilityLabel="Сбросить все фильтры"
      >
        <MaterialIcons name="refresh" size={20} color={colors.textSecondary} />
        <Text style={[styles.quickFilterText, { color: colors.text }]}>Барлығын көрсету</Text>
      </TouchableOpacity>
    </View>
  )
);
QuickFilters.displayName = 'QuickFilters';

interface CategoriesGridProps {
  colors: ColorScheme;
  selectedId: CategoryId;
  onSelect: (id: CategoryId) => void;
  cardWidth: number;
  getCount: (id: CategoryId) => number;
}

const CategoriesGrid: React.FC<CategoriesGridProps> = React.memo(
  ({ colors, selectedId, onSelect, cardWidth, getCount }) => (
    <View style={styles.categoriesGrid}>
      {CATEGORIES.map((category) => {
        const isSelected = selectedId === category.id;
        const count = getCount(category.id);
        return (
          <TouchableOpacity
            key={category.id}
            style={[
              styles.categoryCard,
              {
                width: cardWidth,
                backgroundColor: isSelected ? colors.primary : colors.card,
                borderColor: isSelected ? colors.primary : colors.border,
                shadowColor: colors.shadow,
              },
            ]}
            onPress={() => onSelect(category.id)}
            accessibilityLabel={`Категория ${category.name}, ${count} цитат`}
          >
            <Text style={styles.categoryIcon}>{category.icon}</Text>
            <Text
              style={[
                styles.categoryName,
                { color: isSelected ? '#FFFFFF' : colors.text },
              ]}
            >
              {category.name}
            </Text>
            <Text
              style={[
                styles.categoryCount,
                { color: isSelected ? 'rgba(255,255,255,0.8)' : colors.textSecondary },
              ]}
            >
              {count}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  )
);
CategoriesGrid.displayName = 'CategoriesGrid';

interface StatsCounterProps {
  colors: ColorScheme;
  found: number;
  favorite: number;
  total: number;
}

const StatsCounter: React.FC<StatsCounterProps> = React.memo(
  ({ colors, found, favorite, total }) => (
    <View style={[styles.counterContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.counterItem}>
        <Text style={[styles.counterLabel, { color: colors.textSecondary }]}>Табылды:</Text>
        <Text style={[styles.counterValue, { color: colors.primary }]}>{found} нақыл</Text>
      </View>
      <View style={[styles.counterDivider, { backgroundColor: colors.border }]} />
      <View style={styles.counterItem}>
        <Text style={[styles.counterLabel, { color: colors.textSecondary }]}>Таңдаулы:</Text>
        <Text style={[styles.counterValue, { color: colors.favorite }]}>{favorite}</Text>
      </View>
      <View style={[styles.counterDivider, { backgroundColor: colors.border }]} />
      <View style={styles.counterItem}>
        <Text style={[styles.counterLabel, { color: colors.textSecondary }]}>Барлығы:</Text>
        <Text style={[styles.counterValue, { color: colors.secondary }]}>{total}</Text>
      </View>
    </View>
  )
);
StatsCounter.displayName = 'StatsCounter';

interface QuoteCardProps {
  quote: Quote;
  colors: ColorScheme;
  categoryName: string;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onShare: () => void;
  onShowFull: () => void;
}

const QuoteCard: React.FC<QuoteCardProps> = React.memo(
  ({ quote, colors, categoryName, isFavorite, onToggleFavorite, onShare, onShowFull }) => (
    <View style={[styles.quoteCard, { backgroundColor: colors.card, shadowColor: colors.shadow }]}>
      <View style={styles.quoteHeader}>
        <View style={[styles.quoteCategoryBadge, { backgroundColor: colors.primary + '15' }]}>
          <Text style={[styles.quoteCategoryText, { color: colors.primary }]}>{categoryName}</Text>
        </View>
        <TouchableOpacity
          style={styles.favoriteButton}
          onPress={onToggleFavorite}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityLabel={isFavorite ? 'Удалить из избранного' : 'Добавить в избранное'}
        >
          <MaterialIcons
            name={isFavorite ? 'favorite' : 'favorite-border'}
            size={24}
            color={isFavorite ? colors.favorite : colors.textSecondary}
          />
        </TouchableOpacity>
      </View>

      <Text style={[styles.quoteText, { color: colors.text }]}>«{quote.text}»</Text>

      <Text style={[styles.quoteAuthor, { color: colors.primary }]}>— Абай Құнанбайұлы</Text>

      <View style={[styles.explanationContainer, { backgroundColor: colors.background }]}>
        <MaterialIcons name="info" size={16} color={colors.primary} />
        <Text style={[styles.quoteExplanation, { color: colors.text }]}>
          {quote.explanation}
        </Text>
      </View>

      <View style={styles.quoteActions}>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: colors.primary }]}
          onPress={onShare}
          accessibilityLabel="Поделиться цитатой"
        >
          <MaterialIcons name="share" size={18} color="#FFFFFF" />
          <Text style={styles.actionButtonText}>Бөлісу</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: colors.secondary }]}
          onPress={onShowFull}
          accessibilityLabel="Полное объяснение"
        >
          <MaterialIcons name="menu-book" size={18} color="#FFFFFF" />
          <Text style={styles.actionButtonText}>Толығырақ</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
);
QuoteCard.displayName = 'QuoteCard';

interface EmptyStateProps {
  colors: ColorScheme;
  favoritesOnly: boolean;
  onShowAll: () => void;
}

const EmptyState: React.FC<EmptyStateProps> = React.memo(
  ({ colors, favoritesOnly, onShowAll }) => (
    <View style={[styles.emptyState, { backgroundColor: colors.card, shadowColor: colors.shadow }]}>
      <MaterialIcons name="search-off" size={48} color={colors.textSecondary} />
      <Text style={[styles.emptyStateTitle, { color: colors.text }]}>Нақыл табылмады</Text>
      <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
        {favoritesOnly
          ? 'Сізде әлі таңдаулы цитаталар жоқ'
          : 'Сіздің іздеуіңізге сәйкес нақыл сөз табылмады'}
      </Text>
      {favoritesOnly && (
        <TouchableOpacity
          style={[styles.emptyStateButton, { backgroundColor: colors.primary }]}
          onPress={onShowAll}
          accessibilityLabel="Показать все цитаты"
        >
          <Text style={styles.emptyStateButtonText}>Барлық цитаталарды көру</Text>
        </TouchableOpacity>
      )}
    </View>
  )
);
EmptyState.displayName = 'EmptyState';

interface InfoCardProps {
  colors: ColorScheme;
}

const InfoCard: React.FC<InfoCardProps> = React.memo(({ colors }) => (
  <View style={[styles.infoCard, { backgroundColor: colors.card, shadowColor: colors.shadow }]}>
    <View style={styles.infoCardHeader}>
      <MaterialIcons name="library-books" size={24} color={colors.primary} />
      <Text style={[styles.infoCardTitle, { color: colors.primary }]}>«Қара сөздер» туралы</Text>
    </View>
    <Text style={[styles.infoCardText, { color: colors.text }]}>{INFO_CARD_TEXT}</Text>
    <View style={[styles.infoCardStats, { backgroundColor: colors.background }]}>
      <View style={styles.statItem}>
        <MaterialIcons name="numbers" size={16} color={colors.primary} />
        <Text style={[styles.statText, { color: colors.text }]}>45 қара сөз</Text>
      </View>
      <View style={styles.statItem}>
        <MaterialIcons name="menu-book" size={16} color={colors.primary} />
        <Text style={[styles.statText, { color: colors.text }]}>4 тарау</Text>
      </View>
      <View style={styles.statItem}>
        <MaterialIcons name="translate" size={16} color={colors.primary} />
        <Text style={[styles.statText, { color: colors.text }]}>60 тілде</Text>
      </View>
    </View>
  </View>
));
InfoCard.displayName = 'InfoCard';

// ────────────────────────── Главный компонент ──────────────────────────

export default function QuotesScreen(): React.ReactElement {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = useMemo(() => (isDark ? darkColors : lightColors), [isDark]);

  const { width } = useWindowDimensions();
  const responsive = useResponsiveLayout(width);

  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const { isFavorite, toggleFavorite } = useQuotesFavorites();
  const quoteOfTheDay = useQuoteOfTheDay();
  const formattedDate = useFormattedToday();

  const filteredQuotes = useQuotesFilters(
    selectedCategory,
    searchQuery,
    favoritesOnly,
    isFavorite
  );

  const favoritesCount = useMemo(
    () => QUOTES_DATA.filter((q) => isFavorite(q.id)).length,
    [isFavorite]
  );

  const getCategoryCount = useCallback(
    (categoryId: CategoryId): number => {
      if (categoryId === 'all') return QUOTES_DATA.length;
      return QUOTES_DATA.filter((q) => q.category === categoryId).length;
    },
    []
  );

  const getCategoryName = useCallback(
    (id: Exclude<CategoryId, 'all'>): string => {
      return CATEGORIES.find((c) => c.id === id)?.name ?? '';
    },
    []
  );

  /**
   * Сброс всех фильтров
   */
  const handleReset = useCallback(() => {
    setSelectedCategory('all');
    setSearchQuery('');
    setFavoritesOnly(false);
  }, []);

  /**
   * Переключение избранного с haptic feedback
   */
  const handleToggleFavorite = useCallback(
    (id: number) => {
      const added = toggleFavorite(id);
      Haptics.impactAsync(
        added ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light
      );
    },
    [toggleFavorite]
  );

  /**
   * Поделиться цитатой
   */
  const handleShare = useCallback(async (quote: Quote) => {
    try {
      await Share.share({
        message: `«${quote.text}»\n\n— Абай Құнанбайұлы\n\n${quote.explanation}\n\n#Абай #Нақыл #ҚараСөз`,
        title: 'Абайдың нақыл сөзі',
      });
    } catch (error) {
      if (__DEV__) console.error('[Quotes] Share failed:', error);
      Alert.alert('Қате', 'Бөлісу сәтсіз аяқталды');
    }
  }, []);

  /**
   * Показать полное объяснение
   */
  const handleShowFull = useCallback((quote: Quote) => {
    Alert.alert('Толық түсіндіру', quote.explanation, [
      { text: 'Түсінікті', style: 'default' },
    ]);
  }, []);

  /**
   * Выбор категории
   */
  const handleCategorySelect = useCallback((id: CategoryId) => {
    setSelectedCategory(id);
    setFavoritesOnly(false);
  }, []);

  return (
    <>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.primary}
      />

      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
        keyboardShouldPersistTaps="handled"
      >
        <Header colors={colors} />

        <View style={[styles.section, { paddingHorizontal: responsive.padding }]}>
          <SearchBar
            colors={colors}
            query={searchQuery}
            onQueryChange={setSearchQuery}
            onClear={() => setSearchQuery('')}
          />
        </View>

        <View style={[styles.section, { paddingHorizontal: responsive.padding }]}>
          <QuoteOfTheDayCard
            colors={colors}
            quote={quoteOfTheDay}
            formattedDate={formattedDate}
          />
        </View>

        <View style={[styles.section, { paddingHorizontal: responsive.padding }]}>
          <QuickFilters
            colors={colors}
            favoritesOnly={favoritesOnly}
            onToggleFavorites={() => setFavoritesOnly((prev) => !prev)}
            onReset={handleReset}
          />
        </View>

        <View style={[styles.section, { paddingHorizontal: responsive.padding }]}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="category" size={24} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.primary }]}>Санаттар</Text>
          </View>
          <CategoriesGrid
            colors={colors}
            selectedId={selectedCategory}
            onSelect={handleCategorySelect}
            cardWidth={responsive.cardWidth}
            getCount={getCategoryCount}
          />
        </View>

        <View style={[styles.section, { paddingHorizontal: responsive.padding }]}>
          <StatsCounter
            colors={colors}
            found={filteredQuotes.length}
            favorite={favoritesCount}
            total={QUOTES_DATA.length}
          />
        </View>

        <View style={[styles.section, { paddingHorizontal: responsive.padding }]}>
          {filteredQuotes.length > 0 ? (
            filteredQuotes.map((quote) => (
              <QuoteCard
                key={quote.id}
                quote={quote}
                colors={colors}
                categoryName={getCategoryName(quote.category)}
                isFavorite={isFavorite(quote.id)}
                onToggleFavorite={() => handleToggleFavorite(quote.id)}
                onShare={() => handleShare(quote)}
                onShowFull={() => handleShowFull(quote)}
              />
            ))
          ) : (
            <EmptyState
              colors={colors}
              favoritesOnly={favoritesOnly}
              onShowAll={() => setFavoritesOnly(false)}
            />
          )}
        </View>

        <View style={[styles.section, { paddingHorizontal: responsive.padding, marginBottom: 40 }]}>
          <InfoCard colors={colors} />
        </View>
      </ScrollView>
    </>
  );
}

// ────────────────────────── Стили ──────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: { paddingBottom: 40 },
  header: {
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 25,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 16,
    textAlign: 'center',
    color: 'rgba(255,255,255,0.9)',
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 25,
    paddingHorizontal: 20,
    paddingVertical: 12,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    paddingVertical: 0,
  },
  section: { marginBottom: 25 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  quoteOfDayCard: {
    borderRadius: 20,
    padding: 25,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  quoteOfDayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  quoteOfDayBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    color: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    fontSize: 14,
    fontWeight: '600',
    overflow: 'hidden',
  },
  quoteOfDayDate: {
    color: '#FFFFFF',
    fontSize: 14,
    opacity: 0.9,
  },
  quoteOfDayText: {
    fontSize: 20,
    color: '#FFFFFF',
    fontStyle: 'italic',
    lineHeight: 30,
    marginBottom: 10,
    textAlign: 'center',
  },
  quoteOfDayAuthor: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
    textAlign: 'right',
    marginBottom: 15,
  },
  quoteOfDayExplanation: {
    fontSize: 15,
    color: '#FFFFFF',
    opacity: 0.9,
    lineHeight: 22,
    fontStyle: 'italic',
  },
  quickFilters: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  quickFilterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    flex: 0.48,
    justifyContent: 'center',
  },
  quickFilterText: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  categoryCard: {
    borderRadius: 15,
    padding: 15,
    marginBottom: 15,
    alignItems: 'center',
    borderWidth: 1,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  categoryIcon: { fontSize: 28, marginBottom: 10 },
  categoryName: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 5,
  },
  categoryCount: { fontSize: 12 },
  counterContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderRadius: 15,
    borderWidth: 1,
  },
  counterItem: { alignItems: 'center', flex: 1 },
  counterLabel: { fontSize: 12, marginBottom: 4 },
  counterValue: { fontSize: 18, fontWeight: 'bold' },
  counterDivider: { width: 1, height: 40 },
  quoteCard: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 6,
  },
  quoteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  quoteCategoryBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  quoteCategoryText: { fontSize: 12, fontWeight: '600' },
  favoriteButton: { padding: 5 },
  quoteText: {
    fontSize: 18,
    lineHeight: 28,
    fontStyle: 'italic',
    marginBottom: 10,
    textAlign: 'center',
  },
  quoteAuthor: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'right',
    marginBottom: 15,
  },
  explanationContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
  },
  quoteExplanation: {
    fontSize: 15,
    lineHeight: 22,
    marginLeft: 10,
    flex: 1,
  },
  quoteActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
    flex: 0.48,
  },
  actionButtonText: {
    color: '#FFFFFF',
    marginLeft: 8,
    fontWeight: '600',
    fontSize: 14,
  },
  emptyState: {
    borderRadius: 20,
    padding: 40,
    alignItems: 'center',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 6,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 10,
  },
  emptyStateText: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 20,
  },
  emptyStateButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
  },
  emptyStateButtonText: { color: '#FFFFFF', fontWeight: '600' },
  infoCard: {
    borderRadius: 20,
    padding: 25,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  infoCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  infoCardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  infoCardText: {
    fontSize: 16,
    lineHeight: 26,
    marginBottom: 20,
  },
  infoCardStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 15,
    borderRadius: 10,
  },
  statItem: { alignItems: 'center', flex: 1 },
  statText: { fontSize: 14, marginTop: 5 },
});