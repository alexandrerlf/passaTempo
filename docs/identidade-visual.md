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

## PNGs do ícone do app

Regenerados com `tools/gerar-icones.mjs` (cache `pt-v13-icones`). Se o SVG
do ícone mudar, rode de novo: `npm i -D sharp && node tools/gerar-icones.mjs`,
suba a versão do cache em `sw.js` e commite os PNGs.

## Telas internas dos jogos

Sistema compartilhado no fim de `css/style.css`: tabuleiros como folha de
caderno (`--sheet`) com borda ameixa e sombra de adesivo, peças/células na
paleta pôr do sol, seleção em Menta, cabeçalho do jogo com o tile do
ícone-adesivo e overlay de fim/pausa com o Tico (sem emoji no título).
Canvas alinhados por troca de constantes: Cobrinha, Blocos, Saltos (céu pôr
do sol), Defesa (mapas pastel), Xadrez/Damas (casas areia/uva), Dobra
(progressão pôr do sol) e Caça-palavras. A Masmorra mantém o mapa noturno
de propósito; só o HUD entrou na paleta. Cache `pt-v14-telas-internas`.
