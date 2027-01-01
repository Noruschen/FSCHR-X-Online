import {seitenende} from '../../src/js/seitenende.js'
import {ernten} from './ernte.js'
import {drehscheibe} from './glas.js'
import {einkaufen} from './korb.js'
const q=s=>document.querySelector(s),alle=s=>Array.from(document.querySelectorAll(s))
const leise=matchMedia('(prefers-reduced-motion:reduce)')
const wurzel=document.documentElement
const kopf=q('header'), laden=q('#honig'), menue=q('#menue'), rezept=q('#rezept')
const pause=q('[data-pause]')
const projekt=q('.zur-studie')
if(document.referrer&&new URL(document.referrer).pathname===new URL(projekt.href).pathname&&new URL(document.referrer).origin===location.origin)projekt.hidden=false
let gestoppt=leise.matches
let flug
const ruhig=()=>gestoppt||leise.matches
const glas=drehscheibe(ruhig)
let fest=false,grenze=kopf.offsetHeight*.28
new ResizeObserver(()=>{grenze=kopf.offsetHeight*.28;seitenstand()}).observe(kopf)
function seitenstand(){
 if(!flug&&gestoppt)q('.steuerung').hidden=scrollY>laden.offsetTop-kopf.offsetHeight-30
 const neu=scrollY>grenze
 if(fest!==neu){fest=neu;kopf.classList.toggle('fest',neu)}
}
addEventListener('scroll',seitenstand,{passive:true})
function zeigeStop(){
 pause.classList.toggle('still',gestoppt)
 const name=gestoppt?'Flug starten':'Flug anhalten'
 pause.setAttribute('aria-label',name)
 pause.querySelector('span').textContent=name
}
function bewegen(){
 gestoppt=!gestoppt
 zeigeStop()
 if(gestoppt)glas.pause()
 if(!flug&&!gestoppt){flugStart();return}
 flug?.aendern()
}
pause.addEventListener('click',bewegen)
leise.addEventListener('change',()=>{
 gestoppt=!leise.matches
 bewegen()
})
function oeffnen(d){
 for(const modal of alle('dialog[open]'))if(d!==modal)modal.close()
 if(!d.open)d.showModal()
 glas.pause()
 flug?.aendern()
}
for(const dialog of alle('dialog')){
 const ausserhalb=e=>{
  const r=dialog.getBoundingClientRect()
  return e.clientX<r.left||e.clientX>=r.right||e.clientY<r.top||e.clientY>=r.bottom
 }
 let hintergrund=false
 dialog.addEventListener('pointerdown',e=>{hintergrund=ausserhalb(e)})
 dialog.addEventListener('click',e=>{
  if(e.target.closest('[data-zu]')||hintergrund&&ausserhalb(e))dialog.close()
  hintergrund=false
 })
 dialog.addEventListener('close',()=>flug?.aendern())
}
q('[data-menue]').addEventListener('click',()=>oeffnen(menue))
menue.addEventListener('click',e=>{if(e.target.closest('a'))menue.close()})
matchMedia('(min-width:761px)').addEventListener('change',e=>{if(e.matches&&menue.open)menue.close()})

let aktuelle='bluete'
const wahl=alle('[data-wahl]')
function waehlen(id){
 if(!ernten.some(w=>w.id===id))return
 const anders=aktuelle!==id
 for(const k of wahl)k.setAttribute('aria-pressed',String(k.dataset.wahl===id))
 for(const el of alle('[data-ernte]')){
  el.hidden=el.dataset.ernte!==id
  if(!el.hidden&&anders&&!ruhig()&&el.animate)
   el.animate([{transform:'translateY(6px)',opacity:.4},{transform:'none',opacity:1}],{duration:270,easing:'ease-out'})
 }
 aktuelle=id
 laden.dataset.sorte=id
 glas.waehlen(id)
 flug?.messen()
}
function zurSorte(id,scroll){
 waehlen(id)
 if(location.hash!=='#'+id){
  const methode=ernten.some(w=>location.hash==='#'+w.id)?'replaceState':'pushState'
  history[methode](null,'','#'+id)
 }
 if(scroll){
  if(scroll==='fokus')q('[data-wahl="'+id+'"]').focus({preventScroll:true})
  laden.scrollIntoView({block:'start',behavior:ruhig()?'instant':'smooth'})
 }
}
for(const k of wahl){
 k.addEventListener('click',()=>zurSorte(k.dataset.wahl,false))
 k.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
  e.preventDefault()
  const i=e.key==='Home'?0:e.key==='End'?2:(wahl.indexOf(k)+(e.key==='ArrowLeft'?2:1))%3
  wahl[i].focus({preventScroll:true})
  zurSorte(wahl[i].dataset.wahl,false)
 })
}
function kochen(id){
 const w=ernten.find(w=>w.id===id)
 if(!w)return
 const anleitung=document.getElementById('rezept-'+w.id)
 const bild=anleitung.parentElement.querySelector('img').cloneNode()
 bild.loading='eager'
 const text=anleitung.cloneNode(true)
 text.removeAttribute('id')
 rezept.querySelector('.kochbuch').replaceChildren(bild,text)
 rezept.setAttribute('aria-label','Rezept für '+w.rezept)
 oeffnen(rezept)
 rezept.querySelector('.kochbuch').scrollTop=0
}
document.addEventListener('click',e=>{
 if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return
 const gericht=e.target.closest('[data-rezept]')
 if(gericht){
  e.preventDefault()
  kochen(gericht.dataset.rezept)
  return
 }
 const a=e.target.closest('a[href^="#"]')
 if(!a)return
 const id=a.hash.slice(1)
 if(!ernten.some(w=>w.id===id))return
 e.preventDefault()
 if(rezept.open)rezept.close()
 zurSorte(id,e.detail===0?'fokus':true)
})
function adresse(){
 const id=location.hash.slice(1)
 if(id.startsWith('rezept-'))kochen(id.slice(7))
 if(!ernten.some(w=>w.id===id))return
 waehlen(id)
 laden.scrollIntoView({behavior:'instant'})
}
addEventListener('hashchange',adresse)
einkaufen(oeffnen)
for(const artikel of alle('[data-ernte]'))artikel.removeAttribute('id')
waehlen(aktuelle)
wurzel.classList.add('bereit')
zeigeStop()
seitenstand()
adresse()
async function flugStart(){
 if(flug||gestoppt)return
 try{
  const {begleiten}=await import('./reise.js'+new URL(import.meta.url).search)
  flug=await begleiten({ruht:()=>gestoppt,dreht:glas.bewegt})
  wurzel.classList.add('aktivflug')
  flug.aendern()
 }catch{
  // Stilles Titelbild und alle Bedienelemente des Ladens bleiben verfügbar.
  wurzel.classList.remove('aktivflug')
  q('.steuerung').hidden=true
  q('.flieger').hidden=true
 }
}
if(gestoppt)seitenstand()
else flugStart()

seitenende()
