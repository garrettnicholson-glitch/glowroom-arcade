/* Glowroom Arcade service worker.
   Always asks the network first (so a merged update shows up straight away) and keeps a copy of every
   page and file the player has opened, so those still work with no signal. Scores are never cached:
   only same-site GET requests are handled, the score database is a different site. */
const CACHE = 'glowroom-v1', SLOW = 3500;
let weak = 0; // time of the last stalled download: for a minute after one, stop waiting around for the rest
const SHELL = ['./', 'index.html', 'arcade.css', 'fit.js', 'glow-config.js', 'glow-scores.js', 'glow-link.js', 'hub-live.js', 'hub-art.js', 'hub-winter.js', 'hub-rooms.js', 'hub-music.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  const saved = () => caches.match(r, { ignoreSearch: true });
  const began = Date.now(), live = fetch(r, { cache: 'no-cache' }).then(res => {
    if (Date.now() - began < 1500) weak = 0;
    if (res.status === 200) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(u.origin + u.pathname, copy)); /* one copy per page, whatever ?challenge link opened it */ }
    return res;
  });
  // one bar of signal: after 3.5 seconds use the saved copy if there is one, and let the download finish for next time
  const slow = new Promise(ok => setTimeout(() => saved().then(hit => { if (hit) { weak = Date.now(); ok(hit); } }), Date.now() - weak < 60000 ? 400 : SLOW));
  e.waitUntil(live.catch(() => {}));
  e.respondWith(
    Promise.race([live, slow]).catch(() => saved().then(hit => hit || (r.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
