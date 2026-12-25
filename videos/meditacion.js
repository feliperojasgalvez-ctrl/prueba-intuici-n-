// Reel vertical «Respira con la Luna»: respiraciones guiadas (4 s de inhalación y 6 o 4 s de exhalación).
// Uso: node videos/meditacion.js [--exhala 4] [--claro] [--marca "Refugio Arcano"] [--prueba carpeta]
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'),
  os = require('os'),
  path = require('path');
const { pathToFileURL } = require('url');
const { comun, estilos } = require('./escenas');
const { FPS, RAIZ, SALIDA, CODEC, dibujos, capturar } = require('./captura');

const args = process.argv.slice(2),
  valor = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] || '' : '');
const CLARO = args.includes('--claro'); // paleta crema, rosa y ocre de las publicaciones
const MARCA = valor('--marca') || (CLARO ? '@refugioarcano' : 'Refugio Arcano'),
  PRUEBA = valor('--prueba');
if (!['', '4', '6'].includes(valor('--exhala'))) throw new Error('--exhala admite 4 o 6');
const INICIO = 6,
  INHALA = 4,
  EXHALA = Number(valor('--exhala') || 6),
  CICLO = INHALA + EXHALA,
  VECES = Math.round(50 / CICLO), // cerca de un minuto en total
  CIERRE = INICIO + CICLO * VECES,
  DURA = CIERRE + 7;

const css = `
body{background:linear-gradient(#0b0a18 0,#17123a 42%,#2d1c5c 69%,#120d2c 69.2%,#0b0a18 100%)}
#cielo{position:absolute;inset:0}
.marca{top:205px}
.titulo{top:256px;height:190px;font-size:80px}
.texto{left:130px;width:820px;top:1155px;font-size:46px}${
  CLARO
    ? `
