// Ruhe: gilt, wenn das Gerät weniger Bewegung verlangt oder jemand «Bewegung anhalten» gewählt hat. Verhält sich wie matchMedia.
const geraet = matchMedia('(prefers-reduced-motion: reduce)'), hoerer = new Set()
// Fragt jemand geraet.matches in jedem Bild ab, meldet Chromium die Änderung nicht mehr. Darum steht der Wert hier und wechselt nur mit der Meldung
let weniger = geraet.matches, wahl = null; try { wahl = sessionStorage.getItem('fschr-mix-ruhe') } catch {}
export const ruhe = {
  get matches() { return wahl === null ? weniger : wahl === '1' },
  addEventListener(_, f) { hoerer.add(f) }, removeEventListener(_, f) { hoerer.delete(f) },
  setze(ja) { wahl = ja === weniger ? null : ja ? '1' : '0'; try { wahl === null ? sessionStorage.removeItem('fschr-mix-ruhe') : sessionStorage.setItem('fschr-mix-ruhe', wahl) } catch {} melde() },
}
// Handy quer oder stark vergrösserte Ansicht: Für die langen Fahrten fehlt die Höhe, dort steht die ruhige Fassung
export const niedrig = matchMedia('(max-height:503px)')
const melde = () => { document.documentElement.classList.toggle('ruhig', ruhe.matches); hoerer.forEach(f => f(ruhe)) }
geraet.addEventListener('change', e => { weniger = e.matches; melde() }); addEventListener('storage', e => { if (e.key === 'fschr-mix-ruhe') { wahl = e.newValue; melde() } })
document.documentElement.classList.toggle('ruhig', ruhe.matches)
