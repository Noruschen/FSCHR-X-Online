// Alle Shader des Teichs. Koordinaten: css px, x nach rechts, y nach unten. Zwischenbilder speichern die oberste Zeile zuerst.
const KOPF = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D;
`
export const NEIG = 0.56 // Neigung der Kamera in rad (32 Grad)
const CN = Math.cos(NEIG).toFixed(5), SN = Math.sin(NEIG).toFixed(5)

export const VS_BILD = KOPF + `
const vec2 E[3]=vec2[3](vec2(-1.,-1.),vec2(3.,-1.),vec2(-1.,3.));
void main(){gl_Position=vec4(E[gl_VertexID],0.,1.);}`

// 1. Wasserhöhe auf einem groben Gitter: Spur des Zeigers und Kielwasser
export const FS_GITTER = KOPF + `
uniform sampler2D uZ; uniform float uC,uDx; uniform vec4 uS[12]; uniform int uN; out vec4 o;
void main(){
  ivec2 i=ivec2(gl_FragCoord.xy), m=textureSize(uZ,0)-1;
  #define H(a,b) texelFetch(uZ,clamp(i+ivec2(a,b),ivec2(0),m),0).r
  vec2 z=texelFetch(uZ,i,0).rg;
  float l=(4.*(H(1,0)+H(-1,0)+H(0,1)+H(0,-1))+H(1,1)+H(-1,1)+H(1,-1)+H(-1,-1)-20.*z.r)/6.;
  vec2 p=(vec2(i)+.5)*uDx, r2=vec2(m+1)*uDx;
  float rand=min(min(p.x,r2.x-p.x),min(p.y,r2.y-p.y));
  z.g=(z.g+uC*l)*mix(.93,.9935,smoothstep(0.,70.,rand));
  z.r=(z.r+z.g)*.9985;
  for(int k=0;k<uN;k++){vec2 d=(p-uS[k].xy)/uS[k].z; float e=dot(d,d); if(e<9.) z.r+=uS[k].w*(1.-e)*exp(-e);}
  o=vec4(clamp(z,-24.,24.),0.,1.);
}`

export const FS_NEIGUNG = KOPF + `
uniform sampler2D uZ; uniform float uDx; out vec4 o;
void main(){
  ivec2 i=ivec2(gl_FragCoord.xy), m=textureSize(uZ,0)-1;
  #define H(a,b) texelFetch(uZ,clamp(i+ivec2(a,b),ivec2(0),m),0).r
  float a=H(-1,-1),b=H(0,-1),c=H(1,-1),d=H(-1,0),e=H(1,0),f=H(-1,1),g=H(0,1),h=H(1,1);
  o=vec4(vec2(c+2.*e+h-a-2.*d-f, f+2.*g+h-a-2.*b-c)/(8.*uDx),H(0,0),1.);
}`

// 2. Oberfläche: Neigung (x, y) und Höhe. Windwellen plus Gitter, die Ringe kommen additiv dazu.
export const FS_OBERFLAECHE = KOPF + `
uniform sampler2D uN; uniform vec2 uG; uniform float uT,uWind; uniform vec4 uW[10]; uniform vec2 uInv; out vec4 o;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float rausch(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 uv=gl_FragCoord.xy*uInv,p=uv*uG; vec2 g=vec2(0.); float h=0.;
  vec2 q=p+vec2(sin(p.y*.0113+uT*.23)+.6*sin(p.y*.027-uT*.31),cos(p.x*.0097-uT*.19)+.6*cos(p.x*.023+uT*.27))*14.;
  for(int i=0;i<10;i++){float f=dot(q,uW[i].xy)-uW[i].z*uT; g+=uW[i].w*cos(f)*uW[i].xy; h+=uW[i].w*sin(f);}
  float w=uWind*(.55+.75*rausch(p*.0031+vec2(uT*.05,-uT*.03)));
  g*=w; h*=w; vec4 n=texture(uN,uv); o=vec4(g+n.xy,h+n.z,1.);
}`

// 3. Ringe eines Tropfens: Schwerewellen und Kapillarwellen, Profil je Tropfen in einer Zeile von uR
export const VS_RING = KOPF + `
uniform vec2 uG; uniform vec4 uD[24]; uniform float uR; out vec2 vD; flat out float vZ;
void main(){vec2 e=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vec4 d=uD[gl_InstanceID]; vD=e*d.z; vZ=(float(gl_InstanceID)+.5)/24.;
  vec2 p=d.xy+vD*vec2(1.,${CN}); gl_Position=vec4(p/uG*2.-1.,0.,1.);}`
export const FS_RING = KOPF + `
uniform sampler2D uP; uniform float uR; in vec2 vD; flat in float vZ; out vec4 o;
void main(){float r=length(vD); if(r>=uR) discard; vec2 a=texture(uP,vec2(r/uR,vZ)).rg; o=vec4(a.g*vD/max(r,1.),a.r,0.);}`

// 4. Kaustik: ein Netz von Lichtstrahlen, an der Oberfläche gebrochen. Wo sie zusammenlaufen, wird es hell.
export const VS_KAUSTIK = KOPF + `
uniform sampler2D uO; uniform vec2 uG; uniform ivec2 uM; uniform float uTiefe,uRand; out vec2 vA;
void main(){int q=gl_VertexID/6,e=gl_VertexID%6; ivec2 z=ivec2(q%uM.x,q/uM.x); ivec2 k=z+ivec2(e==1||e==2||e==4?1:0,e==2||e==4||e==5?1:0);
  vec2 p=vec2(k)/vec2(uM)*(uG+2.*uRand)-uRand; vec2 g=textureLod(uO,clamp(p/uG,0.,1.),0.).xy; vA=p;
  vec2 b=p+.248*uTiefe*g*vec2(1.,${CN}); gl_Position=vec4(b/uG*2.-1.,0.,1.);}`
export const FS_KAUSTIK = KOPF + `
in vec2 vA; uniform float uPixel; out vec4 o;
void main(){vec2 a=dFdx(vA),b=dFdy(vA); o=vec4(min(abs(a.x*b.y-a.y*b.x)/uPixel,9.),0.,0.,1.);}`

// 5. Die Forelle
export const VS_FISCH = KOPF + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aU; layout(location=3) in vec2 aA;
uniform vec4 uJ[28]; uniform vec4 uJ2[28]; uniform float uL,uHalb; uniform vec2 uMitte; uniform vec4 uBrust; uniform vec2 uWeich; uniform float uZeit;
out vec3 vP; out vec3 vN; out vec3 vL; out vec2 vU; flat out int vArt; out vec2 vS;
void main(){
  float f=clamp(aP.x,0.,1.)*27.; int i=min(int(f),26); float t=f-float(i);
  vec4 a=uJ[i],b=uJ[i+1]; vec2 c=mix(uJ2[i].xy,uJ2[i+1].xy,t);
  float l=uL/27.,t2=t*t,t3=t2*t; vec2 ta=-vec2(cos(a.z),sin(a.z))*l,tb=-vec2(cos(b.z),sin(b.z))*l;
  vec2 m=(2.*t3-3.*t2+1.)*a.xy+(t3-2.*t2+t)*ta+(3.*t2-2.*t3)*b.xy+(t3-t2)*tb;
  float w=mix(a.z,b.z,t),ro=mix(a.w,b.w,t); vec3 F=vec3(cos(w),sin(w),0.),Q=vec3(-F.y,F.x,0.),O=vec3(0.,0.,1.);
  float cr=cos(ro),sr=sin(ro); vec3 Q2=Q*cr+O*sr,O2=O*cr-Q*sr; F=normalize(F+O*c.y);
  vec3 p=aP,n=aN; int art=int(aA.x+.5); float r=aA.y;
  if(art==1){ // Rücken-, Fett- und Afterflosse wehen etwas nach
    float s=sign(p.y); p.z+=r*(uWeich.x*(1.+3.*(aP.x-.4))+.10*sin(uZeit*2.1-aP.x*9.+r*18.)); n=normalize(vec3(0.,-s*uWeich.x,1.));
  } else if(art>=2){ // Brust- und Bauchflossen: Fächer am Körper, anlegen und schlagen
    float se=sign(r),rr=abs(r); bool br=art==2; float spr=br?(se>0.?uBrust.x:uBrust.y):.55+.3*uBrust.x, sch=br?(se>0.?uBrust.z:uBrust.w):.25*uBrust.z;
    vec2 wu=br?vec2(.178,.066):vec2(.44,.05); vec2 d=vec2(aP.x,abs(aP.z))-wu; float an=(1.-spr)*(br?1.15:.7); float ca=cos(an),sa=sin(an);
    d=vec2(ca*d.x+sa*d.y,-sa*d.x*.35+ca*d.y); float fl=sch*(.55+rr*5.)+.10*sin(uZeit*2.6-rr*26.+se);
    p.x=wu.x+d.x; p.z=se*(wu.y+d.y*cos(fl)); p.y=aP.y-max(d.y,0.)*sin(fl)-rr*(br?.22:.35); n=normalize(vec3(0.,1.,se*sin(fl)*.8));
  }
  vec3 W=vec3(m,0.)+Q2*p.z*uL+O2*p.y*uL; W.z+=c.x; if(art>=2) W+=-F*(p.x-aP.x)*uL;
  vN=normalize(-F*n.x+O2*n.y+Q2*n.z); vL=aN; vP=aP; vU=aU; vArt=art;
  vec2 s=vec2(W.x,W.y*${CN}-W.z*${SN}); vS=s; float z=dot(W-vec3(uMitte.x,uMitte.y/${CN},0.),vec3(0.,-${SN},-${CN}))/uL;
  gl_Position=vec4((s-uMitte)/uHalb,clamp(z*.6,-.99,.99),1.);
}`
export const FS_FISCH = KOPF + `
in vec3 vP; in vec3 vN; in vec3 vL; in vec2 vU; flat in int vArt; in vec2 vS;
uniform sampler2D uSeite,uOben,uFl,uK; uniform vec4 uUS,uUO; uniform vec2 uG; uniform vec3 uTrueb; uniform float uDunst,uKraft; out vec4 o;
vec3 lin(vec3 c){return c*(c*(c*.305306011+.682171111)+.012522878);}
vec3 enc(vec3 c){c=max(c,0.);vec3 a=sqrt(c),b=sqrt(a),d=sqrt(b);return clamp(.662002687*a+.684122060*b-.323583601*d-.0225411470*c,0.,1.);}
void main(){
  vec4 t; vec3 n=normalize(vN); float k=textureLod(uK,vS/uG,1.).r, kb=textureLod(uK,vS/uG,4.).r;
  if(vArt==0){
    vec4 s=texture(uSeite,vec2(uUS.x+vP.x*uUS.y,uUS.z+vP.y*uUS.w)); vec4 b=texture(uOben,vec2(uUO.x+vP.x*uUO.y,uUO.z+vP.z*uUO.w));
    float w=smoothstep(.30,.86,normalize(vL).y)*(1.-smoothstep(.80,.87,vP.x)); t=vec4(mix(s.rgb,b.rgb,w),mix(1.,s.a,smoothstep(.835,.86,vP.x)));
  } else { t=texture(uFl,vU); if(vArt>=2) t.a*=.94; n=n.z<0.?-n:n; }
  if(t.a<.02) discard;
  vec3 c=lin(t.rgb); float auf=clamp(n.z,0.,1.), li=clamp(dot(n,normalize(vec3(.42,-.30,.86))),0.,1.);
  float licht=.46+.84*li+.22*auf; if(vArt>0) licht=.66+.50*li;
  licht*=mix(1.,.45+.55*kb,.8)+uKraft*max(k-kb*.95,-.30)*(.2+.8*auf);
  c*=max(licht,.12)*vec3(.98,1.02,1.);
  c+=vec3(.55,.75,.72)*.018*pow(1.-abs(dot(n,vec3(0.,${SN},${CN}))),3.);
  c=mix(c,uTrueb,uDunst);
  o=vec4(enc(c)*t.a,t.a);
}`

