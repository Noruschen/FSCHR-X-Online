const q = sel => document.querySelector(sel)
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const works = q('.works')
document.addEventListener('click', e=>{
  if (!works.contains(e.target) || e.target.closest('.index a')) works.open=false
})
document.addEventListener('keydown',e=>{
  if (e.key==='Escape' && works.open) {
    works.open=false
    q('summary').focus()
  }
})
works.addEventListener('focusout',e=>{ if(e.relatedTarget && !works.contains(e.relatedTarget)) works.open=false })
window.addEventListener('pagehide',()=>{works.open=false})

if (q('.floors')) {
  const choices = {
    haus:['','Ein Rundgang durch die Druckerei'],
    offen:['auf','Drucksaal im Obergeschoss'],
    unten:['eg','Empfang, Schneidemaschine und Papierlager'],
    skizze:['zeichnung','Skizze des Gebäudes']
  }
  const hit=q('.hit')
  function floor(){
    const hash = location.hash.slice(1)
    const name = Object.hasOwn(choices,hash) ? hash : 'haus'
    document.body.classList.remove('auf','eg','zeichnung')
    const [css,label] = choices[name]
    if(css) document.body.classList.add(css)
    q('#stand').textContent=label
    for(const a of document.querySelectorAll('.floors a')) {
      if(a.hash==='#'+name) a.setAttribute('aria-current','true')
      else a.removeAttribute('aria-current')
    }
    hit.href='/printsim/#leitstand'
    hit.ariaLabel=name==='offen'?'Zum Leitstand fahren':'Dach öffnen und zum Leitstand fahren'
  }
  // Die erste Ebene bleibt stehen, bis das Bild mit dem geöffneten Dach verfügbar ist.
  Promise.all([q('.offen img').decode(), q('.dach img').decode()]).catch(()=>{}).then(floor)
  window.addEventListener('hashchange',floor)
  document.querySelectorAll('a[href="#skizze"],a[href="#unten"], .floors a').forEach(a=>{
    a.addEventListener('click',()=>window.scrollTo(0,0))
  })
  const slider=q('#compare')
  function split(){
    q('.proof').style.setProperty('--split',slider.value+'%')
    slider.setAttribute('aria-valuetext',slider.value+' Prozent Skizze')
  }
  slider.addEventListener('input',split)
  slider.addEventListener('keydown',e=>{
    if(/^(Arrow|Home|End|Page)/.test(e.key))q('.drawing').scrollIntoView({block:'center'})
  })
  window.addEventListener('pageshow',split)
  for(const button of document.querySelectorAll('[data-split]')){
    button.addEventListener('click',()=>{slider.value=button.dataset.split;split()})
  }
  const drawing=q('.proof')
  function draw(e) {
    const r=drawing.getBoundingClientRect()
    slider.value=(e.clientX-r.left)*100/r.width
    split()
  }
  drawing.onpointerdown=e=>{ drawing.setPointerCapture(e.pointerId);draw(e) }
  drawing.onpointermove=e=>{ if(drawing.hasPointerCapture(e.pointerId))draw(e) }
  split()

}
if(q('#detail')){
  const detail=q('#detail')
  let trigger=null, returnY=0
  if(location.hash==='#kaefer')q('#bild').scrollIntoView()
  function sync(){
    if(location.hash==='#kaefer'){
      if(!detail.open)detail.showModal()
    } else if(detail.open){
      detail.close()
      // Beim Verlaufssprung setzt Chromium nach popstate den Fokus auf #bild.
      if(trigger)requestAnimationFrame(()=>{
        if(detail.open)return
        window.scrollTo(0,returnY)
        trigger.focus({preventScroll:true})
      })
    }
  }
  function close(){
    if(history.state?.fromPainting)history.back()
    else {
      history.replaceState(null,'',location.pathname+location.search+'#bild')
      sync()
      q('#bild').scrollIntoView()
      q('.canvas').focus({preventScroll:true})
    }
  }
  for(const a of document.querySelectorAll('a[href="#kaefer"]')){
    a.addEventListener('click',e=>{
      if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return
      e.preventDefault()
      trigger=a
      returnY=window.scrollY
      history.pushState({fromPainting:true},'','#kaefer')
      sync()
    })
  }
  detail.addEventListener('cancel',e=>{e.preventDefault();close()})
  detail.addEventListener('click',e=>{
    if(e.target===detail || e.target.closest('button'))close()
  })
  const canvas=q('.canvas')
  if('IntersectionObserver' in window && !motion.matches){
    const unfold=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting || entry.intersectionRatio<.32)return
      unfold.disconnect()
      if(!detail.open)canvas.classList.add('unfold')
    },{threshold:[.32]})
    unfold.observe(canvas)
  }
  window.addEventListener('popstate',sync)
  window.addEventListener('hashchange',sync)
  sync()
}

