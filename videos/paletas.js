// Paletas de la marca: cambian los colores de la original en el HTML ya montado.
const NIEBLA = '.5 0 0 0 -.12  .3 0 0 0 -.09  .95 0 0 0 -.2';
// Cada paleta cambia los colores de la original (noche violeta y oro).
const metal = (a, b, c, d) => ({
  '#f7e3b0': a,
  '#b88a45': b,
  '#f1d596': c,
  '#a97b3a': d,
  '#d2a65c': b,
  '#f4dca2': c,
  '#c3954d': b,
  '#d9b36b': b,
  '#f4deaa': a,
});
const noche = (claro, medio, oscuro, fondo, tinta) => ({
  '#38277a': claro,
  '#4a3596': claro,
  '#1f1752': medio,
  '#241a5c': medio,
  '#0d0b2b': oscuro,
  '#0f0c30': oscuro,
  '#070717': fondo,
  '#080718': fondo,
  '#1d1950': medio,
  '#0c0a28': oscuro,
  '#14113c': oscuro,
  '#120e33': oscuro,
  '#221a55': tinta,
});
const PALETAS = {
  grafito: {
    ...metal('#f6cfae', '#b06a3a', '#eab087', '#96542a'),
    ...noche('#414144', '#242427', '#121214', '#08080a', '#1b1b1e'),
    // Reel del canal: niebla y resplandor del sombreador, y tonos sueltos.
    'vec3(.014,.016,.055)': 'vec3(.016,.016,.018)',
    'vec3(.05,.036,.125)': 'vec3(.062,.06,.06)',
    'vec3(.012,.011,.04)': 'vec3(.012,.012,.013)',
    'vec3(.2,.13,.4)': 'vec3(.2,.19,.185)',
    'vec3(.12,.075,.26)': 'vec3(.15,.118,.096)',
    'vec3(.36,.26,.66)': 'vec3(.34,.225,.15)',
    '#ecd195': '#e8b48d',
    '#05061a': '#08080a',
    '#0b0a26': '#121214',
    '#02020e': '#000000',
    '236,209,149': '232,176,135',
    // Retos de humo: superficies, bordes y flores. Los colores del humo no se tocan.
    '#1c0f14': '#17171a',
    '#1c0f16': '#121214',
    '#1c0a10': '#121214',
    '#d9a470': '#c98a62',
    '#ffc274': '#eab087',
    '#ffd08c': '#eab087',
    '#ffe9c4': '#f8dcc6',
    '#ff8a42': '#d98c5c',
    '#0d0709': '#0b0b0c',
    '#070405': '#060607',
    '#0a0507': '#080809',
    '#0b0607': '#09090a',
    '#120a0b': '#0f0f10',
    '#140b0c': '#111112',
    '#170b10': '#131315',
    '#1a0e0e': '#161617',
    '#1d0f13': '#18181a',
    '#241218': '#1f1f22',
    '#2a141a': '#252528',
    '#3a2420': '#2e2b2a',
    '#5a4038': '#4a4340',
    'rgba(120,70,96,.55)': 'rgba(104,84,74,.55)',
    'rgba(140,92,62,.42)': 'rgba(120,94,78,.36)',
    'rgba(150,72,62,.55)': 'rgba(150,92,62,.5)',
    niebla: '.55 0 0 0 -.12  .54 0 0 0 -.12  .53 0 0 0 -.115',
  },
  petroleo: {
    ...metal('#f3f7f8', '#8b9ba3', '#dde6ea', '#75868e'),
    ...noche('#1d5361', '#0f313c', '#081a21', '#040d11', '#0d2a34'),
    niebla: '.25 0 0 0 -.07  .7 0 0 0 -.15  .8 0 0 0 -.17',
  },
};
const pintar = (html, paleta) => {
  if (!paleta || paleta === 'original') return html;
  if (!PALETAS[paleta]) throw new Error('Paletas: original, ' + Object.keys(PALETAS).join(', '));
  return Object.entries(PALETAS[paleta]).reduce(
    (h, [de, a]) => h.replaceAll(de === 'niebla' ? NIEBLA : de, a),
    html,
  );
};
module.exports = { NIEBLA, pintar };
