// Shader der beschlagenen Scheibe. Gerechnet wird durchgehend in linearem Licht.
const KOPF = `#version 300 es
precision highp float;
precision highp int;
`;
const ZUFALL = `
float h11(float n){ return fract(sin(n)*43758.5453123); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float rausch(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float wolke(vec2 p){ return rausch(p)*.5+rausch(p*2.03+7.1)*.27+rausch(p*4.1+3.7)*.15+rausch(p*8.3+1.3)*.08; }
`;

export const VS_VOLL = `#version 300 es
out vec2 vUv;
void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); vUv=p; gl_Position=vec4(p*2.-1.,0,1); }`;

// Lage der lebenden Bildteile im Foto (x, y, Breite, Höhe als Anteil)
export const LAGE = { film: [.620994, .288462, .3125, .46875], licht: [.304487, .045072, .124199, .249399], fuchs: [.166266, .631010, .120192, .123197] };
const v4 = a => `vec4(${a.map(n => n.toFixed(6)).join(',')})`;

const SZENE = `
uniform sampler2D uBild, uLicht, uFuchs, uFilmA, uFilmB;
uniform float uLichtAn, uFuchsDa, uFilmAn, uFilmMix, uFlacker;
vec3 lin(vec3 c){ return c*(c*(c*.305306011+.682171111)+.012522878); }
float feder(vec2 q, float w){ vec2 a=smoothstep(vec2(0),vec2(w),q)*smoothstep(vec2(0),vec2(w),1.-q); return a.x*a.y; }
vec3 leben(vec3 c, vec2 p){
  vec4 r=${v4(LAGE.film)}; vec2 q=(p-r.xy)/r.zw;
  if(uFilmAn>0. && q.x>.1 && q.x<.98 && q.y>.0 && q.y<1.){
    float o=.129-(q.x-.137)*.1153, u=.823+(q.x-.142)*.1889;
    float m=smoothstep(.118,.142,q.x)*smoothstep(.966,.948,q.x)*smoothstep(o-.02,o+.004,q.y)*smoothstep(u+.022,u-.002,q.y);
    if(m>0.) c=mix(c,lin(mix(textureLod(uFilmA,q,0.).rgb,textureLod(uFilmB,q,0.).rgb,uFilmMix)),m*uFilmAn);
  }
  r=${v4(LAGE.licht)}; q=(p-r.xy)/r.zw;
  if(uLichtAn>0. && q.x>0. && q.x<1. && q.y>0. && q.y<1.) c=mix(c,textureLod(uLicht,q,0.).rgb,feder(q,.07)*uLichtAn);
  r=${v4(LAGE.fuchs)}; q=(p-r.xy)/r.zw;
  if(uFuchsDa>0. && q.x>0. && q.x<1. && q.y>0. && q.y<1.) c=mix(c,textureLod(uFuchs,q,0.).rgb,feder(q,.12)*uFuchsDa);
  // Türlampe: Glühlampe an altem Kabel
  vec2 l=(p-vec2(.4315,.435))*vec2(1.5,1.); c*=1.+uFlacker*exp(-dot(l,l)*90.);
  return c;
}
`;

// Die ganze Szene klein, als Quelle für Unschärfe und für die Tropfen
export const FS_KLEIN = KOPF + SZENE + `
in vec2 vUv; out vec4 o;
void main(){ vec2 p=vec2(vUv.x,1.-vUv.y); vec3 c=leben(texture(uBild,p).rgb,p);
  // Glühlampen sind im Foto abgeschnitten: für die Streuung bekommen sie ihre Kraft zurück
  float m=max(c.r,max(c.g,c.b)); c*=1.+1.2*smoothstep(.22,.95,m)*(.35+.65*smoothstep(-.02,.12,c.r-c.b))+1.5*smoothstep(.015,.20,c.r-c.b); o=vec4(c*.5,1); }`;

export const FS_AB = KOPF + `
uniform sampler2D uT; uniform vec2 uPx; in vec2 vUv; out vec4 o;
void main(){ vec3 c=texture(uT,vUv).rgb*4.;
  c+=texture(uT,vUv-uPx).rgb+texture(uT,vUv+uPx).rgb+texture(uT,vUv+vec2(uPx.x,-uPx.y)).rgb+texture(uT,vUv+vec2(-uPx.x,uPx.y)).rgb;
  o=vec4(c/8.,1); }`;
