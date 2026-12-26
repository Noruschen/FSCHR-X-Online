// Regie des Teichs: Wasser rechnen, Forelle zeichnen, alles zusammensetzen.
import { programm, uebersetze, ziel, ladeBild, bildTextur, stilFarbe } from './gl.js'
import { FORM } from './form.js'
import { baueNetz } from './netz.js'
import { Ringe, windwellen, PLAETZE } from './wellen.js'
import { tafelTextur, trennTafelBald } from './trennung.js'
import { Nass } from './schrift.js'
import { Forelle } from './fisch.js'
import * as SH from './shader.js'
const seite = new URL('../../bilder/teich/forelle-seite.webp', import.meta.url).href
const oben = new URL('../../bilder/teich/forelle-oben.webp', import.meta.url).href
const flossen = new URL('../../bilder/teich/forelle-flossen.webp', import.meta.url).href
const grund = new URL('../../bilder/teich/grund.webp', import.meta.url).href
const himmel = new URL('../../bilder/teich/himmel.webp', import.meta.url).href

const CN = Math.cos(SH.NEIG), SN = Math.sin(SH.NEIG)
const zufallAus = k => () => { k = k + 0x6D2B79F5 | 0; let t = Math.imul(k ^ k >>> 15, 1 | k); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }

export async function starteTeich(canvas, { wurzel, saat = 7, ruhig = false, platz, rand = .2, onBereit, zusatz } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false })
  if (!gl || !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('WebGL2 mit Gleitkommazielen fehlt')
  gl.getExtension('OES_texture_float_linear')
  // Das Gerät begrenzt die Pixelmasse. Diese Abfrage gehört ausserhalb der Bildschleife.
  const grenze = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), ...gl.getParameter(gl.MAX_VIEWPORT_DIMS))
  const zufall = zufallAus(saat), P = {}, seitenGrund = stilFarbe('--grund', canvas)
  const LISTE = [['gitter', SH.VS_BILD, SH.FS_GITTER], ['neigung', SH.VS_BILD, SH.FS_NEIGUNG], ['flaeche', SH.VS_BILD, SH.FS_OBERFLAECHE], ['ring', SH.VS_RING, SH.FS_RING], ['kaustik', SH.VS_KAUSTIK, SH.FS_KAUSTIK], ['fisch', SH.VS_FISCH, SH.FS_FISCH], ['wasser', SH.VS_BILD, SH.FS_WASSER]]
  const [bilder] = await Promise.all([Promise.all([seite, oben, flossen, grund, himmel].map(ladeBild)), uebersetze(gl, LISTE.map(([, v, f]) => [v, f])), trennTafelBald()]), T = {}
  for (const [n, v, f] of LISTE) P[n] = programm(gl, v, f, n)
  ;['seite', 'oben', 'flossen', 'grund', 'himmel'].forEach((n, i) => { T[n] = bildTextur(gl, bilder[i], n === 'himmel' ? { rand: gl.MIRRORED_REPEAT } : {}) })
  T.lut = tafelTextur(gl)
  const N = baueNetz(), netz = gl.createVertexArray(), leer = gl.createVertexArray()
  gl.bindVertexArray(netz); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, N.daten, gl.STATIC_DRAW)
  ;[[0, 3, 0], [1, 3, 12], [2, 2, 24], [3, 2, 32]].forEach(([o, n, a]) => { gl.enableVertexAttribArray(o); gl.vertexAttribPointer(o, n, gl.FLOAT, false, 40, a) })
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, N.index, gl.STATIC_DRAW); gl.bindVertexArray(leer)

  const Z = {}; let W = 0, H = 0, dpr = 1, DX = 4, ringe, wind, fisch, zeit = 0, massstab = 15, nass = wurzel ? new Nass(wurzel) : null, tastenPlatz = [0, 0, 0, 0], guete = 1, nassNeu = true, laeuft = false, vorher = 0, rest = 0, stempel = [], an = 0, tot = false
  T.schrift = gl.createTexture(); T.profil = gl.createTexture()
  const klein = () => W < 760

  function masse() {
    const r = canvas.getBoundingClientRect(), w = Math.max(200, Math.round(r.width)), h = Math.max(200, Math.round(r.height))
    const d = Math.min(Math.min(window.devicePixelRatio || 1, 2) * guete, grenze / w, grenze / h, Math.sqrt(12582912 / (w * h)))
    if (w === W && h === H && d === dpr) return
    const neu = w !== W || h !== H; W = w; H = h; dpr = d; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
    if (neu) {
      for (const k of Object.keys(Z)) if (k !== 'fisch') { Z[k].frei(); delete Z[k] }
      DX = klein() ? 4 : 5; const gb = Math.ceil(W / DX), gh = Math.ceil(H / DX), q = klein() ? 1 : .8
      Z.a = ziel(gl, gb, gh, 'halb', { filter: gl.NEAREST }); Z.b = ziel(gl, gb, gh, 'halb', { filter: gl.NEAREST }); Z.n = ziel(gl, gb, gh, 'halb')
      Z.o = ziel(gl, Math.round(W * q), Math.round(H * q), 'halb'); Z.k = ziel(gl, Math.round(W * .7), Math.round(H * .7), 'halb', { mips: true })
      let L = Math.round(Math.min(660, Math.max(330, W * .415), H * .84)); const pl = platz?.(W, H, L) || (klein() ? { feld: [.30, .50, .72, .74], ziel: [.50, .60], von: [.80, .66, 3.42] } : { feld: [.52, .27, .81, .62], ziel: [.665, .50], von: [.90, .60, 3.36] }); L = pl.laenge || L; massstab = Math.max(12, L / 40); ringe = new Ringe(massstab, Math.min(1000, Math.hypot(W, H) * .8), { dauer: klein() ? 2.8 : 3.6 }); wind = windwellen(massstab, zufallAus(3))
      gl.bindTexture(gl.TEXTURE_2D, T.profil); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, ringe.nr, PLAETZE, 0, gl.RG, gl.FLOAT, null); for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v)
      // Platz für die Forelle: freies Rechteck (Bildschirmpunkte), Ruheort und Herkunft, vom Rahmen vorgegeben oder geschätzt
      const oy = -.16 * L * SN / CN, aufY = v => H * v / CN + oy, feld = [W * pl.feld[0], aufY(pl.feld[1]), W * pl.feld[2], aufY(pl.feld[3])]
      // Textflächen in Wasserkoordinaten: die Forelle flieht daran vorbei
      feld.text = pl.text?.map(([a, b, c, e]) => [W * a, aufY(b), W * c, aufY(e)]); feld.flucht = pl.flucht && [W * pl.flucht[0], aufY(pl.flucht[1]), W * pl.flucht[2], aufY(pl.flucht[3])]; feld.spiel = pl.spiel ?? .12; feld.schub = pl.schub ?? 1
      feld.meide = (x, y) => klein() ? 0 : Math.max(0, 1 - x / (W * .60)) * 2.2
      if (!fisch) { fisch = new Forelle({ laenge: L, feld, zufall }); fisch.setze(W * pl.von[0], aufY(pl.von[1]), pl.von[2]); fisch.komm(W * pl.ziel[0], aufY(pl.ziel[1])) } else { fisch.L = L; fisch.feld = feld; fisch.setze(W * pl.ziel[0], aufY(pl.ziel[1]), fisch.w) }
      const K = Math.min(1536, Math.round(L * 1.36 * dpr)); if (!Z.fisch || Z.fisch.b !== K) { Z.fisch?.frei(); Z.fisch = ziel(gl, K, K, 'acht', { mips: true, proben: 4 }) }
    }
    nassNeu = true
  }
  const voll = (z, p) => { gl.bindFramebuffer(gl.FRAMEBUFFER, z ? z.f : null); gl.viewport(0, 0, z ? z.b : canvas.width, z ? z.h : canvas.height); gl.useProgram(p.p) }
  const tex = (p, n, t, i, art = gl.TEXTURE_2D) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(art, t); gl.uniform1i(p.u(n), i) }

  function rechne(dt) {
    zeit += dt; const n = ringe.schritt(dt)
    fisch.schritt(dt)
    // Kielwasser: Rücken und Schwanz drücken aufs Wasser, je näher an der Oberfläche, desto mehr
    const na = Math.max(0, .24 - fisch.tiefe) * 5, v = Math.min(3, fisch.U); if (na > 0 && !ruhig) { const B = fisch.B, e = 26 * 2; stempel.push([B[4], B[5] - 6, fisch.L * .035, .10 * v * na], [B[e], B[e + 1], fisch.L * .03, .16 * v * na * Math.sin(fisch.psi - 6)]) }
    rest = Math.min(rest + dt, .05); const h = 1 / 120; let ein = stempel.splice(0, 12); gl.disable(gl.BLEND)
    while (rest >= h) {
      rest -= h; voll(Z.b, P.gitter); tex(P.gitter, 'uZ', Z.a.t, 0); gl.uniform1f(P.gitter.u('uC'), Math.min(.45, (massstab * 17 * h / DX) ** 2)); gl.uniform1f(P.gitter.u('uDx'), DX); gl.uniform1i(P.gitter.u('uN'), ein.length)
      if (ein.length) gl.uniform4fv(P.gitter.u('uS'), new Float32Array(ein.flat())); gl.drawArrays(gl.TRIANGLES, 0, 3); [Z.a, Z.b] = [Z.b, Z.a]; ein = []
    }
    return n
  }
  function male() {
    gl.bindVertexArray(leer); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE)
    if (nass && nassNeu) {
      nassNeu = false
      const c = nass.zeichne(W, H, dpr)
      const ta = wurzel.querySelector('.teich__halt')?.getBoundingClientRect(), wr = canvas.getBoundingClientRect()
      tastenPlatz = ta?.width ? [ta.left - wr.left + ta.width / 2, ta.top - wr.top + ta.height / 2, Math.max(0, ta.width / 2 - 10), Math.max(0, ta.height / 2 - 6)] : [0, 0, 0, 0]
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, T.schrift)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
      // Erst nach einem erfolgreichen Upload ersetzt die Spiegelung den HTML-Titel.
      // Bei Speichermangel auch eine frühere, anders grosse Textur zurücksetzen.
      const bereit = gl.getError() === gl.NO_ERROR && !gl.isContextLost()
      wurzel.classList.toggle('schrift-im-wasser', bereit)
      if (!bereit) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
      for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v)
      if (zusatz) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const a = gl.getExtension('EXT_texture_filter_anisotropic'); if (a) gl.texParameterf(gl.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, 8) }
    } else if (!nass && nassNeu) { nassNeu = false; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.schrift); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR) }
    let p = P.neigung; voll(Z.n, p); tex(p, 'uZ', Z.a.t, 0); gl.uniform1f(p.u('uDx'), DX); gl.drawArrays(gl.TRIANGLES, 0, 3)
    p = P.flaeche; voll(Z.o, p); tex(p, 'uN', Z.n.t, 0); gl.uniform2f(p.u('uG'), W, H); gl.uniform2f(p.u('uInv'), 1 / Z.o.b, 1 / Z.o.h); gl.uniform1f(p.u('uT'), zeit); gl.uniform1f(p.u('uWind'), .9); gl.uniform4fv(p.u('uW'), wind); gl.drawArrays(gl.TRIANGLES, 0, 3)
    const nr = ringe.liste.length
    if (nr) {
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T.profil); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ringe.nr, nr, gl.RG, gl.FLOAT, ringe.bild, 0)
      p = P.ring; gl.useProgram(p.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); tex(p, 'uP', T.profil, 1); gl.uniform2f(p.u('uG'), W, H); gl.uniform1f(p.u('uR'), ringe.R)
      const D = new Float32Array(PLAETZE * 4); ringe.liste.forEach((d, i) => D.set([d.x, d.y, Math.min(ringe.R, 40 + massstab * 95 * Math.max(0, d.t)), 0], i * 4)); gl.uniform4fv(p.u('uD'), D); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nr); gl.disable(gl.BLEND)
    }
    p = P.kaustik; voll(Z.k, p); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); tex(p, 'uO', Z.o.t, 0)
    const mx = klein() ? 120 : 280, my = Math.round(mx * (H + 160) / (W + 160)); gl.uniform2i(p.u('uM'), mx, my); gl.uniform2f(p.u('uG'), W, H); gl.uniform1f(p.u('uTiefe'), 1750 * massstab / 15); gl.uniform1f(p.u('uRand'), 80); gl.uniform1f(p.u('uPixel'), W / Z.k.b * H / Z.k.h); gl.drawArrays(gl.TRIANGLES, 0, mx * my * 6); gl.disable(gl.BLEND)
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, Z.k.t); gl.generateMipmap(gl.TEXTURE_2D)
    // Forelle
    const L = fisch.L, halb = L * .68, i0 = 12, mitte = [fisch.B[i0 * 2], fisch.B[i0 * 2 + 1]], F = Z.fisch
    gl.bindFramebuffer(gl.FRAMEBUFFER, F.fm); gl.viewport(0, 0, F.b, F.h); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    p = P.fisch; gl.useProgram(p.p); gl.bindVertexArray(netz); tex(p, 'uSeite', T.seite, 0); tex(p, 'uOben', T.oben, 1); tex(p, 'uFl', T.flossen, 2); tex(p, 'uK', Z.k.t, 3)
    gl.uniform4fv(p.u('uJ'), fisch.J); gl.uniform4fv(p.u('uJ2'), fisch.J2); gl.uniform1f(p.u('uL'), L); gl.uniform1f(p.u('uHalb'), halb); gl.uniform2fv(p.u('uMitte'), mitte); gl.uniform4fv(p.u('uBrust'), fisch.brust); gl.uniform2f(p.u('uWeich'), fisch.weich, 0); gl.uniform1f(p.u('uZeit'), zeit)
    gl.uniform4fv(p.u('uUS'), FORM.uvS); gl.uniform4fv(p.u('uUO'), FORM.uvO); gl.uniform2f(p.u('uG'), W, H); gl.uniform3f(p.u('uTrueb'), .006, .058, .068); gl.uniform1f(p.u('uDunst'), .10 + .9 * Math.max(0, fisch.tiefe - .06)); gl.uniform1f(p.u('uKraft'), .95)
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.CULL_FACE); gl.cullFace(seiteAus); gl.drawElements(gl.TRIANGLES, N.koerper, gl.UNSIGNED_SHORT, 0)
    gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.drawElements(gl.TRIANGLES, N.gesamt - N.koerper, gl.UNSIGNED_SHORT, N.koerper * 2); gl.depthMask(true); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(leer)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, F.fm); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, F.f); gl.blitFramebuffer(0, 0, F.b, F.h, 0, 0, F.b, F.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, F.t); gl.generateMipmap(gl.TEXTURE_2D)
    // Zusammensetzen. Ein Zusatz (Werkstatt) darf die Zwischenbilder selbst verteilen
    const ga = bilder[3].width / bilder[3].height, a = W / H, pv = a > ga ? [1, ga / a] : [a / ga, 1], platte = [(1 - pv[0]) * .82, (1 - pv[1]) * .9]
    if (zusatz) zusatz({ gl, T, Z, N, P, netz, leer, W, H, dpr, breite: canvas.width, hoehe: canvas.height, massstab, mitte, halb, fisch, pv, platte, zeit, voll, tex, setze }); else setze(null)
    function setze(z) {
    const d = z ? z.b / W : dpr; p = P.wasser; voll(z, p); tex(p, 'uO', Z.o.t, 0); tex(p, 'uB', T.grund, 1); tex(p, 'uF', F.t, 2); tex(p, 'uK', Z.k.t, 3); tex(p, 'uH', T.himmel, 4); tex(p, 'uS', T.schrift, 5); tex(p, 'uLut', T.lut, 6, gl.TEXTURE_3D)
    gl.uniform2f(p.u('uG'), W, H); gl.uniform2fv(p.u('uMitte'), mitte); gl.uniform2f(p.u('uPlatteV'), ...pv); gl.uniform2f(p.u('uPlatte'), ...platte); gl.uniform1f(p.u('uHalb'), halb); gl.uniform1f(p.u('uDpr'), d); gl.uniform1f(p.u('uHoehe'), z ? z.h : canvas.height); gl.uniform1f(p.u('uT'), zeit); gl.uniform1f(p.u('uHell'), 1.12)
    gl.uniform1f(p.u('uFT'), 40 + fisch.tiefe * L); gl.uniform1f(p.u('uSchrift'), 70 * massstab / 15); gl.uniform1f(p.u('uPk'), fisch.punkte); const k = fisch.punkte; gl.uniform1f(p.u('uZelle'), 2 + (klein() ? 6.5 : 9.5) * k * k * (3 - 2 * k)); gl.uniform1f(p.u('uDreh'), fisch.w); gl.uniform1f(p.u('uRand'), (typeof rand === 'function' ? rand() : rand) * H); gl.uniform1f(p.u('uAuf'), klein() ? 9 : 13); gl.uniform4fv(p.u('uTaste'), z ? [0, 0, 0, 0] : tastenPlatz); gl.uniform3fv(p.u('uGrund'), seitenGrund); gl.uniform3f(p.u('uTrueb'), .006, .058, .068)
    const vx = fisch.versatz[0], vy = fisch.versatz[1] * CN, lag = [.034, .023, .011, 0], V = new Float32Array(8); for (let i = 0; i < 4; i++) { V[i * 2] = -vx * lag[i]; V[i * 2 + 1] = -vy * lag[i] } gl.uniform2fv(p.u('uV'), V)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
  }
  const seiteAus = gl.BACK
  // Taktgeber mit Gütesteuerung: wenn es stockt, sinkt die Auflösung
  let mittel = 16, zaehl = 0
  function bild(jetzt) {
    if (!laeuft || tot) return; an = requestAnimationFrame(bild); const dt = Math.min(.05, (jetzt - vorher) / 1000 || .016); vorher = jetzt
    mittel += (dt * 1000 - mittel) * .04; if (++zaehl > 90 && mittel > 25 && guete > .5) { guete = Math.max(.5, guete - .17); zaehl = 0; mittel = 16 }
    masse(); rechne(dt); male()
  }
  const api = {
    get fisch() { return fisch }, get ringe() { return ringe }, get stand() { return { W, H, dpr, guete, ms: mittel, zeit, ringe: ringe.liste.length } },
    los() { if (laeuft || ruhig || tot) return; laeuft = true; vorher = performance.now(); an = requestAnimationFrame(bild) },
    halt() { laeuft = false; cancelAnimationFrame(an) },
    ruhe(ja) { ruhig = ja; if (ja) { api.halt(); male() } },
    tropfen(x, y, kraft = .5, verzug = 0) { ringe.tropfen(x, y, kraft, verzug) },
    ziehe(x, y, x0, y0, staerke) { const n = Math.min(5, 1 + Math.hypot(x - x0, y - y0) / 14 | 0); for (let i = 1; i <= n && stempel.length < 11; i++) stempel.push([x0 + (x - x0) * i / n, y0 + (y - y0) * i / n, 13, staerke / n]) },
    klick(x, y) { if (fisch.trifft(x, y)) { api.beruehre(x, y); return 'forelle' } ringe.tropfen(x, y, .5); ringe.tropfen(x, y, .22, .16); fisch.neugierig(x, y / CN - fisch.tiefe * fisch.L * SN / CN); return 'wasser' },
    beruehre(x = fisch.B[20], y = fisch.B[21]) { fisch.erschrecke(x, (y - fisch.tiefe * fisch.L * SN) / CN); ringe.tropfen(x, y, .34); if (ruhig) { fisch.knick = null; fisch.punkte = fisch.gerastert ? 0 : 1; fisch.gerastert = !fisch.gerastert; fisch.versatz = [0, 0]; api.standbild() } },
    neu() { nassNeu = true; if (!laeuft) api.standbild() },
    standbild(t = 0) { masse(); if (t) for (let i = 0; i < t * 60; i++) rechne(1 / 60); male() },
    ende() { tot = true; api.halt(); gl.getExtension('WEBGL_lose_context')?.loseContext() },
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); api.halt(); tot = true; canvas.dispatchEvent(new Event('teich-weg')) })
  masse(); rechne(1 / 60); male(); onBereit?.(api)
  return api
}
