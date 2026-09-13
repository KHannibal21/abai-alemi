// screens/BiographyScreen.tsx
/**
 * 📖 BiographyScreen — биография Абая Құнанбайұлы
 *
 * Архитектура:
 * - Immutable данные (биография, семья, места) с `as const`
 * - Строгая типизация всех сущностей (BiographyEvent, FamilyMember, MemorialPlace)
 * - Разделение на 11 презентационных компонентов с React.memo
 * - Реальная интеграция с Linking API (карты, звонки)
 * - Accessibility labels для скринридеров
 * - Custom hook useResponsiveLayout для адаптивности
 */

import { MaterialIcons } from '@expo/vector-icons';
import React, { useCallback, useMemo } from 'react';
import {
  Alert,
  Linking,
  Platform,
  ScrollView,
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
const BIRTH_YEAR = 1845;
const DEATH_YEAR = 1904;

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
  timeline: string;
  shadow: string;
}

interface StatItem {
  readonly id: string;
  readonly value: string;
  readonly label: string;
}

interface BiographyEvent {
  readonly year: string;
  readonly title: string;
  readonly description: string;
  readonly icon: string;
  readonly period: string;
}

type FamilyRelation = 'Әкесі' | 'Шешесі' | 'Ұлы' | 'Қызы';

interface FamilyMember {
  readonly name: string;
  readonly relation: FamilyRelation;
  readonly role: string;
  readonly color: string;
}

interface MemorialPlace {
  readonly id: number;
  readonly title: string;
  readonly address: string;
  readonly description: string;
  readonly icon: string;
  readonly hours: string;
  readonly phone: string | null;
}

// ────────────────────────── Данные ──────────────────────────

const INTRO_STATS: readonly StatItem[] = [
  { id: 'age', value: '59', label: 'Жас' },
  { id: 'poems', value: '170+', label: 'Өлең' },
  { id: 'words', value: '45', label: 'Қара сөз' },
] as const;

const BIOGRAPHY_DATA: readonly BiographyEvent[] = [
  {
    year: '1845',
    title: 'Дүниеге келуі',
    description:
      'Абай (Ибраһим) Құнанбайұлы 1845 жылы 10 тамызда Семей облысының Қараш-Қараш өңірінде дүниеге келді. Әкесі – Құнанбай Өскенбайұлы, шешесі – Ұлжан ана.',
    icon: '👶',
    period: '1845-1852',
  },
  {
    year: '1853',
    title: 'Білім алуы',
    description:
      'Абай ауыл молдасынан сауат ашып, кейін Семей қаласында медреседе оқыды. Орыс, парсы, араб тілдерін үйренді. Дүниежүзілік әдебиетпен танысты.',
    icon: '📚',
    period: '1853-1859',
  },
  {
    year: '1860',
    title: 'Қоғамдық қызметі',
    description:
      'Ауыл басқаруға араласты, билік қызметін атқарды. Халық арасында әділдігімен танылды.',
    icon: '⚖️',
    period: '1860-1870',
  },
  {
    year: '1882',
    title: 'Ақындық жолы',
    description:
      'Абайдың алғашқы өлеңдері жарияланды. Ол қазақ поэзиясына жаңа формалар мен тақырыптар енгізді.',
    icon: '✍️',
    period: '1882-1885',
  },
  {
    year: '1886',
    title: '«Қара сөздер» жазбасы',
    description:
      'Абайдың ең ірі прозалық шығармасы – 45 «Қара сөз» (Сөздер) жазбасы жарық көрді. Бұл қазақ халқының философиялық ой-өрісін қалыптастырды.',
    icon: '📖',
    period: '1886-1893',
  },
  {
    year: '1890',
    title: 'Аудармашылық жұмысы',
    description:
      'Абай шетел әдебиетінен (Пушкин, Лермонтов, Гёте, Байрон) аудармалар жасады. Бұл қазақ әдебиетін дүниежүзілік деңгейге шығарды.',
    icon: '🌍',
    period: '1890-1904',
  },
  {
    year: '1904',
    title: 'Қайтыс болуы',
    description:
      'Абай Құнанбайұлы 1904 жылы 23 маусымда 59 жасында дүниеден озды. Оның мұрасы қазақ мәдениетінің алтын қорына айналды.',
    icon: '🕊️',
    period: '1904',
  },
] as const;

