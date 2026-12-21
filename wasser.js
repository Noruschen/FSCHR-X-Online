// Ripple from a hand passing over the painting. The macro lens stays sharp.
(() => {
const zone=document.querySelector('.explain .lupe')
if(!zone)return
const art=zone.querySelector(':scope>img'),motion=matchMedia('(prefers-reduced-motion:reduce)')
if('IntersectionObserver' in window){
 const prepare=new IntersectionObserver(entries=>{
  if(!entries.some(e=>e.isIntersecting))return
  prepare.disconnect()
  begin()
 },{rootMargin:'620px 0px'})
 prepare.observe(zone)
}else begin()
function begin(){
const canvas=document.createElement('canvas')
const gl=canvas.getContext('webgl2',{alpha:false,depth:false,antialias:false,powerPreference:'low-power'})
if(!gl)return
canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:0'
canvas.setAttribute('aria-hidden','true')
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
uniform sampler2D painting,heightmap;
uniform vec2 k,crop;
float h(vec2 uv){return texture(heightmap,uv).r;}
void main(){
 vec2 dx=vec2(k.x,0.),dy=vec2(0.,k.y);
 vec2 slope=vec2(h(uv+dx)-h(uv-dx),h(uv+dy)-h(uv-dy));
 vec2 t=vec2(.57,.617)*(1.-crop)+crop*(uv+2.75*k*slope);
 vec3 c=texture(painting,t).rgb;
 c+=vec3(.96,.995,.96)*(.26*(slope.x+slope.y)+.48*dot(slope,slope));
 frag=vec4(c,1.);
}`)
gl.linkProgram(program)
if(!gl.getProgramParameter(program,gl.LINK_STATUS))return
gl.useProgram(program)
function texture(index,id){
 gl.activeTexture(gl.TEXTURE0+index)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE)
 gl.uniform1i(gl.getUniformLocation(program,id),index)
}
let width,height,now,old,pixels,visible=false,ready=false,raf=0,time=0,prev=0,age=0,point
function size(){
 const w=zone.clientWidth,h=zone.clientHeight
 if(!ready||!w||!h)return
 const scale=Math.min(1.8,devicePixelRatio,1140/Math.max(w,h))
 canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
 gl.viewport(0,0,canvas.width,canvas.height)
 width=Math.max(48,Math.round(w/3));height=Math.max(48,Math.round(h/3))
 now=new Float32Array(width*height);old=new Float32Array(now.length);pixels=new Uint8Array(now.length)
 const r=w/h*art.naturalHeight/art.naturalWidth
 gl.uniform2f(gl.getUniformLocation(program,'k'),1/width,1/height)
 gl.uniform2f(gl.getUniformLocation(program,'crop'),Math.min(1,r),Math.min(1,1/r))
 gl.pixelStorei(gl.UNPACK_ALIGNMENT,1)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,width,height,0,gl.RED,gl.UNSIGNED_BYTE,null)
}
function hide(){
 cancelAnimationFrame(raf);raf=0;canvas.style.opacity=0
 now?.fill(0);old?.fill(0);point=null
}
function draw(t){
 raf=0
 if(!visible||document.hidden||zone.getAttribute('data-zoom')==='true'||motion.matches||t-age>1820)return hide()
 raf=requestAnimationFrame(draw)
 if(t-time<24)return
 const steps=Math.max(1,Math.min(3,Math.round((t-time)/16.67)))
 time=t
 for(let n=0;n<steps;n++){
  for(let y=1;y<height-1;y++)for(let i=1+y*width;i<(y+1)*width-1;i++){
   old[i]=((now[i-1]+now[i+1]+now[i-width]+now[i+width])*.5-old[i])*.976
  }
  const swap=old;old=now;now=swap
 }
 for(let i=0;i<now.length;i++)pixels[i]=Math.max(0,Math.min(255,128+now[i]*78))
 gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,width,height,gl.RED,gl.UNSIGNED_BYTE,pixels)
 gl.drawArrays(gl.TRIANGLES,0,3)
 canvas.style.opacity=Math.min(1,(1820-(t-age))/550)
}
function drop(e){
 if(!ready||motion.matches||!visible||zone.getAttribute('data-zoom')==='true')return
 const t=performance.now(),r=zone.getBoundingClientRect(),a=(e.clientX-r.x)*width/r.width,b=(e.clientY-r.y)*height/r.height
 const tap=e.type==='pointerdown'
 if(!tap&&point&&(t-prev<52||Math.hypot(point[0]-a,point[1]-b)<3))return
 for(let y=Math.max(1,Math.floor(b)-6);y<Math.min(height-1,b+6);y++)
  for(let x=Math.max(1,Math.floor(a)-6);x<Math.min(width-1,a+6);x++)
   now[x+y*width]+=Math.exp(-((a-x)**2+(b-y)**2)/6)*(tap?1.35:.64)
 prev=age=t;point=[a,b]
 if(!raf)raf=requestAnimationFrame(draw)
}
art.decode().then(()=>{
 texture(0,'painting')
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,art)
 texture(1,'heightmap')
 art.after(canvas);ready=true;size()
 new ResizeObserver(size).observe(zone)
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(!visible)hide()}).observe(zone)
 zone.addEventListener('pointermove',drop,{passive:true})
 zone.addEventListener('pointerdown',drop,{passive:true})
 zone.addEventListener('click',hide)
 document.addEventListener('visibilitychange',hide);canvas.addEventListener('webglcontextlost',()=>{hide();ready=false})
}).catch(()=>hide())
}
})()
