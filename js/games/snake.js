/* Cobrinha: eat, grow, don't bite yourself. Walls wrap in "fácil", kill in "normal". */
PT.register({
  id: 'cobrinha',
  name: 'Cobrinha',
  emoji: '🐍',
  music: 'action',
  desc: 'Coma as frutas e cresça sem se morder.',
  bestLabel() {
    const a = PT.store.get('best:snake-normal'), b = PT.store.get('best:snake-easy');
    if (a == null && b == null) return null;
    return [a != null ? 'Normal ' + a : null, b != null ? 'Fácil ' + b : null].filter(Boolean).join(' · ');
  },
  mount(view, ctx) {
    const { el } = ctx;
    const N = 18;
    let mode = ctx.store.get('snake-mode', 'normal');
    let snake, dir, queue, food, score, alive, paused, timer, speed;

    const scoreEl = el('b', {}, '0');
    const bestEl = el('b', {}, '-');
    const seg = el('div', { class: 'seg' },
      ['easy', 'normal'].map((m) => el('button', {
        class: m === mode ? 'sel' : '', 'data-m': m,
        onclick: () => { mode = m; ctx.store.set('snake-mode', m); seg.querySelectorAll('button').forEach((b) => b.classList.toggle('sel', b.dataset.m === m)); reset(); },
      }, m === 'easy' ? 'Fácil' : 'Normal')));
    const pauseBtn = el('button', { class: 'btn', onclick: () => togglePause() }, 'Pausar');
    const canvas = el('canvas', { class: 'snake-canvas' });
    const stage = el('div', { class: 'stage' }, canvas);
    const dpad = el('div', { class: 'dpad' },
      el('span'), el('button', { onclick: () => turn('up'), 'aria-label': 'cima' }, '▲'), el('span'),
      el('button', { onclick: () => turn('left'), 'aria-label': 'esquerda' }, '◀'),
      el('button', { onclick: () => turn('down'), 'aria-label': 'baixo' }, '▼'),
      el('button', { onclick: () => turn('right'), 'aria-label': 'direita' }, '▶'));

    view.append(
      el('div', { class: 'bar' },
        el('span', { class: 'pill' }, 'Pontos ', scoreEl),
        el('span', { class: 'pill' }, 'Recorde ', bestEl),
        el('span', { class: 'spacer' }), seg, pauseBtn),
      stage, dpad,
      el('p', { class: 'help' }, 'Deslize na tela, use as setas ou o direcional.'));

    const g = canvas.getContext('2d');
    let px = 0;
    function resize() {
      const r = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.width * dpr);
      px = canvas.width / N;
      draw();
    }

    const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };

    function placeFood() {
      const free = [];
      const taken = new Set(snake.map(([x, y]) => x + ',' + y));
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!taken.has(x + ',' + y)) free.push([x, y]);
      food = free[Math.floor(Math.random() * free.length)];
      food.kind = Math.random() < 0.12 ? 'gold' : 'apple';
    }

    function reset() {
      stop();
      stage.querySelectorAll('.overlay').forEach((o) => o.remove());
      const m = N >> 1;
      snake = [[m, m], [m - 1, m], [m - 2, m]];
      dir = 'right'; queue = [];
      score = 0; alive = true; paused = true; speed = 150;
      scoreEl.textContent = '0';
      bestEl.textContent = ctx.best('snake-' + mode) ?? '-';
      placeFood();
      draw();
      ctx.overlay(stage, 'Cobrinha', 'Toque para começar', [['Começar', () => { paused = false; run(); }, true]]);
    }

    function stop() { clearTimeout(timer); timer = null; }
    function run() { stop(); if (alive && !paused) timer = setTimeout(step, speed); }

    function togglePause() {
      if (!alive) return;
      paused = !paused;
      pauseBtn.textContent = paused ? 'Continuar' : 'Pausar';
      if (!paused) { stage.querySelectorAll('.overlay').forEach((o) => o.remove()); run(); } else stop();
    }

    function turn(d) {
      if (!alive) return;
      if (paused) { stage.querySelectorAll('.overlay').forEach((o) => o.remove()); paused = false; pauseBtn.textContent = 'Pausar'; run(); }
      const last = queue.length ? queue[queue.length - 1] : dir;
      if (d !== last && d !== OPP[last] && queue.length < 3) queue.push(d);
    }

    function step() {
      if (queue.length) dir = queue.shift();
      const [dx, dy] = DIRS[dir];
      let [hx, hy] = snake[0];
      hx += dx; hy += dy;
      if (mode === 'easy') { hx = (hx + N) % N; hy = (hy + N) % N; }
      const hitWall = hx < 0 || hy < 0 || hx >= N || hy >= N;
      const eating = hx === food[0] && hy === food[1];
      const body = eating ? snake : snake.slice(0, -1);
      const hitSelf = body.some(([x, y]) => x === hx && y === hy);
      if (hitWall || hitSelf) return die();
      snake.unshift([hx, hy]);
      if (eating) {
        score += food.kind === 'gold' ? 5 : 1;
        { const r = canvas.getBoundingClientRect(), cs = r.width / N;
          ctx.burst([r.left + (hx + .5) * cs, r.top + (hy + .5) * cs], food.kind === 'gold'
            ? { n: 22, colors: ['#ffd54a', '#fff', '#ffb547'], speed: 200 } : { n: 10, colors: ['#ff6b7a', '#ffb3bb'], speed: 140 }); }
        scoreEl.textContent = score;
        ctx.buzz(10); ctx.sfx(food.kind === 'gold' ? 'coin' : 'eat');
        speed = Math.max(65, 150 - snake.length * 2.2);
        if (snake.length >= N * N) return win();
        placeFood();
      } else snake.pop();
      draw();
      run();
    }

    function die() {
      alive = false; stop(); draw(true);
      ctx.buzz(120); ctx.sfx('lose');
      ctx.shakeEl(canvas);
      const rec = ctx.record('snake-' + mode, score);
      if (rec && score > 0) ctx.confetti();
      bestEl.textContent = ctx.best('snake-' + mode);
      ctx.overlay(stage, rec && score > 0 ? '🏆 Novo recorde!' : 'Fim de jogo', score + ' pontos', [['Jogar de novo', reset, true]]);
    }
    function win() {
      alive = false; stop(); ctx.record('snake-' + mode, score); ctx.confetti();
      ctx.overlay(stage, '🎉 Você zerou!', score + ' pontos', [['Jogar de novo', reset, true]]);
    }

    function rr(x, y, w, h, r) {
      g.beginPath();
      g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h);
      g.fill();
    }

    function draw(dead) {
      if (!px || !snake) return;
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.fillStyle = 'rgba(255,255,255,0.025)';
      for (let y = 0; y < N; y++) for (let x = (y % 2); x < N; x += 2) g.fillRect(x * px, y * px, px, px);
      // food
      g.fillStyle = food.kind === 'gold' ? '#ffd54a' : '#ff6b7a';
      g.beginPath();
      g.arc(food[0] * px + px / 2, food[1] * px + px / 2, px * 0.36, 0, Math.PI * 2);
      g.fill();
      // snake
      snake.forEach(([x, y], i) => {
        const t = i / snake.length;
        g.fillStyle = dead ? '#7a6f8f' : `hsl(${165 - t * 40}, 65%, ${62 - t * 18}%)`;
        rr(x * px + 1, y * px + 1, px - 2, px - 2, px * 0.3);
      });
      // eyes
      const [hx, hy] = snake[0];
      const [dx, dy] = DIRS[dir];
      g.fillStyle = '#14121f';
      const cx = hx * px + px / 2 + dx * px * 0.15, cy = hy * px + px / 2 + dy * px * 0.15;
      const ox = dy * px * 0.18, oy = dx * px * 0.18;
      g.beginPath(); g.arc(cx + ox, cy + oy, px * 0.08, 0, 7); g.arc(cx - ox, cy - oy, px * 0.08, 0, 7); g.fill();
    }

    ctx.onSwipe(canvas, turn, 18);
    ctx.onKey((e) => {
      const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
      if (map[e.key]) { e.preventDefault(); turn(map[e.key]); }
      if (e.key === ' ' || e.key === 'p') { e.preventDefault(); togglePause(); }
    });
    const onVis = () => { if (document.hidden && alive && !paused) togglePause(); };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('resize', resize);
    ctx.onCleanup(() => { stop(); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('resize', resize); });

    reset();
    requestAnimationFrame(resize);
  },
});
