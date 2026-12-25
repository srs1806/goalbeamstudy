import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { readFileSync } from 'fs';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { generateShareBannerIfNeeded } from './scripts/generate-share-banner.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * STANDING SYNC RULE (See /AGENTS.md):
 * Automatically regenerates public/share-banner.png (1200x630) on buildStart whenever
 * src/data/siteCatalog.json, public/logo.png, or the generator script changes.
 */
function goalbeamShareBannerSyncPlugin(): Plugin {
  return {
    name: 'goalbeam-share-banner-sync',
    buildStart() {
      try {
        generateShareBannerIfNeeded();
      } catch (err) {
        console.warn('[share-banner] Auto-sync skipped:', err instanceof Error ? err.message : err);
      }
    },
  };
}

const siteCatalog = JSON.parse(
  readFileSync(resolve(__dirname, 'src/data/siteCatalog.json'), 'utf8')
);

export default defineConfig(() => {
  const rawBase = (process.env.VITE_PUBLIC_BASE || './').trim();
  const normalizedBase =
    rawBase === './' || rawBase === '.'
      ? './'
      : rawBase.endsWith('/')
        ? rawBase
        : `${rawBase}/`;
  const assetPrefix = normalizedBase === './' ? './' : normalizedBase;
  const swPrefix = normalizedBase === './' ? '' : normalizedBase;

  const isFallingSnowBuildActive = Date.now() < Date.parse('2027-01-13T00:00:00Z');

  return {
    base: normalizedBase,
    define: {
      __ENABLE_FALLING_SNOW__: JSON.stringify(isFallingSnowBuildActive),
      'import.meta.env.VITE_ENABLE_FALLING_SNOW': JSON.stringify(
        isFallingSnowBuildActive ? 'true' : 'false'
      ),
    },
    plugins: [
      goalbeamShareBannerSyncPlugin(),
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        manifestFilename: 'site.webmanifest',
        includeAssets: [
          'favicon.ico',
          'favicon.png',
          'favicon-192x192.png',
          'favicon-512x512.png',
          'pwa-maskable-512x512.png',
          'apple-touch-icon.png',
          'logo.png',
          'share-banner.png',
          'og-card.png',
          'sw-notifications.js',
          '404.html',
        ],
        manifest: {
          id: assetPrefix,
          name: `${siteCatalog.name} — Class 10 Study App`,
          short_name: siteCatalog.shortName,
          description: siteCatalog.description,
          theme_color: '#03050a',
          background_color: '#03050a',
          display: 'standalone',
          display_override: ['window-controls-overlay', 'standalone', 'minimal-ui'],
          start_url: assetPrefix,
          scope: assetPrefix,
          categories: ['education', 'productivity'],
          icons: [
            {
              src: `${assetPrefix}favicon-192x192.png`,
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${assetPrefix}favicon-512x512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${assetPrefix}pwa-maskable-512x512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
          shortcuts: [
            {
              name: 'Chapters & Syllabus',
              short_name: 'Chapters',
              url: `${assetPrefix}chapters`,
              icons: [{ src: `${assetPrefix}favicon-192x192.png`, sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'Digraj SST Tests',
              short_name: 'SST Test',
              url: `${assetPrefix}practice`,
              icons: [{ src: `${assetPrefix}favicon-192x192.png`, sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'In-App Resources & Maps',
              short_name: 'Resources',
              url: `${assetPrefix}resources`,
              icons: [{ src: `${assetPrefix}favicon-192x192.png`, sizes: '192x192', type: 'image/png' }],
            },
          ],
        },
        workbox: {
          cacheId: 'goalbeam-sw-v6',
          importScripts: [`${swPrefix}sw-notifications.js`],
          globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,webmanifest,json}'],
          globIgnores: [
            '**/*cbse-resources-vault-data*.js',
            '**/*ResourcesView*.js',
            '**/*ChaptersView*.js',
            '**/*PracticeView*.js',
            '**/*InsightsView*.js',
            '**/*PlannerView*.js',
            '**/*LeaderboardView*.js',
            '**/*SettingsView*.js',
            '**/*Onboarding*.js',
            '**/*FallingSnowCanvas*.js',
            '**/*multilingual-study-translations*.js',
            '**/*favicon-512x512.png',
            '**/*pwa-maskable-512x512.png',
            '**/*share-banner.png',
            '**/*og-card.png',
            'assets/images/**',
          ],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          navigateFallback: `${swPrefix}index.html`,
          navigateFallbackDenylist: [/^\/api\//, /\.(?:mp4|webm|pdf|xml|txt)$/i],
          runtimeCaching: [
            {
              urlPattern: /^\/api\/.*/i,
              handler: 'NetworkOnly',
            },
            {
              urlPattern: /\/assets\/scripts\/.*\.js$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'on-demand-route-chunks',
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /\/assets\/images\/.*\.(?:png|jpe?g|webp|svg)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'on-demand-images-cache',
                expiration: {
                  maxEntries: 40,
                  maxAgeSeconds: 60 * 60 * 24 * 90,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /\/api\/app-updates$/i,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'app-updates-cache',
                networkTimeoutSeconds: 3,
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
    ],
    build: {
      chunkSizeWarningLimit: 600,
      rollupOptions: {
        output: {
          entryFileNames: 'assets/scripts/aura-study-app-[hash].js',
          chunkFileNames: 'assets/scripts/aura-[name]-[hash].js',
          assetFileNames: (assetInfo) => {
            const name = assetInfo.name || '';
            if (name.endsWith('.css')) {
              return 'assets/styles/aura-[name]-[hash][extname]';
            }
            if (/\.(png|jpe?g|svg|webp|ico|gif)$/i.test(name)) {
              return 'assets/images/aura-[name]-[hash][extname]';
            }
            return 'assets/media/aura-[name]-[hash][extname]';
          },
          manualChunks(id) {
            if (id.includes('node_modules/react-dom') || id.includes('node_modules/react/')) {
              return 'react-core';
            }
            if (
              id.includes('node_modules/lucide-react') ||
              id.includes('node_modules/motion') ||
              id.includes('node_modules/canvas-confetti')
            ) {
              return 'ui-motion-icons';
            }
            if (id.includes('/src/data/resourcesData')) return 'cbse-resources-vault-data';
            if (id.includes('/src/data/')) return 'cbse-boards-curriculum-data';
            if (
              id.includes('/src/utils/chapterTranslations') ||
              id.includes('/src/utils/translations')
            ) {
              return 'multilingual-study-translations';
            }
          },
        },
      },
    },
    resolve: {
      dedupe: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
      ],
      alias: {
        '@': resolve(__dirname, '.'),
      },
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'lucide-react',
        'canvas-confetti',
        'firebase/app',
        'firebase/auth',
        'firebase/firestore',
      ],
    },
    server: {
      hmr: false,
      ws: false,
    },
  };
});
