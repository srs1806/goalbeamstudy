/**
 * STANDING SYNC RULE (See /AGENTS.md):
 * Whenever any new feature, section, or link is added or modified in any future prompt,
 * automatically update the Website Guide (narrations + spotlights), regenerate the Share Banner
 * image (`npm run banner`), update the Share Modal feature message, and sync SEO/OpenGraph tags
 * without waiting for the user to ask.
 *
 * This module exposes the strongly typed single source of truth from `./siteCatalog.json`.
 */
import rawSiteCatalog from './siteCatalog.json';
import { ActiveScreen } from '../types/tracker';

export interface SiteBannerFeatureCard {
  id: string;
  title: string;
  line1: string;
  line2: string;
  accent: string;
  border: string;
}

export interface SiteSectionDefinition {
  id: string;
  screen: ActiveScreen;
  path: string;
  navLabel: string;
  targetSelector: string;
  minStayMs: number;
  demoType: 'themes' | 'extras' | null;
  isFinale: boolean;
  title: {
    en: string;
    hi: string;
    hinglish: string;
  };
  spotlightLabel: {
    en: string;
    hi: string;
    hinglish: string;
  };
  narrations: {
    en: string;
    hi: string;
    hinglish: string;
  };
}

export interface SiteCatalogSchema {
  name: string;
  displayName: string;
  shortName: string;
  emojiBadge: string;
  statusBadge: string;
  tagline: string;
  description: string;
  creator: string;
  fallbackUrl: string;
  srsHubUrl: string;
  srsHubLabel?: string;
  feedbackUrl?: string;
  feedbackLabel?: string;
  themeColor: string;
  logoPath: string;
  bannerPath: string;
  supportedSubjectsCount: number;
  supportedMediumsSummary: string;
  featureCards: SiteBannerFeatureCard[];
  shareHighlights: string[];
  showcasePhrases: string[];
  sections: SiteSectionDefinition[];
}

export const SITE_CATALOG = rawSiteCatalog as SiteCatalogSchema;
