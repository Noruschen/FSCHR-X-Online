import {teile, preisschild, farbnummer, vorderseite, rueckseite} from './teile.js'

// Drahtbogen und Stiel werden in einem Stück gebogen. Die drei Längen
// unterscheiden sich erst unterhalb der Krümmung. Die Stange sitzt bei y=16.
function haken(n,teil) {
 const ende=teil.hose?66:teil.id==='moth'?54:59
 const form=`M14.4 12.6A9.7 9.7 0 1 1 30.6 22.35C26.1 26 24 27.4 24 33.3V${ende}`
 return `<svg viewBox="0 0 48 ${ende}" aria-hidden="true" class="haken">
  <defs><linearGradient id="stahl${n}" x1="0" y1="0" x2=".46" y2=".75">
    <stop stop-color="#252425"/><stop offset=".19" stop-color="#66625d"/><stop offset=".29" stop-color="#e0ddd4"/><stop offset=".41" stop-color="#847f78"/><stop offset=".5" stop-color="#4f4c49"/><stop offset=".85" stop-color="#8d8984"/><stop offset="1" stop-color="#3e3b39"/></linearGradient></defs>
  <g fill="none" stroke-linecap="round">
   <path d="${form}" stroke="#262622" stroke-width="2.25"/>
   <path d="${form}" stroke="url(#stahl${n})" stroke-width="1.58"/>
   <path d="${form}" stroke="#fffef4" stroke-opacity=".63" stroke-width=".53" transform="translate(-.48 -.43)"/>
   <path d="M14.4 12.6Q14.7 11.4 15.6 10" stroke="#282724" stroke-width="1.8"/>
  </g>
 </svg>`
}
function steg(n,t){
 if(!t.hose)return `<span aria-hidden="true" class="auflage"></span>`
 const druck=i=>`<svg class="feder ${i}" viewBox="0 0 21 36">
   <defs><linearGradient id="druck${n}${i}" x1="0" y1="0" x2="0" y2="1">
    <stop stop-color="#191a18"/><stop offset=".09" stop-color="#5c5c56"/><stop offset=".28" stop-color="#373737"/><stop offset=".32" stop-color="#787772"/><stop offset=".38" stop-color="#262624"/><stop offset=".59" stop-color="#383836"/><stop offset="1" stop-color="#151514"/>
   </linearGradient></defs>
   <path d="M2.25 12L3.1 3Q3.5 1.35 5.2 1.35H15.8Q17.5 1.35 17.9 3L18.75 12 20 31Q20.1 34 16.5 34H4.5Q.9 34 1 31Z" fill="url(#druck${n}${i})" stroke="#262521" stroke-width="1.1"/>
   <path d="M3 11.5H18M3 13.2H18" stroke="#1b1b1a"/>
   <path d="M6 21H15M6 24H15M6 27H15" stroke="#6b6965" opacity=".74" stroke-linecap="round" stroke-width="1.1"/>
   <path d="M6 5V9M9 5V9M12 5V9M15 5V9" stroke="#242423" stroke-linecap="round"/>
   <path d="M3.2 4L3 12 2 31" fill="none" stroke="#b2ada3" opacity=".62" stroke-width=".84"/>
  </svg>`
 return `<span class="klemme" aria-hidden="true"><span class="spange"></span>${druck('links')}${druck('rechts')}</span>`
}
const mass={heron:[.644,1],kai:[.776,.586],trout:[.635,1.014],werft:[.788,.541],moth:[.656,.974],beton:[.79,.585]}
const tau=Math.PI*2
const begrenze=(x,u,o)=>Math.min(o,Math.max(u,x))
const imKreis=(n)=>((n%teile.length)+teile.length)%teile.length
const runden=n=>n.toFixed(2)+'px'

