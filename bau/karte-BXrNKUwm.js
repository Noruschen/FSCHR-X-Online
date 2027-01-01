import{t as e}from"./seite-KfKUCcqw.js";import{t}from"./bitmap-CQv8rsNA.js";import{n,r}from"./gl-ClaDGdBv.js";var i=e=>document.querySelector(e),a=i(`[data-karte]`),o=i(`[data-kartenlicht]`),s=(e,t=-1,n=1)=>Math.max(t,Math.min(n,e)),c=e=>(e=s(e,0))*e*(3-2*e),l=Math.PI/180,u=`#version 300 es
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`,d=`#version 300 es
precision highp float;
out vec4 aus;
uniform sampler2D schrift, papier, strich;
uniform vec2 ort;            // Mitte der Karte in Gerätepixeln, y nach oben
uniform float mm;            // Gerätepixel je Millimeter
uniform mat3 lage;           // Achsen der Karte im Raum
uniform vec3 licht;          // Ort der Lampe in mm, Mitte der Karte = 0
const float WEIT = 430., HOCH = 8., DICK = .7, TIEF = .34, KACHEL = 25.6;
const vec2 HALB = vec2(42.5, 27.5);
float zufall(vec2 v) { vec3 p = fract(vec3(v.xyx) * vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float kasten(vec2 p) { vec2 d = abs(p) - HALB; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
// Abstand zum Zeichen (innen negativ) und Richtung nach aussen: vier gleiche Teile, jedes in sich gespiegelt, darum reichen sechs Kanten
void kante(vec2 p, vec2 a, vec2 b, inout float best, inout vec2 weg) { vec2 e = b - a, w = p - a - e * clamp(dot(p - a, e) / dot(e, e), 0., 1.); float d = dot(w, w); if (d < best) { best = d; weg = w; } }
float zeichen(vec2 q, out vec2 richtung, out bool quer) {
  q *= 560. / 62.; vec2 a = abs(q); quer = a.x > a.y; vec2 p = quer ? a.yx : a; float best = 1e9; vec2 weg = vec2(0);
  kante(p, vec2(0, 238), vec2(56, 238), best, weg); kante(p, vec2(56, 238), vec2(56, 280), best, weg); kante(p, vec2(56, 280), vec2(140, 280), best, weg);
  kante(p, vec2(140, 280), vec2(194, 226), best, weg); kante(p, vec2(194, 226), vec2(62, 94), best, weg); kante(p, vec2(62, 94), vec2(0, 156), best, weg);
  bool drin = p.y > max(156. - p.x, 32. + p.x) && p.y < (p.x < 56. ? 238. : min(280., 420. - p.x));
  float d = sqrt(best); vec2 n = weg / max(d, 1e-4) * (drin ? -1. : 1.); if (quer) n = n.yx; richtung = n * sign(q + 1e-6); return (drin ? -d : d) * 62. / 560.;
}
// Lichtfläche als Glocke im Raum der Spiegelrichtungen, verbreitert um die Rauheit längs und quer zum Bürstenstrich
float flaeche(vec2 r, vec3 wohin, vec2 b, vec2 rau) { vec2 s = b * b + rau * rau, d = r - wohin.xy; return exp(-.5 * (d.x * d.x / s.x + d.y * d.y / s.y)) * b.x * b.y / sqrt(s.x * s.y); }
void main() {
  vec2 w = (gl_FragCoord.xy - ort) / mm; vec3 kam = vec3(0, 0, WEIT), v = vec3(w, -WEIT), n = lage[2];
  float vn = dot(v, n), t = -WEIT * n.z / vn, t2 = (-DICK - WEIT * n.z) / vn, fuss = t / mm;
  vec3 P = kam + v * t, P2 = kam + v * t2; vec2 q = vec2(dot(P, lage[0]), dot(P, lage[1])), q2 = vec2(dot(P2, lage[0]), dot(P2, lage[1]));
  float rand = kasten(q), rand2 = kasten(q2), deck = clamp(.5 - rand / fuss, 0., 1.), seite = clamp(.5 - rand2 / fuss, 0., 1.) * (1. - deck);
  vec3 c = vec3(0);
  if (deck + seite > 0.) {
    vec2 m = vec2(q.x + HALB.x, HALB.y - q.y);                                   // mm von links oben, wie auf dem Druckbogen
    vec3 zu = licht - P, L = normalize(zu) * lage, V = normalize(kam - P) * lage; float weg = length(zu), hell = 1. / (1. + weg * weg / 5200.); vec2 l2 = normalize(L.xy + 1e-4);
    // ---- Relief: Zeichen aus der Form gerechnet, Schrift aus dem Abstandsbild, Fasern aus der Kachel ----
    vec2 g; bool quer; float d = zeichen(m - vec2(62., 19.5), g, quer); g.y = -g.y;
    vec2 u = (m - vec2(3., 38.5)) / vec2(37., 14.); float s = .3; vec2 gs = vec2(0);
    if (u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1.) { vec2 e = vec2(1.2 / 888., 1.2 / 336.); s = texture(schrift, u).r * .6 - .3; gs = vec2(texture(schrift, u + vec2(e.x, 0)).r - texture(schrift, u - vec2(e.x, 0)).r, texture(schrift, u - vec2(0, e.y)).r - texture(schrift, u + vec2(0, e.y)).r) * 6.; }
    float folie = max(clamp(.5 - d / fuss, 0., 1.), clamp(.5 - s / max(fuss, .03), 0., 1.));
    vec2 kp = m / KACHEL; float e = 1.3 / 512., h0 = texture(papier, kp).r; vec2 faser = vec2(texture(papier, kp + vec2(e, 0)).r - h0, h0 - texture(papier, kp + vec2(0, e)).r);
    float schulter = d > 0. ? TIEF * .5 * exp(-d / .24) : 0.;                     // der Karton senkt sich zur Prägung hin
    vec3 N = normalize(vec3(-faser * 1.9 - g * schulter - gs * .05 * (1. - folie), 1.));
    // ---- Karton: matt, mit einem Hauch Schein im flachen Licht ----
    float streu = max(dot(N, L), 0.), schein = pow(max(dot(N, normalize(L + V)), 0.), 14.);
    vec3 karton = vec3(.0040, .0082, .0072) * (.62 + .9 * h0) * (.30 + 1.5 * streu * hell) + vec3(.0042, .0056, .0050) * schein * hell;
    // ---- Kupferfolie: Bürstenstrich senkrecht in den seitlichen Teilen, waagrecht oben, unten und in der Schrift ----
    bool senk = quer && d < 1.; vec2 ks = (senk ? m.yx : m) / KACHEL; float grob = clamp(fuss * 20. - .4, 0., 1.), s0 = texture(strich, ks, grob).r, zug = texture(strich, ks + vec2(0, 1.6 / 512.), grob).r - s0;   // bei wenig Pixeln gröber lesen, sonst punkten die feinen Striche
    vec3 M = normalize(vec3((senk ? vec2(zug, 0) : vec2(0, -zug)) * .62 - faser * .10, 1.)), R = reflect(-V, M); vec2 rau = senk ? vec2(.27, .055) : vec2(.055, .27);
    float spiegel = .062 + .055 * R.y + .06 * (s0 - .5);
    spiegel += 4.4 * flaeche(R.xy, L, vec2(.125), rau) + .22 * flaeche(R.xy, L, vec2(.42), rau);   // die Lampe selbst und ihr Hof
    spiegel += .40 * flaeche(R.xy, vec3(-.20, .30, .93) * lage, vec2(.07, .40), rau) + .30 * flaeche(R.xy, vec3(.20, .12, .97) * lage, vec2(.42, .05), rau); // zwei Lichtwannen, fest im Raum: Sie wandern nur mit der Neigung
    // Die Prägewand steht steil: Sie leuchtet dort, wo sie zur Lampe schaut, und liegt gegenüber im Schatten
    float breit = .085 + .45 * fuss, wand = exp(-(d + .07) * (d + .07) / (breit * breit)) * min(1., .24 / breit), auge = -dot(g, l2), flach = length(L.xy);
    vec2 weg2; bool egal; float ab = zeichen(m + vec2(l2.x, -l2.y) * min(TIEF * flach / max(L.z, .2), 1.1) - vec2(62., 19.5), weg2, egal), schatten = d < 0. ? smoothstep(-.12, .16, ab) : 0.;
    spiegel *= (1. - .62 * schatten) * (1. - .34 * exp(min(d, 0.) / .22));
    spiegel += wand * hell * smoothstep(.0, .55, flach) * (3.4 * pow(max(auge, 0.), 1.4) - .3 * max(-auge, 0.)) + .06 * wand;
    float ws = clamp(dot(gs, gs) * 1.4, 0., 1.), as = -dot(normalize(gs + 1e-4), l2); spiegel += ws * folie * hell * 1.3 * max(as, 0.);
    float streif = pow(1. - max(V.z, 0.), 3.); vec3 kupfer = mix(vec3(.74, .250, .078), vec3(1., .70, .46), clamp(.10 * spiegel + streif, 0., .45)) * max(spiegel, .02) * 1.18;
    c = mix(karton, kupfer, folie);
    // Oben fängt die Schnittkante einen feinen Strich Licht
    vec2 an = HALB - abs(q); vec2 zur = an.x < an.y ? vec2(sign(q.x), 0) : vec2(0, sign(q.y)); c += vec3(.020, .026, .024) * smoothstep(.16 + fuss, 0., -rand) * max(dot(zur, l2), 0.) * hell * (1. - .5 * folie);
    // Schnittkante: derselbe Karton, durchgefärbt
    vec2 a2 = HALB - abs(q2); vec2 nach = a2.x < a2.y ? vec2(sign(q2.x), 0) : vec2(0, sign(q2.y)); vec3 schnitt = vec3(.0046, .0092, .0082) * (.45 + 4. * max(dot(nach, l2), 0.) * hell);
    c = (c * deck + schnitt * seite) / (deck + seite);
    float licht1 = max(c.r, max(c.g, c.b)), licht2 = 1. - exp(-1.6 * licht1); c = pow(mix(c * licht2 / max(licht1, 1e-5), 1. - exp(-1.6 * c), .5), vec3(1. / 2.2));   // Belichtung: Das Kupfer bleibt auch im Glanz Kupfer
  }
  float voll = deck + seite;
  // ---- Schatten auf dem Schiefer: Wo geht der Weg zur Lampe durch die Karte? Weiter weg heisst weicher ----
  vec3 S = vec3(w * (1. + HOCH / WEIT), -HOCH), zl = licht - S; float ts = -dot(S, n) / dot(zl, n); vec3 Q = S + zl * ts; vec2 qs = vec2(dot(Q, lage[0]), dot(Q, lage[1])); float abst = length(Q - S), saum = 1.2 + abst * .42;
  float kern = ts > 0. ? smoothstep(saum, -saum, kasten(qs)) : 0., nah = smoothstep(9., -7., kasten(vec2(dot(S, lage[0]), dot(S, lage[1])))); float lz = length(zl.xy), kegel = 1. / (1. + lz * lz / 7600.);
  float dunkel = 1. - (1. - .86 * kern) * (1. - .55 * nah) * mix(.42, 1., kegel);
  aus = vec4(c * voll + (zufall(gl_FragCoord.xy) - .5) / 255. * voll, voll + (1. - voll) * dunkel);
}`;async function f(e){let t=o.getContext(`webgl2`,{alpha:!0,depth:!1,antialias:!1,powerPreference:`high-performance`});if(!t||(await r(t,[[u,d]]),t.isContextLost()))return null;let i=n(t,u,d,`karte`),a=Object.fromEntries([`ort`,`mm`,`lage`,`licht`,`schrift`,`papier`,`strich`].map(e=>[e,i.u(e)]));t.useProgram(i.p),t.pixelStorei(t.UNPACK_ALIGNMENT,1);for(let[n,r]of e.entries()){await new Promise(requestAnimationFrame),t.activeTexture(t.TEXTURE0+n),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texImage2D(t.TEXTURE_2D,0,t.R8,t.RED,t.UNSIGNED_BYTE,r),t.generateMipmap(t.TEXTURE_2D),t.uniform1i(a[[`schrift`,`papier`,`strich`][n]],n),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR);let e=n?t.REPEAT:t.CLAMP_TO_EDGE;t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,e),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,e),r.close?.()}return await new Promise(requestAnimationFrame),t.viewport(0,0,1,1),t.drawArrays(t.TRIANGLES,0,3),e=>{if(t.isContextLost())return!1;let n=Math.min(devicePixelRatio||1,2,Math.sqrt(44e5/(_.w*_.h))),r=Math.round(_.w*n),i=Math.round(_.h*n);return(o.width!==r||o.height!==i)&&(o.width=r,o.height=i),t.viewport(0,0,r,i),t.uniform2f(a.ort,_.x*n,i-_.y*n),t.uniform1f(a.mm,_.mm*n),t.uniformMatrix3fv(a.lage,!1,e.lage),t.uniform3f(a.licht,...e.licht),t.drawArrays(t.TRIANGLES,0,3),!0}}var p=-7*l,m=-9*l,h=8*l,g=430,_=null,v=null,y=0,b=0,x=!1,S=!1,C=!1,w={x:0,y:0},T={x:-.9,y:.4,vx:0,vy:0},E={x:-1,y:.5};function D(){let e=a.clientWidth,t=a.clientHeight,n=e/t<1.05;_={w:e,h:t,mm:Math.min(e*(n?.94:.76)/91,t*(n?.62:.78)/65),x:e/2,y:t*(n?.455:.475),oben:a.getBoundingClientRect().top+scrollY,fenster:innerHeight},O()}function O(){!y&&x&&v&&_&&!document.hidden&&(y=requestAnimationFrame(k))}function k(e){if(y=0,!v)return;let t=Math.min(.05,b?(e-b)/1e3:.016);if(b=e,!S&&!C){let e=c((s((scrollY+_.fenster-_.oben)/(_.h+_.fenster),0)-.2)/.6);w.x=-1.05+2.1*e,w.y=.62-.95*e}for(let e=Math.ceil(t/.008),n=0,r=t/e;n<e;n++)for(let[e,t]of[[`x`,`vx`],[`y`,`vy`]])T[t]+=((s(w[e])-T[e])*90-T[t]*13.5)*r,T[e]+=T[t]*r;let n=1-Math.exp(-t*(S?14:7));E.x+=(w.x-E.x)*n,E.y+=(w.y-E.y)*n;let r=Math.abs(w.x-E.x)+Math.abs(w.y-E.y)<.001&&Math.abs(s(w.x)-T.x)+Math.abs(s(w.y)-T.y)+Math.abs(T.vx)+Math.abs(T.vy)<.002,i=function(e,t){let n=m-t*h,r=e*h,i=Math.cos(n),a=Math.sin(n),o=Math.cos(r),s=Math.sin(r),c=Math.cos(p),l=Math.sin(p),u=([e,t,n])=>{let r=e*o+n*s,c=-e*s+n*o;return[r,t*i-c*a,t*a+c*i]};return[...u([c,l,0]),...u([-l,c,0]),...u([0,0,1])]}(T.x,T.y);v({lage:i,licht:function(e,t,n){let[r,i,a]=e.slice(6),o=[t,n,-(r*t+i*n)/a],s=[-o[0],-o[1],g-o[2]],c=Math.hypot(...s),l=s.map(e=>e/c),u=2*(r*l[0]+i*l[1]+a*l[2]),d=[u*r-l[0],u*i-l[1],u*a-l[2]],f=60/d[2];return o.map((e,t)=>e+d[t]*f)}(i,E.x*46,E.y*34)})&&!a.dataset.da&&(a.dataset.da=`1`),r?b=0:O()}var A=()=>{a.setAttribute(`aria-valuenow`,Math.round((s(w.x)+1)*50)),a.setAttribute(`aria-valuetext`,`Licht ${w.x<-.33?`links`:w.x>.33?`rechts`:`in der Mitte`}${w.y>.33?` oben`:w.y<-.33?` unten`:``}`)};function j(e){if(!e.isPrimary||e.pointerType!==`mouse`&&!a.hasPointerCapture(e.pointerId))return;let t=a.getBoundingClientRect();S=!0,C=!1,w.x=s((e.clientX-t.left-_.x)/_.mm/46,-1.25,1.25),w.y=s(-(e.clientY-t.top-_.y)/_.mm/34,-1.2,1.2),A(),O()}var M=()=>{S=!1,O()};async function N(){let e=async()=>!!(v=await f(await Promise.all([`schrift`,`papier`,`strich`].map(e=>t(`/projekte/zeichen/${e}.webp`))))),n=!1,r=0,i=()=>{n=!0,delete a.dataset.da,a.dataset.foto=`1`;for(let e of[`tabindex`,`role`,`aria-label`,`aria-valuemin`,`aria-valuemax`,`aria-valuenow`,`aria-valuetext`])a.removeAttribute(e);for(let e of document.querySelectorAll(`source[data-leer]`))e.remove()};if(!await e().catch(()=>!1))return i();a.dataset.an=`1`,function(){a.tabIndex=0;for(let[e,t]of[[`role`,`slider`],[`aria-label`,`Visitenkarte neigen und Licht bewegen, mit den Pfeiltasten`],[`aria-valuemin`,0],[`aria-valuemax`,100]])a.setAttribute(e,t);A(),a.addEventListener(`pointerdown`,e=>{e.pointerType!==`mouse`&&(a.setPointerCapture(e.pointerId),j(e))}),a.addEventListener(`pointermove`,j);for(let e of[`pointerup`,`pointercancel`,`pointerleave`])a.addEventListener(e,M);a.addEventListener(`keydown`,e=>{let t={ArrowLeft:[-.14,0],ArrowRight:[.14,0],ArrowUp:[0,.2],ArrowDown:[0,-.2],Home:[-2,0],End:[2,0]}[e.key];!t||e.altKey||e.ctrlKey||e.metaKey||(e.preventDefault(),C=!0,w.x=s(w.x+t[0]),w.y=s(w.y+t[1]),A(),O())}),a.addEventListener(`blur`,()=>{C=!1,O()}),addEventListener(`scroll`,()=>{S||(C=!1,O())},{passive:!0}),document.addEventListener(`visibilitychange`,()=>{b=0,O()})}(),D(),new ResizeObserver(D).observe(a),o.addEventListener(`webglcontextlost`,e=>{e.preventDefault(),v=null,r=setTimeout(i,1200)}),o.addEventListener(`webglcontextrestored`,()=>{clearTimeout(r),n||e().then(D)})}if(a&&!e.matches&&matchMedia(`(scripting: enabled)`).matches){let e=!1,t=()=>{e||(e=!0,N())};navigator.connection?.saveData||(window.requestIdleCallback||(e=>setTimeout(e,200)))(t,{timeout:2e3}),new IntersectionObserver(e=>{(x=e.at(-1).isIntersecting)&&(t(),b=0,_&&D(),O())},{rootMargin:`45% 0px`}).observe(a)}