// Corto vertical para promocionar humo_colores.js: una ronda completa, un adelanto de la parte 2 y la invitación. Sin voz.
// Uso: node videos/humo_colores_promo.js [--resultado 2] [--marca "@refugioarcano"] [--fotos carpeta]
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const { randomInt } = require('crypto');
const fs = require('fs'),
  os = require('os'),
  path = require('path');
const { pathToFileURL } = require('url');
const { comun, estilos } = require('./escenas');
const { css: cssEscena, escena } = require('./humo_escena');
const { cssLogo, emblemaSvg, logoHorizontal } = require('./logo');
const { pintar } = require('./paletas');
const { FPS, RAIZ, SALIDA, CODEC, dibujos, capturar } = require('./captura');

const args = process.argv.slice(2),
  valor = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] || '' : '');
const MARCA = valor('--marca') || '@refugioarcano',
  FOTOS = valor('--fotos');
const OPC = ['Rosa', 'Azul', 'Amarillo', 'Verde']; // una combinación que no sale en el video largo
const R = valor('--resultado') ? Number(valor('--resultado')) - 1 : randomInt(OPC.length);
if (!OPC[R]) throw new Error('--resultado debe ir de 1 a ' + OPC.length);
const T = 7.4,
  DUDA = 11,
  FIN = 16.3,
  DURA = 23;

const css = `${cssEscena}${cssLogo}
.logo-h{left:256px;top:1318px;width:567px;height:135px}
.marca svg{width:58px!important;height:58px!important}
.op{position:absolute;top:1345px;width:206px;height:196px;border-radius:26px;background:#1c0f14e6;border:2px solid #d9a4704d;text-align:center;font:700 36px/1 Qu;padding-top:16px}
.op i{display:block;width:112px;height:112px;margin:0 auto 14px;border-radius:50%}
.seg{position:absolute;left:425px;top:660px;width:230px;height:230px;text-align:center;font:600 150px/214px Fr;color:#3a1210;text-shadow:0 0 26px #ffe9c4,0 0 60px #ffe9c4}
.pie{top:1572px;color:#f0d9bd;font-size:42px;text-shadow:0 2px 10px #000}
.linea{position:absolute;left:90px;width:900px;text-align:center;text-shadow:0 3px 12px #000}
.boton{position:absolute;left:170px;width:740px;top:1468px;height:112px;border-radius:56px;background:#ff8a42;color:#1c0a10;font:700 48px/108px Qu;text-align:center}`;

