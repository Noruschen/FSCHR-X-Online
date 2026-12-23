// Use the actual header geometry so the mark meets its resting position, even at browser zoom.
(() => {
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const navigation=performance.getEntriesByType('navigation')[0]
 const type=navigation?.type||['navigate','reload','back_forward'][performance.navigation?.type]
 if(reduced.matches||location.hash||scrollY||type==='back_forward'||document.hidden)return
 try{
  if(sessionStorage.getItem('fschr-mix-einstieg')&&type!=='reload')return
  sessionStorage.setItem('fschr-mix-einstieg','1')
 }catch{
  if(document.referrer.startsWith(location.origin+'/'))return
 }
 const root=document.documentElement
 const logo=document.querySelector('header .logo svg')
 const rect=logo.getBoundingClientRect()
 if(!rect.width||!rect.height)return
 const layer=document.createElement('div')
 layer.className='auftakt'
 layer.setAttribute('aria-hidden','true')
 const mark=logo.cloneNode(true)
 const width=Math.min(innerWidth*(innerWidth<=620 ? .77 : .59),innerHeight*1.6,980)
 const height=rect.height*width/rect.width
 const left=(root.clientWidth-width)/2,top=(innerHeight-height)/2
 mark.style.cssText=`width:${width}px;left:${left}px;top:${top}px;--x:${rect.left-left}px;--y:${rect.top-top}px;--s:${rect.width/width}`
 // The foil reflects a narrow sliver of light, then reveals the plain white wordmark.
 mark.insertAdjacentHTML('afterbegin',`<defs><linearGradient id="reflex" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="760" y2="108">
 <stop stop-color="#faf8f4"/><stop offset=".31" stop-color="#faf8f4"/><stop offset=".43" stop-color="#f6c99e"/><stop offset=".50" stop-color="#fffdf4"/>
 <stop offset=".58" stop-color="#d88758"/><stop offset=".74" stop-color="#ffdab9"/><stop offset="1" stop-color="#d2946b"/>
 <animateTransform attributeName="gradientTransform" type="translate" from="-486 0" to="780 0" dur="1.05s" fill="freeze"/>
 </linearGradient></defs>`)
 const foil=document.createElementNS(mark.namespaceURI,'g')
 foil.setAttribute('fill','url(#reflex)')
 for(const group of mark.querySelectorAll(':scope > g')){
  group.removeAttribute('fill')
  foil.append(group)
 }
 mark.append(foil)
 layer.append(mark)
 const events=new AbortController()
 function finish(event){
  if(event?.type!=='animationend')root.style.removeProperty('--start')
  clearTimeout(timeout)
  events.abort()
  layer.remove()
  root.classList.remove('einstieg')
 }
 const timeout=setTimeout(finish,2100)
 const options={signal:events.signal,passive:true}
 const initialWidth=innerWidth,initialHeight=innerHeight
 addEventListener('resize',()=>{if(initialWidth!==innerWidth||initialHeight!==innerHeight)finish()},options)
 for(const event of ['keydown','wheel','touchmove','scroll','pagehide','hashchange'])addEventListener(event,finish,options)
 reduced.addEventListener('change',finish,options)
 layer.addEventListener('click',finish,options)
 layer.addEventListener('animationstart',e=>{
  if(e.animationName==='vorhang')layer.style.pointerEvents='none'
 },options)
 mark.addEventListener('animationend',e=>{if(e.animationName==='anlegen')finish(e)},options)
 root.style.setProperty('--start','1.24s')
 root.classList.add('einstieg')
 document.body.append(layer)
})()
