import { schuhe } from './schuhe.js'
import { preisschild, schauseite, ton, farbnummer, faerben } from './teile.js'

const grenze=(v,unten,oben)=>Math.min(oben,Math.max(unten,v))
const nummer=n=>(n%schuhe.length+schuhe.length)%schuhe.length
const distanz=(i,x)=>nummer(i-x+1.5)-1.5
const px=x=>x.toFixed(2)+'px'

// Die Schiene ist ein schräger Bogen. Seine beiden Enden liegen ausserhalb
// des Bildes. So kann jedes Paar ohne sichtbaren Sprung wieder einlaufen.
export function laufsteg({schau,ruhe,melde}){
 const root=document.querySelector('#schuhe'),suche=s=>root.querySelector(s)
 const feld=suche('.laufsteg'),canvas=suche('canvas'),kauf=suche('[data-paar]'),farben=suche('.farbwahl')
 const name=suche('.schuhname'),preis=suche('.schuhpreis'),stand=suche('.schuhstand'),farbname=suche('.farbname')
 const modelle=schuhe.map((t,i)=>{
  const el=document.createElement('button')
  el.className='paarwahl'
  el.dataset.schuh=t.id
  const bild=new Image()
  bild.loading='lazy'
  bild.draggable=false
  bild.alt=''
  bild.src=schauseite(t)
  el.append(bild)
  feld.append(el)
  const farbmix=new Float32Array(t.farben[farbnummer(t)].palette)
  return {t,i,el,bild,farbmix,alt:farbmix.slice(),farbe:farbnummer(t),anteil:1}
 })
 let x=0,ziel=0,speed=0,aktiv=0,frame=0,zeit=0,w,h,mobil,basis=0,auf=false,gestartet=false,male,griff,gezogen=-999
 let schwenk=0,neigung=0,blickX=0,blickY=0
 function farbenAnzeigen(){
  const t=schuhe[aktiv]
  for(const btn of farben.children)btn.setAttribute('aria-pressed',String(+btn.dataset.garn===farbnummer(t)))
  farbname.textContent=ton(t)
 }
 function titel(ansage){
  const t=schuhe[aktiv]
  name.textContent=t.name
  preis.textContent=preisschild(t.preis)
  stand.textContent='0'+(aktiv+1)+' / 03'
  kauf.setAttribute('aria-label',t.name+' ansehen, '+preis.textContent)
  for(const k of modelle){
   const mitte=k.i===aktiv
   k.el.tabIndex=mitte?0:-1
   k.el.setAttribute('aria-label',k.t.name+(mitte?' ansehen':' in die Mitte holen'))
   if(mitte)k.el.setAttribute('aria-haspopup','dialog')
   else k.el.removeAttribute('aria-haspopup')
  }
  farben.innerHTML=t.farben.map(({name,hex},n)=>`<button data-garn="${n}" aria-label="${name}" title="${name}"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" fill="${hex}" stroke="#171512" stroke-opacity=".17"/></svg></button>`).join('')
  farbenAnzeigen()
  if(ansage)melde(t.name+', '+ton(t)+', '+preis.textContent)
 }
 function drehen(){
  if(!frame&&!document.hidden)frame=requestAnimationFrame(schritt)
 }
 function schritt(jetzt){
  frame=0
  if(document.hidden||!w||!h)return
  const dt=zeit?grenze((jetzt-zeit)*.001,.001,.04):1/60
  zeit=jetzt
  const fix=ruhe.matches||!auf
  if(fix){
   speed=schwenk=neigung=0
   x=ziel
  }else{
   const n=Math.ceil(dt/.005),d=dt/n,r=griff?.zieht?42:14.5
   for(let j=0;j<n;j++){
    speed+=((ziel-x)*r*r-speed*r*1.83)*d
    x+=speed*d
   }
   const glatte=1-Math.exp(-dt*12)
   schwenk+=(blickX-schwenk)*glatte
   neigung+=(blickY-neigung)*glatte
  }
  let weiter=!fix&&(Math.abs(ziel-x)>.00019||Math.abs(speed)>.006||Math.abs(blickX-schwenk)>.001||Math.abs(blickY-neigung)>.001)
  if(!weiter){x=ziel;speed=0}
  for(const k of modelle){
   const ab=distanz(k.i,x),weg=Math.abs(ab),d=Math.min(1,weg)
   const nah=1-d*d*(3-2*d), fern=1-nah
   // Nach aussen nimmt die Tiefe zu. Die Bewegung ist in der Mitte stetig.
   k.x=w*(.5+ab*(.371+.088*(weg-1)))
   k.y=h*(.487-(mobil?.307:.229)*ab+(mobil?.01:.061)*weg*weg)
   k.b=basis*((mobil?.34:.506)+(mobil?.66:.494)*nah)
   k.a=.36+.21*ab+.19*nah*schwenk+grenze(speed*.035,-.19,.19)
   k.kipp=.235+.09*fern+.1*neigung*nah
   k.roll=(mobil?.107:.126)+.167*ab-.039*ab*ab-grenze(speed*.019,-.086,.086)
   k.tiefe=fern*.485
   if(k.anteil<1){
    k.anteil=fix?1:Math.min(1,k.anteil+dt/.28)
    const u=k.anteil*k.anteil*(3-2*k.anteil),zielpalette=k.t.farben[k.farbe].palette
    for(let i=0;i<k.farbmix.length;i++)k.farbmix[i]=k.alt[i]+(zielpalette[i]-k.alt[i])*u
    if(k.anteil<1)weiter=true
   }
   const groesse=k.b/basis
   k.el.style.transform='translate3d('+px(k.x)+','+px(k.y)+',0) scale('+groesse.toFixed(4)+')'
   if(!male)k.bild.style.transform='rotate('+(-k.roll).toFixed(4)+'rad)'
   const z=weg<.5?'3':'1'
   if(k.el.style.zIndex!==z)k.el.style.zIndex=z
  }
  if(male&&male(w,h,modelle))feld.classList.add('schuhmodell')
  if(weiter)drehen()
  else zeit=0
 }
 function mass(){
  w=feld.clientWidth;h=feld.clientHeight
  mobil=w<760
  basis=Math.min(w*(mobil?.659:.457),h*1.18)
  feld.style.setProperty('--leisten',px(basis))
  drehen()
 }
 function wahl(n,ansage=true){
  ziel=n
  const index=nummer(n)
  if(aktiv!==index){
   aktiv=index
   blickX=blickY=0
   titel(ansage)
  }
  drehen()
 }
 function ansehen(quelle){
  const ort=modelle[aktiv].el.getBoundingClientRect()
  schau(schuhe[aktiv],quelle,undefined,ort)
 }
 root.addEventListener('click',e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  const a=btn.dataset
  if('lauf' in a)wahl(Math.round(ziel)+Number(a.lauf))
  else if('paar' in a)ansehen(btn)
  else if('garn' in a){
   faerben(schuhe[aktiv],Number(a.garn))
   melde(schuhe[aktiv].name+' in '+ton(schuhe[aktiv]))
  }else if(a.schuh&&(!e.detail||performance.now()-gezogen>220)){
   const i=schuhe.findIndex(t=>t.id===a.schuh)
   if(i===aktiv)ansehen(btn)
   else if(i>=0)wahl(Math.round(ziel)+distanz(i,Math.round(ziel)))
  }
 })
 root.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
  e.preventDefault()
  const dx=e.key==='ArrowLeft'?-1:1
  if(e.target.hasAttribute('data-garn')){
   const taste=farben.children[e.key==='Home'?0:e.key==='End'?farben.children.length-1:(Number(e.target.dataset.garn)+dx+farben.children.length)%farben.children.length]
   taste.focus({preventScroll:true})
   taste.click()
   return
  }
  wahl(e.key==='Home'?Math.round(ziel)-aktiv:e.key==='End'?Math.round(ziel)-aktiv+schuhe.length-1:Math.round(ziel)+dx)
  if(e.target.hasAttribute('data-schuh'))modelle[aktiv].el.focus({preventScroll:true})
 })
 feld.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return
  griff={p:e.pointerId,x:e.clientX,y:e.clientY,ziel:Math.round(ziel),start:x}
 })
 feld.addEventListener('pointermove',e=>{
  if(!griff){
   if(e.pointerType==='mouse'&&e.isPrimary&&!ruhe.matches&&auf&&!mobil){
    const r=feld.getBoundingClientRect()
    blickX=grenze((e.clientX-r.x-w*.5)*2.4/w,-1,1)
    blickY=grenze((e.clientY-r.y-h*.5)*2/h,-1,1)
    drehen()
   }
   return
  }
  if(griff.p!==e.pointerId)return
  const dx=e.clientX-griff.x
  if(!griff.zieht){
   if(Math.abs(dx)<8||Math.abs(dx)<Math.abs(e.clientY-griff.y)*1.1)return
   feld.setPointerCapture(e.pointerId)
   feld.classList.add('zieht')
   griff.zieht=true
   blickX=blickY=0
  }
  ziel=griff.start-dx/(w*(mobil?.47:.35))
  drehen()
 })
 function ende(e){
  if(!griff||griff.p!==e.pointerId)return
  const g=griff
  griff=null
  if(!g.zieht)return
  feld.classList.remove('zieht')
  gezogen=performance.now()
  if(e.type!=='pointerup'){wahl(g.ziel,false);return}
  const dx=e.clientX-g.x,nah=Math.round(ziel)
  wahl(nah===g.ziel&&Math.abs(dx)>Math.min(44,w*.086)?g.ziel-Math.sign(dx):nah)
 }
 for(const typ of ['pointerup','pointercancel','lostpointercapture'])feld.addEventListener(typ,ende)
 feld.addEventListener('pointerleave',e=>{
  if(!griff?.zieht)ende(e)
  if(blickX||blickY){blickX=blickY=0;drehen()}
 })
 document.addEventListener('stoffwahl',e=>{
  const k=modelle.find(k=>k.t.id===e.detail.id)
  if(!k||k.farbe===farbnummer(k.t))return
  k.alt.set(k.farbmix)
  k.anteil=0
  k.farbe=farbnummer(k.t)
  k.bild.src=schauseite(k.t)
  if(k.i===aktiv)farbenAnzeigen()
  if(auf)drehen()
 })
 function flach(){
  male=null
  feld.classList.remove('schuhmodell')
  drehen()
 }
 async function starten(){
  if(gestartet||navigator.connection?.saveData||matchMedia('(forced-colors:active)').matches)return
  gestartet=true
  try{
   const {werkstatt}=await import('./schuhwerk.js')
   const zeichne=await werkstatt(canvas,flach)
   if(!zeichne)return
   await Promise.all(schuhe.map(t=>zeichne.hole(t)))
   male=zeichne
   drehen()
  }catch{flach()}
 }
 titel(false)
 mass()
 new ResizeObserver(mass).observe(feld)
 new IntersectionObserver(e=>{
  auf=e.at(-1).isIntersecting
  if(auf)starten()
  drehen()
 },{rootMargin:'240px'}).observe(feld)
 ruhe.addEventListener('change',drehen)
 document.addEventListener('visibilitychange',drehen)
 addEventListener('pageshow',drehen)
}
