const { mazos, caja } = require('./mazos');
const { pendulos } = require('./pendulos');

// Código que se ejecuta dentro del navegador. Cada escena define at(t), que dibuja el segundo t.
// Usa los dibujos de juego.js: SY (símbolos), AR (arcanos), back (reverso) y sus ayudantes.
const estilos = (raiz) => `
@font-face{font-family:Fr;font-weight:100 900;src:url(${raiz}/fuentes/fraunces.woff2)}
@font-face{font-family:Qu;font-weight:300 700;src:url(${raiz}/fuentes/quicksand.woff2)}
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1920px;overflow:hidden;background:var(--fondo,#4b2a7b);color:#fbf3e6;font-family:Qu}
svg{display:block;width:100%;height:100%}
.pendulo{position:absolute;left:60px;top:500px;width:960px;height:640px}
.titulo{position:absolute;left:90px;width:900px;top:235px;height:200px;display:flex;align-items:center;justify-content:center;text-align:center;font:600 84px/1.08 Fr;text-wrap:balance}
.carta{position:absolute;border-radius:9% / 6.5%;overflow:hidden;box-shadow:0 22px 0 var(--sombra,#2a1348)}
.numero{position:absolute;width:84px;height:84px;border-radius:50%;background:#fbf3e6;color:#3a1f63;font:700 50px/84px Qu;text-align:center}
.cuenta{position:absolute;width:220px;height:220px}
.cuenta b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:700 120px/1 Fr}
.pie{position:absolute;left:90px;width:900px;top:1570px;text-align:center;font-weight:700;font-size:44px;color:#e4d5f7}
.marca{position:absolute;left:0;width:1080px;top:160px;height:48px;display:flex;align-items:center;justify-content:center;gap:12px;font:700 34px/1 Qu;opacity:.62}
.marca svg{width:36px;height:36px;flex:none}
.lado{position:absolute;top:1235px;width:310px;height:150px;border-radius:28px;background:#6a4a96;font:700 50px/150px Qu;text-align:center}
.opcion{position:absolute;top:1240px;width:171px;background:var(--opcion,#6a4a96);border-radius:24px;padding:16px 12px 14px;text-align:center;font-weight:700;font-size:34px}
.opcion svg{height:auto;border-radius:14px;margin-bottom:10px}
.texto{position:absolute;left:110px;width:860px;text-align:center;font:600 46px/1.28 Qu;text-wrap:balance}
.texto b{display:block;color:#cdb5ee;font-weight:700;font-size:38px}`;

const comun = `
const lim = x => Math.max(0, Math.min(1, x)), suave = x => 1 - (1 - lim(x)) ** 3;
// El reverso del juego lleva una luna; aquí se quita para que no parezca una pista.
const reverso = back.replace(moon(48, 70, 15, C), '');
const visible = (t, a, b) => lim((t - a) / .3) * (1 - lim((t - b) / .25));
const crear = (clase, html = '', css = '') => {
  const d = document.createElement('div');
  d.className = clase; d.innerHTML = html; d.style.cssText = css;
  document.body.append(d);
  return d;
};
const titulo = (texto, desde, hasta) => {
  const d = crear('titulo', texto);
  return t => { d.style.opacity = desde ? visible(t, desde, hasta) : 1 - lim((t - hasta) / .25); };
};
const pie = lineas => {
  const d = crear('pie');
  return t => {
    const l = lineas.find(l => t >= l[1] && t < l[2] + .25);
    d.textContent = l ? l[0] : '';
    d.style.opacity = l ? visible(t, l[1], l[2]) : 0;
  };
};
const cuenta = (x, y) => {
  const d = crear('cuenta', '', 'left:' + (x - 110) + 'px;top:' + (y - 110) + 'px'), n = 5;
  return t => {
    const activa = t >= T - n && t < T;
    d.style.display = activa ? '' : 'none';
    if (!activa) return;
    const p = (T - t) / n, c = 2 * Math.PI * 98, k = 1 + .18 * (1 - suave(((t - T + n) % 1) / .3));
    d.innerHTML = '<svg viewBox="0 0 220 220"><circle cx=110 cy=110 r=108 style="fill:var(--sombra,#2a1348)"/><circle cx=110 cy=110 r=98 fill=none stroke="#ff8a66" stroke-width=12 stroke-linecap=round stroke-dasharray="' + c * p + ' ' + c + '" transform="rotate(-90 110 110)"/></svg><b style="transform:scale(' + k + ')">' + Math.ceil(T - t - 1e-6) + '</b>';
  };
};
if (MARCA) {
  const d = crear('marca', '<svg viewBox="0 0 40 40">' + moon(20, 20, 16, '#fbf3e6') + '</svg>');
  d.append(MARCA);
}
const giro = f => (f > 0 && f < 1 ? Math.max(.01, Math.abs(Math.cos(f * Math.PI))) : 1);`;

