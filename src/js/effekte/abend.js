// Abend beim Scrollen: Ein einziges Foto wird vom späten Nachmittag bis kurz vor Mitternacht belichtet.
//   const a = await abend(el, { strecke, seite: document.documentElement }); a.stelle(.4); a.geh(wann('22:30')); a.uhr; a.ende()
// Das Foto liefert nur Farbe und Feinheiten. Licht kommt aus Karten, die aus deckungsgleichen Aufnahmen gerechnet sind: Himmelslicht in vier Ständen, Sonne, Alpenglühen, elf Lampen einzeln.
// Alles mischt in linearem Licht. Jeder Bildpunkt hat eine eigene Schattenzeit, dazu Tiefe und Oberflächenrichtung. Daraus fallen Schattengrenze, Scheinwerfer und Verdeckung.
import { buehne, programm, uebersetze, ziel, ladeBild, ruhe } from './buehne.js'

const klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), misch = (a, b, t) => a + (b - a) * t, weich = (a, b, x) => { x = klemm((x - a) / (b - a)); return x * x * (3 - 2 * x) }, GRAD = Math.PI / 180
// Glatte Kurve durch Stützwerte ohne Überschwingen (monotone kubische Verbindung), Werte als Zahl oder Liste
function kurve(K) {
  const n = K.length, X = K.map(k => k[0]), Y = K.map(k => [].concat(k[1])), eins = !Array.isArray(K[0][1]), M = Y.map(y => y.map(() => 0))
  for (let c = 0; c < Y[0].length; c++) for (let i = 1; i < n - 1; i++) { const h0 = X[i] - X[i - 1], h1 = X[i + 1] - X[i], a = (Y[i][c] - Y[i - 1][c]) / h0, b = (Y[i + 1][c] - Y[i][c]) / h1; M[i][c] = a * b <= 0 ? 0 : 3 * (h0 + h1) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b) }
  return x => { let i = 0; while (i < n - 2 && x > X[i + 1]) i++; const h = X[i + 1] - X[i], t = klemm((x - X[i]) / h), u = 1 - t, r = Y[i].map((y, c) => y * u * u * (1 + 2 * t) + M[i][c] * h * t * u * u + Y[i + 1][c] * t * t * (3 - 2 * t) - M[i + 1][c] * h * t * t * u); return eins ? r[0] : r }
}

// ---------- Ablauf ----------
// Alles hängt an p (0 bis 1). Die Uhr läuft mit, aber nicht gleichmässig: Wo viel geschieht, vergeht die Zeit langsamer.
const UHR = [[0, 1012], [.1, 1021], [.17, 1028], [.3, 1072], [.36, 1089], [.458, 1114], [.56, 1138], [.605, 1215], [.645, 1344], [.7, 1347], [.752, 1350], [.792, 1361], [.86, 1363], [.91, 1367], [.955, 1393], [1, 1427]], minuten = kurve(UHR)
export const uhrzeit = p => { const m = Math.floor(minuten(klemm(p)) + .001); return `${m / 60 | 0}:${String(m % 60).padStart(2, '0')}` }
// Umkehrung: Wo auf der Strecke ist es so spät? wann('18:34') gibt p zurück
export const wann = zeit => { const [h, m] = zeit.split(':').map(Number), z = h * 60 + m; let a = 0, b = 1; for (let i = 0; i < 24; i++) { const c = (a + b) / 2; minuten(c) < z ? a = c : b = c } return (a + b) / 2 }

const KIPP = .458                                                                                // hier geht die Laterne an, die Kamera blendet ab, die Schrift wird hell
const HIMMEL = kurve([[0, -1], [.06, -.72], [.13, -.12], [.2, .12], [.3, .62], [.39, 1.02], [.446, 1.26], [.476, 1.8], [.55, 2.08], [.63, 2.62], [.72, 3], [1, 3]])   // -1 Sonne, 0 Sonne weg, 1 Dämmerung, 2 blaue Stunde, 3 Nacht
const HELL = kurve([[0, 1], [.2, 1.04], [.34, 1.18], [.46, 1.75], [.6, 1.8], [1, 1.8]]), DUNKEL = kurve([[0, .9], [.4, 1], [.47, 1.14], [.52, 1.18], [.6, 1.18], [.72, 1.15], [1, 1.14]])   // Belichtung vor und nach dem Kippen
const SONNE = kurve([[0, [1, 1, 1]], [.07, [1, .86, .7]], [.12, [1, .68, .42]], [.2, [.95, .5, .32]], [.36, [.8, .34, .26]]]), GLUT = kurve([[0, .1], [.08, .35], [.18, 1.1], [.27, 1.55], [.34, 1.5], [.42, 0]]), NACHGLUT = kurve([[.28, 0], [.38, .16], [.46, .05], [.52, 0]])
const WOLKE = kurve([[0, [.95, .93, .9]], [.1, [1.05, .9, .72]], [.18, [1.15, .74, .5]], [.27, [.98, .46, .36]], [.36, [.52, .22, .26]], [.46, [.12, .085, .13]], [.6, [.022, .025, .047]], [1, [.0055, .0073, .0145]]]), DICHTE = kurve([[0, .3], [.15, .5], [.3, .72], [.45, .6], [.6, .45], [1, .32]])
// Lampen in der Reihenfolge der Karten: an und aus auf der Strecke
const LAMPEN = [[KIPP, .962], [.515, .952], [.485, .944], [.502, .932], [.532, .918], [.556, .906], [.62, .735], [.6, .87], [.934, 2], [.648, .765], [.69, .82]]
// Gäste je Fenster von links: kommen und gehen. Am Platz «du» sitzt, wer bleibt. Oben geht das Licht an, kurz nachdem unten der Platz leer ist.
const GAESTE = [[.572, .762], [.56, .772], [.548, .782], [.548, .782]], DU = [.497, .917]
const BUS = [.64, .752, .792, .905]                                                              // Der letzte Bus: über die Kuppe, vor der Tür halten (22:30 bis 22:41), zurück ins Tal

// ---------- Shader ----------
const VS = `#version 300 es
out vec2 uv; void main() { vec2 p = vec2(gl_VertexID << 1 & 2, gl_VertexID & 2); uv = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }`
const KOPF = `#version 300 es
precision highp float; precision highp int; in vec2 uv; out vec4 o;
const float EPS = .004; float hell(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }
float ab(float a, float b, float x) { return 1. - smoothstep(a, b, x); }
float wurf(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
`
// Kamera: Horizont, Brennweite in Bildbreiten, Höhe über Boden, Seitenverhältnis. Boden und Hauswand werden gerechnet statt gelesen, sonst zeichnen sich die Stufen der Karte ab.
const RAUM = `
uniform sampler2D tKarte; uniform vec4 uKam, uWand; uniform float uNah;
vec3 strahl(vec2 q) { return vec3((q.x - .5) / uKam.y, -(q.y - uKam.x) * uKam.w / uKam.y, 1.); }
float ferne(float k, vec3 d) { float i = k * k * uNah, b = -d.y / uKam.z, w = (uWand.x * d.x + uWand.y) / uWand.z; return abs(i / max(b, 1e-5) - 1.) < .05 ? b : abs(i / max(w, 1e-5) - 1.) < .05 ? w : i; }`
// Der Himmel ist kein Bild: je Stand ein glattes Polynom im Logarithmus. Er bleibt ohne Stufen und mischt wie Licht, das ausgeht.
const LUFT = `uniform vec3 uH[21];
vec3 himmel(vec2 u) { float a[6], b[6]; vec3 h = vec3(0.); int n = 0; a[0] = b[0] = 1.; a[1] = u.x * 2. - 1.; b[1] = u.y * 2. - 1.; for (int i = 2; i < 6; i++) { a[i] = 2. * a[1] * a[i - 1] - a[i - 2]; b[i] = 2. * b[1] * b[i - 1] - b[i - 2]; }
  for (int i = 0; i < 6; i++) for (int j = 0; j < 6 - i; j++) h += a[i] * b[j] * uH[n++]; return max(exp(h) - .0004, 0.); }
`

// ---------- Einmal beim Laden
// Graue Kacheln zu einer Textur: Tiefe, Linde, Fläche x, Fläche z. Die Schattenzeit bekommt eine eigene.
const FS_KARTE = KOPF + `uniform sampler2D t; uniform float uArt;
float k(float n) { vec2 q = clamp(uv, .001, .999); return texture(t, (vec2(mod(n, 3.), floor(n / 3.)) + q) / vec2(3., 2.)).g; }
void main() { o = uArt > .5 ? vec4(k(0.)) : vec4(k(1.), k(2.), k(3.), k(4.)); }`
// Land: das Foto ohne den Himmel, der hinter Zweigen und Kanten durchscheint. Alpha ist der Anteil Himmel.
const FS_LAND = KOPF + LUFT + `uniform sampler2D tFoto, tMaske; uniform float uHoch;
void main() { float al = texture(tMaske, uv).g; o = vec4(max(texture(tFoto, uv).rgb - al * himmel(vec2(uv.x, uv.y / uHoch)), 0.) * ab(.95, 1., al), al); }`

// ---------- Wenn sich die Stunde ändert
// Licht auf dem Land als Verhältnis zum Foto: Himmelslicht zweier Stände im Logarithmus gemischt, Sonne und Glühen je Bildpunkt mit eigener Schattenzeit
const FS_LICHT = KOPF + `uniform sampler2D tKacheln, tZeit; uniform vec4 uStufe; uniform vec3 uSonnenlicht, uGlut, uTon; uniform vec2 uSchatten, uRand;
const vec2 LG[5] = vec2[5](vec2(-1.6, 1.8), vec2(0.), vec2(-2.4, 3.2), vec2(-6., 6.6), vec2(-9., 9.));
vec3 kachel(int n) { return texture(tKacheln, (vec2(n % 3, n / 3) + clamp(uv, uRand, 1. - uRand)) / vec2(3., 2.)).rgb; }
vec3 stand(int n) { return LG[n].x + LG[n].y * kachel(n); }
void main() { vec3 E = exp2(mix(stand(int(uStufe.x)), stand(int(uStufe.y)), uStufe.z));
  if (uSchatten.x < .5) { float T = texture(tZeit, uv).r * .37 + .03, s = ab(T - uSchatten.y, T + uSchatten.y, uSchatten.x); vec3 so = kachel(1); E += so * so * 6.5 * s * uSonnenlicht + (1. - exp2(stand(0))) * (s * uGlut.x + uGlut.y) * mix(vec3(1.), vec3(1.05, .82, .8), uGlut.z); }
  o = vec4(E * uTon, 1.); }`
