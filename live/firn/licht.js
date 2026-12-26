// Der Weg des Lichts: Beim Scrollen läuft ein Strahl durch den Stein. Die Zeichnung liegt genau auf dem Bild, beide kommen aus denselben Ebenen.
import { ruhe, niedrig } from '../../src/js/ruhe.js'

const klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), teil = (p, a, b) => klemm((p - a) / (b - a)), weich = x => x * x * (3 - 2 * x)
// Strecke je Abschnitt: von aussen auf die Tafel, zur ersten Facette, hinüber, zurück zur Tafel
const WEG = [[.07, .15], [.15, .27], [.34, .44], [.52, .62]], WINKEL = [.27, .44, .62], SCHRITT = [.07, .27, .44, .62]

export function licht(el) {
  const strahl = [...el.querySelectorAll('.l-strahl path')], winkel = [...el.querySelectorAll('.l-winkel')], schritte = [...el.querySelectorAll('.stein__schritte li')], bild = el.querySelector('.stein__bild'); let da = false, taktet = false, ist = -1
  const still = () => ruhe.matches || niedrig.matches
  function male(p) {
    if (Math.abs(p - ist) < 1e-4) return; ist = p; strahl.forEach((s, i) => { const z = teil(p, ...WEG[i]); s.style.setProperty('--z', z); s.style.visibility = z ? '' : 'hidden' }); winkel.forEach((w, i) => w.classList.toggle('an', p > WINKEL[i] - .015))
    const f = weich(teil(p, .62, .8)); bild.style.setProperty('--facher', f); bild.style.setProperty('--feuer', weich(teil(p, .60, .86))); let k = 0; SCHRITT.forEach((s, i) => { if (p >= s - .04) k = i }); schritte.forEach((s, i) => s.classList.toggle('an', i === k))
  }
  const ort = () => { const r = el.getBoundingClientRect(); return klemm(-r.top / Math.max(1, r.height - innerHeight)) }
  const takt = () => { taktet = false; if (da && !still()) male(ort()) }, rolle = () => { if (da && !still() && !taktet) { taktet = true; requestAnimationFrame(takt) } }
  // Beim Umschalten wechselt der Abschnitt seine Höhe. Safari hält die Lesestelle nicht selbst: Wer weiter unten liest, bleibt dort
  function stelle(e) { const s = still(), nach = el.nextElementSibling, y = nach.getBoundingClientRect().top; el.classList.toggle('stein--faehrt', !s); if (e && y < innerHeight / 2) scrollBy({ top: nach.getBoundingClientRect().top - y, behavior: 'instant' }); ist = -1; if (s) { male(1); strahl.forEach(x => { x.style.visibility = '' }) } else male(ort()) }
  new IntersectionObserver(es => { const e = es.at(-1); da = e.isIntersecting; rolle() }, { rootMargin: '20% 0px' }).observe(el); addEventListener('scroll', rolle, { passive: true }); addEventListener('resize', rolle); ruhe.addEventListener('change', stelle); niedrig.addEventListener('change', stelle); stelle()
}
