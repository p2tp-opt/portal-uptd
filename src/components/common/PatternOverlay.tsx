import React, { useId } from 'react';
import { PatternType } from '../../types/siteSettings';
import { isSafePatternUrl } from '../../utils/theme';

interface PatternOverlayProps {
  patternType: PatternType;
  opacity?: number;
  className?: string;
  customUrl?: string;
  customSize?: number;
}

const PATTERN_SIZES: Record<
  Exclude<PatternType, 'none' | 'custom-vector'>,
  { width: number; height: number }
> = {
  'botanical-leaf': { width: 120, height: 120 },
  'kalimantan-dayak': { width: 120, height: 120 },
  'mega-mendung': { width: 140, height: 92 },
  topography: { width: 140, height: 140 },
  'hex-bio': { width: 72, height: 84 },
  'dot-grid': { width: 40, height: 40 },
};

export const PatternOverlay: React.FC<PatternOverlayProps> = ({
  patternType,
  opacity = 14,
  className = '',
  customUrl,
  customSize = 120,
}) => {
  const rawId = useId();
  const patternId = `uptd-pattern-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  if (patternType === 'none') return null;

  const clampedOpacity = Math.max(0.03, Math.min(0.4, opacity / 100));

  if (patternType === 'custom-vector') {
    if (!isSafePatternUrl(customUrl)) return null;
    const tilePx = Math.max(48, Math.min(280, Math.round(customSize)));
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
        style={{
          opacity: clampedOpacity,
          backgroundImage: `url("${customUrl}")`,
          backgroundRepeat: 'repeat',
          backgroundSize: `${tilePx}px auto`,
          backgroundPosition: 'center',
        }}
      />
    );
  }

  const size = PATTERN_SIZES[patternType] || PATTERN_SIZES['botanical-leaf'];

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      style={{ opacity: clampedOpacity }}
    >
      <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern
            id={patternId}
            width={size.width}
            height={size.height}
            patternUnits="userSpaceOnUse"
          >
            {patternType === 'botanical-leaf' && (
              <g fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round">
                <path d="M22 68 C22 40, 42 22, 68 18 C64 46, 46 66, 22 68 Z" />
                <path d="M22 68 L62 24" />
                <path d="M38 52 L48 54 M46 42 L56 44 M32 58 L34 48" />
                <path d="M78 106 C78 84, 94 70, 114 66 C110 88, 96 102, 78 106 Z" />
                <path d="M78 106 L108 72" />
                <circle cx="96" cy="24" r="3" fill="currentColor" stroke="none" />
                <circle cx="18" cy="102" r="2.5" fill="currentColor" stroke="none" />
              </g>
            )}

            {patternType === 'kalimantan-dayak' && (
              <g
                fill="none"
                stroke="currentColor"
                strokeWidth="1.35"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {/* Perisai & pusat motif Dayak */}
                <path d="M60 18 L84 60 L60 102 L36 60 Z" />
                <path d="M60 32 L74 60 L60 88 L46 60 Z" />
                <circle cx="60" cy="60" r="4.5" fill="currentColor" stroke="none" />
                {/* Sulur pakis (kaluk) empat penjuru simetris */}
                <path d="M60 18 C54 6, 36 4, 28 14 C22 22, 30 34, 40 28 C44 25, 42 18, 36 19" />
                <path d="M60 18 C66 6, 84 4, 92 14 C98 22, 90 34, 80 28 C76 25, 78 18, 84 19" />
                <path d="M60 102 C54 114, 36 116, 28 106 C22 98, 30 86, 40 92 C44 95, 42 102, 36 101" />
                <path d="M60 102 C66 114, 84 116, 92 106 C98 98, 90 86, 80 92 C76 95, 78 102, 84 101" />
                {/* Sulur samping kiri & kanan */}
                <path d="M36 60 C22 58, 12 44, 18 34 C23 26, 33 32, 29 41" />
                <path d="M36 60 C22 62, 12 76, 18 86 C23 94, 33 88, 29 79" />
                <path d="M84 60 C98 58, 108 44, 102 34 C97 26, 87 32, 91 41" />
                <path d="M84 60 C98 62, 108 76, 102 86 C97 94, 87 88, 91 79" />
                {/* Titik aksen sudut */}
                <circle cx="8" cy="8" r="2" fill="currentColor" stroke="none" />
                <circle cx="112" cy="8" r="2" fill="currentColor" stroke="none" />
                <circle cx="8" cy="112" r="2" fill="currentColor" stroke="none" />
                <circle cx="112" cy="112" r="2" fill="currentColor" stroke="none" />
              </g>
            )}

            {patternType === 'mega-mendung' && (
              <g
                fill="none"
                stroke="currentColor"
                strokeWidth="1.35"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {/* Lapisan luar awan Mega Mendung */}
                <path d="M0 46 C12 24, 36 20, 48 34 C54 16, 82 14, 92 32 C104 20, 128 24, 140 46" />
                <path d="M0 54 C14 70, 34 72, 48 58 C62 72, 78 72, 92 58 C106 72, 126 70, 140 54" />
                {/* Lapisan kontur dalam */}
                <path d="M12 46 C22 30, 38 30, 46 42 C56 26, 80 26, 88 42 C98 30, 118 30, 128 46" />
                <path d="M16 52 C26 62, 38 62, 48 52 C58 62, 78 62, 88 52 C98 62, 114 62, 124 52" />
                {/* Pusaran spiral awan */}
                <path d="M32 46 C32 41, 24 40, 24 46 C24 51, 31 53, 35 49" />
                <path d="M70 42 C70 36, 61 36, 61 43 C61 49, 71 51, 76 46" />
                <path d="M108 46 C108 41, 116 40, 116 46 C116 51, 109 53, 105 49" />
                {/* Awan baris selang-seling atas/bawah */}
                <path d="M22 10 C34 2, 52 4, 62 12 C74 2, 96 2, 112 12" strokeOpacity="0.65" />
                <path d="M22 82 C34 90, 52 88, 62 80 C74 90, 96 90, 112 80" strokeOpacity="0.65" />
              </g>
            )}

            {patternType === 'topography' && (
              <g fill="none" stroke="currentColor" strokeWidth="1.2">
                <path d="M-10 35 C25 15, 55 55, 95 30 C120 15, 138 28, 150 40" />
                <path d="M-10 72 C30 48, 65 92, 102 66 C126 50, 140 62, 155 76" />
                <path d="M-10 112 C28 92, 62 128, 105 104 C128 90, 142 102, 155 114" />
                <ellipse cx="48" cy="54" rx="22" ry="11" />
                <ellipse cx="106" cy="96" rx="18" ry="9" />
              </g>
            )}

            {patternType === 'hex-bio' && (
              <g fill="none" stroke="currentColor" strokeWidth="1.2">
                <polygon points="36,4 68,22 68,58 36,76 4,58 4,22" />
                <polygon points="36,16 56,28 56,52 36,64 16,52 16,28" strokeOpacity="0.55" />
                <circle cx="36" cy="40" r="3.5" fill="currentColor" stroke="none" />
              </g>
            )}

            {patternType === 'dot-grid' && (
              <g fill="currentColor">
                <circle cx="8" cy="8" r="1.75" />
                <circle cx="28" cy="8" r="1.25" fillOpacity="0.5" />
                <circle cx="8" cy="28" r="1.25" fillOpacity="0.5" />
                <circle cx="28" cy="28" r="1.75" />
                <path
                  d="M0 40 L40 0"
                  stroke="currentColor"
                  strokeWidth="0.7"
                  strokeOpacity="0.35"
                  fill="none"
                />
              </g>
            )}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
    </div>
  );
};

interface VectorAccentProps {
  variant?: 'hero-wave' | 'botanical-corner' | 'radial-rings';
  className?: string;
}

export const VectorAccent: React.FC<VectorAccentProps> = ({
  variant = 'botanical-corner',
  className = '',
}) => {
  if (variant === 'hero-wave') {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-0 left-0 right-0 overflow-hidden leading-none ${className}`}
      >
        <svg
          viewBox="0 0 1440 72"
          preserveAspectRatio="none"
          className="w-full h-8 sm:h-12 text-surface"
          fill="currentColor"
        >
          <path d="M0,48 C280,82 520,8 840,42 C1080,68 1280,22 1440,36 L1440,72 L0,72 Z" fillOpacity="0.16" />
          <path d="M0,58 C340,22 680,76 1020,44 C1210,26 1350,48 1440,56 L1440,72 L0,72 Z" fillOpacity="0.32" />
        </svg>
      </div>
    );
  }

  if (variant === 'radial-rings') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 240 240"
        className={`pointer-events-none ${className}`}
        fill="none"
      >
        <circle cx="120" cy="120" r="108" stroke="currentColor" strokeWidth="1.2" strokeDasharray="6 6" />
        <circle cx="120" cy="120" r="82" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="120" cy="120" r="54" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 5" />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 200 200"
      className={`pointer-events-none ${className}`}
      fill="none"
    >
      <path
        d="M180 180 C180 100, 128 42, 46 28 C58 106, 108 164, 180 180 Z"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path d="M180 180 L60 44" stroke="currentColor" strokeWidth="2" />
      <path
        d="M142 138 L108 134 M120 112 L88 108 M98 86 L72 82 M148 144 L144 110 M122 114 L118 82"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
};
