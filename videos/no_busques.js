// Reel para promocionar el canal: «No busques esto en YouTube…», con los videos a pantalla completa.
// Uso: node videos/no_busques.js --clips no-busques.json --vcsl carpeta [--canal "@RefugioArcano6"] [--salida archivo] [--fotos carpeta] [--tiktok | --historia]
// --tiktok: más corto y rápido, no nombra YouTube al inicio e invita a seguir también la cuenta de TikTok.
// --historia: 17 s con los tres primeros videos; deja libre y 1310-1490 para el sticker de enlace.
// no-busques.json: cinco { "video", "desde", "recorte" (filtro crop de ffmpeg, proporción 9:16), "lento", "titulo" }; el título completa «…si no».
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'),
  os = require('os'),
  path = require('path');
const { pathToFileURL } = require('url');
const { FPS, SALIDA, CODEC, capturar } = require('./captura');
const { cssLogo, logoHorizontal, logoCompleto } = require('./logo');
const { pintar } = require('./paletas');

const valor = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const TIKTOK = process.argv.includes('--tiktok'),
  HISTORIA = process.argv.includes('--historia');
const CANAL = valor('--canal', '@RefugioArcano6'),
  CUADROS = 100;
// Todo cae sobre el compás de la música (1,4 s; 1,2 s en TikTok).
const H = TIKTOK
  ? { abre: 2.6, cada: 2.4, vuelve: 14.6, fin: 17, dura: 21.5 }
  : HISTORIA
    ? { abre: 2.6, cada: 2.4, vuelve: 9.8, fin: 12.2, dura: 17.2 }
    : { abre: 3.2, cada: 2.8, vuelve: 17.2, fin: 20, dura: 25.2 };
// Frases de la melodía: nombre, compás en que empieza y pulsos que se tocan.
const FRASES = [
  ['b', 0, 12],
  ['f', 4, 12],
  ['c', 7, 12],
];

