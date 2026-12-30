// Il bambino nella pancia, dalla settimana 7 alla 40, in tempo reale (WebGL2, nessuna libreria, tutto generato dal codice: nessun credito).
// Si usa con la classe `Ottica`. Riusabile per altri ginecologi. Vista di profilo, testa in alto, viso a destra. Unità: 1 ≈ altezza testa-sederino.
//  g = crescita 0 (settimana 7) – 1 (settimana 40); ry/rx = giro in radianti; zoom; cx/cy = centro; lx/ly/lz = posizione della luce; ute = parete e placenta 0-1; giu = 1 testa in giù; cal = tono caldo 0-1; tra = quanto la luce passa attraverso; sin = parte sinistra dello schermo al buio, per metterci il testo.
import type { Ottica } from './ottica';
export interface StatoG { g: number; ry: number; rx: number; zoom: number; cx: number; cy: number; lx: number; ly: number; lz: number; ute: number; giu: number; cal: number; tra: number; sin: number }
export const BASEG: StatoG = { g: 0.45, ry: 0.25, rx: 0, zoom: 1, cx: 0.06, cy: 0.1, lx: 0.9, ly: 0.9, lz: 0.9, ute: 1, giu: 0, cal: 1, tra: 1, sin: 0 };
export const crescita = (sett: number) => Math.min(1, Math.max(0, (sett - 7) / 33));
export const applicaG = (O: Ottica, s: StatoG) => { O.set('A1', s.g, s.ry, s.rx); O.set('B1', s.cx, s.cy, s.giu); O.set('Z', s.zoom, s.ute); O.set('L', s.lx, s.ly, s.lz); O.set('C', s.cal, s.tra, s.sin); };
export const GREMBO = `#version 300 es
precision highp float;out vec4 o;uniform vec2 R;uniform float T;uniform vec3 A1,B1,L;uniform vec2 Z;uniform vec3 C;
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return vn(p)*.55+vn(p*2.1+3.)*.29+vn(p*4.3+9.)*.16;}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float sx(float a,float b,float k){return -sm(-a,-b,k);}
float el(vec3 p,vec3 r){float k=length(p/r);return k*(k-1.)/max(length(p/(r*r)),1e-3);}
float cp(vec3 p,vec3 a,vec3 b,float r,float s){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r,s,h);}
mat2 ro(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec4 A,B;float G,hS,li,fa,ad;vec3 H;float reB;
float testa(vec3 p){vec3 q=p-H;float lo=length(q)-.40*hS;if(lo>.12)return lo;q.xy=ro(mix(-.62,-.30,ss(0.,.3,G)))*q.xy;q/=hS;vec3 z=vec3(q.xy,abs(q.z));
 float d=el(q-vec3(-.035,.035,0.),vec3(.25,.222,.196));d=sm(d,el(q-vec3(-.13,.0,0.),vec3(.165,.165,.158)),.09);
 d=sm(d,el(q-vec3(.115,.055,0.),vec3(.125,.13,.148)),.08);
 d=sm(d,el(q-vec3(.105,-.105,0.),vec3(.12,.125,.118)*mix(.8,1.,ad)),.10);
 d=sm(d,el(z-vec3(.135,-.115,.072),vec3(.078,.07,.058)*fa),.05);
 d=sm(d,cp(q,vec3(.215,-.012,0.),vec3(.262,-.076,0.),.013,.021*mix(.8,1.,ad)),.05*mix(1.4,1.,ad));
 d=sm(d,length(z-vec3(.243,-.083,.021))-.0135,.022);
 d=sm(d,el(q-vec3(.232,-.128,0.),vec3(.028,.0155,.038)),.028);d=sm(d,el(q-vec3(.224,-.158,0.),vec3(.027,.015,.033)),.024);
 d=sx(d,-cp(z,vec3(.262,-.1435,0.),vec3(.232,-.150,.047),.0035,.0025),.014);
 d=sm(d,el(q-vec3(.182,-.204,0.),vec3(.045,.037,.045)),.05);
 d=sx(d,-(length(z-vec3(.246,-.036,.078))-.027),.055);
 d=sm(d,el(z-vec3(.196,-.040,.070),vec3(.031,.026,.036)),.02);
 d=sx(d,-cp(z,vec3(.238,-.0505,.048),vec3(.205,-.052,.104),.0022,.0018),.011);
 vec3 e=z-vec3(-.02,-.055,.183);e.xy=ro(-.25)*e.xy;e.yz=ro(.18)*e.yz;float ea=el(e,vec3(.036,.054,.017)*ad);ea=max(ea,-(el(e-vec3(.004,.004,.016),vec3(.021,.036,.015)*ad)));ea=min(ea,el(e-vec3(.008,-.004,.003),vec3(.010,.02,.008)*ad));d=sm(d,ea,.014);
 return d*hS;}
float corpo(vec3 p){vec3 q=vec3(p.xy,abs(p.z));float d=testa(p);
 float t=el(p-vec3(-.125,.20,0.),vec3(.165,.19,.168)*mix(.80,1.,fa));t=sm(t,el(p-vec3(-.095,-.05,0.),vec3(.198,.2,.186)*mix(.86,1.01,fa)),.14);t=sm(t,el(p-vec3(-.045,-.275,0.),vec3(.168,.15,.165)*mix(.7,1.,ad)*mix(.88,1.01,fa)),.15);
 t=sm(t,cp(p,H+vec3(-.08,-.09,0.)*hS,vec3(-.12,.25,0.),.105,.12),.09);d=sm(d,t,.045);
 vec3 a0=vec3(-.075,.265,.148),a1=mix(vec3(.02,.13,.20),vec3(.075,.045,.222),li),a2=mix(vec3(.09,.16,.17),vec3(.235,.195,.110),li);
 float r=.052*fa;d=sm(d,cp(q,a0,a1,r*1.14,r*.92),.04);float br=cp(q,a1,a2,r*.94,r*.62);
 vec3 u=normalize(a2-a1),h=a2+u*.032*li;if(length(q-h)<.17){float ma=el(h-q,vec3(.037,.037,.024)*mix(.75,1.,ad)*mix(1.,1.1,ss(.4,1.,G)));
 if(ad>.3)for(int i=0;i<4;i++){float k=float(i);vec3 b=h+vec3(.006-.002*k,.012,.018-.013*k),f=b+vec3(.022-.004*k,.052-.006*abs(k-1.4),-.012);ma=sm(ma,cp(q,b,f,.0105,.0086),.007);}
 ma=sm(ma,cp(q,h+vec3(-.012,.0,-.01),h+vec3(-.03,.034,-.022),.0105,.0085),.012);
 br=sm(br,ma,.02);}d=sm(d,br,.022);
 vec3 l0=vec3(-.02,-.30,.088),l1=mix(vec3(.10,-.27,.13),vec3(.245,-.055,.140),li),l2=mix(vec3(.17,-.31,.09),vec3(.195,-.345,.055),li);
 float s=.074*fa;d=sm(d,cp(q,l0,l1,s*1.22,s*.86),.05);float g=cp(q,l1,l2,s*.86,s*.52);
 if(length(q-l2)<.26){vec3 f0=l2+vec3(-.022,-.012,0.),f1=l2+mix(vec3(.05,-.02,.0),vec3(.112,-.038,.012),li);float pi=cp((q-f0)*vec3(1.,1.25,.9),vec3(0.),(f1-f0)*vec3(1.,1.25,.9),.030*fa,.026*fa)*.82;
 if(ad>.3)for(int i=0;i<5;i++){float k=float(i);pi=sm(pi,length(q-f1-vec3(.022-.003*k,.010-.002*k,-.022+.0125*k))-(.0135-.0014*k)*fa,.009);}
 g=sm(g,pi,.03);}d=sm(d,g,.02);
 return d;}
float cT;
vec2 bz(vec3 p,vec3 A0,vec3 B0,vec3 C0){vec3 a=B0-A0,b=A0-2.*B0+C0,c=a*2.,d=A0-p;float kk=1./dot(b,b),kx=kk*dot(a,b),ky=kk*(2.*dot(a,a)+dot(d,b))/3.,kz=kk*dot(d,a);float P=ky-kx*kx,P3=P*P*P,q=kx*(2.*kx*kx-3.*ky)+kz,h=q*q+4.*P3;
 if(h>=0.){h=sqrt(h);vec2 x=(vec2(h,-h)-q)*.5;vec2 v=sign(x)*pow(abs(x),vec2(1./3.));float t=clamp(v.x+v.y-kx,0.,1.);vec3 e=d+(c+b*t)*t;return vec2(length(e),t);}
 float z=sqrt(-P),v=acos(clamp(q/(P*z*2.),-1.,1.))/3.,m=cos(v),n=sin(v)*1.732050808;vec2 t=clamp(vec2(m+m,-n-m)*z-kx,0.,1.);vec3 e=d+(c+b*t.x)*t.x,f=d+(c+b*t.y)*t.y;float de=dot(e,e),df=dot(f,f);return de<df?vec2(sqrt(de),t.x):vec2(sqrt(df),t.y);}
float cordone(vec3 p){vec3 a=vec3(.085,-.10,.0),b=vec3(.60,-.02,-.02),c=vec3(.44,-.36,-.10),e=c*2.-b,f=vec3(-.62,-.72,-.34);
 vec2 u=bz(p,a,b,c),v=bz(p,c,vec3(.28,-.70,-.18),f);bool k=u.x<v.x;cT=k?u.y*.8:.8+v.y*1.5;float r=mix(.031,.0225,ss(.1,.6,G));return min(u.x,v.x)-r*(1.+.07*sin(cT*34.+dot(p,vec3(62.,-54.,70.))));}
float map(vec3 p){float b=length(p-vec3(.03,.08,0.))-1.;if(b>.25)return b;
 vec3 q=p-vec3(.03,-.32,0.);float c=length(q-vec3(0.,clamp(q.y,0.,.86),0.))-.46;float k=p.x*.55-p.y-.02;float e=(k<-.22)?-k*.8:0.; // capsula attorno al corpo, semipiano sotto cui sta il cordone
 float d=c>.10?c:corpo(p);if(e>d)return d;return sm(d,cordone(p),.012);}
vec3 nor(vec3 p,float e){vec2 k=vec2(1.,-1.);return normalize(k.xyy*map(p+k.xyy*e)+k.yyx*map(p+k.yyx*e)+k.yxy*map(p+k.yxy*e)+k.xxx*map(p+k.xxx*e));}
void main(){A=vec4(A1,Z.x);B=vec4(B1,Z.y);G=A.x;ad=ss(.02,.22,G);hS=mix(1.36,1.06,ss(0.,.42,G))*mix(1.,.97,ss(.5,1.,G));li=mix(.05,1.,ss(.0,.24,G));fa=mix(mix(.86,.76,ss(0.,.3,G)),1.42,ss(.4,1.,G));H=mix(vec3(.10,.40,0.),vec3(.075,.525,0.),ss(0.,.3,G));
 vec2 u=(gl_FragCoord.xy*2.-R)/min(R.x,R.y);vec2 s=u*.86/A.w;s=mix(s,-s,0.);float an=B.z*3.14159;s=ro(an)*s+B.xy;
 s+=vec2(sin(T*.5),cos(T*.43))*.006;
 float cy=cos(A.y+.05*sin(T*.31)),sy=sin(A.y+.05*sin(T*.31)),cx=cos(A.z),sx_=sin(A.z);
 vec3 F=normalize(vec3(-sy*cx,-sx_,-cy*cx)),X=normalize(cross(F,vec3(0.,1.,0.))),Y=cross(X,F);vec3 ce=vec3(0.),ro_=ce-F*3.2+X*s.x*.72+Y*s.y*.72,rd=normalize(ce+X*s.x+Y*s.y+F*.15-ro_);
 vec2 lx=ro(an)*L.xy;vec3 lp=X*lx.x+Y*lx.y-F*L.z;
 float d=2.05,h=0.,mn=9.;bool ok=false;for(int i=0;i<96;i++){h=map(ro_+rd*d);mn=min(mn,h);if(h<.0011){ok=true;break;}d+=h*.86;if(d>4.6)break;}
 // fondo: liquido, parete e placenta
 vec2 w=s-vec2(.03,.06);float wn=fb(vec3(w*2.2,2.))-.5;float re=length(w*vec2(1.,.92))+.10*wn;float bu=mix(1.,ss(-.75,.25,u.x),C.z);float pa=ss(.86,1.04,re)*B.w*bu;
 vec3 lq=mix(vec3(.030,.010,.006),vec3(.17,.055,.024),exp(-dot(w-lx*.35,w-lx*.35)*1.7));
 float fl=fb(vec3(w*vec2(5.,5.)+vec2(T*.02,0.),T*.03));lq*=.8+.5*fl;
 vec3 te=mix(vec3(.20,.045,.026),vec3(.52,.17,.09),fb(vec3(w*6.,5.)));float ve=ss(.06,.0,abs(vn(vec3(w*4.5,2.))-.5))*ss(.35,.6,vn(vec3(w*2.1,7.)));te=mix(te,vec3(.30,.035,.04),.6*ve);
 float lw=exp(-length(w-lx*.8)*1.1)*mix(.25,1.,bu);lq*=mix(.35,1.,bu);te*=.30+1.35*lw;float bo=ss(.10,.0,abs(re-.93));te+=vec3(.55,.24,.12)*bo*lw*.8;
 vec2 pc=w-vec2(-.62,-.66);float pl=length(pc*vec2(.9,1.35))-.34-.05*fb(vec3(w*7.,1.));float pk=ss(.03,-.05,pl)*B.w*bu;vec3 pcx=mix(vec3(.24,.035,.035),vec3(.60,.17,.12),fb(vec3(w*9.,8.)));float pv=ss(.045,.0,abs(fb(vec3(w*5.,12.))-.5));pcx=mix(pcx,vec3(.26,.05,.09),.55*pv);pcx*=.3+1.2*lw;
 vec3 bg=mix(lq,te,pa);bg=mix(bg,pcx,pk*.9);
 vec3 c;
 if(!ok){float a=exp(-mn*19.);c=bg+vec3(.52,.19,.075)*a*.38*(.35+lw);}
 else{vec3 p=ro_+rd*d;vec3 n=nor(p,.0022);float co=ss(.002,-.004,cordone(p)-corpo(p));
  float b1=vn(p*30.),b2=vn(p*74.),b3=vn(p*170.);float ru=mix(.10,.22,ss(.2,.5,G)*(1.-ss(.6,.9,G)));n=normalize(n+(vec3(vn(p*46.),vn(p*46.+7.),vn(p*46.+15.))-.5)*ru+(vec3(b3,vn(p*170.+5.),vn(p*170.+9.))-.5)*.09);
  vec3 lv=lp-p;float ll=length(lv);vec3 l=lv/ll;float nl=dot(n,l);float at=1.35/(.55+.55*ll*ll);
  float sh=1.,t=.02;for(int i=0;i<18;i++){float q=map(p+l*t);sh=min(sh,9.*q/t);t+=clamp(q,.018,.085);if(sh<.01||t>ll)break;}sh=clamp(sh,0.,1.);
  float ao=clamp(map(p+n*.045)/.045,0.,1.)*.55+.45*clamp(map(p+n*.14)/.14,0.,1.);
  float sp=0.;for(int i=1;i<=4;i++){float k=float(i)*.034;sp+=ss(-.05,.02,map(p+l*k*1.3-n*.012))*.25;}
  float ep=1.-clamp(-map(p-n*.06)/.06,0.,1.);float fr=pow(1.-max(0.,dot(n,-rd)),2.6);
  vec3 al=mix(vec3(.90,.47,.29),vec3(.98,.66,.47),ss(.25,.75,fb(p*7.)));al=mix(al,vec3(.86,.30,.22),(1.-ss(.0,.45,G))*.55);
  float vv=ss(.045,.0,abs(vn(p*vec3(11.,9.,11.)+3.)-.5))*ss(.42,.62,vn(p*4.+1.));al=mix(al,vec3(.62,.10,.10),vv*mix(.55,.08,ss(.15,.6,G)));
  cordone(p);vec3 co_=mix(vec3(.93,.72,.62),vec3(.60,.22,.25),ss(.35,.9,.5+.5*sin(cT*34.+dot(p,vec3(62.,-54.,70.))+1.2))*.55);al=mix(al,co_,co);
  float occ=0.;if(G<.2){vec3 q=p-H;q.xy=ro(mix(-.62,-.30,ss(0.,.3,G)))*q.xy;q/=hS;occ=ss(.032,.018,length(vec3(q.xy,abs(q.z))-vec3(.196,-.040,.070)-vec3(.0,.0,.018)))*(1.-ss(.08,.2,G));}al=mix(al,vec3(.05,.03,.045),occ*.9);
  float wr=max(0.,(nl+.28)/1.28);vec3 dif=mix(vec3(.46,.17,.09),vec3(1.),pow(vec3(sh),vec3(.5,1.1,1.45)))*max(0.,nl)*.8+vec3(1.,.42,.22)*wr*wr*.42*(.5+.5*sh);
  vec3 sss=vec3(1.,.30,.11)*(sp*.55+ep*.5)*C.y*at*.62*(1.-.5*max(0.,nl));
  float hf=pow(max(0.,dot(reflect(-l,n),-rd)),22.)*.26*sh;
  c=al*(dif*at*(.35+.65*pow(vec3(ao),vec3(.5,1.05,1.25)))+vec3(.115,.046,.028)*(.4+.6*ao))+al*sss*(.45+.55*ao)+vec3(1.,.80,.62)*hf*at+vec3(1.,.42,.18)*fr*.24*(.35+.65*lw)*ao;
  c=mix(c,bg,ss(3.35,3.9,d)*.5);}
 c*=mix(vec3(1.06,1.04,1.0),vec3(1.),C.x);c=c/(c+.58)*1.46;c=pow(c,vec3(.94,1.03,1.10));c+=(h1(vec3(gl_FragCoord.xy,fract(T)*7.))-.5)*.022;o=vec4(c,1.);}`;
