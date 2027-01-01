const szene = new URL('./bilder/szene-klein.webp', import.meta.url).href
import { pfad } from './pfad.js';
import { scheibe } from './scheibe.js';
import { anzeige } from './anzeige.js';
import { schlaufe } from './schlaufe.js';
import { linie } from './linie.js';
import { karte } from './karte.js';
import { halt } from './halt.js?v=20261223-3';
import { ton } from './ton.js';
import { dienstag } from './dienstag.js';
import { lage, meldungen, satz, uhr } from './fahrplan.js?v=20261223-3';
import { streifen } from '../../src/js/streifen.js';
import { rueckweg } from '../../src/js/rueckweg.js';
import { ruhe } from '../../src/js/ruhe.js';
streifen(); rueckweg();

const $ = s => document.querySelector(s), warte = ms => new Promise(r => setTimeout(r, ms));

// ---------- Zielanzeige ----------
// Wie viele Scheibchen es sind, steht im CSS (--art, --sp, --ze). So gibt es nur eine Stelle, die über das Format entscheidet.
const feld = $('#anzeige'); const form = () => { const c = getComputedStyle(feld); return [c.getPropertyValue('--art').trim(), +c.getPropertyValue('--sp'), +c.getPropertyValue('--ze')]; };
let [art, sp, ze] = form(); const eng = () => art === 'schmal' || art === 'klein', tafel = anzeige(feld, { spalten: sp, zeilen: ze, onKlack: (n, x) => ton.klack(n, x) });
function teile(gross, [a, b] = []) {
  if (art === 'breit') { const t = [{ text: gross, gross: true, x: 4, y: 3 }]; const platz = 152 - 4 - tafel.breite(gross, true) - 8; if (a && Math.max(tafel.breite(a), tafel.breite(b || '')) <= platz) { t.push({ text: a, rechts: 4, y: 2 }); if (b) t.push({ text: b, rechts: 4, y: 11 }); } return t; }
  if (art === 'mittel') return [{ text: gross, gross: true, x: 4, y: 2 }, ...(a ? [{ text: a + (b ? ' ' + b : ''), x: 4, y: 18 }] : [])];
  if (art === 'klein') {
    if (!a) return [{ text: gross, gross: tafel.breite(gross, true) <= 85, x: 3, y: tafel.breite(gross, true) <= 85 ? 3 : 6 }];
    if (gross === 'Endstation') return [{ text: a, x: 3, y: 2 }, { text: b || '', x: 3, y: 10 }];
    const platz = 85 - tafel.breite(gross, true) - 6; if (Math.max(tafel.breite(a), tafel.breite(b || '')) <= platz) return [{ text: gross, gross: true, x: 3, y: 3 }, { text: a, rechts: 3, y: 2 }, { text: b || '', rechts: 3, y: 10 }];
    const lang = b && tafel.breite(a + ' ' + b) <= 85 ? a + ' ' + b : a; return [{ text: gross, x: 3, y: 2 }, { text: lang, x: 3, y: 10 }];
  }
  if (gross === 'Endstation' && a) return tafel.breite(b || '', true) <= 60 ? [{ text: a, x: 3, y: 4 }, { text: b || '', gross: true, x: 3, y: 15 }] : [{ text: a, x: 3, y: 7 }, { text: b || '', x: 3, y: 18 }];
  if (gross === 'Endstation') return [{ text: 'End', gross: true, x: 3, y: 2 }, { text: 'Station', gross: true, x: 3, y: 17 }];
  return tafel.breite(gross, true) <= 60 ? [{ text: gross, gross: true, x: 3, y: a ? 2 : 9 }, ...(a ? [{ text: a, x: 3, y: b ? 17 : 20 }, ...(b ? [{ text: b, x: 3, y: 25 }] : [])] : [])] : [{ text: gross, x: 3, y: 6 }, ...(a ? [{ text: a, x: 3, y: 15 }] : []), ...(b ? [{ text: b, x: 3, y: 23 }] : [])];
}
// Angehalten blättert die Anzeige nicht von selbst, ein Klick zeigt die nächste Zeile
let seite = 0, wecker = 0; const gemeldet = new Set();
function name(l, t = '') { feld.setAttribute('aria-label', 'Zielanzeige: Endstation. ' + (t || satz(l))); }
function weiter(o) {
  clearTimeout(wecker); const l = lage(), m = meldungen(l); if (eng()) { const k = seite % (m.length + 1); tafel.setze(teile('Endstation', k ? m[k - 1] : undefined), o); } else tafel.setze(teile('Endstation', m[seite % m.length]), o); name(l); seite++; if (!ruhe.matches) wecker = setTimeout(weiter, eng() ? 5200 : 6400);
}
function melde(gross, zeilen, dauer = 5200) { clearTimeout(wecker); tafel.setze(teile(gross, zeilen)); name(null, gross + ' ' + (zeilen || []).join(' ')); wecker = setTimeout(weiter, dauer); }
tafel.setze([], { sofort: true }); wecker = setTimeout(weiter, ruhe.matches ? 0 : 350);
ruhe.addEventListener('change', () => { clearTimeout(wecker); if (!ruhe.matches) wecker = setTimeout(weiter, 1200); });
$('#busstand').textContent = satz();
addEventListener('resize', () => { const n = form(); if (n[0] !== art) { [art, sp, ze] = n; tafel.raster(sp, ze); seite = 0; weiter({ sofort: true }); } });
let letzter = -3000; feld.addEventListener('pointermove', e => { tafel.streife(e.clientX, e.clientY, eng() ? 1.9 : 2.3); });
feld.parentElement.addEventListener('click', e => { if (ruhe.matches || e.detail === 0) return weiter(); if (performance.now() - letzter < 3000) return; letzter = performance.now(); clearTimeout(wecker); const l = lage(), m = meldungen(l); tafel.fahre(tafel.rechne(teile('Endstation', eng() ? undefined : m[0]))); wecker = setTimeout(weiter, 8000); });
// Wege im Kopf zeigen ihr Ziel auf der Anzeige
if (matchMedia('(hover:hover) and (pointer:fine)').matches) for (const a of document.querySelectorAll('.wege a')) { let t; const zeig = () => { t = setTimeout(() => { clearTimeout(wecker); tafel.setze(teile(a.dataset.ziel, meldungen()[0])); wecker = setTimeout(weiter, 5000); }, 130); }; a.addEventListener('pointerenter', zeig); a.addEventListener('pointerleave', () => { clearTimeout(t); clearTimeout(wecker); wecker = setTimeout(() => { seite = 0; weiter(); }, 500); }); }

