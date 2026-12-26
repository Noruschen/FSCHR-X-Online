// Beschlagene Busscheibe. Eigenes WebGL2, ohne Bibliothek.
// Drei Schichten: das Foto dahinter (mit Leben), der Beschlag auf dem Glas, die Tropfen davor.
import * as S from './scheibe-shader.js';
import { programm, uebersetze, ladeBild } from '../../src/js/teich/gl.js';
import { ruhe } from '../../src/js/ruhe.js';
const bildGross = new URL('./bilder/szene.webp', import.meta.url).href
const bildKlein = new URL('./bilder/szene-klein.webp', import.meta.url).href
const bildLicht = new URL('./bilder/licht.webp', import.meta.url).href
const bildFuchs = new URL('./bilder/fuchs.webp', import.meta.url).href
const gaesteMp4 = new URL('./bilder/gaeste.mp4', import.meta.url).href
const gaesteWebm = new URL('./bilder/gaeste.webm', import.meta.url).href
const prostMp4 = new URL('./bilder/prost.mp4', import.meta.url).href
const prostWebm = new URL('./bilder/prost.webm', import.meta.url).href

const PAARE = { klein: [S.VS_VOLL, S.FS_KLEIN], ab: [S.VS_VOLL, S.FS_AB], auf: [S.VS_VOLL, S.FS_AUF], perlen: [S.VS_VOLL, S.FS_PERLEN], spur: [S.VS_SPUR, S.FS_SPUR], wachs: [S.VS_VOLL, S.FS_WACHS], anfang: [S.VS_VOLL, S.FS_ANFANG], tropfen: [S.VS_TROPFEN, S.FS_TROPFEN], farbe: [S.VS_VOLL, S.FS_FARBE], ende: [S.VS_VOLL, S.FS_ENDE] };
const RASTER = 16;            // Zellgrösse der groben Karte auf der CPU, CSS-Pixel
const NACHWUCHS = 52;         // Sekunden, bis eine gewischte Stelle wieder zu ist
const z = (a = 1, b = 0) => b + Math.random() * (a - b);
const klemm = (v, a, b) => Math.min(b, Math.max(a, v));

