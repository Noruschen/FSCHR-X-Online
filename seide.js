// Ein Lichtweg vom Kupfer auf Schwarz zum Silber im Blau des Porträts.
import {ruhe} from './src/js/ruhe.js'
const sheet=document.querySelector('.poster')
if(sheet){
 if(sheet.closest('.perlmutt')&&'IntersectionObserver' in window){
  const prewarm=new IntersectionObserver(entries=>{
   if(!entries.some(e=>e.isIntersecting))return
   prewarm.disconnect()
   begin(sheet)
  },{rootMargin:'920px 0px'})
  prewarm.observe(sheet)
 }else begin(sheet)
}

function renderer(sheet,wake){
 const canvas=document.createElement('canvas')
 canvas.setAttribute('aria-hidden','true')
 const gl=canvas.getContext('webgl2',{alpha:false,depth:false,antialias:false,powerPreference:'low-power'})
 if(!gl)return
const program=gl.createProgram()
function attach(kind,source){
 const shader=gl.createShader(kind)
 gl.shaderSource(shader,source);gl.compileShader(shader)
 if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
 gl.attachShader(program,shader)
}
attach(gl.VERTEX_SHADER,`#version 300 es
out vec2 uv;
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(p*2.-1.,0.,1.);
 uv=vec2(p.x,1.-p.y);
}`)
attach(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;
in vec2 uv;
out vec4 frag;
uniform sampler2D die;
uniform vec2 size,light;
uniform float logoWidth,px,progress;
float grain(vec2 v){
 vec3 p=fract(vec3(v.xyx)*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z)-.5;
}
float mark(vec2 q){return texture(die,(q*vec2(2298.,420.)+16.)/vec2(2330.,452.)).a;}
float stripe(float d,float sharpness){return exp(-d*d*sharpness);}
float hair(float a) {
 float f=abs(fract(a)-.5);
 return 1.-smoothstep(.018,.055+.42*fwidth(a),f);
}
void main(){
 vec2 logodim=vec2(logoWidth,logoWidth*140./766.);
 vec2 q=(uv-.5)*size/logodim+.5;
 vec2 k=px*min(1.,logoWidth/(px*440.))/logodim;
 float m=mark(q);
 float a=mark(q+k*.9), b=mark(q-k*.9), c=mark(q+k*1.8), d=mark(q-k*1.8);
 vec2 v=uv-.5;
 vec2 u=uv*size/px;
 float fine=grain(floor(u*1.35)),flake=grain(floor(u*.58)),dust=grain(floor(u*.93));
 float fibers=grain(floor(u*vec2(.23,1.2)));
 float x=uv.x,y=uv.y;
 float tilt=.33+.45*(light.y-.5);
 float beam=x+tilt*v.y-light.x+.032*sin(4.*y-2.*x);
 float pearl=stripe(beam,19.);
 float edge=stripe(beam-.33,38.)+stripe(beam+.48,17.);
 // A dark pearlescent stock picks up the blue of the water as the light crosses it.
 float facing=.5+.5*cos(5.3*x+2.1*y-.46);
 float sheen=stripe(beam+.015,6.8);
 float narrow=stripe(beam-.06,98.);
 vec3 mica=vec3(.024,.036,.05)*sin(7.9*beam+.64*y);
 float paper=fine*.038+flake*.025+fibers*.023+dust*.018;
 float shimmer=pow(max(0.,flake*2.),6.)*(.024+.105*pearl);
 vec3 base=mix(vec3(.029,.115,.149),vec3(.061,.218,.266),.26+.74*facing);
 base+=vec3(.065,.098,.129)*sheen+vec3(.032,.054,.055)*edge;
 base+=vec3(.052,.058,.07)*narrow+mica*.52+paper+shimmer;
 // Blind-embossed lines pick up the surface ripples from opposite corners.
 float k1=y+.21*sin(4.85*x+.715)+.42*x-.198;
 float k2=1.-y+.21*sin(4.85*(1.-x)+.715)+.42*(1.-x)-.198;
 float curve=min(k1,k2);
 float ribbon=(1.-smoothstep(.05,.42,curve))*smoothstep(.12,.54,abs(x-.5)+abs(y-.5));
 float count=clamp(size.y/px/6.3,34.,108.);
 float wave=curve*count;
 float lines=hair(wave),lit=hair(wave+.20);
 float shoulder=(b-a)*.22+(d-c)*.14;
 base+=ribbon*vec3(.75,.95,1.)*(lit*.132-lines*.098)*(.57+.9*pearl)+shoulder*.52;
 // The foil reflects two broad softboxes and a narrow silvery edge.
 float r=(q.x*.95+.18*q.y)+.18*light.y-.88*light.x;
 float mirror=.24+.25*stripe(r+.18,37.)+.43*stripe(r-.26,86.)+.32*stripe(r-.58,33.);
 mirror+=.071*sin(20.*r+q.y*2.)+.064*cos(8.*r-.3);
 mirror+=.15*stripe(r+.08,540.)+.24*stripe(r-.19,340.);
 mirror+=.075*grain(floor(vec2(u.x*.074,u.y)))+.076*fine;
 vec3 silver=vec3(.225,.275,.304)+vec3(.94,.94,.945)*mirror;
 silver+=(a-b)*.54+(c-d)*.14;
 vec3 charcoal=mix(vec3(.048,.049,.05),vec3(.093,.091,.087),facing);
 charcoal+=vec3(.068,.066,.062)*sheen+vec3(.036,.034,.031)*edge+paper*.78+shimmer*.64;
 charcoal+=shoulder*.42+ribbon*(lit*.081-lines*.064)*(.58+.76*pearl);
 vec3 copper=vec3(.405,.143,.048)+vec3(.984,.769,.563)*mirror;
 copper+=(a-b)*.49+(c-d)*.135;
 float track=1.77*progress-.385-uv.x-.235*v.y-.038*sin(4.7*y+3.*x);
 float exposed=smoothstep(-.23,.23,track);
 float flash=stripe(track,92.);
 vec3 glint=mix(vec3(1.,.78,.62),vec3(.78,.94,1.),exposed);
 vec3 color=mix(mix(charcoal,copper,m),mix(base,silver,m),exposed);
 color+=glint*(.032*stripe(track,24.)+.039*flash+m*(.34*flash+.22*stripe(track,560.)));
 frag=vec4(color,1.);
}`)
gl.linkProgram(program)
if(!gl.getProgramParameter(program,gl.LINK_STATUS))return
gl.useProgram(program)
const uniforms=['size','light','logoWidth','px','progress'].map(n=>gl.getUniformLocation(program,n))
const texture=gl.createTexture()
gl.bindTexture(gl.TEXTURE_2D,texture)
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 let ready=false
 canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault()
  ready=false
  sheet.classList.remove('glanz')
  wake()
 })
 const original=sheet.querySelector('svg').cloneNode(true)
 original.setAttribute('width',2298)
 original.setAttribute('height',420)
 const picture=new Image()
 picture.onload=()=>{
  if(gl.isContextLost())return
  const raster=document.createElement('canvas')
  raster.width=2330;raster.height=452
  raster.getContext('2d').drawImage(picture,16,16)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,raster)
  gl.generateMipmap(gl.TEXTURE_2D)
  sheet.append(canvas)
  ready=true;wake()
 }
 picture.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(original))
 return (width,height,x,y,finish)=>{
  if(!ready)return false
  const scale=Math.min(devicePixelRatio*1.25,2.25,2440/width)
  const w=Math.round(width*scale),h=Math.round(height*scale)
  if(canvas.width!==w||canvas.height!==h){
   canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)
  }
  gl.uniform2f(uniforms[0],w,h);gl.uniform2f(uniforms[1],x,y)
  gl.uniform1f(uniforms[2],w*(innerWidth<=700?.70:.60))
  gl.uniform1f(uniforms[3],scale);gl.uniform1f(uniforms[4],finish)
  gl.drawArrays(gl.TRIANGLES,0,3)
  if(!sheet.classList.contains('glanz'))sheet.classList.add('glanz')
  return true
 }
}

function begin(sheet){
 const band=sheet.closest('.perlmutt')
 const limit=n=>Math.max(0,Math.min(1,n))
 const automatic=(bounds=sheet.getBoundingClientRect())=>{
  if(!band||ruhe.matches)return 1
  const center=(bounds.top+bounds.height*.5)/innerHeight
  return limit((.79-center)/.45)
 }
 let target=automatic(),finish=target,tx=.19+finish*.56,ty=.36+finish*.27,x=tx,y=ty
 let frame=0,last=0,visible=true,pressed=false,draw
 function wake(){
  if(visible&&!document.hidden&&!frame)frame=requestAnimationFrame(paint)
 }
 function paint(now){
  frame=0
  if(!visible||document.hidden)return
  const w=sheet.clientWidth,h=sheet.clientHeight
  if(!w||!h)return
  const ease=ruhe.matches?1:1-Math.exp(-Math.min(now-last,50)*.015)
  last=now
  const follow=(from,to)=>Math.abs(to-from)<.0009?to:from+(to-from)*ease
  x=follow(x,tx);y=follow(y,ty);finish=follow(finish,target)
  if(!draw?.(w,h,x,y,finish)){
   sheet.style.setProperty('--mischung',(finish*100).toFixed(1)+'%')
   sheet.style.setProperty('--reflex',(x*100).toFixed(1)+'%')
  }
  if(x!==tx||y!==ty||finish!==target)wake()
 }
 function position(n){
  target=limit(n)
  const value=String(Math.round(100*target))
  if(sheet.getAttribute('aria-valuenow')!==value){
   sheet.setAttribute('aria-valuenow',value)
   sheet.setAttribute('aria-valuetext',value==='0'?'Kupfer auf Schwarz':value==='100'?'Silber auf Blau':value+' Prozent Silber')
  }
  tx=.19+target*.56;ty=.36+target*.27
  wake()
 }
 function scrollLight(){
  if(!band||document.hidden)return
  // A viewport change and a hash jump can arrive in the same frame.
  // Use the current sheet bounds, including when it has just come back into view.
  const r=sheet.getBoundingClientRect()
  const entered=!visible
  visible=r.bottom>=-120&&r.top<=innerHeight+120
  if(!visible)return
  const n=automatic(r)
  if(!entered&&n===target)return
  position(n)
  if(entered){finish=target;x=tx;y=ty}
 }
 function move(e){
  if(!e.isPrimary||e.pointerType==='touch'&&!pressed)return
  const r=sheet.getBoundingClientRect()
  const left=limit((e.clientX-r.left)/r.width)
  if(!band||pressed)position((left-.095)/.81)
  tx=.025+.95*left;ty=limit((e.clientY-r.top)/r.height)
  wake()
 }
 sheet.tabIndex=0
 sheet.setAttribute('role','slider')
 sheet.setAttribute('aria-describedby','bedienung')
 sheet.setAttribute('aria-label','FSCHR X auf Perlmuttpapier, von Kupfer zu Silber')
 sheet.setAttribute('aria-valuemin','0')
 sheet.setAttribute('aria-valuemax','100')
 sheet.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return
  const n={ArrowLeft:target-.08,ArrowRight:target+.08,ArrowDown:target-.08,ArrowUp:target+.08,Home:0,End:1}[e.key]
  if(typeof n!=='number')return
  e.preventDefault();position(n)
 })
 sheet.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button)return
  pressed=true
  if(sheet.setPointerCapture)sheet.setPointerCapture(e.pointerId)
  move(e)
 })
 sheet.addEventListener('pointermove',move)
 for(const name of ['pointerup','pointercancel','lostpointercapture']){
  sheet.addEventListener(name,()=>{pressed=false})
 }
 sheet.addEventListener('pointerleave',e=>{
  if(pressed||e.pointerType!=='mouse')return
  tx=.19+target*.56;ty=.36+target*.27;wake()
 })
 if(band){
  addEventListener('scroll',scrollLight,{passive:true})
  addEventListener('pageshow',scrollLight)
  addEventListener('resize',scrollLight)
  ruhe.addEventListener('change',scrollLight)
 }
 new ResizeObserver(()=>{scrollLight();wake()}).observe(sheet)
 document.addEventListener('visibilitychange',()=>{scrollLight();wake()})
 function mount(){
  try{draw=renderer(sheet,wake)}catch{draw=null}
 }
 sheet.addEventListener('webglcontextrestored',()=>{
  sheet.querySelector('canvas')?.remove()
  mount()
 },true)
 mount()
 position(target)
 scrollLight()
}
