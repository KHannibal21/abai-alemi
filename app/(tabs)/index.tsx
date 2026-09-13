// screens/HomeScreen.tsx
/**
 * 🏠 HomeScreen — главный экран приложения "Абай әлемі"
 *
 * Архитектура:
 * - Типизированные константы (цитаты, факты, достижения)
 * - Custom hooks: useDailyQuote, useRandomFact
 * - Разделение на презентационные компоненты
 * - Мемоизация для производительности
 * - useWindowDimensions вместо deprecated Dimensions API
 */

import { MaterialIcons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Platform,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useColorScheme,
  useWindowDimensions,
  View,
} from 'react-native';

// ────────────────────────── Константы ──────────────────────────

const BREAKPOINT_SMALL = 375;

const STATS = [
  { id: 'words', value: '45', label: 'Қара сөздер' },
  { id: 'poems', value: '170+', label: 'Өлеңдер' },
  { id: 'birth', value: '1845', label: 'Туған жылы' },
] as const;

const ACHIEVEMENTS = [
  { id: 'translations', icon: '🌍', value: '60+', label: 'Тілге аударылды' },
  { id: 'projects', icon: '📚', value: '150+', label: 'Бренд жобалары' },
  { id: 'unesco', icon: '🏆', value: '1995', label: 'ЮНЕСКО жылы' },
  { id: 'schools', icon: '🎓', value: '50+', label: 'Оқу орны' },
] as const;

const DAILY_QUOTES = [
  {
    id: 1,
    text: 'Оқығанға көңілің толмайды, оқымағанның көңілі қалай толсын?',
    author: 'Абай Құнанбайұлы',
    explanation: 'Білім шексіз, оқыған адам әлі көп нәрсені білмегенін түсінеді.',
  },
  {
    id: 2,
    text: 'Адам баласына ең ауыр жаза - надандық.',
    author: 'Абай Құнанбайұлы',
    explanation: 'Надандықтан құтылу - ең үлкен бақыт.',
  },
  {
    id: 3,
    text: 'Адамның адамға жарасатыны, ақылы мен ілімі, білімі мен тәлімі, ар-ожданы мен абыройы.',
    author: 'Абай Құнанбайұлы',
    explanation: 'Адамды адам ететін қасиеттер.',
  },
  {
    id: 4,
    text: 'Тіл - ұлттың байлығы.',
    author: 'Абай Құнанбайұлы',
    explanation: 'Тілді сақтау - ұлтты сақтау.',
  },
  {
    id: 5,
    text: 'Ақылдың басты белгісі - өзін-өзі тану.',
    author: 'Абай Құнанбайұлы',
    explanation: 'Өзін білмейтін адам еш нәрсені білмейді.',
  },
  {
    id: 6,
    text: 'Еңбек етсең, ерінбей, Жетеді жаныңа мәңгілік.',
    author: 'Абай Құнанбайұлы',
    explanation: 'Еңбек етпей жақсы өмір сүру мүмкін емес.',
  },
  {
    id: 7,
    text: 'Ғылымсыз өнер жоқ, өнерсіз ғылым да жоқ.',
    author: 'Абай Құнанбайұлы',
    explanation: 'Ғылым мен өнер бір-бірін толықтырады.',
  },
] as const;

const INTERESTING_FACTS = [
  'Абай туған кезде Ибраһим деп аталған. «Абай» лақап аты кейін берілген.',
  'Ол 3 тілде (қазақша, орысша, парсыша) еркін сөйлеген және жаза білген.',
  'Абайдың «Қара сөздері» әлемдік философиялық мұралар қатарына енеді.',
  'Оның шығармалары 60-тан астам тілге аударылған.',
  'Абай атымен Қазақстанда 100-ден астам көше, 50-ден астам мектеп аталған.',
  '1995 жыл ЮНЕСКО Абайдың 150 жылдығын атап өтті.',
  'Абайдың портреті 20 теңгелік банкнотта бейнеленген.',
  'Ол қазақ əдеби тілін қалыптастырушы ретінде танымал.',
] as const;

