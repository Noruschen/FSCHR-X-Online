import './bildreihe.js'
// Das im Titelbild gewählte Motiv bleibt auf dem Weg zur Torte erhalten.
const wurzel=document.querySelector('.kc-stage')
const knoepfe=[...wurzel.querySelectorAll('[data-motiv]')]
const bilder=[...wurzel.querySelectorAll('[data-bild]')]
const link=wurzel.querySelector('.kc-foto')
const laden=document.querySelector('.kc-shop'),hinweis=document.querySelector('[data-kc-hinweis]')
const adresse=laden.getAttribute('href')
const aussen=laden.target==='_blank'
const anfang=link.getAttribute('aria-label')
function ziel(id,text){
 const url=id?adresse+'?motiv='+id+'#torte':adresse
 const label=aussen?' bei Kate’s Cakes gestalten (neuer Tab)':' gestalten'
 link.setAttribute('href',url)
 link.setAttribute('aria-label',id?'Motiv «'+text+'»'+label:anfang)
 laden.setAttribute('href',url)
 if(aussen)laden.firstChild.textContent=id?'Torte gestalten':'Website öffnen'
}
const ruhe=matchMedia('(prefers-reduced-motion: reduce)')
let sichtbar=0,folge=0,bewegung,bestaetigt=false
async function zeigen(i){
 const nummer=++folge
 const knopf=knoepfe[i],id=knopf.dataset.motiv
 const text=knopf.getAttribute('aria-label'),neu=bilder[i]
 knoepfe.forEach(t=>t.setAttribute('aria-pressed',String(t===knopf)))
 hinweis.textContent=text
 ziel(id,text)
 neu.loading='eager'
 try{await neu.decode()}catch{
  if(nummer!==folge)return
  neu.loading='lazy'
  knoepfe.forEach((t,j)=>t.setAttribute('aria-pressed',String(j===sichtbar)))
  hinweis.textContent='Foto nicht geladen'
  const alt=knoepfe[sichtbar]
  ziel(bestaetigt?alt.dataset.motiv:null,alt.getAttribute('aria-label'))
  return
 }
 if(nummer!==folge)return
 bewegung?.cancel()
 const alt=sichtbar
 sichtbar=i;bestaetigt=true
 bilder.forEach(b=>{b.hidden=b!==neu;b.removeAttribute('aria-hidden');b.style.removeProperty('z-index')})
 if(alt===i||ruhe.matches||document.documentElement.classList.contains('ruhig'))return
 const vorher=bilder[alt]
 vorher.hidden=false;vorher.setAttribute('aria-hidden','true')
 neu.removeAttribute('aria-hidden')
 neu.style.zIndex='1'
 bewegung=neu.animate([
  {opacity:0,transform:'scale(1.018) translateY(1.2%)'},
  {opacity:1,transform:'scale(1) translateY(0)'}
 ],{duration:430,easing:'cubic-bezier(.2,.7,.2,1)'})
 bewegung.onfinish=()=>{
  if(i===sichtbar){vorher.hidden=true;vorher.removeAttribute('aria-hidden');neu.style.removeProperty('z-index')}
 }
}
for(const [i,b] of knoepfe.entries()){
 b.addEventListener('click',()=>zeigen(i))
 b.addEventListener('keydown',e=>{
  const ziel=({ArrowRight:(i+1)%knoepfe.length,ArrowLeft:(i+knoepfe.length-1)%knoepfe.length,Home:0,End:knoepfe.length-1})[e.key]
  if(typeof ziel!=='number')return
  e.preventDefault()
  knoepfe[ziel].focus({preventScroll:true})
  zeigen(ziel)
 })
}
wurzel.querySelector('.kc-motive').hidden=false
hinweis.textContent='Motiv wählen'
