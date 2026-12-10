import { getFontPreset, type FontId } from '../types/calendar';

const loadedFonts = new Set<FontId>();

export async function ensureFontLoaded(fontId: FontId, timeoutMs = 2500): Promise<boolean> {
  if (loadedFonts.has(fontId)) return true;
  if (typeof document === 'undefined' || !('fonts' in document)) {
    return false;
  }

  const preset = getFontPreset(fontId);
  try {
    const loads = preset.loadSpecs.map((spec) =>
      document.fonts.load(spec, '2026年12月日月火水木金土DECEMBER0123456789あいう')
    );
    await Promise.race([
      Promise.all(loads).then(() => document.fonts.ready),
      new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
    ]);
    loadedFonts.add(fontId);
    return true;
  } catch {
    return false;
  }
}
