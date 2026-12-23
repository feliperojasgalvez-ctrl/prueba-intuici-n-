// Mazos para «¿Qué hay detrás?». Las cartas usan los ayudantes de juego.js (sv, ci, pa, ln, star, sun, moon).
// Cada carta: [nombre, texto al revelar, dibujo, color de fondo opcional]. fondo y sombra son los colores del video;
// tono cambia la altura de la música en semitonos.
const caja = (x, y, w, h, f, r = 3) => '<rect x=' + x + ' y=' + y + ' width=' + w + ' height=' + h + ' rx=' + r + ' fill="' + f + '"/>';
const numero = "n => '<text x=50 y=97 text-anchor=middle font-family=Fr font-weight=600 font-size=84 fill=\"' + [P, A, '#2f7d78', '#b0476f', '#8a6414'][n - 1] + '\">' + n + '</text>'";
const mazos = {
  formas: {
    titulo: '¿Qué forma hay detrás?', fondo: '#1f4d4a', sombra: '#0e2b2a', tono: 0,
    cartas: `[['Círculo', 'Era el círculo', '<circle cx=50 cy=70 r=25 fill=none stroke="' + A + '" stroke-width=7 />'],
      ['Cruz', 'Era la cruz', ln('M50 44V96M24 70H76', P, 8)],
      ['Ondas', 'Eran las ondas', [30, 50, 70].map(x => ln('M' + x + ' 42q9 9 0 19t0 19t0 19', '#2f7d78', 6)).join('')],
      ['Cuadrado', 'Era el cuadrado', '<rect x=27 y=47 width=46 height=46 rx=3 fill=none stroke="#b0476f" stroke-width=7 />'],
      ['Estrella', 'Era la estrella', star(50, 72, 32, '#d9a441', 5)]]`,
  },
  colores: {
    titulo: '¿Qué color hay detrás?', fondo: '#20233f', sombra: '#0f1124', tono: 2,
    cartas: `[['Rojo', '#d8433b'], ['Azul', '#3a78d6'], ['Verde', '#3f9d5a'], ['Amarillo', '#f2c230'], ['Rosa', '#ef8bb4']]
      .map(c => [c[0], 'Era el ' + c[0].toLowerCase(), '<circle cx=50 cy=70 r=24 fill="#fff" opacity=".28"/><circle cx=50 cy=70 r=13 fill="#fff" opacity=".4"/>', c[1]])`,
  },
  numeros: {
    titulo: '¿Qué número hay detrás?', fondo: '#6e2747', sombra: '#3b1226', tono: -2,
    cartas: `[1, 2, 3, 4, 5].map(n => [String(n), 'Era el ' + n, (${numero})(n)])`,
  },
  elementos: {
    titulo: '¿Qué elemento hay detrás?', fondo: '#7a3b22', sombra: '#431d0f', tono: 3,
    cartas: `[['Fuego', 'Era el fuego', pa('M50 28Q84 68 72 94Q62 114 50 114Q38 114 28 94Q20 72 42 58Q44 44 50 28Z', A) + pa('M51 70Q66 90 58 102Q50 112 42 102Q36 90 51 70Z', Y)],
      ['Agua', 'Era el agua', pa('M50 32Q78 70 74 88A25 25 0 0 1 26 88Q22 70 50 32Z', '#4a90d9') + ln('M38 88q2 12 13 13', '#cfe5fa', 4)],
      ['Tierra', 'Era la tierra', pa('M12 104L42 48L58 78L68 62L90 104Z', '#7d9a4c') + pa('M42 48L34 63L41 68L46 61L51 65Z', '#cfe3ee') + caja(12, 104, 78, 6, '#5d4326')],
      ['Aire', 'Era el aire', ln('M18 58H60a11 11 0 1 0-11-11M18 72H74a11 11 0 1 1-11 11M18 86H48a10 10 0 1 1-10 10', '#6fa8b8', 5)],
      ['Éter', 'Era el éter', '<circle cx=50 cy=70 r=30 fill=none stroke="' + L + '" stroke-width=4 />' + star(50, 70, 24, P, 6) + ci(50, 70, 5, Y)]]`,
  },
  cielo: {
    titulo: '¿Qué esconde el cielo?', fondo: '#24407c', sombra: '#122350', tono: 5,
    cartas: `[['Nube', 'Era la nube', ci(36, 74, 15, '#9db8dc') + ci(54, 64, 20, '#9db8dc') + ci(70, 76, 13, '#9db8dc') + caja(34, 74, 38, 15, '#9db8dc', 7)],
      ['Rayo', 'Era el rayo', pa('M58 34L30 78H48L40 108L72 62H53Z', '#e9ae2e')],
      ['Arcoíris', 'Era el arcoíris', [[34, '#d8433b'], [27, '#f2c230'], [20, '#3f9d5a'], [13, '#3a78d6']].map(a => ln('M' + (50 - a[0]) + ' 88A' + a[0] + ' ' + a[0] + ' 0 0 1 ' + (50 + a[0]) + ' 88', a[1], 7)).join('')],
      ['Cometa', 'Era el cometa', pa('M80 38L30 80L44 96Z', '#f3cfa4') + pa('M86 56L36 88L46 98Z', Y) + star(37, 90, 18, A, 6)],
      ['Luna', 'Era la luna', ci(50, 70, 28, Y) + ci(42, 62, 6, '#d6ae74') + ci(60, 74, 8, '#d6ae74') + ci(46, 84, 4, '#d6ae74')]]`,
  },
  planetas: {
    titulo: '¿Qué planeta hay detrás?', fondo: '#1b1733', sombra: '#5a4f8c', tono: -4,
    cartas: `[['Venus', 'Era Venus', ci(50, 70, 27, '#e8b96a') + ln('M29 60q20-8 40 0M27 74q22 8 45 0M36 87q14 4 28 0', '#c9924a', 4)],
      ['Tierra', 'Era la Tierra', ci(50, 70, 27, '#3a78d6') + pa('M34 52Q48 44 54 54Q50 66 40 68Q30 64 34 52ZM56 72Q70 68 73 76Q68 92 58 92Q52 82 56 72Z', '#4fa565')],
      ['Marte', 'Era Marte', ci(50, 70, 27, '#cf5a36') + ci(41, 62, 6, '#a8421f') + ci(61, 72, 4, '#a8421f') + ci(48, 84, 5, '#a8421f')],
      ['Júpiter', 'Era Júpiter', ci(50, 70, 30, '#e3c49a') + ln('M29 58H71M25 72H75', '#b97b4b', 6) + ln('M32 86H68', '#c9966a', 5) + '<ellipse cx=62 cy=79 rx=8 ry=5 fill="#c4512f"/>'],
      ['Saturno', 'Era Saturno', '<g transform="rotate(-18 50 70)"><ellipse cx=50 cy=70 rx=40 ry=11 fill=none stroke="#a97f4b" stroke-width=5 />' + ci(50, 70, 21, '#e9c58f') + '<path d="M10 70A40 11 0 0 0 90 70" fill=none stroke="#a97f4b" stroke-width=5 /></g>']]`,
  },
  animales: {
    titulo: '¿Qué animal hay detrás?', fondo: '#2f5136', sombra: '#172c1c', tono: 4,
    cartas: `[['Gato', 'Era el gato', pa('M26 40L44 52H56L74 40V76A24 24 0 0 1 26 76Z', P) + ci(41, 70, 5, Y) + ci(59, 70, 5, Y) + pa('M46 80H54L50 85Z', A) + ln('M16 78L34 82M16 90L34 87M84 78L66 82M84 90L66 87', '#8d75ad', 2)],
      ['Búho', 'Era el búho', pa('M28 40L42 48H58L72 40V84A22 26 0 0 1 28 84Z', '#8a5a35') + ci(40, 62, 11, C) + ci(60, 62, 11, C) + ci(40, 62, 5, '#2d1846') + ci(60, 62, 5, '#2d1846') + pa('M45 70H55L50 80Z', A) + ln('M40 90q4 4 8 0M52 90q4 4 8 0M46 98q4 4 8 0', Y, 2.5)],
      ['Mariposa', 'Era la mariposa', pa('M48 68Q20 28 14 56Q14 76 48 72ZM52 68Q80 28 86 56Q86 76 52 72Z', A) + pa('M48 72Q18 78 28 98Q42 104 49 76ZM52 72Q82 78 72 98Q58 104 51 76Z', L) + ln('M50 58V96M50 58Q46 46 40 44M50 58Q54 46 60 44', P, 3.5)],
      ['Pez', 'Era el pez', pa('M14 70Q38 40 66 70L86 52V88L66 70Q38 100 14 70Z', '#3a8fb7') + ci(30, 66, 3.5, C) + ln('M42 58q7 12 0 24M52 62q5 8 0 16', '#bfe0ee', 3)],
      ['Serpiente', 'Era la serpiente', ln('M70 44H44a13 13 0 0 0 0 26H58a13 13 0 0 1 0 26H26', '#5c9a4a', 11) + ci(70, 44, 9, '#5c9a4a') + ci(72, 41, 2.2, C) + ln('M79 45h7m0 0l4-3m-4 3l4 3', A, 2)]]`,
  },
  jardin: {
    titulo: '¿Qué esconde el jardín?', fondo: '#56602a', sombra: '#2e3413', tono: 1,
    cartas: `[['Girasol', 'Era el girasol', ln('M50 70V116', '#5c8a3c', 5) + pa('M50 104Q66 88 74 96Q66 110 50 106Z', '#5c8a3c') + star(50, 58, 28, '#f0b429', 12) + ci(50, 58, 13, '#7a4a22')],
      ['Tulipán', 'Era el tulipán', ln('M50 76V116', '#5c8a3c', 5) + pa('M50 114Q30 104 30 82Q46 90 50 108Z', '#5c8a3c') + pa('M30 40L41 52L50 36L59 52L70 40V62A20 22 0 0 1 30 62Z', '#d9567f')],
      ['Trébol', 'Era el trébol', ln('M50 72Q52 98 60 112', '#3f7d3a', 5) + [[38, 58], [62, 58], [38, 80], [62, 80]].map(p => ci(p[0], p[1], 13.5, '#55a04e')).join('') + ln('M38 58L62 80M62 58L38 80', '#3f7d3a', 2.5)],
      ['Hongo', 'Era el hongo', pa('M40 74H60L64 106H36Z', '#e6d3b8') + pa('M18 76A32 34 0 0 1 82 76Z', '#d8433b') + ci(38, 62, 5, C) + ci(55, 54, 6, C) + ci(68, 67, 4, C)],
      ['Cactus', 'Era el cactus', ln('M50 44V100', '#3f8f5b', 17) + ln('M50 82H28V64M50 74H72V56', '#3f8f5b', 10) + pa('M32 96H68L63 118H37Z', A) + ci(50, 34, 6, '#e06a95')]]`,
  },
  objetos: {
    titulo: '¿Qué objeto hay detrás?', fondo: '#6b2a2a', sombra: '#3a1313', tono: -1,
    cartas: `[['Llave', 'Era la llave', '<circle cx=50 cy=48 r=14 fill=none stroke="#d9a441" stroke-width=7 />' + ln('M50 62V108M50 94H64M50 106H61', '#d9a441', 7)],
      ['Vela', 'Era la vela', caja(39, 66, 22, 42, L) + ln('M50 66V58', P, 3) + pa('M50 34Q61 48 50 60Q39 48 50 34Z', A) + caja(28, 106, 44, 7, P)],
      ['Corona', 'Era la corona', pa('M22 92L18 50L36 68L50 42L64 68L82 50L78 92Z', '#e2ad3b') + caja(22, 92, 56, 8, '#b98422') + ci(50, 80, 5, '#d8433b') + ci(34, 82, 3.5, '#3a78d6') + ci(66, 82, 3.5, '#3a78d6')],
      ['Copa', 'Era la copa', pa('M28 40H72Q72 76 50 78Q28 76 28 40Z', '#7fa7c9') + pa('M31 50H69Q67 73 50 74Q33 73 31 50Z', '#b0476f') + ln('M50 78V102M34 104H66', '#7fa7c9', 6)],
      ['Campana', 'Era la campana', ci(50, 98, 7, '#b98422') + pa('M50 40Q70 42 70 72Q71 86 79 93H21Q29 86 30 72Q30 42 50 40Z', '#e2ad3b') + ci(50, 38, 5, '#b98422') + ln('M39 58q-2 8-2 16', '#f6dc9a', 4)]]`,
  },
  clasico: {
    titulo: '¿Qué símbolo hay detrás?', fondo: '#4b2a7b', sombra: '#2a1348', tono: 0,
    cartas: `SY.map(s => [s[0], (['Luna', 'Estrella', 'Llama'].includes(s[0]) ? 'Era la ' : 'Era el ') + s[0], null, null, s[1]])`,
  },
};
module.exports = { mazos, caja: 'const caja = ' + caja.toString() + ';' };
