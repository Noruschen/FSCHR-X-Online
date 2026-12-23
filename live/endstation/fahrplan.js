// Erfundener Fahrplan der Linie 12, gerechnet gegen die Uhr des Besuchers.
// Der Betriebstag dauert bis 4 Uhr früh: Freitag 00.11 gehört noch zum Freitagabend.
export const TAGE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
export const KURZ = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const LETZTER = [21 * 60 + 41, 22 * 60 + 41, 22 * 60 + 41, 22 * 60 + 41, 22 * 60 + 41, 24 * 60 + 11, 24 * 60 + 11];
const OFFEN = [11 * 60, null, 16 * 60, 16 * 60, 16 * 60, 16 * 60, 16 * 60];
const ERSTER = 5 * 60 + 41;
export const zeit = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + '.' + String(m % 60).padStart(2, '0');
export const uhr = m => Math.floor(m / 60) % 24 + '.' + String(m % 60).padStart(2, '0');
export const dauer = m => m >= 60 ? Math.floor(m / 60) + ' Std ' + String(m % 60).padStart(2, '0') : m + ' Min';
export const datum = d => String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear();

export function lage(d = new Date()) {
  let min = d.getHours() * 60 + d.getMinutes(), tag = d.getDay(); if (min < 4 * 60) { min += 24 * 60; tag = (tag + 6) % 7; }
  const letzter = LETZTER[tag], ab = OFFEN[tag], weg = min > letzter; let naechster = null;
  if (!weg) { naechster = ERSTER; while (naechster < min) naechster += 30; if (naechster > letzter) naechster = null; }
  let morgen = 1; while (OFFEN[(tag + morgen) % 7] == null) morgen++;
  return { min, tag, letzter, weg, bisLetzter: letzter - min, naechster, bisNaechster: naechster == null ? null : naechster - min, ruhetag: ab == null, offen: ab != null && min >= ab && !weg, offenAb: ab, nochNicht: ab != null && min < ab, wieder: { tag: (tag + morgen) % 7, in: morgen, ab: OFFEN[(tag + morgen) % 7] } };
}
// Zeilenpaare für die Anzeige
export function meldungen(l = lage()) {
  if (l.weg) return [['Letzter Bus', 'ist weg'], ['Zimmer', 'frei']];
  if (l.ruhetag) return [['Montag', 'Ruhetag'], ['Der Bus', 'fährt'], ['Letzter Bus', zeit(l.letzter)], ['Noch', dauer(l.bisLetzter)]];
  if (l.nochNicht) return [['Offen ab', zeit(l.offenAb)], ['Letzter Bus', zeit(l.letzter)], ['Noch', dauer(l.bisLetzter)]];
  if (l.bisLetzter <= 11) return [['Letzter Bus', l.bisLetzter < 1 ? 'fährt jetzt' : 'in ' + l.bisLetzter + ' Min'], ['Jetzt', 'zahlen']];
  return [['Letzter Bus', zeit(l.letzter)], ['Noch', dauer(l.bisLetzter)]];
}
export const satz = (l = lage()) => l.weg ? 'Der letzte Bus ist weg. Wir haben zwei Zimmer.' : l.bisLetzter < 1 ? `Der letzte Bus fährt jetzt, um ${uhr(l.letzter)} Uhr.` : `Letzter Bus zurück um ${uhr(l.letzter)} Uhr, in ${dauer(l.bisLetzter)}${l.bisLetzter >= 60 ? ' Min' : ''}.`;

// Reservationen beziehen sich immer auf den Kalendertag. Nur der
// Nachtfahrplan in lage() rechnet nach Mitternacht noch mit dem Vortag.
export const FAHRT = 31
const LETZTE_ANKUNFT = 20 * 60 + 30

function ankuenfte(tag, heute, jetzt) {
  const busse = []
  for (let m = tag === 0 ? 11 * 60 : 17 * 60; m <= LETZTE_ANKUNFT; m += m < 17 * 60 ? 60 : 30) {
    busse.push({ minute: m, erreichbar: !heute || m - FAHRT > jetzt })
  }
  return busse
}

export function offeneTage(anzahl = 6, d = new Date()) {
  const tage = [], jetzt = d.getHours() * 60 + d.getMinutes()
  for (let i = 0; tage.length < anzahl && i < anzahl * 2 + 7; i++) {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i)
    const tag = x.getDay()
    if (OFFEN[tag] == null) continue
    const busse = ankuenfte(tag, i === 0, jetzt)
    if (busse.some(b => b.erreichbar)) tage.push({ d: x, tag, heute: i === 0, morgen: i === 1, busse })
  }
  return tage
}