function header(){
  document.body.classList.toggle('reading',scrollY>65)
}
addEventListener('scroll',header,{passive:true})
header()

// Die Links bleiben normale Navigation. Nur die Bildposition wird im selben Tab
// für den nächsten Aufruf übergeben. Ohne Speicher oder Bewegung entfällt die Montage.
const key='fschr-bildwechsel'
const plain=e=>e.button===0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey
// Gleiche Stelle nach dem Wechsel über das Arbeitsmenü oder einen Projektlink.
// Im Verlauf bleibt die Position bei der jeweiligen Seite, auch mit Sprungmarke.
document.addEventListener('click',e=>{
  const a=e.target.closest('a')
  if(!a || a.origin!==location.origin || a.pathname===location.pathname || !plain(e))return
  history.replaceState({...history.state,position:{y:scrollY,w:innerWidth}},'')
},true)
addEventListener('pageshow',()=>{
  const pos=history.state?.position
  if(!pos || Math.abs(pos.w-innerWidth)>30)return
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    window.scrollTo({top:pos.y,behavior:'instant'})
    header()
  }))
})
const calm=()=>motion.matches || navigator.connection?.saveData
for(const [link,picture] of [['.to-art','.console'],['.author','.canvas']]){
  q(link)?.addEventListener('click',e=>{
    if(calm()||!plain(e))return
    const {x,y,width,height}=q(picture).getBoundingClientRect()
    if(y>innerHeight || y+height<0)return
    try{
      sessionStorage.setItem(key,JSON.stringify({
        page:e.currentTarget.pathname,x,y,width,height,at:Date.now(),viewport:innerWidth
      }))
    }catch{/* Private Einstellungen erlauben weiterhin den direkten Link. */}
  })
}
function take(){
  try{
    const data=JSON.parse(sessionStorage.getItem(key))
    if(!data)return
    sessionStorage.removeItem(key)
    if(calm() || data.page!==location.pathname || location.hash || Date.now()-data.at>4000 ||
       performance.getEntriesByType('navigation')[0]?.type!=='navigate' ||
       Math.abs(data.viewport-innerWidth)>24)return
    return data
  }catch{return}
}
// Die sichtbare Druckfläche wird beim Öffnen zum Bildausschnitt der Projektseite.
for(const a of document.querySelectorAll('.edition a')){
 a.addEventListener('click',e=>{
   if(!plain(e)||calm())return
   const r=a.querySelector('.print').getBoundingClientRect()
   if(r.bottom<30 || r.top>innerHeight-30)return
   const cut=[r.top,innerWidth-r.right,innerHeight-r.bottom,r.left].map(n=>Math.max(0,Math.round(n)))
   try{sessionStorage.setItem(key,JSON.stringify({page:a.pathname,cut,at:Date.now(),viewport:innerWidth}))}catch{}
 })
}
const arrivalData=take()
const originRect=arrivalData?.cut?null:arrivalData
if(arrivalData?.cut && Array.isArray(arrivalData.cut) && arrivalData.cut.every(Number.isFinite)){
 const panel=q('main>section')||q('main')
 const last=document.body.classList.contains('zeichen')
 const horizontal=document.body.classList.contains('printsim')
 const first=arrivalData.cut.map(n=>n+'px').join(' ')
 const mid=arrivalData.cut.map((n,i)=>n*(i%2===Number(horizontal) ? .04 : .5)+'px').join(' ')
 const still=last?panel.querySelector(':scope>svg'):panel.querySelector('.folio, .set, picture>img')
 if(panel && still){
   document.body.classList.add('entering')
   const cover=animate(panel,[
     {clipPath:'inset('+first+')'},
     {clipPath:'inset('+mid+')',offset:.45},
     {clipPath:'inset(0px)'}
   ],670)
   cover.finished.catch(()=>{}).finally(()=>document.body.classList.remove('entering'))
   animate(still,[{scale:last?'.58':horizontal?'1.32':'1.12',rotate:last?'-45deg':'0deg'},
     {scale:'1',rotate:'0deg'}],840)
   animate(panel.querySelector('.caption')||panel.firstElementChild,[{opacity:0},{opacity:1}],350,230)
 }
}
function bridge(rect,kind){
  const el=document.createElement('div')
  el.className='bridge '+kind
  el.ariaHidden='true'
  for(const [k,v] of Object.entries({left:rect.x,top:rect.y,width:rect.width,height:rect.height})){
    el.style[k]=v+'px'
  }
  document.body.append(el)
  addEventListener('pagehide',()=>el.remove(),{once:true})
  return el
}
function shift(rect,goal){
  const dx=goal.left+goal.width/2-rect.x-rect.width/2
  const dy=goal.top+goal.height/2-rect.y-rect.height/2
  return 'translate('+dx+'px,'+dy+'px)'
}
function animate(el,frames,duration,delay=0){
  const a=el.animate(frames,{duration,delay,fill:'both',easing:'cubic-bezier(.35,.02,.16,1)'})
  const stop=()=>a.cancel()
  addEventListener('pagehide',stop,{once:true})
  a.onfinish=()=>{
    removeEventListener('pagehide',stop)
    a.cancel()
  }
  return a
}
const fadeIn=(el,duration,delay)=>animate(el,[{opacity:0},{opacity:1}],duration,delay)
if(originRect && q('.folio')){
  const r=originRect
  const stage=bridge(r,'console')
  stage.innerHTML='<img src="/bilder/ablage.webp" alt=""><span class="sheet"><img src="/bilder/web.webp" alt=""></span>'
  const sheet=stage.querySelector('.sheet')
  const screen=q('.folio')
  const next=screen.getBoundingClientRect()
  const portrait=next.height>next.width
  const factor=next.width/(r.width*.471545*.952)
  const offset=shift(r,next)
  const start='translateY(-50%) translate(0px,0px) perspective('+r.width*.627905+'px) rotateX(44.1619deg) scale(1)'
  const end='translateY(-50%) '+offset+' perspective('+r.width*.628+'px) rotateX(0deg) scale('+factor+')'
  // Derselbe Drehpunkt und Blickwinkel wie auf dem 3D-Pult. Das Webbild
  // bleibt unverzerrt, auch wenn es sich zur Hochformatfassung öffnet.
  animate(stage.firstChild,[{opacity:1},{opacity:0}],740).onfinish=()=>stage.firstChild.style.opacity='0'
  animate(sheet,[{transform:start},{transform:end}],820)
  fadeIn(screen,350,portrait?320:480)
  if(portrait){
    animate(screen,[{clipPath:'inset(35% 0)'},{clipPath:'inset(0% 0)'}],550,310)
  }
  fadeIn(q('.caption'),380,390)
  animate(stage,[{opacity:1},{opacity:0}],portrait?260:240,portrait?510:560).onfinish=()=>stage.remove()
}
if(originRect && q('.desk')){
  const r=originRect
  const overlay=bridge(r,'painting')
  overlay.innerHTML='<img alt="" src="/bilder/gemalt.webp">'
  const sketch=q('.desk img')
  const next=sketch.getBoundingClientRect()
  const dest=shift(r,next)
  const from=shift(next,{left:r.x,top:r.y,width:r.width,height:r.height})
  animate(overlay,[
    {transform:'translate(0px,0px) perspective(1150px) rotateY(0deg) rotate(0deg)'},
    {transform:dest+' perspective(1150px) rotateY(-93deg) rotate(-7deg)'}
  ],410).onfinish=()=>overlay.remove()
  animate(sketch,[
    {transform:from+' perspective(1150px) rotateY(89deg) rotate(-7deg)',opacity:0},
    {opacity:1,offset:.22},
    {transform:'translate(0px,0px) perspective(1150px) rotateY(0deg) rotate(-7deg)',opacity:1}
  ],570,250)
  animate(q('.desk img+img'),[{opacity:0,transform:'translate(16%,-24%) rotate(15deg)'},{opacity:1,transform:'rotate(6deg)'}],490,420)
  fadeIn(q('.about div+div'),440,190)
}

