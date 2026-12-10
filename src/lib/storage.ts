import {
  DEFAULT_PROFILE,
  DEFAULT_STYLE,
  type MonthlyMarksMap,
  type StreamerProfile,
  type WallpaperStyle,
} from '../types/calendar';

export const STORAGE_KEYS = {
  profile: 'vtuber-cal:v1:profile',
  style: 'vtuber-cal:v1:style',
  marks: 'vtuber-cal:v1:marks',
} as const;

export interface StorageSaveResult {
  ok: boolean;
  error?: string;
}

function safeParse<T>(raw: string | null): Partial<T> | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return parsed as Partial<T>;
    }
    return null;
  } catch {
    return null;
  }
}

export function loadProfile(storage: Pick<Storage, 'getItem'> = localStorage): StreamerProfile {
  try {
    const parsed = safeParse<StreamerProfile>(storage.getItem(STORAGE_KEYS.profile));
    if (!parsed) return { ...DEFAULT_PROFILE };
    return {
      ...DEFAULT_PROFILE,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export function saveProfile(
  profile: StreamerProfile,
  storage: Pick<Storage, 'setItem'> = localStorage
): StorageSaveResult {
  try {
    storage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: '保存容量の上限を超えました。ロゴ画像を少し軽くしてお試しください。',
    };
  }
}

export function loadStyle(storage: Pick<Storage, 'getItem'> = localStorage): WallpaperStyle {
  try {
    const parsed = safeParse<WallpaperStyle>(storage.getItem(STORAGE_KEYS.style));
    if (!parsed) return { ...DEFAULT_STYLE };
    return {
      ...DEFAULT_STYLE,
      ...parsed,
      backdropMode:
        parsed.backdropMode === 'custom-image'
          ? 'auto-gradient'
          : (parsed.backdropMode ?? DEFAULT_STYLE.backdropMode),
      backdropGradient:
        Array.isArray(parsed.backdropGradient) && parsed.backdropGradient.length === 2
          ? [String(parsed.backdropGradient[0]), String(parsed.backdropGradient[1])]
          : DEFAULT_STYLE.backdropGradient,
    };
  } catch {
    return { ...DEFAULT_STYLE };
  }
}

export function saveStyle(
  style: WallpaperStyle,
  storage: Pick<Storage, 'setItem'> = localStorage
): StorageSaveResult {
  try {
    storage.setItem(STORAGE_KEYS.style, JSON.stringify(style));
    return { ok: true };
  } catch {
    return { ok: false, error: 'デザイン設定の自動保存に失敗しました。' };
  }
}

export function loadAllMarks(storage: Pick<Storage, 'getItem'> = localStorage): MonthlyMarksMap {
  try {
    const parsed = safeParse<MonthlyMarksMap>(storage.getItem(STORAGE_KEYS.marks));
    if (!parsed) return {};
    return parsed as MonthlyMarksMap;
  } catch {
    return {};
  }
}

export function saveAllMarks(
  marks: MonthlyMarksMap,
  storage: Pick<Storage, 'setItem'> = localStorage
): StorageSaveResult {
  try {
    storage.setItem(STORAGE_KEYS.marks, JSON.stringify(marks));
    return { ok: true };
  } catch {
    return { ok: false, error: '予定マークの保存に失敗しました。' };
  }
}

export async function resizeLogoToDataUrl(file: File, maxDimension = 512): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageFromUrl(objectUrl);
    const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
    const h = Math.max(1, Math.round((img.naturalHeight || 1) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas context unavailable');
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const dataUrl = canvas.toDataURL('image/png');
    canvas.width = 0;
    canvas.height = 0;
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function loadImageFromUrl(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('画像の読み込みに失敗しました。'));
    img.src = src;
  });
}
