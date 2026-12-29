// Corto vertical que promociona «¿Dónde está la runa?» y «La regla de las runas».
// Con --redes sale la versión para Instagram y TikTok: todo más a la izquierda y otro final.
// Uso: node videos/runas_promo.js --vcsl carpeta [--redes] [--resultado 1|2|3] [--fotos carpeta] [--audio salida.wav]
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const { randomInt } = require('crypto');
const fs = require('fs'),
  os = require('os'),
  path = require('path');
const { pathToFileURL } = require('url');
const runas = require('./regla_runas');
const { emblema, cssLogo, emblemaSvg, logoCompleto } = require('./logo');
const { pintar } = require('./paletas');
const { FPS, RAIZ, SALIDA, CODEC, capturar } = require('./captura');

const args = process.argv.slice(2),
  valor = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] || '' : '');
const REDES = args.includes('--redes');
const RES = valor('--resultado') ? valor('--resultado') - 1 : randomInt(3);
if (![0, 1, 2].includes(RES)) throw new Error('--resultado: 1, 2 o 3');

const C = 3.25,
  H = {
    busca: 2,
    revela: 2 * C - 0.7,
    regla: 3 * C,
    despierta: 3.5 * C,
    duerme: 4 * C,
    fin: 5 * C,
    cierre: 1e9,
  },
  DURA = 5 * C + 7;
// Una runa que no sale en los videos largos, y dos que la acompañan.
const BUSCADA = ['Wunjo', 'la alegría', 'M-20 70V-70L28-42L-20-14'],
  OTRAS = ['M-28 70V-70L28-30V70', 'M-28-70V70M28-70V70M-28-22L28 22'];
const TRAZOS = [0, 1, 2].map((j) => (j === RES ? BUSCADA[2] : OTRAS.pop()));
// Cuatro piedras de la regla secreta: se ven sus estados, nunca la explicación.
const SELLOS = [
  { entra: true, fila: ['k', 'i', 'r'], relleno: 1, forma: 0, adorno: 0, puntos: 2 },
  { entra: false, fila: ['i', 'r', 'k'], relleno: 4, forma: 1, adorno: 2, puntos: 4 },
  { entra: false, fila: ['r', 'i', 'k'], relleno: 3, forma: 3, adorno: 1, puntos: 1 },
  { entra: true, fila: ['k', 'r', 'i'], relleno: 5, forma: 2, adorno: 2, puntos: 3 },
];

