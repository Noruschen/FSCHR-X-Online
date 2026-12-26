// Erst bei Interesse laden. Ein Klick folgt immer dem eigentlichen Projektlink.
import {ruhe} from './src/js/ruhe.js'

function vorschau(link){
 const bild=link.querySelector('.entwurfsbild')
 const eis=bild.dataset.cover==='firn'
 const hoch=matchMedia(eis?'(max-aspect-ratio:4/5)':'(max-aspect-ratio:78/100)')
 const licht=new Image()
 licht.className='lichtwechsel'
 licht.alt=''
 licht.decoding='async'
 let aktiv=false,timer=0,frame=0,x=.65,y=.42,riss
 function aus(){
  aktiv=false
  clearTimeout(timer)
  cancelAnimationFrame(frame)
  bild.classList.remove('ahnung')
  riss?.classList.remove('sichtbar')
 }
 async function splitter(){
  const {sprungbild,maleSprung}=await import('./src/js/effekte/glas.js')
  if(!aktiv)return
  if(!riss){
   riss=document.createElement('canvas')
   riss.className='riss'
   bild.append(riss)
  }
  const b=bild.clientWidth,h=bild.clientHeight,k=Math.min(devicePixelRatio,1.5)
  riss.width=Math.round(b*k)
  riss.height=Math.round(h*k)
  const stift=riss.getContext('2d')
  stift.scale(k,k)
  const sprung=sprungbild(b,h,b*x,h*y,821,{fein:.64,dicke:5})
  riss.classList.add('sichtbar')
  const start=performance.now()
  function zeichne(t){
   const p=Math.min(1,Math.max(0,t-start)/230)
   stift.clearRect(0,0,b,h)
   maleSprung(stift,sprung,()=>.06*p)
   if(p<1)frame=requestAnimationFrame(zeichne)
   else if(aktiv)timer=setTimeout(()=>riss.classList.remove('sichtbar'),140)
  }
  frame=requestAnimationFrame(zeichne)
 }
 async function an(){
  if(aktiv||ruhe.matches||navigator.connection?.saveData)return
  aktiv=true
  if(['no-fixed-hours','kates-cake'].includes(bild.dataset.cover)){bild.classList.add('ahnung');return}
  const pfad=(eis?'./live/firn/bilder/ring-':'./bilder/wendeplatz-')+(hoch.matches?'hoch':'quer')+'.webp'
  if(licht.getAttribute('src')!==pfad)licht.src=pfad
  if(!licht.isConnected)bild.append(licht)
  try{
   await licht.decode()
   if(!aktiv)return
   if(eis)splitter().catch(()=>riss?.classList.remove('sichtbar'))
   bild.classList.add('ahnung')
  }catch{aus()}
 }
 function merke(e){
  if(e.pointerType==='touch'||aktiv)return
  const r=bild.getBoundingClientRect()
  x=Math.min(.88,Math.max(.36,(e.clientX-r.x)/r.width*.62+.25))
  y=Math.min(.82,Math.max(.15,(e.clientY-r.y)/r.height*.72+.13))
 }
 link.addEventListener('pointerenter',e=>{
  if(e.pointerType==='touch')return
  merke(e)
  clearTimeout(timer)
  timer=setTimeout(an,90)
 })
 link.addEventListener('pointermove',merke,{passive:true})
 link.addEventListener('focus',()=>{if(link.matches(':focus-visible'))an()})
 for(const event of ['blur','pointerleave','pointercancel'])link.addEventListener(event,aus)
 addEventListener('pagehide',aus)
 hoch.addEventListener('change',aus)
 function bereit(){
  aus()
  if(link.matches(':focus-visible')||(matchMedia('(hover:hover)').matches&&link.matches(':hover')))timer=setTimeout(an,90)
 }
 ruhe.addEventListener('change',bereit)
 bereit()
}
// Bee smart hat eine eigene Bewegung in marke.css und braucht kein zweites Bild.
document.querySelectorAll('.work.frei:not(.bee-smart)').forEach(vorschau)
