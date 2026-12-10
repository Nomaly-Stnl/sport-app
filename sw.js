/* Service worker Fonte Club : hors ligne + mise à jour à la demande.
   ⚠️ À CHAQUE MISE À JOUR DU CODE : incrémenter VERSION (sinon le téléphone ne voit rien). */
const VERSION = '5';
const CACHE = 'fonte-club-' + VERSION;
const IMG_CACHE = 'fonte-club-img-2';   // illustrations : cache permanent, rempli au fil de l'eau
const ASSETS = [
  './', 'index.html', 'style.css', 'app.js', 'manifest.webmanifest',
  'icons/icon-v2.svg', 'icons/icon-v2-192.png', 'icons/icon-v2-512.png',
  'programs/index.json', 'programs/exercises.json',
  'programs/delavier-5j.json', 'programs/haut-bas-4j.json', 'programs/ppl.json',
  'programs/full-3j.json', 'programs/express-2j.json',
];

// Pas de skipWaiting automatique : l'app affiche « Actualiser » et l'utilisateur déclenche.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))));
});
self.addEventListener('message', e => { if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== IMG_CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.includes('/img/')) {
    e.respondWith(caches.open(IMG_CACHE).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) c.put(req, res.clone());
      return res;
    }));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req)));
});
