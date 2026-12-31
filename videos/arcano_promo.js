// Reel e historia animada para anunciar la página del arcano (vertical, 18 s, sin voz).
// Uso: node videos/arcano_promo.js --web carpeta_de_la_página --cartas carpeta (00.jpg a 21.jpg) --vcsl carpeta
//      [--historia] deja sitio para el sticker de enlace · [--fotos carpeta] solo guarda muestras
const fs = require('fs'),
  os = require('os'),
  path = require('path'),
  http = require('http');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const { chromium, devices } = require('playwright');
const { FPS, SALIDA, CODEC, capturar } = require('./captura');
const { logoHorizontal, logoCompleto, cssLogo } = require('./logo');
const { pintar } = require('./paletas');

const args = process.argv.slice(2),
  valor = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : '');
const HIST = args.includes('--historia'),
  DURA = 18,
  CX = HIST ? 540 : 490;
const H = { forma: 2.8, toque: 6.1, gira: 7.1, lee: 9.6, fin: 13.6 };
const letra = (n) => pathToFileURL(path.join(__dirname, 'letras', n)).href;
const carta = (n) =>
  pathToFileURL(path.join(path.resolve(valor('--cartas')), String(n).padStart(2, '0') + '.jpg')).href;

// Capturas de la página real: formulario vacío, con fecha y con la lectura.
async function pantallas(nav, tmp) {
  const raiz = path.resolve(valor('--web')),
    tipos = {
      '.html': 'text/html',
      '.js': 'text/javascript',
      '.woff2': 'font/woff2',
      '.webp': 'image/webp',
      '.png': 'image/png',
    };
  const srv = http.createServer((q, r) => {
    const f = path.join(raiz, path.normalize(new URL(q.url, 'http://x').pathname));
    if (!f.startsWith(raiz) || !fs.existsSync(f)) return r.writeHead(404).end();
    r.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' }).end(
      fs.readFileSync(f),
    );
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const { defaultBrowserType, ...tel } = devices['iPhone 13'];
  const p = await nav.newPage({ ...tel, reducedMotion: 'reduce' });
  await p.goto(`http://127.0.0.1:${srv.address().port}/arcano.html`);
  await p.evaluate(() => document.fonts.ready);
  const foto = async (n) => {
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(tmp, n), fullPage: true });
  };
  const y = (q) =>
    p.$eval(q, (e) => {
      const r = e.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + scrollY + r.height / 2, r.top + scrollY];
    });
  await foto('p1.png');
  await p.selectOption('#mes', '8');
  await p.selectOption('#dia', '15');
  await foto('p2.png');
  const boton = await y('[type=submit]');
  await p.click('[type=submit]');
  await foto('p3.png');
  const m = { boton, nombre: (await y('#r-nombre'))[2], frase: (await y('#r-frase'))[2] };
  await p.close();
  srv.close();
  return m;
}

