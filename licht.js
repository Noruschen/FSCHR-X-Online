// The outline follows the four repeated paths in the FSCHR X signet.
// Distance field, bevels, camera and a striped reflection studio, without textures.
(() => {
const canvas=document.querySelector('#licht')
if(!canvas)return
const wrap=canvas.closest('.objekt')
const gl=canvas.getContext('webgl2',{antialias:false,alpha:true,depth:false,powerPreference:'low-power'})
function fallback(){
 wrap.classList.remove('live')
 canvas.removeAttribute('tabindex')
 document.documentElement.classList.remove('silber')
 const label=document.getElementById('bedienung')
 if(label&&!document.querySelector('.labor'))label.textContent='Das X aus meinem Namen als räumliche Form in Kupfer. Die vier Teile des Zeichens spiegeln das Licht einer virtuellen Studioumgebung.'
}
if(!gl)return fallback()
const vert=`#version 300 es
out vec2 v;
void main(){
  vec2 a=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(a*2.-1.,0.,1.);
  v=a*2.-1.;
}`
const frag=`#version 300 es
precision highp float;
in vec2 v;
out vec4 pixel;
uniform vec3 angle;
uniform float phase,finish;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec3 local(vec3 p) {
  p.yz=rot(angle.y)*p.yz;
  p.xz=rot(angle.x)*p.xz;
  p.xy=rot(angle.z)*p.xy;
  return p;
}
float join(float a,float b,float r){
 float t=max(0.,r-abs(a-b))/r;
 return max(a,b)+.25*r*t*t;
}
float sdf(vec3 pos) {
 vec3 p=abs(pos);
 float a=min(p.x,p.y),b=max(p.x,p.y);
 float edge=max((a+b-1.5)*.707107,b-1.);
 float cut=join((a+.114-b)*.707107,(.557-b-a)*.707107,.033);
 float tab=min(.20-a,b-.85);
 float rim=join(join(edge,tab,.04),cut,.045);
 float r=.083;
 vec2 d=vec2(rim,p.z-.205)+r;
 return length(max(vec2(0),d))+min(0.,max(d.x,d.y))-r;
}
float band(float t,float w){return exp(-t*t/w);}
vec3 surface(vec3 p, vec3 ray){
 vec2 k=vec2(.0015,0.);
 vec3 n=normalize(vec3(sdf(p+k.xyy)-sdf(p-k.xyy),sdf(p+k.yxy)-sdf(p-k.yxy),sdf(p+k.yyx)-sdf(p-k.yyx)));
 n=normalize(n+.095*sin(p.yzx*5.+phase)*cos(p.zxy*3.7)+.15*p);
 vec3 dir=reflect(ray,n);
 dir.xy=rot(-angle.z)*dir.xy; dir.xz=rot(-angle.x)*dir.xz; dir.yz=rot(-angle.y)*dir.yz;
 float f=pow(1.-max(0.,dot(-ray,n)),2.);
 float u=dir.y+.24*sin(dir.x*4.+phase*.55)+.21*dir.z-.24*p.x+.15*p.y;
 float w=dir.x+.27*cos(dir.z*5.+p.x+phase*.6)-.38*p.y;
 vec3 base=vec3(.037,.027,.019);
 vec3 cold=mix(vec3(.45,.55,.65),vec3(.98,.335,.125),finish);
 vec3 mid=mix(vec3(.74,.80,.85),vec3(1.,.63,.39),finish);
 vec3 bright=mix(vec3(.90,.94,1.),vec3(.98,.48,.25),finish);
 vec3 m=base+vec3(.136,.113,.097)*smoothstep(-1.,.65,u);
 m+=band(u+.32,.052)*mid+band(u+.27,.012)*mix(vec3(.69,.73,.82),vec3(.82,.66,.54),finish);
 m+=band(u+.12,.0006)*cold*.68;
 m+=band(u-.21,.028)*cold*.92+band(u-.11,.0036)*bright*.87;
 m+=band(w-.62,.035)*mix(vec3(.68,.72,.8),vec3(.96,.77,.64),finish)+band(w-.44,.001)*bright;
 m+=band(w+.35,.07)*cold*.66+band(w+.53,.001)*vec3(.94);
 m+=band(u-.85,.06)*mix(vec3(.97,.96,1.),vec3(1.,.904,.823),finish)+band(u+.86,.001)*mid;
 m+=f*(.36*mid+.55*bright*band(dir.y,.04));
 m*=.85+.15*smoothstep(-.15,.2,p.z);
 return pow(m/(m+.68)*1.32,vec3(1.48));
}
void main(){
 vec3 eye=local(vec3(0.,0.,5.));
 vec3 ray=local(normalize(vec3(v*1.47,-5.)));
 // Surface stays inside this sphere for every orientation.
 float centre=-dot(eye,ray);
 float cap=centre*centre-25.+1.32;
 if(cap<0.){pixel=vec4(0.);return;}
 float t=centre-sqrt(cap);
 for(int i=0;i<54;i++){
   vec3 p=eye+t*ray;
   float dist=sdf(p);
   if(dist<.0013){pixel=vec4(surface(p,ray),1.);return;}
   t+=dist*.92;
   if(t>6.45)break;
 }
 pixel=vec4(0.);
}`
function shader(type,source){
 const x=gl.createShader(type)
 gl.shaderSource(x,source);gl.compileShader(x)
 if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x))
 return x
}
const program=gl.createProgram()
gl.attachShader(program,shader(gl.VERTEX_SHADER,vert))
gl.attachShader(program,shader(gl.FRAGMENT_SHADER,frag))
gl.linkProgram(program)
if(!gl.getProgramParameter(program,gl.LINK_STATUS))return fallback()
gl.useProgram(program)
const [ang,tint,time]=['angle','finish','phase'].map(k=>gl.getUniformLocation(program,k))
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const toggle=wrap.querySelector('.play'),style=wrap.querySelector('.stil')
canvas.tabIndex=0
let paused=false,hold=reduced.matches,visible=false,warm=true,pointer,prev,drag=0
let yaw=-.43,pitch=.27,x=0,y=0,tx=0,ty=0,elapsed=0,hue=1,raf,last=0
function wake(){
 if(!raf&&visible&&!document.hidden)raf=requestAnimationFrame(frame)
}
function frame(now){
 raf=0
 if(!visible||document.hidden||gl.isContextLost())return
 if(now-last<30){wake();return}
 const dt=Math.min(45,now-last);last=now
 if(!hold&&pointer==null)elapsed+=dt*.00078
 const factor=reduced.matches?1:.17
 x+=(tx-x)*factor;y+=(ty-y)*factor;hue+=(Number(warm)-hue)*factor
 const side=Math.min(innerWidth<700?810:1280,Math.round(canvas.clientWidth*Math.max(1.45,Math.min(devicePixelRatio,1.85))))
 if(side>0&&(side!==canvas.width||side!==canvas.height)){canvas.width=canvas.height=side;gl.viewport(0,0,side,side)}
 gl.uniform3f(ang,yaw+x+.14*Math.sin(.62*elapsed),pitch+y+.07*Math.sin(elapsed),-.30+.075*Math.sin(elapsed*.52))
 gl.uniform1f(time,elapsed*.47);gl.uniform1f(tint,hue)
 gl.drawArrays(gl.TRIANGLES,0,3)
 wrap.classList.add('live')
 if((!hold&&pointer==null)||Math.abs(x-tx)+Math.abs(y-ty)+Math.abs(hue-Number(warm))>.002)wake()
}
new IntersectionObserver(([e])=>{visible=e.isIntersecting;wake()}).observe(canvas)
new ResizeObserver(wake).observe(canvas)
document.addEventListener('visibilitychange',wake)
canvas.addEventListener('webglcontextlost',fallback)
function pause(){
 toggle.textContent=hold?'Bewegen':'Pause'
 toggle.setAttribute('aria-label',hold?'Bewegen, Drehung starten':'Pause, Drehung anhalten')
 wake()
}
pause()
toggle.onclick=()=>{paused=hold=!hold;pause()}
reduced.onchange=()=>{hold=paused||reduced.matches;pause()}
function swap(){
 warm=!warm
 const next=warm?'Silber':'Kupfer'
 style.textContent=next
 style.setAttribute('aria-label',next+' wählen')
 document.documentElement.classList.toggle('silber',!warm)
 wake()
}
style.onclick=swap
canvas.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 pointer=e.pointerId;prev=[e.clientX,e.clientY];drag=0
 canvas.setPointerCapture(pointer)
}
canvas.onpointermove=e=>{
 if(e.pointerId===pointer){
  const dx=e.clientX-prev[0],dy=e.clientY-prev[1]
  yaw-=dx*.009;pitch+=dy*.007;drag+=Math.abs(dx)+Math.abs(dy)
  prev=[e.clientX,e.clientY];wake()
 }else if(e.pointerType==='mouse'&&!hold&&!reduced.matches){
  tx=(.5-e.offsetX/canvas.clientWidth)*.47;ty=(e.offsetY/canvas.clientHeight-.5)*.32;wake()
 }
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
 if(pointer===e.pointerId){pointer=null;wake()}
}
canvas.onclick=e=>{
 if(e.button===0&&(e.detail===0||drag<5))swap()
}
canvas.onpointerleave=()=>{tx=ty=0;wake()}
canvas.onkeydown=e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return
 const keys={ArrowLeft:[.23,0],ArrowRight:[-.23,0],ArrowUp:[0,-.2],ArrowDown:[0,.2]}
 if(e.key in keys){e.preventDefault();yaw+=keys[e.key][0];pitch+=keys[e.key][1];wake()}
 if([' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)swap()}
}
})()
