// Reel de Instagram que invita al canal de YouTube: un reto rápido, fragmentos reales de los videos y el nombre del canal. Sin voz.
// Uso: node videos/promo_canal.js --clips clips.json [--canal "@RefugioArcano6"] [--resultado 1-3] [--fotos carpeta]
// clips.json: [{ "video": "ruta.mp4", "desde": 12.5, "texto": "Retos", "recorte": "1200:1080:360:0", "velocidad": 1.5 }, ...]
// El recorte (ancho:alto:x:y) debe tener proporción 10:9.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const { randomInt } = require('crypto');
const fs = require('fs'),
  os = require('os'),
  path = require('path');
const { pathToFileURL } = require('url');
const { comun, estilos } = require('./escenas');
const { FPS, RAIZ, SALIDA, CODEC, dibujos, capturar } = require('./captura');

const args = process.argv.slice(2),
  valor = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] || '' : '');
const CANAL = valor('--canal') || '@RefugioArcano6',
  FOTOS = valor('--fotos'),
  R = valor('--resultado') ? Number(valor('--resultado')) - 1 : randomInt(3);
if (![0, 1, 2].includes(R)) throw new Error('--resultado debe ir de 1 a 3');
const CLIPS = JSON.parse(fs.readFileSync(valor('--clips'), 'utf8'));
// Los cambios caen en los pulsos de la canción.
const PULSO = 3.25 / 4,
  T = 6 * PULSO,
  CANAL_EN = 10 * PULSO,
  CADA = 2 * PULSO,
  FIN = CANAL_EN + CLIPS.length * CADA,
  DURA = FIN + 8 * PULSO,
  CUADROS = Math.ceil((CADA + 0.4) * FPS);
const css = `
body{background:#05061a}
canvas{position:absolute;left:0;top:0;width:1080px;height:1920px}
#grano{opacity:.07;mix-blend-mode:overlay}
.sello{position:absolute;left:0;width:1080px;top:238px;text-align:center;font:600 27px/1 Qu;letter-spacing:.2em;color:#fff8;}
.linea{position:absolute;left:60px;width:960px;overflow:hidden;text-align:center;white-space:nowrap}
.linea>span{display:block}
.mesa{position:absolute;left:0;top:0;width:1080px;height:1920px;transform-origin:540px 890px}
.naipe{position:absolute;top:665px;width:290px;height:450px;transform-style:preserve-3d}
.naipe>div{position:absolute;inset:0;border-radius:18px;overflow:hidden;backface-visibility:hidden;box-shadow:0 30px 60px #02020ecc}
.naipe>div:last-child{transform:rotateY(180deg)}
.naipe svg{display:block;width:290px;height:450px}
.naipe i{position:absolute;inset:0}
.num{position:absolute;top:1140px;width:290px;text-align:center;font:500 40px/1 Fr;color:#ecd195}
.reloj{position:absolute;left:460px;top:1235px;width:160px;height:160px}
.reloj b{position:absolute;inset:0;text-align:center;font:400 78px/156px Fr;color:#fff}
.clip{position:absolute;left:90px;top:566px;width:900px;height:810px;border-radius:20px;overflow:hidden;box-shadow:0 40px 90px #02020ecc}
.clip canvas{width:900px;height:810px}
.borde{position:absolute;left:90px;top:566px;width:896px;height:806px;border:2px solid #ecd19580;border-radius:20px}
.pasos{position:absolute;left:90px;top:1496px;width:900px;display:flex;gap:14px}
.pasos i{flex:1;height:4px;border-radius:2px;background:#ffffff2e;overflow:hidden}
.pasos b{display:block;height:4px;background:#ecd195;transform-origin:0 0}
.filete{position:absolute;left:390px;top:1186px;width:300px;height:2px;background:linear-gradient(90deg,#ecd19500,#ecd195,#ecd19500)}
.canal{position:absolute;left:190px;width:696px;top:1366px;height:112px;border-radius:58px;border:2px solid #ecd195;background:#0b0a26cc;color:#fff;font:600 48px/108px Qu;text-align:center}
.canal i{display:inline-block;margin-right:22px;border:15px solid transparent;border-left:25px solid #ecd195;border-right:0;vertical-align:-2px}
.cuadros{display:none}`;

