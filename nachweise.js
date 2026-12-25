// Die statische Fassung verlinkt jeden Nachweis direkt. Erst wenn die Galerie
// vollständig bereit ist, wird daraus das Register mit je einer Seite pro Anbieter.
const box=document.querySelector('#weiterbildung')
if(box&&typeof HTMLDialogElement!=='undefined'&&typeof HTMLDialogElement.prototype.showModal==='function'){
 const register=box.querySelector('.register')
 const tabs=[...register.querySelectorAll('[role="tab"]')]
 const mappen=tabs.map(tab=>{
  const panel=document.getElementById(tab.getAttribute('aria-controls'))
  panel.setAttribute('role','tabpanel')
  panel.setAttribute('aria-labelledby',tab.id)
  return {tab,panel,links:[...panel.querySelectorAll('a.beleg')],seite:0}
 })
 const galerie=box.querySelector('#beleg-vorlage').content.firstElementChild.cloneNode(true)
 const innen=q=>galerie.querySelector(q)
 const schmal=matchMedia('(max-width:760px)')
 const ausrichtung=()=>register.setAttribute('aria-orientation',schmal.matches?'horizontal':'vertical')
 let aktiv=0

 function zaehler(root,ordner){
  const folge=root.querySelector('.folge')
  folge.hidden=ordner.links.length<2
  folge.querySelector('.position').textContent=(ordner.seite+1)+' / '+ordner.links.length
 }
 function vorschau(ordner){
  const aktuell=ordner.links[ordner.seite]
  for(const a of ordner.links)a.closest('li').hidden=a!==aktuell
  zaehler(ordner.panel,ordner)
 }
 function auswaehlen(index){
  aktiv=(index+mappen.length)%mappen.length
  mappen.forEach(({panel,tab},i)=>{
   panel.hidden=i!==aktiv
   tab.setAttribute('aria-selected',String(i===aktiv))
   tab.tabIndex=i===aktiv?0:-1
  })
 }
 function detail(ordner){
  const a=ordner.links[ordner.seite],info=a.dataset,bild=a.querySelector('img')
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
  const original=innen('.original')
  original.replaceChildren()
  const badge=!!info.inhaber
  galerie.classList.toggle('mit-bild',!!bild)
  galerie.classList.toggle('digital',badge)
  innen('.gueltig').hidden=!badge
  innen('.gueltig').textContent=badge?info.inhaber+' · Gültig bis '+info.bis:''
  if(bild){
   const kopie=bild.cloneNode()
   kopie.loading='eager'
   kopie.alt=info.titel+' – '+info.info
   kopie.addEventListener('error',()=>{if(kopie.isConnected)galerie.classList.remove('mit-bild')},{once:true})
   original.append(kopie)
  }
  innen('.pdf').href=a.href
  innen('.pdf span').textContent=badge?'Badge öffnen':'PDF öffnen'
  const pruefen=innen('.pruefen')
  pruefen.hidden=!info.pruefen
  if(info.pruefen)pruefen.href=info.pruefen
  else pruefen.removeAttribute('href')
  zaehler(galerie,ordner)
  galerie.scrollTop=0
 }
 function schritt(delta){
  const ordner=mappen[aktiv],n=ordner.links.length
  if(n<2)return
  const vorher=ordner.links[ordner.seite]
  ordner.seite=(ordner.seite+delta+n)%n
  // Der Link unter dem Dialog bleibt bis zum Schliessen sein Fokusrücksprung.
  if(galerie.open){detail(ordner);return}
  const fokussiert=document.activeElement===vorher
  vorschau(ordner)
  if(fokussiert)ordner.links[ordner.seite].focus({preventScroll:true})
 }
 for(const [i,ordner] of mappen.entries()){
  const {tab,panel,links}=ordner
  tab.addEventListener('click',()=>auswaehlen(i))
  panel.querySelectorAll('[data-schritt]').forEach(b=>b.addEventListener('click',()=>schritt(Number(b.dataset.schritt))))
  for(const a of links){
   a.setAttribute('aria-haspopup','dialog')
   a.addEventListener('click',e=>{
    if(e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
    e.preventDefault()
    if(!galerie.isConnected)box.append(galerie)
    detail(ordner)
    galerie.showModal()
   })
  }
  vorschau(ordner)
 }
 register.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey)return
  const keys=schmal.matches?['ArrowLeft','ArrowRight']:['ArrowUp','ArrowDown']
  const fokus=tabs.indexOf(e.target)
  const sprung={Home:0,End:tabs.length-1,[keys[0]]:fokus-1,[keys[1]]:fokus+1}
  if(!Object.hasOwn(sprung,e.key))return
  e.preventDefault()
  auswaehlen(sprung[e.key])
  tabs[aktiv].focus({preventScroll:true})
 })
 innen('.schliessen').addEventListener('click',()=>galerie.close())
 galerie.addEventListener('click',e=>{
  if(e.target===galerie){galerie.close();return}
  const b=e.target.closest('[data-schritt]')
  if(b)schritt(Number(b.dataset.schritt))
 })
 box.addEventListener('keydown',e=>{
  if(register.contains(e.target)||!['ArrowRight','ArrowLeft'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey)return
  e.preventDefault()
  schritt(e.key==='ArrowRight'?1:-1)
 })
 galerie.addEventListener('close',()=>{
  if(galerie.open)return
  galerie.remove()
  const ordner=mappen[aktiv]
  vorschau(ordner)
  ordner.links[ordner.seite].focus({preventScroll:true})
 })
 ausrichtung()
 schmal.addEventListener('change',ausrichtung)
 auswaehlen(0)
 register.hidden=false
 box.classList.add('mit-register')
}