function escena(D) {
  const { H, CUADROS } = D,
    $ = (s) => document.querySelector(s),
    lim = (x) => Math.max(0, Math.min(1, x)),
    suave = (x) => ((x = lim(x)), x * x * (3 - 2 * x)),
    ve = (t, a, b, f = 0.3) => suave((t - a) / f) * (1 - suave((t - b + f) / f)),
    escribe = (texto, t, a, paso) => texto.slice(0, Math.max(0, Math.floor((t - a) / paso)));
  const fotos = D.clips.map((_, i) =>
    Array.from({ length: CUADROS }, (_, n) => {
      const m = new Image();
      m.src = `c${i}/${String(n + 1).padStart(3, '0')}.jpg`;
      return m;
    }),
  );
  const buscador = (c) =>
    `<div class="buscador ${c}"><svg viewBox="0 0 48 48"><circle cx="20" cy="20" r="13"/><path d="M30 30 43 43"/></svg><span></span><i></i></div>`;
  document.body.innerHTML = `<div class="video"><canvas width="1080" height="1920"></canvas></div><div class="video"><canvas width="1080" height="1920"></canvas></div>
<div class="velo"></div><div class="luz"></div><div class="arriba">${D.LOGO}</div>
<div class="gancho"><h1>${D.GANCHO}</h1>${buscador('uno')}</div>
${D.clips.map((c) => `<div class="frase"><p>…si no</p><h2>${c.titulo}</h2></div>`).join('')}
<div class="giro"><h1>¿Sigues aquí?</h1><p>Entonces este canal es para ti</p></div>
<div class="cierre">${D.GRANDE}<p>Búscame en YouTube</p>${buscador('dos')}${D.SIGUE}</div>`;
  const videos = [...document.querySelectorAll('.video')],
    frases = [...document.querySelectorAll('.frase')],
    N = D.clips.length;
  const pinta = (v, i, n, zoom) => {
    const c = v.firstChild,
      k = i + '-' + n;
    if (c.dataset.k !== k) {
      c.getContext('2d').drawImage(fotos[i][n], 0, 0, 1080, 1920);
      c.dataset.k = k;
    }
    v.style.transform = `scale(${zoom})`;
  };
  window.at = (t) => {
    const k = Math.max(0, Math.min(N - 1, Math.floor((t - H.abre) / H.cada))),
      a = H.abre + k * H.cada,
      paso = k ? suave((t - a) / 0.3) : 1,
      cuadro = (x) => Math.max(0, Math.min(CUADROS - 1, Math.round(x * 30)));
    // En la portada ya se ve el primer video, oscurecido. Cada cambio cae sobre el golpe de la música.
    pinta(videos[0], Math.max(0, k - 1), k ? cuadro(t - a + H.cada) : 0, 1.07);
    pinta(
      videos[1],
      k,
      k ? cuadro(t - a) : cuadro(t - H.abre),
      1.14 - 0.07 * suave((t - a) / 0.9) + 0.012 * lim((t - a) / 3),
    );
    videos[1].style.opacity = paso;
    $('.luz').style.opacity =
      t > H.abre - 0.05 && t < H.vuelve ? 0.22 * Math.exp(-Math.max(0, t - a) * 7) : 0;
    $('.velo').style.opacity = Math.max(
      0.74 * (1 - suave((t - H.abre + 0.1) / 0.35)),
      0.8 * suave((t - H.vuelve) / 0.35),
      0.97 * suave((t - H.fin) / 0.4),
    );
    $('.gancho').style.opacity = 1 - suave((t - H.abre + 0.3) / 0.3);
    frases.forEach((f, i) => {
      const b = H.abre + i * H.cada;
      f.style.opacity = ve(t, b + 0.12, b + H.cada + 0.05);
      f.style.transform = `translateY(${36 * (1 - suave((t - b - 0.12) / 0.45))}px)`;
    });
    $('.giro').style.opacity = ve(t, H.vuelve + 0.1, H.fin + 0.15);
    $('.giro p').style.opacity = suave((t - H.vuelve - 0.75) / 0.4);
    const f = suave((t - H.fin) / 0.5);
    $('.arriba').style.opacity = 1 - f;
    $('.cierre').style.opacity = f;
    $('.uno span').textContent = escribe('Refugio Arcano', t, H.abre * 0.2, H.abre * 0.032);
    $('.dos span').textContent = escribe(D.CANAL, t, H.fin + 0.5, 0.07);
    document.querySelectorAll('.buscador i').forEach((x) => (x.style.opacity = (t * 1.8) % 1 < 0.55 ? 1 : 0));
  };
}

