/* Masmorra: turn-based pixel-art roguelike. 10 generated floors, permadeath, boss on the last floor. */
PT.register({
  id: 'masmorra',
  name: 'Masmorra',
  emoji: '🗡️',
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
    };
    const IMG = {};
    for (const [k, rows] of Object.entries(SPR)) {
      const c = document.createElement('canvas');
      c.width = c.height = 8;
      const g = c.getContext('2d');
      rows.forEach((row, y) => [...row].forEach((ch, x) => {
        if (ch !== '.') { g.fillStyle = PAL[ch]; g.fillRect(x, y, 1, 1); }
      }));
      IMG[k] = c;
    }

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
    const rnd = (n) => Math.floor(Math.random() * n);
    const rint = (a, b) => a + rnd(b - a + 1);
    const pick = (arr) => arr[rnd(arr.length)];
    const idx = (x, y) => y * W + x;
    const DIR4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];

    // ======================= state =======================
    let G = null;      // the whole run, saved after every turn
    let vis = new Set(); // tiles visible this turn (not saved, recomputed)
    let walking = null, fx = [], animating = false;

    function weighted(entries) {
      const total = entries.reduce((a, [, w]) => a + w, 0);
      let r = Math.random() * total;
      for (const [k, w] of entries) { if ((r -= w) < 0) return k; }
      return entries[0][0];
    }

    function newRun() {
      G = {
        depth: 1, turn: 0, kills: 0, over: null, log: [],
        p: { x: 0, y: 0, hp: 20, maxHp: 20, atk: 3, def: 0, lvl: 1, xp: 0, gold: 0, weapon: null, armor: null, inv: [] },
      };
      buildFloor();
      say('Você entra na masmorra. Desça até o andar ' + MAXD + '.', 'info');
    }

    // ---------- map generation: rooms + corridors ----------
    function buildFloor() {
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
        const horizFirst = Math.random() < 0.5;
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
        spawnMon(k, spot[0], spot[1], Math.random() < 0.25);
      }
      // items
      const nItems = rint(4, 6);
      for (let i = 0; i < nItems; i++) { const s = free(); if (s) dropItem(randomItem(), s[0], s[1]); }
      for (let i = 0; i < 3; i++) { const s = free(); if (s) G.items.push({ x: s[0], y: s[1], id: 'gold', n: rint(3, 8) * G.depth }); }
      if (G.depth % 2 === 1) { const s = free(); if (s) dropItem(gearFor(G.depth), s[0], s[1]); }
      computeFov();
    }

    function gearFor(depth) {
      const slot = Math.random() < 0.5 ? 'weapon' : 'armor';
      const opts = Object.keys(ITEM).filter((k) => ITEM[k].slot === slot && ITEM[k].tier <= depth + 1);
      return opts[opts.length - 1 - (Math.random() < 0.35 && opts.length > 1 ? 1 : 0)];
    }
    function randomItem() {
      if (Math.random() < 0.12) return gearFor(G.depth);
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
          G.p.gold += it.n; say(`+${it.n} de ouro`, 'gold');
        } else if (def.slot) {
          const cur = G.p[def.slot];
          if (!cur || def.bonus > ITEM[cur].bonus) {
            G.p[def.slot] = it.id;
            say(`Você equipou: ${def.name} (+${def.bonus} ${def.slot === 'weapon' ? 'ATQ' : 'DEF'})`, 'good');
          } else {
            const coins = def.bonus * 5;
            G.p.gold += coins;
            say(`${def.name} não é melhor que o seu: vendida por ${coins} de ouro`, 'gold');
          }
        } else {
          if (G.p.inv.length >= BAG) { say('Mochila cheia! ' + def.name + ' ficou no chão.', 'bad'); continue; }
          G.p.inv.push(it.id); say('Você pegou: ' + def.name, 'good');
        }
        G.items.splice(G.items.indexOf(it), 1);
      }
      if (G.map[idx(G.p.x, G.p.y)] === 2) say('Escada! Toque em ⬇️ para descer.', 'info');
    }

    function attackMon(m) {
      const d = MON[m.k];
      m.awake = true;
      if (Math.random() < 0.1 || (d.dodge && Math.random() < d.dodge)) { say(`Você errou ${d.name}.`); popup(m.x, m.y, 'errou', PAL.g); return; }
      const crit = Math.random() < 0.1;
      const dmg = Math.max(1, (atkOf() + rint(-1, 1) - d.def) * (crit ? 2 : 1));
      m.hp -= dmg;
      popup(m.x, m.y, (crit ? '‼' : '') + dmg, crit ? PAL.y : PAL.w);
      ctx.buzz(12);
      if (m.hp <= 0) killMon(m);
      else say(`Você acerta ${d.name} (${dmg}).`);
    }

    function killMon(m) {
      const d = MON[m.k];
      G.mons.splice(G.mons.indexOf(m), 1);
      G.kills++;
      say(`${d.name} derrotado! +${d.xp} XP`, 'good');
      gainXp(d.xp);
      if (d.boss) { win(); return; }
      const r = Math.random();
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
        ctx.buzz(60);
      }
    }

    function hurtPlayer(dmg, src) {
      G.p.hp -= dmg;
      popup(G.p.x, G.p.y, '-' + dmg, PAL.r);
      fx.push({ flash: true, t0: performance.now() }); animate();
      ctx.buzz(35);
      if (G.p.hp <= 0) {
        G.p.hp = 0;
        G.over = 'dead';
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
          if (Math.random() < 0.15) stepRandom(m);
          continue;
        }
        if (d.slow && m.t % 2 === 0) continue;
        const adj = Math.abs(m.x - G.p.x) + Math.abs(m.y - G.p.y) === 1;
        if (adj && !(d.erratic && Math.random() < 0.3)) {
          if (Math.random() < 0.2) { say(`${d.name} errou você.`); popup(G.p.x, G.p.y, 'errou', PAL.g); continue; }
          const dmg = Math.max(1, m.atk + rint(-1, 1) - defOf());
          say(`${d.name} acerta você (${dmg}).`, 'bad');
          hurtPlayer(dmg, d.name);
          continue;
        }
        const dd = Math.max(Math.abs(m.x - G.p.x), Math.abs(m.y - G.p.y));
        if (d.ranged && sees && dd <= 6 && Math.random() < (d.boss ? 0.45 : 0.6)) {
          projectile(m.x, m.y, G.p.x, G.p.y, d.ranged);
          if (Math.random() < 0.25) { say(`${d.name} atira e erra.`); continue; }
          const dmg = Math.max(1, m.atk - 1 + rint(-1, 1) - defOf());
          say(`${d.name} atinge você de longe (${dmg}).`, 'bad');
          hurtPlayer(dmg, d.name);
          continue;
        }
        if (d.erratic && Math.random() < 0.5) { stepRandom(m); continue; }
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
      if (!G.over && G.turn % 15 === 0 && G.p.hp < G.p.maxHp) G.p.hp++;
      computeFov();
      if (G.over === 'dead') return die();
      save(); render();
    }

    function descend() {
      if (G.over || G.map[idx(G.p.x, G.p.y)] !== 2) { ctx.toast('Encontre a escada ⬇️ para descer'); return; }
      walking = null;
      G.depth++;
      G.p.hp = Math.min(G.p.maxHp, G.p.hp + Math.ceil(G.p.maxHp * 0.1));
      buildFloor();
      say(G.depth === MAXD ? '⚠️ Último andar. O Rei Carmesim espera por você.' : `Você desce ao andar ${G.depth}.`, 'info');
      ctx.record('rogue-depth', G.depth);
      ctx.buzz(30);
      save(); render();
    }

    function useItem(i) {
      const id = G.p.inv[i];
      const p = G.p;
      switch (id) {
        case 'heal': {
          const h = Math.min(p.maxHp - p.hp, 8 + Math.ceil(p.maxHp * 0.2));
          p.hp += h; say(`Você se cura em ${h}.`, 'good'); popup(p.x, p.y, '+' + h, PAL.G); break;
        }
        case 'str': p.atk += 1; say('Força aumentada! ATQ +1', 'good'); break;
        case 'life': p.maxHp += 6; p.hp = p.maxHp; say('Vida máxima +6 e cura total!', 'good'); break;
        case 'map': G.map.forEach((t, k) => { if (t > 0) G.seen[k] = 1; }); say('O mapa do andar se revela.', 'info'); break;
        case 'tele': {
          const spots = [];
          G.map.forEach((t, k) => { if (t === 1 && !monAt(k % W, (k / W) | 0)) spots.push(k); });
          const k = pick(spots);
          p.x = k % W; p.y = (k / W) | 0;
          say('Puf! Você foi teleportado.', 'info'); break;
        }
        case 'bomb': {
          const hit = G.mons.filter((m) => vis.has(idx(m.x, m.y)) && Math.max(Math.abs(m.x - p.x), Math.abs(m.y - p.y)) <= 3);
          if (!hit.length) { ctx.toast('Nenhum inimigo por perto'); return; }
          say(`💥 A bomba atinge ${hit.length} inimigo(s)!`, 'good');
          fx.push({ boom: true, x: p.x, y: p.y, t0: performance.now() });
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
      ctx.store.set('rogue-wins', ctx.store.get('rogue-wins', 0) + 1);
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
          btn('🎒 Mochila', openBag, 'mochila'),
          btn('⏳ Esperar', () => { if (!G.over) { walking = null; endTurn(); } }, 'esperar'),
          descBtn)));

    function manual(dx, dy) { walking = null; playerTurn(dx, dy); }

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

    function draw(now = performance.now()) {
      g.imageSmoothingEnabled = false;
      g.fillStyle = '#000'; g.fillRect(0, 0, canvas.width, canvas.height);
      const [cx, cy] = camera();
      const T = tile;
      for (let vy = 0; vy < VIEW_R; vy++) for (let vx = 0; vx < VIEW_C; vx++) {
        const x = cx + vx, y = cy + vy, k = idx(x, y);
        if (!G.seen[k]) continue;
        const t = G.map[k];
        let spr;
        if (t === 0) {
          // only draw walls that border floor, the rest stays black rock
          const edge = DIR4.concat([[1, 1], [-1, 1], [1, -1], [-1, -1]]).some(([dx, dy]) => walkable(x + dx, y + dy));
          if (!edge) continue;
          spr = IMG.wall;
        } else spr = t === 2 ? IMG.stairs : ((x * 7 + y * 13) % 5 === 0 ? IMG.floor1 : IMG.floor0);
        g.drawImage(spr, vx * T, vy * T, T, T);
        if (!vis.has(k)) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(vx * T, vy * T, T, T); }
      }
      const inView = (x, y) => x >= cx && y >= cy && x < cx + VIEW_C && y < cy + VIEW_R;
      for (const it of G.items) {
        if (!vis.has(idx(it.x, it.y)) || !inView(it.x, it.y)) continue;
        g.drawImage(IMG[ITEM[it.id].spr], (it.x - cx) * T, (it.y - cy) * T, T, T);
      }
      const bob = Math.floor(now / 400) % 2;
      for (const m of G.mons) {
        if (!vis.has(idx(m.x, m.y)) || !inView(m.x, m.y)) continue;
        const sx = (m.x - cx) * T, sy = (m.y - cy) * T;
        g.drawImage(IMG[MON[m.k].spr], sx, sy - (m.awake && bob ? T / 8 : 0), T, T);
        if (m.hp < m.maxHp) {
          g.fillStyle = '#000'; g.fillRect(sx + T * 0.1, sy + T * 0.9, T * 0.8, T / 10);
          g.fillStyle = MON[m.k].boss ? PAL.p : PAL.r; g.fillRect(sx + T * 0.1, sy + T * 0.9, T * 0.8 * Math.max(0, m.hp / m.maxHp), T / 10);
        }
      }
      if (G.over !== 'dead') g.drawImage(IMG.hero, (G.p.x - cx) * T, (G.p.y - cy) * T, T, T);
      // walking target marker
      if (walking && walking.length) {
        const [tx, ty] = walking[walking.length - 1];
        if (inView(tx, ty)) { g.strokeStyle = PAL.c; g.lineWidth = Math.max(2, T / 16); g.strokeRect((tx - cx) * T + 2, (ty - cy) * T + 2, T - 4, T - 4); }
      }
      // effects
      fx = fx.filter((f) => now - f.t0 < (f.shot ? 180 : f.boom ? 350 : f.flash ? 220 : 700));
      for (const f of fx) {
        const a = (now - f.t0);
        if (f.flash) { g.fillStyle = `rgba(224,65,79,${0.35 * (1 - a / 220)})`; g.fillRect(0, 0, canvas.width, canvas.height); continue; }
        if (f.boom) {
          g.fillStyle = `rgba(255,159,58,${0.5 * (1 - a / 350)})`;
          g.beginPath(); g.arc((f.x - cx + 0.5) * T, (f.y - cy + 0.5) * T, T * (1 + a / 100), 0, Math.PI * 2); g.fill();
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
    }

    let idleTimer = null;
    function animate() {
      if (animating) return;
      animating = true;
      const loop = (now) => {
        draw(now);
        if (fx.length) requestAnimationFrame(loop); else animating = false;
      };
      requestAnimationFrame(loop);
    }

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
      descBtn.disabled = G.map[idx(p.x, p.y)] !== 2 || !!G.over;
      descBtn.classList.toggle('primary', !descBtn.disabled);
      draw();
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
    if (window.__ptTest) window.__ptTest.rogue = { get G() { return G; }, vis: () => vis, playerTurn, descend, endTurn, useItem, newRun, bfs, MON, ITEM };

    function start() {
      stage.querySelectorAll('.overlay').forEach((o) => o.remove());
      newRun(); save(); render();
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
