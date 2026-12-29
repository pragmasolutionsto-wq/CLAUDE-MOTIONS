// Ecografo muscolo-scheletrico in tempo reale (WebGL2, tutto generato dal codice, nessun modello e nessun credito). Riusabile per fisiatri, ortopedici, medici dello sport.
//  scena 0 = anca lungo il collo del femore · 1 = anca di traverso, con i vasi · 2 = ginocchio sopra la rotula · 3 = spalla, tendine sovraspinato
//  Misure in centimetri: x 0..6 da sinistra a destra, y 0 = pelle, verso il basso. L'immagine mostra `alt` centimetri di altezza a partire da (x0, y0).
//  ago 1 e 2: punto d'ingresso (e) e punta (p); `liq` = farmaco in articolazione, `ver` = versamento, `calc` = calcificazione (1 intera, 0 sciolta), `lav` = lavaggio in corso, `bor` = farmaco nella borsa, `dop` = colore dei vasi
//  `ana` = fino a quale x (cm) si vede l'anatomia invece dell'ecografia.
import { Ottica } from './ottica';
export type StatoE = { sc: number; sc2: number; mix: number; x0: number; y0: number; alt: number; liq: number; ver: number; calc: number; lav: number; bor: number; dop: number; ana: number; n1: number; e1x: number; e1y: number; p1x: number; p1y: number; n2: number; e2x: number; e2y: number; p2x: number; p2y: number; spinta: number; luce: number; trema: number };
export const ECO0: StatoE = { sc: 0, sc2: 0, mix: 0, x0: 0, y0: -0.12, alt: 5.4, liq: 0, ver: 0, calc: 1, lav: 0, bor: 0, dop: 0, ana: -9, n1: 0, e1x: 6.4, e1y: 0.4, p1x: 6.4, p1y: 0.4, n2: 0, e2x: 6.4, e2y: 0.4, p2x: 6.4, p2y: 0.4, spinta: 0, luce: 1, trema: 1 };

// ---- geometria anche in JS, per sapere dove arriva la punta dell'ago
const ss = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const osso = (sc: number, x: number) => {
  if (sc === 0) { if (x < 0.86) return 3.32 + 0.12 * (0.86 - x); if (x < 4.1) return 5.75 - Math.sqrt(Math.max(0, 4.62 - (x - 2.5) ** 2)); return 4.31 + 0.52 * ss(4.0, 5.3, x) + 0.03 * (x - 4.1); }
  if (sc === 1) { const k = ss(1.75, 2.5, x); return (1 - k) * (4.62 - 0.06 * x + 0.05 * Math.sin(x * 3)) + k * (6 - Math.sqrt(Math.max(0.2, 5.3 - (x - 4.1) ** 2))); }
  if (sc === 2) return 2.72 + 0.085 * (x - 3) ** 2;
  if (x < 3.6) return 5.3 - Math.sqrt(Math.max(0, 9 - (x - 2.3) ** 2)); return 2.6 + 0.36 * (x - 3.6) + 0.5 * ss(4.8, 5.8, x);
};
/** in che cosa si trova il punto (x, y): serve per l'esercizio dell'ago */
export const dove = (s: StatoE, x: number, y: number): 'pelle' | 'muscolo' | 'arteria' | 'vena' | 'nervo' | 'osso' | 'bersaglio' | 'tendine' => {
  const b = osso(s.sc, x); if (y > b - 0.03) return 'osso'; if (y < 0.25) return 'pelle';
  if (s.sc === 0) return x > 3.3 && x < 5.3 && y > b - 0.42 - 0.3 * s.liq ? 'bersaglio' : 'muscolo';
  if (s.sc === 1) { if (Math.hypot(x - 2.15, y - 2.15) < 0.42) return 'arteria'; if (Math.hypot((x - 1.12) / 0.55, (y - 2.32) / 0.44) < 1) return 'vena'; if (Math.hypot((x - 3.02) / 0.42, (y - 1.98) / 0.24) < 1) return 'nervo'; return y > b - 0.4 ? 'bersaglio' : 'muscolo'; }
  if (s.sc === 2) { if (Math.hypot((x - 3) / (0.8 + 1.15 * s.ver), (y - 1.98) / (0.07 + 0.36 * s.ver)) < 1) return 'bersaglio'; if (Math.hypot((x - 3) / 1.45, (y - 1.13) / 0.36) < 1) return 'tendine'; return 'muscolo'; }
  const t = 5.3 - Math.sqrt(Math.max(0, 13.1 - (x - 2.3) ** 2)); if (y > t + 0.03) return 'tendine'; return y > t - 0.17 - 0.3 * s.bor ? 'bersaglio' : 'muscolo';
};

