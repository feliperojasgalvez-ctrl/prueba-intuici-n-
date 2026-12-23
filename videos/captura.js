// Piezas comunes a generar.js y recopilacion.js: dibujos del juego y captura de fotogramas.
const { randomInt } = require('crypto');
const fs = require('fs'),
  path = require('path');
const { pathToFileURL } = require('url');

const FPS = 30,
  PAGINAS = 4,
  RAIZ = path.join(__dirname, '..'),
  SALIDA = path.join(__dirname, 'salida');
const CODEC = (
  '-vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p -c:v libx264 -crf 17 -preset veryfast ' +
  '-colorspace bt709 -color_primaries bt709 -color_trc bt709'
).split(' ');

const fuente = fs.readFileSync(path.join(RAIZ, 'juego.js'), 'utf8');
const corte = fuente.search(/\n\s*const M = \{/);
if (corte < 0) throw new Error('No encuentro los dibujos en juego.js: ¿cambió su estructura?');
const dibujos = fuente.slice(fuente.indexOf('{') + 1, corte);

function mezcla() {
  const m = [1, 2, 3, 4];
  for (let i = 3; i; i--) {
    const j = randomInt(i + 1);
    [m[i], m[j]] = [m[j], m[i]];
  }
  return m;
}

// Guarda en tmp los fotogramas 0000.jpg, 0001.jpg... de una escena.
async function capturar(nav, html, total, tmp, viewport, paginas = PAGINAS) {
  await Promise.all(
    Array.from({ length: paginas }, async (_, w) => {
      const p = await nav.newPage({ viewport });
      const errores = [];
      p.on('pageerror', (x) => errores.push(x.message));
      await p.goto(pathToFileURL(html).href);
      if (errores.length) throw new Error(errores.join('; '));
      await p.evaluate(async () => {
        window.at(0);
        await Promise.all([...document.fonts].map((f) => f.load()));
        await Promise.all([...document.images].map((i) => i.decode()));
      });
      let previo, anterior;
      for (let n = w; n < total; n += paginas) {
        const estado = await p.evaluate((t) => (window.at(t), document.body.innerHTML), n / FPS);
        const foto = path.join(tmp, String(n).padStart(4, '0') + '.jpg');
        // Si nada cambió desde la captura anterior de esta página, se reutiliza.
        if (estado === previo) fs.copyFileSync(anterior, foto);
        else await p.screenshot({ path: foto, type: 'jpeg', quality: 97 });
        [previo, anterior] = [estado, foto];
      }
      await p.close();
    }),
  );
}

module.exports = { FPS, RAIZ, SALIDA, CODEC, dibujos, mezcla, capturar };