const js = `
const TT = ${T}, C0 = ${CANAL_EN}, CADA = ${CADA}, PULSO = ${PULSO}, NC = ${CLIPS.length}, CUADROS = ${CUADROS};
let semilla = 41; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const s3 = z => { const q = lim(z); return q * q * (3 - 2 * q); }, s5 = z => { const q = lim(z); return q * q * q * (q * (q * 6 - 15) + 10); };
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; document.body.append(c); return c; };
// Fondo: noche con niebla lenta y, al final, una Luna con relieve.
const gl = lienzo(720, 1280).getContext('webgl', { preserveDrawingBuffer: true });
const sombra = (tipo, texto) => { const s = gl.createShader(tipo); gl.shaderSource(s, texto); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
const prog = gl.createProgram();
gl.attachShader(prog, sombra(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
gl.attachShader(prog, sombra(gl.FRAGMENT_SHADER, \`precision highp float; uniform float t, luna, foco;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float crater(vec2 p){vec2 i=floor(p),f=fract(p);float s=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=vec2(h(i+g),h(i+g+7.7));float r=.12+.3*h(i+g+3.1)*h(i+g+5.3),d=length(g+o-f)/r;s+=(smoothstep(1.25,1.,d)*smoothstep(.75,1.,d)-.8*smoothstep(1.,.5,d))*r;}return s;}
float relieve(vec2 q){return fbm(q*4.+9.)*.42+crater(q*2.6+4.)*.2+crater(q*6.+1.)*.13+crater(q*13.+2.)*.06;}
void main(){
  vec2 p=vec2(gl_FragCoord.x,1280.-gl_FragCoord.y)*1.5;
  vec3 c=mix(vec3(.014,.016,.055),vec3(.05,.036,.125),smoothstep(0.,1300.,p.y));
  c=mix(c,vec3(.012,.011,.04),smoothstep(1250.,1920.,p.y));
  vec2 u=p/620.; float f=fbm(u+vec2(t*.05,-t*.02)+1.4*fbm(u*1.3-vec2(t*.03,0.)));
  float centro=exp(-dot((p-vec2(540.,900.))/vec2(620.,560.),(p-vec2(540.,900.))/vec2(620.,560.)));
  c+=vec3(.2,.13,.4)*pow(f,2.2)*(.35+1.1*centro)+vec3(.12,.075,.26)*centro*foco;
  float R=285.; vec2 q=(p-vec2(540.,mix(860.,665.,luna)))/R; float d=length(q);
  float on=smoothstep(0.,.5,luna);
  c+=vec3(.42,.33,.72)*exp(-max(d-1.,0.)*2.6)*.55*on;
  if(d<1.01&&on>0.){ vec2 b=q/(1.+.35*sqrt(max(0.,1.-d*d))); float e=.012,r0=relieve(b);
    vec2 g=vec2(relieve(b+vec2(e,0.))-r0,relieve(b+vec2(0.,e))-r0)/e; vec3 m=normalize(vec3(q-g*.13,sqrt(max(.0,1.-d*d))+.12));
    float mar=smoothstep(.4,.62,fbm(b*1.9+vec2(2.3,6.1))), a=mix(.98,.42,mar)*(.82+.36*fbm(b*8.));
    float l=pow(max(0.,dot(m,normalize(vec3(-.5,-.42,.76)))),.8);
    vec3 k=vec3(1.,.95,.87)*a*l*1.08+vec3(.05,.04,.1); c=mix(c,k,smoothstep(1.005,.99,d)*on); }
  c*=1.-.45*pow(length((p-vec2(540.,960.))/vec2(1000.,1300.)),2.);
  c+=(h(gl_FragCoord.xy+t)-.5)/200.;
  gl_FragColor=vec4(pow(max(c,0.),vec3(.86)),1.);}\`));
gl.linkProgram(prog); gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
const u = k => gl.getUniformLocation(prog, k);
const cielo = lienzo(1080, 1920).getContext('2d'), estrellas = [];
while (estrellas.length < 170) { const a = azar() * 1080, b = azar() * 1900, texto = (b > 300 && b < 545) || (b > 1160 && b < 1500); if (!texto || a < 60 || a > 1020) estrellas.push([a, b, .7 + azar() ** 4 * 1.9, azar() * 6.3, .15 + .55 * azar()]); }
const pintaCielo = t => { cielo.clearRect(0, 0, 1080, 1920); const L = s3((t - FIN) / 1.2); estrellas.forEach(([a, b, r, f, o]) => { if (L > 0 && Math.hypot(a - 540, b - 665) < 330) return; cielo.fillStyle = 'rgba(255,248,232,' + o * (.75 + .25 * Math.sin(t * 1.4 + f)) + ')'; cielo.beginPath(); cielo.arc(a, b, r, 0, 7); cielo.fill(); }); };

// Naipes: dorso en tinta oscura con filetes dorados y caras en marfil con tres arcanos.
const ORO = '<defs><linearGradient id="oro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7e3b0"/><stop offset=".45" stop-color="#b88a45"/><stop offset=".6" stop-color="#f1d596"/><stop offset="1" stop-color="#a97b3a"/></linearGradient><linearGradient id="noche" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d1950"/><stop offset="1" stop-color="#0c0a28"/></linearGradient><linearGradient id="marfil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbf5e6"/><stop offset="1" stop-color="#eadfc6"/></linearGradient></defs>';
const rayos = (cx, cy, a, b, n, w, c = 'url(#oro)', alt = 1) => Array.from({ length: n }, (_, i) => { const g = i * 2 * Math.PI / n, r = i % 2 ? a + (b - a) * alt : b; return '<path d="M' + (cx + a * Math.cos(g)).toFixed(1) + ' ' + (cy + a * Math.sin(g)).toFixed(1) + 'L' + (cx + r * Math.cos(g)).toFixed(1) + ' ' + (cy + r * Math.sin(g)).toFixed(1) + '" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round"/>'; }).join('');
const punta = (cx, cy, r, k, n, fill, extra = '') => { let d = ''; for (let i = 0; i < n * 2; i++) { const g = i * Math.PI / n - Math.PI / 2, q = i % 2 ? r * k : r; d += (i ? 'L' : 'M') + (cx + q * Math.cos(g)).toFixed(1) + ' ' + (cy + q * Math.sin(g)).toFixed(1); } return '<path d="' + d + 'Z" fill="' + fill + '" ' + extra + '/>'; };
const aro = (r, w, c = 'url(#oro)', x = 145, y = 225) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="none" stroke="' + c + '" stroke-width="' + w + '"/>';
const svg = x => '<svg viewBox="0 0 290 450">' + ORO + x + '</svg>';
const dorso = svg('<rect width="290" height="450" fill="url(#noche)"/><rect x="12" y="12" width="266" height="426" rx="10" fill="none" stroke="url(#oro)" stroke-width="2.5"/><rect x="21" y="21" width="248" height="408" rx="6" fill="none" stroke="url(#oro)" stroke-width="1"/>' +
  aro(100, 1.2) + aro(94, .7) + rayos(145, 225, 62, 90, 48, 1.1, 'url(#oro)', .55) + aro(56, 1.2) + punta(145, 225, 52, .3, 8, 'none', 'stroke="url(#oro)" stroke-width="1.6" stroke-linejoin="round"') + punta(145, 225, 30, .36, 4, 'url(#oro)') +
  [[145, 74], [145, 376]].map(([x, y]) => punta(x, y, 20, .22, 4, 'url(#oro)') + aro(29, .9, 'url(#oro)', x, y)).join('') + [[45, 45], [245, 45], [45, 405], [245, 405]].map(([x, y]) => punta(x, y, 11, .25, 4, 'url(#oro)')).join(''));
const TINTA = '#221a55';
const cara = (num, nombre, dibujo) => svg('<rect width="290" height="450" fill="url(#marfil)"/><rect x="12" y="12" width="266" height="426" rx="10" fill="none" stroke="#b88a45" stroke-width="2.5"/><rect x="21" y="21" width="248" height="408" rx="6" fill="none" stroke="#b88a45" stroke-width="1"/><text x="145" y="66" text-anchor="middle" font-family="Fr" font-weight="500" font-size="25" fill="' + TINTA + '" letter-spacing="2">' + num + '</text>' + dibujo + '<path d="M75 372H215" stroke="#b88a45"/><text x="145" y="406" text-anchor="middle" font-family="Fr" font-weight="600" font-size="' + (nombre.length > 8 ? 22 : 26) + '" fill="' + TINTA + '" letter-spacing="2.5">' + nombre + '</text>');
const LUNA = cara('XVIII', 'LA LUNA', rayos(145, 215, 92, 112, 40, 1.4, '#b88a45', .5) + aro(84, 1.4, '#b88a45', 145, 215) + '<path d="M172 146A74 74 0 1 0 172 284A60 74 0 0 1 172 146Z" fill="' + TINTA + '"/>' + punta(178, 215, 21, .24, 4, '#b88a45') + punta(202, 178, 9, .26, 4, TINTA) + punta(202, 252, 9, .26, 4, TINTA) + punta(145, 340, 9, .26, 4, '#b88a45'));
const SOL = cara('XIX', 'EL SOL', punta(145, 215, 108, .56, 16, 'none', 'stroke="' + TINTA + '" stroke-width="2" stroke-linejoin="round"') + '<circle cx="145" cy="215" r="48" fill="#b88a45"/>' + aro(56, 1.4, TINTA, 145, 215));
const ESTRELLA = cara('XVII', 'LA ESTRELLA', aro(98, 1.4, '#b88a45', 145, 215) + punta(145, 215, 92, .34, 8, TINTA) + punta(145, 215, 40, .4, 8, '#b88a45') + punta(145, 340, 9, .26, 4, '#b88a45'));

const mesa = crear('mesa'), otras = [ESTRELLA, SOL];
const naipes = [0, 1, 2].map(i => { const d = crear('naipe', '<div>' + dorso + '<i></i></div><div>' + (i == R ? LUNA : otras[i > R ? i - 1 : i]) + '<i></i></div>', 'left:' + (70 + i * 325) + 'px'); mesa.append(d); return d; });
const nums = [0, 1, 2].map(i => { const d = crear('num', i + 1, 'left:' + (70 + i * 325) + 'px'); mesa.append(d); return d; });
// Los textos suben desde detrás de una línea invisible y se van con un fundido.
const linea = (h, a, b, y, css) => { const d = crear('linea', '<span>' + h + '</span>', 'top:' + y + 'px;' + css), e = d.firstChild; return t => { d.style.visibility = t > a - .01 && t < b + .3 ? '' : 'hidden'; e.style.transform = 'translateY(' + (a <= 0 ? 0 : 108 * (1 - s5((t - a) / .7))) + '%)'; d.style.opacity = 1 - lim((t - b) / .25); }; };
const TIT = 'font:400 92px/1.25 Fr;color:#fff', ANTE = 'font:600 33px/1.5 Qu;letter-spacing:.22em;color:#ecd195', SUB = 'font:500 48px/1.4 Qu;color:#fff';
const partes = [
  linea('PRUEBA TU INTUICIÓN', 0, TT - .1, 366, ANTE), linea('¿Dónde está la Luna?', 0, TT - .1, 418, TIT), linea('Solo 1 de cada 3 acierta', .1, 3 * PULSO - .25, 1262, SUB),
  linea('ERA LA CARTA', TT + .45, C0 - .25, 366, ANTE), linea(['Uno', 'Dos', 'Tres'][R], TT + .55, C0 - .25, 418, TIT), linea('¿La encontraste?', TT + .9, C0 - .25, 1262, SUB),
  linea('EN YOUTUBE', C0 + .05, FIN - .25, 366, ANTE), linea('Hay mucho más', C0 + .15, FIN - .25, 412, TIT),
  ...${JSON.stringify(CLIPS.map((c) => c.texto))}.map((s, i) => linea(s, C0 + .1 + i * CADA, C0 + (i + 1) * CADA - .22, 1402, 'font:400 54px/1.35 Fr;color:#fff')),
  linea('Refugio Arcano', FIN + .55, 999, 1026, 'font:400 118px/1.2 Fr;color:#f4deaa'), linea('INTUICIÓN  ·  TAROT  ·  CALMA', FIN + 1, 999, 1214, ANTE + ';white-space:pre'), linea('Búscanos en YouTube', FIN + 1.3, 999, 1288, 'font:500 38px/1.4 Qu;color:#fffc')];
const reloj = crear('reloj'), filete = crear('filete');
const clips = Array.from({ length: NC }, () => { const d = crear('clip'), c = document.createElement('canvas'); c.width = 900; c.height = 810; d.append(c); return [d, c, c.getContext('2d')]; });
const borde = crear('borde'), pasos = crear('pasos', '<i><b></b></i>'.repeat(NC)), barras = [...pasos.querySelectorAll('b')];
const canal = crear('canal', '<i></i>'); canal.append(${JSON.stringify(CANAL).replace(/</g, '\\u003c')});
crear('sello', '@REFUGIOARCANO'.toLowerCase());
const grano = lienzo(1080, 1920); grano.id = 'grano'; const gr = grano.getContext('2d'), ruido = document.createElement('canvas'); ruido.width = ruido.height = 512;
{ const q = ruido.getContext('2d'), d = q.createImageData(512, 512); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = azar() * 255; d.data[i + 3] = 255; } q.putImageData(d, 0, 0); }

// Mezcla inicial: tres intercambios. Las cartas van boca abajo, así que no da pistas.
const CAMBIOS = [[0, 1], [1, 2], [0, 2]];
const puesto = (i, t) => { let p = i, d = 0, h = 0; CAMBIOS.forEach(([a, b], n) => { const f = s3((t - .2 - n * .66) / .62); if (p == a || p == b) { const o = p == a ? b : a, lado = p == a ? -1 : 1; if (f >= 1) p = o; else if (f > 0) { d = (o - p) * f; h = Math.sin(Math.PI * f) * lado; } } }); return [p + d, h]; };
const inicio = [0, 1, 2].map(k => [0, 1, 2].find(i => Math.round(puesto(i, 9)[0]) == k));
window.at = t => {
  document.querySelector('.sello').dataset.t = t;
  gl.uniform1f(u('t'), t + 20); gl.uniform1f(u('luna'), t < FIN ? 0 : .001 + s5((t - FIN + .1) / 1.8)); gl.uniform1f(u('foco'), 1 - s3((t - FIN) / 1)); gl.drawArrays(gl.TRIANGLES, 0, 3);
  pintaCielo(t); partes.forEach(p => p(t));
  const n = Math.floor(t * 15); for (let a = 0; a < 4; a++) for (let b = 0; b < 5; b++) gr.drawImage(ruido, a * 512 - (n * 197) % 512, b * 512 - (n * 331) % 512);
  const sale = 1 - s3((t - C0 + .35) / .35);
  mesa.style.visibility = t < C0 ? '' : 'hidden'; mesa.style.opacity = sale; mesa.style.transform = 'scale(' + (1 + .035 * t / C0) + ')';
  naipes.forEach((c, i) => {
    const [lugar, alto] = puesto(inicio[i], t), ok = i == R, f = s5((t - TT - (ok ? .3 : 0)) / .85), g = s3((t - TT - 1.1) / .5), flota = Math.sin(t * 1.5 + i * 1.1);
    c.style.zIndex = alto > 0 ? 3 : ok ? 2 : 1;
    c.style.transform = 'translate(' + (lugar - i) * 325 + 'px,' + (alto * 46 + 4 * flota) + 'px) perspective(1500px) translateZ(' + (alto * 90 + 120 * Math.sin(Math.PI * f) + (ok ? 95 * g : -60 * g)) + 'px) rotateY(' + (180 * f + 2.5 * flota * (1 - f)) + 'deg)';
    [...c.children].forEach(e => { e.style.filter = ok || !g ? '' : 'brightness(' + (1 - .62 * g) + ')'; });
    const b = ((t * .42 + i * .16) % 1.5) * 200 - 60, brillo = 'linear-gradient(112deg,transparent ' + (b - 16) + '%,#fff4d62e ' + b + '%,transparent ' + (b + 16) + '%)';
    c.querySelectorAll('i').forEach(e => { e.style.background = brillo; });
    c.lastChild.style.boxShadow = ok ? '0 30px 60px #02020ecc,0 0 ' + 90 * g + 'px rgba(236,209,149,' + .55 * g + ')' : '';
    nums[i].style.opacity = s3((t - 2.2) / .3) * (ok ? 1 : 1 - .7 * g) * (ok ? 1 - g : 1);
  });
  const q = (TT - t) / PULSO, on = q > 0 && q <= 3.0001;
  reloj.style.visibility = on ? '' : 'hidden';
  if (on) { const L = 2 * Math.PI * 74, v = q % 1; reloj.style.opacity = Math.min(1, (3 - q) * 5 + .15); reloj.innerHTML = '<svg viewBox="0 0 160 160"><circle cx="80" cy="80" r="74" fill="none" stroke="#ffffff26" stroke-width="3"/><circle cx="80" cy="80" r="74" fill="none" stroke="#ecd195" stroke-width="3" stroke-linecap="round" stroke-dasharray="' + L * q / 3 + ' ' + L + '" transform="rotate(-90 80 80)"/></svg><b style="opacity:' + Math.min(1, (1 - v) * 7, v * 7) + '">' + Math.ceil(q - 1e-6) + '</b>'; }
  const marco = s3((t - C0 - .05) / .5) * (1 - s3((t - FIN + .15) / .4));
  borde.style.opacity = pasos.style.opacity = marco;
  clips.forEach(([d, c, z], i) => {
    const a = t - C0 - i * CADA, dura = CADA + .4, ult = i == NC - 1 ? marco : 1;
    d.style.visibility = a >= 0 && a < dura ? '' : 'hidden'; if (a < 0 || a >= dura) return;
    z.drawImage(document.getElementById('c' + i + '_' + Math.min(CUADROS - 1, Math.round(a * 30))), 0, 0, 900, 810);
    const e = s5(a / .5); d.style.opacity = ult * (i ? 1 : e); d.style.clipPath = i ? 'inset(0 0 0 ' + 100 * (1 - e) + '% round 20px)' : '';
    c.style.transform = 'scale(' + (1.035 - .035 * a / dura) + ') translateX(' + (i ? 7 * (1 - e) : 0) + '%)';
  });
  barras.forEach((b, i) => { b.style.transform = 'scaleX(' + lim((t - C0 - i * CADA) / CADA) + ')'; });
  const w = s5((t - FIN - .9) / .8); filete.style.opacity = t > FIN ? w : 0; filete.style.transform = 'scaleX(' + w + ')';
  const b = s5((t - FIN - 1.6) / .8); canal.style.opacity = t > FIN ? b : 0; canal.style.transform = 'translateY(' + 24 * (1 - b) + 'px)';
  canal.style.boxShadow = '0 0 ' + (24 + 14 * Math.sin((t - FIN) * 2.4)) + 'px rgba(236,209,149,' + .35 * b + ')';
};`;
const pagina = (
  dir,
) => `<!DOCTYPE html><meta charset="utf-8"><style>${estilos(pathToFileURL(RAIZ).href)}${css}</style><body><div class="cuadros">${CLIPS.map((_, i) => Array.from({ length: CUADROS }, (_, n) => `<img id="c${i}_${n}" src="${pathToFileURL(path.join(dir, `c${i}_${n}.jpg`)).href}">`).join('')).join('')}</div><script>{${dibujos}
{const T=${T},FIN=${FIN},R=${R},MARCA='';${comun}${js}
document.querySelectorAll('.marca').forEach(e => document.body.append(e));}}</script>`;

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'canal-')),
    VISTA = { width: 1080, height: 1920 };
  const nav = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const html = path.join(tmp, 'v.html');
    CLIPS.forEach((c, i) => {
      const v = c.velocidad || 1;
      execFileSync('ffmpeg', [
        ...`-loglevel error -ss ${c.desde} -t ${((CUADROS / FPS) * v + 0.2).toFixed(2)} -i`.split(' '),
        c.video,
        '-vf',
        `crop=${c.recorte || '1200:1080:360:0'},setpts=(PTS-STARTPTS)/${v},fps=${FPS},scale=900:810:in_color_matrix=bt709`,
        ...`-frames:v ${CUADROS} -q:v 2 -start_number 0`.split(' '),
        path.join(tmp, `c${i}_%d.jpg`),
      ]);
      if (!fs.existsSync(path.join(tmp, `c${i}_${CUADROS - 1}.jpg`)))
        throw new Error('Fragmento demasiado corto: ' + c.texto);
    });
    fs.writeFileSync(html, pagina(tmp));
    if (FOTOS) {
      fs.mkdirSync(FOTOS, { recursive: true });
      const p = await nav.newPage({ viewport: VISTA });
      p.on('pageerror', (x) => console.error(x.message));
      await p.goto(pathToFileURL(html).href);
      let n = 0;
      for (const t of [
        0,
        0.5,
        1.1,
        1.9,
        3.4,
        T + 0.6,
        T + 2.2,
        CANAL_EN + 0.1,
        CANAL_EN + 1,
        CANAL_EN + CADA + 0.12,
        CANAL_EN + CADA * 1.6,
        CANAL_EN + CADA * 2.6,
        CANAL_EN + CADA * 3.6,
        CANAL_EN + CADA * 4.6,
        FIN + 0.5,
        DURA - 1,
      ]) {
        await p.evaluate(async (t) => {
          window.at(t);
          await Promise.all([...document.fonts].map((f) => f.load()));
        }, t);
        await p.screenshot({ path: path.join(FOTOS, n++ + '.png') });
      }
      return;
    }
    fs.mkdirSync(SALIDA, { recursive: true });
    await capturar(nav, html, Math.round(DURA * FPS), tmp, VISTA);
    fs.writeFileSync(
      path.join(tmp, 'e.json'),
      JSON.stringify({
        dura: DURA,
        cambio: -9,
        segunda: 0,
        fin: FIN + 3,
        rondas: [{ T, notas: [], cuenta: 3, paso: PULSO }],
      }),
    );
    const wav = path.join(tmp, 'v.wav'),
      destino = path.join(SALIDA, 'promo-canal.mp4');
    execFileSync('python3', [path.join(__dirname, 'musica_humo.py'), path.join(tmp, 'e.json'), wav], {
      stdio: 'inherit',
    });
    execFileSync(
      'ffmpeg',
      [
        ...`-y -loglevel error -framerate ${FPS} -i ${tmp}/%04d.jpg -i ${wav}`.split(' '),
        ...CODEC,
        ...'-af loudnorm=I=-15:TP=-1.5:LRA=11 -c:a aac -b:a 192k -ar 48000 -movflags +faststart'.split(' '),
        destino,
      ],
      { stdio: 'inherit' },
    );
    console.log('Listo:', destino, DURA.toFixed(1) + ' s', 'respuesta', R + 1);
  } finally {
    await nav.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((x) => {
  console.error(x.message);
  process.exitCode = 1;
});
