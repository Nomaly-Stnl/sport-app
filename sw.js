/* Service worker Fonte Club : hors ligne + mise à jour à la demande.
   ⚠️ À CHAQUE MISE À JOUR DU CODE : incrémenter VERSION (sinon le téléphone ne voit rien). */
const VERSION = '2';
const CACHE = 'fonte-club-' + VERSION;
const ASSETS = [
  './', 'index.html', 'style.css', 'app.js', 'manifest.webmanifest',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'programs/index.json', 'programs/exercises.json',
  'programs/delavier-5j.json', 'programs/haut-bas-4j.json', 'programs/ppl.json',
  'programs/full-3j.json', 'programs/express-2j.json',
];

// Installation : on télécharge tout en contournant le cache HTTP. Pas de skipWaiting automatique :
// l'app affiche un bandeau « Actualiser » et c'est l'utilisateur qui déclenche.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Cache d'abord (version figée = cohérente) ; le réseau ne sert que pour ce qui n'est pas en cache.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req)));
});
