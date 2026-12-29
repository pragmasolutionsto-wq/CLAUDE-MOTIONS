// Pelle in tempo reale (WebGL2, tutto generato dal codice, nessun modello e nessun credito). Riusabile per altri dermatologi. Si usa con la classe Ottica di ottica.ts.
//  LENTE   = la pelle vista dall'alto, da 60 mm fino alle cellule: H = altezza inquadrata in mm, Cx = centro in mm, pol = dermatoscopio (toglie i riflessi), conf = microscopio confocale, fluo = luce blu con gli anticorpi accesi
//  FLUO    = la pelle tagliata, in micron: tipo 0 sana · 1 pemfigo · 2 pemfigoide · 3 dermatite erpetiforme · 4 lupus; `blu` 0 colorata, 1 fluorescenza; `bolla` 0-1
//  UNGHIA  = un dito visto da sopra, in mm: segno 0 solco · 1 puntini bianchi · 2 ematoma · 3 striscia scura · 4 buchini · 5 punta staccata; `pos` = distanza dalla base
//  SCHIENA = schiena con i cerotti del patch test, in cm: `gio` = giorno 0-4, `rea` = numero che reagisce (0-19, -1 nessuno), `sel` = numero evidenziato
const N = `#version 300 es
precision highp float;out vec4 o;uniform vec2 R;uniform float T;
#define ss smoothstep
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*1.7+p.y);}
vec2 h2(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.xx+a.yz)*a.zy);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
// voronoi: x = distanza dal bordo, y = distanza dal centro, z = numero della cella
vec3 vo(vec2 p,float j){vec2 n=floor(p),f=fract(p),mg,mr;float md=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),q=.5+(h2(n+g)-.5)*j,r=g+q-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}
  float e=8.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 g=mg+vec2(x,y),q=.5+(h2(n+g)-.5)*j,r=g+q-f;if(dot(mr-r,mr-r)>1e-5)e=min(e,dot(.5*(mr+r),normalize(r-mr)));}return vec3(e,sqrt(md),h1(n+mg+3.7));}
float g2(float x){return exp(-x*x);}
`;
export const LENTE = N + `uniform float H,pol,conf,fluo,luce;uniform vec2 Cx;
float pieghe(vec2 p){vec2 q=mat2(.86,.5,-.62,.78)*p;q+=.5*vec2(vn(p*.55),vn(p*.55+9.));vec2 u=q*vec2(1.9,3.);float w=.55+.45*vn(q*1.3);float a=vo(u,.85).x,b=vo(u*2.1+4.,.95).x;return -(g2(a/.12)*w+.42*g2(b/.14)*(1.-.5*w));}
void main(){float px=H/R.y;vec2 p=(gl_FragCoord.xy-.5*R)*px+Cx;
  // --- a occhio nudo
  float m1=fb(p*.13+3.),m2=fb(p*.9);vec3 c=mix(vec3(.80,.575,.465),vec3(.895,.705,.59),m1);c=mix(c,vec3(.85,.55,.47),.3*ss(.45,.8,fb(p*.3+20.)));c*=.95+.1*m2;
  float fam=ss(.22,.05,px)*(1.-.72*pol)*(1.-conf);float e=max(.02,px);float a0=pieghe(p),ax=pieghe(p+vec2(e,0)),ay=pieghe(p+vec2(0,e));vec2 gr=vec2(ax-a0,ay-a0)/e*.026*fam;vec3 n=normalize(vec3(-gr,1.));
  // il neo
  float an=atan(p.y,p.x),rr=length(p*vec2(1.,1.13)),d=rr-2.75-.34*sin(an*2.+.8)-.2*sin(an*3.)-.5*(fb(p*.8+5.)-.5),m=ss(.62,-.55,d);vec2 up=p/max(rr,.01);n=normalize(n+vec3(up*.34*g2((d+.7)/.9)*(1.-pol),0.));
  float lz=dot(n,normalize(vec3(-.55,.6,.8)));vec3 v=c*(.36+.8*lz);v+=vec3(1.,.95,.9)*pow(max(0.,dot(n,normalize(vec3(-.3,.34,1.)))),70.)*.17*(1.-pol)*fam*(.4+m2);v*=1.+.085*a0*fam;
  vec3 br=mix(vec3(.47,.27,.18),vec3(.32,.17,.115),ss(.2,-2.2,d)*.7+.4*(m2-.4));v=mix(v,br*(.4+.78*lz),m*.93*(1.-pol));
  // peli sottili
  for(int i=0;i<9;i++){float f=float(i);vec2 b=vec2(h1(vec2(f,1.)),h1(vec2(f,2.)))*vec2(44.,30.)-vec2(22.,15.);if(length(b)<4.6)b*=2.4;float w=1.1+.5*h1(vec2(f,3.));vec2 q=mat2(cos(w),-sin(w),sin(w),cos(w))*(p-b);float L=4.6+3.*h1(vec2(f,4.)),k=clamp(q.x/L,0.,1.);float dd=abs(q.y-.9*k*k*L*.22)+step(q.x,0.)*9.+step(L,q.x)*9.;float wd=.045*(1.-k*.8)+px*.6;v=mix(v,vec3(.22,.13,.09),ss(wd,wd*.3,dd)*min(1.,.05/px*.9)*.8*(1.-conf));}
  // --- con il dermatoscopio: la rete
  float lim=ss(.75,-.75,d);vec2 q=p*3.9;q+=.42*vec2(vn(p*3.),vn(p*3.+7.));vec3 r=vo(q,.72);float ln=g2(r.x/(.14+.09*vn(p*1.7+2.)));float cen=ss(-.7,-2.6,d);
  vec3 sk=mix(vec3(.90,.70,.60),vec3(.86,.60,.52),fb(p*1.1+4.));sk*=.97+.06*vn(p*30.);sk=mix(sk,vec3(.82,.42,.38),.22*g2((fb(p*1.1+31.)-.5)/.016)*(1.-lim));sk*=1.+.1*a0*(1.-lim*.6);
  vec3 de=mix(sk,vec3(.72,.47,.33),lim*.82);de=mix(de,vec3(.33,.175,.115),lim*ln*(.9-.25*cen));de=mix(de,vec3(.46,.265,.18),cen*.6*(.55+.6*fb(p*2.)));vec3 gl=vo(p*2.6+11.,.9);de=mix(de,vec3(.25,.125,.09),lim*ss(.26,.07,gl.y+.12*(vn(p*7.)-.5))*step(.66,gl.z)*(.35+.6*ss(-.2,-1.5,d)));de*=.94+.12*vn(p*9.);
  float ombra=ss(.55,1.,length((gl_FragCoord.xy-.5*R)/R.y));v=mix(v,de*(1.08-.2*ombra),pol);
  // --- le cellule (0,018 mm)
  float vic=ss(.0052,.0016,px)*max(conf,.0001);vec2 cq=p*54.;cq+=.3*vec2(vn(p*40.),vn(p*40.+3.));vec3 k=vo(cq,.78);float gra=vn(p*420.),gr2=vn(p*900.);
  float anello=ss(.36,.05,r.x)*lim;float bor=g2(k.x/.075),nuc=ss(.27,.19,k.y*(1.+.25*vn(p*160.)));
  vec3 fo=vec3(.30,.285,.275)*(.62+.5*gra)+bor*vec3(.60,.57,.54)*(.62+.55*gr2)-nuc*.17;fo+=anello*vec3(.42,.36,.29)*(.35+.65*k.z)*(1.-.5*nuc)*(.6+.6*gra);fo*=.62+.5*fb(p*7.);
  float pap=ss(.42,.6,r.x)*lim*.0;fo=mix(fo,vec3(.09,.08,.085)+.16*gra,pap);
  vec3 lon=vec3(.34,.29,.25)*(.5+.5*fb(p*12.))+anello*vec3(.44,.36,.28)*(.7+.5*vn(p*70.));v=mix(v,mix(lon,fo,ss(.0052,.0016,px)),conf);
  // --- luce blu: gli anticorpi si accendono tra una cellula e l'altra
  float acc=g2(k.x/.052)*(.45+.75*gr2)*(.7+.5*vn(p*60.));float alo=exp(-k.x*7.5);vec3 f=vec3(.004,.022,.026)+vec3(.02,.075,.05)*gra*(1.-nuc)+vec3(.10,.95,.42)*acc*1.05+vec3(.03,.34,.17)*alo*.62;f+=vec3(.75,1.,.7)*pow(acc,3.)*.45;f*=.72+.55*vn(p*14.+1.);v=mix(v,f,fluo);
  v*=luce;v+=(h1(gl_FragCoord.xy+fract(T)*61.)-.5)*.022*(.4+conf);o=vec4(pow(max(v,0.),vec3(.97)),1.);}`;
