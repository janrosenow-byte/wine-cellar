// Offline support. The page itself: network first (so updates show at once), cache when offline.
// Other files: cache first, refreshed in the background.
const CACHE = 'cellar-v11';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const keep = r => { if (r.ok && (r.type === 'basic' || r.type === 'cors')) c.put(req, r.clone()); return r; };
    if (req.mode === 'navigate') {
      try { return keep(await fetch(req)); }
      catch { return (await c.match(req, {ignoreSearch: true})) || c.match('index.html'); }
    }
    const hit = await c.match(req, {ignoreSearch: true});
    const net = fetch(req).then(keep).catch(() => hit);
    return hit || net;
  }));
});
