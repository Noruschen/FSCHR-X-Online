import { schuhe } from './schuhe.js'
// Produktstamm für die fiktive Kollektion. Alle Masse am flach liegenden Teil.
export const groessen = ['XS','S','M','L','XL','XXL']
export const looks = [
 { ort:'Luzern', name:'Heron', bild:'look-1', text:'Das Board liegt neben ihr. Als die Rollen still sind, hören wir das Schilf.',
   alt:'Eine Skaterin mit langen Zöpfen in der weinroten Reiherjacke und einer schwarzen Cargo am See.' },
 { ort:'Weggis', name:'Eddy', bild:'look-2', text:'Vom Steg sieht man nur zwei helle Ringe. Im nächsten Bild sind es Forellen.',
   alt:'Auf dem Rücken des cremefarbenen Shirts kreisen zwei Forellen über einer weiten Jeans.' },
 { ort:'Flüelen', name:'Moth', bild:'look-3', text:'Wir warten auf den ersten Zug. Um die Lampen am Gleis kreisen Falter.',
   alt:'Ein Mann im dunkelblauen Hoodie mit Nachtfaltern und einer grauen Hose an einer Betonwand.' }
]
const auswahl = [
 {
  id:'heron', name:'Heron Jacket', preis:228, look:0,
  text:'Vorne fliegt der Reiher aus der Tasche. Auf dem Rücken steht er schon wieder im Schilf.',
  form:'Kurz und weit. Der Saum zieht sich über der Hüfte leicht zusammen.',
  stoff:'Fester Baumwollcanvas, 420 g/m². Metallreissverschluss, zwei aufgesetzte Taschen und eine Stickerei am rechten Ärmel.',
  detail:'Silbergraue Federn und goldene Gräser auf dunkelrotem Canvas.',
  breite:[55,58,61,64,67,70], laenge:[58,60,62,64,66,68]
 },
 {
  id:'kai', name:'Reed Cargo', preis:128, look:0, hose:true,
  text:'Eine einzelne Schilfgruppe auf der tiefsten Beintasche. Die silbrigen Linien greifen die Wellen am Jackenärmel auf.',
  form:'Mittlere Bundhöhe, weites gerades Bein. Der Saum legt sich locker auf den Schuh.',
  stoff:'Baumwollköper, 340 g/m². Drei Cargotaschen mit Patte, zwei Gesässtaschen und Gürtelschlaufen.',
  breite:[34,36,38,41,44,47], laenge:[74,76,78,80,82,83]
 },
 {
  id:'trout', name:'Eddy Tee', preis:88, look:1,
  text:'Zwei Forellen kreisen auf dem Rücken. Vorne auf der Brust verrät eine kleine rote Fliege, was unter der Oberfläche passiert.',
  form:'Gerader, weiter Schnitt mit überschnittener Schulter und breitem Rippkragen.',
  stoff:'Schwerer Baumwolljersey, 280 g/m². Zwei gefleckte Forellen in einem Strudel aus petrolfarbenem und silbernem Garn.',
  detail:'Das Auge einer Forelle, rostrote Punkte und gestickte Wellen auf hellem Jersey.',
  breite:[51,54,57,60,63,66], laenge:[63,65,67,69,71,73]
 },
 {
  id:'werft', name:'Current Denim', preis:158, look:1, hose:true,
  text:'Eine Forelle springt am rechten Hosenbein hoch. Auf der Gesässtasche bleibt eine kleine Welle zurück.',
  form:'Weiter Schnitt vom Oberschenkel bis zum Saum. Der feste Bund gibt kaum nach.',
  stoff:'Dunkler Denim aus Baumwolle, 14 oz. Fünf Taschen, kupferfarbene Nähte und Stickerei bis an die Saumkante.',
  breite:[34,36,38,41,44,47], laenge:[75,77,79,81,83,84]
 },
 {
  id:'moth', name:'Moth Hoodie', preis:168, look:2,
  text:'Vom Ärmel über die Bauchtasche wachsen helle Blüten. Ein Falter sitzt über ihnen, fünf ziehen quer über den Rücken.',
  form:'Voluminös mit tief sitzenden Schultern, breiten Bündchen und grosser Kapuze.',
  stoff:'Angeraute Baumwolle, 460 g/m². Doppelte Kapuze ohne Kordel. Die Stickerei folgt den einzelnen Blütenblättern.',
  detail:'Die feinen Fühler und die Augenflecken eines hellen Nachtfalters auf nachtblauem Stoff.',
  breite:[56,59,62,65,68,71], laenge:[61,63,65,67,69,71]
 },
 {
  id:'beton', name:'Dusk Sweatpants', preis:98, look:2, hose:true,
  text:'Drei kleine Nachtfalter steigen am linken Hosenbein auf. Einer hat sich auf der Gesässtasche niedergelassen.',
  form:'Weites, offenes Bein und ein elastischer Bund mit Kordel. Die Bundmasse sind ungedehnt gemessen.',
  stoff:'Weicher Sweatstoff aus Baumwolle, 420 g/m². Seitliche Eingriffe und eine aufgesetzte Tasche hinten.',
  breite:[30,32,34,37,40,43], laenge:[73,75,77,79,81,82]
 }
]
// Der Farbton ergibt sich aus dem Material unter dem Studiolicht.
// Der Name dient auch im Warenkorb als eindeutige Variante.
const material = {
 heron:[['Granatrot','#54151a'],['Tannengrün','#153d32'],['Tintenblau','#1e3052']],
 kai:[['Washed Black','#232225'],['Olive','#4f5238'],['Schiefer','#343f54']],
 trout:[['Kreide','#d9cebd'],['Gletscherblau','#9ebfda'],['Blütenstaub','#e4afa7']],
 werft:[['Dunkles Indigo','#242633'],['Graphit','#393534'],['Petrol','#23494c']],
 moth:[['Nachtblau','#191d2e'],['Burgunder','#511725'],['Waldgrün','#183b2f']],
 beton:[['Graumeliert','#aaa9ac'],['Taubenblau','#7d96af'],['Salbei','#98a58f']]
}
const farbwahl = 'nfh-stoffe-1'
const gewaehlt = new Map()
try{
 const daten=JSON.parse(sessionStorage.getItem(farbwahl)||'[]')
 if(Array.isArray(daten))for(const paar of daten.slice(0,auswahl.length+schuhe.length)){
  if(!Array.isArray(paar))continue
  const [id,n]=paar
  if(Number.isInteger(n)&&(auswahl.some(t=>t.id===id)&&material[id][n]||schuhe.find(t=>t.id===id)?.farben[n]))gewaehlt.set(id,n)
 }
}catch{}
export const farbnummer=t=>gewaehlt.get(t.id)||0
export const ton=(t,n=farbnummer(t))=>t.farben[n].name
export function faerben(t,n){
 if(!Number.isInteger(n)||!t.farben[n])return
 gewaehlt.set(t.id,n)
 try{sessionStorage.setItem(farbwahl,JSON.stringify([...gewaehlt]))}catch{}
 document.dispatchEvent(new CustomEvent('stoffwahl',{detail:{id:t.id,n}}))
}
export const vorderseite=(t,n=farbnummer(t))=>n?'bilder/varianten/'+t.id+'-'+n+'.webp':t.bild
export const rueckseite=(t,n=farbnummer(t))=>n?'bilder/varianten/'+t.id+'-'+n+'-hinten.webp':t.hinten
export const schauseite=(t,n=farbnummer(t))=>t.id==='trout'?rueckseite(t,n):vorderseite(t,n)
export const gegenseite=(t,n=farbnummer(t))=>t.id==='trout'?vorderseite(t,n):rueckseite(t,n)

