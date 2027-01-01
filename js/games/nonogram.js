/* Pixel — nonogram: fill cells by the row and column clues to reveal a drawing. */
PT.register({
  id: 'pixel',
  name: 'Pixel',
  emoji: '🖼️',
  music: 'think',
  desc: 'Pinte pela lógica dos números e revele desenhos.',
  bestLabel() { const s = PT.store.get('nono-solved', []); return s.length ? s.length + ' desenhos' : null; },

  mount(view, ctx) {
    const { el } = ctx;
    // '#' filled, '.' empty. Each drawing has a color for the final reveal.
    const P = [
      // 5x5
      { n: 'Coração', c: '#ff5c7a', g: ['.#.#.', '#####', '#####', '.###.', '..#..'] },
      { n: 'Casinha', c: '#ffb547', g: ['..#..', '.###.', '#####', '#.#.#', '#.###'] },
      { n: 'Seta', c: '#5ee0c1', g: ['..#..', '.###.', '#.#.#', '..#..', '..#..'] },
      { n: 'Sorriso', c: '#ffd54a', g: ['.#.#.', '.#.#.', '.....', '#...#', '.###.'] },
      { n: 'Taça', c: '#ffd54a', g: ['#####', '.###.', '..#..', '..#..', '.###.'] },
      { n: 'Sino', c: '#ffb547', g: ['..#..', '.###.', '.###.', '#####', '..#..'] },
      // 10x10
      { n: 'Avião', c: '#4ac7ff', g: ['....##....', '....##....', '...####...', '##########', '##########', '....##....', '....##....', '...####...', '..######..', '....##....'] },
      { n: 'Gato', c: '#ffb547', g: ['#........#', '##......##', '###....###', '##########', '#.##..##.#', '##########', '####..####', '###.##.###', '.########.', '..######..'] },
      { n: 'Árvore', c: '#7be07b', g: ['....##....', '...####...', '..######..', '.########.', '..######..', '.########.', '##########', '....##....', '....##....', '..######..'] },
      { n: 'Estrela', c: '#ffd54a', g: ['....##....', '....##....', '...####...', '##########', '.########.', '..######..', '..######..', '.###..###.', '.##....##.', '##......##'] },
      { n: 'Âncora', c: '#4f7bff', g: ['....##....', '...#..#...', '...#..#...', '....##....', '.########.', '....##....', '#...##...#', '##..##..##', '.########.', '...####...'] },
      { n: 'Nota musical', c: '#c58bff', g: ['....######', '....######', '....#....#', '....#....#', '....#....#', '....#....#', '.####..###', '#####.####', '#####.####', '.###...##.'] },
      { n: 'Xícara', c: '#f7a072', g: ['..#..#....', '...#..#...', '..#..#....', '..........', '########..', '########.#', '########.#', '#########.', '.######...', '##########'] },
      { n: 'Peixe', c: '#4fd1ff', g: ['..........', '...####...', '..######.#', '.##.#####.', '##########', '#########.', '.########.', '..######.#', '...####...', '..........'] },
      { n: 'Guarda-chuva', c: '#ff6b7a', g: ['....##....', '..######..', '.########.', '##########', '#.#.##.#.#', '....##....', '....##....', '....##....', '.#..##....', '..###.....'] },
      { n: 'Chave', c: '#ffd54a', g: ['.####.....', '##..##....', '#....#....', '#....#....', '##..######', '.####.####', '......#.##', '......#..#', '..........', '..........'] },
      { n: 'Cogumelo', c: '#ff5c6c', g: ['...####...', '.##.##.##.', '##########', '#.##..##.#', '##########', '.########.', '...#..#...', '...#..#...', '...####...', '..........'] },
      { n: 'Foguete', c: '#ff9c3a', g: ['....##....', '...####...', '...#..#...', '...####...', '...####...', '..######..', '.##.##.##.', '.#..##..#.', '....##....', '...#..#...'] },
      { n: 'Coroa', c: '#ffd54a', g: ['..........', '#...##...#', '##..##..##', '###.##.###', '##########', '##.####.##', '##########', '##########', '..........', '..........'] },
      { n: 'Sol', c: '#ffb547', g: ['#...##...#', '.#......#.', '...####...', '..######..', '#.######.#', '#.######.#', '..######..', '...####...', '.#......#.', '#...##...#'] },
      { n: 'Lua', c: '#ffe9a8', g: ['...####...', '..###.....', '.###......', '.###......', '####......', '####......', '.###......', '.####....#', '..#######.', '...#####..'] },
      { n: 'Barco', c: '#4ac7ff', g: ['....#.....', '....##....', '....###...', '....####..', '....#####.', '....#.....', '##########', '.########.', '..######..', '..........'] },
      // 15x15
      { n: 'Coqueiro', c: '#5bd16b', g: [
        '...#####.......', '.##.....###....', '#...#####..##..', '..##.###.##..#.', '.#..##.#...#...', '....#..#....#..', '.......#.......', '.......##......', '........#......', '........#......', '........##.....', '.........#.....', '.........#.....', '.....#######...', '..###########..'] },
      { n: 'Jato', c: '#4ac7ff', g: [
        '.......#.......', '......###......', '......###......', '......###......', '.....#####.....', '....#######....', '..###########..', '###############', '##....###....##', '......###......', '......###......', '......###......', '.....#####.....', '....###.###....', '.......#.......'] },
      { n: 'Caveira', c: '#e9e4da', g: [
        '....#######....', '..###########..', '.#############.', '.#############.', '###...###...###', '##.....#.....##', '##.....#.....##', '###...###...###', '.######.######.', '..####...####..', '...#########...', '...#.#.#.#.#...', '...#########...', '....#.#.#.#....', '...............'] },
      { n: 'Tartaruga', c: '#7be07b', g: [
        '...............', '.....#####.....', '...##.#.#.##...', '..#.#.#.#.#.#..', '.#.#########.#.', '.##.#.#.#.#.##.', '#.###########.#', '###.#.#.#.#.###', '#.#.#.#.#.#.###', '.#############.', '..##.......##..', '..##.......##..', '...............', '...............', '...............'] },
    ];

    let S = ctx.store.get('nono-state');
    const solved = new Set(ctx.store.get('nono-solved', []));
    let mode = 1; // 1 = fill, 2 = mark X
    let history = [];

    const canvas = el('canvas', { class: 'nono-canvas' });
    const stage = el('div', { class: 'stage nono-stage' }, canvas);
    const titleEl = el('b', {}, '');
    const timeEl = el('b', {}, '0:00');
    const modeBtn = el('button', { class: 'btn on', onclick: () => setMode(mode === 1 ? 2 : 1) }, '■ Pintar');
    const undoBtn = el('button', { class: 'btn', onclick: () => undo() }, '↶');
    view.append(
      el('div', { class: 'bar' },
        el('button', { class: 'btn', onclick: () => showGallery() }, '🖼️ Desenhos'),
        el('div', { class: 'pill' }, titleEl), el('div', { class: 'pill' }, '⏱ ', timeEl)),
      stage,
      el('div', { class: 'bar', style: 'justify-content:center' }, modeBtn, undoBtn,
        el('button', { class: 'btn', onclick: () => hint() }, '💡'),
        el('button', { class: 'btn', onclick: () => { if (confirm('Limpar o quadro?')) { S.cells.fill(0); history = []; save(); draw(); } } }, '🧹')),
      el('p', { class: 'hint', style: 'text-align:center' }, 'Os números dizem quantos quadrados seguidos são pintados em cada linha e coluna, na ordem. Arraste para pintar vários.'));

    function setMode(m) { mode = m; modeBtn.textContent = m === 1 ? '■ Pintar' : '✕ Marcar'; modeBtn.classList.toggle('on', m === 1); ctx.sfx('select'); }

    const clues = (line) => { const r = []; let k = 0; for (const v of line) { if (v) k++; else if (k) { r.push(k); k = 0; } } if (k) r.push(k); return r.length ? r : [0]; };
    const rowOf = (arr, n, y) => arr.slice(y * n, y * n + n);
    const colOf = (arr, n, x) => Array.from({ length: n }, (_, y) => arr[y * n + x]);

    function randomPuzzle(n) {
      // a random but pleasant blob: smoothed noise so clues aren't all 1s
      let a = Array.from({ length: n * n }, () => Math.random() < 0.55 ? 1 : 0);
      for (let it = 0; it < 2; it++) a = a.map((_, i) => {
        const x = i % n, y = (i / n) | 0; let s = 0, c = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < n && Y < n) { s += a[Y * n + X]; c++; } }
        return s / c > 0.5 ? 1 : 0;
      });
      if (!a.some(Boolean)) a[0] = 1;
      const g = []; for (let y = 0; y < n; y++) g.push(a.slice(y * n, y * n + n).map((v) => (v ? '#' : '.')).join(''));
      return { n: 'Surpresa ' + n + '×' + n, c: ['#4ac7ff', '#ff9c3a', '#7be07b', '#c58bff'][Math.floor(Math.random() * 4)], g, random: true };
    }

    function load(p, idx) {
      const n = p.g.length;
      const sol = p.g.join('').split('').map((ch) => (ch === '#' ? 1 : 0));
      S = { idx, name: p.n, color: p.c, n, sol, g: p.g, cells: new Array(n * n).fill(0), time: 0, done: false, random: !!p.random };
      history = []; save(); start();
    }
    const save = () => S && ctx.store.set('nono-state', S);
    let tick = null;
    function start() {
      clearInterval(tick);
      stage.querySelector('.overlay')?.remove();
      titleEl.textContent = S.done || S.random ? S.name : `${S.n}×${S.n} #${S.idx + 1}`;
      tick = setInterval(() => { if (!S.done && !document.hidden) { S.time++; timeEl.textContent = ctx.fmtTime(S.time); if (S.time % 5 === 0) save(); } }, 1000);
      timeEl.textContent = ctx.fmtTime(S.time);
      layout();
    }
    ctx.onCleanup(() => { clearInterval(tick); save(); });

    function showGallery() {
      stage.querySelector('.overlay')?.remove();
      const o = el('div', { class: 'overlay nono-gallery' });
      const groups = [[5, 'Pequenos 5×5'], [10, 'Médios 10×10'], [15, 'Grandes 15×15']];
      o.append(el('h2', {}, '🖼️ Desenhos'));
      for (const [n, label] of groups) {
        o.append(el('h3', {}, label));
        o.append(el('div', { class: 'nono-thumbs' }, P.map((p, i) => [p, i]).filter(([p]) => p.g.length === n).map(([p, i]) => {
          const done = solved.has(p.n);
          const cv = el('canvas', { width: n, height: n });
          const g2 = cv.getContext('2d');
          if (done) p.g.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') { g2.fillStyle = p.c; g2.fillRect(x, y, 1, 1); } }));
          return el('button', { class: 'nono-thumb' + (done ? ' done' : ''), onclick: () => { o.remove(); load(p, i); } }, cv, el('span', {}, done ? p.n : '?'));
        })));
      }
      o.append(el('h3', {}, 'Aleatório'), el('div', { class: 'bar', style: 'justify-content:center' },
        [5, 10, 15].map((n) => el('button', { class: 'btn', onclick: () => { o.remove(); load(randomPuzzle(n), -1); } }, `🎲 ${n}×${n}`))));
      o.append(el('button', { class: 'btn', style: 'margin-top:10px', onclick: () => o.remove() }, 'Fechar'));
      stage.append(o);
    }

    // ---------- rendering ----------
    const g = canvas.getContext('2d');
    let cs = 20, dpr = 1, offX = 0, offY = 0, reveal = null;
    function geometry() {
      const rows = Array.from({ length: S.n }, (_, y) => clues(rowOf(S.sol, S.n, y)));
      const cols = Array.from({ length: S.n }, (_, x) => clues(colOf(S.sol, S.n, x)));
      const maxR = Math.max(...rows.map((r) => r.length)), maxC = Math.max(...cols.map((c) => c.length));
      return { rows, cols, maxR, maxC };
    }
    let G = null;
    function layout() {
      if (!S) return;
      G = geometry();
      dpr = window.devicePixelRatio || 1;
      const w = Math.min(stage.clientWidth || 340, 560);
      const clueW = G.maxR * 0.62 + 0.4, clueH = G.maxC * 0.62 + 0.4;
      const cssCs = Math.floor(w / (S.n + clueW));
      cs = cssCs * dpr;
      offX = Math.round(clueW * cs); offY = Math.round(clueH * cs);
      canvas.width = offX + cs * S.n + 2; canvas.height = offY + cs * S.n + 2;
      canvas.style.width = canvas.width / dpr + 'px'; canvas.style.height = canvas.height / dpr + 'px';
      draw();
    }
    function lineOk(kind, i) {
      const line = kind === 'r' ? rowOf(S.cells, S.n, i) : colOf(S.cells, S.n, i);
      return clues(line.map((v) => (v === 1 ? 1 : 0))).join() === (kind === 'r' ? G.rows[i] : G.cols[i]).join();
    }
    function draw() {
      const css = getComputedStyle(document.documentElement);
      const text = css.getPropertyValue('--text').trim() || '#fff', muted = css.getPropertyValue('--muted').trim() || '#999';
      const panel = css.getPropertyValue('--panel').trim() || '#1f1c30', line = css.getPropertyValue('--line').trim() || '#3a3556';
      const accent = css.getPropertyValue('--accent').trim() || '#ffb547';
      g.clearRect(0, 0, canvas.width, canvas.height);
      const n = S.n, fs = Math.round(cs * 0.5);
      g.font = `700 ${fs}px system-ui, sans-serif`; g.textBaseline = 'middle';
      // clues
      for (let y = 0; y < n; y++) {
        const ok = lineOk('r', y), r = G.rows[y];
        if (hover && hover[1] === y) { g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(0, offY + y * cs, offX, cs); }
        g.fillStyle = ok ? muted : text; g.globalAlpha = ok ? 0.45 : 1; g.textAlign = 'center';
        r.forEach((v, i) => g.fillText(v, offX - (r.length - i) * cs * 0.62 - cs * 0.05 + cs * 0.31, offY + (y + 0.5) * cs));
        g.globalAlpha = 1;
      }
      for (let x = 0; x < n; x++) {
        const ok = lineOk('c', x), c = G.cols[x];
        if (hover && hover[0] === x) { g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(offX + x * cs, 0, cs, offY); }
        g.fillStyle = ok ? muted : text; g.globalAlpha = ok ? 0.45 : 1; g.textAlign = 'center';
        c.forEach((v, i) => g.fillText(v, offX + (x + 0.5) * cs, offY - (c.length - i) * cs * 0.62 + cs * 0.22));
        g.globalAlpha = 1;
      }
      // grid
      g.fillStyle = panel; g.fillRect(offX, offY, cs * n, cs * n);
      const rt = reveal ? Math.min(1, (performance.now() - reveal) / 900) : S.done ? 1 : 0;
      for (let i = 0; i < n * n; i++) {
        const x = i % n, y = (i / n) | 0, px = offX + x * cs, py = offY + y * cs, v = S.cells[i];
        if (v === 1 || (rt && S.sol[i])) {
          const delay = (x + y) / (2 * n);
          const k = rt ? Math.max(0, Math.min(1, (rt - delay * 0.6) * 2.5)) : 0;
          g.fillStyle = k ? S.color : text;
          if (k && k < 1) g.globalAlpha = 0.5 + k / 2;
          const pad = k ? 0 : Math.max(1, cs * 0.06);
          g.fillRect(px + pad, py + pad, cs - 2 * pad, cs - 2 * pad);
          g.globalAlpha = 1;
        } else if (v === 2 && !rt) {
          g.strokeStyle = muted; g.lineWidth = Math.max(1, cs * 0.07);
          const m = cs * 0.28; g.beginPath(); g.moveTo(px + m, py + m); g.lineTo(px + cs - m, py + cs - m); g.moveTo(px + cs - m, py + m); g.lineTo(px + m, py + cs - m); g.stroke();
        }
      }
      if (!rt) {
        g.strokeStyle = line; g.lineWidth = 1;
        for (let k = 0; k <= n; k++) {
          const bold = k % 5 === 0;
          g.strokeStyle = bold ? accent : line; g.globalAlpha = bold ? 0.6 : 1; g.lineWidth = bold ? Math.max(1.5, dpr * 1.2) : 1;
          g.beginPath(); g.moveTo(offX + k * cs + 0.5, offY); g.lineTo(offX + k * cs + 0.5, offY + n * cs); g.stroke();
          g.beginPath(); g.moveTo(offX, offY + k * cs + 0.5); g.lineTo(offX + n * cs, offY + k * cs + 0.5); g.stroke();
          g.globalAlpha = 1;
        }
      }
    }

    // ---------- input: tap or drag along a row/column ----------
    let drag = null, hover = null;
    function cellAt(e) {
      const r = canvas.getBoundingClientRect(), sx = canvas.width / r.width;
      const x = Math.floor(((e.clientX - r.left) * sx - offX) / cs), y = Math.floor(((e.clientY - r.top) * sx - offY) / cs);
      return x >= 0 && y >= 0 && x < S.n && y < S.n ? [x, y] : null;
    }
    function paint(x, y) {
      const i = y * S.n + x;
      if (S.cells[i] === drag.to) return;
      if (drag.to !== 0 && S.cells[i] !== 0 && S.cells[i] !== drag.from) return; // don't overwrite the other mark
      drag.changes.push([i, S.cells[i]]);
      S.cells[i] = drag.to;
      ctx.sfx(drag.to === 1 ? 'tap' : 'tick');
    }
    canvas.addEventListener('pointerdown', (e) => {
      if (S.done) return;
      const c = cellAt(e); if (!c) return;
      e.preventDefault(); canvas.setPointerCapture(e.pointerId);
      const cur = S.cells[c[1] * S.n + c[0]];
      drag = { x: c[0], y: c[1], axis: null, from: cur, to: cur === mode ? 0 : mode, changes: [] };
      hover = c; paint(c[0], c[1]); draw();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const c = cellAt(e); if (!c) return;
      if (!drag.axis && (c[0] !== drag.x || c[1] !== drag.y)) drag.axis = Math.abs(c[0] - drag.x) >= Math.abs(c[1] - drag.y) ? 'x' : 'y';
      const x = drag.axis === 'y' ? drag.x : c[0], y = drag.axis === 'x' ? drag.y : c[1];
      const [a, b] = drag.axis === 'x' ? [Math.min(drag.x, x), Math.max(drag.x, x)] : [Math.min(drag.y, y), Math.max(drag.y, y)];
      for (let k = a; k <= b; k++) drag.axis === 'x' ? paint(k, drag.y) : paint(drag.x, k);
      hover = [x, y]; draw();
    });
    canvas.addEventListener('pointerup', () => {
      if (!drag) return;
      if (drag.changes.length) history.push(drag.changes);
      if (history.length > 200) history.shift();
      drag = null; hover = null; save(); draw(); check();
    });
    function undo() {
      const h = history.pop(); if (!h || S.done) return;
      for (const [i, v] of h.reverse()) S.cells[i] = v;
      ctx.sfx('move'); save(); draw();
    }
    function hint() {
      if (S.done) return;
      const wrong = [];
      for (let i = 0; i < S.cells.length; i++) if ((S.cells[i] === 1) !== (S.sol[i] === 1)) wrong.push(i);
      if (!wrong.length) return;
      const i = wrong[Math.floor(Math.random() * wrong.length)];
      history.push([[i, S.cells[i]]]);
      S.cells[i] = S.sol[i] ? 1 : 2; S.time += 20;
      ctx.toast('Uma casa revelada (+20 s)'); ctx.sfx('magic');
      save(); draw(); check();
    }
    function check() {
      const n = S.n;
      for (let y = 0; y < n; y++) if (!lineOk('r', y)) return;
      for (let x = 0; x < n; x++) if (!lineOk('c', x)) return;
      // all clues satisfied: solved (any valid picture counts)
      S.done = true; clearInterval(tick);
      if (!S.random) { solved.add(S.name); ctx.store.set('nono-solved', [...solved]); }
      const rec = ctx.record('nono-time-' + S.n, S.time, true);
      save();
      titleEl.textContent = S.name;
      reveal = performance.now();
      const anim = () => { draw(); if (performance.now() - reveal < 1000) requestAnimationFrame(anim); else { reveal = null; draw(); } };
      requestAnimationFrame(anim);
      ctx.sfx('win'); ctx.confetti(100);
      setTimeout(() => ctx.overlay(stage, '🎨 ' + S.name + '!', `${S.n}×${S.n} em ${ctx.fmtTime(S.time)}` + (rec ? ' · 🏆 recorde' : ''),
        [['Próximo', nextPuzzle, true], ['Desenhos', showGallery]]), 1300);
    }
    function nextPuzzle() {
      const i = P.findIndex((p) => !solved.has(p.n) && p.g.length >= (S.n || 5));
      const j = i >= 0 ? i : P.findIndex((p) => !solved.has(p.n));
      if (j >= 0) load(P[j], j); else load(randomPuzzle(10), -1);
    }

    const onResize = () => layout();
    window.addEventListener('resize', onResize);
    ctx.onCleanup(() => window.removeEventListener('resize', onResize));
    window.__ptTest && (window.__ptTest.nono = { get S() { return S; }, P, clues, check: () => check(), load });

    requestAnimationFrame(() => {
      if (S && S.cells && !S.done) start();
      else { const i = P.findIndex((p) => !solved.has(p.n)); load(P[i >= 0 ? i : 0], i >= 0 ? i : 0); }
    });
  },
});
