{
  const $ = (i) => document.getElementById(i),
    P = '#4b2a7b',
    L = '#b795e6',
    C = '#fbf3e6',
    A = '#f07a55',
    Y = '#e9c58f';
  const sv = (b, bg = C) =>
    `<svg viewBox="0 0 100 140" aria-hidden="true"><rect width="100" height="140" fill="${bg}"/>${b}</svg>`;
  const ci = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`,
    pa = (d, f) => `<path d="${d}" fill="${f}"/>`,
    ln = (d, c = P, w = 3) =>
      `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const star = (x, y, r, f, n = 8) => {
    let d = '';
    for (let i = 0; i < n * 2; i++) {
      const a = (Math.PI * i) / n - Math.PI / 2,
        q = i % 2 ? r * 0.42 : r;
      d += (i ? 'L' : 'M') + (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1);
    }
    return pa(d + 'Z', f);
  };
  const sun = (x, y, r) => star(x, y, r * 1.6, A, 12) + ci(x, y, r, Y),
    moon = (x, y, r, f = L) =>
      pa(
        `M${x + r * 0.4} ${y - r}A${r} ${r} 0 1 0 ${x + r * 0.4} ${y + r}A${r * 0.85} ${r * 1.05} 0 0 1 ${x + r * 0.4} ${y - r}Z`,
        f,
      );
  const per = (x, y, h, f) =>
    ci(x, y, h * 0.13, Y) +
    pa(
      `M${x} ${y + h * 0.13}Q${x + h * 0.2} ${y + h * 0.2} ${x + h * 0.3} ${y + h * 0.85}H${x - h * 0.3}Q${x - h * 0.2} ${y + h * 0.2} ${x} ${y + h * 0.13}Z`,
      f,
    );
  const hill = (f) => pa('M0 112Q30 92 60 108T100 102V140H0Z', f),
    crown = (x, y) => pa(`M${x - 9} ${y}l-2-10 6 5 5-8 5 8 6-5-2 10Z`, A);
  const back = sv(
    `<rect x="7" y="7" width="86" height="126" rx="7" fill="none" stroke="${L}" stroke-width="2"/>` +
      star(50, 70, 34, '#6b45a3') +
      moon(48, 70, 15, C) +
      [
        [22, 24],
        [78, 24],
        [22, 116],
        [78, 116],
      ]
        .map((p) => star(...p, 8, L, 4))
        .join(''),
    '#5b3691',
  );
  const SY = [
    ['Luna', sv(moon(50, 70, 30, P) + star(68, 60, 8, A, 4))],
    ['Sol', sv(sun(50, 70, 20))],
    ['Estrella', sv(star(50, 70, 36, L) + star(50, 70, 18, P, 4))],
    [
      'Llama',
      sv(
        pa('M50 28Q84 68 72 94Q62 114 50 114Q38 114 28 94Q20 72 42 58Q44 44 50 28Z', A) +
          pa('M51 70Q66 90 58 102Q50 112 42 102Q36 90 51 70Z', Y),
      ),
    ],
    [
      'Ojo',
      sv(
        pa('M12 70Q50 32 88 70Q50 108 12 70Z', L) +
          ci(50, 70, 17, P) +
          ci(55, 65, 5, C) +
          ln('M50 36V26M28 42L22 33M72 42L78 33'),
      ),
    ],
  ];
  // nombre, número, dibujo, luz, sombra, pregunta
  const AR = [
    [
      'El Loco',
      '0',
      sun(78, 28, 9) +
        pa('M0 108H62L70 140H0Z', L) +
        per(40, 52, 64, P) +
        ln('M48 70L68 46') +
        ci(70, 44, 7, A),
      'Comienzo, libertad, salto de confianza',
      'Imprudencia, huida, falta de rumbo',
      '¿Qué harías si no necesitaras garantías?',
    ],
    [
      'El Mago',
      'I',
      per(50, 38, 70, A) +
        ln('M50 17C44 9 36 9 36 17S44 25 50 17S64 9 64 17S56 25 50 17Z', P, 3) +
        pa('M12 98H88V106H12ZM20 106H26V134H20ZM74 106H80V134H74Z', P) +
        ci(28, 92, 6, Y) +
        star(50, 91, 7, L, 5) +
        ln('M68 94L80 82'),
      'Voluntad, habilidad, recursos en acción',
      'Manipulación, dispersión, engaño',
      '¿Qué herramienta ya tienes y no estás usando?',
    ],
    [
      'La Sacerdotisa',
      'II',
      pa('M10 24H24V124H10Z', P) +
        pa('M76 24H90V124H76Z', L) +
        per(50, 50, 80, P) +
        moon(50, 28, 9, A) +
        pa('M40 86H60V98H40Z', C),
      'Intuición, silencio, saber interior',
      'Secretos, desconexión, frialdad',
      '¿Qué sabes ya, aunque no lo hayas dicho?',
    ],
    [
      'La Emperatriz',
      'III',
      hill('#a9b878') +
        per(50, 46, 82, A) +
        crown(50, 36) +
        star(20, 28, 6, L, 4) +
        star(80, 28, 6, L, 4) +
        ln('M16 124V98M24 126V102M80 122V96M88 124V100', Y, 4),
      'Fertilidad, cuidado, abundancia',
      'Sobreprotección, dependencia, bloqueo creativo',
      '¿Qué está creciendo gracias a tu cuidado?',
    ],
    [
      'El Emperador',
      'IV',
      pa('M22 40H78V128H22Z', P) +
        per(50, 50, 80, A) +
        crown(50, 40) +
        ln('M80 60V120', Y, 4) +
        ci(80, 56, 6, Y),
      'Estructura, autoridad, estabilidad',
      'Rigidez, control, dureza',
      '¿Dónde hace falta un límite claro?',
    ],
    [
      'El Hierofante',
      'V',
      per(50, 42, 78, L) +
        pa('M42 33L50 12L58 33Z', A) +
        ln('M78 40V122M70 52H86M72 62H84', P, 4) +
        per(24, 98, 38, P) +
        per(66, 104, 34, P),
      'Tradición, enseñanza, sentido compartido',
      'Dogma, conformismo, juicio moral',
      '¿Qué enseñanza heredada sigue siendo tuya?',
    ],
    [
      'Los Enamorados',
      'VI',
      sun(50, 28, 11) + hill(L) + per(30, 66, 60, A) + per(70, 66, 60, P),
      'Elección, vínculo, valores en común',
      'Indecisión, desarmonía, evasión',
      '¿Qué elección te acerca a lo que valoras?',
    ],
    [
      'El Carro',
      'VII',
      per(50, 36, 60, A) +
        pa('M22 72H78V104H22Z', P) +
        star(50, 88, 11, Y, 8) +
        ci(28, 114, 14, L) +
        ci(72, 114, 14, L) +
        ci(28, 114, 5, P) +
        ci(72, 114, 5, P) +
        star(30, 22, 5, A, 4) +
        star(70, 22, 5, A, 4),
      'Dirección, avance, dominio de fuerzas opuestas',
      'Agresividad, descontrol, prisa',
      '¿Quién lleva las riendas en este momento?',
    ],
    [
      'La Fuerza',
      'VIII',
      per(34, 42, 82, L) +
        star(66, 88, 30, A, 10) +
        ci(66, 88, 19, Y) +
        ci(60, 85, 2.5, P) +
        ci(72, 85, 2.5, P) +
        ln('M62 95q4 5 8 0', P, 2.5),
      'Coraje sereno, paciencia, templar el instinto',
      'Inseguridad, represión, impulsividad',
      '¿Qué impulso necesita suavidad y no lucha?',
    ],
    [
      'El Ermitaño',
      'IX',
      pa('M0 118L50 100L100 118V140H0Z', '#d9cde9') +
        per(42, 44, 78, P) +
        ln('M70 62V122', A, 4) +
        star(72, 54, 13, Y, 6) +
        ln('M50 66L70 58'),
      'Introspección, búsqueda, guía interior',
      'Aislamiento, encierro, soledad no elegida',
      '¿Qué respuesta pide silencio?',
    ],
    [
      'La Rueda de la Fortuna',
      'X',
      ci(50, 70, 38, P) +
        ci(50, 70, 31, C) +
        [0, 1, 2, 3]
          .map((i) => {
            const a = (i * Math.PI) / 4;
            return ln(
              `M${50 - 31 * Math.cos(a)} ${70 - 31 * Math.sin(a)}L${50 + 31 * Math.cos(a)} ${70 + 31 * Math.sin(a)}`,
              L,
            );
          })
          .join('') +
        ci(50, 70, 9, A) +
        star(50, 18, 7, A, 4) +
        star(50, 122, 7, L, 4),
      'Ciclo, giro, oportunidad',
      'Resistencia al cambio, repetición',
      '¿Qué ciclo reconoces aquí?',
    ],
    [
      'La Justicia',
      'XI',
      ln('M50 24V118M20 46H80M34 118H66', P, 4) +
        pa('M8 76H32Q30 88 20 88T8 76Z', A) +
        pa('M68 76H92Q90 88 80 88T68 76Z', A) +
        ln('M20 46L10 76M20 46L30 76M80 46L70 76M80 46L90 76', P, 2) +
        ci(50, 22, 7, Y),
      'Equilibrio, verdad, responsabilidad',
      'Parcialidad, evasión, dureza al juzgar',
      '¿Qué cambia si miras ambos lados?',
    ],
    [
      'El Colgado',
      'XII',
      ln('M20 126V20H80V126', P, 5) +
        `<g transform="rotate(180 50 62)">${per(50, 38, 66, A)}${ci(50, 38, 15, 'none')}</g>` +
        star(50, 86, 20, Y, 12) +
        ci(50, 86, 9, L),
      'Pausa, entrega, mirar desde otro ángulo',
      'Estancamiento, sacrificio inútil',
      '¿Qué ves si das vuelta la situación?',
    ],
    [
      'La Muerte',
      'XIII',
      sun(80, 96, 11) +
        pa('M0 106H100V140H0Z', P) +
        ln('M36 122L58 30', Y, 4) +
        pa('M58 30Q22 22 12 54Q32 36 57 40Z', L) +
        star(70, 124, 8, A, 5) +
        ln('M22 132V118', C, 3) +
        ci(22, 114, 5, A),
      'Cierre, transformación, despejar',
      'Apego, miedo a soltar',
      '¿Qué terminó y todavía no despides?',
    ],
    [
      'La Templanza',
      'XIV',
      per(50, 38, 82, L) +
        pa('M42 54Q8 40 12 88Q30 82 42 66Z', P) +
        pa('M58 54Q92 40 88 88Q70 82 58 66Z', P) +
        ln('M36 76Q50 98 64 90', A, 4) +
        ci(35, 74, 6, Y) +
        ci(65, 91, 6, Y),
      'Mezcla justa, paciencia, sanar el ritmo',
      'Exceso, desajuste, impaciencia',
      '¿Qué dos partes de ti piden mezclarse?',
    ],
    [
      'El Diablo',
      'XV',
      star(50, 48, 30, P, 5) +
        pa('M30 34L20 12L42 26ZM70 34L80 12L58 26Z', A) +
        per(26, 90, 42, L) +
        per(74, 90, 42, L) +
        ln('M30 104Q50 122 70 104', Y, 4),
      'Deseo, vitalidad, reconocer la sombra',
      'Atadura, compulsión, dependencia',
      '¿Qué cadena podrías quitarte hoy?',
    ],
    [
      'La Torre',
      'XVI',
      pa('M34 44H66L70 132H30Z', P) +
        pa('M28 44H72V34H64V40H56V34H46V40H38V34H28Z', L) +
        pa('M84 6L58 38H70L52 64L88 32H74L94 6Z', A) +
        pa('M44 74h12v14H44Z', Y) +
        hill('#d9cde9'),
      'Revelación, ruptura de lo falso, liberación',
      'Crisis evitada, caos, negación',
      '¿Qué verdad sacude lo que construiste?',
    ],
    [
      'La Estrella',
      'XVII',
      star(50, 40, 24, Y, 8) +
        [
          [18, 22],
          [82, 22],
          [20, 60],
          [80, 60],
        ]
          .map((p) => star(...p, 7, L, 8))
          .join('') +
        pa('M0 104Q25 94 50 104T100 104V140H0Z', L) +
        per(50, 74, 44, P) +
        ln('M18 122H40M58 128H84', C),
      'Esperanza, calma, inspiración',
      'Desánimo, distancia, idealización',
      '¿Qué luz pequeña sigue encendida?',
    ],
    [
      'La Luna',
      'XVIII',
      moon(52, 36, 20, Y) +
        pa('M4 72H20V116H4ZM80 72H96V116H80Z', P) +
        hill(L) +
        pa('M44 140L48 104H54L62 140Z', C) +
        ln('M26 116q2-14 10-12M74 114q-2-14-10-12', P, 5),
      'Sueños, inconsciente, ambigüedad',
      'Confusión, temor, autoengaño',
      '¿Qué es percepción y qué es miedo?',
    ],
    [
      'El Sol',
      'XIX',
      sun(50, 44, 21) +
        pa('M0 98H100V140H0Z', '#a9b878') +
        per(50, 84, 44, L) +
        star(18, 108, 9, A, 8) +
        star(82, 108, 9, A, 8),
      'Claridad, alegría, vitalidad',
      'Ego, optimismo ciego, agotamiento',
      '¿Qué se ve claro cuando dejas de esconderlo?',
    ],
    [
      'El Juicio',
      'XX',
      pa('M20 24L64 40L60 52L16 34Z', Y) +
        pa('M64 32L84 46L56 62Z', A) +
        pa('M0 116H100V140H0Z', P) +
        per(24, 82, 44, L) +
        per(50, 76, 50, L) +
        per(76, 82, 44, L),
      'Despertar, llamado, balance honesto',
      'Culpa, autocrítica, sordera al llamado',
      '¿Qué te está llamando otra vez?',
    ],
    [
      'El Mundo',
      'XXI',
      `<ellipse cx="50" cy="70" rx="32" ry="46" fill="none" stroke="#8fa05c" stroke-width="8"/>` +
        per(50, 48, 56, P) +
        [
          [14, 18, A],
          [86, 18, L],
          [14, 122, L],
          [86, 122, A],
        ]
          .map((p) => star(p[0], p[1], 9, p[2], 5))
          .join(''),
      'Culminación, integración, plenitud',
      'Cierre pendiente, demora',
      '¿Qué puedes dar por completo?',
    ],
  ];
  const M = {
    c: ['Carta oculta', 5, '¿Qué símbolo hay detrás?'],
    l: ['Busca la Luna', 4, 'La Luna está en una de estas cartas. ¿En cuál?'],
    p: ['Péndulo', 2, 'Una semilla está bajo una de las dos copas. ¿Hacia dónde tira?'],
  };
  const N = 10,
    rnd = (n) => {
      const u = new Uint32Array(1);
      crypto.getRandomValues(u);
      return Math.floor((u[0] / 4294967296) * n);
    };
  let g = {
      m: 'c',
      r: 0,
      res: [],
      tg: 0,
      dk: [1, 2, 3, 4],
      pk: null,
      st: false,
      ar: -1,
      d: '',
      seen: false,
    },
    tick = 0,
    left = 30;
  const zero = () => ({ c: [0, 0, 0, 0], l: [0, 0, 0, 0], p: [0, 0, 0, 0] });
  let base = zero(),
    del = zero(),
    notes = [],
    db = null,
    uid = null,
    busy = false,
    loc = false;
  const add = (a, b) => {
    const o = zero();
    for (const k in o) o[k] = o[k].map((_, i) => (+a?.[k]?.[i] || 0) + (+b?.[k]?.[i] || 0));
    return o;
  };

  function draw() {
    const im = g.m == 'i',
      k = M[g.m],
      done = g.pk != null,
      end = !im && g.r >= N;
    document
      .querySelectorAll('nav button')
      .forEach((b) => b.setAttribute('aria-pressed', b.dataset.m == g.m));
    $('imp').hidden = !im;
    $('opts').hidden = im || end || g.m == 'l';
    $('fu').hidden = im || end || done;
    $('fu').setAttribute('aria-pressed', g.st);
    $('stage').className = g.m == 'l' ? 'four' : '';
    $('dots').innerHTML = '';
    if (im) {
      const a = AR[g.ar];
      $('rn').textContent = g.seen ? '' : 'Mira y escribe';
      $('ask').textContent = g.seen ? '' : '¿Qué es lo primero que te dice?';
      $('ask').hidden = g.seen;
      $('stage').innerHTML =
        `<div class="card open" role="img" aria-label="${g.seen ? a[0] : 'Carta de un arcano mayor'}">${sv(a[2])}</div>`;
      $('txt').readOnly = g.seen;
      $('tim').hidden = g.seen;
      $('key').hidden = !g.seen;
      $('key').innerHTML =
        `<h3>${a[1]} · ${a[0]}</h3><p><b>Luz:</b> ${a[3]}.</p><p><b>Sombra:</b> ${a[4]}.</p><p><b>Para seguir:</b> ${a[5]}</p>`;
      $('msg').textContent = g.seen ? '¿Qué coincide y qué aporta tu imagen que el libro no dice?' : '';
      $('next').hidden = false;
      $('next').textContent = g.seen ? 'Otra carta' : 'Ver significado';
      return;
    }
    $('ask').hidden = false;
    $('rn').textContent = end ? 'Ronda completa' : `Intento ${g.r + 1} de ${N}`;
    $('dots').innerHTML = Array.from(
      { length: N },
      (_, i) => `<i class="${g.res[i] == null ? '' : g.res[i] ? 'y' : 'n'}"></i>`,
    ).join('');
    if (end) {
      const h = g.res.filter(Boolean).length;
      $('ask').textContent = `${h} de ${N} aciertos`;
      $('stage').innerHTML = `<div class="card">${SY[h > N / k[1] ? 1 : 0][1]}</div>`;
      $('msg').textContent =
        `Por azar se esperan cerca de ${(N / k[1]).toLocaleString('es-CL')}. Una ronda sola varía mucho; mira tu registro completo.`;
      $('next').hidden = false;
      $('next').textContent = 'Otra ronda';
      return;
    }
    $('ask').textContent = k[2];
    $('next').hidden = !done;
    $('next').textContent = g.r == N - 1 ? 'Ver resultado' : 'Siguiente';
    const ok = done && g.pk == g.tg;
    if (g.m == 'c') {
      $('stage').innerHTML =
        `<div class="card ${done ? 'open' : ''}" role="img" aria-label="${done ? SY[g.tg][0] : 'Carta boca abajo'}">${done ? SY[g.tg][1] : back}</div>`;
      $('opts').innerHTML = SY.map(
        (s, i) =>
          `<button data-o="${i}" ${done ? 'disabled' : ''} class="${done ? (i == g.tg ? 'ok' : i == g.pk ? 'pick' : '') : ''}">${s[1]}${s[0]}</button>`,
      ).join('');
      $('msg').textContent = done
        ? ok
          ? `Acierto: ${SY[g.tg][0]}.`
          : `Era ${SY[g.tg][0]}. ¿Pasó por tu mente antes de elegir?`
        : '';
    } else if (g.m == 'l') {
      $('stage').innerHTML = [0, 1, 2, 3]
        .map(
          (i) =>
            `<button class="card ${done ? 'open ' + (i == g.tg ? 'ok' : i == g.pk ? 'pick' : '') : ''}" data-o="${i}" ${done ? 'disabled' : ''} aria-label="Carta ${i + 1}${done && i == g.tg ? ', la Luna' : ''}">${done ? SY[i == g.tg ? 0 : g.dk[i]][1] : back}</button>`,
        )
        .join('');
      $('msg').textContent = done ? (ok ? 'La encontraste.' : `Estaba en la carta ${g.tg + 1}.`) : '';
    } else {
      const cup = (x, i) =>
        (done && i == g.tg ? ci(x, 176, 9, A) : '') +
        `<g transform="translate(${x} ${done ? 128 : 150})">${pa('M-30 34Q-32-14 0-14T30 34Z', done && i == g.pk ? C : L)}${ci(0, -17, 5, Y)}</g>`;
      const from = done && $('bob') ? getComputedStyle($('bob')).transform : '';
      $('stage').innerHTML =
        `<svg id="pen" viewBox="0 0 300 200" role="img" aria-label="Péndulo sobre dos copas"><rect x="20" y="184" width="260" height="8" rx="4" fill="#2a1348"/>${cup(75, 0)}${cup(225, 1)}<g id="bob">${ln('M150 12V92', C, 2)}${pa('M150 88L163 104L150 130L137 104Z', A)}${pa('M150 88L163 104L150 108Z', Y)}</g>${ci(150, 12, 5, C)}</svg>`;
      // Parte de donde estaba el péndulo para que se vea la caída hacia el lado correcto.
      if (done) {
        const b = $('bob');
        if (from) {
          b.style.animation = 'none';
          b.style.transform = from;
          b.getBoundingClientRect();
        }
        b.classList.add('LR'[g.tg]);
        b.style.transform = b.style.animation = '';
      }
      $('opts').innerHTML = ['Izquierda', 'Derecha']
        .map(
          (s, i) =>
            `<button data-o="${i}" ${done ? 'disabled' : ''} class="${done ? (i == g.tg ? 'ok' : i == g.pk ? 'pick' : '') : ''}">${s}</button>`,
        )
        .join('');
      $('msg').textContent = done ? (ok ? 'Acierto.' : 'Estaba al otro lado.') : '';
    }
  }
  const timer = () => {
    clearInterval(tick);
    if (g.m != 'i' || g.seen) return;
    $('tim').firstChild.style.width = (left / 30) * 100 + '%';
    tick = setInterval(() => {
      left = Math.max(0, left - 1);
      $('tim').firstChild.style.width = (left / 30) * 100 + '%';
      if (!left) {
        clearInterval(tick);
        $('msg').textContent = 'Se acabó el tiempo sugerido. Termina la frase y mira.';
      }
    }, 1000);
  };
  const deal = () => {
    g.pk = null;
    g.st = false;
    if (g.m != 'i') g.tg = rnd(M[g.m][1]);
    if (g.m == 'l')
      for (let i = 3; i; i--) {
        const j = rnd(i + 1);
        [g.dk[i], g.dk[j]] = [g.dk[j], g.dk[i]];
      }
  };
  const newImp = () => {
    let n;
    do n = rnd(22);
    while (n == g.ar);
    g.ar = n;
    g.seen = false;
    g.d = '';
    $('txt').value = '';
    left = 30;
  };
  function mode(m) {
    g.m = m;
    g.r = 0;
    g.res = [];
    if (m != 'i') deal();
    else if (g.seen || !g.d.trim()) newImp();
    draw();
    timer();
  }
  function pick(i) {
    if (g.pk != null || g.r >= N) return;
    g.pk = i;
    const h = +(i == g.tg);
    g.res[g.r] = h;
    const d = del[g.m];
    d[0]++;
    d[1] += h;
    if (g.st) {
      d[2]++;
      d[3] += h;
    }
    draw();
    stats();
    flush();
    $('next').focus({ preventScroll: true });
  }
  document.querySelector('nav').onclick = (e) => {
    const b = e.target.closest('button');
    if (b) mode(b.dataset.m);
  };
  $('t').onclick = (e) => {
    const b = e.target.closest('[data-o]');
    if (b && !b.disabled) pick(+b.dataset.o);
  };
  $('fu').onclick = () => {
    g.st = !g.st;
    $('fu').setAttribute('aria-pressed', g.st);
  };
  $('txt').oninput = () => {
    g.d = $('txt').value;
  };
  $('next').onclick = () => {
    if (g.m == 'i') {
      if (g.seen) newImp();
      else {
        g.seen = true;
        const t = $('txt').value.trim();
        if (t) saveNote({ a: g.ar, t, at: Date.now() });
      }
      draw();
      timer();
      return;
    }
    if (g.r >= N) {
      g.r = 0;
      g.res = [];
    } else g.r++;
    deal();
    draw();
    if ($('next').hidden) $('ask').focus({ preventScroll: true });
  };

  function stats() {
    const s = add(base, del);
    let n = 0,
      h = 0,
      e = 0,
      v = 0,
      fn = 0,
      fh = 0,
      fe = 0;
    $('bars').innerHTML =
      Object.keys(M)
        .map((k) => {
          const [a, b, c, d] = s[k],
            p = 1 / M[k][1];
          n += a;
          h += b;
          e += a * p;
          v += a * p * (1 - p);
          fn += c;
          fh += d;
          fe += c * p;
          const q = a ? (b / a) * 100 : 0;
          return `<div class="r"><span>${M[k][0]}</span><span>${a ? Math.round(q) + ' %' : 'Sin intentos'}</span><div class="bar"><b style="width:${q}%"></b><u style="left:${p * 100}%"></u></div><small>${b} de ${a} aciertos</small><small>azar ${p * 100} %</small></div>`;
        })
        .join('') +
      (fn
        ? `<p style="margin-bottom:12px"><strong>Corazonadas fuertes:</strong> ${fh} de ${fn}; por azar se esperan ${fe.toLocaleString('es-CL', { maximumFractionDigits: 1 })}.</p>`
        : '');
    // Umbral válido aunque se mire tras cada intento (mezcla normal, 5 % en total): un z fijo de 2 acaba saltando por pura suerte.
    const R = 8,
      lim = Math.sqrt((v + R) * Math.log((v + R) / (R * 0.05 ** 2))),
      z = h - e;
    $('ver').textContent = !n
      ? 'Juega tu primera ronda y aquí verás tus aciertos frente al azar.'
      : n < 30
        ? `Llevas ${n} ${n == 1 ? 'intento' : 'intentos'}. Con menos de 30, el porcentaje todavía dice poco.`
        : z >= lim
          ? 'Estás por encima de lo que suele dar el azar. Haz 100 intentos más para ver si se mantiene.'
          : z <= -lim
            ? 'Estás por debajo de lo que suele dar el azar. También ocurre por casualidad; sigue registrando.'
            : 'Tus aciertos están dentro de lo que suele dar el azar.';
    $('rs').hidden = !n;
  }
  function list() {
    const b = $('notes');
    b.textContent = '';
    if (!notes.length) {
      b.innerHTML = '<p class="s">Lo que escribas en «Primera impresión» quedará aquí.</p>';
      return;
    }
    for (const x of notes) {
      const a = document.createElement('article'),
        t = document.createElement('strong'),
        q = document.createElement('button'),
        p = document.createElement('p');
      t.textContent = (AR[x.a]?.[0] || 'Arcano') + ' · ' + new Date(+x.at).toLocaleDateString('es-CL');
      q.className = 'q';
      q.textContent = 'Borrar';
      q.onclick = () =>
        twice(q, async () => {
          if (loc)
            wr((o) => {
              o.n = o.n.filter((y) => y.id != x.id);
            });
          else if (db && x.id) await db.doc(col() + '/' + x.id).delete();
          notes = notes.filter((y) => y != x);
          list();
        });
      p.textContent = x.t;
      a.append(t, q, p);
      b.append(a);
    }
  }
  const twice = (b, f) => {
    if (b.dataset.y) {
      f().catch(() => {
        b.textContent = 'No se pudo borrar';
      });
      return;
    }
    const o = b.textContent;
    b.dataset.y = 1;
    b.textContent = 'Toca otra vez para borrar';
    setTimeout(() => {
      if (b.isConnected) {
        delete b.dataset.y;
        b.textContent = o;
      }
    }, 3500);
  };
  const col = () => 'data/users/' + uid + '/lists/notas',
    sd = () => db.doc('data/users/' + uid + '/stats');
  // Sin la base de datos de Claude, el registro se guarda en este navegador.
  const KEY = 'juego-intuicion',
    LS = 'Se guarda en este navegador.',
    NO = 'No se pudo guardar en este navegador: dura hasta que cierres la página.';
  const rd = () => {
      const o = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
      return { s: add(o.s, null), n: Array.isArray(o.n) ? o.n : [] };
    },
    wr = (f) => {
      const o = rd();
      f(o);
      localStorage.setItem(KEY, JSON.stringify(o));
      return o;
    };
  const say = (t) => {
    $('sv').textContent = t;
  };
  async function flush() {
    if (loc) {
      try {
        base = wr((o) => {
          o.s = add(o.s, del);
        }).s;
        del = zero();
        say(LS);
      } catch {
        say(NO);
      }
      stats();
      return;
    }
    if (!db || busy) return;
    const d = add(del, null),
      sent = d;
    if (!Object.values(d).some((a) => a[0])) return;
    busy = true;
    let ok = false;
    try {
      const s = await sd().get();
      if (s.metadata?.fromCache) throw 0;
      const nx = add(s.exists ? s.data() : null, d);
      await sd().set(nx);
      base = nx;
      for (const k in d) del[k] = del[k].map((x, i) => x - sent[k][i]);
      ok = true;
    } catch {}
    busy = false;
    stats();
    say(ok ? 'Guardado en tu cuenta.' : 'Último intento sin guardar; se reintenta con el siguiente.');
    if (ok) flush();
  }
  async function saveNote(x) {
    notes.unshift(x);
    list();
    if (loc) {
      x.id = 'n' + x.at;
      try {
        wr((o) => {
          o.n.unshift(x);
        });
        say(LS);
      } catch {
        say(NO);
      }
      return;
    }
    if (!db) return;
    try {
      x.id = 'n' + x.at;
      await db.doc(col() + '/' + x.id).set({ a: x.a, t: x.t, at: x.at });
    } catch {
      delete x.id;
      $('msg').textContent = 'No se pudo guardar esta impresión. Cópiala si quieres conservarla.';
    }
  }
  $('rs').onclick = () =>
    twice($('rs'), async () => {
      if (loc)
        wr((o) => {
          o.s = zero();
        });
      else if (db) await sd().set(zero());
      base = zero();
      del = zero();
      stats();
      delete $('rs').dataset.y;
      $('rs').textContent = 'Borrar registro';
    });
  async function store() {
    say('Conectando tu registro…');
    try {
      const [d, u] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]);
      uid = d && u ? await u.id() : null;
      if (!uid) throw 0;
      db = d;
      const [s, n] = await Promise.all([
        sd().get(),
        db.collection(col()).orderBy('at', 'desc').limit(50).get(),
      ]);
      if (s.exists) base = add(s.data(), null);
      const have = notes.slice();
      notes = n.docs.map((q) => ({ ...q.data(), id: q.id }));
      for (const x of have.reverse()) await saveNote(x);
      say('Se guarda en tu cuenta.');
      stats();
      list();
      flush();
    } catch {
      if (db) {
        say('No se pudo leer lo guardado; se reintenta al jugar.');
        return;
      }
      loc = true;
      const have = notes.slice();
      try {
        notes = rd().n;
      } catch {}
      for (const x of have.reverse()) await saveNote(x);
      list();
      flush();
    }
  }
  function start(d) {
    if (d?.g) {
      g = { ...g, ...d.g };
      $('txt').value = g.d || '';
      draw();
      timer();
    } else mode('c');
    if (d?.del) del = add(d.del, null);
    stats();
    list();
    store();
  }
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => ({ g, del }));
  if (hot?.ready) hot.ready(start);
  else start(hot?.data);
}
