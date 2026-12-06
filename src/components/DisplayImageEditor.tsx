import React, { useRef, useState } from 'react';
import { Grid3X3, Maximize2, Minimize2, Move, RotateCcw } from 'lucide-react';
import type { ImageFitMode, SvgArtVariant } from '../types';
import { clampInt, DEFAULT_DISPLAY_SETTINGS, normalizeDisplaySettings } from '../utils/archiveLogic';
import { EntityArtwork } from './EntityArtwork';

interface DisplayImageEditorProps {
  imageUrl?: string;
  svgArtVariant?: SvgArtVariant;
  name: string;
  entityId?: string;
  posX?: number;
  posY?: number;
  scale?: number;
  fit?: ImageFitMode;
  showFitToggle?: boolean;
  showRatioToggle?: boolean;
  aspectClass?: string;
  emptyFallback?: React.ReactNode;
  idPrefix?: string;
  onChange: (next: { posX: number; posY: number; scale: number; fit: ImageFitMode }) => void;
}

export const DisplayImageEditor: React.FC<DisplayImageEditorProps> = ({
  imageUrl,
  svgArtVariant,
  name,
  entityId = '#SRPH-MỚI',
  posX,
  posY,
  scale,
  fit,
  showFitToggle = true,
  showRatioToggle = false,
  aspectClass = 'aspect-[4/4.2]',
  emptyFallback,
  idPrefix = 'display-img',
  onChange,
}) => {
  const norm = normalizeDisplaySettings({ posX, posY, scale, fit });
  const [previewRatio, setPreviewRatio] = useState<'card' | 'dossier'>('card');
  const [showGrid, setShowGrid] = useState(true);
  const [isDragging, setIsDragging] = useState(false);

  const frameRef = useRef<HTMLDivElement | null>(null);
  const dragOriginRef = useRef<{
    pointerX: number;
    pointerY: number;
    startPosX: number;
    startPosY: number;
  } | null>(null);

  const hasEditableImage = Boolean(imageUrl && !svgArtVariant);
  const resolvedAspect = showRatioToggle
    ? previewRatio === 'card'
      ? 'aspect-[4/4.2]'
      : 'aspect-[4/4.8]'
    : aspectClass;

  const emit = (partial: Partial<{ posX: number; posY: number; scale: number; fit: ImageFitMode }>) => {
    onChange({
      posX: partial.posX ?? norm.posX,
      posY: partial.posY ?? norm.posY,
      scale: partial.scale ?? norm.scale,
      fit: partial.fit ?? norm.fit,
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!hasEditableImage) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragOriginRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startPosX: norm.posX,
      startPosY: norm.posY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragOriginRef.current || !frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dx = e.clientX - dragOriginRef.current.pointerX;
    const dy = e.clientY - dragOriginRef.current.pointerY;

    const nextX = clampInt(
      dragOriginRef.current.startPosX - (dx / rect.width) * 100,
      0,
      100,
      norm.posX
    );
    const nextY = clampInt(
      dragOriginRef.current.startPosY - (dy / rect.height) * 100,
      0,
      100,
      norm.posY
    );

    if (nextX !== norm.posX || nextY !== norm.posY) {
      emit({ posX: nextX, posY: nextY });
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
    dragOriginRef.current = null;
  };

  return (
    <div className="space-y-3" data-testid={`${idPrefix}-editor`}>
      {/* Top Bar: Ratio Switcher & Grid Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        {showRatioToggle ? (
          <div className="inline-flex border border-[var(--border)] bg-[var(--bg-sub)]">
            <button
              type="button"
              onClick={() => setPreviewRatio('card')}
              className={`px-2 py-1 font-tech text-[10px] font-bold transition-colors ${
                previewRatio === 'card'
                  ? 'bg-[#002BFF] text-white'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              Khung Thẻ 4:4.2
            </button>
            <button
              type="button"
              onClick={() => setPreviewRatio('dossier')}
              className={`px-2 py-1 font-tech text-[10px] font-bold transition-colors ${
                previewRatio === 'dossier'
                  ? 'bg-[#002BFF] text-white'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              Khung Hồ Sơ 4:4.8
            </button>
          </div>
        ) : (
          <span className="font-tech text-[10px] font-bold text-[var(--cobalt)]">
            ✦ KHUNG CĂN CHỈNH ẢNH DISPLAY
          </span>
        )}

        <button
          type="button"
          onClick={() => setShowGrid((prev) => !prev)}
          aria-pressed={showGrid}
          title="Bật/tắt lưới căn khung"
          className={`px-2 py-1 border font-tech text-[10px] font-bold inline-flex items-center gap-1 transition-colors ${
            showGrid
              ? 'border-[#002BFF] bg-[#002BFF]/10 text-[#002BFF] dark:text-[#60A5FA]'
              : 'border-slate-300 dark:border-slate-700 text-slate-500'
          }`}
        >
          <Grid3X3 className="w-3 h-3" />
          <span>Lưới</span>
        </button>
      </div>

      {/* Interactive Drag Preview Frame */}
      <div
        ref={frameRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        className={`relative border-2 border-[#070B19] dark:border-[#60A5FA] ${resolvedAspect} w-full overflow-hidden bg-[#070B19] select-none ${
          hasEditableImage
            ? isDragging
              ? 'cursor-grabbing touch-none'
              : 'cursor-grab touch-none'
            : ''
        }`}
      >
        {hasEditableImage || svgArtVariant ? (
          <EntityArtwork
            avatarUrl={svgArtVariant ? undefined : imageUrl}
            svgArtVariant={svgArtVariant}
            name={name || 'Bản Xem Trước'}
            entityId={entityId}
            posX={norm.posX}
            posY={norm.posY}
            scale={norm.scale}
            fit={norm.fit}
            disableDuotone
            className="w-full h-full pointer-events-none"
          />
        ) : emptyFallback ? (
          <div className="w-full h-full">{emptyFallback}</div>
        ) : (
          <EntityArtwork
            svgArtVariant="seraph-sigil"
            name={name || 'Bản Xem Trước'}
            entityId={entityId}
            disableDuotone
            className="w-full h-full pointer-events-none"
          />
        )}

        {/* Rule-of-Thirds & Focal Crosshair Overlay */}
        {hasEditableImage && showGrid && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
            <div className="absolute inset-y-0 left-1/3 w-px bg-white/40" />
            <div className="absolute inset-y-0 left-2/3 w-px bg-white/40" />
            <div className="absolute inset-x-0 top-1/3 h-px bg-white/40" />
            <div className="absolute inset-x-0 top-2/3 h-px bg-white/40" />
            <div
              className="absolute w-3.5 h-3.5 -translate-x-1/2 -translate-y-1/2 border-2 border-[#E11D48] bg-white/30"
              style={{ left: `${norm.posX}%`, top: `${norm.posY}%` }}
            />
          </div>
        )}

        {/* Drag Hint & Coordinates OSD */}
        {hasEditableImage && (
          <div className="pointer-events-none absolute inset-x-1.5 bottom-1.5 z-20 flex items-center justify-between gap-1 font-tech text-[9px] text-white">
            <span className="px-1.5 py-0.5 bg-[#040712]/85 border border-white/30 inline-flex items-center gap-1">
              <Move className="w-2.5 h-2.5 text-[#38BDF8]" />
              <span>Kéo ảnh để căn khung</span>
            </span>
            <span className="px-1.5 py-0.5 bg-[#040712]/85 border border-white/30 tabular-nums">
              {norm.posX}% · {norm.posY}% · {norm.scale}%
            </span>
          </div>
        )}
      </div>

      {/* Framing Controls (Active when using a display image URL/file) */}
      {hasEditableImage && (
        <div className="p-3 border border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#050814] space-y-2.5">
          {/* Quick Presets */}
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => emit({ posX: 50, posY: 20 })}
              className="px-2 py-1 font-tech text-[10px] font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E22] hover:border-[#002BFF] hover:text-[#002BFF]"
            >
              Căn Mặt / Trên
            </button>
            <button
              type="button"
              onClick={() => emit({ posX: 50, posY: 50 })}
              className="px-2 py-1 font-tech text-[10px] font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E22] hover:border-[#002BFF] hover:text-[#002BFF]"
            >
              Chính Giữa
            </button>
            <button
              type="button"
              onClick={() => emit({ posX: 50, posY: 80 })}
              className="px-2 py-1 font-tech text-[10px] font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E22] hover:border-[#002BFF] hover:text-[#002BFF]"
            >
              Căn Dưới
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...DEFAULT_DISPLAY_SETTINGS })}
              className="ml-auto px-2 py-1 font-tech text-[10px] font-bold border border-[#E11D48]/60 text-[#E11D48] bg-white dark:bg-[#080E22] hover:bg-[#E11D48] hover:text-white inline-flex items-center gap-1"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              <span>Đặt Lại</span>
            </button>
          </div>

          {/* Fit Mode Toggle */}
          {showFitToggle && (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => emit({ fit: 'cover' })}
                aria-pressed={norm.fit === 'cover'}
                className={`px-2 py-1.5 font-sans text-[11px] font-bold border inline-flex items-center justify-center gap-1 transition-colors ${
                  norm.fit === 'cover'
                    ? 'bg-[#002BFF] text-white border-[#070B19]'
                    : 'bg-white dark:bg-[#080E22] text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                }`}
              >
                <Maximize2 className="w-3 h-3" />
                <span>Lấp Đầy (Cover)</span>
              </button>
              <button
                type="button"
                onClick={() => emit({ fit: 'contain' })}
                aria-pressed={norm.fit === 'contain'}
                className={`px-2 py-1.5 font-sans text-[11px] font-bold border inline-flex items-center justify-center gap-1 transition-colors ${
                  norm.fit === 'contain'
                    ? 'bg-[#002BFF] text-white border-[#070B19]'
                    : 'bg-white dark:bg-[#080E22] text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                }`}
              >
                <Minimize2 className="w-3 h-3" />
                <span>Trọn Ảnh (Contain)</span>
              </button>
            </div>
          )}

          {/* Precision Sliders */}
          <div className="space-y-2">
            <div>
              <div className="flex items-center justify-between font-tech text-[10px] mb-0.5">
                <label htmlFor={`${idPrefix}-pos-x`} className="font-bold">
                  Căn Ngang (X)
                </label>
                <span className="tabular-nums text-[var(--cobalt)] font-bold">{norm.posX}%</span>
              </div>
              <input
                id={`${idPrefix}-pos-x`}
                type="range"
                min={0}
                max={100}
                value={norm.posX}
                onChange={(e) => emit({ posX: parseInt(e.target.value, 10) })}
                className="w-full accent-[#002BFF]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between font-tech text-[10px] mb-0.5">
                <label htmlFor={`${idPrefix}-pos-y`} className="font-bold">
                  Căn Dọc (Y)
                </label>
                <span className="tabular-nums text-[var(--cobalt)] font-bold">{norm.posY}%</span>
              </div>
              <input
                id={`${idPrefix}-pos-y`}
                type="range"
                min={0}
                max={100}
                value={norm.posY}
                onChange={(e) => emit({ posY: parseInt(e.target.value, 10) })}
                className="w-full accent-[#002BFF]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between font-tech text-[10px] mb-0.5">
                <label htmlFor={`${idPrefix}-scale`} className="font-bold">
                  Thu Phóng (Zoom)
                </label>
                <span className="tabular-nums text-[var(--crimson)] font-bold">{norm.scale}%</span>
              </div>
              <input
                id={`${idPrefix}-scale`}
                type="range"
                min={100}
                max={250}
                step={5}
                value={norm.scale}
                onChange={(e) => emit({ scale: parseInt(e.target.value, 10) })}
                className="w-full accent-[#E11D48]"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
