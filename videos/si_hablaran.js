// Reel «Si las cartas del tarot hablaran»: diez arcanos dicen una frase, cada uno con su voz.
// Uso: node videos/si_hablaran.js --guion ef_dora|em_alex | python3 videos/voz.py modelos base_<voz> <voz>
//      node videos/si_hablaran.js --voces base_ef_dora base_em_alex salida   (reparte y transforma las voces)
//      node videos/si_hablaran.js --voz salida --cartas videos/cartas [--prueba carpeta]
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
  VOZ = valor('--voz'),
  CARTAS = valor('--cartas');
const FONDOS = { m: '#4b2a7b', a: '#16224a', n: '#0e0c14' };
// [arcano, nombre, frase, voz, semitonos (0 = sin transformar), sombra, fondo]
const PERSONAJES = [
  [0, 'El Loco', 'Tú salta. Ya veremos dónde caemos.', 'em_alex', 0, 0, 'm'],
  [1, 'El Mago', 'Ya tienes todo lo que necesitas. Empieza.', 'em_alex', -1.5, 0.1, 'a'],
  [3, 'La Emperatriz', 'Descansa. Las flores no crecen a gritos.', 'ef_dora', 0, 0, 'm'],
  [9, 'El Ermitaño', 'No estoy triste. Solo necesito silencio.', 'em_alex', -3, 0.2, 'a'],
  [8, 'La Fuerza', 'Yo no le grité al león. Le hablé con calma.', 'ef_dora', -1, 0.05, 'm'],
  [12, 'El Colgado', 'Prueba a mirarlo al revés.', 'em_alex', 1, 0, 'a'],
  [2, 'La Sacerdotisa', 'Tú ya sabes la respuesta. Escúchate.', 'ef_dora', -2.5, 0.25, 'n'],
  [16, 'La Torre', 'Lo que se cayó, ya estaba roto.', 'em_alex', -4.5, 0.4, 'n'],
  [18, 'La Luna', 'No todo lo que temes es real.', 'ef_dora', -3, 0.3, 'a'],
  [13, 'La Muerte', 'No vengo por ti. Vengo por lo que ya terminó.', 'em_alex', -5, 0.45, 'n'],
];
const HABLAN = [
  ['Si las cartas del tarot hablaran, ¿qué te dirían?', 'ef_dora', 0, 0],
  ...PERSONAJES.map((p) => p.slice(2, 6)),
  ['¿Cuál te habló a ti? Escríbeme su número en los comentarios.', 'ef_dora', 0, 0],
];
if (args.includes('--guion')) {
  console.log(JSON.stringify(HABLAN.filter((h) => h[1] === valor('--guion')).map((h) => h[0])));
  process.exit();
}
if (args.includes('--voces')) {
  const [dora, alex, salida] = args.slice(args.indexOf('--voces') + 1),
    n = { ef_dora: 0, em_alex: 0 };
  fs.mkdirSync(salida, { recursive: true });
  HABLAN.forEach(([, voz, semis, sombra], i) => {
    const origen = path.join(voz === 'ef_dora' ? dora : alex, n[voz]++ + '.wav');
    if (!semis) return fs.copyFileSync(origen, path.join(salida, i + '.wav'));
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'voz-'));
    fs.copyFileSync(origen, path.join(t, i + '.wav'));
    execFileSync(process.env.PYTHON || 'python3', [
      path.join(__dirname, 'voz_misteriosa.py'),
      t,
      salida,
      String(semis),
      String(sombra),
    ]);
    fs.rmSync(t, { recursive: true });
  });
  process.exit();
}
// Volumen de cada frase en cada fotograma: la carta se mueve cuando habla.
const energia = HABLAN.map((_, i) => {
  if (!VOZ) return Array(75).fill(0.5);
  const b = execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-i',
    path.join(VOZ, i + '.wav'),
    '-ac',
    '1',
    '-ar',
    '12000',
    '-f',
    'f32le',
    '-',
  ]);
  const x = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)),
    n = 12000 / FPS,
    e = [];
  for (let k = 0; k < x.length; k += n)
    e.push(Math.sqrt(x.subarray(k, k + n).reduce((s, v) => s + v * v, 0) / n));
  const m = Math.max(...e);
  return e.map((v) => +(v / m).toFixed(3));
});
const largo = energia.map((e) => e.length / FPS),
  ANTES = 0.6;
const cuadros = (s) => Math.round(s * FPS) / FPS;
const inicios = [0];
HABLAN.forEach((_, i) => inicios.push(cuadros(inicios[i] + (i ? ANTES : 0.3) + largo[i] + (i ? 0.45 : 0.4))));
const FIN = inicios[HABLAN.length - 1],
  DURA = cuadros(FIN + Math.max(6, 0.4 + largo.at(-1) + 1.6));
