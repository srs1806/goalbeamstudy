import React, { useEffect, useState } from 'react';
import { Logo } from './Logo';
import { BlinkingHeart } from './BlinkingHeart';
import { ThemeMode, LanguageMode } from '../types/tracker';
import { getThemeIdentity } from '../data/themesCatalog';
import { Sun, Moon, Globe, ExternalLink, Share2, Sparkles } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { ShareWebsiteModal } from './ShareWebsiteModal';
import { FestiveFairyLights } from './seasonal/FestiveFairyLights';

interface HeaderProps {
  currentTheme: ThemeMode;
  onThemeChange: (theme: ThemeMode, origin?: { x: number; y: number }) => void;
  onResetTracker?: () => void;
  onBrandClick: () => void;
  onOpenVideoTour?: () => void;
  onOpenUpdateHistory?: () => void;
  unreadUpdatesCount?: number;
  currentLanguage?: LanguageMode;
  onLanguageChange?: (lang: LanguageMode) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTheme,
  onThemeChange,
  onBrandClick,
  onOpenUpdateHistory,
  unreadUpdatesCount = 0,
}) => {
  const [isShareOpen, setIsShareOpen] = useState(false);

  useEffect(() => {
    const handleOpenShare = () => setIsShareOpen(true);
    window.addEventListener('goalbeam:open-share-modal', handleOpenShare);
    return () => window.removeEventListener('goalbeam:open-share-modal', handleOpenShare);
  }, []);

  const isLightMode = currentTheme === 'light';
  const nextTheme: ThemeMode = isLightMode ? 'dark' : 'light';
  const currentThemeObj = getThemeIdentity(currentTheme);
  const nextThemeObj = getThemeIdentity(nextTheme);

  const handleToggleTheme = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX || rect.left + rect.width / 2;
    const y = e.clientY || rect.top + rect.height / 2;
    onThemeChange(nextTheme, { x, y });
  };

  return (
    <header className="entrance-header-chrome sticky top-0 z-50 shrink-0 w-full backdrop-blur-md bg-[var(--bg-card)]/90 border-b border-[var(--border-color)] px-2 sm:px-6 py-1.5 sm:py-2.5">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-1 sm:gap-4 min-h-[44px] w-full overflow-hidden">
        {/* Left: Brand Lockup (logo hidden on mobile to prevent overlap with Install App button) */}
        <button
          type="button"
          onClick={onBrandClick}
          className="flex items-center gap-1.5 sm:gap-3 text-left group transition-opacity hover:opacity-90 focus:outline-none min-w-0 cursor-pointer shrink"
          title="GOALBEAM Study Tracker - Go to Dashboard"
        >
          <div
            id="header-brand-logo-slot"
            data-brand-logo-target="header"
            className="hidden sm:block shrink-0 rounded-full border border-[var(--border-color)] p-0.5 bg-[var(--bg-elevated)]"
          >
            <Logo size="sm" eager className="w-8 h-8 sm:w-9 sm:h-9 rounded-full" />
          </div>
          <div className="entrance-reveal-node entrance-delay-1 min-w-0 flex flex-col justify-center">
            <div className="flex items-center gap-1 min-w-0">
              <span className="text-[13px] sm:text-lg lg:text-xl flex items-center gap-0.5 sm:gap-1 leading-none truncate">
                <span className="brand-wordmark">GOALBEAM</span>
                <span className="text-[var(--accent-primary)] select-none text-[11px] sm:text-base shrink-0">⚡</span>
              </span>
            </div>
            <div className="creator-signature hidden sm:flex items-center gap-1.5 text-[11px] mt-0.5 leading-none">
              <span className="creator-prefix">Made with</span>
              <BlinkingHeart size="xs" />
              <span className="creator-author text-[14px] leading-none">by Shahid Shaikh</span>
            </div>
          </div>
        </button>

        {/* Right Controls: Guaranteed Single Row with Zero Overlap on Mobile & Desktop */}
        <div
          data-guide-target="header-controls"
          className="entrance-reveal-node entrance-delay-1 flex items-center gap-1 sm:gap-2 shrink-0 flex-nowrap"
        >
          <PWAInstallButton variant="header-mobile" className="sm:hidden" />
          <PWAInstallButton variant="header-desktop" className="hidden sm:inline-flex" />

          {/* Direct Two-Mode Theme Toggle (Dusk / Pearl) */}
          <button
            type="button"
            role="switch"
            aria-checked={isLightMode}
            data-guide-target="theme-switcher"
            onClick={handleToggleTheme}
            className="group min-h-[34px] sm:min-h-[38px] inline-flex items-center justify-center gap-1 sm:gap-2 px-1.5 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-[var(--accent-primary)] text-[var(--text-primary)] cursor-pointer transition-colors whitespace-nowrap shrink-0"
            title={`Switch to ${nextThemeObj.name} (${nextTheme === 'light' ? 'Light' : 'Dark'}) Mode`}
            aria-label={`Current theme: ${currentThemeObj.name}. Switch to ${nextThemeObj.name} mode`}
          >
            <span
              aria-hidden="true"
              className={`relative inline-flex h-[18px] w-8 sm:h-5 sm:w-9 shrink-0 items-center rounded-full border transition-colors duration-200 ${
                isLightMode
                  ? 'bg-sky-500/20 border-sky-600/60'
                  : 'bg-cyan-500/15 border-cyan-400/50'
              }`}
            >
              <span
                className={`inline-flex h-3.5 w-3.5 sm:h-4 sm:w-4 items-center justify-center rounded-full transition-transform duration-200 shadow-sm ${
                  isLightMode
                    ? 'translate-x-[15px] sm:translate-x-[17px] bg-amber-400 text-slate-900'
                    : 'translate-x-[1px] sm:translate-x-[2px] bg-slate-900 text-cyan-300'
                }`}
              >
                {isLightMode ? (
                  <Sun className="w-2.5 h-2.5" strokeWidth={2.4} />
                ) : (
                  <Moon className="w-2.5 h-2.5" strokeWidth={2.4} />
                )}
              </span>
            </span>
            <span className="hidden sm:inline">{currentThemeObj.name}</span>
          </button>

          {/* Share Website (Banner + Message) Button */}
          <button
            type="button"
            data-guide-target="share-button"
            onClick={() => setIsShareOpen(true)}
            className="min-w-[32px] min-h-[34px] sm:min-h-[38px] inline-flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-[var(--bg-elevated)] border border-emerald-500/65 hover:border-[var(--accent-primary)] text-[var(--text-primary)] cursor-pointer transition-colors whitespace-nowrap shrink-0"
            title="Share GOALBEAM (Banner + Message)"
            aria-label="Share GOALBEAM"
          >
            <Share2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" strokeWidth={1.75} />
            <span className="hidden sm:inline">Share</span>
          </button>

          {/* Compact What's New / Update History Icon Button */}
          {onOpenUpdateHistory && (
            <button
              type="button"
              data-guide-target="updates-button"
              onClick={onOpenUpdateHistory}
              className="relative min-w-[32px] min-h-[34px] sm:min-w-[38px] sm:min-h-[38px] inline-flex items-center justify-center rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] cursor-pointer transition-colors shrink-0"
              title={
                unreadUpdatesCount > 0
                  ? `What's New (${unreadUpdatesCount} unread)`
                  : "What's New & Update History"
              }
              aria-label={
                unreadUpdatesCount > 0
                  ? `What's New (${unreadUpdatesCount} unread updates)`
                  : "Open What's New update history"
              }
            >
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[var(--accent-primary)] shrink-0" strokeWidth={1.85} />
              {unreadUpdatesCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-1 right-1 sm:top-1.5 sm:right-1.5 h-2 w-2 rounded-full bg-[var(--accent-primary)] ring-2 ring-[var(--bg-elevated)]"
                />
              )}
            </button>
          )}

          {/* Direct SRS Hub Button (Always Fully Visible) */}
          <a
            href="https://srshub.ai.studio/"
            target="_blank"
            rel="noopener noreferrer"
            className="min-w-[32px] min-h-[34px] sm:min-h-[38px] inline-flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-[var(--bg-elevated)] border border-amber-500/65 hover:border-[var(--accent-primary)] text-[var(--text-primary)] cursor-pointer transition-colors whitespace-nowrap shrink-0 no-underline"
            title="SRS Hub (Other Websites by Shahid Shaikh)"
            aria-label="SRS Hub"
          >
            <Globe className="w-3.5 h-3.5 text-amber-400 shrink-0" strokeWidth={1.75} />
            <span className="max-[359px]:hidden min-[430px]:hidden">SRS</span>
            <span className="hidden min-[430px]:inline">SRS Hub</span>
            <ExternalLink className="w-3 h-3 text-[var(--text-muted)] hidden sm:inline shrink-0" strokeWidth={1.65} />
          </a>
        </div>
      </div>

      <ShareWebsiteModal isOpen={isShareOpen} onClose={() => setIsShareOpen(false)} />
      <FestiveFairyLights variant="header" />
    </header>
  );
};