// ────────────────────────── Типы ──────────────────────────

interface ColorScheme {
  primary: string;
  secondary: string;
  accent: string;
  tertiary: string;
  background: string;
  card: string;
  text: string;
  textSecondary: string;
  border: string;
  shadow: string;
  success: string;
  warning: string;
  error: string;
  white: string;
  black: string;
}

interface DailyQuote {
  id: number;
  text: string;
  author: string;
  explanation: string;
}

interface StatItem {
  id: string;
  value: string;
  label: string;
}

interface Achievement {
  id: string;
  icon: string;
  value: string;
  label: string;
}

// ────────────────────────── Цветовые схемы ──────────────────────────

const lightColors: ColorScheme = {
  primary: '#2D5A72',
  secondary: '#3A7B5F',
  accent: '#8B4513',
  tertiary: '#5D3A6F',
  background: '#F8F9FA',
  card: '#FFFFFF',
  text: '#1A1A1A',
  textSecondary: '#666666',
  border: '#E0E0E0',
  shadow: '#000000',
  success: '#2E7D32',
  warning: '#ED6C02',
  error: '#D32F2F',
  white: '#FFFFFF',
  black: '#000000',
};

const darkColors: ColorScheme = {
  primary: '#4A90A4',
  secondary: '#5D9B7B',
  accent: '#A67C52',
  tertiary: '#8B6FAF',
  background: '#121212',
  card: '#1E1E1E',
  text: '#FFFFFF',
  textSecondary: '#B0B0B0',
  border: '#333333',
  shadow: '#000000',
  success: '#4CAF50',
  warning: '#FF9800',
  error: '#F44336',
  white: '#FFFFFF',
  black: '#000000',
};

// ────────────────────────── Custom Hooks ──────────────────────────

/**
 * Hook для выбора цитаты дня по дате (детерминированный выбор)
 */
function useDailyQuote(): DailyQuote {
  const [quote, setQuote] = useState<DailyQuote>(DAILY_QUOTES[0]);

  useEffect(() => {
    const dayOfMonth = new Date().getDate();
    const quoteIndex = dayOfMonth % DAILY_QUOTES.length;
    setQuote(DAILY_QUOTES[quoteIndex]);
  }, []);

  return quote;
}

/**
 * Hook для управления фактом с возможностью переключения
 */
function useRandomFact() {
  const [factIndex, setFactIndex] = useState(0);

  useEffect(() => {
    const initialIndex = Math.floor(Math.random() * INTERESTING_FACTS.length);
    setFactIndex(initialIndex);
  }, []);

  const nextFact = useCallback(() => {
    setFactIndex((prev) => (prev + 1) % INTERESTING_FACTS.length);
  }, []);

  return {
    currentFact: INTERESTING_FACTS[factIndex],
    currentIndex: factIndex,
    totalFacts: INTERESTING_FACTS.length,
    nextFact,
  };
}

/**
 * Hook для адаптивных размеров
 */
function useResponsiveLayout(width: number) {
  return useMemo(() => {
    const isSmall = width < BREAKPOINT_SMALL;
    return {
      padding: isSmall ? 16 : 20,
      titleSize: isSmall ? 28 : 32,
      subtitleSize: isSmall ? 13 : 14,
      achievementWidth: (width - (isSmall ? 48 : 60)) / 2,
    };
  }, [width]);
}

// ────────────────────────── Компоненты ──────────────────────────

interface HeaderProps {
  colors: ColorScheme;
  titleSize: number;
  subtitleSize: number;
  isDark: boolean;
}

/**
 * Шапка приложения с градиентным фоном
 */
