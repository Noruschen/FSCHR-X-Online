import { netz } from './schnitt.js?v=4'

// Die Fasern und das gestickte Garn liegen auf demselben verformbaren
// Dreiecksnetz. Auch bei 90° bleibt der Querschnitt geschlossen.
const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec3 lage;
layout(location=1) in vec2 textur;
layout(location=2) in float rand;
layout(location=3) in float seitennaht;
uniform vec2 fenster;
uniform vec2 achse;
uniform vec4 masse;
uniform float abstand;
uniform float verzug;
uniform float offen;
out vec2 uv;
out vec3 ort;
out float zugabe;
out float naht;
void main(){
 naht=seitennaht;
 // Die Zugabe an den Seiten zieht sich beim Drehen in die Naht zurück.
 vec3 punkt=lage;
 if(abs(rand)>5.)punkt.x-=(abs(rand)-10.)*(1.-smoothstep(.55,.88,offen));
 float y=punkt.y;
 float bewegung=verzug*y*y;
 float schulter=smoothstep(.17,.42,abs(punkt.x));
 float radius=punkt.x*punkt.x+punkt.z*punkt.z;
 float winkel=masse.z + masse.w*y*.29 + bewegung*(.64+schulter*.24);
 float wellen=sin(punkt.x*12.+y*5.)*.023+sin(punkt.x*22.-y*2.)*.018;
 // Schulter und Bund sind fixiert. Am Saum kommen der Drall und der
 // Rückstoss zuerst aussen an. Alle Nähte teilen sich dasselbe Feld.
 vec2 stoff=vec2(punkt.x+bewegung*wellen,punkt.z+bewegung*(wellen+.022*schulter));
 vec2 p=mat2(cos(winkel),-sin(winkel),sin(winkel),cos(winkel))*stoff;
 float tiefe=p.y*masse.x;
 float auslenkung=masse.w*(.42+.58*y);
 float v=y*masse.y*(1.-bewegung*bewegung*radius*.16);
 vec2 pixel=mat2(cos(auslenkung),-sin(auslenkung),sin(auslenkung),cos(auslenkung))*vec2(p.x*masse.x,v);
 ort=vec3(pixel,tiefe);
 vec2 bild=achse+pixel*(1.+tiefe/(7.9*masse.y));
 gl_Position=vec4(bild.x/fenster.x*2.-1.,1.-bild.y/fenster.y*2.,(abstand-tiefe)/(2.*fenster.y),1.);
 uv=textur;
 zugabe=rand;
}`

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D stoff;
uniform sampler2D maske;
uniform sampler2D gegenseite;
uniform float gegen;
uniform float offen;
uniform float abgewandt;
uniform vec3 grund;
uniform vec4 wahl;
uniform int ruecken;
in vec2 uv;
in vec3 ort;
in float zugabe;
in float naht;
out vec4 farbe;
float hell(vec3 c){return dot(c,vec3(.29,.56,.15));}
// Vier Proben nebeneinander, sonst zeigt der gestreckte Stoff an der Seite Streifen
vec4 weich(sampler2D s,vec2 p){
 return (textureLod(s,p-vec2(.0072,0),3.5)+textureLod(s,p-vec2(.0024,0),3.5)+textureLod(s,p+vec2(.0024,0),3.5)+textureLod(s,p+vec2(.0072,0),3.5))*.25;
}
vec3 gewebe(vec3 c){
 float v=hell(c);
 // Die Maske kennt jeden Faden: Garn, Metall, Leder und Etiketten behalten
 // ihren eigenen Farbton. Links liegt die Vorderseite, rechts der Rücken.
 float anteil=texture(maske,vec2((uv.x+float(ruecken))*.5,uv.y)).r;
 float helligkeit=max(.025,hell(grund));
 float falte=max(0.,v/helligkeit);
 vec3 gefaerbt=wahl.rgb*min(falte,1.16)+vec3(max(0.,v-helligkeit*1.16))*.96;
 return mix(c,gefaerbt,anteil*wahl.a);
}
void main(){
 vec4 garn=texture(stoff,uv);
 vec3 n=normalize(cross(dFdx(ort),dFdy(ort)));
 n*=n.z<0.?-1.:1.;
 vec4 rand=texture(stoff,uv,5.);
 // Von vorn und von hinten schneidet die Aufnahme den Umriss. Beim Drehen wächst
 // der Stoff bis zur Naht, etwas später auch an Kragen, Bund und Säumen.
 float frontal=smoothstep(.55,.88,offen);
 float grenze=mix(-.16,1.,zugabe>.001?smoothstep(.22,.5,offen):frontal);
 float deckung=max(garn.a,smoothstep(grenze,grenze+.15,rand.a));
 if(zugabe<-.001)deckung=abgewandt>0.?0.:garn.a;
 deckung*=1.-smoothstep(.9,.995,abgewandt);
 if(deckung<(abgewandt>0.?.5:.004))discard;
 vec3 faser=mix(grund,rand.rgb/max(rand.a,.004),smoothstep(.0,.06,rand.a));
 faser=mix(faser,garn.rgb/max(garn.a,.004),smoothstep(.02,.4,garn.a));
 // An der Seitennaht laufen Vorder- und Rückseite ineinander, sonst stossen zwei
 // Aufnahmen mit verschiedenem Licht an einer harten Kante zusammen.
 float gedreht=1.-smoothstep(.55,.88,offen);
 float nah=(1.-smoothstep(.0,.06,naht))*gedreht;
 if(nah>.001){
  // Von beiden Seiten gleich gerechnet, darum trifft sich an der Naht dieselbe Farbe.
  vec4 beide=weich(stoff,uv)+weich(gegenseite,vec2(gegen-uv.x,uv.y));
  faser=mix(faser,beide.rgb/max(beide.a,.004),nah*smoothstep(.0,.3,beide.a));
 }
 if(wahl.a>.001)faser=gewebe(faser);
 float seitlich=max(0.,dot(n,normalize(vec3(-.48,-.46,.83))));
 float saum=pow(1.-abs(n.z),3.);
 float licht=mix(.71+.34*seitlich,.91+.115*seitlich,offen);
 farbe=vec4(faser*licht+vec3(.035,.032,.029)*saum,1.)*deckung;
}`
const konstruktion=new WeakMap()
function schnitt(t){
 if(!konstruktion.has(t))konstruktion.set(t,netz(t))
 return konstruktion.get(t)
}
function textil(gl,code){
 const parallel=gl.getExtension('KHR_parallel_shader_compile')
 if(!parallel)return
 return new Promise(fertig=>{
  function warte(){
   if(gl.isContextLost()||gl.getProgramParameter(code,parallel.COMPLETION_STATUS_KHR))fertig()
   else requestAnimationFrame(warte)
  }
  warte()
 })
}

