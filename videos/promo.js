// Corto vertical para promocionar la recopilación: una ronda completa, un vistazo al espejo y al péndulo, y la invitación.
// Uso: node videos/promo.js --guion | python3 videos/voz.py modelos voz
//      node videos/promo.js --voz voz [--marca "@refugioarcano"] [--prueba carpeta]
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'),
  os = require('os'),
  path = require('path');
const { pathToFileURL } = require('url');
const { escenas, comun, estilos } = require('./escenas');
const espejo = require('./espejo');
const { FPS, RAIZ, SALIDA, CODEC, dibujos, capturar } = require('./captura');

const args = process.argv.slice(2),
  valor = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] || '' : '');
const MARCA = valor('--marca') || '@refugioarcano',
  PRUEBA = valor('--prueba'),
  VOZ = valor('--voz');
const FRASES = [
  '¿Cuánta intuición tienes? Elige un símbolo antes de que se abra la carta.',
  'Era la llama. ¿Acertaste?',
  '¿Puedes ver lo que esconde el espejo?',
  '¿Hacia dónde caerá el péndulo?',
  'Son 27 rondas. ¿Cuántas acertarás? El video completo está en YouTube, en Refugio Arcano.',
];
if (args.includes('--guion')) {
  console.log(JSON.stringify(FRASES));
  process.exit();
}
const largo = FRASES.map((_, i) =>
  VOZ
    ? Number(
        execFileSync('ffprobe', [
          '-v',
          'error',
          '-show_entries',
          'format=duration',
          '-of',
          'csv=p=0',
          path.join(VOZ, i + '.wav'),
        ]),
      )
    : 3,
);
const T = 7.2,
  cuadros = (s) => Math.round(s * FPS) / FPS;
// desde: segundo de la escena original en que empieza cada fragmento.
const partes = [
  {
    js: escenas.simbolo.js,
    T,
    r: 3,
    desde: 0,
    dura: T + 0.75 + largo[1] + 0.5,
    titulos: [
      ['¿Cuánta intuición tienes?', 0, T],
      ['Era la Llama', T + 0.5, 99],
    ],
    pie: [
      ['Elige antes de que se abra', 0.5, T - 0.3],
      ['¿Acertaste?', T + 1.4, 99],
    ],
  },
  {
    js: 'const RES = [0, 2, 0];' + espejo.js,
    css: espejo.css,
    T: 99,
    r: 0,
    desde: espejo.INICIO + espejo.RONDA + 1.9,
    dura: Math.max(3.8, largo[2] + 0.9),
    titulos: [['¿Qué esconde el espejo?', 0, 99]],
    pie: [],
  },
  {
    js: escenas['pendulo-numeros'].js,
    T: 8.5,
    r: 0,
    desde: 3.2,
    dura: Math.max(3.6, largo[3] + 0.9),
    titulos: [['¿Hacia dónde caerá?', 0, 99]],
    pie: [],
  },
  { final: true, T: 99, r: 0, desde: 0, dura: Math.max(6, largo[4] + 1.6), titulos: [], pie: [] },
];
let suma = 0;
partes.forEach((p) => ((p.dura = cuadros(p.dura)), (p.inicio = suma), (suma = cuadros(suma + p.dura))));

const css = `
.marca{top:205px}
.titulo{top:262px;height:190px;font-size:78px}
.pie{top:1552px;font-size:46px;color:#fbf3e6}
.num{position:absolute;left:90px;width:900px;top:330px;text-align:center;font:600 330px/1 Fr}
.sub{position:absolute;left:90px;width:900px;text-align:center;font:600 84px/1.1 Fr}
.boton{position:absolute;left:150px;width:780px;top:1270px;height:190px;border-radius:40px;background:#ff8a66;color:#2a1348;display:flex;flex-direction:column;align-items:center;justify-content:center;font:700 51px/1.25 Qu}
.boton small{font:700 40px/1.3 Qu}`;

