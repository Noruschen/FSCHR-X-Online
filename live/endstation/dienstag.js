// Ein Dienstag bei uns: Beim Scrollen wird es Abend, bis der letzte Bus um 22.41 fährt. Gezeichnet von src/js/effekte/abend.js.
// Motor und Bilder wiegen 1.6 MB, im Hochformat 0.9 MB. Sie kommen erst, wenn der Abschnitt in die Nähe rückt.
import { ruhe, niedrig } from '../../src/js/ruhe.js';

// Zu jeder Stelle des Abends ein Satz. Die Zeiten passen zum Bild, zur Speisekarte und zum Fahrplan
const SAETZE = [
  [0, 'Offen ist seit vier. Die\u00a0Sonne steht noch über dem Grat.'], [.055, 'Der Schatten steigt aus dem Tal.'], [.13, 'Die Sonne ist weg. Oben\u00a0glühen die Gipfel nach.'], [.236, 'Seit halb sechs fährt die Suppe.'], [.335, 'Der Schnee wird blau.'],
  [.458, 'Ruth macht die Laterne an.'], [.563, 'Alle elf Tische sind besetzt. Selim\u00a0schickt den Hackbraten.'], [.636, 'Unten im Tal kommt der letzte Bus.'], [.7, 'Er dreht seine Runde um die Linde.'], [.75, 'Er wartet elf Minuten. So\u00a0lange dauert eine Suppe.'],
  [.796, 'Er fährt ohne dich. <a href="#zimmer">Zwei\u00a0Zimmer</a> gibt es noch.'], [.905, 'In der Stube geht das Licht aus.'], [.965, 'Oben brennt noch ein Fenster. Es\u00a0ist deins.']
];
const NACHT = () => niedrig.matches ? .625 : .765;   // Standbild ohne Bewegung: Alle Fenster sind hell, der letzte Bus wartet. In niedrigen Fenstern wäre er unten abgeschnitten

export function dienstag({ glas = Promise.resolve(true) } = {}) {
  const teil = document.getElementById('dienstag'), halt = teil.querySelector('.dienstag-halt'), el = teil.querySelector('.dienstag-bild'), satz = teil.querySelector('.dienstag-satz'), ziffern = teil.querySelectorAll('.dienstag-uhr b'), hoch = matchMedia('(max-aspect-ratio:78/100)');
  let a = null, nr = 0, blende = 0, nah = false, begonnen = false;
  const still = () => ruhe.matches || niedrig.matches, starr = (ohne = false) => teil.classList.toggle('starr', ohne || still());

  function lauf(p, zeit) {
    ziffern.forEach((z, i) => { const c = zeit[i] === ':' ? '.' : zeit[i]; if (z.textContent !== c) z.textContent = c; });
    let s = 0; while (s < SAETZE.length - 1 && p >= SAETZE[s + 1][0]) s++; if (s === nr) return; nr = s; clearTimeout(blende);
    if (ruhe.matches) satz.innerHTML = SAETZE[s][1]; else { satz.classList.add('weg'); blende = setTimeout(() => { satz.innerHTML = SAETZE[nr][1]; satz.classList.remove('weg'); }, 170); }
  }
  // Der Motor misst ab der Oberkante des Fensters, das Bild klebt aber unter dem Kopf
  const strecke = { getBoundingClientRect() { const r = teil.getBoundingClientRect(), k = parseFloat(getComputedStyle(halt).top) || 0; return { top: r.top - k, height: r.height + k }; } };
  async function beginne() {
    const { abend } = await import('../../src/js/effekte/abend.js'); a = await abend(el, { strecke, lauf, inEtappen: true, still: NACHT(), format: () => hoch.matches ? 'hoch' : 'breit' });
    if (!a) return starr(true); if (still()) a.stelle(NACHT());
    const wechsel = () => { starr(); if (still()) a.stelle(NACHT()); }; ruhe.addEventListener('change', wechsel); niedrig.addEventListener('change', wechsel);
  }
  starr(); if (navigator.connection?.saveData) { starr(true); return null; }
  // Wer rasch zur Anfahrt wischt, überspringt den ganzen Tageslauf.
  // Erst laden, wenn tatsächlich Zeit für die Überblendung bleibt.
  glas.then(ok => {
    if (!ok) return starr(true);
    let timer = 0;
    function pruefe(io) {
      const y = scrollY, start = performance.now();
      timer = setTimeout(() => {
        if (!nah || begonnen) return;
        const sekunden = Math.max(.001, (performance.now() - start) / 1000);
        if (Math.abs(scrollY - y) > 2.5 * innerHeight * sekunden) return pruefe(io);
        begonnen = true;
        io.disconnect();
        beginne().catch(f => { console.error('Dienstag:', f); starr(true); });
      }, 120);
    }
    new IntersectionObserver((es, io) => {
      nah = es.at(-1).isIntersecting;
      clearTimeout(timer);
      if (nah && !begonnen) pruefe(io);
    }, { rootMargin: Math.round(innerHeight * 1.8) + 'px 0px' }).observe(teil);
  });
  return { get a() { return a; }, strecke };
}
