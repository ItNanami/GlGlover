import React, { useEffect, useState } from 'react';
import { SkipForward, Volume2 } from 'lucide-react';
import type { BgmPreset } from '../types';
import { BGM_TRACKS, bgmController } from '../utils/bgmEngine';

interface AmbienceSynthWidgetProps {
  hiddenWhenModalOpen?: boolean;
  defaultPreset?: BgmPreset;
  defaultVolume?: number;
}

export const AmbienceSynthWidget: React.FC<AmbienceSynthWidgetProps> = ({
  hiddenWhenModalOpen = false,
  defaultPreset = 'seraphic-chime',
  defaultVolume = 45,
}) => {
  const [isPlaying, setIsPlaying] = useState(() => bgmController.isPlaying());
  const [preset, setPreset] = useState<BgmPreset>(() => bgmController.getPreset() || defaultPreset);
  const [volume, setVolume] = useState<number>(() => bgmController.getVolume() || defaultVolume);

  useEffect(() => {
    return bgmController.subscribe(() => {
      setIsPlaying(bgmController.isPlaying());
      setPreset(bgmController.getPreset());
      setVolume(bgmController.getVolume());
    });
  }, []);

  const currentTrack = BGM_TRACKS.find((t) => t.id === preset) || BGM_TRACKS[0];

  const handleTogglePlay = async () => {
    if (isPlaying) {
      bgmController.stop();
    } else {
      await bgmController.start(preset, volume);
    }
  };

  const handleNextTrack = async () => {
    const idx = BGM_TRACKS.findIndex((t) => t.id === preset);
    const next = BGM_TRACKS[(idx + 1) % BGM_TRACKS.length];
    await bgmController.setPreset(next.id);
  };

  return (
    <div
      className={`retro-box fixed bottom-3.5 right-3.5 z-40 px-3 py-2 flex items-center gap-2.5 transition-opacity duration-150 ${
        hiddenWhenModalOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <button
        type="button"
        onClick={handleTogglePlay}
        title="Bật/Tắt nhạc nền tần số cột điện 60Hz & hợp âm thiên giới"
        aria-label={isPlaying ? 'Tạm dừng nhạc nền' : 'Phát nhạc nền'}
        className={`w-[34px] h-[34px] border-2 border-[#070B19] font-pixel text-sm font-bold text-white transition-colors flex items-center justify-center shrink-0 ${
          isPlaying ? 'bg-[#E11D48] hover:bg-[#BE123C]' : 'bg-[#002BFF] hover:bg-[#E11D48]'
        }`}
      >
        {isPlaying ? '■' : '▶'}
      </button>

      <div className="min-w-[120px] max-w-[160px]">
        <div className="font-pixel text-xs font-bold text-[var(--cobalt)] leading-tight truncate">
          CỘT ĐIỆN // 60Hz
        </div>
        <div className="font-tech text-[10px] text-[var(--text-muted)] truncate">
          {isPlaying ? currentTrack.title : 'TÍN HIỆU ÂM: TẮT'}
        </div>
        <div className="hidden sm:flex items-center gap-1 mt-0.5">
          <Volume2 className="w-2.5 h-2.5 text-[var(--cobalt)] shrink-0" />
          <input
            type="range"
            min={5}
            max={100}
            value={volume}
            aria-label="Âm lượng nhạc nền"
            onChange={(e) => bgmController.setVolume(parseInt(e.target.value, 10))}
            className="w-20 h-1 accent-[#002BFF]"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={handleNextTrack}
        title={`Đổi bản nhạc (${currentTrack.title})`}
        aria-label="Chuyển bản nhạc nền tiếp theo"
        className="p-1.5 border border-[var(--border)] bg-[var(--bg-sub)] text-[var(--text-main)] hover:bg-[var(--cobalt)] hover:text-white transition-colors"
      >
        <SkipForward className="w-3.5 h-3.5" />
      </button>

      {/* EQ Bars matching prototype (.eq-wrap) */}
      <div className="flex items-end gap-[2px] h-[18px]" aria-hidden="true">
        {[0, 0.15, 0.3, 0.45].map((delay, i) => (
          <span
            key={i}
            style={{ animationDelay: `${delay}s` }}
            className={`w-[4px] h-[4px] ${
              i === 1 ? 'bg-[var(--crimson)]' : 'bg-[var(--cobalt)]'
            } ${isPlaying ? 'eq-bar-active' : ''}`}
          />
        ))}
      </div>
    </div>
  );
};
