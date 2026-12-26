// Pair only the selected work with its detail image. Let the browser handle navigation and restore the viewport.
(() => {
 const reduced=matchMedia('(prefers-reduced-motion:reduce)')
 const root=document.documentElement
 function key(address){
  if(!address)return ''
  const last=new URL(address).pathname.split('/').filter(Boolean).at(-1)
  return [...document.querySelectorAll('[data-cover]')].some(el=>el.dataset.cover===last)?last:''
 }
 function prepare(event){
  const vt=event.viewTransition
  if(!vt)return
  vt.ready.catch(()=>{})
  vt.finished.catch(()=>{})
  vt.updateCallbackDone?.catch(()=>{})
  if(reduced.matches||root.classList.contains('ruhig')){vt.skipTransition();return}
  const nav=event.activation||window.navigation?.activation
  const live=[nav?.from?.url,nav?.entry?.url].find(u=>u&&new URL(u).pathname.includes('/live/'))
  const from=key(nav?.from?.url),to=key(nav?.entry?.url)
  const before=event.type==='pageswap'
  const index=root.dataset.page==='index'
  let image
  const page=root.dataset.page
  if(live){
   const ziel=new URL(live)
   if(!['','#oben','#looks','#anfang'].includes(ziel.hash))return
   const demo=document.querySelector('[data-uebernahme]')||document.querySelector('.keyimage [data-cover]')
   const paar=demo?.dataset.uebernahme||demo?.dataset.cover
   if(!['no-fixed-hours','kates-cake'].includes(paar)||!ziel.pathname.endsWith('/'+paar+'/'))return
   if(!document.querySelector('#nfh-detail:not([hidden])'))image=demo
  }else if((index&&(before?to:from)==='perlmutt')||(page==='perlmutt'&&new URL((before?nav?.entry:nav?.from)?.url||location.href).pathname===new URL('../',location.href).pathname)){
   image=document.querySelector('.poster')
  }else if(index){
   const project=before?to:from
   if(project)image=document.querySelector('.work [data-cover="'+project+'"]')
  }else if(document.querySelector('.keyimage [data-cover]')){
   const adjacent=before?to:from
   // On history traversal the other end may be the next-work preview again.
   const preview=adjacent&&document.querySelector('.weiter [data-cover="'+adjacent+'"]')
   image=preview||document.querySelector('.keyimage [data-cover]')
  }
  if(image){
   const bounds=image.getBoundingClientRect()
   if(bounds.bottom<0||bounds.top>=innerHeight)image=null
  }
  if(image){
   image.style.viewTransitionName='arbeit'
   // Only the incoming, still undecoded photo may hold the last frame.
   const img=image.querySelector('.eis__bild img,.kc-foto img:not([hidden])')||image.querySelector('img')
   if(!before&&img&&!img.complete&&vt.waitUntil){
    vt.waitUntil(Promise.race([img.decode().catch(()=>{}),new Promise(resolve=>setTimeout(resolve,180))]))
   }
  }
  function release(){if(image)image.style.removeProperty('view-transition-name')}
  vt.finished.then(release,release)
 }
 addEventListener('pageswap',prepare)
 addEventListener('pagereveal',prepare)
})()
