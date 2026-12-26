// Unisex-Mustergrössen der fiktiven Kollektion, in EU und Zentimetern.
const groessen=Array.from({length:11},(_,i)=>String(i+36))
const laengen=[22.5,23.2,23.9,24.6,25.3,26,26.7,27.4,28.1,28.8,29.5]
export const schuhe=[
 {
  id:'jetty',name:'Jetty Low',preis:178,look:0,
  text:'Der Reiher von der Jacke fliegt knapp über dem Gummirand. Die Flügel sind mit silbergrauem Garn gestickt.',
  form:'Flacher Skateschuh mit breiter Zehenkappe und gepolstertem Schaftrand.',
  stoff:'Veloursleder und robuster Canvas. Flache Baumwollsenkel und ein umlaufender Gummirand.',
  muster:[
   ['Granatrot','7c2433 661a26 601c28 f4eee4 201b20 f9f5ec 52242e 271817 9d7846 c59b7e'],
   ['Schwarz','252425 1b1a1c 212125 f3f1ed 151414 f9f9f7 2d2b2c 18171a 565a5c 77767b'],
   ['Kiesel','c0ad91 a08f78 93826e f3ecde 423229 f7f1e8 85725e 443b30 586344 e6d6bb']
  ]
 },
 {
  id:'drift',name:'Drift LX',preis:198,look:1,
  text:'Eine Forelle springt über die helle Sohle. Um ihre Schwanzflosse zieht das Garn einen letzten Kreis.',
  form:'Breit geschnittener Skateschuh mit tiefem Einstieg und etwas stärkerer Sohle.',
  stoff:'Baumwollcanvas, eine Kappe aus Veloursleder und ein griffiges Profil aus Gummi.',
  muster:[
   ['Tiefsee','29595c 163f42 103738 f3ecdc 182326 f6f1e5 1d5554 112125 bb8851 9c9c88'],
   ['Silber','b3bdc4 757f88 f3f4ed e6e4dc 212830 e9eae5 bfc5c5 36434a e48b45 d1d8dc'],
   ['Moor','664837 36271e ae9e6e c7b797 28251f d0c9b3 a28757 241914 e4783b c19566']
  ]
 },
 {
  id:'luna',name:'Luna Low',preis:218,look:2,
  text:'Ein Nachtfalter landet zwischen kleinen Blüten. In den Flügeln wechseln sich matte und glänzende Goldtöne ab.',
  form:'Schmal geschnittener Skateschuh mit gepolsterter Ferse und flacher Sohle.',
  stoff:'Gewachster Baumwollcanvas mit Besatz aus Nubukleder, Metallösen und einer profilierten Sohle aus Gummi.',
  muster:[
   ['Nachtblau','243456 1a2540 172239 f6f0e7 161b2b f7f4ed 2f3845 121522 b08b5c aeb0ac'],
   ['Efeu','254132 163020 193625 e6decf 1c3028 e5d5b9 b99865 152319 b78352 8b937a'],
   ['Pflaume','4e253d 36152c 441b34 e7decd 321e2b e9dfd4 c9aa77 251626 bda681 9f7d86']
  ]
 }
].map((t,modell)=>({
 ...t,modell,schuh:true,groessen,breite:laengen,laenge:laengen.map(cm=>Math.round((cm+1)*10)/10),
 bild:'bilder/'+t.id+'.webp',hinten:'bilder/'+t.id+'-hinten.webp',farbe:t.muster[0][0],
 farben:t.muster.map(([name,werte])=>{
  const palette=new Float32Array(werte.replaceAll(' ','').match(/../g).map(q=>parseInt(q,16)/255))
  return {name,palette,hex:'#'+werte.slice(0,6)}
 })
}))
export const leiste=t=>t.schuh&&schuhe[t.modell]===t
export const schuhbild=(t,n,seite)=>'bilder/'+(n?'varianten/':'')+t.id+(n?'-'+n:'')+['','-hinten','-oben','-profil'][seite]+'.webp'