const cuando = HABLAN.map((_, i) => inicios[i] + (i === 0 ? 0.3 : i === HABLAN.length - 1 ? 0.4 : ANTES));

const css = `
.marca{top:226px}
.foto{position:absolute;border-radius:22px;overflow:hidden;background:#efe6d2;border:9px solid #fbf3e6;box-shadow:0 20px 0 #0005}
.foto img{display:block;width:100%;height:100%;object-fit:cover}
.foto .carta{position:absolute;inset:0;border-radius:0;box-shadow:none}
.globo{position:absolute;left:90px;width:900px;top:300px;height:300px;border-radius:52px;background:#fbf3e6;color:#2a1348;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 48px}
.globo:after{content:'';position:absolute;left:414px;bottom:-44px;border:36px solid transparent;border-top:46px solid #fbf3e6;border-bottom:0}
.globo small{font:700 36px/1 Qu;color:#b0532e;margin-bottom:18px}
.globo p{font:600 62px/1.12 Fr;text-wrap:balance}
.gancho{position:absolute;left:80px;width:920px;top:300px;text-align:center;font:600 98px/1.06 Fr;text-wrap:balance}
.puntos{position:absolute;width:170px;height:100px;border-radius:50px;background:#fbf3e6;color:#2a1348;text-align:center;font:700 80px/64px Qu}
.nombre{position:absolute;width:180px;text-align:center;font:700 27px/1.1 Qu}
.num{position:absolute;width:56px;height:56px;border-radius:50%;background:#ff8a66;color:#2a1348;font:700 34px/56px Qu;text-align:center}`;
const foto = (n) =>
  pathToFileURL(path.resolve(CARTAS || path.join(__dirname, 'cartas'), String(n).padStart(2, '0') + '.jpg'))
    .href;
