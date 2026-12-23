// Une 24 rondas (12 de símbolos y 12 de péndulo) en un video horizontal para YouTube, con marcador y capítulos.
// Uso: node videos/recopilacion.js [--marca "Refugio Arcano"]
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
const correr = promisify(execFile);

const args = process.argv.slice(2),
  valor = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : '');
const MARCA = valor('--marca') || 'Refugio Arcano',
  PRUEBA = valor('--prueba');

// Los mismos resultados que en los videos cortos.
const SIMBOLOS = [
  'simbolo:1',
  'numeros:2',
  'colores:2',
  'luna:2',
  'planetas:3',
  'jardin:2',
  'elementos:1',
  'objetos:3',
  'cielo:2',
  'formas:2',
  'animales:3',
  'clasico:5',
];
const PENDULOS = [
  'pendulo:2',
  'pendulo-gato-buho:1',
  'pendulo-colores:2',
  'pendulo-sol-luna:2',
  'pendulo-numeros:1',
  'pendulo-planetas:3',
  'pendulo-fuego-agua:2',
  'pendulo-jardin:2',
  'pendulo-simbolos:4',
  'pendulo-objetos:1',
  'pendulo-formas:2',
  'pendulo-copas:3',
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
const azar = crear('panel', 'POR AZAR<b class=m>1 de ${n}</b>acierta', 'left:1430px'), punto = crear('panel', '¿ACERTASTE?<b class="m mas">+1</b>punto', 'left:1430px');
const escena = window.at;
window.at = t => { escena(t); const v = lim((t - T - 1) / .3); azar.style.opacity = 1 - v; punto.style.opacity = v; punto.style.transform = 'scale(' + (.85 + .15 * v) + ')'; };`;

const cartel = (dura, color, js) => ({
  dura,
  cartel: true,
  js: `document.documentElement.style.cssText = '--fondo:${color}';
const DURA = ${dura}, entra = (e, t, d) => { const v = suave((t - d) / .6); e.style.opacity = v * (1 - lim((t - DURA + .4) / .3)); e.style.transform = 'translateY(' + (1 - v) * 40 + 'px)'; };
${js}`,
});
const abanico = `const fila = [SY[1][1], reverso, SY[0][1], reverso, SY[4][1]].map((s, i) => crear('carta', s, 'left:' + (510 + i * 185) + 'px;top:' + (600 + Math.abs(i - 2) * 18) + 'px;width:170px;height:238px;rotate:' + (i - 2) * 5 + 'deg'));`;
const texto = (piezas) => `const E = ${JSON.stringify(piezas)}.map(p => [crear(p[0], p[1], p[2]), p[3]]);`;
const animar = (extra = '') => `window.at = t => { E.forEach(([e, d]) => entra(e, t, d)); ${extra} };`;

const inicio = cartel(
  7,
  '#4b2a7b',
  abanico +
    texto([
      ['grande', '¿Cuánta intuición tienes?', 'top:170px', 0],
      ['linea', '24 rondas · 5 segundos para elegir en cada una', 'top:350px', 0.8],
      ['linea', '<b style="color:#ff8a66">Lleva la cuenta de tus aciertos</b>', 'top:425px', 1.6],
    ]) +
    animar('fila.forEach((c, i) => entra(c, t, .3 + i * .15))'),
);
const parte1 = cartel(
  4,
  '#16224a',
  texto([
    ['linea', 'PARTE 1', 'top:350px;letter-spacing:.2em', 0],
    ['grande', 'Cartas ocultas', 'top:430px', 0.2],
    ['linea', 'Elige antes de que la carta se abra', 'top:600px', 0.7],
  ]) + animar(),
);
const parte2 = cartel(
  6,
  '#0e0c14',
  texto([
    ['linea', 'PARTE 2', 'top:300px;letter-spacing:.2em', 0],
    ['grande', 'El péndulo', 'top:380px', 0.2],
    ['linea', 'Elige antes de que el péndulo caiga', 'top:550px', 0.7],
    ['linea', '<b style="color:#ff8a66">¿Cuántos puntos llevas hasta ahora?</b>', 'top:650px', 1.6],
  ]) + animar(),
);

const rondas = [...SIMBOLOS, ...PENDULOS].map((x, i) => {
  const [juego, r] = x.split(':'),
    e = escenas[juego];
  // Se corta antes del cierre de cada corto: la invitación a comentar va solo al final.
  return { ...e, juego, r: r - 1, dura: Math.round((e.fin - 0.05) * FPS) / FPS, num: i + 1 };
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
const lista = [inicio, parte1, ...rondas.slice(0, 12), parte2, ...rondas.slice(12), final];

function pagina(e) {
  const datos = e.cartel
    ? 'const T=0,FIN=0,R=0,MEZCLA=[1,2,3,4]'
    : `const T=${e.T},FIN=${e.fin},R=${e.r},MEZCLA=${JSON.stringify(mezcla())}`;
  return `<!DOCTYPE html><meta charset="utf-8"><style>${estilos(pathToFileURL(RAIZ).href)}${cssAncho}</style><body><script>{${dibujos}
{${datos},MARCA=${JSON.stringify(MARCA).replace(/</g, '\\u003c')},IMAGEN='';${comun}${e.js}${e.cartel ? '' : adaptar(e.num, rondas.length, e.opciones)}}}</script>`;
}

(async () => {
  const VISTA = { width: 1920, height: 1080 },
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'recopilacion-'));
  const nav = await chromium.launch();
  try {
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
          const m = e.cartel
            ? { dura: e.dura, T: e.dura + 10, fin: e.dura + 10, notas: [] }
            : { dura: e.dura, T: e.T, fin: e.dura - 1.6, notas: e.notas, tono: e.tono };
          await correr('python3', [
            path.join(__dirname, 'musica.py'),
            JSON.stringify(m),
            path.join(d, 'v.wav'),
          ]);
          // Los carteles suenan algo más bajo que las rondas; el largo se ajusta al número exacto de fotogramas.
          await correr('ffmpeg', [
            '-y',
            '-loglevel',
            'error',
            '-i',
            path.join(d, 'v.wav'),
            '-af',
            `volume=${e.cartel ? -5 : 0}dB,apad,atrim=end_sample=${(total * 48000) / FPS}`,
            path.join(tmp, i + '.wav'),
          ]);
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
    for (const x of ['mp4', 'wav'])
      fs.writeFileSync(path.join(tmp, x + '.txt'), lista.map((_, i) => `file '${i}.${x}'`).join('\n'));
    const destino = path.join(SALIDA, 'recopilacion-youtube.mp4'),
      une = (x) => ['-f', 'concat', '-safe', '0', '-i', path.join(tmp, x + '.txt')];
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-loglevel',
        'error',
        ...une('mp4'),
        ...une('wav'),
        '-map',
        '0:v',
        '-map',
        '1:a',
        '-c:v',
        'copy',
        '-af',
        'loudnorm=I=-15:TP=-1.5:LRA=11',
        '-c:a',
        'aac',
        '-b:a',
        '256k',
        '-ar',
        '48000',
        '-movflags',
        '+faststart',
        destino,
      ],
      { stdio: 'inherit' },
    );
    // Capítulos para la descripción de YouTube (cada uno debe durar 10 s o más).
    let t = 0;
    const caps = ['0:00 Cómo jugar'];
    lista.forEach((e) => {
      if (e === parte2 || (e.num && e.num !== 13))
        caps.push(
          `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')} ${e === parte2 ? 'Parte 2 · ' + 'El péndulo: ' + NOMBRES[rondas[12].juego] : `Ronda ${e.num}: ${NOMBRES[e.juego]}`}`,
        );
      if (e === final)
        caps.push(`${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')} ¿Cuántos acertaste?`);
      t += e.dura;
    });
    fs.writeFileSync(path.join(SALIDA, 'recopilacion-capitulos.txt'), caps.join('\n') + '\n');
    console.log('Listo:', destino, `${t.toFixed(1)} s`);
  } finally {
    await nav.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((x) => {
  console.error(x.message);
  process.exitCode = 1;
});
