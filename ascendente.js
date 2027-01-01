{
  const MESES =
    'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
  const RAD = Math.PI / 180,
    sen = (g) => Math.sin(g * RAD),
    cos = (g) => Math.cos(g * RAD),
    vuelta = (g) => ((g % 360) + 360) % 360;

  // --- Astronomía (fórmulas de Meeus; error menor que 0,02°) ---
  const siglos = (ms) => (ms / 864e5 + 2440587.5 - 2451545) / 36525;
  const longitudSol = (ms) => {
    const T = siglos(ms + 65000), // diferencia media entre el tiempo civil y el de las efemérides
      L = 280.46646 + 36000.76983 * T,
      M = 357.52911 + 35999.05029 * T;
    return vuelta(
      L +
        (1.914602 - 0.004817 * T) * sen(M) +
        0.019993 * sen(2 * M) +
        0.000289 * sen(3 * M) -
        0.00569 -
        0.00478 * sen(125.04 - 1934.136 * T),
    );
  };
  const ascendente = (ms, lat, lon) => {
    const T = siglos(ms),
      d = T * 36525,
      o = 125.04 - 1934.136 * T,
      oblicuidad = 23.439291 - 0.0130042 * T + 0.00256 * cos(o),
      ramc = vuelta(
        280.46061837 + 360.98564736629 * d + 0.000387933 * T * T - 0.00478 * sen(o) * cos(oblicuidad) + lon,
      );
    return vuelta(
      Math.atan2(cos(ramc), -(sen(ramc) * cos(oblicuidad) + Math.tan(lat * RAD) * sen(oblicuidad))) / RAD,
    );
  };
  const signo = (g) => Math.floor(g / 30);

  // --- Hora local del lugar, con los cambios de horario de cada época ---
  const RESPALDO = { 'America/Coyhaique': 'America/Santiago', 'America/Ciudad_Juarez': 'America/Denver' };
  const reloj = (zona) => {
    const f = (z) =>
      new Intl.DateTimeFormat('en-US', {
        timeZone: z,
        hourCycle: 'h23',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric',
      });
    let r;
    try {
      r = f(zona);
    } catch {
      r = f(RESPALDO[zona]);
    }
    return (ms) => {
      const p = Object.fromEntries(r.formatToParts(ms).map((x) => [x.type, +x.value]));
      return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    };
  };
  // Momentos posibles para una hora local: uno, dos si el reloj se atrasó, ninguno si se adelantó.
  const momentos = (local, zona) => {
    const r = reloj(zona),
      saltos = new Set([-864e5, 0, 864e5].map((h) => r(local + h) - (local + h)));
    return [...saltos]
      .map((s) => local - s)
      .filter((u) => r(u) === local)
      .sort((a, b) => a - b);
  };
  window.calculos = { longitudSol, ascendente, momentos };

  // --- Formulario ---
  const actual = new Date().getFullYear();
  MESES.forEach((m, i) => $('mes').add(new Option(m, i + 1)));
  for (let d = 1; d <= 31; d++) $('dia').add(new Option(d, d));
  for (let h = 0; h < 24; h++) $('hora').add(new Option(String(h).padStart(2, '0'), h));
  for (let m = 0; m < 60; m++) $('minuto').add(new Option(String(m).padStart(2, '0'), m));
  $('hora').value = 12;
  Object.keys(CIUDADES).forEach((p) => $('pais').add(new Option(p)));
  const ciudades = () => {
    $('ciudad').replaceChildren(...CIUDADES[$('pais').value].map((c, i) => new Option(c[0], i)));
    const capital = { Chile: 'Santiago' }[$('pais').value];
    if (capital) $('ciudad').value = CIUDADES[$('pais').value].findIndex((c) => c[0] === capital);
  };
  ciudades();
  $('pais').onchange = ciudades;
  const sinHora = () => {
    for (const i of ['hora', 'minuto']) $(i).disabled = $('sin-hora').checked;
  };
  sinHora();
  $('sin-hora').onchange = sinHora;

  const falla = (t) => {
    $('error').textContent = t;
    $('error').hidden = !t;
  };
  const nota = (i, t) => {
    $(i).textContent = t;
    $(i).hidden = !t;
  };
  const parrafos = (lista) => lista.flatMap(([t, p]) => [crea('h3', t), crea('p', p)]);
  const pinta = (x, s, etiqueta, lectura) => {
    $(x + '-etiqueta').textContent = etiqueta;
    $(x + '-carta').src = foto(s.arcano);
    $(x + '-carta').alt = `Carta ${s.carta}, del tarot Rider-Waite`;
    $(x + '-nombre').textContent = s.nombre;
    $(x + '-tema').textContent = `Tu carta: ${s.carta}`;
    $(x + '-claves').textContent = s.claves;
    $(x + '-datos').textContent = s.datos;
    $(x + '-lectura').replaceChildren(...parrafos(lectura));
    $(x + '-carta').classList.remove('sale');
    void $(x + '-carta').offsetWidth;
    $(x + '-carta').classList.add('sale');
  };
  const grados = (g) => {
    const m = Math.floor((g % 30) * 60);
    return `${Math.floor(m / 60)}° ${String(m % 60).padStart(2, '0')}′`;
  };

  let ultimo;
  $('datos').onsubmit = (e) => {
    e.preventDefault();
    const dia = +$('dia').value,
      mes = +$('mes').value,
      escrito = $('anio').value.trim(),
      anio = +escrito,
      conHora = !$('sin-hora').checked,
      [ciudad, lat, lon, zona] = CIUDADES[$('pais').value][+$('ciudad').value];
    if (!/^\d{4}$/.test(escrito) || anio < 1900 || anio > actual)
      return falla(`Escribe tu año de nacimiento, entre 1900 y ${actual}.`);
    if (dia > new Date(anio, mes, 0).getDate())
      return falla(`El ${dia} de ${MESES[mes - 1]} no existió en ${anio}. Revisa la fecha.`);
    let inicio, fin, posibles;
    if (conHora) {
      posibles = momentos(Date.UTC(anio, mes - 1, dia, +$('hora').value, +$('minuto').value), zona);
      if (!posibles.length)
        return falla(
          'Esa hora no existió ese día en esa ciudad, porque el reloj se adelantó. Prueba con una hora más.',
        );
      [inicio, fin] = [posibles[0], posibles[posibles.length - 1]];
    } else {
      const medio = momentos(Date.UTC(anio, mes - 1, dia, 12), zona)[0];
      [inicio, fin] = [medio - 432e5, medio + 432e5];
    }
    falla('');
    cuenta(conHora ? 'sacar-ascendente' : 'sacar-signo');

    const medio = (inicio + fin) / 2,
      [s1, s2] = [signo(longitudSol(inicio)), signo(longitudSol(fin))],
      iSol = signo(longitudSol(medio)),
      sol = SIGNOS[iSol];
    nota(
      'sol-nota',
      s1 === s2
        ? ''
        : `Ese día el Sol pasó de ${SIGNOS[s1].nombre} a ${SIGNOS[s2].nombre}. Para saber cuál es el tuyo necesitas la hora exacta.`,
    );
    pinta('sol', sol, 'Tu signo solar', [
      [`Por qué ${sol.carta}`, sol.union],
      ['Tu esencia', sol.sol[0]],
      ['Amor y vínculos', sol.sol[1]],
      ['Trabajo y proyectos', sol.sol[2]],
      ['El desafío', sol.sol[3]],
      ...(conHora ? [] : [['Un consejo práctico', sol.consejo]]),
    ]);
    $('panel-asc').hidden = !conHora;
    $('falta-hora').hidden = conHora;
    $('sol-frase').textContent = `«${sol.frase}»`;

    let asc;
    if (conHora) {
      const g = ascendente(posibles[0], lat, lon);
      asc = SIGNOS[signo(g)];
      // ¿Cambiaría con diez minutos de diferencia o con la otra hora posible?
      const cerca = [posibles[0] - 6e5, posibles[0] + 6e5, ...posibles.slice(1)]
        .map((u) => SIGNOS[signo(ascendente(u, lat, lon))].nombre)
        .filter((n) => n !== asc.nombre);
      nota(
        'asc-nota',
        (cerca.length
          ? `Estás cerca del cambio de signo: con unos minutos de diferencia${posibles.length > 1 ? ' o con el otro horario de esa noche' : ''} sería ${[...new Set(cerca)].join(' o ')}. Comprueba tu hora exacta. `
          : '') +
          (anio < 1970
            ? 'Para nacimientos anteriores a 1970, el horario oficial de la época puede no estar completo.'
            : ''),
      );
      pinta('asc', asc, 'Tu ascendente', [
        [
          'Qué es el ascendente',
          'Es el signo que asomaba por el horizonte este cuando naciste. Habla de tu forma de presentarte y de empezar las cosas. El signo solar habla de tu esencia.',
        ],
        ['Cómo te ven', asc.asc[0]],
        ['Tu camino', asc.asc[1]],
        [`Por qué ${asc.carta}`, asc.union],
        ['Cómo se une con tu signo', une(sol, asc)],
        ['Un consejo práctico', asc.consejo],
      ]);
      $('asc-frase').textContent = `«${asc.frase}»`;
      $('asc-grado').textContent = `Ascendente a ${grados(g)} de ${asc.nombre}, calculado para ${ciudad}.`;
    }
    $('resumen').textContent = `Sol en ${sol.nombre}` + (asc ? ` · Ascendente en ${asc.nombre}` : '');
    ultimo = { sol, asc };
    $('aviso').textContent = '';
    $('resultado').hidden = false;
    $('resumen').focus({ preventScroll: true });
    $('resultado').scrollIntoView({ block: 'start' });
  };
  // Relación entre los elementos del Sol y del ascendente.
  const une = (sol, asc) => {
    const a = sol.datos.split(' ')[0],
      b = asc.datos.split(' ')[0],
      par = [a, b].sort().join('-');
    if (sol === asc)
      return `Tu signo y tu ascendente son ${sol.nombre}. Lo que muestras y lo que llevas dentro hablan el mismo idioma: la gente te conoce bastante rápido, y tus virtudes y excesos se notan el doble.`;
    const inicio = `Por dentro te mueve ${sol.nombre} (${a.toLowerCase()}) y hacia afuera apareces como ${asc.nombre} (${b.toLowerCase()}). `;
    return (
      inicio +
      {
        'Aire-Aire':
          'Comparten elemento: las ideas y las palabras fluyen. Recuerda bajar de la cabeza al cuerpo.',
        'Fuego-Fuego': 'Comparten elemento: hay entusiasmo de sobra. Recuerda descansar antes de agotarte.',
        'Agua-Agua':
          'Comparten elemento: sientes mucho y muy hondo. Recuerda distinguir lo tuyo de lo ajeno.',
        'Tierra-Tierra':
          'Comparten elemento: eres una persona de hechos. Recuerda dejar sitio a la sorpresa.',
        'Aire-Fuego':
          'Se alimentan entre sí: el aire aviva el fuego. Tienes ideas y ganas de llevarlas a cabo.',
        'Agua-Tierra':
          'Se nutren entre sí: el agua fertiliza la tierra. Tienes sensibilidad y la capacidad de darle forma.',
        'Agua-Fuego':
          'Es un contraste intenso: pasión y emoción juntas. Date un momento antes de reaccionar y serán tu gran fuerza.',
        'Fuego-Tierra':
          'Es un contraste útil: impulso y paciencia. Cuando se ponen de acuerdo, construyes cosas que duran.',
        'Agua-Aire':
          'Es un contraste rico: sientes y analizas a la vez. Nombrar tus emociones te dará claridad.',
        'Aire-Tierra':
          'Es un contraste práctico: ideas y realidad. Te ayudará probar las ideas pronto y en pequeño.',
      }[par]
    );
  };
  $('otra').onclick = () => {
    $('resultado').hidden = true;
    $('datos').scrollIntoView({ block: 'start' });
    $('dia').focus({ preventScroll: true });
  };
  // La imagen no incluye la fecha, la hora ni la ciudad.
  $('imagen').onclick = () => {
    const { sol, asc } = ultimo,
      s = asc || sol;
    comparte({
      n: s.arcano,
      titulo: asc ? `Ascendente en ${s.nombre}` : `Soy ${s.nombre}`,
      nombre: s.carta,
      tema: asc ? `Sol en ${sol.nombre}` : s.claves,
      archivo: asc ? 'mi-ascendente.png' : 'mi-signo.png',
      accion: 'guardar-imagen-signo',
      boton: $('imagen'),
      aviso: $('aviso'),
    });
  };
}
