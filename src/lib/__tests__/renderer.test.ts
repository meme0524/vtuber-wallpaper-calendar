import { describe, expect, it } from 'vitest';
import { computeContainTransform, computeCoverRect, resolveNameSlot } from '../renderer';

describe('renderer fit math', () => {
  it('computes zoomed-out contain scale for 16:9 landscape artwork on 9:19.5 phone canvas', () => {
    const t = computeContainTransform({
      canvasWidth: 1290,
      canvasHeight: 2796,
      imageWidth: 1920,
      imageHeight: 1080,
    });
    expect(t.scale).toBeGreaterThanOrEqual(0.35);
    expect(t.scale).toBeLessThan(0.5);
    expect(t.offsetX).toBe(0);
  });

  it('guards against zero dimensions', () => {
    const t = computeContainTransform({
      canvasWidth: 1290,
      canvasHeight: 2796,
      imageWidth: 0,
      imageHeight: 0,
    });
    expect(t.scale).toBe(1);
  });

  it('computes centered cover rect for custom background images', () => {
    // 16:9 landscape room background covering a 1080x1920 vertical wallpaper
    const rect = computeCoverRect(1080, 1920, 1920, 1080);
    expect(rect.dh).toBeCloseTo(1920, 1);
    expect(rect.dw).toBeGreaterThan(1080);
    expect(rect.dy).toBeCloseTo(0, 1);
    expect(rect.dx).toBeLessThan(0);

    // Overscan expands equally around center for blur edges
    const over = computeCoverRect(1080, 1920, 1080, 1920, 1.1);
    expect(over.dw).toBeCloseTo(1188, 1);
    expect(over.dh).toBeCloseTo(2112, 1);
    expect(over.dx).toBeCloseTo(-54, 1);
    expect(over.dy).toBeCloseTo(-96, 1);
  });

  it('resolves non-overlapping name placement based on year-month header alignment', () => {
    // Auto mode adapts cleanly to left/center/right header
    expect(resolveNameSlot('left', 'auto')).toBe('header-right');
    expect(resolveNameSlot('right', 'auto')).toBe('header-left');
    expect(resolveNameSlot('center', 'auto')).toBe('footer');

    // Explicit side colliding with year-month stacks cleanly instead of overlapping
    expect(resolveNameSlot('left', 'header-left')).toBe('header-stacked');
    expect(resolveNameSlot('right', 'header-right')).toBe('header-stacked');

    // Non-colliding explicit placements
    expect(resolveNameSlot('center', 'header-left')).toBe('header-left');
    expect(resolveNameSlot('center', 'header-right')).toBe('header-right');
    expect(resolveNameSlot('left', 'above-card')).toBe('above-card');
    expect(resolveNameSlot('right', 'footer')).toBe('footer');
  });
});
