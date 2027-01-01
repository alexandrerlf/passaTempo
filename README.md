# Passa Tempo

Jogos offline para fazer o tempo passar (avião, metrô, fila). É um PWA: abra uma vez com internet, adicione à tela inicial e depois tudo funciona sem conexão.

## Jogos

| Jogo | O que é |
|---|---|
| 🐍 Cobrinha | Coma as frutas e cresça. Modo fácil atravessa as paredes. |
| 💣 Campo Minado | Três tamanhos, primeiro toque sempre seguro, segure para marcar bandeira. |
| 🔢 Sudoku | Gerado na hora, solução única, 4 níveis, notas, dicas, progresso salvo. |
| 🧮 Dobra | Deslize e junte números iguais até 2048. |
| 🃏 Memória | Pares de emoji em 3 tamanhos e 3 temas. |
| 🔤 Forca | Palavras em português por categoria. |
| 🟡 Lig 4 | Contra o computador (3 níveis) ou com um amigo. |
| ♠️ Paciência | Klondike, virar 1 ou 3, toque para mover, desfazer e dica. |
| 🧩 Deslizante | Quebra-cabeça de 3×3, 4×4 ou 5×5. |
| ♟️ Xadrez | Regras completas, contra o computador (3 níveis) ou 2 jogadores. |
| ⚪ Damas | Regras brasileiras (captura obrigatória, lei da maioria, dama voadora). |
| 🗡️ Masmorra | Roguelike em pixel art por turnos: 3 classes, 10 andares gerados, mercador, desafio do dia, conquistas e chefe final. |
| 🧱 Blocos | Peças caindo: complete linhas, com peça guardada, fantasma e combos. |
| 🔎 Caça-palavras | 8 temas em português, 3 tamanhos. |
| 🖼️ Pixel | Nonograma: revele 26 desenhos em pixel art pela lógica, ou jogue um aleatório. |
| 🦊 Saltos | Plataforma em pixel art com fases infinitas, moedas, inimigos e molas. |
| 🏰 Defesa | Torres contra 20 ondas de monstros em 3 mapas. |

Recordes e jogos em andamento ficam no `localStorage` do aparelho.

## Rodar localmente

Sem build e sem dependências:

```sh
python3 -m http.server 8000
# abra http://localhost:8000
```

## Publicar

Qualquer hospedagem estática com HTTPS serve (GitHub Pages, Netlify, Vercel). O service worker (`sw.js`) guarda todos os arquivos no primeiro acesso.

Ao mudar arquivos, aumente `VERSION` em `sw.js` para os aparelhos baixarem a versão nova. Ao criar um arquivo novo, inclua-o na lista `FILES`.

## Extras

- **Som e música** gerados pelo próprio app (sem arquivos de áudio).
- **Temas de cores**, **estatísticas** de tempo jogado e **backup** do progresso por código ou arquivo (⚙️ e 📊 na tela inicial).
