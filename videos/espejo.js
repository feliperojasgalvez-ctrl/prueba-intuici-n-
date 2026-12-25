// Reel vertical «El espejo de obsidiana»: tres figuras escondidas en el humo y un cierre sin ninguna.
// Uso: node videos/espejo.js [--dificil] [--nivel] [--resultados 2,1,3] [--marca "Refugio Arcano"] [--prueba carpeta]
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const { randomInt } = require('crypto');
const fs = require('fs'),
  os = require('os'),
  path = require('path');
const { pathToFileURL } = require('url');
const { comun, estilos } = require('./escenas');
const { FPS, RAIZ, SALIDA, CODEC, dibujos, capturar } = require('./captura');

const args = process.argv.slice(2),
  valor = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] || '' : '');
const MARCA = valor('--marca') || 'Refugio Arcano',
  PRUEBA = valor('--prueba'),
  DIFICIL = args.includes('--dificil'),
  NIVEL = args.includes('--nivel') ? (DIFICIL ? 2 : 1) : 0; // etiqueta de serie al inicio
// Una respuesta en cada posición, sin que salgan en orden (1-2-3 o 3-2-1), que sería fácil de adivinar.
const orden = [
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
][randomInt(4)];
const res = valor('--resultados')
  ? valor('--resultados')
      .split(',')
      .map((x) => x - 1)
  : orden;
if (res.length !== 3 || res.some((r) => ![0, 1, 2].includes(r)))
  throw new Error('--resultados necesita tres números del 1 al 3, como 2,1,3');

// Tiempos en segundos. Cada ronda dura 10 s y se aclara a los 6,5 s.
const DURA = 48,
  INICIO = 4,
  RONDA = 10,
  ACLARA = 6.5,
  LIBRE = 34,
  CIERRE = 43.6;

const css = `
body{background:radial-gradient(circle at 540px 850px,#2a1a4a 0,#0e0c14 62%)}
.marca{top:205px}
.titulo{top:256px;height:190px;font-size:74px}
.texto{left:130px;width:820px;top:1290px;font-size:46px}
#espejo{position:absolute;left:190px;top:500px;width:700px;height:700px;border-radius:50%}
#aro{position:absolute;left:140px;top:450px;width:800px;height:800px}
.figura{position:absolute;top:1282px;width:240px;height:232px;border-radius:26px;background:#ffffff14;text-align:center;font:700 34px/1 Qu;padding-top:14px}
.figura svg{width:160px;height:160px;margin:0 auto 8px}`;

