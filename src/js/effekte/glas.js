// Glasbruch: Der sichtbare Teil der Seite wird auf eine Glasscheibe gemalt. Sie bekommt einen Sprung, hält, birst und fällt. Dahinter steht der neue Zustand als echtes HTML.
//   const g = glas(el); g.brich(x, y, () => el.dataset.sorte = 4); g.heile(() => el.dataset.sorte = 1); g.stelle(.4); g.ende()
// Mit innen: true liegt die Ebene im Element selbst. Die Scherben bleiben dann in seinem Rahmen und wandern mit ihm mit (Titelbilder der Startseite).
// Der ganze Ablauf ist eine reine Funktion der Zeit t in Sekunden. Darum läuft er vorwärts, rückwärts und auf Scrollstellung.
import { buehne, programm, uebersetze, ziel, ruhe } from './buehne.js'
import { malen, vorbereiten } from './malen.js'

const TAU = Math.PI * 2, misch = (a, b, t) => a + (b - a) * t, klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), weich = (a, b, x) => { x = klemm((x - a) / (b - a)); return x * x * (3 - 2 * x) }

// ---------- Ablauf ----------
// Risse laufen, Atemzug, Bersten, Zeitlupe, Fall. TEMPO: wie schnell die Flugzeit gegenüber der Uhr läuft.
export const ZEIT = { riss: .11, bersten: .46, ende: 2.1 }
const TEMPO = [[.46, 1.25], [.55, 1.1], [.70, .19], [1.20, .14], [1.62, .82], [2.1, 1.1]], FEIN = 1 / 480, FLUG = [0]
// Rückwärts: die Stücke sammeln sich zügig, sitzen kurz auf Stoss, dann ziehen sich die Risse sichtbar zum Einschlag zurück
const RUECK = [[0, .30], [.11, .42], [.20, 1.5], [.42, 1.3], [.50, .75], [.70, 1.7], [1.2, 2.5], [1.7, 1.9], [2.1, 1.9]]
const kurve = (K, t) => { for (let i = 1; i < K.length; i++) if (t < K[i][0]) return misch(K[i - 1][1], K[i][1], weich(K[i - 1][0], K[i][0], t)); return K.at(-1)[1] }, tempo = t => t < ZEIT.bersten ? 0 : kurve(TEMPO, t), rueck = t => kurve(RUECK, t)
for (let i = 1; i <= ZEIT.ende / FEIN + 1; i++) FLUG[i] = FLUG[i - 1] + tempo(i * FEIN) * FEIN
const flug = t => { const k = klemm(t / FEIN, 0, FLUG.length - 1.001), i = k | 0; return misch(FLUG[i], FLUG[i + 1], k - i) }, FLUGENDE = flug(ZEIT.ende)

const wuerfel = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }

// ---------- Bruchbild ----------
// Zuerst laufen Strahlen vom Einschlag zum Rand. Jeder Keil wird weiter geteilt, quer (Ringe) oder längs (neue Strahlen), und je weiter weg, desto grösser bleiben die Stücke.
// Jeder Riss ist eine Gerade mit Anfang, Beginn und Tempo. Neue Risse beginnen immer an alten, wie bei echtem Glas.
function bruchbild(B, H, px, py, r, { fein, ecken }) {
  const saum = [], weit = Math.hypot(Math.max(px, B - px), Math.max(py, H - py)), lauf = weit / (ZEIT.riss * .7), breit = .2 * (Math.hypot(B, H) / weit) ** .55
  // Umriss, im Uhrzeigersinn von oben links, jede Ecke mit ihrem Radius
  ;[[0, 0, 1, 1, 2], [B, 0, -1, 1, 3], [B, H, -1, -1, 0], [0, H, 1, -1, 1]].forEach(([x, y, nx, ny, q], j) => { const e = Math.min(ecken[j], B / 2, H / 2); if (e < 1) { saum.push({ x, y }); return } for (let i = 0; i <= 6; i++) { const w = (q + i / 6) * TAU / 4; saum.push({ x: x + nx * e + Math.cos(w) * e, y: y + ny * e + Math.sin(w) * e }) } })
  // Vom Einschlag in Richtung w bis zum Rand
  const treff = w => { const c = Math.cos(w), s = Math.sin(w); let weg = 1e9; saum.forEach((a, i) => { const b = saum[(i + 1) % saum.length], dx = b.x - a.x, dy = b.y - a.y, n = c * dy - s * dx; if (Math.abs(n) < 1e-9) return; const u = ((a.x - px) * dy - (a.y - py) * dx) / n, v = ((a.x - px) * s - (a.y - py) * c) / n; if (u > 0 && v > -1e-6 && v < 1 + 1e-6) weg = Math.min(weg, u) }); return weg }

  // Strahlen: dichter dort, wo die Scheibe weit reicht
  const N = 240, summe = [0]; for (let i = 0; i < N; i++) summe.push(summe[i] + Math.sqrt(treff((i + .5) / N * TAU) + 30))
  const n = Math.round(10 + r() * 4), dreh = r(), winkel = Array.from({ length: n }, (_, i) => { const s = ((i + dreh + (r() - .5) * .8 + n) % n) / n * summe[N]; let k = 0; while (summe[k + 1] < s) k++; return (k + (s - summe[k]) / (summe[k + 1] - summe[k])) / N * TAU }).sort((a, b) => a - b)
  const risse = winkel.map(w => ({ x: px, y: py, dx: Math.cos(w), dy: Math.sin(w), t: r() * .006, v: lauf * (.72 + r() * .5), l: treff(w), an: -1, ab: 0 })) // an, ab: Riss, an dem dieser beginnt, und wie weit draussen
  saum.forEach(p => { p.w = (Math.atan2(p.y - py, p.x - px) + TAU) % TAU })
  const keile = winkel.map((w, i) => { const j = (i + 1) % n, bis = winkel[j] + (j <= i ? TAU : 0), an = q => { const s = treff(q); return { x: px + Math.cos(q) * s, y: py + Math.sin(q) * s } }
    return [{ x: px, y: py, k: i }, { ...an(w), k: -1 }, ...saum.map(p => ({ x: p.x, y: p.y, k: -1, w: p.w < w ? p.w + TAU : p.w })).filter(p => p.w > w + 1e-6 && p.w < bis - 1e-6).sort((a, b) => a.w - b.w), { ...an(winkel[j]), k: j }] })

  const wann = (k, p) => k < 0 ? ZEIT.bersten + .03 : risse[k].t + Math.hypot(p.x - risse[k].x, p.y - risse[k].y) / risse[k].v
  const mitte = v => { let a = 0, x = 0, y = 0; v.forEach((p, i) => { const q = v[(i + 1) % v.length], c = p.x * q.y - q.x * p.y; a += c; x += (p.x + q.x) * c; y += (p.y + q.y) * c }); return { a: Math.abs(a) / 2, x: x / 3 / a, y: y / 3 / a } }
  const stuecke = [], offen = keile.map(v => [v, 0])
  while (offen.length) {
    const [v, stufe] = offen.pop(), m = mitte(v), q = Math.hypot(m.x - px, m.y - py) || 1, ex = (m.x - px) / q, ey = (m.y - py) / q
    if (Math.sqrt(m.a) < (6 + q * breit) / fein * Math.exp((r() + r() - 1) * .95) || stufe > 16 || m.a < 30) { stuecke.push({ v, m }); continue }
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of v) { const a = (p.x - px) * ex + (p.y - py) * ey, b = (p.y - py) * ex - (p.x - px) * ey; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b) }
    // Quer oder längs: längliche Stücke, die zum Einschlag zeigen, dürfen stehen bleiben
    let ox, oy, w = Math.atan2(ey, ex)
    if ((a1 - a0) / (b1 - b0) > Math.exp((r() - .36) * 1.25)) { const l = Math.exp(misch(Math.log(Math.max(a0, a1 * .1)), Math.log(a1), .4 + r() * .26)); ox = px + ex * l; oy = py + ey * l; w += (r() - .5) * (r() < .3 ? 2.1 : .55) }
    else { const b = misch(b0, b1, .34 + r() * .32), a = (a0 + a1) / 2; ox = px + ex * a - ey * b; oy = py + ey * a + ex * b; w = Math.atan2(oy - py, ox - px) + Math.PI / 2 + (r() - .5) * .3 }
    const nx = Math.cos(w), ny = Math.sin(w), id = risse.length, A = [], C = [], enden = []
    v.forEach((p, i) => { const z = v[(i + 1) % v.length], dp = (p.x - ox) * nx + (p.y - oy) * ny, dz = (z.x - ox) * nx + (z.y - oy) * ny; (dp >= 0 ? A : C).push(p); if (dp >= 0 !== dz >= 0) { const s = dp / (dp - dz), x = { x: misch(p.x, z.x, s), y: misch(p.y, z.y, s) }; enden.push({ ...x, t: wann(p.k, x), k: p.k }); A.push({ ...x, k: dp >= 0 ? id : p.k }); C.push({ ...x, k: dp >= 0 ? p.k : id }) } })
    if (enden.length !== 2) { stuecke.push({ v, m }); continue }
    if (enden[1].t < enden[0].t) enden.reverse()
    // Einige späte Risse kriechen erst während des Atemzugs
    const [von, bis] = enden, l = Math.hypot(bis.x - von.x, bis.y - von.y), spaet = stufe > 1 && q > 80 && r() < .2, schluss = ZEIT.bersten - .04
    const t = Math.min(von.t + .001 + r() * .008 + (spaet ? .05 + r() * .2 : 0), schluss - .02), v0 = lauf * (.45 + r() * .5) * (spaet ? .1 : 1)
    risse.push({ x: von.x, y: von.y, dx: (bis.x - von.x) / l, dy: (bis.y - von.y) / l, t, v: Math.max(v0, l / (schluss - t)), l, an: von.k, ab: von.k < 0 ? 0 : Math.hypot(von.x - risse[von.k].x, von.y - risse[von.k].y) })
    offen.push([A, stufe + 1], [C, stufe + 1])
  }
  return { stuecke, risse, wann, mitte }
}

