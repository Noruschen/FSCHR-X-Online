import '../../src/js/fall/bildreihe.js'
import {ruhe} from '../../src/js/ruhe.js'

const szene=document.querySelector('.fx.bs-szene')
const tier=szene.querySelector('.bs-tier')
const bild=tier.querySelector('.bs-foto')
const steuer=szene.querySelector('.bs-spielen')
const hinweis=document.querySelector('[data-flugtext]')
const leinwand=document.createElement('canvas')
leinwand.width=leinwand.height=700
leinwand.setAttribute('aria-hidden','true')
const weich=t=>(t=Math.min(1,Math.max(t,0)),t*t*(3-2*t))
let modell,anfang=0,id=0,bereit=false,sichtbar=false,einmal=true,laedt
function lagen(){
 const ruhig=ruhe.matches
 steuer.hidden=ruhig||!bereit
 hinweis.textContent=steuer.hidden?'Drei Honigsorten':id?'Flug anhalten':'Biene antippen'
 if(!steuer.hidden)steuer.setAttribute('aria-label',id?'Bienenflug anhalten':'Bienenflug starten')
}
function sitzen(){
 cancelAnimationFrame(id)
 id=0;anfang=0
 bild.hidden=false
 leinwand.remove()
 tier.style.removeProperty('--schatten')
 lagen()
}
function fliegen(t){
 if(!anfang)anfang=t
 const s=(t-anfang)/3650
 if(s>=1||ruhe.matches||!sichtbar||document.hidden){sitzen();return}
 const klein=szene.clientWidth<szene.clientHeight
 const f=weich((s-.008)/.186)-weich((s-.769)/.231)
 const mitte=weich((s-.131)/.33)-weich((s-.481)/.339)
 const ausflug=Math.sin(Math.PI*s)
 const a=ausflug*ausflug
 const x=klein?-.24*mitte+.09*Math.sin(s*2*Math.PI):-.74*mitte+.21*Math.sin(s*2*Math.PI)
 const y=-f*(klein?.278:.405)-.074*Math.sin(Math.PI*2*s)*a
 const winkel=-.216+.27*f-.146*Math.sin(2*Math.PI*s)*f
 const blick=1-1.75*weich((s-.15)/.2)+1.75*weich((s-.52)/.22)
 const z=1+.29*mitte
 modell.bild({zeit:t/1000,blick,neigung:winkel,landung:1-f})
 leinwand.style.transform='translate3d('+x*100+'%,'+y*100+'%,0) scale('+z+')'
 tier.style.setProperty('--schatten',String(.87*(1-f)))
 id=requestAnimationFrame(fliegen)
}
function starten(){
 if(!bereit||ruhe.matches||id||!sichtbar||document.hidden)return
 einmal=false
 tier.append(leinwand)
 bild.hidden=true
 fliegen(performance.now())
 lagen()
}
async function laden(){
 if(!laedt)laedt=import('../../live/bee-smart/flug/biene.js').then(mod=>mod.biene(leinwand))
 try{
  modell=await laedt
  if(einmal&&sichtbar&&!ruhe.matches)await document.activeViewTransition?.finished?.catch(()=>{})
  bereit=true
  if(einmal)starten()
  lagen()
 }catch{sitzen()}
}
steuer.addEventListener('click',()=>{if(id)sitzen();else starten()})
new IntersectionObserver(e=>{
 sichtbar=e.at(-1).isIntersecting
 if(!sichtbar)sitzen()
 else if(!ruhe.matches)laden()
},{threshold:.18}).observe(szene)
ruhe.addEventListener('change',()=>{sitzen();if(!ruhe.matches&&sichtbar)laden()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)sitzen()})
addEventListener('pagehide',sitzen)
