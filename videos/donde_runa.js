// Video horizontal «¿Dónde está la runa?»: 12 rondas; en cada una, una runa se esconde en una de tres piedras.
// Con --vertical sale la versión para TikTok (1080 × 1920), lejos de los botones y la descripción.
// Uso: node videos/donde_runa.js [--vertical] [--resultados 2,1,3,...] [--marca "@refugioarcano"] [--fotos carpeta] [--audio salida.wav] [--musica nordica|epica|misterio|vikinga]
// La música «vikinga» usa grabaciones reales: añade --vcsl con la carpeta de https://github.com/sgossner/VCSL (CC0).
// Las respuestas se sortean: es un juego de azar, y así se dice al final.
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
const VERTICAL = args.includes('--vertical');
const FOTOS = valor('--fotos'),
  MUSICA = valor('--musica') || 'nordica';
if (!['nordica', 'epica', 'misterio', 'vikinga'].includes(MUSICA))
  throw new Error('--musica: nordica, epica, misterio o vikinga');

// Nombre reconstruido, significado habitual y trazo de cada runa.
const LISTA = [
  ['Raido', 'el viaje', 'M-26 70V-70L26-42L-26-8L28 70'],
  ['Kenaz', 'la antorcha', 'M28-62L-28 0L28 62'],
  ['Gebo', 'el regalo', 'M-36-62L36 62M36-62L-36 62'],
  ['Laguz', 'el agua', 'M-14 70V-70L28-34'],
  ['Berkano', 'el abedul', 'M-24 70V-70L26-36L-24-2L26 34L-24 70'],
  ['Hagalaz', 'el granizo', 'M-28-70V70M28-70V70M-28-22L28 22'],
  ['Ehwaz', 'el caballo', 'M-32 70V-70L0-32L32-70V70'],
  ['Fehu', 'la riqueza', 'M-22 70V-70M-22 12L32-26M-22-26L32-64'],
  ['Isa', 'el hielo', 'M0-70V70'],
  ['Uruz', 'el toro salvaje', 'M-28 70V-70L28-30V70'],
  ['Mannaz', 'el ser humano', 'M-32 70V-70L32-8M32 70V-70L-32-8'],
  ['Dagaz', 'el día', 'M-34-70V70L34-70V70L-34-70'],
];
const N = LISTA.length;
const sorteo = () => {
  for (;;) {
    const l = Array.from({ length: N }, () => randomInt(3));
    if (
      !l.some((x, i) => i > 1 && x === l[i - 1] && x === l[i - 2]) &&
      [0, 1, 2].every((k) => l.filter((x) => x === k).length > 2)
    )
      return l;
  }
};
const RES = valor('--resultados')
  ? valor('--resultados')
      .split(',')
      .map((x) => x - 1)
  : sorteo();
if (RES.length !== N || RES.some((x) => ![0, 1, 2].includes(x)))
  throw new Error('--resultados: doce números del 1 al 3');
// Cada piedra equivocada muestra otra runa de la lista, sin repetir dentro de la ronda.
const RONDAS = LISTA.map((_, i) => {
  const otras = [(i + 4) % N, (i + 7) % N];
  return [0, 1, 2].map((j) => (j === RES[i] ? i : otras.shift()));
});

const C = 3.25,
  H = { reglas: 5.5, parte1: 12, pausa: 72, parte2: 78 };
H.resultado = H.parte2 + 7 * 3 * C;
H.cierre = H.resultado + 4 * C;
const DURA = H.cierre + 3 * C;
const TIEMPOS = LISTA.map((_, i) =>
  i < 5
    ? { a: H.parte1 + i * 12, largo: 12, busca: 2.7, revela: 8.4, cuenta: 5 }
    : { a: H.parte2 + (i - 5) * 3 * C, largo: 3 * C, busca: 2.4, revela: 6.3, cuenta: 3 },
);

