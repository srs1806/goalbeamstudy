# GOALBEAM Standing Maintenance Rules

## The 4 Mandatory User Rules (Apply on EVERY Change)

1. **Share Banner & Message Sync (Rule 1)**
   - Whenever any feature or update is added, modified, or removed, update `src/data/siteCatalog.json` (`featureCards`, `shareHighlights`, `showcasePhrases`), regenerate the Share Banner (`npm run banner` -> `public/share-banner.png` & synced `public/og-card.png`), and keep the Share Modal message (`src/components/ShareWebsiteModal.tsx` / `src/utils/shareBannerGenerator.ts`) and SEO/OpenGraph tags aligned.
2. **Code Sync With Updates (Rule 2)**
   - Whenever an update is requested, update all corresponding code paths, types, server routes, SEO metadata, and `FEATURE_UPDATES` (`src/data/featureUpdates.ts`) so nothing drifts out of sync.
3. **Complete Removal of Removed Features (Rule 3)**
   - Whenever a feature is removed, delete all of its code, components, utilities, types, unused npm dependencies, server endpoints, static files, CSS rules, data entries, and stale comments/references.
4. **Consolidate Related Code (Rule 4)**
   - Whenever changing code, if multiple files or functions serve the same purpose, combine them into a single clean module or helper rather than leaving duplicated logic.

### Single Source of Truth Architecture
1. **`src/data/siteCatalog.json` & `src/data/siteManifest.ts`**:
   - Primary source of truth for brand name, tagline, description, creator signature, fallback URL, 4 Share Banner feature cards, invitation highlights, and showcase phrases.
2. **Share Banner (`scripts/generate-share-banner.mjs` -> `public/share-banner.png`)**:
   - Reads `src/data/siteCatalog.json` and `public/logo.png` to generate the `1200×630` Share Banner (`public/share-banner.png` and synced `public/og-card.png`).
   - Run `npm run banner` or trigger `vite build` (`buildStart` automatically checks source hashes and regenerates if changed).
3. **Combined Banner + Message Share (`src/components/ShareWebsiteModal.tsx` & `src/utils/shareBannerGenerator.ts`)**:
   - Always reads `SITE_CATALOG` dynamically and strictly bundles BOTH the `1200×630` banner image AND formatted feature message + clickable `https://` URL together (never single-item copy/download buttons).
4. **SEO / OpenGraph / Sitemap (`src/utils/seoMetadata.ts`, `index.html`, `public/sitemap.xml`, `server.ts`)**:
   - Keep `og:image`, `twitter:image`, Schema.org metadata, `<noscript>` links, and `sitemap.xml` routes aligned with active features and `/share-banner.png`.
5. **Feature Updates Registry (`src/data/featureUpdates.ts`)**:
   - Whenever a new feature is added, modified, or removed, update `FEATURE_UPDATES` so both the bottom-sliding `WhatsNewToaster` and the header `UpdateHistoryDrawer` stay accurate.
