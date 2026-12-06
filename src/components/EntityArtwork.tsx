import React, { useEffect, useState } from 'react';
import type { ImageFitMode, SvgArtVariant } from '../types';
import { getDisplayImageStyle } from '../utils/archiveLogic';

interface EntityArtworkProps {
  avatarUrl?: string;
  svgArtVariant?: SvgArtVariant;
  name: string;
  entityId: string;
  className?: string;
  disableDuotone?: boolean;
  posX?: number;
  posY?: number;
  scale?: number;
  fit?: ImageFitMode;
}

export const EntityArtwork: React.FC<EntityArtworkProps> = ({
  avatarUrl,
  svgArtVariant,
  name,
  entityId,
  className = '',
  disableDuotone = false,
  posX,
  posY,
  scale,
  fit,
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [avatarUrl]);

  if (avatarUrl && !imgError) {
    const displayStyle = getDisplayImageStyle({ posX, posY, scale, fit });
    return (
      <div className={`relative overflow-hidden bg-[#070B19] ${className}`}>
        <div
          className="w-full h-full"
          style={{
            transform: displayStyle.transform,
            transformOrigin: displayStyle.transformOrigin,
          }}
        >
          <img
            src={avatarUrl}
            alt={`Chân dung ${name} (${entityId})`}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            style={{
              objectFit: displayStyle.objectFit,
              objectPosition: displayStyle.objectPosition,
            }}
            className={`w-full h-full ${disableDuotone ? '' : 'entity-cobalt-media'}`}
          />
        </div>
        {!disableDuotone && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 entity-cobalt-veil"
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070B19]/75 via-transparent to-transparent opacity-85"
        />
      </div>
    );
  }

  const svgFilterClass = disableDuotone ? '' : 'entity-cobalt-media';
  const renderVeil = () =>
    !disableDuotone ? (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 entity-cobalt-veil"
      />
    ) : null;

  // 1. Original Bespoke Liquid-Chrome & Klein-Blue Japanese Signage Poster ('chrome-signage')
  if (svgArtVariant === 'chrome-signage') {
    const uid = entityId.replace(/[^a-zA-Z0-9]/g, '') || 'srph';
    return (
      <div
        className={`relative overflow-hidden bg-[#1D4ED8] flex items-center justify-center ${className}`}
      >
        <svg
          viewBox="0 0 320 420"
          className={`w-full h-full ${svgFilterClass}`}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id={`sky-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="45%" stopColor="#0047AB" />
              <stop offset="100%" stopColor="#0022FF" />
            </linearGradient>
            <linearGradient id={`chromeA-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="22%" stopColor="#94A3B8" />
              <stop offset="46%" stopColor="#0F172A" />
              <stop offset="68%" stopColor="#E2E8F0" />
              <stop offset="86%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#FFFFFF" />
            </linearGradient>
            <linearGradient id={`chromeB-${uid}`} x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="30%" stopColor="#1E293B" />
              <stop offset="58%" stopColor="#CBD5E1" />
              <stop offset="82%" stopColor="#0022FF" />
              <stop offset="100%" stopColor="#FFFFFF" />
            </linearGradient>
          </defs>

          <rect width="320" height="420" fill={`url(#sky-${uid})`} />

          {/* Architectural Wireframe Grid in Sky */}
          <g stroke="#FFFFFF" strokeOpacity="0.24" strokeWidth="0.9">
            <line x1="0" y1="70" x2="320" y2="28" />
            <line x1="0" y1="118" x2="320" y2="76" />
            <line x1="56" y1="0" x2="56" y2="420" strokeDasharray="4 4" />
            <line x1="268" y1="0" x2="268" y2="420" strokeDasharray="4 4" />
          </g>

          {/* Diagonal Sweeping Liquid-Chrome Ribbons (Back Layer) */}
          <path
            d="M-30 138 C64 56, 178 24, 344 -18 L348 34 C208 66, 98 118, -22 198 Z"
            fill={`url(#chromeA-${uid})`}
            stroke="#070B19"
            strokeWidth="1.2"
          />
          <path
            d="M-24 282 C88 216, 186 196, 348 116 L348 168 C206 238, 108 264, -18 338 Z"
            fill={`url(#chromeB-${uid})`}
            stroke="#070B19"
            strokeWidth="1.2"
          />

          {/* Galvanized Steel Signpost */}
          <rect x="190" y="148" width="14" height="272" fill="#0F172A" />
          <rect x="193" y="148" width="4" height="272" fill="#CBD5E1" />

          {/* Prohibited Red-Rim Cobalt Sign */}
          <g transform="translate(106, 146)">
            <circle cx="0" cy="0" r="42" fill="#0022FF" stroke="#FFFFFF" strokeWidth="3.5" />
            <circle cx="0" cy="0" r="36" stroke="#E11D48" strokeWidth="9" />
            <line x1="-25" y1="-25" x2="25" y2="25" stroke="#E11D48" strokeWidth="9" />
          </g>

          {/* Rectangular One-Way Guidance Sign */}
          <g transform="translate(44, 232) rotate(-5)">
            <rect
              x="0"
              y="0"
              width="108"
              height="56"
              rx="4"
              fill="#0022FF"
              stroke="#FFFFFF"
              strokeWidth="3.5"
            />
            <path
              d="M18 28 H82 M64 14 L86 28 L64 42"
              stroke="#FFFFFF"
              strokeWidth="9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* Circular Curved-Arrow Sign */}
          <g transform="translate(188, 196)">
            <circle cx="0" cy="0" r="49" fill="#070B19" transform="translate(4, 5)" />
            <circle cx="0" cy="0" r="48" fill="#0022FF" stroke="#FFFFFF" strokeWidth="4" />
            <path
              d="M16 24 V-4 C16 -18, 4 -24, -12 -24 H-24 M-10 -36 L-26 -24 L-10 -12"
              stroke="#FFFFFF"
              strokeWidth="10"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* Pedestrian Crosswalk Blue Triangle Sign */}
          <g transform="translate(198, 304)">
            <path
              d="M0 -56 L62 52 L-62 52 Z"
              fill="#0022FF"
              stroke="#FFFFFF"
              strokeWidth="5"
              strokeLinejoin="round"
            />
            <line x1="-38" y1="38" x2="38" y2="38" stroke="#FFFFFF" strokeWidth="6" />
            <circle cx="0" cy="-16" r="7.5" fill="#FFFFFF" />
            <path
              d="M0 -6 L-3 14 M-1 -1 L-15 12 M-1 -1 L14 10 M-3 14 L-14 34 M-3 14 L11 34"
              stroke="#FFFFFF"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
          </g>

          {/* Foreground Sculptural Liquid-Chrome Wing Shard */}
          <path
            d="M14 48 C68 88, 138 92, 246 44 C188 106, 118 122, 22 96 Z"
            fill={`url(#chromeA-${uid})`}
          />
          <path
            d="M196 368 C242 344, 278 312, 316 266 C298 332, 262 374, 206 396 Z"
            fill={`url(#chromeB-${uid})`}
          />

          {/* Registration Marks & Sino-Vietnamese Caption */}
          <text
            x="18"
            y="34"
            fill="#FFFFFF"
            fontFamily="monospace"
            fontSize="11"
            fontWeight="bold"
          >
            THÔNG HÀNH · YẾT THỊ
          </text>
          <text
            x="18"
            y="402"
            fill="#FFFFFF"
            fontFamily="monospace"
            fontSize="11"
            fontWeight="bold"
          >
            BIỂN BÁO BẠC LỎNG · {entityId}
          </text>
        </svg>
        {renderVeil()}
      </div>
    );
  }

  // 2. Stark White + Klein-Blue Vector Seraph Lineart ('klein-wings')
  if (svgArtVariant === 'klein-wings') {
    return (
      <div
        className={`relative overflow-hidden bg-white dark:bg-[#05091B] flex items-center justify-center ${className}`}
      >
        <svg
          viewBox="0 0 320 420"
          className={`w-full h-full ${svgFilterClass}`}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect width="320" height="420" className="fill-white dark:fill-[#05091B]" />
          {/* Left Y2K Concentric Circles */}
          <circle cx="18" cy="86" r="78" stroke="#0022FF" strokeWidth="3" />
          <circle cx="18" cy="86" r="56" stroke="#0022FF" strokeWidth="2" strokeDasharray="5 4" />
          <circle cx="18" cy="242" r="64" fill="#0022FF" />
          <circle cx="18" cy="242" r="42" className="fill-white dark:fill-[#05091B]" />
          <circle cx="18" cy="242" r="24" fill="#0022FF" />

          {/* Upper Halo Target */}
          <circle cx="192" cy="76" r="44" stroke="#0022FF" strokeWidth="6" />
          <circle cx="192" cy="76" r="16" fill="#0022FF" />

          {/* Technical Crosshairs & Blocks */}
          <text x="86" y="192" fill="#0022FF" fontFamily="monospace" fontSize="16" fontWeight="bold">
            + + +
          </text>
          <rect x="86" y="212" width="44" height="32" fill="#0022FF" />
          <rect x="138" y="212" width="22" height="22" fill="#0022FF" />

          {/* Six-Winged Ocular Seraphim Line-Art Cluster */}
          <g stroke="#0022FF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            {/* Feathered Wing Blades Covering Center */}
            <path
              d="M214 236 C168 188, 152 146, 174 118 C198 144, 224 176, 244 218 Z"
              className="fill-white dark:fill-[#08112E]"
            />
            <path
              d="M226 252 C254 190, 286 152, 312 144 C302 188, 282 232, 248 266 Z"
              className="fill-white dark:fill-[#08112E]"
            />
            <path
              d="M198 268 C142 254, 114 276, 108 308 C144 304, 178 294, 212 282 Z"
              className="fill-white dark:fill-[#08112E]"
            />
            <path
              d="M232 282 C268 276, 298 296, 314 334 C276 328, 248 312, 222 296 Z"
              className="fill-white dark:fill-[#08112E]"
            />
            <path
              d="M214 294 C184 334, 172 372, 182 406 C204 378, 220 344, 228 304 Z"
              className="fill-white dark:fill-[#08112E]"
            />

            {/* Wing-Eyes */}
            <ellipse cx="198" cy="174" rx="15" ry="8" />
            <circle cx="198" cy="174" r="4.5" fill="#0022FF" />

            <ellipse cx="272" cy="206" rx="15" ry="8" transform="rotate(-24 272 206)" />
            <circle cx="272" cy="206" r="4.5" fill="#0022FF" />

            <ellipse cx="158" cy="284" rx="16" ry="8" transform="rotate(-12 158 284)" />
            <circle cx="158" cy="284" r="4.5" fill="#0022FF" />

            <ellipse cx="268" cy="304" rx="15" ry="7.5" transform="rotate(18 268 304)" />
            <circle cx="268" cy="304" r="4.5" fill="#E11D48" stroke="none" />
          </g>

          <text
            x="20"
            y="398"
            fill="#0022FF"
            fontFamily="monospace"
            fontSize="11"
            fontWeight="bold"
          >
            LỤC DỰC BẢN VẼ · {entityId}
          </text>
        </svg>
        {renderVeil()}
      </div>
    );
  }

  // 3. Risograph Prussian-Blue & Crimson Star Ophanim Print ('riso-ophanim')
  if (svgArtVariant === 'riso-ophanim') {
    return (
      <div
        className={`relative overflow-hidden bg-[#FAF7F1] dark:bg-[#070D22] flex items-center justify-center ${className}`}
      >
        <svg
          viewBox="0 0 320 420"
          className={`w-full h-full ${svgFilterClass}`}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect width="320" height="420" className="fill-[#FAF7F1] dark:fill-[#070D22]" />

          {/* Vertical Crimson Suture Columns */}
          <line
            x1="22"
            y1="14"
            x2="22"
            y2="406"
            stroke="#E11D48"
            strokeWidth="4"
            strokeDasharray="8 6"
          />
          <line
            x1="286"
            y1="110"
            x2="286"
            y2="406"
            stroke="#E11D48"
            strokeWidth="4"
            strokeDasharray="8 6"
          />

          {/* Framed Risograph Ink Plates */}
          <rect
            x="40"
            y="28"
            width="172"
            height="118"
            fill="#091538"
            stroke="#070B19"
            strokeWidth="1.5"
          />
          <rect
            x="64"
            y="112"
            width="184"
            height="236"
            fill="#1D4ED8"
            fillOpacity="0.16"
            stroke="#091538"
            strokeWidth="1.5"
          />

          {/* Stylized Printmaking Wing Silhouette */}
          <path
            d="M44 134 C98 134, 138 164, 162 204 C184 166, 206 132, 232 108 C226 156, 208 198, 178 228 L142 326 L122 318 L144 240 C100 222, 64 188, 44 134 Z"
            fill="#091538"
          />
          <path
            d="M58 148 C96 152, 126 174, 148 202"
            stroke="#FAF7F1"
            strokeWidth="3"
            strokeDasharray="6 4"
          />

          {/* Three Porcelain Concentric Cobalt-Iris Spheres */}
          {[
            { cx: 226, cy: 214, r: 34 },
            { cx: 194, cy: 288, r: 36 },
            { cx: 122, cy: 356, r: 32 },
          ].map((eye, idx) => (
            <g key={idx}>
              <circle
                cx={eye.cx - 5}
                cy={eye.cy - 6}
                r={eye.r}
                fill="#091538"
                fillOpacity="0.85"
              />
              <circle
                cx={eye.cx}
                cy={eye.cy}
                r={eye.r}
                fill="#FFFFFF"
                stroke="#091538"
                strokeWidth="1.6"
              />
              <circle cx={eye.cx - 2} cy={eye.cy - 2} r={14} stroke="#0047AB" strokeWidth="4.5" />
              <circle cx={eye.cx - 2} cy={eye.cy - 2} r={6} fill="#091538" />
            </g>
          ))}

          {/* Crimson 4-Point Seraph Stars (✦) */}
          {[
            { x: 268, y: 84, s: 22 },
            { x: 216, y: 248, s: 18 },
            { x: 156, y: 318, s: 20 },
          ].map((st, idx) => (
            <path
              key={idx}
              d={`M${st.x} ${st.y - st.s} L${st.x + st.s * 0.24} ${st.y - st.s * 0.24} L${st.x + st.s} ${st.y} L${st.x + st.s * 0.24} ${st.y + st.s * 0.24} L${st.x} ${st.y + st.s} L${st.x - st.s * 0.24} ${st.y + st.s * 0.24} L${st.x - st.s} ${st.y} L${st.x - st.s * 0.24} ${st.y - st.s * 0.24} Z`}
              fill="#E11D48"
            />
          ))}

          <text
            x="40"
            y="402"
            className="fill-[#091538] dark:fill-[#93C5FD]"
            fontFamily="monospace"
            fontSize="11"
            fontWeight="bold"
          >
            BẢN KHẮC ĐỒNG TỬ · {entityId}
          </text>
        </svg>
        {renderVeil()}
      </div>
    );
  }

  // 4. Japanese Pedestrian Signal Seraph ('ocular-semaphore')
  if (svgArtVariant === 'ocular-semaphore') {
    return (
      <div
        className={`relative overflow-hidden bg-[#F8FAFC] dark:bg-[#070D22] flex items-center justify-center ${className}`}
      >
        <svg
          viewBox="0 0 300 400"
          className={`w-full h-full ${svgFilterClass}`}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect width="300" height="400" className="fill-[#F4F8FF] dark:fill-[#070D22]" />
          <line
            x1="18"
            y1="16"
            x2="18"
            y2="356"
            stroke="#E11D48"
            strokeWidth="3"
            strokeDasharray="5 5"
          />
          <path d="M0 52 Q150 94 300 38" stroke="#0022FF" strokeWidth="2.2" />
          <path d="M0 72 Q140 118 300 66" stroke="#0022FF" strokeWidth="1.3" />
          <path
            d="M0 88 Q170 134 300 92"
            stroke="#070B19"
            className="dark:stroke-[#60A5FA]"
            strokeWidth="1"
            strokeDasharray="5 3"
          />
          <rect x="236" y="18" width="16" height="382" className="fill-[#0022FF]" />
          <rect
            x="210"
            y="70"
            width="68"
            height="6"
            className="fill-[#070B19] dark:fill-[#E2E8F0]"
          />
          <rect
            x="78"
            y="68"
            width="144"
            height="196"
            stroke="#0022FF"
            strokeWidth="3"
            className="fill-white dark:fill-[#050814]"
          />
          <rect x="90" y="80" width="120" height="80" className="fill-[#0022FF]" />
          <polygon points="78,118 14,72 34,134 78,144" fill="#0022FF" opacity="0.9" />
          <polygon points="222,118 286,72 266,134 222,144" fill="#0022FF" opacity="0.9" />
          <polygon points="78,160 10,166 30,196 78,184" fill="#0047AB" />
          <polygon points="222,160 290,166 270,196 222,184" fill="#0047AB" />
          <circle cx="150" cy="120" r="28" fill="#FFFFFF" />
          <circle cx="150" cy="120" r="17" stroke="#0022FF" strokeWidth="3.5" />
          <path
            d="M150 95 L155.5 114.5 L175 120 L155.5 125.5 L150 145 L144.5 125.5 L125 120 L144.5 114.5 Z"
            fill="#E11D48"
          />
          <rect
            x="90"
            y="172"
            width="120"
            height="80"
            stroke="#0022FF"
            strokeWidth="2"
            strokeDasharray="4 4"
          />
          <circle cx="150" cy="298" r="15" fill="#0022FF" />
          <path d="M124 374 L140 322 L160 322 L176 374" stroke="#0022FF" strokeWidth="10" />
          <text
            x="28"
            y="384"
            className="fill-[#0022FF] dark:fill-[#60A5FA] font-mono text-[11px] font-bold"
          >
            TÍN HIỆU BỘ HÀNH · {entityId}
          </text>
        </svg>
        {renderVeil()}
      </div>
    );
  }

  // 5. Perspective Utility Pole Corridor ('pole-labyrinth')
  if (svgArtVariant === 'pole-labyrinth') {
    return (
      <div
        className={`relative overflow-hidden bg-[#F8FAFC] dark:bg-[#070D22] flex items-center justify-center ${className}`}
      >
        <svg
          viewBox="0 0 300 400"
          className={`w-full h-full ${svgFilterClass}`}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect width="300" height="400" className="fill-[#F8FAFC] dark:fill-[#050814]" />
          <circle
            cx="150"
            cy="132"
            r="94"
            stroke="#0022FF"
            strokeWidth="1.5"
            strokeDasharray="6 4"
          />
          <circle cx="150" cy="132" r="66" stroke="#0022FF" strokeWidth="6" opacity="0.22" />
          <circle cx="150" cy="132" r="62" stroke="#0022FF" strokeWidth="2" />
          <circle cx="150" cy="132" r="34" stroke="#E11D48" strokeWidth="1.8" />
          <path
            d="M150 106 L155 127 L176 132 L155 137 L150 158 L145 137 L124 132 L145 127 Z"
            fill="#E11D48"
          />
          {[
            { x: 34, w: 14, y: 40, h: 360 },
            { x: 252, w: 14, y: 40, h: 360 },
            { x: 78, w: 9, y: 105, h: 295 },
            { x: 213, w: 9, y: 105, h: 295 },
            { x: 112, w: 5, y: 165, h: 235 },
            { x: 183, w: 5, y: 165, h: 235 },
          ].map((p, idx) => (
            <g key={idx}>
              <rect x={p.x} y={p.y} width={p.w} height={p.h} fill="#0022FF" />
              <rect
                x={p.x - 14}
                y={p.y + 26}
                width={p.w + 28}
                height={4}
                fill="#070B19"
                className="dark:fill-[#93C5FD]"
              />
            </g>
          ))}
          <line x1="40" y1="66" x2="260" y2="131" stroke="#0022FF" strokeWidth="1.2" />
          <line x1="260" y1="66" x2="40" y2="131" stroke="#0022FF" strokeWidth="1.2" />
          <line
            x1="82"
            y1="131"
            x2="218"
            y2="191"
            stroke="#E11D48"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />
          <circle cx="150" cy="292" r="33" fill="#0022FF" stroke="#FFFFFF" strokeWidth="3.5" />
          <path
            d="M150 313 L150 273 M150 273 L137 286 M150 273 L163 286"
            stroke="#FFFFFF"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text
            x="22"
            y="384"
            className="fill-[#0022FF] dark:fill-[#60A5FA] font-mono text-[11px] font-bold"
          >
            HÀNH LANG 4096 · {entityId}
          </text>
        </svg>
        {renderVeil()}
      </div>
    );
  }

  // 6. Default Seraphic Sigil Fallback ('seraph-sigil')
  return (
    <div
      className={`relative overflow-hidden bg-[#F1F5F9] dark:bg-[#080F26] flex items-center justify-center ${className}`}
    >
      <svg
        viewBox="0 0 300 400"
        className={`w-full h-full ${svgFilterClass}`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle
          cx="150"
          cy="180"
          r="86"
          stroke="#0022FF"
          strokeWidth="2"
          strokeDasharray="5 4"
        />
        <circle cx="150" cy="180" r="54" stroke="#0022FF" strokeWidth="2.5" />
        <path
          d="M80 180 Q150 128 220 180 Q150 232 80 180 Z"
          fill="#FFFFFF"
          stroke="#0022FF"
          strokeWidth="3"
        />
        <circle cx="150" cy="180" r="17" fill="#0022FF" />
        <path
          d="M150 163 L154 176 L167 180 L154 184 L150 197 L146 184 L133 180 L146 176 Z"
          fill="#E11D48"
        />
        <text
          x="22"
          y="376"
          className="fill-[#0022FF] dark:fill-[#60A5FA] font-mono text-[11px] font-bold"
        >
          {entityId} · ẤN KÝ CHÍ THIÊN
        </text>
      </svg>
      {renderVeil()}
    </div>
  );
};
