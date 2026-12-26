// Das Eis bricht beim Antippen am Finger, beim Scrollen über dem Brillanten.
// Die Scherben bleiben am Bild, auch wenn die Seite schon weiterläuft.
import { drehbild } from '../../src/js/effekte/drehbild.js'
import { ruhe } from '../../src/js/ruhe.js'
const quer = new URL('./serie/ring-quer.bin', import.meta.url).href
const hoch = new URL('./serie/ring-hoch.bin', import.meta.url).href
const querGross = new URL('./serie/ring-quer-gross.bin', import.meta.url).href
const hochGross = new URL('./serie/ring-hoch-gross.bin', import.meta.url).href

export const hochkant = matchMedia('(max-aspect-ratio:4/5)')
const spart = () => navigator.connection?.saveData || /2g|3g/.test(navigator.connection?.effectiveType || '')
// Auf Computern und Tablets mit feinen Punkten kommt die Serie in anderthalbfacher Grösse. Handys bekommen die kleine, in der geteilten Vorschau fehlt die grosse
const serie = () => { const punkte = spart() ? 0 : innerWidth * devicePixelRatio; return hochkant.matches ? punkte > 1400 && hochGross || hoch : punkte > 1900 && querGross || quer }
const ruhig = f => 'requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 2500 }) : setTimeout(f, 600)