export const teile = auswahl.map(t => ({
 ...t, groessen, farbe:material[t.id][0][0], farben:material[t.id].map(([name,hex])=>({name,hex,rgb:hex.slice(1).match(/../g).map(teil=>parseInt(teil,16)/255)})), bild:'bilder/'+t.id+'.webp', hinten:'bilder/'+t.id+'-hinten.webp',
 makro:t.hose?null:'bilder/stich-'+(t.look+1)+'.webp'
}))
export const katalog = [...teile,...schuhe]
export const artikel = id => katalog.find(t=>t.id===id)
export const preisschild = betrag => 'CHF\u00a0' + betrag
export const paar = nr => teile.filter(t=>t.look===nr)

// Die Hilfe vergleicht ein vorhandenes Kleidungsstück. Sie erhebt keine Körperdaten.
export function vorschlag(t, cm, wunsch) {
 if(t.schuh){
  const i=t.breite.findIndex(wert=>wert+.01>=cm)
  return i<0||cm<21.8?null:{groesse:t.groessen[i],breite:t.breite[i],laenge:t.laenge[i]}
 }
 const ziel = cm + (wunsch === 'weiter' ? t.hose ? 2 : 3 : 0)
 const index = t.breite.reduce((best,n,i,a) => Math.abs(n-ziel)<=Math.abs(a[best]-ziel)?i:best,0)
 if (Math.abs(t.breite[index]-ziel)>3) return null
 return {groesse:groessen[index],breite:t.breite[index],laenge:t.laenge[index]}
}
