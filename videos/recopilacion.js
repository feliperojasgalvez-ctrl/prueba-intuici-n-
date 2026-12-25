// Une 27 rondas (12 de cartas, 3 del espejo y 12 de péndulo) en un video horizontal para YouTube, con marcador,
// capítulos, música continua y voz opcional.
// Uso: node videos/recopilacion.js --guion | python3 videos/voz.py modelos voz   (crea la voz; ver voz.py)
//      node videos/recopilacion.js [--voz voz] [--marca "@refugioarcano"]
//      node videos/recopilacion.js --prueba carpeta    (solo imágenes de muestra)
const { chromium } = require('playwright');
const { execFileSync, execFile } = require('child_process');
const { promisify } = require('util');
const fs = require('fs'),
  os = require('os'),
  path = require('path');
const { pathToFileURL } = require('url');
const { escenas, comun, estilos } = require('./escenas');
const { FPS, RAIZ, SALIDA, CODEC, dibujos, mezcla, capturar } = require('./captura');
const espejo = require('./espejo');
const correr = promisify(execFile);

const args = process.argv.slice(2),
  valor = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : '');
const MARCA = valor('--marca') || '@refugioarcano',
  VOZ = valor('--voz'),
  PRUEBA = valor('--prueba');

// Resultados sorteados, distintos de los de los videos cortos.
const SIMBOLOS = [
  'simbolo:2',
  'numeros:1',
  'colores:1',
  'luna:4',
  'planetas:5',
  'jardin:3',
  'elementos:2',
  'objetos:4',
  'cielo:1',
  'formas:3',
  'animales:4',
  'clasico:3',
];
const ESPEJOS = ['espejo-1:3', 'espejo-2:1', 'espejo-3:3']; // también distintos de los niveles 1 y 2
const PENDULOS = [
  'pendulo:1',
  'pendulo-gato-buho:2',
  'pendulo-colores:1',
  'pendulo-sol-luna:1',
  'pendulo-numeros:2',
  'pendulo-planetas:4',
  'pendulo-fuego-agua:1',
  'pendulo-jardin:1',
  'pendulo-simbolos:3',
  'pendulo-objetos:4',
  'pendulo-formas:3',
  'pendulo-copas:2',
];
const NOMBRES = {
  simbolo: 'Símbolo oculto',
  numeros: 'Números',
  colores: 'Colores',
  luna: 'Encuentra la Luna',
  planetas: 'Planetas',
  jardin: 'Jardín',
  elementos: 'Elementos',
  objetos: 'Objetos',
  cielo: 'Cielo',
  formas: 'Formas',
  animales: 'Animales',
  clasico: 'Símbolo oculto II',
  'espejo-1': 'Primera figura',
  'espejo-2': 'Segunda figura',
  'espejo-3': 'La más difícil',
  pendulo: '¿Izquierda o derecha?',
  'pendulo-gato-buho': '¿Gato o búho?',
  'pendulo-colores': 'Colores',
  'pendulo-sol-luna': '¿Sol o Luna?',
  'pendulo-numeros': 'Números',
  'pendulo-planetas': 'Planetas',
  'pendulo-fuego-agua': '¿Fuego o agua?',
  'pendulo-jardin': 'Jardín',
  'pendulo-simbolos': 'Símbolos',
  'pendulo-objetos': 'Objetos',
  'pendulo-formas': 'Formas',
  'pendulo-copas': 'Las tres copas',
};

