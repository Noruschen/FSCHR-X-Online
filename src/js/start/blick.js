// Der Blick der Forelle: Von unten sieht man die Welt über dem Wasser in einem runden Fenster (Snellius, 48.6 Grad),
// rundherum spiegelt die Oberfläche den dunklen Grund. Ein Klick lässt einen Tropfen fallen, das Fenster zittert.
import { programm, ladeBild, bildTextur, VOLL, dreieck } from '../teich/gl.js'
import { Ringe, windwellen, PLAETZE } from '../teich/wellen.js'
const foto = new URL('../../bilder/studio/blick.webp', import.meta.url).href
const grund = new URL('../../bilder/teich/grund.webp', import.meta.url).href
import { ruhe as ruhig } from '../ruhe.js'

const FS = `#version 300 es
precision highp float;
uniform vec2 uG; uniform float uDpr,uT,uR,uTiefe,uWind; uniform vec2 uM; uniform sampler2D uFoto,uGrund,uP; uniform vec4 uD[${PLAETZE}]; uniform int uN; uniform vec4 uW[10]; out vec4 o;
vec3 luft(vec3 v,vec3 N,float n){float c=dot(v,N),k=1.-n*n*(1.-c*c); if(k<0.) return vec3(0.); return n*v+(sqrt(k)-n*c)*N;}
float durch(float ci,float n){float s2=n*n*(1.-ci*ci); if(s2>=1.) return 0.; float ct=sqrt(1.-s2),a=(n*ci-ct)/(n*ci+ct),b=(ci-n*ct)/(ci+n*ct); return 1.-.5*(a*a+b*b);}
vec2 bild(vec3 a){float w=acos(clamp(a.z,-1.,1.)); vec2 d=length(a.xy)>1e-5?normalize(a.xy):vec2(0.); return vec2(.5)+d*tan(w*.5)*.5*.985;}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uG.y*uDpr-gl_FragCoord.y)/uDpr, q=p-uM, g=vec2(0.);
  vec2 s=p+vec2(sin(p.y*.0113+uT*.23)+.6*sin(p.y*.027-uT*.31),cos(p.x*.0097-uT*.19)+.6*cos(p.x*.023+uT*.27))*14.;
  for(int i=0;i<10;i++) g+=uW[i].w*cos(dot(s,uW[i].xy)-uW[i].z*uT)*uW[i].xy;
  g*=uWind;
  for(int i=0;i<uN;i++){vec2 d=p-uD[i].xy; float r=length(d); if(r<uR&&r<uD[i].z){float a=texture(uP,vec2(r/uR,(float(i)+.5)/${PLAETZE}.)).g; g+=a*d/max(r,1.);}}
  vec3 v=normalize(vec3(q/uTiefe,1.)),N=normalize(vec3(-g,1.)); float c=dot(v,N);
  // Spiegelung des Grundes ausserhalb des Fensters
  vec3 r=v-2.*c*N; vec2 b=(p+r.xy/max(.25,-r.z)*uTiefe*.55)/max(uG.x,uG.y); vec3 g0=texture(uGrund,vec2(b.x*.8+.1,b.y*.9+.05)).rgb; g0*=g0; float ab=length(q)/uTiefe;
  vec3 tief=g0*vec3(1.05,1.25,1.25)*.62+vec3(.0015,.016,.020); tief+=vec3(.010,.075,.080)*exp(-max(0.,ab-1.13)*2.6)*(.7+.5*g.x+.4*g.y);
  vec3 f; f.r=0.; vec3 l=vec3(0.); vec3 n3=vec3(1.324,1.333,1.346);
  for(int i=0;i<3;i++){vec3 a=luft(v,N,n3[i]); float t=durch(c,n3[i]); if(t>0.){vec3 k=textureLod(uFoto,bild(a),ab*1.1).rgb; l[i]=k[i]*k[i]*t;} f[i]=t;}
  // Wasser schluckt Rot
  vec3 farbe=l*vec3(.86,.985,.99)+tief*(1.-f); farbe+=pow(max(0.,dot(N,normalize(vec3(-.35,-.5,.8)))),60.)*.02*f;
  float korn=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5; o=vec4(sqrt(max(farbe,0.))+korn/255.,1.);
}`
const zufallAus = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }

