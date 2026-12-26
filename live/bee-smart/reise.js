import {biene} from './flug/biene.js'
const q=s=>document.querySelector(s)
const klemme=x=>Math.max(0,Math.min(x,1))
const weich=x=>(x=klemme(x),x*x*(3-2*x))
const teil=(x,a,b)=>klemme((x-a)/(b-a))
const mische=(a,b,t)=>a+(b-a)*t
const kurve=(a,b,c,d,t)=>a*(1-t)**3+3*b*(1-t)**2*t+3*c*t*t*(1-t)+d*t**3
const pi=Math.PI

// Die Stationen sind Punkte im Dokument. Im Stillstand scrollen die sechs
// Füsse mit ihrem Untergrund, selbst wenn der Browser Bilder auslässt.
export function stationen({w,v,glas,titel,tafel,blume,zeile,seite,anker,verkauf,kopf}){
 const klein=w<=760&&!(v<=530&&w/v>=1.3)
 const bildmass=Math.max(blume.width/1672,blume.height/941)
 const bw=1672*bildmass,bh=941*bildmass
 const bluete={
  x:blume.left+(blume.width-bw)*anker+bw*.718,
  y:blume.top+(blume.height-bh)*.5+bh*.502,
  b:Math.min(bw*.218,w*(klein?.518:.306),v*.475,459),
  a:-.216
 }
 const deckel={x:glas.left+.5*glas.width,y:glas.top+.15*glas.height,b:Math.min((klein?.435:.495)*glas.width,w*.34,322),a:0}
 const groesse=klein?Math.min(.42*w,titel.width*.555):Math.min(.254*w,tafel.height*.398,460)
 const start=klein?{
  x:Math.min(w-.487*groesse,titel.left+titel.width*1.012),y:titel.top+groesse*.134,b:groesse
 }:{
  x:Math.min(titel.left+groesse*.21,Math.max(titel.left+groesse*.065,zeile.right+groesse*.53)),y:Math.max(kopf+.31*groesse,.56*groesse,Math.min(titel.top-.007*titel.width,tafel.height*.225)),b:groesse
 }
 const zwischen={
  x:klein?w*.835:w*.758,y:seite.top+seite.height*(klein?.792:.48),
  b:klein?Math.min(148,.283*w):Math.min(w*.244,v*.42,365)
 }
 // Das Intervall zum Aufsetzen berücksichtigt kurze und sehr hohe Fenster.
 const anflug=Math.max(tafel.height*.44,zwischen.y-v*.53)
 const sitzen=Math.max(anflug+120,Math.min(blume.top-kopf-15,bluete.y-v*(klein?.53:.63)))
 const start2=Math.max(sitzen+v*.112,bluete.y-v*(klein?.326:.345))
 const ende=Math.max(start2+176,Math.min(verkauf.top-kopf-25,deckel.y-v*(klein?.41:.45)))
 return {w,v,klein,start,zwischen,bluete,deckel,anflug,sitzen,start2,ende,tafel,seite}
}

function stand(p){
 // Drehung um die Canvasmitte. Bei einer geneigten Blüte muss auch die
 // horizontale Lage der Füsse um sin(Winkel) nachgeführt werden.
 return {...p,x:p.x+Math.sin(p.a)*p.b*.24,y:p.y-Math.cos(p.a)*p.b*.24}
}

// Der Weg hängt nur von der Lage der drei Motive ab. Er wird vor dem
// ersten Flug festgelegt. Die Flügelschläge haben eine eigene Uhr.
function bahn(r,y){
 const {klein,w,start:s,zwischen:z,anflug:u,sitzen:a,start2:b,ende:c}=r
 const l=stand(r.bluete),d=stand(r.deckel)
 let x,h,breite,blick,neigung=0,landung=0
 if(y<a){
  // Die beiden Bögen teilen sich am Wendepunkt dieselbe Tangente.
  const v1=(z.y-s.y)/u,v2=(l.y-z.y)/(a-u)
  const vy=v1>0&&v2>0?2*v1*v2/(v1+v2):0
  const rechts=w*(klein?.937:.826)
  if(y<u){
   const t=teil(y,0,u),an=weich(t),bogen=Math.sin(t*pi)**2
   x=kurve(s.x,w*(klein?.846:.387),rechts,z.x,t)
   h=kurve(s.y,s.y+u*.345,z.y-vy*u/3,z.y,t)
   breite=mische(s.b,z.b,an)*(1+bogen*(klein?-.286:.08))
   blick=klein?.12+.7*bogen:-.038-.65*Math.sin(t*2*pi)*Math.sin(t*pi)+.23*an
   neigung=.125*Math.sin(2*t*pi)*Math.sin(t*pi)
  }else{
   const t=teil(y,u,a)
   const vx=3*(z.x-rechts)/u
   x=kurve(z.x,w*(klein?.45:.60),l.x-w*(klein?.11:.063),l.x,weich(t))+vx*(a-u)*t*(1-t)**2
   h=kurve(z.y,z.y+vy*(a-u)/3,l.y,l.y,t)
   breite=mische(z.b,l.b,weich(t))
   blick=mische(klein?.12:.192,1,weich(t*1.66))
   neigung=mische(0,l.a,weich(t*1.28))
   landung=weich(teil(t,.605,1))
  }
 }else if(y<b){
  x=l.x;h=l.y;breite=l.b;blick=1;neigung=l.a;landung=1
 }else if(y<c){
  const t=teil(y,b,c),piste=weich(t),bogen=Math.sin(t*pi)**2
  h=mische(l.y,d.y,piste)-bogen*l.b*.16
  if(klein){
   // Rechts am Text vorbei, dann mit einem weiten Bogen über den Deckel.
   // An beiden Auflagepunkten sind Geschwindigkeit und Grössenänderung null.
   const weg=weich(t/.405),zurueck=weich(teil(t,.674,1))
   x=mische(mische(l.x,w*.867,weg),d.x,zurueck)
   breite=mische(mische(l.b,w*.231,weg),d.b,zurueck)
  }else{
   x=kurve(l.x,w*.87,w*.342,d.x,piste)
   breite=mische(l.b,d.b,piste)*(1+.047*bogen)
  }
  blick=mische(1,-1,weich(teil(t,klein?.23:.1,klein?.705:.483)))
  neigung=mische(l.a,0,weich(t*1.8))-.132*bogen
  landung=1-weich(t*5.8)+weich(teil(t,.81,1))
 }else{
  x=d.x;h=d.y;breite=d.b;blick=-1;landung=1
 }
 // Sanft in den rechten Rand einlaufen. Eine harte Begrenzung gäbe einen Knick.
 const rand=w-breite*.47,distanz=rand-x,puffer=breite*.065
 if(distanz<puffer)x=rand-Math.max(0,distanz+puffer)**2/(4*puffer)
 return {x,y:h,b:breite,blick,neigung,landung}
}

