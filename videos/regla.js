// Video horizontal «La regla secreta»: 6 ejemplos, 20 rondas de «¿entra o no entra?», una prueba final y la regla.
// Uso: node videos/regla.js [--tema runas] [--semilla 11] [--marca "@refugioarcano"] [--fotos carpeta]
// Regla: entra el sello cuya luna mira a la estrella. Con --tema runas, la de regla_runas.js. Los demás rasgos se reparten para que no den pistas.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'),
  os = require('os'),
  path = require('path');
const { pathToFileURL } = require('url');
const escena = require('./regla_escena');
const { cssLogo, emblemaSvg, logoCompleto } = require('./logo');
const { pintar } = require('./paletas');
const { FPS, RAIZ, SALIDA, CODEC, capturar } = require('./captura');

const args = process.argv.slice(2),
  valor = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] || '' : '');
const FOTOS = valor('--fotos');
// --vcsl carpeta: usa la música nórdica con instrumentos reales (ver musica_vikinga.py).
const VCSL = valor('--vcsl');
if (valor('--tema') && valor('--tema') !== 'runas') throw new Error('El único tema disponible es runas');
const TEMA = valor('--tema') && require('./regla_runas');
let semilla = Number(valor('--semilla') || (TEMA ? TEMA.semilla : 11));
const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647,
  entero = (n) => Math.floor(azar() * n);
