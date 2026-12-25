// Short «¿Cambias de carta?» (el problema de Monty Hall con tres cartas y una Luna).
// Uso: node videos/cambio.js --guion | python3 videos/voz.py modelos voz
//      node videos/cambio.js --voz voz [--marca "@refugioarcano"] [--prueba carpeta]
// Con --misterio nombre la música es oscura (la voz se prepara con voz_misteriosa.py) y el archivo lleva ese nombre.
// Con --tiktok o --instagram (también en --guion) empieza con un gancho y deja libres la derecha y la parte baja, donde van los botones.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'),
  os = require('os'),
  path = require('path');
const { pathToFileURL } = require('url');
const { comun, estilos } = require('./escenas');
const { FPS, RAIZ, SALIDA, CODEC, dibujos, capturar } = require('./captura');

const args = process.argv.slice(2),
  valor = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] || '' : '');
const MARCA = valor('--marca') || '@refugioarcano',
  PRUEBA = valor('--prueba'),
  VOZ = valor('--voz');
const INSTAGRAM = args.includes('--instagram'),
  TIKTOK = args.includes('--tiktok'),
  GANCHOS = TIKTOK || INSTAGRAM,
  MISTERIO = args.includes('--misterio'),
  GANCHO = 'Tu intuición te va a engañar';
const FRASES = [
  (GANCHOS ? GANCHO + '. ' : '') + 'Una de estas tres cartas esconde la Luna.',
  'Digamos que eliges la primera.',
  'Ahora se abre la tercera. Está vacía.',
  '¿Te quedas con la tuya, o cambias a la segunda?',
  'La Luna estaba en la segunda carta.',
  'Quien abre la carta sabe dónde está la Luna, y siempre te muestra una vacía.',
  'Por eso, si cambias, ganas 2 de cada 3 veces.',
  '¿Tú cambiaste? Cuéntamelo en los comentarios.',
];
if (args.includes('--guion')) {
  console.log(JSON.stringify(FRASES));
  process.exit();
}
const ffprobe = (f) =>
  Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]));
const largo = FRASES.map((_, i) => (VOZ ? ffprobe(path.join(VOZ, i + '.wav')) : 3));
// Momento en que empieza cada frase. La cuenta atrás de 5 s empieza al terminar la pregunta.
const v = [0.3];
for (let i = 1; i < 4; i++) v[i] = v[i - 1] + largo[i - 1] + 0.3;
const T = v[3] + largo[3] + 0.2 + 5;
v[4] = T + 0.75;
const EXPLICA = v[4] + largo[4] + 0.8;
v[5] = EXPLICA + 0.4;
v[6] = v[5] + largo[5] + 0.3;
v[7] = v[6] + largo[6] + 0.6;
const DURA = Math.round((v[7] + largo[7] + 1) * FPS) / FPS;

const css = `${TIKTOK ? 'body{transform-origin:0 0;transform:translate(-3px,-14px) scale(.9)}' : INSTAGRAM ? 'body{transform-origin:0 0;transform:translate(24px,44px) scale(.9)}' : ''}
.marca{top:205px}
.titulo{top:270px;height:190px;font-size:78px}
.pie{top:1130px;font-size:46px;color:#fbf3e6}
.tuya{position:absolute;left:65px;width:300px;top:1010px;height:76px;border-radius:38px;background:#ff8a66;color:#2a1348;font:700 42px/76px Qu;text-align:center}
.lado{top:1240px;width:430px;height:170px;border-radius:36px;background:#2f4480;font:700 48px/170px Qu}
.fila{position:absolute;left:90px;width:900px;height:236px;border-radius:36px;background:#ffffff14;display:flex;align-items:center;gap:22px;padding:0 40px}
.mini{width:112px;height:157px;border-radius:12px;overflow:hidden;flex:none}
.fila b{flex:1;text-align:center;font:700 50px/1.15 Qu}
.gana{color:#ff8a66}
.nota{position:absolute;left:90px;width:900px;text-align:center;font:600 44px/1.25 Qu;text-wrap:balance}
.dos{position:absolute;left:90px;width:900px;top:1330px;text-align:center;font:600 84px/1.1 Fr;color:#ff8a66}`;

