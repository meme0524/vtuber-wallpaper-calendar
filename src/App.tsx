import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  ChevronDown,
  Download,
  Image as ImageIcon,
  Loader2,
  Palette,
  Sparkles,
  Tag,
} from 'lucide-react';
import {
  ASPECT_RATIOS,
  DEFAULT_PROFILE,
  DEFAULT_STYLE,
  DEFAULT_TRANSFORM,
  type AspectRatioId,
  type DateMark,
  type ImageTransform,
  type LoadedAssets,
  type MonthlyMarksMap,
  type StreamerProfile,
  type WallpaperState,
  type WallpaperStyle,
} from './types/calendar';
import { formatYearMonthKey } from './lib/calendarMath';
import { extractPaletteFromImage, type GradientCandidate } from './lib/colorExtractor';
import {
  canShareFile,
  generateWallpaperPng,
  isMobileOrIOSBrowser,
  shareWallpaperBlob,
  triggerDirectDownload,
  type ExportResult,
} from './lib/exportImage';
import {
  computeContainTransform,
  computeCoverTransform,
  computePortraitTopTransform,
} from './lib/renderer';
import { createSampleArtworkImage } from './lib/sampleArtwork';
import {
  loadAllMarks,
  loadImageFromUrl,
  loadProfile,
  loadStyle,
  resizeLogoToDataUrl,
  saveAllMarks,
  saveProfile,
  saveStyle,
  STORAGE_KEYS,
} from './lib/storage';
import { PreviewCanvas } from './components/PreviewCanvas';
import { StepImagePanel } from './components/StepImagePanel';
import { StepCalendarPanel } from './components/StepCalendarPanel';
import { StepDesignPanel } from './components/StepDesignPanel';
import { StepLogoPanel } from './components/StepLogoPanel';
import { SaveSheetModal } from './components/SaveSheetModal';

type MobileTabId = 'image' | 'calendar' | 'design' | 'logo';

const MOBILE_TABS: Array<{ id: MobileTabId; label: string; title: string }> = [
  { id: 'image', label: '画像', title: '① イラスト ＆ 背景' },
  { id: 'calendar', label: '予定', title: '② 年月 ＆ 記念日マーク' },
  { id: 'design', label: '見た目', title: '③ テンプレート・フォント・色味' },
  { id: 'logo', label: 'ロゴ', title: '④ ロゴ ＆ クレジット' },
];

function getInitialMarks(year: number, month: number): MonthlyMarksMap {
  const existingRaw = (() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.marks);
    } catch {
      return null;
    }
  })();
  if (existingRaw !== null) {
    return loadAllMarks();
  }
  const key = formatYearMonthKey(year, month);
  return {
    [key]: {
      14: { day: 14, icon: '🎂', label: '誕生日' },
      24: { day: 24, icon: '🎤', label: '特別歌枠' },
    },
  };
}