const pagina = (m, tmp) => {
  const img = (n) => pathToFileURL(path.join(tmp, n)).href,
    A = 500,
    K = A / 390,
    ALTO = 900;
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const caras = [7, 10, 14, 9, 17, 11, 8, 6, 13, 12, 5, 16, 15];
  return `<!DOCTYPE html><meta charset="utf-8"><style>
@font-face{font-family:Ta;src:url(${letra('cinzel-latin-600-normal.woff2')})}@font-face{font-family:Tb;src:url(${letra('marcellus-latin-400-normal.woff2')})}
*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;position:relative;overflow:hidden;background:#0f0f11;color:#fff;font-family:Tb}
.a{position:absolute}#luz{inset:0;background:radial-gradient(ellipse 820px 900px at ${CX}px 880px,#6b3d22,#2a1f1b 52%,#0f0f11)}
.t{left:${CX - 440}px;width:880px;text-align:center;font:600 74px/1.14 Ta;text-wrap:balance}.s{left:${CX - 440}px;width:880px;text-align:center;font:46px/1.25 Tb;color:#eab087;text-wrap:balance}
.carta{left:${CX - 235}px;width:470px;height:806px;border-radius:26px}.cara{object-fit:cover;border:11px solid #f4e9d8;box-shadow:0 0 110px #f08a4099,0 24px 60px #000}
.dorso{background:#1b1b1e;border:6px solid #eab087;box-shadow:0 0 110px #f08a4099,0 24px 60px #000}.dorso i{position:absolute;inset:17px;border:2px solid #c98a62;border-radius:15px}.dorso b{position:absolute;inset:0;display:grid;place-items:center;font:600 270px/1 Ta;color:#ffd9ba;text-shadow:0 0 50px #f08a40}
#tel{left:${CX - A / 2 - 14}px;top:485px;width:${A + 28}px;height:${ALTO + 28}px;border-radius:58px;background:#050506;border:3px solid #a8683f;box-shadow:0 0 90px #f08a4055,0 30px 70px #000}
#vis{left:11px;top:11px;width:${A}px;height:${ALTO}px;border-radius:46px;overflow:hidden;background:#121214}#vis img{position:absolute;left:0;top:0;width:${A}px}
#dedo{width:96px;height:96px;border-radius:50%;border:5px solid #fff;background:#ffffff44}
.et{padding:16px 30px;border:2px solid #eab087;border-radius:60px;background:#1b1512ee;font:600 36px/1 Ta;color:#ffd9ba;white-space:nowrap;box-shadow:0 12px 34px #000a}
${cssLogo}.logo-h{left:${CX - 168}px;top:212px}#lg{left:${CX - 240}px;top:330px;width:480px}
#pista{left:${CX - 400}px;width:800px;top:1445px;text-align:center;font:600 42px/1 Ta;color:#ffd9ba}</style>
${HIST ? '<style>#e5{visibility:hidden}</style>' : ''}<div class="a" id="luz"></div>${Array.from({ length: 60 }, () => `<div class="a p" data-v="${(r() * 26 + 8).toFixed(1)}" data-y="${(r() * 1920).toFixed(0)}" style="left:${(r() * 1080).toFixed(0)}px;width:${(2 + r() * 3).toFixed(1)}px;aspect-ratio:1;border-radius:9px;background:#eab087;opacity:${(0.15 + r() * 0.45).toFixed(2)}"></div>`).join('')}
<div id="marca" class="logo-h">${logoHorizontal(80, '#121214')}</div>
<div class="a t" id="t1" style="top:335px">Tu 2027<br>tiene una carta</div>
<div class="a" id="giro1" style="left:0;top:600px">${caras.map((n) => `<img class="a carta cara f" src="${carta(n)}">`).join('')}<div class="a carta dorso" id="d1"><i></i><b>?</b></div></div>
<div class="a t" id="t2" style="top:345px;font-size:66px">Pon tu día y tu mes</div>
<div class="a t" id="t4" style="top:345px;font-size:66px">Lee qué te propone</div>
<div class="a" id="tel"><div class="a" id="vis"><img id="p1" src="${img('p1.png')}"><img id="p2" src="${img('p2.png')}"><img id="p3" src="${img('p3.png')}"></div><div class="a" id="dedo"></div></div>
<div class="a et" id="e1" style="top:640px;left:${CX - 425}px">Amor</div><div class="a et" id="e2" style="top:850px;left:${CX + 165}px">Trabajo</div><div class="a et" id="e3" style="top:1080px;left:${CX - 440}px">Bienestar</div>
<div class="a t" id="t3" style="top:335px">El Carro</div><div class="a s" id="s3" style="top:432px">Avance y determinación</div>
<div class="a" id="giro2" style="left:0;top:540px"><div class="a carta dorso" id="d2"><i></i><b>?</b></div><img class="a carta cara" id="c2" src="${carta(7)}"></div>
<div id="fin"><div class="logo-c" id="lg">${logoCompleto(480, '#121214')}</div>
<div class="a t" id="t5" style="top:905px;font-size:80px">¿Cuál te toca<br>a ti?</div><div class="a s" id="s5" style="top:1115px">Es gratis y tu fecha no se guarda</div>
<div class="a et" id="e5" style="top:1225px;left:${CX - 330}px;width:660px;text-align:center;padding:28px 10px;font-size:40px;background:linear-gradient(100deg,#f3bd96,#cf8450);color:#1c120b;border:0">Enlace en mi biografía</div>
<div class="a s" id="s6" style="top:${HIST ? 1225 : 1345}px;color:#fff">@refugioarcano</div></div>
<div class="a" id="pista">${HIST ? 'Toca el enlace<br><svg width="54" height="52" style="margin-top:12px"><path d="M27 4V44M10 28L27 46L44 28" fill="none" stroke="#eab087" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}</div>
<script>
const $=i=>document.getElementById(i),lim=x=>Math.max(0,Math.min(1,x)),sua=x=>(x=lim(x),x*x*(3-2*x)),sal=x=>1-Math.pow(1-lim(x),3);
const H=${JSON.stringify(H)},M=${JSON.stringify(m)},K=${K},ALTO=${ALTO};
const vis=(e,a,y=0,k=1,x='')=>{e.style.opacity=a.toFixed(3);e.style.transform='translateY('+y.toFixed(1)+'px) scale('+k.toFixed(4)+')'+x};
const tramo=(t,a,b,e=.4)=>sua((t-a)/e)*(1-sua((t-b+e)/e));
const caras=[...document.querySelectorAll('.f')];
window.at=t=>{
 document.querySelectorAll('.p').forEach(p=>p.style.top=(((+p.dataset.y-t*p.dataset.v)%1920+1920)%1920).toFixed(1)+'px');
 $('luz').style.opacity=(.85+.15*Math.sin(t*1.7)).toFixed(3);
 const F=sua((t-H.fin)/.5);$('marca').style.opacity=(1-F).toFixed(3);
 // Apertura: las cartas pasan deprisa y queda la incógnita.
 const a1=1-sua((t-H.forma+.35)/.35);vis($('t1'),a1);
 const n=Math.floor(13*Math.pow(lim(t/1.75),.72)),fuera=sua((t-1.75)/.3);
 caras.forEach((c,i)=>c.style.opacity=i==Math.min(n,12)?1:0);$('d1').style.opacity=fuera.toFixed(3);
 vis($('giro1'),a1,0,1);$('giro1').style.transformOrigin='${CX}px 400px';$('giro1').style.transform='scale('+(1+.03*Math.sin(t*2.6)-.12*(1-a1)).toFixed(4)+')';
 // Teléfono con la página real.
 const T=Math.max(tramo(t,H.forma-.1,H.gira-.05,.4),tramo(t,H.lee-.1,H.fin+.1,.4)),sube=t<H.lee-1?sal((t-H.forma+.1)/.7):sal((t-H.lee+.1)/.6);
 vis($('tel'),T,(1-sube)*160);vis($('t2'),tramo(t,H.forma,H.gira-.1),0);vis($('t4'),tramo(t,H.lee,H.fin+.1),0);
 const lee=t>H.lee-1;$('p1').style.opacity=lee?0:1;$('p2').style.opacity=lee?0:sua((t-4.2)/.25).toFixed(3);$('p3').style.opacity=lee?1:0;
 const y1=-Math.max(0,M.boton[1]*K-ALTO+90),yf=y1*sua((t-4.6)/.9);
 const z0=M.nombre*K-70,z1=M.frase*K-ALTO*.62,u=lim((t-H.lee-.2)/3.5),yl=-(z0+(z1-z0)*(u*.55+.45*sua(u)));
 ['p1','p2'].forEach(i=>$(i).style.transform='translateY('+yf.toFixed(1)+'px)');$('p3').style.transform='translateY('+yl.toFixed(1)+'px)';
 const q=tramo(t,H.toque-.7,H.toque+.45,.25),pr=1-.22*tramo(t,H.toque-.1,H.toque+.2,.1);
 $('dedo').style.opacity=lee?0:q.toFixed(3);$('dedo').style.left=(M.boton[0]*K+11-48+(1-sal((t-H.toque+.7)/.6))*90).toFixed(1)+'px';$('dedo').style.top=(M.boton[1]*K+y1+11-48+(1-sal((t-H.toque+.7)/.6))*120).toFixed(1)+'px';$('dedo').style.transform='scale('+pr.toFixed(3)+')';
 [['e1',10.4],['e2',11.2],['e3',12]].forEach(([i,a])=>vis($(i),tramo(t,a,H.fin+.1,.3),0,.8+.2*sal((t-a)/.35)));
 // La carta se da vuelta.
 const G=tramo(t,H.gira-.55,H.lee,.35),g=sua((t-H.gira)/.75)*180;
 $('giro2').style.opacity=G.toFixed(3);const o=k=>'perspective(1600px) rotateY('+k.toFixed(2)+'deg) scale('+(.86+.14*sal((t-H.gira+.55)/.7)).toFixed(4)+')';
 $('d2').style.transform=o(g);$('c2').style.transform=o(g-180);$('d2').style.visibility=g<90?'visible':'hidden';$('c2').style.visibility=g<90?'hidden':'visible';
 vis($('t3'),tramo(t,H.gira+.45,H.lee),20*(1-sal((t-H.gira-.45)/.5)));vis($('s3'),tramo(t,H.gira+.65,H.lee));
 // Cierre.
 $('fin').style.opacity=F.toFixed(3);[['lg',0],['t5',.25],['s5',.5],['e5',.7],['s6',.9]].forEach(([i,d])=>vis($(i),sua((t-H.fin-d)/.4),30*(1-sal((t-H.fin-d)/.6)),i=='e5'?1+.025*Math.sin((t-H.fin)*4):1));
 $('pista').style.transform='translateY('+(6*Math.sin(t*4)).toFixed(1)+'px)';
};window.at(0)</script>`;
};

