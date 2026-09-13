// screens/CultureScreen.tsx
/**
 * 🏛️ CultureScreen — Абай как национальный бренд
 *
 * Архитектура:
 * - Strict TypeScript: Brand, MarketingModel, Statistic, ColorScheme
 * - Разделение на 11 компонентов с React.memo
 * - Отдельные модальные компоненты (BrandModal, MarketingModelModal)
 * - Custom hooks: useResponsiveLayout, useBrandingActions
 * - Safe Linking API с canOpenURL проверкой
 * - Accessibility labels на всех интерактивных элементах
 * - React.ReactElement возвращаемый тип
 */

import { MaterialIcons } from '@expo/vector-icons';
import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Linking,
  Modal,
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

type BrandCategory = 'Білім беру' | 'Өнер' | 'Көшелер' | 'Қаржы' | 'Әдебиет' | 'Мәдениет';

interface Brand {
  readonly id: number;
  readonly name: string;
  readonly category: BrandCategory;
  readonly description: string;
  readonly impact: string;
  readonly icon: string;
  readonly year: string;
  readonly location: string;
  readonly website: string | null;
  readonly verified: boolean;
}

interface MarketingModel {
  readonly id: number;
  readonly title: string;
  readonly description: string;
  readonly examples: readonly string[];
  readonly icon: string;
  readonly successStory: string;
}

interface Statistic {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly description: string;
  readonly source: string;
}

const BRAND_EXAMPLES: readonly Brand[] = [
  {
    id: 1,
    name: 'Абай атындағы Қазақ ұлттық педагогикалық университеті',
    category: 'Білім беру',
    description:
      'Қазақстанның ең көне және беделді педагогикалық университеті. 1928 жылы құрылған. 15000-нан астам студент оқиды.',
    impact: 'Жыл сайын 4000 маман дайындайды',
    icon: '🎓',
    year: '1928',
    location: 'Алматы қаласы',
    website: 'https://kaznpu.kz',
    verified: true,
  },
  {
    id: 2,
    name: '"Абай" операсы',
    category: 'Өнер',
    description:
      'Ахмет Жұбанов пен Латиф Хамидидің шығармасы. Қазақ опера өнерінің алғашқы туындыларының бірі.',
    impact: 'Әлемнің 20-дан астам елінде қойылды',
    icon: '🎭',
    year: '1944',
    location: 'Қазақстан',
    website: 'https://www.gatob.kz',
    verified: true,
  },
  {
    id: 3,
    name: 'Абай даңғылы',
    category: 'Көшелер',
    description:
      'Алматы қаласының орталық көшелерінің бірі. Бұрын Коммунистік даңғылы деп аталған.',
    impact: 'Күнделікті 50 000 адам пайдаланады',
    icon: '🛣️',
    year: '1991',
    location: 'Алматы қаласы',
    website: null,
    verified: true,
  },
  {
    id: 4,
    name: 'Абай суреті бар банкнот',
    category: 'Қаржы',
    description:
      '2006 жылғы 20 теңгелік банкнотта Абай портреті бейнеленген. Дизайнері: А.Қожахмет.',
    impact: 'Күнделікті айналымда 10 млн дана',
    icon: '💰',
    year: '2006',
    location: 'Қазақстан',
    website: 'https://nationalbank.kz',
    verified: true,
  },
  {
    id: 5,
    name: 'Абай атындағы әдеби сыйлық',
    category: 'Әдебиет',
    description:
      'Қазақстан Республикасының мемлекеттік әдеби сыйлығы. Абайдың 150 жылдығына орай 1995 жылы құрылды.',
    impact: 'Жыл сайын 10 ақын марапатталады',
    icon: '🏆',
    year: '1995',
    location: 'Қазақстан',
    website: 'https://adebiportal.kz',
    verified: true,
  },
  {
    id: 6,
    name: 'Абай мұражайы',
    category: 'Мәдениет',
    description: 'Семей қаласындағы Абайға арналған мемлекеттік мұражай. 1940 жылы ашылған.',
    impact: 'Жылына 50 000 кіруші',
    icon: '🏛️',
    year: '1940',
    location: 'Семей қаласы',
    website: null,
    verified: true,
  },
] as const;

