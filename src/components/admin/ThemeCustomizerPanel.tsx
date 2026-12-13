import React from 'react';
import { Check, Palette, RotateCcw, Sparkles, SlidersHorizontal, Eye } from 'lucide-react';
import { PatternScope, PatternType, ThemeSettings } from '../../types/siteSettings';
import {
  PATTERN_OPTIONS,
  THEME_PRESETS,
  buildThemeCssVars,
  defaultThemeSettings,
  isValidHex,
  normalizeThemeSettings,
} from '../../utils/theme';
import { PatternOverlay, VectorAccent } from '../common/PatternOverlay';

interface ThemeCustomizerPanelProps {
  theme: ThemeSettings;
  onChange: (nextTheme: ThemeSettings) => void;
}

const SCOPE_OPTIONS: { id: PatternScope; label: string; hint: string }[] = [
  {
    id: 'banner-only',
    label: 'Banner, Sidebar & Footer',
    hint: 'Corak tampil di area hero, kartu peringatan, galeri, CTA, dan footer. Area baca artikel tetap polos.',
  },
  {
    id: 'all-sections',
    label: 'Seluruh Halaman & Banner',
    hint: 'Corak halus diterapkan merata di latar belakang utama halaman sekaligus seluruh banner.',
  },
  {
    id: 'hero-only',
    label: 'Khusus Hero & Banner CTA',
    hint: 'Tampilan paling minimalis, corak hanya muncul pada banner utama dan banner ajakan.',
  },
];

