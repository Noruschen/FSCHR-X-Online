(()=>{
const one=(s,r=document)=>r.querySelector(s),all=(s,r=document)=>[...r.querySelectorAll(s)]
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
// Keep native history restoration immediate. Smooth scrolling is for in-page links only.
document.addEventListener('click',e=>{
 document.documentElement.classList.toggle('sanft',!!e.target.closest('a[href^="#"]:not(.skip)'))
},true)
addEventListener('pagehide',()=>document.documentElement.classList.remove('sanft'))
addEventListener('scrollend',()=>document.documentElement.classList.remove('sanft'))
// Preload only the small destination document on intent. The same photo is
// already in the browser cache and an ordinary link still handles navigation.
if(!navigator.connection?.saveData){
 const fetched=new Set()
 for(const link of all('a[data-work]')){
  function prepare(){
   if(fetched.has(link.href))return
   const hint=document.createElement('link')
   hint.rel='prefetch';hint.as='document';hint.href=link.href
   document.head.append(hint)
   fetched.add(link.href)
  }
  for(const event of ['pointerenter','focus','touchstart'])link.addEventListener(event,prepare,{once:true,passive:true})
 }
}
const door=one('.tuer')
if(door){
 const label=one('span',door),painting=one('.raum img',door)
 function show(inside){
  door.dataset.offen=String(inside)
  label.textContent=inside?'Zurück zum Garten':'Galerie betreten'
 }
 door.disabled=false
 door.onclick=()=>{
  if(door.dataset.offen==='true'){show(false);return}
  if(painting.complete&&painting.naturalWidth){show(true);return}
  painting.loading='eager'
  label.textContent='Galerie lädt …'
  painting.decode().then(()=>show(true),()=>{label.textContent='Erneut versuchen'})
 }
 door.addEventListener('keydown',e=>{if(e.key==='Escape')show(false)})
}
const lens=one('.lupe')
if(lens){
 const trigger=one('.zoom'),label=trigger.textContent
 trigger.hidden=lens.disabled=false
 const change=()=>{
  const open=lens.getAttribute('data-zoom')!=='true'
  lens.querySelector('canvas')?.style.setProperty('opacity','0')
  lens.setAttribute('data-zoom',open)
  lens.setAttribute('aria-label',open?'Ganzes Bild zeigen':'Käfer vergrössern')
  trigger.textContent=open?'Ganzes Bild zeigen':label
  if(open&&innerWidth<800)lens.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'})
 }
 trigger.onclick=change
 lens.onclick=change
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&lens.dataset.zoom==='true')change()})
}
const film=one('.explain video')
if(film){
 if(one('.druckhaus')){
  const portrait=matchMedia('(max-aspect-ratio:4/5)')
  const poster=film.poster
  function adapt(){
   // Never discard the current frame or playhead when the screen rotates mid-film.
   if(!film.paused||film.currentTime>0)return
   film.poster=portrait.matches?'../bilder/studio-mobil.webp':poster
  }
  adapt()
  portrait.addEventListener('change',()=>{
   if(!film.paused||film.currentTime>0)return
   adapt()
   film.load()
  })
 }
 const play=one('.ride'),label=play.textContent
 play.hidden=false
 play.onclick=()=>{
  if(film.paused){film.play().catch(()=>film.focus());film.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'})}
  else film.pause()
 }
 film.onplay=()=>play.textContent='Pause'
 film.onloadedmetadata=()=>film.style.aspectRatio=film.videoWidth+'/'+film.videoHeight
 film.onemptied=()=>film.style.removeProperty('aspect-ratio')
 film.onpause=()=>play.textContent=film.ended?'Noch einmal ansehen':film.currentTime?'Weiter ansehen':label
 film.onended=()=>play.textContent='Noch einmal ansehen'
 if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{if(!e.isIntersecting)film.pause()}).observe(film)
}
const range=one('.range')
if(range){
 range.hidden=one('.levels').hidden=false
 function split(){
 range.parentNode.style.setProperty('--at',range.value+'%')
 const w=range.clientWidth,x=w*range.valueAsNumber/100
 range.parentNode.style.setProperty('--grip',Math.max(23-x,Math.min(0,w-23-x))+'px')
 range.setAttribute('aria-valuetext',range.value+' Prozent Skizze')
 }
 range.oninput=split;split()
 new ResizeObserver(split).observe(range)
 let count=0
 all('[data-level]').forEach(b=>b.onclick=async()=>{
  const n=++count,pic=one('.floor img')
  const img=new Image();img.src='../bilder/'+b.dataset.level+'.webp'
  try{await img.decode()}catch{return}
  if(n!==count)return
  pic.src=img.src;pic.alt=b.textContent+' des Druckhauses'
  all('[data-level]').forEach(i=>i.setAttribute('aria-pressed',i===b))
  if(!reduced.matches)pic.animate([{opacity:.6,transform:'scale(.992)'},{opacity:1,transform:'none'}],{duration:290,easing:'ease-out'})
 })
}
const clips=all('.gross.druckhaus .shot')
function lowerFloor(){if(location.hash==='#unten')one('[data-level="unten"]')?.click()}
if(range){lowerFloor();addEventListener('hashchange',lowerFloor)}
if('IntersectionObserver' in window){
 const reveal=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
  if(!isIntersecting)return
  reveal.unobserve(target)
  if(!reduced.matches)target.classList.add('seen')
 }),{rootMargin:'0px 0px -4% 0px'})
 for(const el of all('main h2,.legend,.portrait,.wide,.pair,.explain>:last-child,.weiter,.studienkopf p,footer h2,.talk .mail')){
  if(el.getBoundingClientRect().top>innerHeight*.88&&!el.closest(':target'))reveal.observe(el)
 }
}
const inView=new Set()
let frame=0
function shift(){
 frame=0
 for(const clip of inView){
  const r=clip.getBoundingClientRect()
  const progress=Math.max(0,Math.min(1,(innerHeight*.83-r.top)/Math.min(innerHeight*.48,r.height*.58)))
  const opened=reduced.matches?1:progress*progress*(3-2*progress)
  clip.style.setProperty('--lift',opened.toFixed(3))
  const template=one('template',clip)
  if(template&&!reduced.matches&&opened<1){
   const roof=template.content.firstElementChild
   roof.loading='eager'
   template.replaceWith(roof)
  }
 }
}
function requestShift(){if(!frame&&inView.size)frame=requestAnimationFrame(shift)}
if(clips.length&&'IntersectionObserver' in window){
 const watch=new IntersectionObserver(entries=>{
  for(const e of entries)e.isIntersecting?inView.add(e.target):inView.delete(e.target)
  requestShift()
 })
 clips.forEach(c=>watch.observe(c))
 addEventListener('scroll',requestShift,{passive:true})
 addEventListener('resize',requestShift);reduced.addEventListener('change',requestShift)
}
for(const details of all('details')){
 const head=one('summary',details),body=one('div',details)
 let anim
 head.addEventListener('click',e=>{
  if(reduced.matches||!body.animate)return
  e.preventDefault()
  const want=anim?!details.classList.contains('opening'):!details.open
  const start=details.open?body.getBoundingClientRect().height:0
  anim?.cancel()
  details.open=true
  details.classList.toggle('opening',want)
  const h=body.scrollHeight
  anim=body.animate([{height:start+'px',opacity:start/h},{height:(want?h:0)+'px',opacity:want?1:0}],
    {duration:want?340:235,easing:'cubic-bezier(.21,.79,.25,1)'})
  anim.onfinish=()=>{details.open=want;details.classList.remove('opening');anim=null}
 })
}
})()