const MARKETING_MODELS: readonly MarketingModel[] = [
  {
    id: 1,
    title: 'Мәдени туризм',
    description: 'Абайдың тарихи орындарына сапарлар ұйымдастыру',
    examples: ['«Абай жолы» мәдени сапары', 'Семей қаласындағы тарихи орындар', 'Жидебайдағы Абай мұражайы'],
    icon: '🧳',
    successStory: 'Жылына 5000 турист қабылданады',
  },
  {
    id: 2,
    title: 'Білім беру өнімдері',
    description: 'Абай шығармалары бойынша оқу құралдарын дамыту',
    examples: ['«Абайтану» пәні мектептерде', 'Электронды оқулықтар', 'Онлайн курс платформалары'],
    icon: '📚',
    successStory: '100 000 оқушы пайдаланады',
  },
  {
    id: 3,
    title: 'Өнер және кино',
    description: 'Абай туралы фильмдер мен спектакльдер түсіру',
    examples: ['«Абай жолы» фильмі (1995)', 'Қазақ концерттеріндегі өлеңдер', 'Театр қойылымдары'],
    icon: '🎬',
    successStory: 'Фильм 10 халықаралық фестивальде көрсетілді',
  },
  {
    id: 4,
    title: 'Сауда белгілері',
    description: 'Абай атын пайдаланатын компаниялар мен өнімдер',
    examples: ['«Абай» кітапханалары', 'Мәдени сувенирлер', 'Брендтік киімдер'],
    icon: '🏷️',
    successStory: 'Жылына 100 млн теңге табыс',
  },
] as const;

const STATISTICS: readonly Statistic[] = [
  {
    id: 'brands',
    label: 'Брендтер саны',
    value: '80+',
    description: 'Абай атын ресми түрде пайдаланатын компаниялар',
    source: 'ҚР Әділет министрлігі',
  },
  {
    id: 'economy',
    label: 'Жылдық экономикалық әсер',
    value: '25 млрд',
    description: 'Абай бренді арқылы түскен инвестициялар',
    source: 'ҚР Экономика министрлігі',
  },
  {
    id: 'international',
    label: 'Халықаралық танымалдылық',
    value: '45+',
    description: 'Абайды білетін елдер',
    source: 'ЮНЕСКО',
  },
  {
    id: 'projects',
    label: 'Жаңа жобалар',
    value: '15+',
    description: 'Соңғы 5 жылда іске қосылған',
    source: 'ҚР Мәдениет министрлігі',
  },
] as const;

const FUTURE_DIRECTIONS: readonly string[] = [
  'Цифрлық платформаларды дамыту',
  'Халықаралық франшизалар',
  'Білім беру технологиялары',
  'Мәдени туризмді кеңейту',
  'Жастар арасындағы танымалдылық',
] as const;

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
  success: string;
  info: string;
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
  success: '#27AE60',
  info: '#3498DB',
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
  success: '#2ECC71',
  info: '#3498DB',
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
 * Хук управления модалками брендов и моделей
 */
function useBrandingModals() {
  const [selectedBrand, setSelectedBrand] = useState<Brand | null>(null);
  const [selectedModel, setSelectedModel] = useState<MarketingModel | null>(null);
  const [brandModalVisible, setBrandModalVisible] = useState(false);
  const [modelModalVisible, setModelModalVisible] = useState(false);

  const openBrandModal = useCallback((brand: Brand) => {
    setSelectedBrand(brand);
    setBrandModalVisible(true);
  }, []);

  const closeBrandModal = useCallback(() => {
    setBrandModalVisible(false);
    // Очищаем данные после завершения анимации
    setTimeout(() => setSelectedBrand(null), 300);
  }, []);

  const openModelModal = useCallback((model: MarketingModel) => {
    setSelectedModel(model);
    setModelModalVisible(true);
  }, []);

  const closeModelModal = useCallback(() => {
    setModelModalVisible(false);
    setTimeout(() => setSelectedModel(null), 300);
  }, []);

  return {
    selectedBrand,
    selectedModel,
    brandModalVisible,
    modelModalVisible,
    openBrandModal,
    closeBrandModal,
    openModelModal,
    closeModelModal,
  };
}