// Verlaufsfilter wie vor einer Kamera: Hinter der Schrift bleibt der Himmel am Tag hell genug und nachts dunkel genug, erst am Horizont darf er glühen
const FS_HIMMEL = KOPF + LUFT + `uniform vec3 uTon; uniform vec4 uFilter;
void main() { vec3 h = himmel(uv) * uTon; float l = hell(h) + 1e-6, z = pow(pow(l, 5.) + pow(uFilter.x, 5.), .2), c = uFilter.y * (1. + 1.3 * smoothstep(uFilter.z, uFilter.w, uv.y)), k = pow(pow(z, -4.) + pow(c, -4.), -.25);
  h += (z - l) * vec3(.92, .98, 1.42); o = vec4(mix(h * k / z, vec3(.6, 1., 2.15) * k, .8 * (1. - k / z)), 1.); }   // aufgehellt wird mit Dunst, und abgedunkeltes Orange würde braun, darum kippt es ins Blaue`
// Lampen: Das Licht aller Lampen liegt in einem Bild, elf Anteile sagen, wie viel davon jede einzelne macht
const FS_LAMPE = KOPF + `uniform sampler2D tLampenbild, tKacheln; uniform sampler2D tGaeste; uniform float uAn[11]; uniform vec4 uTeil, uGastort, uGast, uGang, uKam; uniform vec3 uTrenn; uniform vec2 uAnteil;
void main() { vec2 q = uTeil.xy + uv * (uTeil.zw - uTeil.xy), c = clamp(q, .012, .988); float s = 0., g = 1e-4;
  for (int i = 0; i < 11; i++) { float a = texture(tKacheln, (vec2(2., 1.) + (vec2(i % 4, i / 4) + c) * uAnteil) / vec2(3., 2.)).g; a *= a; s += a * uAn[i]; g += a; }
  vec3 l = texture(tLampenbild, uv).rgb; vec2 k = (q - uGastort.xy) / (uGastort.zw - uGastort.xy);   // vier Kacheln: Stube mit Gästen, ihre Maske, das Glas ohne Sprossen, die Bedienung
  if (min(k.x, k.y) > 0. && max(k.x, k.y) < 1.) { k.x = clamp(k.x, .004, .996) / 4.; float da = texture(tGaeste, k + vec2(.25, 0.)).r * (q.x < uTrenn.x ? uGast.x : q.x < uTrenn.y ? uGast.y : q.x < uTrenn.z ? uGast.z : uGast.w); l = mix(l, texture(tGaeste, k).rgb, da);
    if (uGang.w != 0.) { vec2 w = vec2((q.x - uGang.x) * uGang.y / uKam.y, uKam.z - (q.y - uKam.x) * uGang.y * uKam.w / uKam.y - uGang.z), t = vec2(w.x / 1.1 + .5, 1. - w.y / 1.85);   // in Metern über dem Boden: vorn, wenn sie kommt, hinten, wenn sie geht
      if (min(t.x, t.y) > .02 && max(t.x, t.y) < .98) { t.x = (12. + t.x + (uGang.w > 0. ? 0. : 2.)) / 16.; l = mix(l, texture(tGaeste, t).rgb, texture(tGaeste, t + vec2(1. / 16., 0.)).r * texture(tGaeste, k + vec2(.5, 0.)).r * (1. - da) * smoothstep(.5, .62, w.y)); } } }
  o = vec4(l * s / g, 1.); }`

// ---------- Solange der Bus da ist
// Sein Licht auf der Umgebung, in halber Auflösung: rgb Beleuchtung, a Licht in der kalten Luft
const FS_SCHEIN = KOPF + RAUM + `
uniform vec4 uBild, uRing; uniform mat3 uBusM; uniform vec3 uBusP, uBusG, uScheinL, uScheinR, uLinde, uStark; uniform float uKuppe;
float quer(vec2 a, vec2 b) { return a.x * b.y - a.y * b.x; }
float stamm(vec3 P, vec3 L) { vec2 r = P.xz - L.xz, c = uLinde.xy - L.xz; float t = dot(c, r) / dot(r, r); if (t <= 0. || t > .975) return 1.; float w = .06 + .35 * (1. - t); return smoothstep(uLinde.z - w, uLinde.z + w, abs(quer(c, r)) / length(r)); }
// Insel und Schneewall sind niedrig: Das Licht streift darüber, dahinter bleibt der Boden dunkel. Zur Strasse hin ist der Wall offen.
float wall(vec3 P, vec3 L) {
  vec2 m = L.xz - uRing.xy, r = P.xz - L.xz; float a = dot(r, r), b = dot(m, r), s = 1., c = dot(m, m) - uRing.z * uRing.z, D = b * b - a * c;
  if (D > 0.) { float t = (sqrt(D) - b) / a; if (t > 0. && t < .985) s *= mix(1., smoothstep(.3, .56, mix(L.y, P.y, t)), smoothstep(.2, 3.2, 2. * sqrt(D / a))); }
  c = dot(m, m) - uRing.w * uRing.w; D = b * b - a * c; if (D > 0. && c < 0.) { float t = (sqrt(D) - b) / a; if (t < .985) s *= mix(smoothstep(.2, .6, mix(L.y, P.y, t)), 1., smoothstep(.72, .9, dot(normalize(m + r * t), vec2(-.74, .67)))); } return s; }
vec3 lampe(vec3 P, vec3 n, vec3 L, float baum) {
  vec3 l = L - P; float d2 = dot(l, l); l /= sqrt(d2); vec3 b = -uBusM * l; if (b.x < .03) return vec3(0.);                       // b: vor, hoch, rechts
  float h = atan(b.z, b.x) * 57.3, t = atan(b.y, length(b.xz)) * 57.3, g = -.5 + 1.1 * smoothstep(.5, 4., h), kante = ab(g - .75, g + .45, t);   // Hell-Dunkel-Grenze, rechts angehoben
  float I = kante * (exp(-h * h / 150. - (t + 1.7) * (t + 1.7) / 5.) + .4 * exp(-h * h / 900. - (t + 3.6) * (t + 3.6) / 46.)) + .011 * exp(-h * h / 1700. - t * t / 420.);
  float lam = max(dot(n, l) + .035, 0.) * .96; lam = mix(lam, .3 + .55 * lam, baum);                                                // Schnee streut in sich, streifendes Licht bleibt weicher
  float k = L.z > uKuppe && P.z < uKuppe ? smoothstep(-.1, .5, mix(L.y, P.y, (L.z - uKuppe) / max(L.z - P.z, .1))) : 1.;
  return vec3(I * lam / (d2 + .5) * ab(1600., 5200., d2) * k * stamm(P, L) * wall(P, L)); }
float faecher(vec3 P, vec3 L) { vec3 b = uBusM * (P - L); if (b.x < 0.) return 0.; float h = atan(b.z, b.x) * 57.3; return exp(-h * h / 190.) * smoothstep(0., 1.5, b.x) / (1. + b.x * .3 + b.x * b.x * .03) * stamm(P, L); }
void main() {
  vec2 q = uBild.xy + vec2(uv.x, 1. - uv.y) * uBild.zw; vec3 d = strahl(q); vec4 k = texture(tKarte, q); float Z = 1. / max(ferne(k.r, d), 2.5e-4); vec3 A = vec3(0., uKam.z, 0.), P = A + d * Z, n = vec3(k.b * 2. - 1., 0., k.a * 2. - 1.); n.y = sqrt(max(1. - dot(n, n), .02)); n.xz *= mix(1., .55, smoothstep(.6, .95, n.y)); n = normalize(n);
  vec3 E = (lampe(P, n, uScheinL, k.g) + lampe(P, n, uScheinR, k.g)) * uStark.x * vec3(1., .93, .82); E = E / (1. + hell(E) * .34);
  // Fensterband: warmes Licht links und rechts neben dem Bus
  vec3 p = uBusM * (P - uBusP); float a = abs(p.z) - uBusG.z, y = 1.9 - p.y, r2 = a * a + y * y; if (a > 0.) E += vec3(1., .74, .44) * uStark.y * ab(uBusG.x - .7, uBusG.x + 1.1, abs(p.x)) * a * max(y, .15) / (r2 * r2 + .35) * (.86 + .14 * cos(p.x * 4.2));
  // Rücklichter
  float hin = -p.x - uBusG.x; if (hin > -.1) { float w = abs(p.z) - .4, r = hin * hin + w * w * .55 + .9; E += vec3(1., .055, .03) * uStark.z * smoothstep(-.1, .8, hin) * ab(uKuppe - 1., uKuppe + 1.5, P.z) / (r * (1. + r * .035)); }
  // Kalte Luft: Der Fächer liegt knapp über dem Boden, der Blick kreuzt ihn einmal
  float V = 0.; if (d.y < -.01) { float s = (uKam.z - .5) / -d.y; if (s < Z + .8) { vec3 S = A + d * s; V = (faecher(S, uScheinL) + faecher(S, uScheinR)) * .5 * ab(uKuppe - 3., uKuppe + .5, S.z); } }
  o = vec4(E, V); }`