export function staender({schau,ruhe,melde}) {
 const root=document.querySelector('.staender'), feld=root.querySelector('.schrank'), leiste=root.querySelector('.kleider')
 const vor=root.querySelector('[data-vor]'), zurueck=root.querySelector('[data-zurueck]'), zurSeite=root.querySelector('[data-umdrehen]')
 const wahl=root.querySelector('[data-auswahl]')
 const canvas=document.createElement('canvas')
 canvas.className='stoff'
 canvas.setAttribute('aria-hidden','true')
 leiste.before(canvas)

 const zuschnitt=teile.map((t,i)=>{
  const el=document.createElement('button')
  el.type='button'
  el.className='buegel'+(t.hose?' klammer':'')
  el.dataset.buegel=t.id
  el.setAttribute('aria-label',t.name+', '+preisschild(t.preis)+', ansehen')
  el.setAttribute('aria-haspopup','dialog')
  el.innerHTML=`<span class="steg">${haken(i,t)}${steg(i,t)}<span class="ersatz"><img loading="lazy" alt="" src="${vorderseite(t)}"><img loading="lazy" alt="" src="${rueckseite(t)}"></span></span>`
  leiste.append(el)
  const hinten=t.id==='trout'
  return {el,hinten,i,t,steg:el.querySelector('.steg'),farbe:farbnummer(t),x:0,a:0,v:0,va:0,verzug:0,drall:0,schwung:0,vs:0,distanz:0}
 })
 let w=0,h=0, klein=false, auswahl=2, frame, letzter=0, start=true, malen, sichtbar=false, begonnen=false, zeiger, gezogen=0, hoverKennung
 const weniger=()=>ruhe.matches
 const kontrast=matchMedia('(forced-colors:active), (prefers-contrast:more)')
 function ziele(){
  const frei=zuschnitt[auswahl]
  const platz=mass[frei.t.id][0]*h*mass[frei.t.id][1]
  const offen=Math.max(platz*1.11,w*.232)
  const rest=Math.max(1,(w*.953-offen)/(teile.length-1))
  let x=w*.0235
  for(const k of zuschnitt){
   const [typ,faktor]=mass[k.t.id]
   const ausgewaehlt=k===frei
   // Auf dem Handy liegen links und rechts auch am Ende der Reihe die
   // nächsten zwei Teile bereit. Nur ausserhalb des Bilds umhängen.
   const ab=klein?imKreis(k.i-auswahl+Math.floor(teile.length/2))-Math.floor(teile.length/2):k.i-auswahl
   const umhaengen=klein&&Math.abs(ab)>1&&Math.abs(ab-k.fach)>teile.length/2&&Math.abs(k.x-w/2)>.65*w
   k.fach=ab
   k.distanz=Math.abs(ab)
   k.l=typ*h
   k.b=k.l*faktor
   k.y=(k.t.hose ? .16 : k.t.id==='moth' ? .105 : .118)*h
   const fach=ausgewaehlt?offen:rest
   k.zielX=klein?w/2+ab*(Math.max(platz*.62,w*.37)+w*.095):x+fach/2
   x+=fach
   const winkel=ausgewaehlt?0:(ab>0?-1:1)*(1.12+Math.min(.12,.043*Math.abs(ab)))
   k.zielA=winkel+(k.hinten?Math.PI:0)
   if(start||umhaengen)still(k)
   // Immer auf dem kürzeren Weg um den Bügel drehen
   k.zielA-=Math.round((k.zielA-k.a)/tau)*tau
   k.el.style.width=runden(klein?(ausgewaehlt?Math.min(w*.76,platz*1.02):w*.29):fach)
   k.el.style.height=runden(k.y+k.l)
   k.steg.style.width=runden(k.b)
   k.steg.style.setProperty('--mantel',runden(k.l))
   k.steg.style.setProperty('--abhang',runden(k.y))
   k.steg.style.setProperty('--stift',runden(h*.036))
   k.el.style.zIndex=String(9-k.distanz)
   k.el.classList.toggle('gewaehlt',ausgewaehlt)
   k.el.tabIndex=ausgewaehlt?0:-1
  }
  start=false
 }
 function schreiben(){
  const k=zuschnitt[auswahl]
  wahl.innerHTML=`<strong>${k.t.name}</strong> <span>${preisschild(k.t.preis)}</span><span aria-hidden="true">↗</span>`
  wahl.setAttribute('aria-label',k.t.name+' '+preisschild(k.t.preis)+', ansehen')
  zurSeite.setAttribute('aria-label',k.t.name+' umdrehen, '+(k.hinten?'Vorderseite':'Rückseite')+' zeigen')
  root.querySelector('.stand').textContent='0'+(auswahl+1)+' / 06'
 }
 function still(k){
  k.a=k.zielA;k.x=k.zielX;k.v=k.va=k.schwung=k.vs=k.verzug=k.drall=0
 }
 function lauf(zeit){
  frame=0
  if(!w||!h)return
  let weiter=false
  const dt=begrenze((zeit-letzter)/1000,.002,.033)
  letzter=zeit
  const fix=weniger()||!sichtbar||document.hidden
  for(const k of zuschnitt){
   const dx=k.zielX-k.x,da=k.zielA-k.a
   if(fix)still(k)
   else{
    const schritte=Math.ceil(dt/.008)
    for(let s=0;s<schritte;s++){
     const delta=dt/schritte
     k.v+=((k.zielX-k.x)*242-k.v*28)*delta
     k.va+=((k.zielA-k.a)*202-k.va*24)*delta
     k.x+=k.v*delta
     k.a+=k.va*delta
     k.vs+=(-k.schwung*113-k.vs*11-k.v/h*5.8-k.va*.34)*delta
     k.drall+=(-k.verzug*132-13*k.drall-4.2*k.va)*delta
     k.verzug=begrenze(k.verzug+k.drall*delta,-.37,.37)
     k.schwung=begrenze(k.schwung+k.vs*delta,-.19,.19)
    }
    if(Math.abs(dx)>.17||Math.abs(da)>.0015||Math.abs(k.schwung)>.0008||Math.abs(k.vs)>.009||Math.abs(k.verzug)>.001||Math.abs(k.drall)>.01)weiter=true
    else still(k)
   }
   if(k.letztesX===k.x&&k.letztesA===k.a&&k.letztesS===k.schwung)continue
   k.letztesX=k.x;k.letztesA=k.a;k.letztesS=k.schwung
   k.el.style.transform='translate3d('+runden(k.x)+',0,0)'
   if(!malen||kontrast.matches)k.steg.style.setProperty('--seite',k.a.toFixed(4)+'rad')
   k.steg.style.setProperty('--breite',String(Math.max(.19,Math.abs(Math.cos(k.a))).toFixed(3)))
   if(k.t.hose)k.steg.style.setProperty('--klammerwinkel',(-k.schwung*(malen&&!kontrast.matches ? .42 : 1)).toFixed(4)+'rad')
   if(!malen||kontrast.matches)k.steg.style.setProperty('--schwung',(-k.schwung).toFixed(4)+'rad')
  }
  if(malen)malen(w,h,zuschnitt)
  if(weiter)frame=requestAnimationFrame(lauf)
 }
 function anstoss(){
  if(!frame)frame=requestAnimationFrame(lauf)
 }
 function abmessung(){
  w=feld.clientWidth;h=feld.clientHeight
  klein=w<780
  start=true
  ziele()
  anstoss()
 }

 function waehle(i,ansage=true){
  const neu=imKreis(i)
  if(neu===auswahl)return
  auswahl=neu
  ziele()
  schreiben()
  anstoss()
  if(ansage)melde(teile[auswahl].name+', '+preisschild(teile[auswahl].preis))
 }
 function drehen(){
  const k=zuschnitt[auswahl]
  k.hinten=!k.hinten
  k.zielA+=Math.PI
  schreiben()
  anstoss()
  melde(k.t.name+(k.hinten?', Rückseite':', Vorderseite'))
 }
 function ansehen(btn){
  const k=zuschnitt[auswahl]
  schau(k.t,btn,k.hinten?'hinten':'vorne')
 }
 function distanzZu(x){
  return zuschnitt.reduce((z,k)=>Math.abs(k.x-x)<Math.abs(z.x-x)?k:z).i
 }
 function aufziehen(e){
  const k=e.target.closest('.buegel')
  return k?zuschnitt.findIndex(f=>f.el===k):distanzZu(e.clientX-feld.getBoundingClientRect().left)
 }
 feld.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return
  clearTimeout(hoverKennung)
  zeiger={x:e.clientX,y:e.clientY,auswahl,nummer:e.pointerId,gerueckt:false}
 })
 feld.addEventListener('pointermove',e=>{
  if(!e.isPrimary)return
  if(!zeiger){
   if(e.pointerType!=='mouse'||klein||!e.target.closest('.buegel'))return
   const i=aufziehen(e)
   clearTimeout(hoverKennung)
   if(i!==auswahl)hoverKennung=setTimeout(()=>waehle(i,false),68)
   return
  }
  if(e.pointerId!==zeiger.nummer)return
  const dx=e.clientX-zeiger.x
  if(!zeiger.gerueckt){
   if(Math.abs(dx)<9||Math.abs(dx)<Math.abs(e.clientY-zeiger.y))return
   zeiger.gerueckt=true
   feld.setPointerCapture(e.pointerId)
   feld.classList.add('zieht')
  }
  const schritt=dx/(klein?w*.36:w*.125)
  const richtung=Math.sign(schritt)
  const ziel=zeiger.auswahl-richtung*Math.floor(Math.abs(schritt)+.6)
  waehle(klein?ziel:begrenze(ziel,0,teile.length-1),false)
 })
 function loslassen(e){
  if(zeiger?.gerueckt){
   gezogen=performance.now()
   if(e.type!=='pointercancel'&&zeiger.auswahl===auswahl&&Math.abs(e.clientX-zeiger.x)>35)
    waehle(auswahl-Math.sign(e.clientX-zeiger.x))
   feld.classList.remove('zieht')
  }
  zeiger=null
 }
 feld.addEventListener('pointerup',loslassen)
 feld.addEventListener('pointercancel',loslassen)
 feld.addEventListener('pointerleave',e=>{clearTimeout(hoverKennung);if(!zeiger?.gerueckt)loslassen(e)})
 feld.addEventListener('click',e=>{
  if(e.detail&&performance.now()-gezogen<310)return
  const i=aufziehen(e)
  if(i<0||!e.target.closest('.buegel'))return
  if(i!==auswahl){waehle(i);return}
  ansehen(zuschnitt[i].el)
 })
 feld.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
  e.preventDefault()
  clearTimeout(hoverKennung)
  waehle(e.key==='Home'?0:e.key==='End'?teile.length-1:auswahl+(e.key==='ArrowLeft'?-1:1))
  zuschnitt[auswahl].el.focus({preventScroll:true})
 })
 vor.addEventListener('click',()=>waehle(auswahl+1))
 zurueck.addEventListener('click',()=>waehle(auswahl-1))
 wahl.addEventListener('click',()=>ansehen(wahl))
 zurSeite.addEventListener('click',drehen)
 ruhe.addEventListener('change',anstoss)
 kontrast.addEventListener('change',()=>{
  for(const k of zuschnitt)k.letztesA=null
  if(sichtbar&&!kontrast.matches)starten()
  anstoss()
 })
 new ResizeObserver(abmessung).observe(feld)
 schreiben()
 abmessung()
 document.addEventListener('stoffwahl',e=>{
  const k=zuschnitt.find(k=>k.t.id===e.detail.id)
  if(!k)return
  k.farbe=farbnummer(k.t)
  const fotos=k.steg.querySelectorAll('img')
  fotos[0].src=vorderseite(k.t);fotos[1].src=rueckseite(k.t)
  if(sichtbar)anstoss()
 })
 function flach(){
  malen=null
  for(const k of zuschnitt)k.letztesA=null
  anstoss()
  feld.classList.remove('gewebt')
 }
 async function starten(){
  if(begonnen||navigator.connection?.saveData||kontrast.matches)return
  begonnen=true
  try{
   const {weben}=await import('./gewebe.js?v=2')
   malen=await weben(canvas,teile,flach)
   if(malen){
    malen(w,h,zuschnitt)
    feld.classList.add('gewebt')
   }
  }catch{flach()}
 }
 new IntersectionObserver(e=>{
  sichtbar=e.at(-1).isIntersecting
  if(sichtbar)starten()
  anstoss()
 },{rootMargin:'300px'}).observe(feld)
 addEventListener('pageshow',anstoss)
 document.addEventListener('visibilitychange',anstoss)
}
