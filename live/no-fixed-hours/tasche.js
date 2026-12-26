import {preisschild as chf, schauseite, ton} from './teile.js'
const schluessel='no-fixed-hours.tasche.v1'
const limit=99
const aktion=(a,txt,k='sub',attr='')=>`<button data-tun="${a}" class="${k}" ${attr}>${txt}</button>`
const summe=(links,rechts,klasse='betrag')=>`<div class="${klasse}"><span>${links}</span><span>${rechts}</span></div>`
const gruppe=(name,label,werte,aktuell)=>`<fieldset class="optionen"><legend>${label}</legend>
 ${werte.map(([id,text,betrag])=>`<label><input type="radio" name="${name}" value="${id}" ${id===aktuell?'checked':''}><span>${text}</span>${betrag?'<span>'+betrag+'</span>':''}</label>`).join('')}</fieldset>`

export function tasche({teile,beiMenge,beiRueckkehr}){
 const katalog=new Map(teile.map(t=>[t.id,t]))
 const posten=[]
 let entfernt=null, modus='tasche', versand='post', adresse='Zürich', zahlung='TWINT'
 const dialog=document.createElement('dialog')
 dialog.className=dialog.id='nfh-tasche'
 dialog.setAttribute('aria-labelledby','taschentitel')
 dialog.innerHTML=`<div class="dialogzeile"><h2 tabindex="-1" id="taschentitel"></h2>
  ${aktion('schliessen','×','rund','aria-label="Tasche schliessen"')}</div>
  <div class="einkauf"></div><div class="kassenfuss"></div><div class="sr" role="status"></div>`
 document.body.append(dialog)
 const titel=dialog.querySelector('h2'),inhalt=dialog.querySelector('.einkauf'),fuss=dialog.querySelector('.kassenfuss')
 const anzahl=()=>posten.reduce((s,p)=>s+p.menge,0)
 function hinzufuegen(roh){
  if(!Array.isArray(roh))return
  for(const eintrag of roh.slice(0,teile.reduce((n,t)=>n+t.groessen.length*t.farben.length,0))){
   const {id,groesse,menge,farbe=0}=eintrag??{}
   const t=katalog.get(id)
   if(!t?.groessen.includes(groesse)||!Number.isInteger(farbe)||!t.farben[farbe]||!Number.isInteger(menge)||menge<1||menge>limit)continue
   const alt=posten.find(p=>p.id===id&&p.groesse===groesse&&p.farbe===farbe)
   if(alt)alt.menge=Math.min(limit,menge+alt.menge)
   else posten.push({id,groesse,menge,farbe})
  }
 }
 function sichern(){
  try {
   if(posten.length)sessionStorage.setItem(schluessel,JSON.stringify(posten))
   else sessionStorage.removeItem(schluessel)
  }catch{}
  beiMenge(anzahl())
 }
 try{hinzufuegen(JSON.parse(sessionStorage.getItem(schluessel)))}catch{}
 beiMenge(anzahl())

 function zeile(p,index){
  const t=katalog.get(p.id), bez=t.name+', '+ton(t,p.farbe)+', '+p.groesse
  return `<li class="position" data-nr="${index}"><img src="${schauseite(t,p.farbe)}" alt="">
   <div>${summe(t.name,chf(t.preis*p.menge),'einzelpreis')}
    <p>${ton(t,p.farbe)}${p.menge>1?' · je '+chf(t.preis):''}</p>
    <div class="zahlwahl">
     <select aria-label="Grösse für ${t.name} in ${ton(t,p.farbe)}">${t.groessen.map(g=>`<option ${p.groesse===g?'selected':''}>${g}</option>`).join('')}</select>
     <div>${aktion('minus','−','schritt','aria-label="Weniger '+bez+'" '+(p.menge<=1?'disabled':''))}
      <span>${p.menge}</span>
      ${aktion('plus','+','schritt','aria-label="Mehr '+bez+'" '+(p.menge>=limit?'disabled':''))}</div>
    </div>
    ${aktion('weg','Entfernen','sub','aria-label="Entfernen · '+bez+'"')}
   </div></li>`
 }
 function render(art,items=posten,fokus='',meldung=''){
  const oben=inhalt.scrollTop
  modus=art
  const auftrag=art==='kasse',beleg=art==='beleg',korb=art==='tasche', kosten=items.reduce((s,p)=>s+katalog.get(p.id).preis*p.menge,0)
  const porto=kosten>=200?0:8, abholen=versand==='studio'
  const fort=aktion('schliessen','Weiter einkaufen',!kosten||beleg?'direkt':'sub')
  titel.textContent=korb?'Tasche':auftrag?'Kasse':'Demo abgeschlossen'
  const angaben=gruppe('lieferung','Lieferung',[['post','Postversand',porto?chf(8):'Gratis'],['studio','Abholung in Luzern','Gratis']],versand)
  const kontrolle=items.map(p=>{const t=katalog.get(p.id);return summe(p.menge+' × '+t.name+' · '+ton(t,p.farbe)+' · '+p.groesse,chf(t.preis*p.menge))}).join('')
  if(korb){
   inhalt.innerHTML=(entfernt?`<div class="wieder"><span>${katalog.get(entfernt.p.id).name} entfernt.</span> ${aktion('wieder','Rückgängig')}</div>`:'')+
    (kosten?`<ul>${items.map(zeile).join('')}</ul>${angaben}${porto?'<p>Gratis Versand ab CHF 200.</p>':''}`:'<p class="leer">Deine Tasche ist leer.</p>')
  }else if(auftrag){
   inhalt.innerHTML=kontrolle+angaben+(abholen?'':gruppe('adresse','Musteradresse',[['Zürich','Beispielweg 8, 8000 Zürich'],['Bern','Musterplatz 4, 3000 Bern']],adresse))+
    gruppe('zahlung','Zahlung simulieren',[['TWINT','TWINT'],['Karte','Karte']],zahlung)
  }else{
   inhalt.innerHTML='<p class="leer">Es wurde nichts bestellt oder bezahlt.</p>'+kontrolle+
    summe(abholen?'Abholung in Luzern':'Postversand nach '+adresse,zahlung+' · Demo')
  }
  fuss.innerHTML=kosten?summe('Zwischensumme',chf(kosten))+summe(abholen?'Abholung':'Versand',abholen||!porto?'Gratis':chf(porto))+
   summe('Total',chf(kosten+(abholen?0:porto)),'gesamt')+
   (korb?aktion('kasse','Zur Demokasse','direkt')+fort:auftrag?
    '<p>Demo mit Beispieldaten. Du bestellst und bezahlst nichts.</p>'+aktion('fertig','Demo abschliessen','direkt')+aktion('zurueck','Zurück zur Tasche'):fort):fort
  if(!dialog.open)dialog.showModal()
  inhalt.scrollTop=fokus?oben:0
  if(!fokus)dialog.scrollTop=0
  const ziel=fokus&&dialog.querySelector(fokus)
  ;(ziel||titel).focus({preventScroll:true})
  if(ziel)ziel.scrollIntoView({block:'nearest'})
  dialog.querySelector('[role=status]').textContent=meldung
 }

 function oeffnen(){entfernt=null;render('tasche')}
 dialog.addEventListener('click',e=>{
  const btn=e.target.closest('[data-tun]')
  if(!btn){
   if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)dialog.close()
   return
  }
  const tat=btn.dataset.tun, i=Number(btn.closest('[data-nr]')?.dataset.nr), p=posten[i]
  if(tat==='schliessen')dialog.close()
  else if(tat==='zurueck')oeffnen()
  else if(tat==='kasse'&&posten.length)render('kasse')
  else if(tat==='fertig'&&posten.length){
   const beleg=posten.splice(0)
   sichern()
   render('beleg',beleg)
   versand='post';adresse='Zürich';zahlung='TWINT'
  }else if(tat==='wieder'&&entfernt){
   const {index,p}=entfernt
   posten.splice(index,0,p)
   entfernt=null
   sichern()
   render('tasche',posten,'[data-nr="'+index+'"] select','Artikel wiederhergestellt.')
  }else if(p&&tat==='weg'){
   entfernt={p,index:i}
   posten.splice(i,1)
   sichern()
   render('tasche',posten,'[data-tun="wieder"]','Artikel entfernt.')
  }else if(p&&(tat==='plus'||tat==='minus')){
   p.menge=Math.min(limit,Math.max(1,p.menge+(tat==='plus'?1:-1)))
   entfernt=null
   sichern()
   const ziel=p.menge<=1?'plus':p.menge>=limit?'minus':tat
   render('tasche',posten,'[data-nr="'+i+'"] [data-tun="'+ziel+'"]',katalog.get(p.id).name+', '+p.menge+' Stück.')
  }
 })
 dialog.addEventListener('change',e=>{
  const el=e.target, wert=el.value
  if(el.matches('select')){
   const index=Number(el.closest('[data-nr]').dataset.nr),p=posten[index]
   if(!p||!katalog.get(p.id).groessen.includes(wert))return
   const ziel=posten.find(a=>a!==p&&a.id===p.id&&a.groesse===wert&&a.farbe===p.farbe)
   if(ziel&&ziel.menge+p.menge>limit){
    el.value=p.groesse
    dialog.querySelector('[role=status]').textContent='Höchstens 99 Stück je Grösse und Farbe.'
    return
   }
   if(ziel){ziel.menge+=p.menge;posten.splice(index,1)}
   else p.groesse=wert
   entfernt=null
   sichern()
   render('tasche',posten,'[data-nr="'+posten.indexOf(ziel||p)+'"] select',ziel?'Gleiche Grössen zusammengefasst.':'Grösse geändert.')
  }else if(el.name==='adresse'&&['Zürich','Bern'].includes(wert))adresse=wert
  else if(el.name==='zahlung'&&['TWINT','Karte'].includes(wert))zahlung=wert
  else if(el.name==='lieferung'&&['post','studio'].includes(wert)){
   versand=wert
   render(modus,posten,'[name="lieferung"]:checked',wert==='studio'?'Abholung in Luzern.':'Postversand.')
  }
 })
 dialog.addEventListener('close',()=>{if(!dialog.open)beiRueckkehr()})
 return {oeffnen,hinzufuegen(positionen){hinzufuegen(positionen);sichern();oeffnen()},anzahl}
}
