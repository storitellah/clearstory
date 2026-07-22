/* Narretrieve Consent — service worker.
 * Precache the app shell so the form works fully offline after first load.
 * API calls are network-only (the app's own IndexedDB queue handles offline).
 */

const VERSION = 'nrt-consent-v1';
const SHELL = [
  './',
  'index.html',
  'admin.html',
  'css/app.css',
  'js/i18n.js',
  'js/db.js',
  'js/signature.js',
  'js/camera.js',
  'js/pin.js',
  'js/pdf.js',
  'js/sync.js',
  'js/app.js',
  'js/admin.js',
  'vendor/pdf-lib.min.js',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // API: network only — offline behaviour is handled by the app's queue.
  if (url.pathname.startsWith('/api/')) return;

  if (event.request.method !== 'GET') return;

  // Google Fonts: cache-first runtime cache so type survives offline.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(`${VERSION}-fonts`).then(async (cache) => {
        const hit = await cache.match(event.request);
        if (hit) return hit;
        try {
          const res = await fetch(event.request);
          if (res.ok) cache.put(event.request, res.clone());
          return res;
        } catch {
          return new Response('', { status: 504 });
        }
      })
    );
    return;
  }

  // Same-origin shell: cache-first with background refresh.
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(event.request, { ignoreSearch: true }).then((hit) => {
        const refresh = fetch(event.request)
          .then((res) => {
            if (res.ok) {
              caches.open(VERSION).then((cache) => cache.put(event.request, res.clone()));
            }
            return res;
          })
          .catch(() => hit);
        return hit || refresh;
      })
    );
  }
});
