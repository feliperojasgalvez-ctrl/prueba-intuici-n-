// Foto de perfil (1080 × 1080, solo el emblema) y banner de YouTube (2560 × 1440) con el logo.
// Uso: node videos/marca.js carpeta [grafito|petroleo]
const { chromium } = require('playwright');
const fs = require('fs'),
  os = require('os'),
  path = require('path');
const { pathToFileURL } = require('url');
const { estilos } = require('./escenas');
const { emblema } = require('./logo');
const { naipes } = require('./naipes');
const { RAIZ } = require('./captura');

const carpeta = process.argv[2] || '.',
  paleta = process.argv[3] || '';
// Cada paleta cambia los colores de la original (noche violeta y oro).
const metal = (a, b, c, d) => ({
  '#f7e3b0': a,
  '#b88a45': b,
  '#f1d596': c,
  '#a97b3a': d,
  '#d2a65c': b,
  '#f4dca2': c,
  '#c3954d': b,
  '#d9b36b': b,
  '#f4deaa': a,
});
const noche = (claro, medio, oscuro, fondo, tinta) => ({
  '#38277a': claro,
  '#4a3596': claro,
  '#1f1752': medio,
  '#241a5c': medio,
  '#0d0b2b': oscuro,
  '#0f0c30': oscuro,
  '#070717': fondo,
  '#080718': fondo,
  '#1d1950': medio,
  '#0c0a28': oscuro,
  '#14113c': oscuro,
  '#120e33': oscuro,
  '#221a55': tinta,
});
const PALETAS = {
  grafito: {
    ...metal('#f6cfae', '#b06a3a', '#eab087', '#96542a'),
    ...noche('#414144', '#242427', '#121214', '#08080a', '#1b1b1e'),
    niebla: '.55 0 0 0 -.12  .54 0 0 0 -.12  .53 0 0 0 -.115',
  },
  petroleo: {
    ...metal('#f3f7f8', '#8b9ba3', '#dde6ea', '#75868e'),
    ...noche('#1d5361', '#0f313c', '#081a21', '#040d11', '#0d2a34'),
    niebla: '.25 0 0 0 -.07  .7 0 0 0 -.15  .8 0 0 0 -.17',
  },
};
if (paleta && !PALETAS[paleta]) throw new Error('Paletas: ' + Object.keys(PALETAS).join(', '));
const pinta = (html) =>
  Object.entries(PALETAS[paleta] || {}).reduce(
    (h, [de, a]) => h.replaceAll(de === 'niebla' ? NIEBLA : de, a),
    html,
  );
const NIEBLA = '.5 0 0 0 -.12  .3 0 0 0 -.09  .95 0 0 0 -.2';
const NOMBRE =
  'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'logo-nombre.png')).toString('base64');
const pagina = (ancho, alto, css, cuerpo, js) => `<!DOCTYPE html><meta charset="utf-8"><style>
${estilos(pathToFileURL(RAIZ).href)}
body{width:${ancho}px;height:${alto}px;overflow:hidden;background:#070717}
body>*{position:absolute}
.niebla{left:0;top:0;width:100%;height:100%;mix-blend-mode:screen;opacity:.42}
${css}</style><body>${cuerpo}<script>{${naipes}
let semilla = 23; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const poner = (clase, html, estilo = '') => { const d = document.createElement('div'); d.className = clase; d.innerHTML = html; d.style.cssText = estilo; document.body.append(d); return d; };
const logo = (x, y, e) => poner('emblema', '<svg width="' + 460 * e + '" height="' + 460 * e + '" viewBox="197 127 460 460">' + ORO.replace('id="oro" x1="0" y1="0" x2="1" y2="1"', 'id="oro2" gradientUnits="userSpaceOnUse" x1="230" y1="150" x2="630" y2="570"') + ${JSON.stringify(emblema('url(#oro2)', '#120e33'))} + '</svg>', 'left:' + (x - 230 * e) + 'px;top:' + (y - 230 * e) + 'px');
const cielo = n => poner('', '<svg width="${ancho}" height="${alto}">' + Array.from({ length: n }, () => '<circle cx="' + azar() * ${ancho} + '" cy="' + azar() * ${alto} + '" r="' + (.7 + azar() ** 4 * 2.2) + '" fill="#fff8e8" opacity="' + (.15 + azar() * .6) + '"/>').join('') + '</svg>', 'left:0;top:0');
${js}}</script>`;
const niebla = (f) =>
  `<svg class="niebla"><filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="5" seed="8"/><feColorMatrix values="${NIEBLA}  0 0 0 0 .55"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>`;

