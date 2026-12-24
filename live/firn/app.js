import { buehne } from './buehne.js?v=20261224-1'
import { licht } from './licht.js'
import { wahl, SCHLIFF, METALL } from './wahl.js'
import { messen } from './messen.js'
import { termin } from './termin.js?v=20261223-3'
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

// Ein geteilter Link wie #ringe öffnet direkt am Ziel. Nur auf der
// Seite selbst gewählte Sprünge fahren durch die Abschnitte.
document.addEventListener('click', e => {
  document.documentElement.classList.toggle('sanft', !!e.target.closest('a[href^="#"]:not(.sprung)'))
}, true)
for (const art of ['scrollend', 'pagehide']) addEventListener(art, () => document.documentElement.classList.remove('sanft'))

// ---- Kopf: Wer zurückscrollt, sucht meist das Menü ----
{ const k = $('#kopf'); let alt = scrollY; addEventListener('scroll', () => { const y = scrollY, auf = y < alt - 3, ab = y > alt + 3; if (y < innerHeight * .8 || ab) k.classList.remove('kopf--da'); else if (auf) k.classList.add('kopf--da'); alt = y }, { passive: true }) }

// Die Rückkehr ins Studio bleibt beim Vergleichen oben im Menü.
new IntersectionObserver(([e]) => {
  $('#kopf').classList.toggle('kopf--feld', e.isIntersecting)
}).observe($('#ringe'))

// Ohne Dialog-Unterstützung stehen die Details direkt bei jedem Ring.
const lupe = $('#lupe')
if (lupe.showModal) {
  const inhalt = $('.lupe__inhalt')
  for (const modell of document.querySelectorAll('#feld article')) {
    const knopf = document.createElement('button')
    knopf.className = 'ringe__zoom'
    knopf.type = 'button'
    knopf.setAttribute('aria-haspopup', 'dialog')
    knopf.setAttribute('aria-label', modell.querySelector('h3').textContent + ' im Detail')
    knopf.addEventListener('click', () => {
      const bild = modell.querySelector('.ringe__bild').cloneNode(true)
      const info = modell.querySelector('.ringe__info').cloneNode(true)
      bild.querySelector('img').loading = 'eager'
      info.querySelector('h3').id = 'lupe-titel'
      info.append(modell.querySelector('.ringe__detail').cloneNode(true))
      inhalt.replaceChildren(bild, info)
      lupe.showModal()
      lupe.scrollTop = 0
    })
    modell.append(knopf)
  }
  lupe.addEventListener('click', e => {
    if (e.target === lupe || e.target.closest('a[href]')) lupe.close()
  })
  lupe.addEventListener('close', () => { if (!lupe.open) inhalt.replaceChildren() })
  $('#feld').classList.add('mit-lupe')
}

// Erst jetzt lösen Menü, Ring und Kalender ihre Aktionen aus.
$('#dreh').inert = false
$('#termin-form').hidden = false
document.documentElement.classList.add('firn-bereit')
