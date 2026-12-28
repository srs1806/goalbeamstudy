# GOALBEAM Standing Maintenance Rules

## Mandatory Feature, Share & Guide Sync Rule

Whenever any new feature, section, or link is added or modified in any future prompt, automatically update the Website Guide (narrations + spotlights), regenerate the Share Banner image (`npm run banner`), update the Share Modal feature message, and sync SEO/OpenGraph tags without waiting for the user to ask.

### Single Source of Truth Architecture
1. **`src/data/siteCatalog.json` & `src/data/siteManifest.ts`**:
   - Primary source of truth for brand name, tagline, description, creator signature, fallback URL, 4 Share Banner feature cards, invitation highlights, showcase phrases, and guided tour sections.
2. **Share Banner (`scripts/generate-share-banner.mjs` -> `public/share-banner.png`)**:
   - Reads `src/data/siteCatalog.json` and `public/logo.png` to generate the `1200×630` Share Banner (`public/share-banner.png` and synced `public/og-card.png`).
   - Run `npm run banner` or trigger `vite build` (`buildStart` automatically checks source hashes and regenerates if changed).
3. **Combined Banner + Message Share (`src/components/ShareWebsiteModal.tsx` & `src/utils/shareBannerGenerator.ts`)**:
   - Must always read `SITE_CATALOG` dynamically and strictly bundle BOTH the `1200×630` banner image AND formatted feature message + clickable `https://` URL together (never single-item copy/download buttons).
4. **Website Guide (`src/data/websiteGuideSteps.ts`, `src/components/LiveOnScreenGuide.tsx`, `src/components/ManualVideoTour.tsx`)**:
   - Data-driven directly from `SITE_CATALOG.sections` so any added, edited, or removed feature/section automatically updates narrations and `[data-guide-target="..."]` spotlights while keeping a consistent single voice across English, Hindi, and Hinglish.
5. **SEO / OpenGraph / Sitemap (`src/utils/seoMetadata.ts`, `index.html`, `public/sitemap.xml`, `server.ts`)**:
   - Keep `og:image`, `twitter:image`, Schema.org metadata, `<noscript>` links, and `sitemap.xml` routes aligned with active sections and `/share-banner.png`.
6. **Feature Updates Registry (`src/data/featureUpdates.ts`)**:
   - Whenever a new feature is added in the future, prepend a new entry to the top of `FEATURE_UPDATES` so both the bottom-sliding `WhatsNewToaster` and the header `UpdateHistoryDrawer` update automatically.

