import React, { useState, useRef, useEffect } from 'react';
import { Logo } from './Logo';
import { BlinkingHeart } from './BlinkingHeart';
import { YouTubeChannelButton } from './YouTubeChannelButton';
import { ThemeMode, LanguageMode } from '../types/tracker';
import { THEME_IDENTITIES, getThemeIdentity } from '../data/themesCatalog';
import { Palette, ChevronDown, Check, RotateCcw, Film, MoreHorizontal, Globe } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { IconFrame } from './ui/IconFrame';

interface HeaderProps {
  currentTheme: ThemeMode;
  onThemeChange: (theme: ThemeMode, origin?: { x: number; y: number }) => void;
  onResetTracker: () => void;
  onBrandClick: () => void;
  onOpenVideoTour?: () => void;
  currentLanguage?: LanguageMode;
  onLanguageChange?: (lang: LanguageMode) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTheme,
  onThemeChange,
  onResetTracker,
  onBrandClick,
  onOpenVideoTour,
}) => {
  const [isThemeOpen, setIsThemeOpen] = useState(false);
  const [isStudyMenuOpen, setIsStudyMenuOpen] = useState(false);
  const [showHeaderResetConfirm, setShowHeaderResetConfirm] = useState(false);

  const themeMenuRef = useRef<HTMLDivElement>(null);
  const studyMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!themeMenuRef.current?.contains(target)) {
        setIsThemeOpen(false);
      }
      if (!studyMenuRef.current?.contains(target)) {
        setIsStudyMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsThemeOpen(false);
        setIsStudyMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Pre-decode all 5 mode icons immediately so opening the menu renders every photo instantaneously
  useEffect(() => {
    THEME_IDENTITIES.forEach((theme) => {
      const img = new Image();
      img.decoding = 'sync';
      img.src = theme.imageUrl;
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {});
      }
    });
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
            <div className="flex items-center gap-2 min-w-0">
              <img
                src={theme.imageUrl}
                alt={theme.name}
                width={20}
                height={20}
                loading="eager"
                decoding="sync"
                className="w-5 h-5 rounded-md object-cover shrink-0 border border-[var(--border-color)]"
              />
              <span className="truncate">{theme.name}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span
                aria-hidden="true"
                className={`w-2.5 h-2.5 rounded-full ${theme.swatchClass}`}
              />
              {isSelected && <Check className="w-3.5 h-3.5" strokeWidth={1.75} />}
            </div>
          </button>
        );
      })}
    </div>
  );

  const renderStudyMenuDropdown = () => (
    <div className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-1rem)] max-h-[75dvh] overflow-y-auto rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-lg shadow-black/15 p-1.5 z-50 animate-in fade-in zoom-in-95 space-y-1">
      <div className="px-2.5 py-1.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-[var(--text-muted)] border-b border-[var(--border-color)] mb-1">
        Study Tools &amp; Options
      </div>

      {onOpenVideoTour && (
        <button
          type="button"
          onClick={() => {
            setIsStudyMenuOpen(false);
            onOpenVideoTour();
          }}
          className="group w-full min-h-[44px] sm:min-h-[38px] flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-transparent hover:border-[var(--border-color)] transition-colors cursor-pointer text-left"
        >
          <IconFrame icon={Film} size="sm" tone="accent" />
          <span>Website Master Guide</span>
        </button>
      )}

      <div onClick={() => setIsStudyMenuOpen(false)} className="w-full">
        <YouTubeChannelButton variant="card" className="w-full justify-between" />
      </div>

      <a
        href="https://srshub.ai.studio/"
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => setIsStudyMenuOpen(false)}
        className="group w-full min-h-[44px] sm:min-h-[38px] flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-transparent hover:border-[var(--border-color)] transition-colors cursor-pointer text-left no-underline"
      >
        <IconFrame icon={Globe} size="sm" tone="amber" />
        <span className="leading-snug">SRS Hub (Other Websites by Shahid Shaikh)</span>
      </a>

      <div className="pt-1 border-t border-[var(--border-color)]">
        <button
          type="button"
          onClick={() => {
            setIsStudyMenuOpen(false);
            setShowHeaderResetConfirm(true);
          }}
          className="group w-full min-h-[44px] sm:min-h-[38px] flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold text-[var(--status-red)] hover:bg-[var(--status-red-bg)] transition-colors cursor-pointer text-left"
        >
          <IconFrame icon={RotateCcw} size="sm" tone="rose" />
          <span>Reset Tracker to Step 1</span>
        </button>
      </div>
    </div>
  );

  return (
    <header className="entrance-header-chrome sticky top-0 z-50 shrink-0 w-full backdrop-blur-md bg-[var(--bg-card)]/90 border-b border-[var(--border-color)] px-2.5 sm:px-6 py-1.5 sm:py-2.5">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4 min-h-[44px]">
        {/* Left: Brand Lockup (Main Logo Preserved) */}
        <button
          type="button"
          onClick={onBrandClick}
          className="flex items-center gap-2 sm:gap-3 text-left group transition-opacity hover:opacity-90 focus:outline-none min-w-0 cursor-pointer shrink"
          title="GOALBEAM Study Tracker - Go to Dashboard"
        >
          <div
            data-brand-logo-target="header"
            className="shrink-0 rounded-full border border-[var(--border-color)] p-0.5 bg-[var(--bg-elevated)]"
          >
            <Logo size="sm" className="w-7 h-7 sm:w-9 sm:h-9 rounded-full" />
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
        <div className="entrance-reveal-node entrance-delay-1 flex items-center gap-1.5 sm:gap-2 shrink-0 flex-nowrap">
          <PWAInstallButton variant="header-mobile" className="sm:hidden" />
          <PWAInstallButton variant="header-desktop" className="hidden sm:inline-flex" />

          {/* Theme Mode Selector */}
          <div className="relative shrink-0" ref={themeMenuRef}>
            <button
              type="button"
              onClick={() => {
                setIsStudyMenuOpen(false);
                setIsThemeOpen(!isThemeOpen);
              }}
              className="group min-h-[36px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] cursor-pointer transition-colors whitespace-nowrap"
              title="Select Theme"
              aria-expanded={isThemeOpen}
            >
              <img
                src={currentThemeObj.imageUrl}
                alt={currentThemeObj.name}
                width={16}
                height={16}
                loading="eager"
                decoding="sync"
                className="w-4 h-4 rounded object-cover shrink-0"
              />
              <span className="font-semibold max-[340px]:hidden">{currentThemeObj.name}</span>
              <span
                aria-hidden="true"
                className={`w-2 h-2 rounded-full shrink-0 ${currentThemeObj.swatchClass}`}
              />
              <ChevronDown className="w-3 h-3 text-[var(--text-muted)] shrink-0" strokeWidth={1.65} />
            </button>

            {isThemeOpen && renderThemeDropdown()}
          </div>

          {/* Study Tools & Menu */}
          <div className="relative shrink-0" ref={studyMenuRef}>
            <button
              type="button"
              onClick={() => {
                setIsThemeOpen(false);
                setIsStudyMenuOpen(!isStudyMenuOpen);
              }}
              className="min-h-[36px] sm:min-h-[38px] inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] cursor-pointer transition-colors whitespace-nowrap"
              title="Study Guide, YouTube Channel & Reset Options"
              aria-expanded={isStudyMenuOpen}
            >
              <MoreHorizontal className="w-4 h-4 text-[var(--accent-primary)] shrink-0" strokeWidth={1.65} />
              <span className="max-[379px]:hidden">Menu</span>
              <ChevronDown className="w-3 h-3 text-[var(--text-muted)] hidden sm:inline shrink-0" strokeWidth={1.65} />
            </button>

            {isStudyMenuOpen && renderStudyMenuDropdown()}
          </div>
        </div>
      </div>

      {/* Header Reset Confirmation Modal (Slide-up Bottom Sheet on Mobile) */}
      {showHeaderResetConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in"
          onClick={() => setShowHeaderResetConfirm(false)}
        >
          <div
            className="w-full sm:max-w-sm bg-[var(--bg-card)] border-t sm:border border-[var(--border-color)] rounded-t-2xl sm:rounded-2xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4 animate-in slide-in-from-bottom sm:zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-[var(--border-color)] mx-auto sm:hidden" />
            <div className="flex items-center gap-3">
              <IconFrame icon={RotateCcw} size="md" tone="rose" />
              <h3 className="font-bold text-sm sm:text-base text-[var(--text-primary)]">
                Reset Study Tracker?
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              This will clear completed milestones and return directly to <strong>Step 1</strong> of setup.
            </p>
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowHeaderResetConfirm(false)}
                className="min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] text-xs font-semibold cursor-pointer hover:border-[var(--accent-primary)] transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowHeaderResetConfirm(false);
                  onResetTracker();
                }}
                className="min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-xl bg-[var(--status-red)] hover:opacity-90 text-white text-xs font-bold cursor-pointer transition-opacity"
              >
                Yes, Reset to Step 1
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
