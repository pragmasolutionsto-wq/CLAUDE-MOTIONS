// Le vie urinarie in tre "blocchi" isometrici: rene, uretere, vescica con prostata (WebGL2, tutto generato dal codice). Riusabile per altri urologi.
// Le tre celle sono esagoni che si toccano come in un alveare (= cubi aperti visti in assonometria). Coordinate schermo: A (1.414, 2.449) · B (0, 0) · C (-1.414, -2.449), lato del cubo 2.
//  V = centro x, y e mezza altezza inquadrata · S = calcolo x, y, raggio · G = ingombro della prostata 0-1, riempimento della vescica 0-1, dilatazione sopra il calcolo 0-1
//  O = apertura delle tre celle 0-1 · F = colore di fondo · E = alone sul calcolo 0-1, flusso 0-1, luce
export const CELLE = [[1.4142, 2.4495], [0, 0], [-1.4142, -2.4495]] as const;
export const VIE = `#version 300 es
precision highp float;out vec4 o;uniform vec2 R;uniform float T;uniform vec3 V,S,G,O,F,E;
const vec2 cA=vec2(1.5,2.52),cC=vec2(-1.44,-2.05);int bx;vec2 ce;
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
#define ss smoothstep
float eli(vec3 p,vec3 r){float k=length(p/r);return k*(k-1.)/max(.001,length(p/(r*r)));}
float cap(vec3 p,vec2 a,vec2 b,float r){vec3 A=vec3(a,0.),d=vec3(b-a,0.),q=p-A;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r;}
float fx(float y){return mix(1.,.3,ss(2.1,.5,y))-1.06*ss(.4,-1.7,y)+.035*sin(y*3.4);}
float lume(float y){float d=y-S.y,sopra=ss(-.04,.1,d)*G.z*step(.001,S.z);float l=.042+.045*sopra;l=max(l,(S.z+.012)*exp(-d*d/.02)*step(.001,S.z)*step(abs(S.x-fx(S.y)),.12));return l-.012*exp(-pow((y+.42)/.12,2.));}
vec2 tip(int i){return i==0?vec2(-.02,.6):i==1?vec2(.25,.34):i==2?vec2(.32,-.01):i==3?vec2(.24,-.36):vec2(-.04,-.63);}
float cavA(vec3 p){vec3 l=vec3(p.xy-cA,p.z);float g=G.z;float c=eli(l-vec3(-.27,-.04,0.),vec3(.17+.06*g,.27+.05*g,.19));for(int i=0;i<5;i++){vec2 t=tip(i);c=smin(c,cap(l,vec2(-.25,-.03)+t*.18,t*.93,.036+.022*g),.05);c=smin(c,length(l-vec3(t,0.))-(.07+.035*g),.04);}return smin(c,cap(l,vec2(-.3,-.1),vec2(-.5,-.24),.06+.03*g),.08);}
float pr(){return mix(.25,.47,G.x);}
vec2 cP(){float r=pr();return vec2(cC.x,-2.63-r*.86+G.x*.12);}
float cavC(vec3 p){vec3 l=vec3(p.xy-cC,p.z);float b=eli(l,vec3(.36+.27*G.y,.24+.3*G.y,.24+.2*G.y));b=smax(b,-(eli(vec3(p.xy-cP(),p.z),vec3(pr()*.8,pr()*1.02,pr()*.8))-.04),.08);
  float u=length(vec2(p.x-cC.x+.012*sin(p.y*9.)*G.x,p.z))-mix(.045,.013,G.x*ss(-2.55,-2.75,p.y)*ss(-3.62,-3.35,p.y))*(1.-.35*ss(-3.3,-3.6,p.y));u=max(u,p.y+2.3);return smin(b,u,.05);}
float solido(vec3 p){float s;
  if(bx==0){vec3 l=vec3(p.xy-cA,p.z);s=eli(l,vec3(.61,.97,.4));s=smax(s,-(length(l-vec3(-.8,-.05,0.))-.4),.16);s=smin(s,eli(l-vec3(-.38,-.1,0.),vec3(.22,.24,.2)),.06);}else s=9.;
  if(bx<2||p.y>-2.5){float f=fx(p.y),c=1./sqrt(1.+pow((fx(p.y+.02)-fx(p.y-.02))/.04,2.));float u=length(vec2((p.x-f)*c,p.z)),l=lume(p.y),e=u-(l+.052);e=max(e,p.y-2.36);if(bx==2){e=max(e,-2.12-p.y);e=smin(e,cap(p,vec2(-.775,-2.1),vec2(-.98,-2.3),.085),.05);}s=bx==0?smin(s,e,.07):min(s,e);}
  if(bx==2){vec3 l=vec3(p.xy-cC,p.z);float sp=mix(.13,.075,G.y);float b=eli(l,vec3(.36+.27*G.y+sp,.24+.3*G.y+sp,.24+.2*G.y+sp));s=smin(s,b,.05);float r=pr();s=smin(s,eli(vec3(p.xy-cP(),p.z),vec3(r*1.16,r,r*.86)),.04);s=smin(s,cap(p,vec2(cC.x,-2.3),vec2(cC.x,-3.1),.13),.06);s=smin(s,cap(p,vec2(cC.x,-3.1),vec2(cC.x,-4.2),.085),.05);}
  return s;}
float cavo(vec3 p){float c=bx==0?cavA(p):9.;
  if(bx<2||p.y>-2.5){float f=fx(p.y),k=1./sqrt(1.+pow((fx(p.y+.02)-fx(p.y-.02))/.04,2.));float u=length(vec2((p.x-f)*k,p.z))-lume(p.y);u=max(u,p.y-2.4);if(bx==2){u=max(u,-2.12-p.y);u=smin(u,cap(p,vec2(-.775,-2.1),vec2(-1.02,-2.33),.03),.03);}c=bx==0?smin(c,u,.05):min(c,u);}
  if(bx==2)c=min(c,cavC(p));return c;}
vec3 loc(vec3 p){vec2 k=bx==0?vec2(-.42,.36):bx==1?vec2(-.24,.14):vec2(-.3,.34);return vec3(p.xy,p.z-.42-dot(k,p.xy-ce));}
float sasso(vec3 q){if(S.z<.002)return 9.;vec3 k=q-vec3(S.xy,-.02);if(dot(k,k)>1.)return length(k)-.5;float r=length(k)-S.z;return r+S.z*.32*(vn(k/S.z*2.6+4.)-.5);}
float arteria(vec3 q){return bx==1?cap(q+vec3(0.,0.,.3),vec2(-1.7,.28),vec2(1.7,-1.02),.13):9.;}
float map(vec3 p){vec3 q=loc(p);float s=max(max(solido(q),-cavo(q)),q.z);return min(min(s,sasso(q)),arteria(q))*.86;}
vec3 nor(vec3 p){vec2 e=vec2(.004,0.);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}
float ombra(vec3 p,vec3 l){float r=1.,t=.05;for(int i=0;i<16;i++){float h=map(p+l*t);r=min(r,7.*h/t);t+=clamp(h,.04,.22);if(r<.02||t>2.2)break;}return clamp(r,0.,1.);}
vec3 taglio(vec3 q){vec3 c=vec3(.96,.72,.62);
  if(bx==0){vec3 l=vec3(q.xy-cA,0.);float e=-eli(vec3(l.xy,0.),vec3(.61,.97,.4));c=vec3(.93,.58,.47);float m=0.;for(int i=0;i<5;i++){vec2 t=tip(i),d=normalize(t+vec2(.12,0.)),k=l.xy-t;float u=dot(k,d),v=abs(dot(k,vec2(-d.y,d.x)));float w=.045+.62*u;float a=ss(.025,-.01,v-w)*ss(-.06,-.02,u)*ss(.075,.105,e);if(a>m){m=a;c=mix(vec3(.93,.58,.47),vec3(.79,.33,.27)*(1.+.13*sin(v*150./(1.+u*4.))),a);}}c=mix(c,vec3(.98,.86,.74),(1.-m)*ss(.2,.05,length((l.xy-vec2(-.24,-.03))/vec2(1.,1.5))-.16)*.8);c*=1.+.09*(vn(q*24.)-.5);c=mix(c,vec3(.98,.8,.7),ss(.03,.012,e));}
  if(bx==2){vec2 k=q.xy-cP();float r=pr(),d=length(k/vec2(1.16,1.));if(d<r*1.02&&q.y<-2.45){float z=ss(.05,-.03,length((k-vec2(0.,r*.12))/vec2(.9,1.))-r*mix(.45,.72,G.x));float nn=0.;for(int i=0;i<7;i++){float a=float(i)*2.4;vec2 m=(k-vec2(0.,r*.12))/r-vec2(cos(a),sin(a))*(.2+.075*float(i));float e=length(m)-(.15+.05*sin(a*3.));nn=max(nn,ss(.03,-.03,e)*(.55+.45*ss(-.16,-.01,e)));}c=mix(vec3(.93,.62,.5),mix(vec3(.95,.55,.3),vec3(.88,.4,.16),nn),z);c=mix(c,vec3(1.,.86,.76),ss(.03,.0,r-d));}else c=vec3(.95,.66,.56)*(1.+.12*sin(vn(q*9.)*14.)*.5);}
  return c;}
vec3 cella(vec2 h){vec3 a=vec3(.7071,-.4082,.57735),b=vec3(0.,.8165,.57735),c=vec3(-.7071,-.4082,.57735);
  float da=(-1.-dot(a.xy,h))*1.73205,db=(-1.-dot(b.xy,h))*1.73205,dc=(-1.-dot(c.xy,h))*1.73205,dw=max(da,max(db,dc));vec3 wc=dw==db?vec3(.27,.53,.86):dw==dc?vec3(.145,.365,.7):vec3(.085,.245,.52);vec3 wn=dw==db?b:dw==dc?c:a;
  vec3 L=normalize(vec3(-.42,.62,.7));vec3 p=vec3(h+ce,1.25);float t=0.,mx=1.25-dw;bool hit=false;for(int i=0;i<64;i++){float d=map(p-vec3(0.,0.,t));if(d<.0022){hit=true;break;}t+=d;if(t>mx)break;}
  vec3 col;if(!hit||t>mx){vec3 w=vec3(h+ce,dw);float s=ombra(w+wn*.02,L),oc=clamp(map(w+wn*.16)/.13,0.,1.);col=wc*mix(.62,1.,s)*mix(.78,1.,oc);col*=1.+.1*(dot(h,vec2(-.2,.35)));}
  else{p.z-=t;vec3 q=loc(p),n=nor(p);float ds=sasso(q),dr=arteria(q),dv=cavo(q);vec3 b0;float sp=.25,bag=0.;
    if(ds<.006){float g=vn(q*40.);b0=mix(vec3(.23,.15,.1),vec3(.52,.36,.2),g);sp=.5;}
    else if(dr<.006){b0=vec3(.74,.13,.15);sp=.5;}
    else if(q.z>-.006){b0=taglio(q);sp=.06;}
    else if(dv<.012){b0=mix(vec3(1.,.86,.79),vec3(.86,.47,.42),ss(0.,-.2,q.z));bag=1.;}
    else{b0=bx==0&&length((q.xy-cA)/vec2(.7,1.))<1.1&&q.x>cA.x-.42?vec3(.74,.31,.25):vec3(.96,.7,.6);sp=.4;}
    float df=clamp(dot(n,L),0.,1.),s=ombra(p+n*.02,L);float ao=clamp(map(p+n*.1)/.085,0.,1.);col=b0*(.5+.18*n.z+.52*df*mix(.35,1.,s))*mix(.72,1.,ao);col+=sp*pow(clamp(dot(n,normalize(L+vec3(0.,0.,1.))),0.,1.),38.)*s*.6;
    // urina: nella vescica fino al livello, nell'uretra se scorre, sopra il calcolo se l'uretere è chiuso
    if(bag>.5){float lv=cC.y-.5+(.1+.98*G.y)*.86+.012*sin(q.x*9.+T*1.6);float liq=0.;if(bx==2){liq=ss(.008,-.008,q.y-lv)*step(q.y,-1.2)*step(length((q.xy-cC)/vec2(1.1,1.)),.8);if(q.y<-2.5)liq=E.y>.01?.55+.45*sin(q.y*34.+T*mix(15.,4.,G.x)):.7;}if(bx<2)liq=G.z*.8*(bx==0&&S.y<2.36?ss(S.y-.05,S.y+.05,q.y+(q.x>cA.x-.35?9.:0.)):ss(S.y-.05,S.y+.05,q.y))*step(.001,S.z);vec3 ur=vec3(.98,.76,.2);col=mix(col,mix(ur*.62,ur,clamp(1.+q.z*1.8,0.,1.)),liq*.86);if(bx==2&&q.y>-2.5)col+=.35*ss(.02,.0,abs(q.y-lv))*liq;}}
  if(S.z>.002&&E.x>.01){float d=length(h+ce-S.xy)-S.z,pu=fract(T*.55);col=mix(col,vec3(1.,.52,.13),E.x*(.9*ss(.018,.0,abs(d-.05-pu*.22))*(1.-pu)+.28*exp(-max(d,0.)*13.)*step(0.,d)));}
  return col;}
void main(){float z=2.*V.z/R.y;vec2 s=V.xy+(gl_FragCoord.xy-.5*R)*z;vec3 col=F;
  for(int i=0;i<3;i++){vec2 c=i==0?vec2(1.4142,2.4495):i==1?vec2(0.):vec2(-1.4142,-2.4495);float a=i==0?O.x:i==1?O.y:O.z;if(a<.005)continue;vec2 h=s-c,k=abs(h);float d=max(k.x-1.4142,(k.x*.57735+k.y-1.63299)*.866);d+=.028+(1.-a)*1.45;if(d>z)continue;bx=i;ce=c;vec3 g=cella(h);g=mix(g,pow(max(g,0.),vec3(.94)),.5);col=mix(col,g,ss(z*.6,-z*.6,d));}
  o=vec4(pow(clamp(col,0.,1.),vec3(1.)),1.);}`;

