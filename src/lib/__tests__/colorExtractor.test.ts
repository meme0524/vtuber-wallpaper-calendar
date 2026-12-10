import { describe, expect, it } from 'vitest';
import { extractPaletteFromImageData } from '../colorExtractor';

describe('colorExtractor', () => {
  it('ignores transparent pixels and detects transparency for PNG cutouts', () => {
    // 10 pixels: 6 transparent (green noise that must be ignored), 4 opaque pink
    const pixels = new Uint8ClampedArray(10 * 4);
    for (let i = 0; i < 6; i++) {
      pixels[i * 4] = 0;
      pixels[i * 4 + 1] = 255;
      pixels[i * 4 + 2] = 0;
      pixels[i * 4 + 3] = 0; // fully transparent
    }
    for (let i = 6; i < 10; i++) {
      pixels[i * 4] = 240;
      pixels[i * 4 + 1] = 90;
      pixels[i * 4 + 2] = 160;
      pixels[i * 4 + 3] = 255;
    }

    const palette = extractPaletteFromImageData(pixels);
    expect(palette.hasTransparency).toBe(true);
    expect(palette.swatches).toHaveLength(4);
    expect(palette.accent).toMatch(/^#[0-9a-f]{6}$/i);
    expect(palette.gradient[0]).toMatch(/^#[0-9a-f]{6}$/i);
    expect(palette.gradient[1]).toMatch(/^#[0-9a-f]{6}$/i);
    expect(palette.gradients).toHaveLength(6);
    for (const cand of palette.gradients) {
      expect(cand.colors[0]).toMatch(/^#[0-9a-f]{6}$/i);
      expect(cand.colors[1]).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it('recommends light tone for bright pastel images and dark tone for night images', () => {
    const bright = new Uint8ClampedArray(16 * 4);
    for (let i = 0; i < 16; i++) {
      bright[i * 4] = 245;
      bright[i * 4 + 1] = 230;
      bright[i * 4 + 2] = 240;
      bright[i * 4 + 3] = 255;
    }
    expect(extractPaletteFromImageData(bright).recommendedTone).toBe('light');
    expect(extractPaletteFromImageData(bright).hasTransparency).toBe(false);

    const dark = new Uint8ClampedArray(16 * 4);
    for (let i = 0; i < 16; i++) {
      dark[i * 4] = 25;
      dark[i * 4 + 1] = 28;
      dark[i * 4 + 2] = 60;
      dark[i * 4 + 3] = 255;
    }
    expect(extractPaletteFromImageData(dark).recommendedTone).toBe('dark');
  });
});