// Der erste Strich und das Modell sind aus derselben Kamera gerendert.
const draft=q('.draft')
const navType=performance.getEntriesByType('navigation')[0]?.type
if(draft){
  if(calm() || navType==='back_forward')draft.remove()
  else {
    const paper=draft.querySelector('img'), model=q('.studio img')
    const ready=Promise.all([paper.decode(),model.decode()])
    ready.then(()=>{
      if(draft.isConnected)draft.classList.add('draw')
    }).catch(()=>draft.remove())
    draft.addEventListener('animationend',e=>{if(e.target===draft)draft.remove()})
    // Bei später Bildantwort darf der Timer die schon laufende Skizze nicht abbrechen.
    setTimeout(()=>{if(!draft.classList.contains('draw'))draft.remove()},3300)
  }
}

// Die Seite bleibt jederzeit normal scrollbar. Der Film gehört zum ersten Bild.
const intro=q('.intro')
const vertical=matchMedia('(max-aspect-ratio:4/5)')
const economical=()=>navigator.connection?.downlink<5 || /2g|3g/.test(navigator.connection?.effectiveType)
function filmSource(small){
 return small
  ? (vertical.matches?'/film/fahrt-mobil-klein.mp4':'/film/fahrt-klein.mp4')
  : (vertical.matches?'/film/fahrt-mobil.mp4':'/film/fahrt.mp4')
}
if(intro){
 const section=q('.stage'),reel=q('.reel'),toggle=q('.playback')
 const label=reel.querySelector('a'),tour=q('.tour')
 const automatic=!location.hash && !calm() && navType!=='back_forward' && !economical()
 const chapters=[
   [0,'Ich baue das Druckhaus in 3D.','/druckhaus/',4],
   [1.95,'Mit PrintSim zeige ich den Bogenlauf.','/printsim/',5],
   [4.62,'Für Chilla gestalte ich eine Website.','/chilla/',4]
 ]
 const tracks=section.querySelectorAll('.ink-trace path')
 const hit=section.querySelector('.hit')
 // Die Bogenkante wird am Druckwerk in vier Farbauszüge aufgeteilt.
 let lastTick=-1
 function trace(t){
   const tick=Math.floor(t*30)
   if(lastTick===tick)return
   lastTick=tick
   const distance=Math.min(1,t/6.5)
   const wave=Math.sin(Math.PI*distance)**2
   for(const [i,path] of tracks.entries()){
     const amplitude=(5+i*1.5)*wave
     const y=25+(i-1.5)*(1+3*wave)
     let d='M-20 '+y
     for(let j=0;j<12;j++){
        const x=j*92-20,phase=j*.84-t*2.4+i*.86
        const offset=amplitude*Math.sin(phase)
        d+=' C'+(x+40)+' '+(y+offset*2)+' '+(x+46)+' '+(y-offset*2)+' '+(x+92)+' '+(y+amplitude*.55*Math.sin(phase+1))
     }
     path.setAttribute('d',d)
   }
 }
 function chapterTitle(k){
   const [,,href,accent]=chapters[k]
   label.href=href
   const sentence=label.firstElementChild
   sentence.replaceChildren()
   for(const [i,word] of chapters[k][1].split(' ').entries()){
     const el=document.createElement('span')
     el.textContent=word
     if(i>=accent)el.className='emphasis'
     el.style.setProperty('--delay',i*45+'ms')
     sentence.append(el,' ')
   }
 }
 // Das Schlussbild ist deckungsgleich mit dem Bogen am Leitstand.
 function enterArtwork(e){
   if(!plain(e) || !intro.ended || calm())return
   const v=intro.getBoundingClientRect()
   const width=v.width*(vertical.matches?1.44:1),height=width*1000/2074
   const x=v.left+(v.width-width)/2,y=v.top+(v.height-height)/2
   try{sessionStorage.setItem(key,JSON.stringify({page:'/chilla/',x,y,width,height,at:Date.now(),viewport:innerWidth}))}catch{}
 }
 for(const a of [hit,label])a.addEventListener('click',enterArtwork)
 let inView=true,manualPause=false,started=false,stopped=false,frame,chapter=-1
 const shouldPlay=()=>!stopped && !manualPause && inView && !document.hidden && !document.body.classList.contains('filming')
 function paint(){
   const t=intro.currentTime
   const k=chapters.findLastIndex(([at])=>t>=at)
   if(k!==chapter && k>=0){
     chapter=k
     chapterTitle(k)
   }
   trace(t)
   if(intro.duration)toggle.style.setProperty('--played',100*t/intro.duration+'%')
   cancelAnimationFrame(frame)
   if(!intro.paused && !intro.ended)frame=requestAnimationFrame(paint)
 }
 function display(){
   const paused=intro.paused || intro.ended
   hit.href=intro.ended?'/chilla/':'/printsim/#leitstand'
   hit.ariaLabel=intro.ended?'Webentwurf für Chilla Mosby öffnen':'Zum Leitstand fahren'
   toggle.setAttribute('aria-label',intro.ended?'Film nochmals abspielen':paused?'Film abspielen':'Film pausieren')
   toggle.classList.toggle('paused',paused)
   paint()
 }
 function clear(){
   stopped=true
   intro.pause()
   reel.hidden=true
   section.classList.remove('started')
   tour.innerHTML='Dach öffnen'+tour.querySelector('svg').outerHTML
 }
 function update(){
   if(!started || stopped)return
   if(!shouldPlay()){intro.pause();return}
   if(!intro.paused || intro.ended)return
   intro.muted=true
   intro.playbackRate=.775
   intro.play().catch(e=>{
     if(e.name==='AbortError')return
     manualPause=true
     display()
   })
 }
 function start(){
   if(!automatic || calm() || scrollY>innerHeight*.35 || document.body.classList.contains('filming'))return
   // Die Wartezeit auf den Server sagt wenig über die verfügbare Bandbreite aus.
   const download=performance.getEntriesByName(q('.studio img').currentSrc).at(-1)
   const elapsed=download && download.responseEnd-download.responseStart
   const kbps=elapsed>0 && download.transferSize>0 ? 8*download.transferSize/elapsed : Infinity
   if(kbps<2100)return
   reel.hidden=false
   intro.src=filmSource(kbps<5200)
   started=true
   update()
 }
 intro.addEventListener('playing',()=>{
   if(!section.classList.contains('started')){
     const r=q('.set').getBoundingClientRect(),v=intro.getBoundingClientRect()
     const dx=r.x+r.width/2-v.x-v.width/2,dy=r.y+r.height/2-v.y-v.height/2
     intro.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+r.width/v.width+')'},{transform:'none'}],
       {duration:2300,easing:'ease-in-out'})
     section.classList.add('started')
     tour.innerHTML='Zum Leitstand'+tour.querySelector('svg').outerHTML
   }
   display()
 })
 for(const type of ['pause','ended','seeked'])intro.addEventListener(type,display)
 intro.addEventListener('error',clear)
 toggle.addEventListener('click',()=>{
    const replay=intro.ended
    manualPause=!intro.paused && !replay
    if(replay)intro.currentTime=0
    update()
 })
 addEventListener('pagehide',()=>{manualPause=true;intro.pause()})
 document.addEventListener('visibilitychange',update)
 if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{inView=entry.intersectionRatio>=.28;update()},{threshold:[.28]}).observe(section)
 }
 vertical.addEventListener('change',clear)
 motion.addEventListener('change',()=>{if(calm())clear()})
 if(automatic && draft?.isConnected)draft.addEventListener('animationend',e=>{
   if(e.target===draft)start()
 })
}