export const FLUO = N + `uniform float tipo,tipo2,mx,blu,bolla,alt;
float giu(float x){return 176.+26.*sin(x*.041+.6)*sin(x*.0163+1.2)+15.*sin(x*.071+2.)+5.*vn(vec2(x*.08,3.));}
vec3 pelle(vec2 p,float px,int t,float B){float j0=giu(p.x);float gob=B*exp(-pow((p.x-300.)/112.,4.));float lif=(t==1?46.:t==2?66.:0.)*gob;j0=mix(j0,186.+4.*vn(vec2(p.x*.05,1.)),gob*.75);float st=t==1?j0-15.:j0;float fl=step(st-lif,p.y)*step(p.y,st)*step(.5,lif);vec2 q=p;if(p.y<st-lif*.999)q.y+=lif;float j=j0,su=58.+5.*vn(vec2(p.x*.021,8.))+3.*sin(p.x*.03);
  float dj=j-q.y;bool epi=q.y<j&&q.y>su,cor=q.y<=su&&q.y>su-26.-5.*vn(vec2(p.x*.05,2.));float prof=clamp(dj/max(20.,j-su),0.,1.);
  // cellule: alte e strette alla base, piatte in superficie
  vec2 cs=vec2(q.x*.064,dj*.058+dj*dj*.00052);cs+=.3*vec2(vn(q*.03),vn(q*.03+5.));vec3 k=vo(cs,.72);float gra=vn(q*.55),gr2=vn(q*1.3);float nuc=ss(.29,.21,k.y);float bor=g2(k.x/.08);
  vec3 bi,bl;bl=vec3(.004,.018,.024);
  float fib=vn(vec2(q.x*.045+2.*vn(q*.02),q.y*.30+3.*vn(q*.017)));float fi2=vn(vec2(q.x*.09+fib*2.,q.y*.75));
  // derma
  bi=mix(vec3(.965,.80,.835),vec3(.90,.585,.68),ss(.3,.75,fib));bi=mix(bi,vec3(.99,.93,.94),ss(.62,.8,fi2)*.7);vec3 fz=vo(q*vec2(.028,.05)+30.,.95);bi=mix(bi,vec3(.40,.25,.52),ss(.13,.07,fz.y)*step(.35,fz.z)*.85);bl+=vec3(.012,.055,.045)*ss(.35,.8,fib)*(.5+.6*gra);
  // epidermide
  if(epi){bi=mix(vec3(.885,.62,.745),vec3(.93,.70,.77),prof);bi=mix(bi,vec3(.97,.86,.90),bor*.75);bi=mix(bi,mix(vec3(.36,.20,.50),vec3(.44,.27,.56),k.z),nuc*mix(.95,.55,prof));bi*=.95+.09*gra;if(dj<14.)bi=mix(bi,bi*vec3(.84,.76,.90),.6);bl=vec3(.004,.024,.026)+vec3(.006,.03,.022)*gra*(1.-nuc);}
  if(cor){float w=vn(vec2(q.x*.03,q.y*.55+2.*vn(q*.03)));bi=mix(vec3(.945,.71,.76),vec3(.995,.95,.955),ss(.35,.65,w));bl=vec3(.015,.07,.06)*(.4+w);}
  if(q.y<su-26.-5.*vn(vec2(p.x*.05,2.))){bi=vec3(.985,.982,.99);bl=vec3(.003,.010,.014);}
  // anticorpi
  vec3 ver=vec3(.10,.95,.42);float s=0.,al=0.;if(t==1&&epi){float w=1.-.55*prof;s=g2(k.x/.06)*(.4+.8*gr2)*w;al=exp(-k.x*6.)*.45*w;}
  if(t==2){float b=abs(q.y-j);float su2=lif>1.&&q.y>j-3.?.5:1.;s=g2(b/2.1)*(.8+.35*vn(q*.16))*su2;al=exp(-b*.13)*.42*su2;}
  if(t==3){float alto=ss(3.,-13.,giu(p.x)-mix(176.,170.,.5));vec3 z=vo(q*.27,.95);float b=q.y-j;s=ss(.36,.12,z.y)*step(.3,z.z)*ss(-2.,2.,b)*ss(22.,5.,b)*alto*1.25;al=alto*ss(-6.,2.,b)*ss(30.,4.,b)*.22;}
  if(t==4){vec3 z=vo(q*vec2(.3,.34),.95);float b=q.y-j;s=ss(.42,.14,z.y)*g2((b-2.5)/5.)*1.15;al=g2((b-2.)/9.)*.3;}
  bl+=ver*s+vec3(.03,.36,.18)*al+vec3(.7,1.,.65)*pow(s,3.)*.35;
  if(fl>.5){bi=vec3(.975,.945,.955)+.02*gra;float dd=min(st-p.y,p.y-(st-lif));vec3 z=vo(p*.052+5.,.95);if(t==1&&lif>20.){float r=ss(.24,.2,z.y)*step(.76,z.z);bi=mix(bi,vec3(.86,.60,.72),r);bi=mix(bi,vec3(.38,.21,.5),ss(.12,.09,z.y)*step(.76,z.z));bl=vec3(.003,.012,.016)+ver*g2((z.y-.22)/.025)*step(.76,z.z)*.8;}else bl=vec3(.003,.012,.016);bi=mix(bi,vec3(.93,.80,.85),ss(3.,0.,dd)*.7);}
  return mix(bi,bl*(.86+.3*vn(p*.05)),blu);}
void main(){float px=alt/R.y;vec2 p=vec2((gl_FragCoord.x-.5*R.x)*px+300.,(R.y-gl_FragCoord.y)*px-14.);vec3 c=pelle(p,px,int(tipo),bolla);if(mx>.002){float n=fb(p*.012);c=mix(c,pelle(p,px,int(tipo2),bolla),ss(n-.15,n+.15,mx*1.3-.15));}c+=(h1(gl_FragCoord.xy)-.5)*.02;o=vec4(c,1.);}`;
export const UNGHIA = N + `uniform float segno,pos,alt,cy;uniform vec3 fondo;
float cap(vec2 p,float w,float y0,float y1,float k){vec2 q=vec2(abs(p.x),p.y);float r=w;float c=y1-r*k;if(q.y<c)return q.x-w;vec2 e=vec2(q.x,(q.y-c)/k);return length(e)-r;}
void main(){float px=alt/R.y;vec2 p=vec2((gl_FragCoord.x-.5*R.x)*px,(gl_FragCoord.y-.5*R.y)*px+cy);vec3 c=fondo;
  float w=8.7+.55*ss(-2.,-11.,p.y)-.25*g2((p.y-1.)/3.)+.12*sin(p.y*.5);float d=cap(p,w,-40.,16.2,.92);float sh=ss(3.4,-1.,cap(p-vec2(.9,-.9),w,-40.,16.2,.92));c*=1.-.20*sh*step(0.,d);
  if(d<px*1.5){float u=clamp(-d/w,0.,1.);float zz=sqrt(max(0.,1.-pow(1.-u,2.4)));vec3 sk=mix(vec3(.80,.50,.41),vec3(.925,.705,.60),zz);sk=mix(sk,vec3(.90,.545,.475),.55*ss(9.,15.5,p.y)*zz);float ru=vn(p*vec2(1.2,2.7)),r2=fb(p*vec2(2.2,3.4));sk*=.94+.12*r2;
    // pieghe della nocca e della cuticola
    float no=0.;for(int i=0;i<5;i++){float f=float(i);float y=-8.2-f*1.05+.75*sin(p.x*.22+f)-.02*p.x*p.x*(f-2.)*.6;no+=g2((p.y-y)/.16)*(1.-ss(3.,7.6,abs(p.x)));}sk*=1.-.2*no;
    vec3 col=sk;
    // lamina: base a 0, bordo a 12, punta fino a 13.6
    float lb=.055*p.x*p.x;float nx=abs(p.x)/6.35;float yb=lb*1.0-.15;vec2 nq=vec2(abs(p.x)*(1.+.012*(6.-p.y)*ss(6.,0.,p.y)),p.y-6.6);float nr=nq.y>0.?4.6:4.3;vec2 nd=vec2(nq.x,abs(nq.y))-vec2(6.3,7.)+nr;float dn=length(max(nd,0.))+min(max(nd.x,nd.y),0.)-nr;yb=p.y+dn;float bs=ss(1.7,0.,abs(dn+.0))*step(0.,dn);col=mix(col,sk*vec3(.86,.72,.68),bs*.55);col+=vec3(.05,.03,.025)*g2((dn-1.1)/.5)*ss(6.,-1.,p.y);
    float in1=ss(px,-px,dn);if(in1>0.){vec2 q=p;float cur=sqrt(max(0.,1.-nx*nx*.86));vec3 bed=mix(vec3(.86,.50,.47),vec3(.945,.665,.62),cur);bed*=.97+.05*vn(vec2(p.x*3.4,p.y*.3));float bo=12.-.045*p.x*p.x;bed=mix(bed,vec3(.90,.52,.47),.4*g2((p.y-bo+.75)/.45));
      float lu=ss(.5,-.35,length((p-vec2(0.,-1.1))*vec2(.86,1.))-4.);bed=mix(bed,vec3(.965,.855,.83),lu*.8);float fr=ss(-.18,.18,p.y-bo+.12*sin(p.x*2.1));vec3 bi=vec3(.965,.945,.915)*(.86+.14*cur);
      float hg=0.;int s=int(segno+.5);float yp=pos+lb*.82;
      if(s==5){float lim=12.-4.6-1.1*sin(p.x*.8+1.)-.7*vn(vec2(p.x*.7,2.))-.09*p.x*p.x*.4;float t=ss(-.2,.35,p.y-lim);bed=mix(bed,mix(vec3(.93,.86,.66),vec3(.86,.76,.50),vn(p*vec2(.6,1.1)))*(.86+.14*cur),t*.95);bed=mix(bed,vec3(.86,.55,.47),.6*g2((p.y-lim+.25)/.28));bi=mix(bi,vec3(.90,.83,.62),.8);}
      vec3 la=mix(bed,bi,fr);
      if(s==0){hg=-1.05*g2((p.y-yp)/.34)+.35*g2((p.y-yp-.85)/.4);la*=1.-.16*g2((p.y-yp)/.32);}
      if(s==1){for(int i=0;i<4;i++){float f=float(i);vec2 b=vec2(-3.1+f*1.95+.5*sin(f*5.),yp-.3*f*(f-3.)*.5-.35*step(1.5,f));float r=length((p-b)*vec2(.8,1.25))-.34-.22*h1(vec2(f,2.));la=mix(la,vec3(.985,.97,.955),ss(.2,-.12,r+.16*(vn(p*3.)-.5))*.92);}}
      if(s==2){float r=length((p-vec2(.7,yp))*vec2(.62,1.))-1.35+1.1*(fb(p*.75+4.)-.5);la=mix(la,mix(vec3(.23,.05,.08),vec3(.42,.12,.13),vn(p*1.6)),ss(.28,-.35,r)*.95);la=mix(la,vec3(.62,.24,.20),.5*g2((r-.1)/.22));}
      if(s==3){float r=abs(p.x-1.5+.05*sin(p.y*.4));la=mix(la,mix(vec3(.30,.19,.13),vec3(.44,.29,.20),vn(vec2(p.x*9.,p.y*.4))),ss(1.02,.78,r)*.88);}
      if(s==4){for(int i=0;i<24;i++){float f=float(i);vec2 b=vec2(-4.7+9.4*h1(vec2(f,5.)),1.2+10.*h1(vec2(f,9.)));float r=length(p-b)-.13-.1*h1(vec2(f,1.));hg-=.9*ss(.16,-.05,r);la*=1.-.24*ss(.14,-.06,r);}}
      // luce
      float gx=0.;{float e=.07;float a=-1.05*g2((p.y+e-yp)/.34)+.35*g2((p.y+e-yp-.85)/.4),b=-1.05*g2((p.y-e-yp)/.34)+.35*g2((p.y-e-yp-.85)/.4);if(s==0)gx=(a-b)/(2.*e);}
      vec3 n=normalize(vec3(p.x/6.6*.95+.05*(vn(vec2(p.x*4.,3.))-.5),-.12-gx*.34+.05*(p.y-7.),1.));float sp=pow(max(0.,dot(n,normalize(vec3(-.42,.10,1.)))),150.),s2=pow(max(0.,dot(n,normalize(vec3(-.30,.14,1.)))),16.);la*=.90+.13*n.z;la+=vec3(1.)*(sp*.5+s2*.10)*(1.+hg*.3);if(s==4)la-=.1*max(0.,-hg);
      la*=1.-.33*ss(-.55,0.,dn)*ss(9.,3.,p.y);col=mix(col,la,in1);
      // cuticola
      float cu=-dn+max(0.,p.y-2.6)*2.;col=mix(col,vec3(.93,.70,.63),ss(.42,.05,cu)*.8*ss(6.3,5.2,abs(p.x)));}
    col*=.97+.06*vn(p*22.);c=mix(c,col,ss(px*1.2,-px*1.2,d));}
  c+=(h1(gl_FragCoord.xy)-.5)*.014;o=vec4(c,1.);}`;
