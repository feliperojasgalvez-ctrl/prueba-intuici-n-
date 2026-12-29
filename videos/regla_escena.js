// Escena de «La regla secreta». Esta función se ejecuta dentro del navegador; D trae sellos y tiempos.
module.exports = function escena(D, TEMA) {
  const { SELLOS, TIEMPOS, FINALES, H, DURA, MARCA, LOGO, EMBLEMA } = D;
  const lim = (x) => Math.max(0, Math.min(1, x)),
    s3 = (x) => ((x = lim(x)), x * x * (3 - 2 * x)),
    sale = (x) => 1 - (1 - lim(x)) ** 3,
    entre = (t, a, b, e = 0.4, f = 0.3) => s3((t - a) / e) * (1 - s3((t - b + f) / f));
  const crear = (clase, html = '', css = '', padre = document.body) => {
    const d = document.createElement('div');
    d.className = clase;
    d.innerHTML = html;
    d.style.cssText = css;
    padre.append(d);
    return d;
  };
  let semilla = 7;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;

  const tx = (s) => (D.TEXTOS && D.TEXTOS[s]) || s;

  // Fondo: niebla dibujada una sola vez, que se desplaza despacio, y polvo de cobre.
  const niebla = document.createElement('canvas');
  niebla.className = 'niebla';
  niebla.width = 600;
  niebla.height = 340;
  document.body.append(niebla);
  {
    const g = niebla.getContext('2d');
    for (let i = 0; i < 90; i++) {
      const x = azar() * 600,
        y = azar() * 340,
        r = 40 + azar() * 110,
        q = g.createRadialGradient(x, y, 0, x, y, r),
        c = azar() < 0.3 ? '196,132,90' : '150,148,150';
      q.addColorStop(0, `rgba(${c},${0.03 + azar() * 0.045})`);
      q.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = q;
      g.fillRect(0, 0, 600, 340);
    }
  }
  const lienzo = document.createElement('canvas');
  lienzo.className = 'polvo';
  lienzo.width = 1920;
  lienzo.height = 1080;
  const polvo = Array.from({ length: 70 }, () => [
    azar() * 1920,
    azar() * 1080,
    0.8 + azar() * 1.8,
    azar() * 6.3,
    6 + azar() * 16,
  ]);

  const DEFS =
    '<defs><linearGradient id="cb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6cfae"/><stop offset=".45" stop-color="#b06a3a"/><stop offset=".6" stop-color="#eab087"/><stop offset="1" stop-color="#96542a"/></linearGradient>' +
    '<linearGradient id="hoja" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2b2f"/><stop offset="1" stop-color="#161618"/></linearGradient>' +
    '<linearGradient id="piedra" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1b1b1e"/><stop offset=".5" stop-color="#3a3a3e"/><stop offset="1" stop-color="#1b1b1e"/></linearGradient>' +
    '<radialGradient id="disco"><stop offset="0" stop-color="#26262b"/><stop offset="1" stop-color="#0d0d10"/></radialGradient>' +
    '<radialGradient id="luz" cy=".62" r=".75"><stop offset="0" stop-color="#fff3df"/><stop offset=".45" stop-color="#f3b583"/><stop offset="1" stop-color="#8a4a22"/></radialGradient></defs>';
  crear('defs', '<svg width="0" height="0">' + DEFS + '</svg>');

  // Puerta del Refugio: arco de piedra y dos hojas que se abren.
  const ARCO = 'M600 960V430A360 360 0 0 1 1320 430V960Z',
    HOJA = 'M640 960V430A320 320 0 0 1 960 110V960Z';
  const puerta = crear(
    'lleno',
    '<svg viewBox="0 0 1920 1080"><ellipse cx="960" cy="966" rx="620" ry="34" fill="#000" opacity=".55"/><path d="' +
      ARCO +
      '" fill="url(#piedra)" stroke="#c98a62" stroke-opacity=".55" stroke-width="2"/>' +
      Array.from({ length: 13 }, (_, i) => {
        const a = Math.PI * (1 + i / 12);
        return `<path d="M${960 + 324 * Math.cos(a)} ${430 + 324 * Math.sin(a)}L${960 + 357 * Math.cos(a)} ${430 + 357 * Math.sin(a)}" stroke="#0b0b0c" stroke-width="3"/>`;
      }).join('') +
      '<path d="M640 960V430A320 320 0 0 1 1280 430V960Z" fill="url(#luz)"/>' +
      [0, 1]
        .map(
          (k) =>
            `<g class="hoja"><g ${k ? 'transform="matrix(-1 0 0 1 1920 0)"' : ''}><path d="${HOJA}" fill="url(#hoja)" stroke="#0a0a0b" stroke-width="3"/><path d="M668 932V432A292 292 0 0 1 932 141V932Z" fill="none" stroke="url(#cb)" stroke-width="2.5" opacity=".7"/><path d="M690 910V700H910V910Z" fill="none" stroke="#c98a62" stroke-width="1.5" opacity=".45"/><circle cx="930" cy="620" r="9" fill="url(#cb)"/></g></g>`,
        )
        .join('') +
      '<path d="M0 962H1920" stroke="#c98a62" stroke-opacity=".28" stroke-width="2"/></svg>',
  );
  const hojas = [...puerta.querySelectorAll('.hoja')];
  const brillo = crear('brillo');
  // Un tema cambia el escenario y los sellos; sin tema, es la puerta del Refugio.
  const tema = TEMA && TEMA({ D, crear, lim, s3, sale, azar });
  if (tema) puerta.style.display = 'none';
  document.body.append(lienzo);

  // Sello: marco, luna, estrella y tres detalles que no significan nada.
  const pol = (n, r, g = 0) =>
    Array.from({ length: n }, (_, i) => {
      const a = ((i + g) * 2 * Math.PI) / n - Math.PI / 2;
      return (r * Math.cos(a)).toFixed(1) + ',' + (r * Math.sin(a)).toFixed(1);
    }).join(' ');
  const MARCOS = [
    (r, x) => `<circle r="${r}" ${x}/>`,
    (r, x) => `<polygon points="${pol(8, r * 1.05, 0.5)}" ${x}/>`,
    (r, x) =>
      `<rect x="${-r * 0.9}" y="${-r * 0.9}" width="${r * 1.8}" height="${r * 1.8}" rx="${r * 0.16}" ${x}/>`,
    (r, x) => `<polygon points="${pol(6, r * 1.09)}" ${x}/>`,
  ];
  const estrella = (n, r, k) =>
    Array.from({ length: n * 2 }, (_, i) => {
      const a = (i * Math.PI) / n - Math.PI / 2,
        q = i % 2 ? r * k : r;
      return (q * Math.cos(a)).toFixed(1) + ',' + (q * Math.sin(a)).toFixed(1);
    }).join(' ');
  const LUNA = (r) => {
    const c = r * 0.5,
      s = Math.sqrt(r * r - c * c);
    return `M${c} ${-s}A${r} ${r} 0 1 0 ${c} ${s}A${r * 0.93} ${r * 0.93} 0 0 1 ${c} ${-s}Z`;
  };
  const EXTRAS = [
    '<path d="M0-30C16-8 20 2 20 11A20 20 0 0 1-20 11C-20 2-16-8 0-30Z"/>',
    '<path d="M0-30L26 18H-26Z"/>',
    '<path d="M-7-28H7V-7H28V7H7V28H-7V7H-28V-7H-7Z"/>',
  ];
  const sello = (e) => {
    if (tema) return tema.sello(e);
    const [mx, my, sx, sy, ex, ey] = e.p;
    return (
      '<svg viewBox="-270 -270 540 540"><g class="deco">' +
      MARCOS[e.marco](236, 'fill="url(#disco)" stroke="url(#cb)" stroke-width="9"') +
      MARCOS[e.marco](216, 'fill="none" stroke="#c98a62" stroke-width="1.6" opacity=".7"') +
      '</g><g class="deco ruido" fill="#c98a62">' +
      `<g transform="translate(${ex} ${ey})">${EXTRAS[e.extra]}</g>` +
      Array.from(
        { length: e.puntos },
        (_, i) => `<circle cx="${(i - (e.puntos - 1) / 2) * 26}" cy="186" r="7"/>`,
      ).join('') +
      `</g><path class="rayo" d="M${mx} ${my}L${sx} ${sy}" stroke="#ffe3c7" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 15" opacity="0"/>` +
      `<g class="astro" transform="translate(${mx} ${my}) rotate(${e.giro})"><path d="${LUNA(62)}" fill="#fbeedd"/></g>` +
      `<g class="astro" transform="translate(${sx} ${sy})"><polygon points="${estrella(e.puntas, 46, e.puntas == 4 ? 0.34 : 0.5)}" fill="#fbeedd"/></g></svg>`
    );
  };

  const texto = (html, a, b, css, clase = 'texto') => {
    const d = crear(clase, tx(html), css);
    return (t) => {
      const o = entre(t, a, b);
      d.style.visibility = o ? '' : 'hidden';
      d.style.opacity = o;
      d.style.transform = `translateY(${(1 - sale((t - a) / 0.6)) * 22}px)`;
    };
  };
  const velo = crear('velo');
  const TIT = 'font:500 118px/1.12 Fr',
    MED = 'font:500 82px/1.18 Fr',
    SUB = 'font:500 46px/1.4 Qu;color:#f0dfd0';
  const partes = [
    texto('La regla secreta', H.titulo + 0.3, H.intro - 0.1, 'top:390px;font:500 150px/1.1 Fr'),
    texto('¿Puede descubrirla tu intuición?', H.titulo + 1.1, H.intro - 0.1, 'top:590px;' + SUB),
    texto(
      'Algunos sellos pueden<br>entrar al Refugio. Otros no.',
      H.intro,
      H.observa - 0.1,
      'top:360px;' + MED,
    ),
    texto('Nadie te dirá por qué', H.intro + 1.6, H.observa - 0.1, 'top:600px;' + SUB),
    texto('Ahora decides tú', H.reglas, H.parte1 - 0.1, 'top:280px;' + TIT),
    texto(
      '¿Entra o no entra? Quédate con lo primero que sientas.',
      H.reglas + 0.9,
      H.parte1 - 0.1,
      'top:470px;' + SUB,
    ),
    texto(
      'Son dos partes de 10 rondas.<br>Cuenta tus aciertos en cada una.',
      H.reglas + 3.2,
      H.parte1 - 0.1,
      'top:580px;' + SUB,
    ),
    texto('¿Cuántas acertaste?', H.pausa, H.parte2 - 0.1, 'top:340px;' + TIT),
    texto('Guarda ese número. Empieza la parte 2.', H.pausa + 1, H.parte2 - 0.1, 'top:530px;' + SUB),
    texto('¿Y esta vez, cuántas?', H.pausa2, H.finales - 0.1, 'top:340px;' + TIT),
    texto('Guarda también ese número', H.pausa2 + 1, H.finales - 0.1, 'top:530px;' + SUB),
    texto('¿Ya sabes cuál es la regla?', H.pregunta, H.revela - 0.1, 'top:300px;' + TIT),
    texto(
      'Pausa el video y escríbela en los comentarios.<br>Vale también «no sé, pero lo sentía».',
      H.pregunta + 1,
      H.revela - 0.1,
      'top:480px;' + SUB,
    ),
    texto('Se revela en', H.revela - 5, H.revela - 0.1, 'top:700px;' + SUB),
    texto(
      'La luna mira<br>a la estrella',
      H.revela + 4,
      H.muestra - 0.1,
      'left:1010px;width:820px;top:330px;text-align:left;font:500 112px/1.12 Fr',
    ),
    texto(
      'Cuando la mira, entra.',
      H.revela + 5,
      H.revela + 7.9,
      'left:1010px;width:820px;top:620px;text-align:left;' + SUB,
    ),
    texto(
      'Cuando mira a otro lado, no entra.',
      H.revela + 8.2,
      H.muestra - 0.1,
      'left:1010px;width:840px;top:620px;text-align:left;' + SUB,
    ),
    texto('Siempre estuvo ahí', H.muestra, H.resultado - 0.1, 'top:70px;' + MED),
    texto(
      'Entran',
      H.muestra + 0.5,
      H.resultado - 0.1,
      'left:90px;width:260px;top:355px;text-align:left;font:600 50px/1.2 Qu;color:#eab087',
    ),
    texto(
      'No entran',
      H.muestra + 3.2,
      H.resultado - 0.1,
      'left:90px;width:280px;top:735px;text-align:left;font:600 50px/1.2 Qu;color:#b9b4b0',
    ),
    texto(
      'El marco, los puntos y los demás signos no importaban',
      H.muestra + 5,
      H.resultado - 0.1,
      'top:965px;font:500 38px/1.4 Qu;color:#cfc3b8',
    ),
    texto('Mira tu segunda parte', H.resultado, H.cierre - 0.2, 'top:120px;' + MED),
    texto(
      'Tu mente puede captar un patrón antes de saber explicarlo',
      H.resultado + 5.5,
      H.cierre - 0.2,
      'top:850px;font:500 42px/1.4 Qu;color:#f0dfd0',
    ),
    texto(
      '¿En qué ronda empezaste a sentirlo?',
      H.resultado + 8,
      H.cierre - 0.2,
      'top:920px;font:600 42px/1.4 Qu;color:#eab087',
    ),
  ];
  const filas = [
    ['8 a 10', 'Muy difícil por azar: unas 5 de cada 100'],
    ['Más que en la primera', 'Quizá ya sentías la regla sin saberla'],
    ['7 o menos', 'Puede salir solo por azar'],
  ].map(([a, b], i) => crear('fila', `<b>${a}</b><span>${b}</span>`, `top:${290 + i * 172}px`));

  // Rondas con un sello.
  const cab = crear('cab'),
    botones = [crear('boton', tx('No entra'), 'left:120px'), crear('boton', tx('Entra'), 'left:1420px')],
    lema = crear('lema'),
    aro = crear(
      'lleno',
      '<svg viewBox="0 0 1920 1080"><circle cx="960" cy="540" r="288" fill="none" stroke="#ffffff1c" stroke-width="5"/><circle id="aro" cx="960" cy="540" r="288" fill="none" stroke="#eab087" stroke-width="7" stroke-linecap="round" transform="rotate(-90 960 540)"/></svg>',
    ),
    arco = aro.querySelector('#aro'),
    RADIO = tema ? tema.radio : 288,
    VUELTA = 2 * Math.PI * RADIO;
  aro.querySelectorAll('circle').forEach((c) => c.setAttribute('r', RADIO));
  const sellos = SELLOS.map((e) => crear('sello', sello(e), 'left:690px;top:270px'));
  const puntos = crear('puntos', '<i></i>'.repeat(10));

  // Prueba final: cuatro sellos y solo uno entra.
  const finales = FINALES.map((f, n) => ({
    ...TIEMPOS.finales[n],
    ok: f.ok,
    caja: f.sellos.map((e, j) => {
      const d = crear('grupo', '', `left:${110 + j * 435}px`);
      crear('mini', sello(e), '', d);
      crear('letra', 'ABCD'[j], '', d);
      return d;
    }),
  }));
  const numero = crear('numero');

  // Revelación: un sello grande con la mirada de la luna.
  const grande = crear('sello', sello(D.EJEMPLO), 'left:290px;top:210px;width:640px;height:640px'),
    capas = [...grande.querySelectorAll('.deco')],
    luna = grande.querySelector('.astro'),
    rayo = grande.querySelector('.rayo'),
    largo = tema ? 0 : Math.hypot(D.EJEMPLO.p[2] - D.EJEMPLO.p[0], D.EJEMPLO.p[3] - D.EJEMPLO.p[1]);
  const galeria = D.GALERIA.map((n, i) => {
    const d = crear(
      'mini',
      sello(SELLOS[n]),
      `position:absolute;left:${430 + (i % 4) * 350}px;top:${i < 4 ? 215 : 590}px;width:325px;height:325px`,
    );
    return [d, d.querySelector('.rayo'), SELLOS[n].entra, i];
  });
  const logo = crear('logo-c', LOGO),
    suscribe = crear('suscribe', 'Suscríbete para más desafíos');
  const marca = crear('marca-r', EMBLEMA);
  marca.append(MARCA);

  window.at = (t) => {
    niebla.style.transform = `translate(${-120 + Math.sin(t / 23) * 90}px,${-60 + Math.cos(t / 31) * 45}px)`;
    const g = lienzo.getContext('2d');
    g.clearRect(0, 0, 1920, 1080);
    polvo.forEach(([x, y, r, f, v]) => {
      g.fillStyle = `rgba(240,190,150,${0.16 + 0.14 * Math.sin(t * 0.9 + f)})`;
      g.beginPath();
      g.arc((x + 14 * Math.sin(t * 0.3 + f) + 1920) % 1920, (((y - v * t) % 1080) + 1080) % 1080, r, 0, 7);
      g.fill();
    });
    marca.dataset.t = t;
    partes.forEach((p) => p(t));

    let abre = 0,
      enRonda = 0,
      cuenta = 0,
      progreso = -1;
    const i = TIEMPOS.rondas.findIndex((r) => t >= r.a && t < r.a + r.largo);
    sellos.forEach((d, n) => (d.style.visibility = n == i ? '' : 'hidden'));
    cab.textContent = '';
    lema.textContent = '';
    if (i >= 0) {
      const r = TIEMPOS.rondas[i],
        x = t - r.a,
        d = sellos[i],
        ok = SELLOS[i].entra,
        z = x - r.revela,
        va = s3((x - r.largo + 0.95) / 0.8);
      const ap = sale(x / 0.45);
      d.style.opacity = ap * (1 - s3((x - r.largo + 0.55) / 0.45));
      d.style.transform = ok
        ? `translateY(${va * 60}px) scale(${(0.9 + 0.1 * ap) * (1 + 0.04 * sale(z / 0.4)) * (1 - 0.6 * va)})`
        : `translateY(${(1 - ap) * -20 + va * 130}px) translateX(${z > 0 ? 13 * Math.sin(z * 34) * Math.exp(-6 * z) : 0}px) scale(${0.9 + 0.1 * ap})`;
      d.style.filter =
        z <= 0
          ? ''
          : ok
            ? `drop-shadow(0 0 ${46 * sale(z / 0.5)}px #f0a870)`
            : `grayscale(${s3(z / 0.4)}) brightness(${1 - 0.38 * s3(z / 0.5)})`;
      if (tema) tema.mueve(d, ok, ap, z, va);
      if (ok) abre = s3((x - r.revela - 0.1) / 0.9) * (1 - s3((x - r.largo + 0.3) / 0.3));
      enRonda = 1;
      cuenta = r.jugada && z < 0 ? lim(-z / 3) * s3((x - 0.3) / 0.3) : 0;
      const j = r.jugada ? r.n : 0;
      cab.textContent = r.jugada ? `Parte ${r.parte}  ·  Ronda ${j} de 10` : 'Primero, solo observa';
      if (r.jugada) progreso = j - (z < 0 ? 1 : 0);
      if (z > 0) lema.textContent = tx(ok ? 'Entra' : 'No entra');
      lema.style.color = ok ? '#fff' : '#d6d1cc';
      lema.style.opacity = entre(x, r.revela, r.largo, 0.25, 0.3);
      botones.forEach((b, k) => {
        const mio = k == (ok ? 1 : 0),
          e = r.jugada
            ? (x < 1 && j == 1 ? s3(x / 0.5) : 1) * (j == 10 ? 1 - s3((x - r.largo + 0.35) / 0.35) : 1)
            : 0,
          q = s3(z / 0.3) * (1 - s3((x - r.largo + 0.4) / 0.35));
        b.style.opacity = e * (mio ? 1 : 1 - 0.68 * q);
        b.style.background = mio && q ? `rgba(${ok ? '217,140,92' : '150,146,142'},${0.12 + 0.5 * q})` : '';
        b.style.borderColor = mio && q > 0.5 ? (ok ? '#f6cfae' : '#d8d3cf') : '';
        b.style.transform = `scale(${mio ? 1 + 0.07 * q : 1})`;
      });
    } else botones.forEach((b) => (b.style.opacity = 0));
    if (t < H.observa) abre = (0.07 + 0.02 * Math.sin(t * 1.3)) * (1 - s3((t - H.observa + 1) / 0.9));
    if (t >= H.cierre) abre = s3((t - H.cierre - 0.2) / 2.2);
    aro.style.opacity = cuenta ? 1 : 0;
    arco.setAttribute('stroke-dasharray', `${cuenta * VUELTA} ${VUELTA}`);
    puntos.style.opacity = progreso >= 0 ? 1 : 0;
    [...puntos.children].forEach((p, n) => (p.className = n < progreso ? 'si' : ''));
    hojas.forEach((h, k) => {
      const c = k ? 1280 : 640;
      h.setAttribute('transform', `translate(${c} 0) scale(${1 - 0.8 * abre} 1) translate(${-c} 0)`);
    });
    brillo.style.opacity = abre * 0.8;

    const portada = 1 - s3((t - H.observa + 0.5) / 0.8),
      apaga = Math.max(
        portada * 0.72,
        entre(t, H.reglas - 0.3, H.parte1 + 0.2, 0.5, 0.5),
        entre(t, H.pausa - 0.3, H.parte2 + 0.2, 0.5, 0.5),
        entre(t, H.pausa2 - 0.3, H.cierre + 0.6, 0.5, 0.9),
      );
    velo.style.opacity = apaga * 0.8;

    let numeroTexto = '';
    finales.forEach((f, n) => {
      const x = t - f.a,
        dentro = x > 0 && x < f.largo,
        z = x - f.revela;
      f.caja.forEach((d, j) => {
        d.style.visibility = dentro ? '' : 'hidden';
        if (!dentro) return;
        const ap = sale((x - 0.2 - j * 0.15) / 0.5),
          ok = j == f.ok,
          q = s3(z / 0.5);
        d.style.opacity = ap * (1 - s3((x - f.largo + 0.4) / 0.35)) * (ok ? 1 : 1 - 0.72 * q);
        d.style.transform = `translateY(${(1 - ap) * 40}px) scale(${ok ? 1 + 0.09 * q : 1})`;
        d.style.filter = ok && q ? `drop-shadow(0 0 ${34 * q}px #f0a870)` : '';
        if (tema && ok) tema.elige(d, q);
      });
      if (dentro) {
        cab.textContent = `Prueba final  ·  ${n + 1} de 2`;
        lema.textContent = z > 0 ? tx('Entraba el ') + 'ABCD'[f.ok] : tx('Solo uno puede entrar. ¿Cuál?');
        lema.style.color = z > 0 ? '#f6cfae' : '#fff';
        lema.style.opacity =
          z > 0 ? entre(x, f.revela, f.largo, 0.25, 0.35) : entre(x, 0.1, f.revela, 0.4, 0.15);
        if (z < 0 && z > -5) numeroTexto = Math.ceil(-z - 1e-6);
      }
    });
    const falta = H.revela - t;
    if (falta > 0 && falta <= 5) numeroTexto = Math.ceil(falta - 1e-6);
    numero.textContent = numeroTexto;
    numero.style.top = falta > 0 && falta <= 5 ? '770px' : '830px';

    // Revelación: se apagan los adornos y la luna busca a la estrella.
    const y = t - H.revela;
    grande.style.opacity = entre(t, H.revela, H.muestra, 0.6, 0.4);
    grande.style.visibility = y > 0 && t < H.muestra ? '' : 'hidden';
    if (tema && y > 0 && t < H.muestra) tema.revela(grande, y);
    if (!tema && y > 0 && t < H.muestra) {
      capas[1].style.opacity = 1 - 0.88 * s3((y - 1) / 1);
      const desvio = D.EJEMPLO.giro + 150 * (1 - s3((y - 2) / 1.6)) + 165 * s3((y - 8) / 1.1),
        ve = s3((y - 3.5) / 0.7) * (1 - s3((y - 8) / 0.3));
      luna.setAttribute('transform', `translate(${D.EJEMPLO.p[0]} ${D.EJEMPLO.p[1]}) rotate(${desvio})`);
      rayo.setAttribute('opacity', ve ? 1 : 0);
      const n = Math.max(1, Math.floor((ve * largo) / 17));
      rayo.setAttribute('stroke-dasharray', '2 15 '.repeat(n) + '0 900');
      grande.style.filter = `drop-shadow(0 0 ${50 * ve}px #f0a870aa) grayscale(${0.9 * s3((y - 8.2) / 0.6)})`;
    }
    galeria.forEach(([d, r, si, n]) => {
      const a = H.muestra + (si ? 0.6 : 3.3) + (n % 4) * 0.22,
        o = entre(t, a, H.resultado, 0.5);
      d.style.visibility = o ? '' : 'hidden';
      d.style.opacity = o;
      d.querySelectorAll('.ruido').forEach(
        (e) => (e.style.opacity = 1 - 0.8 * s3((t - H.muestra - 5) / 0.8)),
      );
      d.style.filter = si ? '' : 'grayscale(.9) brightness(.8)';
      if (tema) tema.galeria(d, si, t - a);
      else r.setAttribute('opacity', si ? s3((t - a - 0.7) / 0.5) : 0);
    });
    filas.forEach((f, n) => {
      const o = entre(t, H.resultado + 0.8 + n * 0.9, H.cierre - 0.2, 0.5);
      f.style.visibility = o ? '' : 'hidden';
      f.style.opacity = o;
      f.style.transform = `translateX(${(1 - sale((t - H.resultado - 0.8 - n * 0.9) / 0.6)) * 50}px)`;
    });

    const c = s3((t - H.cierre - 0.6) / 1.1);
    puerta.style.transform =
      brillo.style.transform = `translateX(${-440 * s3((t - H.cierre + 0.3) / 0.6)}px)`;
    if (tema) tema.pinta(t, abre, -440 * s3((t - H.cierre + 0.3) / 0.6));
    logo.style.opacity = c;
    logo.style.transform = `scale(${0.94 + 0.06 * c})`;
    suscribe.style.opacity = s3((t - H.cierre - 1.6) / 0.7);
    marca.style.opacity = 0.8 * (1 - c);
  };
};
