/* Xadrez: full rules (castling, en passant, promotion, check, mate, draws) and a small alpha-beta engine. */
PT.register({
  id: 'xadrez',
  name: 'Xadrez',
  emoji: '♟️',
  music: 'think',
  desc: 'Contra o computador (3 níveis) ou com um amigo.',
  bestLabel() {
    const w = PT.store.get('chess-wins', 0), l = PT.store.get('chess-losses', 0), d = PT.store.get('chess-draws', 0);
    return w || l || d ? `${w}V · ${d}E · ${l}D contra o PC` : null;
  },
  mount(view, ctx) {
    const { el } = ctx;

    // ================= engine =================
    const isW = (p) => p && p === p.toUpperCase();
    const colorOf = (p) => (p ? (isW(p) ? 'w' : 'b') : null);
    const RC = (s) => [s >> 3, s & 7];
    const SQ = (r, c) => r * 8 + c;
    const on = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
    const KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
    const KG = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
    const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]], ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]];

    function initial() {
      const b = new Array(64).fill('');
      'rnbqkbnr'.split('').forEach((p, c) => { b[c] = p; b[56 + c] = p.toUpperCase(); b[8 + c] = 'p'; b[48 + c] = 'P'; });
      return { b, turn: 'w', castle: { K: true, Q: true, k: true, q: true }, ep: -1, half: 0 };
    }

    function attacked(b, sq, by) {
      const [r, c] = RC(sq);
      const up = by === 'w';
      const P = up ? 'P' : 'p', N = up ? 'N' : 'n', B = up ? 'B' : 'b', R = up ? 'R' : 'r', Q = up ? 'Q' : 'q', K = up ? 'K' : 'k';
      const pr = up ? r + 1 : r - 1;
      if (on(pr, c - 1) && b[SQ(pr, c - 1)] === P) return true;
      if (on(pr, c + 1) && b[SQ(pr, c + 1)] === P) return true;
      for (const [dr, dc] of KN) if (on(r + dr, c + dc) && b[SQ(r + dr, c + dc)] === N) return true;
      for (const [dr, dc] of KG) if (on(r + dr, c + dc) && b[SQ(r + dr, c + dc)] === K) return true;
      for (const [dirs, a, q] of [[DIAG, B, Q], [ORTH, R, Q]]) {
        for (const [dr, dc] of dirs) {
          let rr = r + dr, cc = c + dc;
          while (on(rr, cc)) {
            const p = b[SQ(rr, cc)];
            if (p) { if (p === a || p === q) return true; break; }
            rr += dr; cc += dc;
          }
        }
      }
      return false;
    }

    const kingSq = (b, color) => b.indexOf(color === 'w' ? 'K' : 'k');
    const inCheck = (st, color = st.turn) => attacked(st.b, kingSq(st.b, color), color === 'w' ? 'b' : 'w');

    function pseudo(st) {
      const { b, turn } = st, out = [];
      const enemy = turn === 'w' ? 'b' : 'w';
      const add = (from, to, flag) => out.push({ from, to, cap: b[to], flag });
      for (let s = 0; s < 64; s++) {
        const p = b[s];
        if (!p || colorOf(p) !== turn) continue;
        const [r, c] = RC(s), t = p.toUpperCase();
        if (t === 'P') {
          const d = turn === 'w' ? -1 : 1, start = turn === 'w' ? 6 : 1, last = turn === 'w' ? 0 : 7;
          const pushP = (to, cap) => {
            if ((to >> 3) === last) for (const pr of 'QRBN') out.push({ from: s, to, cap, promo: pr });
            else out.push({ from: s, to, cap });
          };
          if (on(r + d, c) && !b[SQ(r + d, c)]) {
            pushP(SQ(r + d, c), '');
            if (r === start && !b[SQ(r + 2 * d, c)]) add(s, SQ(r + 2 * d, c), 'double');
          }
          for (const dc of [-1, 1]) {
            if (!on(r + d, c + dc)) continue;
            const to = SQ(r + d, c + dc);
            if (b[to] && colorOf(b[to]) === enemy) pushP(to, b[to]);
            else if (to === st.ep) out.push({ from: s, to, cap: turn === 'w' ? 'p' : 'P', flag: 'ep' });
          }
        } else if (t === 'N' || t === 'K') {
          for (const [dr, dc] of t === 'N' ? KN : KG) {
            if (!on(r + dr, c + dc)) continue;
            const to = SQ(r + dr, c + dc);
            if (!b[to] || colorOf(b[to]) === enemy) add(s, to);
          }
          if (t === 'K') {
            const home = turn === 'w' ? 60 : 4, kc = turn === 'w' ? 'K' : 'k', qc = turn === 'w' ? 'Q' : 'q';
            if (s === home && !attacked(b, s, enemy)) {
              if (st.castle[kc] && !b[s + 1] && !b[s + 2] && b[s + 3] === (turn === 'w' ? 'R' : 'r') &&
                !attacked(b, s + 1, enemy) && !attacked(b, s + 2, enemy)) add(s, s + 2, 'castleK');
              if (st.castle[qc] && !b[s - 1] && !b[s - 2] && !b[s - 3] && b[s - 4] === (turn === 'w' ? 'R' : 'r') &&
                !attacked(b, s - 1, enemy) && !attacked(b, s - 2, enemy)) add(s, s - 2, 'castleQ');
            }
          }
        } else {
          const dirs = t === 'B' ? DIAG : t === 'R' ? ORTH : DIAG.concat(ORTH);
          for (const [dr, dc] of dirs) {
            let rr = r + dr, cc = c + dc;
            while (on(rr, cc)) {
              const to = SQ(rr, cc);
              if (b[to]) { if (colorOf(b[to]) === enemy) add(s, to); break; }
              add(s, to);
              rr += dr; cc += dc;
            }
          }
        }
      }
      return out;
    }

    function apply(st, m) {
      const b = st.b.slice();
      const p = b[m.from], white = st.turn === 'w';
      b[m.to] = m.promo ? (white ? m.promo : m.promo.toLowerCase()) : p;
      b[m.from] = '';
      if (m.flag === 'ep') b[m.to + (white ? 8 : -8)] = '';
      if (m.flag === 'castleK') { b[m.from + 1] = b[m.from + 3]; b[m.from + 3] = ''; }
      if (m.flag === 'castleQ') { b[m.from - 1] = b[m.from - 4]; b[m.from - 4] = ''; }
      const castle = { ...st.castle };
      if (p === 'K') castle.K = castle.Q = false;
      if (p === 'k') castle.k = castle.q = false;
      for (const s of [m.from, m.to]) {
        if (s === 63) castle.K = false; if (s === 56) castle.Q = false;
        if (s === 7) castle.k = false; if (s === 0) castle.q = false;
      }
      return {
        b, castle,
        turn: white ? 'b' : 'w',
        ep: m.flag === 'double' ? (m.from + m.to) / 2 : -1,
        half: p.toUpperCase() === 'P' || m.cap ? 0 : st.half + 1,
      };
    }

    function legal(st) {
      return pseudo(st).filter((m) => !inCheck(apply(st, m), st.turn));
    }

    const VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
    const PST = {
      P: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
      N: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
      B: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
      R: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
      Q: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
      K: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20],
      KE: [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50],
    };

    // Static evaluation from the point of view of the side to move.
    function evaluate(st) {
      const b = st.b;
      let s = 0, heavy = 0;
      for (let i = 0; i < 64; i++) { const p = b[i]; if (p && p !== 'P' && p !== 'p' && p !== 'K' && p !== 'k') heavy += VAL[p.toUpperCase()]; }
      const endgame = heavy <= 1300;
      for (let i = 0; i < 64; i++) {
        const p = b[i];
        if (!p) continue;
        const t = p.toUpperCase(), w = p === t;
        const idx = w ? i : i ^ 56;
        const v = VAL[t] + (t === 'K' ? (endgame ? PST.KE : PST.K)[idx] : PST[t][idx]);
        s += w ? v : -v;
      }
      return st.turn === 'w' ? s : -s;
    }

    const MATE = 100000;
    let deadline = 0, aborted = false, nodes = 0;
    const order = (ms) => ms.sort((a, z) => ((z.cap ? VAL[z.cap.toUpperCase()] * 10 - VAL[st0(z)] : 0) + (z.promo ? 800 : 0)) - ((a.cap ? VAL[a.cap.toUpperCase()] * 10 - VAL[st0(a)] : 0) + (a.promo ? 800 : 0)));
    let curBoard = null; const st0 = (m) => (curBoard[m.from] || 'P').toUpperCase();

    function quiesce(st, alpha, beta, qd) {
      const stand = evaluate(st);
      if (stand >= beta) return beta;
      if (alpha < stand) alpha = stand;
      if (qd <= 0) return alpha;
      curBoard = st.b;
      const caps = order(pseudo(st).filter((m) => m.cap));
      for (const m of caps) {
        const nx = apply(st, m);
        if (inCheck(nx, st.turn)) continue;
        const v = -quiesce(nx, -beta, -alpha, qd - 1);
        if (v >= beta) return beta;
        if (v > alpha) alpha = v;
      }
      return alpha;
    }

    function negamax(st, depth, alpha, beta, ply) {
      if ((++nodes & 1023) === 0 && Date.now() > deadline) aborted = true;
      if (aborted) return 0;
      if (st.half >= 100) return 0;
      if (depth <= 0) return quiesce(st, alpha, beta, 4);
      curBoard = st.b;
      const ms = order(pseudo(st));
      let any = false;
      for (const m of ms) {
        const nx = apply(st, m);
        if (inCheck(nx, st.turn)) continue;
        any = true;
        const v = -negamax(nx, depth - 1, -beta, -alpha, ply + 1);
        if (aborted) return 0;
        if (v >= beta) return beta;
        if (v > alpha) alpha = v;
      }
      if (!any) return inCheck(st) ? -MATE + ply : 0;
      return alpha;
    }

    function think(st, level) {
      const moves = legal(st);
      if (level === 'e' && Math.random() < 0.3) return moves[Math.floor(Math.random() * moves.length)];
      const noisy = level === 'e';
      const maxDepth = { e: 1, m: 3, h: 5 }[level];
      deadline = Date.now() + (level === 'h' ? 1800 : 1500);
      aborted = false; nodes = 0;
      curBoard = st.b;
      let ordered = order(moves.slice()), best = ordered[0];
      for (let d = 1; d <= maxDepth; d++) {
        let bestV = -Infinity, bestM = null;
        const scored = [];
        for (const m of ordered) {
          // easy: full window + noise (weaker, varied). Others: exact scores, random tie-break only.
          const raw = -negamax(apply(st, m), d - 1, -Infinity, noisy ? Infinity : -(bestV - 1), 1);
          if (aborted) break;
          const v = noisy ? raw + Math.random() * 60 : raw;
          scored.push([v, m]);
          if (v > bestV || (v === bestV && Math.random() < 0.35)) { bestV = v; bestM = m; }
        }
        if (aborted) { if (bestM) best = bestM; break; }
        best = bestM;
        ordered = scored.sort((a, z) => z[0] - a[0]).map((x) => x[1]);
        if (bestV > MATE - 100) break;
      }
      return best;
    }

    if (window.__ptTest) window.__ptTest.chess = { initial, legal, apply, think, inCheck };

    // ================= game / UI =================
    const GLYPH = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };
    const NAMES = { Q: 'Dama', R: 'Torre', B: 'Bispo', N: 'Cavalo' };
    let G; // { states:[], moves:[], keys:[], mode, human, over }
    let sel = -1, busy = false, gen = 0;

    const statusEl = el('span', { class: 'pill' });
    const boardEl = el('div', { class: 'board8 chess' });
    const capsTop = el('div', { class: 'caps' }), capsBot = el('div', { class: 'caps' });
    const stage = el('div', { class: 'stage' }, capsTop, boardEl, capsBot);
    const modeSeg = el('div', { class: 'seg' }, [['e', 'Fácil'], ['m', 'Médio'], ['h', 'Difícil'], ['2p', '2 jogadores']].map(([k, n]) =>
      el('button', { 'data-k': k, onclick: () => askNew(k, G.human) }, n)));
    const colorSeg = el('div', { class: 'seg' }, [['w', '♔ Brancas'], ['b', '♚ Pretas']].map(([k, n]) =>
      el('button', { 'data-k': k, onclick: () => askNew(G.mode, k) }, n)));
    const undoBtn = el('button', { class: 'btn', onclick: undo }, '↶ Desfazer');

    view.append(
      el('div', { class: 'bar' }, modeSeg),
      el('div', { class: 'bar' }, colorSeg, el('span', { class: 'spacer' }), statusEl),
      stage,
      el('div', { class: 'tools' }, undoBtn, el('button', { class: 'btn', onclick: () => askNew(G.mode, G.human) }, 'Novo jogo')));

    for (let i = 0; i < 64; i++) boardEl.append(el('button', { class: 'sq', 'aria-label': 'casa ' + (i + 1), onclick: () => tap(i) }));
    const boardCv = ctx.boardCanvas(boardEl);

    const cur = () => G.states[G.states.length - 1];
    const vsPC = () => G.mode !== '2p';
    const flipped = () => vsPC() && G.human === 'b';
    const sqAt = (i) => (flipped() ? 63 - i : i);
    const key = (st) => st.b.map((p) => p || '.').join('') + st.turn + Object.values(st.castle).map(Number).join('') + st.ep;

    function save() { ctx.store.set('chess-state', G); }

    function askNew(mode, human) {
      if (G && !G.over && G.moves.length > 1) {
        ctx.overlay(stage, 'Novo jogo?', 'A partida atual será abandonada.', [['Sim', () => newGame(mode, human), true], ['Cancelar', () => {}]]);
      } else newGame(mode, human);
    }

    function newGame(mode, human) {
      stage.querySelectorAll('.overlay').forEach((o) => o.remove());
      const st = initial();
      G = { states: [st], moves: [], keys: [key(st)], mode, human, over: null };
      ctx.store.set('chess-mode', mode); ctx.store.set('chess-human', human);
      sel = -1; gen++; busy = false;
      save(); render(); maybePC();
    }

    function result(st) {
      const ms = legal(st);
      if (!ms.length) return inCheck(st) ? (st.turn === 'w' ? 'b' : 'w') : 'stalemate';
      if (st.half >= 100) return '50';
      const last = G.keys[G.keys.length - 1];
      if (G.keys.filter((k) => k === last).length >= 3) return 'rep';
      const pcs = st.b.filter((p) => p && p.toUpperCase() !== 'K');
      if (!pcs.length || (pcs.length === 1 && 'NBnb'.includes(pcs[0]))) return 'mat';
      return null;
    }

    function play(m) {
      const st = apply(cur(), m);
      G.states.push(st); G.moves.push(m); G.keys.push(key(st));
      sel = -1;
      ctx.buzz(m.cap ? 25 : 10); ctx.sfx(m.cap ? 'hit' : 'place');
      G.over = result(st);
      save(); render();
      if (G.over) return finish();
      maybePC();
    }

    function finish() {
      const r = G.over;
      let title, text = null;
      if (r === 'w' || r === 'b') {
        title = 'Xeque-mate!';
        if (vsPC()) {
          const won = r === G.human;
          text = won ? 'Você venceu! 🎉' : 'O computador venceu.';
          if (won) ctx.confetti();
          bump(won ? 'chess-wins' : 'chess-losses');
        } else text = (r === 'w' ? 'Brancas' : 'Pretas') + ' vencem.';
      } else {
        title = 'Empate';
        text = { stalemate: 'Afogamento: sem lances legais.', 50: 'Regra dos 50 lances.', rep: 'Posição repetida 3 vezes.', mat: 'Material insuficiente.' }[r];
        if (vsPC()) bump('chess-draws');
      }
      save();
      setTimeout(() => ctx.overlay(stage, title, text, [['Novo jogo', () => newGame(G.mode, G.human), true], ['Ver tabuleiro', () => {}]]), 400);
    }
    const bump = (k) => ctx.store.set(k, ctx.store.get(k, 0) + 1);

    function maybePC() {
      if (!vsPC() || G.over || cur().turn === G.human) return;
      busy = true; render();
      const g = gen;
      setTimeout(() => {
        if (g !== gen) return;
        const m = think(cur(), G.mode);
        busy = false;
        if (g !== gen || !m) return;
        play(m);
      }, 250);
    }

    function tap(i) {
      if (G.over || busy) return;
      const st = cur();
      if (vsPC() && st.turn !== G.human) return;
      const s = sqAt(i);
      const p = st.b[s];
      if (sel >= 0) {
        const opts = legal(st).filter((m) => m.from === sel && m.to === s);
        if (opts.length === 1) return play(opts[0]);
        if (opts.length > 1) return choosePromo(opts);
      }
      sel = p && colorOf(p) === st.turn && sel !== s ? s : -1;
      render();
    }

    function choosePromo(opts) {
      const o = el('div', { class: 'overlay' }, el('h2', {}, 'Promover para'),
        el('div', { class: 'bar', style: 'justify-content:center' },
          opts.map((m) => el('button', { class: 'btn promo', onclick: () => { o.remove(); play(m); } },
            el('span', { class: 'pc ' + cur().turn }, GLYPH[m.promo] + '\uFE0E'), ' ', NAMES[m.promo]))));
      stage.append(o);
    }

    function undo() {
      if (busy) { gen++; busy = false; }
      stage.querySelectorAll('.overlay').forEach((o) => o.remove());
      let n = 1;
      if (vsPC()) {
        // go back to the human's previous turn
        n = cur().turn === G.human ? 2 : 1;
      }
      if (G.moves.length < n) return;
      for (let k = 0; k < n; k++) { G.states.pop(); G.moves.pop(); G.keys.pop(); }
      G.over = null; sel = -1;
      save(); render();
      maybePC();
    }

    function render() {
      modeSeg.querySelectorAll('button').forEach((b) => b.classList.toggle('sel', b.dataset.k === G.mode));
      colorSeg.querySelectorAll('button').forEach((b) => b.classList.toggle('sel', b.dataset.k === G.human));
      colorSeg.style.visibility = vsPC() ? '' : 'hidden';
      const st = cur();
      const last = G.moves[G.moves.length - 1];
      const targets = sel >= 0 ? new Set(legal(st).filter((m) => m.from === sel).map((m) => m.to)) : new Set();
      const chk = inCheck(st) ? kingSq(st.b, st.turn) : -1;
      boardCv.draw((g, cell, dpr) => {
        const font = (px, bold) => `${bold ? '700 ' : ''}${px}px "Segoe UI Symbol", "Apple Symbols", "Noto Sans Symbols 2", "DejaVu Sans", sans-serif`;
        g.textAlign = 'center';
        for (let i = 0; i < 64; i++) {
          const s = sqAt(i), [r, c] = RC(s), p = st.b[s];
          const x = (i & 7) * cell, y = (i >> 3) * cell, cx = x + cell / 2, cy = y + cell / 2;
          const dark = (r + c) % 2 === 1, isLast = last && (s === last.from || s === last.to);
          g.fillStyle = s === sel ? '#22B98A' : isLast ? (dark ? '#E8B84B' : '#FFEFC4') : (dark ? '#B79CE0' : '#F3E3C8');
          g.fillRect(x, y, cell + 0.5, cell + 0.5);
          if (s === chk) {
            const grad = g.createRadialGradient(cx, cy, 0, cx, cy, cell * 0.6);
            grad.addColorStop(0, '#FF6B4A'); grad.addColorStop(0.55, '#FF6B4A'); grad.addColorStop(1, '#E8502F');
            g.fillStyle = grad; g.fillRect(x, y, cell, cell);
          }
          // coordinates along the bottom row and left column
          g.fillStyle = 'rgba(20,18,31,.55)';
          g.font = font(Math.round(9 * dpr), true);
          g.textBaseline = 'alphabetic';
          if (i >> 3 === 7) g.fillText('abcdefgh'[c], x + cell - 5 * dpr, y + cell - 2 * dpr);
          if ((i & 7) === 0) g.fillText(String(8 - r), x + 5 * dpr, y + 10 * dpr);
          if (p) {
            const white = colorOf(p) === 'w';
            g.font = font(Math.round(cell * 0.8));
            g.textBaseline = 'middle';
            g.lineJoin = 'round';
            const ty = cy + cell * 0.04, glyph = GLYPH[p.toUpperCase()] + '\uFE0E';
            if (white) {
              g.lineWidth = Math.max(2, cell * 0.06);
              g.strokeStyle = '#1c1830';
              g.strokeText(glyph, cx, ty);
              g.fillStyle = '#ffffff';
            } else {
              g.lineWidth = Math.max(1, cell * 0.025);
              g.strokeStyle = 'rgba(255,255,255,.35)';
              g.strokeText(glyph, cx, ty);
              g.fillStyle = '#1c1830';
            }
            g.fillText(glyph, cx, ty);
          }
          if (targets.has(s)) {
            g.fillStyle = g.strokeStyle = 'rgba(20,18,31,.38)';
            g.beginPath();
            if (p) { g.lineWidth = cell * 0.08; g.arc(cx, cy, cell * 0.44, 0, Math.PI * 2); g.stroke(); }
            else { g.arc(cx, cy, cell * 0.15, 0, Math.PI * 2); g.fill(); }
          }
        }
      });
      // captured material
      const counts = {};
      st.b.forEach((p) => { if (p) counts[p] = (counts[p] || 0) + 1; });
      const start = { P: 8, N: 2, B: 2, R: 2, Q: 1 };
      const lost = (color) => Object.keys(start).map((t) => {
        const k = color === 'w' ? t : t.toLowerCase();
        return (GLYPH[t] + '\uFE0E').repeat(Math.max(0, start[t] - (counts[k] || 0)));
      }).join('');
      const mat = (color) => Object.keys(start).reduce((a, t) => a + (counts[color === 'w' ? t : t.toLowerCase()] || 0) * VAL[t], 0);
      const diff = mat('w') - mat('b');
      const bottom = flipped() ? 'b' : 'w', top = bottom === 'w' ? 'b' : 'w';
      // pieces captured BY a side are the opponent's lost pieces
      const fmt = (side) => {
        const adv = side === 'w' ? diff : -diff;
        return `<span class="pc ${side === 'w' ? 'b' : 'w'}">${lost(side === 'w' ? 'b' : 'w')}</span>${adv > 0 ? ` <b>+${Math.round(adv / 100)}</b>` : ''}`;
      };
      capsTop.innerHTML = fmt(top); capsBot.innerHTML = fmt(bottom);

      let msg;
      if (G.over) msg = G.over === 'w' || G.over === 'b' ? 'Xeque-mate' : 'Empate';
      else if (busy) msg = '🤔 Pensando…';
      else {
        const who = vsPC() ? (st.turn === G.human ? 'Sua vez' : 'Computador') : (st.turn === 'w' ? 'Brancas' : 'Pretas');
        msg = who + (chk >= 0 ? ' · Xeque!' : '');
      }
      statusEl.textContent = msg;
      undoBtn.disabled = !G.moves.length;
    }

    ctx.onCleanup(() => { gen++; });

    const saved = ctx.store.get('chess-state');
    if (saved && saved.states && !saved.over) { G = saved; render(); maybePC(); }
    else newGame(ctx.store.get('chess-mode', 'm'), ctx.store.get('chess-human', 'w'));
  },
});
