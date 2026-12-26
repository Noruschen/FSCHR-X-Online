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

export function ort(reise,y,zeit,abheben=0){
 const {klein,w,v,start:s,zwischen:z,anflug:u,sitzen:a,start2:b,ende:c}=reise
 const l=stand(reise.bluete),d=stand(reise.deckel)
 let x,h,breite,blick,neigung=0,landung=0
 if(y<u){
  const t=teil(y,0,u)
  const flug=weich(t)
  x=kurve(s.x,klein?w*.846:w*.387,klein?w*.937:w*.826,z.x,t)
  h=kurve(s.y,s.y+u*.345,z.y-(z.y-s.y)*.36,z.y,t)
  breite=mische(s.b,z.b,flug)*(1+Math.sin(t*pi)*(klein?-.31:.08))
  blick=klein?.12+.7*Math.sin(t*pi):-.038-.65*Math.sin(t*2*pi)*Math.sin(t*pi)+.23*flug
  neigung=.125*Math.sin(2*t*pi)
 }else if(y<a){
  const t=teil(y,u,a)
  x=kurve(z.x,w*(klein?.45:.60),l.x-w*(klein?.11:.063),l.x,weich(t))
  h=kurve(z.y,z.y+(l.y-z.y)*.35,l.y-l.b*.31,l.y,t)
  breite=mische(z.b,l.b,weich(t))
  blick=mische(klein?.12:.192,1,weich(t*1.66))
  neigung=mische(0,l.a,weich(t*1.28))
  landung=weich(teil(t,.605,1))
 }else if(y<b){
  x=l.x;h=l.y;breite=l.b;blick=1;neigung=l.a;landung=1
 }else if(y<c){
  const t=teil(y,b,c)
  const piste=weich(t)
  x=klein?kurve(l.x,w*.979,w*.963,d.x,piste):kurve(l.x,w*.87,w*.342,d.x,piste)
  h=kurve(l.y,l.y,d.y-(d.y-l.y)*.058,d.y,t)-Math.sin(t*pi)*l.b*.245
  breite=mische(l.b,d.b,piste)*(1+(klein?-.50:.047)*Math.sin(t*pi))
  if(klein){
   const corridor=weich(teil(t,.16,.47))*(1-weich(teil(t,.814,1)))
   x=mische(x,w*.864,corridor)
   breite=mische(breite,w*.239,corridor)
  }
  blick=mische(1,-1,weich(teil(t,klein?.23:.1,klein?.705:.483)))
  neigung=mische(l.a,0,weich(t*1.8))-.132*Math.sin(t*pi)
  landung=1-weich(t*5.8)+weich(teil(t,.81,1))
 }else{
  x=d.x;h=d.y;breite=d.b;blick=-1;landung=1
 }
 const hub=weich(abheben)*weich(teil(y,c-v*.29,c))
 landung*=1-hub
 h-=hub*d.b*.217
 const luft=1-landung
 x+=luft*breite*(.027*Math.sin(zeit*1.419)+.008*Math.sin(zeit*2.75))
 h+=luft*breite*(.023*Math.cos(zeit*2.375)+.006*Math.sin(zeit*4.85))
 blick+=luft*.043*Math.sin(zeit*1.251)
 neigung+=luft*.041*Math.sin(zeit*2.771)
 return {x:Math.min(w-breite*.461,Math.max(breite*.458,x)),y:h,b:breite,blick,neigung,landung}
}

