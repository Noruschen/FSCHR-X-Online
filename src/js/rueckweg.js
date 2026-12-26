// Das Schild für den Rückweg liegt auf jeder erfundenen Website fest in einer unteren Ecke. Ganz ausgeschrieben steht es am Anfang und am Ende der Seite,
// dazwischen und nach den ersten Sekunden bleiben das Zeichen und «Zurück». Liegt etwas Bedienbares darunter, steigt es darüber. Weg ist es nur, solange eine Bildschirmtastatur offen ist.
const BEDIENBAR = 'a[href], button, input, select, textarea, summary, label, [role=slider], [role=button], [tabindex="0"], [data-fx-frei]', RAND = 2, LUFT = 8

export function rueckweg() {
  const schild = document.querySelector('.fx-rueck'), wurzel = document.documentElement; if (!schild) return
  const mehr = [...schild.querySelectorAll('.fx-mehr')], summe = mass => mehr.reduce((s, e) => s + e[mass], 0)
  let kurz = false, ende = Infinity, haelt = false, bald = 0, fort = false; const seit = performance.now()

  // Auf demselben Host ist die Herkunft verfügbar. Nur zur unmittelbar
  // vorausgehenden Projektseite springen, auch nach Sprüngen im Seitenmenü.
  const start = history.length
  const ausProjekt = document.referrer && new URL(document.referrer).origin === location.origin && new URL(document.referrer).pathname === new URL(schild.href).pathname
  function davor() {
    const n = window.navigation, l = n?.entries?.() ?? []
    let i = n?.currentEntry?.index ?? -1
    while (i >= 0 && l[i]?.url && new URL(l[i].url).pathname === location.pathname) i--
    if (l[i]?.url && new URL(l[i].url).pathname === new URL(schild.href).pathname) return l[i].key
    return null
  }
  addEventListener('pagehide', () => { fort = true })
  addEventListener('pageshow', () => { fort = false })
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const link = e.target.closest('a[href]')
    if (!link || link.href !== schild.href || link.target === '_blank') return
    const ziel = davor()
    if (ziel) {
      e.preventDefault()
      const geh = navigation.traverseTo(ziel)
      geh.finished.catch(() => {})
      geh.committed.catch(() => { if (!fort) location.href = schild.href })
    } else if (ausProjekt && start > 1 && history.length >= start && history.length < 50) {
      e.preventDefault()
      history.go(start - history.length - 1)
    }
  })

  if (schild.hasAttribute('data-fx-kopf')) return
  const kuerze = () => { const k = performance.now() - seit > 6000 && scrollY > innerHeight * .4 && ende - scrollY > innerHeight * .25; if (k !== kurz) schild.classList.toggle('kurz', kurz = k) }
  // Was sichtbar ist und in der Spalte des Schilds liegt. Grosse Flächen zum Drehen und Ziehen zählen nicht: Daneben bleibt genug davon frei
  function darunter(l, o, r, u) {
    const flaeche = innerWidth * innerHeight * .2, da = []
    for (const e of document.querySelectorAll(BEDIENBAR)) {
      if (e === schild) continue
      // Ein Schieberegler ist oben und unten höher als sein Knopf. Von einer Beschriftung über einem Feld zählt nur die Schrift, nicht die ganze Zeile
      const leer = e.type === 'range' ? 5 : 0, wort = e.htmlFor ? document.createRange() : null; wort?.selectNodeContents(e)
      for (const q of (wort ?? e).getClientRects()) if (q.right > l && q.left < r && q.bottom > o && q.top < u && q.width * q.height < flaeche && (e.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) ?? true)) da.push({ left: q.left, right: q.right, top: q.top + leer, bottom: q.bottom - leer, flaeche: q.width * q.height })
    }
    return da
  }
  // Eine Tastatur auf dem Bildschirm verkleinert nur den sichtbaren Ausschnitt, nicht das Fenster
  function tastatur() {
    const v = window.visualViewport, tippt = document.activeElement?.matches('textarea, input:not([type=range], [type=radio], [type=checkbox])')
    schild.classList.toggle('fort', !!(v && tippt && v.height * v.scale < wurzel.clientHeight - 120))
  }
  function weiche() {
    bald = 0; ende = wurzel.scrollHeight - innerHeight; kuerze(); tastatur(); if (haelt) return
    // Gerechnet wird mit dem Platz in der Ecke und mit der fertigen Breite, auch wenn sich das Schild gerade bewegt
    const h = schild.offsetHeight, o = schild.offsetTop, x = schild.offsetLeft, w = schild.offsetWidth, b = w - summe('offsetWidth') + (kurz ? 0 : summe('scrollWidth'))
    const l = wurzel.clientWidth - x - w < x ? x + w - b : x, hoechstens = innerHeight * .45, da = darunter(l - RAND, o - hoechstens - LUFT, l + b + RAND, o + h + RAND)
    // Der tiefste freie Platz gewinnt. Ist keiner frei, der, an dem am wenigsten verdeckt wird
    const verdeckt = y => da.reduce((s, q) => { const hoch = Math.min(q.bottom, y + h + RAND) - Math.max(q.top, y - RAND), breit = Math.min(q.right, l + b + RAND) - Math.max(q.left, l - RAND); return hoch > .5 && breit > .5 ? s + hoch * breit / q.flaeche : s }, 0)
    let platz = o, wenig = Infinity
    for (const y of [o, ...da.map(q => q.top - LUFT - h).filter(y => y < o && y > o - hoechstens)].sort((a, b) => b - a)) { const s = verdeckt(y); if (s < wenig - .01) { wenig = s; platz = y } if (!s) break }
    schild.style.setProperty('--fx-hoch', Math.round(platz - o) + 'px')
  }
  // Beim Rollen und Ziehen bleibt es stehen, erst wenn die Seite ruht, sucht es seinen Platz
  const gleich = () => { clearTimeout(bald); bald = setTimeout(weiche, 90) }
  addEventListener('scroll', () => { kuerze(); gleich() }, { passive: true })
  for (const n of ['resize', 'load', 'click', 'keyup', 'focusin', 'focusout']) addEventListener(n, gleich, { passive: true })
  addEventListener('pointerdown', () => { haelt = true }, { passive: true }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { haelt = false; gleich() }, { passive: true })
  window.visualViewport?.addEventListener('resize', () => { tastatur(); gleich() })
  // Regler, Gipfel und nachgeladene Teile verschieben Knöpfe auch ohne Rollen
  setInterval(() => { if (!bald && !document.hidden) weiche() }, 700); weiche()
}