const js = `
// Cada figura: trazos [camino, claro u oscuro, grosor (0 = relleno)] en un cuadro de 100 x 100.
const F = {
  Luna: ['la Luna', [['M62 12A40 40 0 1 0 62 88A32 38 0 0 1 62 12Z', 1, 0]]],
  Llave: ['la llave', [['M50 8A17 17 0 1 0 50 42A17 17 0 1 0 50 8Z', 1, 9], ['M50 42V92M50 72H68M50 88H64', 1, 9]]],
  Corona: ['la corona', [['M14 82L8 26L32 50L50 14L68 50L92 26L86 82Z', 1, 0], ['M14 70H86', 0, 4]]],
  Gato: ['el gato', [['M16 8L38 26H62L84 8V60A34 32 0 0 1 16 60Z', 1, 0], ['M30 48Q37 40 44 48Q37 56 30 48ZM56 48Q63 40 70 48Q63 56 56 48ZM46 66H54L50 71Z', 0, 0]]],
  'Búho': ['el búho', [['M18 6L38 18H62L82 6V62A32 34 0 0 1 18 62Z', 1, 0], ['M35 28A12 12 0 1 0 35.1 28ZM65 28A12 12 0 1 0 65.1 28ZM45 54H55L50 66Z', 0, 0], ['M35 35A5 5 0 1 0 35.1 35ZM65 35A5 5 0 1 0 65.1 35Z', 1, 0]]],
  Mariposa: ['la mariposa', [['M47 46Q10-8 4 28Q4 56 47 54ZM53 46Q90-8 96 28Q96 56 53 54ZM47 56Q8 58 20 84Q38 98 48 62ZM53 56Q92 58 80 84Q62 98 52 62Z', 1, 0], ['M50 34V84M50 34Q46 20 38 16M50 34Q54 20 62 16', 1, 5]]],
  Serpiente: ['la serpiente', [['M78 16H40A17 17 0 0 0 40 50H60A17 17 0 0 1 60 84H18', 1, 14], ['M78 12A3 3 0 1 0 78.1 12Z', 0, 0]]],
  Llama: ['la llama', [['M52 4Q60 26 74 42Q90 62 74 82Q62 94 50 94Q36 94 26 82Q12 62 28 44Q34 52 38 54Q36 26 52 4Z', 1, 0], ['M50 56Q66 72 56 84Q50 88 44 84Q34 74 50 56Z', 0, 0]]],
  Ojo: ['el ojo', [['M4 52Q50 4 96 52Q50 98 4 52Z', 1, 0], ['M50 32A20 20 0 1 0 50.1 32Z', 0, 0], ['M50 43A9 9 0 1 0 50.1 43Z', 1, 0]]],
};
const DIFICIL = ${DIFICIL};
// En el nivel difícil las opciones se parecen y la figura va inclinada, más pequeña y descentrada: [giro, tamaño, x, y].
const RONDAS = DIFICIL ? [['Corona', 'Gato', 'Búho'], ['Luna', 'Serpiente', 'Llave'], ['Mariposa', 'Llama', 'Ojo']]
  : [['Luna', 'Llave', 'Corona'], ['Gato', 'Búho', 'Mariposa'], ['Serpiente', 'Llama', 'Ojo']];
const TENUE = DIFICIL ? [.2, .165, .14] : [.25, .17, .12];
const POSE = DIFICIL ? [[-24, .8, .1, -.08], [38, .76, -.11, .07], [-32, .72, .07, .11]] : [[0, 1, 0, 0], [0, 1, 0, 0], [0, 1, 0, 0]];
const LADO = 350;
const mascara = (nombre, [giro, escala, dx, dy]) => {
  const c = document.createElement('canvas'); c.width = c.height = LADO;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.filter = 'blur(2px)'; x.translate(LADO * (.5 + dx), LADO * (.5 + dy)); x.rotate(giro * Math.PI / 180); x.scale(LADO * .0052 * escala, LADO * .0052 * escala); x.translate(-50, -50); x.lineCap = x.lineJoin = 'round';
  F[nombre][1].forEach(([d, claro, g]) => {
    x.globalCompositeOperation = claro ? 'source-over' : 'destination-out'; x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = g;
    g ? x.stroke(new Path2D(d)) : x.fill(new Path2D(d));
  });
  const p = x.getImageData(0, 0, LADO, LADO).data;
  return Float32Array.from({ length: LADO * LADO }, (_, i) => p[i * 4 + 3] / 255);
};
const secretas = RONDAS.map((r, i) => mascara(r[RES[i]], POSE[i]));
const icono = nombre => '<svg viewBox="-4 -4 108 108"><defs><mask id="m' + nombre + '">' + F[nombre][1].map(([d, claro, g]) => {
  const c = claro ? '#fff' : '#000';
  return '<path d="' + d + '" ' + (g ? 'fill=none stroke-linecap=round stroke-linejoin=round stroke-width=' + g + ' stroke' : 'fill') + '="' + c + '"/>';
}).join('') + '</mask></defs><rect x=-4 y=-4 width=108 height=108 fill="#cdb5ee" mask="url(#m' + nombre + ')"/></svg>';

const lienzo = document.createElement('canvas'); lienzo.id = 'espejo'; lienzo.width = lienzo.height = LADO;
document.body.append(lienzo);
const cx = lienzo.getContext('2d'), img = cx.createImageData(LADO, LADO);
// Ruido suave en tres dimensiones (la tercera es el tiempo).
let semilla = 20; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const TAB = Float32Array.from({ length: 4096 }, azar), h = (x, y, z) => TAB[(x * 73 + y * 1217 + z * 2797) & 4095];
const ruido = (x, y, z) => {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  let a = x - X, b = y - Y, c = z - Z; a *= a * (3 - 2 * a); b *= b * (3 - 2 * b); c *= c * (3 - 2 * c);
  const q = k => { const o = h(X, Y, k), p = h(X, Y + 1, k), u = o + (h(X + 1, Y, k) - o) * a; return u + (p + (h(X + 1, Y + 1, k) - p) * a - u) * b; };
  const m = q(Z); return m + (q(Z + 1) - m) * c;
};
const humo = (t, figura, fuerza, claro) => {
  const d = img.data;
  for (let j = 0, i = 0; j < LADO; j++) for (let k = 0; k < LADO; k++, i++) {
    const u = k / LADO, v = j / LADO, r = Math.hypot(u - .5, v - .5) * 2, o = i * 4;
    if (r > 1.01) { d[o + 3] = 0; continue; }
    const w = ruido(u * 3 + 9, v * 3 + t * .12, t * .16), w2 = ruido(u * 3 + 40, v * 3 + 7, t * .16 + 5);
    const x = u * 4 + w * 2.6, y = v * 4 + w2 * 2.6 + t * .16;
    let n = ruido(x, y, t * .2) * .55 + ruido(x * 2.1, y * 2.1, t * .28 + 3) * .29 + ruido(x * 4.3, y * 4.3, t * .35 + 8) * .16;
    n = Math.max(0, (n - .34) * 2.1);
    const m = figura ? figura[i] : 0;
    // La figura brilla solo donde hay humo, y al aclararse el humo de alrededor se retira.
    let b = n * .62 * (1 - .6 * claro) + m * fuerza * (.35 + .9 * n) * (1 - claro) + m * claro * (.78 + .22 * n);
    b *= 1 - .75 * r ** 5;
    const g = Math.min(1, b);
    d[o] = 7 + 200 * g ** 1.25 + 28 * m * claro; d[o + 1] = 5 + 172 * g ** 1.5 + 34 * m * claro; d[o + 2] = 14 + 236 * g ** .95; d[o + 3] = 255;
  }
  cx.putImageData(img, 0, 0);
};
const aro = crear('', '', ''); aro.id = 'aro';
const brillo = '<defs><linearGradient id=bo x1=0 y1=0 x2=1 y2=1><stop offset=0 stop-color="#8b6cc4"/><stop offset=.45 stop-color="#2a1a4a"/><stop offset=1 stop-color="#5a3a94"/></linearGradient><linearGradient id=re x1=0 y1=0 x2=.7 y2=1><stop offset=0 stop-color="#fff" stop-opacity=.2 /><stop offset=.4 stop-color="#fff" stop-opacity=0 /></linearGradient></defs>' +
  '<circle cx=400 cy=400 r=366 fill=none stroke="url(#bo)" stroke-width=34 /><circle cx=400 cy=400 r=349 fill=none stroke="#050409" stroke-width=4 />' +
  Array.from({ length: 24 }, (_, i) => '<circle cx=400 cy=34 r=5 fill="#cdb5ee" opacity=.55 transform="rotate(' + i * 15 + ' 400 400)"/>').join('') +
  '<path d="M96 300A320 320 0 0 1 560 122A420 420 0 0 0 96 300Z" fill="url(#re)"/>';
const L = 2 * Math.PI * 391;
const botones = RONDAS.map(r => r.map((n, i) => crear('figura', icono(n) + n, 'left:' + (140 + i * 280) + 'px')));
const texto = (html, a, b) => { const d = crear('texto', html); return t => { d.style.opacity = visible(t, a, b); }; };
const partes = [titulo('Algo se esconde en el espejo', 0, 3.7), texto('${NIVEL ? `<b style="color:#ff8a66;font-size:60px;margin-bottom:14px">Nivel ${NIVEL}</b>` : ''}Mira el humo.<br>' + (DIFICIL ? 'Tres figuras asoman y se van.' : 'Tres figuras, tres intentos.'), .8, 3.7)];
RONDAS.forEach((r, i) => {
  const a = ${INICIO} + i * ${RONDA};
  partes.push(titulo(['¿Qué ves?', '¿Y ahora?', 'La más difícil'][i], a, a + ${ACLARA}), titulo('Era ' + F[r[RES[i]]][0], a + ${ACLARA} + .5, a + ${RONDA} - .3));
});
partes.push(titulo('Ahora no hay nada escondido', ${LIBRE}, 38.2), texto('Y aun así,<br>quizá veas algo', 35.2, 38.2),
  titulo('¿Qué ves tú?', 38.5, ${CIERRE} - .3), texto('Tu mente busca formas en el humo.<br>¿Qué te dice la que encontró?', 39.3, ${CIERRE} - .3),
  titulo('Cuéntalo en los comentarios', ${CIERRE}, 99), texto('¿Cuántas de las tres acertaste?', ${CIERRE} + .5, 99));
window.at = t => {
  partes.forEach(p => p(t));
  const i = Math.floor((t - ${INICIO}) / ${RONDA}), s = t - ${INICIO} - i * ${RONDA}, enRonda = i >= 0 && i < 3;
  const claro = enRonda ? suave((s - ${ACLARA}) / 1) * (1 - lim((s - 9.3) / .6)) : 0;
  // En el nivel difícil la figura asoma a mitad de la ronda y se desvanece antes del final.
  const asoma = DIFICIL ? lim((s - 1.6) / 1.6) * (1 - lim((s - 4.1) / 1.5)) : .35 * lim((s - .6) / 1.2) + .65 * lim((s - 1.5) / 4.5);
  const fuerza = enRonda ? TENUE[i] * asoma * (1 - lim((s - 9.3) / .6)) : 0;
  humo(t, enRonda ? secretas[i] : null, fuerza, claro);
  const p = enRonda && s < ${ACLARA} ? lim((s - 1.5) / (${ACLARA} - 1.5)) : 1, pv = enRonda ? lim((s - 1.2) / .3) : 0;
  aro.innerHTML = '<svg viewBox="0 0 800 800">' + brillo + (p < 1 ? '<circle cx=400 cy=400 r=391 fill=none stroke="#ff8a66" stroke-width=8 stroke-linecap=round opacity=' + pv + ' stroke-dasharray="' + L * (1 - p) + ' ' + L + '" transform="rotate(-90 400 400)"/>' : '') + '</svg>';
  aro.dataset.t = t;  // obliga a capturar cada fotograma: el humo del lienzo no aparece en el HTML
  botones.forEach((b, k) => b.forEach((e, j) => {
    const z = s - 1.1 - j * .15, a = k == i ? suave(z / .45) * (1 - lim((s - 9.4) / .4)) : 0, v = lim((s - ${ACLARA} - .5) / .3), ok = j == RES[k];
    e.style.opacity = a * (ok ? 1 : 1 - .65 * v);
    e.style.transform = 'translateY(' + (1 - suave(z / .45)) * 40 + 'px) scale(' + (ok ? 1 + .05 * v : 1) + ')';
    e.style.boxShadow = ok && v ? '0 0 0 ' + 7 * v + 'px #ff8a66' : 'none';
  }));
};`;

