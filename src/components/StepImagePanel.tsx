import React, { useRef, useState } from 'react';
import { ImagePlus, RotateCcw, Sparkles, Trash2, Upload } from 'lucide-react';
import type { BackdropBlurLevel, BackdropMode, WallpaperStyle } from '../types/calendar';
import type { GradientCandidate } from '../lib/colorExtractor';

interface StepImagePanelProps {
  artworkName: string | null;
  hasTransparency: boolean;
  backdropImageName: string | null;
  backdropPreviewUrl: string | null;
  gradientCandidates: GradientCandidate[];
  style: WallpaperStyle;
  onSelectArtworkFile: (file: File) => void;
  onRestoreSampleArtwork: () => void;
  onChangeBackdropMode: (mode: BackdropMode) => void;
  onSelectBackdropGradient: (colors: [string, string]) => void;
  onChangeBackdropSolid: (hex: string) => void;
  onChangeBackdropBlur: (blur: BackdropBlurLevel) => void;
  onSelectBackdropFile: (file: File) => void;
  onClearBackdropImage: () => void;
}

export const StepImagePanel: React.FC<StepImagePanelProps> = ({
  artworkName,
  hasTransparency,
  backdropImageName,
  backdropPreviewUrl,
  gradientCandidates,
  style,
  onSelectArtworkFile,
  onRestoreSampleArtwork,
  onChangeBackdropMode,
  onSelectBackdropGradient,
  onChangeBackdropSolid,
  onChangeBackdropBlur,
  onSelectBackdropFile,
  onClearBackdropImage,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const backdropInputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [backdropDragActive, setBackdropDragActive] = useState(false);

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file && file.type.startsWith('image/')) {
      onSelectArtworkFile(file);
    }
  };

  const handleBackdropFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file && file.type.startsWith('image/')) {
      onSelectBackdropFile(file);
    }
  };

  return (
    <section className="panel-card" aria-labelledby="step-image-heading">
      <div className="panel-head">
        <div className="step-badge">1</div>
        <div>
          <h2 id="step-image-heading">イラストを選ぶ</h2>
          <p className="panel-sub">縦長イラスト・透過PNG立ち絵・16:9横長すべてOK</p>
        </div>
      </div>

      <div
        className={`dropzone ${dragActive ? 'is-dragover' : ''}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          handleFiles(e.dataTransfer.files);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <ImagePlus size={24} className="dropzone-icon" />
        <div className="dropzone-text">
          <strong>{artworkName ? `選択中：${artworkName}` : 'タップまたはドロップで画像を読み込む'}</strong>
          <span>読み込みと同時にテーマカラーを自動抽出します（画像は端末内のみで処理）</span>
        </div>
      </div>

      {artworkName && (
        <div className="inline-meta-row">
          {hasTransparency && (
            <span className="status-tag">
              <Sparkles size={12} />
              透過PNGを検出・背景を自動調整しました
            </span>
          )}
          <button type="button" className="text-action-btn" onClick={onRestoreSampleArtwork}>
            <RotateCcw size={12} />
            サンプル画像に戻す
          </button>
        </div>
      )}

      <div className="field-group">
        <div className="field-label-row">
          <span className="field-label">背景レイヤー（透過立ち絵・縮小配置用）</span>
        </div>
        <div className="segmented-row four-col">
          {(
            [
              { id: 'auto-gradient', label: '自動グラデ' },
              { id: 'blurred-cover', label: 'ぼかし' },
              { id: 'solid', label: '単色' },
              { id: 'custom-image', label: 'カスタム画像' },
            ] as Array<{ id: BackdropMode; label: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              className={`seg-btn ${style.backdropMode === item.id ? 'is-active' : ''}`}
              onClick={() => onChangeBackdropMode(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {style.backdropMode === 'auto-gradient' && gradientCandidates.length > 0 && (
          <div className="gradient-preset-box">
            <span className="gradient-preset-hint">画像の色から作ったグラデ候補（ワンクリック切替）</span>
            <div className="gradient-preset-grid">
              {gradientCandidates.map((cand) => {
                const isActive =
                  style.backdropGradient[0].toLowerCase() === cand.colors[0].toLowerCase() &&
                  style.backdropGradient[1].toLowerCase() === cand.colors[1].toLowerCase();
                return (
                  <button
                    key={cand.id}
                    type="button"
                    className={`gradient-chip ${isActive ? 'is-active' : ''}`}
                    onClick={() => onSelectBackdropGradient(cand.colors)}
                  >
                    <span
                      className="gradient-chip-swatch"
                      style={{
                        background: `linear-gradient(135deg, ${cand.colors[0]}, ${cand.colors[1]})`,
                      }}
                      aria-hidden="true"
                    />
                    <span>{cand.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {style.backdropMode === 'solid' && (
          <label className="color-inline-picker">
            <span>背景カラー</span>
            <input
              type="color"
              value={style.backdropSolidColor}
              onChange={(e) => onChangeBackdropSolid(e.target.value)}
            />
            <code>{style.backdropSolidColor}</code>
          </label>
        )}

        {style.backdropMode === 'custom-image' && (
          <div className="backdrop-custom-box">
            <input
              ref={backdropInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                handleBackdropFiles(e.target.files);
                e.target.value = '';
              }}
            />

            {backdropPreviewUrl ? (
              <div className="backdrop-thumb-row">
                <img
                  src={backdropPreviewUrl}
                  alt="設定中のカスタム背景"
                  className="backdrop-thumb"
                />
                <div className="backdrop-meta">
                  <strong>{backdropImageName ?? 'カスタム背景画像'}</strong>
                  <span>画面いっぱいに自動配置されます</span>
                </div>
                <div className="backdrop-actions">
                  <button
                    type="button"
                    className="chip-btn"
                    onClick={() => backdropInputRef.current?.click()}
                  >
                    <Upload size={12} />
                    変更
                  </button>
                  <button
                    type="button"
                    className="danger-ghost-btn"
                    onClick={onClearBackdropImage}
                    aria-label="カスタム背景をクリア"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ) : (
              <div
                className={`dropzone compact-dropzone ${backdropDragActive ? 'is-dragover' : ''}`}
                onClick={() => backdropInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setBackdropDragActive(true);
                }}
                onDragLeave={() => setBackdropDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setBackdropDragActive(false);
                  handleBackdropFiles(e.dataTransfer.files);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    backdropInputRef.current?.click();
                  }
                }}
              >
                <Upload size={18} className="dropzone-icon" />
                <div className="dropzone-text">
                  <strong>背景に使う画像をドロップまたは選択</strong>
                  <span>お部屋背景・星空・パターン画像などを背後に敷けます</span>
                </div>
              </div>
            )}

            <div className="backdrop-blur-row">
              <span className="field-label">背景のぼかし</span>
              <div className="segmented-row compact">
                {(
                  [
                    { id: 'none', label: 'なし' },
                    { id: 'soft', label: '弱' },
                    { id: 'strong', label: '強' },
                  ] as Array<{ id: BackdropBlurLevel; label: string }>
                ).map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    className={`seg-btn ${style.backdropBlur === b.id ? 'is-active' : ''}`}
                    onClick={() => onChangeBackdropBlur(b.id)}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