export function scheibe(canvas, { schnee = 1, onFund = () => {}, onBereit = () => {}, onAusfall = () => {}, onWisch = () => {} } = {}) {
  let gl, pr = {}, tex = {}, fbo = {}, buf = {}, vao = {}, film = {}, da = {};
  let B = 0, H = 0, D = 1, dMax = Math.min(2, devicePixelRatio || 1), nB = 0, nH = 0;
  let raster = new Float32Array(1), rB = 1, rH = 1;
  let laeuft = false, sichtbar = false, frei = false, raf = 0, zuletzt = 0, zeit = 0, tot = false;
  let abb = [1, 1, 0, 0], blick = [0, 0], blickZiel = [0, 0];
  let spuren = [], neu = [], laeufer = [], wasser = 0, wuchs = 0, trocken = 0, regen = 4;
  let kleinAlt = true, filmNeu = false, filmMix = 0, prostLaeuft = false, licht = 0, lichtZiel = 0, fuchs = ruhe.matches ? 1 : 0, fuchsZiel = 1, fuchsWeg = 0, flacker = 0;
  let messung = [], ruheBilder = 0, unten = .4, texte = new Float32Array(20).fill(-9e3), grenzen = new Float32Array(5).fill(.17), zeiger = null, schrift = null, wegWachs = 1, freiSeit = {};
  const funde = new Set();

  // ---------- Aufbau ----------
  // Fertig übersetztes Programm samt allen seinen Werten
  function hole(n) {
    const { p } = programm(gl, ...PAARE[n], n), u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  const flaeche = (n, b, h, art = gl.SRGB8_ALPHA8, wrap = gl.CLAMP_TO_EDGE) => {
    if (tex[n]) gl.deleteTexture(tex[n]); if (fbo[n]) gl.deleteFramebuffer(fbo[n]);
    const t = tex[n] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, art, b, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    const f = fbo[n] = gl.createFramebuffer(); f.b = b; f.h = h; gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  };
  const ziel = n => { const f = n ? fbo[n] : null; gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, f ? f.b : canvas.width, f ? f.h : canvas.height); };
  const nimm = (p, bilder = {}) => { gl.useProgram(p.p); let i = 0; for (const [u, n] of Object.entries(bilder)) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[n]); gl.uniform1i(p.u[u], i++); } return p.u; };
  const voll = () => { gl.bindVertexArray(vao.leer); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const punktTex = (n, art, farbe = [0, 0, 0, 255]) => { const t = tex[n] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, art, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(farbe)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); };
  function bildTex(n, bild, mips) {
    if (tex[n]) gl.deleteTexture(tex[n]);
    const t = tex[n] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, bild);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  }
  function filmTex(n, v) {
    gl.bindTexture(gl.TEXTURE_2D, tex[n]); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  }

  async function aufbau() {
    gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) return false;
    pr = {}; tex = {}; fbo = {}; buf = {}; vao = {};
    await uebersetze(gl, Object.values(PAARE)); for (const n in PAARE) pr[n] = hole(n);
    vao.leer = gl.createVertexArray();
    const inst = (n, p, felder) => { vao[n] = gl.createVertexArray(); buf[n] = gl.createBuffer(); gl.bindVertexArray(vao[n]); gl.bindBuffer(gl.ARRAY_BUFFER, buf[n]); const st = felder.length * 16; felder.forEach((f, i) => { const o = gl.getAttribLocation(p.p, f); gl.enableVertexAttribArray(o); gl.vertexAttribPointer(o, 4, gl.FLOAT, false, st, i * 16); gl.vertexAttribDivisor(o, 1); }); };
    inst('spur', pr.spur, ['aStrecke', 'aArt']); inst('tropfen', pr.tropfen, ['aOrt', 'aForm']);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    // Unschärfe-Kette, fest auf das ganze Foto bezogen
    flaeche('klein', 768, 512); [[384, 256], [192, 128], [96, 64], [48, 32], [24, 16]].forEach(([b, h], i) => flaeche('ab' + i, b, h));
    [[384, 256], [192, 128], [96, 64], [48, 32]].forEach(([b, h], i) => flaeche('auf' + i, b, h)); flaeche('weich', 384, 256);
    flaeche('perlenRoh', 1024, 1024, gl.RGBA8); ziel('perlenRoh'); gl.disable(gl.BLEND); nimm(pr.perlen); voll();
    // Kachel mit Mips, damit die Perlen in der Ferne nicht flimmern
    tex.perlen = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex.perlen); gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 0, 0, 1024, 1024, 0); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const n of ['bild', 'licht', 'fuchs']) punktTex(n, gl.SRGB8_ALPHA8, [18, 28, 52, 255]);
    punktTex('filmA', gl.RGBA); punktTex('filmB', gl.RGBA);
    if (da.bild) { bildTex('bild', da.bild, true); bildTex('licht', da.licht); bildTex('fuchs', da.fuchs); }
    kleinAlt = true; tot = false; B = H = 0; messen();
    return true;
  }

  function messen() {
    if (!gl || tot) return;
    const r = canvas.getBoundingClientRect(), b = Math.round(canvas.clientWidth || r.width), h = Math.round(canvas.clientHeight || r.height); if (!b || !h) return;
    const d = Math.min(D || 1, dMax), pb = Math.round(b * d), ph = Math.round(h * d);
    const gleich = b === B && h === H; if (gleich && canvas.width === pb && canvas.height === ph && tex.fest) return;
    canvas.width = pb; canvas.height = ph;
    // Fotoausschnitt: füllend, Blickpunkt je nach Format
    const foto = 3 / 2, form = b / h; let sx = 1, sy = 1; if (form > foto) sy = foto / form; else sx = form / foto; const rand = form < 1 ? .75 : .975; sx *= rand; sy *= rand;
    const fx = form < 1 ? .815 : form < 1.35 ? .66 : .5, fy = form < 1 ? .62 : .478;
    abb = [sx, sy, klemm(fx - sx / 2, .012, 1 - sx - .012), klemm(fy - sy / 2, .012, 1 - sy - .012)];
    flaeche('fest', pb, ph, gl.RGBA8); flaeche('lauf', pb, ph, gl.RGBA8);
    if (!gleich || !tex.nebel) {
      B = b; H = h; const s = b * h < 2.2e6 ? 1 : .75; nB = Math.ceil(b * s); nH = Math.ceil(h * s); flaeche('nebel', nB, nH, gl.RGBA8);
      rB = Math.ceil(b / RASTER); rH = Math.ceil(h / RASTER); raster = new Float32Array(rB * rH).fill(1); laeufer = []; spuren = []; neu = [];
      beschlagen();
    }
  }
  function beschlagen() {
    ziel('nebel'); gl.disable(gl.BLEND); const u = nimm(pr.anfang); gl.uniform2f(u.uFeld, B, H); voll(); raster.fill(1);
    // alte Laufspuren, schon halb wieder beschlagen
    for (let k = 0, n = Math.round(B / 150) + 2; k < n; k++) { let x = (k + z(.9, .1)) / n * B, y = z(H * .5, -20), r = z(4.2, 1.8); const ende = y + z(H * .75, H * .18), st = z(.62, .34), s = z(), w = z(6); while (y < ende) { const y2 = y + 9, x2 = x + Math.sin(y * .03 + w) * 1.1 + z(.7, -.7); spur(x, y, x2, y2, r, st, .1, s); x = x2; y = y2; } if (y < H) perle(x, y, r * z(1.5, 1), .5); }
  }

  // ---------- Umrechnen ----------
  const zuFoto = (x, y) => [x / B * abb[0] + abb[2], y / H * abb[1] + abb[3]];
  const zuGlas = (u, v) => [(u - abb[2]) / abb[0] * B, (v - abb[3]) / abb[1] * H];
  const beschlagBei = (x, y) => raster[klemm(y / RASTER | 0, 0, rH - 1) * rB + klemm(x / RASTER | 0, 0, rB - 1)];
  function rasterWeg(x0, y0, x1, y1, r, st) {
    let weg = 0; const ax = Math.max(0, (Math.min(x0, x1) - r) / RASTER | 0), bx = Math.min(rB - 1, (Math.max(x0, x1) + r) / RASTER | 0), ay = Math.max(0, (Math.min(y0, y1) - r) / RASTER | 0), by = Math.min(rH - 1, (Math.max(y0, y1) + r) / RASTER | 0);
    const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1;
    for (let j = ay; j <= by; j++) for (let i = ax; i <= bx; i++) {
      const cx = (i + .5) * RASTER, cy = (j + .5) * RASTER, t = klemm(((cx - x0) * dx + (cy - y0) * dy) / l2, 0, 1), d = Math.hypot(cx - x0 - dx * t, cy - y0 - dy * t);
      const a = st * klemm(1.25 - d / (r * .95), 0, 1), k = j * rB + i; weg += raster[k] * a; raster[k] *= 1 - a;
    }
    return weg;
  }

  // ---------- Wischen ----------
  const spur = (x0, y0, x1, y1, r, st, rand, zug) => spuren.push(x0, y0, x1, y1, r, st, rand, zug);
  const perle = (x, y, r, lauf = 0) => neu.push(x, y, r, r * z(1.18, .94), z(), lauf, 1, 0);
  function strich(x0, y0, x1, y1, r, st = 1, zug = .5) {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy); if (l > 900) return;
    const weg = rasterWeg(x0, y0, x1, y1, r, st); spur(x0, y0, x1, y1, r, st, .62, zug);
    onWisch(l);
    if (l < .5) return;
    const nx = -dy / l, ny = dx / l, s = ny >= 0 ? 1 : -1; // Seite, die nach unten zeigt
    const dicht = klemm(weg * .5, 0, 1); wasser += weg * .85;
    for (let i = 0, n = l / 9 * dicht; i < n; i++) if (z() < n - i) { const t = z(), u = (z() < .5 + .42 * Math.abs(ny) ? s : -s) * r * z(1.02, .86), q = z(); perle(x0 + dx * t + nx * u, y0 + dy * t + ny * u, .8 + q * q * q * 2.6); }
    if (!ruhe.matches && wasser > 46 + z(80) && laeufer.length < 34) { wasser *= .1; const t = z(), u = s * r * z(1, .84); tropf(x0 + dx * t + nx * u, y0 + dy * t + ny * u + 1, z() < .34 ? z(12, 7.5) : z(6.6, 3.2), z(2.6, .25)); }
  }
  const tropf = (x, y, rZiel, ruhe = 0, r = 1.4) => laeufer.push({ x, y, r, rZiel, v: 0, ruhe, vz: 0, nx: z(100), rest: z(26, 8), s: z(), alt: 0, tx: x, ty: y });

  function tropfenRechnen(dt) {
    for (let i = laeufer.length - 1; i >= 0; i--) {
      const t = laeufer[i]; t.alt += dt;
      if (t.r < t.rZiel) t.r = Math.min(t.rZiel, t.r + dt * (2.2 + t.rZiel * .55));
      if (t.ruhe > 0) { t.ruhe -= dt; continue; }
      const f = beschlagBei(t.x, t.y + t.r);
      if (z() < dt * (t.r < 4.4 ? 1.1 : .5)) { t.ruhe = z(.9, .08); t.v *= .1; }
      const soll = (26 + (t.r - 2.6) * 46) * (.55 + .45 * Math.sin(t.nx + t.y * .021) ** 2 + z(.3)) * (f > .5 ? .8 : 1.15);
      t.v += (Math.max(12, soll) - t.v) * (1 - Math.exp(-dt * 5)); const dy = Math.min(t.v * dt, 22);
      t.x += Math.sin(t.y * .037 + t.nx) * dy * .085 + (z() - .5) * dy * .16; t.y += dy;
      const rs = t.r * (.66 + .16 * Math.sin(t.y * .043 + t.nx * 3)) + 1.1; rasterWeg(t.tx, t.ty, t.x, t.y, rs + 4, .8); spur(t.tx, t.ty, t.x, t.y, rs, .97, .16, t.s); t.tx = t.x; t.ty = t.y;
      t.rZiel = klemm(t.rZiel + dy * (f * .0125 - .0074), 0, 14); if (t.r > t.rZiel) t.r = Math.max(t.rZiel, t.r - dy * .02);
      if ((t.rest -= dy) < 0) { t.rest = z(34, 7) * (1 + t.v * .004); if (z() < .8) neu.push(t.x + (z() - .5) * t.r * .7, t.y - t.r * 1.7, z(.42, .16) * t.r, z(.5, .2) * t.r, z(), .15, 1, 1); }
      for (let j = laeufer.length - 1; j >= 0; j--) { if (j === i) continue; const u = laeufer[j]; if (Math.abs(u.x - t.x) < (u.r + t.r) * .86 && Math.abs(u.y - t.y) < (u.r + t.r) * 1.05 && u.y >= t.y - 1) { t.rZiel = Math.min(13, Math.cbrt(t.r ** 3 + u.r ** 3)); t.r = Math.max(t.r, t.rZiel * .97); t.v *= 1.25; t.x += (u.x - t.x) * .35; laeufer.splice(j, 1); if (j < i) i--; } }
      if (t.y > H + t.r * 2.4 || t.r < 1.5) { if (t.y < H) perle(t.x, t.y, Math.max(1.2, t.r), .3); laeufer.splice(laeufer.indexOf(t), 1); }
    }
  }

  // ---------- Leben hinter der Scheibe ----------
  // Zonen als Anteil am Foto; gemessen wird, wie viel Beschlag dort noch liegt.
  const ZONEN = { gaeste: [.715, .50, .915, .70, .5], licht: [.302, .12, .372, .30, .42], fuchs: [.205, .655, .275, .735, .42], schild: [.62, .20, .85, .31, .52] };
  function funde_() {
    for (const [n, [x0, y0, x1, y1, schwelle]] of Object.entries(ZONEN)) {
      const [a, b] = zuGlas(x0, y0), [c, d] = zuGlas(x1, y1); let s = 0, k = 0;
      for (let y = Math.max(b, 4) + 4; y < Math.min(d, H); y += RASTER) for (let x = Math.max(a, 4) + 4; x < Math.min(c, B - 2); x += RASTER) { s += beschlagBei(x, y); k++; }
      if (k < 3) continue; const offen = 1 - s / k;
      if (offen > schwelle) { freiSeit[n] = (freiSeit[n] || 0) + .1; if (freiSeit[n] > (n === 'gaeste' ? .7 : .35) && !funde.has(n)) { funde.add(n); entdeckt(n); } }
      else { freiSeit[n] = 0; if (offen < .12) { if (n === 'fuchs' && funde.has(n)) { fuchsZiel = 1; } funde.delete(n); if (n === 'licht') lichtZiel = 0; } }
    }
  }
  function entdeckt(n) {
    if (n === 'gaeste') prost(); if (n === 'licht') { lichtZiel = 1; if (ruhe.matches) licht = 1; } if (n === 'fuchs') fuchsWeg = 7;
    kleinAlt = true; onFund(n);
  }
  function prost() {
    const v = film.b; if (!v || ruhe.matches || prostLaeuft || v.readyState < 2) return; prostLaeuft = true; v.currentTime = 0;
    v.play().then(() => {}).catch(() => { prostLaeuft = false; }); v.onended = () => { prostLaeuft = false; };
  }

  // ---------- Bild ----------
  function kette() {
    gl.disable(gl.BLEND); ziel('klein'); let u = nimm(pr.klein, { uBild: 'bild', uLicht: 'licht', uFuchs: 'fuchs', uFilmA: 'filmA', uFilmB: 'filmB' }); leben(u); voll();
    const schritt = (p, von, nach) => { ziel(nach); const q = nimm(p, { uT: von }), f = fbo[von]; gl.uniform2f(q.uPx, .5 / f.b, .5 / f.h); voll(); };
    schritt(pr.ab, 'klein', 'ab0'); schritt(pr.ab, 'ab0', 'ab1'); schritt(pr.ab, 'ab1', 'ab2'); schritt(pr.ab, 'ab2', 'ab3'); schritt(pr.ab, 'ab3', 'ab4');
    schritt(pr.auf, 'ab1', 'weich');
    schritt(pr.auf, 'ab4', 'auf3'); schritt(pr.auf, 'auf3', 'auf2'); schritt(pr.auf, 'auf2', 'auf1'); schritt(pr.auf, 'auf1', 'auf0');
  }
  const leben = u => { gl.uniform1f(u.uLichtAn, licht); gl.uniform1f(u.uFuchsDa, fuchs); gl.uniform1f(u.uFilmAn, da.film ? 1 : 0); gl.uniform1f(u.uFilmMix, filmMix); gl.uniform1f(u.uFlacker, flacker); };
  const lade = (n, daten) => { gl.bindVertexArray(vao[n]); gl.bindBuffer(gl.ARRAY_BUFFER, buf[n]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(daten), gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, daten.length / 8); };

  function zeichne(dt) {
    // Filmbilder nur hochladen, wenn es neue gibt
    if (da.film) { if (film.a.neu) { filmTex('filmA', film.a); film.a.neu = false; kleinAlt = true; } if ((prostLaeuft || filmMix > 0) && film.b.neu) { filmTex('filmB', film.b); film.b.neu = false; kleinAlt = true; } }
    if (kleinAlt) { kette(); kleinAlt = false; }
    gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD);
    // Beschlag nachwachsen lassen
    if (!ruhe.matches && (wuchs += dt * 255 / NACHWUCHS * wegWachs) >= 1) { const m = Math.min(wuchs, 40); wuchs = 0; ziel('nebel'); const u = nimm(pr.wachs); gl.uniform1f(u.uSaat, zeit % 97); gl.uniform1f(u.uMenge, m); gl.blendFunc(gl.ONE, gl.ONE); gl.colorMask(true, false, false, false); voll(); gl.blendEquation(gl.FUNC_REVERSE_SUBTRACT); gl.colorMask(false, true, false, false); gl.uniform1f(u.uMenge, m * 1.15); voll(); gl.blendEquation(gl.FUNC_ADD); gl.colorMask(true, true, true, true); }
    if (spuren.length) {
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); ziel('nebel'); let u = nimm(pr.spur); gl.uniform2f(u.uFeld, B, H); lade('spur', spuren);
      // dieselbe Bahn räumt liegende Tropfen ab
      ziel('fest'); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); for (let i = 4; i < spuren.length; i += 8) spuren[i] *= .93; lade('spur', spuren); spuren.length = 0;
    }
    if (!ruhe.matches && (trocken += dt) > .5) { trocken = 0; ziel('fest'); gl.blendFunc(gl.ZERO, gl.SRC_ALPHA); const u = nimm(pr.farbe); gl.uniform4f(u.uF, 0, 0, 0, .982); voll(); }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (neu.length) { ziel('fest'); const u = nimm(pr.tropfen); gl.uniform2f(u.uFeld, B, H); lade('tropfen', neu); neu.length = 0; }
    ziel('lauf'); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (laeufer.length) { const d = []; for (const t of laeufer) { const lauf = klemm(t.v / 150, 0, 1) * (t.ruhe > 0 ? .35 : 1); d.push(t.x, t.y, t.r * (1 - .1 * lauf), t.r * (1.1 + .55 * lauf), t.s, .25 + .75 * lauf, 1, 0); } const u = nimm(pr.tropfen); gl.uniform2f(u.uFeld, B, H); lade('tropfen', d); }
    // Zusammensetzen
    gl.disable(gl.BLEND); ziel(null);
    const u = nimm(pr.ende, { uBild: 'bild', uLicht: 'licht', uFuchs: 'fuchs', uFilmA: 'filmA', uFilmB: 'filmB', uKlein: 'klein', uWeich: 'weich', uWeit: 'auf0', uNebel: 'nebel', uFest: 'fest', uLauf: 'lauf', uPerlen: 'perlen' });
    leben(u); gl.uniform2f(u.uFeld, B, H); gl.uniform4f(u.uAbb, abb[0], abb[1], abb[2] + blick[0] * .010, abb[3] + blick[1] * .008); gl.uniform2f(u.uBlick, -blick[0], -blick[1]); gl.uniform1f(u.uZeit, zeit); gl.uniform1f(u.uDpr, canvas.width / B); gl.uniform1f(u.uSchnee, schnee); gl.uniform1f(u.uUnten, unten); gl.uniform4fv(u['uText[0]'], texte); gl.uniform1fv(u['uGrenze[0]'], grenzen); voll();
  }

  let zoneT = 0;
  function rechne(dt) {
    zeit += dt;
    const k = 1 - Math.exp(-dt * 4); blick[0] += (blickZiel[0] - blick[0]) * k; blick[1] += (blickZiel[1] - blick[1]) * k;
    if (schrift) schrift(dt);
    if (!ruhe.matches) {
      const w = dt / NACHWUCHS * wegWachs; for (let i = 0; i < raster.length; i++) if (raster[i] < 1) raster[i] = Math.min(1, raster[i] + w);
      tropfenRechnen(dt);
      if ((regen -= dt) < 0) { regen = z(9, 4); if (laeufer.length < 40) tropf(z(B), z(H * .45, 30), z(9.5, 5), z(.8), 1.2); }
      const m = prostLaeuft ? 1 : 0; if (filmMix !== m) { filmMix = m > filmMix ? Math.min(1, filmMix + dt / .28) : Math.max(0, filmMix - dt / .35); kleinAlt = true; }
      if (licht !== lichtZiel) { licht += (lichtZiel - licht) * (1 - Math.exp(-dt * 5)); if (Math.abs(licht - lichtZiel) < .004) licht = lichtZiel; kleinAlt = true; }
      if (fuchsWeg > 0 && (fuchsWeg -= dt) <= 0) fuchsZiel = 0;
      if (fuchs !== fuchsZiel) { fuchs += Math.sign(fuchsZiel - fuchs) * Math.min(Math.abs(fuchsZiel - fuchs), dt / 1.1); kleinAlt = true; }
      flacker = (Math.sin(zeit * 11.3) * .5 + Math.sin(zeit * 17.9 + 1.3) * .5) * .035 + (Math.sin(zeit * .73) > .985 ? -.22 : 0);
    }
    if ((zoneT += dt) > .1) { zoneT = 0; funde_(); }
  }
  function takt(t) {
    raf = 0; if (!laeuft || tot) return;
    const roh = (t - zuletzt) / 1000; zuletzt = t; const dt = klemm(roh, .001, .05);
    rechne(dt); zeichne(dt);
    // Tempo prüfen und bei Bedarf die Auflösung senken
    if (roh < .2) { messung.push(roh); if (messung.length >= 45) { messung.sort((a, b) => a - b); const m = messung[22]; messung.length = 0; if (m > .0215 && D > 1) { D = Math.max(1, D - .25); dMax = D; messen(); } } }
    if (ruhe.matches && --ruheBilder <= 0 && !schrift) { laeuft = false; return; }
    raf = requestAnimationFrame(takt);
  }
  function los() { if (laeuft || tot || !frei || !sichtbar || document.hidden) return; laeuft = true; zuletzt = performance.now(); if (ruhe.matches) ruheBilder = Math.max(ruheBilder, 3); raf = requestAnimationFrame(takt); if (da.film && !ruhe.matches) film.a.play().catch(() => {}); }
  function halt() { laeuft = false; cancelAnimationFrame(raf); film.a?.pause?.(); }
  const wecken = () => { if (ruhe.matches) { ruheBilder = 4; los(); } };

  // ---------- Laden ----------
  function ladeFilm() {
    if (film.a || ruhe.matches || navigator.connection?.saveData) return;
    const mach = (mp4, webm, schleife) => { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.loop = schleife; v.preload = 'auto'; v.disableRemotePlayback = true; v.setAttribute('playsinline', ''); v.src = v.canPlayType('video/mp4; codecs="avc1.640020"') ? mp4 : webm;
      const neuesBild = () => { v.neu = true; }; if (v.requestVideoFrameCallback) { const r = () => { v.neu = true; v.requestVideoFrameCallback(r); }; v.requestVideoFrameCallback(r); } else v.addEventListener('timeupdate', neuesBild), setInterval(() => { if (!v.paused && laeuft) v.neu = true; }, 42); return v; };
    film.a = mach(gaesteMp4, gaesteWebm, true); film.b = mach(prostMp4, prostWebm, false);
    film.a.addEventListener('loadeddata', () => { if (tot) return; filmTex('filmA', film.a); da.film = true; kleinAlt = true; if (laeuft && !ruhe.matches) film.a.play().catch(() => {}); }, { once: true });
    film.b.addEventListener('loadeddata', () => { if (!tot) filmTex('filmB', film.b); }, { once: true });
  }

  // ---------- Zeiger ----------
  let letzte = null;
  const ort = (e, r = canvas.getBoundingClientRect()) => [e.clientX - r.left, e.clientY - r.top];
  function bewegt(e) {
    if (tot || !frei) return; if (e.pointerType === 'mouse' || e.pointerType === 'pen') blickZiel = [e.clientX / innerWidth * 2 - 1, klemm(e.clientY / H, 0, 1) * 2 - 1];
    const gedrueckt = e.buttons & 1 || e.pointerType === 'touch'; if (letzte && letzte.id !== e.pointerId) return;
    const rect = canvas.getBoundingClientRect(), liste = e.getCoalescedEvents?.() || []; if (!liste.length) liste.push(e);
    for (const c of liste) { const [x, y] = ort(c, rect); if (letzte) { const l = Math.hypot(x - letzte.x, y - letzte.y); if (l < 1.2) continue; const v = l / Math.max(4, c.timeStamp - letzte.t);
      const rz = e.pointerType === 'touch' ? 22 : gedrueckt ? 27 - Math.min(7, v * 2) : 16 - Math.min(4, v * 1.4); letzte.r += (rz - letzte.r) * .3; strich(letzte.x, letzte.y, x, y, letzte.r, gedrueckt ? 1 : .9, letzte.s); letzte.x = x; letzte.y = y; letzte.t = c.timeStamp; }
      else letzte = { id: e.pointerId, x, y, t: c.timeStamp, r: e.pointerType === 'touch' ? 19 : 13, s: z() }; }
    schrift = null; wecken();
  }
  function gedrueckt(e) { if (tot || !frei || (letzte && letzte.id !== e.pointerId && e.pointerType === 'touch')) return; if (e.pointerType === 'mouse' && e.button) return; const [x, y] = ort(e); letzte = { id: e.pointerId, x, y, t: e.timeStamp, r: e.pointerType === 'touch' ? 20 : 22, s: z() }; strich(x, y, x + .6, y, letzte.r, 1, letzte.s); wecken(); }
  function weg(e) { if (letzte && letzte.id === e.pointerId) { if (!ruhe.matches && wasser > 4) { wasser = 0; tropf(letzte.x + z(6, -6), letzte.y + letzte.r * .85, z(10.5, 6.5), z(.9, .15), 2); } letzte = null; } }

  // ---------- Schreiben ohne Hand ----------
  // punkte: [[x, y], ...] in CSS-Pixeln; dauer in Sekunden
  function schreibe(punkte, { dauer = 1.8, r = 20, danach = () => {} } = {}) {
    const l = [0]; for (let i = 1; i < punkte.length; i++) l.push(l[i - 1] + Math.hypot(punkte[i][0] - punkte[i - 1][0], punkte[i][1] - punkte[i - 1][1])); const ges = l.at(-1); let t = 0, i = 0, alt = punkte[0];
    const bis = s => { while (i < punkte.length - 1 && l[i + 1] <= s) { i++; strich(alt[0], alt[1], punkte[i][0], punkte[i][1], r); alt = punkte[i]; } };
    if (ruhe.matches) { bis(ges); schrift = null; wecken(); danach(); return; }
    schrift = dt => { t += dt / dauer; const e = t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2; bis(ges * Math.min(1, e)); if (t >= 1) { schrift = null; danach(); } };
  }

  // Umschalten bei offener Seite. Angehalten: Der Film steht, ein angefangener Strich ist sofort fertig, Tropfen bleiben, wo sie sind, und wischen geht weiter
  function gewechselt() {
    if (!frei) return; if (!ruhe.matches) { ladeFilm(); los(); if (da.film && laeuft) film.a.play().catch(() => {}); return; }
    film.a?.pause(); film.b?.pause(); prostLaeuft = false; filmMix = flacker = 0; licht = lichtZiel; fuchs = fuchsZiel; blickZiel = [...blick]; wegWachs = 1; kleinAlt = true; schrift?.(1e3); wecken();
  }
  ruhe.addEventListener('change', gewechselt);
  const io = new IntersectionObserver(es => { const e = es.at(-1); sichtbar = e.isIntersecting; sichtbar ? los() : halt(); }, { threshold: .02 });
  const ro = new ResizeObserver(() => { messen(); wecken(); });
  const sicht = () => document.hidden ? halt() : los();
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); tot = true; halt(); onAusfall(true); });
  canvas.addEventListener('webglcontextrestored', async () => { try { if (await aufbau()) { if (da.film) { film.a.neu = film.b.neu = true; } onAusfall(false); los(); } } catch (f) { console.warn(f); } });

  async function start() {
    D = dMax;
    try {
      const bau = aufbau(); if (!gl) return false;
      const gross = Math.max(canvas.clientWidth, canvas.clientHeight * 1.5) * dMax > 1750;
      const [ok, b, l, f] = await Promise.all([bau, ladeBild(gross ? bildGross : bildKlein), ladeBild(bildLicht), ladeBild(bildFuchs)]); da.bild = b; da.licht = l; da.fuchs = f;
      if (!ok || tot) return false;
      bildTex('bild', b, true); bildTex('licht', l); bildTex('fuchs', f);
    } catch (f) { console.warn('Scheibe bleibt ein Bild:', f.message); tot = true; return false; }
    kleinAlt = true; messen(); frei = true;
    io.observe(canvas); ro.observe(canvas); document.addEventListener('visibilitychange', sicht);
    rechne(.001); zeichne(.001); onBereit(); los(); ladeFilm(); return true;
  }

  return {
    start, schreibe, bewegt, gedrueckt, weg, strich, zuGlas, zuFoto,
    get groesse() { return [B, H]; }, get tot() { return tot; }, get offen() { let s = 0; for (const v of raster) s += v; return 1 - s / raster.length; },
    set unten(v) { unten = v; }, // Textzeilen [x0,y0,x1,y1,gross]: grosse Schrift darf auf hellerem Grund stehen
    set texte(v) { texte.fill(-9e3); v.slice(0, 5).forEach((q, i) => { texte.set(q.slice(0, 4), i * 4); grenzen[i] = q[4] ? .27 : .165; }); wecken(); }, set schnee(v) { schnee = v; }, set tempo(v) { wegWachs = v; },
    anhauchen() { if (tot || !frei) return; if (ruhe.matches) { beschlagen(); funde.clear(); licht = lichtZiel = 0; kleinAlt = true; wecken(); return; } wegWachs = 34; setTimeout(() => { wegWachs = 1; }, 1700); },
    stand: () => ({ laeufer: laeufer.length, D, film: !!da.film, prostLaeuft, filmMix, licht, fuchs, funde: [...funde] }),
    ende() { halt(); ruhe.removeEventListener('change', gewechselt); io.disconnect(); ro.disconnect(); document.removeEventListener('visibilitychange', sicht); },
    verlieren: () => gl?.getExtension('WEBGL_lose_context'),
  };
}
