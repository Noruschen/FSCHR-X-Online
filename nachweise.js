// Ohne Dialogunterstützung folgen die drei Siegel direkt ihrem PDF-Link.
const box=document.querySelector('#weiterbildung')
if(box&&typeof HTMLDialogElement!=='undefined'&&typeof HTMLDialogElement.prototype.showModal==='function'){
 const belege=Array.from(box.querySelectorAll('.beleg'))
 const galerie=box.querySelector('#beleg-vorlage').content.firstElementChild.cloneNode(true)
 const innen=q=>galerie.querySelector(q)
 const schau=box.querySelector('.alle-belege')
 let aktiv=0

 function seite(index){
  aktiv=(index+belege.length)%belege.length
  const a=belege[aktiv],info=a.dataset,bild=a.querySelector('img')
  const titel=innen('#belegtitel')
  titel.textContent=info.titel
  titel.lang=a.querySelector('.beleg-name').lang
  const zeile=innen('.aussteller'),[von,datum]=info.info.split(' · ')
  zeile.textContent=von||'Weiterbildung'
  if(datum){
   const tag=document.createElement('span')
   tag.textContent=datum
   zeile.append(tag)
  }
  const vorschau=innen('.original')
  vorschau.replaceChildren()
  galerie.classList.toggle('mit-bild',!!bild)
  if(bild){
   const kopie=bild.cloneNode()
   kopie.loading='eager'
   kopie.alt=info.titel+' – '+info.info
   kopie.addEventListener('error',()=>galerie.classList.remove('mit-bild'),{once:true})
   vorschau.append(kopie)
  }
  innen('.pdf').href=a.href
  const pruefen=innen('.pruefen')
  pruefen.hidden=!info.pruefen
  if(info.pruefen)pruefen.href=info.pruefen
  else pruefen.removeAttribute('href')
  innen('.position').textContent=(aktiv+1)+' / '+belege.length
  innen('.folge').hidden=belege.length<2
  galerie.scrollTop=0
 }
 function oeffne(n){
  if(!galerie.isConnected)box.append(galerie)
  seite(n)
  galerie.showModal()
 }
 belege.forEach((a,i)=>{
  a.setAttribute('aria-haspopup','dialog')
  a.addEventListener('click',e=>{
   if(e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
   e.preventDefault()
   oeffne(i)
  })
 })
 schau.hidden=false
 schau.addEventListener('click',()=>oeffne(0))
 innen('.schliessen').addEventListener('click',()=>galerie.close())
 galerie.addEventListener('click',e=>{
  if(e.target===galerie){galerie.close();return}
  const b=e.target.closest('[data-schritt]')
  if(b)seite(aktiv+Number(b.dataset.schritt))
 })
 galerie.addEventListener('keydown',e=>{
  if(!['ArrowRight','ArrowLeft'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return
  e.preventDefault()
  seite(aktiv+(e.key==='ArrowRight'?1:-1))
 })
 galerie.addEventListener('close',()=>{if(!galerie.open)galerie.remove()})
}
