import { farbnummer } from './teile.js'

const begrenze=(x,a,b)=>Math.max(a,Math.min(b,x))
const pi=Math.PI, tau=2*pi
const geraete=new Map()
function einrichten(schuh){
 if(!geraete.has(schuh)){
  const canvas=document.createElement('canvas')
  canvas.setAttribute('aria-hidden','true')
  canvas.className='ansicht modell'
  const reset=()=>{
   geraete.delete(schuh)
   canvas.parentElement?.classList.remove('plastisch')
   canvas.closest('.foto')?.classList.remove('drehbar')
   canvas.remove()
  }
  const renderer=(schuh?import('./schuhwerk.js'):import('./gewebe.js?v=2')).then(async m=>{
   const malen=schuh?await m.werkstatt(canvas,reset):await m.weben(canvas,[],reset,{einzeln:true})
   return malen?{malen,canvas}:null
  }).catch(()=>null)
  geraete.set(schuh,renderer)
 }
 return geraete.get(schuh)
}

// Nur bei Eingabe, Grössenwechsel oder ausklingender Bewegung zeichnen.
// Feder und Dämpfer laufen in kleinen Zeitschritten unabhängig von der Bildrate.
export function anprobe(rahmen,t,seite,ruhe,seiteZeigen){
 const foto=rahmen.closest('.foto')
 let zu=false,bereit=false,aktiv=true,unstetig=false,frame=0,zeit=0,w,h,malen,canvas,griff
 const schuh=!!t.schuh
 const wunsch=i=>schuh?[.23,pi,0,0][i]:i*pi
 const neigung=i=>schuh?[.16,.16,pi/2,-pi/2][i]:0
 let kipp=neigung(seite),vKipp=0,schuhbreite=0,schuhmitte=0
 let ziel=wunsch(seite),geschwindigkeit=0,impuls=0,sw=0,drall=0
 let letzterStand=seite
 const pose={t,x:0,y:0,b:0,l:0,a:ziel,kipp,roll:0,schwung:0,verzug:0,farbmix:new Float32Array(schuh?30:4)}
 const szene=[pose]
 let n=farbnummer(t),stoff=t.farben[n]
 pose.farbmix.set(schuh?stoff.palette:[...stoff.rgb,n?1:0])
 const alt=new Float32Array(pose.farbmix)
 let anteil=1
 function messen(){
  if(zu)return
  w=rahmen.clientWidth;h=rahmen.clientHeight
  const oben=Math.min(w*.105,h*.115,86),unten=Math.min(101,h*.21)
  const breite=t.hose?(t.id==='werft'?.55:.589):1
  pose.l=Math.min((h-oben-unten)*.972,w*.825/breite)
  pose.b=pose.l*breite
  pose.x=w/2
  pose.y=oben+Math.max(0,(h-oben-unten-pose.l)*.46)
  if(schuh){
   schuhbreite=Math.min(w*.864,(h-unten-oben)*1.84)
   schuhmitte=(h-unten+oben)*.5
  }
  zeichne()
 }
 const beobachter=new ResizeObserver(messen)
 function anhalten(){
  if(frame)cancelAnimationFrame(frame)
  frame=zeit=0
 }
 function zeichne(){
  if(zu||!bereit||!aktiv||frame||document.hidden)return
  frame=requestAnimationFrame(bild)
 }
 function bild(jetzt){
  frame=0
  if(zu||!aktiv||!bereit||document.hidden||!w||!h)return
  const dt=zeit?begrenze((jetzt-zeit)/1000,.001,.042):1/60
  zeit=jetzt
  const fix=ruhe.matches
  if(fix){
   pose.a=ziel
   pose.kipp=kipp;vKipp=0
   geschwindigkeit=impuls=sw=drall=pose.schwung=pose.verzug=0
  }else{
   const schritte=Math.ceil(dt/.005),d=dt/schritte
   for(let i=0;i<schritte;i++){
    // Beim Loslassen bleibt der Handimpuls erhalten. Bei den zwei festen
    // Ansichten führt eine kritisch gedämpfte Feder zur genauen Endposition.
    if(!griff&&Math.abs(impuls)>.012){
     ziel+=impuls*d
     impuls*=Math.exp(-5.8*d)
    }else impuls=0
    const rate=griff?45:15.8
    geschwindigkeit+=((ziel-pose.a)*rate*rate-geschwindigkeit*rate*1.93)*d
    pose.a+=geschwindigkeit*d
    if(schuh){
     vKipp+=((kipp-pose.kipp)*242-vKipp*29)*d
     pose.kipp+=vKipp*d
    }
    sw+=(-pose.schwung*115-sw*13-geschwindigkeit*.76)*d
    pose.schwung=begrenze(pose.schwung+sw*d,-.052,.052)
    drall+=(-pose.verzug*134-drall*13-geschwindigkeit*(t.hose?3.25:4.45))*d
    pose.verzug=begrenze(pose.verzug+drall*d,-.38,.38)
   }
  }
  if(anteil<1){
   anteil=fix?1:Math.min(1,anteil+dt/.27)
   const u=anteil*anteil*(3-2*anteil)
   for(let k=0;k<alt.length;k++){
    const wert=schuh?stoff.palette[k]:k===3?(n?1:0):n?stoff.rgb[k]:alt[k]
    pose.farbmix[k]=alt[k]+(wert-alt[k])*u
   }
  }
  const weiter=Math.abs(kipp-pose.kipp)>.0008||Math.abs(vKipp)>.008||!!impuls||Math.abs(ziel-pose.a)>.0009||Math.abs(geschwindigkeit)>.008||Math.abs(pose.schwung)>.0003||Math.abs(pose.verzug)>.0009||Math.abs(drall)>.008||anteil<1
  if(!weiter){
   pose.a=ziel
   pose.kipp=kipp;vKipp=0
   pose.schwung=pose.verzug=geschwindigkeit=drall=sw=0
   zeit=0
  }
  if(schuh){
   const winkel=Math.abs(Math.sin(pose.kipp))
   // Beim Kippen ist die Spitze am weitesten vom Mittelpunkt entfernt.
   // Den Radius so wählen, dass die Schuhe auch in kurzen Fenstern Platz haben.
   const hoehe=.51+.46*winkel*Math.abs(Math.sin(pose.a))
   pose.b=Math.min(schuhbreite,h*.755/hoehe)
   pose.y=schuhmitte
   pose.roll=pose.schwung-.026*Math.cos(pose.kipp)
  }
  if(!malen(w,h,szene))return
  if(!rahmen.classList.contains('plastisch')){
   rahmen.classList.add('plastisch')
   foto.classList.add('drehbar')
  }
  if(unstetig){
   const aktuell=schuh&&Math.abs(kipp)>.8?kipp>0?2:3:Math.cos(pose.a)<0?1:0
   if(aktuell!==letzterStand){letzterStand=aktuell;seiteZeigen(aktuell)}
  }
  if(weiter)zeichne()
 }
 function farbe(){
  n=farbnummer(t)
  stoff=t.farben[n]
  alt.set(pose.farbmix)
  if(!schuh&&!alt[3]&&n)alt.set(stoff.rgb)
  anteil=0
  zeichne()
 }
 function anzeigen(i){
  aktiv=schuh||i<2
  if(!aktiv){anhalten();griff=null;foto.classList.remove('drehbar');return}
  letzterStand=i
  unstetig=false
  if(bereit)foto.classList.add('drehbar')
  kipp=neigung(i)
  const rest=wunsch(i)
  ziel=rest+Math.round((pose.a-rest)/tau)*tau
  if(ziel-pose.a< -pi+.002)ziel+=tau
  impuls=0
  zeichne()
 }
 function greifen(x,y,p){
  if(!bereit||!aktiv||zu)return false
  griff={x,y,p,start:pose.a,weg:0,letztesX:x,v:0,beginn:performance.now()}
  return true
 }
 function ziehen(e){
  if(e.pointerId!==griff?.p)return false
  const dx=e.clientX-griff.x
  if(!griff.weg){
   if(Math.abs(dx)<5||Math.abs(dx)<Math.abs(e.clientY-griff.y)*1.15)return false
   if(rahmen.hasPointerCapture?.(e.pointerId)===false&&e.isTrusted)rahmen.setPointerCapture(e.pointerId)
   rahmen.classList.add('gegriffen')
   griff.weg=1
   unstetig=true
   impuls=0
  }
  const jetzt=performance.now(),faktor=pi/Math.max(w*.55,196)
  const tempo=faktor*(e.clientX-griff.letztesX)*1000/Math.max(6,jetzt-griff.beginn)
  griff.v=griff.v*.58+begrenze(tempo,-14,14)*.42
  griff.beginn=jetzt
  griff.letztesX=e.clientX
  ziel=griff.start+dx*faktor
  zeichne()
  return true
 }
 function frei(e){
  if(!griff||e&&e.pointerId!==griff.p)return false
  const hatSichBewegt=!!griff.weg
  if(hatSichBewegt){
   impuls=e?.type==='pointerup'&&!ruhe.matches&&performance.now()-griff.beginn<74?griff.v*.68:0
   rahmen.classList.remove('gegriffen')
   zeichne()
  }
  griff=null
  return hatSichBewegt
 }
 function sichtbar(){
  if(document.hidden){frei();anhalten()}
  else zeichne()
 }
 async function laden(){
  if(navigator.connection?.saveData||matchMedia('(forced-colors:active)').matches)return
  const gpu=await einrichten(schuh)
  if(!gpu||zu)return
  ;({malen,canvas}=gpu)
  await malen.hole(t)
  if(zu)return
  rahmen.append(canvas)
  bereit=true
  if(!ruhe.matches&&aktiv){
   pose.a=ziel+(schuh?.42:-.44)
   pose.verzug=-.12
  }
  messen()
  beobachter.observe(rahmen)
 }
 function schliessen(){
  zu=true
  bereit=false
  anhalten()
  beobachter.disconnect()
  document.removeEventListener('visibilitychange',sichtbar)
  ruhe.removeEventListener('change',zeichne)
  if(canvas?.parentNode===rahmen)canvas.remove()
 }
 document.addEventListener('visibilitychange',sichtbar)
 ruhe.addEventListener('change',zeichne)
 laden().catch(()=>{if(!zu)schliessen()})
 return {greifen,ziehen,frei,farbe,anzeigen,schliessen}
}
