/* Passa Tempo — app shell: game registry, navigation, storage, helpers. */
(function () {
  'use strict';

  const games = [];

  // Identidade visual aprovada: ícone-adesivo + fundo pastel do tile + categorias por jogo.
  const ICONS = {
    'cobrinha': ['cobrinha', '#D9F5E9', ['rapidinhos', 'classicos']],
    'campo-minado': ['campo-minado', '#E4DEF7', ['pensar', 'classicos']],
    'sudoku': ['sudoku', '#DFF1FD', ['pensar']],
    'dobra': ['dobra', '#FFEFC4', ['rapidinhos', 'pensar']],
    'memoria': ['memoria', '#E4DEF7', ['rapidinhos']],
    'forca': ['forca', '#FFE0D6', ['rapidinhos', 'classicos']],
    'lig4': ['lig-4', '#DFF1FD', ['dois', 'classicos']],
    'paciencia': ['paciencia', '#D9F5E9', ['classicos', 'pensar']],
    'deslizante': ['deslizante', '#FFEFC4', ['pensar', 'rapidinhos']],
    'xadrez': ['xadrez', '#F3E3C8', ['pensar', 'dois', 'classicos']],
    'damas': ['damas', '#FFE0D6', ['dois', 'classicos']],
    'masmorra': ['masmorra', '#E4DEF7', ['pensar']],
    'blocos': ['blocos', '#DFF1FD', ['rapidinhos', 'classicos']],
    'caca-palavras': ['caca-palavras', '#FFE0F0', ['pensar', 'rapidinhos']],
    'pixel': ['pixel', '#FFE0F0', ['pensar']],
    'saltos': ['saltos', '#FFEFC4', ['rapidinhos']],
    'defesa': ['defesa', '#DFF1FD', ['pensar']],
  };
  const iconFor = (g) => ICONS[g.id] || [g.id, '#FFEFC4', []];

  let current = null; // { game, cleanup }

  const $ = (sel, root = document) => root.querySelector(sel);

  function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') node.className = v;
      else if (k === 'html') node.innerHTML = v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children.flat()) {
      if (c == null || c === false) continue;
      node.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return node;
  }

  const store = {
    get(key, fallback = null) {
      try {
        const raw = localStorage.getItem('pt:' + key);
        return raw == null ? fallback : JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem('pt:' + key, JSON.stringify(value)); } catch (e) { /* full or blocked */ }
    },
    del(key) { try { localStorage.removeItem('pt:' + key); } catch (e) {} },
  };

  /** Records a best value. lowerIsBetter for times/moves. Returns true if it is a new record. */
  function record(key, value, lowerIsBetter = false) {
    const prev = store.get('best:' + key);
    const better = prev == null || (lowerIsBetter ? value < prev : value > prev);
    if (better) store.set('best:' + key, value);
    return better;
  }
  const best = (key) => store.get('best:' + key);

  let toastTimer;
  function toast(msg, ms = 1800) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), ms);
  }

  const sfx = (name, arg) => window.PTAudio && PTAudio.sfx(name, arg);
  const music = (name) => window.PTAudio && PTAudio.music(name);

  function buzz(ms = 15) {
    if (navigator.vibrate && store.get('vibrate', true)) navigator.vibrate(ms);
  }

  function fmtTime(sec) {
    sec = Math.floor(sec);
    const m = Math.floor(sec / 60), s = sec % 60;
    if (m >= 60) return Math.floor(m / 60) + 'h' + String(m % 60).padStart(2, '0');
    return m + ':' + String(s).padStart(2, '0');
  }

  /** Calls cb('up'|'down'|'left'|'right') on swipes over target. Returns a detach function. */
  function onSwipe(target, cb, min = 24) {
    let sx = 0, sy = 0, active = false;
    const down = (e) => { active = true; sx = e.clientX; sy = e.clientY; };
    const up = (e) => {
      if (!active) return;
      active = false;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < min) return;
      if (Math.abs(dx) > Math.abs(dy)) cb(dx > 0 ? 'right' : 'left');
      else cb(dy > 0 ? 'down' : 'up');
    };
    const cancel = () => { active = false; };
    target.addEventListener('pointerdown', down);
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', cancel);
    return () => {
      target.removeEventListener('pointerdown', down);
      target.removeEventListener('pointerup', up);
      target.removeEventListener('pointercancel', cancel);
    };
  }

  /** Keyboard listener that auto-detaches when the game is closed. */
  function onKey(handler) {
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function overlay(stage, title, text, buttons) {
    // Identidade: Tico aparece nas telas de fim/pausa, sem emoji no título.
    const mood = /🎉|🏆|👑|🏰|🏁|🎨|Vitória|Acertou|zerou|venceu|Resolvido|limpo|todas/.test(title) ? 'win'
      : /💥|💀|😵|🏚|morreu|caiu|Enforcado|Boom|Fim/.test(title) ? 'lose'
      : /⏸|Pausa/.test(title) ? 'pause' : null;
    const clean = title.replace(/^[\p{Extended_Pictographic}\uFE0F\s]+/u, '');
    const o = el('div', { class: 'overlay' + (mood ? ' overlay-' + mood : '') },
      mood ? el('img', { class: 'overlay-tico', src: 'assets/brand/tico.svg', alt: '', width: 84, height: 84 }) : null,
      el('h2', {}, clean),
      text ? el('p', {}, text) : null,
      el('div', { class: 'bar', style: 'justify-content:center' },
        buttons.map(([label, fn, primary]) =>
          el('button', { class: 'btn' + (primary ? ' primary' : ''), onclick: () => { o.remove(); fn(); } }, label))));
    stage.append(o);
    return o;
  }

  /**
   * Canvas layer behind a board's tap targets. Android's forced dark mode recolors DOM text and
   * backgrounds (black chess pieces turned white) but leaves canvas pixels alone, so boards draw here.
   * draw(fn) sizes the canvas to the host and calls fn(g, cellSizeInCanvasPixels, dpr).
   */
  function boardCanvas(host, cols = 8) {
    const cv = el('canvas', { class: 'board-cv', 'aria-hidden': 'true' });
    host.prepend(cv);
    const g = cv.getContext('2d');
    let last = null;
    const draw = (fn) => {
      if (fn) last = fn;
      if (!last) return;
      const dpr = window.devicePixelRatio || 1;
      const w = Math.round(host.clientWidth * dpr), h = Math.round(host.clientHeight * dpr);
      if (!w || !h) { requestAnimationFrame(() => draw()); return; }
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, w, h);
      last(g, w / cols, dpr);
    };
    return { draw };
  }

  // ---------- screen effects shared by all games: particle bursts, confetti, shake ----------
  let fxCv = null, fxG = null, fxParts = [], fxRaf = 0, fxLast = 0;
  const FX_COLORS = ['#FFB627', '#22B98A', '#FF6B4A', '#3E9BE9', '#8B6FD8', '#F272B5', '#FFC24B', '#FFF4E4'];
  function fxEnsure() {
    if (fxCv) return;
    fxCv = el('canvas', { class: 'fx-layer', 'aria-hidden': 'true' });
    document.body.append(fxCv);
    fxG = fxCv.getContext('2d');
  }
  function fxLoop(now) {
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
    if (fxCv.width !== w || fxCv.height !== h) { fxCv.width = w; fxCv.height = h; }
    const dt = Math.min(0.05, (now - (fxLast || now)) / 1000);
    fxLast = now;
    fxG.setTransform(dpr, 0, 0, dpr, 0, 0);
    fxG.clearRect(0, 0, innerWidth, innerHeight);
    for (const q of fxParts) {
      q.age += dt;
      q.vy += q.g * dt; q.vx *= q.drag; q.vy *= q.drag;
      q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt;
      fxG.globalAlpha = Math.max(0, Math.min(1, (q.life - q.age) / 0.35));
      fxG.fillStyle = q.c;
      if (q.confetti) {
        fxG.save(); fxG.translate(q.x, q.y); fxG.rotate(q.rot);
        fxG.fillRect(-q.s / 2, -q.s / 4 * Math.abs(Math.cos(q.rot * 2)) - 1, q.s, q.s / 2 * Math.abs(Math.cos(q.rot * 2)) + 2);
        fxG.restore();
      } else fxG.fillRect(Math.round(q.x - q.s / 2), Math.round(q.y - q.s / 2), q.s, q.s);
    }
    fxG.globalAlpha = 1;
    fxParts = fxParts.filter((q) => q.age < q.life && q.y < innerHeight + 40);
    if (fxParts.length) fxRaf = requestAnimationFrame(fxLoop);
    else { fxRaf = 0; fxLast = 0; fxG.clearRect(0, 0, fxCv.width, fxCv.height); }
  }
  function fxStart() { fxEnsure(); if (!fxRaf) fxRaf = requestAnimationFrame(fxLoop); }

  /** Pixel burst at a screen point (CSS px) or at the center of an element. */
  function burst(at, o = {}) {
    let x, y;
    if (at instanceof Element) { const r = at.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
    else [x, y] = at;
    const n = o.n || 14, colors = o.colors || FX_COLORS;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = (o.speed || 220) * (0.35 + Math.random() * 0.8);
      fxParts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up || 0), g: o.grav ?? 500, drag: 0.98,
        life: (o.life || 0.7) * (0.6 + Math.random() * 0.6), age: 0, c: colors[Math.floor(Math.random() * colors.length)],
        s: o.size || 4, rot: 0, vr: 0 });
    }
    fxStart();
  }

  /** Confetti falling from the top of the screen. */
  function confetti(n = 140) {
    for (let i = 0; i < n; i++) {
      fxParts.push({ confetti: true, x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.5,
        vx: (Math.random() - 0.5) * 120, vy: 80 + Math.random() * 160, g: 60, drag: 0.995,
        life: 3.2 + Math.random(), age: 0, c: FX_COLORS[Math.floor(Math.random() * FX_COLORS.length)],
        s: 7 + Math.random() * 6, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12 });
    }
    buzz(40);
    sfx('win');
    fxStart();
  }

  function shakeEl(node) {
    node.classList.remove('shake'); void node.offsetWidth; node.classList.add('shake');
    setTimeout(() => node.classList.remove('shake'), 450);
  }

  function setStatus(text) { $('#status').textContent = text || ''; }

  function register(game) { games.push(game); }
  const pages = [];
  function registerPage(p) { pages.push({ ...p, page: true }); }

  // ---------- themes ----------
  const THEMES = {
    noite: { name: 'Noite', a: '#FF6B4A', c: '#211A38' },
    oceano: { name: 'Oceano', a: '#4fd1ff', c: '#0c1a24' },
    floresta: { name: 'Floresta', a: '#9be15d', c: '#111a14' },
    vinho: { name: 'Vinho', a: '#ff8fab', c: '#1c1016' },
    claro: { name: 'Claro', a: '#FF6B4A', c: '#FFF4E4' },
  };
  function applyTheme(t = store.get('theme', 'claro')) {
    if (!THEMES[t]) t = 'claro';
    document.documentElement.dataset.theme = t;
    document.querySelectorAll('meta[name=theme-color]').forEach((m) => { m.content = THEMES[t].c; });
    const light = t === 'claro';
    document.querySelector('meta[name=color-scheme]').content = light ? 'light' : 'dark';
    document.documentElement.style.colorScheme = light ? 'light' : 'dark';
  }

  function setChrome(home) {
    $('#back').hidden = home;
    $('#stats-btn').hidden = $('#set-btn').hidden = !home;
  }

  let homeCat = 'todos';
  function renderHome() {
    document.title = 'Passa Tempo';
    $('#title').innerHTML = 'Passa <span class="tempo">Tempo</span>';
    const brand = $('#brand-tico');
    brand.src = 'assets/brand/tico.svg'; brand.classList.remove('game-tile'); brand.style.background = ''; brand.hidden = false;
    setChrome(true);
    setStatus('');
    music(null);
    const view = $('#view');
    view.innerHTML = '';
    const cats = [['todos', 'Todos'], ['rapidinhos', 'Rapidinhos'], ['pensar', 'Pra pensar'],
      ['classicos', 'Clássicos'], ['dois', 'Pra dois']];
    const grid = el('div', { class: 'grid-games' });
    const drawGrid = () => {
      grid.innerHTML = '';
      games.filter((g) => homeCat === 'todos' || iconFor(g)[2].includes(homeCat)).forEach((g) => {
        const [icon, tile] = iconFor(g);
        const b = g.bestLabel ? g.bestLabel() : null;
        grid.append(el('button', { class: 'card', onclick: () => { location.hash = g.id; } },
          el('span', { class: 'tile', style: 'background:' + tile },
            el('img', { src: 'assets/icons/games/' + icon + '.svg', alt: '', width: 44, height: 44 })),
          el('span', { class: 'name' }, g.name),
          el('span', { class: 'desc' }, g.desc),
          b ? el('span', { class: 'best' },
            el('img', { src: 'assets/icons/ui/trofeu.svg', alt: '', width: 19, height: 19 }), b) : null));
      });
    };
    const chips = el('div', { class: 'cats' }, cats.map(([k, label]) =>
      el('button', { class: 'cat' + (homeCat === k ? ' sel' : ''), onclick: (e) => {
        homeCat = k;
        chips.querySelectorAll('.cat').forEach((x) => x.classList.toggle('sel', x === e.currentTarget));
        drawGrid(); sfx('select');
      } }, label)));
    drawGrid();
    view.append(
      el('h2', { class: 'home-title' }, 'Bora passar o tempo?'),
      el('p', { class: 'home-intro' }, 'Escolha um jogo. Tudo funciona sem internet e o progresso fica salvo no aparelho.'),
      chips, grid,
      el('p', { class: 'offline-note', id: 'offline-note' }, offlineText()));
  }

  let offlineReady = false;
  function offlineText() {
    if (!('serviceWorker' in navigator)) return 'Este navegador não suporta modo offline.';
    return offlineReady
      ? '✓ Pronto para jogar offline. Dica: adicione à tela inicial.'
      : 'Preparando modo offline…';
  }
  function refreshOfflineNote() {
    const n = $('#offline-note');
    if (n) { n.textContent = offlineText(); n.classList.toggle('ok', offlineReady); }
  }

  function openGame(game) {
    const view = $('#view');
    view.innerHTML = '';
    document.title = game.name + ' · Passa Tempo';
    $('#title').textContent = game.name;
    const brand = $('#brand-tico');
    if (game.page) { brand.src = 'assets/brand/tico.svg'; brand.classList.remove('game-tile'); brand.style.background = ''; brand.hidden = false; }
    else { const [icon, tile] = iconFor(game); brand.src = 'assets/icons/games/' + icon + '.svg';
      brand.classList.add('game-tile'); brand.style.background = tile; brand.hidden = false; }
    setChrome(false);
    setStatus('');
    window.scrollTo(0, 0);
    const cleanups = [];
    if (!game.page) {
      // play-time statistics: count only while the game is on screen
      store.set('stat:plays:' + game.id, store.get('stat:plays:' + game.id, 0) + 1);
      const id = setInterval(() => { if (!document.hidden) store.set('stat:time:' + game.id, store.get('stat:time:' + game.id, 0) + 5); }, 5000);
      cleanups.push(() => clearInterval(id));
    }
    music(game.music || null);
    const ctx = { el, store, record, burst, confetti, shakeEl, sfx, music, boardCanvas: (host, cols) => {
        const bc = boardCanvas(host, cols);
        const onResize = () => bc.draw();
        window.addEventListener('resize', onResize);
        cleanups.push(() => window.removeEventListener('resize', onResize));
        return bc;
      }, best, toast, buzz, fmtTime, shuffle, overlay, setStatus,
      onSwipe: (t, cb, m) => cleanups.push(onSwipe(t, cb, m)),
      onKey: (h) => cleanups.push(onKey(h)),
      onCleanup: (fn) => cleanups.push(fn),
      interval: (fn, ms) => { const id = setInterval(fn, ms); cleanups.push(() => clearInterval(id)); return id; },
    };
    game.mount(view, ctx);
    current = { game, cleanup: () => cleanups.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } }) };
  }

  function route() {
    if (current) { current.cleanup(); current = null; }
    fxParts = [];
    const id = location.hash.slice(1);
    const game = games.find((g) => g.id === id) || pages.find((g) => g.id === id);
    if (game) openGame(game); else renderHome();
  }

  function start() {
    applyTheme();
    $('#stats-btn').addEventListener('click', () => { location.hash = 'estatisticas'; });
    $('#set-btn').addEventListener('click', () => { location.hash = 'ajustes'; });
    $('#back').addEventListener('click', () => {
      if (history.length > 1 && location.hash) history.back(); else location.hash = '';
    });
    window.addEventListener('hashchange', route);
    route();

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => {
        offlineReady = true;
        refreshOfflineNote();
      }).catch((e) => console.warn('SW failed', e));
    }
  }

  window.PT = { register, registerPage, start, el, store, games, THEMES, applyTheme, fmtTime, toast, sfx, iconFor };
})();
