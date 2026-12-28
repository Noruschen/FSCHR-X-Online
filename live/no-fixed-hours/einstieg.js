import { ruhe } from '../../src/js/ruhe.js'

const hero=document.querySelector('.cover')
const hinten=hero.querySelector('.hintergrund')
const block=hero.querySelector('.schriftblock')
const fisch=hero.querySelector('.sticker')
const klein=matchMedia('(max-height:575px)')

// Feste Papierfasern, damit der Übergang auch nach dem Drehen des Handys gleich bleibt.
function kanten(){
 let k=847364
 const r=()=>((k=(k*16807)%2147483647)/2147483647-.5)
 function faser(a,b,tiefe,streu,werte=[]){
  if(!tiefe){werte.push(b);return werte}
  const s=(a+b)/2+r()*streu
  faser(a,s,tiefe-1,streu*.635,werte)
  faser(s,b,tiefe-1,streu*.635,werte)
  return werte
 }
 const rand=faser(25,48,9,92,[25]).map((v,i)=>((i/512)*100).toFixed(2)+'% '+(Math.min(86,Math.max(7,v))+r()*4).toFixed(2)+'%').join(',')
 hero.querySelector('.riss').style.setProperty('--kante','polygon('+rand+',100% 100%,0 100%)')
}

// Streichfolge im 520er-Raster des Schriftzuges. Für die schnelle Fassung
// und ohne JS liegt die fertige Druckvorlage an derselben Position.
const striche=[
 [49,'M16 318 Q48 179 85 124 L113 265 L172 78'],
 [42,'M208 98 Q163 181 155 269'],
 [48,'M308 69 Q212 95 192 211 Q176 306 278 174 L247 153 M237 191 L300 163 L247 278'],
 [40,'M325 83 Q299 146 281 258 M301 170 L390 138 M389 48 L338 262'],
 [48,'M392 108 L517 53 M445 80 L393 253'],
 [47,'M180 293 Q83 290 44 363 Q28 393 83 370 Q194 334 60 447 L18 484'],
 [47,'M175 279 L158 440 L229 301 L230 426 L307 246'],
 [43,'M334 247 L276 438'],
 [52,'M325 447 L380 258 L387 365 L480 219 L439 428'],
 [28,'M16 495 Q147 465 289 457 Q406 443 510 395']
]
async function pinsel(ruhe){
 const bild=hero.querySelector('.schriftzug'), papier=hero.querySelector('.pinsel')
 const zeichen=hero.querySelector('.striche')
 if(ruhe.matches||matchMedia('(forced-colors:active)').matches||window.scrollY>80)return
 const kreide=papier.getContext('2d')
 if(!kreide)return
 const temp=document.createElement('canvas'),spur=temp.getContext('2d')
 if(!spur)return
 bild.style.visibility='hidden'
 zeichen.style.opacity='0'
 const sichtbar=()=>{bild.style.visibility='';zeichen.style.opacity=''}
 try{ await bild.decode() }catch{sichtbar();return}
 if(ruhe.matches || window.scrollY>80){sichtbar();return}
 const px=Math.min(1100,Math.round(bild.clientWidth*Math.min(2,window.devicePixelRatio||1)))
 if(!px){sichtbar();return}
 temp.width=temp.height=papier.width=papier.height=px
 spur.setTransform(px/520,0,0,px/520,0,0)
 spur.lineCap=spur.lineJoin='round'
 let gesamt=0
 const pfade=striche.map(([breite,d])=>{
  const weg=document.createElementNS('http://www.w3.org/2000/svg','path')
  weg.setAttribute('d',d)
  const laenge=weg.getTotalLength(),start=gesamt
  gesamt+=laenge+28
  return {breite,d,laenge,start,pfad:new Path2D(d)}
 })
 // Der schmale Zwischenraum trennt die zwei Zeilen beim Schreiben.
 const oben=new Path2D('M0 0H520V180L467 215 445 225 405 263 382 256 355 249 315 241 282 253 250 291 235 284 207 275 169 269 128 275 96 282 56 305 0 350Z')
 const mitte=new Path2D('M0 518V0H520V393L458 411 403 429 343 439 265 447 190 458 145 466 102 474 37 495Z')
 function mal(t){
  const weg=gesamt*t
  spur.clearRect(0,0,520,520)
  for(const [i,{breite,start,laenge,pfad}] of pfade.entries()){
   if(start>weg)break
   spur.save()
   if(i<5)spur.clip(oben)
   if(i>=5 && i<=8)spur.clip(mitte)
   spur.lineWidth=breite*1.49
   spur.setLineDash(weg>=start+laenge ? []:[Math.max(.1,weg-start),6500])
   spur.stroke(pfad);spur.restore()
  }
  kreide.globalCompositeOperation='copy'
  kreide.drawImage(bild,0,0,px,px)
  kreide.globalCompositeOperation='destination-in'
  kreide.drawImage(temp,0,0)
  zeichen.style.opacity=Math.min(1,Math.max(0,(t-.45)*8))
 }
 const fertig=()=>{papier.hidden=true;bild.style.visibility='';zeichen.style.opacity='';papier.width=papier.height=1}
 const start=performance.now()
 function anim(zeit){
  const t=Math.max(0,(zeit-start)/1280)
  if(t>=1||ruhe.matches||scrollY>innerHeight||document.hidden){fertig();return}
  mal(t)
  papier.hidden=false
  bild.style.visibility='hidden'
  requestAnimationFrame(anim)
 }
 requestAnimationFrame(anim)
}

// Nur die drei Ebenen im sichtbaren Titel bewegen. Kein Eingriff in den Seitenlauf.
let frame=0, anfang=0, hoehe=0, zuletzt=-1
function zeichnen(){
 frame=0
 const h=ruhe.matches||klein.matches||!hoehe ? 0 : Math.min(1,Math.max(0,(scrollY-anfang)/hoehe))
 if(h===zuletzt)return
 zuletzt=h
 hinten.style.transform='translate3d(0,'+(h*18)+'%,0)'
 block.style.transform='translate3d(0,'+(h*6)+'%,0)'
 fisch.style.transform='translate3d(0,'+(-h*54)+'%,0) rotate('+(h*9)+'deg)'
}
function bewegen(){
 if(frame || (zuletzt>=0 && (!hoehe || ruhe.matches || klein.matches)) || (zuletzt===1 && scrollY>=anfang+hoehe))return
 frame=requestAnimationFrame(zeichnen)
}
function messen(){
 hoehe=hero.offsetHeight
 anfang=hero.getBoundingClientRect().top+scrollY-document.querySelector('.mast').offsetHeight
 zuletzt=-1
 bewegen()
}
kanten()
messen()
addEventListener('resize',messen)
addEventListener('pageshow',messen)
addEventListener('hashchange',messen)
addEventListener('scroll',bewegen,{passive:true})
ruhe.addEventListener('change',messen)
if(hoehe)pinsel(ruhe).catch(()=>{
 hero.querySelector('.schriftzug').style.visibility=''
 hero.querySelector('.striche').style.opacity=''
 hero.querySelector('.pinsel').hidden=true
})