export const ThemeCustomizerPanel: React.FC<ThemeCustomizerPanelProps> = ({ theme, onChange }) => {
  const normalized = normalizeThemeSettings(theme);
  const previewCssVars = buildThemeCssVars(normalized) as React.CSSProperties;

  const handleSelectPreset = (presetId: (typeof THEME_PRESETS)[number]['id']) => {
    const preset = THEME_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    onChange({
      ...normalized,
      presetId: preset.id,
      primaryColor: preset.primaryColor,
      secondaryColor: preset.secondaryColor,
      accentColor: preset.accentColor,
      surfaceColor: preset.surfaceColor,
    });
  };

  const handleColorChange = (
    field: 'primaryColor' | 'secondaryColor' | 'accentColor' | 'surfaceColor',
    value: string
  ) => {
    onChange({
      ...normalized,
      presetId: 'kustom',
      [field]: value,
    });
  };

  const handlePatternChange = (patternType: PatternType) => {
    onChange({
      ...normalized,
      patternType,
    });
  };

  const handleResetTheme = () => {
    onChange({ ...defaultThemeSettings });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header Bagian */}
      <div className="border-b border-border-subtle pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-heading font-bold text-primary">
            Tema Warna & Corak Vektor Website
          </h2>
          <p className="text-[11px] text-text-muted">
            Ubah dominasi warna website (misal dari hijau ke biru, teal, maroon, atau warna pilihan sendiri) serta tambahkan corak vektor yang menarik.
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetTheme}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border-subtle bg-surface-container-low hover:bg-surface-container text-on-surface font-heading font-bold text-[11px] transition-colors self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5 text-secondary" />
          <span>Reset Hijau Bawaan</span>
        </button>
      </div>

      {/* Pratinjau Langsung Miniatur Website */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="font-heading font-bold text-secondary text-[11px] uppercase tracking-wider flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5" />
            <span>Pratinjau Langsung Tampilan Publik</span>
          </span>
          <span className="text-[11px] text-text-muted">
            Perubahan warna langsung terlihat sebelum disimpan
          </span>
        </div>

        <div
          style={previewCssVars}
          className="rounded-2xl border border-border-subtle overflow-hidden shadow-sm bg-surface text-on-surface relative"
        >
          {normalized.patternScope === 'all-sections' && normalized.patternType !== 'none' && (
            <PatternOverlay
              patternType={normalized.patternType}
              opacity={Math.min(12, Math.max(5, Math.round(normalized.patternOpacity * 0.65)))}
              className="text-secondary"
            />
          )}

          {/* Mini Topbar & Navbar */}
          <div className="bg-primary text-on-primary px-4 py-1.5 text-[10px] flex items-center justify-between relative z-10">
            <span className="font-semibold">UPTD P2TP Dinas Perkebunan Kaltim</span>
            <span className="text-tertiary-fixed font-bold">(0541) 273580</span>
          </div>
          <div className="bg-primary-container text-on-primary px-4 py-2 flex items-center justify-between text-[11px] relative z-10">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-secondary text-on-secondary font-bold">
                Beranda
              </span>
              <span className="text-on-primary-container">Profil</span>
              <span className="text-on-primary-container">Layanan</span>
              <span className="text-on-primary-container">Berita</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-kaltim-gold text-on-tertiary-fixed font-bold text-[10px]">
              Info Siaga OPT
            </span>
          </div>

          {/* Mini Hero Banner */}
          <div className="bg-gradient-to-r from-primary via-primary-container to-secondary text-on-primary p-5 sm:p-6 relative overflow-hidden">
            {normalized.patternType !== 'none' && (
              <PatternOverlay
                patternType={normalized.patternType}
                opacity={normalized.patternOpacity}
                className="text-tertiary-fixed"
              />
            )}
            {normalized.showVectorAccents && (
              <>
                <VectorAccent
                  variant="botanical-corner"
                  className="absolute right-3 top-2 w-24 h-24 text-kaltim-gold/25"
                />
                <VectorAccent variant="hero-wave" />
              </>
            )}

            <div className="relative z-10 flex flex-col gap-2 max-w-lg">
              <span className="inline-flex items-center gap-1.5 self-start px-2.5 py-0.5 rounded-full bg-surface-container-lowest/15 text-tertiary-fixed text-[10px] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-kaltim-gold" />
                <span>Siaga OPT Wilayah Benua Etam</span>
              </span>
              <div className="text-base sm:text-lg font-heading font-extrabold leading-tight">
                Mendukung Perlindungan{' '}
                <span className="text-kaltim-gold">Tanaman Perkebunan</span> Kalimantan Timur
              </div>
              <div className="flex items-center gap-2 pt-1">
                <span className="px-3 py-1 rounded-lg bg-kaltim-gold text-on-tertiary-fixed font-heading font-bold text-[10px]">
                  Kenali Layanan Kami
                </span>
                <span className="px-3 py-1 rounded-lg bg-primary-container/90 text-on-primary border border-secondary font-heading font-semibold text-[10px]">
                  Publikasi &amp; Panduan
                </span>
              </div>
            </div>
          </div>

          {/* Mini Konten Kartu */}
          <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 relative z-10">
            <div className="bg-surface-container-lowest p-3 rounded-xl border border-border-subtle flex flex-col gap-1">
              <span className="text-[10px] font-bold text-secondary uppercase">Layanan Publik</span>
              <span className="text-xs font-heading font-bold text-primary">
                Klinik Tanaman Perkebunan
              </span>
              <span className="text-[10px] text-text-muted">
                Diagnosa gejala hama dan rekomendasi hayati.
              </span>
            </div>
            <div className="bg-surface-container-lowest p-3 rounded-xl border border-border-subtle flex flex-col gap-1">
              <span className="text-[10px] font-bold text-secondary uppercase">Motto Layanan</span>
              <div className="bg-gold-light border-l-2 border-kaltim-gold px-2 py-1 rounded-r text-[10px] font-bold text-tertiary-container italic">
                “Profesional, Amanah dan Peduli”
              </div>
            </div>
            <div className="bg-primary text-on-primary p-3 rounded-xl flex flex-col justify-between gap-1 relative overflow-hidden">
              {normalized.patternScope !== 'hero-only' && normalized.patternType !== 'none' && (
                <PatternOverlay
                  patternType={normalized.patternType}
                  opacity={normalized.patternOpacity}
                  className="text-tertiary-fixed"
                />
              )}
              <span className="text-[10px] text-tertiary-fixed font-bold relative z-10">
                Peringatan Dini OPT
              </span>
              <span className="text-[10px] text-surface-container-high relative z-10">
                Warna widget &amp; footer ikut menyesuaikan tema aktif.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Pilihan Preset Palet Warna */}
      <div className="flex flex-col gap-3 pt-2 border-t border-border-subtle">
        <div className="flex items-center justify-between">
          <span className="font-heading font-bold text-secondary text-xs uppercase tracking-wider flex items-center gap-1.5">
            <Palette className="w-4 h-4" />
            <span>1. Pilih Palet Warna Siap Pakai</span>
          </span>
          {normalized.presetId === 'kustom' && (
            <span className="px-2.5 py-0.5 rounded-full bg-gold-light text-tertiary-container font-heading font-bold text-[10px] border border-kaltim-gold/40">
              Mode Warna Kustom Aktif
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {THEME_PRESETS.map((preset) => {
            const isActive =
              normalized.presetId === preset.id ||
              (normalized.primaryColor.toLowerCase() === preset.primaryColor.toLowerCase() &&
                normalized.secondaryColor.toLowerCase() === preset.secondaryColor.toLowerCase() &&
                normalized.accentColor.toLowerCase() === preset.accentColor.toLowerCase() &&
                normalized.surfaceColor.toLowerCase() === preset.surfaceColor.toLowerCase());

            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className={`text-left p-3.5 rounded-2xl border transition-all flex flex-col gap-2.5 ${
                  isActive
                    ? 'border-kaltim-gold bg-surface-container-low ring-2 ring-kaltim-gold/40 shadow-sm'
                    : 'border-border-subtle bg-surface-container-lowest hover:bg-surface-container-low'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {[
                      preset.primaryColor,
                      preset.secondaryColor,
                      preset.accentColor,
                      preset.surfaceColor,
                    ].map((hex, idx) => (
                      <span
                        key={idx}
                        className="w-5 h-5 rounded-full border border-black/15 shadow-xs"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  {isActive && (
                    <span className="w-5 h-5 rounded-full bg-secondary text-on-secondary flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </div>

                <div>
                  <div className="font-heading font-bold text-xs text-primary">{preset.name}</div>
                  <p className="text-[11px] text-text-muted leading-snug mt-0.5">
                    {preset.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Kustomisasi Warna Bebas */}
      <div className="flex flex-col gap-3 pt-4 border-t border-border-subtle">
        <div>
          <span className="font-heading font-bold text-secondary text-xs uppercase tracking-wider flex items-center gap-1.5">
            <SlidersHorizontal className="w-4 h-4" />
            <span>2. Sesuaikan Warna Sendiri (Color Picker)</span>
          </span>
          <p className="text-[11px] text-text-muted mt-0.5">
            Kontras teks otomatis disesuaikan agar tulisan tetap jelas terbaca pada warna apa pun.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {(
            [
              {
                key: 'primaryColor',
                label: 'Warna Utama (Dominan)',
                hint: 'Topbar, hero, footer, judul',
              },
              {
                key: 'secondaryColor',
                label: 'Warna Sekunder',
                hint: 'Menu aktif, ikon, link, badge',
              },
              {
                key: 'accentColor',
                label: 'Warna Aksen / Sorotan',
                hint: 'Tombol CTA, motto, highlight',
              },
              {
                key: 'surfaceColor',
                label: 'Warna Latar Halaman',
                hint: 'Background utama website',
              },
            ] as const
          ).map((item) => (
            <div
              key={item.key}
              className="p-3 rounded-2xl bg-surface-container-low border border-border-subtle flex flex-col gap-2"
            >
              <div className="flex flex-col">
                <label
                  htmlFor={`theme-${item.key}`}
                  className="font-heading font-bold text-xs text-on-surface"
                >
                  {item.label}
                </label>
                <span className="text-[10px] text-text-muted">{item.hint}</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id={`theme-${item.key}`}
                  type="color"
                  value={isValidHex(theme[item.key]) ? theme[item.key] : normalized[item.key]}
                  onChange={(e) => handleColorChange(item.key, e.target.value)}
                  className="w-10 h-9 rounded-lg border border-border-subtle bg-surface-container-lowest cursor-pointer p-0.5 flex-shrink-0"
                />
                <input
                  type="text"
                  value={theme[item.key] ?? normalized[item.key]}
                  onChange={(e) => handleColorChange(item.key, e.target.value)}
                  maxLength={7}
                  aria-label={`Kode hex ${item.label}`}
                  className="w-full px-2.5 py-1.5 bg-surface-container-lowest rounded-lg border border-border-subtle font-mono text-xs uppercase"
                  placeholder="#003629"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Pengaturan Corak & Vektor */}
      <div className="flex flex-col gap-4 pt-4 border-t border-border-subtle">
        <div>
          <span className="font-heading font-bold text-secondary text-xs uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            <span>3. Corak &amp; Ornamen Vektor Latar</span>
          </span>
          <p className="text-[11px] text-text-muted mt-0.5">
            Tambahkan motif vektor ringan bertema perkebunan, etnik Kalimantan, atau geometris modern.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {PATTERN_OPTIONS.map((opt) => {
            const isSelected = normalized.patternType === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handlePatternChange(opt.id)}
                className={`text-left rounded-2xl border overflow-hidden transition-all flex flex-col ${
                  isSelected
                    ? 'border-kaltim-gold ring-2 ring-kaltim-gold/40 shadow-sm'
                    : 'border-border-subtle hover:border-secondary/60'
                }`}
              >
                <div className="h-20 w-full bg-gradient-to-br from-primary to-primary-container relative overflow-hidden flex items-center justify-center">
                  {opt.id === 'none' ? (
                    <span className="text-[10px] font-heading font-semibold text-on-primary-container">
                      Tanpa Corak (Polos)
                    </span>
                  ) : (
                    <PatternOverlay
                      patternType={opt.id}
                      opacity={26}
                      className="text-tertiary-fixed"
                    />
                  )}
                  {isSelected && (
                    <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-kaltim-gold text-on-tertiary-fixed flex items-center justify-center shadow-sm">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </div>
                <div className="p-3 bg-surface-container-lowest flex-1">
                  <div className="font-heading font-bold text-xs text-primary">{opt.name}</div>
                  <p className="text-[11px] text-text-muted mt-0.5 leading-snug">
                    {opt.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Pengaturan Lanjutan Corak & Vektor */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-2xl bg-surface-container-low border border-border-subtle flex flex-col gap-3">
            <span className="font-heading font-bold text-xs text-on-surface">
              Area Penerapan Corak
            </span>
            <div className="flex flex-col gap-2">
              {SCOPE_OPTIONS.map((scopeOpt) => (
                <label
                  key={scopeOpt.id}
                  className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                    normalized.patternScope === scopeOpt.id
                      ? 'bg-surface-container-lowest border-kaltim-gold'
                      : 'bg-surface-container-lowest/60 border-border-subtle hover:bg-surface-container-lowest'
                  }`}
                >
                  <input
                    type="radio"
                    name="patternScope"
                    value={scopeOpt.id}
                    checked={normalized.patternScope === scopeOpt.id}
                    onChange={() => onChange({ ...normalized, patternScope: scopeOpt.id })}
                    className="mt-0.5 accent-secondary"
                  />
                  <div className="flex flex-col">
                    <span className="font-heading font-bold text-xs text-primary">
                      {scopeOpt.label}
                    </span>
                    <span className="text-[10px] text-text-muted leading-snug">
                      {scopeOpt.hint}
                    </span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-surface-container-low border border-border-subtle flex flex-col justify-between gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="pattern-opacity-slider"
                  className="font-heading font-bold text-xs text-on-surface"
                >
                  Kejelasan / Transparansi Corak
                </label>
                <span className="px-2 py-0.5 rounded-md bg-primary text-on-primary font-mono text-[11px] font-bold">
                  {normalized.patternOpacity}%
                </span>
              </div>
              <input
                id="pattern-opacity-slider"
                type="range"
                min={4}
                max={35}
                step={1}
                value={normalized.patternOpacity}
                disabled={normalized.patternType === 'none'}
                onChange={(e) =>
                  onChange({ ...normalized, patternOpacity: Number(e.target.value) })
                }
                className="w-full accent-secondary disabled:opacity-40 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-text-muted">
                <span>Sangat Halus (4%)</span>
                <span>Sedang (15%)</span>
                <span>Tegas (35%)</span>
              </div>
            </div>

            <label className="flex items-start gap-3 p-3 rounded-xl bg-surface-container-lowest border border-border-subtle cursor-pointer">
              <input
                type="checkbox"
                checked={normalized.showVectorAccents}
                onChange={(e) =>
                  onChange({ ...normalized, showVectorAccents: e.target.checked })
                }
                className="mt-0.5 w-4 h-4 accent-secondary rounded"
              />
              <div className="flex flex-col">
                <span className="font-heading font-bold text-xs text-primary">
                  Tampilkan Ornamen Vektor Dekoratif
                </span>
                <span className="text-[10px] text-text-muted leading-snug">
                  Menambahkan kurva gelombang modern di bawah banner hero serta aksen vektor daun &amp; cincin di kartu sambutan dan CTA.
                </span>
              </div>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