export const FS_AUF = KOPF + `
uniform sampler2D uT; uniform vec2 uPx; in vec2 vUv; out vec4 o;
void main(){ vec3 c=texture(uT,vUv+vec2(-uPx.x*2.,0)).rgb+texture(uT,vUv+vec2(uPx.x*2.,0)).rgb+texture(uT,vUv+vec2(0,uPx.y*2.)).rgb+texture(uT,vUv+vec2(0,-uPx.y*2.)).rgb;
  c+=(texture(uT,vUv+vec2(-uPx.x,uPx.y)).rgb+texture(uT,vUv+uPx).rgb+texture(uT,vUv+vec2(uPx.x,-uPx.y)).rgb+texture(uT,vUv-uPx).rgb)*2.;
  o=vec4(c/12.,1); }`;

// Kachel mit feinen Perlen: R Geburtsschwelle, GB Neigung, A feines Korn
export const FS_PERLEN = KOPF + ZUFALL + `
in vec2 vUv; out vec4 o;
void main(){
  vec2 px=vUv*1024.; float best=0., geb=1.; vec2 n=vec2(0);
  for(int s=0;s<4;s++){
    float z=s==0?4.:s==1?8.:s==2?16.:32.; float N=1024./z; vec2 g=px/z, i=floor(g);
    for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
      vec2 c=i+vec2(x,y), w=mod(c,N); vec2 r=h22(w+float(s)*71.3); float t=h21(w*1.7+float(s)*13.1+5.);
      float dichte=s==0?.95:s==1?.8:s==2?.42:.16; if(h21(w+91.7*float(s)+2.3)>dichte) continue;
      float rad=(s==0?.30:s==1?.26:s==2?.21:.17)+t*(s==0?.34:s==1?.30:s==2?.24:.16);
      vec2 d=(g-(c+.2+r*.6))/rad; d.x*=1.+(r.y-.5)*.24; float h=1.-dot(d,d);
      if(h>0. && h*(.6+.4*float(s))>best){ best=h*(.6+.4*float(s)); n=d; geb=clamp((s==0?.05:s==1?.12:s==2?.2:.3)+t*(s==0?.55:s==1?.6:s==2?.66:.68),0.,.97); }
    }
  }
  o=vec4(geb,n*.5+.5,h21(px+17.));
}`;

// Wischspuren: Kapseln, die Beschlag wegnehmen und am Rand Wasser lassen
export const VS_SPUR = `#version 300 es
in vec4 aStrecke; in vec4 aArt; uniform vec2 uFeld;
out vec2 vP; flat out vec4 vS, vA;
void main(){ vec2 e=vec2(gl_VertexID&1,(gl_VertexID>>1)&1); float r=aArt.x*1.25+2.;
  vec2 lo=min(aStrecke.xy,aStrecke.zw)-r, hi=max(aStrecke.xy,aStrecke.zw)+r; vec2 p=mix(lo,hi,e);
  vP=p; vS=aStrecke; vA=aArt; gl_Position=vec4(p.x/uFeld.x*2.-1.,1.-p.y/uFeld.y*2.,0,1); }`;
export const FS_SPUR = KOPF + ZUFALL + `
in vec2 vP; flat in vec4 vS, vA; out vec4 o; // vA: Halbmesser, Stärke, Wasser, Nummer des Zugs
void main(){
  vec2 a=vP-vS.xy, b=vS.zw-vS.xy; float l2=max(dot(b,b),1e-4), tt=dot(a,b)/l2, t=clamp(tt,0.,1.); vec2 q=a-b*t; float d=length(q)/vA.x;
  d+=(rausch(vP*.13)*.6+rausch(vP*.41+9.)*.4-.5)*.24;
  float weg=(1.-smoothstep(.68,1.,d))*vA.y;
  // Wasser sammelt sich seitlich, unten mehr als oben; am Anfang eines Teilstücks nie
  float vorn=step(0.,tt), unten=.35+.85*smoothstep(-.5,.9,q.y/vA.x);
  float rand=smoothstep(.62,.86,d)*(1.-smoothstep(.92,1.12,d))*unten;
  vec2 r=b/sqrt(l2); float quer=dot(a,vec2(-r.y,r.x));
  float zug=smoothstep(.60,.82,rausch(vec2(quer*.36+vA.w*31.,dot(vP,r)*.010+vA.w*7.)));
  float g=max(rand,zug*.26*(1.-smoothstep(.5,.8,d)))*vA.z*vorn;
  o=vec4(0.,g,0.,max(weg,g*.5));
}`;
// Beschlag wächst nach: jedes Texel im Schnitt eine Stufe, unregelmässig verteilt
export const FS_WACHS = KOPF + ZUFALL + `
uniform float uSaat, uMenge; in vec2 vUv; out vec4 o;
void main(){ vec2 p=floor(gl_FragCoord.xy); float r=h21(p+uSaat*37.1); float w=.55+.9*wolke(p*.018+3.);
  float s=uMenge*w; float stufen=floor(s)+step(r,fract(s)); o=vec4(stufen/255.,stufen/255.,0,0); }`;
