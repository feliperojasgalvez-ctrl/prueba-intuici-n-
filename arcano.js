{
  const $ = (i) => document.getElementById(i);
  // Contador anónimo (GoatCounter): solo envía el nombre de la acción, nunca la fecha ni el arcano.
  const enviados = [];
  const cuenta = (accion) => {
    if (['localhost', '127.0.0.1', ''].includes(location.hostname)) return;
    const q = new URLSearchParams({ p: accion || '/arcano', rnd: Math.random().toString(36).slice(2) });
    if (accion) q.set('e', 'true');
    else q.set('r', document.referrer);
    const i = new Image();
    i.src = 'https://refugioarcano.goatcounter.com/count?' + q;
    enviados.push(i);
  };
  cuenta();
  document
    .querySelectorAll('[data-cuenta]')
    .forEach((a) => a.addEventListener('click', () => cuenta('boton-' + a.dataset.cuenta)));
  const MESES =
    'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
  // Número romano, nombre, tema, texto y pregunta. El Loco es el 0 y corresponde al 22.
  const ARCANOS = [
    [
      '0',
      'El Loco',
      'Comienzos y libertad',
      'Un año para empezar sin tener todo resuelto. La curiosidad puede llevarte más lejos que el plan perfecto. Lleva poco equipaje y mira dónde pisas.',
      '¿Qué harías si no tuvieras miedo a parecer principiante?',
    ],
    [
      'I',
      'El Mago',
      'Iniciativa y recursos',
      'Un año para poner en marcha lo que imaginas. Ya tienes más herramientas de las que crees. Elige una idea y dale forma.',
      '¿Qué puedes empezar hoy con lo que ya tienes?',
    ],
    [
      'II',
      'La Sacerdotisa',
      'Intuición y silencio',
      'Un año para escuchar antes de hablar. No todo necesita respuesta inmediata. Presta atención a lo que sientes cuando baja el ruido.',
      '¿Qué sabes ya, aunque todavía no lo digas?',
    ],
    [
      'III',
      'La Emperatriz',
      'Creatividad y cuidado',
      'Un año para nutrir lo que quieres ver crecer. Tus proyectos y tus vínculos piden tiempo, placer y paciencia.',
      '¿Qué necesita más cuidado en tu vida?',
    ],
    [
      'IV',
      'El Emperador',
      'Orden y estructura',
      'Un año para construir bases firmes. Los límites claros y los buenos hábitos te darán más libertad de la que parece.',
      '¿Dónde te hace falta un límite?',
    ],
    [
      'V',
      'El Sumo Sacerdote',
      'Aprendizaje y guía',
      'Un año para estudiar, preguntar y compartir lo aprendido. Conserva las tradiciones que te sostienen y revisa las que ya no.',
      '¿De quién quieres aprender este año?',
    ],
    [
      'VI',
      'Los Enamorados',
      'Elecciones y vínculos',
      'Un año para elegir desde lo que valoras. En el amor, la amistad o el trabajo, cada sí también es un no a otra cosa.',
      '¿Qué decisión se parece más a ti?',
    ],
    [
      'VII',
      'El Carro',
      'Avance y determinación',
      'Un año para tomar las riendas. Hay fuerzas que tiran hacia lados distintos, y tu tarea es darles una sola dirección.',
      '¿Hacia dónde quieres avanzar de verdad?',
    ],
    [
      'VIII',
      'La Fuerza',
      'Valor y paciencia',
      'Un año para usar la firmeza sin dureza. Lo que cuesta se doma con calma, constancia y ternura hacia ti.',
      '¿Qué parte de ti necesita paciencia en lugar de lucha?',
    ],
    [
      'IX',
      'El Ermitaño',
      'Pausa y búsqueda interior',
      'Un año para bajar el ritmo y mirar hacia dentro. Elegir momentos a solas no es alejarse: es volver con más claridad.',
      '¿Qué se aclara cuando te das tiempo a solas?',
    ],
    [
      'X',
      'La Rueda de la Fortuna',
      'Cambios y ciclos',
      'Un año de movimiento. No controlas cada giro, pero sí cómo te adaptas. Aprovecha lo que llega y suelta lo que se va.',
      '¿Qué ciclo está terminando para ti?',
    ],
    [
      'XI',
      'La Justicia',
      'Equilibrio y verdad',
      'Un año para decidir con honestidad y asumir lo que te corresponde. Poner las cuentas claras aligera el camino.',
      '¿Qué conversación pendiente pide honestidad?',
    ],
    [
      'XII',
      'El Colgado',
      'Pausa y otra mirada',
      'Un año para ver lo mismo desde otro ángulo. A veces no avanzar es la forma de entender. Suelta la prisa.',
      '¿Qué cambia si lo miras al revés?',
    ],
    [
      'XIII',
      'La Muerte',
      'Cierre y transformación',
      'No habla de una muerte física. Es un año para cerrar etapas y hacer sitio a lo nuevo, con gratitud por lo que fue.',
      '¿Qué etapa quieres despedir?',
    ],
    [
      'XIV',
      'La Templanza',
      'Calma y armonía',
      'Un año para encontrar la medida justa. Mezclar, ajustar y esperar da mejores frutos que los extremos.',
      '¿Dónde te haría bien un punto medio?',
    ],
    [
      'XV',
      'El Diablo',
      'Deseos y apegos',
      'Un año para mirar de frente lo que te ata: hábitos, miedos o relaciones. Las cadenas de esta carta están más sueltas de lo que parecen.',
      '¿Qué te retiene porque se lo permites?',
    ],
    [
      'XVI',
      'La Torre',
      'Ruptura y verdad',
      'Un año para dejar caer lo que no tenía buena base. Puede sacudir, y también despeja el terreno para construir mejor.',
      '¿Qué sostienes solo por costumbre?',
    ],
    [
      'XVII',
      'La Estrella',
      'Esperanza e inspiración',
      'Un año para recuperar la confianza. Después de la tormenta, vuelve lo sencillo: descansar, crear y mostrarte sin máscaras.',
      '¿Qué sueño merece otra oportunidad?',
    ],
    [
      'XVIII',
      'La Luna',
      'Emociones y misterio',
      'Un año para caminar aunque no se vea todo el camino. Atiende tus sueños y emociones, y comprueba antes de dar algo por cierto.',
      '¿Qué miedo se hace pequeño cuando lo nombras?',
    ],
    [
      'XIX',
      'El Sol',
      'Alegría y claridad',
      'Un año para brillar sin pedir permiso. Comparte lo que te alegra y deja que otras personas lo vean.',
      '¿Qué te hace sentir con vida?',
    ],
    [
      'XX',
      'El Juicio',
      'Despertar y balance',
      'Un año para revisar tu historia y responder a lo que te llama. Perdonar, también a ti, abre una etapa nueva.',
      '¿Qué versión de ti quiere despertar?',
    ],
    [
      'XXI',
      'El Mundo',
      'Logro y plenitud',
      'Un año para completar lo que empezaste y celebrarlo. Mira cuánto has recorrido antes de elegir el próximo viaje.',
      '¿Qué logro todavía no has celebrado?',
    ],
  ];
  const crea = (etiqueta, texto) => Object.assign(document.createElement(etiqueta), { textContent: texto });
  const cifras = (n) => [...String(n)].reduce((a, c) => a + +c, 0);
  // Devuelve el arcano (0 a 21) y los pasos del cálculo.
  const calcula = (dia, mes, anio) => {
    let n = dia + mes + anio;
    const pasos = [`${dia} + ${mes} + ${anio} = ${n}`];
    while (n > 22) {
      const s = cifras(n);
      pasos.push(`${[...String(n)].join(' + ')} = ${s}`);
      n = s;
    }
    return { n: n % 22, pasos: pasos.join(' → ') + (n === 22 ? ' (El Loco)' : '') };
  };
  const foto = (n) => `arcanos/${String(n).padStart(2, '0')}.webp`;
  const diasDe = (mes, anio) => new Date(anio, mes, 0).getDate();

  const hoy = new Date(),
    actual = hoy.getFullYear();
  const opcion = (v, t, elegida) => new Option(t, v, elegida, elegida);
  MESES.forEach((m, i) => $('mes').add(opcion(i + 1, m)));
  // En diciembre se propone el año que empieza.
  [actual - 1, actual, actual + 1].forEach((a) =>
    $('anio').add(opcion(a, a, a === actual + (hoy.getMonth() === 11 ? 1 : 0))),
  );
  const dias = () => {
    const antes = +$('dia').value || 1,
      max = diasDe(+$('mes').value, 2000);
    $('dia').replaceChildren(...Array.from({ length: max }, (_, i) => opcion(i + 1, i + 1)));
    $('dia').value = Math.min(antes, max);
  };
  dias();
  $('mes').onchange = dias;

  let ultimo;
  const falla = (t) => {
    $('error').textContent = t;
    $('error').hidden = !t;
  };
  $('datos').onsubmit = (e) => {
    e.preventDefault();
    const dia = +$('dia').value,
      mes = +$('mes').value,
      anio = +$('anio').value,
      escrito = $('nacimiento').value.trim(),
      nacio = +escrito;
    if (escrito && !(/^\d{4}$/.test(escrito) && nacio >= 1900 && nacio <= actual))
      return falla(`Escribe un año entre 1900 y ${actual}, o deja el espacio vacío.`);
    if (escrito && dia > diasDe(mes, nacio))
      return falla(`El 29 de febrero no existió en ${nacio}. Revisa la fecha.`);
    falla('');

    const { n, pasos } = calcula(dia, mes, anio),
      [romano, nombre, tema, texto, pregunta] = ARCANOS[n];
    ultimo = { n, anio };
    cuenta('sacar-arcano');
    $('r-anio').textContent = `Tu arcano de ${anio}`;
    $('r-carta').src = foto(n);
    $('r-carta').alt = `Carta ${nombre}, del tarot Rider-Waite`;
    $('r-nombre').textContent = `${romano} · ${nombre}`;
    $('r-tema').textContent = tema;
    $('r-texto').textContent = texto;
    const [carta, tuAnio, amor, trabajo, desafio, consejo] = LECTURAS[n],
      [claves, inicio, mitad, cierre, bienestar, frase] = EXTRAS[n];
    $('r-claves').textContent = claves;
    $('r-frase').textContent = `«${frase}»`;
    $('r-lectura').replaceChildren(
      ...[
        ['Qué muestra la carta', carta],
        [`Tu ${anio} con este arcano`, tuAnio],
        [
          'El año por etapas',
          `Primeros meses. ${inicio}`,
          `Mitad de año. ${mitad}`,
          `Cierre del año. ${cierre}`,
        ],
        ['Amor y vínculos', amor],
        ['Trabajo y proyectos', trabajo],
        ['Bienestar', bienestar],
        ['El desafío', desafio],
        ['Un consejo práctico', consejo],
      ].flatMap(([titulo, ...parrafos]) => [crea('h3', titulo), ...parrafos.map((t) => crea('p', t))]),
    );
    $('r-pregunta').textContent = pregunta;
    $('r-cuenta').textContent = pasos;
    $('aviso').textContent = '';
    $('nacer').hidden = !escrito;
    if (escrito) {
      const b = calcula(dia, mes, nacio);
      $('n-carta').src = foto(b.n);
      $('n-carta').alt = `Carta ${ARCANOS[b.n][1]}`;
      $('n-nombre').textContent = `${ARCANOS[b.n][0]} · ${ARCANOS[b.n][1]}`;
      $('n-tema').textContent = `${ARCANOS[b.n][2]}. No cambia nunca.`;
      $('n-cuenta').textContent = b.pasos;
      $('n-texto').textContent = LECTURAS[b.n][6];
    }
    $('resultado').hidden = false;
    $('r-carta').classList.remove('sale');
    void $('r-carta').offsetWidth;
    $('r-carta').classList.add('sale');
    $('r-nombre').focus({ preventScroll: true });
    $('resultado').scrollIntoView({ block: 'start' });
  };
  $('otra').onclick = () => {
    $('resultado').hidden = true;
    $('datos').scrollIntoView({ block: 'center' });
    $('dia').focus({ preventScroll: true });
  };

  // Imagen vertical (1080 × 1920) para compartir. No incluye la fecha de nacimiento.
  const carga = (src) =>
    new Promise((ok, mal) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = mal;
      i.src = src;
    });
  const dibuja = async ({ n, anio }) => {
    const [carta, logo] = await Promise.all([carga(foto(n)), carga('logo.webp')]);
    await Promise.all(['600 60px Cinzel', '40px Marcellus'].map((f) => document.fonts.load(f)));
    const c = document.createElement('canvas');
    c.width = 1080;
    c.height = 1920;
    const g = c.getContext('2d');
    const fondo = g.createRadialGradient(540, 880, 60, 540, 880, 1150);
    fondo.addColorStop(0, '#6b3d22');
    fondo.addColorStop(0.45, '#2a1f1b');
    fondo.addColorStop(1, '#0f0f11');
    g.fillStyle = fondo;
    g.fillRect(0, 0, 1080, 1920);
    g.drawImage(logo, 370, 215, 340, (340 * logo.height) / logo.width);
    g.textAlign = 'center';
    const linea = (t, y, fuente, color, ancho = 940) => {
      g.font = fuente;
      g.fillStyle = color;
      const k = Math.min(1, ancho / g.measureText(t).width);
      g.font = fuente.replace(/(\d+)px/, (_, p) => Math.floor(p * k) + 'px');
      g.fillText(t, 540, y);
    };
    linea(`Mi arcano de ${anio}`, 398, '600 66px Cinzel', '#ffffff');
    const w = 480,
      h = (w * carta.height) / carta.width,
      x = 540 - w / 2,
      y = 455;
    g.save();
    g.shadowColor = '#f08a40';
    g.shadowBlur = 90;
    g.fillStyle = '#f4e9d8';
    g.beginPath();
    g.roundRect(x - 14, y - 14, w + 28, h + 28, 26);
    g.fill();
    g.restore();
    g.drawImage(carta, x, y, w, h);
    linea(ARCANOS[n][1], y + h + 112, '600 80px Cinzel', '#ffd9ba');
    linea(ARCANOS[n][2], y + h + 180, '46px Marcellus', '#f6e9de');
    linea('¿Cuál es el tuyo? @refugioarcano', y + h + 262, '40px Marcellus', '#eab087');
    return new Promise((ok) => c.toBlob(ok, 'image/png'));
  };
  $('imagen').onclick = async () => {
    const b = $('imagen');
    b.disabled = true;
    $('aviso').textContent = 'Preparando tu imagen…';
    try {
      const nombre = `mi-arcano-${ultimo.anio}.png`,
        blob = await dibuja(ultimo),
        archivo = new File([blob], nombre, { type: 'image/png' });
      // En el teléfono se abre el menú de compartir; en el computador se descarga.
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [archivo] }))
        await navigator.share({ files: [archivo] });
      else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = nombre;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      }
      cuenta('guardar-imagen');
      $('aviso').textContent = 'Listo. Etiqueta a @refugioarcano si la publicas.';
    } catch (x) {
      $('aviso').textContent =
        x.name === 'AbortError' ? '' : 'No se pudo crear la imagen. Prueba con una captura de pantalla.';
    }
    b.disabled = false;
  };
}