// Nur die Bilder in der Nähe des Lesebereichs laden. Ohne Script greift das noscript-Bild.
function mount(container){
 for(const t of container.querySelectorAll('template.plate'))t.replaceWith(t.content)
}
if('IntersectionObserver' in window){
 const photos=new IntersectionObserver(entries=>{
   for(const entry of entries)if(entry.isIntersecting){
     mount(entry.target)
     photos.unobserve(entry.target)
   }
 },{rootMargin:'170px 0px'})
 for(const t of document.querySelectorAll('template.plate'))photos.observe(t.parentElement)
}else mount(document)
const navLinks=[...document.querySelectorAll('header [data-topic]')]
const sections=[...document.querySelectorAll('.home main>section[id]')]
const leaves=q('.leaves'),symbol=q('.identity')
const clamp=value=>Math.min(1,Math.max(0,value))
let active,queued=false
function scrollEffects(){
 queued=false
 const h=innerHeight
 const distance=document.documentElement.scrollHeight-h
 const position=distance>0?clamp(scrollY/distance):0
 const here=position>.995?sections.at(-1):sections.findLast(s=>s.getBoundingClientRect().top<=h*.38)
 const plant=leaves?.getBoundingClientRect()
 document.documentElement.style.setProperty('--read',position)
 if(active!==here){
   active=here
   for(const link of navLinks){
     if(here && link.dataset.topic===here.id)link.setAttribute('aria-current','location')
     else link.removeAttribute('aria-current')
   }
 }
 if(motion.matches)return
 if(plant && plant.top<h && plant.bottom>0){
   const fraction=clamp((h-plant.top)/(plant.height*.6+h*.13))
   leaves.style.setProperty('--growth',.28+.72*fraction*(2-fraction))
 }
 if(symbol)symbol.style.setProperty('--apart',clamp(scrollY/(.55*h)))
}
for(const type of ['scroll','resize','pageshow'])addEventListener(type,()=>{
 if(!queued){queued=true;requestAnimationFrame(scrollEffects)}
},{passive:true})
scrollEffects()
const sample=q('.sample video')
if(sample && 'IntersectionObserver' in window){
 new IntersectionObserver(([e])=>{if(!e.isIntersecting)sample.pause()}).observe(sample)
}

