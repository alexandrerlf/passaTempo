/* Service worker: cache every file on install so the whole app works offline. */
const VERSION = 'pt-v15-polimento';
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'css/fonts.css',
  'css/tokens.css',
  'games.json',
  'assets/icons/sprite.svg',
  'assets/icons/games/blocos.svg',
  'assets/icons/games/caca-palavras.svg',
  'assets/icons/games/campo-minado.svg',
  'assets/icons/games/cobrinha.svg',
  'assets/icons/games/damas.svg',
  'assets/icons/games/defesa.svg',
  'assets/icons/games/deslizante.svg',
  'assets/icons/games/dobra.svg',
  'assets/icons/games/forca.svg',
  'assets/icons/games/lig-4.svg',
  'assets/icons/games/masmorra.svg',
  'assets/icons/games/memoria.svg',
  'assets/icons/games/paciencia.svg',
  'assets/icons/games/pixel.svg',
  'assets/icons/games/saltos.svg',
  'assets/icons/games/sudoku.svg',
  'assets/icons/games/xadrez.svg',
  'assets/icons/ui/aviao-papel.svg',
  'assets/icons/ui/coracao.svg',
  'assets/icons/ui/engrenagem.svg',
  'assets/icons/ui/grafico.svg',
  'assets/icons/ui/lua.svg',
  'assets/icons/ui/relogio.svg',
  'assets/icons/ui/sol.svg',
  'assets/icons/ui/trofeu.svg',
  'assets/brand/app-icon-maskable.svg',
  'assets/brand/app-icon.svg',
  'assets/brand/favicon.svg',
  'assets/brand/logo-horizontal-dark.svg',
  'assets/brand/logo-horizontal.svg',
  'assets/brand/logo-stacked-dark.svg',
  'assets/brand/logo-stacked.svg',
  'assets/brand/tico.svg',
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
  'icons/maskable.svg',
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