function escena(D, TEMA) {
  const { H } = D;
  const lim = (x) => Math.max(0, Math.min(1, x)),
    s3 = (x) => ((x = lim(x)), x * x * (3 - 2 * x)),
    sale = (x) => 1 - (1 - lim(x)) ** 3,
    entre = (t, a, b, e = 0.35, f = 0.25) => s3((t - a) / e) * (1 - s3((t - b + f) / f));
  const crear = (clase, html = '', css = '', padre = document.body) => {
    const d = document.createElement('div');
    d.className = clase;
    d.innerHTML = html;
    d.style.cssText = css;
    padre.append(d);
    return d;
  };
  let semilla = 7;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const tema = TEMA({ D, crear, lim, s3, sale, azar });
  const paisaje = crear('paisaje');
  paisaje.append(...document.querySelectorAll('.fondo-r,.fuego'));
  crear('defs', D.COBRE);
  const texto = (html, a, b, css) => {
    const d = crear('texto', html, css);
    return (t) => {
      const o = entre(t, a, b);
      d.style.visibility = o ? '' : 'hidden';
      d.style.opacity = o;
      d.style.transform = `translateY(${(1 - sale((t - a) / 0.5)) * 24}px)`;
    };
  };
  const GR = 'font:500 92px/1.12 Fr;',
    SUB = 'font:500 46px/1.35 Qu;color:#f0dfd0;';
  const partes = [
    texto('¿Dónde se esconde<br>esta runa?', -1, H.busca, GR + 'top:270px'),
    texto(`<b>${D.BUSCADA[0]}</b>${D.BUSCADA[1]}`, 0.25, H.busca, SUB + 'top:1010px'),
    texto('¿1, 2 o 3?', H.busca, H.revela, 'font:500 120px/1.1 Fr;top:255px'),
    texto(`Estaba en la ${D.RES + 1}`, H.revela + 0.65, H.regla, 'font:500 108px/1.1 Fr;top:265px'),
    texto('¿La sentiste?', H.revela + 1.1, H.regla, SUB + 'top:410px'),
    texto('Unas despiertan.<br>Otras duermen.', H.regla, H.duerme + 0.9, GR + 'top:240px'),
    texto('Hay una regla secreta.<br>¿La descubres?', H.duerme + 0.9, H.fin, GR + 'top:240px'),
  ];
  const buscada = crear(
    'buscada',
    `<svg viewBox="-110 -110 220 220"><path class="r" d="${D.BUSCADA[2]}"/></svg>`,
  );
  tema.luz(buscada, 1);
  const piedras = D.TRAZOS.map((r, j) => {
    const d = crear('piedra', '', `left:${D.REDES ? j * 300 : -10 + j * 340}px`),
      f = [1, 0, 2][j];
    return {
      d,
      a: crear('cara', tema.piedra(f, `<g transform="translate(0 -2) scale(.6)">${D.SELLO}</g>`), '', d),
      b: crear('cara', tema.piedra(f, `<g transform="scale(1.75)"><path class="r" d="${r}"/></g>`), '', d),
      n: crear('num', j + 1, `left:${D.REDES ? 90 + j * 300 : 100 + j * 340}px`),
    };
  });
  const cuenta = crear('cuenta');
  const sellos = D.SELLOS.map((e, i) => {
    const css = D.REDES
      ? `left:${45 + (i % 2) * 450}px;top:${500 + (i > 1) * 450}px`
      : `left:${70 + (i % 2) * 480}px;top:${500 + (i > 1) * 460}px`;
    return { e, d: crear('sello', tema.sello(e), css) };
  });
  const cierre = crear('cierre'),
    logo = crear('logo-c', D.LOGO, '', cierre),
    lineas = ['¿Dónde está la runa?', 'La regla de las runas'].map((x, i) =>
      crear('video', x, `top:${(D.REDES ? 975 : 1050) + i * 118}px`, cierre),
    ),
    boton = crear('boton', D.REDES ? 'Búscame en YouTube' : 'Videos completos en el canal', '', cierre),
    canal = crear('canal', D.REDES ? '@RefugioArcano6' : '', '', cierre);
  const marca = crear('marca-r', D.EMBLEMA);
  marca.append(D.MARCA);

  window.at = (t) => {
    marca.dataset.t = t;
    partes.forEach((p) => p(t));
    const va = s3((t - H.busca + 0.45) / 0.6),
      z = t - H.revela,
      fin = 1 - s3((t - H.regla + 0.3) / 0.25);
    buscada.style.opacity = 1 - s3((z + 0.1) / 0.2);
    buscada.style.transform = `translateY(${-215 * va}px) scale(${(0.9 + 0.1 * sale(t / 0.5)) * (1 - 0.62 * va)})`;
    piedras.forEach((p, j) => {
      const ap = sale((t - H.busca - j * 0.14) / 0.5),
        ok = j == D.RES,
        f = lim((z - (ok ? 0.3 : 0)) / 0.45),
        q = s3((z - 0.65) / 0.35);
      p.d.style.opacity = ap * fin * (ok ? 1 : 1 - 0.5 * q);
      p.d.style.transform = `translateY(${(1 - ap) * 90 + (z < 0 ? 4 * Math.sin(t * 2 + j * 1.3) : 0)}px) scale(${ok ? 1 + 0.08 * q : 1 - 0.05 * q}) scaleX(${Math.max(0.02, Math.abs(Math.cos(Math.PI * s3(f))))})`;
      p.a.style.visibility = f < 0.5 ? '' : 'hidden';
      p.b.style.visibility = f < 0.5 ? 'hidden' : '';
      tema.luz(p.b, ok ? q : 0);
      p.d.style.filter = ok
        ? q
          ? `drop-shadow(0 0 ${40 * q}px #f08a40)`
          : ''
        : q
          ? `grayscale(${q}) brightness(${1 - 0.35 * q})`
          : '';
      p.n.style.opacity = ap * fin * (ok ? 1 : 1 - 0.65 * q);
    });
    cuenta.textContent = z < 0 && z >= -3 ? Math.ceil(-z - 1e-6) : '';
    cuenta.style.visibility = cuenta.textContent ? '' : 'hidden';
    cuenta.style.transform = `scale(${1.14 - 0.14 * sale((1 - (-z % 1 || 1)) / 0.3)})`;
    sellos.forEach(({ e, d }, i) => {
      const o = entre(t, H.regla + 0.1 + i * 0.1, H.fin, 0.4);
      d.style.visibility = o ? '' : 'hidden';
      d.style.opacity = o;
      tema.mueve(d, e.entra, o, t - (e.entra ? H.despierta : H.duerme), 0);
    });
    const c = s3((t - H.fin) / 0.6);
    cierre.style.opacity = c;
    logo.style.transform = `scale(${0.92 + 0.08 * sale((t - H.fin) / 0.9)})`;
    lineas.forEach((l, i) => {
      const x = sale((t - H.fin - 0.8 - i * 0.25) / 0.5);
      l.style.opacity = x;
      l.style.transform = `translateX(${(1 - x) * 50}px)`;
    });
    const b = s3((t - H.fin - 1.5) / 0.5);
    boton.style.opacity = b;
    canal.style.opacity = s3((t - H.fin - 1.9) / 0.5);
    boton.style.transform = `scale(${0.88 + 0.12 * b + 0.02 * Math.sin((t - H.fin) * 4) * b})`;
    marca.style.opacity = 1 - c;
    const abre = Math.max(
      entre(t, H.revela + 0.6, H.regla, 0.4),
      entre(t, H.despierta, H.duerme + 0.3, 0.4, 0.8),
      c,
      0.15,
    );
    tema.pinta(t, abre, 0, [656, 1264]);
  };
}

