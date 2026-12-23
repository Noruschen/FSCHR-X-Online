// Malt einen Teil der echten Seite in ein Bild, damit sie zu Tuch, Glas oder Papier werden kann.
// Kann: Flächen, Verläufe (linear), Hintergrundbilder, Rahmen, Rundungen, clip-path (inset, circle, ellipse, polygon), overflow, Bilder, Canvas, Video, SVG-Formen, Text mit Laufweite, Unterstreichung, Deckkraft, z-index.
// Kann nicht: gedrehte Elemente, ::before und ::after, Schatten, Filter, Mischmodi, freie Breitenachse einer variablen Schrift (dafür eine feste Schnittdatei nehmen).
const lager = new Map()
const holeBild = u => { if (!lager.has(u)) lager.set(u, new Promise(r => { const b = new Image(); b.onload = () => r(b); b.onerror = () => r(null); b.src = u })); return lager.get(u) }
const STUFEN = { 50: 'ultra-condensed', 62.5: 'extra-condensed', 75: 'condensed', 87.5: 'semi-condensed', 100: 'normal', 112.5: 'semi-expanded', 125: 'expanded', 150: 'extra-expanded', 200: 'ultra-expanded' }
const schnitt = t => { const w = parseFloat(t) || 100; return STUFEN[Object.keys(STUFEN).reduce((a, b) => Math.abs(b - w) < Math.abs(a - w) ? b : a)] }
const zahl = (t, ganz) => { const m = t.match(/^(-?[\d.]+)%([+-][\d.]+)?$/); return m ? m[1] / 100 * ganz + (+m[2] || 0) : parseFloat(t) || 0 }
const adresse = t => t.match(/url\("?(.*?)"?\)/)?.[1]
const probe = (stil, ...inhalt) => { const p = document.createElement('div'); p.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;white-space:nowrap;' + stil; p.append(...inhalt); document.body.append(p); return p }
// Safari meldet für ein Wort mitten im Text nur ganze Pixel, links ab- und rechts aufgerundet
let grob = null; const rundet = () => grob ??= (() => { const p = probe('font:13.37px serif', 'ii ii ii'), g = document.createRange(); g.setStart(p.firstChild, 3); g.setEnd(p.firstChild, 5); const w = g.getBoundingClientRect().width; p.remove(); return w % 1 === 0 })()
// Abstand von der Oberkante der Schrift zur Grundlinie, so wie der Browser ihn setzt. Die Leinwand kennt ihn nur auf ganze Pixel.
const linien = new Map(), grundlinie = art => {
  const k = art + devicePixelRatio; if (linien.has(k)) return linien.get(k)
  const m = document.createElement('span'), g = document.createRange(); m.style.cssText = 'display:inline-block;width:0;height:0;margin:0;padding:0'; const p = probe(`font:${art}`, 'Hg', m)
  g.selectNodeContents(p.firstChild); const a = m.getBoundingClientRect().bottom - g.getBoundingClientRect().top; p.remove(); if (linien.size > 200) linien.clear(); if (document.fonts.check(art)) linien.set(k, a); return a
}

// Vor dem Malen einmal aufrufen: Schriften und Hintergrundbilder bereitlegen
export async function vorbereiten(wurzel) {
  // Nur die Schriften abwarten, die hier vorkommen: Safari meldet document.fonts.ready erst, wenn die ganze Seite geladen ist
  await Promise.all([...new Set([wurzel, ...wurzel.querySelectorAll('*')].map(e => { const s = getComputedStyle(e); return `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}` }))].map(f => document.fonts.load(f).catch(() => {})))
  await Promise.all([wurzel, ...wurzel.querySelectorAll('*')].flatMap(e => { const u = adresse(getComputedStyle(e).backgroundImage), w = [u && holeBild(u)]; if (e instanceof HTMLImageElement) w.push(e.decode().catch(() => {})); return w }))
  for (const [u, b] of lager) lager.set(u, await b)
}

// genau: true setzt die Schrift auf den Bildpunkt genau dorthin, wo sie im HTML steht. Nötig, wenn Seite und Bild ohne Überblendung tauschen.
export function malen(wurzel, { dpr = Math.min(devicePixelRatio || 1, 2), leinwand = document.createElement('canvas'), grund = '', ohne = '[data-ohne]', genau = false } = {}) {
  const o = wurzel.getBoundingClientRect(), x = leinwand.getContext('2d'), B = Math.round(o.width * dpr), H = Math.round(o.height * dpr)
  if (leinwand.width !== B || leinwand.height !== H) { leinwand.width = B; leinwand.height = H } else { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, B, H) }
  x.setTransform(dpr, 0, 0, dpr, -o.left * dpr, -o.top * dpr); if (grund) { x.fillStyle = grund; x.fillRect(o.left, o.top, o.width, o.height) }
  x.imageSmoothingQuality = 'high'; element(wurzel, true); return leinwand

  function rund(s, r) { return ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map(k => Math.min(zahl(s[`border${k}Radius`].split(' ')[0], r.width), r.width / 2, r.height / 2)) }
  function form(s, r) {
    const c = s.clipPath, p = new Path2D(), m = c && c !== 'none' && c.match(/^(inset|circle|ellipse|polygon)\((.*)\)/); if (!m) return null
    const art = m[1], t = m[2].replace(/calc\((-?[\d.]+)% ([+-]) ([\d.]+)px\)/g, '$1%$2$3'), ort = a => { const [px = '50%', py = '50%'] = (a || '').trim().split(/\s+/); return [r.left + zahl(px, r.width), r.top + zahl(py, r.height)] }
    if (art === 'polygon') t.replace(/^\s*(evenodd|nonzero),/, '').split(',').forEach((q, i) => p[i ? 'lineTo' : 'moveTo'](...ort(q)))
    else if (art === 'inset') { const [a, rr] = t.split('round'), k = a.trim().split(/\s+/), [ob, re = ob, un = ob, li = re] = k, l = zahl(li, r.width), u = zahl(ob, r.height); p.roundRect(r.left + l, r.top + u, Math.max(0, r.width - l - zahl(re, r.width)), Math.max(0, r.height - u - zahl(un, r.height)), rr ? zahl(rr.trim().split(/\s+/)[0], r.width) : 0) }
    else { const [ra, mi] = t.split('at'), [mx, my] = ort(mi), k = ra.trim().split(/\s+/); if (art === 'circle') p.arc(mx, my, zahl(k[0], Math.hypot(r.width, r.height) / Math.SQRT2), 0, 7); else p.ellipse(mx, my, zahl(k[0], r.width), zahl(k[1], r.height), 0, 0, 7) }
    p.closePath(); return p
  }
  function verlauf(t, r) {
    const teile = t.slice(t.indexOf('(') + 1, t.lastIndexOf(')')).split(/,(?![^(]*\))/).map(q => q.trim()); let w = 180
    if (/^(to |-?[\d.]+deg)/.test(teile[0])) { const k = teile.shift(); w = k.endsWith('deg') ? parseFloat(k) : { 'to top': 0, 'to right': 90, 'to bottom': 180, 'to left': 270 }[k] ?? 180 }
    const a = w * Math.PI / 180, l = Math.abs(r.width * Math.sin(a)) + Math.abs(r.height * Math.cos(a)), mx = r.left + r.width / 2, my = r.top + r.height / 2, g = x.createLinearGradient(mx - Math.sin(a) * l / 2, my + Math.cos(a) * l / 2, mx + Math.sin(a) * l / 2, my - Math.cos(a) * l / 2)
    teile.forEach((q, i) => { const m = q.match(/^(.*?\)|#\w+|\w+)\s*([\d.]+(?:%|px))?/); if (m) g.addColorStop(Math.min(1, Math.max(0, m[2] ? zahl(m[2], l) / l : i / Math.max(1, teile.length - 1))), m[1]) }); return g
  }
  function einpassen(b, bw, bh, r, art, lage) {
    let w = r.width, h = r.height; if (art !== 'fill') { const k = art === 'none' ? 1 : art === 'contain' ? Math.min(w / bw, h / bh) : Math.max(w / bw, h / bh); w = bw * k; h = bh * k }
    const [px = '50%', py = '50%'] = lage.split(' '), l = px.endsWith('%') ? (r.width - w) * parseFloat(px) / 100 : parseFloat(px), u = py.endsWith('%') ? (r.height - h) * parseFloat(py) / 100 : parseFloat(py); x.drawImage(b, r.left + l, r.top + u, w, h)
  }
  function element(e, erstes) {
    if (!erstes && e.matches(ohne)) return
    const s = getComputedStyle(e); if (s.display === 'none' || (+s.opacity === 0 && !erstes)) return
    const r = e.getBoundingClientRect(), zeigt = s.visibility !== 'hidden'
    if (e instanceof SVGSVGElement) { if (zeigt && r.width) { x.save(); x.globalAlpha *= +s.opacity; const w = parseFloat(s.filter.match(/^blur\((.*?)\)/)?.[1]); if (w) { x.translate(-1e4, 0); x.shadowBlur = w * 2 * dpr; x.shadowOffsetX = 1e4 * dpr } svg(e); x.restore() } return }
    x.save(); if (!erstes) x.globalAlpha *= +s.opacity
    const f = form(s, r); if (f) x.clip(f)
    const k = rund(s, r), kasten = new Path2D(); kasten.roundRect(r.left, r.top, r.width, r.height, k)
    if (zeigt && r.width && r.height && s.display !== 'contents') {
      if (s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.backgroundColor !== 'transparent') { x.fillStyle = s.backgroundColor; x.fill(kasten) }
      if (s.backgroundImage !== 'none') { const u = adresse(s.backgroundImage), b = u && lager.get(u); x.save(); x.clip(kasten); if (b?.naturalWidth) einpassen(b, b.naturalWidth, b.naturalHeight, r, /contain|cover/.exec(s.backgroundSize)?.[0] || 'cover', s.backgroundPosition); else if (s.backgroundImage.startsWith('linear-gradient')) { x.fillStyle = verlauf(s.backgroundImage, r); x.fill(kasten) } x.restore() }
      const [ob, re, un, li] = ['Top', 'Right', 'Bottom', 'Left'].map(q => s[`border${q}Style`] === 'none' ? 0 : parseFloat(s[`border${q}Width`]))
      if (ob && ob === re && ob === un && ob === li) { x.lineWidth = ob; x.strokeStyle = s.borderTopColor; x.beginPath(); x.roundRect(r.left + ob / 2, r.top + ob / 2, r.width - ob, r.height - ob, k.map(q => Math.max(0, q - ob / 2))); x.stroke() }
      else { if (ob) { x.fillStyle = s.borderTopColor; x.fillRect(r.left, r.top, r.width, ob) } if (un) { x.fillStyle = s.borderBottomColor; x.fillRect(r.left, r.bottom - un, r.width, un) } if (li) { x.fillStyle = s.borderLeftColor; x.fillRect(r.left, r.top, li, r.height) } if (re) { x.fillStyle = s.borderRightColor; x.fillRect(r.right - re, r.top, re, r.height) } }
      const quelle = e instanceof HTMLImageElement ? [e, e.naturalWidth, e.naturalHeight] : e instanceof HTMLCanvasElement && e !== leinwand ? [e, e.width, e.height] : e instanceof HTMLVideoElement ? [e, e.videoWidth, e.videoHeight] : null
      if (quelle?.[1]) { x.save(); x.clip(kasten); einpassen(...quelle, r, quelle[0] instanceof HTMLCanvasElement ? 'fill' : s.objectFit, s.objectPosition); x.restore() }
      if (e instanceof HTMLInputElement && (e.value || e.placeholder) && /text|search|email/.test(e.type)) { schrift(s); if (!e.value) x.fillStyle = getComputedStyle(e, '::placeholder').color; x.fillText(e.value || e.placeholder, r.left + li + parseFloat(s.paddingLeft), r.top + r.height / 2 + (x.measureText('Hg').fontBoundingBoxAscent - x.measureText('Hg').fontBoundingBoxDescent) / 2) }
    }
    if (/hidden|clip|auto|scroll/.test(s.overflowX + s.overflowY) && !erstes) x.clip(kasten)
    const kinder = [...e.childNodes].map((n, i) => { const q = n.nodeType === 1 && getComputedStyle(n), gesetzt = q && q.position !== 'static'; return { n, i, z: gesetzt ? (q.zIndex === 'auto' ? .5 : +q.zIndex || .5) : 0 } }).sort((a, b) => a.z - b.z || a.i - b.i)
    for (const { n } of kinder) n.nodeType === 3 ? zeigt && text(n, e, s) : n.nodeType === 1 && element(n)
    x.restore()
  }
  function schrift(s) { x.font = `${s.fontStyle} ${s.fontWeight} ${schnitt(s.fontStretch)} ${s.fontSize} ${s.fontFamily}`; x.fillStyle = s.color; x.textBaseline = 'alphabetic'; x.fontKerning = s.fontKerning; if ('letterSpacing' in x) x.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing }
  function zeilenlage(n, s, g, wandle) {
    const oben = grundlinie(`${s.fontStyle} ${s.fontWeight} ${schnitt(s.fontStretch)} ${s.fontSize} ${s.fontFamily}`), linie = r => Math.round((r.top + oben) * devicePixelRatio) / devicePixelRatio
    if (!rundet() || s.textAlign === 'justify') return r => ({ left: r.left, width: r.width, linie: linie(r) })
    // Genau ist in Safari bloss die Zeile als Ganzes, darum misst die Leinwand, wie weit das Wort in der Zeile steht
    g.selectNodeContents(n); const zeilen = [...g.getClientRects()].filter(k => k.width).map(r => ({ r, ab: -1, vor: '' })), breit = t => x.measureText(wandle(t.replace(/\u00ad/g, '').replace(/\s+/g, ' '))).width
    return (r, a, b) => {
      const Z = zeilen.find(z => Math.abs(z.r.top - r.top) < 1 && r.left > z.r.left - 1 && r.right < z.r.right + 1); if (!Z) return { left: r.left, width: r.width, linie: linie(r) }
      const l = r.left - Z.r.left; if (Z.ab < 0) { Z.ab = a; Z.vor = l > 1 ? ' ' : '' } // Abstand vor dem ersten Wort
      const links = breit(Z.vor + n.data.slice(Z.ab, a)), breite = breit(n.data.slice(a, b)), passt = Math.abs(links - l) < 1.1 && Math.abs(links + breite - l - r.width) < 1.1
      return { left: Z.r.left + (passt ? links : l), width: passt ? breite : r.width, linie: linie(Z.r) }
    }
  }
  function text(n, e, s) {
    if (!n.data.trim()) return; schrift(s)
    const m = x.measureText('Hg'), hoch = m.fontBoundingBoxAscent, tief = m.fontBoundingBoxDescent, g = document.createRange(), gross = s.textTransform, eigen = 'letterSpacing' in x, unter = s.textDecorationLine.includes('underline'), wandle = t => gross === 'uppercase' ? t.toUpperCase() : gross === 'lowercase' ? t.toLowerCase() : t
    const lage = genau && zeilenlage(n, s, g, wandle)
    // Wort für Wort, an der Stelle, an der der Browser es gesetzt hat. Bricht ein Wort um, zeilenweise.
    for (const w of n.data.matchAll(/[^\s\u00ad]+/g)) {
      const stueck = (a, b) => {
        g.setStart(n, a); g.setEnd(n, b); const q = [...g.getClientRects()].filter(k => k.width); if (!q.length) return
        if (q.length > 1 && b - a > 1) { const h = a + ((b - a) >> 1); stueck(a, h); stueck(h, b); return }
        const r = lage ? lage(q[0], a, b) : q[0], t = wandle(n.data.slice(a, b))
        const y = lage ? r.linie : r.top + (r.height - hoch - tief) / 2 + hoch, breite = x.measureText(t).width || r.width, k = r.width / breite; x.save(); x.translate(r.left, y); if (Math.abs(k - 1) > .001 && Math.abs(k - 1) < .12) x.scale(k, 1); x.fillText(t, 0, 0); x.restore()
        if (unter) { const d = Math.max(1, parseFloat(s.textDecorationThickness) || parseFloat(s.fontSize) / 16), ab = parseFloat(s.textUnderlineOffset) || parseFloat(s.fontSize) * .1; const luecke = /^\s+(?=\S)/.exec(n.data.slice(b)); let bis = r.right; if (luecke) { g.setStart(n, b); g.setEnd(n, b + luecke[0].length); const z = [...g.getClientRects()].find(k => k.width && Math.abs(k.top - r.top) < 2); if (z) bis = z.right } x.fillRect(r.left, y + ab, bis - r.left, d) }
      }
      if (eigen || s.letterSpacing === 'normal' || parseFloat(s.letterSpacing) === 0) stueck(w.index, w.index + w[0].length); else for (let i = 0; i < w[0].length; i++) stueck(w.index + i, w.index + i + 1)
    }
  }
  function giesse(p, q, t, regel) {
    const g = document.getElementById(t.match(/#([^")]+)/)?.[1] || ''); if (!/Gradient$/.test(g?.localName)) return
    const b = g.gradientUnits.baseVal === 1 ? null : p.getBBox(), k = b ? new DOMMatrix([b.width, 0, 0, b.height, b.x, b.y]) : new DOMMatrix(), l = g.gradientTransform.baseVal; for (let i = 0; i < l.numberOfItems; i++) { const m = l.getItem(i).matrix; k.multiplySelf(new DOMMatrix([m.a, m.b, m.c, m.d, m.e, m.f])) }
    const a = n => { const w = g[n].baseVal; return b && w.unitType === 2 ? w.valueInSpecifiedUnits / 100 : w.value }, v = g.localName === 'linearGradient' ? x.createLinearGradient(a('x1'), a('y1'), a('x2'), a('y2')) : x.createRadialGradient(a('fx'), a('fy'), 0, a('cx'), a('cy'), a('r'))
    for (const s of g.querySelectorAll('stop')) { const f = getComputedStyle(s); v.addColorStop(s.offset.baseVal, f.stopColor.replace(/^rgb\((.*)\)$/, `rgba($1, ${f.stopOpacity})`)) }
    const form = new Path2D(); form.addPath(q, k.inverse()); x.transform(k.a, k.b, k.c, k.d, k.e, k.f); x.fillStyle = v; x.fill(form, regel)
  }
  function svg(v) {
    for (const p of v.querySelectorAll('path,rect,circle,ellipse,line,polygon,polyline')) {
      if (p.closest('defs,clipPath,mask,symbol')) continue; const s = getComputedStyle(p), m = p.getScreenCTM(); if (!m || s.display === 'none' || s.visibility === 'hidden') continue
      const a = n => p[n]?.baseVal?.value ?? 0, q = p.localName === 'path' ? new Path2D(p.getAttribute('d')) : new Path2D()
      if (p.localName === 'rect') q.roundRect(a('x'), a('y'), a('width'), a('height'), a('rx') || 0); else if (p.localName === 'circle') q.arc(a('cx'), a('cy'), a('r'), 0, 7); else if (p.localName === 'ellipse') q.ellipse(a('cx'), a('cy'), a('rx'), a('ry'), 0, 0, 7); else if (p.localName === 'line') { q.moveTo(a('x1'), a('y1')); q.lineTo(a('x2'), a('y2')) } else if (p.points) { [...p.points].forEach((k, i) => q[i ? 'lineTo' : 'moveTo'](k.x, k.y)); if (p.localName === 'polygon') q.closePath() }
      x.save(); x.transform(m.a, m.b, m.c, m.d, m.e, m.f); x.globalAlpha *= +s.opacity; if (x.shadowBlur) x.shadowColor = s.fill
      if (s.fill.startsWith('url')) { x.save(); x.globalAlpha *= +s.fillOpacity; giesse(p, q, s.fill, s.fillRule); x.restore() }
      if (s.fill !== 'none' && !s.fill.startsWith('url')) { x.save(); x.globalAlpha *= +s.fillOpacity; x.fillStyle = s.fill; x.fill(q, s.fillRule); x.restore() }
      if (s.stroke !== 'none' && !s.stroke.startsWith('url')) { x.globalAlpha *= +s.strokeOpacity; x.strokeStyle = s.stroke; x.lineWidth = parseFloat(s.strokeWidth); x.lineCap = s.strokeLinecap; x.lineJoin = s.strokeLinejoin; if (s.strokeDasharray !== 'none') x.setLineDash(s.strokeDasharray.split(/[ ,]+/).map(parseFloat)); x.stroke(q) }
      x.restore()
    }
  }
}