const FS = `#version 300 es
precision highp float;out vec4 o;uniform vec2 R,W0,E1,P1,E2,P2;uniform float T,alt,liq,ver,calc,lav,bor,dop,ana,n1,n2,spi,luce,tre,mixx;uniform vec2 SC;
#define ss smoothstep
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*1.7+p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.55+vn(p*2.03+7.1)*.29+vn(p*4.1+3.7)*.16;}
vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x+s*p.y,-s*p.x+c*p.y);}
float seg(vec2 p,vec2 a,vec2 b,out float t){vec2 d=b-a;t=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*t);}
float sq(float x){return x*x;}
float osso(int s,float x){
  if(s==0){if(x<.86)return 3.32+.12*(.86-x);if(x<4.1)return 5.75-sqrt(max(0.,4.62-sq(x-2.5)));return 4.31+.52*ss(4.,5.3,x)+.03*(x-4.1);}
  if(s==1)return mix(4.62-.06*x+.05*sin(x*3.),6.-sqrt(max(.2,5.3-sq(x-4.1))),ss(1.75,2.5,x));
  if(s==2)return 2.72+.085*sq(x-3.);
  return x<3.6?5.3-sqrt(max(0.,9.-sq(x-2.3))):2.6+.36*(x-3.6)+.5*ss(4.8,5.8,x);}
// fibre: e = quanto riflettono, linee lungo l'angolo a
float fibre(vec2 p,float a,float f,float l){vec2 q=rot(p,a);q.y+=.05*sin(q.x*1.7+q.y*2.);float n=vn(vec2(q.x*l,q.y*f))*.6+vn(vec2(q.x*l*1.7+4.,q.y*f*2.1))*.4;return ss(.56,.80,n);}
const vec3 PEL=vec3(.93,.75,.65),GRA=vec3(.96,.83,.55),MUS=vec3(.69,.33,.29),TEN=vec3(.93,.89,.80),OSS=vec3(.95,.90,.79),CAP=vec3(.55,.74,.80),LIQ=vec3(.42,.80,.82),ART=vec3(.82,.16,.14),VEN=vec3(.22,.38,.70),NER=vec3(.95,.80,.30);
struct M{float e;vec3 c;float vaso;};
void met(inout M m,float k,float e,vec3 c){m.e=mix(m.e,e,k);m.c=mix(m.c,c,k);}
float giro(vec2 p){vec2 q=p*11.;q+=vec2(fb(p*3.+T*.5),fb(p*3.+9.-T*.42))*4.;return fb(q)*.8+.2*vn(p*46.+T);}
M tess(int s,vec2 p){
  M m;m.vaso=0.;float w=.05*(fb(vec2(p.x*1.1,3.))-.5)*2.;float y=p.y+w;
  float f1=s==2?.62:s==3?.55:.98,f2=s==3?1.42:2.12;
  // muscolo di fondo
  float a=s==0?.10:s==1?.0:s==2?.0:.12;float fi=fibre(p,a,s==1||s==2?19.:13.,s==1||s==2?7.5:.85);if(s==1||s==2)fi*=.8;
  m.e=.10+.55*fi;m.c=mix(MUS,MUS*1.16+.05,fi);
  if(y>f2&&s<2){float g=fibre(p+3.,s==0?-.09+.03*p.x:.0,s==0?15.:21.,s==0?.7:8.);m.e=.075+.46*g;m.c=mix(MUS*.9,MUS*1.12,g);}
  // grasso con i setti
  {float g=fibre(p+1.7,.05*sin(p.x*2.),8.,.9);met(m,ss(.03,-.03,y-f1),.21+.60*g,mix(GRA,GRA*.86,g));}
  // fasce
  met(m,ss(.035,.0,abs(y-f1)),1.05,TEN);if(s<2)met(m,ss(.035,.0,abs(y-f2-.05*sin(p.x*1.3))),1.0,TEN);
  float b=osso(s,p.x);
  if(s==0){
    float gp=.17+.17*ss(3.3,4.4,p.x)+liq*.46*exp(-sq((p.x-4.25)/.72));float yc=b-gp;
    float in1=ss(1.0,1.35,p.x)*ss(-.02,.02,p.y-yc);float fl=giro(p);
    met(m,in1,.05,mix(CAP*.7,LIQ,.5));                                    // recesso articolare
    met(m,ss(1.0,1.2,p.x)*ss(.14,.10,abs(b-.07-p.y)*1.5)*ss(3.95,3.6,p.x)*.9,.045,vec3(.72,.86,.90)); // cartilagine
    float q=in1*ss(0.,.35,liq)*ss(1.25,.55,abs(p.x-4.25)/(.35+1.1*liq));met(m,q*(.25+.75*ss(.30,.66,fl)),1.35,LIQ);
    met(m,ss(1.1,1.3,p.x)*ss(.075,.03,abs(p.y-yc)),.95,CAP);              // capsula
    float lb=ss(.03,-.03,max(max(3.36-p.y,p.y-3.98+(p.x-.86)*.95),.80-p.x));met(m,lb,.78,TEN*.92); // labbro
  } else if(s==1){
    float tb=length((p-vec2(3.72,3.16))/vec2(.42,.20))-1.;met(m,ss(.12,-.05,tb),.35+.75*ss(.5,.8,vn(p*vec2(26.,30.))),TEN);
    float gp=.24+liq*.34*exp(-sq((p.x-4.3)/.62));float in1=ss(-.02,.02,p.y-b+gp);met(m,in1,.06,mix(CAP*.7,LIQ,liq*.6));met(m,in1*ss(0.,.35,liq)*ss(1.2,.5,abs(p.x-4.3)/(.3+.8*liq))*(.25+.75*ss(.30,.66,giro(p))),1.3,LIQ);met(m,ss(.05,.0,abs(p.y-b+gp)),.9,CAP);
    float nn=length((p-vec2(3.02,1.98))/vec2(.40,.22))-1.;float hc=ss(.42,.75,vn(p*vec2(21.,24.)));met(m,ss(.1,-.1,nn),.75-.62*hc,mix(NER,NER*.7,hc));met(m,ss(.16,.0,abs(nn)),.95,NER);
    float pu=.018*pow(.5+.5*sin(T*6.6),3.);float ar=length(p-vec2(2.15,2.15))-.38-pu;met(m,ss(.02,-.01,ar),.012,ART);met(m,ss(.035,.0,abs(ar-.02)),1.05,ART*1.15);
    float ve=length((p-vec2(1.12,2.32))/vec2(.52,.41-pu))-1.;met(m,ss(.03,-.02,ve),.012,VEN);met(m,ss(.07,.0,abs(ve-.03)),.75,VEN*1.1);
    if(ar<.0)m.vaso=1.;else if(ve<.0)m.vaso=-1.;
  } else if(s==2){
    float pf=ss(1.45,1.60,p.y);float g=fb(p*vec2(5.,9.));met(m,pf,.30+.35*g,mix(GRA*.95,GRA*.82,g));   // grasso prefemorale
    float tq=length((p-vec2(3.,1.13+.03*sq(p.x-3.)))/vec2(1.45,.35))-1.+.10*(fb(p*2.6+4.)-.5);met(m,ss(.06,-.06,tq),.42+.75*ss(.45,.8,vn(p*vec2(13.,34.))),TEN*mix(.93,1.,vn(p*vec2(13.,34.))));met(m,ss(.09,.0,abs(tq)),1.,TEN);
    vec2 rc=vec2(.8+1.15*ver,.07+.36*ver);float re=length((p-vec2(3.,1.98+.05*sin(p.x*2.6)))/rc)-1.+.10*(fb(p*2.2)-.5);float k=ss(.05,-.03,re);met(m,k,.02,LIQ*.85);
    float fl=giro(p);met(m,k*ss(.0,.3,liq)*(.25+.75*ss(.30,.66,fl))*ss(1.6*liq+.2,.5*liq,abs(p.x-2.4)),1.3,mix(LIQ,vec3(1.),.35));met(m,ss(.10,.0,abs(re)*min(rc.y,.3)*3.),.85,CAP);
  } else {
    float yt=5.3-sqrt(max(0.,13.1-sq(p.x-2.3)));float te=ss(-.015,.015,p.y-yt)*ss(5.05,4.85,p.x);float an=-atan((p.x-2.3)/3.3);
    float g=fibre(p,-an,24.,.8);met(m,te,.42+.55*g,mix(TEN*.88,TEN,g));
    met(m,ss(.10,.05,abs(b-.05-p.y))*step(p.x,3.65),.04,vec3(.72,.86,.90));
    float sp=.035+bor*.30*exp(-sq((p.x-3.3)/1.0));float yb=yt-.03-sp;float bu=ss(-.012,.012,p.y-yb)*ss(.012,-.012,p.y-yt+.03)*ss(5.6,5.2,p.x);float fl=giro(p);
    met(m,bu,.03,LIQ*.85);met(m,bu*ss(0.,.3,bor)*ss(.32,.62,fl),1.25,mix(LIQ,vec3(1.),.35));met(m,ss(.035,.0,abs(p.y-yb))*ss(5.8,5.3,p.x),.95,TEN);met(m,ss(.03,.0,abs(p.y-yt+.015))*ss(5.8,5.3,p.x),.85,TEN);
    vec2 cq=(p-vec2(3.1,2.07))/vec2(.50,.165);cq.y+=.25*sq(cq.x);float ca=length(cq)-1.+.16*(fb(p*9.)-.5);float k=ss(.05,-.05,ca);float gr=ss(.0,1.,calc);
    float vo=giro(p+vec2(T*.12*lav,0.));met(m,k*ss(.0,.15,calc+lav*.4),mix(mix(.05,1.0,ss(.42,.72,vo)*(.35+.65*lav)),1.6,gr),mix(LIQ,vec3(1.),gr));
    met(m,ss(.13,.0,abs(ca))*ss(.0,.25,calc)*(.35+.65*gr),1.25,vec3(1.));
    if(p.x<.95){float ac=1.42+.10*sq(p.x-.9);met(m,ss(.05,.0,abs(p.y-ac)),1.7,OSS);}
  }
  // pelle
  met(m,ss(.03,-.02,p.y-.17),.92+.2*vn(p*vec2(40.,20.)),PEL);met(m,ss(.03,.0,abs(p.y-.17)),1.1,PEL*.9);
  // osso
  float os=ss(-.012,.012,p.y-b);float tr=ss(.45,.7,fb(p*vec2(6.,8.)));met(m,os,.0,mix(OSS,OSS*.86,tr));m.c=mix(m.c,OSS*1.05,os*ss(.12,.08,p.y-b));
  return m;}
vec3 scena(int s,vec2 p,float px){
  vec2 q=p;
  // l'ago spinge un poco i tessuti davanti a sé
  if(n1>.01&&spi!=0.){vec2 d=normalize(P1-E1);q-=d*spi*.10*exp(-dot(p-P1,p-P1)*7.);}
  M m=tess(s,q);float b=osso(s,q.x);float an=step(p.x,ana);
  // ---- anatomia
  vec3 A=m.c*(.90+.10*vn(p*60.));A*=.94+.10*ss(4.,0.,p.y);
  // ---- ecografia
  float ax=mix(54.,34.,p.y/5.4),la=mix(25.,13.,p.y/5.4);vec2 sg=q*vec2(la,ax);float j=floor(T*tre*14.)*.0;
  float g1=(vn(sg)+vn(sg*1.9+5.)*.5-.75)*2.6,g2=(vn(sg+vec2(17.,31.))+vn(sg*1.9+23.)*.5-.75)*2.6;float sp=sqrt(g1*g1+g2*g2);
  float e=m.e*(.35+.95*sp)*exp(-p.y*.085);
  // superfici dell'osso: riga bianca, ombra e ripetizioni sotto
  vec2 nrm=normalize(vec2(-(osso(s,q.x+.02)-osso(s,q.x-.02))/.04,1.));float inc=pow(max(nrm.y,0.),2.2);float db=q.y-b;
  e+=ss(-.035,.0,db)*ss(.075,.01,db)*(1.35+.5*sp)*(.25+.75*inc);
  if(db>.03){float rv=.10*exp(-db*2.4)*(.4+sp*.8)+.09*ss(.10,.0,abs(db-.42))*inc*(.4+sp*.5);e=mix(rv,e,ss(.07,.03,db));}
  float omb=1.;
  if(s==3){float c=ss(.0,.8,calc);omb*=1.-.86*c*ss(.47,.36,abs(q.x-3.1+.02*sin(q.y*9.)))*ss(2.03,2.22,q.y);omb*=1.-.95*ss(.95,.86,q.x)*ss(1.44,1.54,q.y);}
  if(s==0)omb*=1.-.55*ss(.92,.86,q.x)*0.;
  // rinforzo dietro il liquido e i vasi
  if(s==1){omb*=1.+.55*ss(.40,.25,abs(q.x-2.15))*ss(2.5,2.6,q.y)+.4*ss(.5,.3,abs(q.x-1.12))*ss(2.7,2.8,q.y);}
  if(s==2)omb*=1.+.5*ver*ss(1.7,1.,abs(q.x-3.))*ss(2.3,2.45,q.y);
  e*=omb;e+=.030*vn(p*vec2(130.,150.)+floor(T*22.)*7.3);
  float v=1.-exp(-e*1.55);v=pow(v,.90);vec3 U=v*vec3(.93,.97,1.);
  // colore del flusso
  if(dop>.01&&s==1){float r=m.vaso>.5?length(q-vec2(2.15,2.15))/.40:length((q-vec2(1.12,2.32))/vec2(.52,.41));float pu=.45+.75*pow(.5+.5*sin(T*6.6-.6),2.2);float n=vn(q*vec2(16.,20.)-vec2(T*3.,0.));float k=abs(m.vaso)*dop*ss(1.02,.86,r+.12*n);vec3 cf=m.vaso>.5?mix(vec3(.72,.05,.03),vec3(1.,.72,.18),(1.-r)*pu*(.55+.6*n)):mix(vec3(.04,.10,.55),vec3(.25,.66,.98),(1.-r)*(.35+.5*n));U=mix(U,cf*(m.vaso>.5?.55+.5*pu:.85),k);
    vec2 bx=abs(q-vec2(1.66,2.2))-vec2(1.32,.78);float bl=max(bx.x,bx.y);U=mix(U,vec3(.95,.85,.35),ss(px*1.4,0.,abs(bl))*dop*.75*(1.-an));}
  vec3 k=mix(U,A,an);
  // ---- aghi
  for(int i=0;i<2;i++){float on=i==0?n1:n2;if(on<.01)continue;vec2 E=i==0?E1:E2,P=i==0?P1:P2;float t;float d=seg(p,E,P,t);vec2 dr=normalize(P-E);float inb=ss(.0,.03,osso(s,p.x)-p.y+.02);
    // corpo brillante, più forte se è quasi parallelo alla sonda
    float br=.62+.38*ss(.95,.25,abs(dr.y));float gl=.8+.35*vn(vec2(t*70.,T*3.));vec3 eu=vec3(.96,.99,1.)*br*gl;float w=.030;
    U=mix(U,eu,ss(w,w*.35,d)*on);
    // code di cometa sotto l'ago
    for(int r=1;r<6;r++){float t2;float d2=seg(p-vec2(0.,.105*float(r)),E,P,t2);U+=eu*ss(.026,.0,d2)*.36*exp(-float(r)*.52)*on*(.6+.6*vn(vec2(t2*50.,float(r))))*inb;}
    vec3 am=mix(vec3(.62,.67,.72),vec3(.97),ss(w,-w,dot(p-E,vec2(-dr.y,dr.x))));vec3 AA=mix(A,vec3(.10,.14,.2),ss(w*1.5,w*1.2,d)*on);AA=mix(AA,am,ss(w*1.15,w*.95,d)*on);A=AA;k=mix(U,A,an);}
  return k;}
void main(){vec2 c=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/R.y;float px=alt/R.y;vec2 p=W0+c*alt;p.x-=(R.x/R.y*alt-6.)*.5*0.;
  vec2 z=p;z+=tre*vec2(sin(T*.9)+.5*sin(T*2.3),sin(T*1.3+1.))*.010*ss(0.,.6,p.y);
  vec3 k=scena(int(SC.x),z,px);if(mixx>.002){float t=ss(0.,1.,mixx);float n=fb(z*vec2(1.5,3.));vec3 k2=scena(int(SC.y),z,px);k=mix(k,k2,ss(n-.18,n+.18,t*1.36-.18));}
  float ld=abs(p.x-ana);if(ana>.02&&ana<5.98)k=mix(k,vec3(1.),ss(px*2.2,px*1.2,ld));
  float bd=ss(0.,px*1.5,p.x)*ss(6.,6.-px*1.5,p.x)*ss(0.,px*1.5,p.y);k*=bd*luce;
  k=pow(k,vec3(.96));o=vec4(k,1.);}`;
