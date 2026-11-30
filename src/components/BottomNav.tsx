import React from 'react';
import { ActiveScreen, LanguageMode } from '../types/tracker';
import { LayoutDashboard, BookOpen, BarChart3, FileText, User } from 'lucide-react';
import { getT } from '../utils/translations';
import { SCREEN_SEO_MAP } from '../utils/seoMetadata';

interface BottomNavProps {
  currentScreen: ActiveScreen;
  onNavigate: (screen: ActiveScreen) => void;
  language?: LanguageMode;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentScreen,
  onNavigate,
  language = 'en',
}) => {
  const t = getT(language);

  const leftItems: Array<{ key: ActiveScreen; label: string; icon: React.ReactNode }> = [
    { key: 'chapters', label: t('nav.chapters', 'Chapters'), icon: <BookOpen className="w-[18px] h-[18px] sm:w-5 sm:h-5" strokeWidth={1.65} /> },
    { key: 'resources', label: t('nav.resources', 'Resources'), icon: <FileText className="w-[18px] h-[18px] sm:w-5 sm:h-5" strokeWidth={1.65} /> },
  ];

  const rightItems: Array<{ key: ActiveScreen; label: string; icon: React.ReactNode }> = [
    { key: 'insights', label: t('nav.insights', 'Insights'), icon: <BarChart3 className="w-[18px] h-[18px] sm:w-5 sm:h-5" strokeWidth={1.65} /> },
    { key: 'settings', label: t('nav.settings', 'Profile'), icon: <User className="w-[18px] h-[18px] sm:w-5 sm:h-5" strokeWidth={1.65} /> },
  ];

  const isHomeActive = currentScreen === 'dashboard';

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, screen: ActiveScreen) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button === 1) {
      return;
    }
    e.preventDefault();
    onNavigate(screen);
  };

  return (
    <nav
      aria-label="Primary Mobile Navigation"
      className="entrance-reveal-node entrance-delay-3 fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-card)]/92 backdrop-blur-md border-t border-[var(--border-color)] px-2 py-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] select-none"
    >
      <div className="max-w-md mx-auto flex items-center justify-between relative px-0.5 sm:px-1 min-h-[54px] sm:min-h-[58px]">
        {/* Left 2 Items Symmetrically Distributed */}
        <div className="flex items-center justify-around flex-1 gap-0.5 sm:gap-1 min-w-0">
          {leftItems.map((item) => {
            const isActive = currentScreen === item.key;
            const cfg = SCREEN_SEO_MAP[item.key];
            return (
              <a
                key={item.key}
                href={cfg.path}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => handleLinkClick(e, item.key)}
                className={`relative min-h-[44px] flex flex-col items-center justify-center py-1 px-1 sm:px-2 rounded-xl transition-colors cursor-pointer flex-1 min-w-0 ${
                  isActive
                    ? 'text-[var(--accent-primary)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                title={cfg.pageName}
              >
                {isActive && (
                  <span className="absolute top-0.5 w-5 h-0.5 bg-[var(--accent-primary)] rounded-full" />
                )}
                <div className="relative p-0.5 shrink-0">
                  {item.icon}
                </div>
                <span className="text-[10px] sm:text-[11px] mt-0.5 tracking-tight font-medium truncate text-center leading-tight max-w-full">
                  {item.label}
                </span>
              </a>
            );
          })}
        </div>

        {/* Central Anchor: Calm Architectural Home Button */}
        <div className="relative -top-1 flex flex-col items-center justify-center px-1.5 sm:px-2 shrink-0">
          <a
            href={SCREEN_SEO_MAP.dashboard.path}
            aria-current={isHomeActive ? 'page' : undefined}
            onClick={(e) => handleLinkClick(e, 'dashboard')}
            className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
              isHomeActive
                ? 'bg-[var(--accent-primary)] border border-[var(--accent-primary)] text-[var(--text-inverse)]'
                : 'bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]'
            }`}
            title={SCREEN_SEO_MAP.dashboard.pageName}
          >
            <LayoutDashboard className="w-[18px] h-[18px] sm:w-5 sm:h-5" strokeWidth={1.75} />
          </a>
          <span
            className={`text-[9px] sm:text-[10px] font-semibold tracking-tight mt-0.5 leading-none whitespace-nowrap ${
              isHomeActive ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
            }`}
          >
            {t('nav.home', 'Home')}
          </span>
        </div>

        {/* Right 2 Items Symmetrically Distributed */}
        <div className="flex items-center justify-around flex-1 gap-0.5 sm:gap-1 min-w-0">
          {rightItems.map((item) => {
            const isActive = currentScreen === item.key;
            const cfg = SCREEN_SEO_MAP[item.key];
            return (
              <a
                key={item.key}
                href={cfg.path}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => handleLinkClick(e, item.key)}
                className={`relative min-h-[44px] flex flex-col items-center justify-center py-1 px-1 sm:px-2 rounded-xl transition-colors cursor-pointer flex-1 min-w-0 ${
                  isActive
                    ? 'text-[var(--accent-primary)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                title={cfg.pageName}
              >
                {isActive && (
                  <span className="absolute top-0.5 w-5 h-0.5 bg-[var(--accent-primary)] rounded-full" />
                )}
                <div className="relative p-0.5 shrink-0">
                  {item.icon}
                </div>
                <span className="text-[10px] sm:text-[11px] mt-0.5 tracking-tight font-medium truncate text-center leading-tight max-w-full">
                  {item.label}
                </span>
              </a>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
