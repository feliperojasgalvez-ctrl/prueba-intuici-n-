// Shorts «La bola de humo»: pruebas de intuición con una bola de cristal llena de humo.
// Uso: node videos/humo.js --prueba-de simbolo|color|bolas --guion | python3 videos/voz.py modelos voz
//      node videos/humo.js --prueba-de simbolo --resultado 2 --voz voz [--fotos carpeta]
// El resultado (la posición, desde 1) se sortea si no se indica; al usar --voz hay que repetir el mismo.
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
const PRUEBAS = {
  simbolo: {
    titulo: '¿Qué esconde el humo?',
    opciones: ['Llave', 'Búho', 'Luna', 'Serpiente'],
    pide: 'Puede ser la llave, el búho, la Luna o la serpiente. Elige antes de que el humo se aclare.',
    era: ['Era la llave', 'Era el búho', 'Era la Luna', 'Era la serpiente'],
    cierra: '¿Lo sentiste antes de verlo? Cuéntame cuál elegiste.',
    final: '¿Cuál elegiste? Cuéntamelo',
  },
  color: {
    titulo: '¿De qué color se volverá el humo?',
    dice: 'Este humo cambiará de color. ¿Cuál será?',
    opciones: ['Violeta', 'Azul', 'Verde', 'Rojo'],
    pide: 'Violeta, azul, verde o rojo. Quédate con el primero que sientas.',
    era: ['Era violeta', 'Era azul', 'Era verde', 'Era rojo'],
    cierra: '¿Acertaste? Cuéntame qué color sentiste.',
    final: '¿Qué color sentiste? Cuéntamelo',
  },
  bolas: {
    titulo: '¿Qué bola esconde la Luna?',
    opciones: ['Izquierda', 'Centro', 'Derecha'],
    pide: 'Izquierda, centro o derecha. Elige una antes de que el humo se aclare.',
    era: ['Estaba a la izquierda', 'Estaba en el centro', 'Estaba a la derecha'],
    cierra: '¿La encontraste? Cuéntame qué bola elegiste.',
    final: '¿Qué bola elegiste? Cuéntamelo',
  },
};
const TIPO = valor('--prueba-de'),
  P = PRUEBAS[TIPO];
if (!P) throw new Error('--prueba-de debe ser: ' + Object.keys(PRUEBAS).join(', '));
const R = valor('--resultado') ? Number(valor('--resultado')) - 1 : randomInt(P.opciones.length);
if (!P.opciones[R]) throw new Error('--resultado debe ir de 1 a ' + P.opciones.length);
const FRASES = [P.dice || P.titulo, P.pide, P.era[R] + '.', P.cierra];
if (args.includes('--guion')) {
  console.log(JSON.stringify(FRASES));
  console.error('Resultado: ' + (R + 1));
  process.exit();
}
const MARCA = valor('--marca') || '@refugioarcano',
  VOZ = valor('--voz'),
  FOTOS = valor('--fotos');
const ffprobe = (f) =>
  Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]));
const largo = FRASES.map((_, i) => (VOZ ? ffprobe(path.join(VOZ, i + '.wav')) : [2, 5.5, 1.5, 3.5][i]));
const v = [0.4];
v[1] = v[0] + largo[0] + 0.5;
const T = v[1] + largo[1] + 0.3 + 5;
v[2] = T + 1.3;
const FIN = v[2] + largo[2] + 1.6;
v[3] = FIN + 0.2;
const DURA = Math.round((v[3] + largo[3] + 1.5) * FPS) / FPS;

const css = `
body{background:#0d0709}
#tapiz,#humo{position:absolute;left:0;top:0;width:1080px;height:1920px}
#hierro{position:absolute;inset:0}
.marca{top:190px;opacity:.8}
.titulo{top:245px;height:190px;font-size:82px;text-shadow:0 3px 10px #000c,0 0 50px #000}
.op{position:absolute;top:1345px;height:196px;border-radius:26px;background:#1c0f14e6;border:2px solid #d9a4704d;text-align:center;font:700 36px/1 Qu;padding-top:16px}
.op svg,.op i{display:block;width:112px;height:112px;margin:0 auto 14px}
.op i{border-radius:50%}
.num{position:absolute;width:270px;height:92px;border-radius:46px;background:#1c0f14e6;border:2px solid #d9a470;color:#fbf3e6;font:700 44px/86px Qu;text-align:center}
.seg{position:absolute;width:230px;height:230px;border-radius:50%;text-align:center;font:600 150px/214px Fr;color:${TIPO === 'bolas' ? '#fff4de' : '#3a1210;text-shadow:0 0 26px #ffe9c4,0 0 60px #ffe9c4'}}
.pie{top:1572px;color:#f0d9bd;font-size:42px;text-shadow:0 2px 10px #000}`;

