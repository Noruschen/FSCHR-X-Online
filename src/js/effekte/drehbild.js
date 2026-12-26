// Drehbild: ein Gegenstand, rundum aufgenommen. Das Standbild steht als gewöhnliches Bild in der Seite, die Serie lädt danach und liegt genau darüber.
//   <div class="dreh"><div class="dreh__feld"><picture>…</picture></div></div>       Mass und Ort: src/css/drehbild.css
//   const d = drehbild(el, { paket, rund, je, ziehbar, start })
//     paket    Adresse der Serie (pruefung/arbeit/firn/blender/packen.py) oder eine Funktion, die sie liefert
//     rund     true: nach dem letzten Bild folgt das erste. false: eine Strecke von 0 bis n - 1, zum Beispiel ein wachsender Stein
//     je       Bilder pro gezogenem Bildpunkt
//   await d.bereit      true, sobald sich etwas drehen lässt, false, wenn die Serie nicht ankommt: Dann bleibt das Standbild
//   d.geh(p, s)         an die Stelle p fahren, in s Sekunden
//   d.laufe(v)          von selbst weiterdrehen, v Bilder pro Sekunde. 0 hält an
//   d.p, d.n, d.wechsle(paket), d.ende()
// Ereignisse am Element: «gedreht» bei jeder Bewegung von Hand, «serie» mit detail 0 bis 1, solange geladen wird
import { ruhe } from '../ruhe.js'

const klemm = (x, a, b) => Math.min(b, Math.max(a, x)), sanft = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2

// Lädt ein Paket und meldet jedes Bild, sobald es ganz da ist
async function hole(url, kopfDa, bildDa, halt) {
  const r = await fetch(url, { signal: halt }); if (!r.ok) throw new Error(r.status)
  let b, voll = 0, kopf = null, ab = 0, k = 0
  const lies = () => {
    if (!kopf && voll > 4) { const l = new DataView(b.buffer).getUint32(0, true); if (voll >= 4 + l) { kopf = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + l))); ab = 4 + l; kopfDa(kopf) } }
    while (kopf && k < kopf.stellen.length) { const [i, l] = kopf.stellen[k]; if (voll < ab + l) break; bildDa(i, new Blob([b.slice(ab, ab + l)], { type: 'image/webp' }), ++k / kopf.stellen.length); ab += l }
  }
  // In der geteilten Vorschau reist die Serie als Text
  if (url.endsWith('.txt')) { b = Uint8Array.from(atob(await r.text()), z => z.charCodeAt(0)); voll = b.length; lies(); return }
  const weit = +r.headers.get('content-length'), gepackt = r.headers.get('content-encoding')
  if (!r.body || !weit || gepackt) { b = new Uint8Array(await r.arrayBuffer()); voll = b.length; lies(); return }
  b = new Uint8Array(weit); const strom = r.body.getReader()
  for (;;) { const { done, value } = await strom.read(); if (done) break; if (voll + value.length > b.length) { const g = new Uint8Array((voll + value.length) * 2); g.set(b); b = g } b.set(value, voll); voll += value.length; lies() }
}

