// Ringe eines Tropfens auf Wasser: Schwerewellen und Kapillarwellen nach der Dispersion
//   w^2 = g k + (sigma/rho) k^3, gedämpft durch die Zähigkeit des Wassers.
// h(r,t) = Summe S(k) J0(k r) cos(w t) exp(-2 nu k^2 t) k dk. Das Profil wird je Tropfen und Bild neu gerechnet.
const j0 = x => { const a = Math.abs(x); if (a < 8) { const y = x * x; return (57568490574 + y * (-13362590354 + y * (651619640.7 + y * (-11214424.18 + y * (77392.33017 + y * -184.9052456))))) / (57568490411 + y * (1029532985 + y * (9494680.718 + y * (59272.64853 + y * (267.8532712 + y))))) } const z = 8 / a, y = z * z, q = a - .785398164; return Math.sqrt(.636619772 / a) * (Math.cos(q) * (1 + y * (-.1098628627e-2 + y * (.2734510407e-4 + y * (-.2073370639e-5 + y * .2093887211e-6)))) - z * Math.sin(q) * (-.1562499995e-1 + y * (.1430488765e-3 + y * (-.6911147651e-5 + y * (.7621095161e-6 - y * .934935152e-7))))) }
const j1 = x => { const a = Math.abs(x); if (a < 8) { const y = x * x; return x * (72362614232 + y * (-7895059235 + y * (242396853.1 + y * (-2972611.439 + y * (15704.4826 + y * -30.16036606))))) / (144725228442 + y * (2300535178 + y * (18583304.74 + y * (99447.43394 + y * (376.9991397 + y))))) } const z = 8 / a, y = z * z, q = a - 2.356194491; return Math.sign(x) * Math.sqrt(.636619772 / a) * (Math.cos(q) * (1 + y * (.183105e-2 + y * (-.3516396496e-4 + y * (.2457520174e-5 + y * -.240337019e-6)))) - z * Math.sin(q) * (.04687499995 + y * (-.2002690873e-3 + y * (.8449199096e-5 + y * (-.88228987e-6 + y * .105787412e-6))))) }

export const PLAETZE = 24
export class Ringe {
  // massstab: px pro cm, reichweite: px, dauer: s
  constructor(massstab, reichweite, { nr = 512, nk = 200, dauer = 3.6, tempo = .8 } = {}) {
    Object.assign(this, { S: massstab, R: reichweite, nr, nk, dauer, tempo, liste: [], bild: new Float32Array(nr * PLAETZE * 2), reihe: 0 })
    const a = .47 * massstab, kmax = 4.4 / a, dk = kmax / nk
    this.J = new Float32Array(nk * nr); this.D = new Float32Array(nk * nr); this.w = new Float32Array(nk); this.d = new Float32Array(nk); this.s = new Float32Array(nk)
    for (let i = 0; i < nk; i++) {
      const k = (i + .5) * dk, kc = k * massstab
      this.w[i] = Math.sqrt(981 * kc + 72.8 * kc ** 3); this.d[i] = 2 * .0118 * kc * kc + .22
      this.s[i] = (k * a) ** 2 * Math.exp(-((k * a) ** 2) / 2) * k * dk * a * a
      for (let j = 0; j < nr; j++) { const r = (j + .5) * reichweite / nr; this.J[i * nr + j] = j0(k * r); this.D[i * nr + j] = -k * j1(k * r) }
    }
    // Stärke so wählen, dass die grösste Neigung nach 0.3 s gleich 1 ist
    const p = new Float32Array(nr * 2); this.profil(p, 0, .3, 1); let m = 0; for (let j = 0; j < nr; j++) m = Math.max(m, Math.abs(p[j * 2 + 1])); this.norm = 1 / m
  }
  profil(ziel, ab, t, kraft) {
    const { nr, nk, J, D, w, d, s, S, R } = this, H = new Float32Array(nr), G = new Float32Array(nr)
    const grenze = Math.min(nr, Math.ceil((30 + S * 95 * t) / R * nr))
    for (let i = 0; i < nk; i++) {
      const c = s[i] * Math.cos(w[i] * t) * Math.exp(-d[i] * t) * kraft; if (Math.abs(c) < 1e-6 * kraft) continue
      for (let j = 0, o = i * nr; j < grenze; j++, o++) { H[j] += c * J[o]; G[j] += c * D[o] }
    }
    for (let j = 0; j < nr; j++) { const f = Math.min(1, (nr - j) / 60); ziel[ab + j * 2] = H[j] * f; ziel[ab + j * 2 + 1] = G[j] * f }
  }
  tropfen(x, y, kraft = .3, verzug = 0) {
    if (this.liste.length >= PLAETZE) this.liste.sort((a, b) => b.t - a.t).shift()
    this.liste.push({ x, y, kraft, t: -verzug })
  }
  schritt(dt) {
    for (const d of this.liste) d.t += dt * this.tempo
    this.liste = this.liste.filter(d => d.t < this.dauer)
    this.liste.forEach((d, i) => {
      const t = d.t, aus = Math.min(1, (this.dauer - t) / 1.1), an = Math.min(1, Math.max(0, t) / .05)
      if (t <= 0) this.bild.fill(0, i * this.nr * 2, (i + 1) * this.nr * 2)
      else this.profil(this.bild, i * this.nr * 2, t, d.kraft * this.norm * aus * an * (1 + 1.5 * t))
    })
    return this.liste.length
  }
}

// Windwellen: Richtung breit gestreut, damit die Lichtflecken am Grund ein Netz bilden. Tempo gedrosselt, sonst flimmert es.
export function windwellen(massstab, zufall) {
  const aus = []
  for (let i = 0; i < 10; i++) {
    const l = [46, 58, 71, 88, 104, 127, 150, 185, 240, 330][i] * massstab / 15, w = (i * 2.39996 + zufall() * .5), k = 6.28318 / l, kc = k * massstab
    aus.push(Math.cos(w) * k, Math.sin(w) * k, Math.sqrt(981 * kc + 72.8 * kc ** 3) * .20, [.0085, .0105, .0125, .014, .0145, .014, .013, .0115, .010, .008][i] / k)
  }
  return new Float32Array(aus)
}