export class Ecografo extends Ottica {
  s: StatoE;
  constructor(c: HTMLCanvasElement, s: Partial<StatoE> = {}, lato = 760) { super(c, FS, lato); this.s = { ...ECO0, ...s }; }
  mostra(ms = 16) { const s = this.s; this.set('SC', s.sc, s.sc2); this.set('mixx', s.mix); this.set('W0', s.x0, s.y0); for (const k of ['alt', 'liq', 'ver', 'calc', 'lav', 'bor', 'dop', 'ana', 'n1', 'n2', 'luce'] as const) this.set(k, s[k]); this.set('spi', s.spinta); this.set('tre', s.trema); this.set('E1', s.e1x, s.e1y); this.set('P1', s.p1x, s.p1y); this.set('E2', s.e2x, s.e2y); this.set('P2', s.p2x, s.p2y); this.disegna(ms); }
  /** centra i 6 cm dell'immagine nel canvas, mostrando almeno `alt` cm in altezza e almeno `lar` in larghezza */
  inquadra(alt: number, lar = 6, y0 = -0.1, cx = 3) { const a = this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight), h = Math.max(alt, lar / a); this.s.alt = h; this.s.x0 = cx - (h * a) / 2; this.s.y0 = y0 - (h - alt) * 0.0; }
  /** pixel CSS → centimetri e viceversa */
  cm(px: number, py: number): [number, number] { const k = this.s.alt / this.canvas.clientHeight; return [this.s.x0 + px * k, this.s.y0 + py * k]; }
  pix(x: number, y: number): [number, number] { const k = this.canvas.clientHeight / this.s.alt; return [(x - this.s.x0) * k, (y - this.s.y0) * k]; }
}