const fuentes = pathToFileURL(RAIZ).href + '/fuentes/';
const css = `
@font-face{font-family:Fr;font-weight:100 900;src:url(${fuentes}fraunces.woff2)}
@font-face{font-family:Qu;font-weight:300 700;src:url(${fuentes}quicksand.woff2)}
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1920px;overflow:hidden;position:relative;color:#fff;font-family:Qu;background:radial-gradient(ellipse 900px 1000px at 50% 42%,#4a423d 0,#242224 48%,#0b0b0d 100%)}
svg{display:block;width:100%;height:100%;overflow:visible}
${runas.css}
.defs{position:absolute;width:0;height:0}
.paisaje{position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:0 0;transform:translate(-756px,312px) scale(1.35)}
.texto{position:absolute;left:40px;width:1000px;text-align:center;text-shadow:0 3px 8px #000,0 0 36px #000}
.texto b{display:block;font:500 120px/1.15 Fr;color:#fff}
.buscada{position:absolute;left:320px;top:530px;width:440px;height:440px;filter:drop-shadow(0 0 34px #f08a4099)}
.piedra{position:absolute;top:640px;width:420px;height:420px}
.cara{position:absolute;inset:0}
.num{position:absolute;top:1060px;width:200px;text-align:center;font:500 84px/1.1 Fr;color:#ffd9ba;text-shadow:0 3px 10px #000}
.cuenta{position:absolute;left:450px;top:1210px;width:180px;height:180px;border:6px solid #d98c5c;border-radius:50%;background:#121214cc;text-align:center;font:500 108px/160px Fr}
.sello{position:absolute;width:460px;height:460px}
.cierre{position:absolute;inset:0}
${cssLogo}
.logo-c{left:170px;top:270px;width:740px;height:716px}
.video{position:absolute;left:170px;width:740px;height:98px;border:2px solid #c98a62aa;border-radius:24px;background:#17171ae6;text-align:center;font:600 44px/94px Qu}
.cierre .boton{position:absolute;left:150px;width:780px;top:1300px;height:116px;border-radius:58px;background:#d98c5c;color:#17110d;font:700 47px/112px Qu;text-align:center}
.marca-r{position:absolute;left:0;width:1080px;top:150px;display:flex;justify-content:center;align-items:center;gap:14px;font:600 36px/1 Qu}
.marca-r svg{width:62px;height:62px}
${
  REDES
    ? `.texto{left:-10px}
