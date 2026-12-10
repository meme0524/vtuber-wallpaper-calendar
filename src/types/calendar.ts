export type TemplateId = 'frosted-glass' | 'magazine-floating' | 'pop-deco';

export type FontId =
  | 'noto-sans'
  | 'mplus-rounded'
  | 'shippori-mincho'
  | 'zen-kaku'
  | 'mochiy-pop';

export type AspectRatioId = '9:19.5' | '9:16';

export type BackdropMode = 'auto-gradient' | 'solid' | 'blurred-cover' | 'custom-image';

export type BackdropBlurLevel = 'none' | 'soft' | 'strong';

export type ToneMode = 'dark' | 'light';

export type LabelLanguage = 'en' | 'ja';

export type WeekStart = 'sun' | 'mon';

export type CalendarPosition = 'bottom' | 'middle' | 'upper';

export type HeaderAlign = 'left' | 'center' | 'right';

export type NamePlacement = 'auto' | 'header-left' | 'header-right' | 'above-card' | 'footer';

export type CardOpacityPreset = 'soft' | 'medium' | 'solid';

export type LogoPlacement = 'inside-header' | 'above-card';

export type LogoSize = 'sm' | 'md' | 'lg';

export interface DateMark {
  day: number;
  icon: string;
  label: string;
  color?: string;
}

export type MonthlyMarksMap = Record<string, Record<number, DateMark>>;

export interface ImageTransform {
  offsetX: number; // normalized fraction of canvas width (-1 .. 1)
  offsetY: number; // normalized fraction of canvas height (-1 .. 1)
  scale: number; // multiplier relative to base fit scale (0.35 .. 3.0)
}

export interface StreamerProfile {
  channelName: string;
  handle: string;
  logoDataUrl: string | null;
  logoPlacement: LogoPlacement;
  logoSize: LogoSize;
}

export interface WallpaperStyle {
  template: TemplateId;
  font: FontId;
  aspectRatio: AspectRatioId;
  tone: ToneMode;
  labelLang: LabelLanguage;
  weekStart: WeekStart;
  showHolidays: boolean;
  showLegend: boolean;
  accentColor: string;
  backdropMode: BackdropMode;
  backdropBlur: BackdropBlurLevel;
  backdropSolidColor: string;
  backdropGradient: [string, string];
  calendarPosition: CalendarPosition;
  headerAlign: HeaderAlign;
  namePlacement: NamePlacement;
  cardOpacity: CardOpacityPreset;
}

export interface WallpaperState {
  year: number;
  month: number; // 1..12
  style: WallpaperStyle;
  profile: StreamerProfile;
  transform: ImageTransform;
  marks: Record<number, DateMark>;
}

export interface LoadedAssets {
  artwork: HTMLImageElement | null;
  logo: HTMLImageElement | null;
  backdropImage: HTMLImageElement | null;
}

export interface RenderOptions {
  showLockClock?: boolean;
  previewClockText?: string;
  previewDateText?: string;
}

export interface FontPreset {
  id: FontId;
  name: string;
  tagline: string;
  headingFamily: string;
  bodyFamily: string;
  loadSpecs: string[];
}

export const FONT_PRESETS: FontPreset[] = [
  {
    id: 'noto-sans',
    name: 'クリーン標準',
    tagline: '万能・読みやすい',
    headingFamily: '"Noto Sans JP", "Hiragino Sans", "Yu Gothic UI", sans-serif',
    bodyFamily: '"Noto Sans JP", "Hiragino Sans", "Yu Gothic UI", sans-serif',
    loadSpecs: ['700 48px "Noto Sans JP"', '500 32px "Noto Sans JP"'],
  },
  {
    id: 'mplus-rounded',
    name: '丸ゴシック',
    tagline: 'やわらかく親しみやすい',
    headingFamily: '"M PLUS Rounded 1c", "Hiragino Maru Gothic ProN", sans-serif',
    bodyFamily: '"M PLUS Rounded 1c", "Hiragino Maru Gothic ProN", sans-serif',
    loadSpecs: ['800 48px "M PLUS Rounded 1c"', '500 32px "M PLUS Rounded 1c"'],
  },
  {
    id: 'shippori-mincho',
    name: '上品明朝',
    tagline: '和風・大人系・幻想的',
    headingFamily: '"Shippori Mincho", "Hiragino Mincho ProN", "Yu Mincho", serif',
    bodyFamily: '"Shippori Mincho", "Hiragino Mincho ProN", "Yu Mincho", serif',
    loadSpecs: ['800 48px "Shippori Mincho"', '500 32px "Shippori Mincho"'],
  },
  {
    id: 'zen-kaku',
    name: 'モダン細身',
    tagline: 'クール・スタイリッシュ',
    headingFamily: '"Zen Kaku Gothic New", "Hiragino Sans", sans-serif',
    bodyFamily: '"Zen Kaku Gothic New", "Hiragino Sans", sans-serif',
    loadSpecs: ['900 48px "Zen Kaku Gothic New"', '500 32px "Zen Kaku Gothic New"'],
  },
  {
    id: 'mochiy-pop',
    name: 'ポップ見出し',
    tagline: '推し活・元気・特典感',
    headingFamily: '"Mochiy Pop One", "M PLUS Rounded 1c", sans-serif',
    bodyFamily: '"M PLUS Rounded 1c", "Noto Sans JP", sans-serif',
    loadSpecs: ['400 48px "Mochiy Pop One"', '700 32px "M PLUS Rounded 1c"'],
  },
];

export const ICON_PRESETS: Array<{ icon: string; name: string }> = [
  { icon: '🎂', name: '誕生日' },
  { icon: '✨', name: '記念日' },
  { icon: '📺', name: '特別配信' },
  { icon: '🎤', name: '歌枠' },
  { icon: '🎄', name: 'イベント' },
  { icon: '❤️', name: '推し日' },
  { icon: '🎁', name: '特典配布' },
  { icon: '🎉', name: 'お祝い' },
];

export const ASPECT_RATIOS: Record<
  AspectRatioId,
  { width: number; height: number; label: string; shortLabel: string }
> = {
  '9:19.5': {
    width: 1290,
    height: 2796,
    label: '9:19.5（現行スマホ標準）',
    shortLabel: '9:19.5',
  },
  '9:16': {
    width: 1080,
    height: 1920,
    label: '9:16（標準縦長）',
    shortLabel: '9:16',
  },
};

export const DEFAULT_STYLE: WallpaperStyle = {
  template: 'frosted-glass',
  font: 'noto-sans',
  aspectRatio: '9:19.5',
  tone: 'dark',
  labelLang: 'en',
  weekStart: 'sun',
  showHolidays: true,
  showLegend: true,
  accentColor: '#ff7eb6',
  backdropMode: 'auto-gradient',
  backdropBlur: 'none',
  backdropSolidColor: '#1f1c38',
  backdropGradient: ['#1d1b3a', '#432e6e'],
  calendarPosition: 'bottom',
  headerAlign: 'left',
  namePlacement: 'auto',
  cardOpacity: 'medium',
};

export const DEFAULT_PROFILE: StreamerProfile = {
  channelName: 'Aoi Ch.',
  handle: '@aoi_vtuber',
  logoDataUrl: null,
  logoPlacement: 'inside-header',
  logoSize: 'md',
};

export const DEFAULT_TRANSFORM: ImageTransform = {
  offsetX: 0,
  offsetY: -0.04,
  scale: 1,
};

export function getFontPreset(id: FontId): FontPreset {
  return FONT_PRESETS.find((f) => f.id === id) ?? FONT_PRESETS[0];
}