/** Il viaggio del calcolo: t da 0 (calice del rene) a 1 (fuori). Restituisce x, y nello stesso sistema del disegno. */
const fx = (y: number) => { const s = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }; return 1 + (0.3 - 1) * s(2.1, 0.5, y) - 1.06 * s(0.4, -1.7, y) + 0.035 * Math.sin(y * 3.4); };
const PT: [number, number][] = [[1.74, 2.16], [1.55, 2.32], [1.25, 2.46], [1.04, 2.32], ...Array.from({ length: 22 }, (_, i) => { const y = 2.12 - i * 0.2; return [fx(y), y] as [number, number]; }), [-0.86, -2.2], [-1.02, -2.33], [-1.3, -2.48], [-1.44, -2.6], [-1.44, -3], [-1.44, -3.5], [-1.44, -4.3]];
const LU = PT.reduce<number[]>((a, p, i) => { a.push(i ? a[i - 1] + Math.hypot(p[0] - PT[i - 1][0], p[1] - PT[i - 1][1]) : 0); return a; }, []);
export function viaggio(t: number): [number, number] { const l = Math.min(1, Math.max(0, t)) * LU[LU.length - 1]; let i = 0; while (i < LU.length - 2 && LU[i + 1] < l) i++; const k = (l - LU[i]) / (LU[i + 1] - LU[i]); return [PT[i][0] + (PT[i + 1][0] - PT[i][0]) * k, PT[i][1] + (PT[i + 1][1] - PT[i][1]) * k]; }
