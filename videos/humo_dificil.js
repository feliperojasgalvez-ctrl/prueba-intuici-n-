// Short «La bola de humo», nivel difícil: tres rondas en las que la figura apenas se insinúa entre el humo. Solo música.
// Uso: node videos/humo_dificil.js [--resultados 2,1,3] [--marca "@refugioarcano"] [--tiktok] [--fotos carpeta]
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const { randomInt } = require('crypto');
const fs = require('fs'),
  os = require('os'),
  path = require('path');
const { pathToFileURL } = require('url');
const { comun, estilos } = require('./escenas');
const { css: cssEscena, escena, tiktok, REDUCE } = require('./humo_escena');
const { FPS, RAIZ, SALIDA, CODEC, dibujos, capturar } = require('./captura');

const args = process.argv.slice(2),
  valor = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] || '' : '');
const TIKTOK = args.includes('--tiktok');
const MARCA = valor('--marca') || '@refugioarcano',
  FOTOS = valor('--fotos');
// Sorteo sin las series que se adivinan solas: las tres iguales, 1-2-3 y 3-2-1.
function sorteo() {
  for (;;) {
    const r = [0, 1, 2].map(() => randomInt(3));
    if (r[1] - r[0] !== r[2] - r[1]) return r;
  }
}
const res = valor('--resultados')
  ? valor('--resultados')
      .split(',')
      .map((x) => x - 1)
  : sorteo();
if (res.length !== 3 || res.some((r) => ![0, 1, 2].includes(r)))
  throw new Error('--resultados necesita tres números del 1 al 3, como 2,1,3');
// Segundos: presentación, tres rondas de 11,5 s que se aclaran a los 7,8 s, y cierre.
const INICIO = 3.6,
  RONDA = 11.5,
  ACLARA = 7.8,
  FIN = INICIO + 3 * RONDA,
  DURA = FIN + 5;

const css = `${cssEscena}
.op{position:absolute;top:1345px;height:204px;width:270px;border-radius:26px;background:#1c0f14e6;border:2px solid #d9a4704d;text-align:center;font:700 38px/1 Qu;padding-top:16px}
.op svg{display:block;width:118px;height:118px;margin:0 auto 14px}
.pie{top:1580px;color:#f0d9bd;font-size:44px;text-shadow:0 2px 10px #000}
.sub{position:absolute;left:90px;width:900px;top:1370px;text-align:center;font:600 54px/1.3 Qu;color:#f6e2c8;text-shadow:0 2px 12px #000}
#arco{position:absolute;left:260px;top:510px;width:560px;height:560px}`;

