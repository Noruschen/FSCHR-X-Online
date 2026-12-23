// Farbtrennung nach CMYK: sucht die Flächendeckungen, die mit den gemessenen Volltönen (FOGRA51) wieder die Farbe ergeben.
export const INK = [[1, 1, 1], [0, .366, .7847], [.7939, .0034, .2163], [.0423, .0356, .2393], [1, .8526, 0], [0, .3091, .0639], [.7999, .0171, .0223], [.04, .0457, .0432], [.0241, .0241, .0219], [.0098, .0179, .0221], [.0326, .0145, .0123], [.0221, .013, .0137], [.0207, .024, .0127], [.0094, .0208, .0125], [.0275, .0183, .0105], [.0198, .0171, .0106]]
const lin = x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4
const klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const druck = (c, m, y, k) => { const o = [0, 0, 0]; for (let i = 0; i < 16; i++) { const g = (i & 1 ? c : 1 - c) * (i & 2 ? m : 1 - m) * (i & 4 ? y : 1 - y) * (i & 8 ? k : 1 - k); if (g) for (let q = 0; q < 3; q++) o[q] += g * INK[i][q] } return o }
export function trenne(r, g, b, gcr = .8) {
  const z = [lin(r), lin(g), lin(b)], kr = 1 - Math.max(r, g, b), k = gcr * kr * kr * 1.15, x = [1 - r, 1 - g, 1 - b].map(v => klemm(v * .9))
  for (let n = 0; n < 14; n++) {
    const f = druck(...x, k).map((v, q) => v - z[q]), J = [0, 1, 2].map(j => { const e = 1e-3, p = x.slice(); p[j] += e; return druck(...p, k).map((v, q) => (v - z[q] - f[q]) / e) })
    // gedämpfte kleinste Quadrate
    const A = [0, 1, 2].map(i => [0, 1, 2].map(j => J[i][0] * J[j][0] + J[i][1] * J[j][1] + J[i][2] * J[j][2] + (i === j ? 2e-3 : 0))), B = [0, 1, 2].map(i => -(J[i][0] * f[0] + J[i][1] * f[1] + J[i][2] * f[2]))
    const det = A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0])
    const lös = c => { const M = A.map((z, i) => z.map((v, j) => j === c ? B[i] : v)); return (M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0])) / det }
    const d = [lös(0), lös(1), lös(2)]; for (let j = 0; j < 3; j++) x[j] = klemm(x[j] + d[j])
  }
  return [...x, k]
}
const N = 17, tafel = new Uint8Array(N * N * N * 4); let scheiben = 0
function scheibe() { const b = scheiben++; for (let g = 0, i = b * N * N * 4; g < N; g++) for (let r = 0; r < N; r++, i += 4) { const c = trenne(r / (N - 1), g / (N - 1), b / (N - 1)); for (let q = 0; q < 4; q++) tafel[i + q] = Math.round(klemm(c[q]) * 255) } }
export function trennTafel() { while (scheiben < N) scheibe(); return tafel }
// Am Stück hält die Rechnung ein Handy eine Viertelsekunde an. In Scheiben kann die Seite dazwischen reagieren
export async function trennTafelBald() { while (scheiben < N) { scheibe(); await new Promise(r => setTimeout(r)) } }
export function tafelTextur(gl) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, t)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, 17, 17, 17, 0, gl.RGBA, gl.UNSIGNED_BYTE, trennTafel())
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, p, gl.LINEAR)
  for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, p, gl.CLAMP_TO_EDGE)
  return t
}