const cssAncho = `
body{width:1920px;height:1080px}
.titulo{left:110px;width:1700px;top:34px;height:120px;font-size:76px}
.pie{left:460px;width:1000px;top:996px;font-size:38px}
.marca{left:60px;width:auto;top:1000px}
#zona{position:absolute;left:0;top:0;width:1080px;height:1920px;transform-origin:0 0;transform:translate(560px,-164px) scale(.74)}
.panel{position:absolute;top:350px;width:400px;text-align:center;font:700 34px/1.3 Qu;color:#cdb5ee;letter-spacing:.04em}
.panel b{display:block;font:600 170px/1.05 Fr;color:#fbf3e6;letter-spacing:0}
.panel b.m{font-size:104px;line-height:1.35}
.panel b.mas{font:700 130px/1.15 Qu;color:#ff8a66}
.grande{position:absolute;left:160px;width:1600px;text-align:center;font:600 120px/1.1 Fr;text-wrap:balance}
.linea{position:absolute;left:160px;width:1600px;text-align:center;font:600 46px/1.35 Qu;color:#e4d5f7}
.fila{position:absolute;left:460px;width:1000px;display:flex;align-items:center;gap:36px;font:600 44px/1.2 Qu}
.fila b{flex:0 0 230px;text-align:center;background:#ffffff24;border-radius:20px;padding:12px 0;font:600 52px/1.2 Fr}`;

// Encoge la escena vertical en el centro y añade los paneles laterales.
const adaptar = (num, total, n) => `
const zona = document.createElement('div'); zona.id = 'zona';
[...document.body.children].filter(e => e.tagName != 'SCRIPT' && !['titulo', 'pie', 'marca'].includes(e.className)).forEach(e => zona.append(e));
document.body.append(zona);
crear('panel', 'RONDA<b>${num}</b>de ${total}', 'left:90px');
const porAzar = crear('panel', 'POR AZAR<b class=m>1 de ${n}</b>acierta', 'left:1430px'), punto = crear('panel', '¿ACERTASTE?<b class="m mas">+1</b>punto', 'left:1430px');
const escena = window.at;
window.at = t => { escena(t); const v = lim((t - T - 1) / .3); porAzar.style.opacity = 1 - v; punto.style.opacity = v; punto.style.transform = 'scale(' + (.85 + .15 * v) + ')'; };`;

// Un cartel dura lo que su voz (más un respiro) o, como mínimo, lo que tarda en leerse.
const cartel = (minimo, color, voz, js) => ({ cartel: true, minimo, color, voz: [voz], js });
const abanico = `const fila = [SY[1][1], reverso, SY[0][1], reverso, SY[4][1]].map((s, i) => crear('carta', s, 'left:' + (510 + i * 185) + 'px;top:' + (600 + Math.abs(i - 2) * 18) + 'px;width:170px;height:238px;rotate:' + (i - 2) * 5 + 'deg'));`;
const texto = (piezas) => `const E = ${JSON.stringify(piezas)}.map(p => [crear(p[0], p[1], p[2]), p[3]]);`;
const animar = (extra = '') => `window.at = t => { E.forEach(([e, d]) => entra(e, t, d)); ${extra} };`;

const TOTAL = SIMBOLOS.length + ESPEJOS.length + PENDULOS.length;
const inicio = cartel(
  7,
  '#4b2a7b',
  `¿Cuánta intuición tienes? Son ${TOTAL} rondas, y tienes 5 segundos para elegir en cada una. Lleva la cuenta de tus aciertos.`,
  abanico +
    texto([
      ['grande', '¿Cuánta intuición tienes?', 'top:170px', 0],
      ['linea', `${TOTAL} rondas · 5 segundos para elegir en cada una`, 'top:350px', 0.8],
      ['linea', '<b style="color:#ff8a66">Lleva la cuenta de tus aciertos</b>', 'top:425px', 1.6],
    ]) +
    animar('fila.forEach((c, i) => entra(c, t, .3 + i * .15))'),
);
const parte1 = cartel(
  4,
  '#16224a',
  'Primera parte. Cartas ocultas. Elige antes de que la carta se abra.',
  texto([
    ['linea', 'PARTE 1', 'top:350px;letter-spacing:.2em', 0],
    ['grande', 'Cartas ocultas', 'top:430px', 0.2],
    ['linea', 'Elige antes de que la carta se abra', 'top:600px', 0.7],
  ]) + animar(),
);
const parteEspejo = cartel(
  5,
  '#16224a',
  'Segunda parte. El espejo de obsidiana. Mira el humo. Algo se esconde en él.',
  texto([
    ['linea', 'PARTE 2', 'top:300px;letter-spacing:.2em', 0],
    ['grande', 'El espejo de obsidiana', 'top:380px', 0.2],
    ['linea', 'Mira el humo: algo se esconde en él', 'top:550px', 0.7],
  ]) + animar(),
);
const parte2 = cartel(
  6,
  '#0e0c14',
  'Tercera parte. El péndulo. Elige antes de que caiga. ¿Cuántos puntos llevas hasta ahora?',
  texto([
    ['linea', 'PARTE 3', 'top:300px;letter-spacing:.2em', 0],
    ['grande', 'El péndulo', 'top:380px', 0.2],
    ['linea', 'Elige antes de que el péndulo caiga', 'top:550px', 0.7],
    ['linea', '<b style="color:#ff8a66">¿Cuántos puntos llevas hasta ahora?</b>', 'top:650px', 1.6],
  ]) + animar(),
);