export function drehbild(el, { paket, rund = true, je = .24, ziehbar = true, start = 0, halt = 14 } = {}) {
  const feld = el.querySelector('.dreh__feld') || el, c = document.createElement('canvas'), x = c.getContext('2d'); c.setAttribute('aria-hidden', 'true'); feld.append(c)
  let nachmalen = 0, n = 0, da = [], lager = new Map(), p = start, v = 0, lauf = 0, fahrt = null, taktet = false, sicht = true, vorher = 0, gemalt = '', tot = false, abbruch = null, weg = 1, fertig, platz = halt // ausgepackte Bilder, höchstens rund 60 MB und kurz das Doppelte
  const d = { get n() { return n }, get p() { return p }, bereit: null, geh, laufe, wechsle, stups: k => { fahrt = null; v = k; weck() }, ende, el }
  const mod = i => rund ? ((i % n) + n) % n : klemm(i, 0, n - 1)

  // ---- Bilder: gepackt liegen alle da, ausgepackt nur jene um die jetzige Stelle ----
  const abstand = (i, q = p) => { const a = Math.abs(i - (rund ? mod(q) : q)); return rund ? Math.min(a, n - a) : a }
  function packAus(i) {
    if (lager.has(i) || !da[i]) return; lager.set(i, null); const meins = da
    createImageBitmap(da[i]).then(b => { if (tot || meins !== da || !lager.has(i)) return b.close(); lager.set(i, b); if (lager.size > platz * 2) aufraeumen(); if (abstand(i) < 2.5) { gemalt = ''; if (!taktet && !nachmalen) nachmalen = requestAnimationFrame(() => { nachmalen = 0; if (!taktet) male() }) } }, () => lager.delete(i))
  }
  function aufraeumen() { for (const [i] of [...lager].sort((a, b) => abstand(b[0]) - abstand(a[0])).slice(0, lager.size - platz)) { lager.get(i)?.close(); lager.delete(i) } }
  function vorrat() { const m = Math.round(p), s = Math.sign(weg) || 1; for (const o of [0, s, 2 * s, -s, 3 * s, 4 * s, -2 * s, 5 * s, 6 * s, 7 * s]) { const i = mod(m + o); if (!da[i]) continue; packAus(i) } }
  // Nächstes ausgepacktes Bild in eine Richtung
  function nah(q, r) { for (let o = 0; o < Math.min(n, 24); o++) { const i = q + o * r; if (!rund && (i < 0 || i > n - 1)) return null; if (lager.get(mod(i))) return i } return null }

  function male() {
    if (!n || tot) return; vorrat(); const a = nah(Math.floor(p), -1), b = nah(Math.floor(p) + 1, 1); if (a === null && b === null) return
    const w = a === null ? b : a, z = a === null || b === null ? 0 : (p - a) / (b - a), eng = b !== null && a !== null && b - a < 3.5, t = eng ? z : z > .5 ? 1 : 0, art = `${mod(w)}|${b === null ? '' : mod(b)}|${t.toFixed(3)}`; if (art === gemalt) return; gemalt = art
    x.globalAlpha = 1; x.drawImage(lager.get(mod(t === 1 ? b : w)), 0, 0); if (t > .01 && t < 1) { x.globalAlpha = t; x.drawImage(lager.get(mod(b)), 0, 0) }
    // Genau am Anfang liegt das feinere Standbild frei
    const deckung = !d.fremd && Math.abs(p - start) < .02 ? '0' : '1'
    if (c.style.opacity !== deckung) c.style.opacity = deckung
  }

  // ---- Takt: Hand, Schwung, Fahrt und langsames Drehen ----
  function takt(j) {
    if (tot) return; const dt = Math.min(.05, (j - vorher) / 1000 || .016); vorher = j; const alt = p
    if (hand) { v = v * .7 + (hand.neu - hand.letzt) / dt * .3; p = hand.neu; hand.letzt = hand.neu }
    else if (fahrt) { fahrt.t = Math.min(1, fahrt.t + dt / fahrt.s); p = fahrt.von + (fahrt.zu - fahrt.von) * sanft(fahrt.t); if (fahrt.t === 1) { fahrt = null; v = 0 } }
    else { const ziel = lauf; v = ziel + (v - ziel) * Math.exp(-dt * (Math.abs(v) > Math.abs(ziel) ? 1.7 : 1.1)); p += v * dt; if (!lauf && Math.abs(v) < 1.2) { v = 0; const r = Math.round(p); p += (r - p) * Math.min(1, dt * 7); if (Math.abs(r - p) < .012) p = r } }
    if (!rund) { p = klemm(p, 0, n - 1) } else if (!hand && !fahrt && Math.abs(p) > n * 4) p = mod(p)
    if (p !== alt) weg = p - alt; male(); if (hand || Math.abs(p - alt) > 1e-6) el.dispatchEvent(new CustomEvent('gedreht', { detail: { p: mod(p), hand: !!hand } }))
    const weiter = hand || fahrt || v || lauf || p !== Math.round(p); if (!weiter || !sicht || document.hidden) { taktet = false; return } requestAnimationFrame(takt)
  }
  function weck() { if (taktet || tot || !n || !sicht || document.hidden) return; taktet = true; vorher = performance.now(); requestAnimationFrame(takt) }

  function geh(z, s = .8) {
    if (!n) { p = start = z; return } v = 0; let zu = rund ? mod(z) : klemm(z, 0, n - 1); if (rund) { const m = mod(p); zu = p + (zu - m); if (zu - p > n / 2) zu -= n; if (p - zu > n / 2) zu += n }
    if (!s || ruhe.matches) { p = zu; fahrt = null; gemalt = ''; male(); return } fahrt = { von: p, zu, t: 0, s }; weck()
  }
  function laufe(k) { lauf = ruhe.matches ? 0 : k; weck() }

  // ---- Hand ----
  let hand = null, unten = null
  const kannWeg = e => e.target.closest('a,button,input,select,label,summary,[data-ohne-drehen]')
  function ab(e) { if (!n || e.button || kannWeg(e)) return; unten = { id: e.pointerId, x: e.clientX, y: e.clientY, p } }
  function zieh(e) {
    if (!unten || e.pointerId !== unten.id) return; const dx = e.clientX - unten.x
    if (!hand) { if (Math.abs(dx) < 4 || Math.abs(dx) < Math.abs(e.clientY - unten.y)) return; hand = { neu: p, letzt: p }; unten.x = e.clientX; unten.p = p; fahrt = null; lauf = 0; v = 0; try { el.setPointerCapture(e.pointerId) } catch {} el.classList.add('dreh--zieht'); weck(); return }
    hand.neu = rund ? unten.p + dx * je : klemm(unten.p + dx * je, 0, n - 1); weck()
  }
  function auf(e) { if (!unten || e.pointerId !== unten.id) return; unten = null; if (!hand) return; hand = null; if (ruhe.matches) v = 0; v = klemm(v, -260, 260); el.classList.remove('dreh--zieht'); weck() }
  function taste(e) {
    if (e.target !== el || !n || e.altKey || e.ctrlKey || e.metaKey) return; const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!s && e.key !== 'Home') return
    e.preventDefault(); lauf = 0; v = 0; const grund = fahrt ? fahrt.zu : Math.round(p), zu = s ? grund + s * Math.max(1, Math.round(n / 30)) : rund ? Math.round(p / n) * n : 0
    if (ruhe.matches) { p = rund ? zu : klemm(zu, 0, n - 1); gemalt = ''; male() } else { fahrt = { von: p, zu: rund ? zu : klemm(zu, 0, n - 1), t: 0, s: .35 }; weck() } el.dispatchEvent(new CustomEvent('gedreht', { detail: { p: mod(zu), hand: true } }))
  }
  if (ziehbar) { el.addEventListener('pointerdown', ab); el.addEventListener('pointermove', zieh); el.addEventListener('pointerup', auf); el.addEventListener('pointercancel', auf); el.addEventListener('keydown', taste); el.style.touchAction = 'pan-y' }

  // ---- Laden ----
  function wechsle(neu, { behalte = false } = {}) {
    abbruch?.abort(); abbruch = new AbortController(); const meins = [], halt2 = abbruch.signal, alt = lager; paket = neu; let auf1, zahl = 0; const b = new Promise(r => auf1 = r)
    const url = typeof neu === 'function' ? neu() : neu; if (!url) { auf1(false); return b }
    hole(url, k => {
      if (tot || halt2.aborted) return; for (const [, z] of alt) z?.close(); lager = new Map(); da = meins; n = k.n; gemalt = ''; const [fx, fy, fw, fh] = k.feld; platz = Math.max(9, Math.min(halt, Math.round(6e7 / (fw * fh * 4))))
      c.width = fw; c.height = fh; c.style.cssText = `left:${fx / k.b * 100}%;top:${fy / k.h * 100}%;width:${fw / k.b * 100}%;height:${fh / k.h * 100}%;opacity:0`; c.classList.toggle('dreh__weich', fw < k.b || fh < k.h); if (!behalte) p = start; p = rund ? p : klemm(p, 0, n - 1); fertig?.(k)
    }, (i, bild, teil) => {
      if (tot || halt2.aborted) return; if (!meins[i]) zahl++; meins[i] = bild; if (abstand(i) < 9) packAus(i)
      if (zahl === Math.min(n, 12)) { auf1(true); weck() } el.dispatchEvent(new CustomEvent('serie', { detail: teil })); if (teil === 1) { gemalt = ''; auf1(true); weck() }
    }, halt2).catch(e => { if (e.name !== 'AbortError') console.info('Die Bildserie ist nicht angekommen, das Standbild bleibt.', e.message); auf1(false) })
    return d.bereit = b
  }
  const io = new IntersectionObserver(es => { const e = es.at(-1); sicht = e.isIntersecting; weck() }); io.observe(el); const wach = () => weck(); document.addEventListener('visibilitychange', wach); const still = () => { if (ruhe.matches) { lauf = 0; v = 0; fahrt = null; p = Math.round(p); gemalt = ''; male() } }; ruhe.addEventListener('change', still)
  function ende() { tot = true; cancelAnimationFrame(nachmalen); abbruch?.abort(); io.disconnect(); document.removeEventListener('visibilitychange', wach); ruhe.removeEventListener('change', still); for (const [, b] of lager) b?.close(); lager.clear(); da = []; c.remove(); for (const [a, f] of [['pointerdown', ab], ['pointermove', zieh], ['pointerup', auf], ['pointercancel', auf], ['keydown', taste]]) el.removeEventListener(a, f) }
  wechsle(paket); return d
}
