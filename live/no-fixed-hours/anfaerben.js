// Schnittkonturen in Koordinaten des 543 × 724 grossen Kontaktabzugs.
// Das jeweilige Original bleibt als Bild im DOM. Nur der ausgewählte Stoff
// wird bei einem Farbwechsel als transparente Ebene darüber gezeichnet.
import {ton,farbnummer,paar} from './teile.js'
const stoff={
 heron:[127,134,287,253,`M134 293Q128 286 135 246Q143 232 158 230Q175 201 193 182L215 168Q212 199 212 224L214 263 234 284 231 231 238 155 241 151Q250 172 263 186L285 145 281 136 290 138 302 153Q341 154 351 167Q371 184 386 221L406 250Q412 264 405 277Q399 281 407 303Q411 320 395 323Q374 320 359 337L335 369 312 383Q307 361 290 359L299 342Q296 335 303 326L260 326C246 287 222 290 221 312L235 325 201 319C178 312 164 273 134 293Z
 M261 185Q267 259 279 284C282 293 280 314 276 325H279C283 310 285 293 281 284Q269 245 264 185Z`],
 kai:[65,283,378,379,`M152 287C179 284 183 313 225 321L224 311L239 320Q247 344 236 370L245 377 257 384 270 376 268 325 301 326 292 357 268 392 267 404 210 417Q205 446 196 458Q197 473 201 503L187 536Q201 594 158 605L145 607Q135 564 88 576C73 563 75 523 69 511C65 487 82 458 86 432L101 387 98 384 112 347C109 327 121 300 152 287Z
 M299 416L315 373Q331 363 350 337Q372 314 392 320Q424 330 430 367L439 419 434 427Q438 466 437 521L431 576Q442 644 392 658Q371 606 307 652Q273 622 286 591C272 543 303 511 313 458L300 420Z`],
 trout:[183,107,234,226,`M188 241L213 166Q219 137 237 131Q268 110 281 114Q311 114 345 128C365 134 389 177 412 203Q402 204 377 232L393 317Q388 326 379 327L376 313C359 293 276 319 241 328Q237 323 237 310Q243 302 235 296L244 259 243 242Q227 229 207 240L204 250Q192 248 188 241Z`],
 werft:[180,298,209,382,`M244 326Q335 299 376 312L379 343L380 433C378 452 379 483 379 504Q370 546 369 569C368 602 384 641 349 661Q339 677 289 666L280 668 277 678C263 660 258 644 270 627Q248 609 281 545L277 496Q265 529 246 536C239 506 201 536 201 544Q172 509 204 481L211 463Q189 405 238 368Z
 M262 322Q259 336 265 341L266 358 273 354 271 338 271 321Z`],
 moth:[210,94,220,283,`M230 351Q230 343 233 339Q227 332 235 317C224 313 215 307 220 294L213 270Q219 228 254 175Q261 157 281 150L284 128 292 140 314 150 326 148 346 128 334 107Q355 98 367 101L386 139Q416 149 414 171C421 186 419 213 424 243Q427 296 398 323Q384 347 375 371Q351 357 312 364Q276 364 230 351Z
 M304 144Q317 196 338 134L334 137Q317 187 308 145Z`],
 beton:[185,347,215,324,`M231 351C298 371 309 356 373 367L360 469Q370 452 393 479Q394 505 353 548Q345 621 316 640L304 647 300 666C279 652 261 640 241 665Q228 655 234 637C224 615 246 604 250 589C247 574 253 555 257 539L264 527Q228 505 198 454Q189 442 195 425Z`]
}
const punkteImBild=[[[184,228],[381,433]],[[218,201],[326,414]],[[384,246],[309,427]]]
const rango=(v,a,b)=>Math.max(0,Math.min(1,(v-a)/(b-a)))
// Für jedes Material bleiben andere Fäden ungefärbt. Die Selektivität
// kommt aus der Beleuchtung und der Garnfarbe der jeweiligen Aufnahme.
function anteil(id,x,y,r,g,b,l){
 switch(id){
  case 'heron':
   return rango(r-g,1,10)*(1-rango(g-b,2,11))*(1-rango(l,84,122))
  case 'kai':
   return (1-rango(r-b,2,12))*(1-rango(l,41,78))*rango(l,1,10)
  case 'trout': {
   if(x<253||x>373||y<125||y>293)return 1
   const garn=rango(r-g,-3,11)*(1-rango(r-g,27,44))*(1-rango(g-b,20,38))
   return rango(l,80,154)*Math.max(garn,rango(l,157,203))
  }
  case 'werft':
   return rango(b-r,0,5.6)*(1-rango(l,52,89))*rango(l,2,10)
  case 'moth':
   return rango(b-r,.5,5)*(1-rango(l,53,87))
  case 'beton':
   if(x>310&&x<358&&y>363&&y<423)return rango(l,101,139)*(1-rango(r-b,32,48))
   return 1
 }
 return 0
}
// Der Helligkeitsverlauf folgt den Falten im Bild. Bei den beiden hellen
// Stoffen liegt warmes Umgebungslicht auf den Flächen und dunklen Säumen.
function tonwerte(t,n){
 const faktor={heron:1,kai:.78,trout:1,werft:.77,moth:.91,beton:1}[t.id]
 const hell=t.id==='trout'||t.id==='beton'
 const referenz={heron:37,kai:25,trout:200,werft:28,moth:22,beton:157}[t.id]
 const ziel=t.farben[n].rgb.map((c,i)=>255*c*faktor+(hell?[11,-2,-13][i]:0))
 const lut=new Uint8ClampedArray(768)
 for(let i=0;i<256;i++){
  const druck=hell?i/referenz:Math.min(1.26,Math.pow(i/referenz,.91))
  const saumband=hell?0:Math.max(0,i-referenz*1.3)*.97
  for(let q=0;q<3;q++)lut[i*3+q]=ziel[q]*druck+saumband
 }
 return lut
}
function* belichten(bild,t,nah){
 // Bei srcset ist naturalWidth gerätedichtebereinigt. Die Ebenen brauchen
 // die Auflösung des tatsächlichen Ausgangsfotos, auch nach Vergrössern.
 const w=nah?bild.naturalWidth:bild.currentSrc.includes('-s.webp')?636:1086
 const h=nah?bild.naturalHeight:Math.round(w*4/3)
 const [bx,by,bw,bh,weg]=nah?[0,0,543,724,'M0 0H543V724H0Z']:stoff[t.id]
 const u=w/543,v=h/724,x=Math.floor(bx*u),y=Math.floor(by*v)
 const breite=Math.ceil(bw*u),hoehe=Math.ceil(bh*v)
 const foto=document.createElement('canvas')
 foto.width=breite;foto.height=hoehe
 const f=foto.getContext('2d',{willReadFrequently:true})
 f.setTransform(u,0,0,v,-x,-y)
 f.fill(new Path2D(weg),'evenodd')
 f.resetTransform()
 const alpha=f.getImageData(0,0,breite,hoehe).data
 yield
 // Die Produktfotos sind deckend. Falls der erste Lesezugriff während
 // eines Formatwechsels zu früh kommt, das nächste Bild abwarten.
 let stoffbild
 for(let i=0;i<4;i++){
  f.clearRect(0,0,breite,hoehe)
  f.drawImage(bild,-x,-y,w,h)
  stoffbild=f.getImageData(0,0,breite,hoehe)
  if(stoffbild.data[3])break
  yield
 }
 const pixel=stoffbild.data
 const licht=new Uint8Array(breite*hoehe)
 foto.width=0
 for(let k=0,z=0;k<pixel.length;k+=4,z++){
  if((z&16383)===0)yield
  if(!alpha[k+3]){pixel[k+3]=0;continue}
  const r=pixel[k],g=pixel[k+1],b=pixel[k+2]
  const l=(r*74+g*144+b*38+128)>>8
  licht[z]=l
  const maske=nah&&t.id==='trout'
   ?rango(r-g,2,11)*(1-rango(r-g,27,41))*(1-rango(g-b,21,32))*rango(l,74,144)
   :anteil(t.id,(x+z%breite)/u,(y+Math.floor(z/breite))/v,r,g,b,l)
  pixel[k+3]=alpha[k+3]*maske
 }
 const begrenzt=!nah&&CSS.supports('container-type','size')
 // Die zwei Zusatzfarben nur für die Stofffläche vorrechnen. Der Rest
 // des Originalfotos bleibt unverändert und belegt keine zweite Textur.
 const farben=[]
 for(let n=1;n<t.farben.length;n++){
  const kopie=new ImageData(breite,hoehe)
  const neu=kopie.data,tabelle=tonwerte(t,n)
  for(let k=0,z=0;k<pixel.length;k+=4,z++){
   if((z&32767)===0)yield
   if(pixel[k+3]===0)continue
   const a=licht[z]*3
   neu[k]=tabelle[a];neu[k+1]=tabelle[a+1];neu[k+2]=tabelle[a+2];neu[k+3]=pixel[k+3]
  }
  farben[n]=kopie
 }
 return n=>{
  const lage=document.createElement('span'),teil=document.createElement('canvas')
  lage.setAttribute('aria-hidden','true')
  lage.className=bild.classList.contains('getragen')?'ansicht getragen auftrag':'auftrag'
  teil.dataset.stofflage=t.id
  teil.dataset.farbton=n
  if(begrenzt){
   const rahmen=document.createElement('span')
   rahmen.className='stoffausschnitt'
   lage.append(rahmen)
   rahmen.append(teil)
   teil.width=breite
   teil.height=hoehe
   Object.assign(teil.style,{left:x/w*100+'%',top:y/h*100+'%',width:breite/w*100+'%',height:hoehe/h*100+'%'})
   teil.getContext('2d').putImageData(farben[n],0,0)
  }else{
   lage.append(teil)
   teil.width=w
   teil.height=h
   teil.getContext('2d').putImageData(farben[n],x,y)
  }
  return lage
 }
}
export function anziehen(bild,index,ruhe,detail=null){
 const teile=detail?[detail]:paar(index),raum=bild.closest('.portrait')
 const lagen=new Map(),licht=new Map()
 let ende=false,beobachter,takt=0,quelle='',gelesen=false
 // Auch im Querformat treffen die Punkte denselben Arm und dasselbe Hosenbein.
 if(raum){
  const punkte=raum.querySelectorAll('.punkt-teil')
  beobachter=new ResizeObserver(()=>{
   const w=raum.clientWidth,h=raum.clientHeight,zoom=Math.max(w/543,h/724)
   const spiel=Math.max(0,724*zoom-h)
   const unten=punkteImBild[index][1][1]*zoom
   const versatz=Math.min(spiel,Math.max(spiel*.23,unten-h+Math.min(84,h*.15)))
   raum.style.setProperty('--schnitt',(spiel?versatz/spiel*100:23)+'%')
   punkte.forEach((p,i)=>{
    const [x,y]=punkteImBild[index][i]
    p.style.left=(w/2+(x-271.5)*zoom)+'px'
    p.style.top=Math.min(h-32,Math.max(30,y*zoom-versatz))+'px'
   })
  })
  beobachter.observe(raum)
 }
 function frei(el){
  if(!el)return
  el.remove()
  const teil=el.querySelector('canvas')
  if(teil)teil.width=teil.height=0
 }
 // Das Foto für die aktuelle Ansicht in kleinen Abschnitten vorbereiten.
 // Der erste Druck auf einen Farbpunkt soll keine vollständige Pixelanalyse
 // auslösen. Bei einer schnellen zweiten Wahl gilt immer der letzte Ton.
 const faellig=new Set()
 function bereit(){
  return !ende&&!bild.hidden&&bild.isConnected&&bild.complete&&bild.naturalWidth>0
 }
 function vormerken(){
  if(!takt&&gelesen&&bereit())takt=requestAnimationFrame(abschnitt)
 }
 function abschnitt(){
  takt=0
  if(!gelesen||!bereit()||quelle!==bild.currentSrc)return
  const jetzt=teile.find(t=>faellig.has(t.id)&&!licht.get(t.id)?.malen)
  const t=jetzt||teile.find(t=>!licht.get(t.id)?.malen)
  if(!t)return
  if(!licht.has(t.id))licht.set(t.id,{arbeit:belichten(bild,t,!!detail)})
  const zustand=licht.get(t.id),bis=performance.now()+2.8
  let teil
  do{teil=zustand.arbeit.next()}while(!teil.done&&performance.now()<bis)
  if(teil.done){
   zustand.malen=teil.value
   delete zustand.arbeit
   if(faellig.delete(t.id))zeigen(t,true)
  }
  if(teile.some(t=>!licht.get(t.id)?.malen))vormerken()
 }
 function zeigen(t,wechsel=false){
  if(!bereit())return
  if(quelle!==bild.currentSrc){
   quelle=bild.currentSrc
   licht.clear()
   gelesen=false
   // Safari kann beim load-Ereignis noch eine leere Fläche zeichnen.
   // Die gewählte srcset-Variante erst nach dem Dekodieren abtasten.
   const src=quelle
   const start=()=>{
    if(!bereit()||src!==bild.currentSrc)return
    gelesen=true
    vormerken()
   }
   if(bild.decode)bild.decode().then(start,()=>requestAnimationFrame(start))
   else start()
  }
  const n=farbnummer(t),alt=lagen.get(t.id)
  if((alt?.nr||0)===n&&alt?.src===bild.currentSrc)return
  faellig.delete(t.id)
  let neu=null
  if(n){
   const vorlage=licht.get(t.id)
   if(!vorlage?.malen){faellig.add(t.id);vormerken();return}
   neu=vorlage.malen(n)
   bild.after(neu)
  }
  const vorher=alt?.el
  if(wechsel&&!ruhe.matches){
   const opts={duration:218,easing:'cubic-bezier(.17,.64,.32,1)'}
   neu?.animate([{opacity:0},{opacity:1}],opts)
   if(vorher){
    const a=vorher.animate([{opacity:getComputedStyle(vorher).opacity},{opacity:0}],opts)
    a.onfinish=a.oncancel=()=>frei(vorher)
   }
  }else frei(vorher)
  lagen.set(t.id,{nr:n,el:neu,src:bild.currentSrc})
 }
 function aufbauen(){for(const t of teile)zeigen(t)}
 function wechsel(t){
  if(ende)return
  if(detail)bild.alt=detail.name+' in '+ton(detail)+' · Stickerei aus der Nähe.'
  else bild.alt=teile.map(q=>q.name+' in '+ton(q)).join(' mit ')+'. '+['Am Skateplatz in Luzern.','Auf dem Steg in Weggis.','Am Bahnhof in Flüelen.'][index]
  if(t)zeigen(t,true)
  else aufbauen()
 }
 bild.addEventListener('load',aufbauen)
 wechsel()
 return {wechsel,entfernen(){
  ende=true
  cancelAnimationFrame(takt)
  faellig.clear()
  beobachter?.disconnect()
  bild.removeEventListener('load',aufbauen)
  for(const l of lagen.values())frei(l.el)
  for(const c of bild.parentNode?.querySelectorAll('.auftrag')||[])frei(c)
  lagen.clear()
  licht.clear()
 }}
}
