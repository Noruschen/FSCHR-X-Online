// Ein gemeinsames Materialprogramm für die drei Leisten. Seitenmotiv, Nähte,
// Metallösen und Laufprofil folgen der lokalen Oberfläche auch in Schräglage.
const kopf=`#version 300 es
precision highp float;
layout(location=0) in vec3 p;
layout(location=1) in vec3 n;
layout(location=2) in float art;
layout(location=3) in vec2 tex;
layout(location=4) in float hell;
out vec3 localP;
out vec3 normal;
out vec2 uv;
out float ao;
flat out int matId;
uniform vec2 bild;
uniform vec4 box;
uniform vec3 winkel;
mat3 drehe(){
 vec3 c=cos(winkel),s=sin(winkel);
 return mat3(c.z,s.z,0., -s.z,c.z,0., 0.,0.,1.)*
 mat3(1.,0.,0., 0.,c.y,s.y, 0.,-s.y,c.y)*
 mat3(c.x,0.,-s.x, 0.,1.,0., s.x,0.,c.x);
}
void main(){
 mat3 R=drehe();
 vec3 pos=R*p;
 float faktor=1.-pos.z*.165;
 vec2 ort=box.xy+box.z*vec2(pos.x,-pos.y)/faktor;
 gl_Position=vec4(ort.x/bild.x*2.-1.,1.-ort.y/bild.y*2.,box.w-pos.z*.4,1.)*faktor;
 normal=R*n;
 localP=p+vec3(.5,.18,0.);
 matId=int(art+.5);
 ao=hell;
 uv=tex;
}`

