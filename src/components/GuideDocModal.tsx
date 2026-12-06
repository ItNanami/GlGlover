import React, { useState } from 'react';
import { BookOpen, Check, Copy, ExternalLink, Link2, Settings, X } from 'lucide-react';
import { sanitizeHttpsUrl } from '../utils/archiveLogic';

interface GuideDocModalProps {
  isOpen: boolean;
  onClose: () => void;
  guideDocUrl?: string;
  aiStudioUrl?: string;
  isOwner: boolean;
  onOpenOwnerPortal: () => void;
}

export const GuideDocModal: React.FC<GuideDocModalProps> = ({
  isOpen,
  onClose,
  guideDocUrl,
  aiStudioUrl,
  isOwner,
  onOpenOwnerPortal,
}) => {
  const [copiedKey, setCopiedKey] = useState<'guide' | 'studio' | null>(null);

  if (!isOpen) return null;

  const safeGuideUrl = sanitizeHttpsUrl(guideDocUrl);
  const safeAiStudioUrl = sanitizeHttpsUrl(aiStudioUrl);

  const handleCopy = async (url: string, key: 'guide' | 'studio') => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Fallback if clipboard API blocked in iframe
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#040712]/82 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-doc-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="retro-box w-full max-w-[600px] overflow-hidden my-auto">
        <div className="retro-titlebar">
          <div className="flex items-center gap-2 font-bold truncate">
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span id="guide-doc-modal-title" className="truncate">
              HƯỚNG_DẪN_SỬ_DỤNG://GOOGLE_DOCS.LNK
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ hướng dẫn"
            className="w-6 h-6 bg-white text-[#002BFF] border border-[#070B19] font-black text-base leading-none flex items-center justify-center hover:bg-[#E11D48] hover:text-white transition-colors shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-5 bg-[var(--bg-surface)] space-y-4">
          <div className="space-y-1">
            <div className="font-tech text-[10px] font-bold text-[var(--crimson)]">
              ✦ CẨM NANG LỮ HÀNH · DO CHỦ QUÁN BIÊN SOẠN
            </div>
            <h2 className="font-pixel-block text-lg sm:text-xl text-[var(--text-main)]">
              Tài Liệu Hướng Dẫn (Google Docs)
            </h2>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              Đọc hướng dẫn chi tiết cách sử dụng hồ sơ nhân vật, quy tắc thế giới và cách lấy link Google AI Studio do Chủ Quán đăng tải.
            </p>
          </div>

          {safeGuideUrl ? (
            <div className="p-3.5 border-2 border-[var(--border)] bg-[var(--bg-sub)] space-y-3">
              <div className="font-tech text-[10px] font-bold text-[var(--cobalt)]">
                ĐƯỜNG DẪN GOOGLE DOCS CHÍNH THỨC:
              </div>
              <input
                type="text"
                readOnly
                value={safeGuideUrl}
                aria-label="Đường dẫn Google Docs hướng dẫn"
                onFocus={(e) => e.currentTarget.select()}
                className="w-full px-2.5 py-2 bg-[var(--bg-surface)] border border-[var(--border)] font-tech text-[11px] text-[var(--text-main)]"
              />
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={safeGuideUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-[#002BFF] text-white border-2 border-[#070B19] shadow-[3px_3px_0px_#070B19] hover:bg-[#1D4ED8] font-pixel text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>MỞ GOOGLE DOCS HƯỚNG DẪN</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy(safeGuideUrl, 'guide')}
                  className="px-3.5 py-2 border-2 border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:bg-[var(--cobalt)] hover:text-white font-pixel text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                >
                  {copiedKey === 'guide' ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKey === 'guide' ? 'ĐÃ CHÉP LINK' : 'SAO CHÉP LINK'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4 border-2 border-dashed border-[var(--border)] bg-[var(--bg-sub)] space-y-3">
              <p className="text-xs text-[var(--text-main)] leading-relaxed">
                Chủ Quán chưa gắn đường dẫn Google Docs hướng dẫn cho trang web này.
              </p>
              {isOwner ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenOwnerPortal();
                  }}
                  className="px-3.5 py-2 bg-[#002BFF] text-white border-2 border-[#070B19] shadow-[3px_3px_0px_#070B19] hover:bg-[#1D4ED8] font-pixel text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>GẮN LINK GOOGLE DOCS TRONG CỔNG CHỦ QUÁN</span>
                </button>
              ) : (
                <p className="font-tech text-[10px] text-[var(--text-muted)]">
                  Chỉ Chủ Quán đã xác thực mới có quyền gắn hoặc thay đổi đường dẫn tài liệu hướng dẫn.
                </p>
              )}
            </div>
          )}

          {safeAiStudioUrl && (
            <div className="p-3.5 border-2 border-[var(--border)] bg-[var(--bg-sub)] space-y-2.5">
              <div className="flex items-center gap-1.5 font-tech text-[10px] font-bold text-[var(--crimson)]">
                <Link2 className="w-3.5 h-3.5" />
                <span>LINK GOOGLE AI STUDIO CHUNG CỦA LƯU TRỮ QUÁN:</span>
              </div>
              <input
                type="text"
                readOnly
                value={safeAiStudioUrl}
                aria-label="Đường dẫn Google AI Studio chung"
                onFocus={(e) => e.currentTarget.select()}
                className="w-full px-2.5 py-1.5 bg-[var(--bg-surface)] border border-[var(--border)] font-tech text-[11px] text-[var(--text-main)]"
              />
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={safeAiStudioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-1.5 bg-[#E11D48] text-white border-2 border-[#070B19] shadow-[2px_2px_0px_#070B19] hover:bg-[#BE123C] font-pixel text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>MỞ GG AI STUDIO</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy(safeAiStudioUrl, 'studio')}
                  className="px-3 py-1.5 border-2 border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:bg-[var(--cobalt)] hover:text-white font-pixel text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                >
                  {copiedKey === 'studio' ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKey === 'studio' ? 'ĐÃ CHÉP LINK' : 'LẤY LINK AI STUDIO'}</span>
                </button>
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-dashed border-[var(--border)] flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 border-2 border-[var(--border)] bg-[var(--bg-sub)] text-[var(--text-main)] hover:bg-[var(--cobalt)] hover:text-white font-pixel text-xs font-bold transition-colors"
            >
              ĐÓNG CỬA SỔ
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
