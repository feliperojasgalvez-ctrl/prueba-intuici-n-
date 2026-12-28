// Video horizontal de 3 minutos «¿De qué color será el humo?»: 12 rondas en dos partes, con dos canciones y sin voz.
// Uso: node videos/humo_colores.js [--resultados 2,1,3,...] [--marca "@refugioarcano"] [--fotos carpeta]
// En la parte 2 el humo «duda»: asoman todos los colores, uno tras otro, sin que eso diga nada de la respuesta.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const { randomInt } = require('crypto');
const fs = require('fs'),
  os = require('os'),
  path = require('path');
const { pathToFileURL } = require('url');
const { comun, estilos } = require('./escenas');
const { css: cssEscena, escena } = require('./humo_escena');
const { cssLogo, emblemaSvg, logoCompleto } = require('./logo');
const { pintar } = require('./paletas');
const { FPS, RAIZ, SALIDA, CODEC, dibujos, capturar } = require('./captura');

const args = process.argv.slice(2),
  valor = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] || '' : '');
const MARCA = valor('--marca') || '@refugioarcano',
  FOTOS = valor('--fotos');
// Colores de cada ronda; no se juntan los que se confunden (azul y turquesa, rojo y naranja...).
const RONDAS = [
  ['Violeta', 'Verde', 'Rojo'],
  ['Azul', 'Naranja', 'Rosa'],
  ['Turquesa', 'Rojo', 'Amarillo'],
  ['Verde', 'Violeta', 'Naranja'],
  ['Rosa', 'Turquesa', 'Amarillo'],
  ['Rojo', 'Azul', 'Verde'],
  ['Naranja', 'Violeta', 'Azul', 'Verde'],
  ['Amarillo', 'Rojo', 'Turquesa', 'Violeta'],
  ['Azul', 'Rosa', 'Verde', 'Naranja'],
  ['Turquesa', 'Violeta', 'Rojo', 'Amarillo'],
  ['Rosa', 'Verde', 'Azul', 'Naranja', 'Violeta'],
  ['Rojo', 'Azul', 'Amarillo', 'Verde', 'Violeta'],
];
// Sorteo: se repite si sale el mismo color o el mismo puesto en dos rondas seguidas, o un color más de dos veces.
function sorteo() {
  for (;;) {
    const r = RONDAS.map((o) => randomInt(o.length)),
      c = r.map((x, i) => RONDAS[i][x]);
    if (r.some((x, i) => i && (x === r[i - 1] || c[i] === c[i - 1]))) continue;
    if (c.every((x) => c.filter((y) => y === x).length < 3)) return r;
  }
}
const res = valor('--resultados')
  ? valor('--resultados')
      .split(',')
      .map((x) => x - 1)
  : sorteo();
if (res.length !== RONDAS.length || res.some((r, i) => !RONDAS[i][r]))
  throw new Error('--resultados necesita 12 números, uno por ronda');

// Tiempos en segundos: presentación, 6 rondas de 12 s, cambio de canción, 6 rondas de 13 s y tabla final.
const PARTE1 = 8,
  PAUSA = PARTE1 + 6 * 12,
  PARTE2 = PAUSA + 5,
  FIN = PARTE2 + 6 * 13,
  CIERRE = FIN + 11,
  DURA = 180;
const tiempos = RONDAS.map((_, i) =>
  i < 6
    ? { a: PARTE1 + i * 12, largo: 12, revela: 7.8 }
    : { a: PARTE2 + (i - 6) * 13, largo: 13, revela: 8.6 },
);

