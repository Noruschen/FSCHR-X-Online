// Bee smart · Arbeiterin aus lokalen Makroansichten.
// Keine eigene Uhr. Die Seite kontrolliert jeden Bildwechsel.
const RAD = Math.PI / 180
const SIN = Math.sin(4 * RAD)
const COS = Math.cos(4 * RAD)
const BASIS = 17 * RAD
const BELICHTUNG = [.566,.149,.081,.043]
const begrenze = x => Math.max(0, Math.min(1, x))
const zwischen = (a, b, t) => a + (b - a) * t
function weich(t) {
  t = begrenze(t)
  return t * t * (3 - 2 * t)
}

// Gelenke im Raum. +X nach vorn, Y seitlich, +Z nach oben.
// Jeweils Hüfte, Knie, Schiene, Ferse und die letzte Kralle.
const flug = [
  [[1.24,.92,-.84],[2.13,1.21,-1.78],[1.52,1.36,-2.6],[1.88,1.02,-3.04],[2.97,1.11,-3.49]],
  [[.05,1.04,-.84],[-.47,1.94,-2.08],[-.99,2.68,-3.05],[-1.94,2.98,-3.56],[-2.96,3.31,-3.95]],
  [[-.89,.91,-.83],[-2.01,1.69,-1.66],[-3.52,1.93,-3.59],[-4.68,1.97,-4.56],[-5.84,1.89,-5.32]]
]
const sitz = [
  [[1.24,.92,-.84],[2.35,1.37,-1.75],[2.54,1.7,-3.31],[3.24,1.87,-4.09],[4.42,1.96,-4.2]],
  [[.05,1.04,-.84],[.65,2.45,-1.73],[.78,2.8,-3.42],[.33,3.42,-4.09],[-.85,3.7,-4.2]],
  [[-.89,.91,-.83],[-2.39,1.76,-1.3],[-3.58,2.09,-3.39],[-4.92,2.33,-4.09],[-6.08,2.64,-4.2]]
]
const laenge = [1.42,1.57,.97,1.63,1.862,1.069,1.732,2.5,1.63,1.12,1.12,1.12]

// Überblenden mit vormultipliziertem Alpha. Beide Aufnahmen auf den
// Augenmittelpunkt ausrichten, damit bei langsamer Drehung nichts springt.
function ansichten(atlas, kopf) {
  const bild = document.createElement('canvas')
  const w = bild.width = kopf ? 320 : 240
  const h = bild.height = kopf ? 160 : 152
  const spalten = kopf ? 6 : 8
  const ctx = bild.getContext('2d')
  let zuletzt = -1
  function zeichnen(i, gewicht, s, c, spiegeln=false) {
    const x = i % spalten * w
    const y = (kopf ? 0 : 960) + Math.floor(i / spalten) * h
    const a = i * 3 * RAD
    const f = Math.sin(a)
    const k = Math.cos(a)
    const faktor = kopf ? (7+4.8*s+1.9*c)/(7+4.8*f+1.9*k) : 1
    const versatz = kopf ? (4.4+1.53*s-(4.4+1.53*f)*faktor)*32 : 0
    ctx.globalAlpha = gewicht
    if(spiegeln) ctx.setTransform(-1,0,0,1,2*32*(kopf ? 4.4 : 4.275)*faktor+2*versatz,0)
    // Bei fast seitlicher Ansicht wandert die vordere Fühlerspitze
    // schneller als das Auge. Den freien Bereich vor der Stirn separat
    // ausrichten, damit beim Überblenden beide Spitzen scharf bleiben.
    const spitze = 4.604*s-2.723*c
    const gewichtung = kopf ? weich((spitze-2.63)/.612)*weich(c/.07) : 0
    if(gewichtung && gewicht<1) {
      const stirn = 220
      const nah = Math.round((4.4+spitze)*32)
      const anfang = (stirn-versatz)/faktor
      const quelle = (nah-versatz)/faktor
      const mitte = zwischen(quelle,nah+32*(4.604*(f-s)-2.723*(k-c)),gewichtung)
      const fern = Math.max(nah+9,Math.round((4.4+4.604*s+2.723*c)*32))
      const ende = zwischen((fern-versatz)/faktor,fern+32*(4.604*(f-s)+2.723*(k-c)),gewichtung)
      ctx.drawImage(atlas,x,y,anfang,h,versatz,0,stirn-versatz,h)
      ctx.drawImage(atlas,x+anfang,y,mitte-anfang,h,stirn,0,nah-stirn,h)
      ctx.drawImage(atlas,x+mitte,y,ende-mitte,h,nah,0,fern-nah,h)
      ctx.drawImage(atlas,x+ende,y,w-ende,h,fern,0,w-ende,h)
    } else {
      ctx.drawImage(atlas,x,y,w,h,versatz,0,w*faktor,h)
    }
    if(spiegeln) ctx.resetTransform()
  }
  return {
    bild,
    aktualisieren(a,s,c,links) {
      const b = a * 30
      const schluessel = links && b<1 ? -b : b
      if (zuletzt === schluessel) return
      zuletzt = schluessel
      const i = Math.floor(b)
      const rest = b-i
      ctx.clearRect(0,0,w,h)
      ctx.globalCompositeOperation = 'source-over'
      zeichnen(i,1-rest,s,c,links && !i)
      if(rest) {
        ctx.globalCompositeOperation = 'lighter'
        zeichnen(i+1,rest,s,c)
      }
    }
  }
}

