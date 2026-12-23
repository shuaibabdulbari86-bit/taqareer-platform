/* Taqareer PWA - app shell cache only. */
const CACHE_NAME = 'taqareer-app-shell-org-v1';
const APP_SHELL = [
  './',
  './index.html',
  './home.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './assets/qr-design-1.png',
  './assets/qr-design-2.png',
  './assets/qr-design-3.png',
  './assets/qr-design-4.png',
  './css/21-fill-panel.css',
  './js/panels/customization-panel.js',
  './js/panels/fill-panel.js',
  './css/01-variables.css',
  './css/02-report-engine.css',
  './css/03-fields-and-buttons.css',
  './css/04-mobile-first-identity.css',
  './css/05-customization-window.css',
  './css/06-fill-data-window.css',
  './css/07-site-identity-upgrade.css',
  './css/08-evidence-window.css',
  './css/09-choice-cards-and-palette.css',
  './css/10-desktop-bottom-bar-inspector.css',
  './css/11-filter-bar-and-templates.css',
  './css/12-smart-dropdowns.css',
  './css/13-save-panel.css',
  './css/14-home-frame.css',
  './css/15-custom-hint.css',
  './css/16-light-theme-navigation.css',
  './css/17-design-gallery.css',
  './css/18-program-ready-frame.css',
  './css/19-dark-editor-theme.css',
  './css/20-dark-theme-overrides.css',
  './js/data/01-logos.js',
  './js/core/02-utils.js',
  './js/config/03-report-types.js',
  './js/config/04-sample-texts.js',
  './js/core/05-helpers.js',
  './js/state/06-state.js',
  './js/config/07-more-report-types.js',
  './js/state/08-defaults.js',
  './js/storage/09-persistence-history.js',
  './js/render/10-editable-fields.js',
  './js/render/11-frame-and-logo.js',
  './js/render/12-cover-and-sections.js',
  './js/render/13-fields-and-tables.js',
  './js/render/14-content-by-type.js',
  './js/render/15-evidence-and-end.js',
  './js/features/16-auto-fill.js',
  './js/features/17-editor-bridge.js',
  './js/features/18-field-control.js',
  './js/render/19-render-engine.js',
  './js/evidence/20-cloud-api.js',
  './js/evidence/21-evidence-queue-ui.js',
  './js/evidence/22-evidence-events-upload.js',
  './js/ui/23-progress-nav.js',
  './js/ui/24-fonts-and-qr-loader.js',
  './js/vendor/qrcode.min.js',
  './js/vendor/html2canvas.min.js',
  './js/vendor/jspdf.umd.min.js',
  './js/render/25-special-covers.js',
  './js/render/26-pagination.js',
  './js/features/27-test-analysis-table.js',
  './js/ui/28-type-and-basic-controls.js',
  './js/features/29-clear-and-undo.js',
  './js/features/30-focus-and-checks.js',
  './js/features/31-pdf-export.js',
  './js/ui/32-theme-and-look.js',
  './js/ui/33-design-controls.js',
  './js/features/34-titles-and-logo.js',
  './js/ui/35-fit-and-nav-sync.js',
  './js/ui/36-settings-panel.js',
  './js/features/37-saved-reports-library.js',
  './js/templates/38-template-data.js',
  './js/ui/39-customization-hint.js',
  './js/templates/40-template-picker.js',
  './js/templates/41-design-gallery.js',
  './js/templates/42-template-dialog-events.js',
  './js/main/43-bootstrap.js',
  './js/main/44-pwa-register.js',
  './js/main/45-accessibility-and-date-hint.js',
  './js/main/46-home-navigation.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith('taqareer-app-shell-') && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/owner.html')) return;

  // ملفات CSS/JS المقسّمة: الشبكة أولاً (لتصل التحديثات) ثم النسخة المخزّنة عند انقطاع الاتصال
  if (/\.(?:js|css)$/.test(url.pathname)) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok && response.type === 'basic') {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      } catch {
        return (await caches.match(request)) || Response.error();
      }
    })());
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok && response.type === 'basic') {
          const cache = await caches.open(CACHE_NAME);
          await cache.put('./index.html', response.clone());
        }
        return response;
      } catch (error) {
        return (await caches.match(request)) ||
          (await caches.match('./index.html')) || Response.error();
      }
    })());
    return;
  }

  if (url.pathname.endsWith('/manifest.webmanifest') || url.pathname.includes('/icons/')) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response && response.ok && response.type === 'basic') {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      } catch {
        return Response.error();
      }
    })());
  }
});
