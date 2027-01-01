// Reel para promocionar el canal: «¿Qué necesitas hoy? Elige una puerta». Cuatro puertas se abren y muestran los videos.
// Uso: node videos/puertas.js --clips puertas.json --vcsl carpeta [--canal "@RefugioArcano6"] [--salida archivo] [--fotos carpeta]
// puertas.json: cuatro { "video", "desde", "recorte" (filtro crop de ffmpeg, proporción 4:5), "lento", "titulo", "detalle" }
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'),
  os = require('os'),
  path = require('path');
const { pathToFileURL } = require('url');
const { FPS, SALIDA, CODEC, capturar } = require('./captura');
const { cssLogo, logoHorizontal, logoCompleto, emblemaSvg } = require('./logo');
const { pintar } = require('./paletas');

const valor = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const CANAL = valor('--canal', '@RefugioArcano6'),
  CUADROS = 105;
// Todo cae sobre el compás de la música (1,65 s).
const H = { abre: 3.6, cada: 3.3, vuelve: 16.8, fin: 20.1, dura: 25.2 };

function escena(D) {
  const { H, CUADROS } = D,
    $ = (s) => document.querySelector(s),
    lim = (x) => Math.max(0, Math.min(1, x)),
    suave = (x) => ((x = lim(x)), x * x * x * (x * (6 * x - 15) + 10)),
    entre = (a, b, k) => a + (b - a) * k,
    ve = (t, a, b, f = 0.4) => suave((t - a) / f) * (1 - suave((t - b + f) / f));
  const fotos = D.clips.map((_, i) =>
    Array.from({ length: CUADROS }, (_, n) => {
      const m = new Image();
      m.src = `c${i}/${String(n + 1).padStart(3, '0')}.jpg`;
      return m;
    }),
  );
  const ROMANO = ['I', 'II', 'III', 'IV'];
  document.body.innerHTML = `<div class="fondo"></div><div class="mundo">${D.clips
    .map(
      (
        _,
        i,
      ) => `<div class="puerta" style="left:${(i % 2) * 800}px;top:${(i >> 1) * 950}px"><div class="luz"></div>
<div class="arco"><canvas width="680" height="850"></canvas><div class="sombra"></div>${['i', 'd']
        .map(
          (l) => `<div class="hoja ${l}"><div class="cara"><div class="marco"></div><div class="panel"></div>
<div class="emblema">${D.EMBLEMA}</div></div></div>`,
        )
        .join('')}</div><div class="borde"></div><div class="romano">${ROMANO[i]}</div></div>`,
    )
    .join('')}</div>
<div class="velo"></div><div class="arriba">${D.LOGO}</div>
<div class="gancho"><h1>¿Qué necesitas hoy?</h1><p>Elige una puerta</p></div>
<div class="gancho pregunta"><h1>¿Cuál elegiste?</h1><p>Escribe tu número en los comentarios</p></div>
${D.clips.map((c, i) => `<div class="letrero"><h2>${c.titulo}</h2><p>${c.detalle}</p></div>`).join('')}
<div class="cierre">${D.GRANDE}<p>Las cuatro están en mi canal</p><div class="boton">Búscame en YouTube</div><div class="canal">${D.CANAL}</div></div>`;
  const puertas = [...document.querySelectorAll('.puerta')],
    letreros = [...document.querySelectorAll('.letrero')];
  const camara = (k) => (k < 0 ? [142, 575, 0.47] : [150 - (k % 2) * 800, 310 - (k >> 1) * 950, 1]);
  window.at = (t) => {
    // La cámara va de la vista general a cada puerta y vuelve.
    const paradas = [[-1, 0], ...[0, 1, 2, 3].map((k) => [k, H.abre + k * H.cada]), [-1, H.vuelve]];
    let c = camara(-1),
      foco = [1, 1, 1, 1];
    for (const [k, a] of paradas.slice(1)) {
      const q = suave((t - a + 0.55) / 0.9);
      c = camara(k).map((v, j) => entre(c[j], v, q));
      foco = foco.map((v, j) => entre(v, k < 0 || j === k ? 1 : 0, q));
    }
    const deriva = 1 + 0.018 * suave(t / 3.2) * (t < H.abre + 0.5 ? 1 - suave((t - H.abre + 0.55) / 0.9) : 0);
    $('.mundo').style.transform = `translate(${c[0]}px,${c[1]}px) scale(${c[2] * deriva})`;
    puertas.forEach((p, i) => {
      const a = H.abre + i * H.cada,
        q = suave((t - a - 0.15) / 0.85),
        n = Math.max(0, Math.min(CUADROS - 1, Math.round((t - a - 0.15) * 30))),
        late =
          t < H.abre
            ? Math.max(0, Math.sin(((t - 0.5 - i * 0.55) / 1.1) * Math.PI)) *
              (t > 0.5 + i * 0.55 && t < 1.6 + i * 0.55)
            : 0;
      const l = p.querySelector('canvas');
      if (l.dataset.n !== String(n)) {
        l.getContext('2d').drawImage(fotos[i][n], 0, 0, 680, 850);
        l.dataset.n = n;
      }
      p.querySelector('.i').style.transform = `perspective(1500px) rotateY(${-102 * q}deg)`;
      p.querySelector('.d').style.transform = `perspective(1500px) rotateY(${102 * q}deg)`;
      p.querySelectorAll('.hoja').forEach(
        (x) => (x.style.filter = `brightness(${1 - 0.55 * q + 0.35 * late})`),
      );
      p.style.opacity = foco[i];
      p.querySelector('.romano').style.transform = `scale(${entre(1.75, 1, (c[2] - 0.47) / 0.53)})`;
      p.querySelector('.sombra').style.opacity = 1 - q;
      p.querySelector('.luz').style.opacity = 0.25 * late + 0.9 * Math.sin(Math.PI * q) + 0.35 * q;
      letreros[i].style.opacity = ve(t, a + 0.35, a + H.cada - 0.1, 0.35);
      letreros[i].style.transform = `translateY(${24 * (1 - suave((t - a - 0.35) / 0.5))}px)`;
    });
    $('.gancho').style.opacity = 1 - suave((t - H.abre + 0.6) / 0.35);
    $('.pregunta').style.opacity = ve(t, H.vuelve + 0.15, H.fin + 0.1, 0.35);
    const f = suave((t - H.fin) / 0.6);
    $('.velo').style.opacity = 0.9 * f;
    $('.arriba').style.opacity = 1 - f;
    $('.cierre').style.opacity = f;
    $('.cierre').style.transform = `scale(${entre(0.95, 1, f)})`;
    $('.boton').style.transform = `scale(${1 + 0.025 * Math.sin((t - H.fin) * 3.8) * f})`;
  };
}