const rondas = [...SIMBOLOS, ...ESPEJOS, ...PENDULOS].map((x, i) => {
  const [juego, r] = x.split(':'),
    n = juego.startsWith('espejo') ? juego.slice(-1) - 1 : -1;
  if (n < 0) return { ...escenas[juego], juego, r: r - 1, num: i + 1 };
  const res = ESPEJOS.map((y) => y.split(':')[1] - 1);
  return {
    juego,
    r: r - 1,
    num: i + 1,
    opciones: 3,
    espejo: n,
    T: espejo.ACLARA,
    fin: espejo.RONDA,
    notas: [1.1, 1.25, 1.4],
    js: `const RES = ${JSON.stringify(res)};${espejo.js}
{ const todo = window.at; window.at = t => todo(${espejo.INICIO + n * espejo.RONDA} + Math.min(t, ${espejo.RONDA - 0.01})); }
document.body.style.background = 'radial-gradient(circle at 960px 465px, #2a1a4a 0, #0e0c14 62%)';`,
  };
});
// La media de aciertos por azar sale de las opciones de cada ronda.
const media = rondas.reduce((s, e) => s + 1 / e.opciones, 0),
  desvio = Math.sqrt(rondas.reduce((s, e) => s + (1 / e.opciones) * (1 - 1 / e.opciones), 0));
const bajo = Math.ceil(media - desvio),
  alto = Math.floor(media + desvio),
  raro = Math.ceil(media + 3 * desvio);
const final = cartel(
  16,
  '#4b2a7b',
  `¿Cuántos acertaste? Por azar se aciertan unas ${Math.round(media)} de ${rondas.length}. Escribe tu puntaje en los comentarios. Y recuerda. Es un juego para divertirse, no predice el futuro.`,
  texto([
    ['grande', '¿Cuántos acertaste?', 'top:70px;font-size:104px', 0],
    ['fila', `<b>0 a ${bajo - 1}</b>Hoy la suerte estaba de paseo`, 'top:255px', 0.8],
    ['fila', `<b>${bajo} a ${alto}</b>Lo que suele dar el azar`, 'top:365px', 1.5],
    ['fila', `<b>${alto + 1} a ${raro - 1}</b>Por encima de lo habitual`, 'top:475px', 2.2],
    ['fila', `<b>${raro} o más</b>¡Muy poco frecuente!`, 'top:585px', 2.9],
    [
      'linea',
      `Por azar se aciertan unas ${Math.round(media)} de ${rondas.length}`,
      'top:725px;font-size:38px',
      3.8,
    ],
    ['linea', '<b style="color:#ff8a66">Escribe tu puntaje en los comentarios</b>', 'top:800px', 4.6],
    ['linea', 'Un juego para divertirse: no predice el futuro', 'top:890px;font-size:34px', 5.4],
  ]) + animar(),
);
const corte = SIMBOLOS.length + ESPEJOS.length;
const lista = [
  inicio,
  parte1,
  ...rondas.slice(0, SIMBOLOS.length),
  parteEspejo,
  ...rondas.slice(SIMBOLOS.length, corte),
  parte2,
  ...rondas.slice(corte),
  final,
];

// Voz: cada cartel tiene una frase y cada ronda dos (pregunta y respuesta), numeradas en orden.
const VOZ_PREGUNTA = 0.35,
  VOZ_RESPUESTA = 0.75;
