/* Saltos — pixel-art platformer. Levels are stitched from hand-made chunks with a fixed seed per level. */
PT.register({
  id: 'saltos',
  name: 'Saltos',
  emoji: '🦊',
  music: 'action',
  desc: 'Plataforma em pixel art: pule, pegue moedas, chegue à bandeira.',
  bestLabel() { const b = PT.store.get('plat-level', 1); return b > 1 ? 'fase ' + b : null; },

  mount(view, ctx) {
    const { el } = ctx;
    const TS = 8, ROWS = 14; // art pixels per tile, tiles per column

    // ---------- art ----------
    const PAL = {
      k: '#14121f', w: '#fff7e6', o: '#ff8a3d', O: '#c4571d', y: '#ffd54a', Y: '#d99a1e', r: '#e0414f', g: '#5bd16b', G: '#2f8a45',
      n: '#a8683a', N: '#6b3f22', s: '#c9c2e0', S: '#8a83a8', b: '#4ac7ff', p: '#c58bff', P: '#7b45c4', d: '#3b3460',
    };
    const SPR = {
      fox0: ['........', '.o...o..', '.oo.oo..', '.oooooo.', '.okoowo.', '..oooo.o', '.wOooOoO', '.O....O.'],
      fox1: ['........', '.o...o..', '.oo.oo..', '.oooooo.', '.okoowo.', '..oooo.o', '.wOooOoO', '..O..O..'],
      foxJ: ['.o...o..', '.oo.oo..', '.oooooo.', '.okoowo.', '..oooo.o', '.wOooOOO', 'O......O', '........'],
      grass: ['gggggggg', 'gGgggGgg', 'GnGnnGnG', 'nnnnnnnn', 'nnNnnnnn', 'nnnnnNnn', 'nNnnnnnn', 'nnnnnnnn'],
      dirt: ['nnnnnnnn', 'nnNnnnnn', 'nnnnnNnn', 'nnnnnnnn', 'nNnnnnnn', 'nnnnnnNn', 'nnnNnnnn', 'nnnnnnnn'],
      brick: ['SSSSSSSS', 'sssSssss', 'sssSssss', 'SSSSSSSS', 'sSssssSs', 'sSssssSs', 'SSSSSSSS', 'kkkkkkkk'],
      plank: ['nnnnnnnn', 'NnNNnNNN', '........', '........', '........', '........', '........', '........'],
      spike: ['........', '........', '...s....', '..sws.s.', '..sSs.w.', '.sSSssSs', '.SSSSSSS', 'SSSSSSSS'],
      coin0: ['........', '..yyyy..', '.yYwyYy.', '.yYwyYy.', '.yYyyYy.', '.yYyyYy.', '..yyyy..', '........'],
      coin1: ['........', '...yy...', '...wy...', '...wY...', '...yY...', '...yY...', '...yy...', '........'],
      spring: ['........', '........', '........', 'rrrrrrrr', '.s.s.s..', '..s.s.s.', '.s.s.s..', 'SSSSSSSS'],
      blob0: ['........', '..pppp..', '.pppppp.', '.pwkpwk.', 'pppppppp', 'pPppppPp', 'PPPPPPPP', '.P....P.'],
      blob1: ['........', '........', '..pppp..', '.pwkpwk.', 'pppppppp', 'pPppppPp', 'PPPPPPPP', 'P......P'],
      flag: ['.wrrrr..', '.wrrrrr.', '.wrrrr..', '.w......', '.w......', '.w......', '.w......', 'SSS.....'],
      gem: ['........', '...bb...', '..bwbb..', '.bwbbbb.', '.bbbbbb.', '..bbbb..', '...bb...', '........'],
      heart: ['........', '.rr.rr..', 'rwrrrrr.', 'rrrrrrr.', '.rrrrr..', '..rrr...', '...r....', '........'],
    };
    const IMG = {};
    for (const [k, rows] of Object.entries(SPR)) {
      const c = document.createElement('canvas'); c.width = c.height = 8;
      const g = c.getContext('2d');
      rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') { g.fillStyle = PAL[ch]; g.fillRect(x, y, 1, 1); } }));
      IMG[k] = c;
    }

    // ---------- level chunks: 14 rows, '#' ground, 'B' brick, '=' plank (one-way), '^' spikes,
    // 'o' coin, 'e' enemy, 's' spring, '*' gem. Difficulty tag controls when a chunk can appear.
    const CH = [
      { d: 0, m: ['..........', '..........', '..........', '..........', '..........', '..........', '..........', '..........', '..........', '....oo....', '..........', '..........', '##########', '##########'] },
      { d: 0, m: ['..........', '..........', '..........', '..........', '..........', '..........', '..........', '...ooo....', '..........', '...BBBB...', '..........', '..........', '##########', '##########'] },
      { d: 0, m: ['............', '............', '............', '............', '............', '............', '............', '............', '.....oo.....', '............', '............', '............', '####....####', '####....####'] },
      { d: 1, m: ['..........', '..........', '..........', '..........', '..........', '..........', '..........', '..........', '..........', '..........', '..........', '.....e....', '##########', '##########'] },
      { d: 1, m: ['............', '............', '............', '............', '............', '......o.....', '............', '.....===....', '............', '..===...===.', '............', '............', '############', '############'] },
      { d: 1, m: ['..........', '..........', '..........', '..........', '..........', '..........', '..........', '....ooo...', '..........', '..........', '.......##.', '.....#####', '###..#####', '###..#####'] },
      { d: 1, m: ['..........', '..........', '..........', '..........', '..........', '..........', '..........', '..........', '..........', '...o..o...', '..........', '..........', '###^^^^###', '##########'] },
      { d: 2, m: ['............', '............', '............', '............', '............', '............', '............', '....ooooo...', '............', '....=====...', '............', '............', '###......###', '###......###'] },
      { d: 2, m: ['..........', '..........', '..........', '..........', '..........', '..........', '..........', '....oo....', '..........', '...BBBB...', '..........', '......e...', '##########', '##########'] },
      { d: 2, m: ['............', '............', '............', '............', '...o........', '............', '............', '.........ooo', '........####', '........####', '........####', '...s....####', '######..####', '######..####'] },
      { d: 2, m: ['..............', '..............', '..............', '..............', '..............', '..............', '..............', '......*.......', '..............', '.....BBB......', '..............', '..e.......e...', '##############', '##############'] },
      { d: 3, m: ['..............', '..............', '..............', '..............', '..............', '..............', '..............', '...o.....o....', '..............', '..===...===...', '..............', '..............', '##..........##', '##..........##'] },
      { d: 3, m: ['............', '............', '............', '............', '............', '............', '............', '.....ooo....', '............', '....BBBB....', '............', '.......e....', '##^^####^^##', '############'] },
      { d: 3, m: ['..........', '..........', '..........', '..........', '..........', '..........', '......o...', '......B...', '...o......', '...B......', '..........', '......e...', '###^^^^###', '##########'] },
      { d: 4, m: ['..............', '..............', '..............', '.........ooo..', '..............', '.........===..', '......o.......', '.....===......', '..o...........', '.===..........', '..............', '..............', '##^^^^^^^^^^##', '##############'] },
      { d: 4, m: ['............', '............', '............', '............', '............', '......*.....', '............', '.....BB.....', '............', '..s.........', '.####.......', '.####.....e.', '.####....###', '.####....###'] },
    ];
    const START = ['....', '....', '....', '....', '....', '....', '....', '....', '....', '....', '....', '....', '####', '####'];
    const END = ['........', '........', '........', '........', '........', '........', '........', '........', '........', '........', '.....F..', '........', '########', '########'];

    function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    function buildLevel(n) {
      const rng = mulberry(n * 7919 + 13);
      const maxD = Math.min(4, Math.floor((n + 1) / 2));
      const count = 6 + Math.min(10, n);
      const cols = START.map((r) => [...r]);
      const add = (m) => m.forEach((row, y) => cols[y].push(...row));
      for (let i = 0; i < count; i++) {
        const pool = CH.filter((c) => c.d <= maxD && (i > 0 || c.d === 0));
        // favor the harder chunks as the level goes on
        const weights = pool.map((c) => 1 + c.d * (i / count) * 1.5);
        let r = rng() * weights.reduce((a, b) => a + b, 0), pick = pool[0];
        for (let k = 0; k < pool.length; k++) { if ((r -= weights[k]) < 0) { pick = pool[k]; break; } }
        add(pick.m);
        if (i === Math.floor(count / 2)) add(['..', '..', '..', '..', '..', '..', '..', '..', '..', '..', '..', 'C.', '##', '##']); // checkpoint
      }
      add(END);
      const w = cols[0].length;
      const tiles = new Uint8Array(w * ROWS), things = [];
      const T = { '#': 1, B: 2, '=': 3, '^': 4, s: 5 };
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < w; x++) {
        const ch = cols[y][x];
        if (T[ch]) tiles[y * w + x] = T[ch];
        else if (ch === 'o') things.push({ t: 'coin', x: x * TS + 4, y: y * TS + 4 });
        else if (ch === '*') things.push({ t: 'gem', x: x * TS + 4, y: y * TS + 4 });
        else if (ch === 'e') things.push({ t: 'blob', x: x * TS, y: y * TS, vx: -14, vy: 0, alive: true });
        else if (ch === 'F') things.push({ t: 'flag', x: x * TS, y: y * TS });
        else if (ch === 'C') things.push({ t: 'check', x: x * TS, y: y * TS, on: false });
      }
      return { w, tiles, things, coins: things.filter((t) => t.t === 'coin').length };
    }

    // ---------- DOM ----------
    const canvas = el('canvas', { class: 'pf-canvas' });
    const stage = el('div', { class: 'stage pf-stage' }, canvas);
    const hold = { l: false, r: false, j: false };
    const pad = (label, key, cls = '') => {
      const b = el('button', { class: 'pf-btn ' + cls, 'aria-label': key }, label);
      const on = (e) => { e.preventDefault(); hold[key] = true; if (key === 'j') jumpPressed = now(); b.classList.add('on'); };
      const off = (e) => { e && e.preventDefault(); hold[key] = false; b.classList.remove('on'); };
      b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
      return b;
    };
    view.append(stage,
      el('div', { class: 'pf-controls' },
        el('div', { class: 'pf-lr' }, pad('◀', 'l'), pad('▶', 'r')),
        pad('⤒', 'j', 'jump')));

    // ---------- state ----------
    let L, P, level = ctx.store.get('plat-cur', 1), coins = 0, gems = 0, lives = 3, deaths = 0, t0 = 0;
    let camX = 0, parts = [], shake = 0, jumpPressed = -1, lastGround = -1, state = 'play', flashT = 0, spawn = null;
    const now = () => performance.now() / 1000;

    function startLevel(n, keepLives) {
      level = n; ctx.store.set('plat-cur', n);
      L = buildLevel(n);
      coins = 0; gems = 0; if (!keepLives) lives = 3; deaths = 0; t0 = now();
      spawn = { x: 2 * TS, y: 10 * TS };
      respawn();
      state = 'play';
      stage.querySelector('.overlay')?.remove();
      ctx.setStatus(`Fase ${n}`);
    }
    function respawn() {
      P = { x: spawn.x, y: spawn.y, vx: 0, vy: 0, w: 6, h: 7, face: 1, ground: false, squash: 1, inv: 1.2, anim: 0 };
      camX = Math.max(0, P.x - 40);
    }

    const solidAt = (px, py) => {
      const tx = Math.floor(px / TS), ty = Math.floor(py / TS);
      if (tx < 0) return true;
      if (tx >= L.w || ty < 0) return false;
      if (ty >= ROWS) return false;
      const t = L.tiles[ty * L.w + tx];
      return t === 1 || t === 2;
    };
    const tileAt = (px, py) => {
      const tx = Math.floor(px / TS), ty = Math.floor(py / TS);
      if (tx < 0 || tx >= L.w || ty < 0 || ty >= ROWS) return 0;
      return L.tiles[ty * L.w + tx];
    };

    function burst(x, y, n, colors, o = {}) {
      for (let i = 0; i < n; i++) {
        const a = o.up ? -Math.PI / 2 + (Math.random() - 0.5) * 2 : Math.random() * Math.PI * 2;
        const sp = (o.speed || 40) * (0.3 + Math.random());
        parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: o.g ?? 120, life: (o.life || 0.5) * (0.5 + Math.random()), age: 0, c: colors[(Math.random() * colors.length) | 0], s: o.s || 1 });
      }
    }

    function hurt() {
      if (P.inv > 0 || state !== 'play') return;
      lives--; deaths++;
      ctx.sfx('hurt'); ctx.buzz(80); shake = 0.3;
      burst(P.x + 3, P.y + 3, 24, [PAL.o, PAL.w, PAL.O], { speed: 70, life: 0.7 });
      if (lives <= 0) {
        state = 'over';
        ctx.sfx('lose');
        setTimeout(() => ctx.overlay(stage, '💥 Fim das vidas', `Fase ${level}. Tente de novo!`, [['Recomeçar fase', () => startLevel(level), true]]), 500);
        return;
      }
      state = 'dead'; flashT = now();
      setTimeout(() => { if (state === 'dead') { respawn(); state = 'play'; } }, 700);
    }

    function win() {
      state = 'won';
      const secs = now() - t0;
      const stars = 1 + (coins >= L.coins ? 1 : 0) + (deaths === 0 ? 1 : 0);
      const key = 'plat-stars-' + level;
      if (stars > ctx.store.get(key, 0)) ctx.store.set(key, stars);
      ctx.record('plat-level', level + 1);
      ctx.sfx('win'); ctx.confetti(90);
      setTimeout(() => ctx.overlay(stage, `🏁 Fase ${level} completa!`,
        `${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)} · 🪙 ${coins}/${L.coins}${gems ? ' · 💎 ' + gems : ''} · ${ctx.fmtTime(secs)}`,
        [['Próxima fase', () => startLevel(level + 1, false), true], ['Repetir', () => startLevel(level)]]), 700);
    }

    // ---------- physics ----------
    const GRAV = 520, RUN = 70, ACC = 600, FRICT = 700, JUMP = 190, SPRING = 300;
    function update(dt) {
      if (state === 'play') {
        const dir = (hold.r ? 1 : 0) - (hold.l ? 1 : 0);
        if (dir) { P.vx += dir * ACC * dt * (P.ground ? 1 : 0.7); P.face = dir; }
        else if (P.ground) P.vx -= Math.sign(P.vx) * Math.min(Math.abs(P.vx), FRICT * dt);
        P.vx = Math.max(-RUN, Math.min(RUN, P.vx));
        // jump with coyote time and input buffering; releasing early cuts the jump
        const t = now();
        if (jumpPressed > 0 && t - jumpPressed < 0.12 && (P.ground || t - lastGround < 0.1)) {
          P.vy = -JUMP; P.ground = false; jumpPressed = -1; lastGround = -1; P.squash = 0.7;
          ctx.sfx('jump');
          burst(P.x + 3, P.y + 7, 6, ['#d8cfe8', '#a49fc0'], { speed: 25, g: 20, life: 0.35 });
        }
        if (!hold.j && P.vy < -60) P.vy += GRAV * 1.4 * dt;
        P.vy = Math.min(260, P.vy + GRAV * dt);

        // horizontal move and collide
        P.x += P.vx * dt;
        if (P.vx > 0 && (solidAt(P.x + P.w, P.y + 1) || solidAt(P.x + P.w, P.y + P.h - 1))) { P.x = Math.floor((P.x + P.w) / TS) * TS - P.w - 0.01; P.vx = 0; }
        if (P.vx < 0 && (solidAt(P.x, P.y + 1) || solidAt(P.x, P.y + P.h - 1))) { P.x = Math.floor(P.x / TS + 1) * TS + 0.01; P.vx = 0; }
        // vertical
        const wasGround = P.ground, prevBottom = P.y + P.h;
        P.y += P.vy * dt;
        P.ground = false;
        if (P.vy >= 0) {
          const by = P.y + P.h;
          const onePlank = (x) => tileAt(x, by) === 3 && prevBottom <= Math.floor(by / TS) * TS + 0.5;
          if (solidAt(P.x + 1, by) || solidAt(P.x + P.w - 1, by) || onePlank(P.x + 1) || onePlank(P.x + P.w - 1)) {
            P.y = Math.floor(by / TS) * TS - P.h; P.vy = 0; P.ground = true; lastGround = now();
            if (!wasGround) { P.squash = 1.3; burst(P.x + 3, P.y + 7, 4, ['#d8cfe8'], { speed: 20, g: 10, life: 0.25 }); }
          }
          const sp = tileAt(P.x + 3, P.y + P.h - 1);
          if (sp === 5) { P.vy = -SPRING; P.ground = false; P.squash = 0.6; ctx.sfx('jump'); ctx.sfx('pop'); }
        } else if (solidAt(P.x + 1, P.y) || solidAt(P.x + P.w - 1, P.y)) {
          P.y = Math.floor(P.y / TS + 1) * TS; P.vy = 0; ctx.sfx('place');
        }
        if (tileAt(P.x + 1, P.y + P.h - 2) === 4 || tileAt(P.x + P.w - 1, P.y + P.h - 2) === 4) hurt();
        if (P.y > ROWS * TS + 10) { P.inv = 0; hurt(); }
        P.squash += (1 - P.squash) * Math.min(1, dt * 12);
        P.inv = Math.max(0, P.inv - dt);
        if (Math.abs(P.vx) > 5 && P.ground) P.anim += dt * 10;
      }

      // things
      for (const th of L.things) {
        if (th.t === 'blob' && th.alive) {
          th.x += th.vx * dt;
          const ahead = th.vx > 0 ? th.x + 8 : th.x;
          if (solidAt(ahead, th.y + 4) || !solidAt(ahead, th.y + 9) && tileAt(ahead, th.y + 9) !== 3) th.vx = -th.vx;
          if (state === 'play' && P.x + P.w > th.x + 1 && P.x < th.x + 7 && P.y + P.h > th.y + 2 && P.y < th.y + 8) {
            if (P.vy > 20 && P.y + P.h - th.y < 6) {
              th.alive = false; P.vy = -JUMP * 0.8; shake = 0.15;
              ctx.sfx('hit'); ctx.buzz(20);
              burst(th.x + 4, th.y + 4, 16, [PAL.p, PAL.P, PAL.w], { speed: 60 });
            } else hurt();
          }
        } else if ((th.t === 'coin' || th.t === 'gem') && !th.got && state === 'play') {
          if (Math.abs(P.x + 3 - th.x) < 6 && Math.abs(P.y + 3 - th.y) < 7) {
            th.got = true;
            if (th.t === 'coin') { coins++; ctx.sfx('coin'); burst(th.x, th.y, 8, [PAL.y, PAL.w], { speed: 40, g: 0, life: 0.3 }); }
            else { gems++; ctx.sfx('magic'); burst(th.x, th.y, 20, [PAL.b, PAL.w], { speed: 60, g: 0, life: 0.6 }); }
          }
        } else if (th.t === 'check' && !th.on && P.x > th.x) {
          th.on = true; spawn = { x: th.x, y: th.y - 8 }; ctx.sfx('level'); ctx.toast('Ponto de controle! 🚩');
          burst(th.x + 4, th.y, 20, [PAL.g, PAL.y, PAL.w], { up: true, speed: 60 });
        } else if (th.t === 'flag' && state === 'play' && P.x + P.w > th.x + 1 && P.x < th.x + 4) win();
      }
      for (const q of parts) { q.age += dt; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; }
      parts = parts.filter((q) => q.age < q.life);
      shake = Math.max(0, shake - dt);
    }

    // ---------- render ----------
    const g = canvas.getContext('2d');
    let scale = 3, vw = 160, vh = ROWS * TS;
    function layout() {
      const dpr = window.devicePixelRatio || 1;
      const cssW = Math.min(stage.clientWidth || 360, 720);
      const availH = Math.max(220, window.innerHeight - stage.getBoundingClientRect().top - 150);
      scale = Math.max(1, Math.floor(Math.min(availH * dpr / vh, (cssW * dpr) / 120)));
      vw = Math.floor((cssW * dpr) / scale);
      canvas.width = vw * scale; canvas.height = vh * scale;
      canvas.style.width = canvas.width / dpr + 'px'; canvas.style.height = canvas.height / dpr + 'px';
    }
    // pre-rendered parallax layers
    function layer(h, color, rough, seed) {
      const c = document.createElement('canvas'); c.width = 256; c.height = vh;
      const lg = c.getContext('2d'); const r = mulberry(seed);
      lg.fillStyle = color; lg.beginPath(); lg.moveTo(0, vh);
      let y = vh - h;
      for (let x = 0; x <= 256; x += 4) { y += (r() - 0.5) * rough; y = Math.max(vh - h - 20, Math.min(vh - h + 20, y)); if (x > 240) y += ((vh - h) - y) * 0.3; lg.lineTo(x, y); }
      lg.lineTo(256, vh); lg.closePath(); lg.fill();
      return c;
    }
    const far = layer(62, '#3b3460', 10, 3), mid = layer(44, '#2a2547', 14, 9);
    function sky() {
      const gr = g.createLinearGradient(0, 0, 0, vh);
      const hue = (level * 37) % 360;
      gr.addColorStop(0, `hsl(${(hue + 250) % 360},45%,18%)`); gr.addColorStop(0.7, `hsl(${(hue + 300) % 360},45%,32%)`); gr.addColorStop(1, `hsl(${(hue + 330) % 360},55%,45%)`);
      return gr;
    }
    let skyGrad = null, skyLevel = -1;
    function draw(t) {
      if (skyLevel !== level) { skyGrad = sky(); skyLevel = level; }
      g.setTransform(scale, 0, 0, scale, 0, 0);
      g.imageSmoothingEnabled = false;
      g.fillStyle = skyGrad; g.fillRect(0, 0, vw, vh);
      // stars + moon
      g.fillStyle = 'rgba(255,255,255,.7)';
      for (let i = 0; i < 30; i++) { const sx = ((i * 97 - camX * 0.05) % vw + vw) % vw, sy = (i * 53) % 60; if ((t * 2 + i) % 7 > 0.6) g.fillRect(Math.floor(sx), sy, 1, 1); }
      g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(vw - 30, 22, 9, 0, 7); g.fill();
      for (const [img, f] of [[far, 0.2], [mid, 0.45]]) { const ox = -((camX * f) % 256); for (let x = ox; x < vw; x += 256) g.drawImage(img, Math.floor(x), 0); }
      const sx = shake > 0 ? Math.round((Math.random() - 0.5) * shake * 10) : 0, sy = shake > 0 ? Math.round((Math.random() - 0.5) * shake * 10) : 0;
      g.translate(-Math.round(camX) + sx, sy);
      const x0 = Math.floor(camX / TS) - 1, x1 = x0 + Math.ceil(vw / TS) + 2;
      for (let y = 0; y < ROWS; y++) for (let x = Math.max(0, x0); x < Math.min(L.w, x1); x++) {
        const tt = L.tiles[y * L.w + x];
        if (!tt) continue;
        const img = tt === 1 ? (y > 0 && L.tiles[(y - 1) * L.w + x] === 1 ? IMG.dirt : IMG.grass) : tt === 2 ? IMG.brick : tt === 3 ? IMG.plank : tt === 4 ? IMG.spike : IMG.spring;
        g.drawImage(img, x * TS, y * TS);
      }
      const frame = Math.floor(t * 6) % 2;
      for (const th of L.things) {
        if (th.x < camX - 16 || th.x > camX + vw + 16) continue;
        if (th.t === 'coin' && !th.got) g.drawImage(IMG['coin' + frame], th.x - 4, th.y - 4 + Math.round(Math.sin(t * 4 + th.x) * 1));
        else if (th.t === 'gem' && !th.got) { g.globalAlpha = 0.35 + 0.2 * Math.sin(t * 5); g.fillStyle = PAL.b; g.beginPath(); g.arc(th.x, th.y, 6, 0, 7); g.fill(); g.globalAlpha = 1; g.drawImage(IMG.gem, th.x - 4, th.y - 4 + Math.round(Math.sin(t * 3) * 1.5)); }
        else if (th.t === 'blob' && th.alive) g.drawImage(IMG['blob' + frame], Math.round(th.x), Math.round(th.y));
        else if (th.t === 'flag') { g.drawImage(IMG.flag, th.x, th.y); g.fillStyle = '#fff7e6'; g.fillRect(th.x + 1, th.y + 8, 1, 8); }
        else if (th.t === 'check') { g.fillStyle = '#c9c2e0'; g.fillRect(th.x + 1, th.y - 4, 1, 12); g.fillStyle = th.on ? PAL.g : '#8a83a8'; g.fillRect(th.x + 2, th.y - 4, 4, 3); }
      }
      if (state !== 'dead' && state !== 'over' && (P.inv <= 0 || Math.floor(t * 15) % 2)) {
        const img = !P.ground ? IMG.foxJ : Math.floor(P.anim) % 2 ? IMG.fox1 : IMG.fox0;
        const w = 8 / P.squash * 0.5 + 4, h = 8 * P.squash * 0.5 + 4;
        g.save();
        g.translate(Math.round(P.x + 3), Math.round(P.y + 7));
        g.scale(P.face, 1);
        g.drawImage(img, -w / 2 - 1, -h, w, h);
        g.restore();
        if (P.ground) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(Math.round(P.x), Math.round(P.y + 7), 6, 1); }
      }
      for (const q of parts) { g.globalAlpha = Math.max(0, 1 - q.age / q.life); g.fillStyle = q.c; g.fillRect(Math.round(q.x), Math.round(q.y), q.s, q.s); }
      g.globalAlpha = 1;
      // HUD
      g.setTransform(scale, 0, 0, scale, 0, 0);
      for (let i = 0; i < 3; i++) { g.globalAlpha = i < lives ? 1 : 0.25; g.drawImage(IMG.heart, 3 + i * 9, 3); }
      g.globalAlpha = 1;
      g.drawImage(IMG.coin0, 34, 3);
      g.font = '8px monospace'; g.fillStyle = '#fff'; g.textBaseline = 'top';
      g.fillText(`${coins}/${L.coins}`, 43, 4);
      if (gems) { g.drawImage(IMG.gem, 76, 3); g.fillText(gems, 85, 4); }
      g.textAlign = 'right'; g.fillText('FASE ' + level, vw - 3, 4); g.textAlign = 'left';
      if (state === 'dead') { g.fillStyle = `rgba(224,65,79,${Math.max(0, 0.4 - (now() - flashT))})`; g.fillRect(0, 0, vw, vh); }
    }

    // ---------- loop ----------
    let raf = 0, last = 0, paused = false;
    function frame(ts) {
      raf = requestAnimationFrame(frame);
      if (document.hidden || paused) { last = 0; return; }
      const t = ts / 1000, dt = Math.min(1 / 30, last ? t - last : 0);
      last = t;
      // fixed sub-steps keep collisions solid at low frame rates
      const steps = Math.ceil(dt / (1 / 120));
      for (let i = 0; i < steps; i++) update(dt / steps);
      const target = P.x - vw * 0.4 + P.face * 10;
      camX += (Math.max(0, Math.min(L.w * TS - vw, target)) - camX) * Math.min(1, dt * 6);
      draw(t);
    }

    ctx.onKey((e) => {
      const down = e.type === 'keydown';
      if (['ArrowLeft', 'a'].includes(e.key)) hold.l = down;
      if (['ArrowRight', 'd'].includes(e.key)) hold.r = down;
      if ([' ', 'ArrowUp', 'w', 'z'].includes(e.key)) { e.preventDefault(); if (down && !hold.j) jumpPressed = now(); hold.j = down; }
    });
    const keyup = (e) => {
      if (['ArrowLeft', 'a'].includes(e.key)) hold.l = false;
      if (['ArrowRight', 'd'].includes(e.key)) hold.r = false;
      if ([' ', 'ArrowUp', 'w', 'z'].includes(e.key)) hold.j = false;
    };
    window.addEventListener('keyup', keyup);
    const onResize = () => layout();
    window.addEventListener('resize', onResize);
    ctx.onCleanup(() => { cancelAnimationFrame(raf); window.removeEventListener('keyup', keyup); window.removeEventListener('resize', onResize); });

    window.__ptTest && (window.__ptTest.plat = { buildLevel, get P() { return P; }, get L() { return L; }, get state() { return state; }, hold, jump: () => { jumpPressed = now(); }, startLevel, win });

    startLevel(level);
    requestAnimationFrame(() => { layout(); raf = requestAnimationFrame(frame); });
  },
});
