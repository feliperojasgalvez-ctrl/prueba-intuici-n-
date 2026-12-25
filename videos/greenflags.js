// Reels de tarjetas con la paleta clara y voz opcional: 5 green flags y 5 mitos del tarot.
// Uso: node videos/greenflags.js [--tema mitos] [--voz carpeta] [--marca "@refugioarcano"] [--prueba carpeta] [--guion]
// La carpeta de voz la crea voz.py: 0.wav a 6.wav, uno por tarjeta, y tiempos.json; la duración de cada tarjeta se ajusta a su voz.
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

// [encabezado, texto principal, explicación, lo que dice la voz]
const TEMAS = {
  'green-flags': [
    [
      '5 Green Flags',
      'de una buena lectura de tarot',
      'Guárdalo antes de reservar la tuya',
      'Cinco señales de una buena lectura de tarot.',
    ],
    [
      'Green Flag #1',
      'Respeta tus decisiones',
      'Te orienta, pero quien elige eres tú',
      'Primera. Respeta tus decisiones. Te orienta, pero quien elige eres tú.',
    ],
    [
      'Green Flag #2',
      'No usa el miedo',
      'Habla con cuidado, sin amenazas ni alarmas',
      'Segunda. No usa el miedo. Habla con cuidado, sin amenazas ni alarmas.',
    ],
    [
      'Green Flag #3',
      'Reconoce sus límites',
      'No reemplaza a profesionales de la salud ni a un abogado',
      'Tercera. Reconoce sus límites. No reemplaza a profesionales de la salud, ni a un abogado.',
    ],
    [
      'Green Flag #4',
      'Es clara con el precio',
      'Sabes cuánto cuesta antes de empezar',
      'Cuarta. Es clara con el precio. Sabes cuánto cuesta antes de empezar.',
    ],
    [
      'Green Flag #5',
      'No crea dependencia',
      'Te vas con más claridad, no con más miedo',
      'Quinta. No crea dependencia. Te vas con más claridad, no con más miedo.',
    ],
    [
      '¿Y para ti?',
      '¿Cuál es la más importante?',
      'Cuéntamelo en los comentarios',
      '¿Cuál es la más importante para ti? Cuéntamelo en los comentarios.',
    ],
  ],
  mitos: [
    [
      '5 mitos',
      'del tarot que quizá creías',
      '¿Cuántos te contaron a ti?',
      'Cinco mitos del tarot que quizá creías.',
    ],
    [
      'Mito #1',
      'La Muerte anuncia una muerte',
      'Suele hablar de cierres y de cambios',
      'Primer mito. La Muerte anuncia una muerte. En realidad, suele hablar de cierres y de cambios.',
    ],
    [
      'Mito #2',
      'Tu primera baraja debe ser un regalo',
      'Puedes comprarla tú y elegir la que más te guste',
      'Segundo mito. Tu primera baraja debe ser un regalo. En realidad, puedes comprarla tú, y elegir la que más te guste.',
    ],
    [
      'Mito #3',
      'El tarot nació en el antiguo Egipto',
      'Surgió en Italia, en el siglo&nbsp;XV, como juego de cartas',
      'Tercer mito. El tarot nació en el antiguo Egipto. En realidad, surgió en Italia, en el siglo quince, como juego de cartas.',
    ],
    [
      'Mito #4',
      'Hay que nacer con un don',
      'Se aprende con estudio y práctica',
      'Cuarto mito. Hay que nacer con un don. En realidad, se aprende con estudio y práctica.',
    ],
    [
      'Mito #5',
      'Tu futuro ya está escrito en las cartas',
      'Invitan a reflexionar, y tú decides',
      'Quinto mito. Tu futuro ya está escrito en las cartas. En realidad, te invitan a reflexionar, y tú decides.',
    ],
    [
      '¿Y tú?',
      '¿Cuál de estos mitos creías?',
      'Cuéntamelo en los comentarios',
      '¿Cuál de estos mitos creías tú? Cuéntamelo en los comentarios.',
    ],
  ],
};
const TEMA = valor('--tema') || 'green-flags',
  TARJETAS = TEMAS[TEMA],
  MITOS = TEMA === 'mitos';
if (!TARJETAS) throw new Error('--tema admite: ' + Object.keys(TEMAS).join(', '));
if (args.includes('--guion')) {
  console.log(JSON.stringify(TARJETAS.map((t) => t[3])));
  process.exit();
}
const segundos = (f) =>
  Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]));
const ANTES = 0.45,
  DESPUES = 0.55; // silencio alrededor de cada frase
