// Corto vertical con paisajes reales, voz y música, para promocionar el video largo.
// Uso: node videos/corto_paisajes.js lista.json salida.mp4 portada.png
// lista.json: { "dura", "marca", "tomas": [{ "archivo", "desde", "a", "lento", "x" }],
//   "textos": [{ "html", "a", "b" }], "voces": [{ "archivo", "a" }] }
//   «a» y «b» son segundos del corto; «x» (0-1) es la parte de la imagen que se conserva al recortar a vertical.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'),
  os = require('os'),
  path = require('path');
const { pathToFileURL } = require('url');
const { RAIZ } = require('./captura');

const [lista, salida, portada] = process.argv.slice(2);
const L = JSON.parse(fs.readFileSync(lista, 'utf8')),
  FUNDE = 0.7,
  fuentes = pathToFileURL(path.join(RAIZ, 'fuentes')).href;
const css = `@font-face{font-family:Fr;font-weight:100 900;src:url(${fuentes}/fraunces.woff2)}
@font-face{font-family:Qu;font-weight:300 700;src:url(${fuentes}/quicksand.woff2)}
*{margin:0}body{width:1080px;height:1920px;background:transparent;color:#fff;text-align:center;text-shadow:0 3px 8px #000a,0 4px 44px #000c}
.c{position:absolute;left:0;right:0;top:380px;height:900px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:30px;padding:0 110px;background:radial-gradient(ellipse 62% 50% at center,#0a1020b8,#0a102000)}
h1{font:500 128px/1.08 Fr}h2{font:500 94px/1.25 Fr}h3{font:500 76px/1.2 Fr;color:#ffd37a;letter-spacing:.04em}p{font:700 50px/1.3 Qu}
.m{position:absolute;left:0;right:0;top:250px;font:700 38px/1 Qu}`;

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'corto-'));
  try {
    const capas = [
      { html: `<div class="m">${L.marca}</div>`, a: 0, b: L.dura + 2 },
      ...L.textos.map((x) => ({ ...x, html: `<div class="c">${x.html}</div>` })),
    ];
    const nav = await chromium.launch(),
      p = await nav.newPage({ viewport: { width: 1080, height: 1920 } }),
      html = path.join(tmp, 'v.html');
    for (const [i, c] of capas.entries()) {
      fs.writeFileSync(html, `<!DOCTYPE html><meta charset="utf-8"><style>${css}</style>${c.html}`);
      await p.goto(pathToFileURL(html).href);
      await p.evaluate(() => Promise.all([...document.fonts].map((f) => f.load())));
      await p.screenshot({ path: path.join(tmp, i + '.png'), omitBackground: true });
    }
    await nav.close();
    const wav = path.join(tmp, 'm.wav');
    execFileSync('python3', [path.join(__dirname, 'musica_paisajes.py'), String(L.dura + 12), wav]);

    const ent = [],
      f = [],
      n = L.tomas.length;
    L.tomas.forEach((x, i) => {
      const lento = x.lento || 1,
        largo = (L.tomas[i + 1]?.a ?? L.dura) - x.a + FUNDE;
      ent.push('-ss', String(x.desde), '-t', String(largo / lento + 0.5), '-i', x.archivo);
      f.push(
        `[${i}:v]setpts=(PTS-STARTPTS)*${lento},crop=ih*9/16:ih:(iw-ow)*${x.x}:0,framerate=fps=30:interp_start=0:interp_end=255:scene=100,scale=1080:1920:flags=lanczos,setsar=1,unsharp=5:5:0.5:5:5:0,format=yuv420p,trim=duration=${largo},setpts=PTS-STARTPTS,fps=30,settb=1/30[p${i}]`,
      );
    });
    let v = 'p0';
    for (let i = 1; i < n; i++) {
      f.push(`[${v}][p${i}]xfade=duration=${FUNDE}:offset=${L.tomas[i].a}[x${i}]`);
      v = 'x' + i;
    }
    capas.forEach((c, i) => {
      ent.push('-loop', '1', '-framerate', '30', '-t', String(L.dura), '-i', path.join(tmp, i + '.png'));
      f.push(
        `[${n + i}:v]format=rgba,fade=in:st=${c.a}:d=0.5:alpha=1,fade=out:st=${c.b - 0.5}:d=0.5:alpha=1[t${i}]`,
        `[${v}][t${i}]overlay=enable='between(t,${c.a},${c.b})'[o${i}]`,
      );
      v = 'o' + i;
    });
    // La música baja sola mientras se habla.
    const m = n + capas.length;
    ent.push('-ss', '2', '-i', wav);
    L.voces.forEach((x, i) => {
      ent.push('-i', x.archivo);
      f.push(`[${m + 1 + i}:a]aresample=48000,adelay=${Math.round(x.a * 1000)}:all=1[z${i}]`);
    });
    f.push(
      `${L.voces.map((_, i) => `[z${i}]`).join('')}amix=${L.voces.length}:normalize=0,apad,atrim=0:${L.dura},loudnorm=I=-16:TP=-2,aresample=48000,pan=stereo|c0=c0|c1=c0,asplit[z][llave]`,
      `[${m}:a]atrim=0:${L.dura},volume=0.75,afade=in:d=0.6,afade=out:st=${L.dura - 2}:d=2[mu]`,
      `[mu][llave]sidechaincompress=threshold=0.03:ratio=3:attack=80:release=700[mb]`,
      `[mb][z]amix=2:normalize=0,loudnorm=I=-15:TP=-1.5:LRA=11[a]`,
    );
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-loglevel',
        'error',
        ...ent,
        '-filter_complex',
        f.join(';'),
        '-map',
        `[${v}]`,
        '-map',
        '[a]',
      ].concat(
        `-c:v libx264 -preset medium -crf 20 -maxrate 9M -bufsize 18M -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -movflags +faststart -t ${L.dura}`.split(
          ' ',
        ),
        salida,
      ),
      { stdio: 'inherit' },
    );
    if (portada)
      execFileSync('ffmpeg', [
        '-y',
        '-loglevel',
        'error',
        '-ss',
        String(L.dura - 3),
        '-i',
        salida,
        '-frames:v',
        '1',
        portada,
      ]);
    console.log('Listo:', salida);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((x) => {
  console.error(x.message);
  process.exitCode = 1;
});
