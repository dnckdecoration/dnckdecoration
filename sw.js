/* ============================================================================
   DNCK DECORATION — Service Worker (cache aset agar kunjungan ulang instan)
   • Halaman (index.html): network-first, jatuh ke cache bila sinyal lambat (> 3 dtk) / offline.
   • css/js/font/ikon (berversi ?v=): cache-first → tampil langsung dari perangkat.
   • Pustaka CDN (Chart.js, jsPDF, SheetJS, QR): cache-first (URL berversi tetap).
   • js/config.js: dari cache + diperbarui di latar (kecuali masih berisi PASTE_…).
   • API Google Apps Script & foto TIDAK disentuh (data selalu segar dari aplikasi).
   VERSION diisi otomatis oleh build.py.
   ========================================================================== */
const VERSION = '1.10.0';
const CORE = 'dnck-core-' + VERSION;
const CDN = 'dnck-cdn';
const PRECACHE = [
  './', 'css/style.css?v=' + VERSION, 'js/app.js?v=' + VERSION, 'js/config.js', 'favicon.svg',
  'fonts/inter-latin-400-normal.woff2', 'fonts/inter-latin-500-normal.woff2', 'fonts/inter-latin-600-normal.woff2',
  'fonts/inter-latin-700-normal.woff2', 'fonts/playfair-display-latin-600-normal.woff2', 'fonts/playfair-display-latin-700-normal.woff2'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CORE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.indexOf('dnck-core-') === 0 && k !== CORE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function putSafe(cacheName, req, res) {
  if (res && res.ok && (res.type === 'basic' || res.type === 'cors')) {
    const copy = res.clone();
    caches.open(cacheName).then((c) => c.put(req, copy)).catch(() => {});
  }
  return res;
}
async function cacheFirst(req, cacheName) {
  const hit = await caches.match(req);
  if (hit) return hit;
  return putSafe(cacheName, req, await fetch(req));
}
async function networkFirst(req, ms) {
  const cache = await caches.open(CORE);
  const net = fetch(req).then((res) => { if (res.ok) cache.put('./', res.clone()); return res; });
  const cached = await cache.match('./');
  if (!cached) return net;
  const timer = new Promise((ok) => setTimeout(() => ok(null), ms));
  try { const r = await Promise.race([net, timer]); return r || cached; } catch (e) { return cached; }
}
async function configFetch(req) {
  const cache = await caches.open(CORE);
  const cached = await cache.match(req, { ignoreSearch: true });
  const net = fetch(req).then((res) => { if (res.ok) cache.put(req, res.clone()); return res; });
  if (cached) {
    const txt = await cached.clone().text();
    if (txt.indexOf('PASTE_') < 0) { net.catch(() => {}); return cached; }   // URL sudah diisi → langsung dari cache
  }
  try { return await net; } catch (e) { if (cached) return cached; throw e; }
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate' && url.origin === location.origin) { e.respondWith(networkFirst(req, 3000)); return; }
  if (url.origin === location.origin) {
    if (/\/sw\.js$/.test(url.pathname)) return;
    if (/\/js\/config\.js$/.test(url.pathname)) { e.respondWith(configFetch(req)); return; }
    e.respondWith(cacheFirst(req, CORE));
    return;
  }
  if (url.hostname === 'cdn.jsdelivr.net') { e.respondWith(cacheFirst(req, CDN)); }
});
