// Reel de Instagram que invita al canal de YouTube: un reto rápido, fragmentos reales de los videos y el nombre del canal. Sin voz.
// Uso: node videos/promo_canal.js --clips clips.json [--canal "@RefugioArcano-m6c"] [--resultado 1-3] [--fotos carpeta]
// clips.json: [{ "video": "ruta.mp4", "desde": 12.5, "texto": "Retos de intuición" }, ...]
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
const CANAL = valor('--canal') || '@RefugioArcano-m6c',
  FOTOS = valor('--fotos'),
  R = valor('--resultado') ? Number(valor('--resultado')) - 1 : randomInt(3);
if (![0, 1, 2].includes(R)) throw new Error('--resultado debe ir de 1 a 3');
const CLIPS = JSON.parse(fs.readFileSync(valor('--clips'), 'utf8'));
const T = 5.4,
  CANAL_EN = 8.2,
  CADA = 2,
  FIN = CANAL_EN + 0.5 + CLIPS.length * CADA,
  DURA = FIN + 6.6;
// Hueco de los fragmentos: 960 × 540 en (60, 640).
const css = `
body{background:#0b0f2c}
canvas{position:absolute;left:0;top:0}
.marca{top:236px}
.titulo{top:300px;text-shadow:0 3px 14px #0a0726,0 0 40px #0a0726}
.pie{text-shadow:0 3px 12px #0a0726}
.carta{box-shadow:0 0 0 5px #e9c58f,0 18px 50px #05061acc}
.seg{position:absolute;left:440px;top:1180px;width:200px;text-align:center;font:600 170px/1.1 Fr;color:#ffd98c;text-shadow:0 4px 16px #0a0726}
.marco{position:absolute;left:52px;top:632px;width:976px;height:556px;box-sizing:border-box;border:8px solid #e9c58f;border-radius:14px;background:#120e38;box-shadow:0 20px 60px #05061a}
.linea{position:absolute;left:60px;width:960px;text-align:center;text-shadow:0 3px 14px #0a0726,0 0 40px #0a0726}
.canal{position:absolute;left:140px;width:800px;top:1330px;height:128px;border-radius:64px;background:#fbf3e6;color:#2b1a5c;font:700 54px/122px Qu;text-align:center}
.canal i{display:inline-block;margin-right:24px;border:21px solid transparent;border-left:34px solid #d9442f;border-right:0;vertical-align:-6px}`;