// Bruchbild samt Biegung: ruhiges Rauschen, für alle Nachbarn gleich, am Einschlag und am Rand null
function grundriss(B, H, px, py, saat, masse) {
  const r = wuerfel(saat), b = bruchbild(B, H, px, py, r, masse), gitter = Array.from({ length: 578 }, () => r() * 2 - 1), rausch = (x, y, o) => { const i = Math.floor(x), j = Math.floor(y), a = weich(0, 1, x - i), b = weich(0, 1, y - j), g = (m, n) => gitter[((m & 15) + (n & 15) * 17) + o * 289]; return misch(misch(g(i, j), g(i + 1, j), a), misch(g(i, j + 1), g(i + 1, j + 1), a), b) }
  return { ...b, r, bieg: p => { const q = Math.min(Math.hypot(p.x - px, p.y - py) * .055, 13), f = 1 / 150; return { x: p.x + rausch(p.x * f + 3, p.y * f, 0) * q * weich(0, 70, Math.min(p.x, B - p.x)), y: p.y + rausch(p.x * f, p.y * f + 7, 1) * q * weich(0, 70, Math.min(p.y, H - p.y)) } } }
}

// ---------- Sprung, der stehen bleibt ----------
// Dieselben Risse wie auf der Scheibe, gezeichnet auf eine 2D-Leinwand über dem echten HTML. Birst die Scheibe später mit derselben Saat am selben Ort, läuft der Bruch genau über diese Linien.
//   const b = sprungbild(breite, hoehe, x, y, saat); maleSprung(ctx, b, w => .03)   // w: Richtung vom Einschlag aus, Rückgabe: bis zu welcher Sekunde die Risse dort gelaufen sind
const JE = 7 // Werte je Messpunkt: x, y, Risszeit, Richtung vom Einschlag, Breite der Bruchfläche (sie steht schräg im Glas, darum sieht man sie als Band), Glanz, Weg auf dem Riss
export function sprungbild(B, H, px, py, saat, { fein = 1, ecken = [0, 0, 0, 0], dicke = klemm(Math.hypot(B, H) * .0062, 6, 11) } = {}) {
  const { stuecke, risse, bieg } = grundriss(B, H, px, py, saat, { fein, ecken }), z = wuerfel(saat ^ 0x51ed27), D = Math.max(B, H) * .5 + Math.min(B, H) * .62, auf = (q, s) => bieg({ x: q.x + q.dx * s, y: q.y + q.dy * s })
  const linien = risse.map(q => {
    const knoten = Array.from({ length: Math.ceil(q.l / 70) + 2 }, () => z()), schief = (z() + z() - 1) * dicke * .42, ph = z() * 6, lang = 90 + z() * 150, licht = Math.abs(q.dx * .62 - q.dy * .78), n = Math.max(1, Math.round(q.l / 9)), o = []
    for (let i = 0; i <= n; i++) { const s = q.l * i / n, p = auf(q, s), g = s / 70 | 0, r = misch(knoten[g], knoten[g + 1], weich(0, 1, s / 70 - g)); o.push(p.x, p.y, q.t + s / q.v, Math.atan2(p.y - py, p.x - px), ((p.x - B / 2) * -q.dy + (p.y - H / 2) * q.dx) / D * .34 * dicke + schief * Math.sin(s / lang + ph), klemm(r * r * (.3 + 1.15 * licht)), s) }
    return { nx: -q.dy, ny: q.dx, l: q.l, an: q.an, ab: q.ab, o }
  })
  // Rundherum gerissene Stücke liegen nicht mehr ganz flach: jedes spiegelt ein wenig anders
  const flaechen = stuecke.map(({ v, m }) => { const form = new Path2D(), rand = []; v.forEach((a, i) => {
    const b = v[(i + 1) % v.length], q = risse[a.k]; if (!i) { const p = bieg(a); form.moveTo(p.x, p.y) }
    if (q) { const s0 = Math.hypot(a.x - q.x, a.y - q.y), s1 = Math.hypot(b.x - q.x, b.y - q.y), k = Math.ceil(Math.abs(s1 - s0) / 27); rand.push(a.k, Math.max(s0, s1)); for (let j = 1; j < k; j++) { const p = auf(q, misch(s0, s1, j / k)); form.lineTo(p.x, p.y) } }
    const p = bieg(b); form.lineTo(p.x, p.y) }); form.closePath()
    return { form, rand, x: m.x, y: m.y, ton: (z() + z() - 1) * (1 - .55 * weich(50, 220, Math.sqrt(m.a))), w: z() * TAU, hell: misch(.34, .13, weich(30, 130, Math.sqrt(m.a))) } })
  // Zerriebenes Glas am Einschlag
  const mehl = Array.from({ length: 46 }, () => { const w = z() * TAU, r = 1 + 15 * z() ** 1.7, g = 1 + 3.4 * z() ** 2, u = z() * TAU, form = new Path2D(); for (let i = 0; i < 3; i++) form[i ? 'lineTo' : 'moveTo'](px + Math.cos(w) * r + Math.cos(u + i * 2.1) * g, py + Math.sin(w) * r + Math.sin(u + i * 2.1) * g * .7); return { form, k: .35 + .6 * z() } })
  return { B, H, px, py, saat, linien, flaechen, mehl }
}
// Wie weit jeder Riss gelaufen ist. Er beginnt erst, wenn der Riss da ist, an dem er hängt
export function reichweite(bild, bis) {
  const weit = new Float32Array(bild.linien.length); bild.linien.forEach(({ an, ab, o }, i) => {
    if (an >= 0 && weit[an] < ab - 1) return; let s = 0
    for (let k = JE; k < o.length; k += JE) { const T = bis(o[k + 3]), t0 = o[k - JE + 2], t1 = o[k + 2]; if (T >= t1) { s = o[k + 6]; continue } if (T > t0) s = misch(o[k - 1], o[k + 6], (T - t0) / (t1 - t0)); break } weit[i] = s }); return weit
}
// Ohne «vorher» entsteht das ganze Bild samt feinen Spitzen, mit «vorher» kommt nur dazu, was seither gerissen ist. Gibt die Reichweite zurück
export function maleSprung(x, bild, bis, { vorher = null } = {}) {
  const weit = reichweite(bild, bis), faecher = n => Array.from({ length: n }, () => new Path2D()), dunkel = faecher(4), hell = faecher(12), rueck = faecher(5), grat = faecher(6), in_ = (l, k) => l[Math.min(l.length - 1, k * l.length | 0)], da = (f, w) => { for (let i = 0; i < f.rand.length; i += 2) if (w[f.rand[i]] < f.rand[i + 1] - 1) return false; return true }
  x.save(); x.lineCap = 'butt'; x.lineJoin = 'round'
  for (const f of bild.flaechen) if (da(f, weit) && !(vorher && da(f, vorher))) { x.fillStyle = f.ton > 0 ? `rgba(255,255,255,${f.ton * .2})` : `rgba(40,22,0,${-f.ton * .13})`; x.fill(f.form) }
  bild.linien.forEach(({ nx, ny, l, o }, i) => {
    const e = weit[i], v = vorher ? vorher[i] : 0; if (e <= v) return; const fertig = e > l - 1
    for (let k = JE; k < o.length && o[k - 1] < e; k += JE) {
      if (o[k + 6] <= v) continue; const a = k - JE, u = klemm((e - o[a + 6]) / (o[k + 6] - o[a + 6])), s = fertig || vorher ? 1 : klemm((e - o[a + 6]) / 64), s1 = fertig || vorher ? 1 : klemm((e - o[k + 6]) / 64)
      const x0 = o[a], y0 = o[a + 1], x1 = misch(x0, o[k], u), y1 = misch(y0, o[k + 1], u), b0 = o[a + 4] * s, b1 = o[k + 4] * s1, ax = x0 + nx * b0, ay = y0 + ny * b0, cx = x1 + nx * b1, cy = y1 + ny * b1, g = o[k + 5]
      for (const p of [in_(dunkel, s * .99), g > .1 && in_(hell, klemm((g - .1) * 1.4) * s)]) if (p) { p.moveTo(x0, y0); p.lineTo(x1, y1); p.lineTo(cx, cy); p.lineTo(ax, ay); p.closePath() }
      let p = in_(rueck, s * .99); p.moveTo(ax, ay); p.lineTo(cx, cy); p = in_(grat, klemm(.3 + g) * s); p.moveTo(x0, y0); p.lineTo(x1, y1)
    }
  })
  dunkel.forEach((p, i, l) => { x.fillStyle = `rgba(34,20,4,${.30 * (i + 1) / l.length})`; x.fill(p) })
  hell.forEach((p, i, l) => { x.fillStyle = `rgba(255,255,255,${.95 * (i + .5) / l.length})`; x.fill(p) })
  rueck.forEach((p, i, l) => { x.strokeStyle = `rgba(26,14,2,${.72 * (i + 1) / l.length})`; x.lineWidth = .5 + .45 * (i + 1) / l.length; x.stroke(p) })
  grat.forEach((p, i, l) => { x.strokeStyle = `rgba(255,255,255,${(i + 1) / l.length})`; x.lineWidth = .6 + .5 * (i + 1) / l.length; x.stroke(p) })
  if (!vorher || !vorher.some(w => w > 14)) if (weit.some(w => w > 14)) for (const m of bild.mehl) { x.fillStyle = `rgba(255,255,255,${m.k})`; x.fill(m.form) }
  x.restore(); return weit
}
// Glanzlichter auf stehenden Rissen, für eine zweite Leinwand. lx, ly: Ort der Lampe
export function maleGlanz(x, bild, weit, lx, ly, { radius = 420 } = {}) {
  const N = 7, lage = Array.from({ length: N }, () => new Path2D()); x.save(); x.lineCap = 'round'
  for (const f of bild.flaechen) { const dx = lx - f.x, dy = ly - f.y, d = Math.hypot(dx, dy) || 1; if (d > radius * 1.5) continue; const k = weich(.72, 1, (dx * Math.cos(f.w) + dy * Math.sin(f.w)) / d) * (1 - weich(radius * .3, radius * 1.5, d)); if (k < .04) continue; let da = true; for (let i = 0; i < f.rand.length; i += 2) if (weit[f.rand[i]] < f.rand[i + 1] - 1) { da = false; break } if (da) { x.fillStyle = `rgba(255,255,255,${f.hell * k})`; x.fill(f.form) } }
  bild.linien.forEach(({ nx, ny, o }, i) => { const e = weit[i]; if (e <= 0) return
    for (let k = JE; k < o.length && o[k - 1] < e; k += JE) { const dx = lx - o[k], dy = ly - o[k + 1], d = Math.hypot(dx, dy) || 1; if (d > radius) continue; const h = Math.abs(dx * nx + dy * ny) / d, g = weich(.86, 1, h) * (1 - weich(radius * .2, radius, d)) * (.4 + o[k + 5]); if (g < .06) continue; const p = lage[Math.min(N - 1, g * N | 0)], a = k - JE; p.moveTo(o[a], o[a + 1]); p.lineTo(o[k], o[k + 1]) } })
  lage.forEach((p, i) => { const k = (i + 1) / N; x.strokeStyle = `rgba(255,255,255,${.2 * k})`; x.lineWidth = 4 * k; x.stroke(p); x.strokeStyle = `rgba(255,255,255,${k})`; x.lineWidth = .6 + 1.1 * k; x.stroke(p) }); x.restore()
}

