# Identidade visual — Passa Tempo

Identidade aprovada pelo Alexandre em 01/01/2027: conceito "caderno de
passatempos que cabe no bolso", mascote Tico (ampulheta sorridente), paleta
pôr do sol (Papel `#FFF4E4`, Ameixa `#2E2440`, Coral `#FF6B4A`, Sol `#FFB627`,
Menta `#22B98A`, Céu `#3E9BE9`, Uva `#8B6FD8`, Rosa `#F272B5`), Baloo 2 +
Nunito, ícones-adesivo dos 17 jogos em tiles pastel.

- Tokens: `css/tokens.css` (variáveis `--pt-*`, claro/escuro)
- Fontes: `css/fonts.css` — Baloo 2 700/800 + Nunito 400/600/700/800
  self-hosted, embutidas em base64 (o push via conector do GitHub só aceita
  UTF-8, sem binários; assim funciona offline sem CDN)
- Ícones: `assets/icons/games/*.svg`, `assets/icons/ui/*.svg`, sprite em
  `assets/icons/sprite.svg`; marca em `assets/brand/`; metadados em `games.json`

## Pendência: PNGs do ícone do app

Os PNGs em `icons/` ainda são da identidade antiga (binários não sobem pelo
conector). Os SVGs novos já estão no manifest; para regenerar os PNGs:

    npm i -D sharp && node tools/gerar-icones.mjs

Depois suba a versão do cache em `sw.js` e faça commit dos PNGs.