// Ein dauerhaftes Kontextpaar für Stange und Detail. Im Detail sind höchstens
// zwei Stoffpaare im GPU-Speicher. Keine Textur-Uploads beim Drehen oder Färben.
export async function weben(canvas,katalog,reset,{einzeln=false,exportieren=false}={}){
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'low-power',depth:true})
 if(!gl)return null
 const aus=()=>gl.isContextLost()
 const code=gl.createProgram()
 for(const [art,quelle] of [[gl.VERTEX_SHADER,VERT],[gl.FRAGMENT_SHADER,FRAG]]){
  const sh=gl.createShader(art)
  gl.shaderSource(sh,quelle);gl.compileShader(sh)
  gl.attachShader(code,sh);gl.deleteShader(sh)
 }
 gl.linkProgram(code)
 await textil(gl,code)
 if(aus()||!gl.getProgramParameter(code,gl.LINK_STATUS))throw new Error('Material: '+gl.getProgramInfoLog(code))
 gl.useProgram(code)
 const u=Object.fromEntries(['fenster','achse','masse','abstand','offen','abgewandt','verzug','wahl','grund','ruecken','maske','gegenseite','gegen'].map(id=>[id,gl.getUniformLocation(code,id)]))
 gl.uniform1i(u.maske,1)
 gl.uniform1i(u.gegenseite,2)
 gl.enable(gl.DEPTH_TEST)
 gl.depthFunc(gl.LEQUAL)
 gl.enable(gl.BLEND)
 gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
 gl.clearColor(0,0,0,0)
 const kleidung=new Map(),auftraege=new Map()
 const lesen=t=>Promise.all([t.bild,t.hinten,'bilder/varianten/'+t.id+'-maske.webp'].map(async pfad=>{
  const img=new Image()
  img.src=pfad
  await img.decode()
  return img
 }))
 function aufziehen(t,bilder){
  if(aus())return
  const {pos,ix,laenge,gegen}=schnitt(t)
  const vao=gl.createVertexArray(),daten=gl.createBuffer(),index=gl.createBuffer()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER,daten)
  gl.bufferData(gl.ARRAY_BUFFER,pos,gl.STATIC_DRAW)
  for(const [k,zahl,ab] of [[0,3,0],[1,2,12],[2,1,20],[3,1,24]]){
   gl.enableVertexAttribArray(k)
   gl.vertexAttribPointer(k,zahl,gl.FLOAT,false,28,ab)
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW)
  const stoff=bilder.map(img=>{
   const tex=gl.createTexture()
   gl.bindTexture(gl.TEXTURE_2D,tex)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
   gl.generateMipmap(gl.TEXTURE_2D)
   return tex
  })
  if(einzeln&&kleidung.size>1){
   const [id,alt]=kleidung.entries().next().value
   gl.deleteVertexArray(alt.vao)
   gl.deleteBuffer(alt.daten);gl.deleteBuffer(alt.index)
   for(const tex of alt.stoff)gl.deleteTexture(tex)
   kleidung.delete(id)
  }
  kleidung.set(t.id,{vao,daten,index,stoff,laenge,gegen})
 }
 function hole(t){
  if(kleidung.has(t.id)){
   const alt=kleidung.get(t.id)
   kleidung.delete(t.id);kleidung.set(t.id,alt)
   return Promise.resolve()
  }
  if(!auftraege.has(t.id))auftraege.set(t.id,lesen(t).then(bilder=>aufziehen(t,bilder)).finally(()=>auftraege.delete(t.id)))
  return auftraege.get(t.id)
 }
 if(!einzeln){
  const bilder=await Promise.all(katalog.map(lesen))
  for(const [i,t] of katalog.entries()){
   if(!exportieren&&i)await new Promise(fertig=>requestAnimationFrame(fertig))
   aufziehen(t,bilder[i])
  }
 }
 if(aus())return null
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();reset()},{once:true})
 function zeichne(w,h,positionen){
  if(aus()||!w||!h)return false
  const dpr=exportieren?1:Math.min(window.devicePixelRatio||1,2,2800/w,Math.sqrt((einzeln?1680000:2060000)/(w*h)))
  const cw=Math.max(1,Math.round(w*dpr)),ch=Math.max(1,Math.round(h*dpr))
  if(cw!==canvas.width||ch!==canvas.height){canvas.width=cw;canvas.height=ch}
  gl.viewport(0,0,cw,ch)
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform2f(u.fenster,w,h)
  let hatBild=false
  for(let i=0;i<positionen.length;i++){
   const {x,y,b,l,a,schwung=0,verzug=0,distanz=0,farbe=0,farbmix,t=katalog[i]}=positionen[i]
   if(x+b*.79<0||x-b*.79>w)continue
   const stueck=kleidung.get(t.id)
   if(!stueck)continue
   gl.bindVertexArray(stueck.vao)
   gl.uniform2f(u.achse,x,y)
   gl.uniform4f(u.masse,b,l,a,schwung)
   gl.uniform1f(u.verzug,verzug)
   gl.uniform1f(u.abstand,Math.min(1.15,distanz*.34)*h)
   gl.uniform1f(u.offen,Math.pow(Math.cos(a),4))
   gl.uniform3fv(u.grund,t.farben[0].rgb)
   if(farbmix)gl.uniform4fv(u.wahl,farbmix)
   else gl.uniform4f(u.wahl,...t.farben[farbe].rgb,farbe===0?0:1)
   gl.uniform1f(u.gegen,stueck.gegen)
   gl.activeTexture(gl.TEXTURE1)
   gl.bindTexture(gl.TEXTURE_2D,stueck.stoff[2])
   gl.activeTexture(gl.TEXTURE0)
   // Zuerst die abgewandte Seite, damit der weiche Rand der vorderen darüber liegt.
   const hinten=Math.cos(a)>0?1:0
   for(const k of [hinten,1-hinten]){
    gl.uniform1i(u.ruecken,k)
    gl.uniform1f(u.abgewandt,k===hinten?Math.pow(Math.cos(a),4):0)
    gl.activeTexture(gl.TEXTURE2)
    gl.bindTexture(gl.TEXTURE_2D,stueck.stoff[1-k])
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D,stueck.stoff[k])
    gl.drawElements(gl.TRIANGLES,stueck.laenge,gl.UNSIGNED_SHORT,k*stueck.laenge*2)
   }
   hatBild=true
  }
  return hatBild
 }
 zeichne.hole=hole
 return zeichne
}
