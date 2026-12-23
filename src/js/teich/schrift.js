// Zeichnet die Schrift, Knöpfe und das Logo aus dem HTML in eine Textur, damit das Wasser sie verzerren kann.
// Das HTML bleibt liegen: durchsichtig, aber lesbar für Screenreader, markierbar, anklickbar.
export class Nass {
  constructor(wurzel) { this.w = wurzel; this.c = document.createElement('canvas'); this.x = this.c.getContext('2d') }
  zeichne(b, h, dpr) {
    const { c, x, w } = this, bw = Math.round(b * dpr), bh = Math.round(h * dpr)
    if (c.width !== bw || c.height !== bh) { c.width = bw; c.height = bh } else { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, bw, bh) }
    x.setTransform(dpr, 0, 0, dpr, 0, 0)
    const o = w.getBoundingClientRect()
    for (const el of w.querySelectorAll('[data-nass]')) {
      const s = getComputedStyle(el), r = el.getBoundingClientRect(); if (!r.width || s.visibility === 'hidden' || s.display === 'none') continue
      const farbe = s.getPropertyValue('--nf').trim() || '#fff', grund = s.getPropertyValue('--nb').trim(), linie = s.getPropertyValue('--nl').trim(), radius = parseFloat(s.borderTopLeftRadius) || 0
      if (grund || linie) {
        x.beginPath(); x.roundRect(r.left - o.left, r.top - o.top, r.width, r.height, Math.min(radius, r.height / 2))
        if (grund) { x.fillStyle = grund; x.fill() }
        if (linie) { x.lineWidth = 1.5; x.strokeStyle = linie; x.beginPath(); x.roundRect(r.left - o.left + .75, r.top - o.top + .75, r.width - 1.5, r.height - 1.5, Math.max(0, Math.min(radius, r.height / 2) - .75)); x.stroke() }
      }
      for (const v of el.querySelectorAll('svg')) this.bild(v, o, farbe)
      if (el instanceof SVGElement) this.bild(el, o, farbe)
      const lauf = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      for (let n; (n = lauf.nextNode());) this.text(n, o, farbe)
      if (el.hasAttribute('data-strich')) { x.fillStyle = farbe; x.fillRect(r.left - o.left, r.bottom - o.top - 1.5, r.width, 1.5) }
    }
    return c
  }
  text(n, o, farbe) {
    const t = n.data; if (!t.trim()) return
    const el = n.parentElement, s = getComputedStyle(el), x = this.x; if (s.visibility === 'hidden' || el.closest('.unsichtbar')) return
    x.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; x.textBaseline = 'alphabetic'; x.fillStyle = s.getPropertyValue('--nf').trim() || farbe
    const auf = x.measureText('Hg').fontBoundingBoxAscent, g = document.createRange()
    for (let i = 0; i < t.length; i++) {
      if (t[i] === ' ' || t[i] === '\n' || t[i] === '\u00ad') continue
      g.setStart(n, i); g.setEnd(n, i + 1); const r = g.getClientRects()[0]; if (!r || !r.width) continue
      x.fillText(t[i], r.left - o.left, r.top - o.top + auf)
    }
  }
  bild(v, o, farbe) {
    const x = this.x, d = x.getTransform().a; x.save(); x.fillStyle = farbe
    for (const p of v.querySelectorAll('path')) { const m = p.getScreenCTM(); if (!m) continue; x.setTransform(d * m.a, d * m.b, d * m.c, d * m.d, d * (m.e - o.left), d * (m.f - o.top)); x.fill(new Path2D(p.getAttribute('d')), p.getAttribute('fill-rule') || 'nonzero') }
    x.restore()
  }
}
