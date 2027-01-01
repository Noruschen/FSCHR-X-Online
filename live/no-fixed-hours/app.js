import {seitenende} from '../../src/js/seitenende.js'
import { rueckweg } from '../../src/js/rueckweg.js'
import { ruhe } from '../../src/js/ruhe.js'
import { artikel, katalog, schauseite, gegenseite, ton, preisschild } from './teile.js'
import { tasche } from './tasche.js'
import { auslage } from './ansicht.js'
import { laufsteg } from './laufsteg.js'
import { staender } from './stange.js'

// Ein Tippen darf beim Schliessen eines nativen Dialogs keinen
// Tastaturrahmen um die ganze unsichtbare Fläche am Bügel setzen.
const zeiger=()=>document.documentElement.classList.add('zeiger')
document.addEventListener('pointerdown',zeiger,true)
document.addEventListener('touchstart',zeiger,{capture:true,passive:true})
document.addEventListener('keydown',e=>{
 if(!e.metaKey&&!e.altKey&&!e.ctrlKey)document.documentElement.classList.remove('zeiger')
},true)
const el = s=>document.querySelector(s)
const liste = el('.artikel'), merkdialog = el('.wunsch'), nav = el('.navigation')
const herzen = el('[data-merkliste]'), anzahl = el('.anzahl'), taschenknopf = el('[data-tasche]')
const status = el('[role=status]')
const merkID = 'nfh-merkzettel-1'
const herz = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 21C11 20 2 14 2 8A5.5 5.5 0 0 1 12 5A5.5 5.5 0 0 1 22 8C22 14 13 20 12 21Z"/></svg>'
const kreuz = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 4L20 20M4 20L20 4"/></svg>'
const gemerkt = new Set()
try {
 const daten = JSON.parse(sessionStorage.getItem(merkID)||'[]')
 if(Array.isArray(daten)) for(const id of daten.slice(0,katalog.length)) if(artikel(id))gemerkt.add(id)
} catch { /* Auch ohne Browserspeicher im aktuellen Seitenaufruf nutzbar. */ }

let kontakt, vorher, sortierung='alle'
const ausgang = (fokus=kontakt) => {
 if(!fokus?.isConnected || fokus.closest('dialog:not([open])'))fokus=vorher
 // Native Dialoge geben den Fokus oft schon vor dem close-Ereignis zurück.
 // Ist jemand inzwischen weitergetabbt, bleibt die neue Auswahl bestehen.
 const aktuell=document.activeElement
 if(aktuell&&aktuell!==document.body&&aktuell!==fokus&&aktuell.matches(':focus-visible')&&!aktuell.closest('dialog:not([open])'))return
 if(fokus?.isConnected)fokus.focus({preventScroll:true})
}
function merkenFokus(btn){
 kontakt=btn
 if(btn&&!btn.closest('dialog'))vorher=btn
}
const beutel = tasche({
 teile:katalog,
 beiMenge(n){
  anzahl.textContent=n
  taschenknopf.setAttribute('aria-label','Tasche '+n+(n===1?' Teil':' Teile')+', öffnen')
 },
 beiRueckkehr(){ausgang()}
})

