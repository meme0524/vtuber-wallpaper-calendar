import { buildMonthGrid, getMonthTitle, getWeekdayHeaders } from './calendarMath';
import { hexWithAlpha } from './colorExtractor';
import {
  getFontPreset,
  type CardOpacityPreset,
  type DateMark,
  type HeaderAlign,
  type ImageTransform,
  type LoadedAssets,
  type LogoSize,
  type NamePlacement,
  type RenderOptions,
  type WallpaperState,
} from '../types/calendar';

export type ResolvedNameSlot =
  | 'header-left'
  | 'header-right'
  | 'header-stacked'
  | 'above-card'
  | 'footer';

export function resolveNameSlot(
  headerAlign: HeaderAlign,
  namePlacement: NamePlacement
): ResolvedNameSlot {
  if (namePlacement === 'above-card') return 'above-card';
  if (namePlacement === 'footer') return 'footer';
  if (namePlacement === 'auto') {
    if (headerAlign === 'left') return 'header-right';
    if (headerAlign === 'right') return 'header-left';
    return 'footer';
  }
  if (namePlacement === 'header-left') {
    return headerAlign === 'left' ? 'header-stacked' : 'header-left';
  }
  // header-right
  return headerAlign === 'right' ? 'header-stacked' : 'header-right';
}

export interface FitDimensions {
  canvasWidth: number;
  canvasHeight: number;
  imageWidth: number;
  imageHeight: number;
}

export interface CoverRect {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}

export function computeCoverRect(
  canvasWidth: number,
  canvasHeight: number,
  imageWidth: number,
  imageHeight: number,
  overscan = 1
): CoverRect {
  if (canvasWidth <= 0 || canvasHeight <= 0 || imageWidth <= 0 || imageHeight <= 0) {
    return { dx: 0, dy: 0, dw: Math.max(0, canvasWidth), dh: Math.max(0, canvasHeight) };
  }
  const scale = Math.max(canvasWidth / imageWidth, canvasHeight / imageHeight) * overscan;
  const dw = imageWidth * scale;
  const dh = imageHeight * scale;
  return {
    dx: (canvasWidth - dw) / 2,
    dy: (canvasHeight - dh) / 2,
    dw,
    dh,
  };
}

export function computeCoverTransform(): ImageTransform {
  return { offsetX: 0, offsetY: 0, scale: 1 };
}

export function computePortraitTopTransform(): ImageTransform {
  return { offsetX: 0, offsetY: -0.06, scale: 1.04 };
}

