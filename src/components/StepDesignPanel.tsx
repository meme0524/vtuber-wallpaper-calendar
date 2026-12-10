import React from 'react';
import { Moon, Sun } from 'lucide-react';
import {
  FONT_PRESETS,
  type CalendarPosition,
  type CardOpacityPreset,
  type FontId,
  type HeaderAlign,
  type LabelLanguage,
  type NamePlacement,
  type TemplateId,
  type ToneMode,
  type WallpaperStyle,
} from '../types/calendar';

interface StepDesignPanelProps {
  style: WallpaperStyle;
  extractedSwatches: string[];
  onPatchStyle: (patch: Partial<WallpaperStyle>) => void;
}

const TEMPLATES: Array<{
  id: TemplateId;
  name: string;
  desc: string;
  previewClass: string;
}> = [
  {
    id: 'frosted-glass',
    name: 'A. フロストガラス',
    desc: 'すりガラスカード・万能',
    previewClass: 'tpl-thumb-glass',
  },
  {
    id: 'magazine-floating',
    name: 'B. マガジン',
    desc: '枠なし・大人クール',
    previewClass: 'tpl-thumb-mag',
  },
  {
    id: 'pop-deco',
    name: 'C. ポップ',
    desc: '丸み枠・ファン特典感',
    previewClass: 'tpl-thumb-pop',
  },
];