// ---------- Jedes Bild
const FS_BILD = KOPF + RAUM + `
uniform sampler2D tLand, tLicht, tHimmel, tLampe, tBus, tSchein, tWolken;
uniform vec4 uBild, uTeil, uSonne, uWind, uMond; uniform vec3 uSonnenlicht, uWolke, uRauch; uniform vec2 uKrone, uGrund; uniform float uHoch, uSaat, uDichte, uStreu;
uniform mat3 uBusM; uniform vec3 uBusP, uBusG; uniform vec4 uBusR, uBusL, uVor, uGlanz[4]; uniform vec3 uGlanzF[4]; uniform vec2 uHang[9]; uniform float uBusAn, uLindeZ, uRad;
const vec4 RECHTS = vec4(0., 0., 1., .310417), LINKS = vec4(0., .335417, 1., .645833), VORN = vec4(0., .670833, .318359, .98125), HINTEN = vec4(.34375, .670833, .611328, .98125);
// Ableitungen selbst gerechnet: In Verzweigungen kennt die Grafikkarte sie nicht und zeichnet sonst Haarlinien an jede Kante
vec4 blatt(vec4 r, vec2 p, vec2 gx, vec2 gy) { vec2 s = r.zw - r.xy; return textureGrad(tBus, r.xy + clamp(p, 0., 1.) * s, gx * s, gy * s); }
vec3 leuchte(vec4 c) { return c.rgb * mix(uBusL.x, uBusL.y, smoothstep(.02, .11, hell(c.rgb))); }
// Der Bus: Quader aus vier Fotos, je Bildpunkt mit dem Sehstrahl geschnitten
vec4 bus(vec3 d, vec3 dx, vec3 dy, out float t) {
  vec3 A = uBusM * (vec3(0., uKam.z, 0.) - uBusP), r = uBusM * d, rx = r + uBusM * dx, ry = r + uBusM * dy; vec4 c = vec4(0.), a = vec4(0.), b = vec4(0.); float L = uBusG.x * 2., H = uBusG.y, B = uBusG.z, ta = 1e5, tb = 1e5; t = 1e5;
  float s = A.z > 0. ? 1. : -1., e = A.x > 0. ? 1. : -1.; vec2 ms = vec2(1. / (L * 1.04205), -1. / (H * 1.0863));
  if (r.z * s < 0.) { float q = (s * B - A.z) / r.z; vec3 p = A + r * q; vec2 w = vec2(p.x, p.y) * ms + vec2(.50475 / 1.04205, 1. - .0065 / 1.0863), gx = (A.xy + rx.xy * (s * B - A.z) / rx.z - p.xy) * ms, gy = (A.xy + ry.xy * (s * B - A.z) / ry.z - p.xy) * ms;
    for (int i = 0; i < 2; i++) { vec2 m = vec2(i == 0 ? -.2306 : .282, .1458) * vec2(L, H), v = p.xy - m; if (length(v) < .149 * H) { float cs = cos(uRad), sn = sin(uRad); w = (mat2(cs, sn, -sn, cs) * v + m) * ms + vec2(.50475 / 1.04205, 1. - .0065 / 1.0863); } }
    if (p.y < H * 1.004 && w.x > 0. && w.x < 1. && w.y < 1. && q > 0.) { ta = q; a = blatt(s > 0. ? RECHTS : LINKS, w, gx, gy); a.rgb = leuchte(a); } }
  if (r.x * e < 0.) { float x = e * uBusG.x - A.x, q = x / r.x; vec3 p = A + r * q; vec2 mv = e > 0. ? vec2(-1. / (B * 2.4392), -1. / (H * 1.0537)) : vec2(1. / (B * 2.0816), -1. / (H * 1.0195)), w = p.zy * mv + vec2(.5, 1. - (e > 0. ? .0077 / 1.0537 : .0073 / 1.0195)), gx = (A.zy + rx.zy * x / rx.x - p.zy) * mv, gy = (A.zy + ry.zy * x / ry.x - p.zy) * mv;
    if (w.x > 0. && w.x < 1. && w.y > 0. && w.y < 1. && q > 0.) { tb = q; b = blatt(e > 0. ? VORN : HINTEN, w, gx, gy); b.rgb = leuchte(b) * (e < 0. ? 1. + uBusL.w * step(.36, w.y) * step(b.g * 2., b.r) : 1.); } }
  if (tb < ta) { c = a; a = b; b = c; float q = ta; ta = tb; tb = q; } a.rgb *= a.a; b.rgb *= b.a; c = a + b * (1. - a.a); t = min(ta, tb);
  // Klimaanlage auf der Mittelachse: nur eine Scheibe, von der Schmalseite her verschwindet sie. Dann das Dach: dunkel, der Schnee liegt in der Mitte, an den Enden läuft es in die runden Ecken der Stirnseiten aus
  float q = -A.z / r.z; vec3 p = A + r * q; vec2 v = p.xy * ms + vec2(.50475 / 1.04205, 1. - .0065 / 1.0863); if (q > 0. && p.y > H && v.y > 0. && v.x > .5 && v.x < .716 && c.a < .99) { vec4 k = blatt(RECHTS, v, (A.xy - rx.xy * A.z / rx.z - p.xy) * ms, (A.xy - ry.xy * A.z / ry.z - p.xy) * ms); k.a *= smoothstep(.3, .6, abs(r.z) / length(r.xz)); k.rgb = leuchte(k) * k.a; c += k * (1. - c.a); if (k.a > .5) t = min(t, q); }
  q = (H - A.y) / r.y; p = A + r * q; if (abs(p.x) < uBusG.x && abs(p.z) < B && c.a < .99) { vec3 px = abs(A + rx * ((H - A.y) / rx.y) - p) + abs(A + ry * ((H - A.y) / ry.y) - p); float n = smoothstep(.1, .95, ab(B * .2, B * .96, abs(p.z)) * (.5 + .9 * textureLod(tWolken, p.xz * vec2(.13, .31), max(1., log2(max(px.x * 133., px.z * 180.)))).r)), k = clamp((B * .975 - .1 * smoothstep(uBusG.x - 1.1, uBusG.x, abs(p.x)) - abs(p.z)) / px.z, 0., 1.) * clamp((uBusG.x * .985 - abs(p.x)) / px.x, 0., 1.);
    c += vec4(mix(vec3(.16, .22, .36), vec3(.95, 1.4, 2.6), n * .8) * uBusL.z, 1.) * k * (1. - c.a); if (k > .5) t = min(t, q); }
  // Dunkler Kern, etwas kleiner als der Bus: Zwischen den runden Ecken der Fotos sähe man sonst quer hindurch auf den Schnee
  vec3 o = vec3(uBusG.x - .2, H - .07, B - .05), g = (vec3(-o.x, .45, -o.z) - A) / r, h = (o - A) / r, j = min(g, h); h = max(g, h); q = max(max(j.x, j.y), j.z); if (q > 0. && q < min(min(h.x, h.y), h.z) && c.a < .99) { if (c.a < .5) t = min(t, q); c += vec4(vec3(.16, .22, .36) * uBusL.z, 1.) * (1. - c.a); }
  return c; }
// Oberkante des Schneehangs, hinter dem die Strasse ins Tal fällt. Darüber ist der Bus frei zu sehen, die Karte kennt dort nur Waagrechte
float frei(vec2 q) { float y = uHang[0].y; for (int i = 0; i < 8; i++) y = mix(y, uHang[i + 1].y, clamp((q.x - uHang[i].x) / (uHang[i + 1].x - uHang[i].x), 0., 1.)); return ab(-.0006, .0006, q.y - y); }
float rausch(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(wurf(i), wurf(i + vec2(1., 0.)), f.x), mix(wurf(i + vec2(0., 1.)), wurf(i + 1.), f.x), f.y); }
void main() {
  vec2 q = uBild.xy + vec2(uv.x, 1. - uv.y) * uBild.zw, w = q; vec3 d = strahl(q), dx = dFdx(d), dy = dFdy(d);
  // Laub und Zweige: Die Krone schwankt um Bruchteile eines Bildpunkts, aussen mehr als am Stamm
  vec2 k = (q - uWind.xy) / uKrone; float r2 = dot(k, k); if (r2 < 1.) { float g = (1. - r2) * smoothstep(.0, .5, r2 + .12), z = uWind.w; w += g * uWind.z * vec2(sin(z * .9 + q.y * 31.) + .6 * sin(z * 1.7 + q.x * 53. + q.y * 17.), .5 * sin(z * 1.2 + q.x * 41.)) * vec2(1., 1. / uKam.w); }
  vec4 land = texture(tLand, w); float al = land.a; vec3 B = land.rgb + EPS * (1. - al), farbe = max(B * texture(tLicht, w).rgb - uGrund.x * (1. - al), 0.); farbe = mix(farbe, hell(farbe) * vec3(.42, .92, 2.), uGrund.y);   // Im Dunkeln verliert das Auge die Farben und sieht blauer
  if (al > .003) { // Himmel mit Wolken und Mond
    vec3 h = texture(tHimmel, vec2(q.x, q.y / uHoch)).rgb; float g = max(uKam.x - q.y, .02) * uKam.w; vec2 c = vec2((q.x - .5) * .55 / (g * 2.1 + .42) + .5 + uWind.w * .00035, .97 - .55 * g / (g + .16) * 1.25); float dW = textureLod(tWolken, c, 0.).r * smoothstep(.0, .12, uKam.x - q.y) * uDichte;
    h = mix(h, h * .8 + uWolke * (.22 + .9 * exp(-length((q - uSonne.xy) * vec2(1., uKam.w)) * 2.6)), dW);
    if (uMond.w > 0.) { vec2 m = (q - uMond.xy) * vec2(1., -uKam.w) / uMond.z; float r = length(m); if (r < 32.) { float l = dot(vec3(m, sqrt(max(1. - r * r, 0.))), vec3(.79, -.56, -.25)), f = 1. - .3 * exp(-dot(m - vec2(.3, .25), m - vec2(.3, .25)) * 7.) - .22 * exp(-dot(m - vec2(.45, -.2), m - vec2(.45, -.2)) * 16.); h += uMond.w * (vec3(1.2, 1.12, .96) * smoothstep(-.04, .32, l) * f * ab(.86, 1.12, r) + vec3(.1, .095, .085) * (.26 * exp(-max(r - 1., 0.) * .8) + .09 * exp(-r * .14))); } }
    farbe += al * h; }
  if (uSonne.z > 0.) { float r = length((q - uSonne.xy) * vec2(1., uKam.w)) / uStreu; farbe += uSonnenlicht * uSonne.z * uSonne.w * (vec3(1.6, 1.12, .58) * exp(-r / vec3(.0255, .0262, .0275)) + al * 6. * exp(-r * r / 5.3e-5)); }
  // Rauch aus dem Kamin: steigt, wird breiter und treibt mit den Wolken davon
  vec2 r = (q - uRauch.xy) * vec2(1., -uKam.w) / uRauch.z; if (r.y > 0. && r.y < 1. && r.x > -1.1 && r.x < .2) { float t = uWind.w, b = .02 + .19 * r.y, x = (r.x + (.2 * r.y + .6 * r.y * r.y) * (1. + .2 * sin(t * .11)) - .22 * r.y * (rausch(vec2(t * .21, r.y * 2.5 - t * .3)) - .5)) / b; vec2 v = vec2(x * 1.2 + 9., log(b) * 6. - t * .8);
    float n = .55 * rausch(v) + .3 * rausch(v * 2.1 + 3.) + .15 * rausch(v * 4.4 + 7.), g = exp(-x * x * 1.5) * smoothstep(.0, .03, r.y) * pow(1. - r.y, 1.5) * smoothstep(.22, .75, n) * .62; farbe = mix(farbe, textureLod(tHimmel, vec2(.3, .45), 0.).rgb * .92 + uSonnenlicht * uSonne.z * uSonne.w * .35, g); }
  vec2 l = (w - uTeil.xy) / (uTeil.zw - uTeil.xy); farbe += texture(tLampe, l).rgb * smoothstep(0., .05, l.x) * smoothstep(0., .05, l.y);
  if (uBusAn > 0.) {
    vec4 sch = texture(tSchein, uv), ka = texture(tKarte, w); float i = ferne(ka.r, d); vec3 P = vec3(0., uKam.z, 0.) + d / max(i, 2.5e-4), p = uBusM * (P - uBusP); vec2 a = max(abs(p.xz) - uBusG.xz, 0.); farbe *= 1. - .8 * exp(-dot(a, a) * 2.2) * ab(0., 1., p.y) * (1. - ka.g); farbe += B * sch.rgb;
    if (q.x > uBusR.x && q.x < uBusR.z && q.y > uBusR.y && q.y < uBusR.w) { float t; vec4 c = bus(d, dx, dy, t); if (c.a > 0.) { c *= max(smoothstep(-.012, .012, 1. / t / max(i, 1e-5) - 1.), frei(q)); if (t > uLindeZ) c *= 1. - ka.g; farbe = farbe * (1. - c.a) + c.rgb; } }
    if (uVor.z > 0.) farbe += uVor.z * vec3(1., .93, .8) * exp(-length((q - uVor.xy) * vec2(1., uKam.w)) / .02) * max(ab(.97, 1.03, i * uVor.w), frei(q));   // Schein hinter der Kuppe, bevor der Bus zu sehen ist
    farbe += sch.a * uBusL.y * vec3(.085, .08, .073); for (int n = 0; n < 4; n++) if (uGlanz[n].z > 0.) { float r = length((q - uGlanz[n].xy) * vec2(1., uKam.w)) / uGlanz[n].w; farbe += uGlanzF[n] * uGlanz[n].z * (1.6 * exp(-r * r * 9.) + .5 * exp(-r * 2.6) + .06 * exp(-r * .62)); } }
  // Schulter wie bei Film, dann sRGB und ein Hauch Korn gegen Stufen
  vec3 u = max(farbe - .72, 0.); farbe = min(farbe, .72) + .28 * (1. - exp(-u / .28)); farbe = mix(farbe * 12.92, 1.055 * pow(max(farbe, 1e-6), vec3(1. / 2.4)) - .055, step(.0031308, farbe));
  o = vec4(farbe + (wurf(gl_FragCoord.xy + uSaat) + wurf(gl_FragCoord.yx + uSaat + 7.) - 1.) / 255., 1.); }`