body{background:#f4f1ec;color:#17130f}
.marca{opacity:1;color:#17130f}
.marca svg *{fill:#b6782b}
.titulo{top:315px;font-size:76px;color:#17130f}
.texto{top:1130px;height:190px;display:flex;align-items:center;justify-content:center;color:#5d4a4a}`
    : ''
}`;

const js = `
const FRASES = ['Suelta los hombros', 'Afloja la mandíbula', 'Siente el aire entrar y salir', 'Si llega un pensamiento, déjalo pasar', ${VECES > 5 ? `'Relaja las manos', ` : ''}'Quédate aquí un momento'];
let semilla = 7; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const astros = Array.from({ length: 90 }, () => [azar() * 1080, azar() * 1230, 1 + azar() * 2.2, azar() * 6.3, .25 + azar() * .5]);
const olas = Array.from({ length: 30 }, (_, i) => [azar() * 6.3, azar() * 6.3, .35 + azar() * .3]);
const manchas = [[-70, -60, 62, 48], [40, -95, 40, 30], [70, 20, 56, 66], [-40, 60, 46, 36], [-110, 30, 28, 34], [20, 120, 50, 26]];
const cielo = crear(''); cielo.id = 'cielo'; document.body.prepend(cielo);
const curva = x => { x = lim(x); return .5 - .5 * Math.cos(Math.PI * x); };
// 0 = pulmones vacíos (luna fina), 1 = llenos (luna llena).
const aire = t => {
  const s = t - ${INICIO}, i = Math.floor(s / ${CICLO}), r = s - i * ${CICLO};
  if (s < 0 || i >= ${VECES}) return 0;
  return r < ${INHALA} ? curva(r / ${INHALA}) : 1 - curva((r - ${INHALA}) / ${EXHALA});
};
const partes = [titulo('Respira con la Luna', 0, ${INICIO} - .4), titulo('Lleva esta calma contigo', ${CIERRE} + .3, 99)];
const texto = (html, a, b) => { const d = crear('texto', html); return t => { d.style.opacity = visible(t, a, b); }; };
partes.push(texto('Un minuto. ${{ 5: 'Cinco', 6: 'Seis' }[VECES]} respiraciones.<br>Ponte en una postura cómoda.', .5, 3.8), texto('Primero, suelta el aire', 4.1, ${INICIO} - .3));
for (let i = 0; i < ${VECES}; i++) {
  const a = ${INICIO} + i * ${CICLO};
  partes.push(titulo('Inhala', a, a + ${INHALA} - .25), titulo('Exhala', a + ${INHALA}, a + ${CICLO} - .25), texto(FRASES[i], a + .8, a + ${CICLO} - .6));
}
partes.push(texto('Guárdalo para cuando lo necesites', ${CIERRE} + 1.3, 99));
const claro = (a, R, fase, X, Y) => '<svg viewBox="0 0 1080 1920"><defs><linearGradient id=oc x1=0 y1=0 x2=1 y2=1><stop offset=0 stop-color="#d39a4e"/><stop offset=1 stop-color="#b0702a"/></linearGradient><clipPath id=ca><rect x=90 y=310 width=900 height=1030 rx=56 /></clipPath></defs>' +
  '<g clip-path="url(#ca)"><rect x=90 y=310 width=900 height=820 fill="#f8eeed"/><rect x=90 y=1130 width=900 height=210 fill="#fff"/>' +
  [1, 2, 3].map(i => '<circle cx=' + X + ' cy=' + Y + ' r=' + (R + 14 + i * (6 + 26 * a)) + ' fill=none stroke="#b6782b" stroke-width=2 opacity=' + (.1 + .6 * a) * (1 - i * .24) + ' />').join('') +
  '</g><path d="M90 1130H990" stroke="#17130f" stroke-width=3 /><rect x=90 y=310 width=900 height=1030 rx=56 fill=none stroke="#17130f" stroke-width=3 />' +
  '<g transform="translate(' + X + ' ' + Y + ') rotate(-18)"><circle r=' + R + ' fill="#fff"/><path d="' + fase + '" fill="url(#oc)"/><circle r=' + R + ' fill=none stroke="#17130f" stroke-width=3 /></g>' +
  [[190, 600, 20], [885, 575, 15], [215, 1010, 13], [875, 1020, 21]].map(([x, y, q], i) => '<path transform="translate(' + x + ' ' + y + ') scale(' + q * (.8 + .3 * a) + ')" d="M0-1Q.12-.12 1 0Q.12.12 0 1Q-.12.12-1 0Q-.12-.12 0-1Z" fill="' + (i % 2 ? '#b6782b' : '#17130f') + '"/>').join('') + '</svg>';
window.at = t => {
  partes.forEach(p => p(t));
  const a = aire(t), luz = .1 + .9 * a, R = 205 * (.86 + .14 * a), k = 1 - 2 * luz, X = 540, Y = 800, H = 1326;
  const fase = 'M0 ' + -R + 'A' + R + ' ' + R + ' 0 0 1 0 ' + R + 'A' + Math.max(.01, Math.abs(k) * R) + ' ' + R + ' 0 0 ' + (k > 0 ? 0 : 1) + ' 0 ' + -R + 'Z';
  if (${CLARO}) { cielo.innerHTML = claro(a, R, fase, X, 785); return; }
  cielo.innerHTML = '<svg viewBox="0 0 1080 1920"><defs><radialGradient id=ha><stop offset=.3 stop-color="#cdb5ee" stop-opacity=' + (.12 + .4 * a) + ' /><stop offset=.6 stop-color="#8b6cc4" stop-opacity=' + (.05 + .15 * a) + ' /><stop offset=1 stop-color="#8b6cc4" stop-opacity=0 /></radialGradient>' +
    '<filter id=su x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation=2.2 /></filter><filter id=ma x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation=14 /></filter><clipPath id=cl><path d="' + fase + '"/></clipPath></defs>' +
    astros.map(([x, y, r, f, o]) => '<circle cx=' + x + ' cy=' + y + ' r=' + r + ' fill="#fbf3e6" opacity=' + o * (.65 + .35 * Math.sin(t * .8 + f)) + ' />').join('') +
    '<circle cx=' + X + ' cy=' + Y + ' r=' + (440 + 90 * a) + ' fill="url(#ha)"/><g transform="translate(' + X + ' ' + Y + ') rotate(-18)">' +
    '<circle r=' + R + ' fill="#1d1640"/><path d="' + fase + '" fill="#f6ecd9" filter="url(#su)"/><g clip-path="url(#cl)" filter="url(#ma)" fill="#c9b6d8" opacity=.55 >' +
    manchas.map(([x, y, p, q]) => '<ellipse cx=' + x * R / 205 + ' cy=' + y * R / 205 + ' rx=' + p + ' ry=' + q + ' />').join('') + '</g></g>' +
    olas.map(([f, g, v], i) => {
      const y = H + 14 + i * (8 + i * .32), w = (54 + i * 5.2) * (.35 + .65 * luz) * (1 + .3 * Math.sin(t * v * 2 + f)), x = X + Math.sin(t * v + g) * (6 + i * 1.3);
      return '<rect x=' + (x - w) + ' y=' + y + ' width=' + 2 * w + ' height=' + (3 + i * .16) + ' rx=4 fill="#e4d5f7" opacity=' + (.1 + .55 * a) * (1 - i / 32) + ' />';
    }).join('') + '</svg>';
};`;

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'meditacion-')),
    html = path.join(tmp, 'v.html'),
    VISTA = { width: 1080, height: 1920 };
  fs.writeFileSync(
    html,
    `<!DOCTYPE html><meta charset="utf-8"><style>${estilos(pathToFileURL(RAIZ).href)}${css}</style><body><script>{${dibujos}
{const T=0,MARCA=${JSON.stringify(MARCA).replace(/</g, '\\u003c')};${comun}${js}}}</script>`,
  );
  const nav = await chromium.launch();
  try {
    if (PRUEBA) {
      const p = await nav.newPage({ viewport: VISTA });
      p.on('pageerror', (x) => console.error(x.message));
      await p.goto(pathToFileURL(html).href);
      for (const t of [3, 7, 8, 9.5, 12, 14, 18.5, 28.5, 38.5, 48.5, 59.5]) {
        await p.evaluate(async (t) => {
          window.at(t);
          await Promise.all([...document.fonts].map((f) => f.load()));
        }, t);
        await p.screenshot({ path: path.join(PRUEBA, String(t).padStart(4, '0') + '.png') });
      }
      return;
    }
    fs.mkdirSync(SALIDA, { recursive: true });
    const wav = path.join(tmp, 'v.wav'),
      destino = path.join(
        SALIDA,
        `respira-con-la-luna${EXHALA === 6 ? '' : '-4-' + EXHALA}${CLARO ? '-claro' : ''}.mp4`,
      );
    const tiempos = { dura: DURA, inicio: INICIO, inhala: INHALA, exhala: EXHALA, veces: VECES };
    await capturar(nav, html, DURA * FPS, tmp, VISTA);
    execFileSync('python3', [path.join(__dirname, 'musica_meditacion.py'), JSON.stringify(tiempos), wav], {
      stdio: 'inherit',
    });
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-loglevel',
        'error',
        '-framerate',
        String(FPS),
        '-i',
        path.join(tmp, '%04d.jpg'),
        '-i',
        wav,
        ...CODEC,
        '-af',
        'loudnorm=I=-18:TP=-1.5:LRA=14',
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        '-ar',
        '48000',
        '-movflags',
        '+faststart',
        destino,
      ],
      { stdio: 'inherit' },
    );
    console.log('Listo:', destino);
  } finally {
    await nav.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((x) => {
  console.error(x.message);
  process.exitCode = 1;
});
