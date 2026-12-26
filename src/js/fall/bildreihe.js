import {ruhe} from '../ruhe.js'

// Mit und ohne JavaScript führen die drei Verweise zu denselben Bilddateien.
const dialog=document.querySelector('.bildansicht')
if(dialog?.showModal){
 const links=[...document.querySelectorAll('.bildfolge [data-druck]')]
 // WebKit verwirft einen laufenden Ladevorgang, wenn sich das erste
 // versteckte Bild beim Öffnen von lazy auf sichtbar ändert.
 const foto=new Image(),text=dialog.querySelector('[role="status"]')
 let index=0,anfang,sprung=0,bewegung
 // WebKit kann beim Öffnen und Schliessen per Touch den Tastaturfokus
 // anzeigen. Der Fokus selbst bleibt erhalten, auch beim Wechsel zur Tab-Taste.
 const zeiger=ja=>document.documentElement.toggleAttribute('data-bildzeiger',ja)
 document.addEventListener('pointerdown',()=>zeiger(true),{capture:true,passive:true})
 document.addEventListener('keydown',e=>{if(e.key==='Tab'||e.key==='Enter'||e.key===' '||e.key.startsWith('Arrow'))zeiger(false)},true)
 function anzeigen(n,richtung=0){
  const nr=++sprung
  index=(n+links.length)%links.length
  const link=links[index],original=link.querySelector('img')
  const beschriftung=link.querySelector('span').textContent.trim()
  const wechseln=()=>{
   if(nr!==sprung||(richtung&&!dialog.open))return
   bewegung?.cancel()
   foto.width=Number(original.getAttribute("width"))
   foto.height=Number(original.getAttribute("height"))
   if(foto.src!==link.href)foto.src=link.href
   foto.alt=original.alt
   if(!foto.isConnected)dialog.prepend(foto)
   text.textContent=beschriftung+'  ·  '+(index+1)+' / '+links.length
   if(!dialog.open)dialog.showModal()
   if(!ruhe.matches&&richtung){
    bewegung=foto.animate([{opacity:.64,transform:'translateX('+richtung*10+'px)'},{opacity:1,transform:'none'}],{duration:195,easing:'ease-out'})
   }
  }
  if(!richtung){wechseln();return}
  // Erst wechseln, wenn das nächste Bild angezeigt werden kann.
  const neu=new Image()
  neu.src=link.href
  neu.decode().then(wechseln,wechseln)
 }
 links.forEach((link,n)=>{
  link.setAttribute('aria-haspopup','dialog')
  link.addEventListener('click',e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button)return
   e.preventDefault()
   anzeigen(n)
  })
 })
 function weiter(d){anzeigen(index+d,d)}
 dialog.addEventListener('click',e=>{
  const knopf=e.target.closest('button')
  if(e.target===dialog||knopf?.hasAttribute('data-ende-bild'))dialog.close()
  else if(knopf?.hasAttribute('data-blatt'))weiter(Number(knopf.dataset.blatt))
 })
 const tasten=[...dialog.querySelectorAll('button')]
 dialog.addEventListener('keydown',e=>{
  if(!dialog.open||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return
  // In WebKit kann Tab bei Standardtastatureinstellungen alle Knöpfe
  // überspringen. Nur im offenen, modalen Fenster die drei Tasten durchgehen.
  if(e.key==='Tab'){
   e.preventDefault()
   const i=tasten.indexOf(document.activeElement)
   const naechste=i<0?(e.shiftKey?tasten.length-1:0):(i+tasten.length+(e.shiftKey?-1:1))%tasten.length
   tasten[naechste].focus()
   return
  }
  if(!['ArrowRight','ArrowLeft'].includes(e.key))return
  e.preventDefault()
  weiter(e.key==='ArrowRight'?1:-1)
 })
 foto.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.pointerType==='mouse'){anfang=null;return}
  anfang={id:e.pointerId,x:e.clientX,y:e.clientY}
  foto.setPointerCapture(e.pointerId)
 })
 foto.addEventListener('pointerup',e=>{
  if(anfang?.id!==e.pointerId)return
  const x=e.clientX-anfang.x,y=e.clientY-anfang.y
  anfang=null
  if(Math.abs(x)>44&&Math.abs(x)>Math.abs(y)*1.35)weiter(x<0?1:-1)
 })
 foto.addEventListener('pointercancel',()=>{anfang=null})
 dialog.addEventListener('close',()=>{sprung++;anfang=null;bewegung?.cancel()})
}