let numero = 0;
lista.forEach((e) => (e.frases = e.cartel ? [numero++] : [numero++, numero++]));
const segundos = (i) =>
  VOZ
    ? Number(
        execFileSync('ffprobe', [
          ...['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0'],
          path.join(VOZ, i + '.wav'),
        ]),
      )
    : 0;
const cuadros = (s) => Math.round(s * FPS) / FPS;
lista.forEach((e) => {
  const largo = e.frases.map(segundos);
  if (e.cartel) e.dura = cuadros(Math.max(e.minimo, largo[0] + 1.1));
  else {
    // Se corta antes del cierre de cada corto: la invitación a comentar va solo al final.
    e.fin = Math.max(e.fin, e.T + VOZ_RESPUESTA + largo[1] + 0.6);
    e.dura = cuadros(e.fin - 0.05);
  }
});
let suma = 0;
lista.forEach((e) => ((e.inicio = suma), (suma = cuadros(suma + e.dura))));

const marco = (e) => `document.documentElement.style.cssText = '--fondo:${e.color}';
const DURA = ${e.dura}, entra = (e, t, d) => { const v = suave((t - d) / .6); e.style.opacity = v * (1 - lim((t - DURA + .4) / .3)); e.style.transform = 'translateY(' + (1 - v) * 40 + 'px)'; };
`;
function pagina(e) {
  const datos = e.cartel
    ? 'const T=0,FIN=0,R=0,MEZCLA=[1,2,3,4]'
    : `const T=${e.T},FIN=${e.fin},R=${e.r},MEZCLA=${JSON.stringify(mezcla())}`;
  return `<!DOCTYPE html><meta charset="utf-8"><style>${estilos(pathToFileURL(RAIZ).href)}${e.espejo >= 0 ? espejo.css : ''}${cssAncho}</style><body><script>{${dibujos}
{${datos},MARCA=${JSON.stringify(MARCA).replace(/</g, '\\u003c')},IMAGEN='';${comun}${e.cartel ? marco(e) : ''}${e.js}${e.cartel ? '' : adaptar(e.num, rondas.length, e.opciones)}}}</script>`;
}