const css = `${cssEscena}${cssLogo}
.logo-c{left:1085px;top:128px;width:740px;height:716px}
.suscribe{position:absolute;left:1060px;width:790px;top:880px;text-align:center;font:600 46px/1.3 Qu;text-shadow:0 2px 10px #000}
.marca svg{width:58px!important;height:58px!important}
body{width:1920px;height:1080px}
#tapiz{width:1920px;height:1080px}
#humo{left:60px;width:1080px;height:1080px}
#hierro{left:60px;width:1080px;height:1920px}
.marca{left:1060px;width:760px;top:64px;opacity:.85;justify-content:flex-start}
.titulo{left:1060px;width:780px;top:150px;height:210px;font-size:84px;justify-content:flex-start;text-align:left;text-shadow:0 3px 10px #000c,0 0 50px #000}
.ronda{position:absolute;left:1060px;top:128px;font:700 34px/1 Qu;color:#ffd08c;text-shadow:0 2px 8px #000}
.op{position:absolute;height:112px;width:370px;border-radius:56px;background:#1c0f14e6;border:2px solid #d9a4705c;font:700 44px/108px Qu;padding-left:116px;white-space:nowrap}
.op i{position:absolute;left:18px;top:16px;width:76px;height:76px;border-radius:50%}
.nota{position:absolute;left:1060px;width:760px;top:908px;font:600 36px/1.3 Qu;color:#f0d9bd;text-shadow:0 2px 10px #000}
.puntos{position:absolute;left:1060px;top:1000px;display:flex;gap:18px}
.puntos i{width:34px;height:34px;border-radius:50%;border:3px solid #d9a4708c}
.seg{position:absolute;left:485px;top:385px;width:230px;height:230px;text-align:center;font:600 150px/214px Fr;color:#3a1210;text-shadow:0 0 26px #ffe9c4,0 0 60px #ffe9c4}
.texto{left:1060px;width:760px;top:400px;text-align:left;font:600 48px/1.42 Qu;text-shadow:0 2px 12px #000;text-wrap:balance}
.fila{position:absolute;left:1060px;width:780px;height:112px;border-radius:30px;background:#1c0f14e6;border:2px solid #d9a4705c}
.fila b{position:absolute;left:32px;width:160px;font:600 62px/106px Fr;color:#ffd08c}
.fila span{position:absolute;left:232px;font:600 40px/108px Qu;white-space:nowrap}`;

