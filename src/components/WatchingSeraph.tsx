import React, { useEffect, useRef, useState } from 'react';

interface WatchingSeraphProps {
  compact?: boolean;
}

export const WatchingSeraph: React.FC<WatchingSeraphProps> = ({ compact = false }) => {
  const containerRef = useRef<HTMLButtonElement | null>(null);
  const [pupilOffset, setPupilOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isBlinking, setIsBlinking] = useState(false);

  useEffect(() => {
    const handlePointerMove = (e: MouseEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dx = e.clientX - centerX;
      const dy = e.clientY - centerY;
      const dist = Math.hypot(dx, dy) || 1;
      const maxRadius = compact ? 6 : 8;
      const factor = Math.min(dist / 210, 1);
      setPupilOffset({
        x: (dx / dist) * maxRadius * factor,
        y: (dy / dist) * maxRadius * factor,
      });
    };

    window.addEventListener('mousemove', handlePointerMove, { passive: true });
    return () => window.removeEventListener('mousemove', handlePointerMove);
  }, [compact]);

  useEffect(() => {
    let blinkTimeout: number;
    let openTimeout: number;

    const scheduleBlink = () => {
      const nextDelay = 2800 + Math.random() * 4000;
      blinkTimeout = window.setTimeout(() => {
        setIsBlinking(true);
        openTimeout = window.setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 140);
      }, nextDelay);
    };

    scheduleBlink();
    return () => {
      window.clearTimeout(blinkTimeout);
      window.clearTimeout(openTimeout);
    };
  }, []);

  const triggerBlink = () => {
    setIsBlinking(true);
    window.setTimeout(() => setIsBlinking(false), 160);
  };

  if (compact) {
    return (
      <button
        type="button"
        ref={containerRef}
        onClick={triggerBlink}
        title="Con mắt Seraphim trên cột điện số 00 đang dõi theo con trỏ của bạn"
        aria-label="Con mắt Seraphim theo dõi con trỏ"
        className="w-12 h-12 border-2 border-[var(--border)] bg-[var(--bg-sub)] flex items-center justify-center relative shrink-0 cursor-crosshair focus-visible:outline-2 focus-visible:outline-[#E11D48]"
      >
        <svg viewBox="0 0 80 80" width="44" height="44" aria-hidden="true">
          <path
            d="M5 40 Q18 18 35 28 M75 40 Q62 18 45 28 M8 48 Q22 62 35 52 M72 48 Q58 62 45 52"
            stroke="var(--cobalt)"
            strokeWidth="2"
            fill="none"
          />
          <path
            d="M12 40 Q40 16 68 40 Q40 64 12 40 Z"
            fill="#FFFFFF"
            stroke="var(--cobalt)"
            strokeWidth="3"
          />
          <g
            style={{
              transform: `translate(${pupilOffset.x.toFixed(2)}px, ${pupilOffset.y.toFixed(2)}px)`,
              transition: 'transform 60ms linear',
            }}
          >
            <circle cx="40" cy="40" r="10.5" fill="#002BFF" />
            <circle cx="40" cy="40" r="5" fill="#070B19" />
            <circle cx="40" cy="40" r="2" fill="#E11D48" />
            <circle cx="36" cy="36" r="2" fill="#FFFFFF" />
          </g>
          <rect
            x="8"
            y="12"
            width="64"
            height={isBlinking ? 56 : 0}
            fill="var(--cobalt)"
            style={{ transition: 'height 110ms ease' }}
          />
        </svg>
        <span
          aria-hidden="true"
          className="absolute top-0.5 right-1 text-[9px] leading-none text-[var(--crimson)]"
        >
          ✦
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      ref={containerRef}
      onClick={triggerBlink}
      title="Đài Thiên Nhãn Seraph-06 · Cảm Ứng Thị Giác"
      className="relative select-none cursor-crosshair flex items-center justify-center w-48 h-28 shrink-0 bg-transparent border-0 p-0 focus-visible:outline-2 focus-visible:outline-[#E11D48]"
      aria-label="Đài Thiên Nhãn Seraphim sáu cánh theo dõi con trỏ"
    >
      <svg
        viewBox="0 0 236 138"
        className="w-full h-full overflow-visible"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle
          cx="118"
          cy="69"
          r="59"
          stroke="currentColor"
          className="text-[#002BFF]/35 dark:text-[#38BDF8]/40"
          strokeWidth="1.2"
          strokeDasharray="5 3"
        />
        <circle
          cx="118"
          cy="69"
          r="48"
          stroke="currentColor"
          className="text-[#002BFF]/75 dark:text-[#38BDF8]/80"
          strokeWidth="1.6"
        />
        <circle
          cx="118"
          cy="69"
          r="39"
          stroke="currentColor"
          className="text-[#002BFF]/20 dark:text-[#38BDF8]/28"
          strokeWidth="4.5"
        />

        <path
          d="M70 52 C44 18, 22 9, 4 13 C17 29, 34 42, 58 56 M50 45 C32 29, 18 23, 9 24"
          className="stroke-[#002BFF] dark:stroke-[#38BDF8]"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M166 52 C192 18, 214 9, 232 13 C219 29, 202 42, 178 56 M186 45 C204 29, 218 23, 227 24"
          className="stroke-[#002BFF] dark:stroke-[#38BDF8]"
          strokeWidth="1.8"
          strokeLinecap="round"
        />

        <path
          d="M62 69 C32 61, 11 64, 2 71 C19 76, 39 76, 62 73"
          className="stroke-[#002BFF] dark:stroke-[#38BDF8]"
          strokeWidth="1.8"
        />
        <circle cx="32" cy="69" r="2.6" className="fill-[#002BFF] dark:fill-[#38BDF8]" />
        <path
          d="M174 69 C204 61, 225 64, 234 71 C217 76, 197 76, 174 73"
          className="stroke-[#002BFF] dark:stroke-[#38BDF8]"
          strokeWidth="1.8"
        />
        <circle cx="204" cy="69" r="2.6" className="fill-[#002BFF] dark:fill-[#38BDF8]" />

        <path
          d="M70 85 C46 106, 26 119, 11 123 C31 112, 48 99, 66 83"
          className="stroke-[#002BFF] dark:stroke-[#38BDF8]"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M166 85 C190 106, 210 119, 225 123 C205 112, 188 99, 170 83"
          className="stroke-[#002BFF] dark:stroke-[#38BDF8]"
          strokeWidth="1.8"
          strokeLinecap="round"
        />

        <line x1="118" y1="3" x2="118" y2="17" stroke="#E11D48" strokeWidth="1.6" strokeDasharray="2 2" />
        <line x1="118" y1="121" x2="118" y2="135" stroke="#E11D48" strokeWidth="1.6" strokeDasharray="2 2" />

        <g
          style={{
            transformOrigin: '118px 69px',
            transform: isBlinking ? 'scaleY(0.08)' : 'scaleY(1)',
            transition: 'transform 110ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <path
            d="M66 69 Q118 28 170 69 Q118 110 66 69 Z"
            className="fill-white dark:fill-[#070B19] stroke-[#002BFF] dark:stroke-[#38BDF8]"
            strokeWidth="2.5"
          />

          <g
            style={{
              transform: `translate(${pupilOffset.x.toFixed(2)}px, ${pupilOffset.y.toFixed(2)}px)`,
              transition: 'transform 60ms linear',
            }}
          >
            <circle
              cx="118"
              cy="69"
              r="17.5"
              className="fill-[#002BFF]/15 dark:fill-[#002BFF]/35 stroke-[#002BFF] dark:stroke-[#38BDF8]"
              strokeWidth="2"
            />
            <circle cx="118" cy="69" r="12" className="stroke-[#1D4ED8] dark:stroke-[#93C5FD]" strokeWidth="1.5" />
            <circle cx="118" cy="69" r="7.5" className="fill-[#070B19] dark:fill-[#002BFF]" />
            <path
              d="M118 55.5 L120.8 66.2 L131.5 69 L120.8 71.8 L118 82.5 L115.2 71.8 L104.5 69 L115.2 66.2 Z"
              fill="#E11D48"
            />
            <circle cx="112" cy="63" r="2.2" fill="#FFFFFF" />
          </g>
        </g>

        <text x="16" y="18" className="fill-[#002BFF] dark:fill-[#38BDF8] text-[11px] font-mono font-bold">
          + + +
        </text>
        <text x="206" y="18" className="fill-[#E11D48] text-[11px] font-mono">
          ✦
        </text>
      </svg>
    </button>
  );
};
