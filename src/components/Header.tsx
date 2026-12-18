import React, { useState, useRef, useEffect } from 'react';
import { Logo } from './Logo';
import { BlinkingHeart } from './BlinkingHeart';
import { ThemeMode, LanguageMode } from '../types/tracker';
import { THEME_IDENTITIES, getThemeIdentity } from '../data/themesCatalog';
import { Palette, ChevronDown, Check, Globe, ExternalLink, Share2 } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { ShareWebsiteModal } from './ShareWebsiteModal';

interface HeaderProps {
  currentTheme: ThemeMode;
  onThemeChange: (theme: ThemeMode, origin?: { x: number; y: number }) => void;
  onResetTracker?: () => void;
  onBrandClick: () => void;
  onOpenVideoTour?: () => void;
  currentLanguage?: LanguageMode;
  onLanguageChange?: (lang: LanguageMode) => void;
}

const ThemeSwatchStrip: React.FC<{ swatches: [string, string, string]; size?: 'sm' | 'md' }> = ({
  swatches,
  size = 'md',
}) => (
  <span
    aria-hidden="true"
    className={`inline-flex rounded-[5px] overflow-hidden border border-[color-mix(in_srgb,var(--text-primary)_22%,var(--border-color))] shrink-0 ${
      size === 'sm' ? 'h-3.5 w-6 sm:h-4 sm:w-[26px]' : 'h-4 w-7'
    }`}
  >
    <span className="flex-1 h-full" style={{ backgroundColor: swatches[0] }} />
    <span className="flex-1 h-full" style={{ backgroundColor: swatches[1] }} />
    <span className="flex-1 h-full" style={{ backgroundColor: swatches[2] }} />
  </span>
);

