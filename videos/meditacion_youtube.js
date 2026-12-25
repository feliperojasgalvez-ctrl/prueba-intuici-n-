// Meditación guiada horizontal para YouTube: «Respira con la Luna», unos 5 minutos, con voz y de noche.
// Uso: node videos/meditacion_youtube.js --guion | python3 videos/voz.py modelos voz ef_dora 0.85
//      node videos/meditacion_youtube.js --voz voz [--marca "@refugioarcano"] [--prueba carpeta]
const { chromium } = require('playwright');
const { execFile, execFileSync } = require('child_process');
const { promisify } = require('util');
const fs = require('fs'),
  os = require('os'),
  path = require('path');
const { pathToFileURL } = require('url');
const { comun, estilos } = require('./escenas');
const { FPS, RAIZ, SALIDA, CODEC, dibujos, capturar } = require('./captura');

const args = process.argv.slice(2),
  valor = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] || '' : '');
const MARCA = valor('--marca') || '@refugioarcano',
  PRUEBA = valor('--prueba'),
  VOZ = valor('--voz');
const MEDIO = 4,
  CICLO = 2 * MEDIO,
  VECES = 32; // 4 s para inhalar y 4 s para exhalar

// [voz, texto en pantalla]
const ENTRADA = [
  ['Respira con la Luna. Una meditación de 5 minutos.', 'Una meditación de 5 minutos'],
  [
    'Ponte en una postura cómoda. Si quieres, cierra los ojos y deja que te guíe el sonido.',
    'Ponte en una postura cómoda',
  ],
  ['Cuando la Luna crezca, inhala. Cuando se vacíe, exhala.', 'La Luna crece: inhala. Se vacía: exhala'],
  ['Si en algún momento te incomoda, respira a tu propio ritmo.', 'Si te incomoda, respira a tu ritmo'],
];
// [respiración, segundo dentro de ella, voz, texto en pantalla, respiraciones que dura el texto]
const GUIA = [
  [0, 0.1, 'Inhala despacio.', '', 0],
  [0, 4.1, 'Y exhala despacio.', '', 0],
  [1, 0.1, 'Inhala despacio.', '', 0],
  [1, 4.1, 'Y exhala despacio.', '', 0],
  [3, 1.3, 'Suelta los hombros.', 'Suelta los hombros', 2],
  [5, 1.3, 'Afloja la mandíbula.', 'Afloja la mandíbula', 2],
  [7, 1.3, 'Relaja las manos, y deja que pesen.', 'Relaja las manos', 2],
  [10, 1.3, 'Siente cómo se mueve tu abdomen al respirar.', 'Siente cómo se mueve tu abdomen', 2],
  [12, 1.3, 'Nota el aire al entrar, y también al salir.', 'Nota el aire al entrar y al salir', 2],
  [
    15,
    0.6,
    'Si llega un pensamiento, déjalo pasar, como una nube delante de la Luna.',
    'Si llega un pensamiento, déjalo pasar',
    2,
  ],
  [18, 1.3, 'No tienes que hacer nada más. Solo respirar.', 'Solo respirar', 2],
  [20, 1.3, 'Si te distraes, vuelve con calma a la Luna.', 'Si te distraes, vuelve a la Luna', 2],
  [22, 1.3, 'Ahora quédate aquí, en silencio.', 'Quédate aquí, en silencio', 2],
  [28, 1.3, 'Sigue así, unas respiraciones más.', 'Unas respiraciones más', 2],
  [31, 1.3, 'Una última respiración.', 'Una última respiración', 1],
];
const SALIDA_VOZ = [
  ['Deja que tu respiración vuelva a su ritmo natural.', 'Vuelve a tu ritmo natural'],
  ['Mueve despacio los dedos de las manos y de los pies.', 'Mueve despacio las manos y los pies'],
  ['Lleva esta calma contigo. Puedes volver a la Luna cuando la necesites.', 'Vuelve cuando lo necesites'],
];
const FRASES = [...ENTRADA.map((x) => x[0]), ...GUIA.map((x) => x[2]), ...SALIDA_VOZ.map((x) => x[0])];
if (args.includes('--guion')) {
  console.log(JSON.stringify(FRASES));
  process.exit();
}
const ffprobe = (f) =>
  Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]));
