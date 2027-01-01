/* Defesa — tower defense: build and upgrade towers along the road, survive 20 waves. */
PT.register({
  id: 'defesa',
  name: 'Defesa',
  emoji: '🏰',
  music: 'action',
  desc: 'Construa torres e segure 20 ondas de monstros.',
  bestLabel() { const b = PT.store.get('best:td-wave'); return b ? 'onda ' + b : null; },

  mount(view, ctx) {
    const { el } = ctx;
    const C = 9, R = 13, WAVES = 20;
    // Maps: 'S' start, 'E' exit, '-' road; the road is traced from S to E.
    // Roads are given as waypoints; the grid map is drawn from them.
    function fromWaypoints(pts) {
      const m = Array.from({ length: R }, () => new Array(C).fill('.'));
      for (let i = 1; i < pts.length; i++) {
        let [x, y] = pts[i - 1]; const [tx, ty] = pts[i];
        while (x !== tx || y !== ty) { m[y][x] = '-'; x += Math.sign(tx - x); y += Math.sign(ty - y); }
      }
      const [lx, ly] = pts[pts.length - 1]; m[ly][lx] = 'E';
      m[pts[0][1]][pts[0][0]] = 'S';
      return m.map((r) => r.join(''));
    }
    const MAPS = [
      { name: 'Campina', grass: '#2f6b3a', grass2: '#357a41', road: '#b8925a', m: fromWaypoints([[1, 0], [1, 2], [7, 2], [7, 5], [1, 5], [1, 8], [6, 8], [6, 12]]) },
      { name: 'Deserto', grass: '#b0874a', grass2: '#bb9252', road: '#7a5a34', m: fromWaypoints([[4, 0], [4, 2], [1, 2], [1, 6], [3, 6], [3, 4], [8, 4], [8, 9], [6, 9], [6, 8], [1, 8], [1, 11], [6, 11], [6, 12]]) },
      { name: 'Gelo', grass: '#8fb7cf', grass2: '#9cc3da', road: '#4d6b86', m: fromWaypoints([[0, 1], [7, 1], [7, 4], [1, 4], [1, 7], [7, 7], [7, 10], [2, 10], [2, 12]]) },
    ];
    const TOWERS = {
      arrow: { name: 'Arqueiros', icon: '🏹', cost: 50, color: '#8a6a3a', top: '#c9a15a', lv: [
        { r: 2.4, dmg: 6, rate: 0.55 }, { r: 2.7, dmg: 11, rate: 0.45 }, { r: 3.0, dmg: 18, rate: 0.35 }] },
      cannon: { name: 'Canhão', icon: '💣', cost: 90, color: '#4a4a5a', top: '#7a7a90', lv: [
        { r: 2.2, dmg: 14, rate: 1.6, splash: 0.9 }, { r: 2.4, dmg: 26, rate: 1.4, splash: 1.0 }, { r: 2.6, dmg: 44, rate: 1.2, splash: 1.2 }] },
      frost: { name: 'Gelo', icon: '❄️', cost: 70, color: '#3f6f9a', top: '#8fd3ff', lv: [
        { r: 2.0, dmg: 2, rate: 0.8, slow: 0.45, dur: 1.5 }, { r: 2.3, dmg: 4, rate: 0.7, slow: 0.35, dur: 2 }, { r: 2.6, dmg: 7, rate: 0.6, slow: 0.25, dur: 2.5 }] },
      bolt: { name: 'Raio', icon: '⚡', cost: 140, color: '#5b3a80', top: '#ffd54a', lv: [
        { r: 2.6, dmg: 20, rate: 1.1, chain: 3 }, { r: 2.9, dmg: 32, rate: 1.0, chain: 4 }, { r: 3.2, dmg: 50, rate: 0.9, chain: 5 }] },
    };
    const UPG = [0, 0.8, 1.3]; // upgrade cost multipliers (level 2, 3) relative to base cost
    const FOES = {
      slime: { hp: 36, speed: 0.9, gold: 5, color: '#5bd16b', size: 0.32 },
      runner: { hp: 22, speed: 1.75, gold: 4, color: '#ffd54a', size: 0.25 },
      tank: { hp: 140, speed: 0.55, gold: 12, color: '#8a83a8', size: 0.4, armor: 3 },
      bat: { hp: 28, speed: 1.35, gold: 6, color: '#c58bff', size: 0.28 },
      boss: { hp: 1300, speed: 0.42, gold: 100, color: '#e0414f', size: 0.5, armor: 6, boss: true },
    };

    // ---------- DOM ----------
    const goldEl = el('b', {}, '0'), livesEl = el('b', {}, '0'), waveEl = el('b', {}, '0');
    const canvas = el('canvas', { class: 'td-canvas' });
    const stage = el('div', { class: 'stage td-stage' }, canvas);
    const panel = el('div', { class: 'td-panel' });
    const waveBtn = el('button', { class: 'btn primary', onclick: () => startWave() }, '▶ Onda');
    const speedBtn = el('button', { class: 'btn', onclick: () => { speed = speed === 1 ? 2 : speed === 2 ? 3 : 1; speedBtn.textContent = speed + '×'; } }, '1×');
    view.append(
      el('div', { class: 'bar' },
        el('div', { class: 'pill' }, '🪙 ', goldEl), el('div', { class: 'pill' }, '❤️ ', livesEl), el('div', { class: 'pill' }, '🌊 ', waveEl),
        el('div', { class: 'spacer' }), speedBtn, waveBtn),
      stage, panel);

    // ---------- state ----------
    let S, path, speed = 1, sel = null, parts = [], shots = [], floaters = [];
    let mapIdx = ctx.store.get('td-map', 0);

    function tracePath(m) {
      let sx, sy;
      m.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'S') { sx = x; sy = y; } }));
      const pts = [[sx, sy]], seen = new Set([sx + ',' + sy]);
      let x = sx, y = sy;
      for (let guard = 0; guard < 200; guard++) {
        if (m[y][x] === 'E') break;
        const nxt = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx, y + dy])
          .find(([nx, ny]) => ny >= 0 && ny < R && nx >= 0 && nx < C && '-E'.includes(m[ny][nx]) && !seen.has(nx + ',' + ny));
        if (!nxt) break;
        [x, y] = nxt; seen.add(x + ',' + y); pts.push([x, y]);
      }
      return pts;
    }
    function newGame(mi = mapIdx) {
      mapIdx = mi; ctx.store.set('td-map', mi);
      const M = MAPS[mi];
      path = tracePath(M.m);
      const road = new Set(path.map(([x, y]) => x + ',' + y));
      S = { map: mi, gold: 120, lives: 20, wave: 0, towers: [], foes: [], spawnQ: [], running: false, over: false, road: [...road] };
      sel = null; parts = []; shots = []; floaters = [];
      stage.querySelector('.overlay')?.remove();
      hud(); renderPanel(); layout();
    }
    const isRoad = (x, y) => S.road.includes(x + ',' + y);
    const towerAt = (x, y) => S.towers.find((t) => t.x === x && t.y === y);

    function waveList(n) {
      // composition grows with the wave number; every 5th wave brings a tank pack, 10 and 20 a boss
      const list = [];
      const hpMul = 1 + (n - 1) * 0.24 + Math.max(0, n - 8) * 0.14;
      const add = (k, count, gap) => { for (let i = 0; i < count; i++) list.push({ k, gap, hpMul }); };
      add('slime', 5 + n, 0.8);
      if (n >= 3) add('runner', Math.floor(n * 0.8), 0.45);
      if (n >= 5) add('bat', Math.floor(n / 2), 0.6);
      if (n % 5 === 0 || n >= 12) add('tank', Math.floor(n / 4), 1.3);
      if (n % 10 === 0) add('boss', 1, 2);
      return list;
    }
    function startWave() {
      if (S.running || S.over) return;
      S.wave++; S.running = true;
      S.spawnQ = waveList(S.wave); S.spawnT = 0.5;
      ctx.sfx('door');
      floaters.push({ text: `ONDA ${S.wave}`, x: C / 2, y: R / 2, t0: performance.now(), big: true });
      hud();
    }
    function spawn(item) {
      const f = FOES[item.k];
      const hp = Math.round(f.hp * item.hpMul);
      S.foes.push({ k: item.k, hp, maxHp: hp, d: 0, slowT: 0, slow: 1, id: Math.random() });
    }
    function posOf(foe) {
      const i = Math.min(path.length - 2, Math.floor(foe.d));
      const t = foe.d - i;
      const [ax, ay] = path[i], [bx, by] = path[i + 1];
      return [ax + (bx - ax) * t + 0.5, ay + (by - ay) * t + 0.5];
    }

    function damage(foe, dmg) {
      const f = FOES[foe.k];
      const real = Math.max(1, dmg - (f.armor || 0));
      foe.hp -= real;
      if (foe.hp <= 0 && !foe.dead) {
        foe.dead = true;
        S.gold += f.gold;
        const [x, y] = posOf(foe);
        for (let i = 0; i < (f.boss ? 50 : 10); i++) {
          const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * (f.boss ? 5 : 3);
          parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, g: 6, life: 0.5 + Math.random() * 0.4, age: 0, c: Math.random() < 0.3 ? '#fff' : f.color, s: 0.09 });
        }
        floaters.push({ text: '+' + f.gold, x, y: y - 0.3, t0: performance.now(), gold: true });
        ctx.sfx(f.boss ? 'boom' : 'pop');
        if (f.boss) ctx.buzz(80);
        hud(); renderPanel(true);
      }
    }

    function update(dt) {
      if (S.over) return;
      // spawning
      if (S.running && S.spawnQ.length) {
        S.spawnT -= dt;
        if (S.spawnT <= 0) { const it = S.spawnQ.shift(); spawn(it); S.spawnT = it.gap; }
      }
      // movement
      for (const foe of S.foes) {
        if (foe.slowT > 0) { foe.slowT -= dt; if (foe.slowT <= 0) foe.slow = 1; }
        foe.d += FOES[foe.k].speed * foe.slow * dt;
        if (foe.d >= path.length - 1) {
          foe.dead = true; foe.leaked = true;
          S.lives -= FOES[foe.k].boss ? 5 : 1;
          ctx.sfx('hurt'); ctx.buzz(40); ctx.shakeEl(canvas);
          hud();
          if (S.lives <= 0) { S.lives = 0; lose(); return; }
        }
      }
      // towers
      for (const t of S.towers) {
        const T = TOWERS[t.type], st = T.lv[t.lv];
        t.cool -= dt;
        if (t.cool > 0) continue;
        const inRange = S.foes.filter((f) => !f.dead && Math.hypot(posOf(f)[0] - (t.x + 0.5), posOf(f)[1] - (t.y + 0.5)) <= st.r);
        if (!inRange.length) continue;
        // target the foe furthest along the road
        const target = inRange.sort((a, b) => b.d - a.d)[0];
        t.cool = st.rate;
        const [tx, ty] = posOf(target);
        t.aim = Math.atan2(ty - (t.y + 0.5), tx - (t.x + 0.5));
        if (t.type === 'arrow') { shots.push({ kind: 'arrow', x0: t.x + 0.5, y0: t.y + 0.4, target, t: 0, dur: 0.18, dmg: st.dmg }); ctx.sfx('shoot'); }
        else if (t.type === 'cannon') { shots.push({ kind: 'ball', x0: t.x + 0.5, y0: t.y + 0.4, tx, ty, t: 0, dur: 0.45, dmg: st.dmg, splash: st.splash }); ctx.sfx('place'); }
        else if (t.type === 'frost') {
          for (const f of inRange) { f.slow = Math.min(f.slow, st.slow); f.slowT = st.dur; damage(f, st.dmg); }
          shots.push({ kind: 'ring', x0: t.x + 0.5, y0: t.y + 0.5, r: st.r, t: 0, dur: 0.35 });
          ctx.sfx('flip');
        } else if (t.type === 'bolt') {
          const chain = [target];
          let cur = target;
          while (chain.length < st.chain) {
            const [cx, cy] = posOf(cur);
            const nx = S.foes.filter((f) => !f.dead && !chain.includes(f) && Math.hypot(posOf(f)[0] - cx, posOf(f)[1] - cy) < 1.6).sort((a, b) => Math.hypot(posOf(a)[0] - cx, posOf(a)[1] - cy) - Math.hypot(posOf(b)[0] - cx, posOf(b)[1] - cy))[0];
            if (!nx) break; chain.push(nx); cur = nx;
          }
          const pts = [[t.x + 0.5, t.y + 0.3], ...chain.map(posOf)];
          shots.push({ kind: 'zap', pts, t: 0, dur: 0.2 });
          chain.forEach((f, i) => damage(f, Math.round(st.dmg * Math.pow(0.8, i))));
          ctx.sfx('magic');
        }
      }
      // projectiles
      for (const s of shots) {
        s.t += dt;
        if (s.t >= s.dur && !s.done) {
          s.done = true;
          if (s.kind === 'arrow' && !s.target.dead) damage(s.target, s.dmg);
          if (s.kind === 'ball') {
            for (const f of S.foes) if (!f.dead && Math.hypot(posOf(f)[0] - s.tx, posOf(f)[1] - s.ty) <= s.splash) damage(f, s.dmg);
            for (let i = 0; i < 14; i++) { const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 2.5; parts.push({ x: s.tx, y: s.ty, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0, life: 0.35, age: 0, c: Math.random() < 0.5 ? '#ff9f3a' : '#ffd54a', s: 0.1 }); }
          }
        }
      }
      shots = shots.filter((s) => s.t < s.dur + 0.05);
      S.foes = S.foes.filter((f) => !f.dead);
      for (const q of parts) { q.age += dt; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; }
      parts = parts.filter((q) => q.age < q.life);
      // wave end
      if (S.running && !S.spawnQ.length && !S.foes.length) {
        S.running = false;
        const bonus = 15 + S.wave * 3;
        S.gold += bonus;
        ctx.record('td-wave', S.wave);
        floaters.push({ text: `+${bonus} bônus`, x: C / 2, y: R / 2, t0: performance.now(), gold: true, big: true });
        ctx.sfx('coin');
        if (S.wave >= WAVES) win();
        hud(); renderPanel(true); save();
      }
    }

    function lose() {
      S.over = true; ctx.sfx('lose'); save();
      ctx.store.del('td-state');
      setTimeout(() => ctx.overlay(stage, '🏚️ O castelo caiu', `Você resistiu até a onda ${S.wave} em ${MAPS[S.map].name}.`, [['Tentar de novo', () => newGame(), true], ['Outro mapa', showMaps]]), 500);
    }
    function win() {
      S.over = true; ctx.store.del('td-state');
      const stars = S.lives >= 18 ? 3 : S.lives >= 10 ? 2 : 1;
      const key = 'td-stars-' + S.map;
      if (stars > ctx.store.get(key, 0)) ctx.store.set(key, stars);
      ctx.confetti(200);
      setTimeout(() => ctx.overlay(stage, '🏰 Vitória!', `${MAPS[S.map].name}: 20 ondas com ${S.lives} vidas. ${'⭐'.repeat(stars)}`, [['Outro mapa', showMaps, true], ['De novo', () => newGame()]]), 700);
    }
    function showMaps() {
      stage.querySelector('.overlay')?.remove();
      ctx.overlay(stage, '🗺️ Escolha o mapa', null, MAPS.map((M, i) => [`${M.name} ${'⭐'.repeat(ctx.store.get('td-stars-' + i, 0))}`, () => newGame(i), i === mapIdx]));
    }

    function hud() {
      goldEl.textContent = S.gold; livesEl.textContent = S.lives; waveEl.textContent = `${S.wave}/${WAVES}`;
      waveBtn.disabled = S.running || S.over;
      waveBtn.textContent = S.running ? '⚔️ Em onda' : S.wave ? '▶ Próxima' : '▶ Começar';
    }
    function save() { if (!S.over && !S.running) ctx.store.set('td-state', { ...S, foes: [], spawnQ: [] }); }

    // ---------- build panel ----------
    function renderPanel(soft) {
      if (soft && !sel) return;
      panel.innerHTML = '';
      if (!sel) {
        panel.append(el('p', { class: 'hint', style: 'text-align:center;margin:4px 0' }, 'Toque num espaço vazio para construir uma torre. Toque numa torre para melhorar.'),
          el('div', { class: 'bar', style: 'justify-content:center' }, el('button', { class: 'btn', onclick: showMaps }, '🗺️ Mapas')));
        return;
      }
      const t = towerAt(sel.x, sel.y);
      if (!t) {
        panel.append(el('div', { class: 'td-build' }, Object.entries(TOWERS).map(([k, T]) => el('button', {
          class: 'td-opt' + (S.gold >= T.cost ? '' : ' poor'),
          onclick: () => build(k),
        }, el('span', { class: 'i' }, T.icon), el('b', {}, T.name), el('small', {}, '🪙 ' + T.cost)))));
      } else {
        const T = TOWERS[t.type], st = T.lv[t.lv];
        const upCost = t.lv < 2 ? Math.round(T.cost * UPG[t.lv + 1]) : null;
        const sellVal = Math.round(t.spent * 0.7);
        panel.append(el('div', { class: 'td-info' },
          el('span', { class: 'i' }, T.icon),
          el('div', {}, el('b', {}, `${T.name} nv ${t.lv + 1}`), el('small', {}, `dano ${st.dmg} · alcance ${st.r}` + (st.slow ? ` · lentidão ${Math.round((1 - st.slow) * 100)}%` : '') + (st.chain ? ` · ${st.chain} alvos` : ''))),
          upCost ? el('button', { class: 'btn' + (S.gold >= upCost ? ' primary' : ''), onclick: () => upgrade(t, upCost) }, `⬆️ ${upCost}`) : el('span', { class: 'pill' }, 'MÁX'),
          el('button', { class: 'btn', onclick: () => sell(t, sellVal) }, `💰 ${sellVal}`)));
      }
    }
    function build(k) {
      const T = TOWERS[k];
      if (S.gold < T.cost) { ctx.toast('Ouro insuficiente'); ctx.sfx('wrong'); return; }
      S.gold -= T.cost;
      S.towers.push({ type: k, x: sel.x, y: sel.y, lv: 0, cool: 0, spent: T.cost, aim: -Math.PI / 2 });
      ctx.sfx('place'); ctx.buzz(15);
      dust(sel.x, sel.y);
      hud(); renderPanel(); save();
    }
    function upgrade(t, cost) {
      if (S.gold < cost) { ctx.toast('Ouro insuficiente'); ctx.sfx('wrong'); return; }
      S.gold -= cost; t.lv++; t.spent += cost;
      ctx.sfx('level');
      for (let i = 0; i < 18; i++) parts.push({ x: t.x + 0.5 + (Math.random() - 0.5) * 0.8, y: t.y + 0.9, vx: 0, vy: -1 - Math.random() * 2, g: 0, life: 0.7, age: 0, c: Math.random() < 0.5 ? '#ffd54a' : '#fff', s: 0.08 });
      hud(); renderPanel(); save();
    }
    function sell(t, val) {
      S.gold += val; S.towers.splice(S.towers.indexOf(t), 1);
      ctx.sfx('coin'); dust(t.x, t.y); sel = null;
      hud(); renderPanel(); save();
    }
    function dust(x, y) {
      for (let i = 0; i < 14; i++) { const a = Math.random() * Math.PI * 2; parts.push({ x: x + 0.5, y: y + 0.8, vx: Math.cos(a) * 1.5, vy: Math.sin(a) * 0.6 - 0.5, g: 1, life: 0.5, age: 0, c: '#e9e4da', s: 0.08 }); }
    }

    // ---------- input ----------
    canvas.addEventListener('pointerdown', (e) => {
      const r = canvas.getBoundingClientRect();
      const x = Math.floor(((e.clientX - r.left) / r.width) * C), y = Math.floor(((e.clientY - r.top) / r.height) * R);
      if (x < 0 || y < 0 || x >= C || y >= R || S.over) return;
      if (isRoad(x, y)) { sel = null; renderPanel(); return; }
      sel = sel && sel.x === x && sel.y === y ? null : { x, y };
      ctx.sfx('tap'); renderPanel();
    });

    // ---------- rendering ----------
    const g = canvas.getContext('2d');
    let cs = 40, bg = null;
    function layout() {
      const dpr = window.devicePixelRatio || 1;
      const w = Math.min(stage.clientWidth || 340, 520);
      const availH = Math.max(300, window.innerHeight - stage.getBoundingClientRect().top - 150);
      cs = Math.floor(Math.min(w / C, availH / R)) * dpr;
      canvas.width = cs * C; canvas.height = cs * R;
      canvas.style.width = canvas.width / dpr + 'px'; canvas.style.height = canvas.height / dpr + 'px';
      bg = null;
    }
    function drawBg() {
      // pre-render terrain: grass tufts, road with edges, castle at the exit
      bg = document.createElement('canvas'); bg.width = canvas.width; bg.height = canvas.height;
      const b = bg.getContext('2d'), M = MAPS[S.map];
      for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) {
        b.fillStyle = (x + y) % 2 ? M.grass : M.grass2; b.fillRect(x * cs, y * cs, cs, cs);
        const h = (x * 73 + y * 151) % 7;
        if (!isRoad(x, y) && h < 3) { b.fillStyle = 'rgba(255,255,255,.12)'; b.fillRect(x * cs + cs * 0.2 * h + 4, y * cs + cs * 0.6, cs * 0.06, cs * 0.14); b.fillRect(x * cs + cs * 0.6, y * cs + cs * 0.25 * h + 4, cs * 0.06, cs * 0.12); }
      }
      b.lineCap = 'round'; b.lineJoin = 'round';
      const line = (w, c) => { b.strokeStyle = c; b.lineWidth = w; b.beginPath(); path.forEach(([x, y], i) => (i ? b.lineTo : b.moveTo).call(b, (x + 0.5) * cs, (y + 0.5) * cs)); b.stroke(); };
      line(cs * 0.86, 'rgba(0,0,0,.25)'); line(cs * 0.78, M.road); line(cs * 0.5, 'rgba(255,255,255,.07)');
      const [ex, ey] = path[path.length - 1];
      b.fillStyle = '#6b6488'; b.fillRect((ex + 0.15) * cs, (ey + 0.2) * cs, cs * 0.7, cs * 0.7);
      b.fillStyle = '#8a83a8'; for (let i = 0; i < 3; i++) b.fillRect((ex + 0.15 + i * 0.25) * cs, (ey + 0.08) * cs, cs * 0.18, cs * 0.18);
      b.fillStyle = '#3b3460'; b.fillRect((ex + 0.4) * cs, (ey + 0.55) * cs, cs * 0.2, cs * 0.35);
      b.fillStyle = '#e0414f'; b.fillRect((ex + 0.48) * cs, (ey - 0.25) * cs, cs * 0.2, cs * 0.12);
    }
    function draw(now) {
      if (!bg) drawBg();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(bg, 0, 0);
      // selection + range preview
      if (sel) {
        const t = towerAt(sel.x, sel.y);
        g.strokeStyle = '#fff'; g.lineWidth = Math.max(2, cs * 0.05); g.strokeRect(sel.x * cs + 2, sel.y * cs + 2, cs - 4, cs - 4);
        if (t) { const r = TOWERS[t.type].lv[t.lv].r; g.fillStyle = 'rgba(255,255,255,.1)'; g.strokeStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.arc((t.x + 0.5) * cs, (t.y + 0.5) * cs, r * cs, 0, 7); g.fill(); g.stroke(); }
      }
      // towers
      for (const t of S.towers) {
        const T = TOWERS[t.type], px = t.x * cs, py = t.y * cs;
        g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(px + cs / 2, py + cs * 0.86, cs * 0.36, cs * 0.12, 0, 0, 7); g.fill();
        g.fillStyle = T.color; g.fillRect(px + cs * 0.18, py + cs * 0.3, cs * 0.64, cs * 0.56);
        g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(px + cs * 0.18, py + cs * 0.72, cs * 0.64, cs * 0.14);
        for (let i = 0; i < 3; i++) { g.fillStyle = T.color; g.fillRect(px + cs * (0.18 + i * 0.24), py + cs * 0.18, cs * 0.16, cs * 0.14); }
        // rotating head
        g.save(); g.translate(px + cs / 2, py + cs * 0.46); g.rotate(t.aim + Math.PI / 2);
        g.fillStyle = T.top;
        if (t.type === 'cannon') g.fillRect(-cs * 0.09, -cs * 0.34, cs * 0.18, cs * 0.34);
        else if (t.type === 'arrow') { g.fillRect(-cs * 0.2, -cs * 0.05, cs * 0.4, cs * 0.08); g.fillRect(-cs * 0.03, -cs * 0.3, cs * 0.06, cs * 0.3); }
        else if (t.type === 'frost') { g.beginPath(); g.arc(0, 0, cs * 0.16 + Math.sin(now / 200) * cs * 0.02, 0, 7); g.fill(); }
        else { g.beginPath(); g.moveTo(0, -cs * 0.28); g.lineTo(cs * 0.12, 0); g.lineTo(-cs * 0.12, 0); g.fill(); }
        g.restore();
        for (let i = 0; i <= t.lv; i++) { g.fillStyle = '#ffd54a'; g.fillRect(px + cs * (0.28 + i * 0.16), py + cs * 0.78, cs * 0.1, cs * 0.06); }
      }
      // foes
      for (const f of S.foes) {
        const F = FOES[f.k], [x, y] = posOf(f), r = F.size * cs;
        const bob = Math.sin(now / 120 + f.id * 10) * cs * 0.03;
        g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x * cs, y * cs + r * 0.8, r * 0.9, r * 0.3, 0, 0, 7); g.fill();
        const fy = y * cs - (f.k === 'bat' ? cs * 0.2 : 0) + bob;
        g.fillStyle = f.slow < 1 ? '#a8e4ff' : F.color;
        if (f.k === 'bat') { g.beginPath(); g.moveTo(x * cs - r * 1.4, fy - r * (Math.sin(now / 60) > 0 ? 0.6 : -0.2)); g.lineTo(x * cs, fy); g.lineTo(x * cs + r * 1.4, fy - r * (Math.sin(now / 60) > 0 ? 0.6 : -0.2)); g.lineTo(x * cs, fy + r * 0.4); g.fill(); }
        g.beginPath(); g.arc(x * cs, fy, r, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(x * cs - r * 0.3, fy - r * 0.35, r * 0.35, 0, 7); g.fill();
        g.fillStyle = '#14121f'; g.fillRect(x * cs - r * 0.45, fy - r * 0.15, r * 0.25, r * 0.3); g.fillRect(x * cs + r * 0.2, fy - r * 0.15, r * 0.25, r * 0.3);
        if (F.armor) { g.strokeStyle = '#d8d3ea'; g.lineWidth = Math.max(1.5, cs * 0.04); g.beginPath(); g.arc(x * cs, fy, r + cs * 0.02, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
        if (f.hp < f.maxHp) {
          g.fillStyle = '#000'; g.fillRect(x * cs - r, fy - r - cs * 0.14, r * 2, cs * 0.07);
          g.fillStyle = F.boss ? '#c58bff' : '#5bd16b'; g.fillRect(x * cs - r, fy - r - cs * 0.14, r * 2 * Math.max(0, f.hp / f.maxHp), cs * 0.07);
        }
      }
      // shots
      for (const s of shots) {
        const k = Math.min(1, s.t / s.dur);
        if (s.kind === 'arrow') {
          const [tx, ty] = posOf(s.target); const x = s.x0 + (tx - s.x0) * k, y = s.y0 + (ty - s.y0) * k;
          g.strokeStyle = '#fff7e6'; g.lineWidth = Math.max(1.5, cs * 0.04); g.beginPath(); g.moveTo(x * cs, y * cs); g.lineTo((x - (tx - s.x0) * 0.15) * cs, (y - (ty - s.y0) * 0.15) * cs); g.stroke();
        } else if (s.kind === 'ball') {
          const x = s.x0 + (s.tx - s.x0) * k, y = s.y0 + (s.ty - s.y0) * k - Math.sin(k * Math.PI) * 0.8;
          g.fillStyle = '#14121f'; g.beginPath(); g.arc(x * cs, y * cs, cs * 0.1, 0, 7); g.fill();
        } else if (s.kind === 'ring') {
          g.strokeStyle = `rgba(168,228,255,${0.7 * (1 - k)})`; g.lineWidth = cs * 0.08; g.beginPath(); g.arc(s.x0 * cs, s.y0 * cs, s.r * cs * k, 0, 7); g.stroke();
        } else if (s.kind === 'zap') {
          g.strokeStyle = `rgba(255,232,120,${1 - k})`; g.lineWidth = Math.max(2, cs * 0.06); g.shadowColor = '#ffd54a'; g.shadowBlur = cs * 0.3;
          g.beginPath();
          s.pts.forEach(([x, y], i) => { if (!i) { g.moveTo(x * cs, y * cs); return; } const [px, py] = s.pts[i - 1]; for (let j = 1; j <= 4; j++) { const q = j / 4; g.lineTo((px + (x - px) * q + (j < 4 ? (Math.random() - 0.5) * 0.3 : 0)) * cs, (py + (y - py) * q + (j < 4 ? (Math.random() - 0.5) * 0.3 : 0)) * cs); } });
          g.stroke(); g.shadowBlur = 0;
        }
      }
      for (const q of parts) { g.globalAlpha = Math.max(0, 1 - q.age / q.life); g.fillStyle = q.c; g.fillRect(q.x * cs - q.s * cs / 2, q.y * cs - q.s * cs / 2, q.s * cs, q.s * cs); }
      g.globalAlpha = 1;
      floaters = floaters.filter((f) => now - f.t0 < 1000);
      for (const f of floaters) {
        const t = (now - f.t0) / 1000;
        g.globalAlpha = 1 - t * t; g.textAlign = 'center';
        g.font = `900 ${Math.round(cs * (f.big ? 0.7 : 0.35))}px system-ui, sans-serif`;
        g.lineWidth = cs * 0.08; g.strokeStyle = '#000';
        g.strokeText(f.text, f.x * cs, (f.y - t * 0.6) * cs); g.fillStyle = f.gold ? '#ffd54a' : '#fff'; g.fillText(f.text, f.x * cs, (f.y - t * 0.6) * cs);
        g.globalAlpha = 1;
      }
    }

    let raf = 0, last = 0;
    function frame(ts) {
      raf = requestAnimationFrame(frame);
      if (document.hidden) { last = 0; return; }
      const dt = Math.min(0.05, last ? (ts - last) / 1000 : 0);
      last = ts;
      const steps = speed;
      for (let i = 0; i < steps; i++) update(dt);
      draw(ts);
    }
    const onResize = () => layout();
    window.addEventListener('resize', onResize);
    ctx.onCleanup(() => { cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); save(); });
    window.__ptTest && (window.__tdNew = newGame, window.__ptTest.td = { get S() { return S; }, startWave, build: (k, x, y) => { sel = { x, y }; build(k); }, upgrade, TOWERS, MAPS, tracePath, update, setSpeed: (v) => { speed = v; } });

    const saved = ctx.store.get('td-state');
    requestAnimationFrame(() => {
      if (saved && saved.towers && !saved.over) {
        newGame(saved.map);
        Object.assign(S, saved, { foes: [], spawnQ: [], running: false });
        hud(); renderPanel();
      } else newGame();
      raf = requestAnimationFrame(frame);
    });
  },
});
