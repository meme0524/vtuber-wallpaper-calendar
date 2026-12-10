import React from 'react';
import { Download, Share2, X } from 'lucide-react';
import type { ExportResult } from '../lib/exportImage';

interface SaveSheetModalProps {
  result: ExportResult | null;
  canShare: boolean;
  onShare: () => void;
  onDownload: () => void;
  onClose: () => void;
}

export const SaveSheetModal: React.FC<SaveSheetModalProps> = ({
  result,
  canShare,
  onShare,
  onDownload,
  onClose,
}) => {
  if (!result) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-modal-title"
      onClick={onClose}
    >
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <h3 id="save-modal-title">待ち受けカレンダーが完成しました</h3>
            <p className="modal-meta">
              {result.filename}（{result.width} × {result.height} px / PNG）
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="閉じる">
            <X size={18} />
          </button>
        </div>

        <div className="modal-image-wrap">
          <img src={result.objectUrl} alt="完成した待ち受けカレンダー" />
        </div>

        <p className="modal-tip">
          iPhone / iPad の場合は、上の画像を<strong>長押し →「写真に追加」</strong>、または下の「共有して保存」からカメラロールに保存できます。
        </p>

        <div className="modal-actions">
          {canShare && (
            <button type="button" className="primary-cta-btn" onClick={onShare}>
              <Share2 size={17} />
              <span>共有して保存</span>
            </button>
          )}
          <button
            type="button"
            className={canShare ? 'secondary-cta-btn' : 'primary-cta-btn'}
            onClick={onDownload}
          >
            <Download size={17} />
            <span>PNGをダウンロード</span>
          </button>
        </div>
      </div>
    </div>
  );
};
