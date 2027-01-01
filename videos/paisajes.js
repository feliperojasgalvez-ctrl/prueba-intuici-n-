// Video de relajación con paisajes reales, frases breves y música.
// Uso: node videos/paisajes.js lista.json salida.mp4 [--prueba] [--fotos carpeta]
//   --fotos solo guarda tres cuadros de cada toma (inicio, medio y final), para revisarlos.
// lista.json: { "presenta" (marca sobre el título, opcional), "titulo", "subtitulo", "cierre", "marca", "tomas": [{ "archivo", "desde", "dura", "lento", "lugar", "frase" }] }
//   «desde» y «dura» en segundos de video final; «lento» 2 = a la mitad de velocidad. Las tomas se funden 2 s.
//   Opcionales: «logo»: true usa el logo y la letra de la marca; «hondo»: true en las tomas bajo el agua;
//   «musica»: { "programa": "musica_oceano.py", ...datos } en lugar de musica_paisajes.py.
const { chromium } = require('playwright');
const { execFileSync, spawn } = require('child_process');
const fs = require('fs'),
  os = require('os'),
  path = require('path');
const { pathToFileURL } = require('url');
const { RAIZ } = require('./captura');
const { cssLogo, logoHorizontal } = require('./logo');
const { pintar } = require('./paletas');

const [lista, salida] = process.argv.slice(2),
  PRUEBA = process.argv.includes('--prueba');
const L = JSON.parse(fs.readFileSync(lista, 'utf8')),
  FUNDE = 2,
  W = 1920,
  H = 1080;
const logo = (alto) =>
  pintar(
    `<div class="logo-h" style="position:relative;width:${alto * 4.2}px;height:${alto}px">${logoHorizontal(alto, '#0a1a2c')}</div>`,
    'grafito',
  );
const inicio = [];
let t = 0;
L.tomas.forEach((x, i) => {
  inicio[i] = t;
  t += x.dura - FUNDE;
});
const DURA = t + FUNDE;
// Las frases duran 8 s y van en el centro de su toma.
const centro = (x) => Math.max(FUNDE, (x.dura - 8) / 2);
const capas = [
  {
    html: `${L.logo ? logo(150) : L.presenta ? `<h3>${L.presenta}</h3>` : ''}<h1>${L.titulo}</h1><p>${L.subtitulo}</p>`,
    clase: 'centro',
    a: 1.5,
    b: 9,
  },
  ...L.tomas.flatMap((x, i) => [
    x.lugar && { html: x.lugar, clase: 'lugar', a: inicio[i] + (i ? 3 : 11), b: inicio[i] + (i ? 10 : 18) },
    x.frase && {
      html: `<h2>${x.frase}</h2>`,
      clase: 'centro',
      a: inicio[i] + centro(x),
      b: inicio[i] + centro(x) + 8,
    },
  ]),
  {
    html: `<h2>${L.cierre}</h2>${L.logo ? logo(110) : ''}<p>${L.marca}</p>`,
    clase: 'centro',
    a: DURA - 13,
    b: DURA - 3,
  },
].filter(Boolean);
const css = `@font-face{font-family:Fr;font-weight:100 900;src:url(${pathToFileURL(RAIZ).href}/fuentes/fraunces.woff2)}
@font-face{font-family:Qu;font-weight:300 700;src:url(${pathToFileURL(RAIZ).href}/fuentes/quicksand.woff2)}
*{margin:0}body{width:${W}px;height:${H}px;background:transparent;color:#fff;text-shadow:0 2px 6px #0009,0 4px 40px #000b}
.centro{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:22px;padding:0 220px;background:radial-gradient(ellipse 58% 46% at center,#0a1020a6,#0a102000)}
h1{font:500 124px/1.05 Fr}h3{font:500 68px/1.2 Fr;color:#ffe3b0;letter-spacing:.06em}h2{font:400 76px/1.2 Fr;text-wrap:balance}p{font:600 46px/1.3 Qu}
.lugar{position:absolute;left:80px;bottom:70px;font:600 34px/1.2 Qu}${
  L.logo
    ? `${pintar(cssLogo, 'grafito')}
