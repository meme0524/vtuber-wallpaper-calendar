import holidayJp from '@holiday-jp/holiday_jp';
import type { LabelLanguage, WeekStart } from '../types/calendar';

export interface CalendarCell {
  day: number | null;
  dayOfWeek: number; // 0 = Sun .. 6 = Sat
  isSunday: boolean;
  isSaturday: boolean;
  holidayName: string | null;
}

export interface MonthGrid {
  year: number;
  month: number; // 1..12
  weeks: CalendarCell[][];
  daysInMonth: number;
}

const ENGLISH_MONTHS = [
  'JANUARY',
  'FEBRUARY',
  'MARCH',
  'APRIL',
  'MAY',
  'JUNE',
  'JULY',
  'AUGUST',
  'SEPTEMBER',
  'OCTOBER',
  'NOVEMBER',
  'DECEMBER',
];

export function formatYearMonthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

export function getMonthTitle(
  year: number,
  month: number,
  lang: LabelLanguage
): { primary: string; secondary: string } {
  const safeIdx = Math.max(0, Math.min(11, month - 1));
  if (lang === 'ja') {
    return {
      primary: `${month}月`,
      secondary: `${year}`,
    };
  }
  return {
    primary: ENGLISH_MONTHS[safeIdx],
    secondary: `${year}`,
  };
}

export function getWeekdayHeaders(
  weekStart: WeekStart,
  lang: LabelLanguage
): Array<{ label: string; isSunday: boolean; isSaturday: boolean }> {
  const en = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const ja = ['日', '月', '火', '水', '木', '金', '土'];
  const src = lang === 'ja' ? ja : en;
  const order = weekStart === 'mon' ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6];
  return order.map((dow) => ({
    label: src[dow],
    isSunday: dow === 0,
    isSaturday: dow === 6,
  }));
}

export function getJapaneseHolidaysInMonth(year: number, month: number): Map<number, string> {
  const map = new Map<number, string>();
  try {
    const start = new Date(Date.UTC(year, month - 1, 1));
    const end = new Date(Date.UTC(year, month, 0));
    const list = holidayJp.between(start, end);
    for (const item of list) {
      // @holiday-jp/holiday_jp returns Date at UTC midnight for the holiday date
      const d = item.date.getUTCDate();
      map.set(d, item.name);
    }
  } catch {
    // Gracefully fall back to empty holiday map if out of range
  }
  return map;
}

export function buildMonthGrid(
  year: number,
  month: number,
  weekStart: WeekStart,
  includeHolidays: boolean
): MonthGrid {
  const daysInMonth = new Date(year, month, 0).getDate();
  const firstDow = new Date(year, month - 1, 1).getDay(); // 0=Sun..6=Sat
  const leadingBlanks = weekStart === 'mon' ? (firstDow + 6) % 7 : firstDow;
  const holidays = includeHolidays ? getJapaneseHolidaysInMonth(year, month) : new Map<number, string>();

  const cells: CalendarCell[] = [];
  for (let i = 0; i < leadingBlanks; i++) {
    const dow = weekStart === 'mon' ? (i + 1) % 7 : i;
    cells.push({
      day: null,
      dayOfWeek: dow,
      isSunday: dow === 0,
      isSaturday: dow === 6,
      holidayName: null,
    });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dow = new Date(year, month - 1, day).getDay();
    cells.push({
      day,
      dayOfWeek: dow,
      isSunday: dow === 0,
      isSaturday: dow === 6,
      holidayName: holidays.get(day) ?? null,
    });
  }

  while (cells.length % 7 !== 0) {
    const idx = cells.length % 7;
    const dow = weekStart === 'mon' ? (idx + 1) % 7 : idx;
    cells.push({
      day: null,
      dayOfWeek: dow,
      isSunday: dow === 0,
      isSaturday: dow === 6,
      holidayName: null,
    });
  }

  const weeks: CalendarCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }

  return {
    year,
    month,
    weeks,
    daysInMonth,
  };
}
