// Tema «runas» para regla.js. Regla: el fuego (kenaz) va antes que el hielo (isa).
const RUNAS = {
  k: 'M28-62L-28 0L28 62',
  i: 'M0-70V70',
  r: [
    'M-26 70V-70L26-42L-26-8L28 70',
    'M-20 70V-70L28-40M-20-28L28 2',
    'M-14 70V-70L28-34',
    'M-34-60L34 60M34-60L-34 60',
    'M-28-70V70M28-70V70M-28-22L28 22',
    'M-28 70V-70L28-30V70',
  ],
};

// Tres runas en fila: fuego, hielo y otra cualquiera, que cae en el lugar «hueco».
const sello = (entra, azar, entero) => {
  const hueco = entero(3),
    fila = entra ? ['k', 'i'] : ['i', 'k'];
  fila.splice(hueco, 0, 'r');
  return {
    entra,
    fila,
    hueco,
    relleno: entero(6),
    forma: entero(4),
    adorno: entero(3),
    puntos: 1 + entero(4),
  };
};
const RASGOS = {
  'forma de la piedra': (e) => e.forma,
  'otra runa': (e) => e.relleno,
  'lugar de la otra runa': (e) => e.hueco,
  adorno: (e) => e.adorno,
  puntos: (e) => e.puntos,
};
// Las tres piedras que duermen llevan la otra runa en lugares distintos.
const finales = (ok, azar, entero) => {
  const { fila: _, hueco: __, entra: ___, ...comun } = sello(true, azar, entero);
  let n = 0;
  const con = (entra, hueco) => {
    const fila = entra ? ['k', 'i'] : ['i', 'k'];
    fila.splice(hueco, 0, 'r');
    return { ...comun, entra, hueco, fila };
  };
  const libre = entero(3);
  return [0, 1, 2, 3].map((j) => (j === ok ? con(true, libre) : con(false, n++)));
};
const EJEMPLO = { entra: true, fila: ['k', 'r', 'i'], hueco: 1, relleno: 2, forma: 0, adorno: 1, puntos: 3 };

const TEXTOS = {
  'La regla secreta': 'La regla de las runas',
  'Algunos sellos pueden<br>entrar al Refugio. Otros no.':
    'Algunas piedras despiertan.<br>Otras siguen dormidas.',
  '¿Entra o no entra? Quédate con lo primero que sientas.':
    '¿Despierta o duerme? Quédate con lo primero que sientas.',
  'La luna mira<br>a la estrella': 'El fuego va antes<br>que el hielo',
  'Cuando la mira, entra.': 'Kenaz, la antorcha. Isa, el hielo.',
  'Cuando mira a otro lado, no entra.': 'Con el hielo primero, duerme.',
  Entran: 'Despiertan',
  'No entran': 'Duermen',
  Entra: 'Despierta',
  'No entra': 'Duerme',
  'El marco, los puntos y los demás signos no importaban':
    'La otra runa, la piedra y los adornos no importaban',
  'Solo uno puede entrar. ¿Cuál?': 'Solo una despierta. ¿Cuál?',
  'Entraba el ': 'Despertaba la ',
};
const css = `
.fondo-r{position:absolute;left:0;top:0;width:1920px;height:1080px}
.fuego{position:absolute;left:0;top:0;width:1920px;height:1080px}
.boton{top:440px}
.k,.i,.r{fill:none;stroke-width:13;stroke-linecap:round;stroke-linejoin:round;stroke:var(--runa,#e9dccf)}
.k{stroke:var(--k,var(--runa,#e9dccf))}
.i{stroke:var(--i,var(--runa,#e9dccf))}
.lema{top:92px}`;