const FAMILY_DATA: readonly FamilyMember[] = [
  { name: 'Құнанбай Өскенбайұлы', relation: 'Әкесі', role: 'Би, аға сұлтан', color: '#2D5A72' },
  { name: 'Ұлжан ана', relation: 'Шешесі', role: 'Ақын, ана', color: '#3A7B5F' },
  { name: 'Әзім', relation: 'Ұлы', role: 'Ақын, аудармашы', color: '#8B4513' },
  { name: 'Мағауия', relation: 'Ұлы', role: 'Қоғам қайраткері', color: '#5D3A6F' },
  { name: 'Турағүл', relation: 'Қызы', role: 'Әйгілі тұлға', color: '#C44536' },
] as const;

const MEMORIAL_PLACES: readonly MemorialPlace[] = [
  {
    id: 1,
    title: 'Абай мұражайы',
    address: 'Семей қаласы, Абай көшесі 23',
    description:
      'Абай Құнанбайұлының өмірі мен шығармашылығына арналған мемлекеттік мұражай. Мұнда оның жеке заттары, қолжазбалары, суреттері сақтаулы.',
    icon: '🏛️',
    hours: '09:00 - 18:00',
    phone: '+7 7222 52-10-18',
  },
  {
    id: 2,
    title: 'Абай ескерткіші',
    address: 'Алматы қаласы, Абай даңғылы',
    description:
      'Абай Құнанбайұлына арналған монументалды ескерткіш. 1960 жылы орнатылған. Мүсіншілер: Х.Наурызбаев, Е.Сергебаев.',
    icon: '🗿',
    hours: 'Күндізгі уақыт',
    phone: null,
  },
  {
    id: 3,
    title: 'Абай атындағы Ұлттық кітапхана',
    address: 'Астана қаласы, Достық даңғылы 11',
    description:
      'Абай шығармаларының толық жинағы сақталады. Қазақ әдебиетінің ірі қоры. Жыл сайын 1 млн оқырман қабылдайды.',
    icon: '📚',
    hours: '09:00 - 20:00',
    phone: '+7 7172 79-83-00',
  },
  {
    id: 4,
    title: 'Абайдың туған үйі - мұражай',
    address: 'Абай ауданы, Жидебай ауылы',
    description:
      'Абайдың балалық шағын өткізген тарихи үй-мұражайы. 1940 жылы ашылған. Табиғи ландшафты сақталған.',
    icon: '🏡',
    hours: '10:00 - 17:00',
    phone: '+7 7222 52-11-19',
  },
  {
    id: 5,
    title: 'Абай атындағы опера және балет театры',
    address: 'Алматы қаласы, Қабанбай батыр көшесі 110',
    description:
      'Абайдың өмірі мен шығармашылығына арналған "Абай" операсы мәңгілік қойылымда. Театр 1934 жылы құрылған.',
    icon: '🎭',
    hours: 'Қойылым кестесі бойынша',
    phone: '+7 727 291 12 17',
  },
] as const;

const INTERESTING_FACTS: readonly string[] = [
  'Абай туған кезде Ибраһим деп аталған. «Абай» лақап аты оның әкесі Құнанбай берген.',
  'Ол 3 тілде (қазақша, орысша, парсыша) еркін сөйлеген және жаза білген.',
  'Абайдың «Қара сөздері» әлемдік философиялық мұралар қатарына енеді.',
  'Оның шығармалары 60-тан астам тілге аударылған.',
  'Абай атымен Қазақстанда 100-ден астам көше, 50-ден астам мектеп аталған.',
  '1995 жыл ЮНЕСКО Абайдың 150 жылдығын атап өтті.',
  'Абайдың портреті 20 теңгелік банкнотта бейнеленген.',
  'Ол қазақ әдеби тілін қалыптастырушы ретінде танымал.',
] as const;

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
  timeline: '#4A90A4',
  shadow: '#000000',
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
  timeline: '#2D5A72',
  shadow: '#000000',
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
    };
  }, [width]);
}

// ────────────────────────── Утилиты ──────────────────────────

/**
 * Возвращает имя иконки MaterialIcons для члена семьи
 * (с учётом того, что 'boy'/'girl' могут отсутствовать в некоторых версиях)
 */
