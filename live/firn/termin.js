// Termin: die nächsten Tage, vier Zeiten. Nichts wird verschickt, und das steht danach auch da.
const TAG = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], LANG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'], ZEIT = ['10.00', '11.30', '14.00', '15.30'], z2 = n => String(n).padStart(2, '0'), ZU = ['25.12', '26.12', '1.1', '2.1', '1.8'] // Feiertage mit festem Datum
export function termin(el, { ring }) {
  const $ = s => el.querySelector(s), f = $('#termin-form'), reihe = $('#tage'), zeiten = $('#zeiten'), stand = $('#termin-stand'), antwort = $('#termin-antwort'), jetzt = new Date(), tage = []; let blatt = 0, tag = null, zeit = null
  for (let i = 0; tage.length < 25; i++) { const d = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate() + i); if (d.getDay() > 1 && !ZU.includes(`${d.getDate()}.${d.getMonth() + 1}`)) tage.push(d) }
  const kurz = d => `${z2(d.getDate())}.${z2(d.getMonth() + 1)}.`, lang = d => `${LANG[d.getDay()]}, ${kurz(d)}${d.getFullYear()}`, heute = d => d.toDateString() === jetzt.toDateString(), vorbei = (d, t) => heute(d) && jetzt.getHours() + jetzt.getMinutes() / 60 > +t.slice(0, 2) + t.slice(3) / 60 - 1
  function male() {
    reihe.innerHTML = tage.slice(blatt * 5, blatt * 5 + 5).map((d, i) => `<label class="wahlfeld"><input type="radio" name="tag" value="${blatt * 5 + i}" aria-label="${lang(d)}"${tag === blatt * 5 + i ? ' checked' : ''}><span aria-hidden="true">${TAG[d.getDay()]}<br><span>${kurz(d)}</span></span></label>`).join('')
    const [r, v] = el.querySelectorAll('[data-woche]'); r.disabled = !blatt; v.disabled = blatt >= 4; stunden()
  }
  function stunden() { const d = tag === null ? null : tage[tag]; if (d && zeit && vorbei(d, zeit)) zeit = null; zeiten.innerHTML = ZEIT.map(t => `<label class="wahlfeld"><input type="radio" name="zeit" value="${t}"${zeit === t ? ' checked' : ''}${d && vorbei(d, t) ? ' disabled' : ''}><span>${t} Uhr</span></label>`).join('') }
  const satz = () => `Du hast ${lang(tage[tag])}, ${zeit} Uhr gewählt.`
  function melde() { if (tag !== null && ZEIT.every(t => vorbei(tage[tag], t))) stand.textContent = 'Für heute ist es zu spät. Such einen anderen Tag aus.'; else stand.textContent = tag !== null && zeit ? satz() : '' }
  f.addEventListener('change', e => { if (e.target.name === 'tag') { tag = +e.target.value; stunden() } if (e.target.name === 'zeit') zeit = e.target.value; melde() })
  el.addEventListener('click', e => { const b = e.target.closest('[data-woche]'); if (b) { blatt = Math.max(0, Math.min(4, blatt + +b.dataset.woche)); male() } })
  f.addEventListener('submit', e => {
    e.preventDefault(); if (tag === null) { stand.textContent = 'Such zuerst einen Tag aus.'; reihe.querySelector('input')?.focus(); return } if (!zeit) { melde(); stand.textContent ||= 'Such noch eine Zeit aus.'; zeiten.querySelector('input:not(:disabled)')?.focus(); return }
    $('#termin-satz').textContent = `${satz()} Firn und Hinterfirn sind erfunden, darum wartet dort niemand auf dich. Deine Auswahl bleibt in diesem Fenster, die Seite verschickt nichts.`; f.hidden = true; antwort.hidden = false; antwort.focus({ preventScroll: true })
  })
  $('#andere-zeit').addEventListener('click', () => { antwort.hidden = true; f.hidden = false; (reihe.querySelector(':checked') || reihe.querySelector('input')).focus({ preventScroll: true }) }); male()
  return { zeigeRing(t) { $('#termin-ring').innerHTML = t ? `Dein Ring liegt bereit: ${t}. <a href="#ring">Ring ändern</a>` : ring } }
}
