/**
 * STANDING SYNC RULE (See /AGENTS.md):
 * Whenever any new feature, section, or link is added or modified in any future prompt,
 * regenerate the Share Banner image (`npm run banner`), update the Share Modal feature
 * message, update FEATURE_UPDATES, and sync SEO/OpenGraph tags.
 *
 * This module exposes the strongly typed single source of truth from `./siteCatalog.json`.
 */
import rawSiteCatalog from './siteCatalog.json';

export interface SiteBannerFeatureCard {
  id: string;
  title: string;
  line1: string;
  line2: string;
  accent: string;
  border: string;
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
}

export const SITE_CATALOG = rawSiteCatalog as SiteCatalogSchema;
