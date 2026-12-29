// Portadas para las historias destacadas de Instagram (1080 × 1920, con el icono en el círculo central).
// Uso: node videos/destacados.js carpeta
const { chromium } = require('playwright');
const fs = require('fs'),
  path = require('path');
const { emblema } = require('./logo');

const TINTA = 'url(#cobre)',
  HUECO = '#17171a';
// Cada icono se dibuja en un cuadro de -100 a 100. La clase «l» es relleno.
const ICONOS = {
  '01-inicio': `<g transform="scale(.47) translate(-427 -357)" stroke="none">${emblema(TINTA, HUECO)}</g>`,
  '02-retos':
    '<path d="M-92 0C-52-58 52-58 92 0C52 58-52 58-92 0Z"/><circle r="33"/><circle r="13" class="l"/><path d="M0-62V-88M-46-52L-60-74M46-52L60-74"/>',
  '03-runas':
    '<path d="M-62 88L-68-18C-64-68-30-90 4-90C42-88 66-58 66-12L62 88Z"/><path d="M-22 58V-52L24-24L-22 2L26 58"/>',
  '04-tarot':
    '<rect x="-74" y="-70" width="92" height="146" rx="12" transform="rotate(-12 -28 3)"/><rect x="-24" y="-74" width="96" height="152" rx="12" fill="#1b1b1e"/><path class="l" d="M24-36C28-10 34-4 58 2C34 8 28 14 24 40C20 14 14 8-10 2C14-4 20-10 24-36Z"/>',
  '05-pendulo':
    '<circle cx="0" cy="-88" r="8"/><path d="M4-80L36 14"/><path d="M36 14L62 34L48 84L18 44Z"/><path d="M36 14L48 84M18 44L62 34" stroke-width="4"/><path d="M-62 42C-44 62-26 70-8 72" stroke-dasharray="1 15"/>',
  '06-humo':
    '<circle cy="-16" r="70"/><path d="M-46 62H46L60 90H-60Z"/><path d="M-46 10C-30-8-16 24 2 8S30-8 46 6M-48-18C-32-36-16-4 0-20S30-36 48-22M-30-46C-18-58-8-38 4-48S22-56 30-50"/>',
  '07-espejo':
    '<ellipse cy="-26" rx="50" ry="64"/><ellipse cy="-26" rx="36" ry="50" stroke-width="4"/><path d="M-8 38V80C-8 94 8 94 8 80V38M-16-48C-10-58-2-62 8-62"/>',
  '08-calma':
    '<path d="M0 54C-30 26-30-18 0-52C30-18 30 26 0 54Z"/><path d="M-17 34C-58 32-76 4-72-28C-50-24-34-14-24 0M17 34C58 32 76 4 72-28C50-24 34-14 24 0"/><path d="M0 54C-36 68-72 60-94 32C-86 26-76 22-66 20M0 54C36 68 72 60 94 32C86 26 76 22 66 20"/><circle class="l" cy="-80" r="7"/>',
  '09-youtube':
    '<rect x="-90" y="-62" width="180" height="124" rx="34"/><path class="l" d="M-20-32L36 0L-20 32Z"/>',
  '10-preguntas':
    '<path d="M-52-74H52C72-74 86-60 86-40V20C86 40 72 54 52 54H-6L-42 86V54H-52C-72 54-86 40-86 20V-40C-86-60-72-74-52-74Z"/><path d="M-20-28C-20-54 22-54 22-28C22-10 0-10 0 8"/><circle class="l" cy="28" r="7"/>',
};

const pagina = (icono) => `<!DOCTYPE html><meta charset="utf-8"><style>
*{margin:0}body{width:1080px;height:1920px;background:radial-gradient(circle 760px at 50% 50%,#3a3431 0,#1c1b1d 58%,#0f0f11 100%)}
svg{display:block}.l{fill:${TINTA};stroke:none}</style>
<svg width="1080" height="1920" viewBox="-540 -960 1080 1920"><defs>
<linearGradient id="cobre" gradientUnits="userSpaceOnUse" x1="-90" y1="-90" x2="90" y2="90"><stop offset="0" stop-color="#f6cfae"/><stop offset=".45" stop-color="#c07a48"/><stop offset=".62" stop-color="#eab087"/><stop offset="1" stop-color="#a8622f"/></linearGradient></defs>
<g fill="none" stroke="#c98a62"><circle r="424" stroke-width="7"/><circle r="402" stroke-width="2.5" opacity=".6"/></g>
<g transform="scale(2.7)" fill="none" stroke="${TINTA}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">${icono}</g></svg>`;

(async () => {
  const carpeta = process.argv[2];
  if (!carpeta) throw new Error('Falta la carpeta de salida');
  fs.mkdirSync(carpeta, { recursive: true });
  const nav = await chromium.launch();
  const p = await nav.newPage({ viewport: { width: 1080, height: 1920 } });
  for (const [n, icono] of Object.entries(ICONOS)) {
    // El emblema usa sus propias coordenadas: el degradado se define también para ellas.
    const html = n.startsWith('01')
      ? pagina(icono.replaceAll(TINTA, 'url(#cobreE)')).replace(
          '</defs>',
          '<linearGradient id="cobreE" gradientUnits="userSpaceOnUse" x1="230" y1="150" x2="630" y2="570"><stop offset="0" stop-color="#f6cfae"/><stop offset=".45" stop-color="#b06a3a"/><stop offset=".6" stop-color="#eab087"/><stop offset="1" stop-color="#96542a"/></linearGradient></defs>',
        )
      : pagina(icono);
    await p.setContent(html);
    await p.screenshot({ path: path.join(carpeta, `destacado-${n}.png`) });
  }
  await nav.close();
})().catch((x) => {
  console.error(x.message);
  process.exitCode = 1;
});
