/* Lig 4: drop discs, line up four. Play against the computer (3 levels) or a friend. */
PT.register({
  id: 'lig4',
  name: 'Lig 4',
  emoji: '🟡',
  music: 'calm',
  desc: 'Alinhe 4 peças contra o computador ou um amigo.',
  bestLabel() {
    const w = PT.store.get('c4-wins', 0), l = PT.store.get('c4-losses', 0);
    return w || l ? `${w}V · ${l}D contra o PC` : null;
  },
  mount(view, ctx) {
    const { el } = ctx;
    const C = 7, R = 6;
    let mode = ctx.store.get('c4-mode', 'm');   // e, m, h (vs PC) or 2p
    let board, turn, over, busy, starter = 1, gen = 0;

    const turnEl = el('b');
    const scoreEl = el('span', { class: 'pill' });
    const grid = el('div', { class: 'c4' });
    const stage = el('div', { class: 'stage' }, grid);
    const seg = el('div', { class: 'seg' }, [['e', 'Fácil'], ['m', 'Médio'], ['h', 'Difícil'], ['2p', '2 jogadores']].map(([k, n]) =>
      el('button', { 'data-k': k, onclick: () => { mode = k; ctx.store.set('c4-mode', k); reset(); } }, n)));

    view.append(
      el('div', { class: 'bar' }, seg),
      el('div', { class: 'bar' }, el('span', { class: 'pill' }, 'Vez: ', turnEl), scoreEl, el('span', { class: 'spacer' }),
        el('button', { class: 'btn', onclick: () => reset() }, '↻')),
      stage,
      el('p', { class: 'help' }, 'Toque numa coluna para soltar a peça. Quem começa alterna a cada partida.'));

    const holes = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const h = el('button', { class: 'h', 'aria-label': 'coluna ' + (c + 1), onclick: () => human(c) });
      holes.push(h); grid.append(h);
    }

    const vsPC = () => mode !== '2p';

    function reset() {
      stage.querySelectorAll('.overlay').forEach((o) => o.remove());
      seg.querySelectorAll('button').forEach((b) => b.classList.toggle('sel', b.dataset.k === mode));
      board = Array.from({ length: R }, () => new Array(C).fill(0));
      over = false; busy = false; gen++;
      turn = starter; starter = 3 - starter;
      holes.forEach((h) => { h.className = 'h'; });
      updateInfo();
      if (vsPC() && turn === 2) { busy = true; const g = gen; setTimeout(() => pcMove(g), 400); }
    }

    function updateInfo() {
      const names = vsPC() ? { 1: 'Você 🟡', 2: 'PC 🔴' } : { 1: 'Amarelo 🟡', 2: 'Vermelho 🔴' };
      turnEl.textContent = names[turn];
      const w = ctx.store.get('c4-wins', 0), l = ctx.store.get('c4-losses', 0);
      scoreEl.textContent = vsPC() ? `${w}V · ${l}D` : '';
      scoreEl.hidden = !vsPC();
    }

    const rowFor = (b, c) => { for (let r = R - 1; r >= 0; r--) if (!b[r][c]) return r; return -1; };

    function winLine(b, p) {
      const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        if (b[r][c] !== p) continue;
        for (const [dr, dc] of dirs) {
          const line = [[r, c]];
          for (let k = 1; k < 4; k++) {
            const rr = r + dr * k, cc = c + dc * k;
            if (rr < 0 || rr >= R || cc < 0 || cc >= C || b[rr][cc] !== p) break;
            line.push([rr, cc]);
          }
          if (line.length === 4) return line;
        }
      }
      return null;
    }

    function drop(c) {
      const r = rowFor(board, c);
      if (r < 0) return false;
      board[r][c] = turn;
      const h = holes[r * C + c];
      h.className = 'h p' + turn + ' drop';
      ctx.buzz(10); ctx.sfx('drop');
      const line = winLine(board, turn);
      if (line) {
        over = true;
        line.forEach(([rr, cc]) => holes[rr * C + cc].classList.add('win'));
        if (!vsPC() || turn === 1) setTimeout(() => ctx.confetti(), 350);
        else { ctx.shakeEl(holes[0].parentElement); ctx.sfx('lose'); }
        let title;
        if (vsPC()) {
          const youWon = turn === 1;
          ctx.store.set(youWon ? 'c4-wins' : 'c4-losses', ctx.store.get(youWon ? 'c4-wins' : 'c4-losses', 0) + 1);
          title = youWon ? '🎉 Você venceu!' : '🤖 O PC venceu';
        } else title = (turn === 1 ? 'Amarelo' : 'Vermelho') + ' venceu!';
        updateInfo();
        setTimeout(() => ctx.overlay(stage, title, null, [['Jogar de novo', reset, true], ['Ver tabuleiro', () => {}]]), 600);
        return true;
      }
      if (board[0].every((x) => x)) {
        over = true;
        setTimeout(() => ctx.overlay(stage, 'Empate', null, [['Jogar de novo', reset, true]]), 400);
        return true;
      }
      turn = 3 - turn;
      updateInfo();
      return true;
    }

    function human(c) {
      if (over || busy) return;
      if (!drop(c)) return;
      if (!over && vsPC()) { busy = true; const g = gen; setTimeout(() => pcMove(g), 350); }
    }

    // ---------- AI: negamax with alpha-beta and a window-scoring heuristic ----------
    function scoreWindow(w, p) {
      const o = 3 - p;
      const mine = w.filter((x) => x === p).length, theirs = w.filter((x) => x === o).length, empty = 4 - mine - theirs;
      if (mine === 4) return 1000;
      if (mine === 3 && empty === 1) return 6;
      if (mine === 2 && empty === 2) return 2;
      if (theirs === 3 && empty === 1) return -5;
      return 0;
    }
    function evaluate(b, p) {
      let s = 0;
      for (let r = 0; r < R; r++) if (b[r][3] === p) s += 3;
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        if (c + 3 < C) s += scoreWindow([b[r][c], b[r][c + 1], b[r][c + 2], b[r][c + 3]], p);
        if (r + 3 < R) s += scoreWindow([b[r][c], b[r + 1][c], b[r + 2][c], b[r + 3][c]], p);
        if (r + 3 < R && c + 3 < C) s += scoreWindow([b[r][c], b[r + 1][c + 1], b[r + 2][c + 2], b[r + 3][c + 3]], p);
        if (r + 3 < R && c - 3 >= 0) s += scoreWindow([b[r][c], b[r + 1][c - 1], b[r + 2][c - 2], b[r + 3][c - 3]], p);
      }
      return s;
    }
    const ORDER = [3, 2, 4, 1, 5, 0, 6];
    function negamax(b, depth, alpha, beta, p) {
      const moves = ORDER.filter((c) => !b[0][c]);
      if (!moves.length) return 0;
      if (depth === 0) return evaluate(b, p) - evaluate(b, 3 - p);
      let best = -Infinity;
      for (const c of moves) {
        const r = rowFor(b, c);
        b[r][c] = p;
        let v;
        if (winLine(b, p)) v = 100000 + depth;
        else v = -negamax(b, depth - 1, -beta, -alpha, 3 - p);
        b[r][c] = 0;
        if (v > best) best = v;
        if (best > alpha) alpha = best;
        if (alpha >= beta) break;
      }
      return best;
    }
    function chooseMove() {
      const moves = ORDER.filter((c) => !board[0][c]);
      if (mode === 'e' && Math.random() < 0.45) return moves[Math.floor(Math.random() * moves.length)];
      const depth = { e: 2, m: 4, h: 6 }[mode];
      let bestC = moves[0], bestV = -Infinity;
      for (const c of moves) {
        const r = rowFor(board, c);
        board[r][c] = 2;
        const v = winLine(board, 2) ? 1e6 : -negamax(board, depth - 1, -Infinity, Infinity, 1) + (Math.random() * 0.5);
        board[r][c] = 0;
        if (v > bestV) { bestV = v; bestC = c; }
      }
      return bestC;
    }
    function pcMove(g) {
      if (g !== gen) return;
      if (over) { busy = false; return; }
      drop(chooseMove());
      busy = false;
    }

    ctx.onKey((e) => { if (/^[1-7]$/.test(e.key)) human(+e.key - 1); });
    reset();
  },
});
