// Projektseite Endstation. Oben: Beim Scrollen wird es Abend, der Bus auf der Linie ist zugleich der Schieber.
import { abend, wann } from '../effekte/abend.js'
import { ruhe, niedrig } from '../ruhe.js'
import { pfad } from '../../../live/endstation/pfad.js'

const $ = id => document.getElementById(id), klemm = (x, a, b) => Math.min(b, Math.max(a, x)), still = () => ruhe.matches || niedrig.matches

// ---------- Bühne ----------
// Zu jeder Stelle ein Satz. Die Zeiten passen zu dem, was im Bild geschieht
const SAETZE = [[0, 'Du steigst aus. Die Sonne steht noch über dem Grat.'], [.055, 'Der Schatten steigt aus dem Tal.'], [.125, 'Die Sonne ist weg. Oben\u00a0glühen die Gipfel nach.'], [.33, 'Der Schnee wird blau.'], [.458, 'Über der Tür geht die Laterne an.'], [.512, 'Dein Platz ist der am Fenster.'], [.565, 'Alle Tische sind besetzt.'], [.636, 'Unten im Tal kommt der letzte Bus.'], [.7, 'Er dreht seine Runde um die Linde.'], [.75, 'Er wartet elf Minuten. So\u00a0lange dauert eine Suppe.'], [.796, 'Der letzte Bus fährt. Du bleibst sitzen.'], [.905, 'In der Stube löschen sie das Licht.'], [.965, 'Oben brennt noch ein Fenster. Es ist deins.']]
const NACHT = () => niedrig.matches ? .625 : .765   // Standbild für den Knopf in der ruhigen Fassung: Alle Fenster sind hell, der letzte Bus wartet. In niedrigen Fenstern wäre er unten abgeschnitten