// ---------- Körper ----------
// Je Eckpunkt: x, y, Tiefe (0 vorn, -1 hinten), Nummer | Aussennormale, Abstand zur Kante, Risszeit | Teil
const SP = 9, TX = 5
let V = new Float32Array(SP * 90000), I = new Uint32Array(260000)
function koerper(B, H, px, py, saat, { fein, ecken, dicke, D, W, HS, links, oben, splitter }) {
  const { stuecke, risse, wann, mitte, r, bieg } = grundriss(B, H, px, py, saat, { fein, ecken }), S = [], M = Math.hypot(B, H)
  // Punkte, die auf demselben Riss liegen, müssen beide Nachbarn kennen, sonst blitzt die Fuge
  const linie = risse.map(() => []); for (const { v } of stuecke) v.forEach((p, i) => { if (p.k >= 0) linie[p.k].push(p); const k = v.at(i - 1).k; if (k >= 0) linie[k].push(p) })
  const umriss = v => { const o = []; v.forEach((a, i) => { const b = v[(i + 1) % v.length], l = Math.hypot(b.x - a.x, b.y - a.y); if (l < 1e-6) return; const dx = (b.x - a.x) / l, dy = (b.y - a.y) / l, z = [[0, a]], q = risse[a.k]
    if (q) { for (const p of linie[a.k]) { const s = (p.x - a.x) * dx + (p.y - a.y) * dy; if (s > 1e-4 && s < l - 1e-4) z.push([s, p]) } const s0 = (a.x - q.x) * q.dx + (a.y - q.y) * q.dy, s1 = (b.x - q.x) * q.dx + (b.y - q.y) * q.dy; for (let g = Math.ceil(Math.min(s0, s1) / 27) * 27; g < Math.max(s0, s1); g += 27) { const s = Math.abs(g - s0); if (s > .5 && s < l - .5) z.push([s, { x: q.x + q.dx * g, y: q.y + q.dy * g }]) } }
    z.sort((m, n) => m[0] - n[0]); z.forEach(([, p], j) => { if (!j || Math.hypot(p.x - z[j - 1][1].x, p.y - z[j - 1][1].y) > 1e-5) o.push({ ...bieg(p), roh: p, k: a.k, i, t: wann(a.k, p) }) }) }); return o }

  let nv = 0, ni = 0; const teile = [], hinten = [], schreib = (x, y, z, nr, kx, ky, ab, t, teil) => { const k = nv * SP; V[k] = x; V[k + 1] = y; V[k + 2] = z; V[k + 3] = nr; V[k + 4] = kx; V[k + 5] = ky; V[k + 6] = ab; V[k + 7] = t; V[k + 8] = teil; return nv++ }
  const platz = () => { if (nv * SP > V.length - 9000) { const n = new Float32Array(V.length * 1.6 | 0); n.set(V); V = n } if (ni > I.length - 6000) { const n = new Uint32Array(I.length * 1.6 | 0); n.set(I); I = n } }
  function baue(o, nr) { // o: Umriss im Uhrzeigersinn
    platz(); const n = o.length, c = mitte(o), von = [ni, hinten.length]; let innen = 1e9
    const kn = o.map((p, i) => { const q = o[(i + 1) % n], l = Math.hypot(q.x - p.x, q.y - p.y) || 1, nx = (q.y - p.y) / l, ny = (p.x - q.x) / l; innen = Math.min(innen, Math.abs((c.x - p.x) * nx + (c.y - p.y) * ny)); return { x: nx, y: ny } })
    const saum = Math.min(dicke * .9, innen * .45), glatt = i => { const a = kn.at(i - 1), b = kn[i]; if (o.at(i - 1).i !== o[i].i) return b; const x = a.x + b.x, y = a.y + b.y, l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l } }
    const ein = o.map((p, i) => { const a = kn.at(i - 1), b = kn[i], f = saum / Math.max(.12, 1 + a.x * b.x + a.y * b.y); return { x: p.x - (a.x + b.x) * f, y: p.y - (a.y + b.y) * f } })
    const mv = schreib(c.x, c.y, 0, nr, 0, 0, innen, 9, 0), mh = schreib(c.x, c.y, -1, nr, 0, 0, innen, 9, 3), vi = ein.map(p => schreib(p.x, p.y, 0, nr, 0, 0, saum, 9, 0)), vh = o.map(p => schreib(p.x, p.y, -1, nr, 0, 0, 0, 9, 3))
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, p = o[i], q = o[j], a = glatt(i), b = o[j].i === p.i ? glatt(j) : kn[i], t0 = p.t, t1 = p.k < 0 ? p.t : wannAn(p, q), k = kn[i]
      const r0 = schreib(ein[i].x, ein[i].y, 0, nr, k.x, k.y, saum, t0, 1), r1 = schreib(ein[j].x, ein[j].y, 0, nr, k.x, k.y, saum, t1, 1), r2 = schreib(p.x, p.y, 0, nr, k.x, k.y, 0, t0, 1), r3 = schreib(q.x, q.y, 0, nr, k.x, k.y, 0, t1, 1)
      const w0 = schreib(p.x, p.y, 0, nr, a.x, a.y, 0, t0, 2), w1 = schreib(q.x, q.y, 0, nr, b.x, b.y, 0, t1, 2), w2 = schreib(p.x, p.y, -1, nr, a.x, a.y, 0, t0, 2), w3 = schreib(q.x, q.y, -1, nr, b.x, b.y, 0, t1, 2)
      I[ni++] = mv; I[ni++] = vi[i]; I[ni++] = vi[j]; I[ni++] = r0; I[ni++] = r2; I[ni++] = r3; I[ni++] = r0; I[ni++] = r3; I[ni++] = r1
      hinten.push(w0, w2, w3, w0, w3, w1, mh, vh[j], vh[i])
    }
    teile.push(von[0], ni - von[0], von[1], hinten.length - von[1])
  }
  const wannAn = (p, q) => wann(p.k, q.roh)

  // Startwerte je Scherbe: Mitte, Grösse, «rundherum gerissen» | Geschwindigkeit, Verzug | Drehachse, Drehtempo | Versatz im Riss, Drehung im Riss, Art | Kippen im Riss, Zufall, Schwere
  const G = HS * 3.7, kipp = (s = 1) => (r() + r() - 1) * s
  function start(c, R, voll, art) {
    const x = c.x - px, y = c.y - py, q = Math.hypot(x, y) || 1, ex = x / q, ey = y / q, nah = Math.exp(-((q / (.34 * M)) ** 2)), klein = 1 - weich(8, 120, R), v = D * 2.5
    const flieger = art < 1 && R > 34 && r() < .16 ? 1.7 : 1
    const vz = v * (.2 + .56 * nah) * (.4 + 1.05 * r()) * flieger * (1 + klein * .25), vr = v * (.05 + .26 * nah) * (.4 + r() * 1.1), vx = ex * vr + kipp(v * .07), vy = ey * vr + kipp(v * .07) - v * .035
    // Die innere Kante wird zuerst gestossen, darum kippt jedes Stück nach aussen
    let ax = -ey + kipp(.75), ay = ex + kipp(.75), az = kipp(.6); const al = Math.hypot(ax, ay, az) || 1, w = (4 + 12 * r() ** 1.6) * (.6 + 1.1 * klein) * (r() < .12 ? -1 : 1), k = 2.6 / Math.max(14, R)
    S.push(c.x, c.y, R, voll, vx, vy, vz, Math.min(.075, q / 14000) + r() * .012, ax / al, ay / al, az / al, w, kipp(1.5), kipp(1.5), kipp(.9) * k, art, kipp(1.6) * k, kipp(1.6) * k, r(), 1)
  }
  let nr = 0
  for (const { v } of stuecke) { const o = umriss(v), c = mitte(o), R = Math.max(...o.map(p => Math.hypot(p.x - c.x, p.y - c.y))), voll = Math.max(...o.map((p, i) => p.k < 0 ? 0 : wannAn(p, o[(i + 1) % o.length])), 0); start(c, R, voll, 0); baue(o, nr++) }
  // Klare Splitter und Glaskörner: springen beim Bersten aus den Rissen
  for (let i = 0; i < splitter; i++) {
    const q = risse[Math.min(risse.length - 1, r() * risse.length * (.35 + .65 * r()) | 0)], weg = Math.min(...[r(), r()]) * 260, x = klemm(q.x + q.dx * weg, 4, B - 4), y = klemm(q.y + q.dy * weg, 4, H - 4), R = i < 9 ? 34 + 60 * r() : i % 3 ? 1.4 + 3.4 * r() ** 2 : 5 + 17 * r() ** 2, n = r() < .55 ? 3 : 4, w0 = r() * TAU, lang = .35 + r() * .5, wl = r() * TAU
    const o = Array.from({ length: n }, (_, k) => { const w = w0 + (k + (r() - .5) * .6) / n * TAU, l = R * (.7 + r() * .5), u = Math.cos(w) * l, z = Math.sin(w) * l * lang; return { x: x + u * Math.cos(wl) - z * Math.sin(wl), y: y + u * Math.sin(wl) + z * Math.cos(wl), k: -1, i: k, t: 0 } })
    start({ x, y }, R, 0, 1); baue(o, nr++)
  }
  // Glasstaub, der schon beim Einschlag wegspritzt
  for (let i = 0; i < splitter * .16; i++) {
    const w = r() * TAU, l = 3 + 16 * r(), x = px + Math.cos(w) * l, y = py + Math.sin(w) * l, R = 1 + 2.6 * r() ** 2, u = r() * TAU, k = S.length
    start({ x, y }, R, 0, 2); S[k + 4] = Math.cos(w) * HS * (.1 + .75 * r() ** 2); S[k + 5] = Math.sin(w) * HS * (.1 + .75 * r() ** 2) - HS * .22 * r(); S[k + 6] = D * (.1 + .55 * r()); S[k + 7] = r() * .05
    baue([0, 1, 2].map(j => ({ x: x + Math.cos(u + j * 2.1) * R, y: y + Math.sin(u + j * 2.1) * R, k: -1, i: j, t: 0 })), nr++)
  }
  const h0 = ni; for (let i = 0; i < hinten.length; i++) { if (ni >= I.length) platz(); I[ni++] = hinten[i] }

  const daten = new Float32Array(S)
  // Ein paar grosse Stücke fliegen in der Zeitlupe dicht am Auge vorbei. Gewählt wird, wer es am leichtesten dorthin schafft.
  const ph = flug(.96), frei = []; for (let i = 0; i < stuecke.length; i++) { const R = S[i * 20 + 2]; if (R > M * .038 && R < Math.min(M * .12, Math.min(W, HS) * .17)) frei.push(i) }
  for (const [ox, oy] of [[.10, .80], [.90, .20], [.30, .02], [.66, 1.02], [.0, .30]]) {
    const z = D * (.5 + .2 * r()), p = D / (D - z), zx = W / 2 + ((ox + kipp(.07)) * W - W / 2) / p - links, zy = HS / 2 + ((oy + kipp(.07)) * HS - HS / 2) / p - oben; let bester = -1, mass = 1.15
    frei.forEach((i, n) => { const k = i * 20, l = Math.hypot(zx - S[k], zy - S[k + 1]) / z * (.9 + .2 * r()); if (l < mass) { mass = l; bester = n } })
    if (bester < 0) continue; const [i] = frei.splice(bester, 1), k = i * 20, u = ph - S[k + 7], zug = zugVon(S[k + 2]), weg = (1 - Math.exp(-zug * u)) / zug; daten[k + 4] = (zx - S[k]) / weg; daten[k + 5] = (zy - S[k + 1] - G * u * u / 2) / weg; daten[k + 6] = z / weg; daten[k + 11] *= .55
  }
  // Am Schluss muss alles aus dem Bild sein: wer noch zu sehen wäre, fällt schneller
  for (let i = 0; i < nr; i++) {
    const k = i * 4 * TX, R = S[k + 2], tau = FLUGENDE - S[k + 7] + (S[k + 15] > 1 ? ZEIT.bersten : 0), zug = zugVon(R), weg = (1 - Math.exp(-zug * tau)) / zug, z = daten[k + 6] * weg, p = D / Math.max(1, D - z), g0 = G * (.92 + .16 * S[k + 18]); daten[k + 19] = g0; if (z > D * .97) continue
    const x = W / 2 + (links + S[k] + daten[k + 4] * weg - W / 2) * p, rp = (R + dicke) * p * 1.1; if (x + rp < 0 || x - rp > W) continue
    const soll = HS / 2 + (HS / 2 + rp) / p - (oben + S[k + 1] + daten[k + 5] * weg), g = 2 * soll / tau / tau; daten[k + 19] = Math.max(g0, g)
  }
  return { nv, ni, nr, daten, teile, h0, B, H, px, py, schattig: h0, zahl: { stuecke: stuecke.length, risse: risse.length } }
}
const zugVon = R => 2.4 + 3.2 * (1 - weich(6, 110, R)) // Luftwiderstand, gleich wie im Vertex-Shader

