import React from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { useSiteContext } from '../../context/useSiteContext';
import { normalizeThemeSettings, shouldShowPatternInArea } from '../../utils/theme';
import { PatternOverlay } from '../common/PatternOverlay';

export const Layout: React.FC = () => {
  const { siteSettings } = useSiteContext();
  const theme = normalizeThemeSettings(siteSettings.theme);
  const showPagePattern = shouldShowPatternInArea('page', theme.patternType, theme.patternScope);

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface relative">
      {/* Skip to Content Link (A11y WCAG AA) */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-kaltim-gold focus:text-on-tertiary-fixed focus:rounded-md focus:font-bold focus:shadow-lg"
      >
        Menuju konten utama
      </a>

      <Header />
      <Navbar />

      <main id="main-content" className="flex-1 flex flex-col w-full focus:outline-none relative" tabIndex={-1}>
        {showPagePattern && (
          <PatternOverlay
            patternType={theme.patternType}
            opacity={Math.min(12, Math.max(5, Math.round(theme.patternOpacity * 0.65)))}
            customUrl={theme.customPatternUrl}
            customSize={theme.customPatternSize}
            className="text-secondary z-0"
          />
        )}
        <div className="relative z-10 flex-1 flex flex-col w-full">
          <Outlet />
        </div>
      </main>

      <Footer />
    </div>
  );
};
