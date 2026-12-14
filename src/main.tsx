import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { AppErrorBoundary } from './components/AppErrorBoundary.tsx';
import './index.css';

// Capture Chrome/Edge beforeinstallprompt as early as possible before React mounts
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  (window as any).__goalbeamDeferredPrompt = e;
});

// Auto-recover once if a lazy JS chunk URL became stale after a fresh deploy
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  const retryKey = 'goalbeam_chunk_retry';
  try {
    if (!sessionStorage.getItem(retryKey)) {
      sessionStorage.setItem(retryKey, '1');
      window.location.reload();
    }
  } catch {
    window.location.reload();
  }
});

// Register Workbox Service Worker strictly in production; clean up any stale dev SW caches in dev mode
if (import.meta.env.PROD) {
  registerSW({
    immediate: true,
    onOfflineReady() {
      (window as any).__goalbeamPwaOfflineReady = true;
      window.dispatchEvent(new CustomEvent('goalbeam:pwa-offline-ready'));
    },
    onNeedRefresh() {
      window.dispatchEvent(new CustomEvent('goalbeam:pwa-need-refresh'));
    },
  });
} else if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((regs) =>
      Promise.all(
        regs.map((r) => {
          const url = r.active?.scriptURL || r.installing?.scriptURL || r.waiting?.scriptURL || '';
          if (url.includes('dev-sw') || url.includes('sw.js')) {
            return r.unregister();
          }
          return Promise.resolve(false);
        })
      )
    )
    .catch(() => {});
  if (typeof caches !== 'undefined') {
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.includes('workbox') || k.includes('vite') || k.includes('goalbeam'))
            .map((k) => caches.delete(k))
        )
      )
      .catch(() => {});
  }
}

(window as any).__goalbeamAppMounted = true;
window.setTimeout(() => {
  try {
    sessionStorage.removeItem('goalbeam_boot_retry');
    sessionStorage.removeItem('goalbeam_chunk_retry');
    sessionStorage.removeItem('goalbeam_hook_recover');
  } catch {
    // Ignore sessionStorage errors in restricted iframes
  }
}, 4000);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>
);
