// Reel de Instagram que invita al canal de YouTube: un reto rápido, fragmentos reales de los videos y el nombre del canal. Sin voz.
// Uso: node videos/promo_canal.js --clips clips.json [--canal "@RefugioArcano6"] [--resultado 1-3] [--fotos carpeta]
// clips.json: [{ "video": "ruta.mp4", "desde": 12.5, "texto": "Retos", "recorte": "1200:1080:360:0", "velocidad": 1.5 }, ...]
// El recorte (ancho:alto:x:y) debe tener proporción 10:9.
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
const CANAL = valor('--canal') || '@RefugioArcano6',
  FOTOS = valor('--fotos'),
  R = valor('--resultado') ? Number(valor('--resultado')) - 1 : randomInt(3);
if (![0, 1, 2].includes(R)) throw new Error('--resultado debe ir de 1 a 3');
const CLIPS = JSON.parse(fs.readFileSync(valor('--clips'), 'utf8'));
// Los cambios caen en los pulsos de la canción.
const PULSO = 3.25 / 4,
  T = 6 * PULSO,
  CANAL_EN = 10 * PULSO,
  CADA = 2 * PULSO,
  FIN = CANAL_EN + CLIPS.length * CADA,
  DURA = FIN + 8 * PULSO,
  CUADROS = Math.ceil((CADA + 0.4) * FPS);
const css = `
body{background:#0b0f2c}
canvas{position:absolute;left:0;top:0}
.marca{top:236px}
.titulo{top:300px;text-shadow:0 3px 14px #0a0726,0 0 40px #0a0726}
.pie{text-shadow:0 3px 12px #0a0726}
.carta{box-shadow:0 0 0 5px #e9c58f,0 18px 50px #05061acc}
.seg{position:absolute;left:440px;top:1180px;width:200px;text-align:center;font:600 170px/1.1 Fr;color:#ffd98c;text-shadow:0 4px 16px #0a0726}
.clip{position:absolute;left:90px;top:550px;width:900px;height:810px;border-radius:34px;box-shadow:0 0 0 6px #e9c58f,0 26px 70px #05061a}
.cuadros{display:none}
.linea{position:absolute;left:60px;width:960px;text-align:center;text-shadow:0 3px 14px #0a0726,0 0 40px #0a0726}
.canal{position:absolute;left:140px;width:800px;top:1330px;height:128px;border-radius:64px;background:#fbf3e6;color:#2b1a5c;font:700 54px/122px Qu;text-align:center}
.canal i{display:inline-block;margin-right:24px;border:21px solid transparent;border-left:34px solid #d9442f;border-right:0;vertical-align:-6px}`;

