// Preise in Rappen. Die drei Ernten bilden gleichzeitig den Inhalt des Sets.
export const ernten = [
 { id:'bluete', kurz:'Blüte', name:'Blütenhonig', preis:1400, aroma:'Mild und cremig',
   text:'Wenn unten im Tal die Apfelbäume blühen, beginnt unsere erste Ernte. Der helle Honig schmeckt nach Frühlingsblumen und bleibt auch auf dem warmen Zopf da, wo er soll.',
   bild:'Ein Zopf mit Quark, frischen Erdbeeren und einem Faden Blütenhonig.',
   rezept:'Zopf mit Erdbeeren', minuten:5,
   zutaten:['2 Scheiben Butterzopf','4 EL Rahmquark','6 Erdbeeren','2 TL Blütenhonig'],
   schritte:['Den Zopf kurz toasten, bis die Kanten knusprig werden. Die Erdbeeren vierteln.','Den Quark dick aufstreichen und die Beeren darauflegen. Den Blütenhonig mit einem warmen Löffel über die Beeren ziehen.'] },
 { id:'linde', kurz:'Linde', name:'Lindenhonig', preis:1600, aroma:'Frisch und würzig',
   text:'Im Juni duftet schon der Weg zum Bienenstand nach Lindenblüten. Im Glas bleibt davon eine überraschend frische Note, fast wie Minze. Ein kleiner Löffel reicht für eine ganze Scheibe Brot.',
   bild:'Auf Sauerteigbrot liegen Ziegenfrischkäse und feine Birnenscheiben mit Thymian und Lindenhonig.',
   rezept:'Birne und Thymian', minuten:8,
   zutaten:['2 Scheiben Sauerteigbrot','60 g Ziegenfrischkäse','1 kleine, reife Birne','2 Zweige Thymian','2 TL Lindenhonig'],
   schritte:['Das Brot in einer trockenen Pfanne rösten. Die Birne vierteln, entkernen und dünn aufschneiden.','Ziegenfrischkäse aufs Brot streichen. Birne und Thymianblättchen darauf verteilen. Lindenhonig darüberträufeln.'] },
 { id:'wald', kurz:'Wald', name:'Waldhonig', preis:1700, aroma:'Dunkel und malzig',
   text:'Weiter oben am Pilatus sammeln die Bienen Honigtau von Zweigen und Nadeln. Unser dunkelster Honig schmeckt ein wenig nach Malz und bleibt lange auf der Zunge. Besonders gut zu reifem Bergkäse.',
   bild:'Auf dunklem Roggenbrot liegen Bergkäse, Baumnüsse und Waldhonig.',
   rezept:'Käse und Nuss', minuten:7,
   zutaten:['2 Scheiben Roggenbrot','60 g reifer Bergkäse','1 Handvoll Baumnüsse','2 TL Waldhonig'],
   schritte:['Die Baumnüsse grob brechen und in einer Pfanne ohne Fett rösten, bis sie duften. Den Käse mit dem Sparschäler in Späne hobeln.','Das Roggenbrot mit den Käsespänen belegen. Warme Nüsse darüberstreuen und den Waldhonig langsam vom Löffel laufen lassen.'] }
]
export const waren = [...ernten,{id:'trio',name:'Alle drei Sorten',preis:4400}]
export const ware = id => waren.find(w=>w.id===id)
export const gewicht = id => id==='trio'?'3 × 350 g':'350 g'
export const geld = rp => 'CHF '+Math.floor(rp/100)+'.'+String(rp%100).padStart(2,'0')
export const einmal = w => geld(Math.round(w.preis*100/(w.id==='trio'?1050:350)))+' / 100 g'
export const mengeMax = 12
export function summe(korb,abholen=false) {
 let betrag=0, stueck=0
 for(const w of waren) {
  const zahl=korb.get(w.id)
  if(!Number.isInteger(zahl)||zahl<1||zahl>mengeMax)continue
  betrag+=zahl*w.preis
  stueck+=zahl
 }
 const porto=(!betrag||abholen||betrag>=6000)?0:700
 return {betrag,stueck,porto,gesamt:betrag+porto}
}