// Sterne: echte Örter, gedreht nach Sternzeit und Blickrichtung
const VS_STERN = `#version 300 es
precision highp float; layout(location = 0) in vec4 a; layout(location = 1) in vec2 b; uniform mat3 uDreh; uniform vec4 uKam, uBild, uStern, uMond; uniform float uDpr; out vec4 f; out vec2 k;
void main() { vec3 d = uDreh * a.xyz; vec2 q = vec2(.5 + uKam.y * d.x / d.z, uKam.x - uKam.y * d.y / d.z / uKam.w), s = (q - uBild.xy) / uBild.zw; float luft = exp(-.16 / max(d.y, .02)), m = exp2(-1.3288 * (a.w - uStern.x)) * luft * 1.35, da = smoothstep(uStern.z, uStern.z * 2.2, m);
  float fl = 1. + (.05 + .22 * (1. - smoothstep(.05, .5, d.y))) * sin(uStern.y * (2.1 + b.y * 3.7) + b.y * 90.) * sin(uStern.y * (1.3 + b.y * 2.2) + b.y * 41.);
  float i = 1.25 * pow(m, .5) * fl * da * uStern.w * (1. - uMond.w * exp(-length((q - uMond.xy) * vec2(1., uKam.w)) / uMond.z * .12)); gl_PointSize = clamp((1.7 + 2.1 * pow(m, .3)) * uDpr, 2., 13.); f = vec4(mix(mix(vec3(.72, .83, 1.), vec3(1., .98, .95), smoothstep(0., 1.2, b.x)), vec3(1., .8, .58), smoothstep(1.2, 3., b.x)) * i, 1.); k = q; gl_Position = d.z < .1 || i < .004 ? vec4(2., 2., 2., 1.) : vec4(s.x * 2. - 1., 1. - s.y * 2., 0., 1.); }`
const FS_STERN = `#version 300 es
precision highp float; in vec4 f; in vec2 k; out vec4 o; uniform sampler2D tLand;
void main() { vec2 p = gl_PointCoord * 2. - 1.; float r = dot(p, p), a = exp(-r * 5.5) + .1 * exp(-r * 1.6); o = vec4(min(f.rgb, 1.6) * a * (1. - smoothstep(.7, 1., r)) * smoothstep(.6, 1., textureLod(tLand, k, 0.).a), 0.); }`

// ---------- Fahrt ----------
// Glatter Weg durch Punkte (Catmull-Rom), nach Bogenlänge ablesbar. Hinter der Kuppe fällt die Strasse steiler als der Blick ins Tal, der Bus versinkt.
function fahrweg(F) {
  const P = [...F.zu], [mx, mz] = F.mitte, r = F.spur; for (let w = 172; w <= 505; w += 9) P.push([mx + r * Math.cos(w * GRAD), mz + r * Math.sin(w * GRAD)]); P.push(...F.weg)
  const D = []; let s = 0, vx, vz
  for (let i = 1; i < P.length - 2; i++) for (let k = 0; k < 12; k++) {
    const t = k / 12, [a, b, c, d] = [P[i - 1], P[i], P[i + 1], P[i + 2]], q = n => .5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t), x = q(0), z = q(1)
    if (D.length) s += Math.hypot(x - vx, z - vz); vx = x; vz = z; D.push([s, x, z])
  }
  const an = s => { let a = 0, b = D.length - 1; s = klemm(s, 0, D[b][0]); while (b - a > 1) { const m = (a + b) >> 1; D[m][0] > s ? b = m : a = m } const t = (s - D[a][0]) / (D[b][0] - D[a][0] || 1), z = misch(D[a][2], D[b][2], t), q = 1.2 * Math.log(1 + Math.exp((z - F.kuppe) / 1.2)); return [misch(D[a][1], D[b][1], t), -1.13 * F.hoehe / F.kuppe * q - .0045 * q * q, z] }
  return { lang: D.at(-1)[0], halt: D[(F.zu.length + 18) * 12][0], an }
}

const TEX = { land: 0, licht: 1, himmel: 2, lampe: 3, wolken: 4, karte: 5, bus: 6, schein: 7 }
const flaeche = gl => gl.drawArrays(gl.TRIANGLES, 0, 3), belegt = (gl, i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t) }
/**
 * abend(el, { strecke, seite, lauf, still, bilder, format })
 * el: Bühne mit dem Foto als <img> und dem Text darüber. strecke: hoher Abschnitt, dessen Scrollstellung p liefert. seite: weitere Elemente, die Klassen und --abend mitbekommen.
 * lauf(p, uhr): bei jeder Änderung. still: Stelle für das Standbild bei Ruhe. text: Block mit der Schrift im Himmel, sonst [data-himmel]. So weit er reicht, bleibt der Himmel ruhig genug zum Lesen.
 * format(): 'hoch' oder 'breit', wenn die Seite selbst entscheidet, welches Foto gilt. Sonst entscheidet das Seitenverhältnis der Bühne.
 */