const letras = pathToFileURL(path.join(__dirname, 'letras')).href;
// El texto queda fuera de lo que tapan Instagram y TikTok.
const css = `${cssLogo}
@font-face{font-family:Ci;src:url(${letras}/cinzel-latin-600-normal.woff2)}
@font-face{font-family:Ma;src:url(${letras}/marcellus-latin-400-normal.woff2)}
*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;position:relative;overflow:hidden;background:#0b0b0d;color:#fff;text-align:center;text-shadow:0 3px 8px #000c,0 4px 40px #000c}
.video{position:absolute;inset:0;transform-origin:45% 42%}.video canvas{display:block}
.velo,.luz{position:absolute;inset:0;background:#0b0b0d}.luz{background:#f6cfae}
.arriba{position:absolute;left:190px;top:140px;width:600px;height:210px;background:radial-gradient(closest-side,#08080ac0,#08080a70 55%,#08080a00)}
.gancho,.frase,.giro{position:absolute;left:0;width:980px}
.gancho{top:520px}.giro{top:700px}
h1,h2{text-wrap:balance}h1{font:600 100px/1.12 Ci;padding:0 80px}
.giro p{font:400 60px/1.3 Ma;color:#f6cfae;margin-top:30px}
.frase{top:1010px;height:560px;padding:170px 70px 0;width:1080px;padding-right:170px;background:linear-gradient(#08080a00,#08080ab0 32%,#08080abc 68%,#08080a00)}
.frase p{font:400 54px/1.2 Ma;color:#f6cfae}.frase h2{font:600 74px/1.14 Ci;margin-top:6px}
.buscador{position:relative;margin:70px auto 0;width:780px;height:128px;border-radius:64px;background:#17171af2;border:4px solid #b06a3a;box-shadow:0 0 50px #b06a3a66;text-align:left;padding-left:124px;font:400 62px/116px Ma;color:#fff;text-shadow:none;white-space:nowrap}
.buscador svg{position:absolute;left:38px;top:30px;width:60px;height:60px;fill:none;stroke:#eab087;stroke-width:5;stroke-linecap:round}
.buscador i{display:inline-block;width:5px;height:64px;background:#eab087;margin-left:8px;vertical-align:-12px}
.cierre{position:absolute;left:0;top:0;width:980px;height:1920px}
.cierre p{position:absolute;left:0;width:980px;top:1030px;font:600 62px/1.2 Ci}
.cierre .buscador{position:absolute;left:100px;top:1140px;margin:0}
.cierre .sigue{top:1330px;font:400 50px/1.2 Ma;color:#f6cfae}
.logo-c{left:150px;top:300px;width:680px;height:660px}
.toca svg{position:absolute;left:460px;top:72px;width:60px;height:60px;fill:none;stroke:#eab087;stroke-width:6;stroke-linecap:round;stroke-linejoin:round}
${
  HISTORIA
    ? `.arriba{left:240px;top:150px}.gancho,.giro,.cierre{left:50px}.frase{top:760px;padding-right:70px}
.logo-c{left:210px;top:250px}.cierre p{top:830px}.cierre .buscador{top:930px}.cierre .toca{top:1110px;font:400 60px/1.2 Ma;color:#f6cfae}`
    : ''
}`;

(async () => {
  const clips = JSON.parse(fs.readFileSync(valor('--clips'), 'utf8')).slice(0, HISTORIA ? 3 : 5),
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'no-busques-')),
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
            [`setpts=(PTS-STARTPTS)*${k},fps=30,crop=${c.recorte},scale=1080:1920:flags=lanczos`],
            ['-frames:v', String(CUADROS), '-q:v', '2', path.join(tmp, 'c' + i, '%03d.jpg')],
          ),
        { stdio: 'inherit' },
      );
    });
    const datos = {
      H,
      CUADROS,
      CANAL,
      GANCHO: TIKTOK ? 'No busques este nombre…' : 'No busques esto en YouTube…',
      SIGUE: HISTORIA
        ? '<p class="toca">Toca el enlace<svg viewBox="0 0 60 60"><path d="M30 6V52M10 33 30 53 50 33"/></svg></p>'
        : TIKTOK
          ? '<p class="sigue">Y sígueme aquí: @refugioarcano</p>'
          : '',
      clips: clips.map(({ titulo }) => ({ titulo })),
      LOGO: `<div class="logo-h" style="left:166px;top:72px;width:268px;height:64px">${logoHorizontal(64, '#17171a')}</div>`,
      GRANDE: `<div class="logo-c">${logoCompleto(HISTORIA ? 560 : 680, '#0b0b0d')}</div>`,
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
      for (const [n, t] of [0, 0.5, 0.84, 1.1, 1.7, 2.5, 3.5, 4.5, 5.6, 6.3, 7.1, 8]
        .map((x) =>
          HISTORIA && x > 3 ? (x - 3.5) * 0.9 + 8.2 : x < 1 ? x * H.abre : H.abre + (x - 1) * H.cada,
        )
        .entries()) {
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
      destino = valor('--salida', path.join(SALIDA, 'reel-no-busques.mp4'));
    fs.writeFileSync(ev, JSON.stringify({ ...H, frases: HISTORIA ? FRASES.slice(0, 2) : FRASES }));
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
