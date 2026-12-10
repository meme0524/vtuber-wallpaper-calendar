import React, { useMemo, useState } from 'react';
import { ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { buildMonthGrid, getWeekdayHeaders } from '../lib/calendarMath';
import {
  ICON_PRESETS,
  type DateMark,
  type WallpaperStyle,
  type WeekStart,
} from '../types/calendar';

interface StepCalendarPanelProps {
  year: number;
  month: number;
  style: WallpaperStyle;
  marks: Record<number, DateMark>;
  onChangeYearMonth: (year: number, month: number) => void;
  onChangeWeekStart: (weekStart: WeekStart) => void;
  onToggleHolidays: () => void;
  onToggleLegend: () => void;
  onSetMark: (day: number, mark: DateMark | null) => void;
}

export const StepCalendarPanel: React.FC<StepCalendarPanelProps> = ({
  year,
  month,
  style,
  marks,
  onChangeYearMonth,
  onChangeWeekStart,
  onToggleHolidays,
  onToggleLegend,
  onSetMark,
}) => {
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [draftIcon, setDraftIcon] = useState('🎂');
  const [draftLabel, setDraftLabel] = useState('');

  const grid = useMemo(
    () => buildMonthGrid(year, month, style.weekStart, style.showHolidays),
    [year, month, style.weekStart, style.showHolidays]
  );
  const weekdays = useMemo(
    () => getWeekdayHeaders(style.weekStart, 'ja'),
    [style.weekStart]
  );

  const now = new Date();
  const thisYear = now.getFullYear();
  const thisMonth = now.getMonth() + 1;
  const nextMonthDate = new Date(thisYear, thisMonth, 1);
  const nextYear = nextMonthDate.getFullYear();
  const nextMonth = nextMonthDate.getMonth() + 1;

  const shiftMonth = (delta: number) => {
    const d = new Date(year, month - 1 + delta, 1);
    onChangeYearMonth(d.getFullYear(), d.getMonth() + 1);
    setSelectedDay(null);
  };

  const openDayEditor = (day: number) => {
    const existing = marks[day];
    setSelectedDay(day);
    setDraftIcon(existing?.icon ?? '🎂');
    setDraftLabel(existing?.label ?? '');
  };

  const saveDayMark = () => {
    if (selectedDay === null) return;
    const trimmedIcon = draftIcon.trim();
    const trimmedLabel = draftLabel.trim();
    if (!trimmedIcon && !trimmedLabel) {
      onSetMark(selectedDay, null);
    } else {
      onSetMark(selectedDay, {
        day: selectedDay,
        icon: trimmedIcon,
        label: trimmedLabel,
      });
    }
    setSelectedDay(null);
  };

  const sortedMarks = Object.values(marks).sort((a, b) => a.day - b.day);

  // When a calendar day is tapped, focus ONLY on the mark-setting view for that day
  if (selectedDay !== null) {
    return (
      <section className="panel-card" aria-labelledby="step-day-mark-heading">
        <div className="day-editor day-editor-focused">
          <div className="day-editor-head">
            <button
              type="button"
              className="back-to-cal-btn"
              onClick={() => setSelectedDay(null)}
            >
              <ArrowLeft size={14} />
              <span>カレンダーに戻る</span>
            </button>
            <strong id="step-day-mark-heading">
              {month}月{selectedDay}日のマーク設定
            </strong>
          </div>

          <div className="icon-preset-grid">
            {ICON_PRESETS.map((preset) => (
              <button
                key={preset.icon}
                type="button"
                className={`emoji-btn ${draftIcon === preset.icon ? 'is-active' : ''}`}
                onClick={() => {
                  setDraftIcon(preset.icon);
                  if (!draftLabel) setDraftLabel(preset.name);
                }}
                title={preset.name}
              >
                <span>{preset.icon}</span>
                <small>{preset.name}</small>
              </button>
            ))}
          </div>

          <div className="day-editor-inputs">
            <label className="input-col emoji-col">
              <span>推しマーク / 絵文字</span>
              <input
                type="text"
                value={draftIcon}
                maxLength={4}
                placeholder="例: 🦊"
                onChange={(e) => setDraftIcon(e.target.value)}
              />
            </label>
            <label className="input-col label-col">
              <span>短いメモ（任意）</span>
              <input
                type="text"
                value={draftLabel}
                maxLength={18}
                placeholder="例: 誕生日 / 歌枠"
                onChange={(e) => setDraftLabel(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveDayMark();
                }}
              />
            </label>
          </div>

          <div className="day-editor-actions">
            {marks[selectedDay] && (
              <button
                type="button"
                className="danger-ghost-btn"
                onClick={() => {
                  onSetMark(selectedDay, null);
                  setSelectedDay(null);
                }}
              >
                <Trash2 size={14} />
                マークを外す
              </button>
            )}
            <div className="day-editor-actions-right">
              <button
                type="button"
                className="secondary-sm-btn"
                onClick={() => setSelectedDay(null)}
              >
                キャンセル
              </button>
              <button type="button" className="primary-sm-btn" onClick={saveDayMark}>
                この日に設定
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="panel-card" aria-labelledby="step-calendar-heading">
      <div className="panel-head">
        <div className="step-badge">2</div>
        <div>
          <h2 id="step-calendar-heading">年月 ＆ 記念日マーク</h2>
          <p className="panel-sub">日本の祝日を自動反映・日付クリックで推しマークや予定を追加</p>
        </div>
      </div>

      <div className="month-bar">
        <div className="month-stepper">
          <button type="button" className="icon-btn" onClick={() => shiftMonth(-1)} aria-label="前の月">
            <ChevronLeft size={16} />
          </button>
          <span className="month-display">
            <CalendarDays size={15} />
            <strong>
              {year}年 {month}月
            </strong>
          </span>
          <button type="button" className="icon-btn" onClick={() => shiftMonth(1)} aria-label="次の月">
            <ChevronRight size={16} />
          </button>
        </div>

        <div className="quick-month-chips">
          <button
            type="button"
            className={`chip-btn ${year === thisYear && month === thisMonth ? 'is-active' : ''}`}
            onClick={() => {
              onChangeYearMonth(thisYear, thisMonth);
              setSelectedDay(null);
            }}
          >
            今月
          </button>
          <button
            type="button"
            className={`chip-btn ${year === nextYear && month === nextMonth ? 'is-active' : ''}`}
            onClick={() => {
              onChangeYearMonth(nextYear, nextMonth);
              setSelectedDay(null);
            }}
          >
            来月
          </button>
        </div>
      </div>

      <div className="toggle-strip">
        <div className="segmented-row compact">
          <button
            type="button"
            className={`seg-btn ${style.weekStart === 'sun' ? 'is-active' : ''}`}
            onClick={() => onChangeWeekStart('sun')}
          >
            日曜始まり
          </button>
          <button
            type="button"
            className={`seg-btn ${style.weekStart === 'mon' ? 'is-active' : ''}`}
            onClick={() => onChangeWeekStart('mon')}
          >
            月曜始まり
          </button>
        </div>

        <label className="check-pill">
          <input type="checkbox" checked={style.showHolidays} onChange={onToggleHolidays} />
          <span>祝日を赤表示</span>
        </label>

        <label className="check-pill">
          <input type="checkbox" checked={style.showLegend} onChange={onToggleLegend} />
          <span>下部に予定メモ</span>
        </label>
      </div>

      {/* Interactive Mini Calendar */}
      <div className="mini-cal">
        <div className="mini-cal-grid mini-cal-head">
          {weekdays.map((wd) => (
            <div
              key={wd.label}
              className={`mini-dow ${wd.isSunday ? 'is-sun' : wd.isSaturday ? 'is-sat' : ''}`}
            >
              {wd.label}
            </div>
          ))}
        </div>

        <div className="mini-cal-grid">
          {grid.weeks.flat().map((cell, idx) => {
            if (cell.day === null) {
              return <div key={`blank-${idx}`} className="mini-cell is-blank" />;
            }
            const mark = marks[cell.day];
            const isSelected = selectedDay === cell.day;
            const isRed = cell.isSunday || Boolean(cell.holidayName);
            return (
              <button
                key={cell.day}
                type="button"
                className={`mini-cell ${isRed ? 'is-sun' : cell.isSaturday ? 'is-sat' : ''} ${
                  mark ? 'has-mark' : ''
                } ${isSelected ? 'is-selected' : ''}`}
                title={cell.holidayName ?? undefined}
                onClick={() => openDayEditor(cell.day!)}
              >
                <span className="mini-day-num">{cell.day}</span>
                {mark?.icon && <span className="mini-day-icon">{mark.icon}</span>}
                {!mark?.icon && cell.holidayName && <span className="mini-holiday-dot" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Marks Summary */}
      {sortedMarks.length > 0 && (
        <div className="marks-summary">
          {sortedMarks.map((m) => (
            <span key={m.day} className="mark-chip">
              <button type="button" className="mark-chip-edit" onClick={() => openDayEditor(m.day)}>
                {m.icon} {month}/{m.day} {m.label}
              </button>
              <button
                type="button"
                className="mark-chip-del"
                aria-label={`${month}月${m.day}日のマークを削除`}
                onClick={() => onSetMark(m.day, null)}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </section>
  );
};
