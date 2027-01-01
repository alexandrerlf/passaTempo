/* Campo Minado: classic mine-sweeping with a safe first tap, flag mode and long-press flags. */
PT.register({
  id: 'campo-minado',
  name: 'Campo Minado',
  emoji: '💣',
  music: 'think',
  desc: 'Abra o campo sem explodir nenhuma mina.',
  bestLabel() {
    const parts = [['easy', 'Fácil'], ['mid', 'Médio'], ['hard', 'Difícil']]
      .map(([k, n]) => { const v = PT.store.get('best:mines-' + k); return v != null ? n + ' ' + Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0') : null; })
      .filter(Boolean);
    return parts.length ? parts.join(' · ') : null;
  },
  mount(view, ctx) {
    const { el } = ctx;
    const LEVELS = {
      easy: { cols: 9, rows: 9, mines: 10, label: 'Fácil' },
      mid: { cols: 10, rows: 14, mines: 24, label: 'Médio' },
      hard: { cols: 12, rows: 20, mines: 50, label: 'Difícil' },
    };
    let level = ctx.store.get('mines-level', 'easy');
    let L, cells, started, over, flagMode = false, openCount, flags, t0, elapsed, tick;

    const minesEl = el('b'), timeEl = el('b', {}, '0:00');
    const flagBtn = el('button', { class: 'btn', onclick: () => { flagMode = !flagMode; flagBtn.classList.toggle('on', flagMode); flagBtn.textContent = flagMode ? '🚩 Bandeira' : '⛏️ Cavar'; } }, '⛏️ Cavar');
    const seg = el('div', { class: 'seg' }, Object.entries(LEVELS).map(([k, v]) => el('button', {
      class: k === level ? 'sel' : '', 'data-k': k,
      onclick: () => { level = k; ctx.store.set('mines-level', k); seg.querySelectorAll('button').forEach((b) => b.classList.toggle('sel', b.dataset.k === k)); reset(); },
    }, v.label)));
    const grid = el('div', { class: 'mines' });
    const stage = el('div', { class: 'stage' }, el('div', { class: 'mines-wrap' }, grid));

    view.append(
      el('div', { class: 'bar' }, seg, el('span', { class: 'spacer' }),
        el('button', { class: 'btn', onclick: () => reset() }, '↻')),
      el('div', { class: 'bar' },
        el('span', { class: 'pill' }, '💣 ', minesEl),
        el('span', { class: 'pill' }, '⏱ ', timeEl),
        el('span', { class: 'spacer' }), flagBtn),
      stage,
      el('p', { class: 'help' }, 'Toque para abrir. Segure (ou use o modo bandeira) para marcar. Toque num número para abrir os vizinhos.'));

    function cellSize() {
      const w = Math.min(grid.parentElement.clientWidth || 340, 612);
      return Math.max(24, Math.min(44, Math.floor((w - (L.cols - 1) * 2) / L.cols)));
    }

    function reset() {
      clearInterval(tick);
      stage.querySelectorAll('.overlay').forEach((o) => o.remove());
      L = LEVELS[level];
      started = false; over = false; openCount = 0; flags = 0; elapsed = 0;
      timeEl.textContent = '0:00';
      minesEl.textContent = L.mines;
      cells = [];
      grid.innerHTML = '';
      grid.style.setProperty('--cell', cellSize() + 'px');
      grid.style.gridTemplateColumns = `repeat(${L.cols}, var(--cell))`;
      for (let i = 0; i < L.cols * L.rows; i++) {
        const b = el('button', { class: 'c', 'data-i': i });
        cells.push({ mine: false, open: false, flag: false, n: 0, b });
        grid.append(b);
      }
    }

    const nb = (i) => {
      const x = i % L.cols, y = (i / L.cols) | 0, out = [];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < L.cols && ny < L.rows) out.push(ny * L.cols + nx);
      }
      return out;
    };

    function plant(safe) {
      const forbidden = new Set([safe, ...nb(safe)]);
      const spots = ctx.shuffle(cells.map((_, i) => i).filter((i) => !forbidden.has(i)));
      spots.slice(0, L.mines).forEach((i) => { cells[i].mine = true; });
      cells.forEach((c, i) => { c.n = nb(i).filter((j) => cells[j].mine).length; });
      started = true;
      t0 = Date.now();
      tick = setInterval(() => { elapsed = Math.floor((Date.now() - t0) / 1000); timeEl.textContent = ctx.fmtTime(elapsed); }, 500);
    }

    function paint(c) {
      const b = c.b;
      b.className = 'c' + (c.open ? ' open' : '') + (c.open && c.n && !c.mine ? ' n' + c.n : '');
      b.textContent = c.open ? (c.mine ? '💣' : (c.n || '')) : (c.flag ? '🚩' : '');
    }

    function open(i) {
      const stack = [i];
      while (stack.length) {
        const k = stack.pop();
        const c = cells[k];
        if (c.open || c.flag) continue;
        c.open = true; openCount++;
        paint(c);
        if (c.mine) return lose(k);
        if (c.n === 0) stack.push(...nb(k));
      }
      if (openCount === cells.length - L.mines) win();
    }

    function toggleFlag(i) {
      const c = cells[i];
      if (c.open || over) return;
      c.flag = !c.flag; flags += c.flag ? 1 : -1;
      minesEl.textContent = L.mines - flags;
      paint(c); ctx.buzz(20); ctx.sfx('select');
    }

    function chord(i) {
      const c = cells[i];
      const around = nb(i);
      if (around.filter((j) => cells[j].flag).length !== c.n) return;
      around.forEach((j) => { if (!over && !cells[j].open && !cells[j].flag) open(j); });
    }

    function tap(i) {
      if (over) return;
      const c = cells[i];
      if (!started) { plant(i); }
      if (c.open) { if (c.n) chord(i); return; }
      if (flagMode) return toggleFlag(i);
      if (!c.flag) open(i);
    }

    function lose(k) {
      over = true; clearInterval(tick);
      cells[k].b.classList.add('boom');
      cells.forEach((c) => {
        if (c.mine && !c.flag) { c.open = true; paint(c); }
        else if (!c.mine && c.flag) c.b.textContent = '❌';
      });
      cells[k].b.classList.add('boom');
      ctx.buzz(200); ctx.sfx('boom');
      ctx.shakeEl(grid);
      ctx.burst(cells[k].b, { n: 40, colors: ['#ff9f3a', '#ffd54a', '#e0414f', '#fff', '#555'], speed: 320, life: 0.9, size: 5 });
      setTimeout(() => ctx.overlay(stage, '💥 Boom!', 'Tente de novo.', [['Novo jogo', reset, true], ['Ver campo', () => {}]]), 500);
    }

    function win() {
      over = true; clearInterval(tick);
      elapsed = Math.floor((Date.now() - t0) / 1000);
      cells.forEach((c) => { if (c.mine && !c.flag) { c.flag = true; paint(c); } });
      minesEl.textContent = 0;
      const rec = ctx.record('mines-' + level, elapsed, true);
      ctx.confetti();
      ctx.overlay(stage, rec ? '🏆 Novo recorde!' : '🎉 Campo limpo!', 'Tempo: ' + ctx.fmtTime(elapsed), [['Novo jogo', reset, true]]);
    }

    // Pointer handling: long-press = flag.
    let pressTimer = null, pressIdx = -1, longFired = false;
    grid.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      const b = e.target.closest('.c'); if (!b) return;
      pressIdx = +b.dataset.i; longFired = false;
      clearTimeout(pressTimer);
      pressTimer = setTimeout(() => {
        longFired = true;
        if (!over && !cells[pressIdx].open) toggleFlag(pressIdx);
      }, 380);
    });
    const cancelPress = () => clearTimeout(pressTimer);
    grid.addEventListener('pointerleave', cancelPress);
    grid.addEventListener('pointercancel', cancelPress);
    grid.addEventListener('pointerup', (e) => {
      clearTimeout(pressTimer);
      if (e.button > 0) return;
      const b = e.target.closest('.c'); if (!b) return;
      if (longFired) return;
      if (+b.dataset.i === pressIdx) tap(pressIdx);
    });
    grid.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const b = e.target.closest('.c');
      if (b && !longFired) toggleFlag(+b.dataset.i);
    });
    ctx.onCleanup(() => { clearInterval(tick); clearTimeout(pressTimer); });

    reset();
  },
});
