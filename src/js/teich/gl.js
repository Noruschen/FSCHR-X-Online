// Kleine Helfer für WebGL2.
const vorab = new WeakMap(), fass = (gl, p) => { const u = new Map(); return { p, u: n => { if (!u.has(n)) u.set(n, gl.getUniformLocation(p, n)); return u.get(n) } } }
// Übersetzt Paare [vs, fs] nebeneinander, ohne die Seite anzuhalten. Danach holt programm() sie fertig ab.
// Wer den Stand sofort abfragt, wartet: Ein grosser Shader hält Firefox beim ersten Besuch über 300 ms an.
export async function uebersetze(gl, paare) {
  const X = gl.getExtension('KHR_parallel_shader_compile'), m = vorab.get(gl) || new Map(); vorab.set(gl, m)
  // Firefox kann nicht nebeneinander übersetzen, dort geht es einzeln, mit Pausen dazwischen
  if (!X && paare.length > 1) { for (const p of paare) await uebersetze(gl, [p]); return }
  const l = paare.map(([vs, fs]) => {
    const p = gl.createProgram()
    for (const [art, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(art); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s) }
    gl.linkProgram(p); m.set(vs + fs, p); return p
  })
  // Ohne die Erweiterung sagt eine Marke im Befehlsstrom, dass alles davor erledigt ist
  const marke = X ? null : gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush()
  const fertig = X ? () => l.every(p => gl.getProgramParameter(p, X.COMPLETION_STATUS_KHR)) : () => gl.getSyncParameter(marke, gl.SYNC_STATUS) === gl.SIGNALED
  for (let i = 0; i < 300 && !gl.isContextLost(); i++) { await new Promise(r => setTimeout(r, 10)); if (fertig()) break }
}

export function programm(gl, vs, fs, name = '') {
  const da = vorab.get(gl)?.get(vs + fs)
  if (da) { vorab.get(gl).delete(vs + fs); if (gl.getProgramParameter(da, gl.LINK_STATUS)) return fass(gl, da) }
  const baue = (art, text) => {
    const s = gl.createShader(art)
    gl.shaderSource(s, text); gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(`${name}: ${gl.getShaderInfoLog(s)}`)
    return s
  }
  const p = gl.createProgram()
  gl.attachShader(p, baue(gl.VERTEX_SHADER, vs)); gl.attachShader(p, baue(gl.FRAGMENT_SHADER, fs))
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`${name}: ${gl.getProgramInfoLog(p)}`)
  return fass(gl, p)
}

// Ein Dreieck über das ganze Bild. Ohne Eckdaten am Platz 0 warnt Firefox und rechnet um
export const VOLL = '#version 300 es\nlayout(location=0) in vec2 ecke;void main(){gl_Position=vec4(ecke*2.-1.,0.,1.);}'
export function dreieck(gl) { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 2, 0, 0, 2]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return v }

// Zeichenziel mit Textur. art: 'halb' (RGBA16F), 'halb2' (RG16F), 'acht' (RGBA8)
export function ziel(gl, b, h, art = 'acht', { filter = gl.LINEAR, mips = false, tiefe = false, proben = 0 } = {}) {
  const F = { halb: [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT], halb2: [gl.RG16F, gl.RG, gl.HALF_FLOAT], acht: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE] }[art]
  const z = { b, h, frei }
  z.t = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, z.t)
  gl.texImage2D(gl.TEXTURE_2D, 0, F[0], b, h, 0, F[1], F[2], null)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : filter)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  z.f = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, z.f)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, z.t, 0)
  // Die Grafikkarte selbst zu fragen hält Firefox an. Mit einer der beiden Erweiterungen ist das Ziel laut Norm brauchbar
  z.ok = art === 'acht' || !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
  if (proben) {
    z.fm = gl.createFramebuffer(); z.rb = gl.createRenderbuffer(); z.rt = gl.createRenderbuffer()
    const n = Math.min(proben, gl.getParameter(gl.MAX_SAMPLES))
    gl.bindFramebuffer(gl.FRAMEBUFFER, z.fm)
    gl.bindRenderbuffer(gl.RENDERBUFFER, z.rb); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, F[0], b, h)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, z.rb)
    gl.bindRenderbuffer(gl.RENDERBUFFER, z.rt); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT16, b, h)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z.rt)
  }
  function frei() {
    gl.deleteTexture(z.t); gl.deleteFramebuffer(z.f)
    if (z.fm) { gl.deleteFramebuffer(z.fm); gl.deleteRenderbuffer(z.rb); gl.deleteRenderbuffer(z.rt) }
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  return z
}

export async function ladeBild(url) {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`Bild fehlt: ${url}`)
  return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
}

export function bildTextur(gl, bild, { rand = gl.CLAMP_TO_EDGE } = {}) {
  const t = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, t)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, bild)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, rand); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, rand)
  const a = gl.getExtension('EXT_texture_filter_anisotropic')
  if (a) gl.texParameterf(gl.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, 4)
  return t
}
// Eine Farbe aus den Stilen als drei Zahlen von 0 bis 1, zum Beispiel stilFarbe('--grund')
export const stilFarbe = (name, el = document.documentElement) => { const h = getComputedStyle(el).getPropertyValue(name).trim().slice(1), n = parseInt(h.length < 4 ? [...h].map(c => c + c).join('') : h, 16); return [n >> 16, n >> 8 & 255, n & 255].map(v => v / 255) }
