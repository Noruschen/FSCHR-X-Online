import { pfad } from './pfad.js';
import { ruhe } from '../../src/js/ruhe.js';

// Die Linie 12 läuft als Weg durch die ganze Seite. Sie verbindet die Haltestellen im Text,
// der Wagen fährt mit dem Scrollen mit.
export function linie({ onHalt = () => {} } = {}) {
  const main = document.querySelector('main'), svg = document.getElementById('linie'), bahn = svg.querySelector('.bahn'), wagen = document.getElementById('wagen'), start = document.querySelector('.schlaufe'), fuss = document.getElementById('fuss'), marke = document.getElementById('fuss-marke'), use = marke.querySelector('.zug'), zugPfad = document.getElementById('marke-zug');
  const dach = marke.querySelector('.dach'), licht = marke.querySelector('.licht');
  const halte = [...document.querySelectorAll('.halt')]; let L = 1, weg = null, T = [], stops = [], ist = 0, soll = 0, raf = 0, letzt = 0, startY = 0, fussF = 0, fussIst = -1, letzterWeg = -1, letzterFuss = -1;
  // Der Wagen schreibt am Schluss den Namen
  const NS = 'http://www.w3.org/2000/svg', w2 = document.createElementNS(NS, 'g'); w2.innerHTML = '<rect x="-15" y="-7" width="30" height="14" rx="4.5" class="fuss-wagen"/><path d="M-10 0H9" stroke="#14264b" stroke-width="6" stroke-dasharray="4.4 1.6" stroke-linecap="butt" fill="none"/>'; marke.append(w2);
  const zug = pfad(zugPfad.getAttribute('d')), LZ = zug.lang;
  // In der letzten Kurve nimmt die Linie die Stärke des Schriftzugs an: breit schwillt sie an, auf dem Telefon wird sie feiner
  const keil = document.createElementNS(NS, 'path'); keil.setAttribute('class', 'keil'); bahn.after(keil); let K = [], kIst = -1, feiner = false;
  const xVon = e => { const p = e.querySelector('.punkt'), r = p.getBoundingClientRect(), m = main.getBoundingClientRect(); return [r.left + r.width / 2 - m.left, r.top + r.height / 2 - m.top]; };

  function lege() {
    letzterWeg = letzterFuss = -1;
    const m = main.getBoundingClientRect(), schmal = innerWidth <= 760, R = schmal ? 26 : 56; svg.setAttribute('viewBox', `0 0 ${m.width} ${m.height}`);
    const quer = [...document.querySelectorAll('[data-quer]')].map(e => e.getBoundingClientRect().top - m.top); const p = halte.map(xVon);
    startY = start.getBoundingClientRect().bottom - m.top; let d, x = p[0][0], y;
    if (x < m.width * .4) { const yq = startY + 34; d = `M${m.width + 20} ${yq}H${x + R}Q${x} ${yq} ${x} ${yq + R}`; y = yq + R; } else { d = `M${x} ${startY - 8}`; y = startY; }
    for (let i = 0; i < p.length; i++) { const [nx, ny] = p[i];
      if (Math.abs(nx - x) > 2) { let q = quer.find(v => v > y + R && v < ny - R) ?? (y + ny) / 2; const s = Math.sign(nx - x), r = Math.min(R, Math.abs(nx - x) / 2); d += `V${q - r}Q${x} ${q} ${x + s * r} ${q}H${nx - s * r}Q${nx} ${q} ${nx} ${q + r}`; x = nx; }
      d += `V${ny}`; y = ny; }
    // zum Schriftzug im Fuss: hinunter und auf die Grundlinie
    const k = marke.getBoundingClientRect(), s = k.width / 686, bx = k.left - m.left + (-24 + 32) * s, by = k.top - m.top + (100 + 11) * s; const r = Math.min(R, Math.max(6, bx - x)); d += `V${by - r}Q${x} ${by} ${x + r} ${by}H${Math.max(bx, x + r)}`;
    bahn.setAttribute('d', d); weg = pfad(d); L = weg.lang; T = [];
    const duenn = schmal ? 4 : 5, mehr = 6 * s - duenn, len = Math.min(L, r * 1.6 + 44); K = []; kIst = -1; keil.removeAttribute('d'); feiner = mehr < -.2; bahn.style.strokeDasharray = feiner ? `${L - len} ${len + 99}` : '';
    if (mehr > .4 || feiner) for (let i = 0; i <= 28; i++) { const u = i / 28, a = weg.an(L - len + len * u), v = weg.an(L - len + len * u - 1), z = weg.an(L - len + len * u + 1), h = Math.hypot(z[0] - v[0], z[1] - v[1]) || 1; K.push([a[0], a[1], (v[1] - z[1]) / h, (z[0] - v[0]) / h, duenn, mehr * u * u * (3 - 2 * u)]); }
    const n = Math.max(200, Math.round(L / 7)); let hy = -1; for (let i = 0; i <= n; i++) { const [x, y] = weg.an(L * i / n); hy = Math.max(hy, y); T.push([L * i / n, x, y, hy]); }
    stops = p.map(([, py]) => { const t = T.find(a => a[2] >= py - 1); return t ? t[0] : L; }); rechne();
  }
  function rechne() {
    const m = main.getBoundingClientRect(), oben = -m.top, vh = innerHeight, y = oben + vh * .52; let a = 0, b = T.length - 1; while (a < b) { const c = (a + b) >> 1; if (T[c][3] < y) a = c + 1; else b = c; } soll = y < startY ? 0 : T[a]?.[0] ?? 0;
    const k = marke.getBoundingClientRect(), voll = document.documentElement.scrollHeight - vh - scrollY; const r0 = Math.max(1, Math.min(vh * .62, k.height + vh * .34)); fussF = Math.min(1, Math.max(0, 1 - Math.max(0, voll - 4) / r0)); if (fussF > 0) soll = L; anstoss();
  }
  function setze() {
    if (ist === letzterWeg && fussIst === letzterFuss) return;
    letzterWeg = ist;
    const p = weg.an(ist), q = weg.an(ist + 9), o = weg.an(ist - 9), w = Math.atan2(q[1] - o[1], q[0] - o[0]);
    wagen.style.transform = `translate(${p[0]}px,${p[1]}px) rotate(${w}rad)`; wagen.style.opacity = ist > 6 && !(fussIst > .004) ? 1 : 0;
    halte.forEach((h, j) => { const war = ist >= stops[j] - 6; if (war !== h.classList.contains('war')) { h.classList.toggle('war', war); if (war) onHalt(h); } });
    if (fussIst === letzterFuss) return; // Der Schriftzug ändert sich erst am Ende der Strecke.
    letzterFuss = fussIst;
    const voll = !K.length ? 0 : feiner ? 1 : Math.min(1, Math.max(0, fussIst) / .045);
    if (voll !== kIst) { kIst = voll; const kante = v => K.map(k => `${(k[0] + k[2] * v * (k[4] + k[5] * voll)).toFixed(1)} ${(k[1] + k[3] * v * (k[4] + k[5] * voll)).toFixed(1)}`); if (voll) keil.setAttribute('d', `M${kante(1).join('L')}L${kante(-1).reverse().join('L')}Z`); else keil.removeAttribute('d'); }
    use.style.strokeDasharray = `${Math.max(0, fussIst) * 1000} 1010`; use.style.opacity = fussIst > .001 ? 1 : 0; dach.style.opacity = licht.style.opacity = fussIst > .985 ? 1 : 0;
    const s = LZ * Math.max(0, fussIst), f = zug.an(s), g = zug.an(s + 2), g0 = zug.an(s - 2); w2.setAttribute('transform', `translate(${f[0]} ${f[1]}) rotate(${Math.atan2(g[1] - g0[1], g[0] - g0[0]) * 57.2958}) scale(${innerWidth <= 760 ? 1.55 : 1})`); w2.style.opacity = fussIst > .004 ? 1 : 0;
  }
  function takt(t) {
    raf = 0; const dt = Math.min(.05, (t - letzt) / 1000 || .016); letzt = t; if (ruhe.matches) { ist = soll; fussIst = 1; } else { const k = 1 - Math.exp(-dt * 7); ist += (soll - ist) * k; if (Math.abs(soll - ist) < .4) ist = soll; const zf = ist > L - 30 ? fussF : 0; fussIst = Math.max(0, fussIst); fussIst += (zf - fussIst) * (1 - Math.exp(-dt * 6)); if (Math.abs(zf - fussIst) < .0006) fussIst = zf; if (ist !== soll || fussIst !== zf) anstoss(); }
    setze();
  }
  const anstoss = () => { if (!raf) { raf = requestAnimationFrame(takt); } };
  const ro = new ResizeObserver(() => lege()); ro.observe(main); addEventListener('scroll', rechne, { passive: true }); addEventListener('resize', lege); ruhe.addEventListener('change', rechne); document.fonts?.ready.then(lege); lege();
  return { lege, xErste: () => { const x = xVon(halte[0])[0]; return x < innerWidth * .4 ? null : x; }, stand: () => ({ L, ist, soll, fussF, fussIst, stops }) };
}