const material=`#version 300 es
precision highp float;
in vec3 localP;
in vec3 normal;
in vec2 uv;
in float ao;
flat in int matId;
uniform vec3 palette[10];
uniform sampler2D stiche;
uniform sampler2D fasern;
uniform int nr;
out vec4 farbe;

float d2(vec2 p){return dot(p,p);}
float noise(vec2 uv){return texture(fasern,uv).r-.5;}
void main(){
 vec3 p=localP;
 vec3 n=normalize(normal);
 if(n.z<0.)n=-n;
 int m=matId;
 vec3 L=normalize(vec3(-.44,.87,.75));
 vec3 H=normalize(L+vec3(0.,0.,1.));
 vec3 rechts=normalize(vec3(.8,.46,-.36));
 float rim=pow(max(0.,1.-n.z),3.5);
 vec2 xy=p.xy+p.z*vec2(.29,.61);
 float feinkorn=noise(xy*4.9)*.096+noise(xy*1.5)*.045;
 float struktur=0.;
 float rau=.3;
 vec3 c=palette[min(9,m)];
 float v=ao;
 if(m==11)c=palette[4]*.5;
 if(m==12)c=palette[4]*1.25;
 if(m==13)c=palette[7]*1.38;
 if(m==14)c=mix(palette[0],palette[7],.16);
 if(m==0||m==1||m==2||m>=13){
  float hoehe=p.y-(.094);
  float naht=smoothstep(.0,.03,hoehe);
  v*=.77+.23*naht;
  v*=1.-.30*exp(-d2((p.xy-vec2(.493,.241))*vec2(6.,21.)));
  // Gerautes Leder und Gewebe haben unterschiedlich breite Glanzlichter.
  if(m==1){
   struktur=feinkorn*1.54+noise(xy*.55)*.069;
   rau=.19;
  }else{
   vec2 f=xy*vec2(172.,288.);
   float textil=sin(f.x*6.283+sin(f.y*3.142))*cos(f.y*6.283);
   struktur=feinkorn+textil*.069*(1.-smoothstep(.19,.8,fwidth(f.x)));
   rau=.2;
  }
  if(m==13)v*=.87;
  if(m==0||m==1||m==2){
   // Drei eigenständige Stickereien auf der Aussenseite der Schuhe.
   float u=(p.x-(nr==2?.418:nr==1?.412:.385))/(nr==2?.357:nr==1?.421:.415);
   float y=(p.y-(nr==1?.119:nr==2?.112:.11)-.082*(p.x-.5))/.125;
   vec2 atlas=vec2(u,nr==0?(1.-y)*.346:nr==1?.385+(1.-y)*.29:.706+(1.-y)*.294);
   vec4 stick=texture(stiche,atlas);
   float grenze=smoothstep(0.,.012,min(min(u,y),min(1.-u,1.-y)));
   float deckung=stick.a*grenze*smoothstep(.037,.08,p.z);
   c=mix(c,stick.rgb,deckung);
   v=mix(v,1.025,deckung);
   rau=mix(rau,.58,deckung);
  }
 }else if(m==3){
  struktur=feinkorn*.56;
  v*=1.-.12*smoothstep(.908,1.,uv.y);
  if(uv.y<.6)v+=.038*sin(uv.x*2314.)*(1.-smoothstep(.02,.08,fwidth(uv.x)*42.));
  rau=.19;
 }else if(m==4||m==12){
  v*=1.+.038*sin(uv.x*830.);
  struktur=feinkorn;
  rau=.11;
 }else if(m==5){
  float web=sin(uv.x*442.+sin(uv.y*59.)*2.);
  v*=.93+.079*web;
  struktur=feinkorn;
  rau=.25;
 }else if(m==6){
  c*=.44+pow(abs(n.y),2.)*.39;
  rau=.36;
 }else if(m==8){
  if(uv.y>.28&&uv.y<.82&&mod(uv.y+.21*uv.x,.36)<.148)c=palette[3];
  struktur=feinkorn;
 }else if(m==9){
  v*=.68+.31*smoothstep(.05,.23,fract(uv.x*52.));
  rau=.6;
 }else if(m==15){
  vec2 pt=(p.xz-vec2(.82,.003))*vec2(8.,10.);
  float lage=pt.y+.24*pt.x;
  float quer=step(abs(pt.x),.285)*step(abs(lage),.43);
  float schlitz=step(abs(pt.x),.24)*step(.035,abs(lage))*step(abs(lage),.075);
  float unter=step(.07,abs(pt.x))*step(.18,abs(lage));
  c=mix(palette[3]*.66,palette[7],quer*(1.-schlitz)*(1.-unter));
  v*=.78+.20*smoothstep(.6,.9,p.x);
  struktur=feinkorn;
 }else struktur=feinkorn*.9;
 float licht=.612+.407*max(dot(n,L),0.)+.095*max(0.,dot(n,rechts));
 float spiegel=pow(max(0.,dot(n,H)),m==6?46.:12.);
 float oben=.061*max(n.y,0.);
 vec3 grund=c*(licht+oben+struktur)*v;
 vec3 spec=(.17*spiegel+.15*rim)*rau*vec3(1.,.985,.966)*v;
 farbe=vec4(grund+spec+.033*vec3(.83,.87,.96)*max(0.,dot(n,rechts))*v,1.);
}`

const cache=new Map()
async function modell(t){
 const antwort=await fetch('modelle/'+t.id+'.bin')
 if(!antwort.ok)throw Error(t.id)
 const stream=antwort.body.pipeThrough(new DecompressionStream('gzip'))
 const block=await new Response(stream).arrayBuffer()
 const kopf=new Uint32Array(block,0,4)
 const [typ,n,m,bytes]=kopf
 if(typ!==0x3148464e||n<1||n>150000||m<3||![2,4].includes(bytes)||block.byteLength!==16+n*16+m*bytes)throw Error('Leistenformat')
 return {pos:new Uint8Array(block,16,n*16),dreiecke:new Uint8Array(block,16+n*16),m,bytes}
}
function vorladen(t){
 if(!cache.has(t.id))cache.set(t.id,modell(t).catch(e=>{cache.delete(t.id);throw e}))
 return cache.get(t.id)
}