// ────────────────────────── Утилиты ──────────────────────────

/**
 * Открытие внешнего URL с проверкой canOpenURL
 */
const openExternalUrl = async (url: string): Promise<boolean> => {
  try {
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
      return true;
    }
    Alert.alert('Қате', 'Бұл сілтемені ашу мүмкін емес', [
      { text: 'Түсінікті', style: 'default' },
    ]);
    return false;
  } catch (error) {
    if (__DEV__) console.error('[CultureScreen] Failed to open URL:', error);
    Alert.alert('Қате', 'Сілтемені ашу кезінде қате пайда болды', [
      { text: 'Түсінікті', style: 'default' },
    ]);
    return false;
  }
};

/**
 * Поделиться информацией о бренде через системный Share API
 */
const shareBrandInfo = async (brand: Brand): Promise<void> => {
  try {
    await Share.share({
      message: `${brand.name}\n\n${brand.description}\n\nСанат: ${brand.category}\nЖылы: ${brand.year}\nОрналасқан жері: ${brand.location}\n\n#Абай #МәдениБренд #Қазақстан`,
      title: brand.name,
    });
  } catch (error) {
    if (__DEV__) console.error('[CultureScreen] Share failed:', error);
  }
};

// ────────────────────────── Компоненты ──────────────────────────

interface HeaderProps {
  colors: ColorScheme;
}

const Header: React.FC<HeaderProps> = React.memo(({ colors }) => (
  <View style={[styles.header, { backgroundColor: colors.primary }]}>
    <Text style={styles.headerTitle} accessibilityRole="header">
      Абай - Ұлттық Бренд
    </Text>
    <Text style={styles.headerSubtitle}>Мәдени маркетингтің заманауи моделі</Text>
  </View>
));
Header.displayName = 'Header';

interface IntroSectionProps {
  colors: ColorScheme;
}

const IntroSection: React.FC<IntroSectionProps> = React.memo(({ colors }) => (
  <View style={[styles.introCard, { backgroundColor: colors.card, shadowColor: colors.shadow }]}>
    <View style={styles.introHeader}>
      <MaterialIcons name="branding-watermark" size={28} color={colors.primary} />
      <Text style={[styles.introTitle, { color: colors.primary }]}>
        Абай неге ұлттық бренд?
      </Text>
    </View>
    <Text style={[styles.introText, { color: colors.text }]}>
      Абай Құнанбайұлы тек ақын ғана емес, бүгінгі таңда қазақ халқының{' '}
      <Text style={{ fontWeight: 'bold', color: colors.primary }}>мәдени коды</Text> және{' '}
      <Text style={{ fontWeight: 'bold', color: colors.primary }}>ұлттық бренді</Text>. Оның
      философиясы, этикалық құндылықтары мен шығармашылығы қазіргі маркетингтің әртүрлі
      салаларында белсенді пайдаланылуда.
    </Text>
    <View style={[styles.quoteCard, { backgroundColor: colors.primary + '10' }]}>
      <MaterialIcons name="format-quote" size={24} color={colors.primary} style={styles.quoteIcon} />
      <Text style={[styles.quoteText, { color: colors.text }]}>
        "Абай бренді - бұл тек атау емес, бұл құндылықтар жүйесі, ұлттық идентификацияның бөлігі
        және мәдени капитал."
      </Text>
      <Text style={[styles.quoteAuthor, { color: colors.primary }]}>
        — Мәдениет саласының эксперті
      </Text>
    </View>
  </View>
));
IntroSection.displayName = 'IntroSection';

interface SectionHeaderProps {
  colors: ColorScheme;
  icon: keyof typeof MaterialIcons.glyphMap;
  title: string;
  subtitle?: string;
}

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

interface StatCardProps {
  stat: Statistic;
  colors: ColorScheme;
  width: number;
}

