import React from 'react';
import { LucideIcon } from 'lucide-react';

interface IconFrameProps {
  icon: LucideIcon;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'accent' | 'magenta' | 'emerald' | 'amber' | 'rose' | 'neutral';
  className?: string;
  iconClassName?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', { box: string; icon: string }> = {
  sm: { box: 'w-7 h-7 rounded-lg', icon: 'w-3.5 h-3.5' },
  md: { box: 'w-8 h-8 rounded-lg', icon: 'w-4 h-4' },
  lg: { box: 'w-9 h-9 sm:w-10 sm:h-10 rounded-xl', icon: 'w-4 h-4 sm:w-[18px] sm:h-[18px]' },
};

const TONE_CLASSES: Record<
  NonNullable<IconFrameProps['tone']>,
  string
> = {
  accent:
    'bg-[color-mix(in_srgb,var(--accent-primary)_10%,transparent)] border-[color-mix(in_srgb,var(--accent-primary)_22%,transparent)] text-[var(--accent-primary)] group-hover:border-[color-mix(in_srgb,var(--accent-primary)_50%,transparent)] group-hover:bg-[color-mix(in_srgb,var(--accent-primary)_15%,transparent)]',
  magenta:
    'bg-[color-mix(in_srgb,var(--accent-secondary,var(--accent-primary))_10%,transparent)] border-[color-mix(in_srgb,var(--accent-secondary,var(--accent-primary))_24%,transparent)] text-[var(--accent-secondary,var(--accent-primary))] group-hover:border-[color-mix(in_srgb,var(--accent-secondary,var(--accent-primary))_50%,transparent)]',
  emerald:
    'bg-[color-mix(in_srgb,var(--status-green)_10%,transparent)] border-[color-mix(in_srgb,var(--status-green)_24%,transparent)] text-[var(--status-green)] group-hover:border-[color-mix(in_srgb,var(--status-green)_48%,transparent)]',
  amber:
    'bg-[color-mix(in_srgb,var(--status-amber)_10%,transparent)] border-[color-mix(in_srgb,var(--status-amber)_24%,transparent)] text-[var(--status-amber)] group-hover:border-[color-mix(in_srgb,var(--status-amber)_48%,transparent)]',
  rose:
    'bg-[color-mix(in_srgb,var(--status-red)_10%,transparent)] border-[color-mix(in_srgb,var(--status-red)_24%,transparent)] text-[var(--status-red)] group-hover:border-[color-mix(in_srgb,var(--status-red)_48%,transparent)]',
  neutral:
    'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)] group-hover:border-[color-mix(in_srgb,var(--accent-primary)_42%,transparent)] group-hover:text-[var(--text-primary)]',
};

export const IconFrame: React.FC<IconFrameProps> = ({
  icon: Icon,
  size = 'md',
  tone = 'accent',
  className = '',
  iconClassName = '',
}) => {
  const s = SIZE_CLASSES[size];
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center border shrink-0 transition-colors duration-200 ${s.box} ${TONE_CLASSES[tone]} ${className}`}
    >
      <Icon strokeWidth={1.65} className={`${s.icon} shrink-0 ${iconClassName}`} />
    </span>
  );
};
