// Piezas comunes a las páginas del arcano y del ascendente.
const $ = (i) => document.getElementById(i);
const crea = (etiqueta, texto) => Object.assign(document.createElement(etiqueta), { textContent: texto });
const foto = (n) => `arcanos/${String(n).padStart(2, '0')}.webp`;
// Contador anónimo (GoatCounter): solo envía el nombre de la acción, nunca la fecha ni el arcano.
const enviados = [];
const cuenta = (accion) => {
  if (['localhost', '127.0.0.1', ''].includes(location.hostname)) return;
  const q = new URLSearchParams({
    p: accion || document.body.dataset.ruta,
    rnd: Math.random().toString(36).slice(2),
  });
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
// Imagen vertical (1080 × 1920) para compartir. No incluye la fecha de nacimiento.
const carga = (src) =>
  new Promise((ok, mal) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = mal;
    i.src = src;
  });
const dibuja = async ({ n, titulo, nombre, tema }) => {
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
  linea(titulo, 398, '600 66px Cinzel', '#ffffff');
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
  linea(nombre, y + h + 112, '600 80px Cinzel', '#ffd9ba');
  linea(tema, y + h + 180, '46px Marcellus', '#f6e9de');
  linea('¿Cuál es el tuyo? @refugioarcano', y + h + 262, '40px Marcellus', '#eab087');
  return new Promise((ok) => c.toBlob(ok, 'image/png'));
};
// Comparte o descarga la imagen. «dato»: n, titulo, nombre, tema, archivo, accion, boton y aviso.
const comparte = async (dato) => {
  const { boton, aviso, archivo: nombre } = dato;
  boton.disabled = true;
  aviso.textContent = 'Preparando tu imagen…';
  try {
    const blob = await dibuja(dato),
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
    cuenta(dato.accion);
    aviso.textContent = 'Listo. Etiqueta a @refugioarcano si la publicas.';
  } catch (x) {
    aviso.textContent =
      x.name === 'AbortError' ? '' : 'No se pudo crear la imagen. Prueba con una captura de pantalla.';
  }
  boton.disabled = false;
};