const StatCard: React.FC<StatCardProps> = React.memo(({ stat, colors, width }) => (
  <View
    style={[
      styles.statCard,
      { width, backgroundColor: colors.card, shadowColor: colors.shadow },
    ]}
  >
    <Text style={[styles.statValue, { color: colors.primary }]}>{stat.value}</Text>
    <Text style={[styles.statLabel, { color: colors.text }]}>{stat.label}</Text>
    <Text style={[styles.statDescription, { color: colors.textSecondary }]}>
      {stat.description}
    </Text>
    <View style={[styles.statSource, { borderTopColor: colors.border }]}>
      <MaterialIcons name="source" size={12} color={colors.textSecondary} />
      <Text style={[styles.sourceText, { color: colors.textSecondary }]}>{stat.source}</Text>
    </View>
  </View>
));
StatCard.displayName = 'StatCard';

interface StatisticsSectionProps {
  colors: ColorScheme;
  cardWidth: number;
}

const StatisticsSection: React.FC<StatisticsSectionProps> = React.memo(
  ({ colors, cardWidth }) => (
    <View>
      <SectionHeader
        colors={colors}
        icon="bar-chart"
        title="Статистика"
        subtitle="Абай брендінің экономикалық және мәдени әсері"
      />
      <View style={styles.statsGrid}>
        {STATISTICS.map((stat) => (
          <StatCard key={stat.id} stat={stat} colors={colors} width={cardWidth} />
        ))}
      </View>
    </View>
  )
);
StatisticsSection.displayName = 'StatisticsSection';

interface BrandCardProps {
  brand: Brand;
  colors: ColorScheme;
  onPress: (brand: Brand) => void;
}

