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
if('IntersectionObserver' in window){
 const reveal=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
  if(!isIntersecting)return
  reveal.unobserve(target)
  if(!reduced.matches)target.classList.add('seen')
 }),{rootMargin:'0px 0px -4% 0px'})
 for(const el of all('main h2,.legend,.wide,.explain>:last-child,.weiter,footer h2,.talk .mail')){
  if(el.getBoundingClientRect().top>innerHeight*.88&&!el.closest(':target'))reveal.observe(el)
 }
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
