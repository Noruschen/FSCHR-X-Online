// Speisekarte: Filter nach Zugang und Allergenen, nächste Abfahrt nach der Uhr des Besuchers.
import { lage, KURZ, TAGE } from './fahrplan.js';
const ZAHL = ['Kein Gericht fährt', 'Ein Gericht fährt', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht', 'Neun', 'Zehn', 'Elf', 'Zwölf'];
export function karte() {
  const zeilen = [...document.querySelectorAll('.karte tbody tr')], knoepfe = [...document.querySelectorAll('.filter button')], stand = document.getElementById('stand'); const wahl = new Set();
  function filtere() {
    let n = 0; for (const z of zeilen) { const zu = z.dataset.zugang, e = z.dataset.enthaelt; const ok = [...wahl].every(w => w === 'vegetarisch' ? zu === 'vegetarisch' || zu === 'vegan' : w === 'vegan' ? zu === 'vegan' : !e.includes(w)); z.classList.toggle('aus', !ok); z.querySelector('.ausfall').setAttribute('aria-hidden', String(ok)); if (ok) n++; }
    for (const k of knoepfe) k.setAttribute('aria-pressed', String(k.dataset.filter === 'alles' ? !wahl.size : wahl.has(k.dataset.filter)));
    const satz = n > 1 ? ZAHL[n] + ' Gerichte fahren' : ZAHL[n]; stand.textContent = satz + (n === zeilen.length ? '.' : n === 0 ? '. Nimm einen Filter zurück und schau noch einmal.' : n === zeilen.length - 1 ? ', eines fällt aus.' : ', der Rest fällt aus.');
  }
  for (const k of knoepfe) k.addEventListener('click', () => { const f = k.dataset.filter; if (f === 'alles') wahl.clear(); else { if (wahl.has(f)) wahl.delete(f); else { wahl.add(f); if (f === 'vegan') wahl.delete('vegetarisch'); if (f === 'vegetarisch') wahl.delete('vegan'); } } filtere(); });
  function uhr() {
    const l = lage(); for (const z of zeilen) { delete z.dataset.naechste; delete z.dataset.in; delete z.querySelector('.ab').dataset.in; } if (l.ruhetag || l.weg) { markiere(zeilen[0], 'am ' + TAGE[l.wieder.tag]); return; }
    const z = zeilen.find(r => +r.dataset.ab >= l.min); if (!z) { markiere(zeilen[0], l.wieder.in === 1 ? 'morgen' : 'am ' + TAGE[l.wieder.tag]); return; } const m = +z.dataset.ab - l.min; markiere(z, m === 0 ? 'jetzt' : m < 100 ? 'in ' + m + ' Min' : 'heute zuerst');
  }
  const markiere = (z, t) => { z.dataset.naechste = ''; z.dataset.in = z.querySelector('.ab').dataset.in = t; };
  uhr(); setInterval(uhr, 20000); return { uhr };
}
