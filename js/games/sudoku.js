/* Sudoku: generated puzzles with a unique solution, notes, undo, hints. Progress is saved. */
PT.register({
  id: 'sudoku',
  name: 'Sudoku',
  emoji: '🔢',
  music: 'think',
  desc: 'Preencha a grade de 1 a 9. Quatro níveis.',
  bestLabel() {
    const s = PT.store.get('sudoku-solved', 0);
    return s ? s + ' resolvidos' : null;
  },
  mount(view, ctx) {
    const { el } = ctx;
    const LEVELS = { easy: ['Fácil', 40], mid: ['Médio', 32], hard: ['Difícil', 27], expert: ['Expert', 24] };

    // ---------- generator ----------
    const ROW = (i) => (i / 9) | 0, COL = (i) => i % 9, BOX = (i) => ((ROW(i) / 3) | 0) * 3 + ((COL(i) / 3) | 0);
    const PEERS = [];
    for (let i = 0; i < 81; i++) {
      const p = new Set();
      for (let j = 0; j < 81; j++) if (j !== i && (ROW(j) === ROW(i) || COL(j) === COL(i) || BOX(j) === BOX(i))) p.add(j);
      PEERS.push([...p]);
    }

    function candidates(g, i) {
      let m = 0x3fe;
      for (const p of PEERS[i]) if (g[p]) m &= ~(1 << g[p]);
      return m;
    }
    // Counts solutions up to `limit`; fills g with the first solution found when fill=true.
    function solve(g, limit, fill) {
      let count = 0;
      const rec = () => {
        let best = -1, bestMask = 0, bestN = 10;
        for (let i = 0; i < 81; i++) {
          if (g[i]) continue;
          const m = candidates(g, i);
          let n = 0; for (let v = m; v; v &= v - 1) n++;
          if (n === 0) return false;
          if (n < bestN) { bestN = n; best = i; bestMask = m; if (n === 1) break; }
        }
        if (best < 0) { count++; return count >= limit; }
        const digits = [];
        for (let d = 1; d <= 9; d++) if (bestMask & (1 << d)) digits.push(d);
        if (fill) ctx.shuffle(digits);
        for (const d of digits) {
          g[best] = d;
          if (rec()) { if (!fill) g[best] = 0; return true; }
        }
        g[best] = 0;
        return false;
      };
      rec();
      return count;
    }

    function generate(clues) {
      const sol = new Array(81).fill(0);
      solve(sol, 1, true);
      const puz = sol.slice();
      const order = ctx.shuffle([...Array(81).keys()]);
      let filled = 81;
      for (const i of order) {
        if (filled <= clues) break;
        const keep = puz[i];
        puz[i] = 0;
        if (solve(puz.slice(), 2, false) !== 1) puz[i] = keep; else filled--;
      }
      return { puz, sol };
    }

    // ---------- state ----------
    let S; // { level, puz, sol, cur, notes, mistakes, time, history, done }
    let sel = -1, noteMode = false, tick;

    const timeEl = el('b', {}, '0:00'), errEl = el('b', {}, '0');
    const board = el('div', { class: 'sudoku' });
    const pad = el('div', { class: 'numpad' });
    const noteBtn = el('button', { class: 'btn', onclick: () => { noteMode = !noteMode; noteBtn.classList.toggle('on', noteMode); } }, '✏️ Notas');
    const stage = el('div', { class: 'stage' }, board);
    const levelSeg = el('div', { class: 'seg' });

    view.append(
      el('div', { class: 'bar' }, levelSeg, el('span', { class: 'spacer' }),
        el('span', { class: 'pill' }, '⏱ ', timeEl), el('span', { class: 'pill' }, '✗ ', errEl)),
      stage, pad,
      el('div', { class: 'tools' },
        el('button', { class: 'btn', onclick: undo }, '↶ Desfazer'),
        el('button', { class: 'btn', onclick: erase }, '⌫ Apagar'),
        noteBtn,
        el('button', { class: 'btn', onclick: hint }, '💡 Dica')));

    const cellEls = [];
    for (let i = 0; i < 81; i++) {
      const c = el('button', { class: 's' + (COL(i) % 3 === 0 && COL(i) ? ' bx' : '') + (ROW(i) % 3 === 0 && ROW(i) ? ' by' : ''), onclick: () => { sel = i; render(); } });
      cellEls.push(c); board.append(c);
    }
    const padBtns = [];
    for (let d = 1; d <= 9; d++) {
      const b = el('button', { onclick: () => input(d) }, d);
      padBtns.push(b); pad.append(b);
    }
    Object.entries(LEVELS).forEach(([k, [label]]) => levelSeg.append(el('button', { 'data-k': k, onclick: () => confirmNew(k) }, label)));

    function save() { ctx.store.set('sudoku-state', S); }

    function newGame(level) {
      stage.querySelectorAll('.overlay').forEach((o) => o.remove());
      const { puz, sol } = generate(LEVELS[level][1]);
      S = { level, puz, sol, cur: puz.slice(), notes: new Array(81).fill(0), mistakes: 0, time: 0, history: [], done: false };
      ctx.store.set('sudoku-level', level);
      sel = -1;
      save(); render(); startClock();
    }

    function confirmNew(level) {
      if (S && !S.done && S.cur.some((v, i) => v && !S.puz[i])) {
        ctx.overlay(stage, 'Novo jogo?', 'O progresso atual será perdido.', [['Sim', () => newGame(level), true], ['Cancelar', () => {}]]);
      } else newGame(level);
    }

    function startClock() {
      clearInterval(tick);
      tick = setInterval(() => {
        if (S.done || document.hidden) return;
        S.time++; timeEl.textContent = ctx.fmtTime(S.time);
        if (S.time % 5 === 0) save();
      }, 1000);
    }

    function pushHistory(i) { S.history.push([i, S.cur[i], S.notes[i]]); if (S.history.length > 200) S.history.shift(); }

    function input(d) {
      if (S.done || sel < 0 || S.puz[sel]) return;
      if (noteMode) {
        if (S.cur[sel]) return;
        pushHistory(sel);
        S.notes[sel] ^= 1 << d;
      } else {
        if (S.cur[sel] === d) return;
        pushHistory(sel);
        S.cur[sel] = d; S.notes[sel] = 0;
        if (d !== S.sol[sel]) { S.mistakes++; ctx.buzz(60); ctx.sfx('wrong'); }
        else ctx.sfx('place');
        if (d === S.sol[sel]) for (const p of PEERS[sel]) if (S.notes[p] & (1 << d)) S.notes[p] &= ~(1 << d);
      }
      save(); render(); checkWin();
    }

    function erase() {
      if (S.done || sel < 0 || S.puz[sel] || (!S.cur[sel] && !S.notes[sel])) return;
      pushHistory(sel);
      S.cur[sel] = 0; S.notes[sel] = 0;
      save(); render();
    }

    function undo() {
      const h = S.history.pop();
      if (!h || S.done) return;
      [sel, S.cur[h[0]], S.notes[h[0]]] = [h[0], h[1], h[2]];
      save(); render();
    }

    function hint() {
      if (S.done) return;
      let i = sel >= 0 && !S.puz[sel] && S.cur[sel] !== S.sol[sel] ? sel : -1;
      if (i < 0) {
        const open = [...Array(81).keys()].filter((k) => S.cur[k] !== S.sol[k]);
        if (!open.length) return;
        i = open[Math.floor(Math.random() * open.length)];
      }
      S.history = S.history.filter((h) => h[0] !== i);
      S.cur[i] = S.sol[i]; S.notes[i] = 0; S.puz[i] = S.sol[i]; // hinted cells become fixed
      sel = i;
      save(); render(); checkWin();
    }

    function checkWin() {
      if (S.cur.every((v, i) => v === S.sol[i])) {
        S.done = true; save();
        ctx.store.set('sudoku-solved', ctx.store.get('sudoku-solved', 0) + 1);
        const rec = ctx.record('sudoku-' + S.level, S.time, true);
        ctx.confetti();
        ctx.overlay(stage, rec ? '🏆 Novo recorde!' : '🎉 Resolvido!',
          `${LEVELS[S.level][0]} em ${ctx.fmtTime(S.time)} · ${S.mistakes} erro(s)`,
          [['Novo jogo', () => newGame(S.level), true]]);
      }
    }

    function render() {
      levelSeg.querySelectorAll('button').forEach((b) => b.classList.toggle('sel', b.dataset.k === S.level));
      timeEl.textContent = ctx.fmtTime(S.time);
      errEl.textContent = S.mistakes;
      const sv = sel >= 0 ? S.cur[sel] : 0;
      const counts = new Array(10).fill(0);
      for (let i = 0; i < 81; i++) {
        const c = cellEls[i], v = S.cur[i];
        if (v && v === S.sol[i]) counts[v]++;
        c.classList.toggle('given', !!S.puz[i]);
        c.classList.toggle('sel', i === sel);
        c.classList.toggle('peer', sel >= 0 && i !== sel && PEERS[sel].includes(i));
        c.classList.toggle('same', !!sv && i !== sel && v === sv);
        c.classList.toggle('err', !!v && v !== S.sol[i]);
        if (v) c.textContent = v;
        else if (S.notes[i]) {
          c.innerHTML = '<div class="notes">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<span>${S.notes[i] & (1 << d) ? d : ''}</span>`).join('') + '</div>';
        } else c.textContent = '';
      }
      padBtns.forEach((b, k) => b.classList.toggle('done', counts[k + 1] >= 9));
    }

    ctx.onKey((e) => {
      if (/^[1-9]$/.test(e.key)) return input(+e.key);
      if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') return erase();
      if (e.key === 'n') { noteBtn.click(); return; }
      if (e.key === 'z' && (e.ctrlKey || e.metaKey)) return undo();
      const mv = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (mv) { e.preventDefault(); sel = sel < 0 ? 40 : (sel + mv + 81) % 81; render(); }
    });
    ctx.onCleanup(() => { clearInterval(tick); if (S) save(); });

    const saved = ctx.store.get('sudoku-state');
    if (saved && !saved.done && saved.sol) { S = saved; render(); startClock(); }
    else newGame(ctx.store.get('sudoku-level', 'easy'));
  },
});