export const StepDesignPanel: React.FC<StepDesignPanelProps> = ({
  style,
  extractedSwatches,
  onPatchStyle,
}) => {
  return (
    <section className="panel-card" aria-labelledby="step-design-heading">
      <div className="panel-head">
        <div className="step-badge">3</div>
        <div>
          <h2 id="step-design-heading">テンプレート・フォント・色味</h2>
          <p className="panel-sub">ワンクリックでA〜C案や書体・雰囲気を切り替え</p>
        </div>
      </div>

      {/* Templates */}
      <div className="field-group">
        <span className="field-label">テンプレート</span>
        <div className="template-grid">
          {TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              className={`tpl-option ${style.template === tpl.id ? 'is-active' : ''}`}
              onClick={() => onPatchStyle({ template: tpl.id })}
            >
              <div className={`tpl-thumb ${tpl.previewClass}`} aria-hidden="true">
                <span className="tpl-thumb-clock" />
                <span className="tpl-thumb-cal" />
              </div>
              <strong>{tpl.name}</strong>
              <span>{tpl.desc}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Fonts */}
      <div className="field-group">
        <span className="field-label">フォント</span>
        <div className="font-grid">
          {FONT_PRESETS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`font-option ${style.font === f.id ? 'is-active' : ''}`}
              onClick={() => onPatchStyle({ font: f.id as FontId })}
            >
              <span className="font-sample" style={{ fontFamily: f.headingFamily }}>
                12月 / Dec
              </span>
              <strong>{f.name}</strong>
              <small>{f.tagline}</small>
            </button>
          ))}
        </div>
      </div>

      {/* Accent Color */}
      <div className="field-group">
        <div className="field-label-row">
          <span className="field-label">アクセントカラー（画像から自動抽出）</span>
          <code className="hex-code">{style.accentColor}</code>
        </div>
        <div className="swatch-row">
          {extractedSwatches.map((hex) => (
            <button
              key={hex}
              type="button"
              className={`swatch-btn ${
                style.accentColor.toLowerCase() === hex.toLowerCase() ? 'is-active' : ''
              }`}
              style={{ backgroundColor: hex }}
              aria-label={`アクセントカラー ${hex}`}
              onClick={() => onPatchStyle({ accentColor: hex })}
            />
          ))}
          <label className="swatch-custom" title="好きな色を選ぶ">
            <input
              type="color"
              value={style.accentColor}
              onChange={(e) => onPatchStyle({ accentColor: e.target.value })}
            />
            <span>自由選択</span>
          </label>
        </div>
      </div>

      {/* Tone & Language */}
      <div className="two-col-controls">
        <div className="field-group">
          <span className="field-label">文字トーン</span>
          <div className="segmented-row">
            {(
              [
                { id: 'dark', label: 'ダーク', icon: <Moon size={13} /> },
                { id: 'light', label: 'ライト', icon: <Sun size={13} /> },
              ] as Array<{ id: ToneMode; label: string; icon: React.ReactNode }>
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                className={`seg-btn ${style.tone === t.id ? 'is-active' : ''}`}
                onClick={() => onPatchStyle({ tone: t.id })}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="field-group">
          <span className="field-label">月・曜日の表記</span>
          <div className="segmented-row">
            {(
              [
                { id: 'en', label: '英語 (DEC)' },
                { id: 'ja', label: '日本語 (12月)' },
              ] as Array<{ id: LabelLanguage; label: string }>
            ).map((lang) => (
              <button
                key={lang.id}
                type="button"
                className={`seg-btn ${style.labelLang === lang.id ? 'is-active' : ''}`}
                onClick={() => onPatchStyle({ labelLang: lang.id })}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Header Year/Month Alignment & Name Placement */}
      <div className="two-col-controls">
        <div className="field-group">
          <span className="field-label">年月の表示位置</span>
          <div className="segmented-row">
            {(
              [
                { id: 'left', label: '左' },
                { id: 'center', label: '中央' },
                { id: 'right', label: '右' },
              ] as Array<{ id: HeaderAlign; label: string }>
            ).map((al) => (
              <button
                key={al.id}
                type="button"
                className={`seg-btn ${style.headerAlign === al.id ? 'is-active' : ''}`}
                onClick={() => onPatchStyle({ headerAlign: al.id })}
              >
                {al.label}
              </button>
            ))}
          </div>
        </div>

        <div className="field-group">
          <span className="field-label">カレンダー位置</span>
          <div className="segmented-row">
            {(
              [
                { id: 'bottom', label: '下寄り' },
                { id: 'middle', label: '標準' },
                { id: 'upper', label: 'やや上' },
              ] as Array<{ id: CalendarPosition; label: string }>
            ).map((pos) => (
              <button
                key={pos.id}
                type="button"
                className={`seg-btn ${style.calendarPosition === pos.id ? 'is-active' : ''}`}
                onClick={() => onPatchStyle({ calendarPosition: pos.id })}
              >
                {pos.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="field-group">
        <div className="field-label-row">
          <span className="field-label">名前・ロゴの表示位置</span>
          <span className="field-hint">
            {style.namePlacement === 'auto'
              ? style.headerAlign === 'left'
                ? '自動：ヘッダー右'
                : style.headerAlign === 'right'
                  ? '自動：ヘッダー左'
                  : '自動：カレンダー下'
              : '手動指定中'}
          </span>
        </div>
        <div className="segmented-row five-col">
          {(
            [
              { id: 'auto', label: '自動' },
              { id: 'header-left', label: 'ヘッダー左' },
              { id: 'header-right', label: 'ヘッダー右' },
              { id: 'above-card', label: '上（中央）' },
              { id: 'footer', label: '下（中央）' },
            ] as Array<{ id: NamePlacement; label: string }>
          ).map((np) => (
            <button
              key={np.id}
              type="button"
              className={`seg-btn ${style.namePlacement === np.id ? 'is-active' : ''}`}
              onClick={() => onPatchStyle({ namePlacement: np.id })}
            >
              {np.label}
            </button>
          ))}
        </div>
      </div>

      {/* Opacity */}
      <div className="field-group">
        <span className="field-label">カードの濃さ</span>
        <div className="segmented-row">
          {(
            [
              { id: 'soft', label: 'うすめ' },
              { id: 'medium', label: '標準' },
              { id: 'solid', label: 'くっきり' },
            ] as Array<{ id: CardOpacityPreset; label: string }>
          ).map((op) => (
            <button
              key={op.id}
              type="button"
              className={`seg-btn ${style.cardOpacity === op.id ? 'is-active' : ''}`}
              onClick={() => onPatchStyle({ cardOpacity: op.id })}
            >
              {op.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