const js = `
document.documentElement.style.cssText = '--fondo:#16224a;--sombra:#0a1230';
const V = ${JSON.stringify(v)}, EX = ${EXPLICA};
const vacia = '<svg viewBox="0 0 100 140"><rect width=100 height=140 fill="#fbf3e6"/><circle cx=50 cy=70 r=20 fill=none stroke="#c9bcd8" stroke-width=3 stroke-dasharray="6 6"/></svg>';
const X = [65, 390, 715];
const cartas = X.map(x => crear('carta', reverso, 'left:' + x + 'px;top:540px;width:300px;height:420px'));
const nums = X.map((x, i) => crear('numero', i + 1, 'left:' + (x + 108) + 'px;top:498px'));
const caras = [0, 0, 0], abre = [T + .1, T, V[2] + .9];
const tuya = crear('tuya', 'Tu carta');
const lados = ['Me quedo', 'Cambio'].map((s, i) => crear('lado', s, 'left:' + (90 + i * 470) + 'px'));
const reloj = cuenta(540, 1540);
const primera = [...cartas, ...nums, tuya, ...lados];
const partes = [${GANCHOS ? `titulo('${GANCHO}', 0, ${MISTERIO ? 2.6 : 2}), titulo('Una carta esconde la Luna', ${MISTERIO ? 2.85 : 2.25}, V[1] - .3)` : `titulo('Una carta esconde la Luna', 0, V[1] - .3)`}, titulo('Elegiste la carta 1', V[1], V[2] - .3), titulo('La carta 3 está vacía', V[2] + 1.2, V[3] - .3),
  titulo('¿Cambias de carta?', V[3], T), titulo('Estaba en la carta 2', T + .6, EX - .3), titulo('¿Por qué conviene cambiar?', EX, V[7] - .3), titulo('¿Tú cambiaste?', V[7], 99), reloj];
const mini = c => '<div class="mini">' + c + '</div>';
const filas = [0, 1, 2].map(l => crear('fila', [0, 1, 2].map(i => mini(i == l ? SY[0][1] : vacia)).join('') + (l ? '<b class="gana">Cambiar gana</b>' : '<b>Cambiar pierde</b>'), 'top:' + (490 + l * 262) + 'px'));
const dos = crear('dos', '2 de cada 3 veces');
const nota = crear('nota', 'Tú elegiste la 1. Siempre se abre una carta vacía que no es la tuya.', 'top:1475px;font-size:42px;color:#c9d3f0');
const entra = (e, t, d) => { const k = suave((t - d) / .5); e.style.opacity = k; e.style.transform = 'translateY(' + (1 - k) * 50 + 'px)'; };
window.at = t => {
  partes.forEach(p => p(t));
  const sale = 1 - lim((t - EX + .35) / .3), r = lim((t - T - .95) / .3);
  primera.forEach(e => (e.style.visibility = sale ? '' : 'hidden'));
  cartas.forEach((c, i) => {
    const f = lim((t - abre[i]) / .7), a = f >= .5 ? 1 : 0;
    if (a != caras[i]) { caras[i] = a; c.innerHTML = a ? (i == 1 ? SY[0][1] : vacia) : reverso; }
    const y = 'translateY(' + (f ? 0 : Math.sin(t * Math.PI + i * 1.3) * 5) + 'px)';
    c.style.transform = y + ' scale(' + giro(f) + ',1)';
    nums[i].style.transform = y;
    const apaga = i == 2 ? lim((t - V[3]) / .3) : i == 0 ? r : 0;
    c.style.opacity = nums[i].style.opacity = (1 - .6 * apaga) * sale;
    const borde = i == 0 ? suave((t - V[1]) / .4) * (1 - r) : i == 1 ? r : 0;
    c.style.boxShadow = '0 18px 0 #0a1230' + (borde ? ',0 0 0 ' + 12 * borde + 'px #ff8a66' : '');
  });
  tuya.style.opacity = visible(t, V[1] + .3, T);
  lados.forEach((l, i) => { l.style.opacity = visible(t, V[3] + .4 + i * .5, EX - .5); l.style.background = i && t > T + .9 ? '#ff8a66' : ''; l.style.color = i && t > T + .9 ? '#2a1348' : ''; });
  filas.forEach((e, i) => entra(e, t, EX + .3 + i * .7));
  entra(nota, t, EX + 2.6); entra(dos, t, V[6] + 1.2);
};`;
const pagina = `<!DOCTYPE html><meta charset="utf-8"><style>${estilos(pathToFileURL(RAIZ).href)}${css}</style><body><script>{${dibujos}
{const T=${T},MARCA=${JSON.stringify(MARCA).replace(/</g, '\\u003c')};${comun}${js}}}</script>`;

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cambio-')),
    VISTA = { width: 1080, height: 1920 };
  const nav = await chromium.launch();
  try {
    const html = path.join(tmp, 'v.html');
    fs.writeFileSync(html, pagina);
    if (PRUEBA) {
      const p = await nav.newPage({ viewport: VISTA });
      p.on('pageerror', (x) => console.error(x.message));
      await p.goto(pathToFileURL(html).href);
      let n = 0;
      for (const t of [
        0.05,
        v[1] + 1,
        v[3] - 0.5,
        T - 2.5,
        EXPLICA - 0.5,
        v[6] - 0.2,
        v[7] - 0.5,
        DURA - 0.2,
      ]) {
        await p.evaluate(async (t) => {
          window.at(t);
          await Promise.all([...document.fonts].map((f) => f.load()));
        }, t);
        await p.screenshot({ path: path.join(PRUEBA, n++ + '.png') });
      }
      return;
    }
    fs.mkdirSync(SALIDA, { recursive: true });
    await capturar(nav, html, Math.round(DURA * FPS), tmp, VISTA);
    const eventos = {
      dura: DURA,
      partes: [0, EXPLICA],
      rondas: [{ a: 0, T, notas: [0.2, 0.4, 0.6], espejo: MISTERIO }],
      corto: [MISTERIO ? 'oscuro' : 'cartas', 1],
      voz: VOZ ? v.map((t, i) => [path.resolve(VOZ, i + '.wav'), t]) : [],
    };
    fs.writeFileSync(path.join(tmp, 'e.json'), JSON.stringify(eventos));
    const wav = path.join(tmp, 'v.wav'),
      destino = path.join(
        SALIDA,
        `short-cambio${TIKTOK ? '-tiktok' : INSTAGRAM ? '-instagram' : ''}${valor('--misterio') ? '-' + valor('--misterio') : ''}.mp4`,
      );
    execFileSync('python3', [path.join(__dirname, 'musica_recopilacion.py'), path.join(tmp, 'e.json'), wav], {
      stdio: 'inherit',
    });
    const orden = `-y -loglevel error -framerate ${FPS} -i ${tmp}/%04d.jpg -i ${wav}`.split(' ');
    execFileSync(
      'ffmpeg',
      [
        ...orden,
        ...CODEC,
        ...'-af loudnorm=I=-15:TP=-1.5:LRA=11 -c:a aac -b:a 192k -ar 48000 -movflags +faststart'.split(' '),
        destino,
      ],
      { stdio: 'inherit' },
    );
    console.log('Listo:', destino, DURA.toFixed(1) + ' s');
  } finally {
    await nav.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((x) => {
  console.error(x.message);
  process.exitCode = 1;
});