// ---------- Shader ----------
const VS = `#version 300 es
precision highp float; precision highp sampler2D;
#define BERSTEN ${ZEIT.bersten}
layout(location=0) in vec4 aOrt; layout(location=1) in vec4 aKante; layout(location=2) in float aTeil;
uniform sampler2D tStueck;
uniform vec4 uBild;  // Fenster, Augabstand, Glasdicke
uniform vec4 uFeld;  // Scheibe im Fenster
uniform vec4 uUhr;   // t, Flugzeit, Flugzeit je Belichtung, Druck
uniform vec4 uStoss; // Einschlag, Weite und Höhe der Wölbung
uniform vec4 uLinse; // Proben, Blende, Schärfeebene, Art: 0 scharf, 1 nah, 2 Schatten
uniform vec4 uLampe; // Ort, Halbmesser
out vec3 vOrt, vAuge, vWelt; out vec4 vKante; flat out vec4 vArt; flat out mat3 vR; flat out vec2 vGew, vMitte;
mat3 dreh(vec3 a, float w) { float s = sin(w), c = cos(w); vec3 q = a*(1. - c); return mat3(q.x*a.x + c, q.x*a.y + s*a.z, q.x*a.z - s*a.y, q.y*a.x - s*a.z, q.y*a.y + c, q.y*a.z + s*a.x, q.z*a.x + s*a.y, q.z*a.y - s*a.x, q.z*a.z + c); }
void main() {
  int nr = int(aOrt.w + .5); vec4 a = texelFetch(tStueck, ivec2(0, nr), 0), b = texelFetch(tStueck, ivec2(1, nr), 0), c = texelFetch(tStueck, ivec2(2, nr), 0), e = texelFetch(tStueck, ivec2(3, nr), 0), f = texelFetch(tStueck, ivec2(4, nr), 0);
  float i = float(gl_InstanceID), n = uLinse.x, t = uUhr.x, D = uBild.z, d = min(uBild.w*mix(.45, 1., smoothstep(10., 95., a.z)), a.z*.8);
  vec2 o = sqrt((i + .5)/n)*vec2(cos(i*2.39996), sin(i*2.39996));               // Ort auf Linse oder Lampe
  float ph = max(0., uUhr.y + uUhr.z*(n > 1.5 ? fract(i*.618 + .5) - .5 : 0.) - b.w + (e.w > 1.5 ? min(t, BERSTEN) : 0.));
  // Riss: ein kurzer Ruck, sobald rundherum alles gerissen ist. Danach wölbt sich die Scheibe und zittert.
  float x = max(0., t - a.w)*46., ruck = 1. - exp(-x)*cos(x*.9), z2 = uStoss.z*uStoss.z; vec2 ab = a.xy - uStoss.xy;
  float bauch = uStoss.w*uUhr.w*exp(-dot(ab, ab)/z2); vec2 neig = ab*2.*bauch/z2; vec3 dw = vec3(-neig.y, neig.x, 0.) + vec3(f.xy, e.z)*ruck*(1. + 1.4*uUhr.w);
  float zit = uUhr.w*uUhr.w*uUhr.w*.7; dw.xy += zit*.012*sin(vec2(t*210. + f.z*50., t*177. + f.z*90.));
  // Flug: Stoss mit Luftwiderstand, dazu die Schwerkraft
  float k = 2.4 + 3.2*(1. - smoothstep(6., 110., a.z)), weg = (1. - exp(-k*ph))/k, l = length(dw);
  mat3 R = dreh(c.xyz, c.w*(1. - exp(-1.1*ph))/1.1); if (l > 1e-7) R = R*dreh(dw/l, l);
  vec3 m = vec3(a.xy + e.xy*ruck*(1. + 1.2*uUhr.w), bauch) + b.xyz*weg + vec3(0., .5*f.w*ph*ph, 0.);
  vec3 X = m + R*vec3(aOrt.xy - a.xy, (aOrt.z + .5)*d); X.z -= .5*d;
  if (l < 1e-7 && ph <= 0. && ruck == 0.) X = vec3(aOrt.xy, aOrt.z*d);
  X.xy += uFeld.xy; m.xy += uFeld.xy; bool fort = e.w > .5 && ph <= 0.;
  vGew = vec2(1.); vMitte = a.xy;
  if (uLinse.w > 1.5) { // Schatten: von jedem Punkt der Lampe auf die Seite geworfen
    vec3 L = vec3(uLampe.xy + o*uLampe.w, uLampe.z); float zp = -26.; vec2 q = L.xy + (X.xy - L.xy)*(L.z - zp)/max(1., L.z - X.z);
    vGew.x = (e.w > .5 ? .35 : 1.)/n; gl_Position = fort || X.z > L.z*.8 ? vec4(2., 2., 2., 1.) : vec4(q.x/uBild.x*2. - 1., 1. - q.y/uBild.y*2., 0., 1.); return;
  }
  float zs = uLinse.z, naehe = smoothstep(zs, zs + .1*D, m.z);
  if (uLinse.w > .5) { fort = fort || naehe <= 0.; vGew.x = naehe*(1. - smoothstep(.66*D, .92*D, m.z))/n; X.xy -= o*uLinse.y*max(0., X.z - zs)/(D - zs); } else fort = fort || naehe >= 1.;
  float w = D - X.z, nahe = .04*D, fern = 3.*D; vec2 h = uBild.xy*.5;
  gl_Position = fort ? vec4(2., 2., 2., 1.) : vec4((X.x - h.x)/h.x*D, (h.y - X.y)/h.y*D, (fern + nahe)/(fern - nahe)*w - 2.*fern*nahe/(fern - nahe), w);
  vOrt = vec3(aOrt.xy, aOrt.z*d); vWelt = X; vAuge = (X - vec3(h, D))*R; vKante = aKante; vR = R; vArt = vec4(aTeil, min(e.w, 1.), f.z, ruck); vGew.y = d;
}`

