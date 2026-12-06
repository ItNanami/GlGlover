export type EntityMode = 'VESSEL // 1:1' | 'LIMINAL // OPW';

export type AnomalyClass = 'Safe' | 'Euclid' | 'Seraphic';

export type RealityTheme = 'daylight' | 'risograph' | 'midnight';

export type BgmPreset = 'seraphic-chime' | 'dusk-organ' | 'rain-wire';

export type SvgArtVariant =
  | 'chrome-signage'
  | 'klein-wings'
  | 'riso-ophanim'
  | 'ocular-semaphore'
  | 'pole-labyrinth'
  | 'seraph-sigil';

export type ImageFitMode = 'cover' | 'contain';

export interface DisplayImageSettings {
  posX: number; // 0..100
  posY: number; // 0..100
  scale: number; // 100..250
  fit: ImageFitMode;
}

export interface Entity {
  id: string; // e.g., "#SRPH-042"
  name: string;
  jpSubtitle?: string;
  mode: EntityMode;
  anomalyClass: AnomalyClass;
  syncRate: number;
  tagline: string;
  appearance: string;
  personality: string;
  lore: string;
  greeting: string;
  secretThought?: string;
  author: string;
  coordinates: string;
  tags: string[];
  avatarUrl?: string;
  avatarPosX?: number;
  avatarPosY?: number;
  avatarScale?: number;
  avatarFit?: ImageFitMode;
  videoUrl?: string;
  aiStudioUrl?: string;
  guideDocUrl?: string;
  svgArtVariant?: SvgArtVariant;
  isPublished?: boolean;
  ownerId?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface EntityDraft {
  name: string;
  jpSubtitle?: string;
  mode: EntityMode;
  anomalyClass: AnomalyClass;
  syncRate: number;
  tagline: string;
  appearance: string;
  personality: string;
  lore: string;
  greeting: string;
  secretThought?: string;
  author: string;
  coordinates?: string;
  tags: string[];
  avatarUrl?: string;
  avatarPosX?: number;
  avatarPosY?: number;
  avatarScale?: number;
  avatarFit?: ImageFitMode;
  videoUrl?: string;
  aiStudioUrl?: string;
  guideDocUrl?: string;
  svgArtVariant?: SvgArtVariant;
}

export interface SiteConfig {
  brandTitle: string;
  brandSubtitle: string;
  gateHeadline: string;
  gateSubtext: string;
  gateButtonLabel: string;
  heroHeadline: string;
  heroDescription: string;
  footerNote: string;
  defaultTheme: RealityTheme;
  bgmPreset: BgmPreset;
  bgmVolume: number;
  customTags: string[];
  guideDocUrl?: string;
  aiStudioUrl?: string;
  gateDisplayImageUrl?: string;
  gateDisplayPosX?: number;
  gateDisplayPosY?: number;
  gateDisplayScale?: number;
  heroDisplayImageUrl?: string;
  heroDisplayPosX?: number;
  heroDisplayPosY?: number;
  heroDisplayScale?: number;
}

export interface FilterCriteria {
  modeTab: 'ALL' | EntityMode;
  anomalyFilter?: AnomalyClass | null;
  searchQuery: string;
  selectedTags: string[];
}
