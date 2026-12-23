// Genera los videos verticales. Uso: node videos/generar.js [juego[:resultado]] ...   (ver README.md)
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const { randomInt } = require('crypto');
const fs = require('fs'),
  os = require('os'),
  path = require('path');
const { pathToFileURL } = require('url');
const { escenas, comun, estilos } = require('./escenas');
const { FPS, RAIZ, SALIDA, CODEC, dibujos, mezcla, capturar } = require('./captura');

const args = process.argv.slice(2);
function opcion(nombre) {
  const i = args.indexOf(nombre);
  if (i < 0) return '';
  const valor = (args.splice(i, 2)[1] || '').trim();
  if (!valor || valor.startsWith('--')) throw new Error(`${nombre} necesita un valor`);
  return valor;
}
const marca = opcion('--marca'),
  cartas = opcion('--cartas');
if (marca.length > 40) throw new Error('--marca admite hasta 40 caracteres');
const sufijo = (cartas ? '-original' : '') + (marca ? '-marca' : '');

const pedidos = (args.length ? args : ['simbolo', 'luna', 'pendulo', 'arcano']).map((x) => {
  const [juego, valor] = x.split(':'),
    e = Object.hasOwn(escenas, juego) && escenas[juego];
  const base = juego === 'arcano' ? 0 : 1; // los arcanos van de 0 a 21; el resto se numera desde 1
  if (!e) throw new Error(`Juego desconocido: ${juego}. Opciones: ${Object.keys(escenas).join(', ')}`);
  const r = valor === undefined ? randomInt(e.opciones) : Number(valor) - base;
  if (valor === '' || !Number.isInteger(r) || r < 0 || r >= e.opciones)
    throw new Error(`${juego}: el resultado va de ${base} a ${e.opciones - 1 + base}`);
  return { juego, e, r, nombre: `${juego}-${r + base}` };
});

// Con --cartas, los arcanos usan las imágenes 00.jpg a 21.jpg de esa carpeta.
function imagen(juego, r) {
  if (!cartas || juego !== 'arcano') return '';
  const f = path.resolve(cartas, String(r).padStart(2, '0') + '.jpg');
  if (!fs.existsSync(f)) throw new Error('Falta la imagen ' + f);
  return pathToFileURL(f).href;
}

async function video(nav, { juego, e, r, nombre }) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'video-'));
  try {
    const html = path.join(tmp, 'v.html'),
      wav = path.join(tmp, 'v.wav'),
      total = Math.round(e.dura * FPS);
    const datos = `const T=${e.T},FIN=${e.fin},R=${r},MEZCLA=${JSON.stringify(mezcla())},MARCA=${JSON.stringify(marca).replace(/</g, '\\u003c')},IMAGEN=${JSON.stringify(imagen(juego, r))};`;
    fs.writeFileSync(
      html,
      `<!DOCTYPE html><meta charset="utf-8"><style>${estilos(pathToFileURL(RAIZ).href)}</style>
<body><script>{${dibujos}\n{${datos}${comun}${e.js}}}</script>`,
    );
    await capturar(nav, html, total, tmp, { width: 1080, height: 1920 });
    const { js, opciones, ...tiempos } = e;
    execFileSync('python3', [path.join(__dirname, 'musica.py'), JSON.stringify(tiempos), wav], {
      stdio: 'inherit',
    });
    const destino = path.join(SALIDA, nombre + sufijo + '.mp4');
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
    console.log('Listo:', path.relative(process.cwd(), destino));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

(async () => {
  fs.mkdirSync(SALIDA, { recursive: true });
  const nav = await chromium.launch();
  try {
    for (const p of pedidos) await video(nav, p);
  } finally {
    await nav.close();
  }
})().catch((x) => {
  console.error(x.message);
  process.exitCode = 1;
});
