import{f as e}from"./three.core-8aRJuAc6.js";var t={streifen:2,phasen:6,periode:12,schlitz:1.7,schlitz0:-57,blatt:[286,207],feld:[286,184],m:80,schulter:38,spanne:[16,8],farben:{wasser:`#0B2470`,linie:`#3F78FF`,koerper:`#FFF2D5`,kappe:`#FF492A`,steg:`#0B2470`,leer:`#7C7867`}},{streifen:n,phasen:r,periode:i,schlitz:a,schlitz0:o}=t,s=(e,t)=>(e%t+t)%t,c=e=>s(-Math.floor((e-o)/n+.5),r),l=e=>s(Math.round(e/n),r),u=e=>Math.abs(s(e-o+i/2,i)-i/2)<=a/2,d=[.205,.22,.185,.12,.12,.16].map(e=>t.schulter+e*t.m),f=e=>Number(e).toFixed(4),p={value:0},m=`
varying vec2 vMm; uniform sampler2D uAtlas; uniform float uWeg; uniform float uKappe[6]; uniform vec3 uWasser, uLinie, uKoerper, uKappenfarbe, uSteg, uLeer;
float deckt(float d, float w) { return clamp(.5 - d / w, 0., 1.); }
vec3 bildNr(vec2 p, float k, float w) {
  float sp = k < 2.5 ? 0. : 1.; int n = int(k + .5), ka = n - 3 * int(sp);
  vec2 q = clamp(vec2(p.x / ${f(t.feld[0])} + .5, p.y / ${f(t.feld[1])} + .5), vec2(.002), vec2(.998)); q = vec2((q.x + sp) * .5, q.y * .5);
  float koerper = (.5 - texture2D(uAtlas, q + vec2(0., .5))[ka]) * ${f(t.spanne[0])}, linie = (.5 - texture2D(uAtlas, q)[ka]) * ${f(t.spanne[1])};
  vec2 r = vec2(${f(.118*t.m)}, ${f(.088*t.m)}), c = (p - vec2(uKappe[n], 0.)) / r; float l = length(c), kappe = l * (l - 1.) / max(length(c / r), 1e-5);
  return mix(mix(mix(uWasser, uLinie, deckt(linie, w)), uKoerper, deckt(koerper, w)), uKappenfarbe, deckt(kappe, w));
}`,h=`
{ // t = Lage im Schlitz, k = nächstes Bild, v = wie weit es daneben liegt (−1 bis 1 mm): Im Schlitz stehen höchstens zwei Bilder
  float w = max(length(vec2(dFdx(vMm.x), dFdy(vMm.x))), .02), s = uWeg, k = floor(s / ${f(n)} + .5), v = s - ${f(n)} * k, t = mod(vMm.x - ${f(o)} + ${f(i/2)}, ${f(i)}) - ${f(i/2)};
  vec2 p = vec2(vMm.x - s, vMm.y); vec3 A = bildNr(p, mod(k, ${f(r)}), w), B = bildNr(p, mod(k + sign(v), ${f(r)}), w);
  // Schnitt von Bildpunkt, Schlitz und Nachbarbild als Strecken gerechnet: So blitzt am Schlitzrand kein falsches Bild auf
  float lo = max(t - .5 * w, ${f(-a/2)}), hi = min(t + .5 * w, ${f(a/2)}), frei = max(hi - lo, 0.), nb = v > 0. ? max(min(hi, v - ${f(n/2)}) - lo, 0.) : max(hi - max(lo, v + ${f(n/2)}), 0.);
  float offen = frei / w, imB = nb / max(frei, 1e-5), anteil = .5 * smoothstep(${f(n*.34)}, ${f(n/2)}, abs(v)); // im Schlitz wandert die Grenze wie beim Druck, das reine Bild wechselt kurz und sauber
  float da = deckt(abs(p.x) - ${f(t.blatt[0]/2)}, w), fein = smoothstep(1., 1.7, ${f(n)} / w); // fein: Bildpunkte je Streifen. Darunter steht der Mittelwert der Fläche, so flimmert nichts
  vec3 schlitz = mix(uLeer, mix(A, B, mix(anteil, imB, fein)), da) * (1. - .3 * smoothstep(${f(-a/2+.5)}, ${f(-a/2)}, t) * fein); // der Steg wirft einen schmalen Schatten auf das Blatt
  diffuseColor.rgb = mix(uSteg, schlitz, mix(${f(a/i)}, offen, fein)); // Stege decken ganz wie im Druck, offen sind nur 1,7 von 12 mm
}`,g={weg:p,atlas:{value:null},anpassen(n){return({netz:r,aussen:i})=>{r.castShadow=!1;let a=t.farben,o=t=>({value:new e(t)});i.color.set(`#ffffff`),i.normalScale.setScalar(0),i.specularIntensity=.35,i.onBeforeCompile=e=>{Object.assign(e.uniforms,{uAtlas:g.atlas,uWeg:g.weg,uKappe:{value:d},uWasser:o(a.wasser),uLinie:o(a.linie),uKoerper:o(a.koerper),uKappenfarbe:o(a.kappe),uSteg:o(a.steg),uLeer:o(a.leer)}),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
varying vec2 vMm;`).replace(`#include <uv_vertex>`,`#include <uv_vertex>
vMm = vec2(${f(n.x)}, ${f(n.y)}) + uv * vec2(${f(n.b)}, ${f(n.h)});`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>`+m).replace(`#include <map_fragment>`,h)},i.customProgramCacheKey=()=>`schieber-raster`,i.needsUpdate=!0}}};export{d as KAPPE,t as RASTER,c as bildAuf,l as bildBei,u as imSchlitz,g as raster};