function getFamilyIcon(relation: FamilyRelation): keyof typeof MaterialIcons.glyphMap {
  switch (relation) {
    case 'Әкесі':
      return 'man';
    case 'Шешесі':
      return 'woman';
    case 'Ұлы':
      return 'boy';
    case 'Қызы':
      return 'girl';
  }
}

// ────────────────────────── Компоненты ──────────────────────────

interface HeaderProps {
  colors: ColorScheme;
}

/**
 * Шапка экрана с градиентным фоном
 */
const Header: React.FC<HeaderProps> = React.memo(({ colors }) => (
  <View style={[styles.header, { backgroundColor: colors.primary }]}>
    <Text style={styles.headerTitle} accessibilityRole="header">
      Абай Өмірбаяны
    </Text>
    <Text style={styles.headerSubtitle}>
      {BIRTH_YEAR}-{DEATH_YEAR} • Ұлы ақын, ойшыл, философ
    </Text>
  </View>
));
Header.displayName = 'Header';

interface IntroStatsRowProps {
  colors: ColorScheme;
  stats: readonly StatItem[];
}

/**
 * Блок статистики внутри intro-карточки
 */
const IntroStatsRow: React.FC<IntroStatsRowProps> = React.memo(({ colors, stats }) => (
  <View style={[styles.introStats, { borderTopColor: colors.border }]}>
    <View style={styles.statRow}>
      {stats.map((stat, index) => (
        <React.Fragment key={stat.id}>
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: colors.primary }]}>{stat.value}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{stat.label}</Text>
          </View>
          {index < stats.length - 1 && (
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          )}
        </React.Fragment>
      ))}
    </View>
  </View>
));
IntroStatsRow.displayName = 'IntroStatsRow';

interface IntroCardProps {
  colors: ColorScheme;
}

/**
 * Главная карточка с информацией об Абае
 */
const IntroCard: React.FC<IntroCardProps> = React.memo(({ colors }) => (
  <View style={[styles.introCard, { backgroundColor: colors.card, shadowColor: colors.shadow }]}>
    <View style={styles.introHeader}>
      <MaterialIcons name="person" size={28} color={colors.primary} />
      <Text style={[styles.introTitle, { color: colors.primary }]}>Абай Құнанбайұлы</Text>
    </View>
    <Text style={[styles.introText, { color: colors.text }]}>
      <Text style={styles.bold}>Абай Құнанбайұлы</Text> – қазақ халқының ұлы ақыны, ойшыл-философы,
      ағартушысы, қоғам қайраткері. Ол қазақ әдеби тілін қалыптастырып, ұлттық мәдениетті
      дүниежүзілік деңгейге көтерді. Абайдың шығармашылығы қазақ əдебиетінің "алтын ғасырын"
      бастады.
    </Text>
    <IntroStatsRow colors={colors} stats={INTRO_STATS} />
  </View>
));
IntroCard.displayName = 'IntroCard';

interface TimelineItemProps {
  event: BiographyEvent;
  colors: ColorScheme;
}

/**
 * Один элемент таймлайна (событие жизни)
 */
const TimelineItem: React.FC<TimelineItemProps> = React.memo(({ event, colors }) => (
  <View style={styles.timelineItem}>
    <View style={[styles.timelineDot, { backgroundColor: colors.timeline }]} />
    <View style={[styles.timelineCard, { backgroundColor: colors.card, shadowColor: colors.shadow }]}>
      <View style={styles.timelineHeader}>
        <View style={styles.timelineYearContainer}>
          <Text style={styles.timelineIcon}>{event.icon}</Text>
          <View style={[styles.yearBadge, { backgroundColor: colors.primary }]}>
            <Text style={styles.yearText}>{event.year}</Text>
          </View>
        </View>
        <View style={[styles.periodBadge, { backgroundColor: colors.secondary + '20' }]}>
          <Text style={[styles.periodText, { color: colors.secondary }]}>{event.period}</Text>
        </View>
      </View>
      <Text style={[styles.timelineTitle, { color: colors.text }]}>{event.title}</Text>
      <Text style={[styles.timelineDescription, { color: colors.textSecondary }]}>
        {event.description}
      </Text>
    </View>
  </View>
));
TimelineItem.displayName = 'TimelineItem';

interface SectionHeaderProps {
  colors: ColorScheme;
  icon: keyof typeof MaterialIcons.glyphMap;
  title: string;
  subtitle?: string;
}