const Header: React.FC<HeaderProps> = React.memo(
  ({ colors, titleSize, subtitleSize, isDark }) => (
    <View style={[styles.header, { backgroundColor: colors.primary }]}>
      <View style={styles.headerContent}>
        <Text
          style={[
            styles.title,
            { fontSize: titleSize, color: colors.white },
          ]}
          accessibilityRole="header"
        >
          Абай әлемі
        </Text>
        <Text
          style={[
            styles.subtitle,
            {
              fontSize: subtitleSize,
              color: isDark ? '#CCCCCC' : '#E0E0E0',
            },
          ]}
        >
          Ұлттық бренд: мәдени маркетингтің заманауи моделі
        </Text>
      </View>
    </View>
  )
);
Header.displayName = 'Header';

interface HeroQuoteCardProps {
  colors: ColorScheme;
}

/**
 * Цитата-герой в верхней части экрана
 */
const HeroQuoteCard: React.FC<HeroQuoteCardProps> = React.memo(({ colors }) => (
  <View style={[styles.quoteCard, { backgroundColor: colors.card, shadowColor: colors.shadow }]}>
    <Text style={[styles.quoteIcon, { color: colors.primary }]}>“</Text>
    <Text style={[styles.quoteText, { color: colors.text }]}>
      Адамның адамға жарасатыны, ақылы мен ілімі, білімі мен тәлімі, ар-ожданы мен абыройы.
    </Text>
    <Text style={[styles.quoteAuthor, { color: colors.primary }]}>— Абай Құнанбайұлы</Text>
  </View>
));
HeroQuoteCard.displayName = 'HeroQuoteCard';

interface StatsContainerProps {
  colors: ColorScheme;
}

/**
 * Блок статистики (45 Қара сөздер, 170+ Өлеңдер, 1845 Туған жылы)
 */
const StatsContainer: React.FC<StatsContainerProps> = React.memo(({ colors }) => (
  <View style={[styles.statsContainer, { backgroundColor: colors.card, shadowColor: colors.shadow }]}>
    {STATS.map((stat, index) => (
      <React.Fragment key={stat.id}>
        <View style={styles.statItem}>
          <Text style={[styles.statNumber, { color: colors.primary }]}>{stat.value}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{stat.label}</Text>
        </View>
        {index < STATS.length - 1 && (
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        )}
      </React.Fragment>
    ))}
  </View>
));
StatsContainer.displayName = 'StatsContainer';

interface DailyQuoteSectionProps {
  quote: DailyQuote;
  colors: ColorScheme;
  onShare: () => void;
}

/**
 * Секция "Цитата дня" с возможностью поделиться
 */
const DailyQuoteSection: React.FC<DailyQuoteSectionProps> = React.memo(
  ({ quote, colors, onShare }) => {
    const formattedDate = useMemo(
      () =>
        new Date().toLocaleDateString('kk-KZ', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }),
      []
    );

    return (
      <View style={styles.dailyQuoteSection}>
        <View style={styles.dailyQuoteHeader}>
          <View style={styles.dailyQuoteTitleContainer}>
            <MaterialIcons name="lightbulb" size={24} color={colors.primary} />
            <Text style={[styles.dailyQuoteTitle, { color: colors.primary }]}>Күннің нақылы</Text>
          </View>
          <Text style={[styles.dailyQuoteDate, { color: colors.textSecondary }]}>
            {formattedDate}
          </Text>
        </View>

        <View
          style={[
            styles.dailyQuoteCard,
            {
              backgroundColor: colors.card,
              borderLeftColor: colors.secondary,
              shadowColor: colors.shadow,
            },
          ]}
        >
          <Text style={[styles.dailyQuoteText, { color: colors.text }]}>“{quote.text}”</Text>
          <Text style={[styles.dailyQuoteAuthor, { color: colors.secondary }]}>
            — {quote.author}
          </Text>
          <Text style={[styles.dailyQuoteExplanation, { color: colors.textSecondary }]}>
            {quote.explanation}
          </Text>

          <TouchableOpacity
            style={[styles.shareButton, { backgroundColor: colors.primary + '20' }]}
            onPress={onShare}
            activeOpacity={0.7}
            accessibilityLabel="Поделиться цитатой"
          >
            <MaterialIcons name="share" size={18} color={colors.primary} />
            <Text style={[styles.shareButtonText, { color: colors.primary }]}>Бөлісу</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }
);
DailyQuoteSection.displayName = 'DailyQuoteSection';