(async () => {
  const VISTA = { width: 1920, height: 1080 },
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'recopilacion-'));
  const nav = await chromium.launch();
  try {
    if (args.includes('--guion')) {
      // La pregunta y la respuesta se leen de los títulos de cada ronda.
      const p = await nav.newPage({ viewport: VISTA }),
        frases = [];
      for (const e of lista) {
        if (e.cartel) {
          frases.push(e.voz[0]);
          continue;
        }
        fs.writeFileSync(path.join(tmp, 'p.html'), pagina(e));
        await p.goto(pathToFileURL(path.join(tmp, 'p.html')).href);
        const t = await p.evaluate(() => [...document.querySelectorAll('.titulo')].map((x) => x.textContent)),
          k = e.espejo >= 0 ? 1 + 2 * e.espejo : 0;
        frases.push(
          ...t
            .slice(k, k + 2)
            .map((x) => (x === 'La más difícil' ? x + '. ¿Qué ves?' : x + (/[.?]$/.test(x) ? '' : '.'))),
        );
      }
      // Las frases muy cortas se dicen más completas, para que se entiendan bien.
      const dicho = (x) =>
        x
          .replace('elegirá?', 'va a elegir el péndulo?')
          .replace(/ el (\d)\.$/, ' el número $1.')
          .replace('Era el ojo.', 'Lo que se escondía era un ojo.')
          .replace('Cayó en el búho.', 'Cayó del lado del búho.')
          .replace('¿Gato o búho?', '¿Será el gato, o será el búho?');
      console.log(JSON.stringify(frases.map(dicho)));
      return;
    }
    if (PRUEBA) {
      const p = await nav.newPage({ viewport: VISTA });
      p.on('pageerror', (x) => console.error(x.message));
      for (const [i, e] of lista.entries()) {
        fs.writeFileSync(path.join(tmp, 'p.html'), pagina(e));
        await p.goto(pathToFileURL(path.join(tmp, 'p.html')).href);
        await p.evaluate(
          async (t) => {
            window.at(t);
            await Promise.all([...document.fonts].map((f) => f.load()));
            await new Promise((r) => setTimeout(r, 60));
            window.at(t);
          },
          e.cartel ? e.dura - 0.6 : i % 2 ? e.T - 2.2 : e.T + 1.6,
        );
        await p.screenshot({ path: path.join(PRUEBA, String(i).padStart(2, '0') + '.png') });
      }
      return;
    }
    fs.mkdirSync(SALIDA, { recursive: true });
    const cola = [...lista.entries()];
    await Promise.all(
      [0, 1, 2].map(async () => {
        for (let x; (x = cola.shift());) {
          const [i, e] = x,
            d = path.join(tmp, String(i)),
            total = Math.round(e.dura * FPS);
          fs.mkdirSync(d);
          fs.writeFileSync(path.join(d, 'v.html'), pagina(e));
          await capturar(nav, path.join(d, 'v.html'), total, d, VISTA, 2);
          await correr('ffmpeg', [
            '-y',
            '-loglevel',
            'error',
            '-framerate',
            String(FPS),
            '-i',
            path.join(d, '%04d.jpg'),
            ...CODEC,
            path.join(tmp, i + '.mp4'),
          ]);
          fs.rmSync(d, { recursive: true });
          console.log(`Escena ${i + 1} de ${lista.length}`);
        }
      }),
    );
    fs.writeFileSync(path.join(tmp, 'mp4.txt'), lista.map((_, i) => `file '${i}.mp4'`).join('\n'));
    const destino = path.join(SALIDA, 'recopilacion-youtube.mp4'),
      wav = path.join(tmp, 'pista.wav');
    const partes = [inicio, parteEspejo, parte2, final].map((e) => e.inicio);
    const eventos = {
      dura: suma,
      partes,
      rondas: rondas.map((e) => ({
        a: e.inicio,
        T: e.inicio + e.T,
        notas: e.notas.map((x) => e.inicio + x),
        tono: e.tono || 0,
        espejo: e.espejo >= 0,
      })),
      voz: VOZ
        ? lista.flatMap((e) =>
            e.frases.map((n, k) => [
              path.resolve(VOZ, n + '.wav'),
              e.inicio + (e.cartel ? 0.5 : k ? e.T + VOZ_RESPUESTA : VOZ_PREGUNTA),
            ]),
          )
        : [],
    };
    fs.writeFileSync(path.join(tmp, 'eventos.json'), JSON.stringify(eventos));
    execFileSync(
      'python3',
      [path.join(__dirname, 'musica_recopilacion.py'), path.join(tmp, 'eventos.json'), wav],
      {
        stdio: 'inherit',
      },
    );
    execFileSync(
      'ffmpeg',
      [
        ...[
          '-y',
          '-loglevel',
          'error',
          '-f',
          'concat',
          '-safe',
          '0',
          '-i',
          path.join(tmp, 'mp4.txt'),
          '-i',
          wav,
        ],
        ...['-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', 'loudnorm=I=-15:TP=-1.5:LRA=11'],
        ...['-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', destino],
      ],
      { stdio: 'inherit' },
    );
    // Capítulos para la descripción de YouTube (cada uno debe durar 10 s o más).
    const hora = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
    const caps = ['0:00 Cómo jugar'];
    for (const [i, e] of lista.entries()) {
      const antes = lista[i - 1];
      if (e === final) caps.push(`${hora(e.inicio)} ¿Cuántos acertaste?`);
      if (!e.num) continue;
      const nueva =
        antes === parteEspejo ? 'Parte 2 · El espejo: ' : antes === parte2 ? 'Parte 3 · El péndulo: ' : '';
      caps.push(`${hora(nueva ? antes.inicio : e.inicio)} ${nueva || `Ronda ${e.num}: `}${NOMBRES[e.juego]}`);
    }
    fs.writeFileSync(path.join(SALIDA, 'recopilacion-capitulos.txt'), caps.join('\n') + '\n');
    console.log('Listo:', destino, `${suma.toFixed(1)} s`);
  } finally {
    await nav.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((x) => {
  console.error(x.message);
  process.exitCode = 1;
});
