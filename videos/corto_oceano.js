// Corto vertical sin voz para promocionar «Calma del océano»: una pausa guiada con tomas reales del mar.
// Uso: node videos/corto_oceano.js lista.json salida.mp4 [--fotos carpeta]   (--fotos guarda un cuadro por segundo y no crea el video)
// lista.json: { "dura", "musica": { "vcsl", "olas", "hondo": [desde, hasta] },
//   "tomas": [{ "archivo", "desde", "a", "lento", "x": [inicio, fin] }], "textos": [{ "html", "a", "b" }], "cierre": { "html", "a" } }
//   «a» y «b» son segundos del corto; «x» (0-1) es el centro del recorte, que se desplaza para seguir al animal.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'),
  os = require('os'),
  path = require('path');
const { pathToFileURL } = require('url');
const { cssLogo, logoHorizontal } = require('./logo');
const { pintar } = require('./paletas');

const [lista, salida] = process.argv.slice(2),
  iFotos = process.argv.indexOf('--fotos');
const L = JSON.parse(fs.readFileSync(lista, 'utf8')),
  FUNDE = 0.8,
  letras = pathToFileURL(path.join(__dirname, 'letras')).href;
// Todo el texto queda dentro de x 100-880 e y 230-1480, fuera de lo que tapan TikTok e Instagram.
const logo = (alto, arriba) =>
  `<div class="som" style="top:${arriba - alto}px;height:${alto * 3}px"></div><div class="logo-h" style="left:${490 - alto * 2.1}px;top:${arriba}px;width:${alto * 4.2}px;height:${alto}px">${logoHorizontal(alto, '#0a1a2c')}</div>`;
const css = `${cssLogo}
@font-face{font-family:Ci;src:url(${letras}/cinzel-latin-600-normal.woff2)}
@font-face{font-family:Ma;src:url(${letras}/marcellus-latin-400-normal.woff2)}
*{margin:0}body{width:1080px;height:1920px;position:relative;overflow:hidden;background:transparent;color:#fff;text-align:center}
.t{position:absolute;left:0;top:1060px;width:980px;height:420px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;text-shadow:0 3px 8px #000b,0 4px 40px #000d;background:radial-gradient(ellipse 56% 50% at center,#050d1ca0,#050d1c00)}
.fin{top:480px;height:1000px;background:none}
.velo{position:absolute;inset:0;background:linear-gradient(#050d1cb8,#050d1ca0 60%,#050d1c60)}
.som{position:absolute;left:140px;width:700px;background:radial-gradient(closest-side,#050d1cb0,#050d1c70 55%,#050d1c00)}
h1{font:600 104px/1.1 Ci;max-width:800px}h2{font:600 84px/1.15 Ci;max-width:800px}p{font:400 52px/1.25 Ma;max-width:780px}
.cuenta{font:400 62px/1.2 Ma;color:#ffd2b0;margin-top:6px}`;

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'corto-'));
  try {
    const capas = [
      { html: logo(84, 240), a: -1, b: L.cierre.a + 0.5 },
      ...L.textos.map((x) => ({ ...x, html: `<div class="t">${x.html}</div>` })),
      {
        html: `<div class="velo"></div><div class="t fin">${L.cierre.html}</div>${logo(140, 360)}`,
        a: L.cierre.a,
        b: L.dura + 1,
      },
    ];
    const nav = await chromium.launch(),
      p = await nav.newPage({ viewport: { width: 1080, height: 1920 } }),
      html = path.join(tmp, 'v.html');
    for (const [i, c] of capas.entries()) {
      fs.writeFileSync(
        html,
        pintar(`<!DOCTYPE html><meta charset="utf-8"><style>${css}</style>${c.html}`, 'grafito'),
      );
      await p.goto(pathToFileURL(html).href);
      await p.evaluate(() => Promise.all([...document.fonts].map((f) => f.load())));
      await p.screenshot({ path: path.join(tmp, i + '.png'), omitBackground: true });
    }
    await nav.close();

    const entradas = [],
      n = L.tomas.length;
    let f = '';
    L.tomas.forEach((x, i) => {
      const fin = i + 1 < n ? L.tomas[i + 1].a + FUNDE : L.dura,
        dura = fin - x.a,
        [x0, x1] = x.x;
      entradas.push('-ss', String(x.desde), '-t', String(dura / x.lento + 0.5), '-i', x.archivo);
      f += `[${i}:v]setpts=(PTS-STARTPTS)*${x.lento},framerate=fps=30:interp_start=0:interp_end=255:scene=100,scale=-2:1920:flags=lanczos,crop=1080:1920:x='max(0,min(iw-1080,iw*(${x0}+${x1 - x0}*t/${dura})-540))':y=0,setsar=1,format=yuv420p,settb=1/30,trim=duration=${dura},setpts=PTS-STARTPTS[v${i}];`;
    });
    let v = '[v0]';
    for (let i = 1; i < n; i++) {
      f += `${v}[v${i}]xfade=transition=fade:duration=${FUNDE}:offset=${L.tomas[i].a}[x${i}];`;
      v = `[x${i}]`;
    }
    capas.forEach((c, j) => {
      entradas.push('-loop', '1', '-framerate', '30', '-t', String(L.dura), '-i', path.join(tmp, j + '.png'));
      const a = Math.max(0, c.a);
      // El primer texto y el logo ya están en el primer cuadro, para que se lea al pasar.
      f += `[${n + j}:v]format=rgba${c.a > 0 ? `,fade=in:st=${a}:d=0.6:alpha=1` : ''},fade=out:st=${c.b - 0.6}:d=0.6:alpha=1[t${j}];${v}[t${j}]overlay=enable='between(t,${a},${c.b})'[y${j}];`;
      v = `[y${j}]`;
    });
    if (iFotos > 0) {
      const d = process.argv[iFotos + 1];
      fs.mkdirSync(d, { recursive: true });
      f += `${v}fps=1,scale=360:-1[v]`;
      execFileSync(
        'ffmpeg',
        [
          '-y',
          '-loglevel',
          'error',
          ...entradas,
          '-filter_complex',
          f,
          '-map',
          '[v]',
          path.join(d, '%02d.png'),
        ],
        { stdio: 'inherit' },
      );
      return;
    }
    const wav = path.join(tmp, 'm.wav'),
      datos = path.join(tmp, 'musica.json');
    fs.writeFileSync(datos, JSON.stringify(L.musica));
    execFileSync('python3', [path.join(__dirname, 'musica_oceano.py'), String(L.dura), wav, datos], {
      stdio: 'inherit',
    });
    f += `${v}fade=out:st=${L.dura - 0.7}:d=0.7[v]`;
    execFileSync(
      'ffmpeg',
      ['-y', '-loglevel', 'error', ...entradas, '-i', wav, '-filter_complex', f, '-map', '[v]'].concat(
        ['-map', `${n + capas.length}:a`],
        `-c:v libx264 -preset medium -crf 19 -maxrate 9M -bufsize 18M -pix_fmt yuv420p -af loudnorm=I=-15:TP=-1.5:LRA=9 -c:a aac -b:a 192k -ar 48000 -movflags +faststart -t ${L.dura}`.split(
          ' ',
        ),
        salida,
      ),
      { stdio: 'inherit' },
    );
    console.log('Listo:', salida, L.dura + ' s');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((x) => {
  console.error(x.message);
  process.exitCode = 1;
});
