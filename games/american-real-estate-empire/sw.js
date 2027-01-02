/* Offline cache: app shell is cache-first, revalidated in the background. Bump VERSION on each release. */
const VERSION = 'aree-v18';
const SHELL = ['./', './index.html', './css/style.css', './js/vendor/react.production.min.js', './js/vendor/react-dom.production.min.js', './js/vendor/htm.umd.js',
  './cbshare.js', './js/data.js', './js/engine.js', './js/venues.js', './js/venues-ui.js', './js/teams.js', './js/teams-ui.js', './js/render.js', './js/ui.js', './js/ios.js', './manifest.webmanifest', './icons/apple-touch-icon.png', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin && !/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(req, { ignoreSearch: url.origin === location.origin });
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
