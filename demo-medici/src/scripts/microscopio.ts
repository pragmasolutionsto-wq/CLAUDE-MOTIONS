// L'occhio come lo vede il chirurgo dal microscopio operatorio: intervento di cataratta in tempo reale (fragment shader da usare con la classe `Ottica`). Tutto generato dal codice, nessun credito. Riusabile per altri oculisti.
// Unità: 1 = raggio del campo; la cornea ha raggio .60 (1 mm = .104). Il chirurgo siede dietro la testa: i ferri entrano dal basso.
import { Ottica } from './ottica';
export type StatoM = { zoom: number; cx: number; cy: number; pup: number; cat: number; taglio: number; rex: number; lembo: number; solco1: number; solco2: number; apre: number; q1: number; q2: number; q3: number; q4: number; resto: number; iol: number; ang: number; asse: number; segni: number; f1: number; x1: number; y1: number; v1: number; f2: number; x2: number; y2: number; v2: number; luce: number; muove: number; iride: number };
export const FERMO: StatoM = { zoom: 1, cx: 0, cy: 0, pup: 0.4, cat: 0.85, taglio: 0, rex: 0, lembo: 0, solco1: 0, solco2: 0, apre: 0, q1: 0, q2: 0, q3: 0, q4: 0, resto: 1, iol: 0, ang: 0.35, asse: 0.35, segni: 0, f1: 0, x1: 0, y1: -0.2, v1: 0, f2: 0, x2: -0.1, y2: 0, v2: 0, luce: 1, muove: 1, iride: 0 };
export const RREX = 0.262, MAIN = -1.02, SIDE = -2.62;
const FS = `#version 300 es
precision highp float;out vec4 o;uniform vec2 R;uniform float T;
uniform vec3 V,L,S,G,H,Q,I,A1,A2,B;uniform float q4,rest,vis1,vis2,iri;
float h1(vec2 p){p=fract(p*vec2(.1031,.11369)*3.);p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x*1.7);}
float vn(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.03+3.1)*.27+vn(p*4.1+7.7)*.15+vn(p*8.3+1.3)*.08;}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
mat2 ro(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
const float RC=.60;const float RX=.262;
// metallo cilindrico: x = distanza dall'asse / raggio
vec3 met(float x,vec3 k){x=clamp(x,-1.,1.);float n=sqrt(max(0.,1.-x*x));float l=.22+.62*pow(max(0.,n*.86-x*.5),1.4)+.75*pow(max(0.,n*.93-x*.36),26.)+.16*ss(.55,.95,x);return k*l;}
// ferro: colore e copertura. P punta, d direzione verso l'esterno
vec4 ferro(vec2 u,vec2 P,vec2 d,float t){vec2 q=u-P;float y=dot(q,d),x=dot(q,vec2(d.y,-d.x));float e=2.4/R.y;vec4 c=vec4(0.);
  if(t<1.5){float w=y<.16?mix(.0,.052,ss(.0,.10,y))*1.:mix(.052,.026,ss(.16,.24,y));float a=ss(e,-e,abs(x)-w)*step(0.,y);vec3 k=y<.2?vec3(.80,.86,.92)*(.62+.5*step(0.,x)*.7+.25*ss(.02,.0,abs(x))):met(x/.026,vec3(.82,.86,.9));if(y>.62)k=met(x/w,vec3(.36,.27,.62));c=vec4(k,a);}
  else if(t<2.5){float o1=.012+.030*ss(.0,.5,y)*ss(1.1,.4,y);float r=.0085+.012*ss(.3,.8,y);float d1=abs(abs(x)-o1*.8)-r;float a=ss(e,-e,d1)*ss(-e,e,y);float s=(abs(x)-o1*.8)/r;c=vec4(met(s*sign(x),vec3(.86,.89,.94)),a);}
  else if(t<3.5){float a=0.;vec3 k=vec3(0.);float r1=.026+.004*ss(.05,.12,y);if(y<.13){a=ss(e,-e,abs(x)-r1)*ss(-e,e,y-x*.55-.004);k=met(x/r1,vec3(.88,.9,.94));float b=length(vec2(x/.019,(y-x*.55-.012)/.02));k=mix(vec3(.05,.03,.04),k,ss(.7,1.05,b));}float r2=.044;float a2=ss(e,-e,abs(x)-r2)*ss(-e,e,y-.115);vec3 k2=mix(vec3(.50,.74,.90),vec3(.86,.95,1.),pow(max(0.,1.-abs(x/r2+.35)*1.3),2.))*(.62+.3*sqrt(max(0.,1.-x*x/r2/r2)));c=vec4(mix(k,k2,a2*.9),max(a,a2*.86));}
  else if(t<4.5){float r=.041+.014*ss(.35,.6,y);float a=ss(e,-e,abs(x)-r)*ss(-e,e,y+x*.6);float n=sqrt(max(0.,1.-x*x/r/r));vec3 k=vec3(.60,.80,.90)*(.5+.45*n)+vec3(.5)*pow(max(0.,1.-abs(x/r+.4)*2.2),3.);c=vec4(k,a*(.55+.35*(1.-n)));}
  else{float r=.010+.006*ss(.3,.9,y);float a=ss(e,-e,abs(x)-r)*ss(-e,e,y);float b=ss(e,-e,length(q-vec2(d.y,-d.x)*.012)-.017);c=vec4(met(x/r,vec3(.86,.89,.94)),a);c=mix(c,vec4(met(clamp(x/.017,-1.,1.),vec3(.9,.93,.97)),1.),b);}
  return c;}
void main(){vec2 s=(gl_FragCoord.xy*2.-R)/min(R.x,R.y);float rr=length(s);if(rr>1.03){o=vec4(0.,0.,0.,1.);return;}
  vec2 u=V.yz+s/V.x;u+=vec2(sin(T*.53),cos(T*.41))*.006*B.y;float r=length(u),an=atan(u.y,u.x);float pup=L.x,cat=L.y;float e=2.2/R.y/V.x;
  vec3 k;
  // ---- sclera e congiuntiva
  {float n=fb(u*3.+4.);k=mix(vec3(.90,.86,.82),vec3(.83,.70,.66),ss(.35,.8,n)*.55);k=mix(k,vec3(.84,.62,.58),.35*ss(.80,1.05,r));
   float ve=0.;for(int i=0;i<3;i++){float f=float(i);vec2 w=vec2(an*(3.+f*2.2)+f*7.,r*(2.6+f*1.4));w+=(fb(u*(5.+f*4.)+f*9.)-.5)*1.5;ve=max(ve,ss(.034-.008*f,.0,abs(vn(w)-.5))*ss(.35,.6,vn(u*(2.6+f)+f*5.))*(.75-.2*f));}k=mix(k,vec3(.74,.27,.25),ve*ss(.64,.80,r)*.55);
   k*=.80+.24*ss(1.05,.62,r);k*=1.-.12*dot(u,vec2(.4,-.5));}
  // ---- dentro la pupilla
  vec3 inn;{float g=exp(-dot(u-vec2(-.04,.05),u-vec2(-.04,.05))*4.2);vec3 red=mix(vec3(.62,.13,.045),vec3(1.12,.48,.19),g)*(.94+.12*fb(u*5.));
    inn=red;
    // corteccia e nucleo opaco, diviso in quattro
    float alone=0.;vec3 nu=vec3(0.);float cor=cat*rest;
    if(cor>.002){float sp=.5+.5*sin(an*17.+5.*fb(u*6.)+r*4.);float c=cor*(.40+.30*ss(.12,.42,r)*sp+.25*fb(u*8.));inn=mix(inn,vec3(.80,.60,.40)*(.62+.5*fb(u*4.+2.)),clamp(c,0.,.9));}
    float ga=-1.02;mat2 M=ro(-ga);
    for(int i=0;i<4;i++){float qv=i==0?Q.x:i==1?Q.y:i==2?Q.z:q4;if(qv>.985)continue;float a0=float(i)*1.5708+.7854;vec2 di=ro(ga)*vec2(cos(a0),sin(a0));vec2 sh=di*(.030*G.z)*(1.-qv)+(vec2(A1.y,A1.z)-di*.17)*ss(.0,.75,qv)*1.;float sc=1.-.80*ss(.35,1.,qv);vec2 p=(u-sh-(1.-sc)*di*.17)/sc;p=ro(qv*1.6*(mod(float(i),2.)<.5?1.:-1.))*(p-di*.17)+di*.17;vec2 l=M*p;
      float sx=i==0||i==3?1.:-1.,sy=i<2?1.:-1.;float dq=max(-l.x*sx,-l.y*sy);float rn=length(p);float dn=rn-.352-.010*fb(p*4.);float ap=ss(.0,.4,G.z);float ed=max(dn,mix(-1.,dq,ap));float m=ss(.012,-.012,ed)*(i==0||ap>0.||true?1.:0.);
      if(ap<.02)m=(l.x*sx>=0.&&l.y*sy>=0.)?ss(.026,-.026,dn):0.;
      float lay=.5+.5*sin(rn*62.+fb(p*7.)*4.);vec3 c=mix(vec3(.86,.66,.36),vec3(.56,.33,.13),exp(-rn*rn*16.)*.9);c*=.80+.10*lay+.34*fb(p*9.+3.);c+=.10*ss(.02,.0,abs(ed+.012))*ap;
      // solchi: più sottile, passa la luce rossa
      float gx=ss(.036,.014,abs(l.y))*ss(G.x*.36,G.x*.36-.05,rn)*step(.01,G.x),gy=ss(.036,.014,abs(l.x))*ss(G.y*.36,G.y*.36-.05,rn)*step(.01,G.y);float gr=max(gx,gy);c=mix(c,red*.92+vec3(.10,.05,.0),gr*.84);float bo=max(ss(.012,.0,abs(abs(l.y)-.034))*ss(G.x*.36,G.x*.36-.05,rn)*step(.01,G.x),ss(.012,.0,abs(abs(l.x)-.034))*ss(G.y*.36,G.y*.36-.05,rn)*step(.01,G.y));c+=bo*.16;
      nu=mix(nu,c,m);alone=max(alone,m*(.35+.63*cat)*(1.-.35*ss(.75,1.,qv)));}
    inn=mix(inn,nu,alone*step(.02,cat));
    // capsula: bordo della finestra, parte già aperta, lembo ripiegato
    float rx=S.x;if(rx>.004){float a=S.z*1.;float t0=1.2;float th=mod(an-t0,6.28318);float done=step(th,rx*6.28318);float fu=rx>.995?1.:0.;done=max(done,fu);float jag=RX;float line=ss(e*2.2,.0,abs(r-jag))*done;inn=mix(inn,inn*.62,ss(.022,.0,abs(r-jag-.010))*done*.7);inn+=vec3(.9,.72,.52)*line*.62;
      vec2 P0=RX*vec2(cos(t0),sin(t0)),P1=RX*vec2(cos(t0+rx*6.2831),sin(t0+rx*6.2831));vec2 ch=rx>.98?vec2(-sin(t0),cos(t0)):normalize(P1-P0);vec2 nn=vec2(ch.y,-ch.x);vec2 w=u-P0;float si=dot(w,nn);vec2 mr=u-2.*si*nn;float ins=ss(.006,-.006,length(mr)-RX)*step(si*1.,0.)*(1.-0.);float side=dot(mr-P0,nn);float fl=ins*step(0.,side)*S.y*ss(.0,.06,rx);
      float edg=ss(e*3.,.0,abs(length(mr)-RX))*fl;float fo=ss(e*3.,.0,abs(si))*step(length(w-ch*dot(w,ch)*.5),RX)*S.y;inn=mix(inn,inn*.72+vec3(.24,.21,.19)+.10*fb(u*22.),fl*.72);inn+=vec3(.8,.7,.6)*edg*.6;}
    // lente intraoculare
    if(I.x>.002){float un=ss(.25,1.,I.x);vec2 v=ro(-I.y)*(u-vec2(A1.y,A1.z)*(1.-ss(.1,.6,I.x))*.6);float w=mix(.26,1.,un);vec2 p=vec2(v.x,v.y/w);float l=length(p);float RO=.312;float ap=ss(.0,.2,I.x);
      float hp=0.;for(int j=0;j<2;j++){vec2 z=j==0?p:-p;float a=atan(z.y,z.x);float a2=mod(a+.35,6.28318);float rh=RO+.004+.135*ss(.0,1.1,a2)-.02*ss(1.7,2.6,a2);float hd=abs(length(z)-rh)-.013;hp=max(hp,ss(e*2.,-e*2.,hd)*step(a2,2.35));float en=length(z-(RO+.115)*vec2(cos(2.0),sin(2.0)))-.018;hp=max(hp,ss(e*2.,-e*2.,en));}
      inn=mix(inn,inn*.72+vec3(.22,.26,.32),hp*ap*.8);
      float m=ss(e*2.,-e*2.,l-RO)*ap;float rim=ss(.013,.0,abs(l-RO+.010))*ap;inn=mix(inn,inn*1.10+vec3(.045,.05,.06)*(1.6-un),m*.9);float dif=ss(.45,.95,sin(l*l*640.))*ss(.20,.18,l);inn+=vec3(.55,.42,.34)*dif*.16*m*un;inn=mix(inn,vec3(.98,.90,.80),rim*.62);inn=mix(inn,inn*.6,ss(.012,.0,abs(l-RO-.012))*ap*.5);
      float gl=ss(.05,.0,abs(p.x*.5+p.y+.13-.10*un))*ss(RO,.10,l);inn+=vec3(.5,.55,.6)*gl*mix(.7,.16,un)*ap;
      // tacche torica
      float mk=9.;for(int j=0;j<3;j++){float d0=length(vec2(abs(p.x)-.226-.028*float(j),p.y));mk=min(mk,d0);}inn=mix(inn,vec3(.10,.07,.10),ss(.0095,.0065,mk)*m*un*I.z);}
    inn*=.62+.42*ss(pup+.02,pup*.35,r);inn*=1.-.5*ss(pup-.05,pup,r);}
  // ---- iride
  vec3 ir;{float f=ss(pup,RC,r);float w=an*26.+3.*fb(u*7.);float wp=(fb(u*4.+2.)-.5)*.10;float fi=vn(vec2((an+wp)*38.,r*3.))*.34+vn(vec2((an+wp*1.6)*86.+3.,r*5.+2.))*.36+vn(vec2((an-wp)*170.,r*8.))*.30;vec3 a1=mix(vec3(.34,.44,.49),vec3(.36,.215,.105),iri),a2=mix(vec3(.60,.68,.69),vec3(.60,.40,.21),iri),a3=mix(vec3(.17,.25,.31),vec3(.17,.092,.045),iri);ir=mix(a1,a2,ss(.50,.80,fi)*.8);ir=mix(ir,a3,ss(.46,.24,fi)*.75);float mac=ss(.55,.75,fb(u*9.+5.));ir=mix(ir,a3,mac*.22);float col=ss(.05,.0,abs(f-.33-.05*sin(an*13.+fi*3.)));ir=mix(ir,mix(vec3(.72,.60,.42),vec3(.80,.56,.30),iri),col*.30);ir*=.78+.3*ss(.0,.25,f);ir*=1.-.55*ss(.80,1.,f);ir=mix(ir,vec3(.10,.055,.035),ss(.06,.0,f));}
  float pe=ss(-e*2.,e*2.,r-pup-.004*sin(an*21.)*0.);vec3 eye=mix(inn,ir,pe);eye*=1.-.45*ss(.035,.0,abs(r-pup-.012))*step(pup,r)*.8;
  float lim=ss(RC-.035,RC+.045,r+.010*sin(an*7.)*fb(u*6.));k=mix(mix(eye,vec3(.46,.50,.53),ss(RC-.07,RC+.02,r)*.62),k,lim);
  // taglio principale e servizio
  for(int i=0;i<2;i++){float a0=i==0?-1.02:-2.62,wd=i==0?.185:.08;float da=mod(an-a0+3.14159,6.28318)-3.14159;float pr=i==0?S.z:ss(.3,1.,S.z);float w=wd*pr;float in1=ss(w,w-.02,abs(da));float dd=abs(r-RC+.014)-.0035;k=mix(k,vec3(.40,.10,.09),in1*ss(e*2.,-e,dd)*step(.01,pr)*.8);k=mix(k,k+.18,in1*ss(.05,.0,abs(r-RC+.045))*.6*step(.01,pr));}
  // punti viola dell'asse
  if(B.z>.01)for(int j=0;j<2;j++){vec2 c=(RC+.045)*vec2(cos(L.z),sin(L.z))*(j==0?1.:-1.);float d=length(u-c)-.020-.004*sin(an*90.);k=mix(k,vec3(.27,.13,.52),ss(.006,-.004,d)*B.z*.92);float d2=seg(u,c*.955,c*.895)-.0045;k=mix(k,vec3(.27,.13,.52),ss(e*2.,-e,d2)*B.z*.8);}
  // ---- ombre dei ferri e ferri
  vec2 M1=(RC-.02)*vec2(cos(-1.02),sin(-1.02)),M2=(RC-.02)*vec2(cos(-2.62),sin(-2.62));
  vec2 so=vec2(-.022,.030);
  if(vis1>.01){vec2 P=A1.yz+(M1*1.0)*0.;vec2 d=normalize(M1-A1.yz+M1*.0001);if(dot(A1.yz,A1.yz)>dot(M1,M1)*.8&&dot(normalize(A1.yz),normalize(M1))>.9)d=normalize(M1);vec4 h=ferro(u-so,P,d,A1.x);k*=1.-.34*h.a*vis1*ss(1.1,.2,r);vec4 c=ferro(u,P,d,A1.x);float den=ss(RC,RC-.06,r);k=mix(k,mix(c.rgb,c.rgb*.92+vec3(.05,.03,.02),den),c.a*vis1);}
  if(vis2>.01){vec2 d=normalize(M2-A2.yz+M2*.0001);if(dot(A2.yz,A2.yz)>dot(M2,M2)*.8&&dot(normalize(A2.yz),normalize(M2))>.9)d=normalize(M2);vec4 h=ferro(u-so,A2.yz,d,A2.x);k*=1.-.3*h.a*vis2*ss(1.1,.2,r);vec4 c=ferro(u,A2.yz,d,A2.x);k=mix(k,c.rgb,c.a*vis2);}
  // ---- palpebre, telo azzurro, divaricatore
  {float y=abs(u.y),op=.90-.30*u.x*u.x+.02*sin(u.x*9.);float d=y-op;float sk=ss(-.01,.03,d);float n=fb(u*vec2(4.,7.)+3.);vec3 lid=mix(vec3(.80,.55,.48),vec3(.70,.42,.37),n);k*=1.-.35*ss(-.12,.0,d);k=mix(k,lid*(.75+.4*ss(.0,.07,d)),sk);float te=ss(.07,.085,d+.02*sin(u.x*5.+u.y));float pi=fb(u*vec2(2.2,3.)+8.);vec3 tl=mix(vec3(.17,.40,.56),vec3(.48,.70,.82),ss(.25,.75,pi+.18*sin(u.x*4.+u.y*7.)));k=mix(k,tl,te);
   float sy=sign(u.y);vec2 z=vec2(u.x,y);float w=.026;float a=abs(z.y-(.845-.22*z.x*z.x));float in1=ss(.42,.40,abs(z.x));float da=a/w;float b=seg(vec2(abs(z.x),z.y),vec2(.40,.81),vec2(.52,1.3))/w;float dm=min(abs(z.x)<.40?da:9.,b);float sx=abs(z.x)<.40?(z.y-(.845-.22*z.x*z.x))/w*-sy:(abs(z.x)-.44)/w;if(dm<1.2){k*=.82;}k=mix(k,met(clamp(sx,-1.,1.),vec3(.88,.91,.95))*1.05,ss(1.05,.9,dm));}
  // ---- riflessi della luce sulla cornea bagnata
  {float w=0.;for(int j=0;j<2;j++){vec2 c=j==0?vec2(-.085,.155):vec2(.075,.165);float d=length(u-c);w+=ss(.030,.021,d)+.16*exp(-d*d*260.);}w+=.13*ss(.018,.0,abs(length(u-vec2(-.02,.06))-.53))*ss(.2,1.,sin(an-.8))*step(r,RC);k+=vec3(1.,.98,.93)*w*.88*B.x;}
  k*=B.x*(1.07-.30*rr*rr);k=k/(k+.80)*1.72;k=pow(k,vec3(1.04));k*=ss(1.005,.965,rr);o=vec4(k,1.);}`;
