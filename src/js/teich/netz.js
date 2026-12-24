// Das Netz der Forelle. Höhe und Breite kommen aus den Umrissen der Fotos (form.js), die Haut aus den Fotos selbst.
// Punkt: s (0 Maul, 1 Schwanzende), y (oben positiv), z (seitlich), alles in Körperlängen.
import { FORM } from './form.js'

const an = (liste, s) => { const f = Math.min(1, Math.max(0, s)) * FORM.n, i = Math.min(FORM.n - 1, Math.floor(f)), t = f - i; return liste[i] * (1 - t) + liste[i + 1] * t }
export const halbeBreite = s => an(FORM.breite, s)

export function baueNetz(nu = 116, nv = 40) {
  const P = [], N = [], U = [], A = [], I = []
  const mix = (a, b, t) => a + (b - a) * t
  const glatt = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
  const punkt = (s, phi) => {
    const o = an(FORM.oben, s), u = an(FORM.unten, s), w = an(FORM.breite, s), c = (o + u) / 2, h = (o - u) / 2
    const zu = s < 0.012 ? Math.sqrt(Math.max(0, s / 0.012)) : 1
    const sn = Math.sin(phi), cs = Math.cos(phi)
    // Rumpf: volle Ellipse. Schwanzflosse: dünne Linse.
    const l = glatt(0.84, 0.93, s)
    const ey = mix(0.94, 1, l), ez = mix(0.9, 1.5, l)
    return [s, c + h * zu * Math.sign(sn) * Math.abs(sn) ** ey, w * zu * Math.sign(cs) * Math.abs(cs) ** ez]
  }
  for (let i = 0; i <= nu; i++) {
    const t = i / nu, s = 0.62 * t + 0.38 * t * t // vorne dichter
    for (let j = 0; j <= nv; j++) {
      const phi = j / nv * Math.PI * 2, p = punkt(s, phi), e = 2e-3
      const a = punkt(Math.min(1, s + e), phi), b = punkt(Math.max(0, s - e), phi), c = punkt(s, phi + .02), d = punkt(s, phi - .02)
      const T = a.map((v, k) => v - b[k]), R = c.map((v, k) => v - d[k])
      let n = [T[1] * R[2] - T[2] * R[1], T[2] * R[0] - T[0] * R[2], T[0] * R[1] - T[1] * R[0]]
      const L = Math.hypot(...n) || 1; n = n.map(v => v / L)
      if (n[1] * Math.sin(phi) + n[2] * Math.cos(phi) < 0) n = n.map(v => -v)
      if (i === 0) n = [-1, 0, 0]
      P.push(...p); N.push(...n); U.push(0, 0); A.push(0, 0)
    }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, b, a + 1, b, b + 1, a + 1) }
  const koerper = I.length

  // Flossen: Rechtecke mit freigestelltem Foto. art 1 senkrecht, 2 Brust, 3 Bauch. r wächst vom Ansatz nach aussen.
  const flosse = (name, art, seite, na = 14, nr = 10) => {
    const f = FORM.flossen[name], st = P.length / 3
    for (let i = 0; i <= na; i++) {
      const a = i / na, s = mix(f.s0, f.s1, a)
      // Im Foto beginnt der Fächer an der breitesten Stelle. Im Modell sitzt
      // die Wurzel tiefer, auf dem gleichen Querschnitt wie die Rumpfhaut.
      const brust = art === 2
      const wurzel = art === 1 ? null : punkt(s, brust ? -.47 : -.58)
      const saum = halbeBreite(s) + .004
      const naht = (f.q0 - saum) / (f.q0 - f.q1)
      for (let j = 0; j <= nr; j++) {
        // Die vorletzte Reihe liegt auf der Haut, die letzte verdeckt im
        // Rumpf. So bleibt die Naht auch bei ganz angelegten Flossen fest.
        const b = wurzel && j < nr ? naht * j / (nr - 1) : j / nr
        const q = mix(f.q0, f.q1, b)
        const uv = [f.uv[0] + f.uv[2] * a, f.uv[1] + f.uv[3] * b]
        if (!wurzel) {
          const rand = q > 0 ? an(FORM.oben, s) : an(FORM.unten, s), r = Math.max(0, q > 0 ? q - rand : rand - q)
          P.push(s, q, 0); N.push(0, 0, 1); U.push(...uv); A.push(1, r)
        } else {
          const d = (q - saum) * (brust ? 1.08 : 1.8)
          P.push(s, wurzel[1], (wurzel[2] + d) * seite); N.push(0, 1, 0)
          U.push(...uv); A.push(art, Math.max(0, d))
        }
      }
    }
    for (let i = 0; i < na; i++) for (let j = 0; j < nr; j++) { const a = st + i * (nr + 1) + j, b = a + nr + 1; I.push(a, b, a + 1, b, b + 1, a + 1) }
  }
  flosse('after', 1, 1); flosse('bauch', 3, 1); flosse('bauch', 3, -1); flosse('brust', 2, 1); flosse('brust', 2, -1); flosse('fett', 1, 1); flosse('ruecken', 1, 1)
  const daten = new Float32Array(P.length / 3 * 10)
  for (let i = 0; i < P.length / 3; i++) daten.set([P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2], U[i * 2], U[i * 2 + 1], A[i * 2], A[i * 2 + 1]], i * 10)
  return { daten, index: new Uint16Array(I), koerper, gesamt: I.length }
}
