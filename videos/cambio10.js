// Short «¿Cambias de carta?» con diez cartas: se abren ocho vacías y quedan dos. Termina invitando al canal.
// Uso: node videos/cambio10.js --guion | python3 videos/voz.py modelos voz
//      node videos/cambio10.js --voz voz [--marca "@refugioarcano"] [--prueba carpeta]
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
const FRASES = [
  'Diez cartas, y solo una esconde la Luna.',
  'Digamos que eliges la carta número cuatro.',
  'Ahora se abren ocho cartas, y todas están vacías.',
  'Quedan dos. ¿Te quedas con la tuya, o cambias a la siete?',
  'La Luna estaba en la carta número siete.',
  'La carta que elegiste acierta una de cada diez veces.',
  'Y quien abre las cartas sabe dónde está la Luna, y nunca la destapa.',
  'Por eso, si cambias, ganas nueve de cada diez veces.',
  '¿Quieres más retos como este? Visita el canal de Refugio Arcano.',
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
v[3] = Math.max(v[3], v[2] + 3.7);
const T = v[3] + largo[3] + 0.2 + 5;
v[4] = T + 0.75;
const EXPLICA = v[4] + largo[4] + 0.8;
v[5] = EXPLICA + 0.4;
for (const i of [6, 7]) v[i] = v[i - 1] + largo[i - 1] + 0.3;
const FIN = v[7] + largo[7] + 1;
v[8] = FIN + 0.3;
const DURA = Math.round((v[8] + largo[8] + 1.4) * FPS) / FPS;

const css = `
.marca{top:205px}
.titulo{top:270px;height:190px;font-size:78px}
.carta{border-radius:18px}
.n{position:absolute;width:64px;height:64px;border-radius:50%;background:#fbf3e6;color:#2a1348;font:700 38px/64px Qu;text-align:center}
.tuya{position:absolute;width:210px;height:58px;border-radius:29px;background:#ff8a66;color:#2a1348;font:700 34px/58px Qu;text-align:center}
.lado{top:1215px;width:430px;height:150px;border-radius:36px;background:#7449b0;font:700 48px/150px Qu}
.fila{position:absolute;left:80px;width:920px;height:330px;border-radius:40px;background:#ffffff14}
.fila .mini{position:absolute;left:34px;top:34px;width:187px;height:262px;border-radius:16px;overflow:hidden}
.fila b{position:absolute;left:255px;top:38px;font:700 44px/1.1 Qu}
.fila strong{position:absolute;left:255px;top:96px;font:600 88px/1.1 Fr}
.lunas{position:absolute;left:255px;top:236px;display:flex;gap:12px}
.lunas i{width:50px;height:50px;border-radius:50%;background:#ffffff2b}
.lunas i.si{background:#ff8a66}
.nota{position:absolute;left:80px;width:920px;top:1270px;text-align:center;font:600 46px/1.25 Qu;text-wrap:balance;color:#e6d9f7}
.canal{position:absolute;left:0;width:1080px;text-align:center;text-wrap:balance}`;

const js = `
document.documentElement.style.cssText = '--fondo:#4b2a7b;--sombra:#2a1348';
const V = ${JSON.stringify(v)}, EX = ${EXPLICA}, FIN = ${FIN}, MIA = 3, OTRA = 6;
const vacia = '<svg viewBox="0 0 100 140"><rect width=100 height=140 fill="#fbf3e6"/><circle cx=50 cy=70 r=20 fill=none stroke="#c9bcd8" stroke-width=3 stroke-dasharray="6 6"/></svg>';
const luna = SY[0][1];
const cartas = [...Array(10)].map((_, i) => {
  const x = 63 + (i % 5) * 194, y = 540 + Math.floor(i / 5) * 350;
  return { c: crear('carta', reverso, 'left:' + x + 'px;top:' + y + 'px;width:178px;height:249px'), n: crear('n', i + 1, 'left:' + (x + 57) + 'px;top:' + (y - 34) + 'px'), cara: 0 };
});
let orden = 0;
cartas.forEach((o, i) => (o.abre = i == MIA ? T + .15 : i == OTRA ? T : V[2] + .7 + orden++ * .3));
const tuya = crear('tuya', 'Tu carta', 'left:' + (63 + MIA * 194 - 16) + 'px;top:796px');
const lados = ['Me quedo', 'Cambio'].map((s, i) => crear('lado', s, 'left:' + (90 + i * 470) + 'px'));
const partes = [titulo('Una de diez esconde la Luna', 0, V[1] - .3), titulo('Elegiste la carta 4', V[1], V[2] - .3), titulo('Se abren 8 cartas vacías', V[2], V[3] - .3),
  titulo('¿Cambias de carta?', V[3], T), titulo('Estaba en la carta 7', T + .6, EX - .3), titulo('¿Por qué conviene cambiar?', EX, FIN - .3), cuenta(540, 1495)];
const fila = (n, texto, cuantas, y) => crear('fila', '<div class="mini">' + reverso + '</div><b>' + texto + '</b><strong>' + cuantas + ' de cada 10</strong><div class="lunas">' + [...Array(10)].map((_, i) => '<i' + (i < cuantas ? ' class="si"' : '') + '></i>').join('') + '</div>', 'top:' + y + 'px');
const f1 = fila(4, 'Quedarte con la 4', 1, 500), f2 = fila(7, 'Cambiar a la 7', 9, 870);
const nota = crear('nota', 'Quien abre las cartas sabe dónde está la Luna, y nunca la destapa.');
const canal = [
  crear('canal', luna, 'left:390px;width:300px;height:420px;top:420px;border-radius:26px;overflow:hidden;box-shadow:0 18px 0 #2a1348'),
  crear('canal', '¿Quieres más retos?', 'top:930px;font:600 92px/1.1 Fr'),
  crear('canal', 'Visita el canal', 'top:1065px;font:600 54px/1.2 Qu'),
  crear('canal', 'Refugio Arcano', 'left:190px;width:700px;top:1160px;height:130px;border-radius:65px;background:#ff8a66;color:#2a1348;font:700 66px/126px Qu'),
];
const ver = (e, v) => { e.style.opacity = v; e.style.visibility = v > 0 ? '' : 'hidden'; };
const entra = (e, t, d, h) => { const k = suave((t - d) / .5); ver(e, k * (1 - lim((t - h) / .3))); e.style.transform = 'translateY(' + (1 - k) * 50 + 'px)'; };
window.at = t => {
  partes.forEach(p => p(t));
  const sale = 1 - lim((t - EX + .35) / .3), r = lim((t - T - .95) / .3);
  cartas.forEach((o, i) => {
    const f = lim((t - o.abre) / .6), a = f >= .5 ? 1 : 0, especial = i == MIA || i == OTRA;
    if (a != o.cara) { o.cara = a; o.c.innerHTML = a ? (i == OTRA ? luna : vacia) : reverso; }
    const y = 'translateY(' + (f ? 0 : Math.sin(t * Math.PI + i * 1.3) * 4) + 'px)';
    o.c.style.transform = y + ' scale(' + giro(f) + ',1)'; o.n.style.transform = y;
    const v = (1 - .7 * (especial ? (i == MIA ? r : 0) : lim((t - V[3]) / .3))) * sale;
    ver(o.c, v); ver(o.n, v);
    const borde = i == MIA ? suave((t - V[1]) / .4) * (1 - r) : i == OTRA ? r : 0;
    o.c.style.boxShadow = '0 12px 0 #2a1348' + (borde ? ',0 0 0 ' + 10 * borde + 'px #ff8a66' : '');
  });
  ver(tuya, visible(t, V[1] + .3, T));
  lados.forEach((l, i) => { ver(l, visible(t, V[3] + .4 + i * .5, EX - .5)); const g = i && t > T + .9; l.style.background = g ? '#ff8a66' : ''; l.style.color = g ? '#2a1348' : ''; });
  entra(f1, t, V[5], FIN - .35); entra(nota, t, V[6], FIN - .35); entra(f2, t, V[7], FIN - .35);
  canal.forEach((e, i) => entra(e, t, FIN + i * .25, 999));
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
        v[1] + 1.2,
        v[2] + 2,
        T - 2.5,
        EXPLICA - 0.5,
        v[7] - 0.3,
        FIN - 0.5,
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
      partes: [0, FIN],
      rondas: [{ a: 0, T, notas: [0.2, 0.4, 0.6], espejo: false }],
      corto: ['cartas', 2],
      golpes: [[v[2] + 0.9, false]],
      voz: VOZ ? v.map((t, i) => [path.resolve(VOZ, i + '.wav'), t]) : [],
    };
    fs.writeFileSync(path.join(tmp, 'e.json'), JSON.stringify(eventos));
    const wav = path.join(tmp, 'v.wav'),
      destino = path.join(SALIDA, 'short-cambio-10-cartas.mp4');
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