export const SCHIENA = N + `uniform float gio,rea,sel,alt,forza;
float bsd(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float rilievo(vec2 p){float a=sqrt(p.x*p.x+2.2)-.9;float h=-.4*g2(p.x/2.2)*(.7+.3*ss(-10.,8.,p.y));h+=.42*g2((a-3.4)/3.);h+=.95*g2((a-10.5-.12*(p.y-2.))/3.4)*ss(-9.,-1.,p.y)*ss(13.,5.,p.y);h-=.16*g2((a-7.6-.16*p.y)/2.4)*ss(-9.,-1.,p.y)*ss(9.,1.,p.y);h+=.07*g2(p.x/.7)*(.5+.5*cos(p.y*2.05));h-=a*a*.012;return h;}
vec2 pos(float i){float c=floor(i/5.),r=mod(i,5.);return vec2((c<1.5?-7.35:2.95)+mod(c,2.)*2.2+(c<1.5?0.:2.2),5.2-r*2.35);}
void main(){float px=alt/R.y;vec2 p=(gl_FragCoord.xy-.5*R)*px;float e=.12;float h=rilievo(p);vec3 n=normalize(vec3(-(rilievo(p+vec2(e,0))-h)/e,-(rilievo(p+vec2(0,e))-h)/e,2.6));
  float m=fb(p*.35+2.);vec3 c=mix(vec3(.83,.60,.485),vec3(.90,.70,.585),m);c=mix(c,vec3(.86,.57,.49),.22*fb(p*.18+9.));c*=.965+.07*vn(p*9.);for(int i=0;i<7;i++){float f=float(i);vec2 b=vec2(h1(vec2(f,3.)),h1(vec2(f,7.)))*vec2(26.,17.)-vec2(13.,8.5);c=mix(c,vec3(.42,.25,.17),ss(.11,.05,length(p-b)+.03*vn(p*12.))*.8);}
  float in0=ss(1.6,1.95,gio);
  // segni sulla pelle dopo aver tolto i cerotti
  for(int s=0;s<2;s++){vec2 ce=vec2(s==0?-6.25:6.25,.5);float r=bsd(p-ce,vec2(2.55,6.55),.35);c=mix(c,vec3(.87,.545,.47),in0*ss(4.,2.1,gio)*.24*ss(.12,-.12,r));}
  float bump=0.;for(int i=0;i<20;i++){float f=float(i);vec2 b=pos(f);vec2 q=p-b;float r=length(q);if(r>1.6)continue;float orma=g2((r-.44)/.055);c=mix(c,vec3(.80,.47,.40),in0*orma*.42*ss(4.6,2.,gio));
    if(abs(f-rea)<.5){float a=forza*(ss(1.7,2.3,gio)*.42+.58*ss(2.3,3.9,gio));float no=fb(q*3.2+f);float z=r-.42-.44*a*(no+.1);c=mix(c,vec3(.80,.27,.235),ss(.34,-.24,z)*a*.94);vec3 v=vo(q*7.5,.9);float ve=ss(.36,.14,v.y)*ss(.5,.25,r)*a*ss(2.4,3.8,gio);bump+=ve;c=mix(c,vec3(.94,.55,.47),ve*.62);c+=vec3(.5)*ve*ss(.2,.05,length(fract(q*7.5)-.4))*.0;}
    else if(abs(f-13.)<.5){c=mix(c,vec3(.86,.44,.38),ss(.55,.2,r)*in0*.42*ss(3.4,2.2,gio));}}
  float lz=dot(n,normalize(vec3(-.5,.42,.86)));c*=.42+.72*lz;c+=vec3(1.,.93,.86)*pow(max(0.,dot(n,normalize(vec3(-.3,.3,1.)))),26.)*.10;c+=bump*.06;
  // cerotti
  float via=ss(1.5,1.9,gio);for(int s=0;s<2;s++){vec2 ce=vec2(s==0?-6.25:6.25,.5);vec2 q=p-ce;q.y-=via*0.;float bo=-6.9+14.*via;float r=bsd(q,vec2(2.55,6.55),.35);float su=ss(-.05,.05,q.y-bo);float t=ss(px,-px,r)*su;float so=ss(.5,-.1,bsd(q-vec2(.12,-.16),vec2(2.55,6.55),.35))*su*(1.-t);c*=1.-.22*so;vec3 ta=vec3(.955,.935,.91)*(.93+.05*vn(q*vec2(14.,14.)))*(.62+.44*lz);
    for(int i=0;i<10;i++){vec2 b=pos(float(i+s*10));float rr=length(p-b);ta=mix(ta,ta*.90,ss(.62,.5,rr));ta*=1.-.13*g2((rr-.58)/.07);ta+=.05*g2((rr-.66)/.06);}
    float piega=g2((q.y-bo)/.35)*ss(.02,.2,via)*ss(1.,.95,via);ta=mix(ta,vec3(.99),piega*.8);c=mix(c,ta,t);}
  if(sel>-.5){float r=abs(length(p-pos(sel))-.98);c=mix(c,vec3(.16,.295,.50),ss(.075+px,.075-px,r));}
  c+=(h1(gl_FragCoord.xy)-.5)*.014;o=vec4(c,1.);}`;
/** centro della cella n (0-19) in cm, per i numeri e per il tocco */
export const cella = (i: number): [number, number] => { const c = Math.floor(i / 5), r = i % 5; return [(c < 2 ? -7.35 + (c % 2) * 2.2 : 2.95 + 2.2 + (c % 2) * 2.2), 5.2 - r * 2.35]; };
