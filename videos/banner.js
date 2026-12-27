// Banner del canal de YouTube (2560 × 1440). Lo importante va en la zona segura central de 1546 × 423.
// Uso: node videos/banner.js salida.png
const { chromium } = require('playwright');
const fs = require('fs'),
  os = require('os'),
  path = require('path');
const { pathToFileURL } = require('url');
const { comun, estilos } = require('./escenas');
const { css: cssEscena, escena } = require('./humo_escena');
const { RAIZ, dibujos } = require('./captura');

const salida = process.argv[2] || 'banner.png';
const VISTA = { width: 2560, height: 1440 };
// Cada bola se dibuja aparte, con su color, y se queda con su franja del banner. Las laterales solo se ven en ordenador y TV.
const PARTES = [
  { x: 215, color: '#3a80ff', de: 0, a: 500, t: 21 },
  { x: 790, color: '#9a62ff', de: 500, a: 2080, t: 33 },
  { x: 2345, color: '#ff66b3', de: 2080, a: 2560, t: 47 },
];
const pagina = ({
  x,
  color,
  t,
}) => `<!DOCTYPE html><meta charset="utf-8"><style>${estilos(pathToFileURL(RAIZ).href)}${cssEscena}
body{width:2560px;height:1440px}
#tapiz{width:2560px;height:1440px;filter:brightness(1.35)}
#luz{position:absolute;inset:0;mix-blend-mode:screen;background:${PARTES.map((p) => `radial-gradient(circle at ${p.x}px 930px,#8a4c3a77,#8a4c3a00 760px)`).join(',')}}
#humo{left:${x - 540}px;width:1080px;height:1440px}
#hierro{left:${x - 540}px;width:1080px;height:1920px}
.marca{display:none}
</style><body><script>{${dibujos}
{const T=0,FIN=999,MARCA='';${comun}
const CUADRO = { AN: 2560, AL: 1440, CX: 1280, CY: 700, W: 1080, H: 1440 };
const BOLAS = [[540, 722, 168]], MESA = 1010;
${escena}
const luz = document.createElement('div'); luz.id = 'luz'; document.getElementById('tapiz').after(luz);
mascara([]); gl.uniform3f(u('donde'), 0, 0, 0); gl.uniform3f(u('claro'), 0, 0, 0); gl.uniform1f(u('pista'), 0);
gl.uniform3fv(u('tinte'), [1, 3, 5].map(i => parseInt('${color}'.slice(i, i + 2), 16) / 255)); gl.uniform1f(u('avance'), 1);
window.at = () => pintaHumo(${t});}}</script>`;
const montaje = (dir) => `<!DOCTYPE html><meta charset="utf-8"><style>${estilos(pathToFileURL(RAIZ).href)}
body{width:2560px;height:1440px;overflow:hidden;background:#0d0709}
.franja{position:absolute;top:0;height:1440px}
h1,p{position:absolute;left:1030px;margin:0;white-space:nowrap}
h1{top:590px;font:600 144px/1.1 Fr;color:#ffd37a;text-shadow:0 4px 14px #000c,0 0 60px #000}
p{top:775px;font:600 56px/1.2 Qu;color:#fff;text-shadow:0 3px 10px #000,0 0 40px #000}
</style><body>${PARTES.map(
  ({ de, a }, i) =>
    `<div class="franja" style="left:${de}px;width:${a - de}px;background:url(${pathToFileURL(path.join(dir, i + '.png')).href}) -${de}px 0"></div>`,
).join('')}<h1>Refugio Arcano</h1><p>Pon a prueba tu intuición</p>`;

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'banner-'));
  const nav = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const foto = async (html, destino) => {
      const f = destino + '.html',
        p = await nav.newPage({ viewport: VISTA });
      p.on('pageerror', (e) => console.error(e.message));
      fs.writeFileSync(f, html);
      await p.goto(pathToFileURL(f).href);
      await p.evaluate(async () => {
        window.at?.();
        await Promise.all([...document.fonts].map((x) => x.load()));
      });
      await p.screenshot({ path: destino });
      const cajas = await p.$$eval('h1,p', (l) =>
        l.map((e) => {
          const r = e.getBoundingClientRect();
          return [r.left, r.top, r.right, r.bottom].map(Math.round);
        }),
      );
      await p.close();
      return cajas;
    };
    for (const [i, x] of PARTES.entries()) await foto(pagina(x), path.join(tmp, i + '.png'));
    const cajas = await foto(montaje(tmp), path.join(tmp, 'final.png'));
    if (cajas.some(([a, b, c, d]) => a < 507 || b < 509 || c > 2053 || d > 931))
      throw new Error('El texto se sale de la zona segura: ' + JSON.stringify(cajas));
    fs.copyFileSync(path.join(tmp, 'final.png'), salida);
    console.log('Listo:', salida, JSON.stringify(cajas));
  } finally {
    await nav.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((x) => {
  console.error(x.message);
  process.exitCode = 1;
});
