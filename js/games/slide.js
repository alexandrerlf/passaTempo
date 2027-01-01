/* Quebra-cabeça deslizante: put the numbers back in order by sliding them into the gap. */
PT.register({
  id: 'deslizante',
  name: 'Deslizante',
  emoji: '🧩',
  music: 'think',
  desc: 'Deslize as peças até ordenar os números.',
  bestLabel() {
    const v = [3, 4, 5].map((n) => [n, PT.store.get('best:slide-' + n)]).filter(([, x]) => x != null);
    return v.length ? v.map(([n, x]) => `${n}×${n}: ${x}`).join(' · ') : null;
  },
  mount(view, ctx) {
    const { el } = ctx;
    let n = ctx.store.get('slide-n', 4);
    let tiles, moves, t0, tick, done;

    const movesEl = el('b', {}, '0'), timeEl = el('b', {}, '0:00'), bestEl = el('b');
    const board = el('div', { class: 'slide' });
    const stage = el('div', { class: 'stage' }, board);
    const seg = el('div', { class: 'seg' }, [3, 4, 5].map((k) => el('button', { 'data-n': k, onclick: () => { n = k; ctx.store.set('slide-n', k); reset(); } }, `${k}×${k}`)));
    view.append(
      el('div', { class: 'bar' }, seg, el('span', { class: 'spacer' }), el('button', { class: 'btn', onclick: () => reset() }, '↻ Embaralhar')),
      el('div', { class: 'bar' },
        el('span', { class: 'pill' }, 'Jogadas ', movesEl), el('span', { class: 'pill' }, '⏱ ', timeEl),
        el('span', { class: 'pill' }, 'Recorde ', bestEl)),
      stage,
      el('p', { class: 'help' }, 'Toque numa peça na mesma linha ou coluna do espaço vazio, ou deslize.'));

    function reset() {
      clearInterval(tick); t0 = null; done = false;
      stage.querySelectorAll('.overlay').forEach((o) => o.remove());
      seg.querySelectorAll('button').forEach((b) => b.classList.toggle('sel', +b.dataset.n === n));
      bestEl.textContent = ctx.best('slide-' + n) ?? '-';
      tiles = [...Array(n * n).keys()].map((i) => (i + 1) % (n * n)); // 0 is the gap, solved order
      // shuffle with random legal moves so it is always solvable
      let gap = n * n - 1, last = -1;
      for (let s = 0; s < n * n * 40; s++) {
        const opts = neighbors(gap).filter((x) => x !== last);
        const pick = opts[Math.floor(Math.random() * opts.length)];
        [tiles[gap], tiles[pick]] = [tiles[pick], tiles[gap]];
        last = gap; gap = pick;
      }
      if (solved()) return reset();
      moves = 0; movesEl.textContent = 0; timeEl.textContent = '0:00';
      board.innerHTML = '';
      for (let v = 1; v < n * n; v++) board.append(el('button', { class: 't', 'data-v': v, onclick: () => tapValue(v) }, v));
      render();
    }

    function neighbors(i) {
      const x = i % n, y = (i / n) | 0, out = [];
      if (x > 0) out.push(i - 1); if (x < n - 1) out.push(i + 1);
      if (y > 0) out.push(i - n); if (y < n - 1) out.push(i + n);
      return out;
    }
    const solved = () => tiles.every((v, i) => v === (i + 1) % (n * n));

    function render() {
      const size = 100 / n, pad = 1.2;
      tiles.forEach((v, i) => {
        if (!v) return;
        const b = board.querySelector(`[data-v="${v}"]`);
        const x = i % n, y = (i / n) | 0;
        b.style.left = `calc(${x * size}% + ${pad}%)`;
        b.style.top = `calc(${y * size}% + ${pad}%)`;
        b.style.width = b.style.height = `calc(${size}% - ${pad * 2}%)`;
        b.classList.toggle('ok', v === i + 1);
      });
    }

    // Slides every tile between the tapped one and the gap (row/column moves count as one move each tile).
    function tapIndex(i) {
      if (done) return;
      const g = tiles.indexOf(0);
      const gx = g % n, gy = (g / n) | 0, x = i % n, y = (i / n) | 0;
      let step;
      if (gy === y && gx !== x) step = x > gx ? 1 : -1;
      else if (gx === x && gy !== y) step = y > gy ? n : -n;
      else return;
      if (!t0) { t0 = Date.now(); tick = setInterval(() => { timeEl.textContent = ctx.fmtTime((Date.now() - t0) / 1000); }, 500); }
      let cur = g;
      ctx.sfx('move');
      while (cur !== i) { const nx = cur + step; tiles[cur] = tiles[nx]; tiles[nx] = 0; cur = nx; moves++; }
      movesEl.textContent = moves;
      render();
      if (solved()) win();
    }
    let lastSwipe = 0;
    const tapValue = (v) => { if (Date.now() - lastSwipe > 350) tapIndex(tiles.indexOf(v)); };

    function win() {
      done = true; clearInterval(tick);
      const secs = Math.floor((Date.now() - t0) / 1000);
      const rec = ctx.record('slide-' + n, moves, true);
      ctx.confetti();
      bestEl.textContent = ctx.best('slide-' + n);
      setTimeout(() => ctx.overlay(stage, rec ? '🏆 Novo recorde!' : '🎉 Resolvido!', `${moves} jogadas em ${ctx.fmtTime(secs)}`, [['De novo', reset, true]]), 250);
    }

    function swipe(dir) {
      // swipe moves the tile adjacent to the gap into it
      const g = tiles.indexOf(0), gx = g % n, gy = (g / n) | 0;
      const from = { left: gx < n - 1 ? g + 1 : -1, right: gx > 0 ? g - 1 : -1, up: gy < n - 1 ? g + n : -1, down: gy > 0 ? g - n : -1 }[dir];
      lastSwipe = Date.now();
      if (from >= 0) tapIndex(from);
    }
    ctx.onSwipe(board, swipe, 30);
    ctx.onKey((e) => {
      const d = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.key];
      if (d) { e.preventDefault(); swipe(d); }
    });
    ctx.onCleanup(() => clearInterval(tick));
    reset();
  },
});