export function buehne(el, { beimBruch, beimFrieren, tempo = 5 } = {}) {
  const $ = s => el.querySelector(s), ring = $('.dreh'), eis = $('.eis'), frei = $('.frei'), anhalten = $('[data-halt]'), melde = t => { const m = $('[data-meldung]'); if (m) m.textContent = t }
  let scheibe = null, abkuerzen = null, geladen = false, mitten = false, steht = false, angefasst = false
  const d = drehbild(ring, { paket: null, je: matchMedia('(pointer:coarse)').matches ? .34 : .17 })

  // ---- Serie: erst wenn die Seite steht. Wer Daten spart, lädt sie beim Bruch ----
  function hole() { if (geladen) return; geladen = true; d.wechsle(serie()).then(ja => { ring.classList.toggle('dreh--da', ja); if (ja && el.dataset.eis === '0') dreht() }) }
  hochkant.addEventListener('change', () => { if (geladen) { geladen = false; hole() } })
  const dreht = () => d.laufe(steht || ruhe.matches ? 0 : tempo)
  const stelle = offen => { el.dataset.eis = offen ? 0 : 1; eis.inert = offen; frei.inert = !offen; ring.tabIndex = offen ? 0 : -1 }
  const holeGlas = () => scheibe ??= import('../../src/js/effekte/glas.js').then(async m => { const g = m.glas(el, { innen: true, wechsel: stelle, ton: [.055, .10, .155], dicke: 13 }); return await g.bereit ? g : null }).catch(() => null)
  const nachher = () => ruhig(() => { holeGlas(); if (!spart()) hole() }); document.readyState === 'complete' ? nachher() : addEventListener('load', nachher, { once: true })

  // ---- Bruch ----
  function auf() {
    if (el.dataset.eis !== '0') stelle(true)
    beimBruch?.()
    melde('Das Eis ist gebrochen. Der Ring steht frei im Schnee.')
  }

  // Ein kurzer Schubs reicht. Bei einer längeren Wischbewegung holen die
  // Scherben den Finger ein, bevor der Ring aus dem Bild scrollt.
  function aufrollen(g) {
    const foto = $('.dreh__feld').getBoundingClientRect(), rahmen = el.getBoundingClientRect()
    const x = foto.left - rahmen.left + foto.width * (hochkant.matches ? .5 : .66)
    const y = foto.top - rahmen.top + foto.height * (hochkant.matches ? .515 : .415)
    const start = scrollY, weg = rahmen.height * .62
    let fortschritt = .012, zuletzt = performance.now(), id
    function ende() {
      cancelAnimationFrame(id)
      abkuerzen = null
      // Mit neu eingeschalteter Ruhe zeichnet der Effekt kein Schlussbild.
      if (ruhe.matches) { g.ende(); scheibe = null }
      else g.stelle(1)
    }
    function bild() {
      const jetzt = performance.now()
      fortschritt = Math.max(fortschritt + (jetzt - zuletzt) / 1150, (scrollY - start) / weg)
      zuletzt = jetzt
      if (fortschritt >= 1 || ruhe.matches || document.hidden || Math.abs(el.clientWidth - rahmen.width) > 1) return ende()
      g.stelle(fortschritt, x, y)
      id = requestAnimationFrame(bild)
    }
    abkuerzen = ende
    bild()
  }

  async function brich(x, y, taste, scrollen = false) {
    if (el.dataset.eis === '0' || mitten) return
    mitten = true
    angefasst = true
    hole()
    try {
      const g = scrollen && ruhe.matches ? null : await Promise.race([holeGlas(), new Promise(r => setTimeout(r, scrollen ? 260 : 1400, null))])
      if (scrollen) {
        if (g && !ruhe.matches && el.getBoundingClientRect().bottom > 0) aufrollen(g)
        auf()
        dreht()
      } else {
        const frei = () => { auf(); if (taste) ring.focus({ preventScroll: true }) }
        if (g) { const weg = g.brich(x, y, frei); setTimeout(dreht, 700); await weg }
        else { frei(); dreht() }
      }
    } finally { mitten = false }
  }

  // Die ersten Pixel können von Safaris Gummibandeffekt stammen. Kein
  // preventDefault, keine Fokusverschiebung, keine Aktion unterhalb der Bühne.
  let von = Math.max(0, scrollY)
  function beimScrollen() {
    const y = Math.max(0, scrollY)
    if (mitten || el.dataset.eis === '0' || y < von) { von = y; return }
    if (y - von < 12) return
    const r = el.getBoundingClientRect()
    von = y
    if (r.bottom <= 0 || r.top >= innerHeight) return
    brich(null, null, false, true)
  }
  addEventListener('scroll', beimScrollen, { passive: true })

  async function friere() {
    if (el.dataset.eis === '1' || mitten) return
    abkuerzen?.()
    mitten = true
    d.laufe(0)
    d.geh(0, .7)
    await new Promise(r => setTimeout(r, ruhe.matches ? 0 : 520))
    const g = ruhe.matches ? null : await holeGlas()
    const zu = () => { stelle(false); beimFrieren?.(); melde('Der Ring liegt wieder unter dem Eis.') }
    if (g) await g.heile(zu)
    else zu()
    mitten = false
    $('[data-brechen]')?.focus({ preventScroll: true })
  }
  eis.addEventListener('click', e => { const k = e.target.closest('button'), r = (k || eis).getBoundingClientRect(), taste = !e.detail; brich(taste ? r.left + r.width / 2 : e.clientX, taste ? r.top + r.height / 2 : e.clientY, taste) })
  $('[data-frieren]')?.addEventListener('click', friere)
  let zeig = () => {}
  if (anhalten) { zeig = () => { const a = steht || ruhe.matches; anhalten.textContent = a ? 'Bewegung starten' : 'Bewegung anhalten' }; anhalten.addEventListener('click', () => { if (ruhe.matches) steht = false, ruhe.setze(false); else if (steht) steht = false; else ruhe.setze(true); zeig(); dreht() }); ruhe.addEventListener('change', () => { zeig(); if (el.dataset.eis === '0') dreht() }); zeig() }

  // ---- Drehen: Winkel ansagen, einmal auf die Farben hinweisen ----
  let gesagt = 0
  ring.addEventListener('gedreht', e => {
    if (e.detail.hand && !steht) { steht = true; zeig() } // wer selbst dreht, hält das Drehen an
    const w = Math.round(e.detail.p / d.n * 180) % 180; if (!e.detail.hand && Math.abs(w - gesagt) < 6) return; gesagt = w; ring.setAttribute('aria-valuenow', w); ring.setAttribute('aria-valuetext', `${w} Grad`)
    if (e.detail.hand && !ring.hasAttribute('data-gedreht')) { ring.dataset.gedreht = ''; const h = $('[data-hinweis]'); if (h) { h.style.opacity = 0; setTimeout(() => { h.textContent = 'Die Farben im Schnee kommen aus dem Stein.'; h.style.opacity = '' }, 320) } }
  })
  stelle(el.dataset.eis === '0'); if (el.dataset.eis === '0') hole()
  return { brich, friere, d, hole, get angefasst() { return angefasst }, ende() { removeEventListener('scroll', beimScrollen); abkuerzen?.(); d.ende(); scheibe?.then(g => g?.ende()) } }
}
