import React, { useRef } from 'react';
import { CheckCircle2, RotateCcw, Trash2, Upload } from 'lucide-react';
import type { LogoSize, NamePlacement, StreamerProfile } from '../types/calendar';

interface StepLogoPanelProps {
  profile: StreamerProfile;
  namePlacement: NamePlacement;
  storageWarning: string | null;
  onPatchProfile: (patch: Partial<StreamerProfile>) => void;
  onChangeNamePlacement: (placement: NamePlacement) => void;
  onUploadLogoFile: (file: File) => void;
  onRemoveLogo: () => void;
  onResetAll: () => void;
}

export const StepLogoPanel: React.FC<StepLogoPanelProps> = ({
  profile,
  namePlacement,
  storageWarning,
  onPatchProfile,
  onChangeNamePlacement,
  onUploadLogoFile,
  onRemoveLogo,
  onResetAll,
}) => {
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <section className="panel-card" aria-labelledby="step-logo-heading">
      <div className="panel-head">
        <div className="step-badge">4</div>
        <div className="panel-head-grow">
          <div className="panel-title-row">
            <h2 id="step-logo-heading">ロゴ ＆ クレジット</h2>
            <span className="autosave-pill">
              <CheckCircle2 size={12} />
              自動保存
            </span>
          </div>
          <p className="panel-sub">一度入れておけば翌月は画像と月を変えるだけで完成します</p>
        </div>
      </div>

      {storageWarning && <div className="warning-banner">{storageWarning}</div>}

      <div className="two-col-controls">
        <label className="input-col">
          <span>配信者名 / チャンネル名</span>
          <input
            type="text"
            value={profile.channelName}
            maxLength={28}
            placeholder="例: Aoi Ch."
            onChange={(e) => onPatchProfile({ channelName: e.target.value })}
          />
        </label>

        <label className="input-col">
          <span>SNS ID / クレジット</span>
          <input
            type="text"
            value={profile.handle}
            maxLength={32}
            placeholder="例: @aoi_vtuber"
            onChange={(e) => onPatchProfile({ handle: e.target.value })}
          />
        </label>
      </div>

      <div className="field-group">
        <span className="field-label">配信ロゴ画像（透過PNG推奨・任意）</span>
        <input
          ref={logoInputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onUploadLogoFile(file);
            e.target.value = '';
          }}
        />

        {profile.logoDataUrl ? (
          <div className="logo-preview-box">
            <div className="logo-checker">
              <img src={profile.logoDataUrl} alt="設定中の配信ロゴ" />
            </div>
            <div className="logo-preview-actions">
              <button
                type="button"
                className="chip-btn"
                onClick={() => logoInputRef.current?.click()}
              >
                <Upload size={13} />
                差し替え
              </button>
              <button type="button" className="danger-ghost-btn" onClick={onRemoveLogo}>
                <Trash2 size={13} />
                削除
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="upload-outline-btn"
            onClick={() => logoInputRef.current?.click()}
          >
            <Upload size={15} />
            <span>透過PNGロゴをアップロード</span>
          </button>
        )}
      </div>

      <div className="field-group">
        <span className="field-label">名前・ロゴの表示場所</span>
        <div className="segmented-row five-col">
          {(
            [
              { id: 'auto', label: '自動' },
              { id: 'header-left', label: 'ヘッダー左' },
              { id: 'header-right', label: 'ヘッダー右' },
              { id: 'above-card', label: '上（中央）' },
              { id: 'footer', label: '下（中央）' },
            ] as Array<{ id: NamePlacement; label: string }>
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              className={`seg-btn ${namePlacement === p.id ? 'is-active' : ''}`}
              onClick={() => onChangeNamePlacement(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {profile.logoDataUrl && (
        <div className="field-group">
          <span className="field-label">ロゴサイズ</span>
          <div className="segmented-row">
            {(
              [
                { id: 'sm', label: '小' },
                { id: 'md', label: '中' },
                { id: 'lg', label: '大' },
              ] as Array<{ id: LogoSize; label: string }>
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                className={`seg-btn ${profile.logoSize === s.id ? 'is-active' : ''}`}
                onClick={() => onPatchProfile({ logoSize: s.id })}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="panel-footer-reset">
        <button type="button" className="text-action-btn" onClick={onResetAll}>
          <RotateCcw size={12} />
          デザイン・プロフィール設定を初期状態に戻す
        </button>
      </div>
    </section>
  );
};
