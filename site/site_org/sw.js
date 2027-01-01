/* Taqareer PWA - versioned app shell for site_org. */
const APP_SHELL_VERSION = 'v5';
const CACHE_PREFIX = 'taqareer-app-shell-org-';
const CACHE_NAME = CACHE_PREFIX + APP_SHELL_VERSION;

// Resources required to open and use the editor offline, including QR and PDF.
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
  './css/22-professional-bags.css',
  './css/23-virtual-lab-original.css',
  './css/24-lab-weekly-original.css',
  './css/25-lab-occupancy-original.css',
  './css/26-lab-setup-original.css',
  './css/27-lab-report-layout-safety.css',
  './css/27-lab-annex.css',
  './assets/lab-virtual-original-slide-08.jpg',
  './assets/lab-weekly-original-slide-04.jpg',
  './assets/lab-occupancy-original-slide-07.jpg',
  './assets/lab-setup-original-slide-01.jpg',
  './assets/lab-setup-original-slide-13.jpg',
  './assets/lab-setup-original-slide-14.jpg',
  './assets/lab-setup-original-slide-15.jpg',
  './assets/lab-virtual-original-slide-08-accent-mask.png',
  './assets/lab-weekly-original-slide-04-accent-mask.png',
  './assets/lab-occupancy-original-slide-07-accent-mask.png',
  './assets/lab-setup-original-slide-01-accent-mask.png',
  './assets/lab-setup-original-slide-13-accent-mask.png',
  './assets/lab-setup-original-slide-14-accent-mask.png',
  './assets/lab-setup-original-slide-15-accent-mask.png',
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
  './js/render/20-lab-background-accent.js',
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

const SHELL_URLS = new Set(APP_SHELL.map((path) => new URL(path, self.location).href));
const PUBLIC_DOCUMENTS = new Map([
  [new URL('./', self.location).pathname, './'],
  [new URL('./index.html', self.location).pathname, './index.html'],
  [new URL('./home.html', self.location).pathname, './home.html']
]);

// Query parameters keep the browser address untouched (reportTypeId/reportName
// stay readable by the page); cache lookups use the canonical shell URL below.
function isPublicNavigation(url) {
  return PUBLIC_DOCUMENTS.has(url.pathname) && !url.hash;
}

self.addEventListener('install', (event) => {
  // Build a separate complete cache. Do not activate it over an open page.
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    // Open pages deliberately stay on their current worker.
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Never intercept API/private traffic, even if it later shares this origin.
  if (url.pathname.includes('/api/') || url.pathname.endsWith('/owner.html')) return;

  if (request.mode === 'navigate' && isPublicNavigation(url)) {
    const shellPath = PUBLIC_DOCUMENTS.get(url.pathname);
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(new URL(shellPath, self.location).href);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response && response.ok && response.type === 'basic') {
          await cache.put(new URL(shellPath, self.location).href, response.clone());
        }
        return response;
      } catch {
        return Response.error();
      }
    })());
    return;
  }

  // Cache-first for the explicit shell. New releases use a new cache and are
  // installed completely, keeping HTML, JS and CSS from one release together.
  if (SHELL_URLS.has(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      if (cached) return cached;
      try {
        return await fetch(request);
      } catch {
        return Response.error();
      }
    })());
  }
});