export function computeContainTransform(dims: FitDimensions): ImageTransform {
  const { canvasWidth, canvasHeight, imageWidth, imageHeight } = dims;
  if (imageWidth <= 0 || imageHeight <= 0 || canvasWidth <= 0 || canvasHeight <= 0) {
    return { offsetX: 0, offsetY: 0, scale: 1 };
  }
  const coverScale = Math.max(canvasWidth / imageWidth, canvasHeight / imageHeight);
  const containScale = Math.min(canvasWidth / imageWidth, canvasHeight / imageHeight);
  const ratio = Math.max(0.35, Math.min(1, containScale / coverScale));
  return {
    offsetX: 0,
    offsetY: -0.08,
    scale: Number(ratio.toFixed(3)),
  };
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function getOpacityAlpha(
  preset: CardOpacityPreset,
  template: WallpaperState['style']['template'],
  tone: WallpaperState['style']['tone']
): number {
  if (template === 'frosted-glass') {
    if (tone === 'light') {
      return preset === 'soft' ? 0.56 : preset === 'medium' ? 0.72 : 0.86;
    }
    return preset === 'soft' ? 0.36 : preset === 'medium' ? 0.54 : 0.74;
  }
  if (template === 'magazine-floating') {
    return preset === 'soft' ? 0.66 : preset === 'medium' ? 0.82 : 0.94;
  }
  // pop-deco
  return preset === 'soft' ? 0.82 : preset === 'medium' ? 0.92 : 0.98;
}

function getLogoMultiplier(size: LogoSize): number {
  if (size === 'sm') return 0.76;
  if (size === 'lg') return 1.32;
  return 1.0;
}

function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: WallpaperState,
  assets: LoadedAssets
): void {
  const { backdropMode, backdropBlur, backdropGradient, backdropSolidColor, accentColor, tone } =
    state.style;
  const { artwork, backdropImage } = assets;

  if (backdropMode === 'custom-image' && backdropImage && backdropImage.naturalWidth > 0) {
    if (backdropBlur === 'none') {
      const rect = computeCoverRect(
        width,
        height,
        backdropImage.naturalWidth,
        backdropImage.naturalHeight
      );
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(backdropImage, rect.dx, rect.dy, rect.dw, rect.dh);
      ctx.restore();
      return;
    }

    const off = document.createElement('canvas');
    const tinyW = backdropBlur === 'strong' ? 140 : 280;
    const tinyH = Math.max(120, Math.round((height / width) * tinyW));
    off.width = tinyW;
    off.height = tinyH;
    const octx = off.getContext('2d');
    if (octx) {
      const overscan = backdropBlur === 'strong' ? 1.12 : 1.06;
      const rect = computeCoverRect(
        tinyW,
        tinyH,
        backdropImage.naturalWidth,
        backdropImage.naturalHeight,
        overscan
      );
      octx.save();
      if ('filter' in octx) {
        octx.filter = backdropBlur === 'strong' ? 'blur(7px)' : 'blur(3.5px)';
      }
      octx.drawImage(backdropImage, rect.dx, rect.dy, rect.dw, rect.dh);
      octx.restore();

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(off, 0, 0, width, height);
      ctx.restore();
    }
    off.width = 0;
    off.height = 0;
    return;
  }

  if (backdropMode === 'solid') {
    ctx.fillStyle = backdropSolidColor;
    ctx.fillRect(0, 0, width, height);
    return;
  }

  if (backdropMode === 'blurred-cover' && artwork && artwork.naturalWidth > 0) {
    const off = document.createElement('canvas');
    const tinyW = 120;
    const tinyH = Math.max(120, Math.round((height / width) * tinyW));
    off.width = tinyW;
    off.height = tinyH;
    const octx = off.getContext('2d');
    if (octx) {
      // Base fill first in case artwork is transparent PNG
      const baseGrad = octx.createLinearGradient(0, 0, 0, tinyH);
      baseGrad.addColorStop(0, backdropGradient[0]);
      baseGrad.addColorStop(1, backdropGradient[1]);
      octx.fillStyle = baseGrad;
      octx.fillRect(0, 0, tinyW, tinyH);

      const rect = computeCoverRect(tinyW, tinyH, artwork.naturalWidth, artwork.naturalHeight, 1.15);
      octx.save();
      if ('filter' in octx) {
        octx.filter = 'blur(8px)';
      }
      octx.drawImage(artwork, rect.dx, rect.dy, rect.dw, rect.dh);
      octx.restore();

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(off, 0, 0, width, height);
      ctx.fillStyle = tone === 'dark' ? 'rgba(10, 12, 24, 0.28)' : 'rgba(255, 255, 255, 0.24)';
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
    off.width = 0;
    off.height = 0;
    return;
  }

  // Default: auto-gradient with subtle harmonious aura glow
  const grad = ctx.createLinearGradient(0, 0, width * 0.25, height);
  grad.addColorStop(0, backdropGradient[0]);
  grad.addColorStop(1, backdropGradient[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(
    width * 0.5,
    height * 0.34,
    width * 0.04,
    width * 0.5,
    height * 0.34,
    width * 0.72
  );
  glow.addColorStop(0, hexWithAlpha(accentColor, tone === 'dark' ? 0.28 : 0.2));
  glow.addColorStop(1, hexWithAlpha(accentColor, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
}

function drawArtwork(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  transform: ImageTransform,
  artwork: HTMLImageElement | null
): void {
  if (!artwork || artwork.naturalWidth <= 0 || artwork.naturalHeight <= 0) return;

  const baseCoverScale = Math.max(width / artwork.naturalWidth, height / artwork.naturalHeight);
  const finalScale = baseCoverScale * transform.scale;
  const drawW = artwork.naturalWidth * finalScale;
  const drawH = artwork.naturalHeight * finalScale;
  const dx = width * 0.5 + transform.offsetX * width - drawW * 0.5;
  const dy = height * 0.5 + transform.offsetY * height - drawH * 0.5;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(artwork, dx, dy, drawW, drawH);
  ctx.restore();
}

function drawFrostedGlassCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  u: number,
  state: WallpaperState
): void {
  const { tone, cardOpacity, accentColor } = state.style;
  const alpha = getOpacityAlpha(cardOpacity, 'frosted-glass', tone);

  // Capture underlying canvas region and blur via downscaled offscreen buffer (Safari/WebKit safe)
  const blurCanvas = document.createElement('canvas');
  const downscale = 12;
  const bw = Math.max(24, Math.round(w / downscale));
  const bh = Math.max(24, Math.round(h / downscale));
  blurCanvas.width = bw;
  blurCanvas.height = bh;
  const bctx = blurCanvas.getContext('2d');
  if (bctx) {
    bctx.imageSmoothingEnabled = true;
    bctx.imageSmoothingQuality = 'high';
    if ('filter' in bctx) {
      bctx.filter = 'blur(4px)';
    }
    bctx.drawImage(ctx.canvas, x, y, w, h, 0, 0, bw, bh);
  }

  // Elevation shadow
  ctx.save();
  ctx.shadowColor = 'rgba(8, 10, 24, 0.34)';
  ctx.shadowBlur = 42 * u;
  ctx.shadowOffsetY = 14 * u;
  drawRoundedRectPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = tone === 'dark' ? 'rgba(14, 14, 28, 0.2)' : 'rgba(255, 255, 255, 0.25)';
  ctx.fill();
  ctx.restore();

  // Clipped frosted blur composite
  ctx.save();
  drawRoundedRectPath(ctx, x, y, w, h, radius);
  ctx.clip();

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(blurCanvas, 0, 0, bw, bh, x, y, w, h);

  // Translucent tint overlay
  const tintGrad = ctx.createLinearGradient(x, y, x, y + h);
  if (tone === 'dark') {
    tintGrad.addColorStop(0, `rgba(22, 20, 42, ${alpha})`);
    tintGrad.addColorStop(1, `rgba(14, 14, 30, ${Math.min(0.92, alpha + 0.1)})`);
  } else {
    tintGrad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
    tintGrad.addColorStop(1, `rgba(245, 246, 252, ${Math.min(0.96, alpha + 0.08)})`);
  }
  ctx.fillStyle = tintGrad;
  ctx.fillRect(x, y, w, h);

  // Subtle accent sheen at top edge
  const sheen = ctx.createLinearGradient(x, y, x + w, y + h * 0.45);
  sheen.addColorStop(0, hexWithAlpha(accentColor, tone === 'dark' ? 0.14 : 0.1));
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, w, h);

  ctx.restore();

  // Release offscreen memory
  blurCanvas.width = 0;
  blurCanvas.height = 0;

  // Crisp glass hairline border
  ctx.save();
  drawRoundedRectPath(ctx, x, y, w, h, radius);
  ctx.strokeStyle =
    tone === 'dark' ? 'rgba(255, 255, 255, 0.28)' : 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2.4 * u;
  ctx.stroke();
  ctx.restore();
}

function drawMagazineScrim(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cardY: number,
  u: number,
  state: WallpaperState
): void {
  const { tone, cardOpacity } = state.style;
  const maxAlpha = getOpacityAlpha(cardOpacity, 'magazine-floating', tone);
  const topY = Math.max(0, cardY - 240 * u);

  const grad = ctx.createLinearGradient(0, topY, 0, height);
  if (tone === 'dark') {
    grad.addColorStop(0, 'rgba(8, 12, 24, 0)');
    grad.addColorStop(0.28, `rgba(8, 12, 24, ${(maxAlpha * 0.56).toFixed(3)})`);
    grad.addColorStop(0.62, `rgba(8, 12, 24, ${(maxAlpha * 0.86).toFixed(3)})`);
    grad.addColorStop(1, `rgba(8, 12, 24, ${maxAlpha.toFixed(3)})`);
  } else {
    grad.addColorStop(0, 'rgba(252, 252, 255, 0)');
    grad.addColorStop(0.28, `rgba(252, 252, 255, ${(maxAlpha * 0.6).toFixed(3)})`);
    grad.addColorStop(0.62, `rgba(252, 252, 255, ${(maxAlpha * 0.88).toFixed(3)})`);
    grad.addColorStop(1, `rgba(252, 252, 255, ${maxAlpha.toFixed(3)})`);
  }

  ctx.save();
  ctx.fillStyle = grad;
  ctx.fillRect(0, topY, width, height - topY);
  ctx.restore();
}

function drawPopDecoCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  u: number,
  state: WallpaperState
): void {
  const { tone, cardOpacity, accentColor } = state.style;
  const alpha = getOpacityAlpha(cardOpacity, 'pop-deco', tone);

  ctx.save();
  ctx.shadowColor = hexWithAlpha(accentColor, 0.28);
  ctx.shadowBlur = 38 * u;
  ctx.shadowOffsetY = 14 * u;
  drawRoundedRectPath(ctx, x, y, w, h, radius);
  ctx.fillStyle =
    tone === 'dark'
      ? `rgba(34, 24, 52, ${alpha})`
      : `rgba(255, 253, 255, ${alpha})`;
  ctx.fill();
  ctx.restore();

  // Outer accent border
  ctx.save();
  drawRoundedRectPath(ctx, x, y, w, h, radius);
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 5 * u;
  ctx.stroke();

  // Subtle dashed inner stitch frame
  const inset = 12 * u;
  drawRoundedRectPath(ctx, x + inset, y + inset, w - inset * 2, h - inset * 2, radius - 10 * u);
  ctx.setLineDash([8 * u, 8 * u]);
  ctx.strokeStyle = hexWithAlpha(accentColor, 0.36);
  ctx.lineWidth = 2 * u;
  ctx.stroke();
  ctx.restore();
}

function buildLegendItems(marks: Record<number, DateMark>, month: number): Array<{ text: string; color?: string }> {
  return Object.values(marks)
    .filter((m) => m && (m.label.trim().length > 0 || m.icon.trim().length > 0))
    .sort((a, b) => a.day - b.day)
    .map((m) => {
      const iconPart = m.icon ? `${m.icon} ` : '● ';
      const labelPart = m.label.trim() ? ` ${m.label.trim()}` : '';
      return {
        text: `${iconPart}${month}/${m.day}${labelPart}`,
        color: m.color,
      };
    });
}

function drawLogoImage(
  ctx: CanvasRenderingContext2D,
  logo: HTMLImageElement,
  boxX: number,
  boxY: number,
  maxW: number,
  maxH: number,
  align: 'left' | 'center' | 'right',
  withShadow: boolean,
  u: number
): void {
  if (logo.naturalWidth <= 0 || logo.naturalHeight <= 0) return;
  const scale = Math.min(maxW / logo.naturalWidth, maxH / logo.naturalHeight);
  const dw = logo.naturalWidth * scale;
  const dh = logo.naturalHeight * scale;
  const dx =
    align === 'center'
      ? boxX + (maxW - dw) / 2
      : align === 'left'
        ? boxX
        : boxX + maxW - dw;
  const dy = boxY + (maxH - dh) / 2;

  ctx.save();
  if (withShadow) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 18 * u;
    ctx.shadowOffsetY = 4 * u;
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(logo, dx, dy, dw, dh);
  ctx.restore();
}

function drawLockScreenClockPreview(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  u: number,
  tone: WallpaperState['style']['tone'],
  options: RenderOptions
): void {
  const timeText = options.previewClockText ?? '21:00';
  const dateText = options.previewDateText ?? '12月10日 木曜日';
  const topBase = height * 0.095;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.shadowColor = tone === 'dark' ? 'rgba(0, 0, 0, 0.42)' : 'rgba(255, 255, 255, 0.65)';
  ctx.shadowBlur = 22 * u;
  ctx.shadowOffsetY = 4 * u;
  ctx.fillStyle = tone === 'dark' ? 'rgba(255, 255, 255, 0.94)' : 'rgba(30, 26, 46, 0.9)';

  ctx.font = `600 ${34 * u}px "Noto Sans JP", system-ui, sans-serif`;
  ctx.fillText(dateText, width / 2, topBase);

  ctx.font = `700 ${156 * u}px -apple-system, BlinkMacSystemFont, "SF Pro Display", "Noto Sans JP", sans-serif`;
  ctx.fillText(timeText, width / 2, topBase + 42 * u);

  // Subtle safe-zone hint pill
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  const pillText = 'ロック画面時計の目安（保存画像には入りません）';
  ctx.font = `600 ${21 * u}px "Noto Sans JP", system-ui, sans-serif`;
  const pillW = ctx.measureText(pillText).width + 40 * u;
  const pillH = 42 * u;
  const pillX = (width - pillW) / 2;
  const pillY = topBase + 216 * u;

  drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
  ctx.fillStyle = tone === 'dark' ? 'rgba(15, 17, 30, 0.45)' : 'rgba(255, 255, 255, 0.65)';
  ctx.fill();
  ctx.setLineDash([6 * u, 6 * u]);
  ctx.strokeStyle = tone === 'dark' ? 'rgba(255, 255, 255, 0.5)' : 'rgba(30, 26, 46, 0.35)';
  ctx.lineWidth = 2 * u;
  ctx.stroke();

  ctx.fillStyle = tone === 'dark' ? 'rgba(255, 255, 255, 0.92)' : 'rgba(30, 26, 46, 0.85)';
  ctx.textBaseline = 'middle';
  ctx.fillText(pillText, width / 2, pillY + pillH / 2 + 1 * u);
  ctx.restore();
}

export function renderWallpaper(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: WallpaperState,
  assets: LoadedAssets,
  options: RenderOptions = {}
): void {
  const u = width / 1000;
  const { style, profile, transform, year, month, marks } = state;
  const fontPreset = getFontPreset(style.font);
  const grid = buildMonthGrid(year, month, style.weekStart, style.showHolidays);
  const weekdays = getWeekdayHeaders(style.weekStart, style.labelLang);
  const monthTitle = getMonthTitle(year, month, style.labelLang);
  const legendItems = style.showLegend ? buildLegendItems(marks, month) : [];
  const hasHandle = profile.handle.trim().length > 0;
  const hasChannelName = profile.channelName.trim().length > 0;
  const hasBrand = Boolean(assets.logo) || hasChannelName;
  const isDark = style.tone === 'dark';

  const headerAlign: HeaderAlign = style.headerAlign ?? 'left';
  const effectiveNamePlacement: NamePlacement =
    style.namePlacement && style.namePlacement !== 'auto'
      ? style.namePlacement
      : assets.logo && profile.logoPlacement === 'above-card'
        ? 'above-card'
        : 'auto';
  const nameSlot = resolveNameSlot(headerAlign, effectiveNamePlacement);

  // Clear canvas
  ctx.clearRect(0, 0, width, height);

  // Layer 1: Backdrop
  drawBackdrop(ctx, width, height, state, assets);

  // Layer 2: Foreground artwork
  drawArtwork(ctx, width, height, transform, assets.artwork);

  // Compute calendar card geometry
  const padX = style.template === 'magazine-floating' ? 54 * u : 52 * u;
  const cardW = width - padX * 2;
  const innerX = style.template === 'magazine-floating' ? 14 * u : 42 * u;
  const innerTop = style.template === 'magazine-floating' ? 30 * u : 44 * u;
  const innerBottom = style.template === 'magazine-floating' ? 28 * u : 34 * u;
  const isStackedHeader = hasBrand && nameSlot === 'header-stacked';
  const headerH = isStackedHeader ? 124 * u : 82 * u;
  const weekdayH = 44 * u;
  const rowCount = grid.weeks.length;
  const rowH = (rowCount >= 6 ? 84 : 94) * u;
  const gridH = rowCount * rowH;

  // Estimate legend rows
  const contentW = cardW - innerX * 2;
  let legendRows: Array<Array<{ text: string; width: number; color?: string }>> = [];
  if (legendItems.length > 0) {
    ctx.save();
    ctx.font = `600 ${24 * u}px ${fontPreset.bodyFamily}`;
    const gap = 14 * u;
    const chipPadX = 20 * u;
    let currentRow: Array<{ text: string; width: number; color?: string }> = [];
    let currentWidth = 0;

    for (const item of legendItems.slice(0, 6)) {
      const measured = Math.min(contentW, ctx.measureText(item.text).width + chipPadX * 2);
      if (currentRow.length > 0 && currentWidth + gap + measured > contentW) {
        legendRows.push(currentRow);
        currentRow = [];
        currentWidth = 0;
        if (legendRows.length >= 2) break;
      }
      currentRow.push({ text: item.text, width: measured, color: item.color });
      currentWidth += (currentRow.length > 1 ? gap : 0) + measured;
    }
    if (currentRow.length > 0 && legendRows.length < 2) {
      legendRows.push(currentRow);
    }
    ctx.restore();
  }

  const legendH = legendRows.length > 0 ? 22 * u + legendRows.length * 46 * u : 0;
  const footerHasLogo = nameSlot === 'footer' && Boolean(assets.logo);
  const footerHasName = nameSlot === 'footer' && !assets.logo && hasChannelName;
  const footerLogoH = footerHasLogo ? 56 * u * getLogoMultiplier(profile.logoSize) + 14 * u : 0;
  const creditH = footerLogoH + (hasHandle || footerHasName ? 42 * u : 0);
  const cardH = innerTop + headerH + weekdayH + gridH + legendH + creditH + innerBottom;

  const bottomFrac =
    style.calendarPosition === 'upper'
      ? 0.2
      : style.calendarPosition === 'middle'
        ? 0.115
        : 0.045;
  const cardX = padX;
  const cardY = Math.max(height * 0.25, height - height * bottomFrac - cardH);

  // Layer 3: Template base surface
  if (style.template === 'frosted-glass') {
    drawFrostedGlassCard(ctx, cardX, cardY, cardW, cardH, 44 * u, u, state);
  } else if (style.template === 'magazine-floating') {
    drawMagazineScrim(ctx, width, height, cardY, u, state);
  } else {
    drawPopDecoCard(ctx, cardX, cardY, cardW, cardH, 52 * u, u, state);
  }

  // Color palette for typography
  const textMain = isDark ? 'rgba(255, 255, 255, 0.96)' : '#231e33';
  const textMuted = isDark ? 'rgba(255, 255, 255, 0.68)' : 'rgba(35, 30, 51, 0.62)';
  const sunColor = isDark ? '#ff8fb1' : '#dc3f6e';
  const satColor = isDark ? '#7cc8ff' : '#2a75db';
  const dividerColor = isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(35, 30, 51, 0.12)';

  const formatBrandLabel = () => {
    const raw = profile.channelName.trim();
    if (!raw) return '';
    if (style.template === 'pop-deco') return `★ ${raw}`;
    if (style.template === 'frosted-glass') return `✦ ${raw}`;
    return raw;
  };

  const drawChannelTag = (
    boxX: number,
    centerY: number,
    maxW: number,
    align: 'left' | 'center' | 'right',
    floating = false
  ) => {
    const label = formatBrandLabel();
    if (!label) return;
    ctx.save();
    ctx.font = `700 ${(floating ? 27 : 24) * u}px ${fontPreset.bodyFamily}`;
    ctx.textBaseline = 'middle';
    const textW = ctx.measureText(label).width;

    if (!floating && style.template === 'magazine-floating') {
      ctx.fillStyle = textMuted;
      ctx.textAlign = align;
      const tx = align === 'left' ? boxX : align === 'center' ? boxX + maxW / 2 : boxX + maxW;
      ctx.fillText(label, tx, centerY + 1 * u, maxW);
      ctx.restore();
      return;
    }

    const tagW = Math.min(maxW, textW + 34 * u);
    const tagH = (floating ? 48 : 42) * u;
    const tagX =
      align === 'left'
        ? boxX
        : align === 'center'
          ? boxX + (maxW - tagW) / 2
          : boxX + maxW - tagW;
    const tagY = centerY - tagH / 2;

    if (floating) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
      ctx.shadowBlur = 16 * u;
      ctx.shadowOffsetY = 4 * u;
    }
    drawRoundedRectPath(ctx, tagX, tagY, tagW, tagH, tagH / 2);
    ctx.fillStyle = floating
      ? isDark
        ? 'rgba(18, 18, 36, 0.72)'
        : 'rgba(255, 255, 255, 0.88)'
      : style.template === 'pop-deco'
        ? hexWithAlpha(style.accentColor, isDark ? 0.28 : 0.16)
        : isDark
          ? 'rgba(255, 255, 255, 0.14)'
          : 'rgba(35, 30, 51, 0.08)';
    ctx.fill();

    if (floating) {
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.strokeStyle =
        style.template === 'pop-deco'
          ? style.accentColor
          : isDark
            ? 'rgba(255, 255, 255, 0.28)'
            : 'rgba(35, 30, 51, 0.14)';
      ctx.lineWidth = 2 * u;
      ctx.stroke();
    }

    ctx.fillStyle =
      style.template === 'pop-deco' && !floating ? style.accentColor : textMain;
    ctx.textAlign = 'center';
    ctx.fillText(label, tagX + tagW / 2, centerY + 1 * u, tagW - 18 * u);
    ctx.restore();
  };

  // Optional brand (logo or channel name) above card
  if (hasBrand && nameSlot === 'above-card') {
    if (assets.logo) {
      const mult = getLogoMultiplier(profile.logoSize);
      const maxW = 360 * u * mult;
      const maxH = 128 * u * mult;
      drawLogoImage(
        ctx,
        assets.logo,
        (width - maxW) / 2,
        cardY - maxH - 28 * u,
        maxW,
        maxH,
        'center',
        true,
        u
      );
    } else if (hasChannelName) {
      drawChannelTag(cardX + innerX, cardY - 46 * u, contentW, 'center', true);
    }
  }

  const contentX = cardX + innerX;
  let cursorY = cardY + innerTop;

  // Layer 4a: Calendar Header (Month + Year aligned left/center/right + optional Name/Logo)
  ctx.save();
  ctx.textBaseline = 'middle';
  const titleMidY = isStackedHeader ? cursorY + 86 * u : cursorY + headerH * 0.44;
  const stackedBrandMidY = cursorY + 24 * u;

  // Calculate Month+Year block width for alignment
  const drawMonthYear = () => {
    const compactSideTitle =
      headerAlign === 'center' &&
      hasBrand &&
      (nameSlot === 'header-left' || nameSlot === 'header-right');
    const titleScale = compactSideTitle ? 0.84 : 1.0;

    if (style.template === 'pop-deco') {
      ctx.font = `800 ${52 * titleScale * u}px ${fontPreset.headingFamily}`;
      const mW = ctx.measureText(monthTitle.primary).width;
      const pillW = mW + 40 * titleScale * u;
      const pillH = 66 * titleScale * u;
      ctx.font = `700 ${30 * titleScale * u}px ${fontPreset.bodyFamily}`;
      const yW = ctx.measureText(monthTitle.secondary).width;
      const gap = 16 * titleScale * u;
      const totalW = pillW + gap + yW;
      const startX =
        headerAlign === 'center'
          ? contentX + (contentW - totalW) / 2
          : headerAlign === 'right'
            ? contentX + contentW - totalW
            : contentX;

      drawRoundedRectPath(ctx, startX, titleMidY - pillH / 2, pillW, pillH, pillH / 2);
      ctx.fillStyle = style.accentColor;
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.font = `800 ${52 * titleScale * u}px ${fontPreset.headingFamily}`;
      ctx.fillText(monthTitle.primary, startX + 20 * titleScale * u, titleMidY + 2 * u);

      ctx.fillStyle = textMuted;
      ctx.font = `700 ${30 * titleScale * u}px ${fontPreset.bodyFamily}`;
      ctx.fillText(monthTitle.secondary, startX + pillW + gap, titleMidY + 4 * u);
    } else if (style.template === 'magazine-floating') {
      const magTitle =
        style.labelLang === 'ja'
          ? `${year}年 ${month}月`
          : `${year} / ${String(month).padStart(2, '0')}  ${monthTitle.primary}`;
      ctx.fillStyle = textMain;
      ctx.font = `700 ${46 * titleScale * u}px ${fontPreset.headingFamily}`;
      ctx.textAlign = headerAlign;
      const tx =
        headerAlign === 'center'
          ? contentX + contentW / 2
          : headerAlign === 'right'
            ? contentX + contentW
            : contentX;
      ctx.fillText(magTitle, tx, titleMidY);

      // Editorial hairline under header aligned to headerAlign
      const ruleY = cursorY + headerH - 12 * u;
      const accentW = 96 * u;
      ctx.fillStyle = dividerColor;
      ctx.fillRect(contentX, ruleY + 1 * u, contentW, 1.8 * u);
      ctx.fillStyle = hexWithAlpha(style.accentColor, 0.85);
      const accentX =
        headerAlign === 'center'
          ? contentX + (contentW - accentW) / 2
          : headerAlign === 'right'
            ? contentX + contentW - accentW
            : contentX;
      ctx.fillRect(accentX, ruleY, accentW, 3.5 * u);
    } else {
      // Frosted glass header
      ctx.font = `800 ${54 * titleScale * u}px ${fontPreset.headingFamily}`;
      const mW = ctx.measureText(monthTitle.primary).width;
      ctx.font = `600 ${30 * titleScale * u}px ${fontPreset.bodyFamily}`;
      const yW = ctx.measureText(monthTitle.secondary).width;
      const gap = 14 * titleScale * u;
      const totalW = mW + gap + yW;
      const startX =
        headerAlign === 'center'
          ? contentX + (contentW - totalW) / 2
          : headerAlign === 'right'
            ? contentX + contentW - totalW
            : contentX;

      ctx.fillStyle = textMain;
      ctx.textAlign = 'left';
      ctx.font = `800 ${54 * titleScale * u}px ${fontPreset.headingFamily}`;
      ctx.fillText(monthTitle.primary, startX, titleMidY);

      ctx.fillStyle = textMuted;
      ctx.font = `600 ${30 * titleScale * u}px ${fontPreset.bodyFamily}`;
      ctx.fillText(monthTitle.secondary, startX + mW + gap, titleMidY + 6 * u);
    }
  };

  drawMonthYear();

  // Render Brand (Logo or Channel Name) in header slot if applicable
  if (hasBrand && (nameSlot === 'header-left' || nameSlot === 'header-right' || nameSlot === 'header-stacked')) {
    const slotAlign: 'left' | 'center' | 'right' =
      nameSlot === 'header-stacked'
        ? headerAlign
        : nameSlot === 'header-left'
          ? 'left'
          : 'right';
    const brandMidY = nameSlot === 'header-stacked' ? stackedBrandMidY : titleMidY;
    const widthLimit =
      nameSlot === 'header-stacked'
        ? contentW * 0.65
        : headerAlign === 'center'
          ? contentW * 0.27
          : contentW * 0.4;

    if (assets.logo) {
      const mult = getLogoMultiplier(profile.logoSize);
      const maxW = Math.min(widthLimit, 240 * u * mult);
      const maxH = (nameSlot === 'header-stacked' ? 44 : 66) * u * mult;
      const boxX =
        slotAlign === 'left'
          ? contentX
          : slotAlign === 'center'
            ? contentX + (contentW - maxW) / 2
            : contentX + contentW - maxW;
      drawLogoImage(ctx, assets.logo, boxX, brandMidY - maxH / 2, maxW, maxH, slotAlign, false, u);
    } else if (hasChannelName) {
      const boxX =
        slotAlign === 'left'
          ? contentX
          : slotAlign === 'center'
            ? contentX + (contentW - widthLimit) / 2
            : contentX + contentW - widthLimit;
      drawChannelTag(boxX, brandMidY, widthLimit, slotAlign, false);
    }
  }
  ctx.restore();

  cursorY += headerH;

  // Layer 4b: Weekday Header Row
  const colW = contentW / 7;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${25 * u}px ${fontPreset.bodyFamily}`;
  weekdays.forEach((wd, idx) => {
    const cx = contentX + idx * colW + colW / 2;
    const cy = cursorY + weekdayH / 2;
    ctx.fillStyle = wd.isSunday ? sunColor : wd.isSaturday ? satColor : textMuted;
    ctx.fillText(wd.label, cx, cy);
  });
  ctx.restore();

  cursorY += weekdayH;

  // Layer 4c: Calendar Date Cells
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  grid.weeks.forEach((week, rowIdx) => {
    week.forEach((cell, colIdx) => {
      if (cell.day === null) return;
      const cellX = contentX + colIdx * colW;
      const cellY = cursorY + rowIdx * rowH;
      const cx = cellX + colW / 2;
      const cy = cellY + rowH / 2;
      const mark = marks[cell.day];
      const markAccent = mark?.color || style.accentColor;

      if (mark) {
        const badgeR = Math.min(colW, rowH) * 0.4;
        if (style.template === 'pop-deco') {
          ctx.beginPath();
          ctx.arc(cx, cy, badgeR, 0, Math.PI * 2);
          ctx.fillStyle = markAccent;
          ctx.fill();
        } else if (style.template === 'magazine-floating') {
          ctx.beginPath();
          ctx.arc(cx, cy, badgeR, 0, Math.PI * 2);
          ctx.fillStyle = hexWithAlpha(markAccent, 0.16);
          ctx.fill();
          ctx.strokeStyle = markAccent;
          ctx.lineWidth = 3.2 * u;
          ctx.stroke();
        } else {
          // Frosted glass squircle highlight
          const boxSize = badgeR * 1.92;
          drawRoundedRectPath(ctx, cx - boxSize / 2, cy - boxSize / 2, boxSize, boxSize, 20 * u);
          ctx.fillStyle = hexWithAlpha(markAccent, isDark ? 0.34 : 0.22);
          ctx.fill();
          ctx.strokeStyle = hexWithAlpha(markAccent, 0.9);
          ctx.lineWidth = 2.6 * u;
          ctx.stroke();
        }
      }

      // Day numeral
      const isRedDay = cell.isSunday || Boolean(cell.holidayName);
      let dayColor = isRedDay ? sunColor : cell.isSaturday ? satColor : textMain;
      if (mark && style.template === 'pop-deco') {
        dayColor = '#ffffff';
      }

      ctx.fillStyle = dayColor;
      ctx.font = `${mark ? 800 : 600} ${35 * u}px ${fontPreset.bodyFamily}`;
      ctx.fillText(String(cell.day), cx, cy + 1 * u);

      // Holiday tiny dot (when unmarked)
      if (!mark && cell.holidayName) {
        ctx.beginPath();
        ctx.arc(cx, cy + rowH * 0.3, 4.2 * u, 0, Math.PI * 2);
        ctx.fillStyle = sunColor;
        ctx.fill();
      }

      // Emoji / Oshi-mark corner badge
      if (mark && mark.icon.trim().length > 0) {
        ctx.save();
        ctx.font = `400 ${26 * u}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
        ctx.fillText(mark.icon.trim(), cx + colW * 0.27, cy - rowH * 0.25);
        ctx.restore();
      }
    });
  });
  ctx.restore();

  cursorY += gridH;

  // Layer 4d: Optional Legend Strip
  if (legendRows.length > 0) {
    ctx.save();
    ctx.fillStyle = dividerColor;
    ctx.fillRect(contentX, cursorY + 8 * u, contentW, 1.8 * u);
    cursorY += 22 * u;

    ctx.font = `600 ${24 * u}px ${fontPreset.bodyFamily}`;
    ctx.textBaseline = 'middle';
    const gap = 14 * u;
    const chipH = 38 * u;

    for (const row of legendRows) {
      const totalRowW = row.reduce((acc, item) => acc + item.width, 0) + gap * (row.length - 1);
      let rx = contentX + (contentW - totalRowW) / 2;
      const ry = cursorY + 23 * u;

      for (const item of row) {
        const chipAccent = item.color || style.accentColor;
        drawRoundedRectPath(ctx, rx, ry - chipH / 2, item.width, chipH, chipH / 2);
        ctx.fillStyle =
          style.template === 'pop-deco'
            ? hexWithAlpha(chipAccent, isDark ? 0.24 : 0.14)
            : isDark
              ? 'rgba(255, 255, 255, 0.11)'
              : 'rgba(35, 30, 51, 0.07)';
        ctx.fill();

        ctx.fillStyle = textMain;
        ctx.textAlign = 'center';
        ctx.fillText(item.text, rx + item.width / 2, ry + 1 * u, item.width - 18 * u);
        rx += item.width + gap;
      }
      cursorY += 46 * u;
    }
    ctx.restore();
  }

  // Layer 4e: Footer Brand (when nameSlot === 'footer') & Streamer SNS Handle Credit
  if (footerHasLogo && assets.logo) {
    const mult = getLogoMultiplier(profile.logoSize);
    const maxW = 240 * u * mult;
    const maxH = 52 * u * mult;
    drawLogoImage(
      ctx,
      assets.logo,
      cardX + (cardW - maxW) / 2,
      cursorY + 10 * u,
      maxW,
      maxH,
      'center',
      false,
      u
    );
    cursorY += footerLogoH;
  }

  if (hasHandle || footerHasName) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const footerLine =
      footerHasName && hasHandle
        ? `${formatBrandLabel()}   ${profile.handle.trim()}`
        : footerHasName
          ? formatBrandLabel()
          : profile.handle.trim();
    ctx.fillStyle = footerHasName && !hasHandle ? textMain : textMuted;
    ctx.font = `${footerHasName ? 600 : 500} ${23 * u}px ${fontPreset.bodyFamily}`;
    ctx.fillText(footerLine, cardX + cardW / 2, cursorY + 24 * u, contentW);
    ctx.restore();
  }

  // Layer 5: Lock-screen Clock Overlay (Preview only, never exported)
  if (options.showLockClock) {
    drawLockScreenClockPreview(ctx, width, height, u, style.tone, options);
  }
}
