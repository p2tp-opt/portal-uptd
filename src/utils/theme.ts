import { PatternScope, PatternType, ThemePresetId, ThemeSettings } from '../types/siteSettings';

export function shouldShowPatternInArea(
  area: 'hero' | 'banner' | 'page',
  patternType: PatternType,
  scope: PatternScope
): boolean {
  if (patternType === 'none') return false;
  if (area === 'hero') return true;
  if (area === 'banner') return scope === 'banner-only' || scope === 'all-sections';
  return scope === 'all-sections';
}

export interface ThemePreset {
  id: Exclude<ThemePresetId, 'kustom'>;
  name: string;
  description: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  surfaceColor: string;
}

export interface PatternOption {
  id: PatternType;
  name: string;
  description: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'hijau-perkebunan',
    name: 'Hijau Perkebunan (Bawaan)',
    description: 'Nuansa hijau rimbun khas Dinas Perkebunan Kaltim dengan aksen emas.',
    primaryColor: '#003629',
    secondaryColor: '#2c694e',
    accentColor: '#E9A825',
    surfaceColor: '#f0fdf1',
  },
  {
    id: 'biru-samudra',
    name: 'Biru Samudra Nusantara',
    description: 'Biru navy formal pemerintahan yang tegas dengan aksen kuning amber.',
    primaryColor: '#0c2d48',
    secondaryColor: '#145da0',
    accentColor: '#f59e0b',
    surfaceColor: '#f0f7ff',
  },
  {
    id: 'teal-botani',
    name: 'Teal Botani Modern',
    description: 'Kombinasi hijau kebiruan segar bergaya portal digital masa kini.',
    primaryColor: '#0f3d3e',
    secondaryColor: '#1f6f78',
    accentColor: '#eab308',
    surfaceColor: '#f0fdfa',
  },
  {
    id: 'coklat-bumi',
    name: 'Coklat Bumi & Sawit',
    description: 'Warna tanah subur yang hangat dan berwibawa dengan sentuhan keemasan.',
    primaryColor: '#3b2314',
    secondaryColor: '#6b4226',
    accentColor: '#d97706',
    surfaceColor: '#fdf8f3',
  },
  {
    id: 'ungu-royal',
    name: 'Ungu Royal Etam',
    description: 'Tampilan elegan bernuansa ungu tua modern dengan aksen emas kontras.',
    primaryColor: '#2e1065',
    secondaryColor: '#5b21b6',
    accentColor: '#f59e0b',
    surfaceColor: '#f7f4ff',
  },
  {
    id: 'merah-borneo',
    name: 'Merah Borneo Mandiri',
    description: 'Merah maroon berani khas corak Kalimantan Timur dengan aksen emas.',
    primaryColor: '#4c0519',
    secondaryColor: '#9f1239',
    accentColor: '#eab308',
    surfaceColor: '#fff5f7',
  },
];

export const PATTERN_OPTIONS: PatternOption[] = [
  {
    id: 'none',
    name: 'Polos Bersih',
    description: 'Tanpa corak tambahan, fokus penuh pada warna solid dan foto.',
  },
  {
    id: 'botanical-leaf',
    name: 'Daun & Flora Tropis',
    description: 'Vektor daun perkebunan halus yang melambangkan perlindungan tanaman.',
  },
  {
    id: 'kalimantan-dayak',
    name: 'Ornamen Dayak Kaltim',
    description: 'Motif sulur pakis (kaluk) dan ukiran perisai khas Dayak Kalimantan Timur.',
  },
  {
    id: 'mega-mendung',
    name: 'Ornamen Mega Mendung',
    description: 'Corak awan bergelombang berlapis khas batik Nusantara yang berwibawa.',
  },
  {
    id: 'topography',
    name: 'Kontur Peta Lahan',
    description: 'Garis topografi pemetaan wilayah perkebunan dan surveilans OPT.',
  },
  {
    id: 'hex-bio',
    name: 'Kisi Lab Hayati',
    description: 'Pola heksagon seluler modern bernuansa laboratorium agens hayati.',
  },
  {
    id: 'dot-grid',
    name: 'Geometris Titik & Garis',
    description: 'Pola titik presisi dan garis diagonal modern yang ringan.',
  },
  {
    id: 'custom-vector',
    name: 'Upload Vektor Sendiri',
    description: 'Gunakan file vektor (.svg) atau gambar motif (.png/.webp) pilihan admin.',
  },
];

