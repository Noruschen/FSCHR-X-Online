// 48 echte Ansichten aus einem Umlauf. Den grossen Bogen lädt erst die
// Geste oder der Knopf. Nie zwei komplette Drehfolgen im aktiven Speicher.
const q=s=>document.querySelector(s)
const n=48,kante=480
const norm=t=>(t%n+n)%n
const weich=t=>t*t*(3-2*t)
const grad=i=>Math.round(norm(i)*360/n)
// Das ganze Bild misst 3840 × 2880 Pixel. Getrennt vom ersten
// Animationsbild entpacken, sonst muss der erste Pinselstrich warten.
async function entpacken(url){
 if(globalThis.scheduler?.postTask&&typeof createImageBitmap==='function'){
  const antwort=await fetch(url,{mode:'same-origin'})
  if(!antwort.ok)throw Error('Drehansicht fehlt')
  const inhalt=await antwort.blob()
  return scheduler.postTask(()=>createImageBitmap(inhalt),{priority:'user-visible'})
 }
 const bild=new Image()
 bild.src=url
 await bild.decode()
 return bild
}
export function drehscheibe(ruhig){
 const d=q('.glas'), leinwand=d.querySelector('canvas'), foto=d.querySelector('img')
 const ctx=leinwand.getContext('2d')
 const dreh=q('[data-runde]'),hinweis=dreh.querySelector('span'),live=q('[data-ansicht]')
 const taste=[...document.querySelectorAll('[data-drehen]')]
 let position=0,nummer=0,anfrage=0,atlas=null,startet=0,zieh,aktiv=false,retry=false,ablesen=0
 let sorte='bluete'
 let serie=null,ersatz=false
 const fehler=new Map()
 function anzeige(v){
  const a=norm(v)
  position=a
  if(!atlas||a===0&&!ersatz&&!d.classList.contains('warten')){
   foto.hidden=ersatz;leinwand.hidden=true
  }else{
   let x=Math.floor(a)
   const zwischen=a-x
   ctx.clearRect(0,0,kante,kante)
   function frame(i,w){
    if(w<=0)return
    ctx.globalAlpha=w
    ctx.drawImage(atlas,(i%8)*kante,Math.floor(i/8)*kante,kante,kante,0,0,kante,kante)
   }
   if(zwischen<=.03||zwischen>=.97)frame(Math.round(a)%n,1)
   else{
    // Mit vormultiplizierten Farbwerten überblenden, sonst bekommt
    // der durchsichtige Rand bei jeder Zwischenansicht einen Saum.
    ctx.globalCompositeOperation='lighter'
    frame(x,1-zwischen);frame((x+1)%n,zwischen)
    ctx.globalCompositeOperation='source-over'
   }
   ctx.globalAlpha=1
   leinwand.hidden=false;foto.hidden=true
  }
  if((!aktiv||!!zieh)&&!retry){
   const wort=aktiv&&zieh?grad(position)+'°':position===0?'Glas drehen':'Vorderseite'
   if(hinweis.textContent!==wort)hinweis.textContent=wort
  }
  const r=Math.round(a*10)/10
  if(r!==ablesen){ablesen=r;d.dataset.winkel=String(grad(a))}
 }
 function stop(){
  cancelAnimationFrame(anfrage);anfrage=0;aktiv=false
  d.classList.remove('greift')
  dreh.removeAttribute('aria-busy')
 }
 function sitzen(){
  stop()
  anzeige(Math.round(position))
  if(!retry)live.textContent=position?'Glas um '+grad(position)+' Grad gedreht.':'Vorderseite des Glases.'
 }
 function laden(){
  if(atlas)return Promise.resolve(true)
  dreh.setAttribute('aria-busy','true')
  hinweis.textContent='Lädt …'
  if(serie)return serie
  const jetzt=nummer
  const versuch=fehler.get(sorte)||0
  const quelle='glas/'+sorte+'-360.webp'+(versuch?'?versuch='+versuch:'')
  const p=entpacken(quelle).then(bild=>{
   if(jetzt!==nummer){bild.close?.();return false}
   if(!ctx||(bild.naturalWidth||bild.width)!==3840||(bild.naturalHeight||bild.height)!==2880){
    bild.close?.()
    throw Error('Drehansicht unvollständig')
   }
   atlas=bild;dreh.removeAttribute('aria-busy')
   retry=false
   if(ersatz){
    d.classList.remove('ohne-foto','warten')
    live.textContent='Vorderseite aus der Drehansicht.'
    anzeige(position)
    d.dispatchEvent(new Event('glaswechsel'))
   }
   if(!aktiv&&hinweis.textContent==='Lädt …')anzeige(position)
   return true
  }).catch(()=>{
   if(jetzt!==nummer)return false
   // Auch ein erfolgreich übertragenes, jedoch falsches Bild kann im
   // Speicher von WebKit bleiben. Nur im Fehlerfall die URL erneuern.
   fehler.set(sorte,versuch+1)
   stop();zieh=null;serie=null;retry=true
   hinweis.textContent='Neu laden'
   if(ersatz){
    d.classList.add('ohne-foto')
    d.dispatchEvent(new Event('glaswechsel'))
    live.textContent='Das Bild konnte nicht geladen werden. Du kannst die Sorte trotzdem auswählen.'
   }else live.textContent='Die Drehansicht ist nicht verfügbar. Das Produkt kann weiterhin ausgewählt werden.'
   return false
  })
  serie=p
  return p
 }
 function bildfehler(){
  if(!foto.complete||foto.naturalWidth||ersatz)return
  ersatz=true;foto.hidden=true;d.classList.remove('warten')
  if(atlas){anzeige(position);return}
  laden()
 }
 function geladen(){
  if(!foto.complete||!foto.naturalWidth||!d.classList.contains('warten'))return
  d.classList.remove('warten')
  if(!position&&foto.hidden&&!ersatz)anzeige(0)
  if(ruhig()||foto.hidden||!foto.animate)return
  foto.animate([{opacity:.5,transform:'translateY(-5px)'},{opacity:1,transform:'translateY(0)'}],{duration:260,easing:'ease-out'})
 }
 foto.addEventListener('load',geladen)
 foto.addEventListener('error',bildfehler)
 if(foto.complete&&!foto.naturalWidth)bildfehler()
 function los(bis,dauer=200){
  stop()
  const von=position
  if(ruhig()||dauer===0||bis===von){anzeige(bis);sitzen();return}
  aktiv=true;d.dispatchEvent(new Event('glasbewegung'));hinweis.textContent='Anhalten'
  let beginn
  function tick(t){
   beginn??=t
   const v=Math.min(1,(t-beginn)/dauer)
   anzeige(von+(bis-von)*weich(v))
   if(v<1)anfrage=requestAnimationFrame(tick)
   else sitzen()
  }
  anfrage=requestAnimationFrame(tick)
 }
 async function drehen(richtung){
  const neu=++startet
  if(!richtung&&aktiv&&anfrage){sitzen();return}
  zieh=null;stop()
  if(!await laden()||neu!==startet||!atlas)return
  if(richtung)los(Math.round(position)+richtung*4,190)
  else if(!position)los(ruhig()?12:48,1560)
  else los(position>24?48:0,Math.min(620,210+Math.min(n-position,position)*21))
 }
 for(const k of taste)k.addEventListener('click',()=>drehen(Number(k.dataset.drehen)))
 dreh.addEventListener('click',()=>drehen(0))
 d.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return
  stop();startet++
  zieh={id:e.pointerId,x:e.clientX,y:e.clientY,anker:position,breite:Math.max(210,d.offsetWidth),tempo:0,zeit:e.timeStamp,delta:0}
  d.setPointerCapture(e.pointerId)
 })
 d.addEventListener('pointermove',e=>{
  const z=zieh
  if(!z||z.id!==e.pointerId)return
  const x=e.clientX-z.x, y=e.clientY-z.y
  if(!aktiv){
   if(Math.abs(y)>6&&Math.abs(y)>Math.abs(x)){verwerfen();return}
   if(Math.abs(x)<4)return
   aktiv=true;d.dispatchEvent(new Event('glasbewegung'));d.classList.add('greift')
   laden().then(ok=>{if(ok&&z===zieh)anzeige(z.anker+z.delta)})
  }
  const delta=x/z.breite*39,dt=Math.max(e.timeStamp-z.zeit,5)
  z.tempo=z.tempo*.3+.7*(delta-z.delta)/dt
  z.delta=delta;z.zeit=e.timeStamp
  if(atlas&&!anfrage)anfrage=requestAnimationFrame(()=>{anfrage=0;if(z===zieh)anzeige(z.anker+z.delta)})
 })
 d.addEventListener('pointerup',async e=>{
  const z=zieh
  if(!z||z.id!==e.pointerId)return
  const war=aktiv
  zieh=null
  if(!war){drehen(0);return}
  const jetzt=++startet
  const schwung=e.timeStamp-z.zeit>90||ruhig()?0:Math.max(-9,Math.min(z.tempo*64,9))
  stop()
  if(!await laden()||jetzt!==startet)return
  anzeige(z.anker+z.delta)
  los(Math.round(position+schwung),Math.min(390,110+40*Math.abs(schwung)))
 })
 function verwerfen(){
  if(!zieh)return
  zieh=null;startet++;sitzen()
 }
 d.addEventListener('pointercancel',verwerfen)
 d.addEventListener('lostpointercapture',verwerfen)
 d.addEventListener('dragstart',e=>e.preventDefault())
 return {
  waehlen(id){
   if(sorte===id)return
   sorte=id;nummer++;startet++
   stop();zieh=null;atlas?.close?.();atlas=null;serie=null;retry=false;ersatz=false
   d.classList.remove('ohne-foto')
   live.textContent=''
   const stand=nummer
   d.classList.add('warten')
   foto.loading='eager'
   foto.src='glas/'+id+'.webp'
   anzeige(0)
   foto.decode().then(()=>{if(stand===nummer)geladen()}).catch(()=>{
    if(stand===nummer&&foto.complete){
     if(foto.naturalWidth)geladen()
     else bildfehler()
    }
   })
  },
  // Ein senkrechter Wisch über das Glas ist noch keine Drehung.
  bewegt:()=>aktiv,
  pause(){zieh=null;startet++;if(aktiv)sitzen();else if(!retry)anzeige(position)}
 }
}
