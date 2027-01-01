/* Masmorra: turn-based pixel-art roguelike. 10 generated floors, permadeath, boss on the last floor. */
PT.register({
  id: 'masmorra',
  name: 'Masmorra',
  emoji: '🗡️',
  music: 'dungeon',
  desc: 'Roguelike em pixel art: desça 10 andares e derrote o chefe.',
  bestLabel() {
    const d = PT.store.get('best:rogue-depth'), w = PT.store.get('rogue-wins', 0);
    if (d == null) return null;
    return (w ? w + ' vitória(s) · ' : '') + 'Andar ' + d;
  },
  mount(view, ctx) {
    const { el } = ctx;

    // ======================= pixel art =======================
    const PAL = {
      k: '#14121f', w: '#f1eefb', g: '#a49fc0', d: '#5d5875', r: '#e0414f', R: '#8e1525', o: '#ff9f3a',
      y: '#ffd54a', G: '#5bd16b', D: '#2a7a3a', b: '#4a9cff', B: '#2a4fa0', p: '#b06ad4', P: '#5b3a80',
      n: '#b07a4a', N: '#6b4426', s: '#f2c79a', c: '#5ee0c1', l: '#3b3460', L: '#2a2640', m: '#4d4478', M: '#352e58',
    };
    const SPR = {
      floor0: ['LLLLLLLL', 'LLLLLlLL', 'LLLLLLLL', 'LlLLLLLL', 'LLLLLLLL', 'LLLLLLlL', 'LLLLLLLL', 'LLLlLLLL'],
      floor1: ['LLLLLLLL', 'LLLLLLLL', 'LLlLLLLL', 'LLLLLLLL', 'LLLLLlLL', 'LLLLLLLL', 'LlLLLLLL', 'LLLLLLLL'],
      wall: ['mmmMmmmm', 'mmmMmmmm', 'MMMMMMMM', 'mMmmmmMm', 'mMmmmmMm', 'MMMMMMMM', 'mmmMmmmm', 'kkkkkkkk'],
      stairs: ['kkkkkkkk', 'kggggggk', 'kkkkkkkk', 'kkddddkk', 'kkkkkkkk', 'kkkkllkk', 'kkkkkkkk', 'kkkkkkkk'],
      hero: ['..gggg..', '.gwwwwg.', '.gkwkwg.', '..ssss.w', '.bbbbb.w', 's.byb.sg', '..bbbb..', '..N..N..'],
      rat: ['........', '........', '.....gg.', '..gggkgg', '.gggggg.', 'g.gggg..', '..s..s..', '........'],
      bat: ['........', 'p......p', 'pp.pp.pp', 'pppkkppp', '.pprrpp.', '..p..p..', '........', '........'],
      slime: ['........', '........', '...GG...', '..GwGG..', '.GkGGkG.', '.GGGGGG.', 'DDDDDDDD', '........'],
      skel: ['..www...', '.wkwkw..', '.wwwww..', '..w.w...', '.wwwwwg.', 'w.www.g.', '..w.w...', '.ww.ww..'],
      goblin: ['........', '.G.GG.G.', '..GkGk..', '..GGGG..', '.nnnnn.N', 'G.nnn.NN', '..n.n..N', '.NN.NN..'],
      orc: ['.DDDDD..', '.DkDkD..', '.DDDDD..', '.wDDDw..', 'RRRRRRRg', 'D.RRR.Dg', '.RR.RR.g', '.NN.NN..'],
      ghost: ['..wwww..', '.wwwwww.', '.wkwwkw.', '.wwwwww.', '.wwkkww.', '.wwwwww.', '.wwwwww.', '.w.ww.w.'],
      mage: ['...p....', '..ppp...', '.ppppp.y', '..sks..o', '.PPPPP.n', 'P.PPP..n', '.PPPPP.n', '.PP.PP..'],
      golem: ['.dddddd.', '.dkddkd.', '.dddddd.', 'dddddddd', 'gdddddgd', 'gdddddgd', '.ddddd..', '.dd..dd.'],
      boss: ['R..RR..R', 'RRRRRRRR', '.RyRRyR.', '.RRRRRR.', 'RRkkkkRR', 'R.RRRR.R', '.RR..RR.', 'RR....RR'],
      potR: ['........', '...kk...', '...gg...', '..wrrw..', '.rrrrrr.', '.rRrrrr.', '..rrrr..', '........'],
      potB: ['........', '...kk...', '...gg...', '..wbbw..', '.bbbbbb.', '.bBbbbb.', '..bbbb..', '........'],
      potP: ['........', '...kk...', '...gg...', '..wppw..', '.pppppp.', '.pPpppp.', '..pppp..', '........'],
      scroll: ['........', '.nwwwwn.', '.nwddwn.', '..wwww..', '..wddw..', '.nwwwwn.', '.nwwwwn.', '........'],
      scrollB: ['........', '.nwwwwn.', '.nwbbwn.', '..wwww..', '..wbbw..', '.nwwwwn.', '.nwwwwn.', '........'],
      bomb: ['.....yo.', '....n...', '...kkk..', '..kkkkk.', '..kwkkk.', '..kkkkk.', '...kkk..', '........'],
      gold: ['........', '........', '...yy...', '..yooy..', '.yyyyyy.', '.yoyyoy.', '..yyyy..', '........'],
      dagger: ['......w.', '.....wg.', '....wg..', '...wg...', '..wg....', '.Nn.....', 'NN......', '........'],
      sword: ['.......w', '......wg', '.....wg.', '....wg..', '.y.wg...', '..yg....', '.Ny.....', 'N.y.....'],
      axe: ['....ggg.', '...gwwgg', '...gwng.', '....nn..', '...n....', '..n.....', '.n......', 'n.......'],
      great: ['......ww', '.....wgw', '....wgw.', '...wgw..', 'y.wgw...', '.ygw....', '.Nyy....', 'N..y....'],
      leather: ['........', '.n....n.', '.nnnnnn.', '.nNnnNn.', '.nnnnnn.', '.nnnnnn.', '.nNnnNn.', '........'],
      mail: ['........', '.g....g.', '.gggggg.', '.gdgdgd.', '.gggggg.', '.gdgdgd.', '.gggggg.', '........'],
      scale: ['........', '.c....c.', '.cccccc.', '.cbcbcb.', '.cccccc.', '.cbcbcb.', '.cccccc.', '........'],
      plate: ['........', '.w....w.', '.wwwwww.', '.wgwwgw.', '.wwggww.', '.wwwwww.', '.wgwwgw.', '........'],
      arrow: ['........', '........', '........', 'g.....n.', '.wwwwwww', 'g.....n.', '........', '........'],
      bolt: ['........', '..pp....', '.pwwp...', '.pwwwp..', '..pwwp..', '...pp...', '........', '........'],
      // environment extras (recolored per zone below)
      wallTop: ['MMMMMMMM', 'MmMMMMmM', 'MMMMMMMM', 'MMMmMMMM', 'MMMMMMMM', 'MmMMMMMM', 'MMMMMmMM', 'MMMMMMMM'],
      wallMoss: ['mmmMmGmm', 'mGmMGDGm', 'MMMMMGMM', 'mMmmmmMm', 'mMGmmmMm', 'MGDGMMMM', 'mmGMmmmm', 'kkkkkkkk'],
      // floor decorations, drawn over the floor with transparency
      crack: ['........', '...k....', '....k...', '....kk..', '.....k..', '......k.', '........', '........'],
      pebbles: ['........', '......g.', '.d......', '........', '...dg...', '........', '.g....d.', '........'],
      bones: ['........', '.w....w.', '..wwww..', '.w....w.', '........', '..ww....', '.w..w...', '........'],
      skull: ['........', '........', '..www...', '.wkwkw..', '.wwwww..', '..w.w...', '........', '........'],
      moss: ['........', '..G.....', '.GDG....', '..G..D..', '.....DG.', '....GDG.', '........', '........'],
      puddle: ['........', '........', '..bbbb..', '.bBbbwb.', '.bbBbbb.', '..bbbb..', '........', '........'],
      merchant: ['..nnnn..', '.nnnnnn.', '..sksk..', '..ssss..', '.yNNNNy.', 'y.NyyN.o', '..NNNN.o', '..N..N..'],
      torch0: ['........', '...y....', '..yoy...', '..ooo...', '...n....', '...n....', '..NNN...', '........'],
      torch1: ['........', '....y...', '..oyy...', '..ooo...', '...n....', '...n....', '..NNN...', '........'],
    };
    // Each depth band has its own stone colors (the "color grading" of the dungeon).
    const ZONES = [
      { name: 'Cripta', L: '#1f2a3d', l: '#2c3b54', m: '#4a5f82', M: '#33445f', tint: 'rgba(70,120,220,.07)' },
      { name: 'Caverna', L: '#1d2b23', l: '#2b4032', m: '#4c6e50', M: '#34503b', tint: 'rgba(60,200,120,.06)' },
      { name: 'Catacumbas', L: '#2b2130', l: '#3f3045', m: '#6a4e66', M: '#48354a', tint: 'rgba(170,90,200,.07)' },
      { name: 'Covil', L: '#2b1317', l: '#421d24', m: '#7a2e36', M: '#521f29', tint: 'rgba(240,60,40,.09)' },
    ];
    const zoneOf = (depth) => ZONES[depth >= 10 ? 3 : depth >= 7 ? 2 : depth >= 4 ? 1 : 0];
    const ENV = ['floor0', 'floor1', 'wall', 'wallTop', 'wallMoss', 'stairs'];
    function paint(rows, pal) {
      const c = document.createElement('canvas');
      c.width = c.height = 8;
      const g = c.getContext('2d');
      rows.forEach((row, y) => [...row].forEach((ch, x) => {
        if (ch !== '.') { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); }
      }));
      return c;
    }
    const IMG = {}, WHITE = {}, COLORS = {};
    for (const [k, rows] of Object.entries(SPR)) {
      IMG[k] = paint(rows, PAL);
      // white silhouette, flashed when a creature gets hit
      const w = document.createElement('canvas');
      w.width = w.height = 8;
      const wg = w.getContext('2d');
      wg.drawImage(IMG[k], 0, 0);
      wg.globalCompositeOperation = 'source-in';
      wg.fillStyle = '#fff'; wg.fillRect(0, 0, 8, 8);
      WHITE[k] = w;
      // the sprite's own colors, used for its death particles
      COLORS[k] = [...new Set(rows.join('').replace(/[.k]/g, ''))].map((ch) => PAL[ch]);
    }
    const CLASSES = {
      warrior: { name: 'Guerreiro', icon: '⚔️', hp: 25, atk: 3, def: 0, tint: { b: '#c33d4a', B: '#7a1f2a' }, skill: 'Giro', cd: 9,
        desc: 'Muita vida. Especial: Giro acerta todos os inimigos ao redor.' },
      archer: { name: 'Arqueira', icon: '🏹', hp: 17, atk: 3, def: 0, tint: { b: '#2f9a4a', g: '#8a6a3a' }, skill: 'Flecha', cd: 6, crit: 0.15,
        desc: 'Críticos frequentes. Especial: flecha certeira no inimigo visível mais próximo.' },
      mage: { name: 'Mago', icon: '🔮', hp: 16, atk: 2, def: 0, tint: { b: '#7b45c4', g: '#5b3a80', y: '#5ee0c1' }, skill: 'Bola de fogo', cd: 8, regen: 9,
        desc: 'Frágil, mas se cura rápido. Especial: bola de fogo que explode nos vizinhos.' },
    };
    for (const [k, c] of Object.entries(CLASSES)) IMG['hero_' + k] = paint(SPR.hero, { ...PAL, ...c.tint });
    const heroImg = () => IMG['hero_' + (G && G.cls)] || IMG.hero;

    const ZIMG = ZONES.map((z) => Object.fromEntries(ENV.map((k) => [k, paint(SPR[k], { ...PAL, L: z.L, l: z.l, m: z.m, M: z.M })])));

    // ======================= data =======================
    const MON = {
      rat: { name: 'Rato', spr: 'rat', hp: 4, atk: 2, def: 0, xp: 2, d: [1, 3] },
      bat: { name: 'Morcego', spr: 'bat', hp: 3, atk: 2, def: 0, xp: 2, d: [1, 4], erratic: true },
      slime: { name: 'Gosma', spr: 'slime', hp: 9, atk: 3, def: 1, xp: 3, d: [2, 5], slow: true },
      skel: { name: 'Esqueleto', spr: 'skel', hp: 11, atk: 4, def: 1, xp: 5, d: [3, 7] },
      goblin: { name: 'Goblin arqueiro', spr: 'goblin', hp: 8, atk: 3, def: 0, xp: 6, d: [3, 8], ranged: 'arrow' },
      orc: { name: 'Orc', spr: 'orc', hp: 20, atk: 7, def: 2, xp: 10, d: [5, 10] },
      ghost: { name: 'Fantasma', spr: 'ghost', hp: 14, atk: 7, def: 1, xp: 9, d: [6, 10], dodge: 0.35 },
      mage: { name: 'Mago sombrio', spr: 'mage', hp: 15, atk: 8, def: 1, xp: 12, d: [7, 10], ranged: 'bolt' },
      golem: { name: 'Golem', spr: 'golem', hp: 42, atk: 11, def: 4, xp: 20, d: [8, 10], slow: true },
      boss: { name: 'Rei Carmesim', spr: 'boss', hp: 150, atk: 14, def: 5, xp: 100, d: [99, 99], ranged: 'bolt', boss: true },
    };
    const ITEM = {
      heal: { name: 'Poção de cura', spr: 'potR', use: true, w: 24 },
      str: { name: 'Poção de força', spr: 'potB', use: true, w: 6 },
      life: { name: 'Elixir da vida', spr: 'potP', use: true, w: 6 },
      map: { name: 'Pergaminho do mapa', spr: 'scroll', use: true, w: 8 },
      tele: { name: 'Pergaminho de teleporte', spr: 'scrollB', use: true, w: 8 },
      bomb: { name: 'Bomba', spr: 'bomb', use: true, w: 10 },
      gold: { name: 'Ouro', spr: 'gold', w: 25 },
      dagger: { name: 'Adaga', spr: 'dagger', slot: 'weapon', bonus: 2, tier: 1 },
      sword: { name: 'Espada', spr: 'sword', slot: 'weapon', bonus: 4, tier: 3 },
      axe: { name: 'Machado', spr: 'axe', slot: 'weapon', bonus: 6, tier: 5 },
      great: { name: 'Montante', spr: 'great', slot: 'weapon', bonus: 9, tier: 7 },
      leather: { name: 'Armadura de couro', spr: 'leather', slot: 'armor', bonus: 1, tier: 1 },
      mail: { name: 'Cota de malha', spr: 'mail', slot: 'armor', bonus: 2, tier: 3 },
      scale: { name: 'Armadura de escamas', spr: 'scale', slot: 'armor', bonus: 3, tier: 5 },
      plate: { name: 'Armadura de placas', spr: 'plate', slot: 'armor', bonus: 5, tier: 7 },
    };
    const MAXD = 10, W = 36, H = 28, VIEW_C = 11, VIEW_R = 13, FOV = 7, BAG = 12;
    // Map generation can run on a seeded generator so the daily dungeon is the same for everyone.
    let rand = Math.random;
    const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
    const rnd = (n) => Math.floor(rand() * n);
    const rint = (a, b) => a + rnd(b - a + 1);
    const pick = (arr) => arr[rnd(arr.length)];
    const idx = (x, y) => y * W + x;
    const DIR4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];

    // ======================= state =======================
    let G = null;      // the whole run, saved after every turn
    let vis = new Set(); // tiles visible this turn (not saved, recomputed)
    let walking = null, fx = [];

    function weighted(entries) {
      const total = entries.reduce((a, [, w]) => a + w, 0);
      let r = rand() * total;
      for (const [k, w] of entries) { if ((r -= w) < 0) return k; }
      return entries[0][0];
    }

    function newRun(cls = 'warrior', daily = false) {
      const C = CLASSES[cls] || CLASSES.warrior;
      G = {
        depth: 1, turn: 0, kills: 0, over: null, log: [], cls, daily: daily ? today() : 0,
        healsUsed: 0, floorHurt: false,
        p: { x: 0, y: 0, hp: C.hp, maxHp: C.hp, atk: C.atk, def: C.def, lvl: 1, xp: 0, gold: 0, weapon: null, armor: null, inv: [], cd: 0 },
      };
      buildFloor();
      say(`${C.icon} ${C.name} entra na masmorra${daily ? ' do dia' : ''}. Desça até o andar ${MAXD}.`, 'info');
    }

    // ---------- map generation: rooms + corridors ----------
    function buildFloor() {
      if (G.daily) rand = mulberry(G.daily * 31 + G.depth * 7919);
      try { buildFloorInner(); } finally { rand = Math.random; }
    }
    function buildFloorInner() {
      const map = new Array(W * H).fill(0);
      const rooms = [];
      for (let tries = 0; tries < 200 && rooms.length < 11; tries++) {
        const w = rint(4, 9), h = rint(4, 7);
        const x = rint(1, W - w - 2), y = rint(1, H - h - 2);
        if (rooms.some((r) => x <= r.x + r.w + 1 && x + w + 1 >= r.x && y <= r.y + r.h + 1 && y + h + 1 >= r.y)) continue;
        rooms.push({ x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1) });
      }
      rooms.forEach((r) => { for (let yy = r.y; yy < r.y + r.h; yy++) for (let xx = r.x; xx < r.x + r.w; xx++) map[idx(xx, yy)] = 1; });
      const dig = (a, b) => {
        let { cx: x, cy: y } = a;
        const horizFirst = rand() < 0.5;
        const stepX = () => { while (x !== b.cx) { map[idx(x, y)] = 1; x += Math.sign(b.cx - x); } };
        const stepY = () => { while (y !== b.cy) { map[idx(x, y)] = 1; y += Math.sign(b.cy - y); } };
        if (horizFirst) { stepX(); stepY(); } else { stepY(); stepX(); }
        map[idx(x, y)] = 1;
      };
      const sorted = rooms.slice().sort((a, b) => a.cx - b.cx);
      for (let i = 1; i < sorted.length; i++) dig(sorted[i - 1], sorted[i]);
      for (let i = 0; i < 2; i++) dig(pick(rooms), pick(rooms)); // a few loops

      const start = sorted[0];
      G.map = map;
      G.seen = new Array(W * H).fill(0);
      G.mons = []; G.items = [];
      G.p.x = start.cx; G.p.y = start.cy;

      // farthest room (by walking distance) gets the stairs, or the boss on the last floor
      const dist = bfs(start.cx, start.cy, () => true);
      const far = rooms.slice().sort((a, b) => (dist[idx(b.cx, b.cy)] ?? -1) - (dist[idx(a.cx, a.cy)] ?? -1))[0];
      if (G.depth < MAXD) map[idx(far.cx, far.cy)] = 2;
      else spawnMon('boss', far.cx, far.cy, true);

      const free = () => {
        for (let t = 0; t < 400; t++) {
          const r = pick(rooms);
          const x = rint(r.x, r.x + r.w - 1), y = rint(r.y, r.y + r.h - 1);
          if (map[idx(x, y)] !== 1 || (x === G.p.x && y === G.p.y) || monAt(x, y) || G.items.some((i) => i.x === x && i.y === y)) continue;
          if (r === start && G.depth > 0 && Math.abs(x - start.cx) + Math.abs(y - start.cy) < 4) continue;
          return [x, y];
        }
        return null;
      };
      // monsters
      const kinds = Object.keys(MON).filter((k) => G.depth >= MON[k].d[0] && G.depth <= MON[k].d[1]);
      const nMon = 5 + Math.round(G.depth * 1.6);
      for (let i = 0; i < nMon; i++) {
        const spot = free();
        if (!spot) break;
        // prefer the stronger monsters of the floor a bit as depth grows
        const k = weighted(kinds.map((kk) => [kk, 1 + Math.max(0, G.depth - MON[kk].d[0]) * 0.3]));
        spawnMon(k, spot[0], spot[1], rand() < 0.25);
      }
      // items
      const nItems = rint(4, 6);
      for (let i = 0; i < nItems; i++) { const s = free(); if (s) dropItem(randomItem(), s[0], s[1]); }
      for (let i = 0; i < 3; i++) { const s = free(); if (s) G.items.push({ x: s[0], y: s[1], id: 'gold', n: rint(3, 8) * G.depth }); }
      if (G.depth % 2 === 1) { const s = free(); if (s) dropItem(gearFor(G.depth), s[0], s[1]); }
      computeFov();
    }

    function gearFor(depth) {
      const slot = rand() < 0.5 ? 'weapon' : 'armor';
      const opts = Object.keys(ITEM).filter((k) => ITEM[k].slot === slot && ITEM[k].tier <= depth + 1);
      return opts[opts.length - 1 - (rand() < 0.35 && opts.length > 1 ? 1 : 0)];
    }
    function randomItem() {
      if (rand() < 0.12) return gearFor(G.depth);
      return weighted(Object.keys(ITEM).filter((k) => ITEM[k].use).map((k) => [k, ITEM[k].w]));
    }
    function dropItem(id, x, y) {
      if (id === 'gold') G.items.push({ x, y, id, n: rint(3, 8) * G.depth });
      else G.items.push({ x, y, id });
    }
    function spawnMon(k, x, y, awake) {
      const d = MON[k];
      // monsters scale gently past their first floor
      const extra = Math.max(0, G.depth - d.d[0]);
      G.mons.push({ k, x, y, hp: d.hp + extra * 3, maxHp: d.hp + extra * 3, atk: d.atk + Math.floor(extra * 0.75), awake: !!awake, t: 0 });
    }

    const monAt = (x, y) => G.mons.find((m) => m.x === x && m.y === y);
    const walkable = (x, y) => x >= 0 && y >= 0 && x < W && y < H && G.map[idx(x, y)] > 0;

    function bfs(sx, sy, ok, maxD = 60) {
      const dist = new Array(W * H).fill(undefined);
      const q = [[sx, sy]];
      dist[idx(sx, sy)] = 0;
      for (let h = 0; h < q.length; h++) {
        const [x, y] = q[h];
        const d = dist[idx(x, y)];
        if (d >= maxD) continue;
        for (const [dx, dy] of DIR4) {
          const nx = x + dx, ny = y + dy;
          if (!walkable(nx, ny) || dist[idx(nx, ny)] !== undefined || !ok(nx, ny)) continue;
          dist[idx(nx, ny)] = d + 1;
          q.push([nx, ny]);
        }
      }
      return dist;
    }

    // ---------- field of view (ray casting) ----------
    function lineClear(x0, y0, x1, y1) {
      let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx + dy;
      let x = x0, y = y0;
      while (true) {
        if (x === x1 && y === y1) return true;
        if (!(x === x0 && y === y0) && G.map[idx(x, y)] === 0) return false;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x += sx; }
        if (e2 <= dx) { err += dx; y += sy; }
      }
    }
    function computeFov() {
      vis = new Set();
      const { x: px, y: py } = G.p;
      for (let y = Math.max(0, py - FOV); y <= Math.min(H - 1, py + FOV); y++) {
        for (let x = Math.max(0, px - FOV); x <= Math.min(W - 1, px + FOV); x++) {
          if ((x - px) ** 2 + (y - py) ** 2 > FOV * FOV + 1) continue;
          if (lineClear(px, py, x, y)) { vis.add(idx(x, y)); G.seen[idx(x, y)] = 1; }
        }
      }
    }

    // ======================= turns =======================
    const atkOf = () => G.p.atk + (G.p.weapon ? ITEM[G.p.weapon].bonus : 0);
    const defOf = () => G.p.def + (G.p.armor ? ITEM[G.p.armor].bonus : 0);
    const nextXp = () => G.p.lvl * 12 + (G.p.lvl - 1) * G.p.lvl * 2;

    function say(text, kind = '') { G.log.push([text, kind]); if (G.log.length > 30) G.log.shift(); }

    function popup(x, y, text, color) {
      fx.push({ x, y, text, color, t0: performance.now() });
      animate();
    }
    function projectile(x0, y0, x1, y1, spr) {
      fx.push({ shot: true, x0, y0, x1, y1, spr, t0: performance.now() });
      animate();
    }

    function playerTurn(dx, dy) {
      if (G.over) return false;
      const nx = G.p.x + dx, ny = G.p.y + dy;
      const m = monAt(nx, ny);
      if (m) { attackMon(m); endTurn(); return true; }
      if (!walkable(nx, ny)) return false;
      burst(G.p.x, G.p.y + 0.35, { n: 2, colors: ['rgba(164,159,192,.6)'], speed: 0.6, grav: -0.5, life: 0.35, spread: 0.4 });
      G.p.x = nx; G.p.y = ny;
      pickup();
      endTurn();
      return true;
    }

    function pickup() {
      G.items.forEach((i) => { if (i.dropped && (i.x !== G.p.x || i.y !== G.p.y)) delete i.dropped; });
      const here = G.items.filter((i) => i.x === G.p.x && i.y === G.p.y && !i.dropped);
      for (const it of here) {
        const def = ITEM[it.id];
        if (it.id === 'gold') {
          G.p.gold += it.n; say(`+${it.n} de ouro`, 'gold'); ctx.sfx('coin');
          if (G.p.gold >= 500) ach('rich');
          burst(G.p.x, G.p.y, { n: 8, colors: [PAL.y, '#fff'], speed: 2, up: 2, grav: 3, life: 0.5 });
        } else if (def.slot) {
          const cur = G.p[def.slot];
          if (!cur || def.bonus > ITEM[cur].bonus) {
            G.p[def.slot] = it.id;
            ctx.sfx('select'); say(`Você equipou: ${def.name} (+${def.bonus} ${def.slot === 'weapon' ? 'ATQ' : 'DEF'})`, 'good');
          } else {
            const coins = def.bonus * 5;
            G.p.gold += coins;
            say(`${def.name} não é melhor que o seu: vendida por ${coins} de ouro`, 'gold');
          }
        } else {
          if (G.p.inv.length >= BAG) { say('Mochila cheia! ' + def.name + ' ficou no chão.', 'bad'); continue; }
          G.p.inv.push(it.id); say('Você pegou: ' + def.name, 'good'); ctx.sfx('pop');
        }
        G.items.splice(G.items.indexOf(it), 1);
      }
      if (G.map[idx(G.p.x, G.p.y)] === 2) say('Escada! Toque em ⬇️ para descer.', 'info');
    }

    function attackMon(m) {
      const d = MON[m.k];
      m.awake = true;
      if (rand() < 0.1 || (d.dodge && rand() < d.dodge)) { say(`Você errou ${d.name}.`); ctx.sfx('move'); popup(m.x, m.y, 'errou', PAL.g); return; }
      const crit = rand() < (CLASSES[G.cls]?.crit || 0.1);
      const dmg = Math.max(1, (atkOf() + rint(-1, 1) - d.def) * (crit ? 2 : 1));
      m.hp -= dmg;
      hitAt.set(m, performance.now());
      popup(m.x, m.y, (crit ? '‼' : '') + dmg, crit ? PAL.y : PAL.w);
      burst(m.x, m.y, { n: crit ? 12 : 6, colors: ['#fff', PAL.y, PAL.o], speed: crit ? 5 : 3.5, grav: 4, life: 0.35 });
      if (crit) shakeScreen(1.5);
      ctx.buzz(12); ctx.sfx(crit ? 'crit' : 'hit');
      if (m.hp <= 0) killMon(m);
      else say(`Você acerta ${d.name} (${dmg}).`);
    }

    function killMon(m) {
      const d = MON[m.k];
      G.mons.splice(G.mons.indexOf(m), 1);
      G.kills++;
      ach('first');
      const total = ctx.store.get('rogue-kills', 0) + 1; ctx.store.set('rogue-kills', total);
      if (total >= 100) ach('slayer');
      burst(m.x, m.y, { n: d.boss ? 60 : 18, colors: COLORS[d.spr], speed: d.boss ? 6 : 4, up: 2, grav: 9, life: d.boss ? 1.2 : 0.7, size: 1.2 });
      if (d.boss) shakeScreen(4);
      say(`${d.name} derrotado! +${d.xp} XP`, 'good');
      gainXp(d.xp);
      if (d.boss) { win(); return; }
      const r = rand();
      if (r < 0.18) dropItem(randomItem(), m.x, m.y);
      else if (r < 0.4) dropItem('gold', m.x, m.y);
    }

    function gainXp(n) {
      G.p.xp += n;
      while (G.p.xp >= nextXp()) {
        G.p.xp -= nextXp();
        G.p.lvl++; G.p.maxHp += 4; G.p.atk += 1;
        if (G.p.lvl % 3 === 0) G.p.def += 1;
        G.p.hp = Math.min(G.p.maxHp, G.p.hp + 6);
        say(`⭐ Nível ${G.p.lvl}! Mais vida e força.`, 'lvl');
        popup(G.p.x, G.p.y, 'NÍVEL ' + G.p.lvl, PAL.y);
        burst(G.p.x, G.p.y, { n: 30, colors: [PAL.y, '#fff', PAL.o], speed: 2.5, up: 3, grav: -1.5, life: 1.1, spread: 0.9 });
        ctx.buzz(60); ctx.sfx('level');
        if (G.p.lvl >= 10) ach('lvl10');
      }
    }

    function hurtPlayer(dmg, src) {
      G.p.hp -= dmg;
      G.floorHurt = true;
      popup(G.p.x, G.p.y, '-' + dmg, PAL.r);
      hitAt.set(G.p, performance.now());
      burst(G.p.x, G.p.y, { n: 6, colors: [PAL.r, PAL.R], speed: 3, grav: 8, life: 0.45 });
      shakeScreen(Math.min(4, 1 + dmg / 4));
      fx.push({ flash: true, t0: performance.now() }); animate();
      ctx.buzz(35); ctx.sfx('hurt');
      if (G.p.hp <= 0) {
        G.p.hp = 0;
        G.over = 'dead'; ctx.sfx('lose');
        G.killedBy = src;
      }
    }

    function monstersAct() {
      const dist = bfs(G.p.x, G.p.y, () => true, 30);
      for (const m of G.mons.slice()) {
        if (G.over) break;
        const d = MON[m.k];
        m.t++;
        const sees = vis.has(idx(m.x, m.y));
        if (sees) m.awake = true;
        if (!m.awake) {
          if (rand() < 0.15) stepRandom(m);
          continue;
        }
        if (d.slow && m.t % 2 === 0) continue;
        const adj = Math.abs(m.x - G.p.x) + Math.abs(m.y - G.p.y) === 1;
        if (adj && !(d.erratic && rand() < 0.3)) {
          if (rand() < 0.2) { say(`${d.name} errou você.`); popup(G.p.x, G.p.y, 'errou', PAL.g); continue; }
          const dmg = Math.max(1, m.atk + rint(-1, 1) - defOf());
          say(`${d.name} acerta você (${dmg}).`, 'bad');
          hurtPlayer(dmg, d.name);
          continue;
        }
        const dd = Math.max(Math.abs(m.x - G.p.x), Math.abs(m.y - G.p.y));
        if (d.ranged && sees && dd <= 6 && rand() < (d.boss ? 0.45 : 0.6)) {
          projectile(m.x, m.y, G.p.x, G.p.y, d.ranged); ctx.sfx(d.ranged === 'bolt' ? 'magic' : 'shoot');
          if (rand() < 0.25) { say(`${d.name} atira e erra.`); continue; }
          const dmg = Math.max(1, m.atk - 1 + rint(-1, 1) - defOf());
          say(`${d.name} atinge você de longe (${dmg}).`, 'bad');
          hurtPlayer(dmg, d.name);
          continue;
        }
        if (d.erratic && rand() < 0.5) { stepRandom(m); continue; }
        // walk downhill on the distance map toward the player
        let best = null, bestD = dist[idx(m.x, m.y)] ?? 999;
        for (const [dx, dy] of ctx.shuffle(DIR4.slice())) {
          const nx = m.x + dx, ny = m.y + dy;
          const nd = dist[idx(nx, ny)];
          if (nd === undefined || nd >= bestD || monAt(nx, ny) || (nx === G.p.x && ny === G.p.y)) continue;
          best = [nx, ny]; bestD = nd;
        }
        if (best) { m.x = best[0]; m.y = best[1]; }
      }
    }

    function stepRandom(m) {
      const [dx, dy] = pick(DIR4);
      const nx = m.x + dx, ny = m.y + dy;
      if (walkable(nx, ny) && !monAt(nx, ny) && !(nx === G.p.x && ny === G.p.y)) { m.x = nx; m.y = ny; }
    }

    function endTurn() {
      G.turn++;
      computeFov();
      monstersAct();
      if (!G.over && G.turn % (CLASSES[G.cls]?.regen || 15) === 0 && G.p.hp < G.p.maxHp) G.p.hp++;
      if (G.p.cd > 0) G.p.cd--;
      computeFov();
      if (G.over === 'dead') return die();
      save(); render();
    }

    function descend() {
      if (G.over || G.map[idx(G.p.x, G.p.y)] !== 2) { ctx.toast('Encontre a escada ⬇️ para descer'); return; }
      walking = null;
      if (!G.floorHurt && G.depth >= 3) ach('untouched');
      G.floorHurt = false;
      G.depth++;
      if (G.depth >= 5) ach('explorer');
      if (G.depth >= 10) ach('veteran');
      G.p.hp = Math.min(G.p.maxHp, G.p.hp + Math.ceil(G.p.maxHp * 0.1));
      buildFloor();
      const newZone = zoneOf(G.depth) !== zoneOf(G.depth - 1);
      say(G.depth === MAXD ? '⚠️ Último andar: o Covil. O Rei Carmesim espera por você.'
        : `Você desce ao andar ${G.depth}${newZone ? ' e entra na ' + zoneOf(G.depth).name : ''}.`, 'info');
      parts = []; fx = [];
      ctx.record('rogue-depth', G.depth);
      ctx.buzz(30); ctx.sfx('door');
      save(); render();
      if (G.depth % 3 === 1) setTimeout(openShop, 350); // a merchant waits on floors 4, 7 and 10
    }

    function useItem(i) {
      const id = G.p.inv[i];
      const p = G.p;
      switch (id) {
        case 'heal': { ctx.sfx('heal'); G.healsUsed++;
          const h = Math.min(p.maxHp - p.hp, 8 + Math.ceil(p.maxHp * 0.2));
          p.hp += h; say(`Você se cura em ${h}.`, 'good'); popup(p.x, p.y, '+' + h, PAL.G);
          burst(p.x, p.y, { n: 16, colors: [PAL.G, '#b6ffc1', '#fff'], speed: 1.2, up: 2.5, grav: -1, life: 0.9, spread: 0.8 }); break;
        }
        case 'str': ctx.sfx('magic'); p.atk += 1; say('Força aumentada! ATQ +1', 'good'); burst(p.x, p.y, { n: 14, colors: [PAL.b, '#bfe0ff'], speed: 2, up: 2, grav: -1, life: 0.8 }); break;
        case 'life': ctx.sfx('heal'); p.maxHp += 6; p.hp = p.maxHp; say('Vida máxima +6 e cura total!', 'good'); burst(p.x, p.y, { n: 22, colors: [PAL.p, '#f0c8ff', '#fff'], speed: 2, up: 2.5, grav: -1.2, life: 1, spread: 0.8 }); break;
        case 'map': ctx.sfx('magic'); G.map.forEach((t, k) => { if (t > 0) G.seen[k] = 1; }); say('O mapa do andar se revela.', 'info'); break;
        case 'tele': {
          const spots = [];
          G.map.forEach((t, k) => { if (t === 1 && !monAt(k % W, (k / W) | 0)) spots.push(k); });
          const k = pick(spots);
          ctx.sfx('magic');
          burst(p.x, p.y, { n: 16, colors: [PAL.c, '#fff'], speed: 2.5, grav: 0, life: 0.6 });
          p.x = k % W; p.y = (k / W) | 0;
          burst(p.x, p.y, { n: 16, colors: [PAL.c, '#fff'], speed: 2.5, grav: 0, life: 0.6 });
          say('Puf! Você foi teleportado.', 'info'); break;
        }
        case 'bomb': {
          const hit = G.mons.filter((m) => vis.has(idx(m.x, m.y)) && Math.max(Math.abs(m.x - p.x), Math.abs(m.y - p.y)) <= 3);
          if (!hit.length) { ctx.toast('Nenhum inimigo por perto'); return; }
          say(`💥 A bomba atinge ${hit.length} inimigo(s)!`, 'good');
          if (hit.length >= 4) ach('bomber');
          fx.push({ boom: true, x: p.x, y: p.y, t0: performance.now() });
          ctx.sfx('boom');
          burst(p.x, p.y, { n: 50, colors: [PAL.o, PAL.y, '#fff', PAL.r], speed: 7, grav: 2, life: 0.6, spread: 0.5, size: 1.4 });
          burst(p.x, p.y, { n: 20, colors: ['#5d5875', '#3b3460', '#a49fc0'], speed: 2, up: 1, grav: -0.8, life: 1.2, spread: 1.5, size: 2 });
          shakeScreen(5);
          for (const m of hit) {
            const dmg = 10 + G.depth * 2;
            m.hp -= dmg; m.awake = true;
            popup(m.x, m.y, dmg, PAL.o);
            if (m.hp <= 0) killMon(m);
          }
          if (G.over) { closeBag(); save(); render(); return; }
          break;
        }
        default: return;
      }
      p.inv.splice(i, 1);
      closeBag();
      endTurn();
    }

    function die() {
      walking = null;
      const score = G.p.gold + G.depth * 100 + G.kills * 10 + G.p.lvl * 25;
      const rec = ctx.record('rogue-score', score);
      if (G.daily) ctx.record('rogue-daily-' + G.daily, score);
      ctx.store.del('rogue-run');
      render();
      setTimeout(() => ctx.overlay(stage, '💀 Você morreu',
        `Andar ${G.depth} · nível ${G.p.lvl} · ${G.kills} inimigos · ${G.p.gold} de ouro. Derrotado por: ${G.killedBy}. Pontos: ${score}${rec ? ' (recorde!)' : ''}`,
        [['Nova aventura', start, true]]), 500);
    }

    function win() {
      G.over = 'won';
      walking = null;
      const score = G.p.gold + G.depth * 100 + G.kills * 10 + G.p.lvl * 25 + 1000;
      ctx.record('rogue-score', score);
      if (G.daily) ctx.record('rogue-daily-' + G.daily, score);
      ctx.store.set('rogue-wins', ctx.store.get('rogue-wins', 0) + 1);
      ach('king'); ach('win_' + G.cls);
      if (!G.healsUsed) ach('nopot');
      if (G.daily) ach('daily');
      ctx.confetti(220);
      ctx.store.del('rogue-run');
      render();
      setTimeout(() => ctx.overlay(stage, '👑 Vitória!', `Você derrotou o Rei Carmesim em ${G.turn} turnos. Pontos: ${score}`, [['Nova aventura', start, true]]), 600);
    }

    // ======================= UI =======================
    const hpFill = el('div', { class: 'rg-hpfill' });
    const hpText = el('span', { class: 'rg-hptext' });
    const xpFill = el('div', { class: 'rg-xpfill' });
    const stats = el('div', { class: 'rg-stats' });
    const logEl = el('div', { class: 'rg-log' });
    const canvas = el('canvas', { class: 'rg-canvas' });
    const stage = el('div', { class: 'stage' }, canvas);
    const descBtn = el('button', { class: 'btn', onclick: descend }, '⬇️ Descer');
    const skillBtn = el('button', { class: 'btn rg-skill', onclick: () => useSkill() }, '✨');
    const btn = (label, fn, title) => el('button', { class: 'btn', onclick: fn, 'aria-label': title }, label);

    view.append(
      el('div', { class: 'rg-hud' },
        el('div', { class: 'rg-hp' }, hpFill, hpText),
        el('div', { class: 'rg-xp' }, xpFill),
        stats),
      logEl,
      stage,
      el('div', { class: 'rg-controls' },
        el('div', { class: 'dpad' },
          el('span'), btn('▲', () => manual(0, -1), 'cima'), el('span'),
          btn('◀', () => manual(-1, 0), 'esquerda'), btn('▼', () => manual(0, 1), 'baixo'), btn('▶', () => manual(1, 0), 'direita')),
        el('div', { class: 'rg-actions' },
          skillBtn,
          btn('🎒 Mochila', openBag, 'mochila'),
          btn('⏳ Esperar', () => { if (!G.over) { walking = null; endTurn(); } }, 'esperar'),
          descBtn)));

    function manual(dx, dy) { walking = null; playerTurn(dx, dy); }

    // ---------- class skills ----------
    function nearestTarget(range = 7) {
      return G.mons.filter((m) => vis.has(idx(m.x, m.y)) && Math.max(Math.abs(m.x - G.p.x), Math.abs(m.y - G.p.y)) <= range && lineClear(G.p.x, G.p.y, m.x, m.y))
        .sort((a, b) => Math.hypot(a.x - G.p.x, a.y - G.p.y) - Math.hypot(b.x - G.p.x, b.y - G.p.y))[0];
    }
    function damageMon(m, dmg, color = PAL.w) {
      m.hp -= dmg; m.awake = true;
      hitAt.set(m, performance.now());
      popup(m.x, m.y, dmg, color);
      if (m.hp <= 0) killMon(m);
    }
    function useSkill() {
      if (!G || G.over || G.p.cd > 0) return;
      walking = null;
      const p = G.p, C = CLASSES[G.cls] || CLASSES.warrior;
      if (G.cls === 'warrior') {
        const around = G.mons.filter((m) => Math.max(Math.abs(m.x - p.x), Math.abs(m.y - p.y)) === 1);
        if (!around.length) { ctx.toast('Nenhum inimigo colado em você'); return; }
        ctx.sfx('crit'); shakeScreen(2.5);
        for (let a = 0; a < 16; a++) { const an = (a / 16) * Math.PI * 2; parts.push({ x: p.x + 0.5 + Math.cos(an) * 0.6, y: p.y + 0.5 + Math.sin(an) * 0.6, vx: Math.cos(an) * 4, vy: Math.sin(an) * 4, g: 0, life: 0.3, age: 0, c: '#fff', s: 1.3 }); }
        say(`⚔️ Giro! Você acerta ${around.length} inimigo(s).`, 'good');
        for (const m of around) damageMon(m, Math.max(1, atkOf() - MON[m.k].def), PAL.y);
      } else {
        const m = nearestTarget();
        if (!m) { ctx.toast('Nenhum inimigo à vista'); return; }
        if (G.cls === 'archer') {
          projectile(p.x, p.y, m.x, m.y, 'arrow'); ctx.sfx('shoot');
          const crit = rand() < 0.3;
          const dmg = Math.max(1, (atkOf() - MON[m.k].def) * (crit ? 2 : 1));
          say(`🏹 Flecha certeira em ${MON[m.k].name} (${dmg})${crit ? '!' : '.'}`, 'good');
          setTimeout(() => burst(m.x, m.y, { n: 8, colors: ['#fff', PAL.y], speed: 3.5, grav: 4, life: 0.35 }), 170);
          damageMon(m, dmg, crit ? PAL.y : PAL.w);
        } else {
          projectile(p.x, p.y, m.x, m.y, 'bolt'); ctx.sfx('magic');
          const dmg = 4 + Math.round(p.lvl * 1.5);
          const tx = m.x, ty = m.y;
          setTimeout(() => { ctx.sfx('boom'); fx.push({ boom: true, x: tx, y: ty, t0: performance.now() }); burst(tx, ty, { n: 36, colors: [PAL.o, PAL.y, PAL.r, '#fff'], speed: 5, grav: 2, life: 0.55, size: 1.3 }); }, 170);
          const splash = G.mons.filter((o) => o !== m && Math.max(Math.abs(o.x - tx), Math.abs(o.y - ty)) === 1);
          say(`🔥 Bola de fogo! ${dmg} de dano${splash.length ? ` e explosão em mais ${splash.length}` : ''}.`, 'good');
          damageMon(m, dmg, PAL.o);
          for (const o of splash) if (G.mons.includes(o)) damageMon(o, Math.ceil(dmg / 2), PAL.o);
        }
      }
      p.cd = C.cd;
      if (G.over) { save(); render(); return; }
      endTurn();
    }

    // ---------- merchant ----------
    function shopStock() {
      const d = G.depth;
      const stock = [
        { id: 'heal', price: 25 + d * 2 }, { id: 'heal', price: 25 + d * 2 }, { id: 'bomb', price: 30 + d * 2 },
        { id: 'tele', price: 22 }, { id: 'map', price: 15 }, { id: 'str', price: 80 }, { id: 'life', price: 90 },
      ];
      for (const slot of ['weapon', 'armor']) {
        const cur = G.p[slot] ? ITEM[G.p[slot]].bonus : 0;
        const up = Object.keys(ITEM).filter((k) => ITEM[k].slot === slot && ITEM[k].bonus > cur).sort((a, b) => ITEM[a].bonus - ITEM[b].bonus)[0];
        if (up) stock.push({ id: up, price: ITEM[up].bonus * 28 });
      }
      return stock;
    }
    function openShop() {
      if (!G || G.over) return;
      closeBag();
      if (!G.shop || G.shop.depth !== G.depth) G.shop = { depth: G.depth, stock: shopStock() };
      const icon = (spr) => { const c = el('canvas', { class: 'rg-icon', width: 8, height: 8 }); c.getContext('2d').drawImage(IMG[spr], 0, 0); return c; };
      const buy = (i) => {
        const it = G.shop.stock[i], def = ITEM[it.id];
        if (G.p.gold < it.price) { ctx.toast('Ouro insuficiente'); ctx.sfx('wrong'); return; }
        if (!def.slot && G.p.inv.length >= BAG) { ctx.toast('Mochila cheia'); ctx.sfx('wrong'); return; }
        G.p.gold -= it.price;
        if (def.slot) { G.p[def.slot] = it.id; say(`Você comprou e equipou: ${def.name}`, 'good'); }
        else { G.p.inv.push(it.id); say('Você comprou: ' + def.name, 'good'); }
        G.shop.stock.splice(i, 1);
        ctx.sfx('coin');
        const n = ctx.store.get('rogue-bought', 0) + 1; ctx.store.set('rogue-bought', n);
        if (n >= 10) ach('shopper');
        save(); render(); openShop();
      };
      bagEl = el('div', { class: 'overlay rg-bag' },
        el('div', { class: 'rg-merchant' }, icon('merchant'), el('div', {}, el('h2', {}, 'Mercador'), el('small', {}, `"Um viajante! Tenho de tudo um pouco." · 🪙 ${G.p.gold}`))),
        el('div', { class: 'rg-list' },
          G.shop.stock.length ? G.shop.stock.map((it, i) => el('div', { class: 'rg-item' },
            icon(ITEM[it.id].spr),
            el('span', {}, el('b', {}, ITEM[it.id].name + (ITEM[it.id].slot ? ` (+${ITEM[it.id].bonus})` : '')), el('small', {}, `🪙 ${it.price}`)),
            el('button', { class: 'btn' + (G.p.gold >= it.price ? ' primary' : ''), onclick: () => buy(i) }, 'Comprar'))) : el('div', { class: 'rg-item muted' }, 'Esgotado!')),
        el('button', { class: 'btn', onclick: closeBag }, 'Seguir viagem'));
      stage.append(bagEl);
    }

    // ---------- achievements ----------
    const ACH = {
      first: ['🩸', 'Primeiro sangue', 'Derrote um monstro.'],
      explorer: ['🧭', 'Explorador', 'Chegue ao andar 5.'],
      veteran: ['🕯️', 'Veterano', 'Chegue ao andar 10.'],
      king: ['👑', 'Regicida', 'Derrote o Rei Carmesim.'],
      win_warrior: ['⚔️', 'Lâmina lendária', 'Vença como Guerreiro.'],
      win_archer: ['🏹', 'Olho de águia', 'Vença como Arqueira.'],
      win_mage: ['🔮', 'Arquimago', 'Vença como Mago.'],
      nopot: ['🚱', 'Sem poção', 'Vença sem beber poção de cura.'],
      rich: ['💰', 'Rico', 'Tenha 500 de ouro numa partida.'],
      slayer: ['💀', 'Massacre', 'Derrote 100 monstros no total.'],
      bomber: ['💣', 'Bombardeiro', 'Acerte 4 inimigos com uma bomba.'],
      lvl10: ['⭐', 'Herói', 'Chegue ao nível 10.'],
      shopper: ['🛍️', 'Cliente fiel', 'Compre 10 itens do mercador.'],
      untouched: ['🛡️', 'Intocável', 'Passe de um andar (3+) sem levar dano.'],
      daily: ['📅', 'Desafio cumprido', 'Vença o desafio do dia.'],
    };
    function ach(id) {
      const got = ctx.store.get('rogue-ach', []);
      if (got.includes(id) || !ACH[id]) return;
      got.push(id); ctx.store.set('rogue-ach', got);
      ctx.toast(`🏅 Conquista: ${ACH[id][1]}`, 2600);
      ctx.sfx('level');
    }
    function showAchievements(back) {
      const got = ctx.store.get('rogue-ach', []);
      const o = el('div', { class: 'overlay rg-bag' },
        el('h2', {}, `🏅 Conquistas ${got.length}/${Object.keys(ACH).length}`),
        el('div', { class: 'rg-list' }, Object.entries(ACH).map(([k, [e, n, d]]) => el('div', { class: 'rg-item' + (got.includes(k) ? '' : ' locked') },
          el('span', { class: 'rg-ach' }, got.includes(k) ? e : '🔒'), el('span', {}, el('b', {}, n), el('small', {}, d))))),
        el('button', { class: 'btn', onclick: () => { o.remove(); back && back(); } }, 'Voltar'));
      stage.append(o);
    }

    // ---------- rendering ----------
    const g = canvas.getContext('2d');
    let tile = 32; // device pixels per tile
    function layout() {
      const dpr = window.devicePixelRatio || 1;
      const cssW = Math.min(stage.clientWidth || 340, 520);
      const availH = Math.max(260, window.innerHeight - canvas.getBoundingClientRect().top - 190);
      const cssTile = Math.min(cssW / VIEW_C, availH / VIEW_R);
      tile = Math.max(8, Math.floor((cssTile * dpr) / 8) * 8);
      canvas.width = tile * VIEW_C; canvas.height = tile * VIEW_R;
      canvas.style.width = canvas.width / dpr + 'px';
      canvas.style.height = canvas.height / dpr + 'px';
      render();
    }

    function camera() {
      const cx = Math.max(0, Math.min(W - VIEW_C, G.p.x - (VIEW_C >> 1)));
      const cy = Math.max(0, Math.min(H - VIEW_R, G.p.y - (VIEW_R >> 1)));
      return [cx, cy];
    }

    // ---------- particles, shake, hit flashes ----------
    let parts = [];
    const shake = { t0: 0, mag: 0 };
    const hitAt = new WeakMap();
    const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) % 1000; };

    /** Pixel particles, in tile units. opts: n, colors, speed, up (initial upward push), grav, life, size, spread */
    function burst(x, y, o) {
      const n = o.n || 10;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, sp = (o.speed || 3) * (0.4 + Math.random() * 0.8);
        parts.push({
          x: x + 0.5 + (Math.random() - 0.5) * (o.spread ?? 0.3), y: y + 0.5 + (Math.random() - 0.5) * (o.spread ?? 0.3),
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up || 0),
          g: o.grav ?? 6, life: (o.life || 0.6) * (0.6 + Math.random() * 0.6), age: 0,
          c: pick(o.colors), s: o.size || 1,
        });
      }
      animate();
    }
    function shakeScreen(mag) { shake.t0 = performance.now(); shake.mag = mag; animate(); }

    function updateParticles(dt) {
      for (const q of parts) { q.age += dt; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.96; }
      parts = parts.filter((q) => q.age < q.life);
    }

    // ---------- the frame ----------
    const lightCv = document.createElement('canvas');
    lightCv.width = VIEW_C + 2; lightCv.height = VIEW_R + 2;
    const lg = lightCv.getContext('2d');
    const lightData = lg.createImageData(VIEW_C + 2, VIEW_R + 2);

    function wallKind(x, y) {
      // front face when floor is right below, flat top otherwise; some faces carry moss or a torch
      if (!walkable(x, y + 1)) return 'wallTop';
      const h = hash(x, y, G.depth);
      if (h < 45) return 'torch';
      if (h < 160 && G.depth >= 3) return 'wallMoss';
      return 'wall';
    }
    function decorOf(x, y) {
      const h = hash(x, y, G.depth + 17), z = G.depth;
      if (h < 50) return 'crack';
      if (h < 95) return 'pebbles';
      if (h < 115 && z >= 3) return 'bones';
      if (h < 125 && z >= 5) return 'skull';
      if (h < (z >= 4 && z <= 6 ? 190 : 140)) return 'moss';
      if (h < 160 && z >= 2) return 'puddle';
      return null;
    }

    function draw(now = performance.now()) {
      if (!G) return;
      const T = tile, P = T / 8; // P = one art pixel
      const [cx, cy] = camera();
      const zone = zoneOf(G.depth), ZI = ZIMG[ZONES.indexOf(zone)];
      const inView = (x, y) => x >= cx && y >= cy && x < cx + VIEW_C && y < cy + VIEW_R;
      const flick = Math.sin(now / 137) * 0.05 + Math.sin(now / 53) * 0.03;
      const frame = Math.floor(now / 160) % 2;

      g.setTransform(1, 0, 0, 1, 0, 0);
      g.imageSmoothingEnabled = false;
      g.fillStyle = '#000'; g.fillRect(0, 0, canvas.width, canvas.height);
      // screen shake
      const sa = now - shake.t0;
      if (sa < 250) {
        const m = shake.mag * P * (1 - sa / 250);
        g.setTransform(1, 0, 0, 1, Math.round((Math.random() - 0.5) * 2 * m), Math.round((Math.random() - 0.5) * 2 * m));
      }

      // 1) terrain, decorations, ambient occlusion
      const torches = [];
      for (let vy = -1; vy <= VIEW_R; vy++) for (let vx = -1; vx <= VIEW_C; vx++) {
        const x = cx + vx, y = cy + vy;
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const k = idx(x, y);
        if (!G.seen[k]) continue;
        const t = G.map[k], sx = vx * T, sy = vy * T;
        if (t === 0) {
          const edge = DIR4.concat([[1, 1], [-1, 1], [1, -1], [-1, -1]]).some(([dx, dy]) => walkable(x + dx, y + dy));
          if (!edge) continue;
          const wk = wallKind(x, y);
          g.drawImage(ZI[wk === 'torch' ? 'wall' : wk], sx, sy, T, T);
          if (wk === 'torch') { g.drawImage(IMG['torch' + frame], sx, sy, T, T); torches.push([x, y]); }
          continue;
        }
        g.drawImage(t === 2 ? ZI.stairs : ((x * 7 + y * 13) % 5 === 0 ? ZI.floor1 : ZI.floor0), sx, sy, T, T);
        if (t === 1) {
          const d = decorOf(x, y);
          if (d) {
            g.globalAlpha = d === 'puddle' ? 0.55 : d === 'crack' ? 0.6 : 0.8;
            g.drawImage(IMG[d], sx, sy, T, T);
            g.globalAlpha = 1;
          }
        }
        // soft contact shadow where floor meets a wall (north and west sides)
        if (!walkable(x, y - 1)) { g.fillStyle = 'rgba(0,0,0,.38)'; g.fillRect(sx, sy, T, P * 2); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(sx, sy + P * 2, T, P); }
        if (!walkable(x - 1, y)) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(sx, sy, P, T); }
      }
      g.fillStyle = zone.tint; g.fillRect(0, 0, canvas.width, canvas.height);

      // 2) items, then creatures with ground shadows
      const shadow = (x, y) => {
        g.fillStyle = 'rgba(0,0,0,.45)';
        g.fillRect((x - cx) * T + P * 2, (y - cy) * T + P * 7, P * 4, P);
        g.fillRect((x - cx) * T + P * 1.5, (y - cy) * T + P * 7.25, P * 5, P * 0.5);
      };
      for (const it of G.items) {
        if (!vis.has(idx(it.x, it.y)) || !inView(it.x, it.y)) continue;
        const bobI = Math.sin(now / 300 + it.x + it.y) > 0.6 ? P : 0;
        g.drawImage(IMG[ITEM[it.id].spr], (it.x - cx) * T, (it.y - cy) * T - bobI, T, T);
      }
      const bob = Math.floor(now / 400) % 2;
      for (const m of G.mons) {
        if (!vis.has(idx(m.x, m.y)) || !inView(m.x, m.y)) continue;
        const sx = (m.x - cx) * T, sy = (m.y - cy) * T;
        shadow(m.x, m.y);
        const spr = MON[m.k].spr;
        const lift = (m.awake && bob ? P : 0) + (m.k === 'bat' || m.k === 'ghost' ? P * (1 + Math.sin(now / 200 + m.x)) : 0);
        const flashing = now - (hitAt.get(m) || 0) < 110;
        g.drawImage(flashing ? WHITE[spr] : IMG[spr], sx, sy - lift, T, T);
      }
      if (G.over !== 'dead') {
        shadow(G.p.x, G.p.y);
        const flashing = now - (hitAt.get(G.p) || 0) < 110;
        g.drawImage(flashing ? WHITE.hero : heroImg(), (G.p.x - cx) * T, (G.p.y - cy) * T, T, T);
      }

      // 3) lighting: per-tile light map, scaled up smoothly (torch around the hero + wall torches)
      const LW = VIEW_C + 2, px0 = G.p.x, py0 = G.p.y, R = FOV + 0.8;
      for (let ly = 0; ly < VIEW_R + 2; ly++) for (let lx = 0; lx < LW; lx++) {
        const x = cx + lx - 1, y = cy + ly - 1;
        let dark = 1;
        if (x >= 0 && y >= 0 && x < W && y < H && G.seen[idx(x, y)]) {
          let torchL = 0;
          for (const [tx, ty] of torches) {
            const d = Math.hypot(tx - x, ty + 0.5 - y);
            if (d < 3.5) torchL = Math.max(torchL, 0.55 * (1 - d / 3.5) + flick * 0.5);
          }
          if (vis.has(idx(x, y))) {
            const d = Math.hypot(x - px0, y - py0) / R;
            const l = Math.max(1 - 0.72 * Math.pow(d, 1.35) + flick, torchL + 0.3);
            dark = Math.min(0.78, Math.max(0, 1 - l));
          } else dark = Math.max(0.62, 0.86 - torchL * 0.6); // remembered, out of sight
        }
        lightData.data[(ly * LW + lx) * 4 + 3] = Math.round(dark * 255);
      }
      lg.putImageData(lightData, 0, 0);
      g.imageSmoothingEnabled = true;
      g.drawImage(lightCv, 0, 0, LW, VIEW_R + 2, -T, -T, (LW) * T, (VIEW_R + 2) * T);
      g.imageSmoothingEnabled = false;
      // warm glow of the hero's torch and the wall torches
      g.globalCompositeOperation = 'lighter';
      const glow = (x, y, r, a) => {
        const gx = (x - cx + 0.5) * T, gy = (y - cy + 0.5) * T;
        const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r * T);
        gr.addColorStop(0, `rgba(255,170,80,${a})`); gr.addColorStop(1, 'rgba(255,170,80,0)');
        g.fillStyle = gr; g.fillRect(gx - r * T, gy - r * T, r * 2 * T, r * 2 * T);
      };
      if (G.over !== 'dead') glow(px0, py0, 4.2 + flick * 3, 0.13);
      for (const [tx, ty] of torches) glow(tx, ty + 0.2, 2.2 + flick * 2, 0.16);
      g.globalCompositeOperation = 'source-over';

      // 4) particles (glowing, drawn over the darkness)
      for (const q of parts) {
        g.globalAlpha = Math.max(0, 1 - q.age / q.life);
        g.fillStyle = q.c;
        const s = P * q.s;
        g.fillRect(Math.round((q.x - cx) * T - s / 2), Math.round((q.y - cy) * T - s / 2), Math.ceil(s), Math.ceil(s));
      }
      g.globalAlpha = 1;

      // walking target marker
      if (walking && walking.length) {
        const [tx, ty] = walking[walking.length - 1];
        if (inView(tx, ty)) { g.strokeStyle = PAL.c; g.lineWidth = Math.max(2, P); g.strokeRect((tx - cx) * T + P, (ty - cy) * T + P, T - 2 * P, T - 2 * P); }
      }

      // 5) projectiles, bomb ring, damage numbers
      fx = fx.filter((f) => now - f.t0 < (f.shot ? 180 : f.boom ? 350 : f.flash ? 220 : 700));
      for (const f of fx) {
        const a = (now - f.t0);
        if (f.flash) continue;
        if (f.boom) {
          g.strokeStyle = `rgba(255,213,74,${1 - a / 350})`; g.lineWidth = P * 2;
          g.beginPath(); g.arc((f.x - cx + 0.5) * T, (f.y - cy + 0.5) * T, T * (0.5 + a / 110), 0, Math.PI * 2); g.stroke();
          continue;
        }
        if (f.shot) {
          const t = a / 180;
          const x = f.x0 + (f.x1 - f.x0) * t, y = f.y0 + (f.y1 - f.y0) * t;
          g.save();
          g.translate((x - cx + 0.5) * T, (y - cy + 0.5) * T);
          g.rotate(Math.atan2(f.y1 - f.y0, f.x1 - f.x0));
          g.drawImage(IMG[f.spr], -T / 2, -T / 2, T, T);
          g.restore();
          continue;
        }
        const t = a / 700;
        g.font = `bold ${Math.round(T * 0.42)}px system-ui, sans-serif`;
        g.textAlign = 'center';
        g.lineWidth = Math.max(2, T / 10);
        g.strokeStyle = '#000';
        g.fillStyle = f.color;
        g.globalAlpha = 1 - t * t;
        const px = (f.x - cx + 0.5) * T, py = (f.y - cy + 0.3) * T - t * T * 0.8;
        g.strokeText(f.text, px, py); g.fillText(f.text, px, py);
        g.globalAlpha = 1;
      }

      // 6) screen-space: vignette and damage flash
      g.setTransform(1, 0, 0, 1, 0, 0);
      const vg = g.createRadialGradient(canvas.width / 2, canvas.height / 2, canvas.width * 0.35, canvas.width / 2, canvas.height / 2, canvas.height * 0.75);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.5)');
      g.fillStyle = vg; g.fillRect(0, 0, canvas.width, canvas.height);
      for (const f of fx) if (f.flash) {
        g.fillStyle = `rgba(224,65,79,${0.3 * (1 - (now - f.t0) / 220)})`;
        g.fillRect(0, 0, canvas.width, canvas.height);
      }
    }

    // One loop: fast (every frame) while something moves, slow (~9 fps) for the torch flicker, paused when hidden.
    let rafId = 0, slowTimer = 0, lastT = 0, mounted = true;
    function schedule(fast) {
      if (!mounted || document.hidden || rafId) return;
      if (slowTimer) { if (!fast) return; clearTimeout(slowTimer); slowTimer = 0; }
      if (fast) rafId = requestAnimationFrame(tick);
      else slowTimer = setTimeout(() => { slowTimer = 0; rafId = requestAnimationFrame(tick); }, 110);
    }
    function tick(now) {
      rafId = 0;
      const dt = Math.min(0.05, (now - (lastT || now)) / 1000);
      lastT = now;
      updateParticles(dt);
      draw(now);
      schedule(fx.length > 0 || parts.length > 0 || now - shake.t0 < 260);
    }
    function animate() { schedule(true); }
    const onVisible = () => { if (!document.hidden) { lastT = 0; schedule(false); } };
    document.addEventListener('visibilitychange', onVisible);
    ctx.onCleanup(() => { mounted = false; cancelAnimationFrame(rafId); clearTimeout(slowTimer); document.removeEventListener('visibilitychange', onVisible); });

    function render() {
      if (!G) return;
      const p = G.p;
      hpFill.style.width = (100 * p.hp / p.maxHp) + '%';
      hpFill.classList.toggle('low', p.hp / p.maxHp < 0.3);
      hpText.textContent = `❤️ ${p.hp}/${p.maxHp}`;
      xpFill.style.width = (100 * p.xp / nextXp()) + '%';
      stats.innerHTML = `<span>Andar <b>${G.depth}</b>/${MAXD}</span><span>Nv <b>${p.lvl}</b></span>` +
        `<span>⚔️ <b>${atkOf()}</b></span><span>🛡️ <b>${defOf()}</b></span><span>🪙 <b>${p.gold}</b></span>`;
      logEl.innerHTML = G.log.slice(-3).map(([t, k], i, a) => `<div class="${k}${i === a.length - 1 ? ' new' : ''}">${t}</div>`).join('');
      const C = CLASSES[G.cls] || CLASSES.warrior;
      skillBtn.textContent = `${C.icon} ${C.skill}` + (p.cd > 0 ? ` (${p.cd})` : '');
      skillBtn.disabled = p.cd > 0 || !!G.over;
      skillBtn.classList.toggle('ready', !skillBtn.disabled);
      descBtn.disabled = G.map[idx(p.x, p.y)] !== 2 || !!G.over;
      descBtn.classList.toggle('primary', !descBtn.disabled);
      draw();
      schedule(false);
    }

    // ---------- bag ----------
    let bagEl = null;
    function openBag() {
      if (!G || G.over) return;
      walking = null;
      closeBag();
      const groups = {};
      G.p.inv.forEach((id, i) => { (groups[id] = groups[id] || []).push(i); });
      const icon = (spr) => { const c = el('canvas', { class: 'rg-icon', width: 8, height: 8 }); c.getContext('2d').drawImage(IMG[spr], 0, 0); return c; };
      const desc = {
        heal: 'Recupera bastante vida.', str: 'ATQ +1 para sempre.', life: 'Vida máxima +6 e cura total.',
        map: 'Revela o andar inteiro.', tele: 'Leva você para um lugar aleatório.', bomb: 'Dano em todos os inimigos visíveis a até 3 casas.',
      };
      const eq = (slot) => G.p[slot] ? el('div', { class: 'rg-item' }, icon(ITEM[G.p[slot]].spr), el('span', {}, `${ITEM[G.p[slot]].name} (+${ITEM[G.p[slot]].bonus})`)) : el('div', { class: 'rg-item muted' }, slot === 'weapon' ? 'Sem arma' : 'Sem armadura');
      bagEl = el('div', { class: 'overlay rg-bag' },
        el('h2', {}, '🎒 Mochila'),
        el('div', { class: 'rg-list' },
          el('div', { class: 'rg-sub' }, 'Equipado'), eq('weapon'), eq('armor'),
          el('div', { class: 'rg-sub' }, `Itens (${G.p.inv.length}/${BAG})`),
          Object.keys(groups).length ? Object.entries(groups).map(([id, list]) => el('div', { class: 'rg-item' },
            icon(ITEM[id].spr),
            el('span', {}, el('b', {}, ITEM[id].name + (list.length > 1 ? ' ×' + list.length : '')), el('small', {}, desc[id] || '')),
            el('button', { class: 'btn primary', onclick: () => useItem(list[0]) }, 'Usar'),
            el('button', { class: 'btn', 'aria-label': 'Largar', onclick: () => dropFromBag(list[0]) }, '🗑'))) : el('div', { class: 'rg-item muted' }, 'Vazia')),
        el('button', { class: 'btn', onclick: closeBag }, 'Fechar'));
      stage.append(bagEl);
    }
    // Dropping takes no turn; the item stays on the floor under the player.
    function dropFromBag(i) {
      const id = G.p.inv.splice(i, 1)[0];
      G.items.push({ x: G.p.x, y: G.p.y, id, dropped: true });
      say('Você largou: ' + ITEM[id].name);
      save(); render(); openBag();
    }
    function closeBag() { if (bagEl) { bagEl.remove(); bagEl = null; } }

    // ---------- input: tap to walk/attack, swipe to step ----------
    function tileFromEvent(e) {
      const r = canvas.getBoundingClientRect();
      const [cx, cy] = camera();
      return [cx + Math.floor((e.clientX - r.left) / r.width * VIEW_C), cy + Math.floor((e.clientY - r.top) / r.height * VIEW_R)];
    }
    let down = null;
    canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
    canvas.addEventListener('pointerup', (e) => {
      if (!down || !G || G.over || bagEl) return;
      const dx = e.clientX - down[0], dy = e.clientY - down[1];
      down = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 24) {
        if (Math.abs(dx) > Math.abs(dy)) manual(Math.sign(dx), 0); else manual(0, Math.sign(dy));
        return;
      }
      const [tx, ty] = tileFromEvent(e);
      const ddx = tx - G.p.x, ddy = ty - G.p.y;
      if (ddx === 0 && ddy === 0) {
        if (G.map[idx(tx, ty)] === 2) descend(); else { walking = null; endTurn(); }
        return;
      }
      if (Math.abs(ddx) + Math.abs(ddy) === 1) return manual(ddx, ddy);
      if (!G.seen[idx(tx, ty)] || !walkable(tx, ty)) return;
      startWalk(tx, ty);
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    function startWalk(tx, ty) {
      const dist = bfs(tx, ty, (x, y) => G.seen[idx(x, y)], 80);
      if (dist[idx(G.p.x, G.p.y)] === undefined) return;
      const path = [];
      let x = G.p.x, y = G.p.y;
      while (!(x === tx && y === ty)) {
        const d = dist[idx(x, y)];
        const nxt = DIR4.map(([dx, dy]) => [x + dx, y + dy]).find(([nx, ny]) => dist[idx(nx, ny)] === d - 1);
        if (!nxt) break;
        [x, y] = nxt; path.push(nxt);
      }
      walking = path;
      stepWalk(visibleMonsters().length);
    }
    const visibleMonsters = () => G.mons.filter((m) => vis.has(idx(m.x, m.y)));
    function stepWalk(seenBefore) {
      if (!walking || !walking.length || G.over || bagEl) { walking = null; render(); return; }
      const [nx, ny] = walking.shift();
      const hp = G.p.hp;
      if (monAt(nx, ny)) { walking = null; render(); return; }
      if (!playerTurn(nx - G.p.x, ny - G.p.y)) { walking = null; render(); return; }
      // stop when something new shows up or we got hurt
      const seen = visibleMonsters().length;
      if (seen > seenBefore || G.p.hp < hp || G.items.some((i) => vis.has(idx(i.x, i.y)) && Math.abs(i.x - G.p.x) + Math.abs(i.y - G.p.y) <= 1 && !(walking.length && walking[walking.length - 1][0] === i.x && walking[walking.length - 1][1] === i.y))) {
        walking = null; render(); return;
      }
      setTimeout(() => stepWalk(seen), 90);
    }

    ctx.onKey((e) => {
      if (!G) return;
      if (bagEl) { if (e.key === 'Escape' || e.key === 'i') closeBag(); return; }
      const mv = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] }[e.key];
      if (mv) { e.preventDefault(); manual(...mv); }
      else if (e.key === ' ' || e.key === '.') { e.preventDefault(); if (!G.over) endTurn(); }
      else if (e.key === 'i') openBag();
      else if (e.key === '>' || e.key === 'Enter') descend();
    });

    function save() { if (G && !G.over) ctx.store.set('rogue-run', G); }
    if (window.__ptTest) window.__ptTest.rogue = { get G() { return G; }, vis: () => vis, playerTurn, descend, endTurn, useItem, newRun, bfs, MON, ITEM, useSkill, openShop, begin, CLASSES, closeBag };

    function start() {
      stage.querySelectorAll('.overlay').forEach((o) => o.remove());
      if (!G) { newRun(); render(); } // a backdrop behind the menu
      const daily = today();
      const dailyBest = ctx.store.get('best:rogue-daily-' + daily);
      let isDaily = false;
      const menu = el('div', { class: 'overlay rg-bag rg-menu' });
      const classCard = (k) => {
        const C = CLASSES[k];
        const c = el('canvas', { class: 'rg-icon big', width: 8, height: 8 }); c.getContext('2d').drawImage(IMG['hero_' + k], 0, 0);
        return el('button', { class: 'rg-class', onclick: () => { menu.remove(); begin(k, isDaily); } },
          c, el('span', {}, el('b', {}, `${C.icon} ${C.name}`), el('small', {}, `❤️ ${C.hp} · ⚔️ ${C.atk} · 🛡️ ${C.def}`), el('small', {}, C.desc)));
      };
      const dailyBtn = el('button', { class: 'btn', onclick: () => {
        isDaily = !isDaily; dailyBtn.classList.toggle('on', isDaily);
        dailyBtn.textContent = isDaily ? '📅 Desafio do dia: ligado' : '📅 Desafio do dia';
        ctx.sfx('select');
      } }, '📅 Desafio do dia');
      menu.append(
        el('h2', {}, '🗡️ Nova aventura'),
        el('p', { class: 'hint' }, 'Escolha sua classe.'),
        el('div', { class: 'rg-list' }, Object.keys(CLASSES).map(classCard)),
        el('div', { class: 'bar', style: 'justify-content:center;flex-wrap:wrap' }, dailyBtn,
          el('button', { class: 'btn', onclick: () => { menu.remove(); showAchievements(start); } }, '🏅 Conquistas')),
        el('p', { class: 'hint' }, 'No desafio do dia, a masmorra é a mesma para todos hoje' + (dailyBest ? ` · seu melhor hoje: ${dailyBest} pts` : '') + '.'));
      stage.append(menu);
    }
    function begin(cls, daily) {
      stage.querySelectorAll('.overlay').forEach((o) => o.remove());
      newRun(cls, daily); save(); render();
      if (!ctx.store.get('rogue-help')) {
        ctx.store.set('rogue-help', 1);
        ctx.overlay(stage, 'Como jogar',
          'Use o direcional, deslize ou toque num lugar para andar até lá. Ande contra um monstro para atacar. Cada ação sua é um turno: os monstros só se movem depois de você. Ache a escada ⬇️ em cada andar. Morreu, recomeça do zero.',
          [['Bora!', () => {}, true]]);
      }
    }

    window.addEventListener('resize', layout);
    ctx.onCleanup(() => { walking = null; window.removeEventListener('resize', layout); save(); });

    const saved = ctx.store.get('rogue-run');
    if (saved && saved.map && !saved.over) { G = saved; computeFov(); say('Bem-vindo de volta!', 'info'); }
    else start();
    requestAnimationFrame(layout);
  },
});
