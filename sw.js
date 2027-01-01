/* Service worker: cache every file on install so the whole app works offline. */
const VERSION = 'pt-v10';
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'js/app.js',
  'js/audio.js',
  'js/pages.js',
  'js/games/snake.js',
  'js/games/mines.js',
  'js/games/sudoku.js',
  'js/games/merge.js',
  'js/games/memory.js',
  'js/games/hangman.js',
  'js/games/connect4.js',
  'js/games/solitaire.js',
  'js/games/slide.js',
  'js/games/chess.js',
  'js/games/checkers.js',
  'js/games/rogue.js',
  'js/games/blocks.js',
  'js/games/wordsearch.js',
  'js/games/nonogram.js',
  'js/games/platform.js',
  'js/games/towers.js',
  'icons/icon.svg',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()));
});

// Cache first (works offline), then refresh the cache in the background when online.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const hit = await cache.match(e.request, { ignoreSearch: true });
      const net = fetch(e.request).then((res) => {
        if (res.ok) cache.put(e.request, res.clone());
        return res;
      }).catch(() => null);
      if (hit) { e.waitUntil(net); return hit; }
      return (await net) || (e.request.mode === 'navigate' ? cache.match('index.html') : Response.error());
    }));
});