const js = `
const CUADRO = { AN: 1920, AL: 1080, CX: 600, CY: 500, W: 720, H: 720 };
const BOLAS = [[540, 500, 215]], MESA = 870, RONDAS = ${JSON.stringify(RONDAS)}, RES = ${JSON.stringify(res)}, TI = ${JSON.stringify(tiempos)};
const PAUSA = ${PAUSA}, PARTE1 = ${PARTE1}, PARTE2 = ${PARTE2}, CIERRE = ${CIERRE};

${escena}
const COLOR = { Violeta: '#9a62ff', Azul: '#3a80ff', Verde: '#3cc46c', Rojo: '#ee3b34', Rosa: '#ff66b3', Turquesa: '#2ccfcf', Naranja: '#ff8420', Amarillo: '#ffd21f' };
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
mascara([]); gl.uniform3f(u('donde'), 0, 0, 0); gl.uniform3f(u('claro'), 0, 0, 0); gl.uniform1f(u('pista'), 0);
const bola = c => 'background:radial-gradient(circle at 35% 30%,#fffb,' + COLOR[c] + ' 50%)';
const ops = RONDAS.map(o => o.map((n, j) => crear('op', '<i style="' + bola(n) + '"></i>' + n, 'left:' + (1060 + (j % 2) * 395) + 'px;top:' + ((o.length > 4 ? 405 : 430) + Math.floor(j / 2) * 140) + 'px')));
const seg = crear('seg'), ronda = crear('ronda'), nota = crear('nota');
const puntos = crear('puntos', RONDAS.map(() => '<i></i>').join('')), pts = [...puntos.children];
const era = n => 'Era ' + n.toLowerCase();
const partes = [titulo('¿De qué color será el humo?', 0, PARTE1 - .4), titulo('Parte 2:<br>el humo duda', PAUSA + .1, PARTE2 - .3), titulo('¿Cuántas acertaste?', FIN + .1, CIERRE - .3),
  ...TI.flatMap((r, i) => [titulo('¿Qué color sientes?', r.a + .1, r.a + r.revela), titulo(era(RONDAS[i][RES[i]]), r.a + r.revela + 1.1, r.a + r.largo - .35)])];
const texto = (h, a, b, y = 400) => { const d = crear('texto', h, 'top:' + y + 'px'); return t => { const k = suave((t - a) / .6); d.style.opacity = visible(t, a, b); d.style.transform = 'translateY(' + (1 - k) * 26 + 'px)'; }; };
partes.push(texto('12 rondas y 5 segundos para elegir.', 1.2, PARTE1 - .4), texto('Quédate con el primer color que sientas.', 2.6, PARTE1 - .4, 540), texto('Cuenta tus aciertos.', 4.2, PARTE1 - .4, 690),
  texto('Ahora verás destellos de todos los colores.', PAUSA + .5, PARTE2 - .3), texto('No te dejes llevar: no son pistas.', PAUSA + 1.7, PARTE2 - .3, 560));
const filas = [['0 a 1', 'El humo te confundió'], ['2 a 5', 'Lo más habitual al azar'], ['6', '¡Qué buena racha!'], ['7 o más', 'Muy poco frecuente']].map(([a, b], i) => crear('fila', '<b>' + a + '</b><span>' + b + '</span>', 'top:' + (385 + i * 128) + 'px'));
const logo = crear('logo-c', ${JSON.stringify(logoCompleto(740, '#1c0f16'))}), suscribe = crear('suscribe', 'Suscríbete para más retos');
filas.forEach(f => { f.firstChild.style.fontSize = '46px'; });
window.at = t => {
  partes.forEach(p => p(t));
  const i = TI.findIndex(r => t >= r.a && t < r.a + r.largo), r = TI[i], a = r ? t - r.a : 0;
  let avance = 0, color = '#ffffff';
  if (r) {
    const o = RONDAS[i], q = r.revela - a;
    if (q > 0) {
      if (i > 5 && q <= 5) { // el humo duda: cada color asoma una vez y con la misma fuerza
        const paso = 4.7 / o.length, k = Math.min(o.length - 1, Math.floor((5 - q) / paso)), f = lim((5 - q - k * paso) / paso);
        color = COLOR[o[o.length == 4 ? [[2, 0, 3, 1], [1, 3, 0, 2]][i % 2][k] : (k * 2 + i) % 5]];
        avance = .56 * Math.sin(Math.PI * f) ** 1.3;
        if (k * paso + paso < 5 - q) avance = 0;
      }
    } else { color = COLOR[o[RES[i]]]; avance = rampa(-q / 1.5) * (1 - rampa((a - r.largo + 1) / 1)); }
  } else if (t >= FIN) { // al final, el humo pasa despacio por todos los colores
    const l = Object.values(COLOR), k = (t - FIN) / 2, n = Math.floor(k), f = k - n;
    const x = hex(l[n % 8]), y = hex(l[(n + 1) % 8]), e = rampa(f);
    color = '#' + x.map((v, j) => Math.round(255 * (v + (y[j] - v) * e)).toString(16).padStart(2, '0')).join('');
    avance = rampa((t - FIN) / 1.6);
  }
  gl.uniform3fv(u('tinte'), hex(color)); gl.uniform1f(u('avance'), avance);
  pintaHumo(t);
  const q = r ? r.revela - a : 0, activo = q > 0 && q <= 5, k = 1 - (q % 1);
  seg.textContent = activo ? Math.ceil(q) : ''; seg.style.opacity = activo ? Math.min(1, k * 6, (1 - k) * 4) : 0; seg.style.transform = 'scale(' + (1.12 - .12 * suave(k / .3)) + ')';
  ronda.textContent = r ? 'Ronda ' + (i + 1) + ' de 12' : ''; ronda.style.opacity = r ? visible(a, .1, r.largo - .35) : 0;
  nota.textContent = r ? (q > 0 ? (i > 5 ? 'Los destellos no son pistas' : 'Elige antes de que cambie el humo') : '¿Acertaste? Suma un punto') : t >= FIN ? 'Al azar salen 3 o 4. ¿Cuántas llevas tú?' : '';
  nota.style.opacity = r ? (q > 0 ? visible(a, 1.2, r.revela - .3) : visible(a, r.revela + 1.5, r.largo - .35)) : t >= FIN ? visible(t, FIN + 3.4, CIERRE - .3) : 0;
  puntos.style.opacity = visible(t, PARTE1 - .2, CIERRE - .3);
  const lg = suave((t - CIERRE) / 1); logo.style.opacity = lg; logo.style.transform = 'scale(' + (.94 + .06 * lg) + ')'; suscribe.style.opacity = suave((t - CIERRE - .9) / .6);
  document.querySelectorAll('.marca').forEach(e => { e.style.opacity = .85 * (1 - lg); });
  pts.forEach((p, j) => { const x = lim((t - TI[j].a - TI[j].revela - 1.3) / .4); p.style.background = x > 0 ? COLOR[RONDAS[j][RES[j]]] : ''; p.style.transform = 'scale(' + (1 + .35 * Math.sin(Math.PI * x)) + ')'; p.style.borderColor = j == i ? '#ffe9c4' : ''; });
  ops.forEach((f, n) => f.forEach((e, j) => {
    const b = t - TI[n].a, on = b > 0 && b < TI[n].largo; e.style.visibility = on ? '' : 'hidden'; if (!on) return;
    const x = suave((b - .4 - j * .18) / .5), s = lim((b - TI[n].revela - 1.2) / .4), ok = j == RES[n];
    e.style.opacity = x * (1 - lim((b - TI[n].largo + .45) / .3)) * (ok ? 1 : 1 - .65 * s);
    e.style.transform = 'translateX(' + (1 - x) * 60 + 'px) scale(' + (ok ? 1 + .05 * s : 1) + ')';
    e.style.boxShadow = ok && s ? '0 0 0 ' + 6 * s + 'px #ffc274,0 0 44px rgba(255,170,90,' + .55 * s + ')' : 'none';
  }));
  filas.forEach((f, j) => { const x = suave((t - FIN - 1 - j * .5) / .5); f.style.opacity = x * (1 - lim((t - CIERRE + .3) / .3)); f.style.transform = 'translateX(' + (1 - x) * 60 + 'px)'; });
};`;
const pagina = `<!DOCTYPE html><meta charset="utf-8"><style>${estilos(pathToFileURL(RAIZ).href)}${css}</style><body><script>{${dibujos}
{const T=0,FIN=${FIN},MARCA=${JSON.stringify(MARCA).replace(/</g, '\\u003c')};${comun}${js}
document.querySelectorAll('.marca').forEach(e => { e.querySelector('svg').outerHTML = ${JSON.stringify(emblemaSvg(58, '#1c0f16'))}; document.body.append(e); });}}</script>`;

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'humo-')),
    VISTA = { width: 1920, height: 1080 };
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
      for (const t of [6, 14, 19, 45, 57.5, 83, 91.5, 92.7, 97, 142.5, 148.5, 172, 175, 179]) {
        await p.evaluate(async (t) => {
          window.at(t);
          await Promise.all([...document.fonts].map((f) => f.load()));
        }, t);
        await p.screenshot({ path: path.join(FOTOS, String(n++).padStart(2, '0') + '.png') });
      }
      return;
    }
    fs.mkdirSync(SALIDA, { recursive: true });
    await capturar(nav, html, DURA * FPS, tmp, VISTA);
    const eventos = { dura: DURA, cambio: PAUSA, segunda: PARTE2, fin: FIN };
    eventos.rondas = tiempos.map((r, i) => ({
      T: r.a + r.revela,
      notas: RONDAS[i].map((_, j) => r.a + 0.4 + j * 0.18),
    }));
    fs.writeFileSync(path.join(tmp, 'e.json'), JSON.stringify(eventos));
    const wav = path.join(tmp, 'v.wav'),
      destino = path.join(SALIDA, 'humo-colores.mp4');
    execFileSync('python3', [path.join(__dirname, 'musica_humo.py'), path.join(tmp, 'e.json'), wav], {
      stdio: 'inherit',
    });
    execFileSync(
      'ffmpeg',
      [
        ...`-y -loglevel error -framerate ${FPS} -i ${tmp}/%04d.jpg -i ${wav}`.split(' '),
        ...CODEC,
        ...`-af loudnorm=I=-15:TP=-1.5:LRA=11 -c:a aac -b:a 192k -ar 48000 -movflags +faststart -t ${DURA}`.split(
          ' ',
        ),
        destino,
      ],
      { stdio: 'inherit' },
    );
    console.log('Listo:', destino, 'respuestas', res.map((x) => x + 1).join(','));
  } finally {
    await nav.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((x) => {
  console.error(x.message);
  process.exitCode = 1;
});
