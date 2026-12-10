import { describe, expect, it } from 'vitest';
import {
  buildMonthGrid,
  formatYearMonthKey,
  getJapaneseHolidaysInMonth,
  getMonthTitle,
  getWeekdayHeaders,
} from '../calendarMath';

describe('calendarMath', () => {
  it('formats YYYY-MM keys with leading zero', () => {
    expect(formatYearMonthKey(2026, 3)).toBe('2026-03');
    expect(formatYearMonthKey(2026, 12)).toBe('2026-12');
  });

  it('builds December 2026 grid for Sunday and Monday starts', () => {
    // 2026-12-01 is Tuesday (dow = 2)
    const sunGrid = buildMonthGrid(2026, 12, 'sun', true);
    expect(sunGrid.daysInMonth).toBe(31);
    expect(sunGrid.weeks[0][0].day).toBeNull();
    expect(sunGrid.weeks[0][1].day).toBeNull();
    expect(sunGrid.weeks[0][2].day).toBe(1);

    const monGrid = buildMonthGrid(2026, 12, 'mon', true);
    expect(monGrid.weeks[0][0].day).toBeNull();
    expect(monGrid.weeks[0][1].day).toBe(1);
  });

  it('handles leap year February 2028', () => {
    const grid = buildMonthGrid(2028, 2, 'sun', false);
    expect(grid.daysInMonth).toBe(29);
    const flatDays = grid.weeks.flat().filter((c) => c.day !== null);
    expect(flatDays).toHaveLength(29);
  });

  it('detects Japanese national holidays including substitute and citizens holidays', () => {
    const jan2026 = getJapaneseHolidaysInMonth(2026, 1);
    expect(jan2026.get(1)).toBe('元日');

    // May 2026: May 3 (Sun) -> substitute holiday May 6
    const may2026 = getJapaneseHolidaysInMonth(2026, 5);
    expect(may2026.has(3)).toBe(true);
    expect(may2026.has(4)).toBe(true);
    expect(may2026.has(5)).toBe(true);
    expect(may2026.has(6)).toBe(true);

    // Sept 2026: Silver Week (Respect for the Aged Day 21, Citizens' Holiday 22, Autumnal Equinox 23)
    const sep2026 = getJapaneseHolidaysInMonth(2026, 9);
    expect(sep2026.has(21)).toBe(true);
    expect(sep2026.has(22)).toBe(true);
    expect(sep2026.has(23)).toBe(true);
  });

  it('returns localized month titles and weekday headers', () => {
    expect(getMonthTitle(2026, 12, 'en')).toEqual({ primary: 'DECEMBER', secondary: '2026' });
    expect(getMonthTitle(2026, 12, 'ja')).toEqual({ primary: '12月', secondary: '2026' });

    const monJa = getWeekdayHeaders('mon', 'ja');
    expect(monJa.map((w) => w.label)).toEqual(['月', '火', '水', '木', '金', '土', '日']);
    expect(monJa[6].isSunday).toBe(true);
  });
});