const FS = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D tSeite, tHinten, tKorn, tSchatten;
uniform vec4 uBild, uFeld, uUhr, uStoss; uniform vec3 uTon; uniform vec4 uRings; uniform float uFlug; // Rings: Farbe neben dem Element, w 1 falls es kleiner als das Fenster ist. Flug: 0 dicht beisammen bis 1 frei
in vec3 vOrt, vAuge, vWelt; in vec4 vKante; flat in vec4 vArt; flat in mat3 vR; flat in vec2 vGew, vMitte;
out vec4 aus;
const vec3 LICHT = normalize(vec3(-.48, -.62, .66));
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
float fresnel(float c, float f0) { float x = 1. - clamp(c, 0., 1.); return f0 + (1. - f0)*x*x*x*x*x; }
// Leuchte: weiches Rechteck am Himmel des Studios
float leuchte(vec3 o, vec3 r, vec3 d, vec3 u, vec2 g, float w) { float z = dot(r, d); if (z < .02) return 0.; vec3 v = cross(d, u); o += r*(1. - dot(o, d))/z; vec2 p = vec2(dot(o, u), dot(o, v)), q = 1. - smoothstep(g - w, g + w, abs(p)); return q.x*q.y*(.5 + .5*clamp(p.x/g.x, -1., 1.)); }
vec3 hinten(vec2 q, float l) { vec2 u = (q - uFeld.xy)/uFeld.zw; float sprung = textureSize(tHinten, 0).x < textureSize(tSeite, 0).x ? 1. : 0.; vec3 c = lin(textureLod(tHinten, clamp(u, .002, .998), max(0.,l - sprung)).rgb); if (u != clamp(u, 0., 1.)) c = mix(c, uRings.rgb, uRings.w); return c*(1. - .55*textureLod(tSchatten, vec2(q.x/uBild.x, 1. - q.y/uBild.y), 0.).a); }
// Hinter klaren Stücken liegt bis zum Bersten noch die alte Scheibe
vec3 dahinter(vec2 q, float l) { return uFlug < .3 ? lin(textureLod(tSeite, (q - uFeld.xy)/uFeld.zw, l).rgb) : hinten(q, l); }
vec3 raum(vec3 r, vec3 p, float grob) {
  float ob = .5 - .5*r.y; vec3 o = (p - vec3(uBild.xy*.5, 0.))/(uBild.z*1.7), c = mix(vec3(.022, .024, .03), vec3(.30, .33, .37), ob*ob*ob) + vec3(.9, .92, 1.)*.5*smoothstep(.35, 1., dot(r, vec3(-.52, -.60, .61)));
  c += vec3(1., .975, .93)*7.*(leuchte(o, r, normalize(vec3(-.56, -.60, .57)), normalize(vec3(.73, -.68, 0.)), vec2(.20, .55), .012 + grob) + .8*leuchte(o, r, normalize(vec3(-.36, -.79, .50)), normalize(vec3(.73, -.68, 0.)), vec2(.035, .55), .010 + grob));
  c += vec3(.90, .96, 1.)*7.*leuchte(o, r, normalize(vec3(.88, -.10, .46)), normalize(vec3(.46, .25, -.85)), vec2(.09, .8), .012 + grob);
  c += vec3(1., .98, .95)*4.*leuchte(o, r, normalize(vec3(.12, .84, .53)), normalize(vec3(.9, -.3, .3)), vec2(.7, .07), .02 + grob);
  if (r.z < -.03) { float s = (p.z + 26.)/-r.z; vec2 q = p.xy + r.xy*s; vec2 in01 = smoothstep(vec2(-60.), vec2(40.), q)*(1. - smoothstep(uBild.xy - 40., uBild.xy + 60., q)); c = mix(c, hinten(q, 2. + grob*20.), in01.x*in01.y*(1. - smoothstep(-.12, -.03, r.z))); }
  return c;
}
void main() {
  float teil = vArt.x, d = vGew.y, t = uUhr.x, offen = smoothstep(0., .012, t - vKante.w), regung = clamp(vArt.w, 0., 1.), D = uBild.z;
  vec3 v = normalize(vAuge), c; vec2 g = 1./uFeld.zw, kn = vKante.xy, gx = dFdx(vOrt.xy)*g, gy = dFdy(vOrt.xy)*g, laengs = vec2(-kn.y, kn.x);
  float zuf = vArt.z; vec3 N = vR[2]; bool klar = vArt.y > .5;
  vec4 korn = texture(tKorn, vec2(dot(vOrt.xy, laengs)*.0012 + zuf, vOrt.z*.0035 + vKante.z*.002 + zuf*7.));
  vec2 welle = (textureLod(tKorn, vOrt.xy*.00009 + zuf*3., 0.).xy - .5)*.03*regung;
  float licht = (.36 + .82*max(0., dot(N, LICHT)))/(.36 + .82*LICHT.z);
  if (teil < 1.5 && !klar) { // Vorderseite: der Blick geht durchs Glas auf den Druck dahinter
    vec3 n = normalize(vec3(welle, 1.)), T = refract(v, n, .66), T0 = refract(normalize(vec3(vOrt.xy + uFeld.xy - uBild.xy*.5, -D)), vec3(0., 0., 1.), .66);
    float sb = d/-T.z, ab = dot(T.xy, kn), sw = teil > .5 && ab > 1e-4 ? vKante.z/ab : 1e4, wand = 0.; vec2 q = vOrt.xy + T.xy*sb - T0.xy*d/-T0.z;
    if (sw < sb && offen > 0.) { float w = ab*(sb - sw); wand = offen*smoothstep(0., .9, w); q -= kn*2.*w; } // trifft zuerst die Bruchfläche und spiegelt sich dort
    vec3 druck = lin(textureGrad(tSeite, q*g, gx, gy).rgb); licht *= 1. + (zuf - .5)*.16*regung*(1. - .5*uFlug);
    float F = fresnel(-dot(v, n), .043)*regung; c = druck*licht*(1. - F);
    if (wand > 0.) { vec3 r = vR*normalize(vec3(kn + laengs*(korn.x - .5)*.7, -.25 + (korn.y - .5)*.9)); c = mix(c, c*.62 + raum(r, vWelt, .10)*vec3(.80, .95, .90)*(.10 + .16*uFlug), wand); }
    // Haarriss: je nach Lage zum Licht silbern oder dunkel, nie gleichmässig
    if (teil > .5) { float strich = (1. - smoothstep(.25, 1.15, vKante.z))*offen, blitz = exp(-max(0., t - vKante.w)*26.); vec3 r = vR*normalize(vec3(kn*1.1 + laengs*(korn.z - .5)*.9, .8)); c = mix(c, c*.35 + raum(r, vWelt, .16)*(.22 + .5*korn.w) + blitz*.9, strich*(.75 + .25*korn.y)); }
    float mehl = exp(-dot(vOrt.xy - uStoss.xy, vOrt.xy - uStoss.xy)/420.)*regung; c = mix(c, vec3(.86)*licht, mehl*smoothstep(.25, .75, texture(tKorn, vOrt.xy*.006).x)*.85);
    c += F*raum(vR*reflect(v, n), vWelt, 0.);
  } else if (teil > 1.5 && teil < 2.5) { // Kante: Licht läuft im Glas, trifft den Druck und tritt hier wieder aus
    float h = clamp(-vOrt.z/d, 0., 1.), eng = mix(.18, 1., uFlug); // 0 vorn bis 1 hinten
    vec4 rippe = texture(tKorn, vec2(dot(vOrt.xy, laengs)*.0045 + h*.03 + zuf, zuf*5. + h*.006)); // Muschelbruch: feine Rippen quer zur Kante
    vec3 n = normalize(vec3(kn + laengs*(rippe.x - .5)*.55, (korn.y - .5)*.7 + (h - .5)*.45)), T = refract(v, n, .66); if (dot(T, T) < .5) T = v;
    float s = T.z < 0. ? (vOrt.z + d)/max(.05, -T.z) : (d - vOrt.z)/max(.05, T.z), F = fresnel(-dot(v, n), .06); vec2 q = vOrt.xy + T.xy*min(s, 5.*d);
    vec3 nw = vR*n, innen = klar ? dahinter(vWelt.xy + (vR*T).xy*90., 3.) : lin(textureLod(tSeite, q*g, 3.5).rgb);
    float hell = pow(clamp(.34 + .66*dot(nw, LICHT) + .22*(rippe.y - .5), 0., 1.), 1.6), fase = 1. - smoothstep(.3/d, 1.3/d, h) + .8*smoothstep(1. - 1.2/d, 1. - .3/d, h);
    vec3 regen = .5 + .5*cos(6.2832*(rippe.w*.55 + h*.4 + vec3(0., .33, .67))), gruen = mix(vec3(.018, .052, .045), vec3(.80, .97, .92)*mix(vec3(1.), regen*1.5, .22), hell);
    c = (gruen*(.75 + .5*rippe.z) + innen*vec3(.30, .44, .39)*(.25 + .75*hell) + fase*(.10 + .55*hell)*vec3(.95, 1., .98))*eng + F*raum(vR*reflect(v, n), vWelt, .05)*eng;
  } else if (!klar) { // Rückseite: dunkel getöntes Glas, der Druck schimmert spiegelverkehrt durch
    vec3 n = normalize(vec3(welle*1.4, -1.)); float F = fresnel(-dot(v, n), .06); vec3 druck = lin(textureLod(tSeite, vOrt.xy*g, 1.5).rgb);
    c = uTon*(.5 + .8*max(0., dot(-N, LICHT))) + mix(vec3(dot(druck, vec3(.3, .59, .11))), druck, .6)*(.012 + uTon*.8) + F*raum(vR*reflect(v, n), vWelt, 0.);
  } else { // klarer Splitter: die neue Seite dahinter, vom Keil verschoben
    float s = teil < 1.5 ? 1. : -1.; vec3 n = normalize(vec3(welle*3. + (vec2(zuf, fract(zuf*7.)) - .5)*.3 + (vOrt.xy - vMitte)*.006, s)), r = vR*reflect(v, n), T = normalize(vR*(v + vec3(n.xy*.7, 0.)));
    float F = fresnel(-dot(v, n), .05); vec2 q = vWelt.xy + T.xy/max(.12, -T.z)*(vWelt.z + 26.);
    c = dahinter(q, 1.)*vec3(.86, .95, .92) + vec3(.012, .02, .018) + F*1.3*raum(r, vWelt, 0.) + .30*(1. - smoothstep(1.2, 3.5, d)); // Körner glitzern weiss
    if (teil > .5 && teil < 1.5) c += (1. - smoothstep(.2, 1.4, vKante.z))*raum(vR*normalize(vec3(kn, .7)), vWelt, .1)*.35;
  }
  aus = vec4(pow(min(c, 1.), vec3(1./2.2)), 1.)*vGew.x;
}`

const VS_DECKE = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1)*4. - 1.; gl_Position = vec4(p, 0., 1.); }`
const FS_DECKE = `#version 300 es
precision highp float; uniform sampler2D tBild; uniform vec4 uBild, uFeld, uEcken; uniform vec3 uWie, uFarbe, uUmfeld; out vec4 aus; // Wie: Art, Grösse des Ziels. Farbe: Schattenton auf dem Element, Umfeld: daneben. Ecken: Radien, von oben links im Uhrzeigersinn
vec4 weich(vec2 p, float r) { vec4 s = vec4(0.); float g = 0.; vec2 h = r/vec2(textureSize(tBild, 0)); for (int i = 0; i < 16; i++) { float k = (float(i) + .5)/16., w = exp(-1.8*k); s += w*textureLod(tBild, p + sqrt(k)*h*vec2(cos(float(i)*2.39996), sin(float(i)*2.39996)), 0.); g += w; } return s/g; }
void main() {
  vec2 p = gl_FragCoord.xy/uWie.yz, o = vec2(p.x, 1. - p.y)*uBild.xy - uFeld.xy; bvec2 q = lessThan(o, .5*uFeld.zw); // p: Fensteranteil, y von unten
  float e = q.y ? (q.x ? uEcken.x : uEcken.y) : (q.x ? uEcken.w : uEcken.z); vec2 m = abs(o - .5*uFeld.zw) - .5*uFeld.zw + e;
  float d = min(max(m.x, m.y), 0.) + length(max(m, 0.)) - e; // Abstand zum runden Rand der Scheibe, innen negativ
  if (uWie.x < .5) aus = vec4(textureLod(tBild, o/uFeld.zw, 0.).rgb, 1.)*(1. - smoothstep(-.15, .15, d));
  else if (uWie.x < 1.5) { float a = .74*textureLod(tBild, p, 0.).a; aus = vec4(mix(uFarbe, uUmfeld, smoothstep(-.5, .5, d))*a, a); }
  else if (uWie.x < 2.5) { vec4 c = weich(p, 2.6); aus = c/max(1., c.a); }
  else aus = weich(p, 3.2);
}`
const FS_SCHATTEN = `#version 300 es
precision highp float; flat in vec2 vGew; out vec4 aus; void main() { aus = vec4(0., 0., 0., vGew.x); }`