// Ausgangszustand
export const FS_ANFANG = KOPF + ZUFALL + `
uniform vec2 uFeld; in vec2 vUv; out vec4 o;
void main(){ vec2 p=vec2(vUv.x,1.-vUv.y)*uFeld; float w=wolke(p*.0052+11.); float f=.86+.14*smoothstep(.25,.7,w); f-=.1*smoothstep(.62,.9,rausch(vec2(p.x*.02+p.y*.004,p.y*.0016)+4.)); o=vec4(f,0,0,1); }`;

// Tropfen als gewölbte Linsen: RG Neigung, B Zufall, A Wölbung (vormultipliziert)
export const VS_TROPFEN = `#version 300 es
in vec4 aOrt; in vec4 aForm; uniform vec2 uFeld; out vec2 vQ; flat out vec4 vF;
void main(){ vec2 e=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.; vQ=e*1.28; vF=aForm;
  vec2 p=aOrt.xy+vQ*vec2(aOrt.z,aOrt.w); gl_Position=vec4(p.x/uFeld.x*2.-1.,1.-p.y/uFeld.y*2.,0,1); }`;
export const FS_TROPFEN = KOPF + `
in vec2 vQ; flat in vec4 vF; out vec4 o; // vF: Zufall, Laufform 0..1, Stärke, frei
void main(){
  vec2 q=vQ; float w=atan(q.y,q.x);
  float r=1.+.07*sin(w*2.+vF.x*6.28)+.055*sin(w*3.+vF.x*17.)+.03*sin(w*5.+vF.x*41.);
  float eng=mix(1.,mix(1.,.46,smoothstep(.35,-1.05,q.y)),vF.y); q.x/=eng;
  float d2=dot(q,q)/(r*r); if(d2>1.) discard;
  float a=(1.-d2)*vF.z; vec2 n=q/r; n*=.62+.38*d2;
  o=vec4(n*.5+.5,vF.x,1.)*min(1.,a*1.6); o.a=min(1.,a*1.6);
}`;
export const FS_FARBE = KOPF + `uniform vec4 uF; out vec4 o; void main(){ o=uF; }`;

