// Projektseite Firn. Oben liegt der Ring unter dem Eis, dasselbe Skript wie auf der Website. Unten schleift man das Logo aus einem Rohstein.
import { ruhe } from '../ruhe.js'
import { buehne } from '../../../live/firn/buehne.js?v=20261224-1'

const $ = s => document.querySelector(s), klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), misch = (a, b, t) => a + (b - a) * t, weich = (a, b, x) => { x = klemm((x - a) / (b - a)); return x * x * (3 - 2 * x) }

{
  const leg = $('#fi-leg'), vorher = leg.innerHTML, nachher = '<b>Zieh am Ring.</b> <span>Er dreht sich im Licht.</span>'
  buehne($('#fi-buehne'), { beimBruch: () => { leg.innerHTML = nachher }, beimFrieren: () => { leg.innerHTML = vorher } })
}

// ---- Logo zum Schleifen ----
// Ein geschliffener Stein ist der Raum zwischen lauter Ebenen. Schleifen heisst: Eine Ebene rückt näher und nimmt weg, was darüber hinausragt.
// Am Ende bleiben von den 57 Flächen die acht Hauptfacetten stehen, und das ist das Zeichen.
{
  const feld = $('#fi-stein'), leinwand = $('#fi-leinwand'), x = leinwand.getContext('2d'), regler = $('#fi-schliff'), stufe = $('#fi-stufe'), zahl = $('#fi-zahl'), punkt = $('#fi-punkt'), marke = $('#fi-marke')
  const GRAD = Math.PI / 180, kreis = (n, ab, y, d, art) => Array.from({ length: n }, (_, i) => { const w = (ab + i * 360 / n) * GRAD, h = Math.sqrt(1 - y * y); return { n: [h * Math.cos(w), y, h * Math.sin(w)], d, art } })
  // Reihenfolge am Schleifrad: gegenüberliegende Flächen nacheinander
  const gegen = a => { const n = a.length, r = [], da = new Set(); for (let s = n; s >= 1; s /= 2) for (let i = 0; i < n; i += s) for (const k of [i, i + s / 2 | 0]) if (k < n && !da.has(k)) { da.add(k); r.push(a[k]) } return r }
  const paar = (a, b) => a.flatMap((e, i) => [e, b[i]])
  // Brillant mit 57 Prozent Tafel, Krone 34.5 Grad, Unterteil 40.8 Grad. Zahlen: Neigung und Abstand der Ebene, Radius 1
  const TAFEL = [{ n: [0, 1, 0], d: .3125, art: 'tafel' }], HAUPT = paar(gegen(kreis(8, 0, .8241, .5804, 'haupt')), gegen(kreis(8, 0, -.757, .6663, 'pav'))), STERN = gegen(kreis(8, 22.5, .9308, .4834, 'stern')), RUND = paar(gegen(kreis(16, 11.25, .7534, .6577, 'oben')), gegen(kreis(16, 11.25, -.7419, .6703, 'unten')))
  const ROH = [1, -1].flatMap(y => kreis(4, 20, y * .5774, .845, 'roh'))
  // Abschnitte: von, bis, Ebenen, Name, wie viele Flächen zugleich unter dem Rad sind
  const PLAN = [[.05, .21, kreis(64, 0, 0, .993, 'rand'), 'Rund geschliffen', 64], [.23, .36, TAFEL, 'Tafel', 1], [.38, .58, HAUPT, 'Hauptfacetten', 4], [.6, .7, STERN, 'Sternfacetten', 3], [.71, .83, RUND, 'Rundistfacetten', 8]]
  const ZEICHEN = feld.querySelector('path').getAttribute('d').split('Z').filter(Boolean).map(t => t.slice(1).split('L').map(p => p.trim().split(/[ ,]+/).map(Number)))

  // ---- Körper ----
  const mal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  function schneide(K, e) {
    const naht = [], neu = []
    for (const F of K) {
      let oben = -9, unten = 9; for (const q of F.p) { const d = mal(q, e.n) - e.d; if (d > oben) oben = d; if (d < unten) unten = d }
      if (oben <= 1e-9) { neu.push(F); continue } if (unten >= 0) continue
      const p = []; let vor = F.p.at(-1), dv = mal(vor, e.n) - e.d
      for (const q of F.p) { const dq = mal(q, e.n) - e.d; if (dv > 0 !== dq > 0) { const t = dv / (dv - dq), s = [0, 1, 2].map(i => vor[i] + (q[i] - vor[i]) * t); p.push(s); naht.push(s) } if (dq <= 0) p.push(q); vor = q; dv = dq }
      if (p.length > 2) neu.push({ ...F, p })
    }
    if (naht.length < 3) return neu.length ? neu : K
    const m = [0, 1, 2].map(i => naht.reduce((a, p) => a + p[i], 0) / naht.length), u = Math.abs(e.n[1]) < .9 ? [e.n[2], 0, -e.n[0]] : [1, 0, 0], l = Math.hypot(...u), U = u.map(v => v / l), V = [e.n[1] * U[2] - e.n[2] * U[1], e.n[2] * U[0] - e.n[0] * U[2], e.n[0] * U[1] - e.n[1] * U[0]]
    const P = naht.map(p => { const r = [p[0] - m[0], p[1] - m[1], p[2] - m[2]]; return [Math.atan2(mal(r, V), mal(r, U)), p] }).sort((a, b) => a[0] - b[0]).map(q => q[1]).filter((p, i, a) => { const q = a[(i + 1) % a.length]; return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) > 1e-6 })
    if (P.length > 2) neu.push({ p: P, n: e.n, art: e.art, jetzt: e.jetzt }); return neu
  }
  const wuerfel = () => { const s = 2, F = []; for (let a = 0; a < 3; a++) for (const v of [1, -1]) { const n = [0, 0, 0]; n[a] = v; const b = (a + 1) % 3, c = (a + 2) % 3; F.push({ n, art: 'roh', p: [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => { const p = [0, 0, 0]; p[a] = v * s; p[b] = i * s; p[c] = j * s * v; return p }) }) } return F }
  const roh = ROH.reduce(schneide, wuerfel()); const fern = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); for (const F of roh) { const E = [F.p[0]]; while (E.length < 3) E.push(F.p.reduce((b, p) => { const d = Math.min(...E.map(e => fern(e, p))); return d > b[0] ? [d, p] : b }, [-1, 0])[1]); F.ecken = E }
  // Wann kommt welche Ebene ans Rad, und von wo rückt sie an? Sie beginnt dort, wo sie den Stein eben berührt. VORHER hält den Stein vor jeder Ebene fest, so rechnet jedes Bild nur, was gerade am Rad ist
  const EBENEN = [], VORHER = []; { let K = roh; for (const [a, b, liste, name, zugleich] of PLAN) { const n = liste.length, lang = (b - a) / (1 + (n - 1) / zugleich); liste.forEach((e, i) => { const von = a + (n === 1 ? 0 : (b - a - lang) * i / (n - 1)); EBENEN.push({ ...e, name, von, bis: von + lang, start: Math.max(...K.flatMap(F => F.p.map(p => mal(p, e.n)))) }) }); for (const e of liste) { VORHER.push(K); K = schneide(K, e) } } VORHER.push(K) }

  // ---- Licht ----
  // Der Stein liegt in einem dunklen Raum mit hellen Lampen, wie beim Fotografieren von Schmuck. Der Zeiger führt die grösste davon
  let lampe = [-.42, .66], zl = lampe
  const LAMPEN = Array.from({ length: 15 }, (_, i) => { const z = .08 + .86 * ((i * .618 + .3) % 1), w = i * 2.39996, r = Math.sqrt(1 - z * z); return [r * Math.cos(w), r * Math.sin(w), z, [1, .16, .62, .05, .84, .3, .5][i % 7], i % 3 ? .962 : .925] })
  const eins = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }
  function raum(r) { let h = .05 + .10 * weich(-.3, 1, -r[1]); for (const [a, b, c, st, eng] of LAMPEN) { const k = r[0] * a + r[1] * b + r[2] * c; if (k > eng - .05) h = Math.max(h, st * weich(eng - .05, eng + .02, k)) } const l = Math.hypot(lampe[0], lampe[1], .75), k = (r[0] * lampe[0] + r[1] * lampe[1] + r[2] * .75) / l; return Math.max(h, 1.05 * weich(.86, .965, k)) }
  const spiegel = (v, n) => { const k = 2 * mal(v, n); return [k * n[0] - v[0], k * n[1] - v[1], k * n[2] - v[2]] }
  // Im Unterteil prallt das Licht zweimal ab und kommt fast gerade zurück. Wer von oben hineinschaut, verdeckt es mit dem Kopf, so entstehen die dunklen Pfeile.
  // Jede Farbe nimmt einen etwas anderen Weg, darum bekommen helle Stellen farbige Ränder
  const saal = r => { const w = Math.atan2(r[1], r[0]), z = r[2]; return .06 + .94 * weich(.44, .74, .5 + .5 * Math.cos(w * 5 + z * 9) * Math.cos(w * 3 - z * 15 + 1.3)) }
  const innen = (v, n, o, kopf) => { const r = spiegel(spiegel(v, n).map(a => -a), o).map(a => -a); return [-.017, 0, .019].map(f => .05 + saal(eins([r[0] * (1.7 + f * 3), r[1] * (1.7 + f * 3), r[2]])) * kopf) }
  const TON = [[0, [17, 26, 33]], [.16, [44, 60, 70]], [.45, [118, 137, 145]], [.74, [203, 216, 219]], [1, [255, 255, 255]]]
  const grau = w => { w = klemm(w); let i = 1; while (w > TON[i][0]) i++; const [p, A] = TON[i - 1], [q, B] = TON[i]; return A.map((c, k) => misch(c, B[k], (w - p) / (q - p))) }
  const ton = (w, a = 1) => { const c = typeof w === 'number' ? grau(w) : w.map((v, k) => grau(v)[k]); return `rgba(${c.map(Math.round).join(',')},${a})` }, hell = w => typeof w === 'number' ? w : (w[0] + w[1] + w[2]) / 3

  // ---- Zeichnen: Mitte 50, Radius 50, wie im Zeichen ----
  let gross = 0, t = 1, wach = false, spiel = 0, beruehrt = false
  const NAH = 3.4 // Abstand des Auges, nur für den Verlauf auf den Flächen
  function flaeche(F, licht, deck, rand, dick = .34) {
    const seh = p => licht(eins([p[0] / NAH, p[1] / NAH, 1])), w = F.q.map(p => hell(seh(p))), i = w.indexOf(Math.min(...w)), j = F.q.reduce((b, p, k) => { const d = (F.q[i][0] - p[0]) ** 2 + (F.q[i][1] - p[1]) ** 2; return d > b[0] ? [d, k] : b }, [-1, 0])[1]
    x.beginPath(); F.s.forEach((p, k) => x[k ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath()
    // Der Verlauf folgt der Spiegelung quer über die Fläche
    if (deck > 0) { const g = x.createLinearGradient(...F.o[i], ...F.o[j]); for (let k = 0; k <= 7; k++) g.addColorStop(k / 7, ton(seh(F.q[i].map((v, m) => misch(v, F.q[j][m], k / 7))), deck)); x.fillStyle = g; x.fill() }
    if (rand > 0) { x.strokeStyle = `rgba(226,236,238,${rand})`; x.lineWidth = dick; x.lineJoin = 'round'; x.stroke() }
  }
  // Rohdiamanten tragen auf ihren Flächen kleine Dreiecke, die gegen den Rand gedreht sind
  const SPUREN = Array.from({ length: 9 }, (_, i) => { const a = (i * .754 + .13) % 1, b = (i * .57 + .31) % 1, u = Math.sqrt(a); return [1 - u, u * (1 - b), u * b, .035 + .05 * ((i * .37) % 1)] })
  function spuren(F, lage, deck) {
    const E = F.ecken.map(lage).map(p => [50 + p[0] * 50, 50 + p[1] * 50]), m = [0, 1].map(k => (E[0][k] + E[1][k] + E[2][k]) / 3); x.save(); x.beginPath(); F.s.forEach((p, k) => x[k ? 'lineTo' : 'moveTo'](p[0], p[1])); x.clip(); x.strokeStyle = `rgba(226,236,238,${deck})`; x.lineWidth = .3; x.beginPath()
    for (const [a, b, c, g] of SPUREN) { const o = [0, 1].map(k => E[0][k] * a + E[1][k] * b + E[2][k] * c); E.forEach((e, k) => x[k ? 'lineTo' : 'moveTo'](o[0] - (e[0] - m[0]) * g, o[1] - (e[1] - m[1]) * g)); x.closePath() } x.stroke(); x.restore()
  }
  function male() {
    const dpr = Math.min(2, devicePixelRatio || 1), B = Math.round(leinwand.clientWidth * dpr); if (!B) return; if (B !== gross) leinwand.width = leinwand.height = gross = B
    const k = B / 118; x.setTransform(k, 0, 0, k, 9 * k, 9 * k); x.clearRect(-9, -9, 118, 118)
    let n0 = 0, fertig = 0, name = 'Rohstein'; while (n0 < EBENEN.length && t >= EBENEN[n0].bis) { name = EBENEN[n0].name; if (EBENEN[n0++].art !== 'rand') fertig++ }
    let K = VORHER[n0]; for (const e of EBENEN.slice(n0)) { if (t <= e.von) continue; const s = klemm((t - e.von) / (e.bis - e.von)); K = schneide(K, { ...e, d: misch(e.start, e.d, s), jetzt: s < 1 }); name = e.name; if (s >= 1 && e.art !== 'rand') fertig++ }
    // Zum Schluss legt sich der Stein flach, und alles ausser den acht Hauptfacetten verblasst
    const flach = weich(.79, .895, t), weg = weich(.945, .99, t), zu = weich(.95, 1, t), neig = misch(misch(66, 46, weich(.05, .3, t)), 0, flach) * GRAD, dreh = (1 - weich(0, .94, t)) * 1.75 * Math.PI, [cn, sn, cd, sd] = [Math.cos(neig), Math.sin(neig), Math.cos(dreh), Math.sin(dreh)]
    // Steinachse zeigt zum Betrachter, wenn neig 0 ist
    const lage = p => { const a = cd * p[0] - sd * p[2], b = sd * p[0] + cd * p[2]; return [a, b * cn - p[1] * sn, b * sn + p[1] * cn] }, k2 = misch(.76, 1, weich(.05, .3, t)), hebe = misch(.02, 0, flach)
    for (const F of K) { F.m = lage(F.n); F.q = F.p.map(lage); F.q = F.q.map(p => p.map(v => v * k2)); F.o = F.s = F.q.map(p => [50 + p[0] * 50, 50 + (p[1] + hebe) * 50]) }
    const vorn = K.filter(F => F.m[2] > .001), hinten = K.filter(F => F.m[2] <= .001 && F.art !== 'rand')
    const poliert = weich(.24, .42, t), glas = (1 - weg)
    if (glas > 0) {
      x.globalAlpha = glas
      // Das Fenster ins Innere öffnet sich mit der Tafel. Vorher ist der Stein matt
      if (poliert > 0) for (const F of hinten) { const g = lage([-F.n[0], F.n[1], -F.n[2]]).map(a => -a), n = F.m.map(a => -a); flaeche(F, v => innen(v, n, g, F.art === 'pav' ? misch(.8, .12, weich(.8, 1, cn)) : .85), poliert, .16 * poliert, .2) }
      for (const F of vorn) if (F.art !== 'haupt') {
        const matt = F.art === 'roh' || F.art === 'rand', rand = F.art === 'rand' ? 0 : F.jetzt ? 1 : matt ? .3 : .7, dick = F.jetzt ? .6 : .34
        if (matt) { const h = .17 + .42 * klemm(F.m[0] * -.5 + F.m[1] * -.55 + F.m[2] * .5); flaeche(F, v => h + .10 * (v[1] < 0 ? -v[1] : 0) * 3, F.art === 'rand' ? misch(.96, .5, poliert) : .97, rand, dick); if (F.ecken) spuren(F, p => lage(p).map(v => v * k2), .3) }
        else { const r = v => raum(spiegel(v, F.m)), h = hell(r([0, 0, 1])); flaeche(F, r, F.art === 'tafel' ? .10 + .62 * weich(.35, .9, h) : .34 + .5 * weich(.2, .8, h), rand, dick) }
      }
      x.globalAlpha = 1
    }
    // Die acht Hauptfacetten werden zum Zeichen
    for (const F of vorn) if (F.art === 'haupt') {
      if (zu > 0) { const w = Math.atan2(F.s.reduce((a, p) => a + p[1], 0) / F.s.length - 50, F.s.reduce((a, p) => a + p[0], 0) / F.s.length - 50), i = ZEICHEN.reduce((b, Z, j) => { const m = Z.reduce((a, p) => [a[0] + p[0] / 4 - 12.5, a[1] + p[1] / 4 - 12.5], [0, 0]), d = Math.cos(Math.atan2(m[1], m[0]) - w); return d > b[0] ? [d, j] : b }, [-2, 0])[1]; F.s = angleiche(F.s, ZEICHEN[i], zu) }
      const glanz = v => misch(raum(spiegel(v, F.m)), 1 - .34 * (1 - weich(-.2, .9, F.m[0] * lampe[0] * 1.6 + F.m[1] * lampe[1] * 1.6 + .55)) * an, weg); flaeche(F, glanz, misch(.34 + .5 * weich(.2, .8, raum(spiegel([0, 0, 1], F.m))), 1, weich(.94, .98, t)), (F.jetzt ? 1 : .7) * (1 - weg), F.jetzt ? .6 : .34)
    }
    const ende = t >= 1; punkt.setAttribute('d', `M665.5 ${misch(1, 64.9, weich(.23, .36, t)).toFixed(1)}L545.5 121L665.5 241.2L785.5 121Z`)
    stufe.textContent = ende ? 'Das Zeichen' : name; zahl.textContent = ende ? '8 Hauptfacetten' : name === 'Rohstein' ? 'noch ungeschliffen' : `${fertig} von 57 Facetten`
    regler.setAttribute('aria-valuetext', ende ? 'Zeichen aus acht Hauptfacetten' : `${name}, ${zahl.textContent}`)
  }
  // Ecken des Vielecks auf die vier Ecken des Zeichens ziehen: Jede Ecke sucht die nächste
  function angleiche(s, Z, u) { const P = s.length === 4 ? s : Z.map(z => s.reduce((b, p) => Math.hypot(p[0] - z[0], p[1] - z[1]) < Math.hypot(b[0] - z[0], b[1] - z[1]) ? p : b)); return P.map(p => { const z = Z.reduce((b, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < Math.hypot(b[0] - p[0], b[1] - p[1]) ? q : b); return [misch(p[0], z[0], u), misch(p[1], z[1], u)] }) }

  // ---- Bedienen ----
  let an = 0, zan = 0, ziel = 1, letzte = 0
  function takt(jetzt) {
    const dt = Math.min(.04, (jetzt - letzte) / 1000 || .016); letzte = jetzt
    if (spiel) { const s = klemm((jetzt - spiel) / 6400); ziel = t = s * .86 + .14 * weich(0, 1, s); regler.value = Math.round(t * 1000); if (s >= 1) spiel = 0 } else t += (ziel - t) * (1 - Math.exp(-dt * 16))
    if (Math.abs(ziel - t) < .0004) t = ziel; const l = 1 - Math.exp(-dt * 9); lampe = lampe.map((a, i) => a + (zl[i] - a) * l); an += (zan - an) * l; male()
    if (spiel || t !== ziel || Math.hypot(lampe[0] - zl[0], lampe[1] - zl[1]) > .002 || Math.abs(an - zan) > .004) requestAnimationFrame(takt); else wach = false
  }
  const weck = () => { if (!wach) { wach = true; letzte = performance.now(); requestAnimationFrame(takt) } }
  const stell = (v, sofort) => { beruehrt = true; spiel = 0; ziel = klemm(v); if (sofort || ruhe.matches) t = ziel; weck() }
  regler.addEventListener('input', () => stell(regler.value / 1000))
  // Am Stein ziehen ist dasselbe wie am Regler. Senkrecht scrollt die Seite weiter
  let zug = null
  feld.addEventListener('pointerdown', e => { if (e.button) return; zug = [e.clientX, ziel, e.pointerId]; beruehrt = true; spiel = 0 })
  feld.addEventListener('pointermove', e => {
    const r = feld.getBoundingClientRect(); if (e.pointerType === 'mouse' || zug) { zl = [klemm((e.clientX - r.left) / r.width * 2 - 1, -1, 1) * .9, klemm((e.clientY - r.top) / r.height * 2 - 1, -1, 1) * .9]; zan = 1; weck() }
    if (!zug) return; const d = e.clientX - zug[0]; if (Math.abs(d) < 4 && !feld.hasPointerCapture(e.pointerId)) return; feld.setPointerCapture(e.pointerId); stell(zug[1] + d / r.width * .9); regler.value = Math.round(ziel * 1000)
  })
  for (const n of ['pointerup', 'pointercancel']) feld.addEventListener(n, () => { zug = null }); feld.addEventListener('pointerleave', () => { if (zug) return; zl = [-.42, .66]; zan = 0; weck() })

  marke.classList.add('fi-marke--da'); marke.querySelector('.fi-regler').hidden = false; new ResizeObserver(male).observe(leinwand); male()
  // Beim ersten Erscheinen schleift sich der Stein einmal von selbst
  const hin = new IntersectionObserver(es => { const e = es.at(-1); if (!e.isIntersecting) return; hin.disconnect(); if (ruhe.matches || beruehrt) return; setTimeout(() => { if (!beruehrt && !ruhe.matches) { spiel = performance.now(); weck() } }, 200) }, { threshold: .55 }); hin.observe(feld)
  ruhe.addEventListener('change', () => { if (ruhe.matches && spiel) { spiel = 0; ziel = t = 1; regler.value = 1000; male() } })
}
