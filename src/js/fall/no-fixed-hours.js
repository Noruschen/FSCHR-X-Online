import './bildreihe.js'
import {ruhe} from '../ruhe.js'

const flaeche=document.querySelector('.nfh-stage')
const punkte=flaeche.querySelector('.nfh-motive')
const ausschnitt=flaeche.querySelector('#nfh-detail')
const text=document.querySelector('[data-nfh-hinweis] b')
const zurueck=ausschnitt.querySelector('button')
let offen, lauf=0
const bilder=[...ausschnitt.querySelectorAll('figure')]
const hinweis='Stickerei ansehen'
text.textContent=hinweis
punkte.hidden=false

function schliessen(){
 lauf++
 ausschnitt.hidden=true
 punkte.inert=false
 text.textContent=hinweis
 if(offen){
  offen.setAttribute('aria-expanded','false')
  offen.focus({preventScroll:true})
  offen=null
 }
}
async function ansehen(button) {
 const ticket=++lauf
 const motiv=bilder[Number(button.dataset.stich)]
 const foto=motiv.querySelector('img')
 foto.loading='eager'
 text.textContent='Detail laden …'
 try{await foto.decode()}catch{if(lauf===ticket)text.textContent='Detail nicht verfügbar';return}
 if(lauf!==ticket)return
 offen=button
 button.setAttribute('aria-expanded','true')
 bilder.forEach(e=>e.hidden=e!==motiv)
 text.textContent=motiv.querySelector('strong').textContent
 ausschnitt.hidden=false
 punkte.inert=true
 zurueck.focus({preventScroll:true})
 if(ruhe.matches)return
 const r=button.getBoundingClientRect(),b=flaeche.getBoundingClientRect()
 const start='circle(16px at '+(r.x+r.width/2-b.x)+'px '+(r.y+r.height/2-b.y)+'px)'
 ausschnitt.animate([{clipPath:start},{clipPath:'circle(145% at 50% 50%)'}],{duration:540,easing:'cubic-bezier(.58,.1,.16,1)'})
 foto.animate([{scale:1.06},{scale:1}],{duration:880,easing:'ease-out'})
}
for(const button of punkte.querySelectorAll('button')){
 button.addEventListener('click',()=>ansehen(button))
}
zurueck.addEventListener('click',schliessen)
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&offen&&!document.querySelector('dialog[open]'))schliessen()
})
