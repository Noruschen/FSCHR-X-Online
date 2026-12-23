// Die Terminwahl ist eine lokale Demonstration. Termine brauchen eine Stunde Vorlauf.
import { beobachteZeit } from '../../src/js/kalender.js'

const TAG = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']
const LANG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag']
const ZEIT = ['10.00', '11.30', '14.00', '15.30']
const ZU = ['25.12', '26.12', '1.1', '2.1', '1.8']
const z2 = n => String(n).padStart(2, '0')
const kurz = d => `${z2(d.getDate())}.${z2(d.getMonth() + 1)}.`
const lang = d => `${LANG[d.getDay()]}, ${kurz(d)}${d.getFullYear()}`

function zeitenAm(d, jetzt) {
  return ZEIT.filter(t => {
    const [h, m] = t.split('.').map(Number)
    const frist = new Date(d)
    frist.setHours(h - 1, m, 59, 999)
    return frist >= jetzt
  })
}

function kalender(jetzt = new Date()) {
  const tage = []
  for (let i = 0; tage.length < 25; i++) {
    const d = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate() + i)
    if (d.getDay() < 2 || ZU.includes(`${d.getDate()}.${d.getMonth() + 1}`)) continue
    const frei = zeitenAm(d, jetzt)
    if (frei.length) tage.push({ d, frei })
  }
  return tage
}

export function termin(el, { ring }) {
  const $ = s => el.querySelector(s)
  const form = $('#termin-form'), reihe = $('#tage'), zeiten = $('#zeiten')
  const stand = $('#termin-stand'), antwort = $('#termin-antwort'), text = $('#termin-satz')
  const [vorher, nachher] = el.querySelectorAll('[data-woche]')
  let tage = kalender(), blatt = 0, tag = null, zeit = null
  const satz = () => `Du hast ${lang(tage[tag].d)}, ${zeit} Uhr gewählt.`

  function stunden() {
    const frei = tag === null ? ZEIT : tage[tag].frei
    if (!frei.includes(zeit)) zeit = null
    zeiten.innerHTML = ZEIT.map(t => `<label class="wahlfeld"><input type="radio" name="zeit" value="${t}"${zeit === t ? ' checked' : ''}${frei.includes(t) ? '' : ' disabled'}><span>${t} Uhr</span></label>`).join('')
  }
  function male() {
    const start = blatt * 5
    reihe.innerHTML = tage.slice(start, start + 5).map(({ d }, i) => `<label class="wahlfeld"><input type="radio" name="tag" value="${start + i}" aria-label="${lang(d)}"${tag === start + i ? ' checked' : ''}><span aria-hidden="true">${TAG[d.getDay()]}<br><span>${kurz(d)}</span></span></label>`).join('')
    vorher.disabled = blatt === 0
    nachher.disabled = blatt === 4
    stunden()
  }
  function zurWahl() {
    antwort.hidden = true
    text.textContent = ''
    form.hidden = false
  }
  function fokus(gruppe, halten = false) {
    const feld = gruppe.querySelector('input:checked') || gruppe.querySelector('input:enabled')
    feld?.focus({ preventScroll: halten })
  }
  function aktualisiere() {
    const neu = kalender()
    const alteWahl = tage[tag]
    const tageNeu = neu.some((eintrag, i) => +eintrag.d !== +tage[i].d)
    const zeitenNeu = neu[0].frei.length !== tage[0].frei.length
    if (!tageNeu && !zeitenNeu) return
    const aktiv = document.activeElement, vorherigeZeit = zeit
    tage = neu
    if (alteWahl) {
      const index = tage.findIndex(e => +e.d === +alteWahl.d)
      tag = index < 0 ? null : index
      if (tag === null) zeit = null
      if (tageNeu) blatt = tag === null ? 0 : Math.floor(tag / 5)
    }
    if (tageNeu) male()
    else if (tag === 0) stunden()
    if (alteWahl && (tag === null || (vorherigeZeit && !zeit))) {
      zurWahl()
      stand.textContent = tag === null ? 'Dieser Tag ist nicht mehr verfügbar. Wähle einen neuen Tag.' : 'Diese Zeit ist nicht mehr verfügbar. Wähle eine andere Zeit.'
      if (antwort.contains(aktiv)) fokus(tag === null ? reihe : zeiten, true)
    }
    if (tageNeu && aktiv?.name === 'tag') fokus(reihe, true)
    if ((tageNeu || tag === 0) && aktiv?.name === 'zeit') fokus(zeiten, true)
  }

  form.addEventListener('change', e => {
    if (e.target.name === 'tag') {
      tag = +e.target.value
      stunden()
    } else if (e.target.name === 'zeit') zeit = e.target.value
    stand.textContent = tag !== null && zeit ? satz() : ''
    aktualisiere()
  })
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-woche]')
    if (!b) return
    aktualisiere()
    blatt = Math.max(0, Math.min(4, blatt + +b.dataset.woche))
    tag = zeit = null
    stand.textContent = ''
    male()
  })
  form.addEventListener('submit', e => {
    e.preventDefault()
    aktualisiere()
    if (tag === null) {
      stand.textContent ||= 'Such zuerst einen Tag aus.'
      fokus(reihe)
      return
    }
    if (!zeit || !tage[tag].frei.includes(zeit)) {
      stand.textContent ||= 'Such noch eine Zeit aus.'
      fokus(zeiten)
      return
    }
    text.textContent = `${satz()} Firn und Hinterfirn sind erfunden, darum wartet dort niemand auf dich. Deine Auswahl bleibt in diesem Fenster, die Seite verschickt nichts.`
    form.hidden = true
    antwort.hidden = false
    antwort.focus({ preventScroll: true })
  })
  $('#andere-zeit').addEventListener('click', () => {
    zurWahl()
    aktualisiere()
    fokus(reihe, true)
  })
  male()
  beobachteZeit(aktualisiere)
  return { zeigeRing(t) { $('#termin-ring').innerHTML = t ? `Dein Ring liegt bereit: ${t}. <a href="#ring">Ring ändern</a>` : ring } }
}
