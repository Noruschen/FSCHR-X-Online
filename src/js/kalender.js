// Beide Demos verwenden die Ortszeit des Geräts. Bei Rückkehr in einen
// ruhenden Tab kann sich auch der Kalendertag geändert haben.
export function beobachteZeit(aktualisieren) {
  let timer
  function wecken() {
    clearTimeout(timer)
    if (document.hidden) return
    aktualisieren()
    timer = setTimeout(wecken, 60000 - Date.now() % 60000 + 50)
  }
  addEventListener('pageshow', wecken)
  addEventListener('focus', wecken)
  document.addEventListener('visibilitychange', wecken)
  wecken()
}
