import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';

interface RealityCheckModalProps {
  isOpen: boolean;
  onClose: (verifiedLabel: string) => void;
}

const CAPTCHA_CELLS = [
  { id: 0, label: 'Hào Quang Lục Dực', type: 'eye' },
  { id: 1, label: 'Cột Điện Số 00 · 66kV', type: 'pole' },
  { id: 2, label: 'Biển Báo Rẽ Trái Thứ 6', type: 'sign' },
  { id: 3, label: 'Bóng Người Qua Đường 04:44', type: 'shadow' },
  { id: 4, label: 'Đồng Tử Sao Đỏ', type: 'star' },
  { id: 5, label: 'Mạng Lưới Cáp Cao Thế', type: 'wire' },
  { id: 6, label: 'Vạch Kẻ Đường 04:44', type: 'bench' },
  { id: 7, label: 'Bầu Trời Màn Hình Xanh', type: 'crt' },
  { id: 8, label: 'Biển Báo Bạc Lỏng', type: 'mirror' },
];

export const RealityCheckModal: React.FC<RealityCheckModalProps> = ({ isOpen, onClose }) => {
  const [selected, setSelected] = useState<number[]>([]);
  const [glitching, setGlitching] = useState(false);
  const [seedOffset, setSeedOffset] = useState(0);

  if (!isOpen) return null;

  const toggleSquare = (idx: number) => {
    setSelected((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
    );
  };

  const triggerComplete = (statusText: string) => {
    setGlitching(true);
    window.setTimeout(() => {
      setGlitching(false);
      setSelected([]);
      onClose(statusText);
    }, 260);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040712]/82"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reality-check-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) triggerComplete('Người Qua Đường (PASSERBY)');
      }}
    >
      <div
        className={`retro-box w-full max-w-[440px] overflow-hidden transition-transform duration-150 ${
          glitching ? 'scale-[0.98] translate-x-1 -translate-y-0.5 invert' : ''
        }`}
      >
        <div className="retro-titlebar">
          <span>SYSTEM://KIEM_CHUNG_NHAN_TINH.EXE</span>
          <button
            type="button"
            onClick={() => triggerComplete('Người Qua Đường Phi Nhân')}
            aria-label="Đóng hộp thoại kiểm chứng nhân tính"
            className="w-6 h-6 bg-white text-[#002BFF] border border-[#070B19] font-black text-base leading-none flex items-center justify-center hover:bg-[#E11D48] hover:text-white"
          >
            ×
          </button>
        </div>

        {/* Captcha Banner matching attached prototype */}
        <div className="relative p-4 text-white bg-gradient-to-br from-[#064E63] via-[#0B3B8C] to-[#002BFF]">
          <div className="font-pixel text-xs opacity-90">Hãy chọn tất cả các ô có chứa</div>
          <h2 id="reality-check-title" className="font-pixel text-3xl font-bold leading-tight my-0.5">
            một con người
          </h2>
          <div className="font-pixel text-[11px] opacity-85">
            Nếu không có ai dưới cột điện số 00, nhấn Bỏ Qua — 通行、標識につき。
          </div>
          <div
            aria-hidden="true"
            className="absolute right-3.5 bottom-3.5 w-10 h-10 border-2 border-white bg-[#1D4ED8]/85 flex items-center justify-center font-pixel text-xl shadow-[3px_3px_0_#070B19]"
          >
            ←
          </div>
        </div>

        {/* 3x3 Grid */}
        <div className="p-3 grid grid-cols-3 gap-1.5 bg-white">
          {CAPTCHA_CELLS.map((cell, idx) => {
            const actualIndex = (idx + seedOffset) % CAPTCHA_CELLS.length;
            const item = CAPTCHA_CELLS[actualIndex];
            const isChecked = selected.includes(idx);

            return (
              <button
                key={cell.id}
                type="button"
                onClick={() => toggleSquare(idx)}
                aria-pressed={isChecked}
                aria-label={`Ô thứ ${idx + 1}: ${item.label}`}
                className={`relative aspect-square border-2 overflow-hidden flex items-center justify-center bg-[#050814] transition-transform ${
                  isChecked
                    ? 'border-[#E11D48] outline-4 outline-[#E11D48] scale-95'
                    : 'border-[#BFDBFE] hover:border-[#002BFF]'
                }`}
              >
                <svg viewBox="0 0 80 80" className="w-full h-full" fill="none">
                  {item.type === 'eye' && (
                    <>
                      <path d="M10 40 Q40 16 70 40 Q40 64 10 40 Z" stroke="#38BDF8" strokeWidth="2.5" />
                      <circle cx="40" cy="40" r="10" stroke="#002BFF" strokeWidth="2.2" />
                      <circle cx="40" cy="40" r="4.5" fill="#E11D48" />
                    </>
                  )}
                  {item.type === 'pole' && (
                    <>
                      <rect x="36" y="6" width="8" height="68" fill="#38BDF8" />
                      <rect x="16" y="20" width="48" height="4" fill="#FFFFFF" />
                      <path d="M0 24 Q40 44 80 22" stroke="#38BDF8" strokeWidth="1.5" />
                    </>
                  )}
                  {item.type === 'sign' && (
                    <>
                      <circle cx="40" cy="40" r="24" fill="#002BFF" stroke="#FFFFFF" strokeWidth="2.5" />
                      <path d="M48 48 L48 36 Q48 30 40 30 L32 30 L32 24 L22 33 L32 42 L32 36 L40 36 L40 48 Z" fill="#FFF" />
                    </>
                  )}
                  {item.type === 'shadow' && (
                    <>
                      <circle cx="40" cy="26" r="10" fill="#38BDF8" />
                      <path d="M24 72 L32 40 L48 40 L56 72" fill="#38BDF8" />
                      <text x="34" y="30" className="fill-[#E11D48] text-[12px] font-bold">
                        ?
                      </text>
                    </>
                  )}
                  {item.type === 'star' && (
                    <>
                      <circle cx="40" cy="40" r="26" stroke="#38BDF8" strokeDasharray="3 3" strokeWidth="1.5" />
                      <path d="M40 14 L46 34 L66 40 L46 46 L40 66 L34 46 L14 40 L34 34 Z" fill="#E11D48" />
                    </>
                  )}
                  {item.type === 'wire' && (
                    <>
                      <path d="M4 12 L76 68 M76 12 L4 68 M4 40 L76 40" stroke="#38BDF8" strokeWidth="2" />
                      <circle cx="40" cy="40" r="8" stroke="#E11D48" strokeWidth="2" />
                    </>
                  )}
                  {item.type === 'bench' && (
                    <>
                      <rect x="14" y="42" width="52" height="8" fill="#002BFF" />
                      <line x1="22" y1="50" x2="22" y2="66" stroke="#38BDF8" strokeWidth="3" />
                      <line x1="58" y1="50" x2="58" y2="66" stroke="#38BDF8" strokeWidth="3" />
                      <text x="16" y="28" className="fill-[#38BDF8] font-mono text-[11px] font-bold">
                        04:44
                      </text>
                    </>
                  )}
                  {item.type === 'crt' && (
                    <>
                      <rect x="14" y="18" width="52" height="42" fill="#002BFF" stroke="#FFFFFF" strokeWidth="2" />
                      <line x1="20" y1="32" x2="60" y2="32" stroke="#E11D48" strokeWidth="2" strokeDasharray="4 2" />
                      <line x1="20" y1="44" x2="54" y2="44" stroke="#FFFFFF" strokeWidth="2" />
                    </>
                  )}
                  {item.type === 'mirror' && (
                    <>
                      <rect x="18" y="18" width="20" height="20" stroke="#38BDF8" strokeWidth="2" />
                      <rect x="42" y="18" width="20" height="20" stroke="#38BDF8" strokeWidth="2" />
                      <rect x="30" y="44" width="20" height="20" stroke="#E11D48" strokeWidth="2" />
                    </>
                  )}
                </svg>

                {isChecked && (
                  <span className="absolute top-1 left-1 w-5 h-5 bg-[#002BFF] text-white border border-white font-pixel text-xs flex items-center justify-center">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Footer Controls */}
        <div className="px-3 py-2.5 bg-[#F8FAFC] border-t border-[#BFDBFE] flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSeedOffset((prev) => prev + 2)}
            aria-label="Trộn lại lưới kiểm chứng"
            className="px-2.5 py-1 border-2 border-[#002BFF] bg-white text-[#070B19] hover:bg-[#002BFF] hover:text-white inline-flex items-center gap-1 font-pixel text-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                triggerComplete(
                  selected.length > 0 ? 'Kẻ Mộng Du Đã Xác Thực' : 'Người Qua Đường Tỉnh Thức'
                )
              }
              className="px-3 py-1.5 border-2 border-[#002BFF] bg-white text-[#070B19] hover:bg-[#002BFF] hover:text-white font-pixel text-xs font-bold"
            >
              Xác Minh ({selected.length})
            </button>
            <button
              type="button"
              onClick={() => triggerComplete('Người Qua Đường (PASSERBY // 通行人)')}
              className="px-3 py-1.5 bg-[#002BFF] text-white border-2 border-[#070B19] shadow-[2px_2px_0px_#070B19] hover:bg-[#1D4ED8] font-pixel text-xs font-bold"
            >
              Bỏ Qua
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