@font-face{font-family:Ci;src:url(${pathToFileURL(__dirname).href}/letras/cinzel-latin-600-normal.woff2)}
@font-face{font-family:Ma;src:url(${pathToFileURL(__dirname).href}/letras/marcellus-latin-400-normal.woff2)}
h1{font:600 108px/1.1 Ci}h2{font:600 68px/1.25 Ci}p{font:400 48px/1.3 Ma}.lugar{font:400 38px/1.2 Ma}`
    : ''
}`;

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'paisajes-'));
  try {
    const nav = await chromium.launch(),
      p = await nav.newPage({ viewport: { width: W, height: H } }),
      html = path.join(tmp, 'v.html');
    for (const [i, c] of capas.entries()) {
      fs.writeFileSync(
        html,
        `<!DOCTYPE html><meta charset="utf-8"><style>${css}</style><div class="${c.clase}">${c.html}</div>`,
      );
      await p.goto(pathToFileURL(html).href);
      await p.evaluate(() => Promise.all([...document.fonts].map((f) => f.load())));
      await p.screenshot({ path: path.join(tmp, i + '.png'), omitBackground: true });
    }
    await nav.close();
    // Cada toma se prepara por separado, de tres en tres, con sus textos ya puestos en su sitio.
    const partes = L.tomas.map((x, i) => {
      const mias = capas
          .map((c, k) => ({ ...c, k }))
          .filter((c) => c.a >= inicio[i] && c.a < inicio[i] + x.dura - FUNDE),
        lento = x.lento || 1;
      let f = `[0:v]setpts=(PTS-STARTPTS)*${lento},framerate=fps=30:interp_start=0:interp_end=255:scene=100,scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W}:${H},setsar=1,format=yuv420p${x.filtro ? ',' + x.filtro : ''}[v0]`;
      const entradas = [];
      mias.forEach((c, j) => {
        const a = c.a - inicio[i],
          b = Math.min(c.b, inicio[i] + x.dura) - inicio[i];
        entradas.push(
          '-loop',
          '1',
          '-framerate',
          '30',
          '-t',
          String(x.dura),
          '-i',
          path.join(tmp, c.k + '.png'),
        );
        f += `;[${j + 1}:v]format=rgba,fade=in:st=${a}:d=1.5:alpha=1,fade=out:st=${b - 1.5}:d=1.5:alpha=1[t${j}];[v${j}][t${j}]overlay=eof_action=pass:enable='between(t,${a},${b})'[v${j + 1}]`;
      });
      const archivo = path.join(tmp, `p${i}.mp4`);
      const orden = [
        '-y',
        '-loglevel',
        'error',
        '-ss',
        String(x.desde),
        '-t',
        String(x.dura / lento + 1),
        '-i',
        x.archivo,
        ...entradas,
      ];
      return {
        archivo,
        orden: [
          ...orden,
          '-filter_complex',
          f,
          '-map',
          `[v${mias.length}]`,
          '-t',
          String(x.dura),
          '-an',
          '-c:v',
          'libx264',
          '-preset',
          'veryfast',
          '-crf',
          '14',
          archivo,
        ],
      };
    });
    const iFotos = process.argv.indexOf('--fotos');
    if (iFotos > 0) {
      const d = process.argv[iFotos + 1];
      fs.mkdirSync(d, { recursive: true });
      partes.forEach((x, i) => {
        const { dura } = L.tomas[i];
        x.orden = x.orden.slice(0, x.orden.indexOf('-an'));
        const k = x.orden.indexOf('-filter_complex') + 1,
          m = x.orden.indexOf('-map') + 1;
        x.orden[k] +=
          `;${x.orden[m]}select='eq(n,3)+eq(n,${Math.round(dura * 15)})+eq(n,${Math.round(dura * 30) - 4})',scale=480:-1,tile=3x1[f]`;
        x.orden[m] = '[f]';
        x.orden.push('-frames:v', '1', path.join(d, String(i + 1).padStart(2, '0') + '.png'));
      });
    }
    const cola = [...partes];
    const obrero = async () => {
      for (let x; (x = cola.shift());)
        await new Promise((ok, mal) =>
          spawn('ffmpeg', x.orden, { stdio: ['ignore', 'inherit', 'inherit'] }).on('close', (c) =>
            c ? mal(new Error('ffmpeg ' + x.archivo)) : ok(),
          ),
        );
    };
    await Promise.all([obrero(), obrero(), obrero()]);
    if (iFotos > 0) return console.log('Fotos:', partes.length, 'tomas,', DURA, 's');
    const wav = path.join(tmp, 'm.wav');
    const musica = [
      path.join(__dirname, L.musica ? L.musica.programa : 'musica_paisajes.py'),
      String(DURA),
      wav,
    ];
    if (L.musica) {
      const bajo = L.tomas.map((x, i) => (x.hondo ? i : -1)).filter((i) => i >= 0),
        datos = path.join(tmp, 'musica.json');
      const hondo = bajo.length
        ? [inicio[bajo[0]], inicio[bajo[bajo.length - 1]] + L.tomas[bajo[bajo.length - 1]].dura]
        : [DURA, DURA];
      fs.writeFileSync(datos, JSON.stringify({ ...L.musica, hondo }));
      musica.push(datos);
    }
    execFileSync('python3', musica, { stdio: 'inherit' });
    let f = '',
      antes = '[0:v]';
    for (let i = 1; i < partes.length; i++) {
      f += `${antes}[${i}:v]xfade=transition=fade:duration=${FUNDE}:offset=${inicio[i]}[x${i}];`;
      antes = `[x${i}]`;
    }
    f += `${antes}fade=in:st=0:d=1.5,fade=out:st=${DURA - 3}:d=3[v]`;
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-loglevel',
        'error',
        ...partes.flatMap((x) => ['-i', x.archivo]),
        '-i',
        wav,
        '-filter_complex',
        f,
        '-map',
        '[v]',
        '-map',
        `${partes.length}:a`,
      ].concat(
        `-c:v libx264 -preset ${PRUEBA ? 'ultrafast' : 'medium'} -crf 22 -maxrate ${L.megas || 4}M -bufsize ${(L.megas || 4) * 2}M -pix_fmt yuv420p -af loudnorm=I=-18:TP=-2:LRA=9 -c:a aac -b:a 192k -ar 48000 -movflags +faststart -t ${DURA}`.split(
          ' ',
        ),
        salida,
      ),
      { stdio: 'inherit' },
    );
    console.log('Listo:', salida, DURA + ' s');
    L.tomas.forEach((x, i) =>
      console.log(
        `${Math.floor(inicio[i] / 60)}:${String(Math.floor(inicio[i] % 60)).padStart(2, '0')} ${x.lugar || ''}`,
      ),
    );
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((x) => {
  console.error(x.message);
  process.exitCode = 1;
});
