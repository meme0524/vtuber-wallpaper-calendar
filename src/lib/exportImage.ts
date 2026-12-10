import { ASPECT_RATIOS, type LoadedAssets, type WallpaperState } from '../types/calendar';
import { ensureFontLoaded } from './fontLoader';
import { renderWallpaper } from './renderer';

export interface ExportResult {
  blob: Blob;
  objectUrl: string;
  filename: string;
  width: number;
  height: number;
}

export function isMobileOrIOSBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isMobile = /Android|Mobile|Line|Twitter|Discord|Instagram/i.test(ua);
  return isIOS || isMobile;
}

export function canShareFile(file: File): boolean {
  if (typeof navigator === 'undefined') return false;
  if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
    return false;
  }
  try {
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

export async function generateWallpaperPng(
  state: WallpaperState,
  assets: LoadedAssets
): Promise<ExportResult> {
  await ensureFontLoaded(state.style.font);

  const dims = ASPECT_RATIOS[state.style.aspectRatio];
  const canvas = document.createElement('canvas');
  canvas.width = dims.width;
  canvas.height = dims.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('画像書き出し用のキャンバスを作成できませんでした。');
  }

  try {
    renderWallpaper(ctx, dims.width, dims.height, state, assets, {
      showLockClock: false,
    });

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) resolve(result);
          else reject(new Error('PNG画像の生成に失敗しました。'));
        },
        'image/png',
        1
      );
    });

    const mm = String(state.month).padStart(2, '0');
    const filename = `wallpaper-calendar-${state.year}-${mm}.png`;
    const objectUrl = URL.createObjectURL(blob);

    return {
      blob,
      objectUrl,
      filename,
      width: dims.width,
      height: dims.height,
    };
  } finally {
    // Explicitly release offscreen WebKit/iOS Canvas buffer memory
    canvas.width = 0;
    canvas.height = 0;
  }
}

export function triggerDirectDownload(objectUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function shareWallpaperBlob(blob: Blob, filename: string): Promise<boolean> {
  const file = new File([blob], filename, { type: 'image/png' });
  if (!canShareFile(file)) return false;
  try {
    await navigator.share({
      files: [file],
      title: '待ち受けカレンダー',
    });
    return true;
  } catch (err) {
    // User cancelled share sheet is not a fatal error
    if (err instanceof Error && err.name === 'AbortError') {
      return true;
    }
    return false;
  }
}