const frag = `precision highp float;
uniform float t, avance; uniform vec3 tinte; uniform vec3 bola[3]; uniform vec3 claro; uniform int n; uniform sampler2D mascara; uniform vec3 donde; uniform vec2 tam;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float r(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*r(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s/.9375;}
// Humo: ruido deformado por otro ruido; las crestas forman hilos.
vec2 hilos(vec2 p,float k,float vel){
  vec2 q=p*k; q.y=q.y*.55+t*vel;
  vec2 w=vec2(fb(q*.8+3.),fb(q*.8+vec2(9.,17.)-t*.05));
  float a=fb(q*vec2(1.5,.8)+2.4*w), b=fb(q*vec2(1.1,.7)+3.*w.yx+21.);
  return vec2(pow(1.-abs(2.*a-1.),7.), b);
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,tam.y-gl_FragCoord.y)*1080./tam.x;
  vec3 col=vec3(0.); float al=0.;
  vec3 luz=vec3(.98,.84,.65), som=vec3(.50,.34,.28);
  for(int i=0;i<3;i++){ if(i>=n) break;
    vec3 B=bola[i]; float s=B.z/245.; vec2 d=p-B.xy; float D=length(d), sem=float(i)*37.;
    if(abs(d.x)>B.z*2.3) continue;
    float cl=i==0?claro.x:i==1?claro.y:claro.z;
    // Altura desde el incienso: el color nuevo sube con el humo.
    float yb=B.y+1.5*B.z, tin=smoothstep(0.,1.,(avance*(2.9*B.z+B.y)-(yb-p.y))/(B.z*.9)+.0);
    vec3 lu=mix(luz,mix(tinte,vec3(1.),.25),tin*step(.001,avance)), so=mix(som,tinte*.45,tin*step(.001,avance));
    float a=0.; vec3 c=lu;
    if(D<B.z){
      vec2 u=d/B.z; float z=sqrt(max(0.,1.-dot(u,u)));
      vec2 e=hilos(d/s*(1.25-.35*z)+sem*100.,.0062,.22);
      float den=clamp(.30+.75*e.y+.55*e.x-.18*u.y*-1.,0.,1.3);
      c=mix(so,lu,clamp(den*(.62+.38*z)+.18*u.y,0.,1.));
      float disuelve=smoothstep(0.,.55,cl*1.55-e.y*.75-.12*(1.-z));
      vec3 hondo=mix(vec3(.07,.035,.08),so*.55,.35+.4*(1.-z))+lu*.28*e.x*(.25+.75*(1.-z));
      c=mix(c,hondo,disuelve);
      if(donde.z>.5&&int(donde.x+.5)==i){
        vec2 m=vec2(u.x,u.y+.07)/.98*.5+.5; m+=.012*(1.-cl)*vec2(e.y-.5,e.x);
        vec4 k=texture2D(mascara,m);
        float halo=exp(-dot(u,u)*2.2)*disuelve;
        c+=vec3(.95,.62,.28)*halo*.38;
        c=mix(c,vec3(1.,.93,.76),k.r*disuelve);
      }
      float filo=pow(1.-z,2.6); c+=lu*.42*filo;
      a=smoothstep(B.z,B.z-2.5,D);
    }
    // Humo de fuera: columna fina hasta la bola, halo a los lados y penacho encima.
    vec2 f=hilos(p/s+sem*100.+vec2(0.,B.y),.0058,.42);
    float on=(fb(vec2(sem,p.y/s*.006+t*.8))-.5)*26.*s, fuera=0.;
    float col1=smoothstep(26.*s,3.*s,abs(d.x+on*smoothstep(yb,B.y+B.z,p.y)))*step(p.y,yb)*step(B.y+B.z*.9,p.y);
    fuera+=col1*(.55+.45*f.y)*.85;
    float alto=(B.y-p.y)/B.z;
    float lados=smoothstep(1.42,1.,D/B.z)*smoothstep(-.75,.1,alto)*(f.x*.95+.12*f.y);
    float ancho=B.z*(.95+.22*max(alto,0.))+ (fb(vec2(sem+5.,p.y*.004+t*.3))-.5)*90.*s;
    float pen=smoothstep(ancho,ancho*.45,abs(d.x+(f.y-.5)*120.*s))*smoothstep(.55,1.1,alto)*exp(-max(alto-1.,0.)*.75);
    fuera+=max(lados,pen*(f.x*1.05+.42*f.y));
    fuera=clamp(fuera,0.,.95);
    vec3 cf=mix(so,lu,clamp(.35+f.y*.6+f.x*.3,0.,1.));
    if(D<B.z){ float sobre=pen*.5*smoothstep(.75,1.,D/B.z); c=mix(c,cf,sobre*f.x); }
    vec3 pr=mix(cf*fuera*(1.-a),vec3(0.),0.)+c*a; float pa=a+fuera*(1.-a);
    col=pr+col*(1.-pa); al=pa+al*(1.-pa);
  }
  gl_FragColor=vec4(col,al);
}`;

