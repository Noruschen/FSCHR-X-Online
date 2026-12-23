// Reservation als Halt auf Verlangen. Es wird nichts gesendet, das steht auch in der Antwort.
import { offeneTage, KURZ, TAGE, datum, zeit } from './fahrplan.js';
import { anzeige } from './anzeige.js';
import { ruhe } from '../../src/js/ruhe.js';
export function halt({ ton }) {
  const form = document.getElementById('bestellung'), tage = document.getElementById('tage'), busse = document.getElementById('busse'), abfahrt = document.getElementById('abfahrt'), name = document.getElementById('name'), fehler = document.getElementById('fehler'), antwort = document.getElementById('antwort'), knopf = document.querySelector('.stopp'), anzahl = document.getElementById('anzahl'), minus = document.getElementById('weniger'), plus = document.getElementById('mehr');
  const liste = offeneTage(6); let tag = 0, bus = 19 * 60, n = 2, verlangt = false;
  const c = document.getElementById('anzeige-tisch'); const a = anzeige(c, { spalten: 66, zeilen: 27, onKlack: (x, y) => ton.klack(x, y) });
  const wahl = (feld, wert, text, an, zu) => { const l = document.createElement('label'), i = document.createElement('input'); i.type = 'radio'; i.name = feld; i.value = wert; i.checked = an; i.disabled = !!zu; l.append(i, text); return l; };
  tage.replaceChildren(...liste.map((t, i) => wahl('tag', i, t.heute ? 'heute' : t.morgen ? 'morgen' : KURZ[t.tag] + ' ' + t.d.getDate() + '.' + (t.d.getMonth() + 1) + '.', i === 0)));
  function zeichneBusse() {
    const t = liste[tag], von = t.tag === 0 ? 11 * 60 : 17 * 60, d = new Date(), jetzt = d.getHours() * 60 + d.getMinutes(), r = []; for (let m = von; m <= 20 * 60 + 30; m += t.tag === 0 && m < 17 * 60 ? 60 : 30) r.push(m); const geht = m => !t.heute || m > jetzt + 31;
    if (!r.includes(bus) || !geht(bus)) bus = r.find(m => geht(m) && m >= 18 * 60 + 30) ?? r.find(geht) ?? r.at(-1); busse.replaceChildren(...r.map(m => wahl('bus', m, zeit(m), m === bus, !geht(m)))); abfahrtText();
  }
  const abfahrtText = () => { abfahrt.textContent = `Dein Bus fährt um ${zeit(bus - 31)} Uhr ab Bahnhof, Kante D.`; };
  const tagText = t => TAGE[t.tag] + ', ' + datum(t.d);
  function zeig(o) {
    const t = liste[tag], wann = t.heute ? 'heute' : t.morgen ? 'morgen' : KURZ[t.tag] + ' ' + t.d.getDate() + '.' + (t.d.getMonth() + 1) + '.'; let wer = n + ' Pers.'; if (a.breite(wann) + a.breite(wer) > 55) wer = n + ' P.';
    a.setze([...(verlangt ? [{ text: 'Halt folgt', x: 3, y: 2 }] : [{ text: wann, x: 3, y: 2 }, { text: wer, rechts: 3, y: 2 }]), { text: zeit(bus), gross: true, x: 3, y: 12 }], o); c.setAttribute('aria-label', `Anzeige: ${tagText(t)}, Ankunft ${zeit(bus)} Uhr, ${n} ${n === 1 ? 'Person' : 'Personen'}`); }
  function geaendert() { if (verlangt) { verlangt = false; knopf.classList.remove('leuchtet'); antwort.textContent = ''; } zeig(); }
  form.addEventListener('change', e => { if (e.target.name === 'tag') { tag = +e.target.value; zeichneBusse(); geaendert(); } if (e.target.name === 'bus') { bus = +e.target.value; abfahrtText(); geaendert(); } });
  const personen = d => { n = Math.min(8, Math.max(1, n + d)); anzahl.textContent = n; minus.disabled = n === 1; plus.disabled = n === 8; geaendert(); };
  minus.addEventListener('click', () => personen(-1)); plus.addEventListener('click', () => personen(1));
  name.addEventListener('input', () => {
    if (verlangt) geaendert();
    if (name.value.trim()) { fehler.textContent = ''; name.removeAttribute('aria-invalid'); }
  });
  form.addEventListener('submit', e => {
    e.preventDefault(); const w = name.value.trim(); if (!w) { fehler.textContent = 'Ohne Namen wissen wir nicht, wer aussteigt.'; name.setAttribute('aria-invalid', 'true'); name.focus(); return; }
    verlangt = true; knopf.classList.add('leuchtet'); ton.glocke(); zeig(); antwort.textContent = `Halt verlangt: ${tagText(liste[tag])}, Ankunft ${zeit(bus)} Uhr, ${n} ${n === 1 ? 'Person' : 'Personen'}, auf den Namen ${w}. Kehrum ist erfunden, darum wurde nichts gesendet und kein Tisch reserviert.`;
    antwort.scrollIntoView({ block: 'nearest', behavior: ruhe.matches ? 'auto' : 'smooth' });
  });
  c.addEventListener('pointermove', e => a.streife(e.clientX, e.clientY, 1.9)); zeichneBusse(); zeig({ sofort: true });
  // Erst nach der Initialisierung darf die rein lokale Demo bedienbar sein.
  name.disabled = knopf.disabled = minus.disabled = plus.disabled = false;
  return { a, zeig };
}
