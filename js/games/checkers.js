/* Damas (regras brasileiras): peças comem para trás, dama voa, captura obrigatória e lei da maioria. */
PT.register({
  id: 'damas',
  name: 'Damas',
  emoji: '⚪',
  music: 'think',
  desc: 'Regras brasileiras, contra o computador ou um amigo.',
  bestLabel() {
    const w = PT.store.get('dama-wins', 0), l = PT.store.get('dama-losses', 0);
    return w || l ? `${w}V · ${l}D contra o PC` : null;
  },
  mount(view, ctx) {
    const { el } = ctx;

    // ================= engine =================
    // board: '' | 'w' | 'W' (white king) | 'b' | 'B'. Row 0 is the top. White starts at the bottom and moves first.
    const RC = (s) => [s >> 3, s & 7];
    const on = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
    const DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    const side = (p) => (p ? p.toLowerCase() : null);
    const isKing = (p) => p === 'W' || p === 'B';

    function initial() {
      const b = new Array(64).fill('');
      for (let s = 0; s < 64; s++) {
        const [r, c] = RC(s);
        if ((r + c) % 2 === 1) { if (r < 3) b[s] = 'b'; else if (r > 4) b[s] = 'w'; }
      }
      return { b, turn: 'w', quiet: 0 };
    }

    function capturesFrom(b, s, p) {
      const me = side(p), out = [];
      const board = b.slice(); board[s] = '';
      const dfs = (at, path, caps) => {
        const [r, c] = RC(at);
        let extended = false;
        for (const [dr, dc] of DIRS) {
          if (isKing(p)) {
            let rr = r + dr, cc = c + dc;
            while (on(rr, cc) && !board[rr * 8 + cc]) { rr += dr; cc += dc; }
            if (!on(rr, cc)) continue;
            const mid = rr * 8 + cc;
            if (side(board[mid]) === me || caps.includes(mid)) continue;
            rr += dr; cc += dc;
            while (on(rr, cc) && !board[rr * 8 + cc]) {
              const land = rr * 8 + cc;
              extended = true;
              dfs(land, path.concat(land), caps.concat(mid));
              rr += dr; cc += dc;
            }
          } else {
            const mr = r + dr, mc = c + dc, lr = r + 2 * dr, lc = c + 2 * dc;
            if (!on(lr, lc)) continue;
            const mid = mr * 8 + mc, land = lr * 8 + lc;
            if (!board[mid] || side(board[mid]) === me || caps.includes(mid) || board[land]) continue;
            extended = true;
            dfs(land, path.concat(land), caps.concat(mid));
          }
        }
        if (!extended && caps.length) out.push({ path, caps });
      };
      dfs(s, [s], []);
      return out;
    }

    function genMoves(st) {
      const { b, turn } = st;
      let caps = [];
      for (let s = 0; s < 64; s++) if (side(b[s]) === turn) caps = caps.concat(capturesFrom(b, s, b[s]));
      if (caps.length) {
        const max = Math.max(...caps.map((m) => m.caps.length));
        return caps.filter((m) => m.caps.length === max);
      }
      const out = [];
      const fwd = turn === 'w' ? -1 : 1;
      for (let s = 0; s < 64; s++) {
        const p = b[s];
        if (side(p) !== turn) continue;
        const [r, c] = RC(s);
        for (const [dr, dc] of DIRS) {
          if (isKing(p)) {
            let rr = r + dr, cc = c + dc;
            while (on(rr, cc) && !b[rr * 8 + cc]) { out.push({ path: [s, rr * 8 + cc], caps: [] }); rr += dr; cc += dc; }
          } else if (dr === fwd && on(r + dr, c + dc) && !b[(r + dr) * 8 + c + dc]) {
            out.push({ path: [s, (r + dr) * 8 + c + dc], caps: [] });
          }
        }
      }
      return out;
    }

    function apply(st, m) {
      const b = st.b.slice();
      const from = m.path[0], to = m.path[m.path.length - 1];
      let p = b[from];
      b[from] = '';
      m.caps.forEach((s) => { b[s] = ''; });
      if (p === 'w' && to >> 3 === 0) p = 'W';
      if (p === 'b' && to >> 3 === 7) p = 'B';
      b[to] = p;
      const quiet = isKing(st.b[from]) && !m.caps.length ? st.quiet + 1 : 0;
      return { b, turn: st.turn === 'w' ? 'b' : 'w', quiet };
    }

    function evaluate(st) {
      let s = 0;
      for (let i = 0; i < 64; i++) {
        const p = st.b[i];
        if (!p) continue;
        const [r, c] = RC(i);
        let v;
        if (isKing(p)) v = 320;
        else {
          const adv = p === 'w' ? 7 - r : r;
          v = 100 + adv * 4 + (c > 1 && c < 6 ? 4 : 0) + ((p === 'w' && r === 7) || (p === 'b' && r === 0) ? 6 : 0);
        }
        s += side(p) === 'w' ? v : -v;
      }
      return st.turn === 'w' ? s : -s;
    }

    const WIN = 100000;
    let deadline = 0, aborted = false, nodes = 0;
    function negamax(st, depth, alpha, beta, ply) {
      if ((++nodes & 511) === 0 && Date.now() > deadline) aborted = true;
      if (aborted) return 0;
      if (st.quiet >= 40) return 0;
      const ms = genMoves(st);
      if (!ms.length) return -WIN + ply;
      if (depth <= 0 && !ms[0].caps.length) return evaluate(st);
      if (depth <= -6) return evaluate(st); // keep resolving captures, but not forever
      ms.sort((a, z) => z.caps.length - a.caps.length);
      for (const m of ms) {
        const v = -negamax(apply(st, m), depth - 1, -beta, -alpha, ply + 1);
        if (aborted) return 0;
        if (v >= beta) return beta;
        if (v > alpha) alpha = v;
      }
      return alpha;
    }

    function think(st, level) {
      const moves = genMoves(st);
      if (moves.length === 1) return moves[0];
      if (level === 'e' && Math.random() < 0.35) return moves[Math.floor(Math.random() * moves.length)];
      const maxDepth = { e: 2, m: 5, h: 9 }[level];
      const noisy = level === 'e';
      deadline = Date.now() + 1500; aborted = false; nodes = 0;
      let ordered = moves.slice(), best = moves[0];
      for (let d = 1; d <= maxDepth; d++) {
        let bestV = -Infinity, bestM = null;
        const scored = [];
        for (const m of ordered) {
          // easy: full window + noise (weaker, varied). Others: exact scores, random tie-break only.
          const raw = -negamax(apply(st, m), d - 1, -Infinity, noisy ? Infinity : -(bestV - 1), 1);
          if (aborted) break;
          const v = noisy ? raw + Math.random() * 40 : raw;
          scored.push([v, m]);
          if (v > bestV || (v === bestV && Math.random() < 0.35)) { bestV = v; bestM = m; }
        }
        if (aborted) { if (bestM) best = bestM; break; }
        best = bestM;
        ordered = scored.sort((a, z) => z[0] - a[0]).map((x) => x[1]);
        if (bestV > WIN - 100) break;
      }
      return best;
    }

    if (window.__ptTest) window.__ptTest.dama = { initial, genMoves, apply, think, evaluate, negamax };

    // ================= game / UI =================
    let G; // { states, moves, mode, human, over }
    let path = [], busy = false, gen = 0;

    const statusEl = el('span', { class: 'pill' });
    const countEl = el('span', { class: 'pill' });
    const boardEl = el('div', { class: 'board8 checkers' });
    const stage = el('div', { class: 'stage' }, boardEl);
    const modeSeg = el('div', { class: 'seg' }, [['e', 'Fácil'], ['m', 'Médio'], ['h', 'Difícil'], ['2p', '2 jogadores']].map(([k, n]) =>
      el('button', { 'data-k': k, onclick: () => askNew(k, G.human) }, n)));
    const colorSeg = el('div', { class: 'seg' }, [['w', '⚪ Brancas'], ['b', '🔴 Vermelhas']].map(([k, n]) =>
      el('button', { 'data-k': k, onclick: () => askNew(G.mode, k) }, n)));
    const undoBtn = el('button', { class: 'btn', onclick: undo }, '↶ Desfazer');

    view.append(
      el('div', { class: 'bar' }, modeSeg),
      el('div', { class: 'bar' }, colorSeg, el('span', { class: 'spacer' }), countEl),
      el('div', { class: 'bar' }, statusEl),
      stage,
      el('div', { class: 'tools' }, undoBtn, el('button', { class: 'btn', onclick: () => askNew(G.mode, G.human) }, 'Novo jogo')),
      el('p', { class: 'help' }, 'Captura é obrigatória e vale a jogada que come mais peças. Peças comem para trás; a dama anda várias casas. Brancas começam.'));

    for (let i = 0; i < 64; i++) boardEl.append(el('button', { class: 'sq', 'aria-label': 'casa ' + (i + 1), onclick: () => tap(i) }));
    const boardCv = ctx.boardCanvas(boardEl);

    const cur = () => G.states[G.states.length - 1];
    const vsPC = () => G.mode !== '2p';
    const flipped = () => vsPC() && G.human === 'b';
    const sqAt = (i) => (flipped() ? 63 - i : i);
    const save = () => ctx.store.set('dama-state', G);

    function askNew(mode, human) {
      if (G && !G.over && G.moves.length > 1) {
        ctx.overlay(stage, 'Novo jogo?', 'A partida atual será abandonada.', [['Sim', () => newGame(mode, human), true], ['Cancelar', () => {}]]);
      } else newGame(mode, human);
    }

    function newGame(mode, human) {
      stage.querySelectorAll('.overlay').forEach((o) => o.remove());
      G = { states: [initial()], moves: [], mode, human, over: null };
      ctx.store.set('dama-mode', mode); ctx.store.set('dama-human', human);
      path = []; gen++; busy = false;
      save(); render(); maybePC();
    }

    function play(m) {
      const st = apply(cur(), m);
      G.states.push(st); G.moves.push(m);
      path = [];
      ctx.buzz(m.caps.length ? 25 : 10); ctx.sfx(m.caps.length ? 'hit' : 'place');
      if (!genMoves(st).length) G.over = st.turn === 'w' ? 'b' : 'w';
      else if (st.quiet >= 40) G.over = 'draw';
      save(); render();
      if (G.over) return finish();
      maybePC();
    }

    const bump = (k) => ctx.store.set(k, ctx.store.get(k, 0) + 1);
    function finish() {
      let title, text = null;
      if (G.over === 'draw') { title = 'Empate'; text = '20 lances de dama sem captura.'; }
      else if (vsPC()) {
        const won = G.over === G.human;
        title = won ? '🎉 Você venceu!' : '🤖 O computador venceu';
        if (won) ctx.confetti();
        bump(won ? 'dama-wins' : 'dama-losses');
      } else title = (G.over === 'w' ? 'Brancas' : 'Vermelhas') + ' vencem!';
      save();
      setTimeout(() => ctx.overlay(stage, title, text, [['Novo jogo', () => newGame(G.mode, G.human), true], ['Ver tabuleiro', () => {}]]), 450);
    }

    function maybePC() {
      if (!vsPC() || G.over || cur().turn === G.human) return;
      busy = true; render();
      const g = gen;
      setTimeout(() => {
        if (g !== gen) return;
        const m = think(cur(), G.mode);
        busy = false;
        if (g !== gen || !m) return;
        // show the capture path briefly before playing
        path = m.path.slice(); render();
        setTimeout(() => { if (g === gen) play(m); }, m.caps.length ? 350 : 120);
      }, 250);
    }

    const candidates = () => genMoves(cur()).filter((m) => path.every((s, k) => m.path[k] === s));

    function tap(i) {
      if (G.over || busy) return;
      const st = cur();
      if (vsPC() && st.turn !== G.human) return;
      const s = sqAt(i);
      const all = genMoves(st);
      if (path.length) {
        const next = candidates().filter((m) => m.path[path.length] === s);
        if (next.length) {
          path.push(s);
          const done = next.find((m) => m.path.length === path.length);
          if (done) return play(done);
          return render();
        }
      }
      // (re)select a piece
      if (side(st.b[s]) === st.turn && all.some((m) => m.path[0] === s)) path = path[0] === s && path.length === 1 ? [] : [s];
      else {
        if (side(st.b[s]) === st.turn && all.length && all[0].caps.length) ctx.toast('Captura obrigatória!');
        path = [];
      }
      render();
    }

    function undo() {
      if (busy) { gen++; busy = false; }
      stage.querySelectorAll('.overlay').forEach((o) => o.remove());
      const n = vsPC() ? (cur().turn === G.human ? 2 : 1) : 1;
      if (G.moves.length < n) return;
      for (let k = 0; k < n; k++) { G.states.pop(); G.moves.pop(); }
      G.over = null; path = [];
      save(); render(); maybePC();
    }

    function render() {
      modeSeg.querySelectorAll('button').forEach((b) => b.classList.toggle('sel', b.dataset.k === G.mode));
      colorSeg.querySelectorAll('button').forEach((b) => b.classList.toggle('sel', b.dataset.k === G.human));
      colorSeg.style.visibility = vsPC() ? '' : 'hidden';
      const st = cur();
      const all = G.over ? [] : genMoves(st);
      const humanTurn = !G.over && !busy && (!vsPC() || st.turn === G.human);
      const mustCap = humanTurn && all.length && all[0].caps.length;
      const movable = new Set(mustCap && !path.length ? all.map((m) => m.path[0]) : []);
      const nexts = new Set(humanTurn && path.length ? candidates().map((m) => m.path[path.length]).filter((x) => x != null) : []);
      const last = G.moves[G.moves.length - 1];
      const lastSet = new Set(last && !path.length ? [last.path[0], last.path[last.path.length - 1]] : []);
      const pathSet = new Set(path.slice(1));
      boardCv.draw((g, cell) => {
        for (let i = 0; i < 64; i++) {
          const s = sqAt(i), [r, c] = RC(s), p = st.b[s];
          const x = (i & 7) * cell, y = (i >> 3) * cell, cx = x + cell / 2, cy = y + cell / 2;
          const dark = (r + c) % 2 === 1;
          g.fillStyle = path[0] === s ? '#22B98A' : lastSet.has(s) && dark ? '#E8B84B' : dark ? '#B79CE0' : '#F3E3C8';
          g.fillRect(x, y, cell + 0.5, cell + 0.5);
          if (pathSet.has(s)) {
            g.strokeStyle = '#22B98A'; g.lineWidth = cell * 0.07;
            g.strokeRect(x + g.lineWidth / 2, y + g.lineWidth / 2, cell - g.lineWidth, cell - g.lineWidth);
          }
          if (p) {
            const white = side(p) === 'w', rad = cell * 0.39;
            // thickness/shadow
            g.fillStyle = white ? '#8c8270' : '#5e0d18';
            g.beginPath(); g.arc(cx, cy + cell * 0.05, rad, 0, Math.PI * 2); g.fill();
            const grad = g.createRadialGradient(cx - rad * 0.3, cy - rad * 0.35, rad * 0.1, cx, cy, rad);
            if (white) { grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.6, '#e7e0d2'); grad.addColorStop(1, '#b9ae98'); }
            else { grad.addColorStop(0, '#FF9B85'); grad.addColorStop(0.6, '#FF6B4A'); grad.addColorStop(1, '#E8502F'); }
            g.fillStyle = grad;
            g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.fill();
            if (isKing(p)) {
              g.fillStyle = white ? '#b8860b' : '#ffd54a';
              g.font = `${Math.round(cell * 0.46)}px "Segoe UI Symbol", "Apple Symbols", "Noto Sans Symbols 2", "DejaVu Sans", sans-serif`;
              g.textAlign = 'center'; g.textBaseline = 'middle';
              g.fillText('♛\uFE0E', cx, cy + cell * 0.02);
            }
            if (movable.has(s)) {
              g.strokeStyle = '#22B98A'; g.lineWidth = cell * 0.06;
              g.beginPath(); g.arc(cx, cy, rad + cell * 0.07, 0, Math.PI * 2); g.stroke();
            }
          }
          if (nexts.has(s)) {
            g.fillStyle = 'rgba(34,185,138,.85)';
            g.beginPath(); g.arc(cx, cy, cell * 0.15, 0, Math.PI * 2); g.fill();
          }
        }
      });
      const cnt = (x) => st.b.filter((p) => side(p) === x).length;
      countEl.textContent = `⚪ ${cnt('w')} · 🔴 ${cnt('b')}`;
      let msg;
      if (G.over) msg = G.over === 'draw' ? 'Empate' : 'Fim de jogo';
      else if (busy) msg = '🤔 Pensando…';
      else msg = (vsPC() ? (st.turn === G.human ? 'Sua vez' : 'Computador') : (st.turn === 'w' ? 'Vez das brancas' : 'Vez das vermelhas')) + (mustCap ? ' · captura obrigatória' : '');
      statusEl.textContent = msg;
      undoBtn.disabled = !G.moves.length;
    }

    ctx.onCleanup(() => { gen++; });

    const saved = ctx.store.get('dama-state');
    if (saved && saved.states && !saved.over) { G = saved; render(); maybePC(); }
    else newGame(ctx.store.get('dama-mode', 'm'), ctx.store.get('dama-human', 'w'));
  },
});
