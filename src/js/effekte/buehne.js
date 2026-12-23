// Gemeinsames Gerüst für alle Effekte: Leinwand, Auflösung, Takt, Sichtbarkeit, Ruhe, Zeiger, verlorener Kontext.
import { ruhe } from '../ruhe.js'
export { ruhe }
export { programm, uebersetze, ziel, ladeBild, bildTextur } from '../teich/gl.js'

export function buehne(el, { leinwand, alpha = true, tiefe = true, kanten = true, dprMax = 2, aufbau, masse, male, wach = () => true } = {}) {
  const c = leinwand || el.appendChild(document.createElement('canvas')), gl = c.getContext('webgl2', { alpha, depth: tiefe, antialias: kanten, premultipliedAlpha: true, powerPreference: 'high-performance' }); if (!gl) return null
  c.setAttribute('aria-hidden', 'true')
  const z = { el, c, gl, W: 0, H: 0, dpr: 1, guete: 1, ms: 16, zeit: 0, laeuft: false, weck, miss, einmal: () => bild(0), ende, ort: e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * z.W / r.width, (e.clientY - r.top) * z.H / r.height] } }
  let sicht = false, vorher = 0, lang = 0, tot = false, an = 0
  function miss() {
    const W = Math.round(el.clientWidth), H = Math.round(el.clientHeight), dpr = Math.min(devicePixelRatio || 1, dprMax) * z.guete; if (!W || !H) return
    if (W === z.W && H === z.H && dpr === z.dpr) return; z.W = W; z.H = H; z.dpr = dpr; c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); masse?.(z); bild(0)
  }
  function bild(dt) { if (tot || !z.W) return; z.zeit += dt; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, c.width, c.height); male(z, dt) }
  function takt(j) {
    if (!z.laeuft) return; const roh = j - vorher; vorher = j; z.ms += (Math.min(roh, 100) - z.ms) * .06
    if (z.ms > 25 && z.guete > .55) { if (++lang > 45) { z.guete = Math.max(.55, z.guete * .82); lang = 0; miss() } } else lang = 0
    bild(Math.min(.05, roh / 1000)); if (!sicht || document.hidden || ruhe.matches || !wach(z)) { z.laeuft = false; return } an = requestAnimationFrame(takt)
  }
  // weck: Takt anwerfen, wenn sich etwas bewegt. Der Takt schläft ein, sobald wach() falsch meldet.
  function weck() { if (z.laeuft || tot || !sicht || document.hidden || ruhe.matches) return; z.laeuft = true; vorher = performance.now(); an = requestAnimationFrame(takt) }
  const ro = new ResizeObserver(miss), io = new IntersectionObserver(es => { const e = es.at(-1); sicht = e.isIntersecting; weck() }, { rootMargin: '80px' }), auf = () => weck(), ruh = () => { if (ruhe.matches) bild(0); else weck() }
  function ende() { tot = true; z.laeuft = false; cancelAnimationFrame(an); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', auf); ruhe.removeEventListener('change', ruh); gl.getExtension('WEBGL_lose_context')?.loseContext() }
  c.addEventListener('webglcontextlost', e => { e.preventDefault(); z.laeuft = false; tot = true; c.style.visibility = 'hidden'; el.classList.remove('an') })
  c.addEventListener('webglcontextrestored', async () => { tot = false; await aufbau?.(z); z.W = 0; miss(); c.style.visibility = ''; el.classList.add('an'); weck() })
  // Bis zum ersten Bild bleibt die Leinwand verborgen, sonst steht dort eine schwarze Fläche. Lehnt die Grafikkarte ab, bleibt das Standbild darunter
  c.style.visibility = 'hidden'
  return (async () => { try { await aufbau?.(z) } catch (f) { if (!leinwand) c.remove(); throw f } miss(); c.style.visibility = ''; ro.observe(el); io.observe(el); document.addEventListener('visibilitychange', auf); ruhe.addEventListener('change', ruh); el.classList.add('an'); return z })()
}