const letras = pathToFileURL(path.join(__dirname, 'letras')).href;
// El texto queda entre x 100 y 880, e y 210 y 1490: fuera de lo que tapan Instagram y TikTok.
const css = `${cssLogo}
@font-face{font-family:Ci;src:url(${letras}/cinzel-latin-600-normal.woff2)}
@font-face{font-family:Ma;src:url(${letras}/marcellus-latin-400-normal.woff2)}
*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;position:relative;overflow:hidden;background:#0b0b0d;color:#fff;text-align:center}
.fondo{position:absolute;inset:0;background:radial-gradient(ellipse 90% 60% at 46% 45%,#3a2c23,#17171a 60%,#0a0a0c)}
.mundo{position:absolute;left:0;top:0;transform-origin:0 0}
.puerta{position:absolute;width:680px;height:850px}
.luz{position:absolute;inset:-130px;background:radial-gradient(closest-side,#eab08788,#eab08700)}
.arco{position:absolute;inset:0;border-radius:340px 340px 14px 14px;overflow:hidden;background:#0c0c0e}
.arco canvas{position:absolute;inset:0}
.sombra{position:absolute;inset:0;background:#060607}
.borde{position:absolute;inset:-14px;border-radius:354px 354px 22px 22px;border:9px solid #b06a3a;box-shadow:0 0 0 3px #17110d,0 0 0 6px #eab08766,0 24px 60px #000b,inset 0 0 0 3px #f6cfae55}
.hoja{position:absolute;top:0;width:340px;height:850px;overflow:hidden;background:linear-gradient(100deg,#2b2b2f,#1c1c1f 60%,#232327)}
.hoja.i{left:0;transform-origin:0 50%;border-right:2px solid #08080a}.hoja.d{left:340px;transform-origin:100% 50%;border-left:2px solid #08080a}
.cara{position:absolute;top:0;width:680px;height:850px;left:-2px}.i .cara{left:0}.d .cara{left:-342px}
.marco{position:absolute;inset:34px;border:3px solid #b06a3a99;border-radius:306px 306px 8px 8px}
.panel{position:absolute;left:34px;right:34px;bottom:34px;height:210px;border:3px solid #b06a3a66}
.emblema{position:absolute;left:170px;top:130px;width:340px;height:340px}.emblema svg{width:340px;height:340px}
.romano{position:absolute;left:275px;top:805px;width:130px;height:130px;border-radius:50%;background:radial-gradient(circle at 50% 35%,#333336,#151517);border:6px solid #b06a3a;box-shadow:0 0 0 3px #17110d,0 10px 26px #000c;font:600 60px/116px Ci;color:#f6cfae}
.velo{position:absolute;inset:0;background:#0b0b0d}
.arriba{position:absolute;left:0;top:0}
.gancho{position:absolute;left:0;width:980px;top:294px;text-shadow:0 4px 20px #000}
h1{font:600 80px/1.12 Ci;padding:0 90px}.pregunta{top:330px}
p{font:400 50px/1.25 Ma;color:#f6cfae;margin-top:14px}
.letrero{position:absolute;left:0;width:980px;top:1250px;text-shadow:0 4px 18px #000}
h2{font:600 84px/1.1 Ci}
.letrero p{font-size:54px;color:#fff}
.cierre{position:absolute;inset:0;transform-origin:490px 800px}
.cierre p{position:absolute;left:0;width:980px;top:995px;color:#fff;font-size:54px}
.boton{position:absolute;left:110px;width:760px;top:1120px;height:128px;border-radius:64px;background:linear-gradient(#f0bd97,#c87f4f);color:#17110d;font:600 50px/128px Ci}
.canal{position:absolute;left:0;width:980px;top:1290px;font:400 76px/1.2 Ma;color:#f6cfae}
.logo-c{left:150px;top:290px;width:680px;height:660px}`;