const BrandCard: React.FC<BrandCardProps> = React.memo(({ brand, colors, onPress }) => {
  const handlePress = useCallback(() => onPress(brand), [brand, onPress]);

  return (
    <TouchableOpacity
      style={[styles.brandCard, { backgroundColor: colors.card, shadowColor: colors.shadow }]}
      onPress={handlePress}
      activeOpacity={0.7}
      accessibilityLabel={`Подробнее о ${brand.name}`}
    >
      <View style={styles.brandHeader}>
        <Text style={styles.brandIcon}>{brand.icon}</Text>
        <View style={styles.brandTitleContainer}>
          <Text style={[styles.brandName, { color: colors.text }]} numberOfLines={2}>
            {brand.name}
          </Text>
          <View style={styles.brandMeta}>
            <View style={[styles.categoryBadge, { backgroundColor: colors.primary + '20' }]}>
              <Text style={[styles.categoryText, { color: colors.primary }]}>{brand.category}</Text>
            </View>
            {brand.verified ? (
              <View style={styles.verifiedBadge}>
                <MaterialIcons name="verified" size={12} color={colors.success} />
                <Text style={[styles.verifiedText, { color: colors.success }]}>Тексерілген</Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>
      <Text
        style={[styles.brandDescription, { color: colors.textSecondary }]}
        numberOfLines={3}
      >
        {brand.description}
      </Text>
      <View style={[styles.brandFooter, { borderTopColor: colors.border }]}>
        <View style={styles.footerInfo}>
          <MaterialIcons name="calendar-today" size={14} color={colors.textSecondary} />
          <Text style={[styles.footerText, { color: colors.textSecondary }]}>{brand.year}</Text>
        </View>
        <View style={styles.footerInfo}>
          <MaterialIcons name="location-on" size={14} color={colors.textSecondary} />
          <Text style={[styles.footerText, { color: colors.textSecondary }]}>{brand.location}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
});
BrandCard.displayName = 'BrandCard';

interface BrandsSectionProps {
  colors: ColorScheme;
  onBrandPress: (brand: Brand) => void;
}

const BrandsSection: React.FC<BrandsSectionProps> = React.memo(({ colors, onBrandPress }) => (
  <View>
    <SectionHeader
      colors={colors}
      icon="business"
      title="Бренд мысалдары"
      subtitle="Абай атын ресми түрде пайдаланатын ұйымдар мен объектілер"
    />
    <View style={styles.brandsList}>
      {BRAND_EXAMPLES.map((brand) => (
        <BrandCard key={brand.id} brand={brand} colors={colors} onPress={onBrandPress} />
      ))}
    </View>
  </View>
));
BrandsSection.displayName = 'BrandsSection';

interface ModelCardProps {
  model: MarketingModel;
  colors: ColorScheme;
  onPress: (model: MarketingModel) => void;
  width: number;
}

const ModelCard: React.FC<ModelCardProps> = React.memo(({ model, colors, onPress, width }) => {
  const handlePress = useCallback(() => onPress(model), [model, onPress]);

  return (
    <TouchableOpacity
      style={[
        styles.modelCard,
        { width, backgroundColor: colors.card, shadowColor: colors.shadow },
      ]}
      onPress={handlePress}
      activeOpacity={0.7}
      accessibilityLabel={`Подробнее о модели ${model.title}`}
    >
      <View style={styles.modelHeader}>
        <Text style={styles.modelIcon}>{model.icon}</Text>
        <Text style={[styles.modelTitle, { color: colors.text }]}>{model.title}</Text>
      </View>
      <Text style={[styles.modelDescription, { color: colors.textSecondary }]}>
        {model.description}
      </Text>
      <View style={[styles.examplesContainer, { backgroundColor: colors.background }]}>
        <Text style={[styles.examplesTitle, { color: colors.primary }]}>Сәтті жобалар:</Text>
        {model.examples.slice(0, 2).map((example, idx) => (
          <View key={`${model.id}-ex-${idx}`} style={styles.exampleItem}>
            <MaterialIcons name="check-circle" size={14} color={colors.success} />
            <Text style={[styles.exampleText, { color: colors.text }]} numberOfLines={2}>
              {example}
            </Text>
          </View>
        ))}
      </View>
    </TouchableOpacity>
  );
});
ModelCard.displayName = 'ModelCard';

interface ModelsSectionProps {
  colors: ColorScheme;
  onModelPress: (model: MarketingModel) => void;
  cardWidth: number;
}

const ModelsSection: React.FC<ModelsSectionProps> = React.memo(
  ({ colors, onModelPress, cardWidth }) => (
    <View>
      <SectionHeader
        colors={colors}
        icon="trending-up"
        title="Маркетинг модельдері"
        subtitle="Абай мұрасын пайдаланудың заманауи әдістері"
      />
      <View style={styles.modelsGrid}>
        {MARKETING_MODELS.map((model) => (
          <ModelCard
            key={model.id}
            model={model}
            colors={colors}
            onPress={onModelPress}
            width={cardWidth}
          />
        ))}
      </View>
    </View>
  )
);
ModelsSection.displayName = 'ModelsSection';

interface FutureSectionProps {
  colors: ColorScheme;
}

const FutureSection: React.FC<FutureSectionProps> = React.memo(({ colors }) => (
  <View style={[styles.futureCard, { backgroundColor: colors.primary }]}>
    <View style={styles.futureHeader}>
      <MaterialIcons name="update" size={28} color="#FFFFFF" />
      <Text style={styles.futureTitle}>Брендтің болашағы</Text>
    </View>
    <Text style={styles.futureText}>
      Абай брендінің даму бағыттары: цифрландыру, жаһалдану, жастар арасында танымалдылықты
      арттыру. Келесі 5 жылдағы негізгі бағыттар:
    </Text>
    <View style={styles.futureList}>
      {FUTURE_DIRECTIONS.map((item, index) => (
        <View key={`future-${index}`} style={styles.futureListItem}>
          <MaterialIcons name="arrow-forward" size={16} color="#FFFFFF" />
          <Text style={styles.futureListItemText}>{item}</Text>
        </View>
      ))}
    </View>
  </View>
));
FutureSection.displayName = 'FutureSection';

// ────────────────────────── Модальные окна ──────────────────────────

interface BrandModalProps {
  visible: boolean;
  brand: Brand | null;
  colors: ColorScheme;
  onClose: () => void;
}

const BrandModal: React.FC<BrandModalProps> = React.memo(
  ({ visible, brand, colors, onClose }) => {
    const handleWebsite = useCallback(async () => {
      if (!brand?.website) return;
      onClose();
      await openExternalUrl(brand.website);
    }, [brand, onClose]);

    const handleShare = useCallback(() => {
      if (!brand) return;
      shareBrandInfo(brand);
    }, [brand]);

    if (!brand) return null;

    return (
      <Modal
        animationType="slide"
        transparent
        visible={visible}
        onRequestClose={onClose}
        statusBarTranslucent
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <View style={styles.modalTitleContainer}>
                <Text style={styles.modalIcon}>{brand.icon}</Text>
                <View style={styles.modalTitleWrapper}>
                  <Text style={[styles.modalTitle, { color: colors.text }]} numberOfLines={2}>
                    {brand.name}
                  </Text>
                  <View style={styles.modalCategoryWrapper}>
                    <View style={[styles.modalCategory, { backgroundColor: colors.primary + '20' }]}>
                      <Text style={[styles.modalCategoryText, { color: colors.primary }]}>
                        {brand.category}
                      </Text>
                    </View>
                    {brand.verified ? (
                      <View style={styles.modalVerified}>
                        <MaterialIcons name="verified" size={14} color={colors.success} />
                        <Text style={[styles.modalVerifiedText, { color: colors.success }]}>
                          Тексерілген
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              </View>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={onClose}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityLabel="Закрыть"
              >
                <MaterialIcons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <Text style={[styles.modalDescription, { color: colors.text }]}>
                {brand.description}
              </Text>

              <View style={[styles.modalDetails, { backgroundColor: colors.background }]}>
                <View style={styles.detailRow}>
                  <View style={styles.detailItem}>
                    <MaterialIcons name="calendar-today" size={18} color={colors.primary} />
                    <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Жылы</Text>
                    <Text style={[styles.detailValue, { color: colors.text }]}>{brand.year}</Text>
                  </View>

                  <View style={styles.detailItem}>
                    <MaterialIcons name="location-on" size={18} color={colors.primary} />
                    <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>
                      Орналасқан жері
                    </Text>
                    <Text style={[styles.detailValue, { color: colors.text }]}>
                      {brand.location}
                    </Text>
                  </View>
                </View>

                <View style={[styles.impactContainer, { borderTopColor: colors.border }]}>
                  <Text style={[styles.impactTitle, { color: colors.success }]}>
                    <MaterialIcons name="trending-up" size={16} color={colors.success} />
                    {' '}Әсері:
                  </Text>
                  <Text style={[styles.impactText, { color: colors.text }]}>{brand.impact}</Text>
                </View>
              </View>

              <View style={styles.modalActions}>
                {brand.website ? (
                  <TouchableOpacity
                    style={[styles.modalButton, { backgroundColor: colors.primary }]}
                    onPress={handleWebsite}
                    accessibilityLabel={`Перейти на сайт ${brand.name}`}
                  >
                    <MaterialIcons name="language" size={20} color="#FFFFFF" />
                    <Text style={styles.modalButtonText}>Ресми сайт</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={[styles.noWebsite, { backgroundColor: colors.background }]}>
                    <MaterialIcons name="info" size={20} color={colors.textSecondary} />
                    <Text style={[styles.noWebsiteText, { color: colors.textSecondary }]}>
                      Ресми сайты жоқ
                    </Text>
                  </View>
                )}

                <TouchableOpacity
                  style={[styles.modalButton, { backgroundColor: colors.secondary }]}
                  onPress={handleShare}
                  accessibilityLabel="Поделиться брендом"
                >
                  <MaterialIcons name="share" size={20} color="#FFFFFF" />
                  <Text style={styles.modalButtonText}>Бөлісу</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  }
);
BrandModal.displayName = 'BrandModal';

interface MarketingModelModalProps {
  visible: boolean;
  model: MarketingModel | null;
  colors: ColorScheme;
  onClose: () => void;
}

const MarketingModelModal: React.FC<MarketingModelModalProps> = React.memo(
  ({ visible, model, colors, onClose }) => {
    if (!model) return null;

    return (
      <Modal
        animationType="slide"
        transparent
        visible={visible}
        onRequestClose={onClose}
        statusBarTranslucent
      >
        <View style={styles.modalOverlay}>
          <View
            style={[styles.modalContent, { backgroundColor: colors.card, maxHeight: '85%' }]}
          >
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <View style={styles.modalTitleContainer}>
                <Text style={styles.modelModalIcon}>{model.icon}</Text>
                <Text style={[styles.modalTitle, { color: colors.text }]}>{model.title}</Text>
              </View>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={onClose}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityLabel="Закрыть"
              >
                <MaterialIcons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <Text style={[styles.modalDescription, { color: colors.text }]}>
                {model.description}
              </Text>

              <View style={[styles.successStory, { backgroundColor: colors.success + '20' }]}>
                <MaterialIcons name="star" size={20} color={colors.success} />
                <Text style={[styles.successStoryText, { color: colors.success }]}>
                  {model.successStory}
                </Text>
              </View>

              <View style={styles.examplesSection}>
                <Text style={[styles.examplesSectionTitle, { color: colors.primary }]}>
                  Нақты мысалдар:
                </Text>
                {model.examples.map((example, index) => (
                  <View key={`${model.id}-detail-${index}`} style={styles.exampleDetailItem}>
                    <View style={[styles.exampleNumber, { backgroundColor: colors.primary }]}>
                      <Text style={styles.exampleNumberText}>{index + 1}</Text>
                    </View>
                    <Text style={[styles.exampleDetailText, { color: colors.text }]}>
                      {example}
                    </Text>
                  </View>
                ))}
              </View>

              <View style={[styles.modelTips, { backgroundColor: colors.background }]}>
                <Text style={[styles.tipsTitle, { color: colors.primary }]}>
                  <MaterialIcons name="lightbulb" size={18} color={colors.primary} />
                  {' '}Кеңес:
                </Text>
                <Text style={[styles.tipsText, { color: colors.text }]}>
                  Бұл моделді сәтті қолдану үшін нақты жоспар жасап, орынды маркетинг стратегиясын
                  құру керек.
                </Text>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  }
);
MarketingModelModal.displayName = 'MarketingModelModal';

// ────────────────────────── Главный компонент ──────────────────────────

export default function CultureScreen(): React.ReactElement {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = useMemo(() => (isDark ? darkColors : lightColors), [isDark]);

  const { width } = useWindowDimensions();
  const responsive = useResponsiveLayout(width);

  const {
    selectedBrand,
    selectedModel,
    brandModalVisible,
    modelModalVisible,
    openBrandModal,
    closeBrandModal,
    openModelModal,
    closeModelModal,
  } = useBrandingModals();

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
      >
        <Header colors={colors} />

        <View style={[styles.section, { paddingHorizontal: responsive.padding }]}>
          <IntroSection colors={colors} />
        </View>

        <View style={[styles.section, { paddingHorizontal: responsive.padding }]}>
          <StatisticsSection colors={colors} cardWidth={responsive.cardWidth} />
        </View>

        <View style={[styles.section, { paddingHorizontal: responsive.padding }]}>
          <BrandsSection colors={colors} onBrandPress={openBrandModal} />
        </View>

        <View style={[styles.section, { paddingHorizontal: responsive.padding }]}>
          <ModelsSection
            colors={colors}
            onModelPress={openModelModal}
            cardWidth={responsive.cardWidth}
          />
        </View>

        <View style={[styles.section, { paddingHorizontal: responsive.padding, marginBottom: 40 }]}>
          <FutureSection colors={colors} />
        </View>
      </ScrollView>

      <BrandModal
        visible={brandModalVisible}
        brand={selectedBrand}
        colors={colors}
        onClose={closeBrandModal}
      />

      <MarketingModelModal
        visible={modelModalVisible}
        model={selectedModel}
        colors={colors}
        onClose={closeModelModal}
      />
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
    fontSize: 28,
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
    flex: 1,
  },
  introText: {
    fontSize: 16,
    lineHeight: 26,
    marginBottom: 20,
  },
  quoteCard: {
    borderRadius: 15,
    padding: 20,
    marginTop: 10,
  },
  quoteIcon: { marginBottom: 10 },
  quoteText: {
    fontSize: 15,
    fontStyle: 'italic',
    lineHeight: 22,
    marginBottom: 10,
  },
  quoteAuthor: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'right',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statCard: {
    borderRadius: 15,
    padding: 15,
    marginBottom: 15,
    alignItems: 'center',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  statLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 5,
    textAlign: 'center',
  },
  statDescription: {
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 10,
    lineHeight: 16,
  },
  statSource: {
    borderTopWidth: 1,
    paddingTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  sourceText: { fontSize: 10, marginLeft: 4 },
  brandsList: { marginHorizontal: -5 },
  brandCard: {
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 15,
  },
  brandIcon: {
    fontSize: 32,
    marginRight: 15,
    marginTop: 2,
  },
  brandTitleContainer: { flex: 1 },
  brandName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    lineHeight: 24,
  },
  brandMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  categoryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
    marginBottom: 4,
  },
  categoryText: { fontSize: 12, fontWeight: '600' },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  verifiedText: {
    fontSize: 12,
    marginLeft: 4,
    fontWeight: '600',
  },
  brandDescription: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 15,
  },
  brandFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 12,
  },
  footerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  footerText: { fontSize: 13, marginLeft: 6 },
  modelsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  modelCard: {
    borderRadius: 15,
    padding: 15,
    marginBottom: 15,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  modelHeader: {
    alignItems: 'center',
    marginBottom: 10,
  },
  modelIcon: { fontSize: 32, marginBottom: 10 },
  modelTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 5,
  },
  modelDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
    textAlign: 'center',
  },
  examplesContainer: {
    borderRadius: 10,
    padding: 10,
  },
  examplesTitle: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  exampleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  exampleText: {
    fontSize: 12,
    lineHeight: 16,
    marginLeft: 6,
    flex: 1,
  },
  futureCard: {
    borderRadius: 20,
    padding: 25,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  futureHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  futureTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginLeft: 10,
  },
  futureText: {
    fontSize: 16,
    color: '#FFFFFF',
    lineHeight: 24,
    marginBottom: 20,
    opacity: 0.95,
  },
  futureList: { marginLeft: 10 },
  futureListItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  futureListItemText: {
    fontSize: 15,
    color: '#FFFFFF',
    marginLeft: 10,
    opacity: 0.9,
    flex: 1,
    lineHeight: 20,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  modalContent: {
    width: '100%',
    maxWidth: 500,
    borderRadius: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 25,
    paddingBottom: 15,
    borderBottomWidth: 1,
  },
  modalTitleContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
    marginRight: 15,
  },
  modalIcon: { fontSize: 36, marginRight: 15 },
  modelModalIcon: {
    fontSize: 36,
    marginRight: 15,
    marginTop: 2,
  },
  modalTitleWrapper: { flex: 1 },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  modalCategoryWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  modalCategory: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
  },
  modalCategoryText: { fontSize: 12, fontWeight: '600' },
  modalVerified: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalVerifiedText: {
    fontSize: 12,
    marginLeft: 4,
    fontWeight: '600',
  },
  modalCloseButton: { padding: 5 },
  modalBody: { padding: 25 },
  modalDescription: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 20,
  },
  modalDetails: {
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  detailItem: { alignItems: 'center', flex: 1 },
  detailLabel: {
    fontSize: 12,
    marginTop: 6,
    marginBottom: 4,
  },
  detailValue: { fontSize: 16, fontWeight: '600' },
  impactContainer: { borderTopWidth: 1, paddingTop: 15 },
  impactTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  impactText: { fontSize: 15, lineHeight: 22 },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  modalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    flex: 0.48,
  },
  modalButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  noWebsite: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    flex: 0.48,
  },
  noWebsiteText: { fontSize: 14, marginLeft: 8 },
  successStory: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
  },
  successStoryText: {
    fontSize: 15,
    fontWeight: '600',
    marginLeft: 10,
    flex: 1,
  },
  examplesSection: { marginBottom: 20 },
  examplesSectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  exampleDetailItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  exampleNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    marginTop: 2,
  },
  exampleNumberText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  exampleDetailText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
  },
  modelTips: {
    borderRadius: 10,
    padding: 15,
    marginTop: 10,
  },
  tipsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  tipsText: { fontSize: 14, lineHeight: 20 },
});