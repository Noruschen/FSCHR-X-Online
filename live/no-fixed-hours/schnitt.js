// Schnitt in Prozent der Aufnahmen. Eine Zeile besteht aus Höhe, Aussenkanten,
// Breite des Rumpfs und den beiden Innennähten der Ärmel. Die Ärmel setzen
// unter der Schulter an. Ihre Rundungen reichen in den Rumpf hinein.
const schnitte={
 heron:{
  mantel:[.016,.903],arm:[.145,.975],saum:[.008,.913,.997],tiefe:.123,
  reihen:[
   [1.6,43,59],[4,41,62],[8,37,65],[12,30,72],[14.5,26,77,26,77,28,75],
   [18,21.6,80.1,22.1,79.6,29,73],[23,18,84,21.4,80.4,27,75],
   [30,14,88,20.7,81,25.8,76.5],[40,9.4,92,20,81.5,24.5,77.5],
   [50,5.7,95,19.6,81.2,23.7,78],[60,3,97,19.8,80.3,23,78.5],
   [72,1,99,20,80,22.8,78.4],[80,.9,99,20.2,79.4,22,78.8],
   [84,1.6,98.2,20.8,78.9,21,79],[88,2.5,97,22.6,77.1,20,79.5],
   [90.3,3.5,96.4,23.8,76.1,19.5,80.3],[94,5.4,94.8,24,76,18,81],[97.5,6.5,93,24,76,17,82]
  ]
 },
 trout:{
  mantel:[.024,.975],arm:[.105,.606],saum:[.004,.992,.616],tiefe:.088,
  reihen:[
   [2.4,38,62],[4,34,66],[8,27,73],[10.5,23.5,76.6,23.5,76.6,25,75],
   [15,19.8,80,21.8,78.3,26,74],[22,15.1,85,21.4,78.6,25,75],
   [30,10.5,89.4,20.5,79.5,24,76],[40,5.5,94.4,20,80,23,77],
   [49,1,98.6,19.8,80,22.4,77.6],[50,2.2,97.5,19.8,80,22.4,77.6],
   [55,10,89.7,19.9,80,22.4,77.5],[60.6,20,79.9,19.9,79.9,21.1,78.8],
   [64,19.8,79.8],[72,18.7,80.8],[80,17.4,81.2],[97.5,17.8,80.8]
  ]
 },
 moth:{
  mantel:[.016,.943],arm:[.19,.974],saum:[.002,.958,.991],tiefe:.14,
  reihen:[
   [1.6,38.8,63],[4,36.5,66],[10,34,68],[15,32.5,69],[16.5,32,70],
   [19,28,75,28,75,29,74],[23,24.5,78,25,77.7,30,73],
   [30,21,82,24,79,28,75.5],[40,16.4,87,23.3,79.3,26.6,76.6],
   [50,12.4,90,22.5,79.5,25.9,77.1],[60,8.9,93.5,21.6,79.5,25,77.5],
   [72,5.4,96.5,21.4,79.5,24.1,77.2],[78,4.2,97.1,21.7,79.4,23.3,77.6],
   [83,4.1,96.4,22.3,78,22.7,79.4],[87,4.9,95.1,23.4,77.2,21.5,79],
   [90,6.5,93.7,24,76.3,19.7,80.2],[92,7.8,92.3,25.7,75,17.3,82.6],
   [94.3,8,91.8,26.8,73.8,16,83.7],[97.4,8.5,91.9,27,73,15.2,84.4]
  ]
 }
}
// Höhe, halbe Gesamtbreite, halber Schritt, Tiefenradius pro Bein.
// Erst unterhalb des Schritts gibt es zwei vollständig getrennte Röhren.
const beine={
 kai:{mitte:[.509,.493],schritt:38,saum:[.024,.983],
  reihen:[[3.9,24,0,15],[8,26,0,16],[15,29.9,0,17.7],[26,34.1,0,18],
   [37,38,0,18],[40,39,.79,18],[50,40.6,.92,17.3],[68,44,1,16.8],
   [82,44.6,1.4,17.8],[89,44.1,1.7,17.4],[93,43.8,2.2,17.5],[95.8,42.1,3,16.8],[96.6,40,4,15.6]]},
 werft:{mitte:[.525,.472],schritt:46,saum:[.027,.972],
  reihen:[[4,25,0,15.9],[9,28,0,16.4],[18,33,0,17.8],[29,37.5,0,19],[40,41.3,0,19.3],
   [46,42.7,0,18.4],[50,43.3,.7,18.1],[63,45,.98,18.1],[75,45.4,1.4,18.4],
   [82,45.2,1.6,18.4],[87,44.5,2.3,18],[91,42.2,3.2,17.5],[94,40,5,16.5],[95.7,37,7,15.8]]},
 beton:{mitte:[.516,.484],schritt:41,saum:[.029,.977],
  reihen:[[4.5,23,0,14.5],[8,25.7,0,16.4],[15,30.7,0,18.7],[24,34.1,0,19],
   [34,37.2,0,17.6],[41,39.4,0,17.4],[46,40.5,.9,17.8],[56,42.8,1.4,18],
   [68,45,2,18],[78,46.1,2.1,18.3],[85,45.8,2.7,18.3],[93,44.5,3.8,17],[96,43.1,4.4,16.9]]}
}