(async () => {
  const clips = JSON.parse(fs.readFileSync(valor('--clips'), 'utf8')),
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'puertas-')),
    VISTA = { width: 1080, height: 1920 };
  const nav = await chromium.launch();
  try {
    clips.forEach((c, i) => {
      fs.mkdirSync(path.join(tmp, 'c' + i));
      const k = c.lento || 1;
      execFileSync(
        'ffmpeg',
        `-y -loglevel error -ss ${c.desde} -t ${CUADROS / FPS / k + 0.5} -i`
          .split(' ')
          .concat(
            [c.video, '-vf'],
            [`setpts=(PTS-STARTPTS)*${k},fps=30,crop=${c.recorte},scale=680:850:flags=lanczos`],
            ['-frames:v', String(CUADROS), '-q:v', '2', path.join(tmp, 'c' + i, '%03d.jpg')],
          ),
        { stdio: 'inherit' },
      );
    });
    const datos = {
      H,
      CUADROS,
      CANAL,
      clips: clips.map(({ titulo, detalle }) => ({ titulo, detalle })),
      EMBLEMA: emblemaSvg(340, '#1c1c1f'),
      LOGO: `<div class="logo-h" style="left:356px;top:212px;width:268px;height:64px">${logoHorizontal(64, '#17171a')}</div>`,
      GRANDE: `<div class="logo-c">${logoCompleto(680, '#0b0b0d')}</div>`,
    };
    const html = path.join(tmp, 'v.html');
    fs.writeFileSync(
      html,
      pintar(
        `<!DOCTYPE html><meta charset="utf-8"><style>${css}</style><body><script>(${escena})(${JSON.stringify(datos).replace(/</g, '\\u003c')})</script>`,
        'grafito',
      ),
    );
    if (valor('--fotos')) {
      fs.mkdirSync(valor('--fotos'), { recursive: true });
      const p = await nav.newPage({ viewport: VISTA });
      p.on('pageerror', (x) => console.error(x.message));
      await p.goto(pathToFileURL(html).href);
      for (const [n, t] of [0, 2, 3.5, 4.1, 5.8, 7.1, 9, 12.3, 15.8, 16.9, 18.5, 23].entries()) {
        await p.evaluate(async (t) => {
          window.at(t);
          await Promise.all([...document.fonts].map((f) => f.load()));
        }, t);
        await p.screenshot({ path: path.join(valor('--fotos'), String(n).padStart(2, '0') + '.png') });
      }
      return;
    }
    if (!valor('--vcsl')) throw new Error('Falta --vcsl: la carpeta de https://github.com/sgossner/VCSL');
    const ev = path.join(tmp, 'e.json'),
      wav = path.join(tmp, 'm.wav'),
      destino = valor('--salida', path.join(SALIDA, 'reel-puertas.mp4'));
    fs.writeFileSync(ev, JSON.stringify(H));
    execFileSync('python3', [path.join(__dirname, 'musica_puertas.py'), ev, wav, valor('--vcsl')], {
      stdio: 'inherit',
    });
    await capturar(nav, html, Math.round(H.dura * FPS), tmp, VISTA);
    execFileSync(
      'ffmpeg',
      [
        ...`-y -loglevel error -framerate ${FPS} -i ${tmp}/%04d.jpg -i ${wav}`.split(' '),
        ...CODEC,
        ...`-af loudnorm=I=-15:TP=-1.5:LRA=11 -c:a aac -b:a 256k -ar 48000 -movflags +faststart -t ${H.dura}`.split(
          ' ',
        ),
        destino,
      ],
      { stdio: 'inherit' },
    );
    console.log('Listo:', destino, H.dura + ' s');
  } finally {
    await nav.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((x) => {
  console.error(x.message);
  process.exitCode = 1;
});
