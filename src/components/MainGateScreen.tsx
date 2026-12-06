import React, { useEffect, useState } from 'react';
import { ArrowRight, Compass, Lock, Music, Palette, Pencil, User as UserIcon, VolumeX } from 'lucide-react';
import type { BgmPreset, PasserbyProfile, RealityTheme, SiteConfig, SiteDisplaySlot } from '../types';
import { BGM_TRACKS } from '../utils/bgmEngine';
import { getDisplayImageStyle, sanitizeDisplayImageUrl } from '../utils/archiveLogic';
import { WatchingSeraph } from './WatchingSeraph';
import { EntityArtwork } from './EntityArtwork';
import { PageBackgroundLayer } from './PageBackgroundLayer';

interface MainGateScreenProps {
  siteConfig: SiteConfig;
  entityCount: number;
  theme: RealityTheme;
  onChangeTheme: (theme: RealityTheme) => void;
  selectedBgm: BgmPreset;
  onSelectBgm: (preset: BgmPreset) => void;
  onEnterArchive: (playMusic: boolean) => void;
  onOpen3DRealm: () => void;
  isOwner: boolean;
  passerbyProfile: PasserbyProfile | null;
  onOpenPasserbyProfile: () => void;
  onOpenOwnerPortal: (displayTab?: SiteDisplaySlot) => void;
}

const THEME_OPTIONS: Array<{ id: RealityTheme; label: string }> = [
  { id: 'daylight', label: '☀ BẠCH NHẬT' },
  { id: 'risograph', label: '◈ MỰC LAM' },
  { id: 'midnight', label: '☾ MÀN HÌNH XANH' },
];

