// Shorts «La bola de humo»: pruebas de intuición con una bola de cristal llena de humo.
// Uso: node videos/humo.js --prueba-de simbolo|color|bolas --guion | python3 videos/voz.py modelos voz
//      node videos/humo.js --prueba-de simbolo --resultado 2 --voz voz [--tiktok] [--fotos carpeta]
// El resultado (la posición, desde 1) se sortea si no se indica; al usar --voz hay que repetir el mismo.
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
const PRUEBAS = {
  simbolo: {
    titulo: '¿Qué esconde el humo?',
    opciones: ['Llave', 'Búho', 'Luna', 'Serpiente'],
    pide: 'Puede ser la llave, el búho, la Luna o la serpiente. Elige antes de que el humo se aclare.',
    era: ['Era la llave', 'Era el búho', 'Era la Luna', 'Era la serpiente'],
    cierra: '¿Lo sentiste antes de verlo? Cuéntame cuál elegiste.',
    final: '¿Cuál elegiste? Cuéntamelo',
  },
  color: {
    titulo: '¿De qué color se volverá el humo?',
    dice: 'Este humo cambiará de color. ¿Cuál será?',
    opciones: ['Violeta', 'Azul', 'Verde', 'Rojo'],
    pide: 'Violeta, azul, verde o rojo. Quédate con el primero que sientas.',
    era: ['Era violeta', 'Era azul', 'Era verde', 'Era rojo'],
    cierra: '¿Acertaste? Cuéntame qué color sentiste.',
    final: '¿Qué color sentiste? Cuéntamelo',
  },
  bolas: {
    titulo: '¿Qué bola esconde la Luna?',
    opciones: ['Izquierda', 'Centro', 'Derecha'],
    pide: 'Izquierda, centro o derecha. Elige una antes de que el humo se aclare.',
    era: ['Estaba a la izquierda', 'Estaba en el centro', 'Estaba a la derecha'],
    cierra: '¿La encontraste? Cuéntame qué bola elegiste.',
    final: '¿Qué bola elegiste? Cuéntamelo',
  },
};
const TIPO = valor('--prueba-de'),
  P = PRUEBAS[TIPO];
if (!P) throw new Error('--prueba-de debe ser: ' + Object.keys(PRUEBAS).join(', '));
const R = valor('--resultado') ? Number(valor('--resultado')) - 1 : randomInt(P.opciones.length);
if (!P.opciones[R]) throw new Error('--resultado debe ir de 1 a ' + P.opciones.length);
const FRASES = [P.dice || P.titulo, P.pide, P.era[R] + '.', P.cierra];
if (args.includes('--guion')) {
  console.log(JSON.stringify(FRASES));
  console.error('Resultado: ' + (R + 1));
  process.exit();
}
const TIKTOK = args.includes('--tiktok');
const MARCA = valor('--marca') || '@refugioarcano',
  VOZ = valor('--voz'),
  FOTOS = valor('--fotos');
const ffprobe = (f) =>
  Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]));
const largo = FRASES.map((_, i) => (VOZ ? ffprobe(path.join(VOZ, i + '.wav')) : [2, 5.5, 1.5, 3.5][i]));
const v = [0.4];
v[1] = v[0] + largo[0] + 0.5;
const T = v[1] + largo[1] + 0.3 + 5;
v[2] = T + 1.3;
const FIN = v[2] + largo[2] + 1.6;
v[3] = FIN + 0.2;
const DURA = Math.round((v[3] + largo[3] + 1.5) * FPS) / FPS;