export async function blick(el) {
  const c = el.querySelector('canvas'), fenster = el.querySelector('.blick__fenster')
  const gl = c.getContext('webgl2', { alpha: false, antialias: false, depth: false }); if (!gl) return
  let P, tf, tg, tp, weg = false; try { P = programm(gl, VOLL, FS, 'blick') } catch (f) { console.info('Blick ohne WebGL:', f.message); return }
  const [bf, bg] = await Promise.all([foto, grund].map(ladeBild)), lege = () => { tf = bildTextur(gl, bf); tg = bildTextur(gl, bg, { rand: gl.MIRRORED_REPEAT }); tp = gl.createTexture(); dreieck(gl) }; lege()
  let W = 0, H = 0, dpr = 1, guete = 1, ringe, wind, zeit = 3, laeuft = false, vorher = 0, sicht = false, ms = 16
  function masse() {
    if (weg) return
    const r = el.getBoundingClientRect(), f = fenster.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height), d = Math.min(devicePixelRatio || 1, 2) * guete
    if (w !== W || h !== H || d !== dpr || !ringe) {
      const neu = w !== W || h !== H || !ringe; W = w; H = h; dpr = d; c.width = Math.round(W * dpr); c.height = Math.round(H * dpr)
      if (neu) { ringe = new Ringe(17, Math.min(900, Math.hypot(W, H) * .8), { dauer: 3.2, nr: 384, nk: 160 }); wind = windwellen(26, zufallAus(5)); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tp); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, ringe.nr, PLAETZE, 0, gl.RG, gl.FLOAT, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v) }
    }
    masse.m = [f.left - r.left + f.width / 2, f.top - r.top + f.height / 2]; masse.r = f.width / 2
  }
  const tropfen = new Float32Array(PLAETZE * 4)
  function male(dt) {
    if (weg) return
    zeit += dt; const n = ringe.schritt(dt); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, c.width, c.height); gl.useProgram(P.p); const u = P.u
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tf); gl.uniform1i(u('uFoto'), 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tg); gl.uniform1i(u('uGrund'), 1)
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tp); gl.uniform1i(u('uP'), 2); if (n) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ringe.nr, n, gl.RG, gl.FLOAT, ringe.bild, 0)
    for (let i = 0; i < n; i++) {
      const d = ringe.liste[i], j = i * 4
      tropfen[j] = d.x; tropfen[j + 1] = d.y; tropfen[j + 2] = 40 + 17 * 95 * Math.max(0, d.t)
    }
    if (n) gl.uniform4fv(u('uD'), tropfen)
    gl.uniform1i(u('uN'), n); gl.uniform4fv(u('uW'), wind)
    gl.uniform2f(u('uG'), W, H); gl.uniform1f(u('uDpr'), dpr); gl.uniform1f(u('uT'), zeit); gl.uniform1f(u('uR'), ringe.R); gl.uniform2f(u('uM'), ...masse.m); gl.uniform1f(u('uTiefe'), masse.r / 1.1339); gl.uniform1f(u('uWind'), .62); gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  let lang = 0, raf = 0
  function takt(j) { if (!laeuft) return; const dt = Math.min(.05, (j - vorher) / 1000); vorher = j; ms += (dt * 1000 - ms) * .06; if (ms > 26 && guete > .55 && ++lang > 40) { guete = Math.max(.55, guete * .8); lang = 0; masse() } male(dt); raf = requestAnimationFrame(takt) }
  const los = () => { if (sicht && !document.hidden && !ruhig.matches && !weg) { if (!laeuft) { laeuft = true; vorher = performance.now(); raf = requestAnimationFrame(takt) } } else { cancelAnimationFrame(raf); laeuft = false } }
  masse(); male(0); el.classList.add('an')
  // Nimmt der Browser die Grafikkarte weg, steht das gewöhnliche Bild da. Kommt sie zurück, wird alles neu angelegt.
  c.addEventListener('webglcontextlost', e => { e.preventDefault(); weg = true; cancelAnimationFrame(raf); laeuft = false; el.classList.remove('an') })
  c.addEventListener('webglcontextrestored', () => { weg = false; P = programm(gl, VOLL, FS, 'blick'); lege(); ringe = null; masse(); male(0); el.classList.add('an'); los() })
  new ResizeObserver(() => { masse(); male(0) }).observe(el); new IntersectionObserver(es => { const e = es.at(-1); sicht = e.isIntersecting; los() }).observe(el); document.addEventListener('visibilitychange', los); ruhig.addEventListener('change', los)
  const ort = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }; let l = null, ab = null
  el.addEventListener('pointerdown', e => { ab = [ort(e), performance.now()]; if (e.pointerType !== 'touch' && !e.target.closest('a,button')) ringe.tropfen(...ab[0], .34) })
  el.addEventListener('pointerup', e => { if (!ab || e.pointerType !== 'touch' || e.target.closest('a,button')) return; const p = ort(e); if (Math.hypot(p[0] - ab[0][0], p[1] - ab[0][1]) < 12) ringe.tropfen(...p, .34) })
  el.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const p = ort(e); if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > 70) { if (l) ringe.tropfen(...p, .035); l = p } }, { passive: true })
  return { tropfen: (x, y, k = .34) => ringe.tropfen(x, y, k), male, masse, get ms() { return ms } }
}