function escena(D, TEMA) {
  const { LISTA, RONDAS, RES, TIEMPOS, H } = D;
  const lim = (x) => Math.max(0, Math.min(1, x)),
    s3 = (x) => ((x = lim(x)), x * x * (3 - 2 * x)),
    sale = (x) => 1 - (1 - lim(x)) ** 3,
    entre = (t, a, b, e = 0.4, f = 0.3) => s3((t - a) / e) * (1 - s3((t - b + f) / f));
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
  const trazo = (n, clase = 'r', extra = '') => `<path class="${clase}" d="${LISTA[n][2]}" ${extra}/>`;

  // El degradado va en un dibujo siempre presente: si está en una ronda oculta, no se pinta.
  crear(
    'defs',
    '<svg><defs><linearGradient id="cobre" gradientUnits="userSpaceOnUse" x1="230" y1="150" x2="630" y2="570"><stop offset="0" stop-color="#f6cfae"/><stop offset=".45" stop-color="#b06a3a"/><stop offset=".6" stop-color="#eab087"/><stop offset="1" stop-color="#96542a"/></linearGradient></defs></svg>',
  );
  if (D.VERTICAL) crear('paisaje').append(...document.querySelectorAll('.fondo-r,.fuego'));
  const velo = crear('velo');
  const texto = (html, a, b, css, vertical) => {
    const d = crear('texto', html, D.VERTICAL ? css + ';' + vertical : css);
    return (t) => {
      const o = entre(t, a, b);
      d.style.visibility = o ? '' : 'hidden';
      d.style.opacity = o;
      d.style.transform = `translateY(${(1 - sale((t - a) / 0.6)) * 22}px)`;
    };
  };
  const SUB = 'font:500 48px/1.4 Qu;color:#f0dfd0';
  const partes = [
    texto(
      '¿Dónde está la runa?',
      0.2,
      H.reglas - 0.1,
      'top:380px;font:500 146px/1.1 Fr',
      'top:560px;font-size:150px',
    ),
    texto(
      'Tres piedras. Solo una la esconde.',
      1,
      H.reglas - 0.1,
      'top:580px;' + SUB,
      'top:930px;font-size:46px',
    ),
    texto(
      'Mira la runa y siente<br>dónde se esconde',
      H.reglas,
      H.parte1 - 0.1,
      'top:310px;font:500 100px/1.16 Fr',
      'top:540px;font-size:96px',
    ),
    texto(
      'Elige antes de que acabe la cuenta y suma tus aciertos',
      H.reglas + 1.2,
      H.parte1 - 0.1,
      'top:590px;' + SUB,
      'top:830px;font-size:46px',
    ),
    texto(
      'Ahora, más rápido',
      H.pausa,
      H.parte2 - 0.1,
      'top:350px;font:500 124px/1.12 Fr',
      'top:560px;font-size:132px',
    ),
    texto(
      'Solo 3 segundos para elegir. No lo pienses.',
      H.pausa + 0.9,
      H.parte2 - 0.1,
      'top:545px;' + SUB,
      'top:880px;font-size:46px',
    ),
    texto(
      '¿Cuántas encontraste?',
      H.resultado,
      H.cierre - 0.2,
      'top:100px;font:500 92px/1.15 Fr',
      'top:270px;font-size:100px',
    ),
    texto(
      'Es un juego de azar: lo normal son 4 de 12',
      H.resultado + 4.6,
      H.cierre - 0.2,
      'top:935px;font:500 42px/1.4 Qu;color:#f0dfd0',
      'top:1310px;font-size:40px',
    ),
  ];
  const filas = [
    ['0 a 2', 'Las runas se escondieron bien'],
    ['3 a 5', 'Lo más habitual al azar'],
    ['6 o 7', '¡Qué buena racha!'],
    ['8 o más', 'Muy poco frecuente: unas 2 de cada 100'],
  ].map(([a, b], i) =>
    crear('fila', `<b>${a}</b><span>${b}</span>`, `top:${D.VERTICAL ? 520 + i * 180 : 255 + i * 164}px`),
  );

  const X = D.VERTICAL ? [190, 490, 790] : [480, 960, 1440],
    ANCHO = D.VERTICAL ? 380 : 500;
  const juegos = RONDAS.map((fila, i) => {
    const caja = crear('juego'),
      grande = crear('busca', `<svg viewBox="-110 -110 220 220">${trazo(i)}</svg>`, '', caja),
      nombre = crear('nombre', `<b>${LISTA[i][0]}</b>${LISTA[i][1]}`, '', caja),
      pregunta = crear('pregunta', `¿Dónde está ${LISTA[i][0]}?`, '', caja);
    const piedras = fila.map((n, j) => {
      const forma = (i * 3 + j * 2 + (j > 1 ? 1 : 0)) % 4,
        d = crear('piedra', '', `left:${X[j] - ANCHO / 2}px`, caja),
        a = crear(
          'cara',
          tema.piedra(forma, `<g transform="translate(0 -2) scale(.6)">${D.SELLO}</g>`),
          '',
          d,
        ),
        b = crear('cara', tema.piedra(forma, `<g transform="scale(1.75)">${trazo(n)}</g>`), '', d),
        numero = crear('num', j + 1, `left:${X[j] - 100}px`, caja);
      return { d, a, b, numero };
    });
    return { caja, grande, nombre, pregunta, piedras };
  });
  const cab = crear('cab'),
    lema = crear('lema'),
    cuenta = crear('cuenta'),
    puntos = crear('puntos', '<i></i>'.repeat(LISTA.length));
  const logo = crear('logo-c', D.LOGO),
    suscribe = crear(
      'suscribe',
      D.VERTICAL
        ? '¿Cuántas encontraste?<br><b>Sígueme para más desafíos</b>'
        : 'Suscríbete para más desafíos',
    ),
    marca = crear('marca-r', D.EMBLEMA);
  marca.append(D.MARCA);

  window.at = (t) => {
    marca.dataset.t = t;
    partes.forEach((p) => p(t));
    const i = TIEMPOS.findIndex((r) => t >= r.a && t < r.a + r.largo);
    juegos.forEach((g, n) => (g.caja.style.display = n == i ? '' : 'none'));
    cab.textContent = lema.textContent = cuenta.textContent = '';
    let abre = 0.12,
      hechas = t >= H.parte1 && t < H.resultado ? TIEMPOS.filter((r) => t >= r.a + r.revela).length : -1;
    if (i >= 0) {
      const r = TIEMPOS[i],
        g = juegos[i],
        x = t - r.a,
        z = x - r.revela,
        fin = 1 - s3((x - r.largo + 0.4) / 0.35),
        va = s3((x - r.busca + 0.5) / 0.75);
      cab.textContent = `Ronda ${i + 1} de ${LISTA.length}`;
      // La runa buscada se presenta en grande y sube junto a la pregunta.
      g.grande.style.opacity = s3((x - 0.1) / 0.5) * (1 - s3((z + 0.1) / 0.25));
      g.grande.style.transform = `translateY(${(D.VERTICAL ? -225 : -172) * va}px) scale(${(0.92 + 0.08 * sale(x / 0.6)) * (1 - 0.58 * va)})`;
      tema.luz(g.grande, s3((x - 0.3) / 0.6));
      g.nombre.style.opacity = s3((x - 0.45) / 0.45) * (1 - s3((x - r.busca + 0.55) / 0.3));
      g.pregunta.style.opacity = s3((x - r.busca) / 0.4) * (1 - s3((z + 0.1) / 0.25));
      g.piedras.forEach((p, j) => {
        const ap = sale((x - r.busca + 0.1 - j * 0.14) / 0.6),
          ok = j == RES[i],
          f = lim((z - (ok ? 0.35 : 0)) / 0.5),
          q = s3((z - 0.75) / 0.4),
          espera = z < 0 ? 5 * Math.sin(x * 1.7 + j * 1.3) : 0;
        p.d.style.opacity = ap * fin * (ok ? 1 : 1 - 0.5 * q);
        p.d.style.transform = `translateY(${(1 - ap) * 90 + espera * 0.5}px) scale(${ok ? 1 + 0.07 * q : 1 - 0.05 * q}) scaleX(${Math.max(0.02, Math.abs(Math.cos(Math.PI * s3(f))))})`;
        p.a.style.visibility = f < 0.5 ? '' : 'hidden';
        p.b.style.visibility = f < 0.5 ? 'hidden' : '';
        tema.luz(p.b, ok ? q : 0);
        p.d.style.filter = ok
          ? q
            ? `drop-shadow(0 0 ${44 * q}px #f08a40)`
            : ''
          : q
            ? `grayscale(${q}) brightness(${1 - 0.35 * q})`
            : '';
        p.numero.style.opacity = ap * fin * (ok || z < 0 ? 1 : 1 - 0.65 * q);
        p.numero.style.color = ok && q > 0.5 ? '#ffd9ba' : '';
      });
      if (z < 0 && z >= -r.cuenta) {
        cuenta.textContent = Math.ceil(-z - 1e-6);
        const k = 1 - (-z % 1 || 1);
        cuenta.style.transform = `scale(${1.14 - 0.14 * sale(k / 0.3)})`;
      }
      if (z > 0.7) lema.textContent = `Estaba en la ${RES[i] + 1}`;
      lema.style.opacity = s3((z - 0.7) / 0.3) * fin;
      abre = 0.12 + 0.88 * s3((z - 0.6) / 0.7) * fin;
    }
    cuenta.style.visibility = cuenta.textContent ? '' : 'hidden';
    puntos.style.opacity = hechas >= 0 && i >= 0 ? 1 : 0;
    [...puntos.children].forEach((p, n) => (p.className = n < hechas ? 'si' : ''));
    if (t >= H.cierre) abre = 0.12 + 0.88 * s3((t - H.cierre) / 1.6);
    const mov = s3((t - H.cierre + 0.4) / 0.5);
    if (D.VERTICAL) tema.pinta(t, abre, 0, [656, 1264]);
    else tema.pinta(t, abre, -440 * mov, [130, 1790 - 890 * mov]);
    velo.style.opacity =
      0.72 *
      Math.max(
        1 - s3((t - H.parte1 + 0.3) / 0.6),
        entre(t, H.pausa - 0.3, H.parte2 + 0.2, 0.5, 0.5),
        entre(t, H.resultado - 0.3, H.cierre + 0.6, 0.5, 0.8),
      );
    filas.forEach((f, n) => {
      const a = H.resultado + 0.7 + n * 0.7,
        o = entre(t, a, H.cierre - 0.2, 0.5);
      f.style.visibility = o ? '' : 'hidden';
      f.style.opacity = o;
      f.style.transform = `translateX(${(1 - sale((t - a) / 0.6)) * 50}px)`;
    });
    const c = s3((t - H.cierre - 0.6) / 1.1);
    logo.style.opacity = c;
    logo.style.transform = `scale(${0.94 + 0.06 * c})`;
    suscribe.style.opacity = s3((t - H.cierre - 1.6) / 0.7);
    marca.style.opacity = 0.8 * (1 - c);
  };
}