function merkTaste(t) {
 return `<button class="herz" aria-label="${t.name} merken" data-herz="${t.id}" aria-pressed="${gemerkt.has(t.id)}">${herz}</button>`
}
function anzeige(){
 herzen.querySelector('.zaehler').textContent=gemerkt.size
 herzen.querySelector('.zaehler').hidden=!gemerkt.size
 herzen.setAttribute('aria-label','Merkliste öffnen, '+gemerkt.size+(gemerkt.size===1?' Teil':' Teile'))
 for(const btn of document.querySelectorAll('[data-herz]')){
  btn.setAttribute('aria-pressed',String(gemerkt.has(btn.dataset.herz)))
 }
}
function karten(){
 const alles=['heron','trout','moth','kai','werft','beton','jetty','drift','luna'].map(artikel)
 const auswahl=alles.filter(t=>sortierung==='alle'||(t.schuh?'schuhe':t.hose?'unten':'oben')===sortierung)
 liste.innerHTML=auswahl.map(t=>`<article class="karte">
  <button class="produkt" data-teil="${t.id}" aria-haspopup="dialog">
   <span class="papier"><img loading="lazy" alt="" decoding="async" src="${schauseite(t)}"><img loading="lazy" alt="" decoding="async" src="${gegenseite(t)}"></span>
   <span class="produktinfo"><strong>${t.name}</strong><span>${preisschild(t.preis)}</span><small>${ton(t)}</small></span>
  </button>${merkTaste(t)}</article>`).join('')
}
document.addEventListener('stoffwahl',e=>{
 const t=artikel(e.detail.id)
 const knopf=liste.querySelector('[data-teil="'+t.id+'"]')
 if(!knopf)return
 const fotos=knopf.querySelectorAll('img')
 fotos[0].src=schauseite(t)
 fotos[1].src=gegenseite(t)
 knopf.querySelector('small').textContent=ton(t)
})
function merkliste(){
 const items = [...gemerkt].map(artikel)
 merkdialog.innerHTML=`<div class="dialogzeile"><h2 id="wunschtitel">Merkliste</h2><button class="rund" data-ende aria-label="Merkliste schliessen">${kreuz}</button></div>`+
  (items.length?items.map(t=>`<article class="fund">
   <button data-teil="${t.id}" aria-haspopup="dialog"><img src="${schauseite(t)}" alt=""><span><strong>${t.name}</strong><small>${ton(t)}</small><span>${preisschild(t.preis)}</span></span></button>
   <button class="herz" aria-label="${t.name} von der Merkliste entfernen" data-herz="${t.id}" aria-pressed="true">${herz}</button></article>`).join(''):
    '<p>Noch nichts gemerkt. Tippe bei einem Teil auf das Herz.</p>')+
  '<a href="#kollektion" class="direkt">Zur Kollektion <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 12H21M13 4L21 12L13 20"/></svg></a>'
}

const auswahl = auslage({
 merkTaste, ruhe,
 inDieTasche(positionen){
  beutel.hinzufuegen(positionen)
 },
 zurueck(){ausgang()}
})
function dialog(d){
 if(d===merkdialog)merkliste()
 d.showModal()
 d.querySelector('button')?.focus({preventScroll:true})
 d.scrollTop=0
}
for(const d of [nav,merkdialog]){
 d.addEventListener('click',e=>{
  if(e.target.closest('[data-ende],a[href]')||e.target===d&&ausserhalb(d,e))d.close()
 })
}
function ausserhalb(dialog,e){
 const r=dialog.getBoundingClientRect()
 return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom
}

const schau=(t,btn,seite,quelle)=>{
 merkenFokus(btn)
 auswahl.produkt(t,seite,false,quelle)
}
document.addEventListener('click',e=>{
 if(e.defaultPrevented)return
 const btn=e.target.closest('button')
 if(!btn)return
 const a=btn.dataset
 if(a.herz){
  if(!artikel(a.herz))return
  const alt=gemerkt.delete(a.herz)
  if(!alt)gemerkt.add(a.herz)
  try{sessionStorage.setItem(merkID,JSON.stringify([...gemerkt]))}catch{}
  if(merkdialog.open){
   const index=[...merkdialog.querySelectorAll('[data-herz]')].indexOf(btn)
   merkliste()
   const neue=merkdialog.querySelectorAll('[data-herz]')
   ;(neue[Math.min(index,neue.length-1)]||merkdialog.querySelector('[data-ende]')).focus({preventScroll:true})
  }
  status.textContent=artikel(a.herz).name+(alt?' von der Merkliste entfernt.':' gemerkt.')
  anzeige()
 }else if('filter' in a){
  if(sortierung===a.filter)return
  sortierung=a.filter
  document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',b===btn?'true':'false'))
  karten()
  status.textContent=liste.children.length+' Teile angezeigt.'
 }else if('menu' in a){
  dialog(nav)
 }else if('merkliste' in a){
  merkenFokus(btn)
  dialog(merkdialog)
 }else if('tasche' in a){
  merkenFokus(btn)
  beutel.oeffnen()
 }else if('look' in a){
  merkenFokus(btn)
  auswahl.outfit(Number(a.look))
 }else if(a.teil&&artikel(a.teil)){
  if(merkdialog.open)merkdialog.close()
  schau(artikel(a.teil),btn)
 }
})

karten()
anzeige()
document.documentElement.classList.add('aktiv')
rueckweg()
staender({schau,ruhe,melde:text=>{status.textContent=text}})
laufsteg({schau,ruhe,melde:text=>{status.textContent=text}})

seitenende()