// Alles zusammen
export const FS_ENDE = KOPF + SZENE + ZUFALL + `
uniform sampler2D uKlein, uWeich, uWeit, uNebel, uFest, uLauf, uPerlen;
uniform vec2 uFeld; uniform vec4 uAbb; uniform vec2 uBlick; uniform float uZeit, uDpr, uSchnee, uUnten; uniform vec4 uText[5]; uniform float uGrenze[5];
in vec2 vUv; out vec4 o;
vec3 srgb(vec3 c){ c=max(c,0.); return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); }
float flocken(vec2 p, float z, float r, float v, float s){
  p.x+=sin(uZeit*.31*s+p.y*.006)*z*.28+uZeit*v*.17; p.y-=uZeit*v; p/=z; vec2 i=floor(p); vec2 h=h22(i+s*17.3);
  if(h.x>.62) return 0.;
  vec2 c=.22+.56*h22(i+s*5.1); c.x+=.12*sin(uZeit*(.6+h.y)+h.x*6.28); float g=r*(.55+.75*h.y)/z; return (1.-smoothstep(g*.35,g,length(fract(p)-c)))*(.55+.45*h.y);
}
// Beschlag weich auslesen (B-Spline aus vier Abtastungen), sonst treppt der Rand
vec4 weichLesen(sampler2D t, vec2 uv){ vec2 g=vec2(textureSize(t,0)), q=uv*g-.5, f=fract(q); q-=f; vec2 f2=f*f, f3=f2*f, w0=(1.-f)*(1.-f)*(1.-f)/6., w1=(4.-6.*f2+3.*f3)/6., w3=f3/6., w2=1.-w0-w1-w3, a=w0+w1, b=w2+w3, h0=(q-.5+w1/a)/g, h1=(q+1.5+w3/b)/g;
  return mix(mix(texture(t,h1),texture(t,vec2(h0.x,h1.y)),a.x),mix(texture(t,vec2(h1.x,h0.y)),texture(t,h0),a.x),a.y); }
void main(){
  vec2 uv=vec2(vUv.x,1.-vUv.y), px=uv*uFeld;
  vec2 p=uv*uAbb.xy+uAbb.zw;
  vec4 nz=weichLesen(uNebel,vUv);
  vec4 pf=texture(uPerlen,px*uDpr/1024.*(uDpr>1.4?1.:1.35));
  vec4 pg=texture(uPerlen,px/1024.*1.18+.37);
  float f=clamp(nz.r*1.42-.34,0.,1.);
  // Beschlag: erst Perlen, dann geschlossene Fläche
  float fein=smoothstep(pf.r-.10,pf.r+.07,f*1.12);
  float zu=mix(fein*.82,1.,smoothstep(.55,1.,f)); zu*=smoothstep(0.,.05,f);
  // Restwasser in gewischten Bahnen
  float nass=nz.g; float gp=smoothstep(pg.r-.05,pg.r+.05,nass)*step(.004,nass)*(1.-smoothstep(.5,.9,f));
  vec3 weich=texture(uWeich,vec2(p.x,1.-p.y)).rgb*2., weit=texture(uWeit,vec2(p.x,1.-p.y)).rgb*2.;
  vec3 farbe;
  if(zu<.995){
    vec3 klar=leben(texture(uBild,p).rgb,p);
    if(uSchnee>0.){ vec2 sp=px+uBlick*14.; float s=flocken(sp+uBlick*6.,30.,1.15,24.,1.)*.75; s=max(s,flocken(sp+uBlick*14.,54.,1.9,42.,2.)*.85); s=max(s,flocken(sp+uBlick*30.,112.,3.6,78.,3.)*.6);
      klar=mix(klar,weit*1.7+vec3(.07,.095,.15),s*uSchnee); }
    if(gp>.01){ vec2 e=pg.gb*2.-1., g=clamp(p-e*vec2(.07,.12),vec2(.004),vec2(.996)); vec3 c=texture(uKlein,vec2(g.x,1.-g.y)).rgb*2.; c*=mix(1.08,.52,smoothstep(.4,1.,dot(e,e)));
      c+=pow(max(0.,dot(normalize(vec3(e,.6)),normalize(vec3(-.45,-.62,.64)))),22.)*vec3(.16,.18,.21); klar=mix(klar,c,gp*.86); }
    farbe=klar;
  }
  // Farbe des Beschlags: gestreutes Licht, leicht entsättigt, mit Korn
  vec3 neb=weich*.42+weit*.62; float hell=dot(neb,vec3(.2126,.7152,.0722)); neb=max(mix(vec3(hell),neb,1.06),0.);
  neb=neb*.93+vec3(.0065,.0112,.0215);
  vec2 kn=pf.gb*2.-1.; float korn=1.+(pf.a-.5)*.13+(-kn.y*.5-kn.x*.25)*.12*(1.-pf.r); neb*=korn*(.94+.09*wolke(px*.012+2.));
  farbe=zu<.995?mix(farbe,neb*(1.+.22*(1.-smoothstep(.5,1.,f))*(.5-dot(kn,kn))),zu):neb;
  // Tropfen
  vec4 a=texture(uFest,vUv), b=texture(uLauf,vUv); vec4 t=b.a>.12?b:a;
  if(t.a>.12){ vec3 e=t.rgb/t.a; vec2 n=e.rg*2.-1.; float k=dot(n,n), da=smoothstep(.16,.42,t.a);
    vec2 z=p-n*vec2(.20,.30); z=clamp(z,vec2(.004),vec2(.996)); vec3 c=texture(uKlein,vec2(z.x,1.-z.y)).rgb*2.1+vec3(.002,.0035,.007);
    c*=mix(1.12,.30,smoothstep(.42,1.02,k));
    float gl=pow(max(0.,dot(normalize(vec3(n,.62)),normalize(vec3(-.42,-.66,.62)))),40.); c+=gl*vec3(.42,.47,.55)*.55;
    float gl2=pow(max(0.,dot(normalize(vec3(n,.7)),normalize(vec3(.38,.72,.6)))),14.); c+=gl2*weit*.7;
    farbe=mix(farbe,c,da); }
  // Rand der Scheibe und ruhiger Grund für die Schrift unten
  vec2 r=uv-.5; farbe*=1.-.34*smoothstep(.30,.86,length(r*vec2(1.,.92))); farbe*=1.-uUnten*smoothstep(.70,.97,uv.y);
  // Hinter Schrift werden nur die Lichter begrenzt, damit Weiss immer lesbar bleibt
  for(int i=0;i<5;i++){ vec4 q=uText[i]; vec2 d=max(max(q.xy-px,px-q.zw),0.); float m=1.-smoothstep(3.,64.,length(d)), L=dot(farbe,vec3(.2126,.7152,.0722)), g=uGrenze[i]*.5; if(L>g) farbe*=mix(1.,(g+(1.-exp((g-L)/g))*g)/L,m); }
  vec3 s=srgb(farbe); s+=(h21(gl_FragCoord.xy+fract(uZeit)*61.)-.5)/255.*1.5; o=vec4(s,1);
}`;