export async function abend(el, { bilder = {}, strecke = null, seite = [], lauf = null, still = .605, text = null, leinwand = null, format = null, inEtappen = false } = {}) {
  const orte = [el, ...[].concat(seite)], waehle = format || (() => el.clientWidth / Math.max(1, el.clientHeight) < .92 ? 'hoch' : 'breit'), URLS = { ...BILDER, ...bilder }
  let pZiel = 0, p = 0, gemeldet = -1, reise = 0, F = FASSUNG[waehle()], letzt = -1, stunde = '', stand = '', stufe = '', dunkel = null, kipp = 0, busS = 0, busV = 0, brems = 0, T = {}, G = {}, sterne, licht, z = null, tot = false, wechselt = false, blind = false, unten = 0, schritt = false, blick = F.blick
  const an = new Float32Array(15), anAlt = new Float32Array(15).fill(-1), fahrt = {};   // elf Lampen, vier Fenster mit Gästen
  for (const k in FASSUNG) fahrt[k] = fahrweg(FASSUNG[k])

  const schreibe = u => { for (const e of new Set(orte.flatMap(e => [...e.querySelectorAll('[data-uhr]')]))) e.textContent = u }
  function melde() { // Uhr, Variable und Klassen am HTML, nur wenn sich etwas ändert
    if (p !== gemeldet) { gemeldet = p; lauf?.(p, uhrzeit(p)) }
    const u = uhrzeit(p), d = !blind && kipp > .5, a = (blind ? 0 : klemm(misch(weich(.05, .5, p) * .42, .575 + .425 * weich(.46, .72, p), kipp))).toFixed(2); if (a !== stufe) { stufe = a; for (const e of orte) e.style.setProperty('--abend', a) }
    if (d !== dunkel) { dunkel = d; for (const e of orte) { e.classList.toggle('dunkel', d); e.classList.toggle('hell', !d) } }
    if (u !== stunde) { stunde = u; schreibe(u); el.dispatchEvent(new CustomEvent('abend', { detail: { p, uhr: u, dunkel: d } })) }
  }

  // ---------- Bilder laden und umpacken ----------
  const hole = ({ name: n }) => Promise.all([n, n + '-maske', n + '-karten', n + '-licht', n + '-lampen', n + '-gaeste', 'bus', 'wolken'].map(async k => {
    // Beim Scrollen kann der Browser die deckenden Bilder asynchron
    // dekodieren. Der Bus braucht die ursprünglichen Alpha-Werte.
    if (!inEtappen || k === 'bus') return ladeBild(URLS[k])
    const bild = new Image()
    bild.decoding = 'async'
    bild.src = URLS[k]
    try { await bild.decode(); return bild }
    catch { return ladeBild(URLS[k]) }
  }))
  async function packe(gl, F, bilder) {
    const [foto, maske, karten, kacheln, lampen, gaeste, bus, wolken] = bilder
    if (inEtappen) gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
    const art = (min, rand = gl.CLAMP_TO_EDGE) => { for (const [a, w] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, rand], [gl.TEXTURE_WRAP_T, rand]]) gl.texParameteri(gl.TEXTURE_2D, a, w) }
    const STUFEN = gl.LINEAR_MIPMAP_LINEAR, neu = () => { const t = gl.createTexture(); belegt(gl, 0, t); return t }
    const tex = (b, innen, stufen, rand, form = gl.RGBA) => { const t = neu(); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, innen, form, gl.UNSIGNED_BYTE, b); if (stufen) gl.generateMipmap(gl.TEXTURE_2D); art(stufen ? STUFEN : gl.LINEAR, rand); return t }
    const leer = (b, h, innen, stufen) => { const t = neu(); gl.texStorage2D(gl.TEXTURE_2D, stufen ? 1 + Math.floor(Math.log2(Math.max(b, h))) : 1, innen, b, h); art(stufen ? STUFEN : gl.LINEAR); return t }
    const kb = Math.round(kacheln.width / 3), kh = Math.round(kacheln.height / 2), mb = Math.round(karten.width / 3), mh = Math.round(karten.height / 2)
    // Auf der langen Seite höchstens ein Bild pro Frame an die GPU
    // schicken. Die Projektseite baut ihre Titelansicht direkt auf.
    const nacheinander = async (...a) => {
      if (inEtappen) await new Promise(requestAnimationFrame)
      const t = tex(...a)
      if (inEtappen) gl.flush()
      else await new Promise(r => setTimeout(r))
      return t
    }
    const N = {
      mass: [lampen.width, lampen.height], rand: [1.1 / kb, 1.1 / kh], rahmen: gl.createFramebuffer(), kacheln: await nacheinander(kacheln, gl.RGBA8), lampenbild: await nacheinander(lampen, gl.SRGB8_ALPHA8, true), gaeste: await nacheinander(gaeste, gl.SRGB8_ALPHA8), bus: await nacheinander(bus, gl.SRGB8_ALPHA8, true), wolken: await nacheinander(wolken, gl.R8, true, gl.MIRRORED_REPEAT, gl.RED),
      lampe: leer(lampen.width, lampen.height, gl.SRGB8_ALPHA8, true), land: leer(foto.width, foto.height, gl.SRGB8_ALPHA8, true), karte: leer(mb, mh, gl.RGBA8), zeit: leer(mb, mh, gl.R8)
    }
    const schmal = gl.getExtension('EXT_texture_filter_anisotropic'); if (schmal) { belegt(gl, 0, N.bus); gl.texParameterf(gl.TEXTURE_2D, schmal.TEXTURE_MAX_ANISOTROPY_EXT, 4) }
    for (const [k, b, h] of [['licht', kb, kh], ['himmel', 144, 80]]) { let r = ziel(gl, b, h, 'halb'); if (!r.ok) { r.frei(); r = ziel(gl, b, h, 'acht') } N[k + 'ziel'] = r; N[k] = r.t }
    // Einmal umpacken: Karten in eine Textur, vom Foto den Himmel abziehen
    const f = await nacheinander(foto, gl.SRGB8_ALPHA8), m = await nacheinander(maske, gl.RGBA8), r = await nacheinander(karten, gl.RGBA8), auf = (t, b, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, N.rahmen); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, b, h); flaeche(gl) }
    if (inEtappen) await new Promise(requestAnimationFrame)
    let u = G.karte.u; gl.useProgram(G.karte.p); belegt(gl, 0, r); gl.uniform1i(u('t'), 0); gl.uniform1f(u('uArt'), 0); auf(N.karte, mb, mh); gl.uniform1f(u('uArt'), 1); auf(N.zeit, mb, mh)
    u = G.land.u; gl.useProgram(G.land.p); belegt(gl, 1, m); belegt(gl, 0, f); gl.uniform1i(u('tFoto'), 0); gl.uniform1i(u('tMaske'), 1); gl.uniform1f(u('uHoch'), F.himmelhoch); gl.uniform3fv(u('uH'), F.himmel.B); auf(N.land, foto.width, foto.height)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); belegt(gl, 0, N.land); gl.generateMipmap(gl.TEXTURE_2D); for (const t of [f, m, r]) gl.deleteTexture(t); bilder.forEach(b => b.close?.()); return N
  }
  const frei = (gl, T) => { for (const k of ['kacheln', 'lampenbild', 'gaeste', 'bus', 'wolken', 'lampe', 'land', 'karte', 'zeit']) gl.deleteTexture(T[k]); T.lichtziel.frei(); T.himmelziel.frei(); T.schein?.frei(); gl.deleteFramebuffer(T.rahmen) }

  async function aufbau(q) {
    const gl = q.gl; T = {}; gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND)
    const paare = { karte: [VS, FS_KARTE], land: [VS, FS_LAND], licht: [VS, FS_LICHT], himmel: [VS, FS_HIMMEL], lampe: [VS, FS_LAMPE], schein: [VS, FS_SCHEIN], bild: [VS, FS_BILD], stern: [VS_STERN, FS_STERN] }
    F = FASSUNG[waehle()]; const [bilder] = await Promise.all([hole(F), uebersetze(gl, Object.values(paare))])
    G = {}; for (const n in paare) G[n] = programm(gl, ...paare[n], n)
    const N = await packe(gl, F, bilder); anAlt.fill(-1); stand = ''
    if (inEtappen) await new Promise(requestAnimationFrame)
    // Sterne: Katalog der hellen, dazu schwache aus dem Würfel. Ihre Zahl wächst je Grössenklasse um das Dreifache und zur Milchstrasse hin.
    const S = []; let s = 11; const w = () => (s = s * 16807 % 2147483647) / 2147483647, stern = (ra, de, v, f) => { const a = ra * 15 * GRAD, d = de * GRAD; S.push(Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d), v, f, w()) }
    for (const t of STERNE.split(' ')) { const [ra, de, v, f] = t.split(',').map(Number); stern(ra / 600, de / 100, v / 100, f) }
    for (let i = 0; i < 60000; i++) { const ra = w() * 24, de = Math.asin(w() * 2 - 1), b = Math.sin(de) * .456 + Math.cos(de) * .89 * Math.cos((ra * 15 - 192.86) * GRAD); if (w() < .3 + .7 * Math.exp(-b * b * 22)) stern(ra, de / GRAD, 7.7 + 2 * Math.log10(w() + 6e-3), w() * 2.6) }
    sterne = { va: gl.createVertexArray(), n: S.length / 6 }; gl.bindVertexArray(sterne.va); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(S), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16); gl.bindVertexArray(null); T = N
    if (inEtappen) await new Promise(requestAnimationFrame)
  }

  // Bild füllt die Fläche, der Überstand fällt nach Schwerpunkt weg. Gegen die Nacht rückt die Kamera langsam an das Haus heran, am Schluss auf das letzte helle Fenster zu.
  function ausschnitt(q) { const a = q.W / q.H, b = F.b / F.h, w = Math.min(1, a / b), h = Math.min(1, b / a), n = misch(1, .965, weich(.42, .86, p)) * misch(1, F.schluss, weich(.885, 1, p)), x = blick[0] * (1 - w), y = blick[1] * (1 - h), [zx, zy] = F.nah; return [klemm(zx - (zx - x) * n, 0, 1 - w * n), klemm(zy - (zy - y) * n, 0, 1 - h * n), w * n, h * n] }

  // ---------- Bus ----------
  // Ort, Richtung, Lampen und der Glanz, der ins Auge fällt
  function busstand() {
    const W = fahrt[F.name], [L, H, B, halb] = F.bus, a = W.an(busS - halb), b = W.an(busS + halb), l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), f = a.map((v, i) => (b[i] - v) / l), lr = Math.hypot(f[0], f[2]), r = [f[2] / lr, 0, -f[0] / lr], u = [r[2] * f[1] - r[1] * f[2], r[0] * f[2] - r[2] * f[0], r[1] * f[0] - r[0] * f[1]], O = a.map((v, i) => (v + b[i]) / 2)
    if (u[1] < 0) u.forEach((v, i) => { u[i] = -v })
    const ort = (x, y, s) => O.map((v, i) => v + f[i] * x + u[i] * y + r[i] * s), bild = ([X, Y, Z]) => [.5 + F.f * X / Z, F.hor + F.f * (F.hoehe - Y) / Z * F.b / F.h], E = []; for (const x of [-L / 2 - .1, L / 2 + .5]) for (const y of [-.1, H * 1.09]) for (const s of [-B * .65, B * .65]) E.push(bild(ort(x, y, s)))
    const hang = x => { const K = F.hang; let i = 0; while (i < K.length - 2 && x > K[i + 1][0]) i++; return misch(K[i][1], K[i + 1][1], klemm((x - K[i][0]) / (K[i + 1][0] - K[i][0]))) }
    const sicht = P => {
      const q = bild(P), kuppe = P[2] > F.kuppe ? Math.max(weich(-.002, .005, hang(q[0]) - q[1]), weich(F.kuppe + 3, F.kuppe, P[2])) : 1; if (P[2] < F.linde[1]) return kuppe
      return kuppe * weich(F.linde[2] * .8, F.linde[2] * 1.6, Math.abs(P[0] * F.linde[1] / P[2] - F.linde[0])) * (Math.hypot((q[0] - F.krone[0]) / F.krone[2], (q[1] - F.krone[1]) / F.krone[3]) < 1 ? .7 : 1)
    }
    const glanz = (P, vorn) => { const v = [-P[0], F.hoehe - P[1], -P[2]], c = v.reduce((s, x, i) => s + x * f[i], 0) / Math.hypot(...v) * (vorn ? 1 : -1), q = bild(P); return [...q, c <= 0 ? 0 : (vorn ? .16 * c ** 2 + 1.5 * c ** 14 + 3.2 * c ** 60 : .5 * c ** 1.4) * sicht(P), (vorn ? .34 : .3) * F.f / P[2]] }
    const vl = ort(L * .505, H * .2, -B * .389), vr = ort(L * .505, H * .2, B * .389), g = i => E.map(e => e[i]), m = ort(L * .505, H * .2, 0)
    return { O, vl, vr, vor: [...bild(m), f[2] < 0 ? .2 * weich(F.kuppe + 32, F.kuppe + 3, m[2]) * weich(F.kuppe - 7, F.kuppe - 1, m[2]) : 0, m[2]], M: [f[0], u[0], r[0], f[1], u[1], r[1], f[2], u[2], r[2]], R: [Math.min(...g(0)), Math.min(...g(1)), Math.max(...g(0)), Math.max(...g(1))], glanz: [glanz(vl, 1), glanz(vr, 1), glanz(ort(-L * .505, H * .315, -B * .46), 0), glanz(ort(-L * .505, H * .315, B * .46), 0)].flat() }
  }

  // Ab und zu geht jemand durch die Stube, einmal hin, einmal zurück. z ist der Abstand vom Betrachter.
  const gang = { z: 0, r: -1, rast: 3 }
  function geht(dt) {
    if (ruhe.matches || p < .53 || p > .93) { const war = gang.z; gang.z = 0; gang.rast = 3; return war > 0 }
    const [a, b] = [F.gastort[0], F.gastort[2]].map((x, i) => (F.wand[0] + 2) / (F.wand[1] * (x - .5) / F.f + F.wand[2]) + (i ? -.7 : .7)); if (!gang.z) { if ((gang.rast -= dt) > 0) return false; gang.z = gang.r < 0 ? a : b }
    gang.z += gang.r * 1.1 * dt; if (gang.z < b || gang.z > a) { gang.z = 0; gang.r *= -1; gang.rast = 6 + 9 * Math.random() } return true
  }

  // ---------- Takt ----------
  function male(q, dt) {
    if (tot || !T.land) return; const sofort = ruhe.matches || letzt < 0, alt = p, kz = pZiel >= KIPP ? 1 : 0
    // Die Stellung folgt weich, der Bus hat Masse, Lampen gehen in ein paar Hundertsteln an
    p = sofort || Math.abs(pZiel - p) < 2e-5 ? pZiel : p + (pZiel - p) * (1 - Math.exp(-dt / .12)); kipp = sofort ? kz : klemm(kipp + Math.sign((p >= KIPP ? 1 : 0) - kipp) * dt / .5)
    const W = fahrt[F.name], zs = p < BUS[1] ? W.halt * (1 - (1 - klemm((p - BUS[0]) / (BUS[1] - BUS[0]))) ** 1.3) : misch(W.halt, W.lang, klemm((p - BUS[2]) / (BUS[3] - BUS[2])) ** 1.3), l = zs - busS
    if (sofort) { busS = zs; busV = brems = 0 } else {
      const a = klemm(6.8 * l - 5.2 * busV, -60 - 3 * Math.abs(l), 60 + 3 * Math.abs(l)); busV += a * dt; busS += busV * dt; if (Math.abs(l) < .01 && Math.abs(busV) < .05) { busS = zs; busV = 0 }
      brems += ((Math.abs(busV) < .4 || a * busV < -3 ? 1 : 0) - brems) * (1 - Math.exp(-dt / .12))
    }
    let lampig = false; for (let i = 0; i < 15; i++) { const [von, bis] = i < 11 ? LAMPEN[i] : i - 11 === F.du ? DU : GAESTE[i - 11], s = p >= von && p < bis ? 1 : 0; an[i] = sofort || Math.abs(s - an[i]) < .004 ? s : an[i] + (s - an[i]) * (1 - Math.exp(-dt / (i > 10 ? .28 : s ? .055 : .09))); if (Math.abs(an[i] - anAlt[i]) > .002) lampig = true }
    if (geht(dt)) schritt = true; const bewegt = p !== alt || kipp % 1 !== 0 || busV !== 0 || lampig || dt === 0; if (!bewegt && q.zeit - letzt < .042) return   // ohne Scrollen reichen 24 Bilder in der Sekunde
    letzt = q.zeit; melde(); zeichne(q, lampig || schritt); schritt = false
  }

  function raum(gl, u, A) { gl.uniform1i(u('tKarte'), TEX.karte); gl.uniform4f(u('uKam'), F.hor, F.f, F.hoehe, F.h / F.b); gl.uniform4f(u('uWand'), F.wand[1], F.wand[2], F.wand[0], 0); gl.uniform1f(u('uNah'), F.nahT); gl.uniform4f(u('uBild'), ...A) }
  function busdaten(gl, u, B) { const [L, H, Br] = F.bus; gl.uniformMatrix3fv(u('uBusM'), false, B.M); gl.uniform3f(u('uBusP'), ...B.O); gl.uniform3f(u('uBusG'), L / 2, H, Br / 2) }

  // Zwischen welchen beiden Ständen, wie weit, wie belichtet. Rechnet nur, wenn sich die Stunde ändert.
  function stimmung(gl, A) {
    const s = HIMMEL(p), a = Math.floor(klemm(s, -1, 2.9999)), t = s - a, K = [F.himmel.A, F.himmel.B, F.himmel.C, F.himmel.D, F.himmel.E], kach = [0, 2, 3, 4], frei = unten ? klemm(A[1] + unten * A[3], .3, F.ruhig[1] - .05) : F.ruhig[0], ev = misch(HELL(p), DUNKEL(p), weich(0, 1, kipp)), n = weich(.45, .68, p), ton = [ev * misch(1, .92, n), ev * misch(1, .985, n), ev * misch(1, 1.14, n)]
    let u = G.licht.u; gl.useProgram(G.licht.p); gl.bindFramebuffer(gl.FRAMEBUFFER, T.lichtziel.f); gl.viewport(0, 0, T.lichtziel.b, T.lichtziel.h); belegt(gl, 0, T.kacheln); belegt(gl, 1, T.zeit); gl.uniform1i(u('tKacheln'), 0); gl.uniform1i(u('tZeit'), 1); gl.uniform4f(u('uStufe'), kach[Math.max(0, a)], kach[Math.max(0, a + 1)], a < 0 ? 0 : t, 0); gl.uniform2f(u('uRand'), ...T.rand)
    gl.uniform3f(u('uSonnenlicht'), ...SONNE(p)); gl.uniform2f(u('uSchatten'), p, .022); gl.uniform3f(u('uGlut'), GLUT(p), NACHGLUT(p), weich(.12, .3, p)); gl.uniform3f(u('uTon'), ...ton); flaeche(gl)
    u = G.himmel.u; gl.useProgram(G.himmel.p); gl.bindFramebuffer(gl.FRAMEBUFFER, T.himmelziel.f); gl.viewport(0, 0, T.himmelziel.b, T.himmelziel.h); gl.uniform3fv(u('uH'), K[a + 1].map((v, i) => misch(v, K[a + 2][i], t))); gl.uniform3f(u('uTon'), ...ton); gl.uniform4f(u('uFilter'), .225 * (1 - kipp), 4 * .0362 ** weich(0, 1, kipp), frei / F.himmelhoch, F.ruhig[1] / F.himmelhoch); flaeche(gl); return { ev, grund: .004 * (a < 2 ? 1 : misch(1, .25, t)) * ev, blau: .5 * n }
  }

  function zeichne(q, lampig) {
    const gl = q.gl, A = ausschnitt(q), W = fahrt[F.name], st = p + ' ' + kipp; gl.disable(gl.BLEND); if (st !== stand) { stand = st; licht = stimmung(gl, A) }
    if (lampig) {
      gl.useProgram(G.lampe.p); const u = G.lampe.u; gl.bindFramebuffer(gl.FRAMEBUFFER, T.rahmen); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.lampe, 0); gl.viewport(0, 0, ...T.mass); belegt(gl, 0, T.lampenbild); belegt(gl, 1, T.kacheln); belegt(gl, 2, T.gaeste); gl.uniform1i(u('tLampenbild'), 0); gl.uniform1i(u('tKacheln'), 1); gl.uniform1i(u('tGaeste'), 2)
      gl.uniform1fv(u('uAn'), an.subarray(0, 11)); gl.uniform4fv(u('uGast'), an.subarray(11)); gl.uniform4f(u('uGastort'), ...F.gastort); gl.uniform3f(u('uTrenn'), ...F.trenn); gl.uniform4f(u('uKam'), F.hor, F.f, F.hoehe, F.h / F.b); gl.uniform4f(u('uGang'), gang.z && .5 + F.f * ((F.wand[0] + 2) / gang.z - F.wand[2]) / F.wand[1], gang.z, F.diele + .03 * Math.abs(Math.sin(gang.z * 4.2)), gang.z ? -gang.r : 0); gl.uniform4f(u('uTeil'), ...F.teil); gl.uniform2f(u('uAnteil'), ...F.anteil); flaeche(gl); gl.bindFramebuffer(gl.FRAMEBUFFER, null); belegt(gl, 0, T.lampe); gl.generateMipmap(gl.TEXTURE_2D); anAlt.set(an)
    }
    const B = busS > .5 && busS < W.lang - .5 ? busstand() : null; for (const n of ['land', 'licht', 'himmel', 'lampe', 'wolken', 'karte', 'bus']) belegt(gl, TEX[n], T[n])
    if (B) {
      const w = q.c.width >> 1, h = q.c.height >> 1; if (T.schein?.b !== w || T.schein.h !== h) { T.schein?.frei(); gl.activeTexture(gl.TEXTURE0 + TEX.schein); T.schein = ziel(gl, w, h, 'halb'); if (!T.schein.ok) { T.schein.frei(); T.schein = ziel(gl, w, h, 'acht') } } belegt(gl, TEX.schein, null)
      gl.useProgram(G.schein.p); const u = G.schein.u; gl.bindFramebuffer(gl.FRAMEBUFFER, T.schein.f); gl.viewport(0, 0, w, h); raum(gl, u, A); busdaten(gl, u, B); gl.uniform3f(u('uScheinL'), ...B.vl); gl.uniform3f(u('uScheinR'), ...B.vr); gl.uniform3f(u('uLinde'), ...F.linde)
      gl.uniform4f(u('uRing'), ...F.mitte, F.insel, F.wall); gl.uniform1f(u('uKuppe'), F.kuppe); gl.uniform3f(u('uStark'), 1500, .62, .32 + .9 * brems); flaeche(gl); belegt(gl, TEX.schein, T.schein.t)
    }
    gl.useProgram(G.bild.p); const u = G.bild.u; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, q.c.width, q.c.height); for (const n in TEX) gl.uniform1i(u('t' + n[0].toUpperCase() + n.slice(1)), TEX[n])
    raum(gl, u, A); gl.uniform4f(u('uTeil'), ...F.teil); gl.uniform1f(u('uHoch'), F.himmelhoch); gl.uniform1f(u('uSaat'), q.zeit * 60 % 977); gl.uniform2f(u('uGrund'), licht.grund, licht.blau); gl.uniform3f(u('uRauch'), ...F.kamin); gl.uniform1f(u('uStreu'), F.f / .704)
    const [sx, sy, ex, ey] = F.sonne, sp = klemm(p / .125); gl.uniform4f(u('uSonne'), misch(sx, ex, sp), misch(sy, ey, sp), 1 - weich(.1, .15, p), licht.ev); gl.uniform3f(u('uSonnenlicht'), ...SONNE(p)); gl.uniform3f(u('uWolke'), ...WOLKE(p).map(v => v * licht.ev * (1 - .45 * kipp))); gl.uniform1f(u('uDichte'), DICHTE(p)); gl.uniform4f(u('uWind'), F.krone[0], F.krone[1], .00042, q.zeit); gl.uniform2f(u('uKrone'), F.krone[2], F.krone[3])
    // Der halbe Mond sinkt gegen Mitternacht im Westen: elf Grad nach rechts und zehn nach unten in der Stunde. Er blendet erst ein, wenn er ganz unter der Oberkante des Ausschnitts steht
    const std = (minuten(1) - minuten(p)) / 60, my = F.mond[1] - 10.2 * GRAD * F.f * F.b / F.h * std, M = [F.mond[0] - 11 * GRAD * F.f * std, my, .0052 * F.f / .704, weich(A[1] + .012, A[1] + .05, my) * weich(F.mond[2], F.mond[2] + .07, p)]; gl.uniform4f(u('uMond'), ...M)
    gl.uniform1f(u('uBusAn'), B ? 1 : 0); if (B) { const r = .55 + .8 * brems; busdaten(gl, u, B); gl.uniform4f(u('uBusR'), ...B.R); gl.uniform4f(u('uVor'), ...B.vor); gl.uniform2fv(u('uHang'), F.hang.flat()); gl.uniform4f(u('uBusL'), .8, 1.25, .03, .9 * brems); gl.uniform1f(u('uLindeZ'), F.linde[1]); gl.uniform1f(u('uRad'), busS / (F.bus[1] * .152) % (Math.PI * 2)); gl.uniform4fv(u('uGlanz'), B.glanz); gl.uniform3fv(u('uGlanzF'), [1, .94, .84, 1, .94, .84, r, .07 * r, .04 * r, r, .07 * r, .04 * r]) }
    flaeche(gl)
    // Sterne: zuerst die hellen, der Himmel dreht mit der Uhr
    const klar = weich(.53, .78, p); if (klar > 0) {
      const lst = (9.75 + (minuten(p) / 60 - 23.783) * 1.0027) * 15 * GRAD, sl = Math.sin(lst), cl = Math.cos(lst), sp = Math.sin(47 * GRAD), cp = Math.cos(47 * GRAD), sa = Math.sin(F.richtung * GRAD), ca = Math.cos(F.richtung * GRAD)
      // Ost, Nord und Zenit aus den Achsen des Himmels, dann auf die Blickrichtung gedreht (rechts, hoch, weg)
      const O = [-sl, cl, 0], N = [-sp * cl, -sp * sl, cp], Z = [cp * cl, cp * sl, sp], R = O.map((v, i) => v * ca - N[i] * sa), V = O.map((v, i) => v * sa + N[i] * ca), v = G.stern.u
      gl.useProgram(G.stern.p); gl.bindVertexArray(sterne.va); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.uniform1i(v('tLand'), TEX.land); gl.uniformMatrix3fv(v('uDreh'), false, [R[0], Z[0], V[0], R[1], Z[1], V[1], R[2], Z[2], V[2]]); gl.uniform4f(v('uKam'), F.hor, F.f, F.hoehe, F.h / F.b); gl.uniform4f(v('uBild'), ...A); gl.uniform4f(v('uMond'), ...M)
      gl.uniform4f(v('uStern'), 2.6, q.zeit, 1.2 * (.0022 / 1.2) ** klar, misch(.7, q.dpr < 1.5 ? 2 : 1.65, klar)); gl.uniform1f(v('uDpr'), q.dpr); gl.drawArrays(gl.POINTS, 0, sterne.n); gl.disable(gl.BLEND); gl.bindVertexArray(null)
    }
  }

  // Hoch- und Querformat haben eigene Fotos: beim Drehen das andere Paket holen
  const lot = () => { const r = (text || el.querySelector('[data-himmel]'))?.getBoundingClientRect(); unten = r?.height ? (r.bottom - el.getBoundingClientRect().top) / el.clientHeight : 0; stand = ''
    const b = el.querySelector('img'), o = b ? getComputedStyle(b).objectPosition.split(' ') : []; blick = o.length > 1 && o.every(v => v.endsWith('%')) ? o.map(v => parseFloat(v) / 100) : F.blick   // Leinwand und Foto zeigen denselben Ausschnitt
  }
  async function masse(q) { lot()
    if (waehle() === F.name || wechselt || !T.land) return; wechselt = true; const N = FASSUNG[waehle()], alt = T, neu = await hole(N).then(b => packe(q.gl, N, b)).catch(() => null); wechselt = false
    if (!neu || T !== alt || tot) return neu && frei(q.gl, neu); F = N; T = neu; anAlt.fill(-1); stand = ''; frei(q.gl, alt); q.einmal(); masse(q)
  }

  try { z = await buehne(el, { leinwand, alpha: false, tiefe: false, kanten: false, dprMax: klemm(3900 / Math.max(1, el.clientWidth), 1, 2), aufbau, male, masse }) } catch (f) { console.warn('Abend:', f) }
  if (!z) return null   // Ohne WebGL2, oder wenn ein Bild fehlt, bleibt das Foto stehen und die Seite behält ihr Tageslicht
  z.c.addEventListener('webglcontextlost', () => { blind = true; if (!tot) melde() }); z.c.addEventListener('webglcontextrestored', () => { blind = false })
  // Ist die Bühne nicht zu sehen, wechselt nur die Seite, das Bild steht beim Wiederkommen schon an der richtigen Stelle
  const fern = () => { p = pZiel; kipp = p >= KIPP ? 1 : 0; letzt = -1; melde() }, io = new IntersectionObserver(es => { const e = es.at(-1); if (!e.isIntersecting && z) fern() }, { rootMargin: '80px' }); io.observe(el)
  function stelle(q) { pZiel = klemm(q); if (ruhe.matches) return z.einmal(); z.weck(); if (!z.laeuft) fern() }
  const weg = r => r ? r.height - innerHeight : 0, lese = () => { const r = strecke.getBoundingClientRect(), w = weg(r); if (w > 1) stelle(-r.top / w) }, halt = () => { reise++ }
  // Zu einer Stelle des Abends: Die Seite scrollt in ein bis drei Sekunden dorthin, jede Eingabe hält sie an. Mit sofort springt sie, das Licht zieht weich nach. Bei Ruhe oder ohne Strecke wechselt das Bild sofort.
  // Der Browser rundet die Scrollstelle ab, die Uhr stünde sonst eine Minute vor dem Halt
  function geh(q, sofort = false) {
    const r = strecke?.getBoundingClientRect(), w = weg(r), von = scrollY, nach = w > 1 ? Math.ceil(von + r.top + klemm(q) * w - .01) : 0; if (w <= 1) return stelle(q); if (sofort || ruhe.matches) { reise++; return scrollTo({ top: nach, behavior: 'instant' }) }
    const n = ++reise, t0 = performance.now(), dauer = 900 + 2600 * Math.min(1, Math.abs(nach - von) / w); requestAnimationFrame(function schritt(j) { if (n !== reise || tot) return; const t = klemm((j - t0) / dauer); scrollTo({ top: misch(von, nach, weich(0, 1, t)), behavior: 'instant' }); if (t < 1) requestAnimationFrame(schritt) })
  }
  const REGUNG = ['wheel', 'touchstart', 'pointerdown', 'keydown'], ruht = () => requestAnimationFrame(lese)
  if (strecke) { addEventListener('scroll', lese, { passive: true }); addEventListener('resize', lese); REGUNG.forEach(n => addEventListener(n, halt, { passive: true })); ruhe.addEventListener('change', ruht); lese() }
  if (ruhe.matches && weg(strecke?.getBoundingClientRect()) <= 1) pZiel = still
  if (!inEtappen || document.fonts?.status === 'loading') document.fonts?.ready.then(() => { lot(); if (!tot) z.einmal() })
  letzt = -1; z.einmal(); z.weck()
  return { stelle, geh, get uhr() { return uhrzeit(p) }, get p() { return p }, z, ende() { tot = true; io.disconnect(); if (strecke) { removeEventListener('scroll', lese); removeEventListener('resize', lese); REGUNG.forEach(n => removeEventListener(n, halt)); ruhe.removeEventListener('change', ruht) } z.ende(); for (const e of orte) { e.classList.remove('hell', 'dunkel'); e.style.removeProperty('--abend') } } }
}

