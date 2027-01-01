// Gera os PNGs do ícone do app a partir dos SVGs da identidade aprovada.
// Uso: npm i -D sharp && node tools/gerar-icones.mjs
// (Necessário porque o push via conector do GitHub só aceita arquivos UTF-8;
//  os PNGs atuais em icons/ são da identidade antiga até rodar este script.)
import sharp from 'sharp';
const jobs = [
  ['assets/brand/app-icon.svg', 'icons/icon-192.png', 192],
  ['assets/brand/app-icon.svg', 'icons/icon-512.png', 512],
  ['assets/brand/app-icon.svg', 'icons/icon-180.png', 180],
  ['assets/brand/app-icon-maskable.svg', 'icons/maskable-512.png', 512],
];
for (const [src, out, size] of jobs) {
  await sharp(src, { density: 300 }).resize(size, size).png().toFile(out);
  console.log(out, size + 'x' + size);
}
console.log('Pronto. Suba a versão do cache em sw.js e faça commit dos PNGs.');
