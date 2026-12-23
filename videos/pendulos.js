// Videos de péndulo con temáticas. Cada uno toma cartas de un mazo de mazos.js (o define las suyas).
const { mazos, caja } = require('./mazos');

const MORADO = ['#4b2a7b', '#2a1348'];
const AZUL = ['#16224a', '#080f26'];
const NEGRO = ['#0e0c14', '#3b3353'];

// La semilla: cada copa se levanta al revelar (el quinto dato es la carta ganadora; el sexto, la vacía).
const copa = (alto, semilla) =>
  `'<rect x=20 y=98 width=60 height=5 rx=2.5 fill="' + P + '"/>'` +
  (semilla ? ` + ci(50, 91, 7, A)` : '') +
  ` + '<g transform="translate(50 ${64 - alto})">' + pa('M-24 34Q-26-10 0-10T24 34Z', L) + ci(0, -13, 4.5, Y) + '</g>'`;
const copas = `[1, 2, 3].map(n => ['Copa ' + n, 'Estaba en la copa ' + n, ${copa(0)}, null, null, ${copa(22, true)}, ${copa(22)}])`;

const temas = {
  'pendulo-sol-luna': { titulo: '¿Sol o Luna?', mazo: 'clasico', usa: [1, 0], color: MORADO, tono: 0 },
  'pendulo-gato-buho': { titulo: '¿Gato o búho?', mazo: 'animales', usa: [0, 1], color: AZUL, tono: 4 },
  'pendulo-fuego-agua': { titulo: '¿Fuego o agua?', mazo: 'elementos', usa: [0, 1], color: NEGRO, tono: -3 },
  'pendulo-colores': {
    titulo: '¿Qué color elegirá?',
    mazo: 'colores',
    usa: [0, 1, 3],
    color: NEGRO,
    tono: 2,
  },
  'pendulo-numeros': {
    titulo: '¿En qué número caerá?',
    mazo: 'numeros',
    usa: [0, 1, 2],
    color: AZUL,
    tono: -2,
  },
  'pendulo-jardin': {
    titulo: '¿Qué planta elegirá?',
    mazo: 'jardin',
    usa: [0, 1, 2],
    color: MORADO,
    tono: 1,
  },
  'pendulo-copas': {
    titulo: '¿Dónde está la semilla?',
    cartas: copas,
    usa: [0, 1, 2],
    color: MORADO,
    tono: 3,
  },
  'pendulo-formas': {
    titulo: '¿Qué forma elegirá?',
    mazo: 'formas',
    usa: [0, 1, 3, 4],
    color: AZUL,
    tono: 5,
  },
  'pendulo-simbolos': {
    titulo: '¿Qué símbolo elegirá?',
    mazo: 'clasico',
    usa: [3, 4, 0, 2],
    color: AZUL,
    tono: -2,
  },
  'pendulo-planetas': {
    titulo: '¿Qué planeta elegirá?',
    mazo: 'planetas',
    usa: [1, 2, 3, 4],
    color: NEGRO,
    tono: -4,
  },
  'pendulo-objetos': {
    titulo: '¿Qué objeto elegirá?',
    mazo: 'objetos',
    usa: [0, 1, 2, 3],
    color: MORADO,
    tono: -1,
  },
};

const js = (t) => `
document.documentElement.style.cssText = '--fondo:${t.color[0]};--sombra:${t.color[1]};--opcion:#ffffff2b';
${caja}
const TODAS = ${t.cartas || mazos[t.mazo].cartas}, MZ = ${JSON.stringify(t.usa)}.map(i => TODAS[i]), n = MZ.length;
const ANCHO = { 2: 300, 3: 256, 4: 212 }[n], PASO = { 2: 420, 3: 312, 4: 236 }[n], LETRA = { 2: 46, 3: 40, 4: 34 }[n];
const EJE = 565, BASE = 1045, x = i => (i - (n - 1) / 2) * PASO;
const cara = (c, d) => d || c[4] || sv(c[2], c[3] || C);
const ops = MZ.map((c, i) => crear('opcion', cara(c) + c[0],
  'top:' + BASE + 'px;width:' + ANCHO + 'px;left:' + (540 + x(i) - ANCHO / 2) + 'px;font-size:' + LETRA + 'px'));
const lienzo = crear('', '', 'position:absolute;inset:0');
const partes = [titulo('${t.titulo}', 0, T), titulo(MZ[R][1].replace(/^Era /, 'Cayó en '), T + .9, FIN - .3),
  titulo('¿Acertaste? Cuéntalo en los comentarios', FIN, 99),
  pie([['¿Hacia dónde crees que caerá?', .7, 3.2], ['Elige antes de que caiga', 3.5, 8.2], ['Juego de intuición', FIN, 99]]),
  cuenta(540, EJE)];
const vaiven = t => (13 + 9 * lim((t - 3) / 5)) * Math.cos(t * Math.PI / 1.2);
const destino = -Math.atan(x(R) / (BASE - EJE)) * 180 / Math.PI;
let abierta = false;
window.at = t => {
  partes.forEach(p => p(t));
  const s = Math.max(0, t - T), angulo = t < T ? vaiven(t) : destino + (vaiven(T) - destino) * Math.exp(-4.2 * s) * Math.cos(6.5 * s);
  const quieto = s > 2.2 ? destino : angulo;
  lienzo.innerHTML = '<svg viewBox="0 0 1080 1920"><g transform="translate(540 ' + EJE + ') rotate(' + quieto + ')">' +
    ln('M0 0V300', C, 6) + pa('M0 285L42 336L0 420L-42 336Z', A) + pa('M0 285L42 336L0 349Z', Y) + '</g>' + ci(540, EJE, 15, C) + '</svg>';
  if (MZ[0][5] && (t >= T + .7) !== abierta) {
    abierta = !abierta;
    ops.forEach((e, i) => { e.innerHTML = (abierta ? sv(MZ[i][i == R ? 5 : 6]) : cara(MZ[i])) + MZ[i][0]; });
  }
  ops.forEach((e, i) => {
    const a = suave((t - .25 - i * .15) / .45), r = lim((t - T - .9) / .3), ok = i == R;
    e.style.opacity = a * (ok ? 1 : 1 - .6 * r);
    e.style.transform = 'translateY(' + (1 - a) * 60 + 'px) scale(' + (ok ? 1 + .05 * r : 1) + ')';
    e.style.boxShadow = ok && r ? '0 0 0 ' + 9 * r + 'px #ff8a66' : 'none';
  });
};`;

const pendulos = Object.fromEntries(
  Object.entries(temas).map(([k, t]) => [
    k,
    {
      dura: 13.5,
      T: 8.5,
      fin: 11.4,
      notas: [0.25, 0.4, 0.55, 0.7].slice(0, t.usa.length),
      opciones: t.usa.length,
      tono: t.tono,
      js: js(t),
    },
  ]),
);
module.exports = { pendulos };