interface FactsSectionProps {
  colors: ColorScheme;
  currentFact: string;
  currentIndex: number;
  totalFacts: number;
  onNextFact: () => void;
}

/**
 * Секция "Интересные факты" с возможностью переключения
 */
const FactsSection: React.FC<FactsSectionProps> = React.memo(
  ({ colors, currentFact, currentIndex, totalFacts, onNextFact }) => (
    <View
      style={[
        styles.factsSection,
        { backgroundColor: colors.card, shadowColor: colors.shadow },
      ]}
    >
      <View style={styles.factsHeader}>
        <Text style={[styles.factsTitle, { color: colors.primary }]}>Қызықты фактілер</Text>
        <TouchableOpacity
          onPress={onNextFact}
          style={styles.nextFactButton}
          activeOpacity={0.7}
          accessibilityLabel="Показать следующий факт"
        >
          <MaterialIcons name="refresh" size={20} color={colors.primary} />
          <Text style={[styles.nextFactText, { color: colors.primary }]}>Келесі факт</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.factContent}>
        <MaterialIcons name="emoji-objects" size={24} color={colors.secondary} />
        <Text style={[styles.factText, { color: colors.text }]}>{currentFact}</Text>
      </View>

      <View style={[styles.factCounter, { backgroundColor: colors.background }]}>
        <Text style={[styles.factCounterText, { color: colors.textSecondary }]}>
          {currentIndex + 1} / {totalFacts}
        </Text>
      </View>
    </View>
  )
);
FactsSection.displayName = 'FactsSection';

interface AchievementCardProps {
  achievement: Achievement;
  colors: ColorScheme;
  width: number;
}

/**
 * Карточка достижения
 */
const AchievementCard: React.FC<AchievementCardProps> = React.memo(
  ({ achievement, colors, width }) => (
    <View
      style={[
        styles.achievementCard,
        { backgroundColor: colors.card, shadowColor: colors.shadow, width },
      ]}
    >
      <Text style={styles.achievementIcon}>{achievement.icon}</Text>
      <Text style={[styles.achievementNumber, { color: colors.primary }]}>
        {achievement.value}
      </Text>
      <Text style={[styles.achievementText, { color: colors.text }]}>{achievement.label}</Text>
    </View>
  )
);
AchievementCard.displayName = 'AchievementCard';

// ────────────────────────── Главный компонент ──────────────────────────

