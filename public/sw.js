\/* ثمرة التوحيد service worker: يخلي التطبيق يفتح بسرعة وحتى من غير نت. غيّر رقم النسخة لما تعدّل الملفات. */
const V = 'thamara-v11', SHELL = ['/', '/offline.html', '/icons.svg?v=5', '/logo.webp?v=4', '/favicon.png?v=4', '/icon-192.png'];
const NET_ONLY = /^\/(api\/(admin|me|login|logout|orders|coupon|track)|admin)/;
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => Promise.allSettled(SHELL.map(u => c.add(u)))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
const swr = async (req) => {
  const c = await caches.open(V), hit = await c.match(req);
  const net = fetch(req).then(r => { if (r && r.ok) c.put(req, r.clone()); return r; }).catch(() => hit);
  return hit || net;
};
const cacheFirst = async (req) => {
  const c = await caches.open(V), hit = await c.match(req); if (hit) return hit;
  const r = await fetch(req); if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r;
};
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET') return;
  if (u.origin === location.origin && NET_ONLY.test(u.pathname)) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const k = r.clone(); caches.open(V).then(c => c.put('/', k)); return r; }).catch(async () => (await caches.match('/')) || caches.match('/offline.html')));
    return;
  }
  if (u.origin === location.origin) {
    if (/^\/api\/(products|config|categories|banners)/.test(u.pathname)) return e.respondWith(swr(req));
    if (/^\/assets\//.test(u.pathname)) return e.respondWith(swr(req));
    if (/^\/img\//.test(u.pathname) || /\.(png|webp|jpg|svg|webmanifest)$/.test(u.pathname)) return e.respondWith(cacheFirst(req));
    return;
  }
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) e.respondWith(cacheFirst(req));
});
