/* Paciência (Klondike). One-tap play: tap a card and it goes to the best legal place. */
PT.register({
  id: 'paciencia',
  name: 'Paciência',
  emoji: '♠️',
  music: 'calm',
  desc: 'O clássico de cartas. Toque numa carta para movê-la.',
  bestLabel() { const w = PT.store.get('sol-wins', 0); return w ? w + ' vitória(s)' : null; },
  mount(view, ctx) {
    const { el } = ctx;
    const SUITS = ['♠', '♥', '♦', '♣'];
    const RANKS = [null, 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    const red = (c) => c.s === 1 || c.s === 2;

    let S; // { stock, waste, found[4], tab[7], draw, moves, time, history }
    let tick, nextTarget = {}; // remembers which destination a repeated tap should try next

    const movesEl = el('b', {}, '0'), timeEl = el('b', {}, '0:00');
    const drawSeg = el('div', { class: 'seg' }, [1, 3].map((n) => el('button', { 'data-n': n, onclick: () => confirmNew(n) }, 'Virar ' + n)));
    const root = el('div', { class: 'sol' });
    const stage = el('div', { class: 'stage' }, root);
    const undoBtn = el('button', { class: 'btn', onclick: undo }, '↶');
    view.append(
      el('div', { class: 'bar' }, drawSeg, el('span', { class: 'spacer' }),
        el('span', { class: 'pill' }, '⏱ ', timeEl), el('span', { class: 'pill' }, 'Jog. ', movesEl)),
      el('div', { class: 'bar' },
        el('button', { class: 'btn', onclick: () => confirmNew(S.draw) }, 'Novo jogo'),
        el('button', { class: 'btn', onclick: hint }, '💡 Dica'),
        el('span', { class: 'spacer' }), undoBtn),
      stage,
      el('p', { class: 'help' }, 'Toque numa carta para movê-la. Toque de novo para tentar outro lugar. Toque no monte para virar.'));

    const save = () => ctx.store.set('sol-state', S);
    const clone = () => JSON.stringify({ stock: S.stock, waste: S.waste, found: S.found, tab: S.tab, moves: S.moves });

    function deal(draw) {
      stage.querySelectorAll('.overlay').forEach((o) => o.remove());
      const deck = [];
      for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) deck.push({ s, r, up: false });
      ctx.shuffle(deck);
      const tab = [];
      for (let i = 0; i < 7; i++) {
        tab.push(deck.splice(0, i + 1));
        tab[i][i].up = true;
      }
      S = { stock: deck, waste: [], found: [[], [], [], []], tab, draw, moves: 0, time: 0, history: [], won: false };
      ctx.store.set('sol-draw', draw);
      nextTarget = {};
      save(); render(); startClock();
    }

    function confirmNew(draw) {
      if (S && !S.won && S.moves > 0) ctx.overlay(stage, 'Novo jogo?', 'O jogo atual será abandonado.', [['Sim', () => deal(draw), true], ['Cancelar', () => {}]]);
      else deal(draw);
    }

    function startClock() {
      clearInterval(tick);
      tick = setInterval(() => {
        if (S.won || document.hidden || S.moves === 0) return;
        S.time++; timeEl.textContent = ctx.fmtTime(S.time);
        if (S.time % 10 === 0) save();
      }, 1000);
    }

    function commit() {
      S.moves++; ctx.sfx('flip');
      // flip newly exposed tableau cards
      S.tab.forEach((p) => { if (p.length && !p[p.length - 1].up) p[p.length - 1].up = true; });
      save(); render();
      checkWin();
    }

    function snapshot() { S.history.push(clone()); if (S.history.length > 300) S.history.shift(); }

    function undo() {
      const h = S.history.pop();
      if (!h || S.won) return;
      Object.assign(S, JSON.parse(h));
      nextTarget = {};
      save(); render();
    }

    // ---------- rules ----------
    const canFound = (card, f) => (f.length ? f[f.length - 1].s === card.s && f[f.length - 1].r === card.r - 1 : card.r === 1);
    const canTab = (card, p) => (p.length ? p[p.length - 1].up && red(p[p.length - 1]) !== red(card) && p[p.length - 1].r === card.r + 1 : card.r === 13);

    // All legal destinations for a run starting at `src` (e.g. {pile:'tab',i:2,k:4} or {pile:'waste'})
    function destinations(src) {
      const run = cardsFrom(src);
      if (!run.length) return [];
      const out = [];
      if (run.length === 1) S.found.forEach((f, j) => { if (canFound(run[0], f)) out.push({ pile: 'found', i: j }); });
      S.tab.forEach((p, j) => {
        if (src.pile === 'tab' && src.i === j) return;
        // skip pointless king moves from the bottom of a column to another empty column
        if (!p.length && src.pile === 'tab' && src.k === 0) return;
        if (canTab(run[0], p)) out.push({ pile: 'tab', i: j });
      });
      return out;
    }

    function cardsFrom(src) {
      if (src.pile === 'waste') return S.waste.length ? [S.waste[S.waste.length - 1]] : [];
      if (src.pile === 'found') { const f = S.found[src.i]; return f.length ? [f[f.length - 1]] : []; }
      return S.tab[src.i].slice(src.k);
    }

    function take(src) {
      if (src.pile === 'waste') return [S.waste.pop()];
      if (src.pile === 'found') return [S.found[src.i].pop()];
      return S.tab[src.i].splice(src.k);
    }

    function moveTo(src, dst) {
      snapshot();
      const run = take(src);
      (dst.pile === 'found' ? S.found[dst.i] : S.tab[dst.i]).push(...run);
      commit();
    }

    function tapCard(src) {
      const run = cardsFrom(src);
      if (!run.length || !run[0].up) return;
      const opts = destinations(src);
      if (!opts.length) { ctx.buzz(30); ctx.sfx('wrong'); flash(src); return; }
      const key = src.pile + (src.i ?? '') + ':' + (src.k ?? '');
      const n = (nextTarget[key] || 0) % opts.length;
      const dst = opts[n];
      moveTo(src, dst);
      // if the player taps the same card again (now at dst), offer the next option
      const newKey = dst.pile + dst.i + ':' + (dst.pile === 'tab' ? S.tab[dst.i].length - run.length : '');
      nextTarget = { [newKey]: n + 1 };
    }

    function tapStock() {
      snapshot();
      if (!S.stock.length) {
        if (!S.waste.length) { S.history.pop(); return; }
        S.stock = S.waste.reverse().map((c) => ({ ...c, up: false }));
        S.waste = [];
      } else {
        const n = Math.min(S.draw, S.stock.length);
        for (let i = 0; i < n; i++) { const c = S.stock.pop(); c.up = true; S.waste.push(c); }
      }
      nextTarget = {};
      commit();
    }

    function hint() {
      // prefer: foundation moves, then moves that expose a face-down card, then waste moves
      const srcs = [];
      S.tab.forEach((p, i) => { const k = p.findIndex((c) => c.up); if (k >= 0) for (let j = k; j < p.length; j++) srcs.push({ pile: 'tab', i, k: j }); });
      if (S.waste.length) srcs.push({ pile: 'waste' });
      let best = null, bestScore = -1;
      for (const s of srcs) {
        for (const d of destinations(s)) {
          let sc = 1;
          if (d.pile === 'found') sc = 5;
          if (s.pile === 'tab' && s.k > 0 && !S.tab[s.i][s.k - 1].up) sc = 4;
          if (s.pile === 'tab' && d.pile === 'tab' && s.k > 0 && S.tab[s.i][s.k - 1].up) sc = 0; // shuffling between columns
          if (s.pile === 'waste') sc = Math.max(sc, 2);
          if (sc > bestScore) { bestScore = sc; best = s; }
        }
      }
      if (best && bestScore > 0) flash(best, 'hint');
      else if (S.stock.length || S.waste.length) { ctx.toast('Vire o monte'); flash({ pile: 'stock' }, 'hint'); }
      else ctx.toast('Sem jogadas. Tente desfazer.');
    }

    function flash(src, cls = 'sel') {
      const sel = src.pile === 'tab' ? `[data-p="tab"][data-i="${src.i}"][data-k="${src.k}"]`
        : src.pile === 'waste' ? '[data-p="waste"]' : src.pile === 'stock' ? '[data-p="stock"]' : `[data-p="found"][data-i="${src.i}"]`;
      const n = root.querySelector(sel);
      if (!n) return;
      n.classList.add(cls);
      setTimeout(() => n.classList.remove(cls), 700);
    }

    function checkWin() {
      if (S.found.every((f) => f.length === 13)) {
        S.won = true; save();
        ctx.store.set('sol-wins', ctx.store.get('sol-wins', 0) + 1);
        const rec = ctx.record('sol-time-' + S.draw, S.time, true);
        ctx.confetti(220);
        ctx.store.del('sol-state');
        setTimeout(() => ctx.overlay(stage, rec ? '🏆 Novo recorde!' : '🎉 Você venceu!', `${S.moves} jogadas em ${ctx.fmtTime(S.time)}`, [['Novo jogo', () => deal(S.draw), true]]), 300);
        return;
      }
      // offer auto-finish when everything is face up and the stock is empty
      if (!S.stock.length && !S.waste.length && S.tab.every((p) => p.every((c) => c.up)) && !S.autoOffered) {
        S.autoOffered = true;
        ctx.overlay(stage, 'Quase lá!', 'Terminar automaticamente?', [['Sim', autoFinish, true], ['Não', () => {}]]);
      }
    }

    function autoFinish() {
      const stepOnce = () => {
        for (let i = 0; i < 7; i++) {
          const p = S.tab[i];
          if (!p.length) continue;
          const c = p[p.length - 1];
          const j = S.found.findIndex((f) => canFound(c, f));
          if (j >= 0) { S.found[j].push(p.pop()); S.moves++; render(); return true; }
        }
        return false;
      };
      const loop = () => { if (stepOnce()) setTimeout(loop, 60); else { save(); checkWin(); } };
      loop();
    }

    // ---------- rendering ----------
    function cardEl(c, attrs = {}) {
      if (!c.up) return el('div', { class: 'cd back', ...attrs });
      return el('div', { class: 'cd' + (red(c) ? ' red' : ''), ...attrs },
        el('span', { class: 'rk' }, RANKS[c.r]), el('span', { class: 'rk' }, SUITS[c.s]),
        el('span', { class: 'su-big' }, SUITS[c.s]));
    }

    function render() {
      drawSeg.querySelectorAll('button').forEach((b) => b.classList.toggle('sel', +b.dataset.n === S.draw));
      movesEl.textContent = S.moves;
      timeEl.textContent = ctx.fmtTime(S.time);
      undoBtn.disabled = !S.history.length;
      root.innerHTML = '';
      const cw = root.clientWidth || 340;
      const cardW = Math.min((cw - 6 * 5) / 7, 84), cardH = cardW * 1.4;
      root.style.setProperty('--cw', cardW + 'px');

      const top = el('div', { class: 'sol-row' });
      // stock
      const stock = el('div', { class: 'pile' + (S.stock.length ? '' : ' slot'), 'data-p': 'stock', onclick: tapStock },
        S.stock.length ? cardEl({ up: false }) : '↻');
      top.append(stock);
      // waste (fanned for draw-3)
      const waste = el('div', { class: 'pile' + (S.waste.length ? '' : ' empty') });
      const show = S.waste.slice(-Math.min(S.draw, 3));
      show.forEach((c, idx) => {
        const isTop = idx === show.length - 1;
        const d = cardEl(c, isTop ? { 'data-p': 'waste' } : {});
        d.style.left = (idx * cardW * 0.28) + 'px';
        d.style.zIndex = idx;
        if (isTop) d.addEventListener('click', () => tapCard({ pile: 'waste' }));
        waste.append(d);
      });
      top.append(waste, el('div'));
      S.found.forEach((f, i) => {
        const p = el('div', { class: 'pile' + (f.length ? '' : ' slot') }, f.length ? '' : SUITS[i]);
        if (f.length) {
          const d = cardEl(f[f.length - 1], { 'data-p': 'found', 'data-i': i });
          d.addEventListener('click', () => tapCard({ pile: 'found', i }));
          p.append(d);
        }
        top.append(p);
      });

      const tabRow = el('div', { class: 'sol-row' });
      const avail = Math.max(window.innerHeight - root.getBoundingClientRect().top - cardH - 60, cardH * 3);
      S.tab.forEach((p, i) => {
        const pile = el('div', { class: 'pile' + (p.length ? '' : ' empty') });
        const downs = p.filter((c) => !c.up).length, ups = p.length - downs;
        let upGap = cardH * 0.3, downGap = cardH * 0.12;
        const need = downs * downGap + Math.max(ups - 1, 0) * upGap + cardH;
        if (need > avail && ups > 1) upGap = Math.max(cardH * 0.17, (avail - cardH - downs * downGap) / (ups - 1));
        let y = 0;
        p.forEach((c, k) => {
          const d = cardEl(c, { 'data-p': 'tab', 'data-i': i, 'data-k': k });
          d.style.top = y + 'px';
          if (c.up) d.addEventListener('click', () => tapCard({ pile: 'tab', i, k }));
          pile.append(d);
          y += c.up ? upGap : downGap;
        });
        pile.style.height = (p.length ? y - (p[p.length - 1].up ? upGap : downGap) + cardH : cardH) + 'px';
        tabRow.append(pile);
      });
      root.append(top, tabRow);
    }

    window.addEventListener('resize', render);
    ctx.onCleanup(() => { clearInterval(tick); window.removeEventListener('resize', render); if (S && !S.won) save(); });
    ctx.onKey((e) => { if (e.key === 'z' && (e.ctrlKey || e.metaKey)) undo(); if (e.key === ' ') { e.preventDefault(); tapStock(); } });

    const saved = ctx.store.get('sol-state');
    if (saved && !saved.won && saved.tab) { S = saved; S.history = S.history || []; render(); startClock(); }
    else deal(ctx.store.get('sol-draw', 1));
  },
});