const PIEZAS = {
  'foto-perfil-refugio-arcano': [
    1080,
    1080,
    `body{background:radial-gradient(circle at 50% 50%,#4a3596 0,#241a5c 38%,#0f0c30 68%,#080718 100%)}
.emblema{filter:drop-shadow(0 10px 26px #02020ecc)}`,
    '',
    `poner('', '<svg width="1080" height="1080">' + ORO + rayos(540, 540, 466, 484, 120, 2.4, 'url(#oro)', .5) + '<circle cx="540" cy="540" r="496" fill="none" stroke="#d9b36b" stroke-width="3"/></svg>', 'left:0;top:0;opacity:.75'); logo(540, 540, 1.9);`,
  ],
  'banner-refugio-arcano-logo': [
    2560,
    1440,
    `body{background:radial-gradient(ellipse 1250px 760px at 50% 50%,#38277a 0,#1f1752 40%,#0d0b2b 74%,#070717 100%)}
.emblema{filter:drop-shadow(0 8px 22px #02020ecc)}
.nombre{left:1112px;top:550px;width:790px;height:241px;background:linear-gradient(100deg,#f7e3b0,#d2a65c 38%,#f4dca2 58%,#c3954d);-webkit-mask:url(${NOMBRE}) 0 0/100% 100%}
.lema{left:1112px;top:832px;width:790px;text-align:center;font:600 38px/1.2 Qu;letter-spacing:.17em;white-space:nowrap;color:#f4deaa}
.naipe{width:225px;height:349px;border-radius:14px;overflow:hidden;box-shadow:0 26px 60px #02020ecc}
.naipe svg{display:block;width:225px;height:349px}`,
    niebla('.0016 .0024'),
    `cielo(420);
poner('', '<svg width="2560" height="1440">' + ORO + rayos(1280, 720, 668, 694, 200, 1.6, 'url(#oro)', .5) + '<circle cx="1280" cy="720" r="706" fill="none" stroke="#d9b36b" stroke-width="1.6"/><circle cx="1280" cy="720" r="656" fill="none" stroke="#d9b36b"/></svg>', 'left:0;top:0;opacity:.3');
[[dorso, 135, 738, -9], [LUNA, 385, 720, -4], [SOL, 2175, 720, 4], [dorso, 2425, 738, 9]].forEach(([c, x, y, g]) => poner('naipe', c, 'left:' + (x - 112) + 'px;top:' + (y - 174) + 'px;transform:rotate(' + g + 'deg)'));
logo(853, 720, .86); poner('nombre', ''); poner('lema', 'INTUICIÓN · TAROT · CALMA');`,
  ],
};

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'marca-'));
  const nav = await chromium.launch();
  try {
    fs.mkdirSync(carpeta, { recursive: true });
    for (const [nombre, [width, height, ...resto]] of Object.entries(PIEZAS)) {
      const f = path.join(tmp, nombre + '.html'),
        p = await nav.newPage({ viewport: { width, height } });
      p.on('pageerror', (e) => console.error(e.message));
      fs.writeFileSync(f, pinta(pagina(width, height, ...resto)));
      await p.goto(pathToFileURL(f).href);
      await p.evaluate(() => Promise.all([...document.fonts].map((x) => x.load())));
      if (width === 2560) {
        const cajas = await p.$$eval('.emblema,.nombre,.lema', (l) =>
          l.map((e) => {
            const r = e.getBoundingClientRect();
            return [r.left, r.top, r.left + Math.max(r.width, e.scrollWidth), r.bottom].map(Math.round);
          }),
        );
        if (cajas.length !== 3 || cajas.some(([a, b, c, d]) => a < 507 || b < 509 || c > 2053 || d > 931))
          throw new Error('El logo se sale de la zona segura: ' + JSON.stringify(cajas));
      }
      await p.screenshot({ path: path.join(carpeta, nombre + (paleta && '-' + paleta) + '.png') });
      console.log('Listo:', nombre);
    }
  } finally {
    await nav.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((x) => {
  console.error(x.message);
  process.exitCode = 1;
});
