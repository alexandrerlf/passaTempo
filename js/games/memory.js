/* Memória: flip two cards, find all the pairs in as few moves as possible. */
PT.register({
  id: 'memoria',
  name: 'Memória',
  emoji: '🃏',
  music: 'calm',
  desc: 'Encontre todos os pares com o mínimo de jogadas.',
  bestLabel() {
    const v = ['4x4', '4x5', '6x6'].map((k) => [k, PT.store.get('best:memory-' + k)]).filter(([, v]) => v != null);
    return v.length ? v.map(([k, n]) => k + ': ' + n).join(' · ') : null;
  },
  mount(view, ctx) {
    const { el } = ctx;
    const THEMES = {
      Bichos: '🐶🐱🦊🐼🐨🐯🦁🐸🐵🐧🐙🦄🐢🦉🐝🦋🐳🦀',
      Comida: '🍕🍔🍟🌮🍣🍩🍪🍉🍓🍒🥑🥕🌽🧀🍦🍫🥐🍇',
      Viagem: '✈️🚀🚂🚢🗽🗼🏝️🏔️🌋🎡🏰🗺️🧳📸🌍⛱️🚁🛶',
    };
    const SIZES = { '4x4': [4, 4], '4x5': [4, 5], '6x6': [6, 6] };
    let size = ctx.store.get('memory-size', '4x4');
    let theme = ctx.store.get('memory-theme', 'Bichos');
    let cards, first, lock, moves, found, t0, tick;

    const movesEl = el('b', {}, '0'), timeEl = el('b', {}, '0:00'), bestEl = el('b');
    const grid = el('div', { class: 'memory' });
    const stage = el('div', { class: 'stage' }, grid);
    const sizeSeg = el('div', { class: 'seg' }, Object.keys(SIZES).map((k) => el('button', { 'data-k': k, onclick: () => { size = k; ctx.store.set('memory-size', k); reset(); } }, k)));
    const themeSeg = el('div', { class: 'seg' }, Object.keys(THEMES).map((k) => el('button', { 'data-k': k, onclick: () => { theme = k; ctx.store.set('memory-theme', k); reset(); } }, k)));

    view.append(
      el('div', { class: 'bar' }, sizeSeg, el('span', { class: 'spacer' }), themeSeg),
      el('div', { class: 'bar' },
        el('span', { class: 'pill' }, 'Jogadas ', movesEl),
        el('span', { class: 'pill' }, '⏱ ', timeEl),
        el('span', { class: 'pill' }, 'Recorde ', bestEl),
        el('span', { class: 'spacer' }), el('button', { class: 'btn', onclick: () => reset() }, '↻')),
      stage);

    const emojis = (s) => (window.Intl && Intl.Segmenter)
      ? [...new Intl.Segmenter('pt', { granularity: 'grapheme' }).segment(s)].map((x) => x.segment)
      : s.match(/\p{Extended_Pictographic}\uFE0F?/gu);

    function reset() {
      clearInterval(tick); t0 = null;
      stage.querySelectorAll('.overlay').forEach((o) => o.remove());
      sizeSeg.querySelectorAll('button').forEach((b) => b.classList.toggle('sel', b.dataset.k === size));
      themeSeg.querySelectorAll('button').forEach((b) => b.classList.toggle('sel', b.dataset.k === theme));
      const [c, r] = SIZES[size];
      const pairs = (c * r) / 2;
      const pool = ctx.shuffle(emojis(THEMES[theme])).slice(0, pairs);
      cards = ctx.shuffle([...pool, ...pool]).map((e) => ({ e, up: false, got: false }));
      first = null; lock = false; moves = 0; found = 0;
      movesEl.textContent = 0; timeEl.textContent = '0:00';
      bestEl.textContent = ctx.best('memory-' + size) ?? '-';
      grid.style.gridTemplateColumns = `repeat(${c}, 1fr)`;
      grid.style.maxWidth = c === 6 ? '480px' : '400px';
      grid.innerHTML = '';
      cards.forEach((card, i) => {
        card.b = el('button', { class: 'm', onclick: () => flip(i) },
          el('span', { class: 'b' }, '✦'), el('span', { class: 'f' }, card.e));
        grid.append(card.b);
      });
    }

    function flip(i) {
      const c = cards[i];
      if (lock || c.up || c.got) return;
      if (!t0) { t0 = Date.now(); tick = setInterval(() => { timeEl.textContent = ctx.fmtTime((Date.now() - t0) / 1000); }, 500); }
      c.up = true; c.b.classList.add('up'); ctx.sfx('flip');
      if (!first) { first = c; return; }
      moves++; movesEl.textContent = moves;
      if (first.e === c.e) {
        first.got = c.got = true;
        first.b.classList.add('got'); c.b.classList.add('got');
        ctx.burst(first.b, { n: 10, speed: 160 }); ctx.burst(c.b, { n: 10, speed: 160 });
        first = null; found++;
        ctx.buzz(15); ctx.sfx('match');
        if (found === cards.length / 2) done();
      } else {
        lock = true;
        const a = first; first = null;
        setTimeout(() => { a.up = c.up = false; a.b.classList.remove('up'); c.b.classList.remove('up'); lock = false; }, 750);
      }
    }

    function done() {
      clearInterval(tick);
      const secs = Math.floor((Date.now() - t0) / 1000);
      const rec = ctx.record('memory-' + size, moves, true);
      setTimeout(() => ctx.confetti(), 300);
      bestEl.textContent = ctx.best('memory-' + size);
      setTimeout(() => ctx.overlay(stage, rec ? '🏆 Novo recorde!' : '🎉 Muito bem!', `${moves} jogadas em ${ctx.fmtTime(secs)}`, [['Jogar de novo', reset, true]]), 400);
    }

    ctx.onCleanup(() => clearInterval(tick));
    reset();
  },
});
