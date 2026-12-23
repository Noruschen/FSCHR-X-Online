// Zielanzeige aus Klappscheibchen. Jedes Scheibchen hat einen eigenen Winkel und dreht sich um seine Diagonale.
import { ruhe } from '../../src/js/ruhe.js';
import { zeile, BUS } from './punktschrift.js';
import { programm, uebersetze } from '../../src/js/teich/gl.js';

const VS = `#version 300 es
void main(){ gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0,1); }`;
const FS = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uStand; uniform vec2 uRaster, uPx; uniform float uZelle; uniform vec3 uHell, uDunkel, uGrund; out vec4 o;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){
  vec2 p=vec2(gl_FragCoord.x,uPx.y-gl_FragCoord.y), g=p/uZelle, i=floor(g), q=(fract(g)-.5)*2.;
  float hoch=p.y/uPx.y; vec3 grund=uGrund*(1.12-.35*hoch);
  if(i.x>=uRaster.x||i.y>=uRaster.y){ o=vec4(grund,1); return; }
  float w=texelFetch(uStand,ivec2(i),0).r*3.14159265, z=h(i+3.1), pro=2./uZelle;
  // Fassung: runde Vertiefung mit kleinem Magnetpol
  float loch=length(q)-.93; vec3 c=mix(grund*.52,grund*1.0,smoothstep(-pro,pro,loch));
  // Scheibe, um die Diagonale gekippt
  vec2 a=vec2(q.x+q.y,q.y-q.x)*.70710678; float co=cos(w), si=sin(w), k=max(abs(co),.085); vec2 e=vec2(a.x,a.y/k); float l=length(e);
  float d=(l-.86)*l/max(length(vec2(e.x,e.y/k)),1e-3);
  float kerbe=length(q-vec2(-.66,-.66)*vec2(1.))-.17; d=max(d,-kerbe);
  float deck=1.-smoothstep(-pro*.55,pro*.55,d);
  // Schatten der gekippten Scheibe
  c*=1.-.45*(1.-smoothstep(.55,1.05,length(q-vec2(0,.12))));
  bool vorn=co<0.; vec3 f=vorn?uHell:uDunkel;
  vec3 n=normalize(vec3(-si*.7071,si*.7071,abs(co)+.0001)); if(!vorn) n.xy=-n.xy;
  float licht=.70+.42*max(0.,dot(n,normalize(vec3(-.18,-.62,.76)))); f*=licht*(.955+.09*z)*(1.06-.17*hoch);
  f+=uHell*.30*pow(max(0.,dot(n,normalize(vec3(-.55,.30,.60)))),9.)*step(.05,si)*si;
  // leichte Wölbung am Rand
  f*=1.-.16*smoothstep(.62,.86,l)*(.5+.5*a.y);
  c=mix(c,f,deck); o=vec4(pow(c,vec3(1./2.2)),1);
}`;
const lin = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);

export function anzeige(canvas, { spalten = 80, zeilen = 17, hell = '#f6ead0', dunkel = '#28344f', grund = '#131d33', onKlack = () => {}, dprMax = 2 } = {}) {
  let S = spalten, Z = zeilen, N = S * Z, zelle = 1, gl = null, p, u, tex, ctx = null, raf = 0, sicht = true, schmutz = true, fahrt = null;
  let bild, seite, von, t0, dauer, zurueck, bytes, aktiv = new Set();
  const farben = { hell: lin(hell), dunkel: lin(dunkel), grund: lin(grund) };
  function leer() { N = S * Z; bild = new Uint8Array(N); seite = new Uint8Array(N); von = new Float32Array(N); t0 = new Float64Array(N); dauer = new Float32Array(N); zurueck = new Float64Array(N); bytes = new Uint8Array(N); aktiv.clear(); }
  leer();
  function gpu() {
    const g = gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: false }); if (!gl) { ctx = canvas.getContext('2d'); return; }
    p = null; uebersetze(g, [[VS, FS]]).then(() => { if (gl !== g || g.isContextLost()) return; ({ p, u } = programm(g, VS, FS, 'Anzeige')); g.useProgram(p); g.bindVertexArray(g.createVertexArray()); tex = null; stand(); anstoss(); }).catch(f => console.warn(f.message));
  }
  function stand() { if (!p || !gl) return; if (tex) gl.deleteTexture(tex); tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, S, Z); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); schmutz = true; }
  function messen() { const b = canvas.clientWidth; if (!b) return; const d = Math.min(dprMax, devicePixelRatio || 1); const pb = Math.round(b * d); zelle = pb / S; const ph = Math.round(zelle * Z); if (canvas.width !== pb || canvas.height !== ph) { canvas.width = pb; canvas.height = ph; } schmutz = true; anstoss(); }
  function male() {
    schmutz = false;
    if (gl && !p) { gl.clearColor(...[1, 3, 5].map(i => parseInt(grund.slice(i, i + 2), 16) / 255), 1); gl.clear(gl.COLOR_BUFFER_BIT); } // Das Programm ist noch in Arbeit
    else if (gl) {
      gl.viewport(0, 0, canvas.width, canvas.height); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, S, Z, gl.RED, gl.UNSIGNED_BYTE, bytes);
      gl.uniform2f(u('uRaster'), S, Z); gl.uniform2f(u('uPx'), canvas.width, canvas.height); gl.uniform1f(u('uZelle'), zelle); gl.uniform3fv(u('uHell'), farben.hell); gl.uniform3fv(u('uDunkel'), farben.dunkel); gl.uniform3fv(u('uGrund'), farben.grund); gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else if (ctx) {
      ctx.fillStyle = grund; ctx.fillRect(0, 0, canvas.width, canvas.height);
      for (let k = 0; k < N; k++) { const w = bytes[k] / 255 * Math.PI, c = Math.cos(w); ctx.fillStyle = c < 0 ? hell : dunkel; ctx.beginPath(); ctx.ellipse((k % S + .5) * zelle, ((k / S | 0) + .5) * zelle, zelle * .43, zelle * .43 * Math.max(.08, Math.abs(c)), Math.PI / 4, 0, 7); ctx.fill(); }
    }
  }
  const jetzt = () => performance.now();
  function kippe(k, s, wann = 0) { if (seite[k] === s) return; seite[k] = s; von[k] = bytes[k] / 255; t0[k] = jetzt() + wann; dauer[k] = 105 + Math.random() * 45; aktiv.add(k); }
  function takt(t) {
    raf = 0; let fertig = 0, summe = 0;
    if (fahrt) fahrtSchritt(t);
    for (const k of aktiv) {
      const v = (t - t0[k]) / dauer[k]; if (v < 0) continue; const z = seite[k]; let w;
      if (v < 1) w = von[k] + (z - von[k]) * Math.sin(v * v * Math.PI / 2 * (.4 + .6 * v)); else if (v < 1.9) { if (!(zurueck[k] & 1)) { fertig++; summe += k % S; zurueck[k] = (Math.floor(zurueck[k]) | 1); } w = z + (z ? -1 : 1) * .11 * Math.sin((v - 1) / .9 * Math.PI) * (1.9 - v); } else { w = z; aktiv.delete(k); zurueck[k] = Math.floor(zurueck[k]) & ~1; }
      bytes[k] = Math.round(Math.min(1, Math.max(0, w)) * 255); schmutz = true;
    }
    if (rueck.size) for (const [k, wann] of rueck) if (t > wann) { rueck.delete(k); kippe(k, bild[k], Math.random() * 60); }
    if (fertig) onKlack(fertig, summe / fertig / S);
    if (schmutz) male();
    if (aktiv.size || rueck.size || fahrt) anstoss();
  }
  const rueck = new Map();
  const anstoss = () => { if (!raf && sicht && !document.hidden) raf = requestAnimationFrame(takt); };

  // Bild setzen: Text mit Lage in Punkten
  function rechne(teile) {
    const b = new Uint8Array(N);
    for (const t of teile) { const z = t.punkte || zeile(t.text, t.gross); let x = t.x ?? 0; if (t.rechts != null) x = S - t.rechts - z.b; if (t.mitte) x = Math.round((S - z.b) / 2) + (t.x || 0); for (const [a, c] of z.p) { const X = x + a, Y = t.y + c; if (X >= 0 && X < S && Y >= 0 && Y < Z) b[Y * S + X] = 1; } }
    return b;
  }
  function zeige(neu, { sofort = false, tempo = 1, von: start = 0 } = {}) {
    bild = neu; rueck.clear(); fahrt = null;
    if (sofort || ruhe.matches || !sicht) { for (let k = 0; k < N; k++) { seite[k] = neu[k]; bytes[k] = neu[k] * 255; } aktiv.clear(); schmutz = true; anstoss(); if (!sicht) male(); return; }
    const ms = Math.min(7, 760 / S) / tempo; for (let k = 0; k < N; k++) if (seite[k] !== neu[k]) kippe(k, neu[k], start + (k % S) * ms + Math.random() * 26); anstoss();
  }
  // Der Bus fährt durch und lässt das neue Bild hinter sich
  function fahre(neu) { if (ruhe.matches || !sicht) return zeige(neu); bild = neu; rueck.clear(); fahrt = { x: -BUS[0].length - 2, t: jetzt(), y: Math.max(0, Z - BUS.length - 2) }; anstoss(); }
  function fahrtSchritt(t) {
    const alt = Math.floor(fahrt.x); fahrt.x += Math.min(60, t - fahrt.t) * .062 * Math.max(1, S / 110); fahrt.t = t; const x = Math.floor(fahrt.x); if (x === alt) return; const bb = BUS[0].length;
    for (let s = Math.max(0, alt - 2); s < Math.min(S, x + bb + 3); s++) for (let y = 0; y < Z; y++) { const k = y * S + s, bx = s - x, by = y - fahrt.y; let v; if (bx < -1) v = bild[k]; else if (bx > bb) continue; else v = by >= 0 && by < BUS.length && bx >= 0 && bx < bb && BUS[by][bx] ? 1 : 0; kippe(k, v, Math.random() * 12); }
    if (x > S + 2) { fahrt = null; for (let k = 0; k < N; k++) if (seite[k] !== bild[k]) kippe(k, bild[k]); }
  }
  // Hand über der Anzeige: Scheibchen kippen und fallen zurück
  function streife(cx, cy, r = 2.4) { if (ruhe.matches || fahrt) return; const r0 = canvas.getBoundingClientRect(), x = (cx - r0.left) / r0.width * S, y = (cy - r0.top) / r0.height * Z, t = jetzt(); for (let j = Math.max(0, Math.floor(y - r)); j <= Math.min(Z - 1, y + r); j++) for (let i = Math.max(0, Math.floor(x - r)); i <= Math.min(S - 1, x + r); i++) { if ((i + .5 - x) ** 2 + (j + .5 - y) ** 2 > r * r) continue; const k = j * S + i; if (!rueck.has(k)) kippe(k, 1 - bild[k], Math.random() * 20); rueck.set(k, t + 620 + Math.random() * 520); } anstoss(); }

  // Mitten im Klappen angehalten: Die Scheibchen stehen sofort auf dem neuen Bild
  ruhe.addEventListener('change', () => { if (ruhe.matches) zeige(bild); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; }); canvas.addEventListener('webglcontextrestored', () => { gpu(); schmutz = true; anstoss(); });
  gpu(); new ResizeObserver(messen).observe(canvas);
  new IntersectionObserver(es => { const e = es.at(-1); sicht = e.isIntersecting; if (sicht) { schmutz = true; anstoss(); } else { cancelAnimationFrame(raf); raf = 0; for (const k of aktiv) bytes[k] = seite[k] * 255; aktiv.clear(); } }).observe(canvas);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { schmutz = true; anstoss(); } });
  messen();
  return { rechne, zeige, fahre, streife, setze: (teile, o) => zeige(rechne(teile), o), raster(s, z) { if (s === S && z === Z) return; S = s; Z = z; leer(); stand(); rueck.clear(); fahrt = null; messen(); }, breite: (t, g) => zeile(t, g).b, get spalten() { return S; }, get zeilen() { return Z; }, get ruht() { return !aktiv.size && !rueck.size && !fahrt; }, male() { male(); }, friere(anteil) { /* für Standbilder: Klappvorgang bei einem Zeitpunkt anhalten */ cancelAnimationFrame(raf); raf = -1; for (let k = 0; k < N; k++) bytes[k] = anteil(k % S, k / S | 0, seite[k]) * 255; male(); } };
}
