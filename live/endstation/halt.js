// Reservation als Halt auf Verlangen. Die Eingaben bleiben in diesem Tab.
import { FAHRT, offeneTage, KURZ, TAGE, datum, zeit } from './fahrplan.js?v=20261223-3'
import { anzeige } from './anzeige.js'
import { ruhe } from '../../src/js/ruhe.js'
import { beobachteZeit } from '../../src/js/kalender.js'

export function halt({ ton }) {
  const id = s => document.getElementById(s)
  const form = id('bestellung'), tage = id('tage'), busse = id('busse'), abfahrt = id('abfahrt')
  const name = id('name'), fehler = id('fehler'), antwort = id('antwort'), knopf = document.querySelector('.stopp')
  const anzahl = id('anzahl'), minus = id('weniger'), plus = id('mehr'), c = id('anzeige-tisch')
  const a = anzeige(c, { spalten: 66, zeilen: 27, onKlack: (x, y) => ton.klack(x, y) })
  const kurz = t => t.heute ? 'heute' : t.morgen ? 'morgen' : KURZ[t.tag] + ' ' + t.d.getDate() + '.' + (t.d.getMonth() + 1) + '.'
  const tagText = t => TAGE[t.tag] + ', ' + datum(t.d)
  let liste = offeneTage(), tag = 0, bus = 19 * 60, n = 2, verlangt = false
  const erreichbar = () => liste[tag].busse.some(b => b.minute === bus && b.erreichbar)

  function wahl(feld, wert, text, an, zu = false) {
    const label = document.createElement('label'), input = document.createElement('input')
    input.type = 'radio'
    input.name = feld
    input.value = wert
    input.checked = an
    input.disabled = zu
    label.append(input, text)
    return label
  }
  function zeig(o) {
    const t = liste[tag], wann = kurz(t)
    let wer = n + ' Pers.'
    if (a.breite(wann) + a.breite(wer) > 55) wer = n + ' P.'
    const oben = verlangt ? [{ text: 'Halt folgt', x: 3, y: 2 }] : [{ text: wann, x: 3, y: 2 }, { text: wer, rechts: 3, y: 2 }]
    a.setze([...oben, { text: bus === null ? '--.--' : zeit(bus), gross: true, x: 3, y: 12 }], o)
    const ankunft = bus === null ? 'Ankunft offen' : 'Ankunft ' + zeit(bus) + ' Uhr'
    c.setAttribute('aria-label', `Anzeige: ${tagText(t)}, ${ankunft}, ${n} ${n === 1 ? 'Person' : 'Personen'}`)
  }
  function geaendert() {
    verlangt = false
    knopf.classList.remove('leuchtet')
    antwort.textContent = ''
    zeig()
  }
  function abfahrtText() {
    abfahrt.textContent = bus === null
      ? 'Dieser Bus ist schon abgefahren. Wähle eine neue Ankunft.'
      : `Dein Bus fährt um ${zeit(bus - FAHRT)} Uhr ab Bahnhof, Kante D.`
  }
  function zeichneTage() {
    tage.replaceChildren(...liste.map((t, i) => wahl('tag', i, kurz(t), i === tag)))
  }
  function zeichneBusse() {
    const r = liste[tag].busse
    busse.replaceChildren(...r.map(b => wahl('bus', b.minute, zeit(b.minute), b.minute === bus, !b.erreichbar)))
    abfahrtText()
  }
  function vorschlag() {
    const frei = liste[tag].busse.filter(b => b.erreichbar)
    if (!erreichbar()) bus = (frei.find(b => b.minute >= 18 * 60 + 30) || frei[0]).minute
  }

  // Bei einem Wechsel der Uhrzeit niemals unbemerkt auf einen anderen
  // Tag oder Bus umbuchen. Eine gültige Auswahl bleibt beim Datum.
  function aktualisiere() {
    const neu = offeneTage()
    const index = neu.findIndex(t => datum(t.d) === datum(liste[tag].d))
    const tageNeu = neu.some((t, i) => datum(t.d) !== datum(liste[i].d) || kurz(t) !== kurz(liste[i]))
    const busseNeu = index < 0 || neu[index].busse.some((b, i) => b.erreichbar !== liste[tag].busse[i]?.erreichbar)
    if (!tageNeu && !busseNeu) return
    const fokus = document.activeElement
    liste = neu
    tag = Math.max(0, index)
    const verpasst = index < 0 || !erreichbar()
    if (verpasst) bus = null
    if (tageNeu) zeichneTage()
    if (busseNeu) zeichneBusse()
    if (verpasst) geaendert()
    else if (tageNeu) zeig()
    if (tageNeu && fokus?.name === 'tag') tage.querySelector(':checked')?.focus({ preventScroll: true })
    if (busseNeu && fokus?.name === 'bus') (busse.querySelector(':checked') || busse.querySelector(':enabled'))?.focus({ preventScroll: true })
  }

  form.addEventListener('change', e => {
    if (e.target.name === 'tag') {
      tag = +e.target.value
      vorschlag()
      zeichneBusse()
    } else if (e.target.name === 'bus') {
      bus = +e.target.value
      abfahrtText()
    } else return
    geaendert()
    aktualisiere()
  })
  function personen(d) {
    n = Math.min(8, Math.max(1, n + d))
    anzahl.textContent = n
    minus.disabled = n === 1
    plus.disabled = n === 8
    geaendert()
  }
  minus.addEventListener('click', () => personen(-1))
  plus.addEventListener('click', () => personen(1))
  name.addEventListener('input', () => {
    if (verlangt) geaendert()
    if (name.value.trim()) {
      fehler.textContent = ''
      name.removeAttribute('aria-invalid')
    }
  })
  form.addEventListener('submit', e => {
    e.preventDefault()
    aktualisiere()
    if (!erreichbar()) {
      busse.querySelector(':enabled')?.focus()
      return
    }
    const w = name.value.trim()
    if (!w) {
      fehler.textContent = 'Ohne Namen wissen wir nicht, wer aussteigt.'
      name.setAttribute('aria-invalid', 'true')
      name.focus()
      return
    }
    verlangt = true
    knopf.classList.add('leuchtet')
    ton.glocke()
    zeig()
    antwort.textContent = `Halt verlangt: ${tagText(liste[tag])}, Ankunft ${zeit(bus)} Uhr, ${n} ${n === 1 ? 'Person' : 'Personen'}, auf den Namen ${w}. Kehrum ist erfunden, darum wurde nichts gesendet und kein Tisch reserviert.`
    antwort.scrollIntoView({ block: 'nearest', behavior: ruhe.matches ? 'auto' : 'smooth' })
  })
  c.addEventListener('pointermove', e => a.streife(e.clientX, e.clientY, 1.9))
  vorschlag()
  zeichneBusse()
  zeig({ sofort: true })
  beobachteZeit(aktualisiere)
  // Erst mit aktiver lokaler Verarbeitung die Bedienung freigeben.
  zeichneTage()
  name.disabled = knopf.disabled = minus.disabled = plus.disabled = false
  return { a, zeig }
}