const js = `
const P = ${JSON.stringify(PERSONAJES.map((p) => [foto(p[0]), p[1], p[2], FONDOS[p[6]]]))}, INI = ${JSON.stringify(inicios)}, E = ${JSON.stringify(energia)}, L = ${JSON.stringify(largo)}, FIN = ${FIN};
const cara = s => '<img src="' + s + '">';
const marco = (s, x, y, w, giro) => crear('foto', cara(s), 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + Math.round(w * 1.66) + 'px;rotate:' + giro + 'deg');
const voz = (i, t) => { const e = E[i], k = t * ${FPS}, a = Math.floor(k); if (a < 0 || a >= e.length) return 0; let s = 0; for (let j = -2; j <= 2; j++) s += e[Math.max(0, Math.min(e.length - 1, a + j))]; return s / 5; };
// Entrada: el título y tres cartas que «murmuran».
const gancho = crear('gancho', 'Si las cartas del tarot hablaran…');
const trio = [[P[0][0], 70, 850, 300, -8], [P[8][0], 385, 790, 310, 0], [P[9][0], 710, 850, 300, 8]].map(a => marco(...a));
const murmullos = [[90, 700], [455, 640], [815, 700]].map(([x, y]) => crear('puntos', '…', 'left:' + x + 'px;top:' + y + 'px'));
// Cada personaje.
const actos = P.map(p => {
  const f = marco(p[0], 290, 660, 500, 0), dorso = crear('carta', reverso), g = crear('globo', '<small>' + p[1] + '</small><p>' + p[2].split(' ').map(w => '<span>' + w + '</span>').join(' ') + '</p>');
  dorso.querySelector('svg').setAttribute('preserveAspectRatio', 'none'); // que cubra la carta entera
  f.append(dorso);
  return { f, dorso, g, w: [...g.querySelectorAll('span')], letras: p[2].length };
});
// Cierre: las diez cartas con su número.
const cierre = crear('gancho', '¿Cuál te habló a ti?', 'top:290px;font-size:84px');
const mini = P.map((p, i) => { const x = 62 + (i % 5) * 193, y = 450 + Math.floor(i / 5) * 440; return [marco(p[0], x, y, 180, 0), crear('nombre', p[1], 'left:' + x + 'px;top:' + (y + 316) + 'px'), crear('num', i + 1, 'left:' + (x - 12) + 'px;top:' + (y - 18) + 'px')]; });
mini.forEach(m => { m[0].style.borderWidth = '5px'; m[0].style.borderRadius = '14px'; m[0].style.boxShadow = '0 9px 0 #0005'; });
const pista = crear('pie', 'Escribe su número en los comentarios', 'top:1370px;color:#ffb39b');
const ver = (e, v) => { e.style.opacity = v; e.style.visibility = v > 0 ? '' : 'hidden'; };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
window.at = t => {
  let i = INI.findIndex((a, k) => t >= a && t < (INI[k + 1] ?? 1e9)); if (t >= FIN) i = P.length + 1;
  const fondo = k => k < 1 || k > P.length ? '#4b2a7b' : P[k - 1][3], m = lim((t - INI[i]) / .4), A = rgb(fondo(i - 1)), B = rgb(fondo(i));
  document.documentElement.style.setProperty('--fondo', 'rgb(' + A.map((a, j) => Math.round(a + (B[j] - a) * m)) + ')');
  const g = i == 0 ? 1 - lim((t - INI[1] + .3) / .3) : 0;
  ver(gancho, g); trio.forEach((c, k) => { ver(c, g); c.style.transform = 'translateY(' + Math.sin(t * 3 + k * 2) * 8 + 'px)'; });
  murmullos.forEach((c, k) => { ver(c, g * suave((t - .5 - k * .35) / .3)); c.style.transform = 'scale(' + (1 + .07 * Math.sin(t * 7 + k * 2)) + ')'; });
  actos.forEach((o, k) => {
    const a = INI[k + 1], s = t - a, sale = lim((t - INI[k + 2] + .22) / .22), dentro = i == k + 1 ? 1 : 0;
    ver(o.f, dentro ? 1 - sale : 0); ver(o.g, dentro ? suave((s - .42) / .25) * (1 - sale) : 0);
    if (!dentro) return;
    const f = lim(s / .5), v = voz(k + 1, s - ${ANTES});
    o.dorso.style.visibility = f < .5 ? '' : 'hidden';
    o.f.style.transform = 'translateX(' + -260 * sale ** 2 + 'px) translateY(' + (60 * (1 - suave(s / .4)) - 16 * v) + 'px) rotate(' + (Math.sin(s * 9) * 1.6 * v - 6 * sale) + 'deg) scale(' + giro(f) * (1 + .035 * v) + ',' + (1 + .035 * v) + ')';
    o.g.style.transform = 'scale(' + (.85 + .15 * suave((s - .42) / .25) + .012 * v) + ')';
    // Las palabras aparecen al ritmo de la voz.
    let n = 0; o.w.forEach(w => { w.style.opacity = lim((s - ${ANTES} + .1 - (L[k + 1] - .55) * n / o.letras) / .12); n += w.textContent.length + 1; });
  });
  ver(cierre, suave((t - FIN - .1) / .4)); ver(pista, suave((t - FIN - 1.8) / .4));
  mini.forEach((m, k) => { const v = suave((t - FIN - .3 - k * .09) / .35); m.forEach(e => { ver(e, v); e.style.transform = 'translateY(' + (1 - v) * 40 + 'px)'; }); });
};`;

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hablan-')),
    VISTA = { width: 1080, height: 1920 },
    html = path.join(tmp, 'v.html');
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
      let n = 0;
      for (const t of [1.6, ...PERSONAJES.map((_, i) => inicios[i + 2] - 0.4), DURA - 0.5]) {
        await p.evaluate(async (t) => {
          window.at(t);
          await Promise.all([...document.fonts].map((f) => f.load()));
          await Promise.all([...document.images].map((i) => i.decode()));
        }, t);
        await p.screenshot({ path: path.join(PRUEBA, n++ + '.png') });
      }
      console.log(DURA.toFixed(1) + ' s');
      return;
    }
    fs.mkdirSync(SALIDA, { recursive: true });
    await capturar(nav, html, Math.round(DURA * FPS), tmp, VISTA);
    const eventos = (muda) => ({
      dura: DURA,
      partes: [0, FIN],
      rondas: [],
      secciones: [
        [0, 'cartas', 0],
        [inicios[4], 'cartas', 1],
        [inicios[7], 'oscuro', 0],
        [FIN, 'cierre', 0],
      ],
      golpes: PERSONAJES.map((_, i) => [inicios[i + 1] + 0.2, i > 5]),
      voz: VOZ && !muda ? cuando.map((t, i) => [path.resolve(VOZ, i + '.wav'), t]) : [],
    });
    // Se guardan dos videos con la misma imagen: con voz y sin ella, para añadir otra desde la app.
    for (const muda of VOZ ? [false, true] : [true]) {
      fs.writeFileSync(path.join(tmp, 'e.json'), JSON.stringify(eventos(muda)));
      const wav = path.join(tmp, 'v.wav'),
        destino = path.join(SALIDA, `si-las-cartas-hablaran${muda ? '-sin-voz' : ''}.mp4`);
      execFileSync(
        'python3',
        [path.join(__dirname, 'musica_recopilacion.py'), path.join(tmp, 'e.json'), wav],
        {
          stdio: 'inherit',
        },
      );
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
    }
  } finally {
    await nav.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((x) => {
  console.error(x.message);
  process.exitCode = 1;
});