function beleben(p,r,y,zeit,abheben){
 const hub=weich(abheben)*weich(teil(y,r.ende-r.v*.29,r.ende))
 const landung=p.landung*(1-hub),luft=1-landung
 const dx=luft*(.021*Math.sin(zeit*1.419)+.006*Math.sin(zeit*2.75))
 const dy=luft*(.021*Math.cos(zeit*2.375)+.005*Math.sin(zeit*4.85))-hub*.217*r.deckel.b/p.b
 return {x:p.x+dx*p.b,y:p.y+dy*p.b,b:p.b,blick:p.blick+luft*.043*Math.sin(zeit*1.251),
  neigung:p.neigung+luft*.041*Math.sin(zeit*2.771),landung,dx,dy}
}

export function ort(reise,y,zeit,abheben=0){
 return beleben(bahn(reise,y),reise,y,zeit,abheben)
}

const pixel=300
function transform(p){
 return 'translate3d('+(p.x-p.b*.5)+'px,'+(p.y-p.b*.5)+'px,0) scale('+p.b/pixel+')'
}

// Nur Translation und Skalierung auf dieser Ebene. Die Position bleibt
// beim nativen Scrollen an die Seite gekoppelt, auch zwischen zwei JS-Bildern.
function reiseplan(r){
 const plan=[]
 let anfang=0
 function bis(ziel,schritte){
  for(let i=plan.length?1:0;i<=schritte;i++){
   const y=i===schritte?ziel:mische(anfang,ziel,i/schritte)
   plan.push({offset:y/r.ende,transform:transform(bahn(r,y))})
  }
  anfang=ziel
 }
 bis(r.anflug,36)
 bis(r.sitzen,48)
 bis(r.start2,1)
 bis(r.ende,72)
 return plan
}

function koppeln(element,zug){
 if(!window.ScrollTimeline||!window.Animation||!('rangeEnd' in Animation.prototype))return null
 let animation
 try{
  const timeline=new ScrollTimeline({source:document.scrollingElement,axis:'y'})
  animation=element.animate(reiseplan(zug),{
   timeline,rangeStart:'0px',rangeEnd:zug.ende+'px',fill:'both',easing:'linear'
  })
  if(animation.timeline===timeline&&animation.rangeEnd!=='normal')return animation
 }catch{ /* Teilimplementierungen nutzen den Weg ohne ScrollTimeline. */ }
 animation?.cancel()
 return null
}

// Ältere Browser halten die Biene während des Flugs im Fenster. Auf der
// Blüte und dem Deckel haftet sie am Dokument, ohne träge nachzurutschen.
function ausweichen(element){
 let letzter=null
 return (p,y,dt,hoehe)=>{
  if(!hoehe){
   letzter=null
   element.classList.remove('in-der-luft')
   element.style.transform=transform(p)
   return
  }
  const neu={x:p.x,y:p.y-y,b:p.b}
  if(letzter&&dt>0&&Math.abs(letzter.y-neu.y)<hoehe*.45){
   const rest=Math.exp(-Math.min(dt,.034)/.028)*(1-p.landung)
   for(const k of ['x','y','b'])neu[k]=mische(neu[k],letzter[k],rest)
  }
  letzter=neu
  element.classList.add('in-der-luft')
  element.style.transform=transform(neu)
 }
}