const js = `
const TIPO = ${JSON.stringify(TIPO)}, OPC = ${JSON.stringify(P.opciones)}, V = ${JSON.stringify(v)};
const F = {
  Luna: [['M62 12A40 40 0 1 0 62 88A32 38 0 0 1 62 12Z', 1, 0]],
  Llave: [['M50 8A17 17 0 1 0 50 42A17 17 0 1 0 50 8Z', 1, 9], ['M50 42V92M50 72H68M50 88H64', 1, 9]],
  'Búho': [['M18 6L38 18H62L82 6V62A32 34 0 0 1 18 62Z', 1, 0], ['M35 28A12 12 0 1 0 35.1 28ZM65 28A12 12 0 1 0 65.1 28ZM45 54H55L50 66Z', 0, 0], ['M35 35A5 5 0 1 0 35.1 35ZM65 35A5 5 0 1 0 65.1 35Z', 1, 0]],
  Serpiente: [['M66 18H38A16 16 0 0 0 38 50H60A17 17 0 0 1 60 84H26Q12 84 12 70', 1, 12], ['M62 18a13 10.5 0 1 0 26 0a13 10.5 0 1 0-26 0Z', 1, 0], ['M88 19H94M94 19L99 14M94 19L99 24', 1, 2.6], ['M79 12.5a2.8 2.8 0 1 0 .1 0Z', 0, 0]],
};
const COLOR = { Violeta: '#a274ff', Azul: '#4a9bff', Verde: '#4fc97a', Rojo: '#f0503f' };
const BOLAS = TIPO == 'bolas' ? [[205, 800, 148], [540, 800, 148], [875, 800, 148]] : [[540, 790, 245]];
const icono = n => '<svg viewBox="0 0 100 100">' + F[n].map(([d, c, g]) => '<path d="' + d + '" ' + (g ? 'fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="' + g + '" stroke="' : 'fill="') + (c ? '#ffe9c4' : '#1c0f14') + '"/>').join('') + '</svg>';

// Tapiz: flores y hojas dibujadas al azar (siempre igual) y reflejadas a los lados.
const lienzo = id => { const c = document.createElement('canvas'); c.id = id; document.body.append(c); return c; };
{
  const c = lienzo('tapiz'); c.width = 1080; c.height = 1920; const x = c.getContext('2d');
  let s = 77; const az = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const g0 = x.createLinearGradient(0, 0, 0, 1920); g0.addColorStop(0, '#1d0f13'); g0.addColorStop(1, '#241218'); x.fillStyle = g0; x.fillRect(0, 0, 1080, 1920);
  const flor = (r, tono) => { const n = 5 + Math.floor(az() * 4); for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { x.save(); x.rotate((i + k / 2) * 2 * Math.PI / n); x.beginPath(); x.ellipse(0, -r * (k ? .38 : .62), r * (k ? .2 : .32), r * (k ? .34 : .46), 0, 0, 7); x.fillStyle = k ? 'rgba(214,150,104,.42)' : tono; x.fill(); x.strokeStyle = 'rgba(232,180,130,.35)'; x.lineWidth = 2; x.stroke(); x.restore(); } x.beginPath(); x.arc(0, 0, r * .17, 0, 7); x.fillStyle = 'rgba(245,205,150,.55)'; x.fill(); };
  const hoja = l => { x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * .5, -l * .42, l, 0); x.quadraticCurveTo(l * .5, l * .42, 0, 0); x.fillStyle = 'rgba(140,92,62,.42)'; x.fill(); x.strokeStyle = 'rgba(220,165,115,.32)'; x.lineWidth = 2; x.stroke(); x.beginPath(); x.moveTo(0, 0); x.lineTo(l * .85, 0); x.stroke(); };
  const pinta = () => { s = 77; for (let k = 0; k < 9; k++) { const X = 40 + (k % 3) * 200 + az() * 40, Y = 70 + Math.floor(k / 3) * 400 + az() * 130 + (k % 2) * 90; x.save(); x.translate(X, Y); x.rotate(az() * 6); x.strokeStyle = 'rgba(200,145,100,.36)'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(90, -60, 120, 90, 230, 40); x.stroke(); for (let i = 0; i < 7; i++) { const u = .15 + i * .125; x.save(); x.translate(230 * u, 34 * Math.sin(u * 5) - 4); x.rotate((i % 2 ? 1 : -1) * (.7 + az() * .5)); hoja(58 + az() * 34); x.restore(); } flor(66 + az() * 34, 'rgba(150,72,62,.55)'); x.translate(230, 40); flor(36 + az() * 16, 'rgba(120,70,96,.55)'); x.restore(); } };
  pinta(); x.save(); x.translate(1080, 0); x.scale(-1, 1); pinta(); x.restore();
  // Mesa con mantel oscuro y un filo de luz.
  const my = TIPO == 'bolas' ? 1090 : 1210, g1 = x.createLinearGradient(0, my - 40, 0, 1920); g1.addColorStop(0, '#2a141a'); g1.addColorStop(.35, '#170b10'); g1.addColorStop(1, '#0a0507');
  x.beginPath(); x.moveTo(0, my + 50); x.quadraticCurveTo(540, my - 60, 1080, my + 50); x.lineTo(1080, 1920); x.lineTo(0, 1920); x.fillStyle = g1; x.fill(); x.strokeStyle = 'rgba(226,170,118,.4)'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, my + 50); x.quadraticCurveTo(540, my - 60, 1080, my + 50); x.stroke();
  const g2 = x.createRadialGradient(540, 800, 120, 540, 860, 1080); g2.addColorStop(0, 'rgba(0,0,0,.12)'); g2.addColorStop(.45, 'rgba(8,3,6,.5)'); g2.addColorStop(1, 'rgba(5,2,4,.94)'); x.fillStyle = g2; x.fillRect(0, 0, 1080, 1920);
  const g3 = x.createRadialGradient(540, my - 40, 0, 540, my - 40, 560); g3.addColorStop(0, 'rgba(255,160,84,.3)'); g3.addColorStop(1, 'rgba(255,150,80,0)'); x.fillStyle = g3; x.fillRect(0, 0, 1080, 1920);
}
const humo = lienzo('humo'), W = 720, H = 1280; humo.width = W; humo.height = H;
const gl = humo.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true, alpha: true });
const sh = (k, f) => { const o = gl.createShader(k); gl.shaderSource(o, f); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, ${JSON.stringify(frag)})); gl.linkProgram(pr); gl.useProgram(pr);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
const u = n => gl.getUniformLocation(pr, n);
{
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512);
  const que = TIPO == 'simbolo' ? OPC[R] : 'Luna';
  x.translate(256, 256); x.scale(2.75, 2.75); x.translate(-50, -50); x.lineCap = x.lineJoin = 'round';
  F[que].forEach(([d, k, g]) => { const q = new Path2D(d); x.fillStyle = x.strokeStyle = k ? '#fff' : '#000'; if (g) { x.lineWidth = g; x.stroke(q); } else x.fill(q); });
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}
gl.uniform2f(u('tam'), W, H); gl.uniform1i(u('n'), BOLAS.length); gl.uniform3fv(u('bola'), [0, 1, 2].flatMap(i => BOLAS[i] || [0, 0, 1]));
gl.uniform3f(u('donde'), TIPO == 'bolas' ? R : 0, 0, TIPO == 'color' ? 0 : 1);
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
gl.uniform3fv(u('tinte'), TIPO == 'color' ? hex(COLOR[OPC[R]]) : [1, 1, 1]);

// Soporte de hierro, cuenco con brasa y reflejos del cristal; medidas en radios de la bola.
const soporte = ([cx, cy, r], i) => '<g transform="translate(' + cx + ' ' + cy + ') scale(' + r / 100 + ')"><defs><linearGradient id="h' + i + '" x1="0" x2="1"><stop offset="0" stop-color="#070405"/><stop offset=".5" stop-color="#3a2420"/><stop offset="1" stop-color="#070405"/></linearGradient><radialGradient id="b' + i + '"><stop offset="0" stop-color="#ffb35c"/><stop offset=".4" stop-color="#e2552a"/><stop offset="1" stop-color="#e2552a00"/></radialGradient></defs>'
  + '<ellipse cx="0" cy="222" rx="112" ry="15" fill="#000" opacity=".55"/>'
  + '<ellipse cx="0" cy="180" rx="86" ry="13" fill="none" stroke="#120a0b" stroke-width="8"/><ellipse cx="0" cy="178" rx="86" ry="13" fill="none" stroke="#b77f55" stroke-width="1" opacity=".5"/>'
  + '<path d="M-20 178Q0 186 20 178L13 166H-13Z" fill="#140b0c"/><path d="M-50 146Q-44 172 0 173Q44 172 50 146Z" fill="url(#h' + i + ')"/><ellipse cx="0" cy="146" rx="50" ry="9.5" fill="#1a0e0e" stroke="#e0a673" stroke-width="1.6"/><ellipse cx="0" cy="148" rx="34" ry="5.5" fill="#5a4038"/><ellipse class="brasa" cx="0" cy="146" rx="24" ry="9" fill="url(#b' + i + ')"/><path d="M-9 147Q-7 139 0 139Q8 139 10 147Q0 151 -9 147Z" fill="#3a1410"/>'
  + [-1, 1].map(q => '<g transform="scale(' + q + ' 1)"><path d="M112 66Q122 40 104 36Q88 36 90 58L93 190Q94 214 112 214Q124 212 118 200" fill="none" stroke="#0b0607" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M88 62L91 188" stroke="#a8714a" stroke-width="1" opacity=".6"/><path d="M92 46Q98 33 109 39" fill="none" stroke="#d79a68" stroke-width="1.2" opacity=".7"/></g>').join('')
  + '<path d="M-91 52Q0 76 91 52" fill="none" stroke="#0b0607" stroke-width="8"/><path d="M-88 50Q0 73 88 50" fill="none" stroke="#c98d5e" stroke-width="1.1" opacity=".7"/>'
  + '<circle r="99.4" fill="none" stroke="#ffe3bd" stroke-width="1.1" opacity=".55"/><path d="M-78 -38Q-62 -72 -28 -84" fill="none" stroke="#fff6e4" stroke-width="5" stroke-linecap="round" opacity=".4"/><path d="M-85 -18L-83 -24" stroke="#fff6e4" stroke-width="5" stroke-linecap="round" opacity=".35"/><path d="M70 58Q82 42 87 22" fill="none" stroke="#ffd9a5" stroke-width="2.6" stroke-linecap="round" opacity=".32"/></g>';
const hierro = crear('', '<svg viewBox="0 0 1080 1920">' + BOLAS.map(soporte).join('') + '</svg>'); hierro.id = 'hierro';
const brasas = [...document.querySelectorAll('.brasa')];

const n = OPC.length, ancho = 206, sep = 22, x0 = (1080 - n * ancho - (n - 1) * sep) / 2;
const ops = TIPO == 'bolas' ? OPC.map((o, i) => crear('num', o, 'left:' + (BOLAS[i][0] - 135) + 'px;top:1195px'))
  : OPC.map((o, i) => crear('op', (TIPO == 'color' ? '<i style="background:radial-gradient(circle at 35% 30%,#fff9,' + COLOR[o] + ' 55%)"></i>' : icono(o)) + o, 'width:' + ancho + 'px;left:' + (x0 + i * (ancho + sep)) + 'px'));
const seg = crear('seg', '', TIPO == 'bolas' ? 'left:425px;top:1330px' : 'left:425px;top:660px');
const partes = [titulo(${JSON.stringify(P.titulo)}, 0, T), titulo(${JSON.stringify(P.era[R])}, V[2] - .2, FIN - .3), titulo(${JSON.stringify(P.final)}, FIN, 999),
  pie([['Elige antes de que se acabe el tiempo', V[1] + .3, T - .3], ['Juego de intuición', FIN, 999]])];
const rampa = x => { x = lim(x); return x * x * (3 - 2 * x); };
window.at = t => {
  document.body.dataset.t = t.toFixed(3);
  partes.forEach(p => p(t));
  gl.uniform1f(u('t'), t + 20);
  const cl = TIPO == 'color' ? 0 : rampa((t - T) / 1.9);
  gl.uniform3f(u('claro'), cl, cl, cl);
  gl.uniform1f(u('avance'), TIPO == 'color' ? rampa((t - T) / 1.7) : 0);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish();
  brasas.forEach((b, i) => b.setAttribute('opacity', (.7 + .2 * Math.sin(t * 5.1 + i) + .1 * Math.sin(t * 13.7 + i * 2)).toFixed(3)));
  const q = T - t, activo = q > 0 && q <= 5;
  seg.textContent = activo ? Math.ceil(q) : ''; const k = 1 - (q % 1); seg.style.opacity = activo ? Math.min(1, k * 6, (1 - k) * 4) : 0; seg.style.transform = 'scale(' + (1.12 - .12 * suave(k / .3)) + ')';
  ops.forEach((e, i) => {
    const a = suave((t - V[1] - .2 - i * .22) / .5), r = lim((t - T - 1.5) / .4), ok = i == R;
    e.style.opacity = a * (ok ? 1 : 1 - .62 * r); e.style.transform = 'translateY(' + (1 - a) * 50 + 'px) scale(' + (ok ? 1 + .07 * r : 1) + ')';
    e.style.boxShadow = ok && r ? '0 0 0 ' + 6 * r + 'px #ffc274,0 0 50px rgba(255,170,90,' + .6 * r + ')' : 'none';
  });
};`;
const pagina = `<!DOCTYPE html><meta charset="utf-8"><style>${estilos(pathToFileURL(RAIZ).href)}${css}</style><body><script>{${dibujos}
{const T=${T},FIN=${FIN},R=${R},MARCA=${JSON.stringify(MARCA).replace(/</g, '\\u003c')};${comun}${js}
document.querySelectorAll('.marca').forEach(e => document.body.append(e));}}</script>`;

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'humo-')),
    VISTA = { width: 1080, height: 1920 };
  const nav = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const html = path.join(tmp, 'v.html');
    fs.writeFileSync(html, pagina);
    if (FOTOS) {
      fs.mkdirSync(FOTOS, { recursive: true });
      const p = await nav.newPage({ viewport: VISTA });
      p.on('pageerror', (x) => console.error(x.message));
      p.on('console', (x) => console.log(x.text()));
      await p.goto(pathToFileURL(html).href);
      let n = 0;
      for (const t of [0.6, v[1] + 1.5, T - 2.7, T + 0.7, T + 2.4, DURA - 0.5]) {
        const a = Date.now();
        await p.evaluate(async (t) => {
          window.at(t);
          await Promise.all([...document.fonts].map((f) => f.load()));
        }, t);
        await p.screenshot({ path: path.join(FOTOS, n++ + '.png') });
        console.log(t.toFixed(1), Date.now() - a, 'ms');
      }
      return;
    }
    fs.mkdirSync(SALIDA, { recursive: true });
    await capturar(nav, html, Math.round(DURA * FPS), tmp, VISTA);
    fs.writeFileSync(
      path.join(tmp, 'e.json'),
      JSON.stringify({
        dura: DURA,
        partes: [0, FIN],
        rondas: [
          { a: 0, T, notas: P.opciones.slice(0, 3).map((_, i) => v[1] + 0.2 + i * 0.22), espejo: true },
        ],
        corto: ['oscuro', 0],
        voz: VOZ ? v.map((t, i) => [path.resolve(VOZ, i + '.wav'), t]) : [],
      }),
    );
    const wav = path.join(tmp, 'v.wav'),
      destino = path.join(SALIDA, `humo-${TIPO}.mp4`);
    execFileSync('python3', [path.join(__dirname, 'musica_recopilacion.py'), path.join(tmp, 'e.json'), wav], {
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
    console.log('Listo:', destino, DURA.toFixed(1) + ' s', 'revela', T.toFixed(1));
  } finally {
    await nav.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((x) => {
  console.error(x.message);
  process.exitCode = 1;
});
