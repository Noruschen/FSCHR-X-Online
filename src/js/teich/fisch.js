// Die Forelle: Wirbelsäule aus 28 Gelenken und ein Verhalten, das gleitet, steht, neugierig ist und flieht.
// Koordinaten auf der Wasserfläche in css px (y nach unten, unverkürzt). Zeiten in s, Geschwindigkeiten in Körperlängen je s.
import { halbeBreite } from './netz.js'
const N = 28, S0 = .37, TAU = Math.PI * 2
const klemm = (x, a, b) => Math.min(b, Math.max(a, x)), glatt = (a, b, x) => { const t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }, winkel = a => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI }
const zu = (x, z, dt, tau) => x + (z - x) * (1 - Math.exp(-dt / tau))

export class Forelle {
  constructor({ laenge, feld, zufall = Math.random }) {
    Object.assign(this, { L: laenge, feld, z: zufall, x: 0, y: 0, w: Math.PI, U: .26, om: 0, psi: 0, amp: .6, tiefe: .17, roll: 0, bug: 0, brust: [.4, .4, 0, 0], punkte: 0, ruhe: 0, zeit: 0, plan: 'ziehen', planZeit: 0, spur: new Float32Array(64), spurI: 0, knick: null, weich: 0, versatz: [0, 0], vx: 0, vy: 0 })
    this.J = new Float32Array(N * 4); this.J2 = new Float32Array(N * 4); this.ziel = this.neuesZiel(); this.erst = true
  }
  komm(x, y) { this.ziel = { x, y }; this.plan = 'ziehen' }
  setze(x, y, w) { this.x = x; this.y = y; this.w = w; this.spur.fill(0); this.knochen() }
  neuesZiel(nah) {
    // Feld: x0, y0, x1, y1 für die Körpermitte. Ziele liegen weit genug weg, damit ruhige Bögen entstehen.
    const f = this.feld; let best = null, wert = -1e9
    for (let i = 0; i < 14; i++) {
      const x = f[0] + this.z() * (f[2] - f[0]), y = f[1] + this.z() * (f[3] - f[1]), d = Math.hypot(x - this.x, y - this.y) / this.L, r = Math.abs(winkel(Math.atan2(y - this.y, x - this.x) - this.w))
      const v = -Math.abs(d - 1.1) - r * .75 - (f.meide ? f.meide(x, y) : 0) + this.z() * .5; if (v > wert) { wert = v; best = { x, y } }
    }
    return best
  }
  // Anteil des Körpers, der auf Text läge, wenn die Forelle bei x, y in Richtung a schwimmt
  aufText(x, y, a) {
    const t = this.feld.text; if (!t) return 0; let n = 0
    for (let i = 0; i < 6; i++) { const s = (.37 - i * .2) * this.L, px = x + Math.cos(a) * s, py = y + Math.sin(a) * s; if (t.some(r => px > r[0] && px < r[2] && py > r[1] && py < r[3])) n++ }
    return n / 6
  }
  neugierig(x, y) {
    if (this.plan === 'flucht' || this.punkte > .5) return
    this.plan = 'neugier'; this.planZeit = 4.2; const a = Math.atan2(this.y - y, this.x - x), d = this.L * .42
    this.ziel = { x: klemm(x + Math.cos(a) * d, this.feld[0], this.feld[2]), y: klemm(y + Math.sin(a) * d, this.feld[1], this.feld[3]), blick: { x, y } }
  }
  trifft(x, y, zugabe = 10) { // Punkt in Bildschirm-px, geprüft gegen die projizierte Wirbelsäule
    let b = 1e9; for (let i = 0; i < N; i++) { const s = i / (N - 1), sx = this.B[i * 2], sy = this.B[i * 2 + 1], r = Math.max(halbeBreite(s), .055 * (1 - .4 * s)) * this.L * 1.12 + zugabe; b = Math.min(b, Math.hypot(x - sx, y - sy) - r) } return b < 0
  }
  erschrecke(x, y) {
    // Richtung suchen: weg vom Finger, genug Platz, spürbare Drehung
    let best = this.w, wert = -1e9; const f = this.feld.flucht ?? this.feld, weg = Math.atan2(this.y - y, this.x - x), satz = this.L * .66 * (this.feld.schub ?? 1)
    for (let i = -14; i <= 14; i++) {
      const a = this.w + i * .21, zx = this.x + Math.cos(a) * satz, zy = this.y + Math.sin(a) * satz
      const aus = (Math.max(0, f[0] - zx) + Math.max(0, zx - f[2]) + Math.max(0, f[1] - zy) * 1.4 + Math.max(0, zy - f[3]) * 1.4) / this.L
      const v = -aus * 5 + Math.cos(winkel(a - weg)) * .35 - Math.max(0, .7 - Math.abs(i * .21)) * .8 - Math.max(0, Math.abs(i * .21) - 2.2) * .5 - this.aufText(zx, zy, a) * 5 - this.aufText((zx + this.x) / 2, (zy + this.y) / 2, a) * 2 + this.z() * .12; if (v > wert) { wert = v; best = a }
    }
    const dw = winkel(best - this.w); this.knick = { t: 0, r: Math.sign(dw) || 1, dw: Math.abs(dw) < .35 ? .35 * (Math.sign(dw) || 1) : dw, ab: this.w }
    this.plan = 'flucht'; this.planZeit = 1.0; this.punkte = 1; this.ruhe = 0; this.ziel = { x: this.x + Math.cos(best) * this.L * 2, y: this.y + Math.sin(best) * this.L * 2 }
  }
  schritt(dt) {
    dt = Math.min(dt, .04); this.zeit += dt; this.planZeit -= dt; const { L, feld: f } = this
    const dx = this.ziel.x - this.x, dy = this.ziel.y - this.y, d = Math.hypot(dx, dy) / L; let soll = .3, tz = .16, spreiz = .42, ta = .9
    // Pläne
    if (this.plan === 'ziehen') { soll = .20 + .14 * glatt(.2, 1.2, d); if (d < .42 || this.planZeit < -9) { if (this.erst || this.z() < .6) { this.plan = 'stehen'; this.planZeit = (this.erst ? 5 : 2.8) + this.z() * 3.4; this.erst = false } else { this.plan = 'gleiten'; this.planZeit = 1.1 + this.z(); this.ziel = this.neuesZiel() } } }
    else if (this.plan === 'gleiten') { soll = .13; if (this.planZeit < 0) { this.plan = 'ziehen'; this.planZeit = 0 } }
    else if (this.plan === 'stehen') { soll = .035; spreiz = .95; tz = .13; if (this.planZeit < 0) { this.plan = 'ziehen'; this.planZeit = 0; this.ziel = this.neuesZiel() } }
    else if (this.plan === 'neugier') { soll = d > .25 ? .46 : .05; tz = .10; spreiz = d > .3 ? .5 : 1; if (d < .3 && this.ziel.blick) { const b = this.ziel.blick; this.ziel = { x: this.x + (b.x - this.x) * .2, y: this.y + (b.y - this.y) * .2, blick: b } } if (this.planZeit < 0) { this.plan = 'ziehen'; this.planZeit = 0; this.ziel = this.neuesZiel() } }
    else if (this.plan === 'flucht') { soll = .36; tz = .27; spreiz = .12; ta = .30; if (this.planZeit < 0) { this.plan = 'beruhigen'; this.planZeit = 2.6; this.ziel = this.neuesZiel() } }
    else if (this.plan === 'beruhigen') { soll = .34; tz = .20; if (this.planZeit < 0) { this.plan = 'ziehen'; this.planZeit = 0 } }
    // Lenken
    const blick = this.plan === 'neugier' && this.ziel.blick && d < .35 ? Math.atan2(this.ziel.blick.y - this.y, this.ziel.blick.x - this.x) : Math.atan2(dy, dx)
    let err = winkel(blick - this.w); if (this.plan === 'stehen') err = .16 * Math.sin(this.zeit * .5)
    const maxOm = .55 + .9 * Math.min(1, this.U / .6); let omS = klemm(err * 1.15, -maxOm, maxOm)
    let flucht = 0
    if (this.knick) {
      const k = this.knick; k.t += dt; const t = k.t
      if (t < .30) { const e = glatt(0, .15, t); this.w = k.ab + k.dw * e; omS = 0; this.om = k.dw * .6 }
      if (t > .085 && t < .24) this.U += dt * 21 * (f.schub ?? 1) * glatt(.085, .12, t) * (1 - glatt(.19, .24, t))
      flucht = 1 - glatt(.3, .9, t); if (t > 1.1) this.knick = null
    }
    this.om = zu(this.om, omS, dt, .38); this.w += this.om * dt
    this.U = zu(this.U, soll, dt, this.U > soll ? (this.U > .7 ? .30 : 1.5) : ta)
    const vx = Math.cos(this.w) * this.U * L, vy = Math.sin(this.w) * this.U * L; this.x += vx * dt; this.y += vy * dt; this.vx = vx; this.vy = vy
    // Sanft im Feld halten
    this.x += (klemm(this.x, f[0] - .15 * L, f[2] + .15 * L) - this.x) * Math.min(1, dt * 1.6); this.y += (klemm(this.y, f[1] - (f.spiel ?? .12) * L, f[3] + (f.spiel ?? .12) * L) - this.y) * Math.min(1, dt * 1.6)
    if (this.plan === 'stehen') { this.x += Math.sin(this.zeit * .7) * dt * L * .008; this.y += Math.cos(this.zeit * .53) * dt * L * .008 }
    // Schwanzschlag
    const schub = klemm((soll - this.U) * 2.2 + .30 + Math.abs(this.om) * .25, 0, 1), fz = .75 + 1.55 * Math.max(this.U, soll * .8) + 2.2 * flucht
    this.amp = zu(this.amp, this.plan === 'stehen' ? .20 : this.plan === 'gleiten' ? .16 : .42 + .5 * schub + .35 * flucht, dt, flucht > .2 ? .06 : .55); this.psi += TAU * fz * dt
    // Unter Text taucht sie ab, damit die Schrift lesbar bleibt
    const unter = this.aufText(this.x, this.y, this.w); if (unter > .15) tz = Math.max(tz, .20 + .26 * unter)
    this.tiefe = zu(this.tiefe, tz, dt, this.plan === 'flucht' ? .28 : unter > .15 ? .5 : 1.5); this.roll = zu(this.roll, klemm(this.om * .30, -.42, .42) + .035 * Math.sin(this.zeit * .9), dt, .3); this.bug = zu(this.bug, 0, dt, .5)
    // Drehung wandert als Biegung vom Kopf zum Schwanz
    this.spurI = (this.spurI + 1) % 64; this.spur[this.spurI] = klemm(this.om * .85 / (this.U + .42), -1.25, 1.25); this.dt = this.dt ? this.dt * .9 + dt * .1 : dt
    // Flossen
    const steh = this.plan === 'stehen' || (this.plan === 'neugier' && d < .3) ? 1 : 0, b = this.brust, bl = klemm(this.om * .5, -.4, .4)
    b[0] = zu(b[0], klemm(spreiz + bl, .05, 1), dt, .22); b[1] = zu(b[1], klemm(spreiz - bl, .05, 1), dt, .22); const sch = .10 + .34 * steh
    b[2] = .26 + sch * Math.sin(this.zeit * TAU * .95); b[3] = .26 + sch * Math.sin(this.zeit * TAU * .95 + 2.4)
    this.weich = zu(this.weich, -this.amp * .10 * Math.sin(this.psi - 3.4) - this.om * .06, dt, .06)
    // Raster: sofort da, beruhigt sich mit dem Tempo
    if (this.punkte > 0) { this.ruhe += dt; if (this.ruhe > 2.3) this.punkte = Math.max(0, this.punkte - dt / 2.7) }
    this.versatz[0] = zu(this.versatz[0], vx * this.punkte, dt, .09); this.versatz[1] = zu(this.versatz[1], vy * this.punkte, dt, .09)
    this.knochen()
  }
  knochen() {
    const { L, J, J2 } = this, ds = 1 / (N - 1), n0 = Math.round(S0 / ds), wi = new Float32Array(N), k = this.knick
    const bieg = s => {
      const v = Math.min(62, Math.max(0, (s - .1) * .42 / Math.max(this.U, .55) / (this.dt || .016))), i = Math.floor(v), t = v - i, a = this.spur[(this.spurI - i + 128) % 64], b = this.spur[(this.spurI - i - 1 + 128) % 64]
      let c = (a + (b - a) * t) * glatt(.06, .34, s) * 1.15
      if (k) { const u = k.t - .05 * s, g = u < 0 ? 0 : u < .085 ? Math.sin(u / .085 * Math.PI / 2) : u < .19 ? 1 - 1.62 * glatt(.085, .19, u) : -.62 * (1 - glatt(.19, .40, u)); c += k.r * 3.5 * g * glatt(.10, .32, s) * (1.1 - .25 * s) }
      return c
    }
    wi[n0] = this.w; for (let i = n0 + 1; i < N; i++) wi[i] = wi[i - 1] - bieg((i - .5) * ds) * ds; for (let i = n0 - 1; i >= 0; i--) wi[i] = wi[i + 1] + bieg((i + .5) * ds) * ds
    const px = new Float32Array(N), py = new Float32Array(N); px[n0] = this.x; py[n0] = this.y
    for (let i = n0 + 1; i < N; i++) { const a = (wi[i] + wi[i - 1]) / 2; px[i] = px[i - 1] - Math.cos(a) * L * ds; py[i] = py[i - 1] - Math.sin(a) * L * ds }
    for (let i = n0 - 1; i >= 0; i--) { const a = (wi[i] + wi[i + 1]) / 2; px[i] = px[i + 1] + Math.cos(a) * L * ds; py[i] = py[i + 1] + Math.sin(a) * L * ds }
    if (!this.B) this.B = new Float32Array(N * 2)
    const A = s => .02 - .0825 * s + .1625 * s * s, q = TAU / .98; let h0 = 0
    for (let i = 0; i < N; i++) {
      const s = i * ds, ph = this.psi - q * s, am = this.amp, h = am * L * A(s) * Math.sin(ph), dh = am * ((-.0825 + .325 * s) * Math.sin(ph) - A(s) * q * Math.cos(ph)), lx = -Math.sin(wi[i]), ly = Math.cos(wi[i])
      const z = -this.tiefe * L; J[i * 4] = px[i] + lx * h; J[i * 4 + 1] = py[i] + ly * h; J[i * 4 + 2] = wi[i] - Math.atan(dh); J[i * 4 + 3] = this.roll * (1 - .5 * s)
      J2[i * 4] = z; J2[i * 4 + 1] = this.bug
      this.B[i * 2] = J[i * 4]; this.B[i * 2 + 1] = J[i * 4 + 1] * .8473 - z * .5312
    }
  }
}
