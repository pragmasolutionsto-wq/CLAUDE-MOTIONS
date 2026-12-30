// Palpebre e vie lacrimali, tutto generato dal codice (WebGL2, nessun modello e nessun credito).
// È l'occhio destro del paziente visto di fronte: il naso è a destra dello schermo. Misure in cm, centro = centro della pupilla.
// Riusabile per altri oculisti e chirurghi plastici: si usa con la classe `Ottica` di ottica.ts.
import { Ottica } from './ottica';
export interface StatoP {
  cx: number; cy: number; h: number;                       // centro e altezza dell'inquadratura (cm)
  apre: number;                                             // 1 aperto, 0 chiuso
  gx: number; gy: number;                                   // dove guarda (-1..1)
  pto: number; der: number; ent: number; ect: number; xan: number; ros: number; cat: number; // problemi 0-1
  tras: number;                                             // 1 = pelle trasparente, si vedono ghiandola e canali
  colo: number;                                             // 0 lacrima chiara, 1 colorante verde
  men: number;                                              // lacrima ferma sul bordo (0-1)
  goc: number;                                              // goccia che scende sulla guancia (0 = nessuna, 1 = in fondo)
  via: number;                                              // quanto è arrivata lontano la lacrima (0 ghiandola … 1 naso)
  blo: number;                                              // 0 libero, 1 puntino, 2 canalicolo, 3 canale
  gon: number;                                              // sacco gonfio e arrossato
  dcr: number;                                              // nuova apertura tra sacco e naso
  seg: number; cuc: number;                                 // segno del pennarello, punti
  liv: number; gia: number;                                 // livido dopo l'intervento, 1 = giallo
  lux: number;                                              // 1 = tutto bianco (abbagliato)
}
export const BASEP: StatoP = { cx: 0.2, cy: -0.1, h: 4.4, apre: 1, gx: 0, gy: 0, pto: 0, der: 0, ent: 0, ect: 0, xan: 0, ros: 0, cat: 0, tras: 0, colo: 0, men: 0.15, goc: 0, via: 0, blo: 0, gon: 0, dcr: 0, seg: 0, cuc: 0, liv: 0, gia: 0, lux: 0 };
export const applica = (O: Ottica, s: StatoP) => {
  O.set('C', s.cx, s.cy, s.h); O.set('A', s.apre); O.set('G', s.gx, s.gy); O.set('L1', s.pto, s.der, s.ent); O.set('L2', s.ect, s.xan, s.ros); O.set('L3', s.cat, s.seg, s.cuc);
  O.set('W1', s.tras, s.colo, s.men); O.set('W2', s.goc, s.via, s.blo); O.set('W3', s.gon, s.dcr, s.lux); O.set('E', s.liv, s.gia);
};
export const PALPEBRA = `#version 300 es
precision highp float; out vec4 o; uniform vec2 R,G,E; uniform float T,A; uniform vec3 C,L1,L2,L3,W1,W2,W3;
#define sat(x) clamp(x,0.,1.)
#define ss smoothstep
float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h1(float n){return fract(sin(n*91.345)*47453.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
const float X0=-1.46,X1=1.5;
float asse(float x){return mix(.1,-.17,sat((x-X0)/(X1-X0)));}
float arco(float x,float k,float sp){float s=sat((x-X0)/(X1-X0));s=pow(s,sp);return pow(max(4.*s*(1.-s),0.),k);}
float mInf(float x){return asse(x)-(.47+.17*L2.x)*arco(x,.72,.86)+(1.-A)*.05*arco(x,.72,.86);}
float mSup(float x){float a=arco(x,.62,1.06);return mix(mInf(x)+.004,asse(x)+(.47-L1.x*.62)*a,A);}
float largo(float x,float k){float s=sat((x-X0+.42)/(X1-X0+.62));return pow(max(4.*s*(1.-s),0.),k);}
float piega(float x){return asse(x)-.06+mix(.70,.80,A)*largo(x,.62)-L1.x*.12;}
float bordoPelle(float x){float s=sat((x-X0)/(X1-X0));float cade=L1.y*(.66+.42*(1.-s))*largo(x,.5);return piega(x)-cade;}
// altezza della pelle verso chi guarda
float H(vec2 p){float x=p.x,y=p.y;float r2=dot(p-vec2(0.,.02),p-vec2(0.,.02));
  float z=1.12*exp(-r2/2.5);                                              // il globo sotto le palpebre
  z+=.62*ss(1.2,2.7,y-.12*x)*(1.-.25*ss(.8,2.2,x))-.10*exp(-pow((y-1.18)/.34,2.))*exp(-pow(x/1.6,2.)); // arcata
  z+=1.65*ss(1.35,3.7,x+.30*y+.10*y*y*step(0.,y))+.30*exp(-pow((x-1.95)/.42,2.)-pow((y+.1)/.9,2.))*0.;                         // naso
  z+=.42*ss(-1.1,-3.,y)*(1.-ss(1.4,2.4,x));                              // guancia
  z-=.10*exp(-pow((y+.98-.1*x*x*-.2)/.16,2.))*exp(-pow((x-.55)/1.0,2.));   // solco sotto
  float pg=piega(x);float dp=y-pg;float lat=ss(X0-.50,X0+.25,x)*(1.-ss(X1-.55,X1+.20,x));
  z-=(.115*(1.-.55*L1.y)*A+.02)*exp(-pow(dp/.085,2.))*lat;                                 // piega della palpebra
  float bp=bordoPelle(x);if(L1.y>.01){float k=y-bp;z+=.26*L1.y*ss(-.02,.16,k)*(1.-ss(.35,1.05,k))*lat;}
  float ml=mInf(x)-.09;z+=(.055+.22*L2.x)*exp(-pow((y-ml+.05)/(.09+.05*L2.x),2.))*lat;
  // borsa e rughe
  z+=.0045*sin(y*34.-x*7.+vn(p*2.4)*8.)*exp(-pow((y+.80)/.24,2.))*ss(.6,-.5,x)+.0065*sin(atan(y-.1,-(x+1.2))*19.+vn(p*2.)*4.)*ss(-1.6,-2.1,x)*ss(-3.3,-2.3,x);
  z+=.30*W3.x*exp(-dot((p-vec2(1.92,-.42))*vec2(1.5,1.05),(p-vec2(1.92,-.42))*vec2(1.5,1.05))*2.6);                                     // sacco gonfio
  z+=L2.y*.034*ss(.52,.34,length((p-vec2(1.0,.72))*vec2(.9,1.75)+.10*(vec2(vn(p*5.),vn(p*5.+7.))-.5)))
    +L2.y*.024*ss(.32,.18,length((p-vec2(1.02,-.72))*vec2(.9,1.7)+.1*(vec2(vn(p*6.),vn(p*6.+7.))-.5)));
  return z;}
float micro(vec2 p){return .0036*fb(p*15.)+.0017*vn(p*44.)+.0010*vn(p*90.);}
float seg(vec2 p,vec2 a,vec2 b,out float t){vec2 e=b-a,w=p-a;t=sat(dot(w,e)/dot(e,e));return length(w-e*t);}
// ciglia: gruppo di archi vicini al punto
float ciglia(vec2 p,bool su){float m=0.;float n=su?74.:46.;float s=(p.x-X0)/(X1-X0);float c=floor(s*n);
  for(int k=-7;k<=7;k++){float i=c+float(k);if(i<4.||i>n-6.)continue;float r=h1(i+(su?0.:200.)),r2=h1(i*1.7+9.);float u=(i+.5+(r-.5)*.9)/n;float x=mix(X0,X1,u);
    float f=u-.52;float len=(su?.42:.20)*(.75+.5*r2)*(1.-.55*pow(abs(f)*2.,3.))*(su?1.:.9);vec2 q=vec2(x,su?mSup(x)-.012:mInf(x)-.085-.05*L2.x);
    vec2 d1,d2;if(su){float ch=1.-A;float giu=L1.y*.8;d1=vec2(f*1.15+(r-.5)*.2,-.24-.25*ch-.25*giu);d2=vec2(f*2.3+(r-.5)*.5,mix(.74,-.62,max(ch,giu)));}
    else{float e=L1.z;d1=vec2(f*.9,mix(-.35,.45,e));d2=vec2(f*1.6+(r-.5)*.3,mix(-.95,1.15,e));}
    vec2 b=q+d1*len*.5,e2=b+d2*len*.62,md=b+(d2*.55+d1*.35)*len*.32;float t,w=su?.0112:.0075;float px=C.z/R.y;
    float a=seg(p,q,b,t);m=max(m,ss(w+px,w*.6,a));a=seg(p,b,md,t);m=max(m,ss(w*(1.-.3*t)+px,w*.4,a));a=seg(p,md,e2,t);m=max(m,ss(w*(.7-.6*t)+px,w*.1,a));}
  return m;}
float sopra(vec2 p){vec2 q=p-vec2(.15,1.98);q.y-=-.085*q.x*q.x+.02*q.x;float lg=mix(.10,.27,ss(-2.3,.4,q.x));float dens=ss(lg+.10,lg*.35,abs(q.y+.05*(vn(p*4.)-.5)))*ss(-2.5,-1.5,q.x)*ss(1.75,.75,q.x);if(dens<.01)return 0.;float m=0.;
  for(int L=0;L<5;L++){float fl=float(L);float an=mix(1.25,2.75,sat((1.4-q.x)/2.8))+.25*(vn(p*3.+fl)-.5);vec2 d=vec2(cos(an),sin(an));vec2 g=vec2(dot(q,d),dot(q,vec2(-d.y,d.x)));g*=vec2(2.7,31.);g+=fl*3.7;vec2 i=floor(g);g.x+=h1(i.y+fl*31.);i=floor(g);vec2 f=fract(g)-.5;float r=hs(i+fl*7.);if(r<dens*.92)m=max(m,ss(.24,.04,abs(f.y+(r-.5)*.5+f.x*f.x*.9))*ss(.5,.3,abs(f.x)));}
  return m*(.35+.65*dens);}
// percorso delle lacrime: distanza e posizione 0-1
void via(vec2 p,out float d,out float t,out float r){d=9.;t=0.;r=.03;float k,a;
  #define TR(P,Q,t0,t1,r0,r1) a=seg(p,P,Q,k)-mix(r0,r1,k);if(a<d){d=a;t=mix(t0,t1,k);r=mix(r0,r1,k);}
  TR(vec2(1.22,-.40),vec2(1.225,-.53),.42,.445,.022,.032) TR(vec2(1.225,-.53),vec2(1.27,-.60),.445,.46,.032,.034) TR(vec2(1.27,-.60),vec2(1.36,-.585),.46,.48,.034,.035) TR(vec2(1.36,-.585),vec2(1.62,-.42),.48,.54,.035,.036) TR(vec2(1.62,-.42),vec2(1.90,-.22),.54,.60,.036,.05)
  TR(vec2(1.24,.09),vec2(1.245,.22),.42,.445,.022,.032) TR(vec2(1.245,.22),vec2(1.29,.29),.445,.46,.032,.034) TR(vec2(1.29,.29),vec2(1.38,.265),.46,.48,.034,.035) TR(vec2(1.38,.265),vec2(1.62,.12),.48,.54,.035,.036) TR(vec2(1.62,.12),vec2(1.90,-.06),.54,.60,.036,.05)
  float g=1.+.75*W3.x;TR(vec2(1.95,.16),vec2(1.98,-.30),.60,.68,.10*g,.17*g) TR(vec2(1.98,-.30),vec2(1.98,-.72),.68,.76,.17*g,.11*g) TR(vec2(1.98,-.72),vec2(1.95,-1.20),.76,.84,.092,.082) TR(vec2(1.95,-1.20),vec2(1.93,-1.66),.84,.92,.082,.080) TR(vec2(1.93,-1.66),vec2(1.98,-2.02),.92,1.,.080,.10)}
vec3 iride(vec2 q,float r){float a=atan(q.y,q.x);float R0=.58,rp=.19;float k=sat((r-rp)/(R0-rp));float f=fb(vec2(a*7.6+sin(a*3.)*.4,k*2.1))*.6+.4*vn(vec2(a*28.,k*3.));
  vec3 c=mix(vec3(.30,.17,.07),vec3(.42,.34,.18),ss(.1,.55,k));c=mix(c,vec3(.27,.33,.28),ss(.45,.95,k)*.7);c*=.45+1.15*f;c+=vec3(.20,.12,.04)*ss(.16,.0,abs(k-.27+.05*sin(a*9.)))*f;c*=1.-.8*ss(.80,1.,k);c*=ss(0.,.05,k)*.9+.1;return c;}
void main(){vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;vec2 p=C.xy+uv*C.z;float px=C.z/R.y;
  float u=mSup(p.x),l=mInf(p.x);bool dentro=p.x>X0&&p.x<X1&&p.y<u&&p.y>l;
  // ---- pelle
  float e=max(.012,px);float h=H(p),hx=H(p+vec2(e,0))-h,hy=H(p+vec2(0,e))-h;float mi=micro(p);vec2 dm=vec2(micro(p+vec2(e,0))-mi,micro(p+vec2(0,e))-mi);
  vec3 n=normalize(vec3(-(hx+dm.x)/e,-(hy+dm.y)/e,1.25));vec3 Lk=normalize(vec3(-.45,.75,.95)),Lf=normalize(vec3(.8,.1,.7));
  float dk=dot(n,Lk),df=dot(n,Lf);vec3 al=vec3(.85,.665,.575);float mac=fb(p*2.3+4.);al=mix(al,vec3(.80,.56,.485),.45*mac);al=mix(al,vec3(.74,.50,.47),.55*exp(-pow((p.y+.78)/.34,2.))*ss(2.2,.6,abs(p.x-.3)));
  float vic=exp(-pow(max(p.y-u,0.)/.42,2.))*ss(X0-.4,X0+.2,p.x)*ss(X1+.4,X1-.2,p.x);al=mix(al,vec3(.80,.52,.47),.5*vic);al=mix(al,vec3(.83,.54,.48),.28*ss(1.4,2.6,p.x));
  al*=.93+.14*fb(p*30.);{float ne=min(length(p-vec2(-1.95,-1.28)),length((p-vec2(1.05,-1.72))*1.5));al=mix(al,vec3(.50,.30,.22),.7*ss(.050,.028,ne));}
  float ys=L2.y*max(ss(.52,.40,length((p-vec2(1.0,.72))*vec2(.9,1.75)+.10*(vec2(vn(p*5.),vn(p*5.+7.))-.5))),ss(.32,.22,length((p-vec2(1.02,-.72))*vec2(.9,1.7)+.1*(vec2(vn(p*6.),vn(p*6.+7.))-.5))));al=mix(al,vec3(.92,.78,.50),.62*ys);
  al=mix(al,vec3(.80,.22,.18),.75*W3.x*exp(-dot(p-vec2(1.92,-.42),p-vec2(1.92,-.42))*1.7));al=mix(al,vec3(.80,.32,.28),.45*max(L2.z,L2.x*.7)*exp(-pow((p.y-l+.1)/.22,2.))*ss(X0-.25,X0+.2,p.x)*ss(X1+.35,X1-.15,p.x));
  if(E.x>.001){float lt=ss(X0-.7,X0+.1,p.x)*ss(X1+.75,X1-.1,p.x);float k=max(exp(-pow(max(p.y-u-.1,0.)/.55,2.))*ss(-.3,0.,p.y-u),.85*exp(-pow((p.y-l+.35)/.42,2.))*ss(.3,0.,p.y-l))*lt*(.45+.75*fb(p*1.7+2.));al=mix(al,mix(vec3(.47,.22,.33),vec3(.80,.66,.32),E.y),sat(k)*E.x*mix(.72,.5,E.y));}
  vec3 lu=vec3(1.03,1.0,.965)*(ss(-.55,1.05,dk)*.90)+vec3(.46,.49,.54)*(.5+.5*df)*.50+vec3(.40,.15,.10)*ss(.35,-.05,dk)*ss(-.6,.1,dk)*.30;
  vec3 hv=normalize(Lk+vec3(0,0,1));float sp=pow(max(dot(n,hv),0.),26.)*.17+pow(max(dot(n,hv),0.),90.)*.10;vec3 col=al*lu+sp*vec3(1.,.97,.93);
  float so=sopra(p);col=mix(col,vec3(.17,.115,.08)*(.6+.6*dk),so*.72);
  // segno del pennarello e punti
  if(L3.y>.01||L3.z>.01){float y1=piega(p.x),y2=y1+.62*arco(p.x-.12,.6,1.)*step(X0+.1,p.x);float a=sat((p.x-X0-.1)/(X1-X0-.2));float lin=min(abs(p.y-y1-.01),abs(p.y-y2-.01));float w=ss(.022+px,.010,lin+.006*(vn(p*30.)-.5))*step(0.02,a)*step(a,.98)*step(a,L3.y);col=mix(col,vec3(.20,.10,.52),w*.82*(1.-L3.z));
    float k=fract(p.x*7.)-.5;float st=ss(.10,.04,abs(k)+.0)*ss(.085,.065,abs(p.y-y1))*step(.05,a)*step(a,.95);float ci=ss(.016+px,.004,abs(p.y-y1));col=mix(col,vec3(.72,.24,.22),ci*.7*L3.z*step(.02,a)*step(a,.98));col=mix(col,vec3(.12,.13,.22),st*L3.z);}
  // ---- occhio
  float copre=L1.y>.01?bordoPelle(p.x):9.;
  if(dentro){vec2 q=p-vec2(0.,.02);float r=length(q);float z2=1.44-r*r;vec3 ns=normalize(vec3(q,sqrt(max(z2,.02))));vec2 g=G*vec2(.42,.26);vec2 iq=q-g;iq/=vec2(1.-.12*abs(G.x),1.-.08*abs(G.y));float ri=length(iq);
    float ven=0.;{vec2 w=q*vec2(1.,1.35);for(int i=0;i<3;i++){float f=2.6+float(i)*2.3;float a=abs(vn(w*f+vec2(fb(w*2.+float(i)*5.),fb(w*2.3+9.))*1.6)-.5);ven+=ss(.035,.0,a)*(.55-.12*float(i));}}ven*=ss(.55,1.15,r)*(.28+1.5*max(L2.z,L1.z*.6));
    vec3 sc=mix(vec3(.965,.95,.93),vec3(.93,.76,.72),ss(1.0,1.5,abs(p.x))*.55);sc=mix(sc,vec3(.88,.42,.38),.42*L2.z*(.4+.6*fb(q*4.)));sc=mix(sc,vec3(.75,.16,.13),sat(ven)*.62);
    vec3 ic=iride(iq,ri);ic=mix(ic,vec3(0.012),ss(.20,.185,ri));ic=mix(ic,vec3(.74,.77,.76)*(.75+.3*fb(iq*14.)),L3.x*ss(.205,.17,ri)*.92);
    float li=ss(.60,.535,ri);vec3 ec=mix(sc,ic,li);ec=mix(ec,ec*.42,.5*ss(.075,.0,abs(ri-.575)));
    float dl=ss(-.25,1.,dot(ns,Lk));float om=ss(-.02,.30,u-p.y)*.55+.45;om*=ss(-.02,.10,p.y-l)*.22+.78;om*=.82+.18*ss(0.,.3,min(p.x-X0,X1-p.x));ec*=(.52+.56*dl)*om;
    // caruncola
    float ca=length((p-vec2(1.36,-.155))*vec2(1.,1.25));vec3 cc=vec3(.80,.40,.37)*(.7+.5*dl)*(.85+.3*vn(p*24.));ec=mix(ec,cc,ss(.17,.11,ca+.03*vn(p*9.)));ec+=.35*ss(.045,.0,length(p-vec2(1.33,-.10)));
    // riflessi: finestra sulla cornea, velo
    vec2 rf=(iq-vec2(-.20,.24));vec2 rq=vec2(rf.x+rf.y*.12,rf.y-rf.x*.10);float fin=ss(.115,.10,abs(rq.x))*ss(.135,.12,abs(rq.y))*(1.-.75*ss(.014,.006,abs(rq.x)))*(1.-.75*ss(.014,.006,abs(rq.y)));ec=mix(ec,vec3(.97,.99,1.),fin*.86*ss(.02,.12,u-p.y));
    ec+=.10*ss(.62,.50,ri)*ss(.25,.6,length(iq-vec2(.1,-.32))*-1.+.72);float sv=pow(max(dot(ns,hv),0.),60.)*.28;ec+=sv*(1.-li);
    // lacrima sul bordo inferiore
    float alt=.028+.20*W1.z;float mw=p.y-l;float mv=ss(alt+px,alt-.012,mw+.02*sin(p.x*5.));vec3 tl=mix(vec3(.90,.95,.98),vec3(.52,.86,.16),W1.y);ec=mix(ec,mix(ec*1.05,tl,.20+.5*W1.y),mv);ec+=(.55*ss(.018+px,.0,abs(mw-alt+.02*sin(p.x*5.)))+.4*ss(.012+px,.0,abs(mw-alt*.45))*ss(.2,.6,vn(vec2(p.x*7.,T*.4))))*ss(X0,X0+.4,p.x)*ss(X1,X1-.35,p.x)*(.35+.65*W1.z);
    ec=mix(ec,tl*(.6+.5*dl),W1.y*.30*(1.-ss(.3,.0,W1.z)*.0));
    col=ec;
    // congiuntiva scoperta (ectropion)
    float ce=.30*L2.x*arco(p.x,.7,.8);if(L2.x>.01){float k=ss(ce,ce-.05,mw);vec3 cj=mix(vec3(.72,.27,.25),vec3(.86,.45,.41),ss(0.,.26,mw))*(.66+.5*dl)*(.88+.24*fb(p*vec2(18.,9.)));cj=mix(cj,vec3(.58,.12,.11),.5*ss(.04,.0,abs(vn(p*vec2(9.,5.)+3.)-.5)));cj+=.16*pow(sat(1.-abs(mw-ce*.62)/.045),2.)*ss(.3,.7,vn(vec2(p.x*4.,1.)));col=mix(col,cj,k*sat(L2.x*2.));}
  } else {
    // bordo umido e spesso delle palpebre
    float lat=ss(X0-.02,X0+.12,p.x)*(1.-ss(X1-.10,X1+.03,p.x));float bs=p.y-u,bi=l-p.y;float sb=.062;
    float ks=ss(sb+px,sb-.02,bs)*step(0.,bs)*lat*step(l-.02,p.y);float sbi=.085+.05*L2.x;float ki=ss(sbi+px,sbi-.02,bi)*step(0.,bi)*lat*(1.-.85*L1.z);
    vec3 mr=vec3(.87,.56,.50)*(.80+.35*sat(dk));float gh=ss(.022,.010,length(vec2(fract(p.x*11.)-.5,(bi-.052)*11.))*.09)*ki;col=mix(col,mr*.70,ks*.85);col=mix(col,mr*1.08-.10*gh+.22*ss(.02,.0,abs(bi-.018)),ki*.9);
    float oc=exp(-pow(bs/.12,2.))*step(0.,bs)*lat*(1.-A)*.25;col*=1.-oc;}
  // puntini lacrimali
  {float a=length((p-vec2(1.22,mInf(1.22)-.035))*vec2(1.,1.4)),b=length((p-vec2(1.24,mSup(1.24)+.03))*vec2(1.,1.4));float k=min(a,b);col=mix(col,vec3(.92,.66,.60),ss(.055,.03,k)*.7);col=mix(col,W2.z>.5&&W2.z<1.5?vec3(.86,.66,.60):vec3(.22,.05,.05),ss(.020+px*.5,.010,k)*.9);}
  // ombra e ciglia
  float cs=ciglia(p+vec2(.02,.06),true);if(dentro)col*=1.-.30*cs;float ci=ciglia(p,false);float cu=ciglia(p,true);
  vec3 kc=vec3(.045,.028,.022)*(1.+.8*sat(dk));float nas=L1.y>.01?ss(copre+.02,copre-.04,p.y):1.;col=mix(col,kc,cu*.96*nas);col=mix(col,kc*1.6,ci*.82);
  // pelle in eccesso che copre
  if(L1.y>.01&&p.x>X0-.35&&p.x<X1+.1){float k=ss(copre-.012,copre+.012+px,p.y)*ss(piega(p.x)+.30,piega(p.x)-.02,p.y)*ss(X0-.35,X0+.1,p.x)*ss(X1+.1,X1-.3,p.x)*sat(L1.y*3.);vec3 pl=al*lu*(.80+.30*ss(0.,.2,p.y-copre))+sp;pl*=1.-.10*ss(.3,.7,vn(vec2(p.x*3.,(p.y-copre)*16.)));col=mix(col,pl,k);float om=exp(-max(copre-p.y,0.)/.09)*step(p.y,copre)*ss(X0-.2,X0+.2,p.x)*ss(X1,X1-.3,p.x);col*=1.-.52*om*sat(L1.y*2.);}
  // goccia sulla guancia
  if(W2.x>.001){float k=W2.x;float sx=.62,sy=mInf(.62)-.10;float yy=sy-k*2.1;float xx=sx+.05*sin(k*7.)+.06*k;float tx=sx+.05*sin((sy-p.y)/2.1*7.)+.06*(sy-p.y)/2.1;float sc=ss(.05,.03,abs(p.x-tx))*step(yy,p.y)*step(p.y,sy+.04);vec3 tl=mix(vec3(1.),vec3(.60,.88,.20),W1.y);col=mix(col,col*1.05+.04+.12*tl*W1.y,sc*.75);col+=sc*.35*ss(.022,.0,abs(p.x-tx+.014));
    vec2 q=(p-vec2(xx,yy))/vec2(.085,.115);q.x*=1.+.35*max(q.y,0.);float r=length(q);float d=ss(1.,.86,r);vec3 gc=mix(col*1.06,tl,.10+.5*W1.y);gc*=.80+.35*ss(.6,-.7,q.y);col=mix(col,gc,d);col+=d*(.95*ss(.26,.10,length(q-vec2(-.30,.42)))+.40*ss(.14,.0,abs(r-.80))*ss(.1,-.7,q.y));col*=1.-.24*ss(1.45,1.,r)*(1.-d);}
  // ---- anatomia sotto la pelle
  if(W1.x>.001){float k=W1.x;float cop=dentro?.10:.62;vec3 vel=mix(vec3(dot(col,vec3(.3,.5,.2))),vec3(.93,.90,.89),.42);vel=mix(col,vel,.62);col=mix(col,vel,k*(dentro?.25:.9));
    // osso del naso, turbinato
    float nb=ss(2.12,2.20,p.x+.05*sin(p.y*3.));float ca=ss(.03,-.03,abs(p.y+1.95)-.62)*ss(2.3,2.36,p.x)*0.;
    vec3 os=mix(vec3(.92,.86,.76),vec3(.80,.70,.58),fb(p*5.));float ob=ss(.52,.44,length((p-vec2(2.55,.05))*vec2(1.,.42)))*(1.-ss(.24,.19,length((p-vec2(2.30,-.02))*vec2(1.,.75)))*W3.y);col=mix(col,os*(.72+.4*sat(dk)),ob*k*.55);
    {float cv2=length((p-vec2(2.36,-1.72))*vec2(1.12,.92));col=mix(col,mix(vec3(.36,.12,.12),vec3(.62,.27,.25),ss(.2,.75,cv2)),ss(.80,.72,cv2)*k*.62);}float tu=length((p-vec2(2.42,-1.60))*vec2(1.05,1.5));vec3 mu=vec3(.80,.38,.36)*(.7+.5*sat(1.-tu*1.6));mu+=.18*ss(.14,.0,length(p-vec2(2.33,-1.43)));col=mix(col,mu,ss(.44,.38,tu+.03*vn(p*6.))*k*.72);
    float cv=ss(.20,.12,abs(length((p-vec2(2.05,-1.72))*vec2(1.,1.))-.56))*step(p.y,-1.6)*0.;
    // ghiandola lacrimale
    {vec2 q=p-vec2(-1.28,1.10);q=mat2(.80,.60,-.60,.80)*q;float d=length(q*vec2(.80,1.65));vec2 g=p*8.5;vec2 ig=floor(g);float mn=9.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 b=vec2(i,j);vec2 r=b+vec2(hs(ig+b),hs(ig+b+17.))-fract(g);mn=min(mn,dot(r,r));}float lb=1.-sqrt(mn);vec3 gc=mix(vec3(.72,.34,.32),vec3(.98,.74,.66),sat(lb*.95))*(.72+.45*ss(.5,-.3,q.y*-1.+.1));gc+=.20*pow(sat(lb),6.);col=mix(col,gc,ss(.58,.52,d+.05*vn(p*7.))*k*.94);
      for(int i=0;i<5;i++){float f=float(i);vec2 a=vec2(-1.18+f*.17,.83+.02*f),b=vec2(-1.08+f*.19,mSup(-1.08+f*.19)+.03);float t;float dd=seg(p,a,b,t);float vv=ss(0.,.10,W2.y);col=mix(col,mix(vec3(.90,.62,.56),vec3(.42,.68,.82),vv*step(t,vv)),ss(.022+px,.012,dd)*k*.95);}}
    // canali
    float d,t,r;via(p,d,t,r);float lim=W2.z<.5?1.:W2.z<1.5?.425:W2.z<2.5?.545:.80;float fino=min(W2.y,lim);
    if(d<.12){float w=ss(px,-px,d);float pr=sat(-d/max(r,.01));vec3 pa=mix(vec3(.72,.33,.33),vec3(.96,.72,.68),pow(pr,.6));vec3 ac=mix(vec3(.30,.58,.74),vec3(.42,.72,.14),W1.y);float on=.5+.5*sin(t*150.-T*5.);ac=mix(ac*.72,ac*1.22,pow(pr,.7));ac+=.13*pow(on,5.)*pr*step(.5,1.-step(lim,W2.y)*step(.5,W2.z))+.30*ss(.35,.0,length(vec2(d/r+.62,0.)));
      if(W3.x>.01&&t>.58&&t<.8)ac=mix(ac,vec3(.86,.80,.42),W3.x*.8);float pi=ss(fino+.006,fino-.006,t)*step(.02,W2.y);vec3 tc=mix(pa,ac,pi*ss(.12,.42,pr));col=mix(col*(1.-.22*ss(.10,.0,d)*k),tc,w*k*.96);}
    if(W2.z>.5){vec2 b=W2.z<1.5?vec2(1.23,-.45):W2.z<2.5?vec2(1.60,-.43):vec2(1.965,-.86);float q=length((p-b)*(W2.z<2.5?vec2(2.6):vec2(1.35)));vec3 bc=vec3(.62,.16,.14)*(.8+.5*vn(p*22.));col=mix(col,bc,ss(.15,.12,q)*k*(1.-W3.y*0.));}
    if(W3.y>.01){vec2 q=p-vec2(2.12,-.20);float a=length(q*vec2(.8,1.1));vec3 ac=mix(vec3(.30,.66,.90),vec3(.40,.82,.10),W1.y);float w=ss(.15*W3.y+.0,.12*W3.y-.01,a);float ti;float ds=seg(p,vec2(2.10,-.20),vec2(2.30,-.27),ti);float d3=seg(p,vec2(2.30,-.27),vec2(2.42,-.44),ti);float d2=seg(p,vec2(2.42,-.44),vec2(2.46,-1.36),ti);float rr=.050*W3.y;float fl=min(min(ds,d3),d2+.006*sin(p.y*9.+T*3.));col=mix(col,ac*(.8+.4*sat(1.-fl/.055))+.05*sin(p.y*30.+T*7.),ss(rr+px,rr-.012,fl)*k*W3.y*.92);col=mix(col,ac*1.1,w*k);col=mix(col,vec3(.98,.85,.80),ss(.03,.0,abs(a-.15*W3.y))*k*W3.y);}
  }
  col=mix(col,vec3(1.),W3.z);col=pow(max(col,0.),vec3(1.03));col+=(hs(gl_FragCoord.xy)-.5)*.010;o=vec4(col,1.);}`;
