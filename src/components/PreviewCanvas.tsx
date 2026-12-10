import React, { useEffect, useRef, useState } from 'react';
import { Clock, Maximize2, Minimize2, RotateCcw, Smartphone, ZoomIn, ZoomOut } from 'lucide-react';
import {
  ASPECT_RATIOS,
  type AspectRatioId,
  type ImageTransform,
  type LoadedAssets,
  type WallpaperState,
} from '../types/calendar';
import { ensureFontLoaded } from '../lib/fontLoader';
import { renderWallpaper } from '../lib/renderer';

interface PreviewCanvasProps {
  state: WallpaperState;
  assets: LoadedAssets;
  showLockClock: boolean;
  onToggleLockClock: () => void;
  onChangeAspectRatio: (ratio: AspectRatioId) => void;
  onChangeTransform: (next: ImageTransform) => void;
  onFitCover: () => void;
  onFitContain: () => void;
  onFitPortraitTop: () => void;
  mobileExpanded: boolean;
  onToggleMobileExpand: () => void;
}

interface PointerPos {
  x: number;
  y: number;
}

function getPreviewClockStrings(): { clock: string; date: string } {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const dows = ['日曜日', '月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日'];
  return {
    clock: `${hh}:${mm}`,
    date: `${now.getMonth() + 1}月${now.getDate()}日 ${dows[now.getDay()]}`,
  };
}