function flechten(gl,form){
 const {pos,dreiecke,m,bytes}=form
 const vao=gl.createVertexArray()
 gl.bindVertexArray(vao)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,pos,gl.STATIC_DRAW)
 for(const [nr,dimension,typ,normalisieren,versatz] of [[0,3,gl.SHORT,true,0],[1,3,gl.BYTE,true,6],[2,1,gl.UNSIGNED_BYTE,false,9],[3,2,gl.UNSIGNED_SHORT,true,10],[4,1,gl.UNSIGNED_BYTE,true,14]]){
  gl.enableVertexAttribArray(nr)
  gl.vertexAttribPointer(nr,dimension,typ,normalisieren,16,versatz)
 }
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,dreiecke,gl.STATIC_DRAW)
 return {vao,m,typ:bytes===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT}
}
export async function werkstatt(canvas,reset,{exportieren=false}={}){
 if(!window.DecompressionStream)return null
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
 if(!gl)return null
 const bild=new Image()
 bild.src='bilder/faden.webp'
 const code=gl.createProgram()
 const khr=gl.getExtension('KHR_parallel_shader_compile')
 for(const [typ,quelle] of [[gl.VERTEX_SHADER,kopf],[gl.FRAGMENT_SHADER,material]]){
  const sh=gl.createShader(typ)
  gl.shaderSource(sh,quelle);gl.compileShader(sh);gl.attachShader(code,sh)
 }
 gl.linkProgram(code)
 await bild.decode()
 if(khr)while(!gl.isContextLost()&&!gl.getProgramParameter(code,khr.COMPLETION_STATUS_KHR))await new Promise(ok=>requestAnimationFrame(ok))
 if(!gl.getProgramParameter(code,gl.LINK_STATUS))throw Error('Schuh: '+gl.getAttachedShaders(code).map(sh=>gl.getShaderInfoLog(sh)).join('/'))
 gl.useProgram(code)
 for(const sh of gl.getAttachedShaders(code))gl.deleteShader(sh)
 const U=Object.fromEntries(['bild','box','winkel','nr','palette','fasern','stiche'].map(id=>[id,gl.getUniformLocation(code,id)]))
 gl.activeTexture(gl.TEXTURE0)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bild)
 for(const rand of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,rand,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 gl.generateMipmap(gl.TEXTURE_2D)
 gl.uniform1i(U.stiche,0)
 gl.activeTexture(gl.TEXTURE1)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 let seed=18762202
 const rausch=new Uint8Array(128*128)
 for(let i=0;i<rausch.length;i++){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  rausch[i]=seed>>>24
 }
 gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,128,128,0,gl.RED,gl.UNSIGNED_BYTE,rausch)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 gl.generateMipmap(gl.TEXTURE_2D)
 gl.uniform1i(U.fasern,1)
 gl.enable(gl.DEPTH_TEST)
 gl.clearColor(0,0,0,0)
 gl.depthFunc(gl.LEQUAL)
 const modelle=new Map()
 async function hole(t){
  if(modelle.has(t.id))return
  const roh=await vorladen(t)
  if(!gl.isContextLost()&&!modelle.has(t.id))modelle.set(t.id,flechten(gl,roh))
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();reset()},{once:true})
 function zeichne(w,h,stuecke){
  if(gl.isContextLost()||!w||!h)return false
  const dpr=exportieren?1:Math.min(devicePixelRatio||1,2,2800/w,Math.sqrt(1650000/(w*h)))
  const cw=Math.round(w*dpr),ch=Math.round(h*dpr)
  if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
  gl.viewport(0,0,cw,ch)
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform2f(U.bild,w,h)
  let sichtbar=false
  for(const {t,x,y,b,a=0,kipp=.17,roll=0,farbe=0,farbmix,tiefe=0} of stuecke){
   if(x+b*.62<0||x-b*.62>w)continue
   const netz=modelle.get(t.id)
   if(!netz)continue
   gl.bindVertexArray(netz.vao)
   gl.uniform4f(U.box,x,y,b,tiefe)
   gl.uniform3f(U.winkel,a,kipp,roll)
   gl.uniform1i(U.nr,t.modell)
   gl.uniform3fv(U.palette,farbmix||t.farben[farbe].palette)
   gl.drawElements(gl.TRIANGLES,netz.m,netz.typ,0)
   sichtbar=true
  }
  return sichtbar
 }
 zeichne.hole=hole
 return zeichne
}
