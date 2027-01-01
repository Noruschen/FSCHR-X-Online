// Beim Zurückblättern stellt WebKit die Position teilweise schon vor der
// Artikel- und Sortenwahl her. Merke für diesen Verlaufseintrag nur die
// angeklickte Stelle im Fuss. Der Abstand bleibt auch bei einer Drehung richtig.
export function seitenende(){
 const fuss=document.querySelector('footer')
 if(!fuss)return
 const links=()=>[...fuss.querySelectorAll('a[href]')]
 fuss.addEventListener('click',e=>{
  if(e.button||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return
  const a=e.target.closest('a[href]')
  if(!a||a.target==='_blank'||a.origin!==location.origin||a.pathname===location.pathname)return
  const ort={nr:links().indexOf(a),anteil:a.getBoundingClientRect().top/innerHeight}
  try{history.replaceState({...history.state,studioFuss:ort},'')}catch{}
 },true)
 addEventListener('pageshow',e=>{
  const zustand=history.state
  if(!zustand?.studioFuss)return
  const {studioFuss:{nr,anteil},...rest}=zustand
  try{history.replaceState(rest,'')}catch{}
  const link=links()[nr]
  if(!link||(!e.persisted&&performance.getEntriesByType('navigation')[0]?.type!=='back_forward'))return
  requestAnimationFrame(()=>{
   const y=link.getBoundingClientRect().top-anteil*innerHeight
   if(Math.abs(y)>8)scrollBy({top:y,behavior:'instant'})
  })
 })
}