const FINAL = `
document.documentElement.style.cssText = '--fondo:#4b2a7b';
const num = crear('num', '27'), rondas = crear('sub', 'rondas', 'top:640px'), sub = crear('sub', '¿Cuántas acertarás?', 'top:1120px;font-size:78px');
const fila = [SY[1][1], reverso, SY[0][1], reverso, SY[4][1]].map((s, i) => crear('carta', s, 'left:' + (120 + i * 170) + 'px;top:' + (800 + Math.abs(i - 2) * 16) + 'px;width:160px;height:224px;rotate:' + (i - 2) * 5 + 'deg;box-shadow:0 12px 0 #2a1348'));
const boton = crear('boton', 'Video completo en YouTube<small>Refugio Arcano</small>');
const entra = (e, t, d) => { const v = suave((t - d) / .5); e.style.opacity = v; e.style.transform = 'translateY(' + (1 - v) * 50 + 'px)'; };
window.at = t => {
  entra(num, t, 0); entra(rondas, t, .15); fila.forEach((c, i) => entra(c, t, .3 + i * .1)); entra(sub, t, 1.3); entra(boton, t, 2.6);
  if (t > 3.3) boton.style.transform = 'scale(' + (1 + .025 * Math.sin((t - 3.3) * 3.2)) + ')';
};`;
const pagina = (
  p,
) => `<!DOCTYPE html><meta charset="utf-8"><style>${estilos(pathToFileURL(RAIZ).href)}${p.css || ''}${css}</style><body><script>{${dibujos}
{const T=${p.T},FIN=99,R=${p.r},MEZCLA=[1,2,3,4],IMAGEN='',MARCA=${JSON.stringify(MARCA).replace(/</g, '\\u003c')};${comun}${p.final ? FINAL : p.js}
{
  // Los textos de la escena original se ocultan y se ponen los del corto.
  document.querySelectorAll('.titulo,.pie,.texto').forEach(e => (e.style.visibility = 'hidden'));
  const mios = [...${JSON.stringify(p.titulos)}.map(x => titulo(...x)), pie(${JSON.stringify(p.pie)})], todo = window.at;
  window.at = t => { todo(t + ${p.desde}); mios.forEach(m => m(t)); };
}}}</script>`;

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'promo-')),
    VISTA = { width: 1080, height: 1920 };
  const nav = await chromium.launch();
  try {
    if (PRUEBA) {
      const v = await nav.newPage({ viewport: VISTA });
      v.on('pageerror', (x) => console.error(x.message));
      let n = 0;
      for (const [i, t] of [
        [0, 0.1],
        [0, 4],
        [0, 9],
        [1, 0.3],
        [1, 3.5],
        [2, 0.3],
        [2, 3],
        [3, 5],
      ]) {
        fs.writeFileSync(path.join(tmp, 'p.html'), pagina(partes[i]));
        await v.goto(pathToFileURL(path.join(tmp, 'p.html')).href);
        await v.evaluate(async (t) => {
          window.at(t);
          await Promise.all([...document.fonts].map((f) => f.load()));
        }, t);
        await v.screenshot({ path: path.join(PRUEBA, n++ + '.png') });
      }
      return;
    }
    fs.mkdirSync(SALIDA, { recursive: true });
    for (const [i, p] of partes.entries()) {
      const d = path.join(tmp, String(i));
      fs.mkdirSync(d);
      fs.writeFileSync(path.join(d, 'v.html'), pagina(p));
      await capturar(nav, path.join(d, 'v.html'), Math.round(p.dura * FPS), d, VISTA);
      execFileSync('ffmpeg', [
        '-y',
        '-loglevel',
        'error',
        '-framerate',
        String(FPS),
        '-i',
        path.join(d, '%04d.jpg'),
        ...CODEC,
        path.join(tmp, i + '.mp4'),
      ]);
    }
    fs.writeFileSync(path.join(tmp, 'l.txt'), partes.map((_, i) => `file '${i}.mp4'`).join('\n'));
    const cuando = [0.3, T + 0.75, partes[1].inicio + 0.35, partes[2].inicio + 0.35, partes[3].inicio + 0.4];
    const eventos = {
      dura: suma,
      partes: partes.map((p) => p.inicio),
      rondas: [{ a: 0, T, notas: escenas.simbolo.notas, tono: 0, espejo: false }],
      voz: VOZ ? cuando.map((t, i) => [path.resolve(VOZ, i + '.wav'), t]) : [],
    };
    fs.writeFileSync(path.join(tmp, 'e.json'), JSON.stringify(eventos));
    const wav = path.join(tmp, 'v.wav'),
      destino = path.join(SALIDA, 'promo-youtube.mp4');
    execFileSync('python3', [path.join(__dirname, 'musica_recopilacion.py'), path.join(tmp, 'e.json'), wav], {
      stdio: 'inherit',
    });
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-loglevel',
        'error',
        '-f',
        'concat',
        '-safe',
        '0',
        '-i',
        path.join(tmp, 'l.txt'),
        '-i',
        wav,
        '-map',
        '0:v',
        '-map',
        '1:a',
        '-c:v',
        'copy',
        '-af',
        'loudnorm=I=-15:TP=-1.5:LRA=11',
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
    console.log('Listo:', destino, suma.toFixed(1) + ' s');
  } finally {
    await nav.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((x) => {
  console.error(x.message);
  process.exitCode = 1;
});