export const defaultThemeSettings: ThemeSettings = {
  presetId: 'hijau-perkebunan',
  primaryColor: '#003629',
  secondaryColor: '#2c694e',
  accentColor: '#E9A825',
  surfaceColor: '#f0fdf1',
  patternType: 'botanical-leaf',
  patternScope: 'banner-only',
  patternOpacity: 14,
  showVectorAccents: true,
  customPatternUrl: '',
  customPatternSize: 120,
};

type RgbTuple = [number, number, number];

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

export function isValidHex(hex: string | undefined): hex is string {
  return typeof hex === 'string' && /^#([0-9a-fA-F]{6})$/.test(hex.trim());
}

function hexToRgb(hex: string, fallback: RgbTuple): RgbTuple {
  if (!isValidHex(hex)) return fallback;
  const clean = hex.trim().slice(1);
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbStr([r, g, b]: RgbTuple): string {
  return `${clampByte(r)} ${clampByte(g)} ${clampByte(b)}`;
}

function mixRgb(base: RgbTuple, target: RgbTuple, ratio: number): RgbTuple {
  const t = Math.max(0, Math.min(1, ratio));
  return [
    clampByte(base[0] + (target[0] - base[0]) * t),
    clampByte(base[1] + (target[1] - base[1]) * t),
    clampByte(base[2] + (target[2] - base[2]) * t),
  ];
}

function getRelativeLuminance([r, g, b]: RgbTuple): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function getContrastInk(bg: RgbTuple): RgbTuple {
  return getRelativeLuminance(bg) > 0.36 ? [19, 30, 23] : [255, 255, 255];
}

export function isSafePatternUrl(url: string | undefined): url is string {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (/^https:\/\//i.test(trimmed)) return true;
  return /^data:image\/(svg\+xml|png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed);
}

export function sanitizeSvgToDataUrl(svgText: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgText, 'image/svg+xml');
  const parserError = doc.querySelector('parsererror');
  const root = doc.documentElement;
  if (parserError || !root || root.tagName.toLowerCase() !== 'svg') {
    throw new Error('Berkas SVG tidak valid atau rusak.');
  }

  const forbiddenTags = new Set([
    'script',
    'foreignobject',
    'iframe',
    'object',
    'embed',
    'audio',
    'video',
    'link',
    'meta',
    'base',
    'use',
  ]);

  const walk = (node: Element) => {
    const children = Array.from(node.children);
    for (const child of children) {
      if (forbiddenTags.has(child.tagName.toLowerCase())) {
        child.remove();
        continue;
      }
      walk(child);
    }

    for (const attr of Array.from(node.attributes)) {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim();
      if (name.startsWith('on')) {
        node.removeAttribute(attr.name);
      } else if (
        (name === 'href' || name === 'xlink:href' || name === 'src') &&
        !val.startsWith('#')
      ) {
        node.removeAttribute(attr.name);
      } else if (name === 'style' && /(javascript:|expression\s*\(|url\s*\()/i.test(val)) {
        node.removeAttribute(attr.name);
      }
    }
  };

  walk(root);
  if (!root.getAttribute('xmlns')) {
    root.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  }

  const serialized = new XMLSerializer().serializeToString(root);
  const bytes = new TextEncoder().encode(serialized);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `data:image/svg+xml;base64,${btoa(binary)}`;
}

export function normalizeThemeSettings(partial?: Partial<ThemeSettings> | null): ThemeSettings {
  const p = partial || {};
  const opacity =
    typeof p.patternOpacity === 'number' && !Number.isNaN(p.patternOpacity)
      ? Math.max(4, Math.min(35, Math.round(p.patternOpacity)))
      : defaultThemeSettings.patternOpacity;

  const customSize =
    typeof p.customPatternSize === 'number' && !Number.isNaN(p.customPatternSize)
      ? Math.max(48, Math.min(280, Math.round(p.customPatternSize)))
      : defaultThemeSettings.customPatternSize;

  return {
    presetId: p.presetId || defaultThemeSettings.presetId,
    primaryColor: isValidHex(p.primaryColor) ? p.primaryColor : defaultThemeSettings.primaryColor,
    secondaryColor: isValidHex(p.secondaryColor)
      ? p.secondaryColor
      : defaultThemeSettings.secondaryColor,
    accentColor: isValidHex(p.accentColor) ? p.accentColor : defaultThemeSettings.accentColor,
    surfaceColor: isValidHex(p.surfaceColor) ? p.surfaceColor : defaultThemeSettings.surfaceColor,
    patternType: p.patternType || defaultThemeSettings.patternType,
    patternScope: p.patternScope || defaultThemeSettings.patternScope,
    patternOpacity: opacity,
    showVectorAccents:
      typeof p.showVectorAccents === 'boolean'
        ? p.showVectorAccents
        : defaultThemeSettings.showVectorAccents,
    customPatternUrl: isSafePatternUrl(p.customPatternUrl) ? p.customPatternUrl.trim() : '',
    customPatternSize: customSize,
  };
}

const DEFAULT_GREEN_VARS: Record<string, string> = {
  '--color-primary': '0 54 41',
  '--color-primary-container': '27 77 62',
  '--color-primary-fixed': '184 240 216',
  '--color-secondary': '44 105 78',
  '--color-secondary-container': '213 242 227',
  '--color-on-secondary': '255 255 255',
  '--color-kaltim-gold': '233 168 37',
  '--color-gold-light': '253 246 231',
  '--color-tertiary': '64 42 0',
  '--color-tertiary-container': '93 63 0',
  '--color-tertiary-fixed': '255 222 171',
  '--color-tertiary-fixed-dim': '254 186 56',
  '--color-on-tertiary-fixed': '40 25 0',
  '--color-surface': '240 253 241',
  '--color-background': '240 253 241',
  '--color-surface-container-lowest': '255 255 255',
  '--color-surface-container-low': '234 247 236',
  '--color-surface-container': '228 241 230',
  '--color-surface-container-high': '223 235 224',
  '--color-on-surface': '19 30 23',
  '--color-on-surface-variant': '64 73 69',
  '--color-text-muted': '82 101 90',
  '--color-outline': '112 121 116',
  '--color-border-subtle': '226 232 228',
  '--color-on-primary': '255 255 255',
  '--color-on-primary-container': '138 189 169',
  '--color-badge-activity-bg': '236 253 245',
  '--color-badge-activity-text': '6 95 70',
};

export function buildThemeCssVars(themeInput?: Partial<ThemeSettings> | null): Record<string, string> {
  const theme = normalizeThemeSettings(themeInput);

  // Pertahankan warna bawaan persis 100% jika tidak diubah dari palet default
  if (
    theme.primaryColor.toLowerCase() === '#003629' &&
    theme.secondaryColor.toLowerCase() === '#2c694e' &&
    theme.accentColor.toLowerCase() === '#e9a825' &&
    theme.surfaceColor.toLowerCase() === '#f0fdf1'
  ) {
    return { ...DEFAULT_GREEN_VARS };
  }

  const white: RgbTuple = [255, 255, 255];
  const black: RgbTuple = [0, 0, 0];
  const darkInk: RgbTuple = [19, 30, 23];

  const primary = hexToRgb(theme.primaryColor, [0, 54, 41]);
  const secondary = hexToRgb(theme.secondaryColor, [44, 105, 78]);
  const accent = hexToRgb(theme.accentColor, [233, 168, 37]);
  const surface = hexToRgb(theme.surfaceColor, [240, 253, 241]);

  const primaryIsDark = getRelativeLuminance(primary) <= 0.36;
  const primaryContainer = primaryIsDark
    ? mixRgb(primary, secondary, 0.38)
    : mixRgb(primary, black, 0.16);
  const primaryFixed = mixRgb(secondary, white, 0.68);
  const secondaryContainer = mixRgb(secondary, white, 0.8);

  const onPrimary = getContrastInk(primary);
  const onSecondary = getContrastInk(secondary);
  const onPrimaryContainer = primaryIsDark
    ? mixRgb(primaryContainer, white, 0.62)
    : mixRgb(primaryContainer, black, 0.65);

  const goldLight = mixRgb(accent, white, 0.88);
  const tertiary = mixRgb(accent, black, 0.72);
  const tertiaryContainer = mixRgb(accent, black, 0.58);
  const tertiaryFixed = mixRgb(accent, white, 0.72);
  const tertiaryFixedDim = mixRgb(accent, white, 0.2);
  const onTertiaryFixed = getContrastInk(accent);

  const surfaceIsDark = getRelativeLuminance(surface) <= 0.25;
  const surfaceContainerLowest: RgbTuple = surfaceIsDark ? mixRgb(surface, white, 0.08) : white;
  const surfaceContainerLow = surfaceIsDark
    ? mixRgb(surface, white, 0.05)
    : mixRgb(surface, secondary, 0.05);
  const surfaceContainer = surfaceIsDark
    ? mixRgb(surface, white, 0.1)
    : mixRgb(surface, secondary, 0.09);
  const surfaceContainerHigh = surfaceIsDark
    ? mixRgb(surface, white, 0.16)
    : mixRgb(surface, secondary, 0.14);

  const onSurface = surfaceIsDark ? [244, 247, 245] as RgbTuple : darkInk;
  const onSurfaceVariant = surfaceIsDark
    ? [206, 214, 210] as RgbTuple
    : mixRgb(darkInk, surface, 0.22);
  const textMuted = surfaceIsDark
    ? [172, 184, 178] as RgbTuple
    : mixRgb(darkInk, secondary, 0.32);
  const outline = surfaceIsDark ? [142, 154, 148] as RgbTuple : [112, 121, 116] as RgbTuple;
  const borderSubtle = surfaceIsDark
    ? mixRgb(surface, white, 0.16)
    : mixRgb(surface, primary, 0.12);

  const badgeBg = mixRgb(secondary, white, 0.88);
  const badgeText = mixRgb(secondary, black, 0.42);

  return {
    '--color-primary': rgbStr(primary),
    '--color-primary-container': rgbStr(primaryContainer),
    '--color-primary-fixed': rgbStr(primaryFixed),
    '--color-secondary': rgbStr(secondary),
    '--color-secondary-container': rgbStr(secondaryContainer),
    '--color-on-secondary': rgbStr(onSecondary),
    '--color-kaltim-gold': rgbStr(accent),
    '--color-gold-light': rgbStr(goldLight),
    '--color-tertiary': rgbStr(tertiary),
    '--color-tertiary-container': rgbStr(tertiaryContainer),
    '--color-tertiary-fixed': rgbStr(tertiaryFixed),
    '--color-tertiary-fixed-dim': rgbStr(tertiaryFixedDim),
    '--color-on-tertiary-fixed': rgbStr(onTertiaryFixed),
    '--color-surface': rgbStr(surface),
    '--color-background': rgbStr(surface),
    '--color-surface-container-lowest': rgbStr(surfaceContainerLowest),
    '--color-surface-container-low': rgbStr(surfaceContainerLow),
    '--color-surface-container': rgbStr(surfaceContainer),
    '--color-surface-container-high': rgbStr(surfaceContainerHigh),
    '--color-on-surface': rgbStr(onSurface),
    '--color-on-surface-variant': rgbStr(onSurfaceVariant),
    '--color-text-muted': rgbStr(textMuted),
    '--color-outline': rgbStr(outline),
    '--color-border-subtle': rgbStr(borderSubtle),
    '--color-on-primary': rgbStr(onPrimary),
    '--color-on-primary-container': rgbStr(onPrimaryContainer),
    '--color-badge-activity-bg': rgbStr(badgeBg),
    '--color-badge-activity-text': rgbStr(badgeText),
  };
}

export function applyThemeToDocument(themeInput?: Partial<ThemeSettings> | null): void {
  if (typeof document === 'undefined') return;
  const theme = normalizeThemeSettings(themeInput);
  const vars = buildThemeCssVars(theme);
  const rootStyle = document.documentElement.style;
  for (const [key, value] of Object.entries(vars)) {
    rootStyle.setProperty(key, value);
  }
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', theme.primaryColor);
  }
}
