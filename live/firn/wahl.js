// Dein Ring: Schliff, Metall, Karat und Grösse. Zu jeder Verbindung von Schliff und Metall gibt es eine Bildserie mit 16 Steingrössen, der Regler fährt darin hin und her.
import { drehbild } from '../../src/js/effekte/drehbild.js'
const asset = (pfad) => new URL(pfad, import.meta.url).href

const STEIN = { brillant: 1, smaragd: .9, kissen: .86 }, RING = { gelb: 2900, rot: 2900, weiss: 3150 }, MASS = { brillant: [6.51], smaragd: [6.71, 4.83], kissen: [5.96, 5.96] }
export const SCHLIFF = { brillant: 'Brillant', smaragd: 'Smaragdschliff', kissen: 'Kissenschliff' }, METALL = { gelb: 'Gelbgold', rot: 'Rotgold', weiss: 'Weissgold' }
const ZUM = { brillant: 'Rund, mit 57\u00a0Facetten.', smaragd: 'Rechteckig, mit Stufen am Rand. Auch dieser Stein ist ein Diamant.', kissen: 'Quadratisch, mit runden Ecken.' }
const AUS = { gelb: '750er Gold mit Silber und Kupfer.', rot: '750er Gold mit mehr Kupfer als Silber.', weiss: '750er Gold, mit Palladium entfärbt.' }
export const stein = (s, k) => Math.round(8200 * k ** 1.75 * STEIN[s] / 50) * 50, preis = (s, m, k) => RING[m] + stein(s, k), chf = n => 'CHF\u00a0' + String(n).replace(/\B(?=(\d{3})+$)/g, "'")
const masse = (s, k) => MASS[s].map(m => (m * Math.cbrt(k)).toFixed(1)).join('\u00a0×\u00a0')

export function wahl(el, { beimWechsel } = {}) {
  const f = el.querySelector('#wahl'), $ = s => el.querySelector(s), feld = $('#wahl-bild'), foto = $('#wahl-foto'), w = { schliff: 'brillant', metall: 'gelb', karat: 1, groesse: 14, beruehrt: false }
  const stelle = k => Math.round((k - .5) * 10), adresse = () => `${w.schliff}-${w.metall}`; let d = null, liegt = '', zeit = 0, meldung = 0
  // Die Serie lädt erst, wenn der Abschnitt in die Nähe kommt
  new IntersectionObserver((es, io) => { const e = es.at(-1); if (!e.isIntersecting) return; io.disconnect(); liegt = adresse(); d = drehbild(feld, { paket: asset(`./serie/wahl-${liegt}.bin`), rund: false, ziehbar: false, start: stelle(w.karat), halt: 18 }) }, { rootMargin: '90% 0px' }).observe(el)
  function zeige() {
    if (!d) return; const a = adresse(), z = stelle(w.karat); if (a !== liegt) { liegt = a; const b = asset(`./bilder/wahl-${a}.webp`); if (b) foto.src = b; d.fremd = false; d.geh(z, .25); d.wechsle(asset(`./serie/wahl-${a}.bin`), { behalte: true }) } else d.geh(z, .28)
    foto.alt = `${SCHLIFF[w.schliff]} mit ${w.karat.toFixed(2)} Karat auf einem Ring aus ${METALL[w.metall]}, er steht auf schwarzem Eis.`
  }
  function lies() {
    w.schliff = f.schliff.value; w.metall = f.metall.value; w.karat = +f.karat.value; w.groesse = +f.groesse.value; const p = preis(w.schliff, w.metall, w.karat), st = stein(w.schliff, w.karat), g = w.groesse
    $('#hilfe-schliff').textContent = ZUM[w.schliff]; $('#hilfe-metall').textContent = `${AUS[w.metall]} 750 heisst: Drei Viertel des Metalls sind reines Gold.`; $('#karat-wert').textContent = `${w.karat.toFixed(2)} Karat`; $('#hilfe-karat').textContent = `${masse(w.schliff, w.karat)}\u00a0mm${w.schliff === 'brillant' ? ' Durchmesser' : ''}, ${(w.karat * .2).toFixed(2)}\u00a0Gramm. Karat ist ein Gewicht.`
    $('#groesse-wert').textContent = `Grösse ${g}`; $('#hilfe-groesse').textContent = g === 8 || g === 28 ? 'Kleinere und grössere Ringe messen wir in der Werkstatt.' : `Innenumfang ${g + 40}\u00a0mm, Innendurchmesser ${((g + 40) / Math.PI).toFixed(1)}\u00a0mm`; for (const b of el.querySelectorAll('[data-groesse]')) b.disabled = +b.dataset.groesse < 0 ? g <= 8 : g >= 28
    $('#preis').textContent = chf(p); $('#preis-teile').textContent = `Ring in ${METALL[w.metall]} ${chf(p - st)}, ${SCHLIFF[w.schliff]} mit ${w.karat.toFixed(2)}\u00a0Karat ${chf(st)}`; for (const r of f.querySelectorAll('input[type=range]')) r.style.setProperty('--anteil', `${(r.value - r.min) / (r.max - r.min) * 100}%`)
    f.karat.setAttribute('aria-valuetext', `${w.karat.toFixed(2)} Karat`); f.groesse.setAttribute('aria-valuetext', `Grösse ${g}`); cancelAnimationFrame(zeit); zeit = requestAnimationFrame(zeige); beimWechsel?.(w)
  }
  const sage = () => { clearTimeout(meldung); meldung = setTimeout(() => { $('#wahl-meldung').textContent = `${SCHLIFF[w.schliff]}, ${w.karat.toFixed(2)} Karat, ${METALL[w.metall]}, Grösse ${w.groesse}, ${chf(preis(w.schliff, w.metall, w.karat))}` }, 500) }
  f.addEventListener('input', () => { w.beruehrt = true; lies(); sage() }); f.addEventListener('submit', e => e.preventDefault()); f.addEventListener('reset', () => setTimeout(() => { w.beruehrt = false; lies(); sage() }))
  for (const b of el.querySelectorAll('[data-groesse]')) b.addEventListener('click', () => { f.groesse.value = +f.groesse.value + +b.dataset.groesse; w.beruehrt = true; lies(); sage() })
  lies(); return { w, setzeGroesse(g) { f.groesse.value = g; w.beruehrt = true; lies(); $('#wahl-meldung').textContent = `Grösse ${g} ist eingestellt.` } }
}