async function buehne() {
  const wurzel = document.documentElement, seite = document.body, strecke = $('es-strecke'), el = $('es-buehne'), leiste = $('leiste'), linie = $('es-linie'), regler = $('es-regler'), bus = $('es-bus'), satz = $('es-geschieht'), tu = $('es-tu'), wahl = $('es-wahl')
  const ziffern = el.querySelectorAll('.es-uhr b'), halte = [...linie.querySelectorAll('li')], NAMEN = halte.map(h => h.querySelector('span').textContent), P = halte.map(h => wann(h.querySelector('time').dateTime)), LETZTE = P.length - 1; P[0] = 0; P[LETZTE] = 1
  let a = null, X = [], p = 0, uhr = '16:52', nr = 0, blende = 0, zieht = null, hand = null, ziel = null, morgen = false, ruhig = null

  // Eine Stelle auf der Linie: 0 bis 6, dazwischen gleichmässig. Die Stelle im Abend liegt je Abschnitt verschieden dicht
  const stelleZu = v => { const i = Math.min(LETZTE - 1, Math.floor(v)); return P[i] + (P[i + 1] - P[i]) * (i || v < .002 ? v - i : (v + .1) / 1.1) }, linieZu = q => { let i = 0; while (i < LETZTE - 1 && q >= P[i + 1]) i++; const t = klemm((q - P[i]) / (P[i + 1] - P[i]), 0, 1); return i ? i + t : klemm(t * 1.1 - .1, 0, 1) }
  const ort = v => { const i = Math.min(LETZTE - 1, Math.floor(v)); return X[i] + (X[i + 1] - X[i]) * (v - i) }, messe = () => { X = halte.map(h => h.offsetLeft) }
  const fahre = v => { bus.style.transform = `translateX(${ort(v).toFixed(1)}px)` }

  function lauf(q, zeit) {
    p = q; if (zeit !== uhr) { uhr = zeit; el.querySelector('[data-uhr]').textContent = zeit; ziffern.forEach((z, n) => { const c = zeit[n] === ':' ? '.' : zeit[n]; if (z.textContent !== c) z.textContent = c }) }
    const v = linieZu(p); if (zieht === null && hand !== null && Math.abs(hand - v) < .02) hand = null
    fahre(hand ?? v); halte.forEach((h, n) => { h.style.setProperty('--teil', klemm(v - n, 0, 1).toFixed(3)); h.classList.toggle('war', v >= n - .01) })
    const n = Math.min(LETZTE, Math.round(v)); if (document.activeElement !== regler || zieht === null) regler.value = v * 100; regler.setAttribute('aria-valuetext', `${uhr.replace(':', ' Uhr ')}, ${NAMEN[n]}`)
    let s = 0; while (s < SAETZE.length - 1 && p >= SAETZE[s + 1][0]) s++
    if (s !== nr) { nr = s; clearTimeout(blende); if (ruhe.matches) satz.textContent = SAETZE[s][1]; else { satz.classList.add('weg'); blende = setTimeout(() => { satz.textContent = SAETZE[nr][1]; satz.classList.remove('weg') }, 170) } }
    wahl.textContent = p < .5 ? 'Nacht zeigen' : 'Tag zeigen'; faerbe()
  }

  // Unter der Bühne geht die Nacht weiter bis zum Namen. Ist die Zeile unter der Leiste verschwunden, kommt in einer knappen Sekunde der Grund des Studios zurück, rückwärts wieder die Nacht
  let grund = -1
  function faerbe() {
    const n = morgen ? 0 : ruhig ? +el.style.getPropertyValue('--abend') || 0 : p > .9 ? 1 : 0
    if (n !== grund) { grund = n; seite.style.setProperty('--es-n', n) }
  }
  let wandel = 0
  function tageszeit() {
    const neu = strecke.getBoundingClientRect().bottom < (morgen ? 64 : 40); if (neu === morgen) return
    morgen = neu; if (!a) return void seite.classList.toggle('es-morgen', morgen)   // Seite öffnet weiter unten: gleich im Grund des Studios, ohne Aufblitzen
    seite.classList.add('es-wandel'); void seite.offsetWidth; seite.classList.toggle('es-morgen', morgen); faerbe(); clearTimeout(wandel); wandel = setTimeout(() => seite.classList.remove('es-wandel'), 950)
  }

  // Lange Fassung mit Scrollfahrt oder ein einzelner Bildschirm. Die Uhrzeit bleibt beim Wechsel stehen
  function fassung() {
    const s = still(); if (s === ruhig) return; const q = p, erst = ruhig === null; ruhig = s; tu.hidden = s; wahl.hidden = !s
    if (!erst && a) { s ? a.stelle(q) : a.geh(q, true); lauf(q, uhr) } messe(); fahre(hand ?? linieZu(p)); faerbe()
  }

  // Der Motor misst die Strecke ab Seitenanfang, sonst blieben die ersten 64 Pixel unter der Leiste ohne Wirkung. Ohne Scrollfahrt gibt es keine Strecke, auch wenn die Bühne höher ist als ein sehr kleines Fenster
  const spur = { getBoundingClientRect() { const r = strecke.getBoundingClientRect(); return { top: r.top - 64, height: still() ? 0 : r.height + 64 } } }, quer = matchMedia('(max-aspect-ratio:78/100)')
  addEventListener('scroll', tageszeit, { passive: true }); tageszeit()
  messe(); fassung()
  // Zuerst das Foto vom Nachmittag, dann alles für den Abend. Zusammen nähmen sie sich auf langsamen Leitungen den Platz weg
  const foto = el.querySelector('img'); if (!foto.complete) await new Promise(r => { foto.onload = foto.onerror = r })
  a = await abend(el, { strecke: spur, seite: [leiste, strecke], lauf, still: 0, format: () => quer.matches ? 'hoch' : 'breit' })
  if (!a) return ohneAbend()
  wurzel.classList.add('es-da'); tageszeit(); messe(); lauf(a.p, a.uhr)
  new ResizeObserver(() => { messe(); fahre(hand ?? linieZu(p)) }).observe(linie); document.fonts?.ready.then(() => { messe(); fahre(hand ?? linieZu(p)) })
  ruhe.addEventListener('change', fassung); niedrig.addEventListener('change', fassung)
  addEventListener('beforeprint', () => seite.style.removeProperty('--es-n')); addEventListener('afterprint', () => { grund = -1; faerbe() })

  // Der Bus lässt sich ziehen und nimmt den ganzen Abend mit. Angetippt fährt er zur nächsten Haltestelle unter dem Zeiger
  const wo = e => { const x = e.clientX - linie.getBoundingClientRect().left - 9 - (zieht?.ab ?? 0); let i = 0; while (i < LETZTE - 1 && x >= X[i + 1]) i++; return klemm(i + (x - X[i]) / (X[i + 1] - X[i]), 0, LETZTE) }
  const nach = v => { ziel = { v, bis: performance.now() + 3600 }; a.geh(v >= LETZTE ? 1 : v <= 0 ? 0 : P[v] + 3e-5) }
  linie.addEventListener('pointerdown', e => {
    if (e.button || !e.isPrimary) return; messe(); zieht = { x: e.clientX, y: e.clientY, weit: false, ab: 0 }; const x = e.clientX - linie.getBoundingClientRect().left - 9 - ort(linieZu(p)); if (Math.abs(x) < 34) zieht.ab = x; linie.setPointerCapture(e.pointerId)
  })
  linie.addEventListener('pointermove', e => { if (!zieht || !(zieht.weit ||= Math.abs(e.clientX - zieht.x) > 4)) return; wurzel.classList.add('es-zieht'); hand = wo(e); ziel = null; fahre(hand); a.geh(stelleZu(hand), true) })
  linie.addEventListener('pointerup', e => { if (!zieht) return; const kurz = !zieht.weit; zieht.ab = 0; const v = wo(e); zieht = null; wurzel.classList.remove('es-zieht'); if (kurz) { hand = null; nach(Math.min(LETZTE, Math.floor(v + .62))) } })
  for (const n of ['pointercancel', 'lostpointercapture']) linie.addEventListener(n, () => { zieht = null; wurzel.classList.remove('es-zieht') })
  for (const n of ['wheel', 'touchmove', 'keydown']) addEventListener(n, () => { if (!zieht) hand = null }, { passive: true })
  // Mit den Pfeiltasten geht es von Haltestelle zu Haltestelle. Erst nach dem Ereignis losfahren, denn jede Taste hält eine laufende Fahrt an
  regler.addEventListener('keydown', e => {
    const da = ziel && performance.now() < ziel.bis ? ziel.v : linieZu(p), v = { ArrowRight: Math.floor(da + 1.02), ArrowUp: Math.floor(da + 1.02), PageUp: Math.floor(da + 1.02), ArrowLeft: Math.ceil(da - 1.02), ArrowDown: Math.ceil(da - 1.02), PageDown: Math.ceil(da - 1.02), Home: 0, End: LETZTE }[e.key]
    if (v === undefined) return; e.preventDefault(); setTimeout(() => nach(klemm(v, 0, LETZTE)))
  })
  regler.addEventListener('input', () => a.geh(stelleZu(regler.value / 100), true))   // Bedienhilfen stellen den Wert direkt
  wahl.addEventListener('click', () => a.stelle(p < .5 ? NACHT() : 0))

  // Andeutung beim Ankommen, einmal: Die Minute springt um, das Licht zuckt, der Bus ruckt an
  setTimeout(() => {
    if (still() || scrollY > 4 || zieht || p > .001 || document.hidden) return
    a.stelle(.04); setTimeout(() => { if (scrollY <= 4 && !zieht) a.stelle(wann('16:53') + .001) }, 300)
  }, 900)
  return a
}