module.exports = { css, js, INICIO, RONDA, ACLARA }; // para recopilacion.js

async function principal() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'espejo-')),
    html = path.join(tmp, 'v.html'),
    VISTA = { width: 1080, height: 1920 };
  fs.writeFileSync(
    html,
    `<!DOCTYPE html><meta charset="utf-8"><style>${estilos(pathToFileURL(RAIZ).href)}${css}</style><body><script>{${dibujos}
{const T=0,RES=${JSON.stringify(res)},MARCA=${JSON.stringify(MARCA).replace(/</g, '\\u003c')};${comun}${js}}}</script>`,
  );
  const nav = await chromium.launch();
  try {
    if (PRUEBA) {
      const p = await nav.newPage({ viewport: VISTA });
      p.on('pageerror', (x) => console.error(x.message));
      await p.goto(pathToFileURL(html).href);
      for (const t of [2, 7, 7.7, 8.6, 10, 12.5, 17, 17.7, 18.6, 22.5, 27, 27.7, 28.6, 32.5, 36.5, 41, 46]) {
        await p.evaluate(async (t) => {
          window.at(t);
          await Promise.all([...document.fonts].map((f) => f.load()));
        }, t);
        await p.screenshot({ path: path.join(PRUEBA, String(t).padStart(4, '0') + '.png') });
      }
      return;
    }
    fs.mkdirSync(SALIDA, { recursive: true });
    await capturar(nav, html, DURA * FPS, tmp, VISTA);
    const wav = path.join(tmp, 'v.wav'),
      destino = path.join(
        SALIDA,
        DIFICIL
          ? `espejo-obsidiana-${NIVEL ? 'nivel-2' : 'dificil'}.mp4`
          : `espejo-obsidiana${NIVEL ? '-nivel-1' : ''}.mp4`,
      );
    const tiempos = {
      dura: DURA,
      rondas: [0, 1, 2].map((i) => INICIO + i * RONDA),
      aclara: ACLARA,
      libre: LIBRE,
      cierre: CIERRE,
    };
    execFileSync('python3', [path.join(__dirname, 'musica_espejo.py'), JSON.stringify(tiempos), wav], {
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
        'loudnorm=I=-16:TP=-1.5:LRA=11',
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
    console.log('Listo:', destino, 'resultados', res.map((r) => r + 1).join(','));
  } finally {
    await nav.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
if (require.main === module)
  principal().catch((x) => {
    console.error(x.message);
    process.exitCode = 1;
  });