const largo = FRASES.map((_, i) => (VOZ ? ffprobe(path.join(VOZ, i + '.wav')) : 4));
const cuando = [],
  textos = [];
let t = 1.5;
ENTRADA.forEach((x, i) => {
  cuando.push(t);
  textos.push([x[1], i ? t - 0.2 : 0.4, t + largo[i] + 0.7]);
  t += largo[i] + 1.4;
});
const INICIO = Math.ceil(t + 0.6);
GUIA.forEach(([n, s, , texto, dura]) => {
  const a = INICIO + n * CICLO;
  cuando.push(a + s);
  if (texto) textos.push([texto, a + 0.4, a + dura * CICLO - 0.6]);
});
textos.push(['Inhala cuando la Luna crece', INICIO + 0.3, INICIO + 3 * CICLO - 0.6]);
const CIERRE = INICIO + CICLO * VECES;
t = CIERRE + 1.5;
SALIDA_VOZ.forEach((x, i) => {
  const l = largo[ENTRADA.length + GUIA.length + i];
  cuando.push(t);
  textos.push([x[1], t - 0.2, i === 2 ? 999 : t + l + 1]);
  t += l + 1.9;
});
const DURA = Math.ceil(t + 3.5);

const css = `
body{width:1920px;height:1080px;background:linear-gradient(#0b0a18 0,#17123a 45%,#2d1c5c 74%,#120d2c 74.2%,#0b0a18 100%)}
#cielo{position:absolute;inset:0}
.marca{left:56px;width:auto;top:984px;opacity:.5}
.titulo{left:260px;width:1400px;top:52px;height:140px;font-size:96px}
.texto{left:260px;width:1400px;top:668px;font-size:50px}`;
const js = `
const INICIO = ${INICIO}, VECES = ${VECES}, CIERRE = ${CIERRE};
let semilla = 7; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const astros = Array.from({ length: 130 }, () => [azar() * 1920, azar() * 770, 1 + azar() * 1.9, azar() * 6.3, .25 + azar() * .5]);
const olas = Array.from({ length: 22 }, () => [azar() * 6.3, azar() * 6.3, .35 + azar() * .3]);
const manchas = [[-70, -60, 62, 48], [40, -95, 40, 30], [70, 20, 56, 66], [-40, 60, 46, 36], [-110, 30, 28, 34], [20, 120, 50, 26]];
const cielo = crear(''); cielo.id = 'cielo'; document.body.prepend(cielo);
const curva = x => .5 - .5 * Math.cos(Math.PI * lim(x));
const aire = t => { const s = t - INICIO, i = Math.floor(s / ${CICLO}), r = s - i * ${CICLO}; return s < 0 || i >= VECES ? 0 : r < ${MEDIO} ? curva(r / ${MEDIO}) : 1 - curva((r - ${MEDIO}) / ${MEDIO}); };
const inhala = crear('titulo', 'Inhala'), exhala = crear('titulo', 'Exhala');
const partes = [titulo('Respira con la Luna', 0, INICIO - .5), titulo('Lleva esta calma contigo', CIERRE + .4, 999)];
${JSON.stringify(textos)}.forEach(([x, a, b]) => { const d = crear('texto', x); partes.push(t => { d.style.opacity = visible(t, a, b); }); });
window.at = t => {
  partes.forEach(p => p(t));
  const s = t - INICIO, dentro = s >= 0 && t < CIERRE, r = s - Math.floor(s / ${CICLO}) * ${CICLO};
  inhala.style.opacity = dentro ? visible(r, 0, ${MEDIO} - .25) : 0;
  exhala.style.opacity = dentro ? visible(r, ${MEDIO}, ${CICLO} - .25) : 0;
 
  const a = aire(t), luz = .1 + .9 * a, R = 215 * (.86 + .14 * a), k = 1 - 2 * luz, X = 960, Y = 420, H = 801;
  const fase = 'M0 ' + -R + 'A' + R + ' ' + R + ' 0 0 1 0 ' + R + 'A' + Math.max(.01, Math.abs(k) * R) + ' ' + R + ' 0 0 ' + (k > 0 ? 0 : 1) + ' 0 ' + -R + 'Z';
  cielo.innerHTML = '<svg viewBox="0 0 1920 1080"><defs><radialGradient id=ha><stop offset=.3 stop-color="#cdb5ee" stop-opacity=' + (.12 + .4 * a) + ' /><stop offset=.6 stop-color="#8b6cc4" stop-opacity=' + (.05 + .15 * a) + ' /><stop offset=1 stop-color="#8b6cc4" stop-opacity=0 /></radialGradient>' +
    '<filter id=su x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation=2.2 /></filter><filter id=ma x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation=14 /></filter><clipPath id=cl><path d="' + fase + '"/></clipPath><clipPath id=ci><rect width=1920 height=' + H + ' /></clipPath></defs>' +
    astros.map(([x, y, r, f, o]) => '<circle cx=' + x + ' cy=' + y + ' r=' + r + ' fill="#fbf3e6" opacity=' + o * (.65 + .35 * Math.sin(t * .8 + f)) + ' />').join('') +
    '<g clip-path="url(#ci)"><circle cx=' + X + ' cy=' + Y + ' r=' + (430 + 90 * a) + ' fill="url(#ha)"/></g><g transform="translate(' + X + ' ' + Y + ') rotate(-18)">' +
    '<circle r=' + R + ' fill="#1d1640"/><path d="' + fase + '" fill="#f6ecd9" filter="url(#su)"/><g clip-path="url(#cl)" filter="url(#ma)" fill="#c9b6d8" opacity=.55 >' +
    manchas.map(([x, y, p, q]) => '<ellipse cx=' + x * R / 205 + ' cy=' + y * R / 205 + ' rx=' + p + ' ry=' + q + ' />').join('') + '</g></g>' +
    olas.map(([f, g, v], i) => {
      const y = H + 12 + i * (7 + i * .28), w = (60 + i * 8) * (.35 + .65 * luz) * (1 + .3 * Math.sin(t * v * 2 + f)), x = X + Math.sin(t * v + g) * (6 + i * 1.6);
      return '<rect x=' + (x - w) + ' y=' + y + ' width=' + 2 * w + ' height=' + (3 + i * .14) + ' rx=2 fill="#e4d5f7" opacity=' + (.1 + .55 * a) * (1 - i / 24) + ' />';
    }).join('') + '</svg>';
};`;
// Suaviza el degradado del cielo y añade un grano muy fino, para que no se vean franjas.
const SUAVE = CODEC.map((x) => x.replace('format=yuv420p', 'gradfun=2:24,noise=c0s=2:c0f=t,format=yuv420p'));
const pagina = (
  desde,
) => `<!DOCTYPE html><meta charset="utf-8"><style>${estilos(pathToFileURL(RAIZ).href)}${css}</style><body><script>{${dibujos}
{const T=0,MARCA=${JSON.stringify(MARCA).replace(/</g, '\\u003c')};${comun}${js}
const todo = window.at; window.at = t => todo(t + ${desde});}}</script>`;

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'meditacion-')),
    VISTA = { width: 1920, height: 1080 };
  const nav = await chromium.launch();
  try {
    if (PRUEBA) {
      const p = await nav.newPage({ viewport: VISTA });
      p.on('pageerror', (x) => console.error(x.message));
      fs.writeFileSync(path.join(tmp, 'v.html'), pagina(0));
      await p.goto(pathToFileURL(path.join(tmp, 'v.html')).href);
      let n = 0;
      for (const s of [
        2,
        cuando[1] + 1,
        cuando[2] + 1,
        INICIO + 2,
        INICIO + 4 * CICLO - 5,
        INICIO + 16 * CICLO + 5.5,
        INICIO + 25 * CICLO + 4,
        CIERRE + 4,
        DURA - 2,
      ]) {
        await p.evaluate(async (s) => {
          window.at(s);
          await Promise.all([...document.fonts].map((f) => f.load()));
        }, s);
        await p.screenshot({ path: path.join(PRUEBA, n++ + '.png') });
      }
      console.log({ INICIO, CIERRE, DURA });
      return;
    }
    fs.mkdirSync(SALIDA, { recursive: true });
    const wav = path.join(tmp, 'v.wav'),
      destino = path.join(SALIDA, 'meditacion-youtube.mp4');
    const datos = { dura: DURA, inicio: INICIO, inhala: MEDIO, exhala: MEDIO, veces: VECES, bloque: 4 };
    if (VOZ) datos.voz = cuando.map((s, i) => [path.resolve(VOZ, i + '.wav'), s]);
    const musica = promisify(execFile)('python3', [
      path.join(__dirname, 'musica_meditacion.py'),
      JSON.stringify(datos),
      wav,
    ]);
    musica.catch(() => {}); // el error se lanza abajo, en el await
    // El video se dibuja en tramos de 20 s, tres a la vez.
    const tramos = [];
    for (let s = 0; s < DURA; s += 20) tramos.push([s, Math.min(20, DURA - s)]);
    const cola = [...tramos.entries()];
    await Promise.all(
      [1, 2, 3].map(async () => {
        const navegador = await chromium.launch();
        try {
          for (let x; (x = cola.shift());) {
            const [i, [desde, dura]] = x,
              d = path.join(tmp, String(i));
            fs.mkdirSync(d);
            fs.writeFileSync(path.join(d, 'v.html'), pagina(desde));
            await capturar(navegador, path.join(d, 'v.html'), dura * FPS, d, VISTA, 2);
            await promisify(execFile)('ffmpeg', [
              '-y',
              '-loglevel',
              'error',
              '-framerate',
              String(FPS),
              '-i',
              path.join(d, '%04d.jpg'),
              ...SUAVE,
              path.join(tmp, i + '.mp4'),
            ]);
            fs.rmSync(d, { recursive: true });
          }
        } finally {
          await navegador.close();
        }
      }),
    );
    await musica;
    fs.writeFileSync(path.join(tmp, 'l.txt'), tramos.map((_, i) => `file '${i}.mp4'`).join('\n'));
    const orden = `-y -loglevel error -f concat -safe 0 -i ${tmp}/l.txt -i ${wav} -map 0:v -map 1:a -c:v copy -af loudnorm=I=-18:TP=-1.5:LRA=14 -c:a aac -b:a 256k -ar 48000 -movflags +faststart`;
    execFileSync('ffmpeg', [...orden.split(' '), destino], { stdio: 'inherit' });
    const hora = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const caps = [
      [0, 'Prepárate'],
      [INICIO, 'Primeras respiraciones'],
      [INICIO + 3 * CICLO, 'Relaja el cuerpo'],
      [INICIO + 10 * CICLO, 'Siente el aire'],
      [INICIO + 15 * CICLO, 'Deja pasar los pensamientos'],
      [INICIO + 22 * CICLO, 'Silencio'],
      [CIERRE, 'Vuelve poco a poco'],
    ];
    fs.writeFileSync(
      path.join(SALIDA, 'meditacion-capitulos.txt'),
      caps.map(([s, x]) => `${hora(s)} ${x}`).join('\n') + '\n',
    );
    console.log('Listo:', destino, DURA + ' s');
  } finally {
    await nav.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((x) => {
  console.error(x.message);
  process.exitCode = 1;
});
