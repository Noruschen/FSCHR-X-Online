// Safari am iPhone füllt den Streifen hinter der Uhr und den hinter der Adresszeile mit einer einzigen Farbe: mit der des Elements, das dort angeheftet ist,
// sonst mit der von body. Zwei angeheftete Elemente geben ihm die Farbe des Abschnitts, der gerade am Rand liegt. Ihre Maske ist leer, darum sieht man sie nicht
// und sie decken nichts zu, ihre Farbe liest Safari trotzdem. Liegt ein Bild am Rand, sagen --randfarbe und --randfarbe-unten am Abschnitt, welche Farbe dazu passt.
export function streifen() {
  if (!CSS.supports('-webkit-touch-callout', 'none') || document.querySelector('.streif')) return
  const [oben, unten] = ['top', 'bottom'].map(k => { const e = document.createElement('div'); e.className = 'streif'; e.ariaHidden = 'true'; e.style.cssText = `position:fixed;left:0;right:0;${k}:0;height:14px;z-index:9999;pointer-events:none;-webkit-mask:linear-gradient(#0000,#0000);mask:linear-gradient(#0000,#0000)`; document.body.append(e); return e })
  const lies = (y, u) => {
    for (const e of document.elementsFromPoint(innerWidth / 2, y)) {
      const s = getComputedStyle(e), fest = (u && s.getPropertyValue('--randfarbe-unten') || s.getPropertyValue('--randfarbe')).trim(), f = s.backgroundColor, deckt = f.match(/(?:rgba\(.*, |\/ )([\d.]+)\)$/)?.[1] ?? 1
      if (fest) return fest; if (deckt > .5) return deckt < 1 ? `rgb(from ${f} r g b / 1)` : f
    }
  }
  function male() {
    if (visualViewport.scale > 1.05) return
    // Ganz oben steht die Adresszeile offen, und der Inhalt scheint durch sie hindurch. Dort soll kein Streifen liegen
    unten.style.display = scrollY < 8 ? 'none' : ''
    for (const [e, y] of [[oben, 1], [unten, innerHeight - 1]]) { const f = lies(y, e === unten); if (f && f !== e.dataset.farbe) { e.dataset.farbe = f; e.style.backgroundColor = f } }
  }
  // Nach dem Scrollen noch kurz weiter: Übergänge und nachlaufende Bühnen ändern ihre Farbe erst dann
  let bis = 0, an = 0; const takt = () => { male(); an = performance.now() < bis ? setTimeout(takt, 120) : 0 }, los = () => { bis = performance.now() + 1500; if (!an) takt() }
  for (const n of ['scroll', 'resize', 'load', 'pageshow', 'click']) addEventListener(n, los, { passive: true }); los()
}