// ---------- Zahlen ----------
// Je Bildfassung: Kamera, Geometrie des Platzes in Metern (x rechts, z weg vom Betrachter), Himmel als Polynome (A Sonne, B Sonne weg, C Dämmerung, D blaue Stunde, E Nacht)
const FASSUNG = {
  breit: { name: 'breit', b: 2720, h: 1530, hor: .54, f: .704, hoehe: 5.8, himmelhoch: .5, ruhig: [.37, .45], nahT: .075, richtung: 271, blick: [.94, .12], nah: [1, .35], schluss: .88, teil: [.36, .4, 1, 1], anteil: [.25, .24967], gastort: [.76471, .62484, .96471, .7634], trenn: [.7935, .8475, .9125], du: 3, diele: .64,
    sonne: [.125, .378, .1475, .4235], mond: [.655, .285, .6], kamin: [.8925, .343, .17], wand: [20.7, .9848, .1733], krone: [.482, .45, .155, .21], linde: [-.83, 32.6, .52], mitte: [-.93, 32.2], spur: 7.7, insel: 3.3, wall: 10.9, kuppe: 57, bus: [10.4, 3, 2.45, 2.7],
    hang: [[.19, .6614], [.21, .6658], [.28, .6647], [.29, .6658], [.3, .6708], [.32, .678], [.35, .687], [.378, .695], [.44, .697]],
    zu: [[-16.6, 93], [-17.8, 86], [-18.8, 79], [-19.5, 72], [-19.7, 65], [-19.9, 59], [-19.8, 53.5], [-18.3, 47.8], [-14.9, 42.2], [-11.2, 37.6]], weg: [[-9.4, 39.4], [-12.4, 42.6], [-16.2, 47.2], [-17.9, 52.2], [-18, 58], [-17.6, 65], [-16.9, 72], [-15.9, 79], [-14.7, 86], [-13.4, 93]],
    himmel: { A: '-868 -802 -750 653 164 -330 -142 -269 -405 -51 -115 -178 -26 -42 -70 -19 -14 -21 -568 -378 -94 256 26 55 46 -46 -3 -19 -50 -17 11 -6 -1 -131 -132 -138 15 -85 -127 -20 -56 -72 -17 -23 -19 37 11 1 -76 -51 -16 -14 -14 -5 -41 -30 -24 -13 -5 2 -1 0 -1',
      B: '-802 -899 -1112 556 131 -682 -161 -285 -634 -77 -132 -296 -22 -45 -109 -4 -11 -26 -559 -427 -201 260 -60 -150 64 -40 -68 -2 -28 -27 5 -3 -5 -110 -47 -92 -173 -100 -116 -117 -65 -73 -50 -24 -24 21 -19 -37 -36 -25 -21 -17 -18 -8 -38 -33 -26 1 -16 -26 -3 6 9',
      C: '-1286 -1427 -1349 922 325 -448 -51 -288 -589 -32 -159 -290 -11 -62 -117 -6 -17 -32 -823 -668 -491 -23 -359 -462 42 -111 -232 1 -44 -105 20 8 -21 -168 -120 -99 -121 -88 -20 -58 -43 3 -30 -23 -5 -5 -25 -27 -29 9 7 -9 18 18 -47 -37 -34 -22 -40 -34 4 7 6',
      D: '-3562 -2707 -2175 2160 799 -9 -414 -295 -527 -137 -227 -283 -133 -109 -119 -53 -45 -38 -1915 -1088 -726 73 -733 -522 -519 -224 -152 -34 -117 -71 -5 -12 -27 -505 -173 -127 290 -98 -65 -185 -1 14 -44 -34 0 -84 0 14 146 17 38 32 52 38 -110 -36 -27 8 -52 -40 -5 1 -1',
      E: '-5408 -4862 -4481 2305 1712 979 940 542 71 448 289 -19 211 131 -24 40 52 -9 77 -24 -69 1100 1015 751 691 518 403 201 308 230 85 156 111 41 -18 -97 166 247 81 181 118 39 -25 42 -6 88 100 107 -103 94 93 89 65 82 -46 -25 -38 -84 93 42 25 -8 -5' } },
  hoch: { name: 'hoch', b: 1530, h: 2720, hor: .577, f: .9673, hoehe: 6.6, himmelhoch: .56, ruhig: [.4, .51], nahT: .13, richtung: 271, blick: [.62, .22], nah: [1.1, .59], schluss: .75, teil: [.2, .5, 1, 1], anteil: [.24967, .25], gastort: [.75098, .63309, 1, .71728], trenn: [.7985, .8715, .953], du: 2, diele: .76,
    sonne: [.09, .466, .165, .5075], mond: [.95, .432, .935], kamin: [.944, .479, .23], wand: [15.8, .9716, .2366], krone: [.372, .53, .235, .13], linde: [-3.62, 27.4, .55], mitte: [-3.83, 27], spur: 6.6, insel: 2.7, wall: 9.4, kuppe: 54, bus: [9, 2.9, 2.4, 2.4],
    hang: [[0, .6376], [.09, .638], [.105, .6385], [.12, .6404], [.14, .6436], [.18, .6491], [.24, .656], [.32, .6652], [.36, .667]],
    zu: [[-24.8, 91], [-25.2, 84], [-25.2, 77], [-25, 70], [-24.6, 63], [-24.2, 57], [-23.6, 50], [-22.4, 43.5], [-19, 37], [-14.6, 32]], weg: [[-12.8, 33], [-17.2, 37.2], [-21, 42.6], [-22.8, 49], [-23.4, 56], [-23.6, 63], [-23.8, 70], [-24, 77], [-24.2, 84], [-24.4, 91]],
    himmel: { A: '-1164 -885 -606 1252 822 330 -62 -104 -189 38 -1 -45 -30 -24 -30 -17 -13 -11 -398 -250 -109 397 246 166 341 193 82 130 74 35 12 19 20 107 52 21 144 65 36 139 53 16 106 42 12 -3 -2 -9 -23 -9 -13 -35 -17 -12 -13 -8 -2 17 4 0 -1 -1 0',
      B: '-993 -963 -943 1078 585 -133 -88 -181 -454 -2 -44 -182 -51 -45 -86 -29 -18 -26 -326 -185 45 457 255 331 384 136 92 153 42 21 19 7 11 57 43 -3 28 68 49 63 63 48 73 43 23 12 -23 -41 6 -37 -61 -29 -33 -32 -15 -1 10 20 13 15 -1 -1 -1',
      C: '-1510 -1445 -1048 1225 910 517 -58 -117 -206 -48 -46 -47 -61 -32 8 -27 -12 20 -530 -282 -106 53 107 211 96 57 70 1 -8 -5 -32 -23 -14 26 -4 -31 -13 -7 -19 10 12 3 21 14 8 14 -6 -26 9 -10 -42 -15 -7 -22 -17 -4 5 12 3 11 -4 -1 3',
      D: '-3755 -2651 -1827 2946 1522 866 -342 -9 -122 77 -63 -56 -150 -60 -31 -61 -45 -3 -1139 -549 -370 266 -237 -145 -127 -75 -44 -80 -81 -50 63 19 4 -46 -15 -11 -270 -41 -26 10 -18 -10 -167 -5 -1 133 10 -15 32 22 -10 166 23 -12 -6 -11 -7 -75 -28 -6 0 -1 0',
      E: '-6040 -5007 -4162 1725 1632 1463 595 100 39 85 -49 -104 -122 -118 -108 -187 -66 -25 -466 -423 -292 -137 221 203 199 55 119 122 17 6 163 3 -71 -19 -25 -36 -211 -72 -68 -136 -85 -104 -146 -15 11 89 11 10 64 34 24 111 7 15 26 3 -2 48 15 -5 -14 -8 -4' } },
}
for (const f of Object.values(FASSUNG)) for (const k in f.himmel) f.himmel[k] = Float32Array.from(f.himmel[k].split(' '), v => v / 1000)
// Helle Sterne: Rektaszension in Zehntelminuten, Deklination und Helligkeit in Hundertsteln, Farbe 0 blau bis 3 orange
const STERNE = '13848,1521,249,0 13838,2808,242,3 132,1518,283,0 13042,988,239,3 13615,1083,340,0 13630,3022,294,2 13302,620,353,1 13700,2460,348,2 13665,2357,395,2 13270,2535,376,1 84,2909,206,0 697,3562,205,3 1239,4233,217,3 393,3086,327,3 568,3850,387,1 498,4108,453,0 980,4863,357,3 1295,3499,300,1 1131,2958,341,1 1373,3385,401,1 1272,2346,200,3 1146,2081,264,1 1135,1929,388,0 1700,2726,363,0 1916,1973,435,2 915,1535,362,2 13972,328,369,2 1220,276,382,1 14393,686,401,1 14199,563,413,1 629,789,428,2 487,759,443,3 14080,638,428,2 1054,916,426,2 1823,409,253,3 436,-1799,202,2 1633,324,347,1 686,-1018,345,3 1041,-1594,350,2 194,-882,356,3 840,-818,360,2 1115,-1034,373,3 1595,33,407,0 1482,846,428,0 1649,1011,427,1 1641,-1386,424,0 3079,-509,279,1 2380,-1351,295,3 2232,-976,354,2 2129,-946,373,2 1764,-890,389,3 2519,-684,404,1 2763,-335,393,0 1995,-2176,369,3 2855,-325,402,0 2759,1651,85,3 3263,2861,165,0 2275,2411,287,0 2292,2405,363,0 2249,2411,370,0 2258,2437,387,0 2263,2395,418,0 2252,2447,430,0 2292,2414,509,0 3376,2114,300,0 2407,1249,347,0 2687,1587,340,1 2686,1596,384,2 2686,1918,353,2 2598,1563,365,2 2629,1754,376,2 2072,973,374,0 2048,903,360,2 2432,599,391,1 2654,2229,421,1 2822,2296,428,0 2043,4986,180,1 1882,4096,212,0 2341,3188,285,0 2379,4001,289,0 1848,5351,293,2 2229,4779,301,0 1852,3884,339,3 1707,5590,376,3 2390,3579,404,0 1895,4486,380,2 2243,3229,383,0 2252,4258,377,1 1743,5276,395,2 3167,4600,8,2 3595,4495,190,1 3597,3721,262,1 2970,3317,269,3 3020,4382,299,1 3065,4123,317,0 3025,4108,375,3 3595,5428,372,2 3145,-820,12,0 3552,741,50,3 3251,635,164,0 3362,-120,170,0 3408,-194,177,0 3320,-30,223,0 3478,-967,206,0 3354,-591,277,0 3353,-539,370,1 3351,993,333,0 2898,696,319,1 2912,561,369,0 2943,244,372,0 2949,1015,465,1 2906,890,436,1 3245,-240,336,0 3176,-684,360,0 3387,-260,381,0 3544,2028,441,2 3719,1421,448,0 3676,1477,442,0 3624,965,412,1 3327,-1782,258,1 3282,-2076,284,2 3055,-2237,319,3 3129,-1621,331,0 3470,-1482,355,1 3445,-2245,360,1 3564,-1417,371,1 3513,-2088,381,2 4051,-1672,-146,1 4186,-2897,150,0 4284,-2639,184,2 3827,-1796,198,0 4441,-2930,245,0 4230,-2383,302,0 3803,-3006,302,0 4593,522,34,1 4472,829,290,0 4546,3189,158,1 4653,2803,114,3 3977,1640,192,1 3830,2251,288,3 4039,2513,298,2 3749,2251,328,3 4053,1290,336,1 4401,2198,353,1 4644,2440,357,2 4381,1654,358,1 4128,3396,360,1 4241,2057,379,2 4457,2780,379,2 4612,-955,393,2 3749,-627,398,3 3888,-703,376,0 405,5654,223,3 92,5915,227,1 567,6072,247,0 858,6024,268,1 1144,6367,337,0 12916,-557,291,2 13258,-32,296,2 13746,-1582,327,1 13488,-2,365,1 13726,-758,374,3 13417,-139,384,1 13554,-12,402,0 12414,4528,125,1 12462,3397,248,2 12729,3023,320,2 13777,-2962,116,1'
const BILDER = {
  'breit': new URL('../../bilder/effekte/abend-breit.webp', import.meta.url).href,
  'breit-licht': new URL('../../bilder/effekte/abend-breit-licht.webp', import.meta.url).href,
  'breit-karten': new URL('../../bilder/effekte/abend-breit-karten.webp', import.meta.url).href,
  'breit-maske': new URL('../../bilder/effekte/abend-breit-maske.webp', import.meta.url).href,
  'breit-lampen': new URL('../../bilder/effekte/abend-breit-lampen.webp', import.meta.url).href,
  'breit-gaeste': new URL('../../bilder/effekte/abend-breit-gaeste.webp', import.meta.url).href,
  'hoch': new URL('../../bilder/effekte/abend-hoch.webp', import.meta.url).href,
  'hoch-licht': new URL('../../bilder/effekte/abend-hoch-licht.webp', import.meta.url).href,
  'hoch-karten': new URL('../../bilder/effekte/abend-hoch-karten.webp', import.meta.url).href,
  'hoch-maske': new URL('../../bilder/effekte/abend-hoch-maske.webp', import.meta.url).href,
  'hoch-lampen': new URL('../../bilder/effekte/abend-hoch-lampen.webp', import.meta.url).href,
  'hoch-gaeste': new URL('../../bilder/effekte/abend-hoch-gaeste.webp', import.meta.url).href,
  'bus': new URL('../../bilder/effekte/abend-bus.webp', import.meta.url).href,
  'wolken': new URL('../../bilder/effekte/abend-wolken.webp', import.meta.url).href,
}