export class Microscopio extends Ottica {
  s: StatoM;
  constructor(c: HTMLCanvasElement, s: Partial<StatoM> = {}, lato = 760) { super(c, FS, lato); this.s = { ...FERMO, ...s }; }
  mostra(ms = 16) { const s = this.s; this.set('V', s.zoom, s.cx, s.cy); this.set('L', s.pup, s.cat, s.asse); this.set('S', s.rex, s.lembo, s.taglio); this.set('G', s.solco1, s.solco2, s.apre); this.set('Q', s.q1, s.q2, s.q3); this.set('q4', s.q4); this.set('rest', s.resto); this.set('I', s.iol, s.ang, 1); this.set('A1', s.f1, s.x1, s.y1); this.set('A2', s.f2, s.x2, s.y2); this.set('vis1', s.v1); this.set('vis2', s.v2); this.set('B', s.luce, s.muove, s.segni); this.set('iri', s.iride); this.disegna(ms); }
  /** da pixel CSS del canvas a unità dell'occhio, e viceversa */
  tocca(px: number, py: number): [number, number] { const c = this.canvas, m = Math.min(c.clientWidth, c.clientHeight); return [this.s.cx + (px * 2 - c.clientWidth) / m / this.s.zoom, this.s.cy - (py * 2 - c.clientHeight) / m / this.s.zoom]; }
}