// ---------- Logo ----------
// Der Name ist eine einzige Linie. Der Bus sitzt darauf wie eine Perle auf dem Draht: So weit er gefahren ist, steht das Wort da
function schriftzug() {
  const NS = 'http://www.w3.org/2000/svg', WORT = 'endstation', feld = $('es-fahrt'), svg = feld.querySelector('svg'), zug = $('es-zug'), dach = $('es-dach'), wagen = $('es-wagen'), kopf = $('es-e'), regler = $('es-stelle'), kegel = wagen.querySelectorAll('.es-kegel'), sagt = [...$('es-sagt').children], los = $('es-los'), lang = zug.getTotalLength(), HALT = 38, ENDE = lang + HALT
  // Abgetastete Linie. x beginnt bei -24, der winzige Rückzug am Anfang der Datei zählt nicht
  const n = Math.round(lang / 1.5), dl = lang / n, weg = pfad(zug.getAttribute('d')), Q = Array.from({ length: n + 1 }, (_, i) => { const q = weg.an(i * dl); return [Math.max(-24, q[0]), q[1]] }), T = 5
  // Richtung in jedem Punkt. An den Spitzen kehrt die Linie auf sich selbst zurück: Dort wendet der Bus nicht, er setzt zurück, darum zählt nur der Winkel bis auf eine halbe Drehung
  const W = new Float32Array(n + 1), spitz = new Uint8Array(n + 1); { let w = 0
    for (let i = 0; i <= n; i++) { const a = Q[Math.max(0, i - T)], b = Q[Math.min(n, i + T)], dx = b[0] - a[0], dy = b[1] - a[1]; if (Math.hypot(dx, dy) < T * dl * 1.2 && i > T && i < n - T) spitz[i] = 1; else { let v = Math.atan2(dy, dx); v += Math.round((w - v) / Math.PI) * Math.PI; w = v } W[i] = w }
    const V = W.slice(); for (let i = 0; i <= n; i++) { let s = 0, m = 0; for (let j = Math.max(0, i - 6); j <= Math.min(n, i + 6); j++) { s += V[j]; m++ } W[i] = s / m } }
  // Zeigt der Wagen in Fahrtrichtung oder setzt er zurück? Licht macht immer das Ende, das vorausfährt
  const nase = i => { const a = Q[Math.max(0, i - 3)], b = Q[Math.min(n, i + 3)]; return (b[0] - a[0]) * Math.cos(W[i]) + (b[1] - a[1]) * Math.sin(W[i]) < 0 ? 1 : 0 }
  // Fahrplan: in engen Kurven langsam, an den Spitzen fast im Stand, dazwischen zügig
  const S = new Float32Array(n + 1), TOP = 1300; for (let i = 0; i <= n; i++) { const k = Math.abs(W[Math.min(n, i + 3)] - W[Math.max(0, i - 3)]) / (6 * dl); S[i] = spitz[i] ? 260 : Math.min(TOP, Math.sqrt(16000 / Math.max(k, 1e-4))) }
  for (let i = 1; i <= n; i++) S[i] = Math.min(S[i], Math.sqrt(S[i - 1] ** 2 + 2 * 9000 * dl)); for (let i = n - 1; i >= 0; i--) S[i] = Math.min(S[i], Math.sqrt(S[i + 1] ** 2 + 2 * 9000 * dl))
  const tempo = s => s <= 0 ? TOP : s < lang ? S[Math.round(s / dl)] : Math.max(14, Math.min(TOP, Math.sqrt(2 * 3000 * Math.max(0, ENDE - s))))
  // Weg, der links von x liegt: So findet der Bus die Stelle unter dem Finger, auch wo die Linie hin und zurück läuft
  const F = new Float32Array(672); for (const q of Q) F[Math.round(q[0]) + 24] += dl; for (let i = 1; i < 672; i++) F[i] += F[i - 1]
  const nachX = x => x <= -24 ? x + 24 : x >= 646 ? lang + x - 646 : F[Math.round(x) + 24]
  let ab = 0; const bei = (x, y) => { for (let i = ab; i <= n; i++) if (Math.hypot(Q[i][0] - x, Q[i][1] - y) < 1.4) { ab = i; return i * dl } return lang }
  const BUCH = [[56.6, 76.5], [120, 100], [200, 100], [240, 100], [304, 100], [384, 100], [429, 100], [474, 100], [519, 100]].map(q => bei(...q)).concat(ENDE); ab = 0
  const D0 = bei(306.5, 3), D1 = bei(431.5, 3), LICHT = bei(471, 40)
  const glut = Array.from({ length: 11 }, (_, i) => { const g = document.createElementNS(NS, 'path'); g.setAttribute('d', zug.getAttribute('d')); g.style.stroke = `color-mix(in oklab,#f0a94f,currentColor ${Math.round((i / 10) ** 1.4 * 100)}%)`; $('es-glut').append(g); return g })
  kopf.style.strokeDasharray = `${BUCH[0]} ${lang + 99}`

  let art = 'steht', s = ENDE, hinten = 0, v = 0, ziel = ENDE, heiss = 0, vorn = 0, raf = 0, letzt = 0, zieht = null, warte = 0, ruhe1 = 0, massstab = 1
  const strich = (p, a, b) => { const l = Math.max(0, b - a); p.style.opacity = l > .5 ? 1 : 0; p.style.strokeDasharray = `${l.toFixed(1)} ${(lang + 99).toFixed(0)}`; p.style.strokeDashoffset = (-a).toFixed(1) }
  const rand = seite => { const r = svg.getBoundingClientRect(), k = r.width / 740; return seite < 0 ? -(r.left / k + 60) : lang + (innerWidth - r.right) / k + 130 }
  function zeichne() {
    const da = klemm(s, 0, lang), voll = da >= lang && hinten <= 0
    if (voll) { zug.style.strokeDasharray = 'none'; zug.style.strokeDashoffset = 0; zug.style.opacity = 1 } else strich(zug, hinten, da)
    const q = klemm((s - D0) / (D1 - D0), 0, 1); if (voll) { dach.style.strokeDasharray = 'none'; dach.style.opacity = 1 } else { dach.style.strokeDasharray = `${159 * q} 200`; dach.style.opacity = q > .01 && hinten < D0 ? 1 : 0 }
    feld.classList.toggle('licht', s >= LICHT && hinten < LICHT); feld.classList.toggle('fertig', art === 'steht')
    // Die frische Linie glüht hinter dem Bus nach und kühlt aus
    const w = 26 * heiss; glut.forEach((g, i) => { const b = da - i * w, a = Math.max(0, b - w - 1); if (w > .6 && b > 0 && s < lang + 200) { g.style.opacity = 1; g.style.strokeDasharray = `${(b - a).toFixed(1)} ${(lang + 99).toFixed(0)}`; g.style.strokeDashoffset = (-a).toFixed(1) } else g.style.opacity = 0 })
    let x, y, r = 0, hin = v < -1 ? 1 : v > 1 ? 0 : vorn; if (s <= 0) [x, y] = [-24 + s, 100]; else if (s >= lang) [x, y] = [646 + s - lang, 100]; else { const f = s / dl, i = Math.min(n - 1, Math.floor(f)), t = f - i; x = Q[i][0] + (Q[i + 1][0] - Q[i][0]) * t; y = Q[i][1] + (Q[i + 1][1] - Q[i][1]) * t; r = W[i] + (W[i + 1] - W[i]) * t; if (Math.abs(v) > 1) hin ^= nase(i) }
    vorn = hin; kegel.forEach((k, i) => k.classList.toggle('an', art !== 'steht' && i === vorn))
    if (art !== 'steht') sagt.forEach((e, i) => e.classList.toggle('da', hinten < 1 && s >= [BUCH[0], D1, LICHT][i]))
    wagen.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(r * 57.29578).toFixed(1)}) scale(${massstab.toFixed(2)})`)
    let b = 0; while (b < 10 && s >= BUCH[b] - 4) b++; if (document.activeElement !== regler || art !== 'zieht') regler.value = b; regler.setAttribute('aria-valuetext', b ? WORT.slice(0, b) : 'noch leer')
  }
  const starte = () => { if (!raf) { letzt = performance.now(); raf = requestAnimationFrame(takt) } }
  function fertig() { art = 'steht'; s = ENDE; hinten = 0; v = 0; heiss = 0; ziel = ENDE; zeichne() }
  // Am Ende steht alles einen Moment angeschrieben da, zuletzt leuchtet die Wendeschlaufe auf: Sie ist auch allein das Zeichen
  function schluss() { clearTimeout(ruhe1); sagt.forEach(e => e.classList.add('da')); sagt[0].textContent = 'Die Schlaufe allein ist das Zeichen.'; feld.classList.add('es-zeichen'); ruhe1 = setTimeout(leise, 2600) }
  function leise() { clearTimeout(ruhe1); feld.classList.remove('es-zeichen'); sagt.forEach(e => e.classList.remove('da')); ruhe1 = setTimeout(() => { sagt[0].textContent = 'Wendeschlaufe' }, 520) }
  function weiter(nach) { clearTimeout(warte); warte = setTimeout(() => { if (zieht || art !== 'zieht') return; if (ruhe.matches) { fertig(); return schluss() } art = 'faehrt'; starte() }, nach) }
  function takt(t) {
    raf = 0; const dt = Math.min(.05, (t - letzt) / 1000); letzt = t; const war = s
    if (art === 'faehrt') for (let i = 0; i < 6; i++) { v += (tempo(s) - v) * (1 - Math.exp(-dt / 6 / .035)); s += v * dt / 6; if (s >= ENDE - .4) break }
    else if (art === 'raus') { v = Math.min(3400, v + 3600 * dt); s += v * dt; hinten = Math.min(lang + 1, hinten + Math.max(300, v * 1.35) * dt); if (hinten > lang && s > rand(1)) { hinten = 0; s = rand(-1); v = TOP; art = 'faehrt' } }
    else if (art === 'zieht') { const z = ziel - s, a = 190 * z - 27.6 * v; v = klemm(v + a * dt, -4600, 4600); s += v * dt; if (Math.abs(z) < .3 && Math.abs(v) < 4) { s = ziel; v = 0 } }
    const schnell = (s - war) / Math.max(dt, .001); heiss += ((schnell > 60 && art !== 'raus' ? 1 : 0) - heiss) * (1 - Math.exp(-dt / (schnell > 60 ? .12 : .4)))
    if (art === 'faehrt' && s >= ENDE - .4) { fertig(); schluss(); return }
    zeichne(); if (art !== 'steht' && !(art === 'zieht' && s === ziel && heiss < .02)) starte(); else letzt = 0
  }
  function abfahren(leer) { clearTimeout(warte); if (art === 'faehrt' || art === 'raus') return; leise(); if (leer) { s = rand(-1); hinten = 0; v = TOP; art = 'faehrt' } else { v = 0; art = 'raus' } starte() }

  const masse = () => { massstab = klemm(30 / (36 * svg.getBoundingClientRect().width / 740), 1.12, 2.1); if (!raf) zeichne() }
  new ResizeObserver(masse).observe(svg); const setze = () => { los.hidden = ruhe.matches; if (ruhe.matches && art !== 'steht') fertig() }; ruhe.addEventListener('change', setze); setze()
  const xVon = e => { const r = svg.getBoundingClientRect(); return (e.clientX - r.left) / r.width * 740 - 32 }, nimm = z => { clearTimeout(warte); if (art !== 'zieht') { art = 'zieht'; hinten = 0 } if (feld.classList.contains('es-zeichen')) { leise(); sagt[0].textContent = 'Wendeschlaufe' } ziel = klemm(z, 0, ENDE); if (ruhe.matches) { s = ziel; v = 0; zeichne() } else starte() }
  feld.addEventListener('pointerdown', e => { if (e.button || !e.isPrimary) return; const x = xVon(e); zieht = { x: e.clientX, weit: false, ab: Math.abs(nachX(x) - s) < 260 ? s - nachX(x) : 0 }; feld.setPointerCapture(e.pointerId) })
  feld.addEventListener('pointermove', e => { if (!zieht || !(zieht.weit ||= Math.abs(e.clientX - zieht.x) > 3)) return; wurzelZieht(true); nimm(nachX(xVon(e)) + zieht.ab) })
  feld.addEventListener('pointerup', e => { if (!zieht) return; const kurz = !zieht.weit; zieht = null; wurzelZieht(false); if (kurz) nimm(nachX(xVon(e))); weiter(kurz ? 1100 : 700) })
  for (const t of ['pointercancel', 'lostpointercapture']) feld.addEventListener(t, () => { if (!zieht) return; zieht = null; wurzelZieht(false); weiter(400) })
  regler.addEventListener('input', () => { const b = +regler.value; nimm(b ? BUCH[b - 1] : 0); weiter(4000) }); regler.addEventListener('blur', () => { if (art === 'zieht' && !zieht) weiter(300) })
  los.addEventListener('click', () => abfahren(false))

  // Beim ersten Erscheinen schreibt der Bus den Namen einmal von selbst. Bis dahin ist die Linie leer, ausser der Name war beim Laden schon zu sehen
  let gezeigt = ruhe.matches || feld.getBoundingClientRect().top < innerHeight; if (!gezeigt) { s = rand(-1); art = 'wartet' } zeichne()
  new IntersectionObserver(es => { const e = es.at(-1); if (e.isIntersecting && !gezeigt) { gezeigt = true; art = 'steht'; ruhe.matches ? fertig() : abfahren(true) } else if (!e.isIntersecting && gezeigt && art !== 'steht') { cancelAnimationFrame(raf); raf = 0; clearTimeout(warte); zieht = null; fertig() } }, { threshold: .5 }).observe(feld)
  return { stand: () => ({ s, art, lang, ENDE, dreh: W[n] / Math.PI, BUCH, D0, D1, LICHT }), nimm, fertig, abfahren }
}
const wurzelZieht = an => document.documentElement.classList.toggle('es-zieht', an)

// Ohne WebGL oder wenn ein Bild fehlt: ein Bildschirm mit dem Foto vom Nachmittag
// Mit zwei Originalaufnahmen lässt sich auch ohne WebGL der Abend vergleichen.
function ohneAbend(){
 const strecke=$('es-strecke'), el=$('es-buehne'), wahl=$('es-wahl')
 if(strecke.classList.contains('es-starr'))return
 strecke.classList.add('es-starr')
 el.classList.remove('an')
 const foto=el.querySelector('.es-bild')
 const ansicht=foto.cloneNode(true)
 ansicht.classList.add('nachtbild')
 ansicht.querySelector('source').srcset='../bilder/wendeplatz-hoch.webp'
 const bild=ansicht.querySelector('img')
 bild.removeAttribute('srcset')
 bild.removeAttribute('fetchpriority')
 bild.src='../bilder/wendeplatz-quer.webp'
 bild.alt='Der letzte Bus am beleuchteten Wendeplatz.'
 foto.after(ansicht)
 $('es-tu').hidden=true
 wahl.hidden=true
 function beleuchte(nacht){
  foto.hidden=nacht
  ansicht.hidden=!nacht
  el.classList.toggle('dunkel',nacht)
  for(const teil of [strecke,$('leiste')])teil.style.setProperty('--abend',nacht?'1':'0')
  const zeit=nacht?'22:33':'16:52'
  el.querySelector('[data-uhr]').textContent=zeit
  el.querySelectorAll('.es-uhr b').forEach((z,i)=>z.textContent=zeit[i]===':'?'.':zeit[i])
  $('es-geschieht').textContent=nacht?'Der Bus hält an der beleuchteten Stube.':SAETZE[0][1]
  wahl.textContent=nacht?'Tag zeigen':'Nacht zeigen'
 }
 beleuchte(false)
 bild.decode().then(()=>{wahl.hidden=false}).catch(()=>{})
 wahl.addEventListener('click',()=>beleuchte(!foto.hidden))
}

const a = buehne().catch(f => { console.error('Endstation:', f); ohneAbend() }), l = schriftzug()
