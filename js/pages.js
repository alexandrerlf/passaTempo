/* Passa Tempo — settings and statistics pages. */
(function () {
  'use strict';
  const { el, store } = PT;

  // ---------- backup helpers ----------
  function exportCode() {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k.startsWith('pt:')) data[k] = localStorage.getItem(k);
    }
    const json = JSON.stringify({ v: 1, at: Date.now(), data });
    return 'PT1:' + btoa(unescape(encodeURIComponent(json)));
  }
  function importCode(code) {
    code = (code || '').trim().replace(/\s+/g, '');
    if (!code.startsWith('PT1:')) throw new Error('Código inválido.');
    const obj = JSON.parse(decodeURIComponent(escape(atob(code.slice(4)))));
    if (!obj || !obj.data) throw new Error('Código inválido.');
    Object.keys(localStorage).filter((k) => k.startsWith('pt:')).forEach((k) => localStorage.removeItem(k));
    for (const [k, v] of Object.entries(obj.data)) if (k.startsWith('pt:')) localStorage.setItem(k, v);
    return Object.keys(obj.data).length;
  }

  function toggle(label, key, def, onChange) {
    const input = el('input', { type: 'checkbox' });
    input.checked = store.get(key, def);
    input.addEventListener('change', () => { store.set(key, input.checked); onChange && onChange(input.checked); PT.sfx('select'); });
    return el('label', { class: 'set-row' }, el('span', {}, label), el('span', { class: 'switch' }, input, el('i')));
  }

  PT.registerPage({
    id: 'ajustes', name: 'Ajustes', emoji: '⚙️',
    mount(view, ctx) {
      const themeRow = el('div', { class: 'theme-row' },
        Object.entries(PT.THEMES).map(([k, t]) => {
          const b = el('button', { class: 'theme-dot' + (store.get('theme', 'claro') === k ? ' sel' : ''), 'data-t': k, style: `--c:${t.c};--a:${t.a}` },
            el('span', { class: 'sw' }), t.name);
          b.addEventListener('click', () => {
            store.set('theme', k); PT.applyTheme(k); PT.sfx('select');
            themeRow.querySelectorAll('.theme-dot').forEach((x) => x.classList.toggle('sel', x === b));
          });
          return b;
        }));

      const out = el('textarea', { class: 'code-box', readonly: true, rows: 3, placeholder: 'Toque em "Gerar código"' });
      const inp = el('textarea', { class: 'code-box', rows: 3, placeholder: 'Cole aqui o código PT1:…' });
      const file = el('input', { type: 'file', accept: '.txt,text/plain', hidden: true });
      file.addEventListener('change', async () => { if (file.files[0]) inp.value = await file.files[0].text(); });

      const restore = () => {
        try {
          if (!confirm('Substituir todo o progresso deste aparelho pelo do código?')) return;
          const n = importCode(inp.value);
          PT.applyTheme();
          ctx.toast(`Progresso restaurado (${n} itens).`);
          inp.value = '';
        } catch (e) { ctx.toast('Código inválido. Confira se copiou inteiro.'); PT.sfx('wrong'); }
      };

      view.append(
        el('section', { class: 'set-card' },
          el('h3', {}, '🔊 Som'),
          toggle('Efeitos sonoros', 'sound', true),
          toggle('Música', 'music', false, () => window.PTAudio && PTAudio.refresh()),
          toggle('Vibração', 'vibrate', true),
          el('p', { class: 'hint' }, 'Tudo é gerado pelo próprio app, sem arquivos de áudio. Use fones no avião. 🎧')),
        el('section', { class: 'set-card' }, el('h3', {}, '🎨 Tema'), themeRow),
        el('section', { class: 'set-card' },
          el('h3', {}, '💾 Backup do progresso'),
          el('p', { class: 'hint' }, 'Recordes, partidas salvas e ajustes viram um código. Cole-o em outro aparelho para levar tudo junto.'),
          out,
          el('div', { class: 'bar' },
            el('button', { class: 'btn primary', onclick: () => { out.value = exportCode(); out.select(); PT.sfx('select'); } }, 'Gerar código'),
            el('button', { class: 'btn', onclick: async () => {
              if (!out.value) out.value = exportCode();
              try { await navigator.clipboard.writeText(out.value); ctx.toast('Código copiado!'); } catch (e) { out.select(); document.execCommand('copy'); ctx.toast('Código copiado!'); }
            } }, '📋 Copiar'),
            el('button', { class: 'btn', onclick: () => {
              const a = el('a', { href: URL.createObjectURL(new Blob([exportCode()], { type: 'text/plain' })), download: 'passa-tempo-backup.txt' });
              document.body.append(a); a.click(); a.remove();
            } }, '⬇️ Arquivo')),
          inp, file,
          el('div', { class: 'bar' },
            el('button', { class: 'btn primary', onclick: restore }, 'Restaurar'),
            el('button', { class: 'btn', onclick: () => file.click() }, '📂 Abrir arquivo'))),
        el('section', { class: 'set-card' },
          el('h3', {}, '🧹 Zerar'),
          el('button', { class: 'btn danger', onclick: () => {
            if (!confirm('Apagar TODOS os recordes, partidas salvas e ajustes?')) return;
            Object.keys(localStorage).filter((k) => k.startsWith('pt:')).forEach((k) => localStorage.removeItem(k));
            PT.applyTheme(); ctx.toast('Tudo apagado.'); location.hash = '';
          } }, 'Apagar todo o progresso')));
    },
  });

  PT.registerPage({
    id: 'estatisticas', name: 'Estatísticas', emoji: '📊',
    mount(view) {
      const rows = PT.games.map((g) => ({
        g, time: store.get('stat:time:' + g.id, 0), plays: store.get('stat:plays:' + g.id, 0),
        best: g.bestLabel ? g.bestLabel() : null,
      }));
      const total = rows.reduce((a, r) => a + r.time, 0), plays = rows.reduce((a, r) => a + r.plays, 0);
      const fav = rows.slice().sort((a, b) => b.time - a.time)[0];
      const max = Math.max(1, ...rows.map((r) => r.time));
      view.append(
        el('div', { class: 'stat-tiles' },
          el('div', { class: 'stat-tile' }, el('b', {}, PT.fmtTime(total)), el('span', {}, 'tempo jogado')),
          el('div', { class: 'stat-tile' }, el('b', {}, plays), el('span', {}, 'partidas abertas')),
          el('div', { class: 'stat-tile' }, el('b', {}, fav && fav.time ? el('img', { src: 'assets/icons/games/' + PT.iconFor(fav.g)[0] + '.svg', alt: fav.g.name, width: 34, height: 34 }) : '—'), el('span', {}, 'favorito'))),
        el('div', { class: 'stat-list' },
          rows.sort((a, b) => b.time - a.time).map((r) => el('div', { class: 'stat-row' },
            el('span', { class: 'e tile sm', style: 'background:' + PT.iconFor(r.g)[1] }, el('img', { src: 'assets/icons/games/' + PT.iconFor(r.g)[0] + '.svg', alt: '', width: 28, height: 28 })),
            el('div', { class: 'm' },
              el('div', { class: 'top' }, el('b', {}, r.g.name), el('span', {}, r.time ? PT.fmtTime(r.time) : '—')),
              el('div', { class: 'meter' }, el('i', { style: `width:${(100 * r.time) / max}%` })),
              el('div', { class: 'sub' }, `${r.plays} partida(s)` + (r.best ? ' · recorde: ' + r.best : '')))))),
        el('p', { class: 'hint', style: 'text-align:center' }, 'O tempo conta só com o jogo aberto na tela.'));
    },
  });
})();