export const MainGateScreen: React.FC<MainGateScreenProps> = ({
  siteConfig,
  entityCount,
  theme,
  onChangeTheme,
  selectedBgm,
  onSelectBgm,
  onEnterArchive,
  onOpen3DRealm,
  isOwner,
  passerbyProfile,
  onOpenPasserbyProfile,
  onOpenOwnerPortal,
}) => {
  const [skyImgFailed, setSkyImgFailed] = useState(false);
  const [seraphImgFailed, setSeraphImgFailed] = useState(false);

  const resolvedSkyImageUrl = sanitizeDisplayImageUrl(siteConfig.blueScreenSkyImageUrl);
  const skyDisplayStyle = getDisplayImageStyle({
    posX: siteConfig.blueScreenSkyPosX,
    posY: siteConfig.blueScreenSkyPosY,
    scale: siteConfig.blueScreenSkyScale,
    fit: 'cover',
  });

  const resolvedGateImageUrl =
    sanitizeDisplayImageUrl(siteConfig.gateDisplayImageUrl) ||
    '/src/assets/images/original_seraph_klein_lineart_1796485223900.jpg';
  const gateDisplayStyle = getDisplayImageStyle({
    posX: siteConfig.gateDisplayPosX,
    posY: siteConfig.gateDisplayPosY,
    scale: siteConfig.gateDisplayScale,
    fit: 'cover',
  });

  useEffect(() => {
    setSkyImgFailed(false);
  }, [resolvedSkyImageUrl]);

  useEffect(() => {
    setSeraphImgFailed(false);
  }, [resolvedGateImageUrl]);

  return (
    <div
      className="min-h-screen denchuu-grid-bg text-[var(--text-main)] relative overflow-x-hidden flex flex-col justify-between"
      data-state="main-gate"
    >
      <PageBackgroundLayer siteConfig={siteConfig} />

      {theme === 'midnight' && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 crt-scanlines" />
      )}

      {/* Background Y2K Concentric Circles matching prototype */}
      <div className="bg-decor" aria-hidden="true">
        <svg
          className="absolute -left-[90px] top-[60px] w-[340px] h-[340px] text-[var(--cobalt)]"
          viewBox="0 0 300 300"
          fill="none"
        >
          <circle cx="150" cy="150" r="130" stroke="currentColor" strokeWidth="10" />
          <circle cx="150" cy="150" r="90" stroke="currentColor" strokeWidth="2" strokeDasharray="8 6" />
          <circle cx="150" cy="150" r="42" fill="currentColor" />
        </svg>
        <svg
          className="absolute -right-[70px] bottom-[40px] w-[300px] h-[300px] text-[var(--cobalt)]"
          viewBox="0 0 260 260"
          fill="none"
        >
          <circle cx="130" cy="130" r="110" stroke="currentColor" strokeWidth="3" />
          <circle cx="130" cy="130" r="65" stroke="currentColor" strokeWidth="12" />
          <path
            d="M130 5 L140 120 L255 130 L140 140 L130 255 L120 140 L5 130 L120 120 Z"
            fill="#E11D48"
            opacity="0.5"
          />
        </svg>
      </div>

      {/* Top Chrome Bar & Lore Marquee Ticker */}
      <div className="relative z-30">
        <div className="chrome-bar" />
        <div className="ticker-wrap">
          <div className="ticker-track">
            <span>✦ TẦN SỐ ĐÈN ĐƯỜNG THỨ 7 · DENCHUU PROTOCOL // SERAPH-06</span>
            <span>[!] 04:44 SÁNG — BẦU TRỜI ĐÓNG BĂNG MÀN HÌNH XANH TẠI CỘT ĐIỆN SỐ 00</span>
            <span>NGƯỜI QUA ĐƯỜNG (PASSERBY // 通行人) • TẦN SỐ ĐƠN • VÙNG NHIỄU SÓNG</span>
            <span className="text-[#FF85A1]">✦ [TÍN HIỆU ĐỒNG BỘ: 99.4%] — 通行、標識につき。</span>
            <span>✦ TẦN SỐ ĐÈN ĐƯỜNG THỨ 7 · DENCHUU PROTOCOL // SERAPH-06</span>
            <span>[!] 04:44 SÁNG — BẦU TRỜI ĐÓNG BĂNG MÀN HÌNH XANH TẠI CỘT ĐIỆN SỐ 00</span>
            <span>NGƯỜI QUA ĐƯỜNG (PASSERBY // 通行人) • TẦN SỐ ĐƠN • VÙNG NHIỄU SÓNG</span>
            <span className="text-[#FF85A1]">✦ [TÍN HIỆU ĐỒNG BỘ: 99.4%] — 通行、標識につき。</span>
          </div>
        </div>
      </div>

      {/* Minimal Brutalist Header Strip */}
      <header className="relative z-30 bg-[var(--bg-surface)] border-b-2 border-[var(--border)]">
        <div className="max-w-[1220px] w-full mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <WatchingSeraph compact />
            <div>
              <div className="font-pixel text-xl sm:text-2xl font-bold leading-none flex items-center gap-1.5">
                <span className="text-[var(--cobalt)]">DENCHUU</span>
                <span className="text-[var(--crimson)]">//</span>
                <span>SERAPH-06</span>
              </div>
              <div className="font-tech text-[10px] text-[var(--text-muted)] mt-1 flex items-center gap-2">
                <span>TẦN SỐ ĐÈN ĐƯỜNG THỨ 7 · 通行、標識につき。</span>
                <span className="bg-[var(--crimson)] text-white px-1.5 py-0.5 text-[9px] font-bold">
                  04:44
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-tech text-xs shrink-0">
            <span className="hidden lg:inline text-[var(--text-muted)] tabular-nums">
              {entityCount} TẦN SỐ ĐÃ NIÊM PHONG
            </span>
            <button
              type="button"
              onClick={onOpenPasserbyProfile}
              className="px-3 py-1.5 border-2 border-[var(--cobalt)] bg-[var(--bg-surface)] text-[var(--cobalt)] hover:bg-[var(--cobalt)] hover:text-white transition-colors font-pixel text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap max-w-[200px]"
            >
              <UserIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {passerbyProfile ? passerbyProfile.displayName : 'NGƯỜI SANG ĐƯỜNG'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onOpenOwnerPortal()}
              className="px-3 py-1.5 border-2 border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:bg-[var(--cobalt)] hover:text-white transition-colors font-pixel text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{isOwner ? 'QUẢN TRỊ CHỦ QUÁN' : 'CỔNG CHỦ QUÁN'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Retro Window Splash Gate */}
      <main className="relative z-20 max-w-[1220px] w-full mx-auto px-4 py-7 flex-1 flex items-center">
        <section className="retro-box w-full overflow-hidden">
          <div className="retro-titlebar">
            <span className="truncate">
              C:\COT_DIEN_00\DENCHUU_PROTOCOL\SERAPH_06_GATE.SYS
            </span>
            <span className="font-bold shrink-0 text-[#FFE4E6] sm:text-white">
              [TÍN HIỆU ĐỒNG BỘ: 99.4%]
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left 7 Cols: Exact Splash Lore Text + Theme/BGM Pre-Flight + Primary Enter Button */}
            <div className="lg:col-span-7 p-6 sm:p-8 pl-8 sm:pl-10 relative flex flex-col justify-between gap-6">
              <div
                aria-hidden="true"
                className="crimson-dashed absolute left-3 top-3 bottom-3"
              />

              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="bg-[#002BFF] text-white font-tech text-[10px] font-bold px-2 py-0.5 tracking-wider">
                    [TÍN HIỆU ĐỒNG BỘ: 99.4%]
                  </span>
                  <span className="border border-[var(--crimson)] text-[var(--crimson)] font-tech text-[10px] font-bold px-2 py-0.5">
                    ✦ PASSERBY // 通行人 · CỘT ĐIỆN SỐ 00
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl lg:text-[2.15rem] font-black leading-tight text-[var(--text-main)]">
                  {siteConfig.gateHeadline}{' '}
                  <span className="text-[var(--cobalt)] underline decoration-[var(--crimson)] underline-offset-4">
                    SERAPH-06
                  </span>
                </h1>

                {/* Exact Lore Intro Copy Box */}
                <div className="p-4 bg-[var(--bg-sub)] border-l-4 border-[var(--cobalt)] text-sm sm:text-[15px] leading-relaxed text-[var(--text-main)] whitespace-pre-line font-sans">
                  {siteConfig.gateSubtext}
                </div>

                {/* Custom Terminology Quick Glossary Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-tech text-[11px]">
                  <div className="p-2.5 border border-[var(--border)] bg-[var(--bg-surface)]">
                    <div className="font-bold text-[var(--cobalt)]">
                      → TẦN SỐ ĐƠN · DƯ ẢNH
                    </div>
                    <div className="text-[var(--text-muted)] text-[10px]">
                      SOLO ECHO // 単一波長 (Đối thoại 1-1)
                    </div>
                  </div>
                  <div className="p-2.5 border border-[var(--crimson)] bg-[var(--bg-surface)]">
                    <div className="font-bold text-[var(--crimson)]">
                      ✦ VÙNG NHIỄU SÓNG · MỘNG CẢNH MỞ
                    </div>
                    <div className="text-[var(--text-muted)] text-[10px]">
                      GLITCH REALM // 異常領域 (Thế giới mở)
                    </div>
                  </div>
                </div>
              </div>

              {/* Theme & BGM Pre-flight Controls */}
              <div className="pt-4 border-t border-dashed border-[var(--border)] space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-tech text-[11px] font-bold text-[var(--text-muted)]">
                    <Palette className="w-3.5 h-3.5 text-[var(--cobalt)]" />
                    <span>SẮC ĐỘ THỰC TẠI:</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {THEME_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeTheme(opt.id)}
                        className={`px-2.5 py-1 font-pixel text-xs font-bold border-2 transition-colors whitespace-nowrap ${
                          theme === opt.id
                            ? 'bg-[#002BFF] text-white border-[#070B19] shadow-[2px_2px_0px_#070B19]'
                            : 'bg-[var(--bg-sub)] text-[var(--text-main)] border-[var(--border)] hover:border-[var(--crimson)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 font-tech text-[11px] font-bold text-[var(--text-muted)] mb-2">
                    <Music className="w-3.5 h-3.5 text-[var(--crimson)]" />
                    <span>GIAI ĐIỆU PHÁT SÓNG KHI BƯỚC QUA VẠCH KẺ ĐƯỜNG:</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {BGM_TRACKS.map((track) => {
                      const active = selectedBgm === track.id;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => onSelectBgm(track.id)}
                          className={`px-2.5 py-2 text-left border-2 transition-colors ${
                            active
                              ? 'bg-[#002BFF] text-white border-[#070B19] shadow-[2px_2px_0px_#E11D48]'
                              : 'bg-[var(--bg-sub)] text-[var(--text-main)] border-[var(--border)] hover:border-[var(--crimson)]'
                          }`}
                        >
                          <div className="text-xs font-bold truncate">{track.title}</div>
                          <div
                            className={`font-tech text-[10px] truncate ${
                              active ? 'text-sky-100' : 'text-[var(--text-muted)]'
                            }`}
                          >
                            {track.subtitle}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Primary CTA & Secondary Actions */}
              <div className="pt-1 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onEnterArchive(true)}
                  className="px-5 py-3 bg-[#002BFF] text-white font-pixel text-sm sm:text-base font-bold border-2 border-[#070B19] shadow-[4px_4px_0px_#070B19] hover:bg-[#1D4ED8] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-all inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <span>[ {siteConfig.gateButtonLabel} ]</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onEnterArchive(false)}
                  className="px-3.5 py-3 bg-[var(--bg-surface)] text-[var(--text-main)] font-pixel text-xs font-bold border-2 border-[var(--border)] hover:bg-[var(--cobalt)] hover:text-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <VolumeX className="w-3.5 h-3.5" />
                  <span>VÀO TĨNH LẶNG</span>
                </button>

                <button
                  type="button"
                  onClick={onOpen3DRealm}
                  className="px-3.5 py-3 bg-[#E11D48] text-white font-pixel text-xs font-bold border-2 border-[#070B19] shadow-[3px_3px_0px_#070B19] hover:bg-[#BE123C] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>CÕI TRỤ 3D</span>
                </button>
              </div>
            </div>

            {/* Right 5 Cols: Editable Blue Screen Sky Frame + Original Seraph Plate */}
            <div className="lg:col-span-5 border-t-2 lg:border-t-0 lg:border-l-2 border-[var(--border)] bg-gradient-to-br from-[#002BFF] via-[#1D4ED8] to-[#070B19] p-5 flex flex-col justify-between gap-4 text-white">
              <div className="flex items-center justify-between gap-2 font-tech text-[10px] text-sky-200 border-b border-white/25 pb-2">
                <span>BLUE SCREEN SKY // 04:44:00</span>
                <div className="flex items-center gap-2 shrink-0">
                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => onOpenOwnerPortal('sky')}
                      className="px-2 py-0.5 bg-white/15 hover:bg-white hover:text-[#002BFF] border border-white/40 text-white font-tech text-[10px] font-bold inline-flex items-center gap-1 transition-colors"
                    >
                      <Pencil className="w-2.5 h-2.5" />
                      <span>Sửa ảnh</span>
                    </button>
                  )}
                  <span className="text-[#FF85A1] font-bold">✦ 6-WINGS SIGNAL</span>
                </div>
              </div>

              {/* Editable Blue Screen Sky Image OR Default Liquid-Chrome Traffic Signage SVG */}
              <div className="border-2 border-white/40 bg-[#040712]/35 overflow-hidden">
                {resolvedSkyImageUrl && !skyImgFailed ? (
                  <div className="relative aspect-[320/220] w-full overflow-hidden bg-[#070B19]">
                    <div
                      className="w-full h-full"
                      style={{
                        transform: skyDisplayStyle.transform,
                        transformOrigin: skyDisplayStyle.transformOrigin,
                      }}
                    >
                      <img
                        src={resolvedSkyImageUrl}
                        alt="Hình ảnh hiển thị Blue Screen Sky 04:44"
                        referrerPolicy="no-referrer"
                        onError={() => setSkyImgFailed(true)}
                        style={{
                          objectFit: skyDisplayStyle.objectFit,
                          objectPosition: skyDisplayStyle.objectPosition,
                        }}
                        className="w-full h-full"
                      />
                    </div>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 px-2.5 py-1.5 bg-gradient-to-t from-[#040712]/85 via-[#040712]/40 to-transparent flex items-center justify-between font-tech text-[10px] text-white"
                    >
                      <span className="font-bold">通行、標識につき。</span>
                      <span className="text-sky-200">BLUE SCREEN SKY</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-2">
                    <svg viewBox="0 0 320 220" className="w-full h-auto block" aria-hidden="true">
                      <defs>
                        <linearGradient id="gateChrome" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#FFFFFF" />
                          <stop offset="45%" stopColor="#94A3B8" />
                          <stop offset="70%" stopColor="#002BFF" />
                          <stop offset="100%" stopColor="#F8FAFC" />
                        </linearGradient>
                      </defs>
                      <circle cx="230" cy="70" r="56" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="5 4" fill="none" opacity="0.6" />
                      <circle cx="230" cy="70" r="32" stroke="#38BDF8" strokeWidth="6" fill="none" opacity="0.8" />
                      <line x1="230" y1="15" x2="230" y2="220" stroke="#070B19" strokeWidth="10" />
                      <line x1="185" y1="45" x2="275" y2="45" stroke="#070B19" strokeWidth="5" />
                      <line x1="195" y1="72" x2="265" y2="72" stroke="#070B19" strokeWidth="4" />
                      <path d="M0 28 Q110 85 190 45 M0 55 Q120 110 270 45 M0 82 Q130 120 200 72" stroke="#E0F2FE" strokeWidth="1.4" fill="none" opacity="0.85" />
                      <path d="M10 15 L140 5 L85 45 L160 65 L35 78 Z" fill="url(#gateChrome)" opacity="0.9" />
                      <g transform="translate(86, 108)">
                        <circle cx="0" cy="0" r="33" fill="#002BFF" stroke="#FFFFFF" strokeWidth="3.5" />
                        <path d="M12 16 L12 -2 Q12 -10 2 -10 L-8 -10 L-8 -18 L-22 -6 L-8 6 L-8 -2 L2 -2 Q4 -2 4 0 L4 16 Z" fill="#FFFFFF" />
                      </g>
                      <g transform="translate(154, 80)">
                        <circle cx="0" cy="0" r="20" fill="#002BFF" stroke="#E11D48" strokeWidth="6" />
                        <line x1="-13" y1="-13" x2="13" y2="13" stroke="#E11D48" strokeWidth="5" />
                      </g>
                      <g transform="translate(148, 162)">
                        <polygon points="0,-32 34,26 -34,26" fill="#002BFF" stroke="#FFFFFF" strokeWidth="3" strokeLinejoin="round" />
                        <path d="M-15 6 Q0 -8 15 6 Q0 20 -15 6 Z" fill="#FFFFFF" />
                        <circle cx="0" cy="6" r="4.5" fill="#002BFF" />
                        <circle cx="0" cy="6" r="2" fill="#E11D48" />
                      </g>
                      <path d="M42 150 L45 162 L57 165 L45 168 L42 180 L39 168 L27 165 L39 162 Z" fill="#E11D48" />
                      <path d="M280 120 L282 128 L290 130 L282 132 L280 140 L278 132 L270 130 L278 128 Z" fill="#E11D48" />
                      <text x="14" y="206" fill="#FFFFFF" fontFamily="Noto Sans JP, sans-serif" fontWeight="900" fontSize="14">
                        通行、標識につき。
                      </text>
                    </svg>
                  </div>
                )}
              </div>

              {/* Original Generated Artwork Preview Card */}
              <div className="border-2 border-white/60 bg-[#070B19] overflow-hidden">
                <div className="px-2.5 py-1 bg-[#070B19] border-b border-white/25 font-tech text-[10px] flex items-center justify-between gap-2">
                  <span className="text-sky-300">TƯ LIỆU QUAN TRẮC · CỘT ĐIỆN SỐ 00</span>
                  <div className="flex items-center gap-2 shrink-0">
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => onOpenOwnerPortal('gate')}
                        className="px-1.5 py-0.5 bg-white/10 hover:bg-white hover:text-[#002BFF] border border-white/30 text-white font-tech text-[9px] font-bold inline-flex items-center gap-1 transition-colors"
                      >
                        <Pencil className="w-2.5 h-2.5" />
                        <span>Sửa ảnh</span>
                      </button>
                    )}
                    <span className="text-[#E11D48]">✦</span>
                  </div>
                </div>
                <div className="aspect-[16/9] overflow-hidden bg-[#070B19]">
                  {!seraphImgFailed ? (
                    <div
                      className="w-full h-full"
                      style={{
                        transform: gateDisplayStyle.transform,
                        transformOrigin: gateDisplayStyle.transformOrigin,
                      }}
                    >
                      <img
                        src={resolvedGateImageUrl}
                        alt="Hình ảnh hiển thị Cổng Vào Tần Số Đèn Đường Thứ 7"
                        referrerPolicy="no-referrer"
                        onError={() => setSeraphImgFailed(true)}
                        style={{
                          objectFit: gateDisplayStyle.objectFit,
                          objectPosition: gateDisplayStyle.objectPosition,
                        }}
                        className="w-full h-full"
                      />
                    </div>
                  ) : (
                    <EntityArtwork
                      svgArtVariant="klein-wings"
                      name="Seraph-06"
                      entityId="#SRPH-006"
                      disableDuotone
                      className="w-full h-full"
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-20 border-t-2 border-[var(--border)] bg-[var(--bg-surface)] py-3.5 px-4 font-tech text-[11px] text-[var(--text-muted)]">
        <div className="max-w-[1220px] mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>{siteConfig.footerNote}</span>
          <div className="flex flex-wrap items-center gap-3">
            {isOwner && (
              <button
                type="button"
                onClick={() => onOpenOwnerPortal('bg')}
                className="px-2 py-0.5 border border-[var(--border)] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] font-tech text-[10px] font-bold inline-flex items-center gap-1 transition-colors"
              >
                <Pencil className="w-3 h-3" />
                <span>Chỉnh Ảnh Nền</span>
              </button>
            )}
            <span className="text-[var(--crimson)] font-bold">✦ 6-WINGS PROTOCOL · CHẾ ĐỘ XEM CÔNG KHAI</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