export async function biene(canvas) {
  const atlas = new Image()
  atlas.src = new URL('./flug.webp', import.meta.url).href
  await atlas.decode()
  const ctx = canvas.getContext('2d', {alpha:true})
  if(!ctx) throw new Error('Canvas für den Bienenflug ist nicht verfügbar')
  const kopf = ansichten(atlas,true)
  const rumpf = ansichten(atlas,false)
  let fertig = false
  let s,c,zeitpunkt,ankunft,breite,still,profil

  function beinreihe(seite) {
    const hinten = seite > 0 ? profil : 0
    for(let k=2;k>=0;k--){
      const p = weich((ankunft-.072*k)/(.82-.062*k))
      const auslenkung = (1-p)*Math.sin(zeitpunkt*5.3+k*2.49+seite*.73*profil)
      let ax,ay
      for(let j=0;j<=4;j++) {
        const q = flug[k][j]
        const r = sitz[k][j]
        const schritt = hinten * (k===0 ? 1.11 : -1.24)
        const x = zwischen(q[0],r[0],p)+.248*j*(schritt*(.82+p*.18)+.183*auslenkung)
        const y = seite * (zwischen(q[1],r[1],p)+j*.021*auslenkung)
        const z = zwischen(q[2],r[2],p)+j*.033*auslenkung + hinten*j*.076
        const bx = s*x+c*y
        let by = SIN*(c*x-s*y)-COS*z
        if(j>=3) {
          const boden = breite*.258-(j===4 ? .151 : .238)-hinten*.134
          by = zwischen(by,boden,p)
        }
        if(j) {
          const i = j===4 ? 9+k : k*3+j-1
          const dx = bx-ax
          const dy = by-ay
          const l = Math.max(.065,Math.hypot(dx,dy))
          const b = hinterBein(k,j)*(1-hinten*.07)*-seite
          const a = l/laenge[i]
          ctx.save()
          ctx.transform(dx/l*a,dy/l*a,-dy/l*b,dx/l*b,(ax+bx)/2,(ay+by)/2)
          ctx.drawImage(atlas,320+(i%6)*192,816+Math.floor(i/6)*64,192,64,-2.4,-.8,4.8,1.6)
          ctx.restore()
        }
        ax=bx
        ay=by
      }
    }
  }

  function hinterBein(k,j) {
    return k===2 || (k===1 && j>1) ? -1 : 1
  }

  function hinterleib() {
    const b = zwischen(.678-.278*s,.105,ankunft)+.011*Math.sin(4.56*zeitpunkt)*(1-ankunft)
    const cb = Math.cos(b)
    const sb = Math.sin(b)
    const ab = SIN*c
    const x = -1.49-2.91*cb
    const z = .078-2.91*sb
    const x0 = Math.cos(BASIS)*s
    const y0 = Math.sin(BASIS)*COS-Math.cos(BASIS)*ab
    const x1 = cb*s
    const y1 = sb*COS-cb*ab
    const streckung = Math.sqrt((.3025+.6975*(x1*x1+y1*y1))/(.3025+.6975*(x0*x0+y0*y0)))
    ctx.save()
    ctx.translate(s*x,ab*x-z*COS)
    ctx.rotate(-Math.atan2(y1,x1))
    ctx.scale(streckung,1)
    ctx.rotate(Math.atan2(y0,x0))
    ctx.drawImage(rumpf.bild,-4.275,-2.425,7.5,4.75)
    ctx.restore()
  }

  function fluegel(seite, deckkraft=1) {
    // Eine gemeinsame Schlagphase, passive Drehung der Membran und
    // mehrere Belichtungszeitpunkte ergeben die Unschärfe der Spitzen.
    const falten = weich((ankunft-.44)/.56)
    const amplitude = still ? 0 : 1-weich((ankunft-.24)/.64)
    const phase = zeitpunkt*54.66+.202*Math.sin(zeitpunkt*4.3)
    const dx = .32*s+seite*1.39*c
    const dy = (.32*c-seite*1.39*s)*SIN-1.48*COS
    const unschaerfe = weich(amplitude/.312)
    const proben = unschaerfe>.001 ? 3 : 0
    for(let i=-proben;i<=proben;i++) {
      const t = phase+i*.114*amplitude
      const e = zwischen((still ? .49 : .411)+amplitude*.225*Math.cos(t),.114,falten)
      const winkel = zwischen((still ? .575 : .67+.141*s)+amplitude*.179*Math.cos(t-.41),1.653,falten)
      const drehung = zwischen((still ? 1.312 : 1.259)+amplitude*.204*Math.sin(t+.15),.68,falten)
      const se = Math.sin(e)
      const ce = Math.cos(e)
      const sw = Math.sin(winkel)
      const cw = Math.cos(winkel)
      const sd = Math.sin(drehung)
      const cd = Math.cos(drehung)
      const u = -sw*ce
      const v = seite*cw*ce
      const wx = -cw*cd-sw*se*sd
      const wy = seite*(-sw*cd+cw*se*sd)
      const ax = s*u+c*v
      const ay = (c*u-s*v)*SIN-se*COS
      const bx = s*wx+c*wy
      const by = (c*wx-s*wy)*SIN+ce*sd*COS
      // Auch von der Kante hat die gewölbte Membran ein sichtbares Profil.
      const bogen = .259*seite*weich(1-Math.abs(ax*by-ay*bx)/.254)
      ctx.save()
      ctx.globalAlpha = deckkraft * zwischen(i ? 0 : 1,BELICHTUNG[Math.abs(i)],unschaerfe)
      if(bogen) {
        const x = -ay*bogen
        const y = ax*bogen
        ctx.save()
        ctx.transform(ax,ay,bx+x,by+y,dx,dy)
        ctx.drawImage(atlas,1488,800,416,76,-.333,-.981,9.36,1.71)
        ctx.restore()
        ctx.transform(ax,ay,bx-x,by-y,dx+1.458*x,dy+1.458*y)
        ctx.drawImage(atlas,1488,876,416,84,-.333,.729,9.36,1.89)
      } else {
        ctx.transform(ax,ay,bx,by,dx,dy)
        ctx.drawImage(atlas,1488,800,416,160,-.333,-.981,9.36,3.6)
      }
      ctx.restore()
    }
  }

  return {
    bild({zeit=0,blick=0,landung=0,neigung=0,ruhe=false}={}) {
      if(fertig || !canvas.width || !canvas.height) return
      const a = begrenze(Math.abs(blick))
      still = ruhe
      ankunft = begrenze(landung)
      zeitpunkt = ruhe ? 0 : zeit
      s = Math.sin(a*Math.PI/2)
      c = Math.cos(a*Math.PI/2)
      profil = weich(a/.21)
      const zusatz = Math.min(1,Math.abs(Math.sin(neigung))*2.3)
      breite = 19.75-2.9*s*s+(1-weich(ankunft))*(.26+2.82*zusatz)
      const mass = Math.min(canvas.width,canvas.height)/breite
      kopf.aktualisieren(a,s,c,blick<0)
      rumpf.aktualisieren(a,s,c,blick<0)
      ctx.save()
      ctx.setTransform(1,0,0,1,0,0)
      ctx.clearRect(0,0,canvas.width,canvas.height)
      ctx.translate(canvas.width*.5,canvas.height*.5)
      ctx.rotate(neigung)
      ctx.scale(blick<0 ? -mass : mass,mass)
      ctx.translate(.051*s*breite,-.018*breite)
      beinreihe(1)
      fluegel(1)
      hinterleib()
      beinreihe(-1)
      const vorn = weich((a-.181)/.246)
      if(vorn<1) fluegel(-1,(1-vorn)/(1-.52*vorn))
      ctx.drawImage(kopf.bild,1.41*s-4.4,1.41*c*SIN-2.8,10,5)
      if(vorn>0) fluegel(-1,vorn)
      ctx.restore()
    },
    ende() {
      if(fertig) return
      fertig = true
      ctx.clearRect(0,0,canvas.width,canvas.height)
      kopf.bild.width = rumpf.bild.width = 0
      atlas.removeAttribute('src')
    }
  }
}