// Se ejecuta dentro del navegador.
const tema = ({ D, crear, lim, s3, sale, azar }) => {
  const FORMAS = [
      'M-178 252L-192-60C-186-190-90-252 10-252C120-247 192-170 190-40L180 252Z',
      'M-188 252L-178-180L-60-248L122-228L188-120L192 252Z',
      'M-172 252L-198 40L-154-190L0-256L158-186L198 30L176 252Z',
      'M-192 252L-182-215C-120-248 120-252 182-212L192 252Z',
    ],
    ADORNOS = [
      '<path d="M-60 0C-45-22-30-22-20 0S10 22 20 0S50-22 60 0"/>',
      '<path d="M0 0C6-8 16 2 6 10C-8 20-24 4-14-12C0-32 34-20 28 8C22 34-20 38-36 16"/>',
      '<path d="M-58-6C-40 22 40 22 58-6M0 14V-26M0-26L30-2H0"/>',
    ],
    R = D.RUNAS;
  const piedra = (forma, dentro) =>
    '<svg viewBox="-270 -270 540 540"><defs><linearGradient id="roca" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4b4a4c"/><stop offset=".5" stop-color="#2c2c2f"/><stop offset="1" stop-color="#17171a"/></linearGradient></defs>' +
    `<path d="${FORMAS[forma]}" fill="url(#roca)" stroke="#0a0a0b" stroke-width="5" stroke-linejoin="round"/>` +
    `<path d="${FORMAS[forma]}" transform="scale(.91)" fill="none" stroke="#c98a62" stroke-width="2.5" opacity=".75"/>` +
    dentro +
    '</svg>';
  const sello = (e) =>
    piedra(
      e.forma,
      `<g class="ruido"><g transform="translate(0 -152)" fill="none" stroke="#c98a62" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">${ADORNOS[e.adorno]}</g>` +
        Array.from(
          { length: e.puntos },
          (_, i) => `<circle cx="${(i - (e.puntos - 1) / 2) * 28}" cy="156" r="7" fill="#c98a62"/>`,
        ).join('') +
        '</g>' +
        e.fila
          .map((q, j) => {
            const p = `<path class="${q}" transform="translate(${(j - 1) * 108} 0)" d="${q == 'r' ? R.r[e.relleno] : R[q]}"/>`;
            return q == 'r' ? `<g class="ruido">${p}</g>` : p;
          })
          .join('') +
        '<path class="flecha" d="M-56 104H52M34 88L54 104L34 120" fill="none" stroke="#fff3e4" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity="0"/>',
    );

  // Paisaje: montañas, un círculo de piedras lejanas y dos braseros.
  const monte = (y, alto, n, c) => {
    let d = `M0 830V${y}`;
    for (let i = 1; i <= n; i++)
      d += `L${(i - 0.5) * (1920 / n) + (azar() - 0.5) * 70} ${y - alto * (0.45 + azar() * 0.55)}L${i * (1920 / n)} ${y - azar() * 40}`;
    return `<path d="${d}V830Z" fill="${c}"/>`;
  };
  const X = [560, 1360],
    Y = 735;
  const brasero = (x) =>
    `<ellipse cx="${x}" cy="838" rx="80" ry="12" fill="#000" opacity=".5"/><path d="M${x - 44} 836L${x - 20} 760M${x + 44} 836L${x + 20} 760M${x} 842V764" stroke="#0c0c0d" stroke-width="9" stroke-linecap="round"/><path d="M${x - 66} ${Y}C${x - 56} 782 ${x + 56} 782 ${x + 66} ${Y}Z" fill="#141415" stroke="#c98a62" stroke-width="2.5"/>`;
  crear(
    'fondo-r',
    '<svg viewBox="0 0 1920 1080"><defs><linearGradient id="suelo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#262423"/><stop offset="1" stop-color="#0a0a0b"/></linearGradient></defs>' +
      monte(690, 270, 5, '#232224') +
      monte(750, 170, 8, '#1a1a1c') +
      '<path d="M0 806C500 776 1420 776 1920 806V1080H0Z" fill="url(#suelo)"/>' +
      [150, 290, 420, 1500, 1630, 1775]
        .map(
          (x, i) =>
            `<path d="M${x - 24} 806L${x - 20} ${706 - (i % 3) * 16}L${x + 4} ${690 - (i % 3) * 16}L${x + 24} ${712 - (i % 3) * 16}L${x + 27} 806Z" fill="#111113"/>`,
        )
        .join('') +
      '<ellipse cx="960" cy="800" rx="290" ry="26" fill="#000" opacity=".5"/></svg>',
  );
  const braseros = X.map((x) => crear('fondo-r', '<svg viewBox="0 0 1920 1080">' + brasero(x) + '</svg>'));
  const lienzo = document.createElement('canvas');
  lienzo.className = 'fuego';
  lienzo.width = 960;
  lienzo.height = 540;
  document.body.append(lienzo);
  const g = lienzo.getContext('2d'),
    llamas = Array.from({ length: 46 }, () => [
      azar(),
      0.7 + azar() * 0.7,
      (azar() - 0.5) * 78,
      azar() * 6.3,
    ]),
    chispas = Array.from({ length: 34 }, () => [
      azar(),
      0.22 + azar() * 0.3,
      (azar() - 0.5) * 60,
      azar() * 6.3,
    ]);
  const final = crear('sello', sello(D.EJEMPLO), 'left:690px;top:270px');
  const luz = (d, v) => {
    const c = [233, 220, 207].map((a, j) => Math.round(a + ([255, 158, 84][j] - a) * v));
    d.style.setProperty('--runa', `rgb(${c})`);
  };
  return {
    sello,
    radio: 330,
    piedra,
    luz,
    pinta(t, abre, lado, xs = X.map((x) => x + lado)) {
      const f = 0.32 + 0.68 * abre;
      braseros.forEach((d, b) => (d.style.transform = `translateX(${xs[b] - X[b]}px)`));
      g.setTransform(0.5, 0, 0, 0.5, 0, 0);
      g.clearRect(0, 0, 1920, 1080);
      g.globalCompositeOperation = 'lighter';
      xs.forEach((x, b) => {
        const halo = g.createRadialGradient(x, Y - 40, 0, x, Y - 40, 330);
        halo.addColorStop(0, `rgba(240,140,70,${0.34 * f * (0.93 + 0.07 * Math.sin(t * 9 + b * 2))})`);
        halo.addColorStop(1, 'rgba(240,140,70,0)');
        g.fillStyle = halo;
        g.fillRect(x - 330, Y - 370, 660, 660);
        llamas.forEach(([p0, v, dx, fase]) => {
          const p = (p0 + b * 0.37 + t * v) % 1,
            px = x + dx * (1 - p * 0.8) * (0.6 + 0.4 * f) + 13 * p * Math.sin(t * 5 + fase + b),
            py = Y - 4 - p * 215 * f * (1 - Math.abs(dx) / 78),
            r = (30 * (1 - p) + 5) * (0.55 + 0.45 * f),
            q = g.createRadialGradient(px, py, 0, px, py, r);
          q.addColorStop(
            0,
            `rgba(255,${Math.round(178 - 100 * p)},${Math.round(84 - 60 * p)},${0.34 * (1 - p) * Math.min(1, p * 8)})`,
          );
          q.addColorStop(1, 'rgba(255,90,20,0)');
          g.fillStyle = q;
          g.fillRect(px - r, py - r, 2 * r, 2 * r);
        });
        chispas.forEach(([p0, v, dx, fase]) => {
          const p = (p0 + b * 0.5 + t * v) % 1;
          g.fillStyle = `rgba(255,176,104,${abre * (1 - p) * Math.min(1, p * 6)})`;
          g.beginPath();
          g.arc(x + dx + 46 * p * Math.sin(t * 2 + fase), Y - 30 - p * 560, 2.6, 0, 7);
          g.fill();
        });
      });
      g.globalCompositeOperation = 'source-over';
      const c = s3((t - D.H.cierre) / 0.9);
      final.style.visibility = c ? '' : 'hidden';
      final.style.opacity = c;
      final.style.transform = `translateX(${lado}px)`;
      luz(final, c);
      final.style.filter = `drop-shadow(0 0 ${40 * c}px #f0a870aa)`;
    },
    // La piedra que despierta se enciende; la que duerme se apaga y se hunde un poco.
    mueve(d, ok, ap, z, va) {
      d.style.transform = ok
        ? `scale(${(0.94 + 0.06 * ap) * (1 + 0.035 * sale(z / 0.4))})`
        : `translateY(${va * 60}px) scale(${0.94 + 0.06 * ap})`;
      luz(d, ok ? s3(z / 0.35) : 0);
      d.style.filter =
        z <= 0
          ? ''
          : ok
            ? `drop-shadow(0 0 ${44 * sale(z / 0.5)}px #f08a40)`
            : `grayscale(1) brightness(${1 - 0.5 * s3(z / 0.5)})`;
    },
    elige: (d, q) => luz(d, q),
    revela(d, y) {
      const [k, i] = ['k', 'i'].map((c) => d.querySelector('.' + c)),
        v = s3((y - 2) / 1),
        cambio = s3((y - 8) / 1.1),
        arco = 90 * Math.sin(Math.PI * cambio);
      d.querySelectorAll('.ruido').forEach((e) => (e.style.opacity = 1 - 0.88 * s3((y - 1) / 1)));
      d.style.setProperty('--k', v > 0.5 ? '#ff9a4a' : '#e9dccf');
      d.style.setProperty('--i', y > 2.9 ? '#a5dcff' : '#e9dccf');
      k.setAttribute('transform', `translate(${-108 + 216 * cambio} ${-arco})`);
      i.setAttribute('transform', `translate(${108 - 216 * cambio} ${arco * 0.6})`);
      d.querySelector('.flecha').setAttribute('opacity', s3((y - 3.6) / 0.5) * (1 - s3((y - 8) / 0.3)));
      d.style.filter = `drop-shadow(0 0 ${46 * s3((y - 3.6) / 0.7) * (1 - s3((y - 8) / 0.4))}px #f0a870aa) brightness(${1 - 0.3 * s3((y - 8.4) / 0.6)})`;
    },
    galeria(d, si, x) {
      const v = s3((x - 0.6) / 0.4) > 0.5;
      d.style.setProperty('--k', v ? '#ff9a4a' : '#e9dccf');
      d.style.setProperty('--i', v ? '#a5dcff' : '#e9dccf');
      d.style.filter = si ? '' : 'brightness(.78)';
    },
  };
};
module.exports = {
  RUNAS,
  sello,
  RASGOS,
  finales,
  EJEMPLO,
  TEXTOS,
  css,
  tema,
  salida: 'la-regla-de-las-runas',
  musica: 'musica_runas.py',
  semilla: 5,
};
