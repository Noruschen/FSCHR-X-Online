import {waren,ware,gewicht,geld,mengeMax,summe} from './ernte.js'

const text={trio:'Sortenset',bluete:'Blütenhonig',linde:'Lindenhonig',wald:'Waldhonig'}
const gericht=id=>id==='trio'?'<div class="trio">'+waren.slice(0,3).map(w=>gericht(w.id)).join('')+'</div>':'<img width="160" height="160" src="glas/'+id+'.webp" alt="">'
const bild=(id,n)=>`<div class="posten" data-id="${id}">
  ${gericht(id)}
  <div>
   <h3>${text[id]}</h3><small>${gewicht(id)}</small>
   <div class="zaehler" role="group" aria-label="Menge für ${text[id]}">
    <button data-aktion="minus" aria-label="Einmal weniger ${text[id]}" ${n===1?'disabled':''}>−</button>
    <span>${n}</span>
    <button data-aktion="plus" aria-label="Einmal mehr ${text[id]}" ${n===mengeMax?'disabled':''}>+</button>
   </div>
  </div>
  <div class="spalte">
   <b>${geld(ware(id).preis*n)}</b>
   <button data-aktion="weg" aria-label="${text[id]} entfernen">Entfernen</button>
  </div>
 </div>`
const weiter=`<a href="#honig" class="taste" data-schliessen>Zum Honig <span aria-hidden="true">→</span></a>`
const leer=`<div class="leer"><img src="bild/siegel.svg" width="120" height="100" alt=""><h3>Dein Korb ist leer.</h3><p>Blüte, Linde oder Wald? Lern die drei Sorten kennen.</p>${weiter}</div>`
const ende=`<div class="leer"><img src="bild/siegel.svg" width="120" height="100" alt=""><h3>Das war der Probelauf.</h3><p>Du hast nichts bestellt oder bezahlt. Der Korb ist wieder leer. Es wurden keine Daten versendet.</p>${weiter}</div>`
const betrag=(was,n)=>`<p class="zeile"><span>${was}</span><b>${geld(n)}</b></p>`
function zeilen(korb){
 const {betrag:b,stueck}=summe(korb)
 if(!stueck)return leer
 return `<div class="liste">
  ${Array.from(korb,([id,n])=>bild(id,n)).join('')}
  <button data-aktion="weiter" class="link">Weiter einkaufen</button>
 </div>
 <div class="kassenende">
  ${betrag('Zwischensumme',b)}
  <p>Demo mit Beispielpreisen. Abholung gratis, Versand in der Schweiz CHF 7.00. Ab CHF 60.00 portofrei.</p>
  <button class="taste" data-aktion="kasse">Zur Demokasse <span aria-hidden="true">→</span></button>
 </div>`
}
function schluss(korb,abholen){
 const {porto,gesamt}=summe(korb,abholen)
 return `<div class="sendung">
   ${betrag(abholen?'Abholung':'Versand',porto)}
   <p class="porto">${abholen?'Abholung in Kriens. Der Ort ist fiktiv.':'Beispieladresse für die Demo<br>Beispielweg 1, 6000 Luzern'}</p>
  </div>
  <span class="lesbar" role="status">Total ${geld(gesamt)}</span>`
}
function pruefen(korb,abholen){
 const {porto,gesamt}=summe(korb)
 return `<div class="wahlweg">
   <button class="link" data-aktion="zurueck">← Korb bearbeiten</button>
   <h3>Deine Auswahl</h3>
   ${Array.from(korb,([id,n])=>betrag(n+' × '+text[id],n*ware(id).preis)).join('')}
   <fieldset>
    <legend>Wie kommt der Honig zu dir?</legend>
    <label><input type="radio" name="weg" value="post" ${abholen?'':'checked'}>Postversand <b>${geld(porto)}</b></label>
    <label><input type="radio" name="weg" value="abholen" ${abholen?'checked':''}>Abholen <b>Gratis</b></label>
   </fieldset>
   <div data-weg>${schluss(korb,abholen)}</div>
  </div>
  <div class="kassenende">
   <div data-total>${betrag('Total',gesamt-(abholen?porto:0))}</div>
   <p>Das ist eine Demo. Der letzte Schritt löst keine Bestellung oder Zahlung aus.</p>
   <button class="taste" data-aktion="fertig">Probelauf abschliessen <span aria-hidden="true">✓</span></button>
  </div>`
}
export function einkaufen(oeffnen){
 const knopf=document.querySelector('[data-korb]'), anzahl=knopf.querySelector('b')
 const dialog=document.querySelector('#tasche')
 const titel=dialog.querySelector('h2'), inhalt=dialog.querySelector('.inhalt'), meldung=dialog.querySelector('[data-meldung]')
 // Absichtlich nur im aktuellen Dokument. Selbst ein Neuladen leert die Demo.
 const korb=new Map()
 let abholen=false, schritt='korb'
 const hinweis=()=>{
  const {stueck}=summe(korb)
  anzahl.textContent=String(stueck)
  knopf.setAttribute('aria-label','Korb '+stueck+' Artikel, öffnen')
 }
 const neu=(ansicht='korb',fokus,oben=true)=>{
  schritt=ansicht
  const pos=(inhalt.querySelector('.liste')||inhalt).scrollTop
  titel.textContent=ansicht==='korb'?'Dein Korb':ansicht==='kasse'?'Demokasse':'Abgeschlossen'
  inhalt.innerHTML=ansicht==='korb'?zeilen(korb):ansicht==='kasse'?pruefen(korb,abholen):ende
  hinweis()
  if(!dialog.open)oeffnen(dialog)
  inhalt.scrollTop=oben?0:pos
  if(!oben&&inhalt.querySelector('.liste'))inhalt.querySelector('.liste').scrollTop=pos
  const ziel=fokus?inhalt.querySelector(fokus):null
  if(ziel&&!ziel.disabled){ziel.focus({preventScroll:true});ziel.scrollIntoView({block:'nearest',behavior:'instant'})}
  else titel.focus({preventScroll:true})
 }
 const aendern=(id,wert)=>{
  if(!ware(id)||!Number.isInteger(wert))return ''
  const n=Math.min(mengeMax,Math.max(0,wert))
  if(!n)korb.delete(id)
  else korb.set(id,n)
  return (wert>n||n===mengeMax?'Höchstmenge erreicht. ':'')+(n?text[id]+', '+n+' im Korb.':text[id]+' entfernt.')+' Zwischensumme '+geld(summe(korb).betrag)
 }
 knopf.addEventListener('click',()=>{meldung.textContent='';neu()})
 for(const kauf of document.querySelectorAll('[data-kaufen]'))kauf.addEventListener('click',()=>{
  const id=kauf.dataset.kaufen
  const info=aendern(id,(korb.get(id)||0)+1)
  neu()
  meldung.textContent=info
 })
 dialog.addEventListener('change',e=>{
  if(schritt!=='kasse'||e.target.name!=='weg')return
  abholen=e.target.value==='abholen'
  inhalt.querySelector('[data-weg]').innerHTML=schluss(korb,abholen)
  inhalt.querySelector('[data-total]').innerHTML=betrag('Total',summe(korb,abholen).gesamt)
 })
 inhalt.addEventListener('click',e=>{
  if(e.target.closest('[data-schliessen]')){dialog.close();return}
  const k=e.target.closest('[data-aktion]')
  if(!k)return
  const art=k.dataset.aktion
  meldung.textContent=''
  if(art==='weiter')dialog.close()
  if(art==='kasse'&&korb.size)neu('kasse')
  if(art==='zurueck')neu()
  if(art==='fertig'&&schritt==='kasse'&&korb.size){
   korb.clear();abholen=false;neu('ende')
  }
  const id=k.closest('[data-id]')?.dataset.id
  if(!korb.has(id))return
  const index=Array.from(korb.keys()).indexOf(id)
  const wert=art==='weg'?0:korb.get(id)+(art==='plus'?1:-1)
  const info=aendern(id,wert)
  const neuID=Array.from(korb.keys())[Math.min(index,korb.size-1)]
  const taste=wert===1?'plus':wert===mengeMax?'minus':art
  neu('korb',neuID?'[data-id="'+neuID+'"] [data-aktion="'+taste+'"]':null,false)
  meldung.textContent=info
 })
 hinweis()
}
