/* Caça-palavras — find the hidden words by dragging over them. */
PT.register({
  id: 'caca-palavras',
  name: 'Caça-palavras',
  emoji: '🔎',
  music: 'think',
  desc: 'Ache as palavras escondidas. Vários temas.',
  bestLabel() { const b = PT.store.get('ws-solved', 0); return b ? b + ' resolvidos' : null; },

  mount(view, ctx) {
    const { el } = ctx;
    const THEMES = {
      'Animais': 'GATO CACHORRO CAVALO ELEFANTE GIRAFA LEAO TIGRE ZEBRA MACACO COELHO TARTARUGA JACARE ONCA TUCANO ARARA PAPAGAIO CORUJA GOLFINHO BALEIA TUBARAO PINGUIM CAMELO RAPOSA LOBO URSO PANDA CANGURU COALA FORMIGA ABELHA BORBOLETA SAPO COBRA LAGARTO PREGUICA CAPIVARA TAMANDUA FLAMINGO',
      'Comidas': 'ARROZ FEIJAO FAROFA PASTEL COXINHA BRIGADEIRO PAMONHA TAPIOCA ACARAJE PIZZA LASANHA MACARRAO SALADA SOPA BOLO PUDIM SORVETE CHOCOLATE PAO QUEIJO MANTEIGA BISCOITO PIPOCA BANANA MANGA ABACAXI MORANGO MELANCIA GOIABA CAJU ACAI LARANJA LIMAO UVA PICANHA MOQUECA FEIJOADA CUSCUZ',
      'Viagem': 'AVIAO AEROPORTO MALA PASSAPORTE BAGAGEM PORTAO EMBARQUE PILOTO COMISSARIO POLTRONA JANELA CORREDOR DECOLAGEM POUSO NUVEM TURBINA ASA CINTO BILHETE DESTINO HOTEL PRAIA MAPA CAMERA MOCHILA ROTEIRO FERIAS ESCALA CONEXAO ALFANDEGA CHECKIN RESERVA TURISTA PAISAGEM',
      'Países': 'BRASIL ARGENTINA CHILE PERU URUGUAI PARAGUAI BOLIVIA COLOMBIA MEXICO CANADA PORTUGAL ESPANHA FRANCA ITALIA ALEMANHA HOLANDA SUICA GRECIA TURQUIA EGITO MARROCOS ANGOLA JAPAO CHINA COREIA INDIA TAILANDIA AUSTRALIA RUSSIA IRLANDA ESCOCIA NORUEGA SUECIA CUBA JAMAICA',
      'Esportes': 'FUTEBOL VOLEI BASQUETE TENIS NATACAO CORRIDA CICLISMO SURFE SKATE JUDO KARATE BOXE GINASTICA HANDEBOL XADREZ GOLFE REMO VELA ESGRIMA ATLETISMO CAPOEIRA ESCALADA MARATONA TRIATLO POLO RUGBY HOQUEI BEISEBOL BOLICHE PATINACAO MERGULHO CANOAGEM',
      'Natureza': 'FLORESTA RIO CACHOEIRA MONTANHA VULCAO DESERTO OCEANO PRAIA LAGO ILHA ARVORE FLOR FOLHA SEMENTE RAIZ SOL LUA ESTRELA CHUVA VENTO TROVAO RELAMPAGO ARCOIRIS NEVE GELO PEDRA AREIA TERRA NUVEM NEBLINA CAVERNA PANTANO MANGUE CERRADO CAATINGA',
      'Profissões': 'MEDICO PROFESSOR ENGENHEIRO ADVOGADO BOMBEIRO POLICIAL DENTISTA ENFERMEIRO COZINHEIRO PADEIRO PINTOR MUSICO ATOR ESCRITOR JORNALISTA PILOTO MOTORISTA CARTEIRO JARDINEIRO ARQUITETO VETERINARIO FARMACEUTICO ELETRICISTA MECANICO COSTUREIRA FOTOGRAFO CIENTISTA PROGRAMADOR DESIGNER GARCOM',
      'Casa': 'SOFA CADEIRA MESA CAMA ARMARIO GELADEIRA FOGAO PIA CHUVEIRO ESPELHO TAPETE CORTINA JANELA PORTA ESCADA TELHADO VARANDA COZINHA QUARTO BANHEIRO SALA GARAGEM JARDIM LAMPADA TOALHA TRAVESSEIRO COBERTOR PANELA GARFO COLHER FACA PRATO COPO XICARA',
    };
    const LEVELS = [
      { name: 'Fácil', n: 10, words: 7, dirs: [[1, 0], [0, 1]] },
      { name: 'Médio', n: 12, words: 10, dirs: [[1, 0], [0, 1], [1, 1], [1, -1]] },
      { name: 'Difícil', n: 14, words: 14, dirs: [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]] },
    ];
    const HL = ['#ffb547', '#5ee0c1', '#ff6b7a', '#7be07b', '#4ac7ff', '#c58bff', '#ffd54a', '#ff8fab', '#9be15d', '#4fd1ff', '#f7a072', '#b8a1ff', '#6ee7b7', '#fca5a5'];
    const ABC = 'AAAABCDEEEEFGHIIIJLMNOOOOPQRSSTUUVXZ';

    let S = ctx.store.get('ws-state');
    let level = ctx.store.get('ws-level', 0), theme = ctx.store.get('ws-theme', 'Viagem');
    let tick = null, drag = null;

    const timeEl = el('b', {}, '0:00'), countEl = el('b', {}, '0/0');
    const canvas = el('canvas', { class: 'ws-canvas' });
    const stage = el('div', { class: 'stage ws-stage' }, canvas);
    const list = el('div', { class: 'ws-list' });
    const themeSel = el('select', { class: 'ws-select' }, Object.keys(THEMES).map((t) => el('option', { value: t }, t)), el('option', { value: '🎲' }, '🎲 Surpresa'));
    themeSel.value = theme;
    themeSel.addEventListener('change', () => { theme = themeSel.value; ctx.store.set('ws-theme', theme); newGame(); });
    const seg = el('div', { class: 'seg' }, LEVELS.map((L, i) => el('button', { class: i === level ? 'sel' : '', onclick: (e) => {
      level = i; ctx.store.set('ws-level', i); seg.querySelectorAll('button').forEach((b) => b.classList.toggle('sel', b === e.currentTarget)); newGame();
    } }, L.name)));
    view.append(
      el('div', { class: 'bar' }, seg, el('div', { class: 'spacer' }), el('button', { class: 'btn', onclick: () => newGame() }, '↻')),
      el('div', { class: 'bar' }, themeSel, el('div', { class: 'pill' }, '⏱ ', timeEl), el('div', { class: 'pill' }, '✓ ', countEl),
        el('button', { class: 'btn', onclick: () => hint() }, '💡')),
      stage, list);

    // ---------- generation ----------
    function generate(L, themeName) {
      const tname = themeName === '🎲' ? ctx.shuffle(Object.keys(THEMES))[0] : themeName;
      const pool = ctx.shuffle(THEMES[tname].split(' ').filter((w) => w.length <= L.n && w.length >= 3));
      for (let attempt = 0; attempt < 30; attempt++) {
        const grid = Array.from({ length: L.n * L.n }, () => '');
        const placed = [];
        for (const w of pool) {
          if (placed.length >= L.words) break;
          const opts = [];
          for (const [dx, dy] of L.dirs) for (let y = 0; y < L.n; y++) for (let x = 0; x < L.n; x++) {
            const ex = x + dx * (w.length - 1), ey = y + dy * (w.length - 1);
            if (ex < 0 || ey < 0 || ex >= L.n || ey >= L.n) continue;
            let ok = true, overlap = 0;
            for (let i = 0; i < w.length; i++) {
              const c = grid[(y + dy * i) * L.n + x + dx * i];
              if (c && c !== w[i]) { ok = false; break; }
              if (c) overlap++;
            }
            if (ok) opts.push({ x, y, dx, dy, overlap });
          }
          if (!opts.length) continue;
          // prefer crossing other words a little, it makes the grid feel woven
          opts.sort((a, b) => b.overlap - a.overlap + (Math.random() - 0.5) * 1.5);
          const o = opts[0];
          for (let i = 0; i < w.length; i++) grid[(o.y + o.dy * i) * L.n + o.x + o.dx * i] = w[i];
          placed.push({ w, x: o.x, y: o.y, dx: o.dx, dy: o.dy, found: false });
        }
        if (placed.length < Math.min(L.words, pool.length)) continue;
        for (let i = 0; i < grid.length; i++) if (!grid[i]) grid[i] = ABC[Math.floor(Math.random() * ABC.length)];
        return { grid: grid.join(''), words: placed, n: L.n, level: levelIdx(L), theme: tname, time: 0, hints: 0, done: false };
      }
      return null;
    }
    const levelIdx = (L) => LEVELS.indexOf(L);

    function newGame() {
      S = generate(LEVELS[level], theme);
      save(); start();
    }
    function start() {
      clearInterval(tick);
      stage.querySelector('.overlay')?.remove();
      tick = setInterval(() => { if (!S.done && !document.hidden) { S.time++; timeEl.textContent = ctx.fmtTime(S.time); if (S.time % 5 === 0) save(); } }, 1000);
      layout(); renderList();
    }
    ctx.onCleanup(() => { clearInterval(tick); save(); });
    const save = () => S && ctx.store.set('ws-state', S);

    function renderList() {
      list.innerHTML = '';
      S.words.forEach((w, i) => list.append(el('span', { class: 'ws-word' + (w.found ? ' found' : ''), style: `--c:${HL[i % HL.length]}` }, w.w)));
      countEl.textContent = S.words.filter((w) => w.found).length + '/' + S.words.length;
      timeEl.textContent = ctx.fmtTime(S.time);
    }

    // ---------- rendering ----------
    const g = canvas.getContext('2d');
    let cs = 30, dpr = 1, pulse = null;
    function layout() {
      dpr = window.devicePixelRatio || 1;
      const w = Math.min(stage.clientWidth || 340, 560);
      cs = Math.floor(w / S.n) * dpr;
      canvas.width = canvas.height = cs * S.n;
      canvas.style.width = canvas.style.height = canvas.width / dpr + 'px';
      draw();
    }
    function capsule(x0, y0, x1, y1, color, alpha) {
      const ax = (x0 + 0.5) * cs, ay = (y0 + 0.5) * cs, bx = (x1 + 0.5) * cs, by = (y1 + 0.5) * cs;
      g.save();
      g.globalAlpha = alpha; g.strokeStyle = color; g.lineCap = 'round'; g.lineWidth = cs * 0.78;
      g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
      g.restore();
    }
    function draw() {
      const css = getComputedStyle(document.documentElement);
      const panel = css.getPropertyValue('--panel').trim() || '#1f1c30', text = css.getPropertyValue('--text').trim() || '#fff';
      g.fillStyle = panel; g.fillRect(0, 0, canvas.width, canvas.height);
      S.words.forEach((w, i) => { if (w.found) capsule(w.x, w.y, w.x + w.dx * (w.w.length - 1), w.y + w.dy * (w.w.length - 1), HL[i % HL.length], 0.55); });
      if (pulse) {
        const t = (performance.now() - pulse.t0) / 900;
        if (t < 1) capsule(pulse.x, pulse.y, pulse.x, pulse.y, '#fff', 0.5 * (1 - t));
      }
      if (drag && drag.end) capsule(drag.x, drag.y, drag.end[0], drag.end[1], '#ffffff', 0.28);
      g.fillStyle = text; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `700 ${Math.round(cs * 0.56)}px system-ui, sans-serif`;
      for (let i = 0; i < S.grid.length; i++) {
        const x = i % S.n, y = (i / S.n) | 0;
        g.fillText(S.grid[i], (x + 0.5) * cs, (y + 0.53) * cs);
      }
    }
    function animatePulse() {
      const step = () => { draw(); if (pulse && performance.now() - pulse.t0 < 900) requestAnimationFrame(step); else { pulse = null; draw(); } };
      requestAnimationFrame(step);
    }

    // ---------- input: drag in a straight line ----------
    function cellAt(e) {
      const r = canvas.getBoundingClientRect();
      const x = Math.floor(((e.clientX - r.left) / r.width) * S.n), y = Math.floor(((e.clientY - r.top) / r.height) * S.n);
      return [Math.max(0, Math.min(S.n - 1, x)), Math.max(0, Math.min(S.n - 1, y))];
    }
    function snap(x0, y0, x1, y1) {
      let dx = x1 - x0, dy = y1 - y0;
      if (!dx && !dy) return [x0, y0];
      const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
      const len = Math.round(Math.max(Math.abs(dx), Math.abs(dy)));
      let ex = x0 + Math.round(Math.cos(ang)) * len, ey = y0 + Math.round(Math.sin(ang)) * len;
      ex = Math.max(0, Math.min(S.n - 1, ex)); ey = Math.max(0, Math.min(S.n - 1, ey));
      return [ex, ey];
    }
    canvas.addEventListener('pointerdown', (e) => {
      if (S.done) return;
      e.preventDefault(); canvas.setPointerCapture(e.pointerId);
      const [x, y] = cellAt(e); drag = { x, y, end: [x, y] }; ctx.sfx('tap'); draw();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const [x, y] = cellAt(e), end = snap(drag.x, drag.y, x, y);
      if (end[0] !== drag.end[0] || end[1] !== drag.end[1]) { drag.end = end; ctx.sfx('tick'); draw(); }
    });
    canvas.addEventListener('pointerup', () => {
      if (!drag) return;
      const [ex, ey] = drag.end, { x, y } = drag;
      drag = null;
      const len = Math.max(Math.abs(ex - x), Math.abs(ey - y)) + 1;
      const dx = Math.sign(ex - x), dy = Math.sign(ey - y);
      let word = '';
      for (let i = 0; i < len; i++) word += S.grid[(y + dy * i) * S.n + x + dx * i];
      const hit = S.words.find((w) => !w.found && len === w.w.length && ((w.x === x && w.y === y && w.dx === dx && w.dy === dy) || (w.x === ex && w.y === ey && w.dx === -dx && w.dy === -dy) || (word === w.w || [...word].reverse().join('') === w.w)));
      if (hit && len > 1) {
        // accept the word even when found along an equal-lettered alternative path
        hit.found = true; hit.x = x; hit.y = y; hit.dx = dx; hit.dy = dy;
        if ([...word].reverse().join('') === hit.w && word !== hit.w) { hit.x = ex; hit.y = ey; hit.dx = -dx; hit.dy = -dy; }
        ctx.sfx('match'); ctx.buzz(15);
        const r = canvas.getBoundingClientRect();
        const mx = r.left + ((x + ex + 1) / 2 / S.n) * r.width, my = r.top + ((y + ey + 1) / 2 / S.n) * r.height;
        ctx.burst([mx, my], { n: 16, colors: [HL[S.words.indexOf(hit) % HL.length], '#fff'], speed: 180 });
        renderList(); save();
        if (S.words.every((w) => w.found)) win();
      } else if (len > 1) ctx.sfx('wrong');
      draw();
    });

    function hint() {
      if (S.done) return;
      const w = S.words.find((q) => !q.found);
      if (!w) return;
      S.hints++; S.time += 15;
      pulse = { x: w.x, y: w.y, t0: performance.now() };
      ctx.toast('Começa aqui! (+15 s)'); ctx.sfx('magic');
      animatePulse();
    }

    function win() {
      S.done = true; clearInterval(tick); save();
      ctx.store.set('ws-solved', ctx.store.get('ws-solved', 0) + 1);
      const rec = ctx.record('ws-time-' + S.level, S.time, true);
      ctx.confetti();
      setTimeout(() => ctx.overlay(stage, rec ? '🏆 Novo recorde!' : '🎉 Achou todas!', `${S.theme} · ${LEVELS[S.level].name} em ${ctx.fmtTime(S.time)}`, [['Novo jogo', newGame, true]]), 500);
    }

    const onResize = () => layout();
    window.addEventListener('resize', onResize);
    ctx.onCleanup(() => window.removeEventListener('resize', onResize));
    window.__ptTest && (window.__ptTest.ws = { get S() { return S; }, generate: (l, t) => generate(LEVELS[l], t) });

    requestAnimationFrame(() => {
      if (!S || S.done || !S.grid) newGame(); else start();
    });
  },
});
