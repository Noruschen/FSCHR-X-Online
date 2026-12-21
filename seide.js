// FSCHR X — pearlescent stock and a recessed silver die.
// The mask uses the original vector outlines at a fixed aspect ratio.
(() => {
const sheet=document.querySelector('.poster')
if(!sheet)return
if(sheet.closest('.labor')&&'IntersectionObserver' in window){
 const prewarm=new IntersectionObserver(entries=>{
  if(!entries.some(e=>e.isIntersecting))return
  prewarm.disconnect()
  begin()
 },{rootMargin:'760px 0px'})
 prewarm.observe(sheet)
}else begin()
function begin(){
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const canvas=document.createElement('canvas')
canvas.setAttribute('aria-hidden','true')
const gl=canvas.getContext('webgl2',{alpha:false,depth:false,antialias:false,powerPreference:'low-power'})
function fallback(){
 sheet.classList.remove('glanz')
 sheet.removeAttribute('tabindex')
 const label=document.getElementById('bedienung')
 if(label)label.textContent='Silber trifft auf cremefarbenes Papier. Die feinen Linien am Rand sind der Struktur einer Prägung nachempfunden.'
}
if(!gl)return fallback()
sheet.tabIndex=0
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
 float fill=.68+.26*cos(6.3*x+1.3*y-.7)+.11*sin(7.*y+4.*x);
 vec3 base=mix(vec3(.784,.772,.728),vec3(.952,.922,.862),fill);
 base+=vec3(.114,.126,.149)*pearl+vec3(.044,.035,.027)*edge;
 base+=vec3(-.005,.011,.028)*sin(8.*beam+.8*y);
 base+=fine*.053+flake*.028+fibers*.022+dust*.028;
 base+=max(.0,flake-.375)*pearl*.38;
 // Blind-embossed contour lines growing from two opposite corners.
 float k1=y+.235*sin(4.9*x+.75)+.43*x-.215;
 float k2=1.-y+.235*sin(4.9*(1.-x)+.75)+.43*(1.-x)-.215;
 float curve=min(k1,k2);
 float ribbon=(1.-smoothstep(.08,.40,curve))*smoothstep(.15,.58,abs(x-.5)+abs(y-.5));
 float count=clamp(size.y/px/7.,38.,104.);
 float wave=curve*count;
 float lines=hair(wave);
 float lit=hair(wave+.21);
 base+=ribbon*(lit*.126-lines*.134)*(.65+.6*pearl);
 // The milled edges catch a narrow highlight opposite the darker shoulder.
 float shoulder=(b-a)*.22+(d-c)*.14;
 base+=shoulder;
 float r=(q.x*.95+.18*q.y)+.18*light.y-.88*light.x;
 float mirror=.16+.25*stripe(r+.18,37.)+.43*stripe(r-.26,86.)+.32*stripe(r-.58,33.);
 mirror+=.085*sin(20.*r+q.y*2.)+.068*cos(8.*r-.3);
 mirror+=.15*stripe(r+.08,540.)+.24*stripe(r-.19,340.);
 mirror+=.093*grain(floor(vec2(u.x*.074,u.y)))+.098*fine;
 vec3 silver=vec3(.965,.976,1.)*mirror+vec3(.046,.043,.032);
 silver+=(a-b)*.59+(c-d)*.10;
 // A band of reflected light changes the substrate as it crosses the logo.
 float track=1.74*progress-.37-uv.x-.14*v.y-.045*sin(4.7*y+3.*x);
 float exposed=smoothstep(-.24,.24,track);
 vec3 charcoal=vec3(.078,.068,.059)+.054*pearl+.024*edge;
 charcoal+=fine*.028+fibers*.012+shoulder*.38+ribbon*(lit*.036-lines*.041);
 vec3 copper=vec3(.47,.194,.083)+vec3(.94,.71,.56)*mirror;
 copper+=vec3(.39,.32,.3)*stripe(track,112.)+(a-b)*.38+(c-d)*.143;
 vec3 color=mix(mix(charcoal,copper,m),mix(base,silver,m),exposed);
 color+=.085*vec3(.98,.78,.52)*stripe(track,32.);
 frag=vec4(color,1.);
}`)
gl.linkProgram(program)
if(!gl.getProgramParameter(program,gl.LINK_STATUS))return fallback()
gl.useProgram(program)
const uniforms=['size','light','logoWidth','px','progress'].map(n=>gl.getUniformLocation(program,n))
const texture=gl.createTexture()
gl.bindTexture(gl.TEXTURE_2D,texture)
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
const band=sheet.closest('.labor')
let progress=1,manual=false
function scrollLight(){
 if(!band||!visible||document.hidden)return
 const bounds=sheet.getBoundingClientRect()
 const t=(innerHeight*.92-bounds.top-bounds.height*.35)/(.59*innerHeight)
 progress=reduced.matches?1:Math.max(0,Math.min(1,t))
 if(!manual){tx=.18+progress*.57;ty=.35+progress*.33}
 wake()
}
let ready=false,visible=true,x=.30,y=.58,tx=x,ty=y,scheduled=0,last=0,until=0
function wake(){
 if(visible&&ready&&!document.hidden&&!scheduled)scheduled=requestAnimationFrame(draw)
}
function draw(now){
 scheduled=0
 if(!ready||!visible||document.hidden)return
 const width=sheet.clientWidth,height=sheet.clientHeight
 if(!width||!height)return
 const scale=Math.min(devicePixelRatio*1.25,2.25,2440/width)
 const w=Math.round(width*scale),h=Math.round(height*scale)
 if(canvas.width!==w||canvas.height!==h){
  canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)
 }
 const f=reduced.matches?1:1-Math.exp(-Math.min(now-last,55)*.009)
 last=now
 const start=now<until&&!reduced.matches
 if(start){tx=.33+.55*Math.sin((1-(until-now)/2850)*Math.PI)**2;ty=.46}
 x+=(tx-x)*f;y+=(ty-y)*f
 gl.uniform2f(uniforms[0],w,h);gl.uniform2f(uniforms[1],x,y)
 gl.uniform1f(uniforms[2],Math.min(h*2.4,w*(width<600?.73:width<980?.59:.515)))
 gl.uniform1f(uniforms[3],scale);gl.uniform1f(uniforms[4],progress)
 gl.drawArrays(gl.TRIANGLES,0,3)
 sheet.classList.add('glanz')
 if(start||Math.abs(x-tx)+Math.abs(y-ty)>.0007)wake()
}
function move(e){
 const r=sheet.getBoundingClientRect()
 manual=true;until=0
 tx=.025+.95*Math.min(1,Math.max(0,(e.clientX-r.left)/r.width))
 ty=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))
 wake()
}
sheet.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return
 const direction={ArrowLeft:[-.075,0],ArrowRight:[.075,0],ArrowUp:[0,-.08],ArrowDown:[0,.08]}[e.key]
 if(!direction)return
 e.preventDefault();manual=true;until=0
 tx=Math.max(0,Math.min(1,tx+direction[0]));ty=Math.max(0,Math.min(1,ty+direction[1]));wake()
})
if(band){
 addEventListener('scroll',scrollLight,{passive:true})
 addEventListener('resize',scrollLight)
 reduced.addEventListener('change',scrollLight)
}
sheet.addEventListener('pointermove',move)
sheet.addEventListener('pointerdown',move)
sheet.addEventListener('pointerleave',e=>{manual=false;if(band)scrollLight();else if(e.pointerType==='mouse'){tx=.33;ty=.46;wake()}})
new ResizeObserver(wake).observe(sheet)
new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)scrollLight();wake()}).observe(sheet)
document.addEventListener('visibilitychange',wake)
canvas.addEventListener('webglcontextlost',()=>{ready=false;fallback()})
const original=sheet.querySelector('svg').cloneNode(true)
original.setAttribute('width',2298)
original.setAttribute('height',420)
const picture=new Image()
picture.onload=()=>{
 const raster=document.createElement('canvas');raster.width=2330;raster.height=452
 raster.getContext('2d').drawImage(picture,16,16)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,raster)
 gl.generateMipmap(gl.TEXTURE_2D)
 sheet.append(canvas)
 ready=true;until=band?0:performance.now()+2850;scrollLight();wake()
}
picture.onerror=fallback
picture.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(original))
}
})()