const sanft=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
function mass(reihen,v){
 const y=v*100
 let i=1
 while(i<reihen.length-1&&reihen[i][0]<y)i++
 const a=reihen[i-1],b=reihen[i],m=Math.min(1,Math.max(0,(y-a[0])/(b[0]-a[0])))
 // Ab der Achsel fallen die Einzelmasse des T-Shirts weg.
 return Array.from({length:6},(_,j)=>{
  const q=j+1,r=a[q]??a[1+(j%2)],s=b[q]??b[1+(j%2)]
  return (r+(s-r)*m)*.01
 })
}

export function netz(t){
 const werte=[],dreiecke=[],hose=beine[t.id],jacke=schnitte[t.id]
 function bahn(seite,abschnitt,anzahl,ringe,teil,[hoch,tief]) {
  const [oben,unten]=abschnitt,Arm=!hose&&teil!==0
  // Weg bis zur Seitennaht. Innenbein und Achsel zählen nicht, beim Rumpf nur Kragen und Kapuze über den Ärmeln.
  // Schmale Stücke mischen nur aussen, sonst verwischt die Stickerei an der Schulter.
  const aussen=(r,breite)=>Math.max(r*breite,.06*sanft(r/.7))
  const naht=(u,breite,v)=>teil<0?aussen(u,breite):teil>0?aussen(1-u,breite):Math.min(u,1-u)*breite+sanft((v-jacke.arm[0]+.01)/.035)
  // Ringsum liegt eine Reihe Nahtzugabe. Sie reicht bis zum Umriss der Aufnahme.
  for(let j=-1;j<=ringe+1;j++){
   const verlauf=Math.min(1,Math.max(0,j/ringe))
   const v=j<0?hoch:j>ringe?tief:oben+(unten-oben)*verlauf
   let x0,x1,radius,start,ende,mitte=0
   if(hose){
    const [rand,innen,dicke]=mass(hose.reihen,v)
    mitte=hose.mitte[seite]-.5
    x0=teil<0?-rand:innen
    x1=teil<0?-innen:rand
    radius=dicke
    start=oben;ende=unten
   }else{
    const [l,r,m,n,p,q]=mass(jacke.reihen,v)
    x0=(teil===0?m:teil===-1?l:q)-.5
    x1=(teil===0?n:teil===-1?p:r)-.5
    start=jacke.mantel[0]
    ende=Math.max(jacke.arm[1],jacke.mantel[1])
    radius=Arm?Math.min(.101,(x1-x0)*.54):jacke.tiefe
    if(Arm&&t.id==='trout')radius*=.82
    if(!Arm&&t.id==='moth')radius+=.016*Math.cos(verlauf*8)
    if(!Arm&&t.id!=='moth')radius*=.72+.28*sanft(verlauf*5)
   }
   const y=(v-start)/(ende-start||1)
   // Der Schlauch schliesst sich erst in der Zugabe, sonst stünde sie als Lasche vor.
   const kante=Math.min(1,Math.max(0,Math.min(v-hoch,tief-v))/(unten-oben)*(Arm?20:hose?55:42))
   const rund=Math.sqrt(Math.max(0,kante*(2-kante)))
   for(let i=-1;i<=anzahl+1;i++){
    const u=.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,i/anzahl)))
    const zugabe=(i<0?-1:i>anzahl?1:0)*(hose?.019:.012)
    const x=x0+(x1-x0)*u+zugabe
    let profil=Math.sqrt(Math.max(0,1-Math.pow(Math.abs(2*u-1),Arm?2.12:3.6)))
    if(hose){
     const huefte=1-sanft((v*100-hose.schritt+13)/13)
     const oben=Math.sqrt(Math.max(0,1-Math.pow(Math.abs(x)/Math.max(-x0,x1),3.35)))
     profil+=(oben-profil)*huefte
    }
    const texX=(seite ? .5-x : .5+x)+mitte
    const kragen=t.id==='trout'?.021*Math.exp(-Math.pow(x*15,2))*(1-sanft(y*12)):0
    const texY=v+kragen
    const falten=.012*Math.sin(35*x+3*y)+.009*Math.sin(23*x-5*y)+.005*Math.sin(54*x-4*y)
    const relief=rund*profil*(radius+falten*(Arm?.5:1))
    const bogen=Math.sin(Math.PI*y)
    const z=(seite?-relief:relief)+.022*Math.sin(11*x+y*2)*bogen+(Arm?.009:0)
    const idx=werte.length/7
    // Positiv für Kragen, Bund und Säume, negativ für die Seiten, dort mit dem Versatz.
    werte.push(x,y+kragen,z,texX,texY,j<0||j>ringe?zugabe?10+zugabe:1:zugabe?-10-zugabe:0,
     naht(u,x1-x0,v))
    if(i>=0&&j>=0)dreiecke.push(idx-anzahl-4,idx-1,idx,idx,idx-anzahl-3,idx-anzahl-4)
   }
  }
 }
 for(let seite=0;seite<2;seite++){
  if(hose){
   const mass=[hose.reihen[0][0]/100,hose.reihen.at(-1)[0]/100]
   for(const bein of [-1,1])bahn(seite,mass,22,72,bein,hose.saum)
  }else{
   const [kragen,bund,buendchen]=jacke.saum
   bahn(seite,jacke.mantel,38,70,0,[kragen,bund])
   for(const arm of [-1,1])bahn(seite,jacke.arm,14,48,arm,[jacke.arm[0],buendchen])
  }
 }
 // Vorder- und Rückseite treffen sich an der Naht: So findet eine Seite den Punkt der anderen
 return {gegen:1+(hose?hose.mitte[0]+hose.mitte[1]-1:0),pos:new Float32Array(werte),ix:new Uint16Array(dreiecke),laenge:dreiecke.length/2}
}