const duras = TARJETAS.map((_, i) =>
  VOZ ? segundos(path.join(VOZ, i + '.wav')) + ANTES + DESPUES : i % 6 ? 5 : 3.6,
);
duras[6] += 1.2;
// Segundo de cada tarjeta en que aparecen el texto principal y la explicación: cuando los dice la voz.
const dichos = VOZ ? JSON.parse(fs.readFileSync(path.join(VOZ, 'tiempos.json'), 'utf8')) : [];
const entradas = TARJETAS.map((_, i) => {
  const m = dichos[i];
  if (!i) return [0, 0];
  return m ? m.slice(-2).map((x) => ANTES + x - 0.15) : [0.25, 1.5];
});
const inicios = duras.map((_, i) => duras.slice(0, i).reduce((a, b) => a + b, 0)),
  DURA = Math.ceil((inicios[6] + duras[6]) * FPS) / FPS;

const css = `
body{background:#f4f1ec;color:#17130f}
.marca{top:225px;opacity:1}
.marca svg *{fill:#b6782b}
.tarjeta{position:absolute;left:90px;top:460px;width:900px;height:820px;border:3px solid #17130f;border-radius:56px;background:#f8eeed}
.tarjeta .franja{position:absolute;left:0;right:0;bottom:0;height:230px;border-top:3px solid #17130f;border-radius:0 0 52px 52px;background:#fff;display:flex;align-items:center;justify-content:center;text-align:center;padding:0 60px;font:600 47px/1.28 Qu;color:#5d4a4a;text-wrap:balance}
.tarjeta .sello{position:absolute;left:337px;top:-113px;width:220px;height:220px;border:3px solid #17130f;border-radius:50%;background:#fff}
.tarjeta h1{position:absolute;left:0;right:0;top:150px;text-align:center;font:500 68px/1.1 Fr}
.tarjeta p{position:absolute;left:50px;right:50px;top:245px;height:320px;display:flex;align-items:center;justify-content:center;text-align:center;font:600 84px/1.14 Qu;color:#5d4a4a;text-wrap:balance}
${MITOS ? '.tarjeta p{font-size:72px}.tarjeta p i{font-style:normal;background:linear-gradient(#9d221a,#9d221a) no-repeat 0 58%/0 7px}.tarjeta .franja b{display:block;color:#6f8a5c;font-size:36px;letter-spacing:.06em;margin-bottom:4px}' : ''}
#puntos{position:absolute;left:0;width:1080px;top:1330px;height:40px}`;

