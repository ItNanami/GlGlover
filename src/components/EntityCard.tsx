import React from 'react';
import { Pencil, Video } from 'lucide-react';
import type { Entity } from '../types';
import {
  formatAnomalyLabel,
  formatModeShortBadge,
} from '../utils/archiveLogic';
import { EntityArtwork } from './EntityArtwork';

interface EntityCardProps {
  entity: Entity;
  onSelect: (entity: Entity) => void;
  onTagClick: (tag: string) => void;
  isOwner?: boolean;
  onEdit?: (entity: Entity) => void;
  isRevealed?: boolean;
}

export const EntityCard: React.FC<EntityCardProps> = ({
  entity,
  onSelect,
  onTagClick,
  isOwner = false,
  onEdit,
  isRevealed = false,
}) => {
  const isLiminal = entity.mode === 'LIMINAL // OPW';

  return (
    <article
      className={`group retro-box flex flex-col overflow-hidden transition-all duration-150 hover:-translate-x-[3px] hover:-translate-y-[3px] ${
        isRevealed ? 'entity-card-revealed ' : ''
      }${
        isLiminal
          ? 'hover:shadow-[6px_6px_0px_var(--crimson)]'
          : 'hover:shadow-[6px_6px_0px_var(--cobalt)]'
      }`}
    >
      {/* Card Topbar matching attached prototype (.card-topbar) */}
      <div className="px-2.5 py-1.5 flex items-center justify-between gap-2 border-b-2 border-[var(--border)] bg-[var(--bg-sub)] font-tech text-[10px]">
        <span className="font-bold text-[var(--cobalt)] truncate">{entity.id}</span>
        <div className="flex items-center gap-1.5 shrink-0">
          {isOwner && onEdit && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(entity);
              }}
              aria-label={`Chỉnh sửa hồ sơ ${entity.name}`}
              title="Chỉnh sửa hồ sơ"
              className="px-1.5 py-0.5 bg-[#002BFF] text-white font-bold inline-flex items-center gap-1 hover:bg-[#E11D48] transition-colors"
            >
              <Pencil className="w-2.5 h-2.5" />
              <span>Sửa</span>
            </button>
          )}
          <span className="text-[var(--text-muted)] tabular-nums">
            ĐỒNG BỘ {entity.syncRate}%
          </span>
        </div>
      </div>

      {/* Main Clickable Portrait & Summary */}
      <button
        type="button"
        onClick={() => onSelect(entity)}
        className="text-left flex-1 flex flex-col focus-visible:outline-2 focus-visible:outline-[#E11D48]"
        aria-label={`Mở hồ sơ nhân vật ${entity.name}`}
      >
        {/* Artwork (.card-art) with Resting Cobalt Filter + Hover Static Glitch Layers */}
        <div className="relative aspect-[4/4.2] w-full bg-[#070B19] border-b-2 border-[var(--border)] overflow-hidden">
          <EntityArtwork
            avatarUrl={entity.avatarUrl}
            svgArtVariant={entity.svgArtVariant}
            name={entity.name}
            entityId={entity.id}
            posX={entity.avatarPosX}
            posY={entity.avatarPosY}
            scale={entity.avatarScale}
            fit={entity.avatarFit}
            className="w-full h-full"
          />

          {/* Weirdcore / Y2K Static Glitch Overlay Layers (active on card hover) */}
          <div aria-hidden="true" className="entity-glitch-static absolute inset-0 z-10" />
          <div aria-hidden="true" className="entity-glitch-scanbeam absolute inset-x-0 top-0 h-1/4 z-10" />
          <div aria-hidden="true" className="entity-glitch-tear-a absolute inset-x-0 top-0 h-[5px] z-10" />
          <div aria-hidden="true" className="entity-glitch-tear-b absolute inset-x-0 top-0 h-[3px] z-10" />

          {/* Hover Signal-Lock OSD Indicator */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 right-2 z-20 px-1.5 py-0.5 bg-[#040712]/90 border border-[#E11D48] text-[#FFE4E6] font-pixel text-[11px] opacity-0 group-hover:opacity-100 transition-opacity duration-150"
          >
            ✦ NHIỄU SÓNG
          </span>

          {/* Top-left Mode Badge (.card-mode-badge) */}
          <span
            className="absolute top-2 left-2 z-20 px-2 py-0.5 font-pixel-block text-[11px] text-white border border-[#070B19] shadow-[2px_2px_0px_#070B19]"
            style={{ backgroundColor: isLiminal ? '#E11D48' : '#002BFF' }}
          >
            {formatModeShortBadge(entity.mode)}
          </span>

          {entity.videoUrl && (
            <span className="absolute top-8 right-2 z-20 px-1.5 py-0.5 bg-[#070B19]/90 text-[#38BDF8] border border-[#38BDF8] font-tech text-[9px] font-bold inline-flex items-center gap-1">
              <Video className="w-2.5 h-2.5" />
              <span>ĐỘNG ẢNH</span>
            </span>
          )}

          {/* Bottom-right Anomaly Class Badge (.card-class-badge) */}
          <span className="absolute bottom-2 right-2 z-20 px-1.5 py-0.5 font-pixel text-[11px] bg-[#070B19]/92 text-[#38BDF8] border border-[#38BDF8]">
            CẤP {formatAnomalyLabel(entity.anomalyClass).toUpperCase()}
          </span>
        </div>

        {/* Body (.card-body) */}
        <div className="p-3.5 pb-2.5 flex-1 flex flex-col justify-between bg-[var(--bg-surface)]">
          <div>
            <h3 className="entity-title-glitch font-pixel-block text-[15px] leading-snug text-[var(--text-main)] group-hover:text-[var(--cobalt)] transition-colors mb-1.5">
              {entity.name}
            </h3>
            <p className="text-xs text-[var(--text-muted)] line-clamp-2 leading-relaxed">
              {entity.tagline}
            </p>
          </div>
        </div>
      </button>

      {/* Tags & Footer inside card-body matching prototype */}
      <div className="px-3.5 pb-3 pt-1 bg-[var(--bg-surface)] space-y-2.5">
        <div className="flex flex-wrap gap-1">
          {entity.tags.slice(0, 3).map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onTagClick(tag);
              }}
              className="px-1.5 py-0.5 font-tech text-[10px] bg-[var(--bg-sub)] text-[var(--cobalt)] border border-[#002BFF]/35 dark:border-[#38BDF8]/40 hover:border-[var(--crimson)] hover:text-[var(--crimson)] transition-colors whitespace-nowrap"
            >
              {tag}
            </button>
          ))}
          {entity.tags.length > 3 && (
            <span className="px-1.5 py-0.5 font-tech text-[10px] text-[var(--text-muted)]">
              +{entity.tags.length - 3}
            </span>
          )}
        </div>

        <div className="pt-2 border-t border-dashed border-[#002BFF]/30 dark:border-[#38BDF8]/30 flex items-center justify-between font-tech text-[10px] text-[var(--text-muted)]">
          <span className="truncate">{entity.author}</span>
          <button
            type="button"
            onClick={() => onSelect(entity)}
            className="font-bold text-[var(--crimson)] hover:underline shrink-0"
          >
            XEM HỒ SƠ →
          </button>
        </div>
      </div>
    </article>
  );
};

export const EmptyArchiveState: React.FC<{ onReset: () => void }> = ({ onReset }) => (
  <div className="retro-box py-10 px-5 text-center my-5">
    <div className="font-pixel text-2xl sm:text-3xl font-bold text-[var(--crimson)] mb-2">
      ERR 404 // MẤT TÍN HIỆU
    </div>
    <p className="font-tech text-xs sm:text-[13px] text-[var(--text-muted)] mb-4 max-w-md mx-auto">
      Không tìm thấy Tần Số Đơn hay Vùng Nhiễu Sóng nào trùng khớp dưới chân cột điện số 00.
    </p>
    <button
      type="button"
      onClick={onReset}
      className="px-4 py-2 bg-[#002BFF] text-white font-pixel text-xs font-bold border-2 border-[#070B19] shadow-[3px_3px_0px_#070B19] hover:bg-[#1D4ED8] transition-colors"
    >
      ĐẶT LẠI TẦN SỐ
    </button>
  </div>
);
