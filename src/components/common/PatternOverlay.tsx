import React, { useId } from 'react';
import { PatternType } from '../../types/siteSettings';

interface PatternOverlayProps {
  patternType: PatternType;
  opacity?: number;
  className?: string;
}

const PATTERN_SIZES: Record<Exclude<PatternType, 'none'>, { width: number; height: number }> = {
  'botanical-leaf': { width: 120, height: 120 },
  'kalimantan-dayak': { width: 96, height: 96 },
  topography: { width: 140, height: 140 },
  'hex-bio': { width: 72, height: 84 },
  'dot-grid': { width: 40, height: 40 },
};

export const PatternOverlay: React.FC<PatternOverlayProps> = ({
  patternType,
  opacity = 14,
  className = '',
}) => {
  const rawId = useId();
  const patternId = `uptd-pattern-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  if (patternType === 'none') return null;

  const size = PATTERN_SIZES[patternType] || PATTERN_SIZES['botanical-leaf'];
  const clampedOpacity = Math.max(0.03, Math.min(0.4, opacity / 100));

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
              <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
                <path d="M48 6 L90 48 L48 90 L6 48 Z" />
                <path d="M48 20 L76 48 L48 76 L20 48 Z" />
                <path d="M48 34 L62 48 L48 62 L34 48 Z" fill="currentColor" fillOpacity="0.25" />
                <path d="M0 0 C12 0, 16 10, 10 18 M96 0 C84 0, 80 10, 86 18 M0 96 C12 96, 16 86, 10 78 M96 96 C84 96, 80 86, 86 78" />
                <circle cx="48" cy="48" r="4" fill="currentColor" stroke="none" />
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