const js = `
const BOLAS = [[540, 790, 245]], MESA = 1210, OPC = ${JSON.stringify(OPC)}, T0 = ${T}, DUDA = ${DUDA};
${escena}
const COLOR = { Violeta: '#9a62ff', Azul: '#3a80ff', Verde: '#3cc46c', Rojo: '#ee3b34', Rosa: '#ff66b3', Turquesa: '#2ccfcf', Naranja: '#ff8420', Amarillo: '#ffd21f' };
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
mascara([]); gl.uniform3f(u('donde'), 0, 0, 0); gl.uniform3f(u('claro'), 0, 0, 0); gl.uniform1f(u('pista'), 0);
const ops = OPC.map((o, i) => crear('op', '<i style="background:radial-gradient(circle at 35% 30%,#fffb,' + COLOR[o] + ' 50%)"></i>' + o, 'left:' + (95 + i * 228) + 'px'));
const seg = crear('seg');
const partes = [titulo('¿De qué color<br>será el humo?', 0, T0), titulo('Era ' + OPC[R].toLowerCase(), T0 + 1.1, DUDA - .3), titulo('Esa era la fácil', DUDA, FIN - .3), titulo('12 rondas.<br>¿Cuántas acertarás?', FIN, 999),
  pie([['Elige antes de que cambie', 1.2, T0 - .3], ['¿Acertaste?', T0 + 1.5, DUDA - .4]])];
const linea = (h, a, b, y, f) => { const d = crear('linea', h, 'top:' + y + 'px;font:' + f); return t => { const k = suave((t - a) / .5); d.style.opacity = visible(t, a, b); d.style.transform = 'translateY(' + (1 - k) * 30 + 'px)'; }; };
partes.push(linea('Después, el humo<br>intentará confundirte', DUDA + .5, FIN - .3, 1370, '600 58px/1.3 Qu'));
const logo = crear('logo-h', ${JSON.stringify(logoHorizontal(135, '#1c0f16'))});
const boton = crear('boton', 'Video completo en YouTube');
const FALSOS = ['Rojo', 'Turquesa', 'Violeta', 'Naranja', 'Verde'], CICLO = ['Violeta', 'Azul', 'Turquesa', 'Verde', 'Amarillo', 'Naranja', 'Rojo', 'Rosa'];
window.at = t => {
  partes.forEach(p => p(t));
  let avance = 0, color = '#ffffff';
  if (t < DUDA) { color = COLOR[OPC[R]]; avance = rampa((t - T0) / 1.5) * (1 - rampa((t - DUDA + .9) / .9)); }
  else if (t < FIN) { const p = (FIN - DUDA - .5) / 5, k = Math.floor((t - DUDA - .3) / p), f = (t - DUDA - .3) / p - k; if (k >= 0 && k < 5) { color = COLOR[FALSOS[k]]; avance = .6 * Math.sin(Math.PI * f) ** 1.2; } }
  else { const k = (t - FIN) / .85, n = Math.floor(k), e = rampa(k - n), x = hex(COLOR[CICLO[n % 8]]), y = hex(COLOR[CICLO[(n + 1) % 8]]);
    color = '#' + x.map((v, j) => Math.round(255 * (v + (y[j] - v) * e)).toString(16).padStart(2, '0')).join(''); avance = rampa((t - FIN) / 1.2); }
  gl.uniform3fv(u('tinte'), hex(color)); gl.uniform1f(u('avance'), avance);
  pintaHumo(t);
  const q = T0 - t, activo = q > 0 && q <= 5, k = 1 - (q % 1);
  seg.textContent = activo ? Math.ceil(q) : ''; seg.style.opacity = activo ? Math.min(1, k * 6, (1 - k) * 4) : 0; seg.style.transform = 'scale(' + (1.12 - .12 * suave(k / .3)) + ')';
  ops.forEach((e, i) => { const x = suave((t - .5 - i * .18) / .45), s = lim((t - T0 - 1.2) / .4), ok = i == R;
    e.style.opacity = x * (1 - lim((t - DUDA + .4) / .3)) * (ok ? 1 : 1 - .62 * s); e.style.visibility = t < DUDA ? '' : 'hidden';
    e.style.transform = 'translateY(' + (1 - x) * 50 + 'px) scale(' + (ok ? 1 + .07 * s : 1) + ')'; e.style.boxShadow = ok && s ? '0 0 0 ' + 6 * s + 'px #ffc274,0 0 50px rgba(255,170,90,' + .6 * s + ')' : 'none'; });
  const lg = suave((t - FIN - .5) / .7); logo.style.opacity = lg; logo.style.transform = 'translateY(' + (1 - lg) * 26 + 'px)';
  const b = suave((t - FIN - 1.1) / .5); boton.style.opacity = b; boton.style.transform = 'scale(' + (.85 + .15 * b + .02 * Math.sin((t - FIN) * 4) * b) + ')';
};`;
const pagina = `<!DOCTYPE html><meta charset="utf-8"><style>${estilos(pathToFileURL(RAIZ).href)}${css}</style><body><script>{${dibujos}
{const T=0,FIN=${FIN},R=${R},MARCA=${JSON.stringify(MARCA).replace(/</g, '\\u003c')};${comun}${js}
document.querySelectorAll('.marca').forEach(e => { e.querySelector('svg').outerHTML = ${JSON.stringify(emblemaSvg(58, '#1c0f16'))}; document.body.append(e); });}}</script>`;

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'humo-')),
    VISTA = { width: 1080, height: 1920 };
  const nav = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const html = path.join(tmp, 'v.html');
    fs.writeFileSync(html, pintar(pagina, valor('--paleta') || 'grafito'));
    if (FOTOS) {
      fs.mkdirSync(FOTOS, { recursive: true });
      const p = await nav.newPage({ viewport: VISTA });
      p.on('pageerror', (x) => console.error(x.message));
      await p.goto(pathToFileURL(html).href);
      let n = 0;
      for (const t of [0.05, 4.8, 9.5, 12, 15, 21]) {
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
        fin: FIN,
        rondas: [{ T, notas: [0.5, 0.68, 0.86, 1.04] }],
      }),
    );
    const wav = path.join(tmp, 'v.wav'),
      destino = path.join(SALIDA, 'humo-colores-promo.mp4');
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
    console.log('Listo:', destino, DURA + ' s', 'respuesta', OPC[R]);
  } finally {
    await nav.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((x) => {
  console.error(x.message);
  process.exitCode = 1;
});
