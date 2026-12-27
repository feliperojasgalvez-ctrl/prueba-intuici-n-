// Segundo banner del canal (2560 × 1440): la Luna, la noche y seis arcanos. El texto va en la zona segura de 1546 × 423.
// Uso: node videos/banner_luna.js salida.png
const { chromium } = require('playwright');
const fs = require('fs'),
  os = require('os'),
  path = require('path');
const { pathToFileURL } = require('url');
const { estilos } = require('./escenas');
const { RAIZ, dibujos } = require('./captura');

const salida = process.argv[2] || 'banner-luna.png';
const pagina = `<!DOCTYPE html><meta charset="utf-8"><style>${estilos(pathToFileURL(RAIZ).href)}
body{width:2560px;height:1440px;overflow:hidden;background:#0b0f2c}
canvas{position:absolute;left:0;top:0}
.c{position:absolute;border-radius:16px;overflow:hidden;box-shadow:0 0 0 4px #e9c58f,0 18px 50px #05061acc,0 0 70px #b795e655}
.c svg{display:block;width:100%;height:100%}
h1,p{position:absolute;margin:0;white-space:nowrap;left:50%;transform:translateX(-50%)}
h1{top:592px;font:600 138px/1.1 Fr;color:#ffd98c;text-shadow:0 4px 16px #0a0726,0 0 50px #0a0726}
p{top:768px;font:600 50px/1.2 Qu;color:#fff;text-shadow:0 3px 12px #0a0726,0 0 30px #0a0726}
</style><body><canvas width="2560" height="1440"></canvas><script>{${dibujos}
const x = document.querySelector('canvas').getContext('2d'), W = 2560, AGUA = 1090, LX = 1280, LY = 705, LR = 470;
let semilla = 41; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const radial = (a, b, r0, r1, ...c) => { const g = x.createRadialGradient(a, b, r0, a, b, r1); c.forEach((v, i) => g.addColorStop(i / (c.length - 1), v)); return g; };
const lineal = (y0, y1, ...c) => { const g = x.createLinearGradient(0, y0, 0, y1); c.forEach((v, i) => g.addColorStop(i / (c.length - 1), v)); return g; };
x.fillStyle = lineal(0, AGUA, '#0b0f2c', '#1d1650', '#43277c'); x.fillRect(0, 0, W, 1440);
for (let i = 0; i < 26; i++) { const a = azar() * W, b = azar() * 1000, r = 180 + azar() * 340; x.fillStyle = radial(a, b, 0, r, i % 2 ? 'rgba(122,74,190,.16)' : 'rgba(58,84,190,.16)', 'rgba(60,40,120,0)'); x.fillRect(a - r, b - r, 2 * r, 2 * r); }
for (let i = 0; i < 620; i++) { const a = azar() * W, b = azar() * AGUA, r = .8 + azar() ** 3 * 3.2; x.fillStyle = 'rgba(255,246,226,' + (.25 + azar() * .7) + ')'; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
x.fillStyle = radial(LX, LY, LR * .9, LR * 1.9, 'rgba(214,180,255,.6)', 'rgba(150,110,230,.2)', 'rgba(90,60,170,0)'); x.fillRect(0, 0, W, AGUA);
// Luna violeta con manchas y borde claro: el dorado del nombre se lee bien encima.
x.save(); x.beginPath(); x.arc(LX, LY, LR, 0, 7); x.fillStyle = radial(LX, LY, 0, LR, '#37206f', '#4a2d8b', '#8a66c9'); x.fill(); x.clip();
for (let i = 0; i < 34; i++) { const g = azar() * 6.3, d = Math.sqrt(azar()) * LR, r = 18 + azar() * 74, a = LX + d * Math.cos(g), b = LY + d * Math.sin(g); x.fillStyle = radial(a, b, 0, r, 'rgba(30,14,78,.34)', 'rgba(30,14,78,.24)', 'rgba(30,14,78,0)'); x.fillRect(a - r, b - r, 2 * r, 2 * r); }
x.restore(); x.strokeStyle = '#f3dcff'; x.lineWidth = 5; x.shadowColor = '#e2c4ff'; x.shadowBlur = 40; x.beginPath(); x.arc(LX, LY, LR, 0, 7); x.stroke(); x.shadowBlur = 0;
// Montañas y agua: solo se ven en el televisor.
[['#2b1a5c', 1000, 90, .0031], ['#1a1142', 1045, 60, .0052]].forEach(([c, y, h, f], n) => { x.beginPath(); x.moveTo(0, AGUA); for (let a = 0; a <= W; a += 8) x.lineTo(a, y - h * (.5 * Math.sin(a * f + n * 2) + .32 * Math.sin(a * f * 2.7 + 1) + .14 * Math.sin(a * f * 6.1))); x.lineTo(W, AGUA); x.fillStyle = c; x.fill(); });
x.fillStyle = lineal(AGUA, 1440, '#2a1a62', '#120e38', '#080a20'); x.fillRect(0, AGUA, W, 350);
for (let i = 0; i < 230; i++) { const k = azar(), y = AGUA + 6 + k * 330, w = (40 + azar() * 170) * (1 + k), a = LX + (azar() - .5) * (560 + 500 * k) - w / 2; x.fillStyle = 'rgba(226,196,255,' + (.34 * (1 - k * .75) * azar()) + ')'; x.beginPath(); x.ellipse(a + w / 2, y, w / 2, 1.5 + 2.5 * k, 0, 0, 7); x.fill(); }
// Cartas: las dos interiores se ven también en el teléfono.
[[17, 655, 720, 208, -7], [18, 400, 735, 208, -12], [2, 145, 765, 208, -17], [19, 1905, 720, 208, 7], [10, 2160, 735, 208, 12], [3, 2415, 765, 208, 17]].forEach(([n, a, b, w, g]) => {
  const d = document.createElement('div'); d.className = 'c'; d.innerHTML = sv(AR[n][2]); d.style.cssText = 'width:' + w + 'px;height:' + w * 1.4 + 'px;left:' + (a - w / 2) + 'px;top:' + (b - w * .7) + 'px;transform:rotate(' + g + 'deg)'; document.body.append(d); });
document.body.insertAdjacentHTML('beforeend', '<h1>Refugio Arcano</h1><p>Intuición · Tarot · Calma</p>');
}</script>`;

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'banner-'));
  const nav = await chromium.launch();
  try {
    const f = path.join(tmp, 'b.html'),
      p = await nav.newPage({ viewport: { width: 2560, height: 1440 } });
    p.on('pageerror', (e) => console.error(e.message));
    fs.writeFileSync(f, pagina);
    await p.goto(pathToFileURL(f).href);
    await p.evaluate(() => Promise.all([...document.fonts].map((x) => x.load())));
    const cajas = await p.$$eval('h1,p', (l) =>
      l.map((e) => {
        const r = e.getBoundingClientRect();
        return [r.left, r.top, r.right, r.bottom].map(Math.round);
      }),
    );
    if (cajas.length < 2 || cajas.some(([a, b, c, d]) => a < 507 || b < 509 || c > 2053 || d > 931))
      throw new Error('El texto se sale de la zona segura: ' + JSON.stringify(cajas));
    await p.screenshot({ path: salida });
    console.log('Listo:', salida, JSON.stringify(cajas));
  } finally {
    await nav.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((x) => {
  console.error(x.message);
  process.exitCode = 1;
});