(async () => {
  for (const n of ['--web', '--cartas']) if (!valor(n)) throw new Error('Falta ' + n);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'arcano-promo-')),
    VISTA = { width: 1080, height: 1920 };
  const nav = await chromium.launch();
  try {
    const html = path.join(tmp, 'v.html');
    fs.writeFileSync(html, pintar(pagina(await pantallas(nav, tmp), tmp), 'grafito'));
    if (valor('--fotos')) {
      fs.mkdirSync(valor('--fotos'), { recursive: true });
      const p = await nav.newPage({ viewport: VISTA });
      p.on('pageerror', (x) => console.error(x.message));
      await p.goto(pathToFileURL(html).href);
      await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
      for (const [n, t] of [0, 1, 2.2, 3.6, 6.1, 7.45, 9, 10.2, 12.6, 16.5].entries()) {
        await p.evaluate(async (t) => {
          window.at(t);
          await Promise.all([...document.fonts].map((f) => f.load()));
        }, t);
        await p.screenshot({ path: path.join(valor('--fotos'), n + '.png') });
      }
      return;
    }
    if (!valor('--vcsl')) throw new Error('Falta --vcsl: la carpeta de https://github.com/sgossner/VCSL');
    const ev = path.join(tmp, 'e.json'),
      wav = path.join(tmp, 'v.wav');
    fs.writeFileSync(ev, JSON.stringify({ dura: DURA, toque: H.toque, gira: H.gira, final: H.fin }));
    execFileSync('python3', [path.join(__dirname, 'musica_arcano.py'), ev, wav, valor('--vcsl')], {
      stdio: 'inherit',
    });
    fs.mkdirSync(SALIDA, { recursive: true });
    await capturar(nav, html, DURA * FPS, tmp, VISTA);
    const destino = path.join(SALIDA, HIST ? 'historia-arcano-animada.mp4' : 'reel-arcano-2027.mp4');
    execFileSync(
      'ffmpeg',
      [
        ...`-y -loglevel error -framerate ${FPS} -i ${tmp}/%04d.jpg -i ${wav}`.split(' '),
        ...CODEC,
        ...`-af loudnorm=I=-15:TP=-1.5:LRA=11 -c:a aac -b:a 256k -ar 48000 -movflags +faststart -t ${DURA}`.split(
          ' ',
        ),
        destino,
      ],
      { stdio: 'inherit' },
    );
    console.log('Listo:', destino);
  } finally {
    await nav.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((x) => {
  console.error(x.message);
  process.exitCode = 1;
});