const baraja = (l) => {
  for (let i = l.length - 1; i > 0; i--) {
    const j = entero(i + 1);
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
};

// Un sello al azar; la luna mira a la estrella (±10°) o al menos 115° hacia otro lado.
const sello = (entra) => {
  if (TEMA) return TEMA.sello(entra, azar, entero);
  const a = azar() * 360,
    b = a + 180 + (azar() - 0.5) * 70,
    c = (a + b) / 2 + (azar() < 0.5 ? 0 : 180),
    xy = (g, r) => [
      Math.round(r * Math.cos((g * Math.PI) / 180)),
      Math.round(r * Math.sin((g * Math.PI) / 180)) - 18,
    ];
  const p = [...xy(a, 92), ...xy(b, 104), ...xy(c, 108)],
    recto = (Math.atan2(p[3] - p[1], p[2] - p[0]) * 180) / Math.PI,
    giro = entra ? recto + (azar() - 0.5) * 20 : recto + 115 + azar() * 130;
  return {
    entra,
    p,
    giro: Math.round(giro),
    marco: entero(4),
    puntos: 1 + entero(4),
    extra: entero(3),
    puntas: [4, 5, 8][entero(3)],
  };
};
// Rasgos que alguien podría tomar por la regla.
const lado = (g) => Math.round((((g % 360) + 360) % 360) / 90) % 4;
const RASGOS = TEMA
  ? TEMA.RASGOS
  : {
      marco: (e) => e.marco,
      puntos: (e) => e.puntos,
      extra: (e) => e.extra,
      puntas: (e) => e.puntas,
      'luna abierta hacia': (e) => lado(e.giro),
      'luna a la derecha': (e) => e.p[0] > 0,
      'luna arriba': (e) => e.p[1] > -18,
      'estrella a la derecha': (e) => e.p[2] > 0,
      'estrella arriba': (e) => e.p[3] > -18,
    };
const sesgo = (l) =>
  Math.max(
    ...Object.values(RASGOS).map((f) => {
      const n = {};
      l.forEach((e) => (n[f(e)] = (n[f(e)] || 0) + (e.entra ? 1 : -1)));
      return Math.max(...Object.values(n).map(Math.abs));
    }),
  );
const orden = (n) => {
  for (;;) {
    const l = baraja(Array.from({ length: n }, (_, i) => i < n / 2));
    if (!l.some((x, i) => i > 2 && x === l[i - 1] && x === l[i - 2] && x === l[i - 3])) return l;
  }
};
const tanda = (n, tope, l = orden(n)) => {
  for (let k = 0; k < 4e5; k++) {
    const s = l.map(sello);
    if (sesgo(s) <= tope) return s;
  }
  throw new Error('No encuentro sellos equilibrados con esa semilla');
};
const ejemplos = tanda(6, 1, [true, false, true, false, false, true]),
  parte1 = tanda(10, 1),
  parte2 = tanda(10, 1);
const SELLOS = [...ejemplos, ...parte1, ...parte2];
// En la prueba final, los cuatro sellos comparten adornos: solo cambia lo que importa y su posición.
const primera = entero(4);
const FINALES = [primera, (primera + 1 + entero(3)) % 4].map((ok) => {
  if (TEMA) return { ok, sellos: TEMA.finales(ok, azar, entero) };
  const base = sello(true);
  return {
    ok,
    sellos: [0, 1, 2, 3].map((j) => ({
      ...sello(j === ok),
      marco: base.marco,
      puntos: base.puntos,
      extra: base.extra,
      puntas: base.puntas,
    })),
  };
});
const EJEMPLO = TEMA
  ? TEMA.EJEMPLO
  : {
      entra: true,
      p: [-88, 40, 92, -72, 70, 78],
      giro: -32,
      marco: 0,
      puntos: 3,
      extra: 0,
      puntas: 5,
    };

// Tiempos: compases de 3 s en la primera canción y de 3,25 s en la segunda.
const C = 3.25,
  H = { titulo: 0, intro: 5, observa: 12, reglas: 30, parte1: 39, pausa: 99, parte2: 105 };
H.pausa2 = H.parte2 + 20 * C;
H.finales = H.pausa2 + 2 * C;
H.pregunta = H.finales + 6 * C;
H.revela = H.pregunta + 4 * C;
H.muestra = H.revela + 4 * C;
H.resultado = H.muestra + 3 * C;
H.cierre = H.resultado + 5 * C;
const DURA = H.cierre + 3 * C;
const TIEMPOS = {
  rondas: [
    ...ejemplos.map((_, i) => ({ a: H.observa + i * 3, largo: 3, revela: 0.8 })),
    ...parte1.map((_, i) => ({
      a: H.parte1 + i * 6,
      largo: 6,
      revela: 3.4,
      jugada: true,
      parte: 1,
      n: i + 1,
    })),
    ...parte2.map((_, i) => ({
      a: H.parte2 + i * 2 * C,
      largo: 2 * C,
      revela: 3.4,
      jugada: true,
      parte: 2,
      n: i + 1,
    })),
  ],
  finales: [0, 1].map((i) => ({ a: H.finales + i * 3 * C, largo: 3 * C, revela: 6.2 })),
};
const GALERIA = [true, false].flatMap((v) =>
  SELLOS.map((e, i) => [e, i])
    .filter(([e, i]) => i > 5 && e.entra === v)
    .map((x) => x[1])
    .slice(1, 9)
    .filter((_, i) => i % 2),
);

const css = `
@font-face{font-family:Fr;font-weight:100 900;src:url(${pathToFileURL(RAIZ).href}/fuentes/fraunces.woff2)}
@font-face{font-family:Qu;font-weight:300 700;src:url(${pathToFileURL(RAIZ).href}/fuentes/quicksand.woff2)}
*{box-sizing:border-box;margin:0}
body{width:1920px;height:1080px;overflow:hidden;position:relative;color:#fff;font-family:Qu;background:radial-gradient(ellipse 1200px 800px at 50% 48%,#3a3532 0,#1d1c1e 45%,#0b0b0d 100%)}
svg{display:block;width:100%;height:100%}
.defs{position:absolute;width:0;height:0}
.niebla{position:absolute;width:2160px;height:1224px;left:0;top:0}
.polvo,.lleno,.velo{position:absolute;left:0;top:0;width:1920px;height:1080px}
.velo{background:#09090b}
.brillo{position:absolute;left:260px;top:40px;width:1400px;height:1040px;background:radial-gradient(closest-side,#f0a87066,#f0a87000)}
.texto{position:absolute;left:160px;width:1600px;text-align:center;text-shadow:0 3px 10px #000,0 0 40px #000}
.cab{position:absolute;left:0;width:1920px;top:46px;text-align:center;white-space:pre;font:600 36px/1.2 Qu;color:#eab087}
.lema{position:absolute;left:0;width:1920px;top:98px;text-align:center;font:500 88px/1.15 Fr;text-shadow:0 3px 6px #000,0 4px 22px #000,0 0 50px #000}
.boton{position:absolute;top:480px;width:380px;height:120px;border:2.5px solid #c98a62;border-radius:62px;background:#141416cc;text-align:center;font:600 50px/113px Qu}
.sello{position:absolute;width:540px;height:540px}
.sello svg,.mini svg{overflow:visible}
.puntos{position:absolute;left:0;width:1920px;top:1004px;display:flex;justify-content:center;gap:20px}
.puntos i{width:20px;height:20px;border-radius:50%;border:2px solid #c98a62}
.puntos .si{background:#d98c5c}
.grupo{position:absolute;top:310px;width:400px}
.mini{width:400px;height:400px}
.letra{text-align:center;font:500 62px/1.3 Fr;color:#eab087}
.numero{position:absolute;left:0;width:1920px;text-align:center;font:500 130px/1.1 Fr;color:#eab087}
.fila{position:absolute;left:260px;width:1400px;height:144px;border:2px solid #c98a6288;border-radius:26px;background:#17171ae6;display:flex;align-items:center;padding:0 48px;font:500 42px/1.25 Qu}
.fila b{flex:none;width:460px;font:500 48px/1.15 Fr;color:#eab087}
${cssLogo}
.logo-c{left:1085px;top:128px;width:740px;height:716px}
.suscribe{position:absolute;left:1060px;width:790px;top:880px;text-align:center;font:600 46px/1.3 Qu;text-shadow:0 2px 10px #000}
.marca-r{position:absolute;left:52px;top:40px;display:flex;align-items:center;gap:14px;font:600 32px/1 Qu}
.marca-r svg{width:58px;height:58px}
${TEMA ? TEMA.css : ''}`;
const datos = {
  ...(TEMA ? { TEXTOS: TEMA.TEXTOS, RUNAS: TEMA.RUNAS } : {}),
  SELLOS,
  TIEMPOS,
  FINALES,
  EJEMPLO,
  GALERIA,
  H,
  DURA,
  MARCA: valor('--marca') || '@refugioarcano',
  LOGO: logoCompleto(740, '#121214'),
  EMBLEMA: emblemaSvg(58, '#121214'),
};
const pagina = `<!DOCTYPE html><meta charset="utf-8"><style>${css}</style><body><script>(${escena})(${JSON.stringify(datos).replace(/</g, '\\u003c')}${TEMA ? ',' + TEMA.tema : ''})</script>`;

(async () => {
  const sn = (l) => l.map((e) => (e.entra ? 'S' : 'N')).join('');
  console.log(
    'Ejemplos',
    sn(ejemplos),
    '· parte 1',
    sn(parte1),
    '· parte 2',
    sn(parte2),
    '· finales',
    FINALES.map((f) => 'ABCD'[f.ok]).join(''),
    '· dura',
    DURA,
  );
  console.log('Tiempos', JSON.stringify(H));
  // Cuánto acierta quien siga un solo rasgo falso en toda la partida (azar: 10 de 20).
  for (const [k, f] of Object.entries(RASGOS)) {
    const n = {};
    [...parte1, ...parte2].forEach((e) => ((n[f(e)] ||= [0, 0]), n[f(e)][+e.entra]++));
    console.log(
      ' ',
      k + ':',
      Object.values(n).reduce((s, x) => s + Math.max(...x), 0),
      'de 20 como máximo',
    );
  }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'regla-')),
    VISTA = { width: 1920, height: 1080 };
  const nav = await chromium.launch();
  try {
    const html = path.join(tmp, 'v.html');
    fs.writeFileSync(html, pintar(pagina, 'grafito'));
    if (FOTOS) {
      fs.mkdirSync(FOTOS, { recursive: true });
      const p = await nav.newPage({ viewport: VISTA });
      p.on('pageerror', (x) => console.error(x.message));
      await p.goto(pathToFileURL(html).href);
      const r = TIEMPOS.rondas;
      const l = [
        3,
        9,
        r[0].a + 2,
        r[1].a + 2,
        36,
        r[6].a + 2,
        r[7].a + 4.6,
        r[8].a + 4.6,
        r[9].a + 5.5,
        102,
        H.finales + 3,
        H.finales + 8,
        H.pregunta + 9,
        H.revela + 7,
        H.revela + 11,
        H.muestra + 7,
        H.resultado + 10,
        H.cierre + 6,
      ];
      for (const [n, t] of l.entries()) {
        await p.evaluate(async (t) => {
          window.at(t);
          await Promise.all([...document.fonts].map((f) => f.load()));
        }, t);
        await p.screenshot({ path: path.join(FOTOS, String(n).padStart(2, '0') + '.png') });
      }
      return;
    }
    fs.mkdirSync(SALIDA, { recursive: true });
    const eventos = {
      calma: [[H.finales, H.revela]],
      dura: DURA,
      cambio: H.pausa + 0.5,
      segunda: H.parte2,
      fin: H.cierre,
      inicio: 6,
      vueltas: [8, 12],
    };
    eventos.rondas = [
      ...TIEMPOS.rondas.map((r, i) => ({
        T: r.a + r.revela,
        notas: [],
        no: !SELLOS[i].entra,
        cuenta: r.jugada ? 3 : 0,
      })),
      ...TIEMPOS.finales.map((r) => ({
        T: r.a + r.revela,
        notas: [0, 1, 2, 3].map((j) => r.a + 0.2 + j * 0.15),
      })),
      { T: H.revela, notas: [] },
    ].sort((a, b) => a.T - b.T);
    fs.writeFileSync(path.join(tmp, 'e.json'), JSON.stringify(eventos));
    const wav = path.join(tmp, 'v.wav'),
      destino = path.join(SALIDA, (TEMA ? TEMA.salida : 'la-regla-secreta') + '.mp4');
    execFileSync(
      'python3',
      [
        path.join(__dirname, VCSL ? 'musica_vikinga.py' : TEMA ? TEMA.musica : 'musica_humo.py'),
        path.join(tmp, 'e.json'),
        wav,
        ...(VCSL ? [VCSL] : []),
      ],
      {
        stdio: 'inherit',
      },
    );
    if (valor('--audio')) return fs.copyFileSync(wav, valor('--audio'));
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