const fuentes = pathToFileURL(RAIZ).href + '/fuentes/';
const css = `
@font-face{font-family:Fr;font-weight:100 900;src:url(${fuentes}fraunces.woff2)}
@font-face{font-family:Qu;font-weight:300 700;src:url(${fuentes}quicksand.woff2)}
*{box-sizing:border-box;margin:0}
body{width:1920px;height:1080px;overflow:hidden;position:relative;color:#fff;font-family:Qu;background:radial-gradient(ellipse 1300px 800px at 50% 46%,#4a423d 0,#242224 48%,#0b0b0d 100%)}
svg{display:block;width:100%;height:100%;overflow:visible}
.sello{position:absolute;width:540px;height:540px}
.defs{position:absolute;width:0;height:0}
.velo,.juego{position:absolute;left:0;top:0;width:1920px;height:1080px}
.velo{background:#09090b}
.texto{position:absolute;left:160px;width:1600px;text-align:center;text-shadow:0 3px 10px #000,0 0 40px #000}
.cab{position:absolute;left:0;width:1920px;top:40px;text-align:center;font:600 36px/1.2 Qu;color:#eab087}
.lema,.pregunta{position:absolute;left:0;width:1920px;top:96px;text-align:center;font:500 88px/1.15 Fr;text-shadow:0 3px 6px #000,0 4px 22px #000}
.pregunta{top:92px;font-size:80px}
.busca{position:absolute;left:760px;top:220px;width:400px;height:400px;filter:drop-shadow(0 0 30px #f08a4099)}
.nombre{position:absolute;left:0;width:1920px;top:640px;text-align:center;font:500 56px/1.3 Qu;color:#f0dfd0;text-shadow:0 3px 14px #000}
.nombre b{display:block;font:500 124px/1.15 Fr;color:#fff}
.piedra{position:absolute;top:322px;width:500px;height:500px}
.cara{position:absolute;inset:0}
.num{position:absolute;top:818px;width:200px;text-align:center;font:500 66px/1.1 Fr;color:#eab087;text-shadow:0 3px 10px #000}
.cuenta{position:absolute;left:1590px;top:70px;width:150px;height:150px;border:5px solid #d98c5c;border-radius:50%;background:#121214cc;text-align:center;font:500 88px/132px Fr}
.puntos{position:absolute;left:0;width:1920px;top:1022px;display:flex;justify-content:center;gap:18px}
.puntos i{width:18px;height:18px;border-radius:50%;border:2px solid #c98a62}
.puntos .si{background:#d98c5c}
.fila{position:absolute;left:310px;width:1300px;height:138px;border:2px solid #c98a6288;border-radius:26px;background:#17171ae6;display:flex;align-items:center;padding:0 52px;font:500 44px/1.25 Qu}
.fila b{flex:none;width:300px;font:500 54px/1.15 Fr;color:#eab087}
${cssLogo}
.logo-c{left:1085px;top:128px;width:740px;height:716px}
.suscribe{position:absolute;left:1060px;width:790px;top:880px;text-align:center;font:600 46px/1.3 Qu;text-shadow:0 2px 10px #000}
.marca-r{position:absolute;left:52px;top:36px;display:flex;align-items:center;gap:14px;font:600 32px/1 Qu}
.marca-r svg{width:58px;height:58px}
${runas.css}
.lema{top:96px}
${
  VERTICAL
    ? `body{width:1080px;height:1920px;background:radial-gradient(ellipse 900px 1000px at 50% 42%,#4a423d 0,#242224 48%,#0b0b0d 100%)}
.sello{opacity:0!important}
.paisaje{position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:0 0;transform:translate(-756px,312px) scale(1.35)}
.velo,.juego{width:1080px;height:1920px}
.texto{left:40px;width:900px}
.texto,.fila span{text-wrap:balance}
.marca-r{left:0;width:980px;top:136px;justify-content:center;font-size:36px}
.cab{width:980px;top:216px;font-size:38px}
.pregunta{width:980px;top:272px;font-size:88px}
.lema{width:980px;top:290px;font-size:112px}
.busca{left:290px;top:565px}
.nombre{width:980px;top:1000px}
.piedra{top:650px;width:380px;height:380px}
.num{top:1040px;font-size:84px}
.cuenta{left:400px;top:1210px;width:180px;height:180px;font-size:108px;line-height:162px}
.puntos{width:980px;top:1436px}
.fila{left:60px;width:860px;height:152px;padding:0 40px;font-size:40px}
.fila b{width:240px;font-size:54px}
.logo-c{left:120px;top:330px}
.suscribe{left:40px;width:900px;top:1110px;font-size:50px;line-height:1.5}`
    : ''
}`;
const datos = {
  VERTICAL,
  LISTA,
  RONDAS,
  RES,
  TIEMPOS,
  H,
  RUNAS: runas.RUNAS,
  EJEMPLO: runas.EJEMPLO,
  MARCA: valor('--marca') || '@refugioarcano',
  LOGO: logoCompleto(740, '#121214'),
  EMBLEMA: emblemaSvg(58, '#121214'),
  SELLO: `<g transform="translate(-427 -357)">${emblema('url(#cobre)', '#1b1b1e')}</g>`,
};
const pagina = `<!DOCTYPE html><meta charset="utf-8"><style>${css}</style><body><script>(${escena})(${JSON.stringify(datos).replace(/</g, '\\u003c')},${runas.tema})</script>`;

(async () => {
  console.log('Respuestas', RES.map((x) => x + 1).join(','), '· dura', DURA, JSON.stringify(H));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'donde-')),
    VISTA = VERTICAL ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 };
  const nav = await chromium.launch();
  try {
    const html = path.join(tmp, 'v.html');
    fs.writeFileSync(html, pintar(pagina, 'grafito'));
    if (FOTOS) {
      fs.mkdirSync(FOTOS, { recursive: true });
      const p = await nav.newPage({ viewport: VISTA });
      p.on('pageerror', (x) => console.error(x.message));
      await p.goto(pathToFileURL(html).href);
      const a = TIEMPOS[0].a,
        b = TIEMPOS[6].a;
      for (const [n, t] of [
        3,
        9,
        a + 1.5,
        a + 2.6,
        a + 5,
        a + 8.65,
        a + 10.5,
        75,
        b + 1.5,
        b + 4.5,
        b + 8,
        H.resultado + 9,
        H.cierre + 6,
      ].entries()) {
        await p.evaluate(async (t) => {
          window.at(t);
          await Promise.all([...document.fonts].map((f) => f.load()));
        }, t);
        await p.screenshot({ path: path.join(FOTOS, String(n).padStart(2, '0') + '.png') });
      }
      // Fondo para la miniatura: las tres piedras, sin textos.
      await p.evaluate((t) => {
        window.at(t);
        document
          .querySelectorAll('.cab,.pregunta,.busca,.cuenta,.puntos,.marca-r,.num')
          .forEach((e) => (e.style.display = 'none'));
      }, a + 5);
      await p.screenshot({ path: path.join(FOTOS, 'fondo.png') });
      return;
    }
    const eventos = {
      dura: DURA,
      cambio: H.pausa + 0.5,
      segunda: H.parte2,
      fin: H.cierre,
      inicio: 6,
      vueltas: [6, 8],
    };
    eventos.rondas = TIEMPOS.map((r) => ({
      T: r.a + r.revela,
      cuenta: r.cuenta,
      notas: [0, 1, 2].map((j) => r.a + r.busca + j * 0.14),
    }));
    fs.writeFileSync(path.join(tmp, 'e.json'), JSON.stringify(eventos));
    const wav = path.join(tmp, 'v.wav'),
      destino = path.join(SALIDA, VERTICAL ? 'donde-esta-la-runa-tiktok.mp4' : 'donde-esta-la-runa.mp4');
    const guion = { nordica: ['musica_runas.py'], vikinga: ['musica_vikinga.py', valor('--vcsl')] }[
      MUSICA
    ] || ['musica_estilos.py', MUSICA];
    execFileSync(
      'python3',
      [path.join(__dirname, guion[0]), path.join(tmp, 'e.json'), wav, ...guion.slice(1)],
      { stdio: 'inherit' },
    );
    if (valor('--audio')) return fs.copyFileSync(wav, valor('--audio'));
    fs.mkdirSync(SALIDA, { recursive: true });
    await capturar(nav, html, Math.round(DURA * FPS), tmp, VISTA);
    execFileSync(
      'ffmpeg',
      [
        ...`-y -loglevel error -framerate ${FPS} -i ${tmp}/%04d.jpg -i ${wav}`.split(' '),
        ...CODEC,
        ...`-af loudnorm=I=-15:TP=-1.5:LRA=11 -c:a aac -b:a 192k -ar 48000 -movflags +faststart -t ${DURA}`.split(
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