/**
 * Заголовок секции с иконкой и подзаголовком
 */
const SectionHeader: React.FC<SectionHeaderProps> = React.memo(
  ({ colors, icon, title, subtitle }) => (
    <>
      <View style={styles.sectionHeader}>
        <MaterialIcons name={icon} size={28} color={colors.primary} />
        <Text style={[styles.sectionTitle, { color: colors.primary }]}>{title}</Text>
      </View>
      {subtitle ? (
        <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
      ) : null}
    </>
  )
);
SectionHeader.displayName = 'SectionHeader';

interface TimelineSectionProps {
  colors: ColorScheme;
}

/**
 * Секция "Өмірлік жол" — хронология жизни
 */
const TimelineSection: React.FC<TimelineSectionProps> = React.memo(({ colors }) => (
  <View>
    <SectionHeader
      colors={colors}
      icon="timeline"
      title="Өмірлік жол"
      subtitle="Абайдың өміріндегі негізгі оқиғалар"
    />
    <View style={styles.timelineContainer}>
      <View style={[styles.timelineLine, { backgroundColor: colors.timeline }]} />
      {BIOGRAPHY_DATA.map((event, index) => (
        <TimelineItem key={`${event.year}-${index}`} event={event} colors={colors} />
      ))}
    </View>
  </View>
));
TimelineSection.displayName = 'TimelineSection';

interface FamilyMemberItemProps {
  member: FamilyMember;
  colors: ColorScheme;
  isLast: boolean;
}

/**
 * Один член семьи
 */
const FamilyMemberItem: React.FC<FamilyMemberItemProps> = React.memo(
  ({ member, colors, isLast }) => (
    <View
      style={[
        styles.familyMember,
        !isLast && [styles.familyMemberBorder, { borderBottomColor: colors.border }],
      ]}
    >
      <View style={styles.familyMemberLeft}>
        <View style={[styles.familyAvatar, { backgroundColor: member.color + '30' }]}>
          <MaterialIcons name={getFamilyIcon(member.relation)} size={24} color={member.color} />
        </View>
        <View style={styles.familyMemberInfo}>
          <Text style={[styles.familyName, { color: colors.text }]}>{member.name}</Text>
          <Text style={[styles.familyRelation, { color: member.color }]}>
            {member.relation}
          </Text>
        </View>
      </View>
      <Text style={[styles.familyRole, { color: colors.textSecondary }]}>{member.role}</Text>
    </View>
  )
);
FamilyMemberItem.displayName = 'FamilyMemberItem';

interface FamilySectionProps {
  colors: ColorScheme;
}

/**
 * Секция "Отбасы" — семейное древо
 */
const FamilySection: React.FC<FamilySectionProps> = React.memo(({ colors }) => (
  <View>
    <SectionHeader
      colors={colors}
      icon="family-restroom"
      title="Отбасы"
      subtitle="Абайдың жақын туыстары"
    />
    <View style={[styles.familyCard, { backgroundColor: colors.card, shadowColor: colors.shadow }]}>
      {FAMILY_DATA.map((member, index) => (
        <FamilyMemberItem
          key={member.name}
          member={member}
          colors={colors}
          isLast={index === FAMILY_DATA.length - 1}
        />
      ))}
    </View>
  </View>
));
FamilySection.displayName = 'FamilySection';

interface PlaceCardProps {
  place: MemorialPlace;
  colors: ColorScheme;
  onOpenMap: (address: string, title: string) => void;
  onCallPhone: (phone: string, title: string) => void;
}

/**
 * Карточка места памяти с возможностью открыть в картах и позвонить
 */