.buscada{left:270px}
.piedra{width:380px;height:380px;top:650px}
.num{top:1040px}
.cuenta{left:400px}
.sello{width:440px;height:440px}
.logo-c{left:120px;top:205px}
.video{left:120px}
.cierre .boton{left:100px;top:1225px;font-size:54px}
.canal{position:absolute;left:0;width:980px;top:1358px;text-align:center;font:700 60px/1.2 Qu;text-shadow:0 3px 10px #000}
.marca-r{left:-50px}`
    : ''
}`;
const datos = {
  H,
  RES,
  REDES,
  TRAZOS,
  BUSCADA,
  SELLOS,
  RUNAS: runas.RUNAS,
  EJEMPLO: runas.EJEMPLO,
  MARCA: '@refugioarcano',
  LOGO: logoCompleto(740, '#121214'),
  EMBLEMA: emblemaSvg(62, '#121214'),
  SELLO: `<g transform="translate(-427 -357)">${emblema('url(#cobre)', '#1b1b1e')}</g>`,
  COBRE:
    '<svg><defs><linearGradient id="cobre" gradientUnits="userSpaceOnUse" x1="230" y1="150" x2="630" y2="570"><stop offset="0" stop-color="#f6cfae"/><stop offset=".45" stop-color="#b06a3a"/><stop offset=".6" stop-color="#eab087"/><stop offset="1" stop-color="#96542a"/></linearGradient></defs></svg>',
};
const pagina = `<!DOCTYPE html><meta charset="utf-8"><style>${css}</style><body><script>(${escena})(${JSON.stringify(datos).replace(/</g, '\\u003c')},${runas.tema})</script>`;

(async () => {
  console.log('Respuesta', RES + 1, '· dura', DURA);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'runas-promo-')),
    VISTA = { width: 1080, height: 1920 };
  const nav = await chromium.launch();
  try {
    const html = path.join(tmp, 'v.html');
    fs.writeFileSync(html, pintar(pagina, 'grafito'));
    if (valor('--fotos')) {
      fs.mkdirSync(valor('--fotos'), { recursive: true });
      const p = await nav.newPage({ viewport: VISTA });
      p.on('pageerror', (x) => console.error(x.message));
      await p.goto(pathToFileURL(html).href);
      for (const [n, t] of [0, 1.2, 4, 8, 10.8, 12.2, 15, 20].entries()) {
        await p.evaluate(async (t) => {
          window.at(t);
          await Promise.all([...document.fonts].map((f) => f.load()));
        }, t);
        await p.screenshot({ path: path.join(valor('--fotos'), n + '.png') });
      }
      return;
    }
    if (!valor('--vcsl')) throw new Error('Falta --vcsl: la carpeta de https://github.com/sgossner/VCSL');
    const eventos = { corto: true, dura: DURA, cambio: 0, segunda: 0, fin: H.fin };
    eventos.rondas = [
      { T: H.revela, cuenta: 3, notas: [0, 1, 2].map((j) => H.busca + j * 0.14) },
      { T: H.despierta - 0.7, cuenta: 0, notas: [0.1, 0.25, 0.4].map((x) => H.regla + x) },
      { T: H.duerme - 0.7, cuenta: 0, notas: [], no: true },
    ];
    fs.writeFileSync(path.join(tmp, 'e.json'), JSON.stringify(eventos));
    const wav = path.join(tmp, 'v.wav'),
      destino = path.join(SALIDA, REDES ? 'runas-instagram-tiktok.mp4' : 'corto-runas.mp4');
    const guion = [path.join(__dirname, 'musica_vikinga.py'), path.join(tmp, 'e.json'), wav, valor('--vcsl')];
    execFileSync('python3', guion, { stdio: 'inherit' });
    if (valor('--audio')) return fs.copyFileSync(wav, valor('--audio'));
    fs.mkdirSync(SALIDA, { recursive: true });
    await capturar(nav, html, Math.round(DURA * FPS), tmp, VISTA);
    execFileSync(
      'ffmpeg',
      [
        ...`-y -loglevel error -framerate ${FPS} -i ${tmp}/%04d.jpg -i ${wav}`.split(' '),
        ...CODEC,
        ...`-af loudnorm=I=-15:TP=-1.5:LRA=11 -c:a aac -b:a 256k -ar 48000 -movflags +faststart -t ${DURA}`.split(
          ' ',
        ),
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
