// Punkte auf einem Pfad, selbst gerechnet. getPointAtLength misst bei jedem Aufruf die ganze Linie neu: 1700 Punkte hielten die Seite 540 ms an, auf dem Telefon über 2 s.
// Kennt nur grosse Buchstaben: M L H V C Q. an(s) gibt den Punkt nach der Weglänge s.
export function pfad(d) {
  const X = [], Y = [], S = []; let x = 0, y = 0, s = 0, art = '', n = 0;
  const hin = (a, b) => { s += X.length ? Math.hypot(a - x, b - y) : 0; X.push(x = a); Y.push(y = b); S.push(s); };
  const teile = d.match(/[a-zA-Z]|-?[\d.]+(?:e-?\d+)?/g), z = () => +teile[n++];
  while (n < teile.length) {
    if (/[a-zA-Z]/.test(teile[n])) art = teile[n++];
    if (art === 'M' || art === 'L') { hin(z(), z()); if (art === 'M') art = 'L'; } else if (art === 'H') hin(z(), y); else if (art === 'V') hin(x, z());
    else if (art === 'C' || art === 'Q') {
      const x0 = x, y0 = y; let a = z(), b = z(), c = z(), e = z(), f, g; if (art === 'C') { f = z(); g = z(); } else { f = c; g = e; c = f + (a - f) * 2 / 3; e = g + (b - g) * 2 / 3; a = x0 + (a - x0) * 2 / 3; b = y0 + (b - y0) * 2 / 3; }
      for (let i = 1; i <= 48; i++) { const t = i / 48, u = 1 - t, k0 = u * u * u, k1 = 3 * u * u * t, k2 = 3 * u * t * t, k3 = t * t * t; hin(k0 * x0 + k1 * a + k2 * c + k3 * f, k0 * y0 + k1 * b + k2 * e + k3 * g); }
    } else throw new Error('Pfad: ' + art);
  }
  return { lang: s, an(l) { let a = 0, b = S.length - 1; if (l <= 0) return [X[0], Y[0]]; if (l >= s) return [X[b], Y[b]]; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] > l) b = m; else a = m; } const t = (l - S[a]) / (S[b] - S[a] || 1); return [X[a] + (X[b] - X[a]) * t, Y[a] + (Y[b] - Y[a]) * t]; } };
}