const js = `
const TT = ${T}, C0 = ${CANAL_EN}, CADA = ${CADA}, AGUA = 1560;
let semilla = 41; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const lienzo = (w, h, css) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.style.cssText = css || ''; document.body.append(c); return [c, c.getContext('2d')]; };
const [, x] = lienzo(1080, 1920), [luna, y] = lienzo(1080, 1080, 'top:236px');
const radial = (q, a, b, r0, r1, ...c) => { const g = q.createRadialGradient(a, b, r0, a, b, r1); c.forEach((v, i) => g.addColorStop(i / (c.length - 1), v)); return g; };
const lineal = (y0, y1, ...c) => { const g = x.createLinearGradient(0, y0, 0, y1); c.forEach((v, i) => g.addColorStop(i / (c.length - 1), v)); return g; };
x.fillStyle = lineal(0, AGUA, '#0b0f2c', '#1d1650', '#43277c'); x.fillRect(0, 0, 1080, 1920);
for (let i = 0; i < 18; i++) { const a = azar() * 1080, b = azar() * 1500, r = 180 + azar() * 340; x.fillStyle = radial(x, a, b, 0, r, i % 2 ? 'rgba(122,74,190,.17)' : 'rgba(58,84,190,.17)', 'rgba(60,40,120,0)'); x.fillRect(a - r, b - r, 2 * r, 2 * r); }
for (let i = 0; i < 430; i++) { const a = azar() * 1080, b = azar() * AGUA, r = .8 + azar() ** 3 * 3; if (b > 1210 && b < 1330) continue; x.fillStyle = 'rgba(255,246,226,' + (.25 + azar() * .7) + ')'; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
[['#2b1a5c', 1490, 80, .0061], ['#1a1142', 1530, 50, .0102]].forEach(([c, h0, h, f], n) => { x.beginPath(); x.moveTo(0, AGUA); for (let a = 0; a <= 1080; a += 6) x.lineTo(a, h0 - h * (.5 * Math.sin(a * f + n * 2) + .32 * Math.sin(a * f * 2.7 + 1) + .14 * Math.sin(a * f * 6.1))); x.lineTo(1080, AGUA); x.fillStyle = c; x.fill(); });
x.fillStyle = lineal(AGUA, 1920, '#2a1a62', '#120e38', '#080a20'); x.fillRect(0, AGUA, 1080, 360);
for (let i = 0; i < 170; i++) { const k = azar(), b = AGUA + 6 + k * 340, w = (30 + azar() * 120) * (1 + k), a = 540 + (azar() - .5) * (380 + 380 * k); x.fillStyle = 'rgba(226,196,255,' + (.34 * (1 - k * .75) * azar()) + ')'; x.beginPath(); x.ellipse(a, b, w / 2, 1.5 + 2.5 * k, 0, 0, 7); x.fill(); }
const LR = 410;
y.fillStyle = radial(y, 540, 540, LR * .9, 540, 'rgba(214,180,255,.6)', 'rgba(160,120,235,.2)', 'rgba(90,60,170,0)'); y.fillRect(0, 0, 1080, 1080);
y.save(); y.beginPath(); y.arc(540, 540, LR, 0, 7); y.fillStyle = radial(y, 540, 540, 0, LR, '#37206f', '#4a2d8b', '#8a66c9'); y.fill(); y.clip();
for (let i = 0; i < 30; i++) { const g = azar() * 6.3, d = Math.sqrt(azar()) * LR, r = 16 + azar() * 66, a = 540 + d * Math.cos(g), b = 540 + d * Math.sin(g); y.fillStyle = radial(y, a, b, 0, r, 'rgba(30,14,78,.34)', 'rgba(30,14,78,.24)', 'rgba(30,14,78,0)'); y.fillRect(a - r, b - r, 2 * r, 2 * r); }
y.restore(); y.strokeStyle = '#f3dcff'; y.lineWidth = 5; y.shadowColor = '#e2c4ff'; y.shadowBlur = 34; y.beginPath(); y.arc(540, 540, LR, 0, 7); y.stroke();

const otras = [4, 1], caras = [-1, -1, -1];
const cartas = [0, 1, 2].map(i => crear('carta', reverso, 'left:' + (70 + i * 325) + 'px;top:690px;width:290px;height:406px'));
const nums = [0, 1, 2].map(i => crear('numero', i + 1, 'left:' + (173 + i * 325) + 'px;top:1062px'));
const seg = crear('seg'), marco = crear('marco');
const linea = (h, a, b, top, f) => { const d = crear('linea', h, 'top:' + top + 'px;font:' + f); return t => { const k = suave((t - a) / .5); d.style.opacity = visible(t, a, b); d.style.transform = 'translateY(' + (1 - k) * 30 + 'px)'; }; };
const partes = [titulo('¿Dónde está<br>la Luna?', 0, TT), titulo('Estaba en la ' + (R + 1), TT + .7, C0 - .3), titulo('Hay mucho más<br>en YouTube', C0, FIN - .3),
  linea('¿La encontraste?', TT + 1, C0 - .3, 1230, '600 58px/1.3 Qu'),
  ...${JSON.stringify(CLIPS.map((c) => c.texto))}.map((s, i) => linea(s, C0 + .5 + i * CADA, C0 + .5 + (i + 1) * CADA - .3, 1236, '600 60px/1.3 Fr;color:#ffd98c')),
  linea('Refugio Arcano', FIN + .5, 999, 668, '600 108px/1.1 Fr;color:#ffd98c'), linea('Pon a prueba tu intuición', FIN + .9, 999, 816, '600 46px/1.2 Qu'),
  linea('Búscalo en YouTube', FIN + 1.4, 999, 1238, '600 52px/1.2 Qu')];
const canal = crear('canal', '<i></i>'); canal.append(${JSON.stringify(CANAL).replace(/</g, '\\u003c')});
window.at = t => {
  partes.forEach(p => p(t));
  const sale = 1 - lim((t - C0 + .3) / .3);
  cartas.forEach((c, i) => {
    const f = lim((t - TT - (i == R ? .25 : 0)) / .6), a = f >= .5 ? 1 : 0, ok = i == R, r = lim((t - TT - .95) / .3);
    if (a != caras[i]) { caras[i] = a; c.innerHTML = a ? SY[ok ? 0 : otras[i > R ? i - 1 : i]][1] : reverso; }
    const m = 'translateY(' + (t < TT ? Math.sin(t * Math.PI + i * 1.3) * 7 : 0) + 'px)';
    c.style.transform = m + ' scale(' + giro(f) + ',1)'; nums[i].style.transform = m;
    c.style.opacity = nums[i].style.opacity = sale * (ok ? 1 : 1 - .6 * r);
    c.style.boxShadow = ok && r ? '0 0 0 ' + (5 + 8 * r) + 'px #ff8a66,0 0 60px #ff8a6699' : '';
  });
  const q = TT - t, on = q > 0 && q <= 3, k = 1 - (q % 1);
  seg.textContent = on ? Math.ceil(q) : ''; seg.style.opacity = on ? Math.min(1, k * 6, (1 - k) * 4) : 0;
  const v = visible(t, C0 + .2, FIN - .3); marco.style.opacity = v; marco.style.transform = 'scale(' + (.94 + .06 * suave((t - C0 - .2) / .4)) + ')';
  const s = suave((t - FIN) / 1.3); luna.style.opacity = lim((t - FIN) / .5); luna.style.transform = 'translateY(' + (1 - s) * 420 + 'px)';
  const b = suave((t - FIN - 1.6) / .5); canal.style.opacity = b; canal.style.transform = 'scale(' + (.85 + .15 * b + .015 * Math.sin((t - FIN) * 4) * b) + ')';
};`;
const pagina = `<!DOCTYPE html><meta charset="utf-8"><style>${estilos(pathToFileURL(RAIZ).href)}${css}</style><body><script>{${dibujos}
{const T=${T},FIN=${FIN},R=${R},MARCA='@refugioarcano';${comun}${js}
document.querySelectorAll('.marca').forEach(e => document.body.append(e));}}</script>`;

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'canal-')),
    VISTA = { width: 1080, height: 1920 };
  const nav = await chromium.launch();
  try {
    const html = path.join(tmp, 'v.html');
    fs.writeFileSync(html, pagina);
    if (FOTOS) {
      fs.mkdirSync(FOTOS, { recursive: true });
      const p = await nav.newPage({ viewport: VISTA });
      p.on('pageerror', (x) => console.error(x.message));
      await p.goto(pathToFileURL(html).href);
      let n = 0;
      for (const t of [0, 3.8, 7.4, 10, FIN + 0.5, DURA - 1]) {
        await p.evaluate(async (t) => {
          window.at(t);
          await Promise.all([...document.fonts].map((f) => f.load()));
        }, t);
        await p.screenshot({ path: path.join(FOTOS, n++ + '.png') });
      }
      return;
    }
    fs.mkdirSync(SALIDA, { recursive: true });
    await capturar(nav, html, Math.round(DURA * FPS), tmp, VISTA);
    fs.writeFileSync(
      path.join(tmp, 'e.json'),
      JSON.stringify({
        dura: DURA,
        cambio: -9,
        segunda: 0,
        fin: FIN + 3,
        rondas: [{ T, notas: [], cuenta: 3 }],
      }),
    );
    const wav = path.join(tmp, 'v.wav'),
      destino = path.join(SALIDA, 'promo-canal.mp4');
    execFileSync('python3', [path.join(__dirname, 'musica_humo.py'), path.join(tmp, 'e.json'), wav], {
      stdio: 'inherit',
    });
    // Los fragmentos se colocan sobre el marco, uno tras otro y con un fundido breve.
    const D = CADA - 0.05;
    let filtro = '',
      previo = '0:v';
    CLIPS.forEach((c, i) => {
      const a = CANAL_EN + 0.5 + i * CADA;
      filtro += `[${i + 2}:v]fps=${FPS},scale=960:540,format=yuva420p,fade=in:st=0:d=0.2:alpha=1,fade=out:st=${(D - 0.2).toFixed(2)}:d=0.2:alpha=1,setpts=PTS-STARTPTS+${a}/TB[c${i}];[${previo}][c${i}]overlay=60:640:eof_action=pass[v${i}];`;
      previo = 'v' + i;
    });
    execFileSync(
      'ffmpeg',
      [
        ...`-y -loglevel error -framerate ${FPS} -i ${tmp}/%04d.jpg -i ${wav}`.split(' '),
        ...CLIPS.flatMap((c) => ['-ss', String(c.desde), '-t', String(D), '-i', c.video]),
        '-filter_complex',
        filtro + `[${previo}]${CODEC[1]}[v]`,
        ...'-map [v] -map 1:a'.split(' '),
        ...CODEC.slice(2),
        ...'-af loudnorm=I=-15:TP=-1.5:LRA=11 -c:a aac -b:a 192k -ar 48000 -movflags +faststart'.split(' '),
        destino,
      ],
      { stdio: 'inherit' },
    );
    console.log('Listo:', destino, DURA.toFixed(1) + ' s', 'respuesta', R + 1);
  } finally {
    await nav.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((x) => {
  console.error(x.message);
  process.exitCode = 1;
});
