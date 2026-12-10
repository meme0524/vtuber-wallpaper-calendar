import React, { useEffect, useRef, useState } from 'react';
import { Clock, RotateCcw, Smartphone, ZoomIn, ZoomOut } from 'lucide-react';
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
  onTapStage?: () => void;
}

interface Point {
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

function getTouchMetrics(touches: TouchList): { center: Point; dist: number } | null {
  if (touches.length === 0) return null;
  if (touches.length === 1) {
    return {
      center: { x: touches[0].clientX, y: touches[0].clientY },
      dist: 0,
    };
  }
  const a = touches[0];
  const b = touches[1];
  return {
    center: { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 },
    dist: Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY),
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
  onTapStage,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [fontTick, setFontTick] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  // Keep latest transform & callbacks in refs so native non-passive touch listeners stay fresh
  const transformRef = useRef<ImageTransform>(state.transform);
  transformRef.current = state.transform;
  const onChangeTransformRef = useRef(onChangeTransform);
  onChangeTransformRef.current = onChangeTransform;
  const onTapStageRef = useRef(onTapStage);
  onTapStageRef.current = onTapStage;

  // Mouse drag state (desktop)
  const mouseStartRef = useRef<{
    transform: ImageTransform;
    startPoint: Point;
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

  // Native non-passive touch + WebKit gesture listeners on the ENTIRE preview stage
  // so 2-finger pinch zooms ONLY the artwork inside the phone frame without zooming the page!
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;

    let touchStart: {
      transform: ImageTransform;
      center: Point;
      dist: number;
      touchCount: number;
      moved: boolean;
      wasMultiTouch: boolean;
    } | null = null;

    const getRefRect = () => {
      const c = canvasRef.current;
      const rect = c ? c.getBoundingClientRect() : stageEl.getBoundingClientRect();
      return {
        width: Math.max(120, rect.width),
        height: Math.max(200, rect.height),
      };
    };

    const handleTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      const metrics = getTouchMetrics(e.touches);
      if (!metrics) return;
      const multi = e.touches.length >= 2 || Boolean(touchStart?.wasMultiTouch);
      touchStart = {
        transform: { ...transformRef.current },
        center: metrics.center,
        dist: metrics.dist,
        touchCount: e.touches.length,
        moved: Boolean(touchStart?.moved),
        wasMultiTouch: multi,
      };
      setIsDragging(true);
    };

    const handleTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      if (!touchStart) return;
      const metrics = getTouchMetrics(e.touches);
      if (!metrics) return;

      if (e.touches.length !== touchStart.touchCount) {
        touchStart = {
          transform: { ...transformRef.current },
          center: metrics.center,
          dist: metrics.dist,
          touchCount: e.touches.length,
          moved: true,
          wasMultiTouch: true,
        };
        return;
      }

      const movePx = Math.hypot(
        metrics.center.x - touchStart.center.x,
        metrics.center.y - touchStart.center.y
      );
      if (movePx > 8 || e.touches.length >= 2) {
        touchStart.moved = true;
      }

      const rect = getRefRect();
      const dxNorm = (metrics.center.x - touchStart.center.x) / rect.width;
      const dyNorm = (metrics.center.y - touchStart.center.y) / rect.height;

      let nextScale = touchStart.transform.scale;
      if (e.touches.length >= 2 && touchStart.dist > 8 && metrics.dist > 8) {
        nextScale = Math.max(
          0.35,
          Math.min(3.0, touchStart.transform.scale * (metrics.dist / touchStart.dist))
        );
      }

      onChangeTransformRef.current({
        offsetX: Math.max(-1, Math.min(1, touchStart.transform.offsetX + dxNorm)),
        offsetY: Math.max(-1, Math.min(1, touchStart.transform.offsetY + dyNorm)),
        scale: Number(nextScale.toFixed(3)),
      });
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (e.touches.length === 0) {
        if (touchStart && !touchStart.moved && !touchStart.wasMultiTouch) {
          onTapStageRef.current?.();
        }
        touchStart = null;
        setIsDragging(false);
      } else {
        const metrics = getTouchMetrics(e.touches);
        if (metrics) {
          touchStart = {
            transform: { ...transformRef.current },
            center: metrics.center,
            dist: metrics.dist,
            touchCount: e.touches.length,
            moved: true,
            wasMultiTouch: true,
          };
        }
      }
    };

    // Prevent iOS Safari native page pinch-zoom gesture when pinching over the stage
    const blockSafariGesture = (e: Event) => {
      e.preventDefault();
    };