export const Header: React.FC<HeaderProps> = ({
  currentTheme,
  onThemeChange,
  onBrandClick,
}) => {
  const [isThemeOpen, setIsThemeOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);

  const themeMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!themeMenuRef.current?.contains(target)) {
        setIsThemeOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsThemeOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const currentThemeObj = getThemeIdentity(currentTheme);

  const renderThemeDropdown = () => (
    <div className="absolute right-0 mt-2 w-48 max-w-[calc(100vw-1rem)] max-h-[70dvh] overflow-y-auto rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-lg shadow-black/15 p-1.5 z-50 animate-in fade-in zoom-in-95">
      <div className="px-2.5 py-1.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-[var(--text-muted)] border-b border-[var(--border-color)] mb-1 flex items-center gap-1.5">
        <Palette className="w-3 h-3 text-[var(--accent-primary)]" strokeWidth={1.65} />
        <span>Select Theme</span>
      </div>
      {THEME_IDENTITIES.map((theme) => {
        const isSelected = currentTheme === theme.key;
        return (
          <button
            key={theme.key}
            type="button"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = e.clientX || rect.left + rect.width / 2;
              const y = e.clientY || rect.top + rect.height / 2;
              setIsThemeOpen(false);
              onThemeChange(theme.key, { x, y });
            }}
            className={`w-full min-h-[40px] sm:min-h-[34px] flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              isSelected
                ? 'bg-[color-mix(in_srgb,var(--accent-primary)_12%,transparent)] text-[var(--accent-primary)] font-semibold'
                : 'text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <ThemeSwatchStrip swatches={theme.swatches} size="md" />
              <span className="truncate">{theme.name}</span>
            </div>
            {isSelected && <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />}
          </button>
        );
      })}
    </div>
  );

  return (
    <header className="entrance-header-chrome sticky top-0 z-50 shrink-0 w-full backdrop-blur-md bg-[var(--bg-card)]/90 border-b border-[var(--border-color)] px-2 sm:px-6 py-1.5 sm:py-2.5">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-1.5 sm:gap-4 min-h-[44px]">
        {/* Left: Brand Lockup (Main Logo Preserved) */}
        <button
          type="button"
          onClick={onBrandClick}
          className="flex items-center gap-1.5 sm:gap-3 text-left group transition-opacity hover:opacity-90 focus:outline-none min-w-0 cursor-pointer shrink"
          title="GOALBEAM Study Tracker - Go to Dashboard"
        >
          <div
            data-brand-logo-target="header"
            className="shrink-0 rounded-full border border-[var(--border-color)] p-0.5 bg-[var(--bg-elevated)]"
          >
            <Logo size="sm" eager className="w-7 h-7 sm:w-9 sm:h-9 rounded-full" />
          </div>
          <div className="entrance-reveal-node entrance-delay-1 min-w-0 flex flex-col justify-center">
            <div className="flex items-center gap-1 min-w-0">
              <span className="text-sm sm:text-lg lg:text-xl flex items-center gap-1 leading-none truncate">
                <span className="brand-wordmark">GOALBEAM</span>
                <span className="text-[var(--accent-primary)] select-none text-xs sm:text-base">⚡</span>
              </span>
            </div>
            <div className="creator-signature hidden sm:flex items-center gap-1.5 text-[11px] mt-0.5 leading-none">
              <span className="creator-prefix">Made with</span>
              <BlinkingHeart size="xs" />
              <span className="creator-author text-[14px] leading-none">by Shahid Shaikh</span>
            </div>
          </div>
        </button>

        {/* Right Controls: Strictly Single Row on Every Viewport */}
        <div
          data-guide-target="header-controls"
          className="entrance-reveal-node entrance-delay-1 flex items-center gap-1 sm:gap-2 shrink-0 flex-nowrap"
        >
          <PWAInstallButton variant="header-mobile" className="sm:hidden" />
          <PWAInstallButton variant="header-desktop" className="hidden sm:inline-flex" />

          {/* Theme Mode Selector */}
          <div className="relative shrink-0" ref={themeMenuRef} data-guide-target="theme-switcher">
            <button
              type="button"
              onClick={() => {
                setIsThemeOpen(!isThemeOpen);
              }}
              className="group min-h-[36px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 sm:gap-2 max-[360px]:px-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-[var(--accent-primary)] text-[var(--text-primary)] cursor-pointer transition-colors whitespace-nowrap"
              title="Select Theme"
              aria-expanded={isThemeOpen}
            >
              <ThemeSwatchStrip swatches={currentThemeObj.swatches} size="sm" />
              <span className="font-semibold max-[340px]:hidden">{currentThemeObj.name}</span>
              <ChevronDown className="w-3 h-3 text-[var(--text-muted)] shrink-0" strokeWidth={1.65} />
            </button>

            {isThemeOpen && renderThemeDropdown()}
          </div>

          {/* Share Website (Banner + Message) Button */}
          <button
            type="button"
            data-guide-target="share-button"
            onClick={() => {
              setIsThemeOpen(false);
              setIsShareOpen(true);
            }}
            className="min-h-[36px] sm:min-h-[38px] inline-flex items-center justify-center gap-1 sm:gap-1.5 max-[360px]:px-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-[var(--bg-elevated)] border border-emerald-500/65 hover:border-[var(--accent-primary)] text-[var(--text-primary)] cursor-pointer transition-colors whitespace-nowrap shrink-0"
            title="Share GOALBEAM (Banner + Message)"
            aria-label="Share GOALBEAM"
          >
            <Share2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" strokeWidth={1.75} />
            <span className="hidden sm:inline">Share</span>
          </button>

          {/* Direct SRS Hub Button */}
          <a
            href="https://srshub.ai.studio/"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[36px] sm:min-h-[38px] inline-flex items-center justify-center gap-1 sm:gap-1.5 max-[360px]:px-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-[var(--bg-elevated)] border border-amber-500/65 hover:border-[var(--accent-primary)] text-[var(--text-primary)] cursor-pointer transition-colors whitespace-nowrap shrink-0 no-underline"
            title="SRS Hub (Other Websites by Shahid Shaikh)"
          >
            <Globe className="w-3.5 h-3.5 text-amber-400 shrink-0" strokeWidth={1.75} />
            <span>SRS Hub</span>
            <ExternalLink className="w-3 h-3 text-[var(--text-muted)] hidden sm:inline shrink-0" strokeWidth={1.65} />
          </a>
        </div>
      </div>

      <ShareWebsiteModal isOpen={isShareOpen} onClose={() => setIsShareOpen(false)} />
    </header>
  );
};