// dura, T (revelación), fin (cierre) y notas (entradas de opciones) van en segundos y también guían la música.
const escenas = {
  simbolo: {
    dura: 15,
    T: 10,
    fin: 12.8,
    notas: [1.6, 1.75, 1.9, 2.05, 2.2],
    opciones: 5,
    js: `
const carta = crear('carta', '', 'left:300px;top:480px;width:480px;height:672px');
const ops = SY.map((s, i) => crear('opcion', s[1] + s[0], 'left:' + (80 + i * 187) + 'px'));
const partes = [titulo('¿Qué símbolo hay detrás?', 0, T),
  titulo((['Luna', 'Estrella', 'Llama'].includes(SY[R][0]) ? 'Era la ' : 'Era el ') + SY[R][0], T + .5, FIN - .3),
  titulo('¿Acertaste? Cuéntalo en los comentarios', FIN, 99),
  pie([['Quédate con el primero que sientas', 2.6, 4.7], ['Elige antes de que se abra', 5, 9.7], ['Juego de intuición', FIN, 99]]),
  cuenta(540, 816)];
let cara = -1;
window.at = t => {
  partes.forEach(p => p(t));
  const f = lim((t - T) / .7), abierta = f >= .5 ? 1 : 0;
  if (abierta != cara) { cara = abierta; carta.innerHTML = abierta ? SY[R][1] : reverso; }
  carta.style.transform = 'translateY(' + (t < T ? Math.sin(t * Math.PI) * 5 : 0) + 'px) scale(' + giro(f) + ',1)';
  ops.forEach((e, i) => {
    const a = suave((t - 1.6 - i * .15) / .45), r = lim((t - T - .6) / .3), ok = i == R;
    e.style.opacity = a * (ok ? 1 : 1 - .6 * r);
    e.style.transform = 'translateY(' + (1 - a) * 60 + 'px) scale(' + (ok ? 1 + .08 * r : 1) + ')';
    e.style.boxShadow = ok && r ? '0 0 0 ' + 8 * r + 'px #ff8a66' : 'none';
  });
};`,
  },
  luna: {
    dura: 15,
    T: 10,
    fin: 12.9,
    notas: [0.2, 0.4, 0.6, 0.8],
    opciones: 4,
    js: `
const sitios = [[180, 470], [560, 470], [180, 990], [560, 990]], caras = [-1, -1, -1, -1];
const cartas = sitios.map(p => crear('carta', '', 'left:' + p[0] + 'px;top:' + p[1] + 'px;width:340px;height:476px'));
const nums = sitios.map((p, i) => crear('numero', i + 1, 'left:' + (i % 2 ? p[0] + 280 : p[0] - 24) + 'px;top:' + (p[1] - 24) + 'px'));
const partes = [titulo('¿Dónde está la Luna?', 0, T), titulo('Estaba en la carta ' + (R + 1), T + .7, FIN - .3),
  titulo('¿La encontraste? Comenta tu número', FIN, 99),
  pie([['Una de estas cuatro cartas la esconde', .8, 4.7], ['Elige un número antes de que se abran', 5, 9.7], ['Juego de intuición', FIN, 99]]),
  cuenta(540, 968)];
window.at = t => {
  partes.forEach(p => p(t));
  cartas.forEach((c, i) => {
    const f = lim((t - T - i * .06) / .7), abierta = f >= .5 ? 1 : 0, r = lim((t - T - .95) / .3), ok = i == R;
    if (abierta != caras[i]) { caras[i] = abierta; c.innerHTML = abierta ? SY[ok ? 0 : MEZCLA[i]][1] : reverso; }
    const y = 'translateY(' + (t < T ? Math.sin(t * Math.PI + i * 1.3) * 5 : 0) + 'px)';
    c.style.transform = y + ' scale(' + giro(f) + ',1)';
    nums[i].style.transform = y;
    c.style.opacity = nums[i].style.opacity = ok ? 1 : 1 - .6 * r;
    if (ok) c.style.boxShadow = '0 22px 0 #2a1348' + (r ? ',0 0 0 ' + 12 * r + 'px #ff8a66' : '');
  });
};`,
  },
  pendulo: {
    dura: 13.5,
    T: 8.5,
    fin: 11.4,
    notas: [1.6, 1.9],
    opciones: 2,
    js: `
const dibujo = crear('pendulo');
const lados = ['Izquierda', 'Derecha'].map((s, i) => crear('lado', s, 'left:' + (80 + i * 610) + 'px'));
const partes = [titulo('¿Izquierda o derecha?', 0, T), titulo(R ? 'Era la derecha' : 'Era la izquierda', T + .7, FIN - .3),
  titulo('¿Acertaste? Cuéntalo en los comentarios', FIN, 99),
  pie([['Una semilla se esconde bajo una copa', .7, 3.2], ['Elige un lado antes de que caiga', 3.5, 8.2], ['Juego de intuición', FIN, 99]]),
  cuenta(540, 1310)];
const vaiven = t => 7 * Math.cos(t * Math.PI / 1.2), destino = R ? -27 : 27;
window.at = t => {
  partes.forEach(p => p(t));
  const f = lim((t - T) / .8), caida = 1 - (1 - f) ** 3 * Math.cos(f * 5), alza = suave((t - T - .35) / .5);
  const angulo = t < T ? vaiven(t) : vaiven(T) + (destino - vaiven(T)) * caida;
  const copa = (x, i) => (i == R ? ci(x, 176, 8, A) : '') + '<g transform="translate(' + x + ' ' + (150 - 24 * alza) + ')">' + pa('M-30 34Q-32-14 0-14T30 34Z', L) + ci(0, -17, 5, Y) + '</g>';
  dibujo.innerHTML = '<svg viewBox="0 0 300 200"><rect x=20 y=184 width=260 height=8 rx=4 fill="#2a1348"/>' + copa(75, 0) + copa(225, 1) +
    '<g transform="rotate(' + angulo + ' 150 12)">' + ln('M150 12V92', C, 2) + pa('M150 88L163 104L150 130L137 104Z', A) + pa('M150 88L163 104L150 108Z', Y) + '</g>' + ci(150, 12, 5, C) + '</svg>';
  lados.forEach((e, i) => {
    const r = lim((t - T - .7) / .3), ok = i == R;
    e.style.opacity = suave((t - 1.6 - i * .3) / .45) * (ok ? 1 : 1 - .6 * r);
    e.style.boxShadow = ok && r ? '0 0 0 ' + 10 * r + 'px #ff8a66' : 'none';
  });
};`,
  },
  arcano: {
    dura: 25,
    T: 10,
    fin: 21.6,
    notas: [0.8],
    opciones: 22,
    textos: [11.5, 14.2, 17],
    js: `
// Las cartas originales llevan el nombre en inglés abajo: se recorta hasta la revelación.
const a = AR[R], ALTO = 826, CORTE = .862, borde = IMAGEN ? '#e9ddd6' : '#fbf3e6';
const carta = crear('carta', IMAGEN ? '<img src="' + IMAGEN + '" style="display:block;width:480px;height:' + ALTO + 'px">' : sv(a[2]),
  'left:300px;top:480px;width:480px;height:672px;transform-origin:50% 0;box-shadow:0 0 0 8px ' + borde + ',0 30px 0 8px #2a1348' + (IMAGEN ? ';border-radius:26px' : ''));
const textos = [['Luz', a[3] + '.', 11.5, 960], ['Sombra', a[4] + '.', 14.2, 1155], ['Para seguir', a[5], 17, 1350]]
  .map(x => [crear('texto', '<b>' + x[0] + '</b>' + x[1], 'top:' + x[3] + 'px'), x[2]]);
const partes = [titulo('¿Qué es lo primero que te dice?', 0, T), titulo(a[1] + ' · ' + a[0], T + .4, FIN - .3),
  titulo('¿Qué viste tú? Cuéntalo en los comentarios', FIN, 99),
  pie([['Una imagen, una emoción, una palabra', .8, 4.7], ['Quédate con lo primero que aparezca', 5, 9.7],
    ...(IMAGEN ? [['Ilustración: Pamela Colman Smith, 1909', T + .8, FIN - .3]] : []), ['Juego de intuición', FIN, 99]]),
  cuenta(540, IMAGEN ? 1355 : 1330)];
window.at = t => {
  partes.forEach(p => p(t));
  const m = suave((t - T) / .8);
  carta.style.transform = 'translateY(' + ((t < T ? Math.sin(t * Math.PI / 2) * 5 : 0) - 20 * m) + 'px) scale(' + (1 - (IMAGEN ? .44 : .32) * m) + ')';
  if (IMAGEN) carta.style.height = ALTO * (CORTE + (1 - CORTE) * m) + 'px';
  textos.forEach(([e, desde]) => {
    const v = suave((t - desde) / .5);
    e.style.opacity = v; e.style.transform = 'translateY(' + (1 - v) * 40 + 'px)';
  });
};`,
  },
};
// Variantes de «simbolo» con otros mazos (ver mazos.js).
const jsMazo = (m) => `
document.documentElement.style.cssText = '--fondo:${m.fondo};--sombra:${m.sombra};--opcion:#ffffff2b';
${caja}
const TITULO = '${m.titulo}', MZ = ${m.cartas}, PASO = { 3: 235, 4: 208, 5: 187 }[MZ.length], dibujo = c => c[4] || sv(c[2], c[3] || C);
const carta = crear('carta', '', 'left:300px;top:480px;width:480px;height:672px');
const ops = MZ.map((s, i) => crear('opcion', dibujo(s) + s[0], 'left:' + (540 + (i - (MZ.length - 1) / 2) * PASO - 85.5) + 'px'));
const partes = [titulo(TITULO, 0, T),
  titulo(MZ[R][1], T + .5, FIN - .3),
  titulo('¿Acertaste? Cuéntalo en los comentarios', FIN, 99),
  pie([['Quédate con lo primero que sientas', 2.6, 4.7], ['Elige antes de que se abra', 5, 9.7], ['Juego de intuición', FIN, 99]]),
  cuenta(540, 816)];
// Si algún nombre no cabe en su recuadro, se reduce la letra de todos.
const ancho = (e, px) => { const c = document.createElement('canvas').getContext('2d'); c.font = '700 ' + px + 'px Qu'; return c.measureText(e.textContent.trim()).width; };
document.fonts.load('700 34px Qu').then(() => { if (ops.some(e => ancho(e, 34) > 145)) ops.forEach(e => { e.style.fontSize = '29px'; }); });
let cara = -1;
window.at = t => {
  partes.forEach(p => p(t));
  const f = lim((t - T) / .7), abierta = f >= .5 ? 1 : 0;
  if (abierta != cara) { cara = abierta; carta.innerHTML = abierta ? dibujo(MZ[R]) : reverso; }
  carta.style.transform = 'translateY(' + (t < T ? Math.sin(t * Math.PI) * 5 : 0) + 'px) scale(' + giro(f) + ',1)';
  ops.forEach((e, i) => {
    const a = suave((t - 1.6 - i * .15) / .45), r = lim((t - T - .6) / .3), ok = i == R;
    e.style.opacity = a * (ok ? 1 : 1 - .6 * r);
    e.style.transform = 'translateY(' + (1 - a) * 60 + 'px) scale(' + (ok ? 1 + .08 * r : 1) + ')';
    e.style.boxShadow = ok && r ? '0 0 0 ' + 8 * r + 'px #ff8a66' : 'none';
  });
};`;
for (const [nombre, m] of Object.entries(mazos))
  escenas[nombre] = {
    ...escenas.simbolo,
    opciones: m.opciones,
    notas: escenas.simbolo.notas.slice(0, m.opciones),
    tono: m.tono,
    js: jsMazo(m),
  };

// Péndulos temáticos (ver pendulos.js).
Object.assign(escenas, pendulos);

module.exports = { escenas, comun, estilos };