export const App: React.FC = () => {
  const today = useMemo(() => new Date(), []);
  const [year, setYear] = useState(() => today.getFullYear());
  const [month, setMonth] = useState(() => today.getMonth() + 1);
  const [style, setStyle] = useState<WallpaperStyle>(() => loadStyle());
  const [profile, setProfile] = useState<StreamerProfile>(() => loadProfile());
  const [allMarks, setAllMarks] = useState<MonthlyMarksMap>(() =>
    getInitialMarks(today.getFullYear(), today.getMonth() + 1)
  );
  const [transform, setTransform] = useState<ImageTransform>(DEFAULT_TRANSFORM);

  const [assets, setAssets] = useState<LoadedAssets>({
    artwork: null,
    logo: null,
    backdropImage: null,
  });
  const [artworkName, setArtworkName] = useState<string | null>(null);
  const [hasTransparency, setHasTransparency] = useState(false);
  const [backdropImageName, setBackdropImageName] = useState<string | null>(null);
  const [backdropPreviewUrl, setBackdropPreviewUrl] = useState<string | null>(null);
  const [extractedSwatches, setExtractedSwatches] = useState<string[]>([
    '#ff7eb6',
    '#7aa7ff',
    '#ffd166',
    '#a78bfa',
  ]);
  const [gradientCandidates, setGradientCandidates] = useState<GradientCandidate[]>([
    { id: 'deep', label: 'ディープ', colors: ['#1d1b3a', '#432e6e'], tone: 'dark' },
    { id: 'pastel', label: 'パステル', colors: ['#e4ecff', '#f7dff2'], tone: 'light' },
    { id: 'bicolor', label: 'バイカラー', colors: ['#3b4999', '#9b58b5'], tone: 'dark' },
    { id: 'clear', label: 'クリア', colors: ['#f2f4fa', '#dce3f0'], tone: 'light' },
    { id: 'night-aurora', label: '夜空', colors: ['#141937', '#352a68'], tone: 'dark' },
    { id: 'dream-sunset', label: 'ドリーミー', colors: ['#ffd6e8', '#c8dcff'], tone: 'light' },
  ]);

  const [showLockClock, setShowLockClock] = useState(true);
  const [activeMobileDrawer, setActiveMobileDrawer] = useState<MobileTabId | null>(null);
  const sheetSwipeStartYRef = useRef<number | null>(null);

  const [isExporting, setIsExporting] = useState(false);
  const [exportModal, setExportModal] = useState<ExportResult | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  const artworkUrlRef = useRef<string | null>(null);
  const backdropUrlRef = useRef<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  // Load built-in sample artwork on initial mount
  const loadSampleArtwork = useCallback(async () => {
    try {
      const sampleImg = await createSampleArtworkImage();
      if (artworkUrlRef.current) {
        URL.revokeObjectURL(artworkUrlRef.current);
        artworkUrlRef.current = null;
      }
      setAssets((prev) => ({ ...prev, artwork: sampleImg }));
      setArtworkName(null);
      const pal = extractPaletteFromImage(sampleImg);
      setHasTransparency(pal.hasTransparency);
      setExtractedSwatches(pal.swatches);
      setGradientCandidates(pal.gradients);
      setTransform({
        offsetX: 0,
        offsetY: 0.04,
        scale: 0.85,
      });
    } catch {
      // Ignore sample load error
    }
  }, []);

  useEffect(() => {
    loadSampleArtwork();
    return () => {
      if (artworkUrlRef.current) {
        URL.revokeObjectURL(artworkUrlRef.current);
      }
      if (backdropUrlRef.current) {
        URL.revokeObjectURL(backdropUrlRef.current);
      }
    };
  }, [loadSampleArtwork]);

  // Keep loaded logo HTMLImageElement synced with profile.logoDataUrl
  useEffect(() => {
    let active = true;
    if (!profile.logoDataUrl) {
      setAssets((prev) => ({ ...prev, logo: null }));
      return;
    }
    loadImageFromUrl(profile.logoDataUrl)
      .then((img) => {
        if (active) setAssets((prev) => ({ ...prev, logo: img }));
      })
      .catch(() => {
        if (active) setAssets((prev) => ({ ...prev, logo: null }));
      });
    return () => {
      active = false;
    };
  }, [profile.logoDataUrl]);

  // Persist style, profile, and monthly marks cleanly
  useEffect(() => {
    saveStyle(style);
  }, [style]);

  useEffect(() => {
    const res = saveProfile(profile);
    setStorageWarning(res.ok ? null : (res.error ?? null));
  }, [profile]);

  useEffect(() => {
    saveAllMarks(allMarks);
  }, [allMarks]);

  const monthKey = formatYearMonthKey(year, month);
  const currentMonthMarks = useMemo(() => allMarks[monthKey] ?? {}, [allMarks, monthKey]);

  const wallpaperState: WallpaperState = useMemo(
    () => ({
      year,
      month,
      style,
      profile,
      transform,
      marks: currentMonthMarks,
    }),
    [year, month, style, profile, transform, currentMonthMarks]
  );

  const handleSelectArtworkFile = async (file: File) => {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await loadImageFromUrl(objectUrl);
      if (artworkUrlRef.current) {
        URL.revokeObjectURL(artworkUrlRef.current);
      }
      artworkUrlRef.current = objectUrl;

      const palette = extractPaletteFromImage(img);
      const dims = ASPECT_RATIOS[style.aspectRatio];
      const isLandscape = img.naturalWidth > img.naturalHeight * 1.05;

      setAssets((prev) => ({ ...prev, artwork: img }));
      setArtworkName(file.name);
      setHasTransparency(palette.hasTransparency);
      setExtractedSwatches(palette.swatches);
      setGradientCandidates(palette.gradients);

      setStyle((prev) => ({
        ...prev,
        accentColor: palette.accent,
        backdropGradient: palette.gradient,
        backdropSolidColor: palette.solidBackdrop,
        backdropMode:
          prev.backdropMode === 'custom-image' && assets.backdropImage
            ? 'custom-image'
            : palette.hasTransparency
              ? 'auto-gradient'
              : isLandscape
                ? 'blurred-cover'
                : prev.backdropMode,
        tone: palette.recommendedTone,
      }));

      if (palette.hasTransparency || isLandscape) {
        setTransform(
          computeContainTransform({
            canvasWidth: dims.width,
            canvasHeight: dims.height,
            imageWidth: img.naturalWidth,
            imageHeight: img.naturalHeight,
          })
        );
      } else {
        setTransform(computePortraitTopTransform());
      }

      showToast('画像を読み込み、テーマカラーを自動調整しました');
    } catch {
      URL.revokeObjectURL(objectUrl);
      showToast('画像の読み込みに失敗しました。PNG / JPG / WebP をお試しください。');
    }
  };

  const handleSelectBackdropFile = async (file: File) => {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await loadImageFromUrl(objectUrl);
      if (backdropUrlRef.current) {
        URL.revokeObjectURL(backdropUrlRef.current);
      }
      backdropUrlRef.current = objectUrl;
      setAssets((prev) => ({ ...prev, backdropImage: img }));
      setBackdropImageName(file.name);
      setBackdropPreviewUrl(objectUrl);
      setStyle((prev) => ({ ...prev, backdropMode: 'custom-image' }));
      showToast('カスタム背景画像を設定しました');
    } catch {
      URL.revokeObjectURL(objectUrl);
      showToast('背景画像の読み込みに失敗しました。PNG / JPG / WebP をお試しください。');
    }
  };

  const handleClearBackdropImage = () => {
    if (backdropUrlRef.current) {
      URL.revokeObjectURL(backdropUrlRef.current);
      backdropUrlRef.current = null;
    }
    setAssets((prev) => ({ ...prev, backdropImage: null }));
    setBackdropImageName(null);
    setBackdropPreviewUrl(null);
  };

  const handleSetMark = (day: number, mark: DateMark | null) => {
    setAllMarks((prev) => {
      const monthObj = { ...(prev[monthKey] ?? {}) };
      if (mark === null) {
        delete monthObj[day];
      } else {
        monthObj[day] = mark;
      }
      return {
        ...prev,
        [monthKey]: monthObj,
      };
    });
  };

  const handleUploadLogoFile = async (file: File) => {
    try {
      const dataUrl = await resizeLogoToDataUrl(file, 512);
      setProfile((prev) => ({ ...prev, logoDataUrl: dataUrl }));
      showToast('ロゴを設定しました（次回からも自動で引き継がれます）');
    } catch {
      showToast('ロゴ画像の読み込みに失敗しました。');
    }
  };

  const handleResetAll = () => {
    setStyle({ ...DEFAULT_STYLE });
    setProfile({ ...DEFAULT_PROFILE });
    setTransform({ ...DEFAULT_TRANSFORM });
    setStorageWarning(null);
    showToast('デザインとプロフィール設定を初期状態に戻しました');
  };

  const closeExportModal = () => {
    if (exportModal) {
      URL.revokeObjectURL(exportModal.objectUrl);
      setExportModal(null);
    }
  };

  const handleExportPng = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const result = await generateWallpaperPng(wallpaperState, assets);
      if (isMobileOrIOSBrowser()) {
        if (exportModal) URL.revokeObjectURL(exportModal.objectUrl);
        setExportModal(result);
      } else {
        triggerDirectDownload(result.objectUrl, result.filename);
        showToast(`保存しました：${result.filename}（${result.width}×${result.height}）`);
        window.setTimeout(() => URL.revokeObjectURL(result.objectUrl), 15000);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'PNGの書き出しに失敗しました。');
    } finally {
      setIsExporting(false);
    }
  };

  const handleModalShare = async () => {
    if (!exportModal) return;
    const shared = await shareWallpaperBlob(exportModal.blob, exportModal.filename);
    if (!shared) {
      showToast('共有シートが使えない環境です。上の画像を長押しして保存してください。');
    }
  };

  const handleModalDownload = () => {
    if (!exportModal) return;
    triggerDirectDownload(exportModal.objectUrl, exportModal.filename);
    showToast(`ダウンロードを開始しました：${exportModal.filename}`);
  };

  const canShareExport = useMemo(() => {
    if (!exportModal) return false;
    try {
      const dummy = new File([exportModal.blob], exportModal.filename, { type: 'image/png' });
      return canShareFile(dummy);
    } catch {
      return false;
    }
  }, [exportModal]);

  const ratioMeta = ASPECT_RATIOS[style.aspectRatio];

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="brand-lockup">
          <span className="brand-mark" aria-hidden="true">
            <Sparkles size={16} />
          </span>
          <div>
            <h1>VTuber 待ち受けカレンダーメーカー</h1>
            <p className="brand-sub">画像を入れるだけで、毎月のファン配布用待ち受けを時短作成</p>
          </div>
        </div>

        <div className="top-bar-actions">
          <span className="res-badge">
            PNG {ratioMeta.width} × {ratioMeta.height}
          </span>
          <button
            type="button"
            className="primary-cta-btn header-export-btn"
            disabled={isExporting}
            onClick={handleExportPng}
          >
            {isExporting ? <Loader2 size={15} className="spin" /> : <Download size={15} />}
            <span>{isExporting ? '生成中…' : 'PNG保存'}</span>
          </button>
        </div>
      </header>

      <main className={`studio-layout ${activeMobileDrawer ? 'has-mobile-drawer' : ''}`}>
        {/* Left / Mobile Full-Screen Preview Stage */}
        <aside className="preview-column">
          <PreviewCanvas
            state={wallpaperState}
            assets={assets}
            showLockClock={showLockClock}
            onToggleLockClock={() => setShowLockClock((v) => !v)}
            onChangeAspectRatio={(r: AspectRatioId) =>
              setStyle((prev) => ({ ...prev, aspectRatio: r }))
            }
            onChangeTransform={setTransform}
            onFitCover={() => setTransform(computeCoverTransform())}
            onFitContain={() => {
              const img = assets.artwork;
              if (!img) return;
              setTransform(
                computeContainTransform({
                  canvasWidth: ratioMeta.width,
                  canvasHeight: ratioMeta.height,
                  imageWidth: img.naturalWidth,
                  imageHeight: img.naturalHeight,
                })
              );
            }}
            onFitPortraitTop={() => setTransform(computePortraitTopTransform())}
            onTapStage={() => {
              if (activeMobileDrawer !== null) {
                setActiveMobileDrawer(null);
              }
            }}
          />

          <div className="stage-export-bar">
            <button
              type="button"
              className="primary-cta-btn full-width"
              disabled={isExporting}
              onClick={handleExportPng}
            >
              {isExporting ? <Loader2 size={17} className="spin" /> : <Download size={17} />}
              <span>
                {isExporting
                  ? '高解像度PNGを生成中…'
                  : `高解像度PNGを保存（${year}年${month}月）`}
              </span>
            </button>
          </div>
        </aside>

        {/* Right Inspector Column (Desktop) / Slide-Up Bottom Sheet Drawer (Mobile) */}
        <div className={`inspector-drawer ${activeMobileDrawer ? 'is-open' : ''}`}>
          <div
            className="mobile-sheet-header"
            onTouchStart={(e) => {
              sheetSwipeStartYRef.current = e.touches[0]?.clientY ?? null;
            }}
            onTouchEnd={(e) => {
              const startY = sheetSwipeStartYRef.current;
              const endY = e.changedTouches[0]?.clientY ?? null;
              sheetSwipeStartYRef.current = null;
              if (startY !== null && endY !== null && endY - startY > 40) {
                setActiveMobileDrawer(null);
              }
            }}
          >
            <div className="mobile-sheet-handle" aria-hidden="true" />
            <div className="mobile-sheet-title-row">
              <strong>
                {MOBILE_TABS.find((t) => t.id === activeMobileDrawer)?.title ?? ''}
              </strong>
              <button
                type="button"
                className="mobile-sheet-close"
                onClick={() => setActiveMobileDrawer(null)}
              >
                <ChevronDown size={15} />
                <span>閉じる</span>
              </button>
            </div>
          </div>

          <div className="inspector-column">
            <div className={`step-slot ${activeMobileDrawer === 'image' ? 'is-mobile-active' : ''}`}>
              <StepImagePanel
                artworkName={artworkName}
                hasTransparency={hasTransparency}
                backdropImageName={backdropImageName}
                backdropPreviewUrl={backdropPreviewUrl}
                gradientCandidates={gradientCandidates}
                style={style}
                onSelectArtworkFile={handleSelectArtworkFile}
                onRestoreSampleArtwork={loadSampleArtwork}
                onChangeBackdropMode={(backdropMode) =>
                  setStyle((prev) => ({ ...prev, backdropMode }))
                }
                onSelectBackdropGradient={(backdropGradient) =>
                  setStyle((prev) => ({ ...prev, backdropGradient }))
                }
                onChangeBackdropSolid={(backdropSolidColor) =>
                  setStyle((prev) => ({ ...prev, backdropSolidColor }))
                }
                onChangeBackdropBlur={(backdropBlur) =>
                  setStyle((prev) => ({ ...prev, backdropBlur }))
                }
                onSelectBackdropFile={handleSelectBackdropFile}
                onClearBackdropImage={handleClearBackdropImage}
              />
            </div>

            <div className={`step-slot ${activeMobileDrawer === 'calendar' ? 'is-mobile-active' : ''}`}>
              <StepCalendarPanel
                year={year}
                month={month}
                style={style}
                marks={currentMonthMarks}
                onChangeYearMonth={(y, m) => {
                  setYear(y);
                  setMonth(m);
                }}
                onChangeWeekStart={(weekStart) => setStyle((prev) => ({ ...prev, weekStart }))}
                onToggleHolidays={() =>
                  setStyle((prev) => ({ ...prev, showHolidays: !prev.showHolidays }))
                }
                onToggleLegend={() =>
                  setStyle((prev) => ({ ...prev, showLegend: !prev.showLegend }))
                }
                onSetMark={handleSetMark}
              />
            </div>

            <div className={`step-slot ${activeMobileDrawer === 'design' ? 'is-mobile-active' : ''}`}>
              <StepDesignPanel
                style={style}
                extractedSwatches={extractedSwatches}
                onPatchStyle={(patch) => setStyle((prev) => ({ ...prev, ...patch }))}
              />
            </div>

            <div className={`step-slot ${activeMobileDrawer === 'logo' ? 'is-mobile-active' : ''}`}>
              <StepLogoPanel
                profile={profile}
                namePlacement={style.namePlacement}
                storageWarning={storageWarning}
                onPatchProfile={(patch) => setProfile((prev) => ({ ...prev, ...patch }))}
                onChangeNamePlacement={(namePlacement) =>
                  setStyle((prev) => ({ ...prev, namePlacement }))
                }
                onUploadLogoFile={handleUploadLogoFile}
                onRemoveLogo={() => setProfile((prev) => ({ ...prev, logoDataUrl: null }))}
                onResetAll={handleResetAll}
              />
            </div>
          </div>
        </div>

        {/* Mobile Fixed Bottom 4-Icon Dock */}
        <nav className="mobile-bottom-dock" aria-label="編集メニュー">
          {(
            [
              { id: 'image', label: '① 画像', icon: <ImageIcon size={18} /> },
              { id: 'calendar', label: '② 予定', icon: <CalendarDays size={18} /> },
              { id: 'design', label: '③ 見た目', icon: <Palette size={18} /> },
              { id: 'logo', label: '④ ロゴ', icon: <Tag size={18} /> },
            ] as Array<{ id: MobileTabId; label: string; icon: React.ReactNode }>
          ).map((tab) => {
            const isActive = activeMobileDrawer === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                className={`mobile-dock-btn ${isActive ? 'is-active' : ''}`}
                aria-expanded={isActive}
                onClick={() =>
                  setActiveMobileDrawer((prev) => (prev === tab.id ? null : tab.id))
                }
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </main>

      {/* Mobile Fixed Save Bar removed in favor of compact top header save CTA for maximum editing height */}

      <SaveSheetModal
        result={exportModal}
        canShare={canShareExport}
        onShare={handleModalShare}
        onDownload={handleModalDownload}
        onClose={closeExportModal}
      />

      {toast && (
        <div className="toast-banner" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
};

export default App;
