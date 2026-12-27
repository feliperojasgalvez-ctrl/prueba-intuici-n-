// Logo de Refugio Arcano: el emblema en vectores y el rótulo recortado de la imagen original (logo-nombre.png).
// Las medidas son las de la imagen original, de 806 × 780, con el emblema centrado en (427, 357).
const fs = require('fs'),
  path = require('path');

const emblema = (tinta, hueco) => {
  const hoja = (g) =>
    `<path transform="rotate(${g} 427 357)" d="M427 136C408 176 346 214 318 262C296 300 296 414 318 452C346 500 408 538 427 578C446 538 508 500 536 452C558 414 558 300 536 262C508 214 446 176 427 136Z"/>`;
  return `<g fill="none" stroke="${tinta}" stroke-width="9" stroke-linejoin="miter"><circle cx="427" cy="357" r="180"/><rect x="298" y="235" width="258" height="244"/>${hoja(0)}${hoja(90)}</g>
<rect x="311" y="241" width="232" height="232" rx="98" fill="${tinta}"/>
<g stroke="${hueco}" stroke-width="7.5" stroke-linecap="round" fill="none"><path d="M427 180V292M427 415V527M264 357H378M476 357H590M405 357H417M437 357H449"/></g>
<path d="M427 306C452 306 467 324 467 346C467 370 446 388 427 400C408 388 387 370 387 346C387 324 402 306 427 306Z" fill="none" stroke="${hueco}" stroke-width="17"/>
<rect x="380" y="400" width="94" height="14" rx="3" fill="${hueco}"/><circle cx="391" cy="291" r="3.6" fill="${hueco}"/><circle cx="463" cy="291" r="3.6" fill="${hueco}"/>`;
};
const punto = (g, r = 278) => {
  const a = (g * Math.PI) / 180;
  return [427 + r * Math.sin(a), 357 - r * Math.cos(a)].map((v) => v.toFixed(1));
};
const arco = (tinta) => {
  const [x0, y0] = punto(-90),
    [x1, y1] = punto(90);
  const texto = (t, en) =>
    `<text font-family="Qu" font-weight="600" font-size="37" letter-spacing="9" fill="${tinta}" text-anchor="middle"><textPath href="#arco" startOffset="${en}%">${t}</textPath></text>`;
  const p = [-70, 70]
    .map((g) => punto(g, 290))
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="${tinta}"/>`);
  return `<path id="arco" d="M${x0} ${y0}A278 278 0 0 1 ${x1} ${y1}" fill="none"/>${texto('REFUGIO', 29.5)}${texto('ARCANO', 71)}${p.join('')}
<path d="M427 49Q431 71 447 74Q431 77 427 99Q423 77 407 74Q423 71 427 49Z" fill="${tinta}"/>`;
};

// Piezas listas para los videos. cssLogo va en la hoja de estilos; las funciones devuelven HTML.
const NOMBRE =
  'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'logo-nombre.png')).toString('base64');
const cssLogo = `
.rotulo{background:linear-gradient(100deg,#f7e3b0,#d2a65c 38%,#f4dca2 58%,#c3954d);-webkit-mask:url(${NOMBRE}) 0 0/100% 100%}
.logo-c,.logo-h{position:absolute}
.logo-c svg,.logo-h svg{position:absolute;left:0;top:0;overflow:visible;filter:drop-shadow(0 5px 14px #000a)}
.logo-c .rotulo,.logo-h .rotulo{position:absolute}`;
const oro = (id, x1, y1, x2, y2) =>
  `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="#f7e3b0"/><stop offset=".45" stop-color="#b88a45"/><stop offset=".6" stop-color="#f1d596"/><stop offset="1" stop-color="#a97b3a"/></linearGradient></defs>`;
// Emblema solo, de «lado» píxeles.
const emblemaSvg = (lado, hueco, id = 'oroE') =>
  `<svg style="width:${lado}px;height:${lado}px" viewBox="197 127 460 460">${oro(id, 230, 150, 630, 570)}${emblema(`url(#${id})`, hueco)}</svg>`;
// Logo completo, de «ancho» píxeles (alto = ancho × 0,97).
const logoCompleto = (ancho, hueco) => {
  const k = ancho / 806;
  return `<svg style="width:${ancho}px;height:${780 * k}px" viewBox="0 0 806 780">${oro('oroC', 130, 50, 720, 640)}${emblema('url(#oroC)', hueco)}${arco('url(#oroC)')}</svg><div class="rotulo" style="left:${85 * k}px;top:${578 * k}px;width:${650 * k}px;height:${198 * k}px"></div>`;
};
// Emblema y rótulo en línea, de «alto» píxeles; ocupa 4,2 veces ese ancho.
const logoHorizontal = (alto, hueco) =>
  `${emblemaSvg(alto, hueco, 'oroH')}<div class="rotulo" style="left:${alto * 1.15}px;top:${alto * 0.04}px;width:${alto * 3.05}px;height:${alto * 0.93}px"></div>`;
module.exports = { emblema, arco, cssLogo, emblemaSvg, logoCompleto, logoHorizontal };