// ---------- Bild der Seite ----------
// Malt nur den sichtbaren Ausschnitt. Der Maler fragt das Element nach seinem Rechteck, darum bekommt er hier für einen Augenblick den Ausschnitt genannt.
// r ist der sichtbare Teil. Die erste Frage nach dem Ort gilt der Leinwand, jede weitere dem ganzen Element, damit Rahmen und Verläufe auch am Fensterrand stimmen
function seite(el, r, dpr, leinwand, grund, ohne) { const q = el.getBoundingClientRect(), k = v => Math.round(v * dpr) / dpr, ganz = new DOMRect(k(q.left), k(q.top), k(q.right) - k(q.left), k(q.bottom) - k(q.top)); let n = 0; el.getBoundingClientRect = () => n++ ? ganz : r; try { return malen(el, { dpr, leinwand, grund, ...(ohne && { ohne }) }) } finally { delete el.getBoundingClientRect } }
function grundfarbe(el) { for (let e = el; e; e = e.parentElement) { const f = getComputedStyle(e).backgroundColor; if (f !== 'transparent' && !/[,/] 0\)$/.test(f)) return f } return '#fff' }
// Jede CSS-Farbe als drei Zahlen, auch oklch() und color()
let tupfer; function zahlen(f) { const x = tupfer ||= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }); for (const c of ['#fff', f]) { x.fillStyle = c; x.fillRect(0, 0, 1, 1) } return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v / 255) }
// Übergänge nach einem Zustandswechsel sofort ans Ende setzen, sonst malen wir die alten Farben
const beruhige = el => { getComputedStyle(el).opacity; for (const a of el.getAnimations?.({ subtree: true }) || []) if (a.constructor.name === 'CSSTransition') a.finish() }

// ---------- Klang ----------
// Einmal in kleinen Häppchen gerechnet, dann abgespielt: Knacken der Risse, Schlag und Rauschen beim Bersten, danach viele kleine Glastöne. In der Zeitlupe klingen sie tiefer und seltener.
function klirren() {
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return null
  const ac = new A(), f = ac.sampleRate, n = f * 2.7 | 0, r = wuerfel(Math.random() * 1e9 | 0), vor = ac.createBuffer(2, n, f), zurueck = ac.createBuffer(2, n, f), K = [vor.getChannelData(0), vor.getChannelData(1)], arbeit = [], b = ZEIT.bersten; let bereit = false, tot = false, quelle = null
  const platz = p => [Math.cos(p * Math.PI / 2), Math.sin(p * Math.PI / 2)]
  // Abklingender Ton als Schwinger: zwei Multiplikationen je Wert
  const ton = (t, hz, dauer, laut, p) => arbeit.push(() => { const [l, re] = platz(p), w = TAU * hz / f, d = Math.exp(-6.9 / (dauer * f)), a = 2 * Math.cos(w) * d, c = d * d; let y1 = 0, y2 = -Math.sin(w) * laut; for (let i = t * f | 0, e = Math.min(n, i + dauer * f | 0); i < e; i++) { const y = a * y1 - c * y2; y2 = y1; y1 = y; K[0][i] += y * l; K[1][i] += y * re } })
  const rausch = (t, dauer, laut, hoch, p) => arbeit.push(() => { const [l, re] = platz(p); let v = 0; for (let i = t * f | 0, a = i, e = Math.min(n, i + dauer * f | 0); i < e; i++) { const x = r() * 2 - 1; v += (x - v) * hoch; const y = (x - v) * laut * Math.exp(-6.9 * (i - a) / (dauer * f)); K[0][i] += y * l; K[1][i] += y * re } })
  const scherbe = (t, laut, p, tief = 1) => { const g = (1500 + 5200 * r() ** 1.5) * tief, d = .05 + .28 * r() ** 2; [1, 2.32, 4.25].forEach((m, i) => g * m < f * .45 && ton(t, g * m * (1 + (r() - .5) * .02), d / (1 + i * .7), laut / (1 + i * 1.4), p)) }
  rausch(0, .035, .5, .35, .5); ton(0, 210, .05, .35, .5); for (let i = 0; i < 26; i++) rausch(r() ** 1.4 * .13, .006 + .01 * r(), .12 + .3 * r(), .6, r()); for (let i = 0; i < 9; i++) { const t = .15 + r() * .28; rausch(t, .008, .1 + .16 * r(), .7, r()); scherbe(t, .02, r()) }
  rausch(b, .32, .62, .3, .5); rausch(b + .01, .11, .5, .12, .5); ton(b, 74, .2, .5, .5); ton(b, 131, .12, .3, .5)
  for (let i = 0; i < 70; i++) scherbe(b + r() ** 2 * .22, .05 + .1 * r(), r()); for (let i = 0; i < 26; i++) scherbe(b + .2 + r() * .6, .025 + .04 * r(), r(), .5); for (let i = 0; i < 60; i++) scherbe(1.5 + r() ** .8 * .7, .012 + .045 * r() ** 2, r())
  arbeit.push(() => { let m = 0; for (const k of K) for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(k[i])); K.forEach((k, j) => { const z = zurueck.getChannelData(j); for (let i = 0; i < n; i++) z[n - 1 - i] = k[i] = Math.tanh(k[i] / m * 1.6) * .5 }); bereit = true })
  const weiter = () => { const a = performance.now(); while (arbeit.length && !tot && performance.now() - a < 6) arbeit.shift()(); if (arbeit.length && !tot) setTimeout(weiter, 4) }; setTimeout(weiter, 60)
  const stopp = () => { try { quelle?.stop() } catch {} quelle = null }
  return {
    stopp, ende() { tot = true; stopp(); ac.close?.() },
    spiele(t, richtung) { ac.resume?.(); if (!bereit) return; stopp(); const q = quelle = ac.createBufferSource(), g = ac.createGain(), vorwaerts = richtung > 0; q.buffer = vorwaerts ? vor : zurueck; q.playbackRate.value = vorwaerts ? 1 : 1.42; g.gain.value = .8; q.connect(g).connect(ac.destination); q.start(0, Math.max(0, vorwaerts ? t : vor.duration - t)) },
  }
}