export async function begleiten({ruht,dreht}){
 const flieger=q('.flieger'),fuss=q('.fussschatten'),steuerung=q('.steuerung')
 const c=flieger.querySelector('canvas'),tier=await biene(c)
 const titel=q('.titelglas'),ware=q('.glas'),sonne=q('.sonne'),wiese=q('.wiese .grund'),zitat=q('.zwischen'),text=q('.intro h1')
 let zug=null,id=0,zeit=0,dann=0,hub=0,steht=false,offen=false,gefroren=null
 const pixel=300
 function start(){
  if(!id&&!document.hidden)id=requestAnimationFrame(zeichnen)
 }
 function messen(){
  const y=scrollY
  const ort=el=>{const r=el.getBoundingClientRect();return {width:r.width,height:r.height,top:r.top+y,left:r.left,right:r.right}}
  const w=document.documentElement.clientWidth,v=innerHeight
  if(!w||!v)return
  const anker=parseFloat(getComputedStyle(wiese).objectPosition)/100
  zug=stationen({w,v,glas:ort(ware),titel:ort(titel),tafel:ort(sonne),blume:ort(wiese),zeile:ort(text),seite:ort(zitat),anker,verkauf:ort(q('.verkauf')),kopf:q('header').offsetHeight})
  const dim=Math.min(650,Math.max(310,Math.round(Math.max(zug.start.b,zug.bluete.b,zug.deckel.b)*Math.max(1.5,devicePixelRatio))))
  if(c.width!==dim){c.width=dim;c.height=dim}
  steht=false;gefroren=null
  start()
 }
 function zeichnen(ms){
  id=0
  if(document.hidden||offen||!zug)return
  const y=Math.max(0,scrollY)
  const still=ruht()
  const dt=dann?Math.min(.046,(ms-dann)*.001):0
  dann=ms
  if(!still)zeit+=dt
  const ohneSchalter=y>=zug.ende
  if(steuerung.hidden!==ohneSchalter)steuerung.hidden=ohneSchalter
  const drehtJetzt=dreht()
  hub=still?0:klemme(hub+dt*(drehtJetzt?6.85:-3.11))
  const p=gefroren||ort(zug,y,zeit,hub)
  if(still)gefroren=p
  const sichtbar=p.y+p.b*.53>y&&p.y-p.b*.53<y+innerHeight&&!(y>=zug.ende&&ware.classList.contains('ohne-foto'))
  const sitzt=p.landung===1&&!drehtJetzt
  if(flieger.hidden===sichtbar)flieger.hidden=!sichtbar
  if(!sichtbar){steht=false;return}
  if(!sitzt||steht!==p.y){
   tier.bild({zeit,blick:p.blick,neigung:p.neigung,landung:p.landung,ruhe:still})
   flieger.style.transform='translate3d('+(p.x-p.b*.5)+'px,'+(p.y-p.b*.5)+'px,0) scale('+p.b/pixel+')'
   fuss.style.opacity=String(.86*weich(teil(p.landung,.625,1)))
   fuss.style.transform='translate('+-Math.sin(p.neigung)*pixel*.24+'px,'+((Math.cos(p.neigung)-1)*pixel*.24)+'px) rotate('+p.neigung+'rad)'
  }
  steht=sitzt?p.y:false
  if(!sitzt&&!still)start()
 }
 function aendern(){
  offen=!!document.querySelector('dialog[open]')
  steht=false;gefroren=null;dann=0
  if(!offen)start()
 }
 // Nur beim Ändern der Geometrie messen. Beim Scrollen bleiben Layout und
 // Schriften unberührt. Mit gefalteten Flügeln gibt es keine Bildschleife.
 const beobachter=new ResizeObserver(messen)
 for(const el of [sonne,titel,ware,wiese,zitat,text])beobachter.observe(el)
 ware.addEventListener('glaswechsel',messen)
 // Der erste Umlauf kann erst nach Laden der 360°-Ansichten beginnen.
 // Auch nach einer Lücke zwischen Klick und Bewegung abheben.
 ware.addEventListener('glasbewegung',()=>{steht=false;start()})
 document.fonts.ready.then(messen)
 document.addEventListener('visibilitychange',aendern)
 addEventListener('pageshow',messen)
 addEventListener('resize',messen)
 addEventListener('scroll',start,{passive:true})
 for(const n of ['pointerdown','pointerup','pointercancel','click','keydown']){
  q('.buehne').addEventListener(n,()=>{steht=false;start()},{passive:true})
 }
 messen()
 return {messen,aendern}
}