if(q('.tracking')){
  const overlay=q('.tracking'), video=overlay.querySelector('video')
  const stop=overlay.querySelector('button'), title=overlay.querySelector('span')
  const target=q('#leitstand'), shade=q('.shade')
  const rest=[q('header'),q('footer'),...q('main').children].filter(item=>item && item!==overlay)
  const portrait=matchMedia('(max-aspect-ratio:4/5)')
  const arrival=()=>portrait.matches?'/bilder/ankunft-mobil.webp':'/bilder/ankunft.webp'
  const route='/printsim/#leitstand'
  let state='idle',guard,serial=0
  function clean(){
    serial++
    clearTimeout(guard)
    state='idle'
    video.pause()
    overlay.hidden=true
    for(const node of [video,shade,overlay])node.getAnimations().forEach(a=>a.cancel())
    video.removeAttribute('poster')
    if(video.hasAttribute('src')){
      video.removeAttribute('src')
      video.load()
    }
    overlay.classList.remove('landing','playing')
    document.body.classList.remove('filming')
    for(const el of rest)el.inert=false
  }
  function show(){
    overlay.hidden=false
    document.body.classList.add('filming')
    for(const el of rest)el.inert=true
    stop.focus({preventScroll:true})
  }
  function reach(){
    if(location.hash!=='#leitstand')history.pushState(null,'','#leitstand')
    target.scrollIntoView({block:'start'})
    header()
  }
  function done(){
    clean()
    target.focus({preventScroll:true})
  }
  // Die letzte Einstellung der Fahrt ist zugleich das erste Bild der Projektseite.
  // Beim direkten Aufruf oder Zurückblättern gibt es keine automatische Wiedergabe.
  function settle(){
    state='landing'
    clearTimeout(guard)
    overlay.classList.add('landing')
    reach()
    const r=q('.console').getBoundingClientRect()
    const v=video.getBoundingClientRect()
    const scale=r.width/(v.width*(portrait.matches?1.44:1))
    const x=r.x+r.width/2-v.x-v.width/2
    const y=r.y+r.height/2-v.y-v.height/2
    const crop=Math.max(0,(1-r.height/(scale*v.height))*50)
    const timing={duration:610,fill:'forwards',easing:'cubic-bezier(.25,.08,.15,1)'}
    shade.animate([{opacity:1},{opacity:0}],timing)
    const frame=video.animate([
      {transform:'none',clipPath:'inset(0%)',opacity:1},
      {opacity:1,offset:.72},
      {transform:'translate('+x+'px,'+y+'px) scale('+scale+')',clipPath:'inset('+crop+'% 0)',opacity:0}
    ],timing)
    frame.onfinish=done
    guard=setTimeout(done,800)
  }
  function finish(complete=false){
    if(state==='idle'||state==='leaving')return
    clearTimeout(guard)
    if(!target){
      state='leaving'
      video.pause()
      if(complete)try{sessionStorage.setItem('fschr-fahrt',String(Date.now()))}catch{}
      location.assign(route)
    }else if(complete)settle()
    else {reach();done()}
  }
  function nameFrame(){
    const t=video.currentTime
    const label=t<1.68?'Das Druckhaus':t>2.1 && t<4.16?'PrintSim':t>5?'Chilla Mosby':''
    if(label)title.textContent=label
    title.style.opacity=label?'1':'0'
  }
  function guardPlayback(ms){
    clearTimeout(guard)
    guard=setTimeout(()=>finish(),ms)
  }
  function play(e){
    if(!plain(e) || calm() || intro?.ended || (intro?.currentTime||0)>6.22)return
    e.preventDefault()
    if(state!=='idle')return
    draft?.remove()
    window.scrollTo({top:0,behavior:'instant'})
    state='loading'
    const id=++serial
    const at=intro?.currentTime||0
    intro?.pause()
    const start=target?2.12:document.body.classList.contains('auf') ? .84 : at
    const url=intro?.currentSrc || filmSource(economical())
    video.src=url+(start?'#t='+start:'')
    video.muted=true
    video.play().catch(()=>{if(serial===id)finish()})
    title.textContent=''
    show()
    guardPlayback(3200)
    delete video.dataset.warmed
  }
  video.addEventListener('playing',()=>{
    if(state!=='loading')return
    state='moving'
    overlay.classList.add('playing')
    guardPlayback(2400)
    nameFrame()
    const scene=q('.set')
    if(scene && !scene.closest(".started")){
      const r=scene.getBoundingClientRect(),v=video.getBoundingClientRect()
      // Von der exakten Position des Hauses in die volle Filmfläche fahren.
      const x=r.x+r.width/2-v.x-v.width/2,y=r.y+r.height/2-v.y-v.height/2
      video.animate([{transform:'translate('+x+'px,'+y+'px) scale('+r.width/v.width+')'},
        {transform:'none'}],{duration:Math.max(600,1900-video.currentTime*1000),easing:'ease-in-out'})
    }
  })
  video.addEventListener('timeupdate',()=>{
    if(state!=='moving')return
    guardPlayback(2400)
    // Erst auf Höhe der Auslage die Standbilder für die Ankunft vorbereiten.
    if(!target && video.currentTime>4 && !video.dataset.warmed){
      video.dataset.warmed='true'
      for(const src of [arrival(),'/bilder/leitstand.webp']){
        const img=new Image()
        img.fetchPriority='low'
        img.src=src
      }
    }
    nameFrame()
  })
  video.addEventListener('ended',()=>{if(state==='moving')finish(true)})
  video.addEventListener('error',()=>finish())
  stop.addEventListener('click',()=>finish())
  for(const link of document.querySelectorAll('.stage .hit,.stage .action:not(.discover),.press .action')){
    link.addEventListener('click',play)
  }
  addEventListener('keydown',e=>{if(e.key==='Escape')finish()})
  addEventListener('pagehide',clean)
  addEventListener('popstate',()=>{if(state!=='idle')clean()})
  motion.addEventListener('change',()=>{if(calm())finish()})
  portrait.addEventListener('change',()=>finish())
  if(target && location.hash==='#leitstand' && navType==='navigate' && !calm()){
    try{
      const stamp=Number(sessionStorage.getItem('fschr-fahrt'))
      sessionStorage.removeItem('fschr-fahrt')
      if(Date.now()-stamp<4000){
        state='arrival'
        video.poster=arrival()
        overlay.classList.add('playing','landing')
        show()
        guardPlayback(1550)
        const still=new Image()
        still.src=video.poster
        Promise.all([document.fonts.ready,still.decode(),q('.console img').decode()]).then(()=>{
          if(state==='arrival')requestAnimationFrame(()=>{if(state==='arrival')settle()})
        }).catch(()=>finish())
      }
    }catch{/* Die Sprungmarke funktioniert auch ohne Webspeicher. */}
  }
}