const js = `
const TT = ${T}, C0 = ${CANAL_EN}, CADA = ${CADA}, PULSO = ${PULSO}, NC = ${CLIPS.length}, CUADROS = ${CUADROS}, AGUA = 1560;
let semilla = 41; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const lienzo = (w, h, css) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.style.cssText = css || ''; document.body.append(c); return [c, c.getContext('2d')]; };
const [, x] = lienzo(1080, 1920), [luna, y] = lienzo(1080, 1080, 'top:236px');
const radial = (q, a, b, r0, r1, ...c) => { const g = q.createRadialGradient(a, b, r0, a, b, r1); c.forEach((v, i) => g.addColorStop(i / (c.length - 1), v)); return g; };
const lineal = (y0, y1, ...c) => { const g = x.createLinearGradient(0, y0, 0, y1); c.forEach((v, i) => g.addColorStop(i / (c.length - 1), v)); return g; };
x.fillStyle = lineal(0, AGUA, '#0b0f2c', '#1d1650', '#43277c'); x.fillRect(0, 0, 1080, 1920);
for (let i = 0; i < 18; i++) { const a = azar() * 1080, b = azar() * 1500, r = 180 + azar() * 340; x.fillStyle = radial(x, a, b, 0, r, i % 2 ? 'rgba(122,74,190,.17)' : 'rgba(58,84,190,.17)', 'rgba(60,40,120,0)'); x.fillRect(a - r, b - r, 2 * r, 2 * r); }
for (let i = 0; i < 430; i++) { const a = azar() * 1080, b = azar() * AGUA, r = .8 + azar() ** 3 * 3; if ((b > 1190 && b < 1500) || (b > 290 && b < 545 && a > 150 && a < 930)) continue; x.fillStyle = 'rgba(255,246,226,' + (.25 + azar() * .7) + ')'; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
[['#2b1a5c', 1490, 80, .0061], ['#1a1142', 1530, 50, .0102]].forEach(([c, h0, h, f], n) => { x.beginPath(); x.moveTo(0, AGUA); for (let a = 0; a <= 1080; a += 6) x.lineTo(a, h0 - h * (.5 * Math.sin(a * f + n * 2) + .32 * Math.sin(a * f * 2.7 + 1) + .14 * Math.sin(a * f * 6.1))); x.lineTo(1080, AGUA); x.fillStyle = c; x.fill(); });
x.fillStyle = lineal(AGUA, 1920, '#2a1a62', '#120e38', '#080a20'); x.fillRect(0, AGUA, 1080, 360);
const [, vivo] = lienzo(1080, 1920);
const brillos = Array.from({ length: 95 }, () => [azar() * 1080, azar() * 1180, 1 + azar() * 2.6, azar() * 6.3, .8 + azar() * 2.2]);
const olas = Array.from({ length: 170 }, () => { const k = azar(); return [k, AGUA + 6 + k * 340, (30 + azar() * 120) * (1 + k), 540 + (azar() - .5) * (380 + 380 * k), azar(), azar() * 6.3]; });
const chispas = Array.from({ length: 70 }, () => [azar() * 6.3, 180 + azar() * 520, 3 + azar() * 8, azar()]);
brillos.forEach(p => { if (p[1] > 290 && p[1] < 545 && p[0] > 150 && p[0] < 930) p[1] = 40 + (p[1] - 290) * .7; });
const estrella = (a, b, r) => { vivo.beginPath(); for (let i = 0; i < 8; i++) { const g = i * Math.PI / 4, q = i % 2 ? r * .32 : r; vivo.lineTo(a + q * Math.cos(g), b + q * Math.sin(g)); } vivo.fill(); };
const estallido = (t, cx, cy) => { if (t <= 0 || t > 1.3) return; chispas.forEach(([g, d, q, c]) => { const k = suave(t / 1.1); vivo.fillStyle = (c < .5 ? 'rgba(255,217,140,' : 'rgba(226,196,255,') + (1 - t / 1.3) + ')'; estrella(cx + d * k * Math.cos(g), cy + d * k * Math.sin(g) + 90 * t * t, q * 2); }); };
const anima = t => {
  vivo.clearRect(0, 0, 1080, 1920);
  brillos.forEach(([a, b, q, f, v]) => { const k = .5 + .5 * Math.sin(t * v * 2 + f); vivo.fillStyle = 'rgba(255,246,226,' + .9 * k + ')'; estrella(a, b, q * (1.2 + 1.6 * k)); });
  olas.forEach(([k, b, w, a, h, f]) => { vivo.fillStyle = 'rgba(226,196,255,' + .5 * (1 - k * .75) * h * (.55 + .45 * Math.sin(t * 2.4 + f)) + ')'; vivo.beginPath(); vivo.ellipse(a + 16 * Math.sin(t * 1.3 + f), b, w / 2, 1.5 + 2.5 * k, 0, 0, 7); vivo.fill(); });
  estallido(t - TT - .3, 215 + R * 325, 893); estallido(t - FIN - .15, 540, 776);
};
const LR = 410;
y.fillStyle = radial(y, 540, 540, LR * .9, 540, 'rgba(214,180,255,.6)', 'rgba(160,120,235,.2)', 'rgba(90,60,170,0)'); y.fillRect(0, 0, 1080, 1080);
y.save(); y.beginPath(); y.arc(540, 540, LR, 0, 7); y.fillStyle = radial(y, 540, 540, 0, LR, '#37206f', '#4a2d8b', '#8a66c9'); y.fill(); y.clip();
for (let i = 0; i < 30; i++) { const g = azar() * 6.3, d = Math.sqrt(azar()) * LR, r = 16 + azar() * 66, a = 540 + d * Math.cos(g), b = 540 + d * Math.sin(g); y.fillStyle = radial(y, a, b, 0, r, 'rgba(30,14,78,.34)', 'rgba(30,14,78,.24)', 'rgba(30,14,78,0)'); y.fillRect(a - r, b - r, 2 * r, 2 * r); }
y.restore(); y.strokeStyle = '#f3dcff'; y.lineWidth = 5; y.shadowColor = '#e2c4ff'; y.shadowBlur = 34; y.beginPath(); y.arc(540, 540, LR, 0, 7); y.stroke();

const otras = [4, 1], caras = [-1, -1, -1];
const cartas = [0, 1, 2].map(i => crear('carta', reverso, 'left:' + (70 + i * 325) + 'px;top:690px;width:290px;height:406px'));
const nums = [0, 1, 2].map(i => crear('numero', i + 1, 'left:' + (173 + i * 325) + 'px;top:1062px'));
const seg = crear('seg');
const linea = (h, a, b, top, f) => { const d = crear('linea', h, 'top:' + top + 'px;font:' + f); return t => { const k = suave((t - a) / .5); d.style.opacity = visible(t, a, b); d.style.transform = 'translateY(' + (1 - k) * 30 + 'px)'; }; };
const clips = Array.from({ length: NC }, () => { const [c, q] = lienzo(900, 810); c.className = 'clip'; return [c, q]; });
const partes = [titulo('¿Dónde está<br>la Luna?', 0, TT), titulo('¡Estaba en la ' + (R + 1) + '!', TT + .5, C0 - .25), titulo('Hay mucho más<br>en YouTube', C0, FIN - .25),
  linea('Solo 1 de cada 3 acierta', .15, 3 * PULSO - .2, 1200, '600 62px/1.3 Qu;color:#ffd98c'), linea('¿La encontraste?', TT + .8, C0 - .25, 1200, '600 62px/1.3 Qu'),
  ...${JSON.stringify(CLIPS.map((c) => c.texto))}.map((s, i) => linea(s, C0 + .08 + i * CADA, C0 + (i + 1) * CADA - .2, 1396, '600 66px/1.3 Fr;color:#ffd98c')),
  linea('Refugio Arcano', FIN + .4, 999, 668, '600 108px/1.1 Fr;color:#ffd98c'), linea('Pon a prueba tu intuición', FIN + .8, 999, 816, '600 46px/1.2 Qu'),
  linea('Búscalo en YouTube', FIN + 1.2, 999, 1238, '600 52px/1.2 Qu')];
const canal = crear('canal', '<i></i>'); canal.append(${JSON.stringify(CANAL).replace(/</g, '\\u003c')});
// Mezcla: tres intercambios en los tres primeros pulsos. Las cartas van boca abajo, así que no da pistas.
const CAMBIOS = [[0, 1], [1, 2], [0, 2]];
const puesto = (i, t) => { let p = i, d = 0, h = 0; CAMBIOS.forEach(([a, b], n) => { const f = rampa3((t - .25 - n * .62) / .5); if (p + d == a || p + d == b) { const o = p == a ? b : a; if (f >= 1) p = o; else if (f > 0) { d = (o - p) * f; h = Math.sin(Math.PI * f) * (p == a ? -1 : 1); } } }); return [p + d, h]; };
const rampa3 = z => { const q = lim(z); return q * q * (3 - 2 * q); };
const inicio = [0, 1, 2].map(k => [0, 1, 2].find(i => Math.round(puesto(i, 9)[0]) == k)); // qué carta acaba en cada puesto
window.at = t => {
  document.querySelector('.seg').dataset.t = t; anima(t);
  partes.forEach(p => p(t));
  const sale = 1 - lim((t - C0 + .3) / .3);
  cartas.forEach((c, i) => {
    const f = lim((t - TT - (i == R ? .25 : 0)) / .6), a = f >= .5 ? 1 : 0, ok = i == R, r = lim((t - TT - .95) / .3);
    if (a != caras[i]) { caras[i] = a; c.innerHTML = a ? SY[ok ? 0 : otras[i > R ? i - 1 : i]][1] : reverso; }
    const [lugar, alto] = puesto(inicio[i], t), dx = (lugar - i) * 325, late = t < TT && t > 3 * PULSO ? .045 * Math.max(0, 1 - ((t / PULSO) % 1) * 3) : 0;
    const m = 'translate(' + dx + 'px,' + (alto * 70 + (t < TT ? Math.sin(t * Math.PI + i * 1.3) * 7 : 0)) + 'px) rotate(' + alto * 7 + 'deg)';
    c.style.zIndex = alto > 0 ? 2 : '';
    const z = 1 + late + (ok ? .1 * suave(r) : 0); c.style.transform = m + ' scale(' + giro(f) * z + ',' + z + ')';
    c.style.opacity = sale * (ok ? 1 : 1 - .6 * r); nums[i].style.opacity = c.style.opacity * lim((t - 2.2) / .25); nums[i].style.zIndex = 3;
    c.style.boxShadow = ok && r ? '0 0 0 ' + (5 + 8 * r) + 'px #ff8a66,0 0 60px #ff8a6699' : '';
  });
  const q = (TT - t) / PULSO, on = q > 0 && q <= 3, k = 1 - (q % 1);
  seg.textContent = on ? Math.ceil(q) : ''; seg.style.opacity = on ? Math.min(1, k * 6, (1 - k) * 4) : 0;
  clips.forEach(([c, q], i) => {
    const a = t - C0 - i * CADA, entra = suave(a / .42), sale = rampa3((a - CADA) / .34);
    c.style.visibility = a > -.02 && sale < 1 ? '' : 'hidden'; if (a <= -.02 || sale >= 1) return;
    q.drawImage(document.getElementById('c' + i + '_' + Math.min(CUADROS - 1, Math.max(0, Math.round(a * 30)))), 0, 0, 900, 810);
    c.style.transform = 'perspective(1800px) translateX(' + ((1 - entra) * 1060 - sale * 1060) + 'px) rotateY(' + ((1 - entra) * -38 + sale * 38) + 'deg) scale(' + (1 + .02 * lim(a / CADA)) + ')';
  });
  const s = suave((t - FIN) / 1.3); luna.style.opacity = lim((t - FIN) / .5); luna.style.transform = 'translateY(' + ((1 - s) * 420 + 6 * Math.sin((t - FIN) * 1.5)) + 'px)';
  const b = suave((t - FIN - 1.4) / .5); canal.style.opacity = b; canal.style.transform = 'scale(' + (.85 + .15 * b + .015 * Math.sin((t - FIN) * 4) * b) + ')';
};`;
const pagina = (
  dir,
) => `<!DOCTYPE html><meta charset="utf-8"><style>${estilos(pathToFileURL(RAIZ).href)}${css}</style><body><div class="cuadros">${CLIPS.map((_, i) => Array.from({ length: CUADROS }, (_, n) => `<img id="c${i}_${n}" src="${pathToFileURL(path.join(dir, `c${i}_${n}.jpg`)).href}">`).join('')).join('')}</div><script>{${dibujos}
{const T=${T},FIN=${FIN},R=${R},MARCA='@refugioarcano';${comun}${js}
document.querySelectorAll('.marca').forEach(e => document.body.append(e));}}</script>`;

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'canal-')),
    VISTA = { width: 1080, height: 1920 };
  const nav = await chromium.launch();
  try {
    const html = path.join(tmp, 'v.html');
    CLIPS.forEach((c, i) => {
      const v = c.velocidad || 1;
      execFileSync('ffmpeg', [
        ...`-loglevel error -ss ${c.desde} -t ${((CUADROS / FPS) * v + 0.2).toFixed(2)} -i`.split(' '),
        c.video,
        '-vf',
        `crop=${c.recorte || '1200:1080:360:0'},setpts=(PTS-STARTPTS)/${v},fps=${FPS},scale=900:810:in_color_matrix=bt709`,
        ...`-frames:v ${CUADROS} -q:v 2 -start_number 0`.split(' '),
        path.join(tmp, `c${i}_%d.jpg`),
      ]);
      if (!fs.existsSync(path.join(tmp, `c${i}_${CUADROS - 1}.jpg`)))
        throw new Error('Fragmento demasiado corto: ' + c.texto);
    });
    fs.writeFileSync(html, pagina(tmp));
    if (FOTOS) {
      fs.mkdirSync(FOTOS, { recursive: true });
      const p = await nav.newPage({ viewport: VISTA });
      p.on('pageerror', (x) => console.error(x.message));
      await p.goto(pathToFileURL(html).href);
      let n = 0;
      for (const t of [
        0,
        0.5,
        1.1,
        1.9,
        3.4,
        T + 0.6,
        T + 1.6,
        CANAL_EN + 0.1,
        CANAL_EN + 1,
        CANAL_EN + CADA + 0.12,
        CANAL_EN + CADA * 1.6,
        CANAL_EN + CADA * 2.6,
        CANAL_EN + CADA * 3.6,
        CANAL_EN + CADA * 4.6,
        FIN + 0.5,
        DURA - 1,
      ]) {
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
        rondas: [{ T, notas: [], cuenta: 3, paso: PULSO }],
      }),
    );
    const wav = path.join(tmp, 'v.wav'),
      destino = path.join(SALIDA, 'promo-canal.mp4');
    execFileSync('python3', [path.join(__dirname, 'musica_humo.py'), path.join(tmp, 'e.json'), wav], {
      stdio: 'inherit',
    });
    execFileSync(
      'ffmpeg',
      [
        ...`-y -loglevel error -framerate ${FPS} -i ${tmp}/%04d.jpg -i ${wav}`.split(' '),
        ...CODEC,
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