// ---------- Beschlagene Scheibe ----------
const glas = $('#glas'), flaeche = $('#scheibe');
const FUND = { gaeste: ['Prost', ['Sie sehen', 'dich auch']], licht: ['Zimmer 2', ['ist noch', 'wach']], fuchs: ['Fuchs', ['wie immer', 'pünktlich']], schild: null };
const s = scheibe(flaeche, { onFund: n => { if (n === 'gaeste') setTimeout(() => ton.glas(), 1900); const f = FUND[n]; if (f && !gemeldet.has(n)) { gemeldet.add(n); setTimeout(() => melde(...f), n === 'gaeste' ? 1500 : 500); } }, onAusfall: weg => glas.classList.toggle('bereit', !weg), onBereit: () => glas.classList.add('bereit'), onWisch: v => ton.reiben(v) });
const zeichen = () => { const [b, h] = s.groesse, p = pfad('M5 49.5C23 49.5 47.5 45 47.5 27.5C47.5 17.5 41 10.5 32 10.5C19.5 10.5 12 21 12 33C12 45.5 20.5 53 33 53H59'), l = p.lang, schmal = hoch.matches, flach = !schmal && h < 300, o = schmal ? $('.glas-schrift p').offsetTop + $('.glas-schrift').offsetTop + $('.glas-schrift p').offsetHeight : 0, u = schmal || flach ? $('.glas-hilfe').offsetTop : h, g = schmal ? Math.min(b * .64, u - o + 6) : flach ? u * 1.02 : Math.min(h * .74, b * .33), x0 = schmal ? b * .52 - g * .5 : b * .775 - g * .5, y0 = schmal ? (o + u) / 2 - g * .5 : flach ? u * .5 - g * .47 : h * .5 - g * .5; const r = []; for (let i = 0; i <= 150; i++) { const q = p.an(l * i / 150); r.push([x0 + q[0] / 64 * g, y0 + q[1] / 64 * g]); } return { r, d: g * (schmal ? .075 : .062) }; };
// Kästen der Schrift an die Scheibe melden: dort bleiben die Lichter gedämpft
const hoch = matchMedia('(max-width:640px),(max-aspect-ratio:1/1)');
function schriftOrte() {
  const g = glas.getBoundingClientRect(), um = (e, gross) => { const a = document.createRange(); a.selectNodeContents($(e)); const r = [...a.getClientRects()].filter(q => q.width > 4); return [Math.min(...r.map(q => q.left)) - g.left, Math.min(...r.map(q => q.top)) - g.top, Math.max(...r.map(q => q.right)) - g.left, Math.max(...r.map(q => q.bottom)) - g.top, gross]; };
  const a = document.createRange(); a.selectNodeContents($('#titel')); const zeilen = [...a.getClientRects()].filter(q => q.width > 4).slice(0, 2).map(q => [q.left - g.left, q.top - g.top + q.height * .1, q.right - g.left, q.bottom - g.top - q.height * .1, true]);
  s.texte = [...zeilen, um('.glas-schrift p'), um('.knoepfe'), um('.glas-hilfe')];
}
new ResizeObserver(schriftOrte).observe(glas); document.fonts.ready.then(schriftOrte);
let beruehrt = false;
const bereit = s.start().then(async ok => {
  if (!ok) { $('.glas-bild').src = szene; glas.classList.add('ohne'); return false; }
  await warte(ruhe.matches ? 0 : 650); if (!beruehrt) { const z = zeichen(); s.schreibe(z.r, { dauer: 1.9, r: z.d }); } return true;
});
// Zeiger: Maus wischt schon im Darüberfahren, Finger wischt quer, senkrecht rollt die Seite.
let schreibt = 0; const aufGlas = e => glas.contains(e.target) && !e.target.closest('a,button');
glas.addEventListener('pointerdown', e => { if (!aufGlas(e)) return; beruehrt = true; s.gedrueckt(e); });
addEventListener('pointermove', e => { if (e.pointerType !== 'touch' && !glas.contains(e.target)) { s.weg(e); return; } if (e.pointerType === 'touch' && !aufGlas(e)) return; if (glas.contains(e.target)) { beruehrt = true; s.bewegt(e); if (e.pointerType === 'touch') { clearTimeout(schreibt); glas.classList.add('schreiben'); } } }, { passive: true });
const los = e => { s.weg(e); if (e.pointerType === 'touch') { clearTimeout(schreibt); if (e.type === 'pointercancel') glas.classList.remove('schreiben'); else schreibt = setTimeout(() => glas.classList.remove('schreiben'), 1300); } };
addEventListener('pointerup', los); addEventListener('pointercancel', los); glas.addEventListener('pointerleave', los);
$('#wischen').addEventListener('click', () => { beruehrt = true; const [b, h] = s.groesse, [x0, y0] = s.zuGlas(.685, .33), [x1, y1] = s.zuGlas(.925, .73); const a = Math.max(26, x0), c = Math.min(b - 26, x1), o = Math.max(30, y0), u = Math.min(h - 30, y1), n = Math.max(5, Math.round((u - o) / 46)), r = []; for (let i = 0; i <= n; i++) { const y = o + (u - o) * i / n, li = i % 2 ? c : a, re = i % 2 ? a : c; for (let k = 0; k <= 14; k++) { const t = k / 14; r.push([li + (re - li) * t, y + (u - o) / n * t * .92 + Math.sin(t * Math.PI) * -10]); } } s.schreibe(r, { dauer: 2.6, r: 31 }); });
$('#hauchen').addEventListener('click', () => { s.anhauchen(); });

