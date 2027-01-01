/* Dobra: slide the board, equal tiles merge and double. Reach 2048 and keep going. */
PT.register({
  id: 'dobra',
  name: 'Dobra',
  emoji: '🧮',
  music: 'calm',
  desc: 'Deslize e junte números iguais até 2048.',
  bestLabel() { const b = PT.store.get('best:merge'); return b ? b + ' pontos' : null; },
  mount(view, ctx) {
    const { el } = ctx;
    const N = 4;
    let tiles, score, over, won, nextId, prev;

    const scoreEl = el('b', {}, '0'), bestEl = el('b', {}, ctx.best('merge') ?? 0);
    const board = el('div', { class: 'merge' });
    const stage = el('div', { class: 'stage' }, board);
    const undoBtn = el('button', { class: 'btn', onclick: undo, disabled: true }, '↶');
    view.append(
      el('div', { class: 'bar' },
        el('span', { class: 'pill' }, 'Pontos ', scoreEl),
        el('span', { class: 'pill' }, 'Recorde ', bestEl),
        el('span', { class: 'spacer' }), undoBtn,
        el('button', { class: 'btn', onclick: () => ctx.overlay(stage, 'Recomeçar?', null, [['Sim', () => reset(), true], ['Não', () => {}]]) }, '↻')),
      stage,
      el('p', { class: 'help' }, 'Deslize em qualquer direção (ou use as setas). Um desfazer por jogada.'));

    for (let i = 0; i < N * N; i++) board.append(el('div', { class: 'slot', style: pos(i % N, (i / N) | 0) }));

    function pos(x, y) { return `left:${2.4 + x * 24}%;top:${2.4 + y * 24}%`; }

    const COLORS = ['#F3E3C8', '#FFEFC4', '#FFD98A', '#FFB627', '#FF9E57', '#FF6B4A', '#F272B5', '#D45BA8', '#8B6FD8', '#6E57C9', '#3E9BE9', '#22B98A', '#0E6E4E'];
    function style(v) {
      const k = Math.log2(v) - 1;
      const bg = COLORS[Math.min(k, COLORS.length - 1)];
      const dark = k < 5; // tiles claros levam texto ameixa; os saturados, branco
      const size = v >= 1024 ? 'font-size:clamp(.9rem,5vw,1.5rem);' : v >= 128 ? 'font-size:clamp(1rem,6vw,1.8rem);' : '';
      return `background:${bg};color:${dark ? '#2E2440' : '#FFFDF8'};${size}`;
    }

    function spawn() {
      const occupied = new Set(tiles.map((t) => t.y * N + t.x));
      const free = [...Array(N * N).keys()].filter((i) => !occupied.has(i));
      if (!free.length) return;
      const i = free[Math.floor(Math.random() * free.length)];
      tiles.push({ id: nextId++, x: i % N, y: (i / N) | 0, v: Math.random() < 0.9 ? 2 : 4, fresh: true });
    }

    function save() { ctx.store.set('merge-state', { tiles, score, won, nextId }); }

    function reset() {
      stage.querySelectorAll('.overlay').forEach((o) => o.remove());
      tiles = []; score = 0; over = false; won = false; nextId = 1; prev = null;
      spawn(); spawn();
      save(); render();
    }

    function render() {
      scoreEl.textContent = score;
      undoBtn.disabled = !prev;
      const seen = new Set();
      for (const t of tiles) {
        seen.add(String(t.id));
        let d = board.querySelector(`[data-id="${t.id}"]`);
        if (!d) { d = el('div', { class: 'tile', 'data-id': t.id }); board.append(d); }
        d.setAttribute('style', pos(t.x, t.y) + ';' + style(t.v));
        d.textContent = t.v;
        if (t.merged || t.fresh) { d.classList.remove('pop'); void d.offsetWidth; d.classList.add('pop'); }
        if (t.merged) ctx.sfx('merge', Math.log2(t.v));
        if (t.merged && t.v >= 64) setTimeout(() => ctx.burst(d, { n: Math.min(30, 4 + Math.log2(t.v) * 2), speed: 90 + Math.log2(t.v) * 12 }), 90);
        t.merged = t.fresh = false;
      }
      board.querySelectorAll('.tile').forEach((d) => { if (!seen.has(d.dataset.id)) d.remove(); });
    }

    function move(dir) {
      if (over) return;
      const vec = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[dir];
      const snapshot = { tiles: tiles.map((t) => ({ ...t })), score };
      const grid = Array.from({ length: N }, () => new Array(N).fill(null));
      tiles.forEach((t) => { grid[t.y][t.x] = t; });
      const order = [...Array(N).keys()];
      if (vec[0] === 1) order.reverse();
      const orderY = [...Array(N).keys()];
      if (vec[1] === 1) orderY.reverse();
      let moved = false;
      const removed = new Set();
      for (const y of orderY) for (const x of order) {
        const t = grid[y][x];
        if (!t) continue;
        let cx = x, cy = y;
        while (true) {
          const nx = cx + vec[0], ny = cy + vec[1];
          if (nx < 0 || ny < 0 || nx >= N || ny >= N) break;
          const o = grid[ny][nx];
          if (!o) { grid[cy][cx] = null; grid[ny][nx] = t; cx = nx; cy = ny; continue; }
          if (o.v === t.v && !o.merged) {
            grid[cy][cx] = null;
            o.v *= 2; o.merged = true; score += o.v;
            removed.add(t.id);
            t.x = nx; t.y = ny; // slide into place, then vanish
            moved = true;
          }
          break;
        }
        if (!removed.has(t.id) && (t.x !== cx || t.y !== cy)) { t.x = cx; t.y = cy; moved = true; }
      }
      if (!moved) { tiles.forEach((t) => { t.merged = false; }); return; }
      prev = snapshot;
      ctx.sfx('move');
      // animate the absorbed tile sliding before removing it
      tiles.filter((t) => removed.has(t.id)).forEach((t) => {
        const d = board.querySelector(`[data-id="${t.id}"]`);
        if (d) { d.style.left = (2.4 + t.x * 24) + '%'; d.style.top = (2.4 + t.y * 24) + '%'; d.style.zIndex = 0; d.dataset.id = 'gone'; setTimeout(() => d.remove(), 110); }
      });
      tiles = tiles.filter((t) => !removed.has(t.id));
      spawn();
      if (ctx.record('merge', score)) bestEl.textContent = score;
      render(); save();
      if (!won && tiles.some((t) => t.v >= 2048)) {
        won = true; save();
        ctx.confetti(220);
        ctx.overlay(stage, '🎉 2048!', 'Você chegou lá. Quer continuar?', [['Continuar', () => {}, true], ['Novo jogo', reset]]);
      } else if (!canMove()) {
        over = true;
        ctx.store.del('merge-state');
        ctx.overlay(stage, 'Sem movimentos', score + ' pontos', [['Jogar de novo', reset, true], ['Desfazer', undo]]);
      }
    }

    function canMove() {
      if (tiles.length < N * N) return true;
      const g = {};
      tiles.forEach((t) => { g[t.x + ',' + t.y] = t.v; });
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const v = g[x + ',' + y];
        if (g[(x + 1) + ',' + y] === v || g[x + ',' + (y + 1)] === v) return true;
      }
      return false;
    }

    function undo() {
      if (!prev) return;
      stage.querySelectorAll('.overlay').forEach((o) => o.remove());
      tiles = prev.tiles; score = prev.score; prev = null; over = false;
      board.querySelectorAll('.tile').forEach((d) => d.remove());
      render(); save();
    }

    ctx.onSwipe(board, move, 20);
    ctx.onKey((e) => {
      const d = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' }[e.key];
      if (d) { e.preventDefault(); move(d); }
    });

    const saved = ctx.store.get('merge-state');
    if (saved && saved.tiles && saved.tiles.length) {
      ({ tiles, score, won, nextId } = saved); over = false; prev = null; render();
    } else reset();
  },
});