const js = `
const BOLAS = [[540, 790, 245]], MESA = ${TIKTOK ? 1210 * REDUCE : 1210}, RES = ${JSON.stringify(res)};
${escena}
const F = {
  Gota: ['Era la gota', [['M50 5Q82 50 78 68A28 27 0 0 1 22 68Q18 50 50 5Z', 1, 0], ['M35 66Q36 80 49 83', 0, 5]]],
  Llama: ['Era la llama', [['M52 4Q60 26 74 42Q90 62 74 82Q62 94 50 94Q36 94 26 82Q12 62 28 44Q34 52 38 54Q36 26 52 4Z', 1, 0], ['M50 56Q66 72 56 84Q50 88 44 84Q34 74 50 56Z', 0, 0]]],
  Hoja: ['Era la hoja', [['M50 3Q90 40 77 70Q68 86 50 88Q32 86 23 70Q10 40 50 3Z', 1, 0], ['M50 24V96', 1, 5], ['M50 22V86M50 48L66 34M50 48L34 34M50 68L70 52M50 68L30 52', 0, 3.6]]],
  Copa: ['Era la copa', [['M20 8H80Q80 50 54 56V82H70V92H30V82H46V56Q20 50 20 8Z', 1, 0]]],
  Campana: ['Era la campana', [['M50 6Q76 10 76 44Q76 64 88 76H12Q24 64 24 44Q24 10 50 6Z', 1, 0], ['M50 79a8 8 0 1 0 .1 0Z', 1, 0], ['M22 66H78', 0, 3.5]]],
  Reloj: ['Era el reloj', [['M20 8H80V18H73Q72 38 56 50Q72 62 73 82H80V92H20V82H27Q28 62 44 50Q28 38 27 18H20Z', 1, 0], ['M38 28H62Q58 38 50 43Q42 38 38 28Z', 0, 0]]],
  Ojo: ['Era el ojo', [['M4 52Q50 4 96 52Q50 98 4 52Z', 1, 0], ['M50 32A20 20 0 1 0 50.1 32Z', 0, 0], ['M50 43A9 9 0 1 0 50.1 43Z', 1, 0]]],
  Pez: ['Era el pez', [['M4 50Q34 12 68 43L96 22V78L68 57Q34 88 4 50Z', 1, 0], ['M26 39a5 5 0 1 0 .1 0Z', 0, 0], ['M44 36Q52 50 44 64', 0, 3.6]]],
  Luna: ['Era la Luna', [['M64 10A41 41 0 1 0 90 66A33 33 0 0 1 64 10Z', 1, 0]]],
};
const RONDAS = [['Gota', 'Llama', 'Hoja'], ['Copa', 'Campana', 'Reloj'], ['Ojo', 'Pez', 'Luna']];
const TENUE = [.5, .42, .36], POSE = [[-16, .92, .02, .02], [24, .88, -.06, .02], [-38, .86, .05, -.03]];
const INI = [0, 1, 2].map(i => ${INICIO} + i * ${RONDA}), AC = ${ACLARA}, LARGO = ${RONDA};
const icono = n => '<svg viewBox="0 0 100 100">' + F[n][1].map(([d, c, g]) => '<path d="' + d + '" ' + (g ? 'fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="' + g + '" stroke="' : 'fill="') + (c ? '#ffe9c4' : '#1c0f14') + '"/>').join('') + '</svg>';
const tex = RONDAS.map((o, i) => mascara(F[o[RES[i]]][1], POSE[i]));
gl.uniform3f(u('donde'), 0, 0, 1);
const arco = crear('', '<svg viewBox="0 0 560 560"><circle cx=280 cy=280 r=268 fill=none stroke="#ffc274" stroke-width=9 stroke-linecap=round transform="rotate(-90 280 280)"/></svg>'); arco.id = 'arco';
const aro = arco.querySelector('circle'), LA = 2 * Math.PI * 268;
const ops = RONDAS.map(o => o.map((n, i) => crear('op', icono(n) + n, 'left:' + (105 + i * 300) + 'px')));
const sub = crear('sub', 'Una figura se asoma<br>en cada ronda');
const partes = [titulo('La bola de humo<br>Nivel difícil', 0, INI[0] - .3),
  ...RONDAS.flatMap((o, i) => [titulo('¿Qué se asoma<br>entre el humo?', INI[i] + .1, INI[i] + AC), titulo(F[o[RES[i]]][0], INI[i] + AC + 1, INI[i] + LARGO - .35)]),
  titulo('¿Cuántas viste? Cuéntamelo', FIN + .1, 999),
  pie([...INI.flatMap((a, i) => [['Ronda ' + (i + 1) + ' de 3', a + .3, a + LARGO - .4]]), [${JSON.stringify(TIKTOK ? 'Sígueme para más retos' : 'Juego de intuición')}, FIN + .3, 999]])];
window.at = t => {
  partes.forEach(p => p(t));
  sub.style.opacity = visible(t, .5, INI[0] - .3);
  const i = Math.max(0, Math.min(2, Math.floor((t - INI[0]) / LARGO))), a = t - INI[i], ronda = t >= INI[0] && t < FIN;
  gl.bindTexture(gl.TEXTURE_2D, tex[i]);
  const cl = ronda ? rampa((a - AC) / 1.7) * (1 - rampa((a - LARGO + 1.1) / 1.1)) : 0;
  gl.uniform3f(u('claro'), cl, cl, cl);
  gl.uniform1f(u('pista'), ronda && a < AC + 1.7 ? TENUE[i] * rampa((a - 1.6) / 1.4) * (.72 + .28 * Math.sin(a * 1.9)) : 0);
  pintaHumo(t);
  const q = (AC - a) / 5; arco.style.opacity = ronda ? visible(a, AC - 5.3, AC) : 0; aro.setAttribute('stroke-dasharray', LA * lim(q) + ' ' + LA * 2);
  ops.forEach((f, k) => f.forEach((e, j) => {
    const b = t - INI[k], x = suave((b - .5 - j * .2) / .5), r = lim((b - AC - 1.1) / .4), ok = j == RES[k];
    e.style.opacity = x * (1 - lim((b - LARGO + .5) / .3)) * (ok ? 1 : 1 - .62 * r); e.style.visibility = b > 0 && b < LARGO ? '' : 'hidden';
    e.style.transform = 'translateY(' + (1 - x) * 50 + 'px) scale(' + (ok ? 1 + .06 * r : 1) + ')';
    e.style.boxShadow = ok && r ? '0 0 0 ' + 6 * r + 'px #ffc274,0 0 50px rgba(255,170,90,' + .6 * r + ')' : 'none';
  }));
};`;
const pagina = `<!DOCTYPE html><meta charset="utf-8"><style>${estilos(pathToFileURL(RAIZ).href)}${css}</style><body><script>{${dibujos}
{const T=0,FIN=${FIN},MARCA=${JSON.stringify(MARCA).replace(/</g, '\\u003c')};${comun}${js}
document.querySelectorAll('.marca').forEach(e => document.body.append(e));${TIKTOK ? tiktok : ''}}}</script>`;

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'humo-')),
    VISTA = { width: 1080, height: 1920 };
  const nav = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const html = path.join(tmp, 'v.html');
    fs.writeFileSync(html, pagina);
    if (FOTOS) {
      fs.mkdirSync(FOTOS, { recursive: true });
      const p = await nav.newPage({ viewport: VISTA });
      p.on('pageerror', (x) => console.error(x.message));
      await p.goto(pathToFileURL(html).href);
      let n = 0;
      for (const t of [
        1.5,
        ...[0, 1, 2].flatMap((i) => [4, 6, 10].map((x) => INICIO + i * RONDA + x)),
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
    const rondas = [0, 1, 2].map((i) => {
      const a = INICIO + i * RONDA;
      return { a, T: a + ACLARA, notas: [0.5, 0.7, 0.9].map((x) => a + x), espejo: true };
    });
    fs.writeFileSync(
      path.join(tmp, 'e.json'),
      JSON.stringify({ dura: DURA, partes: [0, FIN], rondas, corto: ['oscuro', 0], voz: [] }),
    );
    const wav = path.join(tmp, 'v.wav'),
      destino = path.join(SALIDA, `humo-dificil${TIKTOK ? '-tiktok' : ''}.mp4`);
    execFileSync('python3', [path.join(__dirname, 'musica_recopilacion.py'), path.join(tmp, 'e.json'), wav]);
    execFileSync(
      'ffmpeg',
      [
        ...`-y -loglevel error -framerate ${FPS} -i ${tmp}/%04d.jpg -i ${wav}`.split(' '),
        ...CODEC,
        ...'-af loudnorm=I=-16:TP=-1.5:LRA=11 -c:a aac -b:a 192k -ar 48000 -movflags +faststart'.split(' '),
        destino,
      ],
      { stdio: 'inherit' },
    );
    console.log('Listo:', destino, DURA + ' s', 'respuestas', res.map((x) => x + 1).join(','));
  } finally {
    await nav.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((x) => {
  console.error(x.message);
  process.exitCode = 1;
});