const css = `
${cssEscena}
.op{position:absolute;top:1345px;height:196px;border-radius:26px;background:#1c0f14e6;border:2px solid #d9a4704d;text-align:center;font:700 36px/1 Qu;padding-top:16px}
.op svg,.op i{display:block;width:112px;height:112px;margin:0 auto 14px}
.op i{border-radius:50%}
.num{position:absolute;width:270px;height:92px;border-radius:46px;background:#1c0f14e6;border:2px solid #d9a470;color:#fbf3e6;font:700 44px/86px Qu;text-align:center}
.seg{position:absolute;width:230px;height:230px;border-radius:50%;text-align:center;font:600 150px/214px Fr;color:${TIPO === 'bolas' ? '#fff4de' : '#3a1210;text-shadow:0 0 26px #ffe9c4,0 0 60px #ffe9c4'}}
.pie{top:1572px;color:#f0d9bd;font-size:42px;text-shadow:0 2px 10px #000}`;

const js = `
const TIPO = ${JSON.stringify(TIPO)}, OPC = ${JSON.stringify(P.opciones)}, V = ${JSON.stringify(v)};
const F = {
  Luna: [['M62 12A40 40 0 1 0 62 88A32 38 0 0 1 62 12Z', 1, 0]],
  Llave: [['M50 8A17 17 0 1 0 50 42A17 17 0 1 0 50 8Z', 1, 9], ['M50 42V92M50 72H68M50 88H64', 1, 9]],
  'Búho': [['M18 6L38 18H62L82 6V62A32 34 0 0 1 18 62Z', 1, 0], ['M35 28A12 12 0 1 0 35.1 28ZM65 28A12 12 0 1 0 65.1 28ZM45 54H55L50 66Z', 0, 0], ['M35 35A5 5 0 1 0 35.1 35ZM65 35A5 5 0 1 0 65.1 35Z', 1, 0]],
  Serpiente: [['M66 18H38A16 16 0 0 0 38 50H60A17 17 0 0 1 60 84H26Q12 84 12 70', 1, 12], ['M62 18a13 10.5 0 1 0 26 0a13 10.5 0 1 0-26 0Z', 1, 0], ['M88 19H94M94 19L99 14M94 19L99 24', 1, 2.6], ['M79 12.5a2.8 2.8 0 1 0 .1 0Z', 0, 0]],
};
const COLOR = { Violeta: '#a274ff', Azul: '#4a9bff', Verde: '#4fc97a', Rojo: '#f0503f' };
const BOLAS = TIPO == 'bolas' ? [[205, 800, 148], [540, 800, 148], [875, 800, 148]] : [[540, 790, 245]];
const icono = n => '<svg viewBox="0 0 100 100">' + F[n].map(([d, c, g]) => '<path d="' + d + '" ' + (g ? 'fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="' + g + '" stroke="' : 'fill="') + (c ? '#ffe9c4' : '#1c0f14') + '"/>').join('') + '</svg>';

const MESA = (TIPO == 'bolas' ? 1090 : 1210)${TIKTOK ? ' * ' + REDUCE : ''};
${escena}
mascara(F[TIPO == 'simbolo' ? OPC[R] : 'Luna']);
gl.uniform3f(u('donde'), TIPO == 'bolas' ? R : 0, 0, TIPO == 'color' ? 0 : 1);
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
if (TIPO == 'color') gl.uniform3fv(u('tinte'), hex(COLOR[OPC[R]]));


const n = OPC.length, ancho = 206, sep = 22, x0 = (1080 - n * ancho - (n - 1) * sep) / 2;
const ops = TIPO == 'bolas' ? OPC.map((o, i) => crear('num', o, 'left:' + (BOLAS[i][0] - 135) + 'px;top:1195px'))
  : OPC.map((o, i) => crear('op', (TIPO == 'color' ? '<i style="background:radial-gradient(circle at 35% 30%,#fff9,' + COLOR[o] + ' 55%)"></i>' : icono(o)) + o, 'width:' + ancho + 'px;left:' + (x0 + i * (ancho + sep)) + 'px'));
const seg = crear('seg', '', TIPO == 'bolas' ? 'left:425px;top:1330px' : 'left:425px;top:660px');
const partes = [titulo(${JSON.stringify(P.titulo)}, 0, T), titulo(${JSON.stringify(P.era[R])}, V[2] - .2, FIN - .3), titulo(${JSON.stringify(P.final)}, FIN, 999),
  pie([['Elige antes de que se acabe el tiempo', V[1] + .3, T - .3], [${JSON.stringify(TIKTOK ? 'Sígueme para más retos' : 'Juego de intuición')}, FIN, 999]])];
window.at = t => {
  partes.forEach(p => p(t));
  const cl = TIPO == 'color' ? 0 : rampa((t - T) / 1.9);
  gl.uniform3f(u('claro'), cl, cl, cl);
  gl.uniform1f(u('avance'), TIPO == 'color' ? rampa((t - T) / 1.7) : 0);
  pintaHumo(t);
  const q = T - t, activo = q > 0 && q <= 5;
  seg.textContent = activo ? Math.ceil(q) : ''; const k = 1 - (q % 1); seg.style.opacity = activo ? Math.min(1, k * 6, (1 - k) * 4) : 0; seg.style.transform = 'scale(' + (1.12 - .12 * suave(k / .3)) + ')';
  ops.forEach((e, i) => {
    const a = suave((t - V[1] - .2 - i * .22) / .5), r = lim((t - T - 1.5) / .4), ok = i == R;
    e.style.opacity = a * (ok ? 1 : 1 - .62 * r); e.style.transform = 'translateY(' + (1 - a) * 50 + 'px) scale(' + (ok ? 1 + .07 * r : 1) + ')';
    e.style.boxShadow = ok && r ? '0 0 0 ' + 6 * r + 'px #ffc274,0 0 50px rgba(255,170,90,' + .6 * r + ')' : 'none';
  });
};`;
const pagina = `<!DOCTYPE html><meta charset="utf-8"><style>${estilos(pathToFileURL(RAIZ).href)}${css}</style><body><script>{${dibujos}
{const T=${T},FIN=${FIN},R=${R},MARCA=${JSON.stringify(MARCA).replace(/</g, '\\u003c')};${comun}${js}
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
      p.on('console', (x) => console.log(x.text()));
      await p.goto(pathToFileURL(html).href);
      let n = 0;
      for (const t of [0.6, v[1] + 1.5, T - 2.7, T + 0.7, T + 2.4, DURA - 0.5]) {
        const a = Date.now();
        await p.evaluate(async (t) => {
          window.at(t);
          await Promise.all([...document.fonts].map((f) => f.load()));
        }, t);
        await p.screenshot({ path: path.join(FOTOS, n++ + '.png') });
        console.log(t.toFixed(1), Date.now() - a, 'ms');
      }
      return;
    }
    fs.mkdirSync(SALIDA, { recursive: true });
    await capturar(nav, html, Math.round(DURA * FPS), tmp, VISTA);
    fs.writeFileSync(
      path.join(tmp, 'e.json'),
      JSON.stringify({
        dura: DURA,
        partes: [0, FIN],
        rondas: [
          { a: 0, T, notas: P.opciones.slice(0, 3).map((_, i) => v[1] + 0.2 + i * 0.22), espejo: true },
        ],
        corto: ['oscuro', 0],
        voz: VOZ ? v.map((t, i) => [path.resolve(VOZ, i + '.wav'), t]) : [],
      }),
    );
    const wav = path.join(tmp, 'v.wav'),
      destino = path.join(SALIDA, `humo-${TIPO}${TIKTOK ? '-tiktok' : ''}.mp4`);
    execFileSync('python3', [path.join(__dirname, 'musica_recopilacion.py'), path.join(tmp, 'e.json'), wav], {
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
    console.log('Listo:', destino, DURA.toFixed(1) + ' s', 'revela', T.toFixed(1));
  } finally {
    await nav.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((x) => {
  console.error(x.message);
  process.exitCode = 1;
});