// 6. Alles zusammen
export const RASTER = `
const float W=.44;
float thr(float a){float x=2.*a-1.,q=x*x;return .5+.5*x*(.6054+q*(.5598+q*(-.2035+q*.0383)));}
float dots(vec2 px,float ang,float a,vec2 phase,float cellPx){
  float c=cos(ang),s=sin(ang); vec2 q=6.2831853*(vec2(c*px.x+s*px.y,-s*px.x+c*px.y)/cellPx+phase);
  float f=.5-.5*(W*cos(q.x)+(1.-W)*cos(q.y)); vec2 g=vec2(W*sin(q.x),(1.-W)*sin(q.y))*(3.1415927/cellPx);
  float d=clamp(.5+(thr(a)-f)/max(length(g),1e-5),0.,1.)*step(.004,a); d=a>.996?1.:d;
  return mix(d,a,1.-smoothstep(3.,6.,cellPx));}
const vec3 INK[16]=vec3[16](vec3(1.),vec3(0.,.3660,.7847),vec3(.7939,.0034,.2163),vec3(.0423,.0356,.2393),
 vec3(1.,.8526,0.),vec3(0.,.3091,.0639),vec3(.7999,.0171,.0223),vec3(.0400,.0457,.0432),
 vec3(.0241,.0241,.0219),vec3(.0098,.0179,.0221),vec3(.0326,.0145,.0123),vec3(.0221,.0130,.0137),
 vec3(.0207,.0240,.0127),vec3(.0094,.0208,.0125),vec3(.0275,.0183,.0105),vec3(.0198,.0171,.0106));
vec3 cmy(int o,vec3 c){return mix(mix(mix(INK[o],INK[o+1],c.x),mix(INK[o+2],INK[o+3],c.x),c.y),mix(mix(INK[o+4],INK[o+5],c.x),mix(INK[o+6],INK[o+7],c.x),c.y),c.z);}
vec3 overprint(vec4 a){return mix(cmy(0,a.xyz),cmy(8,a.xyz),a.w);}
`
export const FS_WASSER = KOPF + RASTER + `
uniform sampler2D uO,uB,uF,uK,uH,uS; uniform sampler3D uLut;
uniform vec2 uG,uMitte,uPlatte,uPlatteV; uniform float uHalb,uDpr,uHoehe,uT,uFT,uSchrift,uPk,uZelle,uDreh,uRand,uAuf,uHell; uniform vec4 uTaste; uniform vec2 uV[4]; uniform vec3 uTrueb,uGrund;
out vec4 aus;
vec3 lin(vec3 c){return c*(c*(c*.305306011+.682171111)+.012522878);}
vec3 enc(vec3 c){c=clamp(c,0.,1.);vec3 a=sqrt(c),b=sqrt(a),d=sqrt(b);return clamp(.662002687*a+.684122060*b-.323583601*d-.0225411470*c,0.,1.);}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uHoehe-gl_FragCoord.y)/uDpr,uv=p/uG;
  // unterer Rand: das Wasser löst sich in Punkte auf
  float deck=1.; if(uRand>0.){float y=clamp((p.y-uG.y+uRand)/uRand,0.,1.); deck=1.-y*y*(3.-2.*y);
    // Rund um die Taste wachsen die Punkte der Seitenfarbe zusammen, das Wort steht auf dem Grund der Seite
    if(uTaste.z>0.) deck*=smoothstep(2.,46.,length(max(abs(p-uTaste.xy)-uTaste.zw,0.))); if(deck<=.003){aus=vec4(uGrund,1.);return;}
    deck=dots(p*uDpr,.7853982,deck,vec2(0.),uAuf*uDpr); if(deck<=0.){aus=vec4(uGrund,1.);return;}}
  vec4 ob=texture(uO,uv); vec2 g=ob.xy, br=.248*g*vec2(1.,${CN});
  // Grund
  vec2 pb=p+br*420.; vec3 c=lin(texture(uB,pb/uG*uPlatteV+uPlatte).rgb)*uHell; float k=textureLod(uK,pb/uG,1.1).r,kb=textureLod(uK,p/uG,4.5).r;
  float stein=smoothstep(.02,.07,dot(c,vec3(.3,.5,.2)));
  c*=.86+.14*kb+(k-1.)*(.10+.42*stein);
  c+=uTrueb*(.30*(kb-1.)+.05*(k-1.));
  // Schatten der Forelle auf dem Grund
  vec2 su=(pb-uMitte-vec2(-26.,74.))/uHalb*.5+.5; if(all(greaterThan(su,vec2(0.)))&&all(lessThan(su,vec2(1.)))) c*=1.-.50*textureLod(uF,su,5.).a;
  // Schwebeteilchen
  for(int i=0;i<2;i++){float s=i==0?118.:74.; vec2 q=(p+br*(160.+120.*float(i)))+vec2(uT*(5.+3.*float(i)),sin(uT*.21+float(i))*14.); vec2 z=floor(q/s); float h=hash(z+float(i)*7.3),h2=hash(z.yx+3.1);
    vec2 d=q-(z+vec2(.2+.6*h,.2+.6*h2)+.1*vec2(sin(uT*.5+h*40.),cos(uT*.43+h2*40.)))*s; float ra=.7+1.5*h*h2; c+=vec3(.16,.24,.20)*(.2+.8*kb)*smoothstep(ra+1.,ra*.2,length(d))*step(.55,h)*(.12+.38*h2);}
  // Forelle
  vec2 pf=p+br*uFT,fu=(pf-uMitte)/uHalb*.5+.5;
  if(all(greaterThan(fu,vec2(0.)))&&all(lessThan(fu,vec2(1.)))){
    vec4 f=textureLod(uF,fu,0.); vec3 fc=f.a>.003?lin(f.rgb/f.a):vec3(0.);
    if(uPk<=0.) c=mix(c,fc,f.a);
    else {
      float ce=cos(uDreh),se=sin(uDreh),zp=uZelle*uDpr,lod=clamp(log2(uZelle*float(textureSize(uF,0).x)/(uHalb*2.))-1.2,0.,4.); vec4 a=vec4(0.),dk=vec4(0.); float wm=0.; const float WI[4]=float[4](1.8325957,2.8797933,0.,.7853982);
      for(int i=0;i<4;i++){vec2 q=pf-uV[i]-uMitte; vec4 e=textureLod(uF,q/uHalb*.5+.5,lod); vec3 sf=clamp(e.a>.01?e.rgb/e.a:vec3(1.),0.,1.); float gr=dot(sf,vec3(.3,.55,.15)); sf=clamp(pow(clamp(mix(vec3(gr),sf,1.45),0.,1.),vec3(.60))*1.10+.02,0.,1.);
        float dm=smoothstep(.35,.65,e.a); float an=texture(uLut,sf*(16./17.)+.5/17.)[i]*dm; a[i]=an; dk[i]=dots(vec2(ce*q.x+se*q.y,-se*q.x+ce*q.y)*uDpr,WI[i],an,vec2(.13*float(i),.07*float(i)),zp);}
      wm=smoothstep(.42,.58,textureLod(uF,fu,min(lod,1.5)).a); vec3 rc=overprint(dk); float ra=max(wm,max(dk.x,max(dk.y,dk.z))*.96);
      float u=smoothstep(0.,.5,uPk); c=mix(c,mix(fc,rc*.96,u),mix(f.a,ra,u));
    }
  }
  // A little shade over the bank leaves the amber markings visible out in the water.
  float bank=uG.x/uG.y<.97 ? 1.-smoothstep(.09,.28,abs(uv.y-.52)) : smoothstep(.21,.68,uv.x);
  c*=mix(.40,1.,bank);
  // Schrift liegt knapp unter der Oberfläche
  vec2 bs=br*uSchrift; vec4 s1=texture(uS,(p+bs*.93)/uG),s2=texture(uS,(p+bs)/uG),s3=texture(uS,(p+bs*1.07)/uG); vec3 sa=vec3(s1.a,s2.a,s3.a);
  if(sa.r+sa.g+sa.b>.003){vec3 sc=lin(clamp(vec3(s1.r,s2.g,s3.b)/max(sa,.004),0.,1.)); c=mix(c,sc*(.955+.045*min(kb,1.6)),pow(sa,vec3(1.22)));}
  // Spiegelung und Glanz
  vec3 n=normalize(vec3(-g,1.)),V=vec3(0.,${SN},${CN}); float co=clamp(dot(n,V),0.,1.); vec3 R=2.*co*n-V; vec2 dr=R.xy-vec2(0.,-${SN}); float fr=.021+.98*pow(1.-co,5.);
  vec2 hu=vec2(.54,.44)+(uv-vec2(1.02,-.04))*vec2(.62,.50)+dr*vec2(.40,.40);
  vec3 hi=lin(textureLod(uH,hu,1.6).rgb); hi=hi*hi*2.2+hi*.9; float weich=.085+dot(dr,vec2(.75,-.95))*.95; hi=hi*1.25+vec3(.55,.86,.98)*max(weich,0.)*1.15;
  c*=1.-.5*max(0.,-dot(dr,vec2(.5,-.75)))*1.1;
  c+=hi*fr*1.35;
  vec3 so=normalize(vec3(.34,-${SN}-.20,.80)); float sp=max(dot(R,so),0.); c+=vec3(1.,.96,.86)*(1.6*pow(sp,1400.)+.05*pow(sp,90.));
  float vi=length((uv-.5)*vec2(1.,.8)); c*=1.-.35*vi*vi;
  c=enc(c)+(hash(gl_FragCoord.xy*.731+fract(uT)*17.)-.5)/200.;
  aus=vec4(mix(uGrund,c,deck),1.);
}`
