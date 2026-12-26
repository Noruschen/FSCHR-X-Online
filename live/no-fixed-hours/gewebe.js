import { netz } from './schnitt.js'

// Die Fasern und das gestickte Garn liegen auf demselben verformbaren
// Dreiecksnetz. Auch bei 90° bleibt der Querschnitt geschlossen.
const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec3 punkt;
layout(location=1) in vec2 textur;
uniform vec2 fenster;
uniform vec2 achse;
uniform vec4 masse;
uniform float abstand;
uniform float verzug;
out vec2 uv;
out vec3 ort;
void main(){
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
}`

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D stoff;
uniform float offen;
uniform vec3 grund;
uniform vec4 wahl;
uniform int art;
uniform int ruecken;
in vec2 uv;
in vec3 ort;
out vec4 farbe;
float hell(vec3 c){return dot(c,vec3(.29,.56,.15));}
vec3 gewebe(vec3 c){
 float v=hell(c);
 // Garn, Metall, Leder und Etiketten behalten ihren eigenen Farbton.
 float maske=1.;
 if(art==0){
  maske=smoothstep(.036,.29,(c.r-max(c.g,c.b))/max(.08,c.r));
  maske*=smoothstep(-.14,.005,c.b-c.g);
 }else if(art==1){
  maske=1.-smoothstep(.02,.08,max(c.r,c.g)-c.b);
  maske*=1.-smoothstep(.29,.46,v);
 }else if(art==2){
  float motiv=smoothstep(.003,.04,min(.385-abs(uv.x-.5),.39-abs(uv.y-.51)));
  if(ruecken==0)motiv=smoothstep(.003,.05,.108-distance(uv,vec2(.644,.306)));
  float kreide=smoothstep(.48,.73,v)*(1.-smoothstep(.132,.196,c.r-c.b));
  maske=mix(1.,kreide,motiv);
 }else if(art==3){
  maske=smoothstep(-.012,.019,c.b-c.r)*(1.-smoothstep(.30,.42,v));
  if(ruecken==1&&uv.y<.105&&uv.x>.63&&uv.x<.76)maske*=1.-smoothstep(.11,.24,c.r);
 }else if(art==4){
  maske=smoothstep(-.03,.025,c.b-max(c.r,c.g))*(1.-smoothstep(.36,.58,v));
 }else {
  maske=1.-smoothstep(.023,.10,c.r-c.b);
 }
 float helligkeit=max(.025,hell(grund));
 float falte=max(0.,v/helligkeit);
 vec3 gefaerbt=wahl.rgb*min(falte,1.16)+vec3(max(0.,v-helligkeit*1.16))*.96;
 return mix(c,gefaerbt,maske*wahl.a);
}
void main(){
 vec4 garn=texture(stoff,uv);
 // Das Schrägband am Rand schliesst auch transparente Pixel der Vorlage.
 vec3 faser=mix(grund*.78,garn.rgb,smoothstep(.32,.95,garn.a));
 if(wahl.a>.001)faser=gewebe(faser);
 vec3 n=normalize(cross(dFdx(ort),dFdy(ort)));
 n*=n.z<0.?-1.:1.;
 float seitlich=max(0.,dot(n,normalize(vec3(-.48,-.46,.83))));
 float saum=pow(1.-abs(n.z),3.);
 float licht=mix(.71+.34*seitlich,.91+.115*seitlich,offen);
 farbe=vec4(faser*licht+vec3(.035,.032,.029)*saum,1.);
}`
const stoffarten=['heron','kai','trout','werft','moth','beton']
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
 const u=Object.fromEntries(['fenster','achse','masse','abstand','offen','verzug','wahl','art','grund','ruecken'].map(id=>[id,gl.getUniformLocation(code,id)]))
 gl.enable(gl.DEPTH_TEST)
 gl.depthFunc(gl.LEQUAL)
 gl.clearColor(0,0,0,0)
 const kleidung=new Map(),auftraege=new Map()
 const lesen=t=>Promise.all([t.bild,t.hinten].map(async pfad=>{
  const img=new Image()
  img.src=pfad
  await img.decode()
  return img
 }))
 function aufziehen(t,paar){
  if(aus())return
  const {pos,ix,laenge}=schnitt(t)
  const vao=gl.createVertexArray(),daten=gl.createBuffer(),index=gl.createBuffer()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER,daten)
  gl.bufferData(gl.ARRAY_BUFFER,pos,gl.STATIC_DRAW)
  for(let k=0;k<2;k++){
   gl.enableVertexAttribArray(k)
   gl.vertexAttribPointer(k,k===0?3:2,gl.FLOAT,false,20,k===0?0:12)
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW)
  const stoff=paar.map(img=>{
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
  kleidung.set(t.id,{vao,daten,index,stoff,laenge,art:stoffarten.indexOf(t.id)})
 }
 function hole(t){
  if(kleidung.has(t.id)){
   const alt=kleidung.get(t.id)
   kleidung.delete(t.id);kleidung.set(t.id,alt)
   return Promise.resolve()
  }
  if(!auftraege.has(t.id))auftraege.set(t.id,lesen(t).then(paar=>aufziehen(t,paar)).finally(()=>auftraege.delete(t.id)))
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
   gl.uniform1i(u.art,stueck.art)
   if(farbmix)gl.uniform4fv(u.wahl,farbmix)
   else gl.uniform4f(u.wahl,...t.farben[farbe].rgb,farbe===0?0:1)
   for(let k=0;k<2;k++){
    gl.uniform1i(u.ruecken,k)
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