export async function begleiten({ruht,dreht}){
 const flieger=q('.flieger'),fuss=q('.fussschatten'),steuerung=q('.steuerung')
 const c=flieger.querySelector('canvas'),tier=await biene(c)
 const titel=q('.titelglas'),ware=q('.glas'),sonne=q('.sonne'),wiese=q('.wiese .grund'),zitat=q('.zwischen'),text=q('.intro h1')
 const verkauf=q('.verkauf'),kopf=q('header')
 const weg=document.createElement('div'),mass=document.createElement('div')
 weg.className='flugbahn'
 mass.className='flugmass'
 flieger.before(mass,weg)
 weg.append(flieger)
 const ersatz=ausweichen(weg)
 let zug=null,bewegung=null,id=0,zeit=0,dann=0,hub=0
 let steht=false,offen=false,pausiert=false,gefroren=false
 function start(){
  if(!id&&!document.hidden&&!offen)id=requestAnimationFrame(zeichnen)
 }
 function verbinden(){
  bewegung?.cancel()
  bewegung=null
  gefroren=false
  steht=false
  dann=0
  ersatz(bahn(zug,Math.max(0,scrollY)),0,0,false)
  pausiert=ruht()
  if(!pausiert)bewegung=koppeln(weg,zug)
  start()
 }
 function messen(){
  // 100svh bleibt gleich, wenn Safari seine Adressleiste ein- oder ausklappt.
  const w=document.documentElement.clientWidth,v=mass.getBoundingClientRect().height||innerHeight
  if(!w||!v)return
  const y=scrollY
  const rect=el=>{const r=el.getBoundingClientRect();return {width:r.width,height:r.height,top:r.top+y,left:r.left,right:r.right}}
  const anker=parseFloat(getComputedStyle(wiese).objectPosition)/100
  const plan=stationen({w,v,glas:rect(ware),titel:rect(titel),tafel:rect(sonne),blume:rect(wiese),zeile:rect(text),seite:rect(zitat),anker,verkauf:rect(verkauf),kopf:kopf.offsetHeight})
  if(zug&&JSON.stringify(zug)===JSON.stringify(plan)){start();return}
  zug=plan
  // Der Massstab folgt der grössten sichtbaren Biene, nicht der Bildschirmauflösung.
  const dim=Math.round(Math.min(650,Math.max(300,Math.max(zug.start.b,zug.bluete.b,zug.deckel.b)*Math.min(2,Math.max(1.5,devicePixelRatio)))))
  if(c.width!==dim){c.width=dim;c.height=dim}
  verbinden()
 }
 function zeichnen(ms){
  id=0
  if(document.hidden||offen||!zug)return
  const y=Math.max(0,scrollY),amGlas=y>=zug.ende
  if(steuerung.hidden!==amGlas)steuerung.hidden=amGlas
  const still=ruht()
  if(still&&gefroren)return
  const dt=dann?Math.min(.046,Math.max(0,(ms-dann)*.001)):0
  dann=ms
  if(!still)zeit+=dt
  const drehtJetzt=dreht()
  hub=still?0:klemme(hub+dt*(drehtJetzt?6.85:-3.11))
  const unsichtbar=amGlas&&ware.classList.contains('ohne-foto')
  if(flieger.hidden!==unsichtbar)flieger.hidden=unsichtbar
  if(unsichtbar){steht=false;return}
  const ziel=bahn(zug,y)
  const p=beleben(ziel,zug,y,zeit,hub)
  const sitzt=p.landung===1&&!drehtJetzt
  if(sitzt&&steht===p.y)return
  if(!bewegung)ersatz(ziel,y,dt,!still&&ziel.landung<1?zug.v:0)
  tier.bild({zeit,blick:p.blick,neigung:p.neigung,landung:p.landung,ruhe:still})
  // Nur das Schweben und das Abheben beim Drehen sind zeitgesteuert.
  flieger.style.transform='translate3d('+p.dx*pixel+'px,'+p.dy*pixel+'px,0)'
  fuss.style.opacity=String(.86*weich(teil(p.landung,.625,1)))
  if(p.landung>.625)fuss.style.transform='translate('+-Math.sin(p.neigung)*pixel*.24+'px,'+((Math.cos(p.neigung)-1)*pixel*.24)+'px) rotate('+p.neigung+'rad)'
  steht=sitzt?p.y:false
  gefroren=still
  if(!sitzt&&!still)start()
 }
 function aendern(){
  offen=!!document.querySelector('dialog[open]')
  if(offen||document.hidden)return
  if(zug&&ruht()!==pausiert)verbinden()
  else{dann=0;steht=false;start()}
 }
 const beobachter=new ResizeObserver(messen)
 for(const el of [mass,sonne,titel,ware,wiese,zitat,text,kopf])beobachter.observe(el)
 ware.addEventListener('glaswechsel',messen)
 ware.addEventListener('glasbewegung',()=>{steht=false;dann=0;start()})
 document.fonts.ready.then(messen)
 document.addEventListener('visibilitychange',aendern)
 addEventListener('pageshow',messen)
 addEventListener('scroll',start,{passive:true})
 messen()
 return {messen,aendern}
}