const js = `
const D = ${JSON.stringify(TARJETAS.map((t) => t.slice(0, 3)))}, I = ${JSON.stringify(inicios)}, E = ${JSON.stringify(entradas)};
const VERDE = '#6f8a5c';
const bandera = t => {
  const o = x => 5 * Math.sin(t * 3.2 - x * .055) * Math.min(1, x / 30);
  const arriba = [], abajo = [];
  for (let x = 0; x <= 84; x += 6) { arriba.push((82 + x) + ' ' + (58 + o(x))); abajo.unshift((82 + x) + ' ' + (112 + o(x))); }
  return '<svg viewBox="0 0 220 220"><path d="M' + arriba.join('L') + 'L' + abajo.join('L') + 'Z" fill="' + VERDE + '"/><path d="M79 52V174" stroke="#4e6540" stroke-width=7 stroke-linecap=round /></svg>';
};
// Sello de los mitos: un signo de pregunta que se convierte en una equis cuando llega la realidad.
const duda = x => {
  const k = suave(x / .35), z = x > 0 ? 1 + .25 * Math.sin(Math.PI * lim(x / .35)) : 1;
  return '<svg viewBox="0 0 220 220"><g transform="translate(110 110) scale(' + z + ')"><text y=46 text-anchor=middle font-family=Fr font-weight=600 font-size=138 fill="#b6782b" opacity=' + (1 - k) + ' >?</text>' +
    '<path d="M-38-38L38 38M38-38L-38 38" stroke="#9d221a" stroke-width=17 stroke-linecap=round opacity=' + k + ' /></g></svg>';
};
const globo = '<svg viewBox="0 0 220 220"><path d="M60 62H160A16 16 0 0 1 176 78V128A16 16 0 0 1 160 144H112L84 170V144H60A16 16 0 0 1 44 128V78A16 16 0 0 1 60 62Z" fill="' + VERDE + '"/><g fill="#fff"><circle cx=82 cy=103 r=7 /><circle cx=110 cy=103 r=7 /><circle cx=138 cy=103 r=7 /></g></svg>';
const tarjetas = D.map(([a, b, c], i) => {
  const e = crear('tarjeta', '<div class=sello></div><h1>' + a + '</h1><p><span><i>' + b + '</i></span></p><div class=franja><span>' + (${MITOS} && i && i < D.length - 1 ? '<b>EN REALIDAD</b>' : '') + c + '</span></div>');
  return [e, e.querySelector('.sello'), e.querySelector('p'), e.querySelector('.franja span')];
});
const puntos = crear(''); puntos.id = 'puntos';
const paso = x => { x = lim(x); return x < .5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2; };
window.at = t => {
  let pos = 0;
  tarjetas.forEach(([e, sello, p, f], i) => {
    const entra = i ? paso((t - I[i] + .3) / .6) : 1, sale = i < D.length - 1 ? paso((t - I[i + 1] + .3) / .6) : 0;
    const x = (1 - entra) * 1080 - sale * 1080, s = t - I[i];
    if (i) pos += entra;
    e.style.display = Math.abs(x) >= 1079 ? 'none' : '';
    e.style.transform = 'translateX(' + x + 'px)';
    if (Math.abs(x) >= 1079) return;
    sello.innerHTML = i == D.length - 1 ? globo : ${MITOS} ? duda(i ? s - E[i][1] : -1) : bandera(t);
    const k = i ? suave((s - E[i][0]) / .5) : 1, q = i ? suave((s - E[i][1]) / .5) : 1;
    p.style.opacity = k; p.style.transform = 'translateY(' + (1 - k) * 24 + 'px)';
    f.style.opacity = q;
    if (${MITOS} && i && i < D.length - 1) p.querySelector('i').style.backgroundSize = 100 * paso((s - E[i][1]) / .7) + '% 7px';
  });
  puntos.innerHTML = '<svg viewBox="0 0 1080 40">' + D.map((_, i) => {
    const c = 1 - Math.min(1, Math.abs(pos - i));
    return '<circle cx=' + (540 + (i - 3) * 44) + ' cy=20 r=' + (7 + 4 * c) + ' fill="' + (c > .5 ? '#b6782b' : '#d9cdbf') + '"/>';
  }).join('') + '</svg>';
};`;

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'greenflags-')),
    html = path.join(tmp, 'v.html'),
    VISTA = { width: 1080, height: 1920 };
  fs.writeFileSync(
    html,
    `<!DOCTYPE html><meta charset="utf-8"><style>${estilos(pathToFileURL(RAIZ).href)}${css}</style><body><script>{${dibujos}
{const T=0,MARCA=${JSON.stringify(MARCA).replace(/</g, '\\u003c')};${comun}${js}}}</script>`,
  );
  const nav = await chromium.launch();
  try {
    if (PRUEBA) {
      const p = await nav.newPage({ viewport: VISTA });
      p.on('pageerror', (x) => console.error(x.message));
      await p.goto(pathToFileURL(html).href);
      for (const [i, a] of [...inicios.map((x, i) => x + duras[i] - 0.6), inicios[2]].entries()) {
        await p.evaluate(async (t) => {
          window.at(t);
          await Promise.all([...document.fonts].map((f) => f.load()));
        }, a);
        await p.screenshot({ path: path.join(PRUEBA, i + '.png') });
      }
      return;
    }
    fs.mkdirSync(SALIDA, { recursive: true });
    const wav = path.join(tmp, 'v.wav'),
      destino = path.join(SALIDA, TEMA + (VOZ ? '-' + path.basename(path.resolve(VOZ)) : '') + '.mp4');
    const datos = { dura: DURA, inicios, voz: VOZ ? path.resolve(VOZ) : '', antes: ANTES };
    execFileSync('python3', [path.join(__dirname, 'musica_greenflags.py'), JSON.stringify(datos), wav], {
      stdio: 'inherit',
    });
    await capturar(nav, html, Math.round(DURA * FPS), tmp, VISTA);
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-loglevel',
        'error',
        '-framerate',
        String(FPS),
        '-i',
        path.join(tmp, '%04d.jpg'),
        '-i',
        wav,
        ...CODEC,
        '-af',
        'loudnorm=I=-16:TP=-1.5:LRA=11',
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        '-ar',
        '48000',
        '-movflags',
        '+faststart',
        destino,
      ],
      { stdio: 'inherit' },
    );
    console.log('Listo:', destino, DURA + ' s');
  } finally {
    await nav.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((x) => {
  console.error(x.message);
  process.exitCode = 1;
});