export default function HomeScreen(): React.ReactElement {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = useMemo(() => (isDark ? darkColors : lightColors), [isDark]);

  const { width } = useWindowDimensions();
  const responsive = useResponsiveLayout(width);

  const dailyQuote = useDailyQuote();
  const { currentFact, currentIndex, totalFacts, nextFact } = useRandomFact();

  /**
   * Поделиться цитатой дня
   */
  const shareQuote = useCallback(async () => {
    try {
      await Share.share({
        message: `"${dailyQuote.text}"\n\n— ${dailyQuote.author}\n\n${dailyQuote.explanation}\n\n#Абай #КүнніңНақылы`,
        title: 'Абайдың күннің нақылы',
      });
    } catch (error) {
      if (__DEV__) {
        console.error('[HomeScreen] Share failed:', error);
      }
    }
  }, [dailyQuote]);

  return (
    <>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.primary} />

      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
      >
        <Header
          colors={colors}
          titleSize={responsive.titleSize}
          subtitleSize={responsive.subtitleSize}
          isDark={isDark}
        />

        <View style={[styles.heroSection, { paddingHorizontal: responsive.padding }]}>
          <HeroQuoteCard colors={colors} />
        </View>

        <View style={[styles.infoSection, { paddingHorizontal: responsive.padding }]}>
          <Text style={[styles.sectionTitle, { color: colors.primary }]}>Жоба туралы</Text>
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            Бұл қосымша Абай Құнанбайұлының мұрасын, оның ұлттық бренд ретіндегі рөлін және
            қазіргі заманғы мәдени маркетингтегі орнын зерттеуге арналған. Қосымшада Абайдың
            өмірбаяны, нақыл сөздері, мәдени бренд ретіндегі орны және суреттер галереясы бар.
          </Text>

          <StatsContainer colors={colors} />
        </View>

        <View style={{ paddingHorizontal: responsive.padding }}>
          <DailyQuoteSection quote={dailyQuote} colors={colors} onShare={shareQuote} />
        </View>

        <View style={{ marginHorizontal: responsive.padding }}>
          <FactsSection
            colors={colors}
            currentFact={currentFact}
            currentIndex={currentIndex}
            totalFacts={totalFacts}
            onNextFact={nextFact}
          />
        </View>

        <View style={[styles.achievementsSection, { paddingHorizontal: responsive.padding }]}>
          <Text style={[styles.sectionTitle, { color: colors.primary }]}>
            Жетістіктері мен әсері
          </Text>

          <View style={styles.achievementsGrid}>
            {ACHIEVEMENTS.map((achievement) => (
              <AchievementCard
                key={achievement.id}
                achievement={achievement}
                colors={colors}
                width={responsive.achievementWidth}
              />
            ))}
          </View>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </>
  );
}

// ────────────────────────── Стили ──────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: 40,
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 25,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    overflow: 'hidden',
  },
  headerContent: {
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  title: {
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  subtitle: {
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: '90%',
  },
  heroSection: {
    marginTop: -25,
    marginBottom: 30,
  },
  quoteCard: {
    borderRadius: 20,
    padding: 25,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  quoteIcon: {
    fontSize: 60,
    marginBottom: -30,
    opacity: 0.3,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  quoteText: {
    fontSize: 18,
    lineHeight: 28,
    fontStyle: 'italic',
    marginBottom: 15,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  quoteAuthor: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'right',
  },
  infoSection: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  infoText: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 25,
  },
  statsContainer: {
    flexDirection: 'row',
    borderRadius: 15,
    padding: 20,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 4,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 12,
    textAlign: 'center',
  },
  statDivider: {
    width: 1,
    marginHorizontal: 10,
  },
  dailyQuoteSection: {
    marginBottom: 30,
  },
  dailyQuoteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  dailyQuoteTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dailyQuoteTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  dailyQuoteDate: {
    fontSize: 14,
  },
  dailyQuoteCard: {
    borderRadius: 15,
    padding: 20,
    borderLeftWidth: 5,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 4,
  },
  dailyQuoteText: {
    fontSize: 16,
    lineHeight: 24,
    fontStyle: 'italic',
    marginBottom: 10,
  },
  dailyQuoteAuthor: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'right',
    marginBottom: 10,
  },
  dailyQuoteExplanation: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 15,
    fontStyle: 'italic',
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  shareButtonText: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  factsSection: {
    borderRadius: 15,
    padding: 20,
    marginBottom: 30,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 4,
  },
  factsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  factsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  nextFactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    backgroundColor: 'rgba(45, 90, 114, 0.1)',
  },
  nextFactText: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  factContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 15,
  },
  factText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    marginLeft: 12,
  },
  factCounter: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  factCounterText: {
    fontSize: 12,
  },
  achievementsSection: {
    marginBottom: 30,
  },
  achievementsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  achievementCard: {
    borderRadius: 15,
    padding: 15,
    marginBottom: 15,
    alignItems: 'center',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  achievementIcon: {
    fontSize: 28,
    marginBottom: 10,
  },
  achievementNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  achievementText: {
    fontSize: 12,
    textAlign: 'center',
  },
  bottomSpacer: {
    height: 20,
  },
});