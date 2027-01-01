/* Forca: guess the Portuguese word letter by letter. Accents don't matter when guessing. */
PT.register({
  id: 'forca',
  name: 'Forca',
  emoji: '🔤',
  music: 'calm',
  desc: 'Adivinhe a palavra antes de completar o boneco.',
  bestLabel() { const b = PT.store.get('best:hang-streak'); return b ? 'Sequência de ' + b : null; },
  mount(view, ctx) {
    const { el } = ctx;
    const WORDS = {
      'Animal': 'ELEFANTE GIRAFA TAMANDUÁ CAPIVARA JACARÉ ONÇA PINGUIM GOLFINHO TUBARÃO BORBOLETA CAMALEÃO PAPAGAIO TUCANO CORUJA ESQUILO HIPOPÓTAMO RINOCERONTE CANGURU ZEBRA LEOPARDO TARTARUGA CARANGUEJO POLVO MORCEGO GAFANHOTO JOANINHA MINHOCA FLAMINGO PAVÃO AVESTRUZ LAGARTIXA PREGUIÇA LOBO RAPOSA OVELHA',
      'Fruta': 'ABACAXI MELANCIA JABUTICABA MARACUJÁ GOIABA ACEROLA CAJU PITANGA MANGA LARANJA TANGERINA MORANGO FRAMBOESA AMORA PÊSSEGO AMEIXA CEREJA KIWI ABACATE MAMÃO BANANA LIMÃO CUPUAÇU AÇAÍ GRAVIOLA CARAMBOLA FIGO ROMÃ',
      'País': 'BRASIL ARGENTINA PORTUGAL ESPANHA FRANÇA ALEMANHA ITÁLIA JAPÃO CHINA AUSTRÁLIA CANADÁ MÉXICO EGITO MARROCOS ÍNDIA TAILÂNDIA GRÉCIA TURQUIA NORUEGA ISLÂNDIA IRLANDA URUGUAI CHILE PERU COLÔMBIA VENEZUELA HOLANDA SUÍÇA ÁUSTRIA POLÔNIA',
      'Comida': 'FEIJOADA BRIGADEIRO COXINHA PASTEL ACARAJÉ MOQUECA TAPIOCA PAMONHA CANJICA BRÓCOLIS LASANHA MACARRÃO HAMBÚRGUER PIPOCA CHOCOLATE SORVETE PANQUECA ESTROGONOFE FAROFA MANDIOCA QUINDIM COCADA BOLINHO EMPADA ESFIHA',
      'Objeto': 'GUARDA CHUVA TRAVESSEIRO GELADEIRA LIQUIDIFICADOR TESOURA ESPELHO MOCHILA ÓCULOS RELÓGIO CADERNO LANTERNA BÚSSOLA TELESCÓPIO MICROFONE VENTILADOR ABAJUR CHAVEIRO CARTEIRA BICICLETA SKATE VIOLÃO TECLADO CAMISETA SANDÁLIA',
      'Viagem': 'AEROPORTO PASSAPORTE BAGAGEM TURBULÊNCIA DECOLAGEM ATERRISSAGEM AEROMOÇA PILOTO JANELA CORREDOR CINTO EMBARQUE PORTÃO MALA HOTEL PRAIA MONTANHA CRUZEIRO MOCHILÃO ROTEIRO CÂMBIO ALFÂNDEGA ESCALA FUSO HORÁRIO',
      'Profissão': 'ASTRONAUTA BOMBEIRO MÉDICO ENFERMEIRA PROFESSOR ENGENHEIRO ARQUITETO ADVOGADO JORNALISTA FOTÓGRAFO COZINHEIRO PADEIRO CARPINTEIRO ELETRICISTA VETERINÁRIO DENTISTA PROGRAMADOR MÚSICO PINTOR JARDINEIRO',
    };
    const MAX = 6;
    const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const LETTERS = 'QWERTYUIOPASDFGHJKLÇZXCVBNM'.split('');

    let word, plain, cat, guessed, misses, over, streak = ctx.store.get('hang-cur', 0);
    let category = ctx.store.get('hang-cat', 'Todas');
    const recent = ctx.store.get('hang-recent', []);

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 160 150');
    svg.setAttribute('class', 'hang-svg');
    svg.innerHTML = `
      <g stroke="#a49fc0" stroke-width="4" stroke-linecap="round" fill="none">
        <path d="M20 140 H100 M40 140 V12 H110 V30"/>
      </g>
      <g stroke="#f1eefb" stroke-width="4" stroke-linecap="round" fill="none" id="man">
        <circle cx="110" cy="44" r="13"/>
        <path d="M110 57 V95"/>
        <path d="M110 68 L92 82"/>
        <path d="M110 68 L128 82"/>
        <path d="M110 95 L95 120"/>
        <path d="M110 95 L125 120"/>
      </g>`;
    const parts = [...svg.querySelectorAll('#man > *')];

    const catEl = el('div', { class: 'hang-cat' });
    const wordEl = el('div', { class: 'hang-word' });
    const kbd = el('div', { class: 'kbd' });
    const streakEl = el('b', {}, streak);
    const livesEl = el('b');
    const stage = el('div', { class: 'stage' }, svg, catEl, wordEl, kbd);
    const catSel = el('select', { class: 'btn', onchange: (e) => { category = e.target.value; ctx.store.set('hang-cat', category); next(); } },
      ['Todas', ...Object.keys(WORDS)].map((c) => el('option', { value: c, selected: c === category }, c)));

    view.append(
      el('div', { class: 'bar' },
        el('span', { class: 'pill' }, 'Sequência ', streakEl),
        el('span', { class: 'pill' }, '❤️ ', livesEl),
        el('span', { class: 'spacer' }), catSel),
      stage);

    const keyBtns = {};
    LETTERS.forEach((L) => { keyBtns[L] = el('button', { onclick: () => guess(L) }, L); kbd.append(keyBtns[L]); });

    function pick() {
      const cats = category === 'Todas' ? Object.keys(WORDS) : [category];
      const pool = [];
      cats.forEach((c) => {
        const list = WORDS[c].split(' ');
        // two-word entries are written with a single space in the source list; join known pairs
        const merged = [];
        for (let i = 0; i < list.length; i++) {
          if ((list[i] === 'GUARDA' && list[i + 1] === 'CHUVA') || (list[i] === 'FUSO' && list[i + 1] === 'HORÁRIO')) { merged.push(list[i] + ' ' + list[i + 1]); i++; }
          else merged.push(list[i]);
        }
        merged.forEach((w) => pool.push([c, w]));
      });
      let choice, tries = 0;
      do { choice = pool[Math.floor(Math.random() * pool.length)]; } while (recent.includes(choice[1]) && ++tries < 30);
      recent.push(choice[1]); if (recent.length > 40) recent.shift();
      ctx.store.set('hang-recent', recent);
      return choice;
    }

    function next() {
      stage.querySelectorAll('.overlay').forEach((o) => o.remove());
      [cat, word] = pick();
      plain = norm(word).replace(/Ç/g, 'C');
      guessed = new Set(); misses = 0; over = false;
      Object.values(keyBtns).forEach((b) => { b.className = ''; b.disabled = false; });
      render();
    }

    const letterKey = (L) => (L === 'Ç' ? 'C' : L);

    function guess(L) {
      if (over) return;
      const k = letterKey(L);
      if (guessed.has(k)) return;
      guessed.add(k);
      const hit = plain.includes(k);
      [k, k === 'C' ? 'Ç' : null].filter(Boolean).forEach((x) => { const b = keyBtns[x]; if (b) { b.classList.add(hit ? 'hit' : 'miss'); b.disabled = true; } });
      if (!hit) { misses++; ctx.buzz(40); ctx.sfx('wrong'); } else ctx.sfx('match');
      render();
      const solved = [...plain].every((ch) => ch === ' ' || ch === '-' || guessed.has(ch));
      if (solved) end(true); else if (misses >= MAX) end(false);
    }

    function end(win) {
      over = true;
      if (win) { streak++; ctx.record('hang-streak', streak); } else streak = 0;
      ctx.store.set('hang-cur', streak);
      streakEl.textContent = streak;
      render(true);
      if (win) ctx.confetti(streak > 1 && streak % 5 === 0 ? 220 : 90);
      else { ctx.shakeEl(stage); ctx.sfx('lose'); }
      setTimeout(() => ctx.overlay(stage, win ? '🎉 Acertou!' : '😵 Enforcado', win ? `Sequência: ${streak}` : `A palavra era ${word}`, [['Próxima', next, true]]), win ? 500 : 900);
    }

    function render(reveal) {
      catEl.textContent = cat;
      livesEl.textContent = MAX - misses;
      parts.forEach((p, i) => { p.style.opacity = i < misses ? 1 : 0; });
      wordEl.innerHTML = '';
      [...word].forEach((ch, i) => {
        const p = plain[i];
        if (ch === ' ') return wordEl.append(el('span', { class: 'sp' }));
        const show = guessed.has(p) || ch === '-';
        wordEl.append(el('span', { class: !show && reveal ? 'miss' : '' }, show || reveal ? ch : ''));
      });
    }

    ctx.onKey((e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = norm(e.key.toUpperCase());
      if (/^[A-Z]$/.test(k)) guess(k);
      else if (e.key === 'Enter' && over) next();
    });

    next();
  },
});
