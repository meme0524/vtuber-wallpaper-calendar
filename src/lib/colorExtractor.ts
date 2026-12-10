export interface GradientCandidate {
  id: string;
  label: string;
  colors: [string, string];
  tone: 'dark' | 'light';
}

export interface ExtractedPalette {
  swatches: string[];
  accent: string;
  gradient: [string, string];
  gradients: GradientCandidate[];
  solidBackdrop: string;
  hasTransparency: boolean;
  recommendedTone: 'dark' | 'light';
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }

  return { h, s, l };
}

export function hslToHex(h: number, s: number, l: number): string {
  const hn = ((h % 360) + 360) % 360;
  const sn = Math.max(0, Math.min(1, s));
  const ln = Math.max(0, Math.min(1, l));
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hn < 60) {
    r = c;
    g = x;
  } else if (hn < 120) {
    r = x;
    g = c;
  } else if (hn < 180) {
    g = c;
    b = x;
  } else if (hn < 240) {
    g = x;
    b = c;
  } else if (hn < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

export function hexWithAlpha(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
}

interface Bucket {
  rSum: number;
  gSum: number;
  bSum: number;
  count: number;
  satWeight: number;
}

export function extractPaletteFromImageData(data: Uint8ClampedArray): ExtractedPalette {
  const buckets = new Map<string, Bucket>();
  let totalPixels = 0;
  let transparentPixels = 0;
  let lumSum = 0;
  let opaqueCount = 0;

  for (let i = 0; i < data.length; i += 4) {
    totalPixels++;
    const a = data[i + 3];
    if (a < 128) {
      transparentPixels++;
      continue;
    }
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    opaqueCount++;
    lumSum += (0.299 * r + 0.587 * g + 0.114 * b) / 255;

    // Quantize into 5-bit buckets (step 32)
    const qr = r >> 5;
    const qg = g >> 5;
    const qb = b >> 5;
    const key = `${qr}-${qg}-${qb}`;
    const hsl = rgbToHsl(r, g, b);
    const satBoost = 0.25 + hsl.s * 1.8 * (1 - Math.abs(hsl.l - 0.52) * 1.2);
    const existing = buckets.get(key);
    if (existing) {
      existing.rSum += r;
      existing.gSum += g;
      existing.bSum += b;
      existing.count += 1;
      existing.satWeight += Math.max(0.1, satBoost);
    } else {
      buckets.set(key, {
        rSum: r,
        gSum: g,
        bSum: b,
        count: 1,
        satWeight: Math.max(0.1, satBoost),
      });
    }
  }

  const hasTransparency = totalPixels > 0 && transparentPixels / totalPixels > 0.04;
  if (opaqueCount === 0) {
    const fallbackGradients: GradientCandidate[] = [
      { id: 'deep', label: 'ディープ', colors: ['#1d1b3a', '#432e6e'], tone: 'dark' },
      { id: 'pastel', label: 'パステル', colors: ['#e4ecff', '#f7dff2'], tone: 'light' },
      { id: 'bicolor', label: 'バイカラー', colors: ['#3b4999', '#9b58b5'], tone: 'dark' },
      { id: 'clear', label: 'クリア', colors: ['#f2f4fa', '#dce3f0'], tone: 'light' },
      { id: 'night-aurora', label: '夜空', colors: ['#141937', '#352a68'], tone: 'dark' },
      { id: 'dream-sunset', label: 'ドリーミー', colors: ['#ffd6e8', '#c8dcff'], tone: 'light' },
    ];
    return {
      swatches: ['#ff7eb6', '#7aa7ff', '#ffd166', '#9b7eff'],
      accent: '#ff7eb6',
      gradient: fallbackGradients[0].colors,
      gradients: fallbackGradients,
      solidBackdrop: '#211e3f',
      hasTransparency: true,
      recommendedTone: 'dark',
    };
  }

  const avgLum = lumSum / opaqueCount;
  const ranked = Array.from(buckets.values())
    .map((b) => {
      const r = b.rSum / b.count;
      const g = b.gSum / b.count;
      const bl = b.bSum / b.count;
      const hsl = rgbToHsl(r, g, bl);
      return {
        r,
        g,
        b: bl,
        hsl,
        score: b.satWeight * Math.sqrt(b.count),
      };
    })
    .sort((a, b) => b.score - a.score);

  const chosen: typeof ranked = [];
  for (const cand of ranked) {
    const tooClose = chosen.some((c) => {
      const dr = c.r - cand.r;
      const dg = c.g - cand.g;
      const db = c.b - cand.b;
      return Math.sqrt(dr * dr + dg * dg + db * db) < 58;
    });
    if (!tooClose) {
      chosen.push(cand);
    }
    if (chosen.length >= 4) break;
  }

  const primary = chosen[0] ?? ranked[0];
  const secondary = chosen[1] ?? primary;

  // Build vibrant readable accent swatches
  const swatches: string[] = [];
  for (const c of chosen) {
    const boosted = hslToHex(
      c.hsl.h,
      Math.max(0.5, Math.min(0.92, c.hsl.s + 0.15)),
      Math.max(0.5, Math.min(0.72, c.hsl.l))
    );
    if (!swatches.includes(boosted)) swatches.push(boosted);
  }
  const fallbackSwatches = ['#ff7eb6', '#69b4ff', '#ffb86c', '#a78bfa'];
  for (const fb of fallbackSwatches) {
    if (swatches.length >= 4) break;
    if (!swatches.includes(fb)) swatches.push(fb);
  }

  // Build 4 artwork-derived gradient candidates + 2 versatile VTuber classics
  const h1 = primary.hsl.h;
  const h2 = secondary === primary ? (h1 + 36) % 360 : secondary.hsl.h;
  const sBase = Math.max(0.28, Math.min(0.68, primary.hsl.s * 0.85 + 0.12));

  const deepColors: [string, string] = [
    hslToHex(h1, Math.max(0.32, Math.min(0.62, sBase)), 0.15),
    hslToHex(h2, Math.max(0.36, Math.min(0.68, sBase + 0.08)), 0.29),
  ];
  const pastelColors: [string, string] = [
    hslToHex(h1, Math.max(0.45, Math.min(0.75, sBase + 0.12)), 0.9),
    hslToHex((h1 + 32) % 360, Math.max(0.48, Math.min(0.78, sBase + 0.16)), 0.81),
  ];
  const bicolorColors: [string, string] = [
    hslToHex(h1, Math.max(0.55, Math.min(0.84, sBase + 0.22)), 0.34),
    hslToHex((h2 + 38) % 360, Math.max(0.58, Math.min(0.86, sBase + 0.24)), 0.56),
  ];
  const clearColors: [string, string] = [
    hslToHex(h1, 0.16, 0.95),
    hslToHex(h2, 0.22, 0.85),
  ];

  const gradients: GradientCandidate[] = [
    { id: 'deep', label: 'ディープ', colors: deepColors, tone: 'dark' },
    { id: 'pastel', label: 'パステル', colors: pastelColors, tone: 'light' },
    { id: 'bicolor', label: 'バイカラー', colors: bicolorColors, tone: 'dark' },
    { id: 'clear', label: 'クリア', colors: clearColors, tone: 'light' },
    { id: 'night-aurora', label: '夜空', colors: ['#141937', '#352a68'], tone: 'dark' },
    { id: 'dream-sunset', label: 'ドリーミー', colors: ['#ffd6e8', '#c8dcff'], tone: 'light' },
  ];

  // For bright transparent cutouts (e.g. white hoodie/pastel hair), deep provides crisp contrast;
  // for dark cutouts, pastel or deep also look great.
  const defaultGrad = hasTransparency
    ? avgLum > 0.58
      ? deepColors
      : pastelColors
    : avgLum > 0.65
      ? pastelColors
      : deepColors;

  const solidBackdrop = hslToHex(
    h1,
    Math.max(0.24, Math.min(0.52, primary.hsl.s * 0.65)),
    avgLum > 0.65 ? 0.2 : 0.24
  );

  return {
    swatches,
    accent: swatches[0],
    gradient: defaultGrad,
    gradients,
    solidBackdrop,
    hasTransparency,
    recommendedTone: avgLum > 0.64 ? 'light' : 'dark',
  };
}

export function extractPaletteFromImage(img: HTMLImageElement): ExtractedPalette {
  const sampleSize = 72;
  const canvas = document.createElement('canvas');
  canvas.width = sampleSize;
  canvas.height = sampleSize;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return extractPaletteFromImageData(new Uint8ClampedArray());
  }
  ctx.clearRect(0, 0, sampleSize, sampleSize);
  ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
  const imgData = ctx.getImageData(0, 0, sampleSize, sampleSize).data;
  canvas.width = 0;
  canvas.height = 0;
  return extractPaletteFromImageData(imgData);
}