const PlaceCard: React.FC<PlaceCardProps> = React.memo(
  ({ place, colors, onOpenMap, onCallPhone }) => (
    <View style={[styles.placeCard, { backgroundColor: colors.card, shadowColor: colors.shadow }]}>
      <View style={styles.placeHeader}>
        <Text style={styles.placeIcon}>{place.icon}</Text>
        <View style={styles.placeTitleContainer}>
          <Text style={[styles.placeTitle, { color: colors.text }]}>{place.title}</Text>
          <TouchableOpacity
            style={styles.addressContainer}
            onPress={() => onOpenMap(place.address, place.title)}
            activeOpacity={0.7}
            accessibilityLabel={`Открыть ${place.title} на карте`}
          >
            <MaterialIcons name="location-on" size={14} color={colors.primary} />
            <Text
              style={[styles.placeAddress, { color: colors.textSecondary }]}
              numberOfLines={2}
            >
              {' '}
              {place.address}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <Text style={[styles.placeDescription, { color: colors.text }]}>
        {place.description}
      </Text>

      <View style={[styles.placeDetails, { borderTopColor: colors.border }]}>
        <View style={styles.detailItem}>
          <MaterialIcons name="access-time" size={16} color={colors.textSecondary} />
          <Text style={[styles.detailText, { color: colors.textSecondary }]}>
            {' '}
            {place.hours}
          </Text>
        </View>

        {place.phone ? (
          <TouchableOpacity
            style={styles.detailItem}
            onPress={() => onCallPhone(place.phone!, place.title)}
            activeOpacity={0.7}
            accessibilityLabel={`Позвонить в ${place.title}: ${place.phone}`}
          >
            <MaterialIcons name="phone" size={16} color={colors.primary} />
            <Text style={[styles.detailText, { color: colors.primary }]}> {place.phone}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  )
);
PlaceCard.displayName = 'PlaceCard';

interface PlacesSectionProps {
  colors: ColorScheme;
  onOpenMap: (address: string, title: string) => void;
  onCallPhone: (phone: string, title: string) => void;
}

/**
 * Секция "Естелік орындар" — места памяти
 */
const PlacesSection: React.FC<PlacesSectionProps> = React.memo(
  ({ colors, onOpenMap, onCallPhone }) => (
    <View>
      <SectionHeader
        colors={colors}
        icon="place"
        title="Естелік орындар"
        subtitle="Абайдың өмірі мен мұрасымен байланысты маңызды орындар"
      />
      <View style={styles.placesContainer}>
        {MEMORIAL_PLACES.map((place) => (
          <PlaceCard
            key={place.id}
            place={place}
            colors={colors}
            onOpenMap={onOpenMap}
            onCallPhone={onCallPhone}
          />
        ))}
      </View>
    </View>
  )
);
PlacesSection.displayName = 'PlacesSection';

interface FactItemProps {
  fact: string;
  colors: ColorScheme;
}

/**
 * Один элемент "интересного факта"
 */
const FactItem: React.FC<FactItemProps> = React.memo(({ fact, colors }) => (
  <View style={styles.factItem}>
    <View style={[styles.factBullet, { backgroundColor: colors.secondary }]} />
    <Text style={[styles.factText, { color: colors.text }]}>{fact}</Text>
  </View>
));
FactItem.displayName = 'FactItem';

interface FactsSectionProps {
  colors: ColorScheme;
}

/**
 * Секция "Қызықты фактілер"
 */
const FactsSection: React.FC<FactsSectionProps> = React.memo(({ colors }) => (
  <View>
    <SectionHeader colors={colors} icon="emoji-objects" title="Қызықты фактілер" />
    <View style={[styles.factsCard, { backgroundColor: colors.card, shadowColor: colors.shadow }]}>
      {INTERESTING_FACTS.map((fact, index) => (
        <FactItem key={index} fact={fact} colors={colors} />
      ))}
    </View>
  </View>
));
FactsSection.displayName = 'FactsSection';

// ────────────────────────── Главный компонент ──────────────────────────

export default function BiographyScreen(): React.ReactElement {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = useMemo(() => (isDark ? darkColors : lightColors), [isDark]);

  const { width } = useWindowDimensions();
  const responsive = useResponsiveLayout(width);

  /**
   * Открытие адреса в картах (Apple Maps на iOS, Google Maps на Android)
   */
  const handleOpenMap = useCallback(async (address: string, title: string) => {
    try {
      const encodedAddress = encodeURIComponent(address);
      const url =
        Platform.OS === 'ios'
          ? `maps://maps.apple.com/?q=${encodedAddress}`
          : `geo:0,0?q=${encodedAddress}`;

      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        await Linking.openURL(url);
      } else {
        // Fallback: Google Maps в браузере
        const webUrl = `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`;
        await Linking.openURL(webUrl);
      }
    } catch (error) {
      if (__DEV__) console.error('[Biography] Failed to open map:', error);
      Alert.alert(
        'Картаға өту',
        `${title} орнын картада көру үшін интернет байланысын тексеріңіз.`,
        [{ text: 'Түсінікті', style: 'default' }]
      );
    }
  }, []);

  /**
   * Звонок по номеру телефона
   */
  const handleCallPhone = useCallback(async (phone: string, title: string) => {
    try {
      const cleanPhone = phone.replace(/[^+0-9]/g, '');
      const url = `tel:${cleanPhone}`;
      await Linking.openURL(url);
    } catch (error) {
      if (__DEV__) console.error('[Biography] Failed to call:', error);
      Alert.alert('Қоңырау шалу', `${title} телефоны: ${phone}`, [
        { text: 'Түсінікті', style: 'default' },
      ]);
    }
  }, []);

  return (
    <>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.primary} />

      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
      >
        <Header colors={colors} />

        <View style={[styles.section, { paddingHorizontal: responsive.padding }]}>
          <IntroCard colors={colors} />
        </View>

        <View style={[styles.section, { paddingHorizontal: responsive.padding }]}>
          <TimelineSection colors={colors} />
        </View>

        <View style={[styles.section, { paddingHorizontal: responsive.padding }]}>
          <FamilySection colors={colors} />
        </View>

        <View style={[styles.section, { paddingHorizontal: responsive.padding }]}>
          <PlacesSection
            colors={colors}
            onOpenMap={handleOpenMap}
            onCallPhone={handleCallPhone}
          />
        </View>

        <View style={[styles.section, { paddingHorizontal: responsive.padding, marginBottom: 40 }]}>
          <FactsSection colors={colors} />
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
  section: { marginBottom: 30 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  sectionSubtitle: {
    fontSize: 14,
    marginBottom: 20,
    lineHeight: 20,
  },
  introCard: {
    borderRadius: 20,
    padding: 25,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  introHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  introTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  introText: {
    fontSize: 16,
    lineHeight: 26,
    textAlign: 'justify',
    marginBottom: 20,
  },
  bold: { fontWeight: 'bold' },
  introStats: { borderTopWidth: 1, paddingTop: 15 },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: { alignItems: 'center', flex: 1 },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  statLabel: { fontSize: 12 },
  statDivider: { width: 1, height: 40 },
  timelineContainer: {
    position: 'relative',
    marginLeft: 25,
  },
  timelineLine: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
    borderRadius: 2,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 25,
    position: 'relative',
  },
  timelineDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 20,
    marginTop: 8,
    zIndex: 1,
  },
  timelineCard: {
    flex: 1,
    borderRadius: 15,
    padding: 20,
    marginRight: 10,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 5,
  },
  timelineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  timelineYearContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timelineIcon: { fontSize: 24, marginRight: 10 },
  yearBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  yearText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  periodBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  periodText: { fontSize: 12, fontWeight: '600' },
  timelineTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  timelineDescription: { fontSize: 14, lineHeight: 22 },
  familyCard: {
    borderRadius: 20,
    padding: 20,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  familyMember: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
  },
  familyMemberLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  familyAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 15,
  },
  familyMemberInfo: { flex: 1 },
  familyName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  familyRelation: { fontSize: 14, fontWeight: '600' },
  familyMemberBorder: { borderBottomWidth: 1 },
  familyRole: {
    fontSize: 14,
    textAlign: 'right',
    maxWidth: '40%',
    marginLeft: 10,
  },
  placesContainer: { marginHorizontal: -5 },
  placeCard: {
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  placeHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 15,
  },
  placeIcon: {
    fontSize: 32,
    marginRight: 15,
    marginTop: 2,
  },
  placeTitleContainer: { flex: 1 },
  placeTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  addressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  placeAddress: {
    fontSize: 14,
    flex: 1,
    lineHeight: 18,
    textDecorationLine: 'underline',
  },
  placeDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 15,
  },
  placeDetails: {
    borderTopWidth: 1,
    paddingTop: 12,
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    flex: 1,
    minWidth: '48%',
  },
  detailText: {
    fontSize: 13,
    lineHeight: 16,
    marginRight: 10,
  },
  factsCard: {
    borderRadius: 20,
    padding: 25,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  factItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 15,
  },
  factBullet: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 8,
    marginRight: 12,
    minWidth: 8,
  },
  factText: { flex: 1, fontSize: 15, lineHeight: 24 },
});