// ---------- Rest der Seite ----------
const l = linie({ onHalt: () => ton.glocke(1318, .05) });
const sl = schlaufe($('.schlaufe'), { zielX: () => l.xErste() }); sl.start({ nach: bereit }); l.lege();
karte(); const h = halt({ ton }), d = dienstag({ glas: bereit });
function jetzt() { const x = lage(); $('#jetzt').textContent = x.offen ? `Jetzt offen. ${satz(x)}` : x.ruhetag ? `Heute ist Ruhetag. ${satz(x)}` : x.weg ? satz(x) : `Heute offen ab ${uhr(x.offenAb)} Uhr. ${satz(x)}`; for (const r of document.querySelectorAll('.tafel tbody tr')) r.toggleAttribute('data-heute', r.dataset.tage.split(',').includes(String(x.tag))); $('#busstand').textContent = satz(x); }
jetzt(); setInterval(jetzt, 20000);

// ---------- Kopf ----------
const menue = $('.menue-knopf'), wege = $('.wege'); const klappe = v => { wege.classList.toggle('offen', v); menue.setAttribute('aria-expanded', String(v)); menue.textContent = v ? 'Schliessen' : 'Menü'; document.documentElement.style.overflow = v ? 'hidden' : ''; };
menue.addEventListener('click', () => klappe(!wege.classList.contains('offen'))); wege.addEventListener('click', e => { if (e.target.closest('a')) klappe(false); }); addEventListener('keydown', e => { if (e.key === 'Escape' && wege.classList.contains('offen')) { klappe(false); menue.focus(); } });
const tk = $('.ton-knopf'); tk.addEventListener('click', async () => { await ton.schalte(!ton.an); tk.textContent = ton.an ? 'Ton: an' : 'Ton: aus'; if (ton.an) { ton.glocke(); seite = Math.max(0, seite - 1); } });
// Bewegung anhalten: Die Wahl gilt auch im Studio und in den anderen Websites
const schalter = document.querySelectorAll('[data-bewegung]'), zeigSchalter = () => { for (const k of schalter) k.textContent = ruhe.matches ? 'Bewegung starten' : 'Bewegung anhalten'; };
for (const k of schalter) { k.hidden = false; k.addEventListener('click', () => { merke(); ruhe.setze(!ruhe.matches); }); } zeigSchalter();
// Angehalten fallen die zwei langen Fahrten weg, die Seite wird fast vier Bildschirme kürzer. Der Abschnitt, der gerade zu sehen ist, bleibt trotzdem stehen
const orte = [...$('main').children, $('#fuss')].filter(e => e.matches('section,footer')); let hier = null, merkt = 0;
function merke() { merkt = 0; const e = orte.find(o => o.getBoundingClientRect().bottom > innerHeight / 2) || orte.at(-1), r = e.getBoundingClientRect(); hier = { e, y: r.top, voll: r.bottom >= innerHeight }; }
addEventListener('scroll', () => { merkt ||= requestAnimationFrame(merke); }, { passive: true }); merke();
ruhe.addEventListener('change', () => { zeigSchalter(); cancelAnimationFrame(merkt); merkt = 0; const { e, y, voll } = hier; requestAnimationFrame(() => { const r = e.getBoundingClientRect(), nach = voll ? Math.max(y, Math.min(innerHeight - r.height, parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--kopf')) || 0)) : y; scrollBy({ top: r.top - nach, behavior: 'instant' }); }); });
const ziele = [...document.querySelectorAll('.wege a')].map(a => [a, $(a.getAttribute('href'))]);
const io = new IntersectionObserver(es => { for (const e of es) { const a = ziele.find(z => z[1] === e.target)?.[0]; e.isIntersecting ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); } }, { rootMargin: '-45% 0px -50% 0px' }); ziele.forEach(z => io.observe(z[1]));

export { s, tafel, l, sl, h, bereit };