export function glas(el, { wechsel: immer = null, grund = '', ohne = '', saat = null, ton = [.006, .012, .022], dicke = 0, fein = 1, splitter = 330, klang = false, ebene = 2147482000, rahmen = document.body, innen = false } = {}) {
  const schicht = document.createElement('div'); schicht.dataset.ohne = ''; schicht.style.cssText = `position:${innen ? 'absolute' : 'fixed'};left:0;top:0;width:1px;height:1px;overflow:hidden;z-index:${ebene};pointer-events:none;visibility:hidden`; (innen ? el : rahmen).append(schicht)
  const c = schicht.appendChild(document.createElement('canvas')); c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'
  const la = document.createElement('canvas'), lb = document.createElement('canvas'), ls = document.createElement('canvas'), grob = matchMedia('(pointer:coarse)').matches
  let z = null, P = {}, tex = {}, vao, puffer, index, schatten, glatt, nah, schattenfarbe = [0, 0, 0], umfeldfarbe = [0, 0, 0], rings = [0, 0, 0, 0], S = null, feld = null, t = 0, richtung = 0, ganz = true, hintenMalen = false, hatB = false, fertigRuf = null, tot = false, leer = 0, ton1 = null, laufend = null, letzteSaat = saat ?? (Math.random() * 1e9 | 0), breite = 0, regung = false, seit = 0, auftrag = null, teile = 1; const bogenmass = new Map()
  const waechter = new MutationObserver(() => { regung = true })

  async function aufbau(q) {
    const { gl } = q; gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('EXT_float_blend')
    await uebersetze(gl, [[VS, FS], [VS, FS_SCHATTEN], [VS_DECKE, FS_DECKE]])
    P = { s: programm(gl, VS, FS, 'glas'), h: programm(gl, VS, FS_SCHATTEN, 'glas-schatten'), d: programm(gl, VS_DECKE, FS_DECKE, 'glas-decke') }
    const neu = (filter, rand) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter[0]); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter[1]); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, rand); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, rand); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([90, 90, 90, 255])); return x }
    const ani = gl.getExtension('EXT_texture_filter_anisotropic'), mips = [gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR]
    tex = { a: neu(mips, gl.CLAMP_TO_EDGE), b: neu(mips, gl.CLAMP_TO_EDGE), neu: neu(mips, gl.CLAMP_TO_EDGE), korn: neu(mips, gl.REPEAT), daten: neu([gl.NEAREST, gl.NEAREST], gl.CLAMP_TO_EDGE) }
    if (ani) for (const x of [tex.a, tex.b, tex.neu]) { gl.bindTexture(gl.TEXTURE_2D, x); gl.texParameterf(gl.TEXTURE_2D, ani.TEXTURE_MAX_ANISOTROPY_EXT, 8) }
    const r = wuerfel(7), k = new Uint8Array(64 * 64 * 4).map(() => r() * 256); gl.bindTexture(gl.TEXTURE_2D, tex.korn); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, k); gl.generateMipmap(gl.TEXTURE_2D)
    vao = gl.createVertexArray(); puffer = gl.createBuffer(); index = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, puffer); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index)
    ;[[0, 4, 0], [1, 4, 16], [2, 1, 32]].forEach(([o, n, ab]) => { gl.enableVertexAttribArray(o); gl.vertexAttribPointer(o, n, gl.FLOAT, false, SP * 4, ab) }); gl.bindVertexArray(null)
    schatten = glatt = nah = null; S = null; hatB = false; auftrag = null; bogenmass.clear()
  }
  function masse({ gl, W, H, c }) {
    schatten?.frei(); glatt?.frei(); nah?.frei(); schatten = glatt = nah = null; if (W < 4) return
    const b = Math.ceil(W / 3), h = Math.ceil(H / 3); schatten = ziel(gl, b, h); glatt = ziel(gl, b, h); nah = ziel(gl, Math.ceil(W / 2), Math.ceil(H / 2), 'halb'); if (!nah.ok) { nah.frei(); nah = null }
    if (richtung && breite && breite !== W) fertig(); breite = W
  }
  function lade(x, bild) { const { gl } = z; gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const vor = performance.now(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, bild); bogenmass.set(x, bild.width + 'x' + bild.height); if (bild.width * bild.height > 1e6) { const ms = performance.now() - vor; teile = ms > 8 ? klemm(Math.ceil(ms / 4), 3, 8) : 1 } gl.generateMipmap(gl.TEXTURE_2D) }
  // Nachdruck während der Bewegung. Chromium kopiert die Leinwand fast gratis, Safari liest sie langsam aus: dort kommt sie in Streifen auf die Karte, einer je Bild, und gilt erst, wenn sie ganz ist
  function drucke(x, vorab) {
    // Im fallenden Eis verwendet die Brechung ausschliesslich Mip-Stufen ab 1.
    // Für diese Spiegelung genügt daher die halbe Kantenlänge. Die eigentliche
    // Seite, die Vorderseite des Eises und das Zufrieren bleiben in voller Grösse.
    const spiegelung = innen && x === 'b' && richtung > 0 && !hintenMalen && z.dpr > 1
    const bogen = bild(jetzt(), x === 'a' ? la : lb, spiegelung ? z.dpr / 2 : z.dpr)
    auftrag = null
    // Der Ausschnitt wird erst beim Bersten benötigt. Malen und Hochladen
    // auf zwei aufeinanderfolgende Bilder verteilen.
    if (teile < 2) {
      if (spiegelung) auftrag = { x, bogen, n: 1 }
      else lade(tex[x], bogen)
      return
    }
    if (vorab) { ls.width = bogen.width >> 2; ls.height = bogen.height >> 2; ls.getContext('2d').drawImage(bogen, 0, 0, ls.width, ls.height); lade(tex[x], ls) } // fürs Erste ein kleines Bild
    auftrag = { x, bogen, i: 0, n: teile }
  }
  function streifen(alle) {
    if (auftrag.n === 1) { lade(tex[auftrag.x], auftrag.bogen); auftrag = null; return }
    const { gl } = z, { x, bogen, n } = auftrag, B = bogen.width, H = bogen.height, h = Math.ceil(H / n), k = B + 'x' + H; gl.bindTexture(gl.TEXTURE_2D, tex.neu); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    if (bogenmass.get(tex.neu) !== k) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, B, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); bogenmass.set(tex.neu, k) } if (ls.width !== B || ls.height !== h) { ls.width = B; ls.height = h }
    do { const o = Math.min(auftrag.i * h, H - h); ls.getContext('2d').drawImage(bogen, 0, -o); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, o, gl.RGBA, gl.UNSIGNED_BYTE, ls) } while (++auftrag.i < n && alle)
    if (auftrag.i >= n) { gl.generateMipmap(gl.TEXTURE_2D); [tex[x], tex.neu] = [tex.neu, tex[x]]; auftrag = null }
  }

  function male(q) {
    const { gl, W, H, c } = q; gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (!S || !feld || !schatten || t <= 0 && !hintenMalen && !richtung) return
    const D = S.D, F = flug(t), tr = tempo(t), druck = weich(ZEIT.riss + .06, ZEIT.bersten, t), frei = weich(0, .10, F), zs = D * .42, u4 = (p, n, a, b, d, e) => gl.uniform4f(p.u(n), a, b, d, e), bind = (n, x) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, x) }
    const rollen = [feld.x + feld.dx, feld.y + feld.dy, feld.w, feld.h]
    const koerperlich = (p, n, art) => { gl.useProgram(p.p); gl.uniform1i(p.u('tStueck'), 0); bind(0, tex.daten); u4(p, 'uBild', W, H, D, S.dicke); u4(p, 'uFeld', ...rollen); u4(p, 'uUhr', t, F, art === 1 ? tr / 60 * .7 : 0, druck); u4(p, 'uStoss', S.px, S.py, S.weite, S.hub); u4(p, 'uLinse', n, D * .02, zs, art); u4(p, 'uLampe', W * .5 - D * .62, H * .5 - D * .78, D * 1.9, D * .30) }
    gl.bindVertexArray(vao); gl.frontFace(gl.CW)
    // 1. Schatten auf der Seite, als Summe vieler Lampenpunkte: nah am Glas scharf, weit weg weich
    const proben = grob ? 10 : 16, decke = (art, x, b = c.width, h = c.height) => { gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.useProgram(P.d.p); bind(0, x); gl.uniform1i(P.d.u('tBild'), 0); gl.uniform3f(P.d.u('uWie'), art, b, h); gl.uniform3f(P.d.u('uFarbe'), ...schattenfarbe); gl.uniform3f(P.d.u('uUmfeld'), ...umfeldfarbe); u4(P.d, 'uEcken', ...S.ecken); u4(P.d, 'uBild', W, H, 0, 0); u4(P.d, 'uFeld', ...rollen); gl.drawArrays(gl.TRIANGLES, 0, 3) }
    gl.bindFramebuffer(gl.FRAMEBUFFER, schatten.f); gl.viewport(0, 0, schatten.b, schatten.h); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    if (F > 0) { koerperlich(P.h, proben, 2); gl.drawElementsInstanced(gl.TRIANGLES, S.schattig, gl.UNSIGNED_INT, 0, proben) }
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, glatt.f); decke(3, schatten.t, glatt.b, glatt.h); gl.enable(gl.BLEND)
    const scherben = (n, art) => { const p = P.s; koerperlich(p, n, art); bind(1, tex.a); bind(2, tex.b); bind(3, tex.korn); bind(4, glatt.t); ['tSeite', 'tHinten', 'tKorn', 'tSchatten'].forEach((x, i) => gl.uniform1i(p.u(x), i + 1)); gl.uniform3f(p.u('uTon'), ...ton); u4(p, 'uRings', ...rings); gl.uniform1f(p.u('uFlug'), frei); if (art) for (const i of nahe) { const [a, na, h, nh] = S.teile.slice(i * 4, i * 4 + 4); gl.drawElementsInstanced(gl.TRIANGLES, na, gl.UNSIGNED_INT, a * 4, n); gl.drawElementsInstanced(gl.TRIANGLES, nh, gl.UNSIGNED_INT, (S.h0 + h) * 4, n) } else gl.drawElements(gl.TRIANGLES, S.ni, gl.UNSIGNED_INT, 0) }
    // 2. Was dem Auge zu nahe kommt, wird unscharf: viele Proben über Linse und Belichtungszeit, grob aufgelöst
    const nahe = []; if (nah && F > .02) for (let i = 0; i < S.nr; i++) { const k = i * 20, u = F - S.daten[k + 7] + .01, zug = zugVon(S.daten[k + 2]); const tiefe = S.daten[k + 6] * (1 - Math.exp(-zug * u)) / zug; if (tiefe > zs && tiefe < D * .95) nahe.push(i) }
    if (nahe.length) { gl.bindFramebuffer(gl.FRAMEBUFFER, nah.f); gl.viewport(0, 0, nah.b, nah.h); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.CULL_FACE); gl.blendFunc(gl.ONE, gl.ONE); scherben(grob ? 20 : 44, 1) }
    // 3. Das eigentliche Bild
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, c.width, c.height); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    if (hintenMalen) decke(0, tex.b)
    if (F > 0) decke(1, glatt.t)
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); scherben(1, 0)
    if (nahe.length) decke(2, nah.t)
    gl.bindVertexArray(null)
  }

  // Sichtbarer Teil des Elements, auf ganze Gerätepunkte gerundet
  function ausschnitt() { if (innen) return z.W < 40 || z.H < 40 ? null : new DOMRect(0, 0, z.W, z.H); const r = el.getBoundingClientRect(), k = z.dpr, l = Math.max(0, Math.round(r.left * k) / k), o = Math.max(0, Math.round(r.top * k) / k), re = Math.min(z.W, Math.round(r.right * k) / k), u = Math.min(z.H, Math.round(r.bottom * k) / k); return re - l < 40 || u - o < 40 ? null : new DOMRect(l, o, re - l, u - o) }
  // Eckenradien des Elements. Was das Fenster abschneidet, ist gerade
  function ecken(r) { if (innen) return [0, 0, 0, 0]; const q = getComputedStyle(el), v = el.getBoundingClientRect(), l = Math.abs(v.left - r.x) < 2, re = Math.abs(v.right - r.right) < 2, o = Math.abs(v.top - r.y) < 2, u = Math.abs(v.bottom - r.bottom) < 2; return [['TopLeft', o && l], ['TopRight', o && re], ['BottomRight', u && re], ['BottomLeft', u && l]].map(([n, da]) => { const t = q[`border${n}Radius`]; return da ? (parseFloat(t) || 0) * (t.includes('%') ? Math.min(v.width, v.height) / 100 : 1) : 0 }) }
  function neuesGlas(r, x, y) {
    const { gl, W, H } = z, D = Math.max(W, H) * .5 + Math.min(W, H) * .62, d = dicke || klemm(Math.hypot(r.width, r.height) * .0062, 6, 11), rund = ecken(r)
    const px = klemm(x - r.x, 6, r.width - 6), py = klemm(y - r.y, 6, r.height - 6)
    S = koerper(r.width, r.height, px, py, letzteSaat, { fein, ecken: rund, dicke: d, D, W, HS: H, links: r.x, oben: r.y, splitter: grob ? splitter >> 1 : splitter })
    Object.assign(S, { D, ecken: rund, dicke: d, weite: Math.hypot(W, H) * .24, hub: D * .013, rx: px / r.width, ry: py / r.height })
    gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, puffer); gl.bufferData(gl.ARRAY_BUFFER, V.subarray(0, S.nv * SP), gl.DYNAMIC_DRAW); gl.bindVertexArray(vao); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I.subarray(0, S.ni), gl.DYNAMIC_DRAW); gl.bindVertexArray(null)
    gl.bindTexture(gl.TEXTURE_2D, tex.daten); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, TX, S.nr, 0, gl.RGBA, gl.FLOAT, S.daten)
  }
  const schattenton = f => { const [r, g, b] = zahlen(f), k = misch(.42, .28, weich(.1, .7, r * .3 + g * .59 + b * .11)); return [r * k, g * k, b * k] }, dunkel = r => { schattenfarbe = schattenton(grund || grundfarbe(el)); const u = grundfarbe(el.parentElement); umfeldfarbe = schattenton(u); rings = [...zahlen(u).map(x => x ** 2.2), innen || r.width > z.W - 2 && r.height > z.H - 2 ? 0 : 1] }
  // Der Maler rechnet im Fenster, die Ebene im Element
  const eck = () => { const q = innen && el.getBoundingClientRect(); return q ? [q.left, q.top] : [0, 0] }
  const bild = (r, leinwand, punkte = z.dpr) => { const [l, o] = eck(); return seite(el, new DOMRect(r.x + l, r.y + o, r.width, r.height), punkte, leinwand, grund || grundfarbe(el), ohne) }
  // Im Leerlauf ist die Leinwand ein Punkt gross, sonst hielte sie dauernd gegen 200 MB Bildspeicher
  const gross = (m = '100%') => { clearTimeout(leer); schicht.style.width = schicht.style.height = m; z.miss() }
  const leeren = () => { if (richtung || feld || tot || !z) return; gross('1px'); auftrag = null; bogenmass.clear(); for (const x of [tex.a, tex.b, tex.neu]) { z.gl.bindTexture(z.gl.TEXTURE_2D, x); z.gl.texImage2D(z.gl.TEXTURE_2D, 0, z.gl.RGBA8, 1, 1, 0, z.gl.RGBA, z.gl.UNSIGNED_BYTE, null) } la.width = lb.width = ls.width = 1 }
  const zeige = ja => { schicht.style.visibility = ja ? 'visible' : 'hidden'; schicht.style.transition = 'none'; schicht.style.opacity = 1; clearTimeout(leer); if (!ja) leer = setTimeout(leeren, 4000) }
  const melde = art => el.dispatchEvent(new CustomEvent('glas', { detail: art }))
  function wach() { return richtung !== 0 }
  function schritt(q, dt) {
    if (auftrag) streifen(richtung > 0 && t >= ZEIT.bersten)
    if (richtung) { const t0 = t; t += Math.max(0, dt) * (richtung > 0 ? 1 : rueck(t)) * richtung; // der erste Takt kann knapp vor dem Wecken liegen
      if (richtung > 0 && t0 < ZEIT.bersten && t >= ZEIT.bersten) melde('bersten'); else if (richtung < 0 && t0 > ZEIT.bersten && t <= ZEIT.bersten) { mitgehen(); drucke('a') } // falls sich die Seite seither noch bewegt hat: das Bild auffrischen, solange die Scheibe zuschnappt
      if (t < ZEIT.bersten || richtung < 0) mitgehen()
      seit += dt; if (richtung < 0 && regung && seit > .55 && t > ZEIT.bersten + .08) { regung = false; waechter.disconnect(); drucke('a') } // Federt auf der Seite nach dem Wechsel noch etwas, die Scherben im Flug einmal neu bedrucken
      if (richtung > 0 && !hatB && t > ZEIT.riss + .03) { hatB = true; beruhige(el); dunkel(jetzt()); drucke('b') }
      if (richtung > 0 ? t >= ZEIT.ende : t <= 0) { fertig(); return } }
    male(q)
  }
  function fertig() { if (!richtung && !fertigRuf) return; const mitten = t > 0 && t < ZEIT.ende; richtung = 0; hintenMalen = false; feld = null; auftrag = null; waechter.disconnect(); zeige(false); if (mitten) ton1?.stopp(); const f = fertigRuf; fertigRuf = null; melde('fertig'); f?.() }
  const bereite = () => { gross(); const r = ausschnitt(); if (!r && !richtung) zeige(false); return r }, jetzt = () => new DOMRect(feld.r.x + feld.dx, feld.r.y + feld.dy, feld.w, feld.h), mitgehen = () => { if (innen) return; const r = el.getBoundingClientRect(); feld.dx = r.left - feld.l; feld.dy = r.top - feld.o } // bis zum Bersten bleibt die Scheibe auf der Seite, auch beim Scrollen
  const start = r => { const e = el.getBoundingClientRect(); feld = { r, x: r.x, y: r.y, w: r.width, h: r.height, l: e.left, o: e.top, dx: 0, dy: 0 } }

  function brich(x, y, wechsel = immer && (() => immer(true))) {
    if (richtung > 0) { wechsel?.(); return laufend }
    const r = z && !tot && bereite(); if (!r) { ganz = false; wechsel?.(); return Promise.resolve() }
    if (innen && x != null) { const [l, o] = eck(); x -= l; y -= o }
    if (ruhe.matches) return still(r, x, y, wechsel)
    const mitten = richtung < 0 && S; auftrag = null; lade(tex.a, bild(mitten ? jetzt() : r, la)); if (!mitten) { if (saat === null) letzteSaat = Math.random() * 1e9 | 0; start(r); neuesGlas(r, x ?? r.x + r.width * .5, y ?? r.y + r.height * .5); t = 1e-4; hatB = false }
    fertigRuf?.(); richtung = 1; hintenMalen = false; zeige(true); z.einmal(); wechsel?.(); ganz = false; melde('riss'); ton1?.spiele(t, 1); z.weck(); return laufend = new Promise(f => { fertigRuf = f })
  }
  function heile(wechsel = immer && (() => immer(false))) {
    const r = z && !tot && !ruhe.matches && bereite(); if (!r) { fertig(); ganz = true; wechsel?.(); return Promise.resolve() }
    const mitten = richtung !== 0 && S; auftrag = null; if (mitten) mitgehen(); else start(r)
    if (richtung >= 0) { dunkel(r); lade(tex.b, bild(jetzt(), lb)) } hatB = true; wechsel?.(); ganz = true; beruhige(el); if (!mitten) start(r); drucke('a', true); regung = false; seit = 0; waechter.observe(el, { subtree: true, childList: true, characterData: true, attributes: true })
    if (!mitten) { const passt = S && Math.abs(S.B - r.width) < 1 && Math.abs(S.H - r.height) < 1 && S.ecken + '' === ecken(r) + ''; if (!passt) neuesGlas(r, r.x + r.width * (S?.rx ?? .5), r.y + r.height * (S?.ry ?? .5)); t = ZEIT.ende - .02 }
    fertigRuf?.(); richtung = -1; hintenMalen = true; zeige(true); z.einmal(); ton1?.spiele(t, -1); z.weck(); return new Promise(f => { fertigRuf = f })
  }
  // Ruhe: die gesprungene Scheibe steht als Bild, dann wird sie blass. Nichts fliegt.
  function still(r, x, y, wechsel) {
    fertig(); lade(tex.a, bild(r, la)); if (saat === null) letzteSaat = Math.random() * 1e9 | 0; start(r); neuesGlas(r, x ?? r.x + r.width * .5, y ?? r.y + r.height * .5); wechsel?.(); ganz = false; beruhige(el); dunkel(r); lade(tex.b, bild(r, lb)); hatB = true
    t = ZEIT.bersten - .02; richtung = 0; hintenMalen = false; zeige(true); z.einmal(); melde('riss')
    return new Promise(f => { fertigRuf = f; setTimeout(() => { if (fertigRuf !== f) return; schicht.style.transition = 'opacity .35s linear'; schicht.style.opacity = 0; setTimeout(() => fertigRuf === f && fertig(), 380) }, 900) })
  }
  // Von Hand oder mit dem Scrollen: p von 0 (heil) bis 1 (weg). Braucht die Option wechsel: an => …
  function stelle(p, x, y) {
    p = klemm(p); const fest = !z || tot || ruhe.matches, will = p <= (fest ? ZEIT.bersten / ZEIT.ende : 0); richtung = 0; if (fest) { if (ganz !== will) { ganz = will; immer?.(!will) } return }
    if (p <= 0 || p >= 1) { if (ganz !== will) { ganz = will; immer?.(!will) } if (feld) { feld = null; zeige(false) } return }
    const r = bereite(); if (!r) return
    if (!feld || Math.abs(feld.w - r.width) > 1 || Math.abs(feld.h - r.height) > 1) {
      if (!ganz) { immer?.(false); beruhige(el) } lade(tex.a, bild(r, la)); start(r); neuesGlas(r, x ?? r.x + r.width * (S?.rx ?? .5), y ?? r.y + r.height * (S?.ry ?? .5)); immer?.(true); ganz = false; beruhige(el); dunkel(r); lade(tex.b, bild(r, lb)); hatB = true
    }
    t = p * ZEIT.ende; if (t < ZEIT.bersten) mitgehen(); hintenMalen = false; zeige(true); z.einmal()
  }
  function ende() { fertig(); tot = true; clearTimeout(leer); ton1?.ende(); removeEventListener('keydown', taste); ruhe.removeEventListener('change', beruhigt); z?.ende(); schicht.remove() }
  const taste = e => { if (e.key === 'Escape') fertig() }, beruhigt = () => ruhe.matches && fertig()
  // Einmal unsichtbar zeichnen und malen, damit der erste Bruch auf nichts warten muss. In Häppchen im Leerlauf, die Seite hat Vortritt.
  const leerlauf = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 800 }) : setTimeout(f, 90), nacheinander = w => leerlauf(() => { if (!w.next().done) nacheinander(w) })
  function* waerme() {
    const frei = () => z && !tot && !richtung && !feld, r = new DOMRect(0, 0, 300, 200)
    for (const x of [.2, .8]) { if (!frei()) return; gross('96px'); feld = { x: 0, y: 0, w: r.width, h: r.height, dx: 0, dy: 0 }; neuesGlas(r, 90, 90); t = x; hintenMalen = x > .5; z.einmal(); S = null; feld = null; hintenMalen = false; t = 0; gross('1px'); yield }
    for (const [x, l] of [[tex.a, la], [tex.b, lb]]) { if (!frei()) return; gross(); const a = ausschnitt(); if (a) lade(x, bild(a, l)); yield }
    leeren()
  }
  const setzeKlang = ja => { klang = ja; if (ja) ton1 ||= klirren(); else { ton1?.ende(); ton1 = null } }; if (klang) setzeKlang(true)

  const bereit = (async () => { await Promise.race([vorbereiten(el), new Promise(f => setTimeout(f, 2500))]); await new Promise(leerlauf); const q = await buehne(schicht, { leinwand: c, aufbau, masse, male: schritt, wach }); if (tot) q?.ende(); else z = q; if (z) { c.addEventListener('webglcontextlost', fertig); nacheinander(waerme()) } return !!q })()
  addEventListener('keydown', taste); ruhe.addEventListener('change', beruhigt)
  return { brich, heile, stelle, ende, fertig, bereit, get klang() { return klang }, set klang(ja) { setzeKlang(ja) }, get saat() { return letzteSaat }, set saat(n) { saat = n; if (n !== null) letzteSaat = n }, get laeuft() { return richtung !== 0 }, get stand() { return { t, richtung, ...S?.zahl, ecken: S?.nv, dreiecke: S?.ni / 3, ms: z?.ms, guete: z?.guete } } }
}
