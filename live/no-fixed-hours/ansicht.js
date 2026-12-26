import { schuhbild, schuhe } from './schuhe.js'
import { artikel, looks, paar, preisschild, schauseite, vorschlag, farbnummer, faerben, vorderseite, rueckseite, ton } from './teile.js'

import { anziehen } from './anfaerben.js'
import { anprobe } from './anprobe.js'

const pfeil='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 12H21M13 4L21 12L13 20"/></svg>', kreuz='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 4L20 20M4 20L20 4"/></svg>'
const lebensraum=document.querySelector('.auslage'), rat=document.querySelector('.hilfe')
const inhalt=(s,root=lebensraum)=>root.querySelector(s)
const schliessen = label=>`<button data-zu class="rund" aria-label="${label} schliessen">${kreuz}</button>`
const mehr = 'aria-haspopup="dialog"'
const ortBild = blick=>`<img alt="${blick.alt}" src="bilder/${blick.bild}.webp" srcset="bilder/${blick.bild}-s.webp 636w, bilder/${blick.bild}.webp 1086w" sizes="(max-width:720px) 95vw, 48vw" width="1086" height="1448">`

function abseits(e,dialog) {
 const b=dialog.getBoundingClientRect()
 return e.target===dialog && (e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)
}

export function auslage({merkTaste,ruhe,inDieTasche,zurueck}) {
 const gewaehlt = new Map()
 let stueck, kunde, bilder, position, vergleich,modell,stofffoto
 const muster=t=>`<div class="farbwahl" role="group" aria-label="Farbe für ${t.name}">
  ${t.farben.map(({name,hex},n)=>`<button data-stoff="${t.id}" data-farbe="${n}" aria-pressed="${farbnummer(t)===n}" aria-label="${name}" title="${name}"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" fill="${hex}" stroke="#171512" stroke-opacity=".17"/></svg></button>`).join('')}
 </div>`
 const groesse = t=>`<div class="wahlblock" data-wahl="${t.id}">
  <div class="masskopf"><span>Grösse${stueck?'':' · '+t.name}${t.schuh?' (EU)':''}</span><button class="sub" data-mass="${t.id}" ${mehr}>Grössenhilfe</button></div>
  <div class="mass" role="group" aria-label="Grösse für ${t.name}">
   ${t.groessen.map(g=>`<button data-id="${t.id}" data-groesse="${g}" aria-pressed="${gewaehlt.get(t.id)===g}">${g}</button>`).join('')}
  </div>
  <p class="fehlt" role="alert"></p>
 </div>`
 function wahl(id,wert) {
  if(!artikel(id)?.groessen.includes(wert))return
  gewaehlt.set(id,wert)
  const block=inhalt('[data-wahl="'+id+'"]')
  if(!block)return
  for(const btn of block.querySelectorAll('[data-groesse]'))btn.setAttribute('aria-pressed',String(btn.dataset.groesse===wert))
  inhalt('.fehlt',block).textContent=''
 }
 function legeEin(items) {
  let erste
  for(const t of items){
   if(t.groessen.includes(gewaehlt.get(t.id)))continue
   const block=inhalt('[data-wahl="'+t.id+'"]')
   inhalt('.fehlt',block).textContent='Wähle eine Grösse für '+t.name+'.'
   erste ??= inhalt('[data-groesse]',block)
  }
  if(erste){erste.focus({preventScroll:true});erste.scrollIntoView({block:'center'});return}
  const positionen=items.map(t=>({id:t.id,groesse:gewaehlt.get(t.id),farbe:farbnummer(t),menge:1}))
  lebensraum.close()
  inDieTasche(positionen)
 }
 function eintritt(html,richtung=1) {
  stofffoto?.entfernen()
  stofffoto=null
  modell?.schliessen()
  modell=null
  finger=null
  const warOffen=lebensraum.open
  lebensraum.innerHTML=html
  if(!warOffen)lebensraum.showModal()
  lebensraum.scrollTop=0
  inhalt('#auslagetitel').focus({preventScroll:true})
  if(!ruhe.matches){
   const bereich=inhalt('.info')
   bereich.animate([{opacity:.3,transform:'translateX('+18*richtung+'px)'},{opacity:1,transform:'none'}],{duration:280,easing:'ease-out'})
   const foto=inhalt('.foto')
   // Das Dialogfenster bewegt den ganzen Look. Foto und Farbflächen bleiben
   // beim Einblenden gemeinsam auf derselben Position, auch in WebKit.
   const start=foto.classList.contains('blick')?{opacity:.35}:{opacity:.35,transform:'translateY(6px)'}
   foto.animate([start,{opacity:1,transform:'none'}],{duration:340,easing:'ease-out'})
  }
 }
 function outfit(index,richtung=1) {
  const blick=looks[index]
  if(!blick)return
  stueck=null
  kunde=index
  const set=paar(index), preis=set.reduce((n,t)=>n+t.preis,0)
  lebensraum.dataset.ansicht='look'
  eintritt(`<div class="fenster">
   <div class="foto blick blick-${index}">
    <div class="portrait">${ortBild(blick)}
    ${set.map((t,i)=>`<button class="punkt-teil ht-${i}" data-detail="${t.id}" aria-label="${t.name} im Detail"><span class="kreuz"></span></button>`).join('')}</div>
    <div class="ortstext"><b>${blick.ort}</b><p>${blick.text}</p></div>
   </div>
   <div class="info">
    <div class="kopfzeile">
     <div class="nachbar"><button data-richtung="-1" class="rund links" aria-label="Vorheriger Look">${pfeil}</button>
     <span>Look ${index+1} / ${looks.length}</span>
     <button data-richtung="1" class="rund" aria-label="Nächster Look">${pfeil}</button></div>
     ${schliessen('Look')}
    </div>
    <div class="angaben">
     <h2 id="auslagetitel" tabindex="-1">${blick.name}</h2>
     <div class="paar">
     ${set.map(t=>`<section class="einzeln">
      <div class="klein">
       <button data-detail="${t.id}" title="${t.name} einzeln ansehen"><img decoding="async" src="${schauseite(t)}" alt="">
       <span><strong>${t.name} <span aria-hidden="true">↗</span></strong><small><span data-farbtext="${t.id}">${ton(t)}</span><span class="mobpreis"> · ${preisschild(t.preis)}</span></small></span></button>
       <span>${preisschild(t.preis)}</span>${merkTaste(t)}
      </div>
      ${muster(t)}${groesse(t)}
     </section>`).join('')}</div>
     <p class="tip">Tippe auf einen Punkt im Bild, um das Teil zu drehen. Die Farben siehst du im Licht der Aufnahme.</p>
    </div>
    <div class="kauf"><button class="direkt" data-kaufen><span>Look in die Tasche</span><span>${preisschild(preis)}</span></button></div>
   </div></div>`,richtung)
  stofffoto=anziehen(inhalt('.portrait img'),index,ruhe)
 }
 function sneakerbild(t,i) {
  const name=['Aussen','Innen','Oben','Sohle'][i]
  return {name,q:schuhbild(t,farbnummer(t),i),alt:t.name+' in '+ton(t)+' · '+name}
 }
 function produkt(t,seite,ausLook=false,ursprung=null) {
  if(!t)return
  kunde=t.look
  stueck=t
  const blick=looks[kunde]
  bilder=t.schuh?[0,1,2,3].map(i=>sneakerbild(t,i)):[
   {q:vorderseite(t),name:'Vorne',alt:t.name+' in '+ton(t)+' von vorn'},
   {q:rueckseite(t),name:'Hinten',alt:t.name+' in '+ton(t)+' von hinten'},
   ...(t.makro?[{q:t.makro,name:'Stickerei',alt:t.detail}]:[]),
   {q:'bilder/'+blick.bild+'.webp',name:'Getragen',alt:blick.alt}
  ]
  position=seite==='hinten'||(seite==null&&t.id==='trout')?1:0
  lebensraum.dataset.ansicht='artikel'
  eintritt(`<div class="fenster">
   <div class="foto einzelbild${t.schuh?' sneaker':''}">
    <div class="abbildungen" aria-live="polite">
     ${bilder.map((b,i)=>`<img ${position===i?'src="'+b.q+'"':'hidden'} alt="${b.alt}" class="ansicht v-${i} ${t.schuh||i<2?'freigestellt':'getragen'}">`).join('')}
    </div>
    <span class="ziehenhinweis" aria-hidden="true"><svg viewBox="0 0 40 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m9 6 6 4-6 4M14 10C-4 10-4 17 20 17S43 10 26 10"/><path d="M9 7C10 0 30 0 32 7" stroke-dasharray="2 2"/></svg> Zum Drehen ziehen</span>
    <button data-lupe class="lupe rund" aria-label="Bild vergrössern" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M6 10h8"/><path class="plus" d="M10 6v8"/></svg></button>
    <div class="wechsel" role="group" aria-label="Produktansichten">
     ${bilder.map((b,i)=>`<button data-bild="${i}" aria-pressed="${i===position}">${b.name}</button>`).join('')}
    </div>
   </div>
   <div class="info">
    <div class="kopfzeile">
     ${t.schuh?`<div class="nachbar"><button data-schritt="-1" class="rund links" aria-label="Vorheriger Sneaker">${pfeil}</button><span>Schuh ${t.modell+1} / ${schuhe.length}</span><button data-schritt="1" class="rund" aria-label="Nächster Sneaker">${pfeil}</button></div>`:`<button data-zumlook class="sub">${ausLook?'← Zurück zum Look':'Ganzen Look ansehen'}</button>`}
     ${schliessen('Artikel')}
    </div>
    <div class="angaben">
     <div class="produktkopf"><h2 id="auslagetitel" tabindex="-1">${t.name}</h2>${merkTaste(t)}</div>
     <div class="artikelpreis"><p>Farbe <span data-farbtext="${t.id}" aria-live="polite">${ton(t)}</span></p><span>${preisschild(t.preis)}</span></div>
     ${muster(t)}
     ${groesse(t)}
     <p class="beschreibung">${t.text}</p>
     <div class="qualitaet">
      <details><summary>${t.schuh?'Form':'Schnitt'} und Passform</summary><p>${t.form}</p></details>
      <details><summary>Material und Pflege</summary><p>${t.stoff}</p><p>${t.schuh?'Trockenen Schmutz vorsichtig abbürsten. Die Stickerei mit einem feuchten Tuch abtupfen.':'Auf links bei 30 °C waschen und an der Luft trocknen. Die Stickerei beim Bügeln aussparen.'}</p></details>
      <details><summary>Versand und Rückgabe</summary><p>Schweizweit CHF 8, ab CHF 200 kostenlos. Die Abholung in Luzern ist kostenlos. Die fiktive Rückgabefrist beträgt 14 Tage.</p><p>Shopentwurf ohne echte Bestellungen oder Zahlungen.</p></details>
     </div>
    </div>
    <div class="kauf"><button data-kaufen class="direkt"><span>In die Tasche</span><span>${preisschild(t.preis)}</span></button></div>
   </div>
  </div>`,ausLook?1:-1)
  const flaeche=inhalt('.abbildungen')
  if(ursprung&&!ruhe.matches){
   const r=flaeche.getBoundingClientRect()
   const dx=ursprung.x+ursprung.width/2-r.x-r.width/2,dy=ursprung.y+ursprung.height/2-r.y-r.height/2
   if(Math.abs(dy)<innerHeight*.9)flaeche.animate([
    {transform:`translate(${dx}px,${dy}px) scale(${Math.max(.25,ursprung.width/(r.width*.89))})`},
    {transform:'none'}
   ],{duration:490,easing:'cubic-bezier(.19,.75,.2,1)'})
  }
  modell=anprobe(flaeche,t,position,ruhe,i=>{
   if(t===stueck&&(t.schuh||position<2))bildwahl(i,true)
  })
 }
 function stoffwechsel(t,n){
  if(!t?.farben[n])return
  faerben(t,n)
  const knoepfe=lebensraum.querySelectorAll('[data-stoff="'+t.id+'"]')
  knoepfe.forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.farbe===n)))
  inhalt('[data-farbtext="'+t.id+'"]').textContent=ton(t)
  if(!stueck){
   inhalt('.klein button[data-detail="'+t.id+'"] img').src=schauseite(t)
   stofffoto?.wechsel(t)
   if(matchMedia('(max-width:760px)').matches&&lebensraum.scrollTop>innerHeight*.2&&innerHeight>=625)lebensraum.scrollTo({top:0,behavior:ruhe.matches?'instant':'smooth'})
   return
  }
  for(let i=0;i<(t.schuh?4:2);i++){
   const img=inhalt('.v-'+i)
   if(t.schuh)bilder[i]=sneakerbild(t,i)
   else{
    bilder[i].q=i?rueckseite(t):vorderseite(t)
    bilder[i].alt=t.name+' in '+ton(t)+(i?' von hinten':' von vorn')
   }
   img.alt=bilder[i].alt
   if(!img.hidden)img.src=bilder[i].q
  }
  if(stofffoto)stofffoto.wechsel(t)
  modell?.farbe()
  if(matchMedia('(max-width:760px)').matches&&inhalt('.foto').getBoundingClientRect().bottom<innerHeight*.31)lebensraum.scrollTo({top:0,behavior:ruhe.matches?'instant':'smooth'})
 }
 function bildwahl(i,manuell=false) {
  if(!bilder[i])return
  const original=!stueck.schuh&&i>1
  if(i===position){if(!original&&!manuell)modell?.anzeigen(i);return}
  if(!manuell)modell?.anzeigen(i)
  const getragen=original&&bilder[i].name==='Getragen'
  stofffoto?.entfernen()
  stofffoto=null
  inhalt('.abbildungen').classList.toggle('original',original)
  const prev=inhalt('.v-'+position),next=inhalt('.v-'+i)
  const vorwaerts=i>position
  zoom(false)
  position=i
  next.src=bilder[i].q
  prev.hidden=true
  next.hidden=false
  if(original)stofffoto=anziehen(next,kunde,ruhe,getragen?null:stueck)
  for(const e of lebensraum.querySelectorAll('[data-bild]'))e.setAttribute('aria-pressed',String(Number(e.dataset.bild)===position))
  if(!ruhe.matches&&!manuell&&!original&&!inhalt(".plastisch"))next.animate([{opacity:.35,translate:(vorwaerts?'3%':'-3%')+' 0'},{opacity:1,translate:'0 0'}],{duration:290,easing:'ease-out'})
 }
 function zoom(aktiv,stelle) {
  const taste=inhalt('.lupe')
  taste.setAttribute('aria-pressed',String(aktiv))
  taste.setAttribute('aria-label',aktiv?'Bild verkleinern':'Bild vergrössern')
  const el=inhalt('.abbildungen')
  el.classList.toggle('gross',aktiv)
  if(aktiv&&stelle)fuehreLupe(el,stelle)
  else el.style.removeProperty('--ziel')
 }
 function fuehreLupe(el,e){
  const r=el.getBoundingClientRect()
  const begrenze=n=>Math.max(0,Math.min(100,n))
  el.style.setProperty('--ziel',begrenze((e.clientX-r.x)/r.width*100)+'% '+begrenze((e.clientY-r.y)/r.height*100)+'%')
 }
 function ratgeber(t) {
  vergleich=t
  const [quer,hoch] = t.schuh?['Fusslänge','Innenlänge']:t.hose?['Bundweite','Innenbein']:['Brustweite','Länge']
  rat.innerHTML=`<div class="dialogzeile"><h2 id="hilfetitel">Grössenhilfe</h2>${schliessen('Grössenhilfe')}</div>
   <p><strong>${t.name}</strong> · ${t.form}</p>
   ${t.schuh?'<p>Stell beide Füsse nacheinander auf Papier. Miss jeweils von der Ferse bis zum längsten Zeh und gib den grösseren Wert ein.</p>':`<p>Lege ${t.hose?'deine Lieblingshose':'ein passendes Oberteil'} flach hin. Miss ${t.hose?'den geschlossenen Bund von Kante zu Kante, ohne ihn zu dehnen.':'die Breite von Achsel zu Achsel.'}</p>`}
   <div class="angabe"><label for="masswert">${quer} in cm</label>
    <input type="text" id="masswert" inputmode="decimal" autocomplete="off" maxlength="5" aria-describedby="empfehlung" placeholder="z. B. ${t.breite[2]}">
    ${t.schuh?'':`<label for="sitz">Gewünschte Passform</label>
    <select id="sitz"><option value="gleich">Ungefähr gleich</option><option value="weiter">Etwas weiter</option></select>`}
   </div>
   <p id="empfehlung" role="status" aria-live="polite"></p>
   <button data-uebernehmen class="direkt" hidden></button>
   <table><caption>${t.schuh?'Maximale Fusslänge und Innenlänge in cm':'Masse am Kleidungsstück in cm'}</caption><thead><tr><th>Grösse</th><th>${quer}</th><th>${hoch}</th></tr></thead>
   <tbody>${t.groessen.map((g,i)=>`<tr><th scope="row">${g}</th><td>${t.breite[i]}</td><td>${t.laenge[i]}</td></tr>`).join('')}</tbody></table>
   <p class="tip">${t.schuh?'Zu deiner Fusslänge ist bereits Platz für die Zehen eingerechnet.':t.hose?'Innenbein ab Schritt bis zum Saum.':'Länge ab Schulter bis zum Saum.'} Deine Eingabe wird beim Schliessen verworfen.</p>`
  rat.showModal()
  rat.scrollTop=0
 }
 function vorschlagen() {
  const feld=inhalt('#masswert',rat), text=feld.value.trim().replace(',','.')
  const passt=/^\d{1,3}(\.\d{1,2})?$/.test(text)&&vorschlag(vergleich, Number(text), inhalt('#sitz',rat)?.value)
  const knopf=inhalt('[data-uebernehmen]',rat)
  knopf.hidden=!passt
  knopf.dataset.uebernehmen=passt?passt.groesse:''
  if(passt&&knopf.textContent!==passt.groesse+' auswählen')knopf.textContent=passt.groesse+' auswählen'
  inhalt('#empfehlung',rat).textContent=vergleich.schuh?
    passt?'Wir empfehlen EU '+passt.groesse+' mit '+passt.laenge+' cm Innenlänge.':text?'Bitte gib eine Fusslänge zwischen 21,8 und 29,5 cm ein.':''
   :passt?'Am nächsten liegt '+passt.groesse+' mit '+passt.breite+' cm Breite.':text?'Kein passender Wert. Bitte prüfe die flach gemessene Breite in Zentimetern.':''
  rat.querySelectorAll('tbody tr').forEach((zeile,i)=>zeile.classList.toggle('passend',!!passt&&vergleich.groessen[i]===passt.groesse))
 }
 rat.addEventListener('input',vorschlagen)
 // WebKit feuert beim Verlassen des Eingabefelds change noch zwischen
 // pointerdown und click. Die Taste darf dabei keinen neuen Textknoten erhalten.
 rat.addEventListener('change',e=>{if(e.target.id==='sitz')vorschlagen()})
 rat.addEventListener('keydown',e=>{
  if(e.target.id!=='masswert'||e.key!=='Enter'||e.isComposing)return
  e.preventDefault()
  inhalt('[data-uebernehmen]:not([hidden])',rat)?.click()
 })
 rat.addEventListener('click',e=>{
  const btn=e.target.closest('button')
  if(btn?.dataset.uebernehmen){
   const wert=btn.dataset.uebernehmen
   wahl(vergleich.id,wert)
   rat.close()
   inhalt('[data-id="'+vergleich.id+'"][data-groesse="'+wert+'"]')?.focus({preventScroll:true})
  }else if(btn?.hasAttribute('data-zu')||abseits(e,rat))rat.close()
 })
 rat.addEventListener('close',()=>{if(!rat.open)rat.replaceChildren()})
 const blattern=dir=>{
  if(stueck)bildwahl((position+dir+bilder.length)%bilder.length)
  else outfit((kunde+dir+looks.length)%looks.length,dir)
 }
 lebensraum.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault()
  if(e.target.dataset.groesse||e.target.hasAttribute('data-farbe')){
   const knoepfe=[...e.target.parentNode.children]
   knoepfe[(knoepfe.indexOf(e.target)+(e.key==='ArrowLeft'?-1:1)+knoepfe.length)%knoepfe.length].focus()
   return
  }
  blattern(e.key==='ArrowLeft'?-1:1)
  if(e.target.hasAttribute('data-bild'))inhalt('[data-bild="'+position+'"]').focus({preventScroll:true})
 })
 let finger, spaeter=0
 lebensraum.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||!e.target.closest('.foto')||e.target.closest('button'))return
  const bild=e.target.closest('.abbildungen')
  const dreht=!!(bild&&(stueck?.schuh||position<2)&&!bild.classList.contains('gross')&&modell?.greifen(e.clientX,e.clientY,e.pointerId))
  finger={x:e.clientX,y:e.clientY,p:e.pointerId,bild,dreht}
 })
 lebensraum.addEventListener('pointermove',e=>{
  if(finger?.dreht&&modell?.ziehen(e))return
  const region=e.target.closest('.abbildungen.gross')
  if(region)fuehreLupe(region,e)
 })
 lebensraum.addEventListener('pointercancel',e=>{modell?.frei(e);finger=null})
 lebensraum.addEventListener('lostpointercapture',e=>{if(finger?.p===e.pointerId){modell?.frei(e);finger=null}})
 lebensraum.addEventListener('pointerup',e=>{
  if(!finger||e.pointerId!==finger.p)return
  const dx=e.clientX-finger.x, dy=e.clientY-finger.y, lupe=finger.bild?.classList.contains('gross')
  if(finger.dreht&&modell?.frei(e))spaeter=performance.now()
  if(!finger.dreht&&!lupe&&Math.abs(dx)>36&&Math.abs(dx)>Math.abs(dy)*1.45)blattern(dx>0?-1:1)
  if(Math.hypot(dx,dy)>12)spaeter=performance.now()
  finger=null
 })
 lebensraum.addEventListener('click',e=>{
  const btn=e.target.closest('button')
  if(!btn){
   if(abseits(e,lebensraum))lebensraum.close()
   else if(e.target.closest('.abbildungen')&&performance.now()-spaeter>250)zoom(!inhalt('.abbildungen').classList.contains('gross'),e)
   return
  }
  const a=btn.dataset
  if('zu' in a)lebensraum.close()
  else if('bild' in a)bildwahl(+a.bild)
  else if('farbe' in a)stoffwechsel(artikel(a.stoff),+a.farbe)
  else if('lupe' in a)zoom(btn.getAttribute('aria-pressed')!=='true')
  else if('schritt' in a&&stueck?.schuh){
   produkt(schuhe[(stueck.modell+Number(a.schritt)+schuhe.length)%schuhe.length])
   inhalt('[data-schritt="'+a.schritt+'"]').focus({preventScroll:true})
  }
  else if('richtung' in a)blattern(+a.richtung)
  else if('zumlook' in a)outfit(kunde,-1)
  else if(a.detail)produkt(artikel(a.detail),undefined,true)
  else if(a.mass)ratgeber(artikel(a.mass))
  else if(a.groesse)wahl(a.id,a.groesse)
  else if('kaufen' in a)legeEin(stueck?[stueck]:paar(kunde))
 })
 lebensraum.addEventListener('cancel',e=>{
  if(inhalt('.abbildungen.gross')){e.preventDefault();zoom(false)}
 })
 lebensraum.addEventListener('close',()=>{
  if(lebensraum.open)return
  stofffoto?.entfernen()
  stofffoto=null
  modell?.schliessen()
  modell=null
  finger=null
  lebensraum.replaceChildren()
  if(!document.querySelector('dialog[open]'))zurueck()
 })
 return {produkt,outfit}
}
