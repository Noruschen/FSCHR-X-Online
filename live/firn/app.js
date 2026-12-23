import { buehne } from './buehne.js'
import { licht } from './licht.js'
import { wahl, SCHLIFF, METALL } from './wahl.js'
import { messen } from './messen.js'
import { termin } from './termin.js?v=20261223-3'
import { ruhe } from '../../src/js/ruhe.js'
import { streifen } from '../../src/js/streifen.js'
import { rueckweg } from '../../src/js/rueckweg.js'
streifen(); rueckweg()
const $ = s => document.querySelector(s)

buehne($('#anfang')); licht($('#stein'))
const t = termin($('#termin'), { ring: $('#termin-ring').innerHTML })
const w = wahl($('#ring'), { beimWechsel: r => t.zeigeRing(r.beruehrt ? `${SCHLIFF[r.schliff]}, ${r.karat.toFixed(2)}\u00a0Karat, ${METALL[r.metall]}, Grösse\u00a0${r.groesse}` : '') })
$('#zum-termin').addEventListener('click', () => { w.w.beruehrt = true; $('#wahl').dispatchEvent(new Event('input')) })
messen($('#messen-dialog'), $('#messen'), { fertig: g => w.setzeGroesse(g), groesse: () => w.w.groesse })

// ---- Menü am Telefon ----
{ const k = $('.kopf__menue'), m = $('#menue'), rest = [$('main'), $('.fuss')], zu = () => { if (m.hidden) return; m.hidden = true; k.setAttribute('aria-expanded', 'false'); k.textContent = 'Menü'; document.body.style.overflow = ''; $('#kopf').style.position = ''; rest.forEach(r => { r.inert = false }) }
  k.addEventListener('click', () => { if (!m.hidden) return zu(); m.hidden = false; k.setAttribute('aria-expanded', 'true'); k.textContent = 'Schliessen'; document.body.style.overflow = 'hidden'; $('#kopf').style.position = 'fixed'; rest.forEach(r => { r.inert = true }) })
  m.addEventListener('click', e => { if (e.target.closest('a')) zu() }); addEventListener('keydown', e => { if (e.key === 'Escape' && !m.hidden) { zu(); k.focus() } }); matchMedia('(min-width:821px)').addEventListener('change', zu) }

// ---- Kopf: Wer zurückscrollt, sucht meist das Menü ----
{ const k = $('#kopf'); let alt = scrollY; addEventListener('scroll', () => { const y = scrollY, auf = y < alt - 3, ab = y > alt + 3; if (y < innerHeight * .8 || ab) k.classList.remove('kopf--da'); else if (auf) k.classList.add('kopf--da'); alt = y }, { passive: true }) }

// ---- Fünf Ringe: blättern ----
{ const f = $('#feld'), b = $('#blatt'), a = [...f.children], mitte = () => { const m = f.scrollLeft + f.clientWidth / 2; return a.reduce((g, x, i) => Math.abs(x.offsetLeft - f.offsetLeft + x.offsetWidth / 2 - m) < Math.abs(a[g].offsetLeft - f.offsetLeft + a[g].offsetWidth / 2 - m) ? i : g, 0) }
  const stand = () => { const [l, r] = b.children; l.disabled = f.scrollLeft < 4; r.disabled = f.scrollLeft > f.scrollWidth - f.clientWidth - 4 }, passt = () => { b.hidden = f.scrollWidth <= f.clientWidth + 8; stand() }
  b.addEventListener('click', e => { const k = e.target.closest('[data-ring]'); if (!k) return; const z = a[Math.max(0, Math.min(a.length - 1, mitte() + +k.dataset.ring))]; f.scrollTo({ left: z.offsetLeft - f.offsetLeft - (f.clientWidth - z.offsetWidth) / 2, behavior: ruhe.matches ? 'auto' : 'smooth' }) })
  f.addEventListener('scroll', stand, { passive: true }); new ResizeObserver(passt).observe(f); passt() }

// Erst jetzt lösen Menü, Ring und Kalender ihre Aktionen aus.
$('#dreh').inert = false
$('#termin-form').hidden = false
document.documentElement.classList.add('firn-bereit')
