export type UserRole = 'USER' | 'ADMIN';
export type PlanCode = 'FREE' | 'PREMIUM';
export type LetterStatus = 'DRAFT' | 'PUBLISHED' | 'SCHEDULED';
export type SurpriseType =
  | 'NONE'
  | 'SCHEDULED'
  | 'TIME_CAPSULE'
  | 'OPEN_WHEN_SAD'
  | 'OPEN_WHEN_MISS'
  | 'NEXT_ANNIVERSARY'
  | 'MEMORY_BOX'
  | 'CUSTOM_OPEN_WHEN';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  coupleId: string | null;
  partnerSlot: number | null;
  avatarUrl: string | null;
}

export interface CoupleMember {
  id: string;
  name: string;
  email?: string;
  partnerSlot: number | null;
  avatarUrl: string | null;
}

export interface Couple {
  id: string;
  slug: string;
  inviteCode: string;
  partner1Name: string;
  partner2Name: string;
  partner1Nickname: string | null;
  partner2Nickname: string | null;
  partner1AvatarUrl: string | null;
  partner2AvatarUrl: string | null;
  coverPhotoUrl: string | null;
  relationshipStartDate: string;
  storyDescription: string;
  romanticQuote: string;
  themePreset: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  defaultLetterStyle: string;
  homeLayout: 'romantic-hero' | 'polaroid-album' | 'minimal-editorial';
  backgroundMusicUrl: string | null;
  backgroundMusicTitle: string | null;
  isPublicPreview: boolean;
  storageUsedBytes: number;
  members?: CoupleMember[];
}

export interface CoupleEntitlements {
  planCode: PlanCode;
  planName: string;
  maxPhotos: number;
  maxStorageBytes: number;
  maxAiLettersMonth: number;
  allowAi: boolean;
  allowScheduledLetters: boolean;
  allowCustomThemes: boolean;
  allowMusic: boolean;
  allowFullTimeline: boolean;
  photosCount: number;
  storageUsedBytes: number;
  aiLettersUsedMonth: number;
}

export interface PlatformBranding {
  siteName: string;
  tagline: string;
  logoEmoji: string;
  primaryBrandColor: string;
  allowRegistrations: boolean;
  maintenanceMode: boolean;
  defaultMaxStorageMb?: number;
  featureFlagsJson?: string;
}

export interface Letter {
  id: string;
  coupleId: string;
  authorId: string;
  title: string;
  content: string;
  category: string;
  paperStyle: string;
  letterDate: string;
  status: LetterStatus;
  isFavorite: boolean;
  generatedByAi: boolean;
  photoUrl: string | null;
  unlockAt: string | null;
  surpriseType: SurpriseType;
  surprisePrompt: string | null;
  openedAt: string | null;
  isLocked?: boolean;
  createdAt: string;
  author?: { id: string; name: string; avatarUrl: string | null };
}

export interface Album {
  id: string;
  title: string;
  description: string | null;
  _count?: { photos: number };
}

export interface Photo {
  id: string;
  albumId: string | null;
  imageUrl: string;
  caption: string | null;
  takenAt: string;
  isFavorite: boolean;
  fileSizeBytes: number;
  album?: { id: string; title: string } | null;
  uploadedBy?: { id: string; name: string };
}

export interface ImportantDate {
  id: string;
  title: string;
  dateType: string;
  eventDate: string;
  isRecurring: boolean;
  notes: string | null;
}

export interface TimelineEvent {
  id: string;
  title: string;
  eventDate: string;
  description: string;
  shortMessage: string | null;
  photoUrl: string | null;
}

export interface Plan {
  id: string;
  code: PlanCode;
  name: string;
  description: string;
  priceMonthlyCents: number;
  priceYearlyCents: number;
  maxPhotos: number;
  maxStorageMb: number;
  maxAiLettersMonth: number;
  allowAi: boolean;
  allowScheduledLetters: boolean;
  allowCustomThemes: boolean;
  allowMusic: boolean;
  allowFullTimeline: boolean;
  isActive: boolean;
}