export const PreviewCanvas: React.FC<PreviewCanvasProps> = ({
  state,
  assets,
  showLockClock,
  onToggleLockClock,
  onChangeAspectRatio,
  onChangeTransform,
  onFitCover,
  onFitContain,
  onFitPortraitTop,
  mobileExpanded,
  onToggleMobileExpand,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [fontTick, setFontTick] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  // Active pointers for 1-finger drag + 2-finger pinch zoom
  const pointersRef = useRef<Map<number, PointerPos>>(new Map());
  const gestureStartRef = useRef<{
    transform: ImageTransform;
    startCenter: PointerPos;
    startDist: number;
  } | null>(null);

  const ratioMeta = ASPECT_RATIOS[state.style.aspectRatio];
  const aspectCSS = `${ratioMeta.width} / ${ratioMeta.height}`;

  useEffect(() => {
    let active = true;
    ensureFontLoaded(state.style.font).then(() => {
      if (active) setFontTick((t) => t + 1);
    });
    return () => {
      active = false;
    };
  }, [state.style.font]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const previewWidth = 540;
    const previewHeight = Math.round((previewWidth * ratioMeta.height) / ratioMeta.width);
    if (canvas.width !== previewWidth || canvas.height !== previewHeight) {
      canvas.width = previewWidth;
      canvas.height = previewHeight;
    }

    const { clock, date } = getPreviewClockStrings();
    renderWallpaper(ctx, previewWidth, previewHeight, state, assets, {
      showLockClock,
      previewClockText: clock,
      previewDateText: date,
    });
  }, [state, assets, showLockClock, ratioMeta.height, ratioMeta.width, fontTick]);

  const getPointerMetrics = () => {
    const pts = Array.from(pointersRef.current.values());
    if (pts.length === 0) return null;
    if (pts.length === 1) {
      return { center: pts[0], dist: 0 };
    }
    const [a, b] = pts;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    return {
      center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      dist: Math.hypot(dx, dy),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const metrics = getPointerMetrics();
    if (metrics) {
      gestureStartRef.current = {
        transform: { ...state.transform },
        startCenter: metrics.center,
        startDist: metrics.dist,
      };
      setIsDragging(true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!pointersRef.current.has(e.pointerId) || !gestureStartRef.current) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const metrics = getPointerMetrics();
    const rect = e.currentTarget.getBoundingClientRect();
    if (!metrics || rect.width <= 0 || rect.height <= 0) return;

    const start = gestureStartRef.current;
    const dxNorm = (metrics.center.x - start.startCenter.x) / rect.width;
    const dyNorm = (metrics.center.y - start.startCenter.y) / rect.height;

    let nextScale = start.transform.scale;
    if (start.startDist > 10 && metrics.dist > 10) {
      nextScale = Math.max(0.35, Math.min(3.0, start.transform.scale * (metrics.dist / start.startDist)));
    }

    onChangeTransform({
      offsetX: Math.max(-1, Math.min(1, start.transform.offsetX + dxNorm)),
      offsetY: Math.max(-1, Math.min(1, start.transform.offsetY + dyNorm)),
      scale: Number(nextScale.toFixed(3)),
    });
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size === 0) {
      gestureStartRef.current = null;
      setIsDragging(false);
    } else {
      const metrics = getPointerMetrics();
      if (metrics) {
        gestureStartRef.current = {
          transform: { ...state.transform },
          startCenter: metrics.center,
          startDist: metrics.dist,
        };
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.06 : 0.94;
    const nextScale = Math.max(0.35, Math.min(3.0, state.transform.scale * factor));
    onChangeTransform({
      ...state.transform,
      scale: Number(nextScale.toFixed(3)),
    });
  };

  return (
    <div className={`preview-shell ${mobileExpanded ? 'is-expanded' : ''}`}>
      <div className="preview-toolbar">
        <button
          type="button"
          className={`tool-pill ${showLockClock ? 'is-active' : ''}`}
          onClick={onToggleLockClock}
          title="ロック画面の時計と被らないか確認します"
        >
          <Clock size={14} />
          <span>時計プレビュー</span>
        </button>

        <div className="ratio-switch" role="group" aria-label="画面比率">
          {(['9:19.5', '9:16'] as AspectRatioId[]).map((r) => (
            <button
              key={r}
              type="button"
              className={`ratio-btn ${state.style.aspectRatio === r ? 'is-active' : ''}`}
              onClick={() => onChangeAspectRatio(r)}
            >
              <Smartphone size={13} />
              <span>{r}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          className="tool-pill mobile-expand-btn"
          onClick={onToggleMobileExpand}
          aria-label={mobileExpanded ? 'プレビューを小さくする' : 'プレビューを大きく見る'}
        >
          {mobileExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          <span>{mobileExpanded ? '縮小' : '拡大'}</span>
        </button>
      </div>

      <div className="phone-stage-wrap">
        <div className="phone-bezel" style={{ aspectRatio: aspectCSS }}>
          <div className="phone-notch" aria-hidden="true" />
          <canvas
            ref={canvasRef}
            className={`preview-canvas ${isDragging ? 'is-dragging' : ''}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUpOrCancel}
            onPointerCancel={handlePointerUpOrCancel}
            onWheel={handleWheel}
          />
        </div>
      </div>

      <div className="preview-quick-controls">
        <div className="zoom-row">
          <button
            type="button"
            className="icon-btn"
            aria-label="縮小"
            onClick={() =>
              onChangeTransform({
                ...state.transform,
                scale: Number(Math.max(0.35, state.transform.scale - 0.1).toFixed(2)),
              })
            }
          >
            <ZoomOut size={15} />
          </button>
          <input
            type="range"
            min={0.35}
            max={2.6}
            step={0.01}
            value={state.transform.scale}
            aria-label="画像の拡大率"
            onChange={(e) =>
              onChangeTransform({
                ...state.transform,
                scale: Number(e.target.value),
              })
            }
          />
          <button
            type="button"
            className="icon-btn"
            aria-label="拡大"
            onClick={() =>
              onChangeTransform({
                ...state.transform,
                scale: Number(Math.min(3.0, state.transform.scale + 0.1).toFixed(2)),
              })
            }
          >
            <ZoomIn size={15} />
          </button>
          <span className="zoom-readout">{Math.round(state.transform.scale * 100)}%</span>
        </div>

        <div className="fit-row">
          <button type="button" className="chip-btn" onClick={onFitCover}>
            画面いっぱい
          </button>
          <button type="button" className="chip-btn" onClick={onFitContain}>
            全体表示
          </button>
          <button type="button" className="chip-btn" onClick={onFitPortraitTop}>
            <RotateCcw size={12} />
            <span>顔上寄せ</span>
          </button>
        </div>
        <p className="gesture-hint">プレビューをドラッグで移動・ピンチ／ホイールで拡大縮小</p>
      </div>
    </div>
  );
};
