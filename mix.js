import {ruhe} from './src/js/ruhe.js'

// Keep the work links and the text usable even if the GPU is unavailable.
const one=(s,root=document)=>root.querySelector(s)
const contrast=matchMedia('(forced-colors: active)')
const intro=one('.teich')
const quietButtons=document.querySelectorAll('[data-bewegung]')
function state(){
 for(const button of quietButtons){
  const label=ruhe.matches?'Bewegung einschalten':'Bewegung anhalten'
  button.setAttribute('aria-label',label)
  button.title=label
 }
}
state()
ruhe.addEventListener('change',state)
for(const button of quietButtons)button.addEventListener('click',()=>ruhe.setze(!ruhe.matches))
function near(node,fn,margin=400){
 if(!node)return
 if(!('IntersectionObserver'in window)){fn(node);return}
 const io=new IntersectionObserver(entries=>{
  if(!entries.some(e=>e.isIntersecting))return
  io.disconnect()
  fn(node)
 },{rootMargin:margin+'px'})
 io.observe(node)
}
function swimmingBox(W,H,L){
 const r=intro.getBoundingClientRect()
 const bounds=selector=>{
  const b=one(selector,intro).getBoundingClientRect()
  return [(b.left-r.left)/W,(b.top-r.top)/H,(b.right-r.left)/W,(b.bottom-r.top)/H]
 }
 const title=bounds('h1'),copy=bounds('.weg')
 const text=[title,copy]
 if(matchMedia('(max-width:760px) and (orientation:portrait)').matches){
  const gap=(copy[1]-title[3])*H
  const le=Math.min(W*.81,428,Math.max(175,gap*1.65)),y=(title[3]+copy[1])/2
  const dy=Math.min(.064,Math.max(.01,(gap-le*.38)*.44/H))
  return {laenge:le,feld:[.37,y-dy,.63,y+dy],text,flucht:[.28,y-dy,.72,y+dy],ziel:[.52,y],von:[.73,y+.035,3.28],spiel:.07,schub:.52}
 }
 const y=H<480?.49:.52, x=Math.min(.777,Math.max(.724,(Math.max(title[2],copy[2])+.96)*.5))
 return {laenge:Math.min(W*.40,H*(H<480?.72:.84),820),feld:[x-.084,y-.11,x+.07,y+.08],text,flucht:[x-.15,y-.23,.85,y+.16],ziel:[x,y],von:[x+.131,y+.132,3.64],spiel:.16,schub:.72}
}

async function water(el){
 if(contrast.matches)return
 const canvas=one('.wasser',el), controls=one('.am-wasser',el)
 let pond,visible=true,pressed,prev,resize
 const clock=()=>visible&&!document.hidden&&!ruhe.matches?pond?.los():pond?.halt()
 async function mount(){
  try{
   const [{starteTeich}]=await Promise.all([import('./src/js/teich/teich.js'),document.fonts.load('550 64px Manrope')])
   pond=await starteTeich(canvas,{wurzel:el,ruhig:ruhe.matches,rand:()=>el.clientWidth<780?.125:.19,platz:swimmingBox})
   // The first painted frame already contains the fish, even on a slow first visit.
   pond.standbild(1.85)
   controls.hidden=false
   el.classList.add('an')
   pond.neu()
   clock()
  }catch{
   controls.hidden=true
   el.classList.remove('an')
  }
 }
 await mount()
 if(!pond)return
 const view=new IntersectionObserver(es=>{visible=es.at(-1).isIntersecting;clock()})
 view.observe(el)
 document.addEventListener('visibilitychange',clock)
 window.addEventListener('pageshow',clock)
 window.addEventListener('pagehide',()=>pond.halt())
 ruhe.addEventListener('change',()=>{pond.ruhe(ruhe.matches);pond.neu();clock()})
 const fish=one('.fisch',el)
 function pressedState(){
  if(!ruhe.matches){fish.removeAttribute('aria-pressed');return}
  fish.setAttribute('aria-pressed',String(!!pond.fisch.gerastert))
 }
 ruhe.addEventListener('change',pressedState)
 pressedState()
 const local=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
 const link=e=>e.target.closest('a,button')
 el.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button||link(e))return
  const p=local(e)
  if(e.pointerType==='touch'){pressed={p,id:e.pointerId};return}
  pond.klick(...p)
  pressedState()
 })
 el.addEventListener('pointerup',e=>{
  if(!pressed||pressed.id!==e.pointerId)return
  const p=local(e),d=Math.hypot(pressed.p[0]-p[0],pressed.p[1]-p[1])
  pressed=null
  if(d<10&&!link(e)){pond.klick(...p);pressedState()}
 })
 el.addEventListener('pointercancel',()=>pressed=null)
 el.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'||ruhe.matches||link(e))return
  const p=local(e),now=performance.now()
  if(prev&&now-prev.now<110){
   const v=Math.hypot(p[0]-prev.p[0],p[1]-prev.p[1])
   if(v>1)pond.ziehe(...p,...prev.p,Math.min(.73,v*.023))
  }
  prev={p,now}
 },{passive:true})
 fish.addEventListener('click',()=>{pond.beruehre();pressedState()})
 new ResizeObserver(()=>{clearTimeout(resize);resize=setTimeout(()=>pond.neu(),65)}).observe(el)
 document.fonts.ready.then(()=>pond.neu())
 canvas.addEventListener('teich-weg',()=>{el.classList.remove('an');controls.hidden=true})
 canvas.addEventListener('webglcontextrestored',mount)
}

async function portrait(el){
 if(contrast.matches)return
 try{
  const {blick}=await import('./src/js/start/blick.js')
  const view=await blick(el)
  if(view)one('.still',el).hidden=false
 }catch{/* The photograph is already present in the document. */}
}
if(intro){
 near(intro,water,60)
 near(one('.blick'),portrait)
 near(one('#arbeiten'),()=>import('./vorschau.js'+new URL(import.meta.url).search).catch(()=>{}),180)
}

const movie=one('.mini-film video')
if(movie){
 movie.addEventListener('play',()=>movie.closest('.mini-film').classList.add('playing'))
 new IntersectionObserver(es=>{if(!es.at(-1).isIntersecting)movie.pause()}).observe(movie)
}
