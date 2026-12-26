// Der Bus dreht seine Schlaufe um die Linde, gefahren vom Scrollen.
// Das Luftbild wird im Shader zur Nacht, Scheinwerfer und Fenster beleuchten den Schnee wirklich.
import { ruhe } from '../../src/js/ruhe.js';
const bildLuft = new URL('./bilder/luft.webp', import.meta.url).href
const bildBus = new URL('./bilder/bus.webp', import.meta.url).href
const bildStand = new URL('./bilder/luft-bus.webp', import.meta.url).href
import { pfad } from './pfad.js';
import { programm, uebersetze, ladeBild } from '../../src/js/teich/gl.js';

export const WEG = 'M-160 773C60 773 330 780 520 760C700 738 860 690 935 580C985 505 1000 410 968 322C930 222 820 166 712 172C590 178 486 262 456 392C430 508 462 620 545 706C640 800 770 838 940 840C1180 842 1400 832 1700 830';
const klemm = (v, a, b) => v < a ? a : v > b ? b : v;
const ABZWEIG = 940; // hier verlässt die gezeichnete Linie die Strasse
const VS = `#version 300 es
out vec2 v; void main(){ v=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(v*2.-1.,0,1); }`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D uLuft,uBus; uniform vec4 uAbb; uniform vec2 uOrt,uR; uniform float uNacht,uFlach,uRand,uZeit,uSchnee; uniform vec2 uPx; in vec2 v; out vec4 o;
vec3 lin(vec3 c){ return c*(c*(c*.305306011+.682171111)+.012522878); }
vec3 srgb(vec3 c){ c=max(c,0.); return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); }
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float lampe(vec2 l, vec2 ort, float ziel){ vec2 d=l-ort; if(d.x<0.) return 0.; float w=atan(d.y,d.x)-ziel, r=length(d); return exp(-w*w*11.)*smoothstep(0.,26.,d.x)*exp(-r*r/52000.)*(1.7/(1.+r*r/5200.)+.25); }
float schein(vec2 l){ // warmes Licht aus Fenstern und Lampen, l im System des Busses
  float s=lampe(l,vec2(80.,-19.),-.05)+lampe(l,vec2(80.,17.),.07);
  float w=max(0.,-l.y-36.), br=50.+w*.42, wei=16.+w*.62; float seite=smoothstep(-22.,-46.,l.y)*(1.-smoothstep(-wei,wei,abs(l.x+6.)-br))*exp(-w/58.)*(.86+.14*cos(l.x*.21));
  return s*1.55+seite*.72;
}
float flocken(vec2 p,float z,float g,vec2 t){ p=(p+t*uZeit)/z; vec2 i=floor(p); float a=h(i); if(a>.5) return 0.; vec2 c=.2+.6*vec2(h(i+3.7),h(i+9.1)); return 1.-smoothstep(g*.4,g,length(fract(p)-c)*z); }
void main(){
  vec2 p=vec2(v.x,1.-v.y)*uAbb.xy+uAbb.zw; vec2 w=p*vec2(1500.,1000.);
  vec3 alb=lin(texture(uLuft,p).rgb); vec3 nacht=mix(vec3(.40,.47,.66),vec3(.098,.142,.255),uNacht);
  vec2 d=w-uOrt, l=vec2(dot(d,uR),dot(d,vec2(-uR.y,uR.x)));
  float s=schein(l), hell=dot(alb,vec3(.3,.45,.25)); float kraft=mix(.55,1.,uNacht);
  // Schatten unter dem Bus
  vec2 b=abs(l-vec2(0.,6.))-vec2(80.,30.); float sch=1.-.75*exp(-pow(max(0.,length(max(b,0.))),2.)/260.);
  vec3 c=alb*nacht*sch+vec3(1.,.70,.36)*(hell*1.5+.012)*s*kraft;
  // rote Schlusslichter
  float rot=exp(-dot(l-vec2(-104.,-6.),l-vec2(-104.,-6.))/900.); c+=vec3(1.,.07,.03)*hell*rot*.8*kraft;
  // Bus. Die Ableitungen vor der Bedingung holen, sonst steht um das Bild eine gestrichelte Linie aus der kleinsten Bildstufe
  vec2 q=vec2(l.x/179.4+.5-.045,(l.y+4.)/74.2+.5), qx=dFdx(q), qy=dFdy(q); if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ vec4 t=textureGrad(uBus,q,qx,qy); vec3 k=lin(t.rgb/max(t.a,.001)); float em=smoothstep(.02,.16,k.r-k.b); k=k*mix(nacht*1.15,vec3(1.9,1.65,1.25),em)+vec3(.004,.007,.016)*uNacht; c=mix(c,k,t.a); }
  if(uSchnee>0.){ float px=1500./uPx.x*uAbb.x; vec3 f=vec3(.10,.13,.20)*mix(1.6,.62,uNacht)+vec3(1.,.72,.40)*s*1.4*kraft; float n=flocken(w,46.,max(1.7,px*1.4),vec2(-9.,-15.))*.7+flocken(w+31.,88.,max(2.8,px*2.),vec2(-17.,-27.))*.75; c+=f*min(n,1.)*uSchnee; }
  vec3 grund=lin(vec3(.0784,.149,.2941));
  float kante=uRand>0.?smoothstep(0.,uRand*.8,p.y)*(1.-smoothstep(1.-uRand*1.5,1.,p.y)):1.; if(p.y<0.||p.y>1.) kante=0.; if(uAbb.z<-.001) kante*=smoothstep(0.,.12,p.x); if(uAbb.x+uAbb.z>1.001) kante*=1.-smoothstep(.84,1.,p.x);
  c=mix(c,grund,max(uFlach,1.-kante));
  o=vec4(srgb(c)+(h(gl_FragCoord.xy)-.5)/255.,1);
}`;

export function schlaufe(sektion, { zielX = () => null } = {}) {
  const luft = sektion.querySelector('.luft'), canvas = sektion.querySelector('canvas'), svg = sektion.querySelector('.luft-linie'), spur = svg.querySelector('.spur'), weiter = svg.querySelector('.weiter'), zulauf = svg.querySelector('.zulauf'), stopp = sektion.querySelector('.erste-halt'), rahmen = sektion.querySelector('.schlaufe-halt');
  const w = pfad(WEG), L = w.lang, N = 700, P = new Float32Array((N + 1) * 2);
  for (let i = 0; i <= N; i++) P.set(w.an(L * i / N), i * 2);
  const punkt = s => { const t = Math.min(N - .001, Math.max(0, s / L * N)), i = t | 0, f = t - i; return [P[i * 2] + (P[i * 2 + 2] - P[i * 2]) * f, P[i * 2 + 1] + (P[i * 2 + 3] - P[i * 2 + 1]) * f]; };
  let sAb = 0; for (let i = N; i > 0; i--) if (P[i * 2] < ABZWEIG && P[i * 2 + 1] > 800) { sAb = L * i / N; break; }
  const sStart = 262, sEnde = L - 40;
  // Ohne WebGL bleibt das Foto stehen: die Linie endet dort, wo der Bus im Bild fährt
  let sBus = 0, nah = 1e9; for (let i = 0; i <= N; i++) { const a = Math.hypot(P[i * 2] - 700, P[i * 2 + 1] - 172); if (a < nah) { nah = a; sBus = L * i / N; } }
  let gl, u, B = 0, H = 0, abb = [1, 1, 0, 0], schmal = false, starr = false, ziel = 0, ist = -1, sicht = false, raf = 0, fertig = false, zeit = 0, letzte = 0, Lw = 1, einheit = 1, letzteSpur = -1;

  async function gpu() { await uebersetze(gl, [[VS, FS]]); const p = programm(gl, VS, FS, 'Schlaufe'); gl.useProgram(p.p); gl.bindVertexArray(gl.createVertexArray()); u = p.u; }
  const textur = (n, bild) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, n === 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bild); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); };

  function messen() {
    B = rahmen.clientWidth; H = rahmen.clientHeight; if (!B) return; schmal = matchMedia('(max-width:640px),(max-aspect-ratio:1/1)').matches;
    const d = Math.min(2, devicePixelRatio || 1), w = Math.round(B * d), h = Math.round(H * d);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    // Ausschnitt: breit füllend, auf dem Telefon die Schlaufe oben und darunter Nacht für den Text
    if (schmal) { const platz = sektion.querySelector('.schlaufe-text').offsetTop - 6; einheit = Math.min(B / 800, platz / 905); const breit = B / einheit; abb = [breit / 1500, H / einheit / 1000, (722 - breit / 2) / 1500, -.012]; }
    else { const s = Math.min(Math.max(B / 1500 * 1.075, H / 1000 * 1.01), Math.max(H / 812, H / 1000 * 1.01)); einheit = s; const bx = B / s / 1500, by = H / s / 1000, mitte = bx > 1 ? (1 - bx) * .5 : B / H > 1.5 ? 1 - bx : (1 - bx) * .5; abb = [bx, by, Math.max(mitte, .68 - (sektion.querySelector('.schlaufe-text').offsetLeft - 22) / B * bx), klemm(.505 - by / 2, 0, 1 - by)]; }
    Object.assign(luft.style, { inset: 'auto', width: 100 / abb[0] + '%', height: 100 / abb[1] + '%', left: -abb[2] / abb[0] * 100 + '%', top: -abb[3] / abb[1] * 100 + '%', objectFit: 'fill' });
    svg.setAttribute('viewBox', `${abb[2] * 1500} ${abb[3] * 1000} ${abb[0] * 1500} ${abb[1] * 1000}`); svg.setAttribute('preserveAspectRatio', 'none');
    const px = 1 / einheit; spur.setAttribute('d', WEG); spur.style.strokeWidth = weiter.style.strokeWidth = zulauf.style.strokeWidth = (schmal ? 8 : 10) * px;
    zulauf.setAttribute('d', abb[2] * 1500 < -150 ? 'M-4000 773H-150' : ''); // ist das Bild schmaler als der Schirm, kommt die Linie trotzdem vom Rand
    const x = zielX(); if (x != null && !schmal) { const X = (x / B * abb[0] + abb[2]) * 1500, y = 840, unten = (abb[3] + abb[1]) * 1000 + 20, r = Math.min(70, unten - y - 10); const [sx, sy] = punkt(sAb); weiter.setAttribute('d', `M${sx} ${sy}L${X - r} ${y}Q${X} ${y} ${X} ${y + r}V${unten}`); } else weiter.setAttribute('d', '');
    Lw = weiter.getAttribute('d') ? weiter.getTotalLength() : 0;
    const [lx, ly] = [447, 470], qx = (lx / 1500 - abb[2]) / abb[0] * B, qy = (ly / 1000 - abb[3]) / abb[1] * H; stopp.style.top = Math.round(qy - 34) + 'px'; stopp.style.width = Math.max(120, Math.min(280, qx - 84 - 40)) + 'px'; stopp.style.left = Math.round(qx - 76 - parseFloat(stopp.style.width)) + 'px';
    letzteSpur = ist = -1; anstoss();
  }
  function male() {
    const t = Math.min(1, Math.max(0, ist)), f = Math.min(1, t / .90), e = f; let s = sStart + (sEnde - sStart) * e; if (ruhe.matches) s = 1500; if (starr) s = sBus;
    const [ax, ay] = punkt(s - 52), [bx, by] = punkt(s + 52), l = Math.hypot(bx - ax, by - ay) || 1;
    const nacht = Math.min(1, Math.max(0, (f - .02) / .5)), flach = Math.max(0, (t - .86) / .14);
    if (gl && fertig) {
      gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform1i(u('uLuft'), 0); gl.uniform1i(u('uBus'), 1); gl.uniform4f(u('uAbb'), ...abb); gl.uniform2f(u('uOrt'), (ax + bx) / 2, (ay + by) / 2); gl.uniform2f(u('uR'), (bx - ax) / l, (by - ay) / l);
      gl.uniform1f(u('uNacht'), nacht * nacht * (3 - 2 * nacht)); gl.uniform1f(u('uFlach'), flach * flach * (3 - 2 * flach)); gl.uniform1f(u('uRand'), schmal ? .11 : 0); gl.uniform1f(u('uZeit'), zeit); gl.uniform1f(u('uSchnee'), ruhe.matches ? 0 : 1); gl.uniform2f(u('uPx'), canvas.width, canvas.height); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    // Die Linie wächst hinter dem Bus her und biegt vor dem Ausgang ab
    if (s === letzteSpur) return; // Im Stand bewegt sich nur der Schnee auf der Leinwand.
    letzteSpur = s;
    const ende = Math.max(0, s - 84); const bis = Lw ? Math.min(sAb, ende) : ende; spur.style.strokeDasharray = `${bis} ${L + 50}`;
    if (Lw) { const q = Math.min(1, Math.max(0, (ende - sAb) / 420)); weiter.style.strokeDasharray = `${q * Lw} ${Lw + 50}`; weiter.style.visibility = q > 0 ? 'visible' : 'hidden'; }
  }
  function takt(t) {
    raf = 0; const dt = Math.min(.05, (t - letzte) / 1000 || .016); letzte = t; zeit += dt; const vor = ist; ist = ist < 0 || ruhe.matches ? ziel : ist + (ziel - ist) * (1 - Math.exp(-dt * 9)); if (Math.abs(ist - ziel) < .0004) ist = ziel; male();
    if (!starr && ((sicht && !document.hidden && !ruhe.matches) || vor !== ist)) anstoss();
  }
  const anstoss = () => { if (!raf) raf = requestAnimationFrame(takt); };
  const rollt = () => { const r = sektion.getBoundingClientRect(), weg = r.height - H; ziel = weg > 10 ? Math.min(1, Math.max(0, (rahmen.offsetTop) / weg)) : .5; if (sicht) anstoss(); };
  const io = new IntersectionObserver(es => { const e = es.at(-1); sicht = e.isIntersecting; if (sicht) { rollt(); letzte = performance.now(); anstoss(); } }, { rootMargin: '80px' });
  // Luftbild und Bus kommen erst nach der Scheibe oder sobald jemand scrollt. Bis dahin liegt eine kleine Fassung da
  async function start({ nach } = {}) {
    messen(); new ResizeObserver(() => { messen(); rollt(); }).observe(rahmen); addEventListener('scroll', () => { if (sicht && !starr) rollt(); }, { passive: true }); io.observe(sektion); document.addEventListener('visibilitychange', () => { if (!document.hidden) anstoss(); });
    // Angehalten ist der Abschnitt nur noch ein Bild hoch, der Bus steht in der Kurve
    ruhe.addEventListener('change', () => { rollt(); ist = -1; anstoss(); });
    const ohne = () => { gl = null; fertig = false; starr = true; sektion.classList.add('starr'); sektion.classList.remove('bereit'); luft.src = bildStand; messen(); };
    gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' }); if (!gl) return ohne();
    await Promise.race([nach, new Promise(r => { if (scrollY > 4) r(); addEventListener('scroll', r, { once: true, passive: true }); })]);
    const lade = async q => { const b = new Image(); b.src = q; await b.decode(); return b; };
    try { const [a, b] = await Promise.all([ladeBild(bildLuft), lade(bildBus), gpu()]); const setze = () => { textur(0, a); textur(1, b); fertig = true; sektion.classList.add('bereit'); anstoss(); }; setze();
      canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fertig = false; sektion.classList.remove('bereit'); }); canvas.addEventListener('webglcontextrestored', () => gpu().then(setze).catch(ohne)); } catch (f) { console.warn('Schlaufe bleibt ein Bild:', f.message); ohne(); }
  }
  return { start, messen, get stand() { return { ziel, ist, sAb, L }; } };
}