    // Non-passive wheel listener for smooth desktop zoom without page scroll
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.06 : 0.94;
      const curr = transformRef.current;
      const nextScale = Math.max(0.35, Math.min(3.0, curr.scale * factor));
      onChangeTransformRef.current({
        ...curr,
        scale: Number(nextScale.toFixed(3)),
      });
    };

    stageEl.addEventListener('touchstart', handleTouchStart, { passive: false });
    stageEl.addEventListener('touchmove', handleTouchMove, { passive: false });
    stageEl.addEventListener('touchend', handleTouchEnd, { passive: false });
    stageEl.addEventListener('touchcancel', handleTouchEnd, { passive: false });
    stageEl.addEventListener('gesturestart', blockSafariGesture, { passive: false });
    stageEl.addEventListener('gesturechange', blockSafariGesture, { passive: false });
    stageEl.addEventListener('gestureend', blockSafariGesture, { passive: false });
    stageEl.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      stageEl.removeEventListener('touchstart', handleTouchStart);
      stageEl.removeEventListener('touchmove', handleTouchMove);
      stageEl.removeEventListener('touchend', handleTouchEnd);
      stageEl.removeEventListener('touchcancel', handleTouchEnd);
      stageEl.removeEventListener('gesturestart', blockSafariGesture);
      stageEl.removeEventListener('gesturechange', blockSafariGesture);
      stageEl.removeEventListener('gestureend', blockSafariGesture);
      stageEl.removeEventListener('wheel', handleWheel);
    };
  }, []);

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    let moved = false;
    mouseStartRef.current = {
      transform: { ...state.transform },
      startPoint: { x: e.clientX, y: e.clientY },
    };
    setIsDragging(true);

    const handleMove = (ev: MouseEvent) => {
      if (!mouseStartRef.current) return;
      if (
        Math.hypot(
          ev.clientX - mouseStartRef.current.startPoint.x,
          ev.clientY - mouseStartRef.current.startPoint.y
        ) > 6
      ) {
        moved = true;
      }
      const c = canvasRef.current;
      const rect = c?.getBoundingClientRect();
      const w = Math.max(120, rect?.width ?? 240);
      const h = Math.max(200, rect?.height ?? 420);
      const dxNorm = (ev.clientX - mouseStartRef.current.startPoint.x) / w;
      const dyNorm = (ev.clientY - mouseStartRef.current.startPoint.y) / h;
      onChangeTransformRef.current({
        offsetX: Math.max(-1, Math.min(1, mouseStartRef.current.transform.offsetX + dxNorm)),
        offsetY: Math.max(-1, Math.min(1, mouseStartRef.current.transform.offsetY + dyNorm)),
        scale: mouseStartRef.current.transform.scale,
      });
    };

    const handleUp = () => {
      if (!moved) {
        onTapStageRef.current?.();
      }
      mouseStartRef.current = null;
      setIsDragging(false);
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
  };

  return (
    <div className="preview-shell">
      <div className="preview-toolbar">
        <button
          type="button"
          className={`tool-pill ${showLockClock ? 'is-active' : ''}`}
          onClick={onToggleLockClock}
          title="ロック画面の時計と被らないか確認します"
        >
          <Clock size={13} />
          <span>時計</span>
        </button>

        <div className="ratio-switch" role="group" aria-label="画面比率">
          {(['9:19.5', '9:16'] as AspectRatioId[]).map((r) => (
            <button
              key={r}
              type="button"
              className={`ratio-btn ${state.style.aspectRatio === r ? 'is-active' : ''}`}
              onClick={() => onChangeAspectRatio(r)}
            >
              <Smartphone size={12} />
              <span>{r}</span>
            </button>
          ))}
        </div>
      </div>

      <div
        ref={stageRef}
        className={`phone-stage-wrap ${isDragging ? 'is-dragging' : ''}`}
        onMouseDown={handleMouseDown}
      >
        <div className="phone-bezel" style={{ aspectRatio: aspectCSS }}>
          <div className="phone-notch" aria-hidden="true" />
          <canvas ref={canvasRef} className="preview-canvas" />
        </div>
        <span className="mobile-pinch-badge" aria-hidden="true">
          {Math.round(state.transform.scale * 100)}%
        </span>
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
        <p className="gesture-hint">ドラッグで移動・2本指ピンチ／ホイールで拡大縮小</p>
      </div>
    </div>
  );
};
