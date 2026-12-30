// La pelle a occhio nudo e con il dermatoscopio (WebGL2, tutto generato dal codice, si usa con la classe Ottica di ottica.ts). Riusabile per altri dermatologi.
// Misure in millimetri. Otto macchie: 0 neo, 1 cheratosi seborroica, 2 angioma, 3 dermatofibroma, 4 carcinoma basocellulare, 5 melanoma, 6 neo blu, 7 lentigo solare.
//  - SGUARDO: V = centro e altezza inquadrata, W = sfondo sfocato 0/1, luminosità, quanto le lenti sono fuori fuoco 0-1 · N[i] = x, y, raggio · K[i] = tipo · Q = quante
//    due lenti: L1/L2 = centro e raggio (in altezze) · A1/A2 = punto guardato e mm di raggio · B1/B2 = dermatoscopio 0-1, vista (0 pelle, 1 sezione, 2 colore dall'alto), profondità o conteggio 0-1
//  - FOTO: la stessa pelle fotografata con un telefono. V · S = sfocatura mm, mosso mm, flash · G = moneta, luce calda, ombra
//  - TATUAGGIO: maschera RGBA (nero, rosso, verde, giallo) · I = quanto resta di nero, rosso, verde · J = quanto resta di giallo, imbianchimento 0-1, x del laser
const TESTA = `#version 300 es
precision highp float;out vec4 o;uniform vec2 R;uniform float T;
#define ss smoothstep
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.54+vn(p*2.07+3.1)*.28+vn(p*4.3+9.7)*.18;}
vec2 wa(vec2 p){return vec2(fb(p),fb(p+17.3))-.5;}
vec4 vor(vec2 x){vec2 n=floor(x),f=fract(x),g0=vec2(0),r0=vec2(0);float a=9.,b=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),r=g+.5+(h2(n+g)-.5)*.86-f;float d=dot(r,r);if(d<a){b=a;a=d;g0=n+g;r0=r;}else if(d<b)b=d;}return vec4(sqrt(a),sqrt(b)-sqrt(a),h1(g0+7.),h1(g0+31.));}
float bordo(vec2 p,float r,float irr,float f,float s){vec2 a=p/max(.001,length(p));return length(p)-r*(1.+irr*2.*(fb(a*f+s)-.5));}
float ramo(vec2 p,float w){return ss(w,.0,abs(vn(p)-.5));}
// pelle sana
vec3 pelle(vec2 p,float dm,float glo){float m=fb(p*.05),m2=fb(p*.32);vec3 a=mix(vec3(.945,.755,.65),vec3(.885,.655,.555),ss(.3,.75,m)*.6+.3*m2),b=mix(vec3(.955,.76,.68),vec3(.92,.66,.585),.5*m+.5*m2);vec3 c=mix(a,b,dm);
  vec2 pw=p+wa(p*1.6)*.55;vec4 v=vor(pw*vec2(1.05,1.55)+wa(p*.5)*1.1);float li=ss(.24,.0,v.y)*(.35+.65*vn(p*.8+6.));vec4 w=vor(pw*2.9);float l2=ss(.2,.0,w.y);
  c*=1.-(.062*li+.03*l2)*(1.-.55*dm);c*=.985+.03*vn(p*7.);c+=(1.-dm)*.035*(1.-v.x)*glo;
  float red=ramo(p*.42+5.,.05)*ss(.5,.75,vn(p*.12+2.));c=mix(c,vec3(.80,.36,.34),.16*red*(.4+.6*dm));
  vec4 fo=vor(p*.33+4.);float d=fo.x/.33;c=mix(c,vec3(.80,.55,.44),.5*ss(.34,.12,d)*step(.4,fo.z));
  float sp=ss(.45,.85,fb(p*.045+vec2(3.,1.)));c+=(1.-dm)*glo*vec3(1.,.97,.93)*(.20*sp*(1.-li)*(.45+.55*vn(p*5.)));return c;}
float pelo(vec2 p){vec2 q=p/15.,n=floor(q);float k=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=n+vec2(i,j),h=h2(g+3.);if(h.x>.42)continue;vec2 r=p-(g+h2(g))*15.;float a=.5+h.y*.8;r=mat2(cos(a),-sin(a),sin(a),cos(a))*r;float L=8.+7.*h.x;r.y-=r.x*r.x*.032;float t=clamp(r.x/L,0.,1.);float w=.012+.062*pow(1.-t,.6);k=max(k,ss(w,w*.45,abs(r.y))*step(0.,r.x)*step(r.x,L));}return k;}
// macchie: colore e quanto coprono
vec4 mac(vec2 p,float r,int k,float dm){float d,a;vec3 n=vec3(.5),e=vec3(.5);float al=1.;vec2 s=vec2(r*3.1+float(k)*5.);vec2 q=p+s*7.;
  if(k==0){d=bordo(p*vec2(1.,1.14),r,.06,1.6,3.);al=ss(.42,-.5,d);float z=clamp(-d/r,0.,1.);n=mix(vec3(.63,.40,.27),vec3(.44,.255,.165),ss(.1,.8,z)*.75+.25*fb(q));
    vec4 v=vor(q*3.1+wa(q*.6)*.7+wa(q*3.4)*.45);float re=ss(.34,.02,v.y)*(1.-.75*ss(.35,.75,z));e=mix(vec3(.80,.58,.43),vec3(.62,.40,.27),ss(.0,.9,z));e=mix(e,vec3(.37,.20,.12),re*.92*ss(-.1,.25,z+.12));vec4 g=vor(q*2.3+9.);e=mix(e,vec3(.36,.20,.13),ss(.36,.2,g.x)*ss(.4,.75,z)*step(.35,g.z)*.8);}
  else if(k==1){d=bordo(p*vec2(1.12,.98),r,.10,2.1,8.);al=ss(.10,-.16,d);float f=fb(q*.9);n=mix(vec3(.47,.315,.215),vec3(.29,.185,.125),f);n*=.86+.28*vn(q*3.2);n+=.09*ss(.0,-.6,d)*ss(-.9,-.3,d);
    e=mix(vec3(.66,.50,.36),vec3(.44,.31,.235),ss(.3,.7,fb(q*.5+2.)));float fi=ramo(q*.62+wa(q*.8),.075);e=mix(e,vec3(.27,.165,.11),.75*fi);vec4 v=vor(q*.95+3.);e=mix(e,vec3(.20,.115,.07),ss(.30,.17,v.x)*step(.62,v.z));vec4 w=vor(q*1.35+11.);float mi=ss(.20,.03,w.x)*step(.58,w.z);e=mix(e,vec3(.99,.94,.80),mi*.95);}
  else if(k==2){d=bordo(p,r,.05,1.5,2.);al=ss(.09,-.12,d);n=mix(vec3(.66,.13,.16),vec3(.44,.06,.11),ss(.0,-r,d)*.8);n+=.25*ss(.4,.0,length(p-vec2(-.3,.35)*r)/r);
    vec4 v=vor(q*1.55+wa(q)*.4);e=mix(mix(vec3(.80,.17,.19),vec3(.42,.07,.20),v.z),vec3(.94,.72,.70),ss(.20,.05,v.y)*.85);e*=.9+.2*ss(.6,.1,v.x);}
  else if(k==3){d=bordo(p,r,.06,1.3,4.);al=ss(.8,-.9,d);float z=length(p)/r;n=mix(vec3(.66,.43,.345),vec3(.55,.33,.26),ss(1.,.2,z));vec4 v=vor(q*3.2+wa(q*.6)*.6+wa(q*3.4)*.45);float re=ss(.3,.02,v.y);e=mix(vec3(.84,.63,.50),vec3(.60,.39,.28),re*.8*ss(.35,.65,z)*ss(1.05,.75,z));vec4 w=vor(q*1.2+5.);e=mix(e,mix(vec3(.985,.91,.88),vec3(.93,.76,.73),ss(.12,.4,w.y)*.7),ss(.62,.30,z+.12*(fb(q)-.5)));}
  else if(k==4){d=bordo(p*vec2(1.,1.1),r,.07,1.6,6.);al=ss(.35,-.4,d);float z=length(p)/r;n=mix(vec3(.93,.66,.60),vec3(.86,.50,.46),ss(.4,.95,z)*.55);n+=.10*ss(.62,.8,z)*ss(1.02,.86,z);n=mix(n,vec3(.55,.22,.17),.7*ss(.24,.1,length(p-vec2(.12,-.1)*r)/r));n=mix(n,vec3(.80,.32,.33),.35*ramo(q*.8,.06));
    e=mix(vec3(.955,.75,.71),vec3(.93,.64,.61),fb(q*.7));for(int i=0;i<5;i++){float t=float(i)*1.31+.6;vec2 c=vec2(cos(t),sin(t))*r*(.42+.16*sin(t*3.));vec2 g=(p-c)*mat2(cos(t),-sin(t),sin(t),cos(t));e=mix(e,vec3(.40,.43,.57),.88*ss(1.15,.75,length(g/vec2(r*.17,r*.10))+.25*(vn(q*2.)-.5)));}
    vec2 u=q*.36+wa(q*.55)*.9;float ve=ss(.030,.006,abs(vn(u*1.25)-.5));vec2 u2=q*1.05+wa(q*1.1)*.9;float v2=ss(.045,.01,abs(vn(u2)-.5))*ss(.30,.08,abs(vn(u*1.25)-.5));e=mix(e,vec3(.76,.10,.14),max(ve,.8*v2)*.95);e=mix(e,vec3(.50,.17,.10),.9*ss(.26,.14,length(p-vec2(.12,-.1)*r)/r));}
  else if(k==5){vec2 a0=p/max(.001,length(p));float an=atan(p.y,p.x);d=bordo(p*vec2(.88,1.12),r,.17,1.9,11.);float lato=ss(-.2,.9,a0.x*.8+a0.y*.6);float rg=ss(.55,.95,vn(vec2(an*7.5,3.)))*lato;d-=dm*rg*.62;al=ss(.2,-.26,d);float z1=fb(q*.42+wa(q*.4)*1.4),z2=fb(q*.36+21.);n=mix(vec3(.47,.29,.195),vec3(.285,.17,.12),ss(.40,.66,z1));n=mix(n,vec3(.58,.37,.27),.6*ss(.52,.70,z2));
    vec2 qw=q+wa(q*.55)*1.2;vec4 v=vor(qw*1.95);float w=.16+.34*fb(q*.8+5.);float re=ss(w,w*.3,v.y);e=mix(vec3(.74,.50,.37),vec3(.50,.31,.21),ss(.3,.7,z2));e=mix(e,vec3(.20,.105,.075),re*.95*ss(.62,.42,z1+.1*lato));e=mix(e,vec3(.12,.07,.075),ss(.50,.60,z1)*.94);
    float ve=ss(.45,.8,1.-length(p-vec2(-.20,.12)*r)/(r*1.05)+.35*(z2-.5));e=mix(e,mix(vec3(.66,.70,.80),vec3(.42,.47,.60),fb(q*1.1)),.90*ve);float de=ss(.35,.75,1.-length(p-vec2(.38,-.44)*r)/(r*.9)+.3*(z2-.5));vec4 v3=vor(q*2.5+3.+wa(q*2.6)*.7);e=mix(e,mix(vec3(.45,.27,.19),vec3(.95,.84,.78),ss(.28,.10,v3.y)),de*.9);
    vec4 g=vor(q*1.8+13.);e=mix(e,vec3(.10,.055,.055),ss(.24,.12,g.x)*step(.70,g.z)*.95);e=mix(e,vec3(.17,.09,.07),dm*ss(.02,.35,rg)*ss(-.5,.1,d)*.85);}
  else if(k==6){d=bordo(p,r,.04,1.3,9.);al=ss(.35,-.4,d);n=mix(vec3(.43,.44,.50),vec3(.27,.29,.36),ss(.2,-r*.7,d));e=mix(vec3(.58,.62,.70),vec3(.36,.43,.55),ss(.2,-r*.6,d));e+=.05*(fb(q)-.5);}
  else{vec2 a0=p/max(.001,length(p));d=bordo(p*vec2(.95,1.1),r,.13,2.4,14.);float mo=ss(.52,.72,vn(a0*5.+2.))*.9;d+=mo;al=ss(.14,-.2,d);n=mix(vec3(.765,.555,.40),vec3(.66,.445,.30),fb(q*.6));vec2 u=q+wa(q*.35)*3.2;float im=.5+.5*sin((u.x+u.y*.55)*7.);e=mix(vec3(.83,.63,.465),vec3(.59,.395,.265),im*.72);e=mix(e,vec3(.70,.49,.34),.35);}
  vec3 c=mix(n,e,dm);return vec4(c,al);}
uniform vec3 N[8];uniform float K[8];uniform float Q;uniform vec3 V;
vec3 scena(vec2 p,float dm,float glo){vec3 c=pelle(p,dm,glo);for(int i=0;i<8;i++){if(float(i)>=Q)break;vec2 d=p-N[i].xy;if(length(d)>N[i].z*1.7)continue;vec4 m=mac(d,N[i].z,int(K[i]+.5),dm);vec4 v=vor(p*vec2(1.15,1.5)+wa(p*.5)*1.1);vec3 k=m.rgb*(1.-.10*ss(.16,.0,v.y)*(1.-dm));if(dm<.99)k+=(1.-dm)*glo*.10*ss(.45,.85,fb(p*.045+vec2(3.,1.)))*(1.-ss(.16,.0,v.y))*vn(p*5.);c=mix(c,k,m.a);}
  c=mix(c,vec3(.17,.10,.07),pelo(p)*.72);return c;}
vec3 sfoc(vec2 p){float m=fb(p*.05);vec3 c=mix(vec3(.93,.735,.63),vec3(.875,.64,.54),ss(.3,.75,m)*.7);for(int i=0;i<8;i++){if(float(i)>=Q)break;vec2 d=p-N[i].xy;float r=N[i].z;if(length(d)>r*3.)continue;int k=int(K[i]+.5);vec3 b=k==2?vec3(.62,.16,.18):k==4?vec3(.88,.58,.53):k==6?vec3(.36,.38,.45):k==7?vec3(.72,.50,.36):k==3?vec3(.62,.39,.31):k==5?vec3(.34,.21,.16):k==1?vec3(.40,.27,.19):vec3(.52,.32,.22);c=mix(c,b,.88*ss(r*1.55,r*.35,length(d)));}
  return c+.08*ss(.45,.85,fb(p*.045+vec2(3.,1.)));}
`;
export const SGUARDO = TESTA + `uniform vec3 W,L1,L2,A1,A2,B1,B2;
// la pelle tagliata: il pigmento e' sempre marrone, cambia la profondita'
vec3 sezione(vec2 q,float u){float y=q.y,x=q.x*3.;float su=.46+.018*sin(x*3.)+.012*sin(x*7.3+1.);float co=su-.045-.01*vn(vec2(x*9.,1.)),ep=su-.17-.085*pow(.5+.5*sin(x*4.6+.8*sin(x*1.7)),1.4),pa=ep-.17,gr=-.70+.07*sin(x*1.7)+.05*sin(x*3.9+2.);
  vec3 c=vec3(.90,.965,.955);if(y<su){c=mix(vec3(.965,.86,.74),vec3(.90,.74,.60),ss(.35,.65,vn(vec2(x*3.,y*90.))));}
  if(y<co){vec4 v=vor(vec2(x*5.,y*15.));c=mix(vec3(.93,.70,.62),vec3(.83,.54,.49),ss(.22,.05,v.y)*.55);c=mix(c,vec3(.62,.34,.40),ss(.30,.16,v.x)*.6);c=mix(c,vec3(.72,.44,.40),.5*ss(.05,.0,y-ep));}
  if(y<ep){float f=.5+.5*sin((y*38.+wa(vec2(x*.9,y*3.)).x*16.+x*1.2));c=mix(vec3(.975,.815,.77),vec3(.94,.71,.675),f*(.35+.55*ss(ep,pa,y)));float ve=ss(.030,.008,abs(vn(vec2(x*1.5,y*4.)+wa(vec2(x,y*2.))*.8)-.5))*ss(ep,ep-.1,y);c=mix(c,vec3(.80,.24,.25),.6*ve);}
  if(y<gr){vec4 v=vor(vec2(x*1.6,y*5.)+wa(vec2(x,y*3.))*.3);c=mix(vec3(.985,.86,.56),vec3(.95,.74,.42),ss(.14,.02,v.y));}
  float yc=mix(su-.04,-.46,pow(u,.85));vec2 g=(q-vec2(0.,yc))/vec2(.40,.085+.05*ss(0.,.6,u));float m=1.-length(g);vec4 v=vor(vec2(q.x*17.,q.y*17.));float ce=ss(-.12,.22,m+.5*(v.z-.5))*ss(.50,.36,v.x);if(y<su)c=mix(c,mix(vec3(.36,.19,.11),vec3(.20,.10,.06),v.w),ce*.96);
  float ra=ss(.9,.0,abs(q.x)/.40);if(y>su)c=mix(c,vec3(1.,.93,.62),.55*ss(.35,.0,abs(fract(q.x*6.+.5)-.5)-.02)*step(abs(q.x),.42)*ss(.98,.6,y));return c;}
vec3 dallalto(vec2 q,float u){vec2 p=q*5.;vec3 c=pelle(p+40.,1.,0.);float d=bordo(p,2.1,.05,1.5,3.),b=.08+1.25*u;vec3 k=mix(vec3(.10,.06,.055),vec3(.42,.24,.15),ss(.0,.26,u));k=mix(k,vec3(.47,.44,.46),ss(.30,.52,u));k=mix(k,vec3(.40,.50,.67),ss(.62,.95,u));vec4 v=vor(p*3.1+wa(p*.6)*.7);float re=ss(.28,.05,v.y)*ss(.05,.2,u)*ss(.45,.28,u);k=mix(k,vec3(.27,.14,.09),re*.8);k=mix(k,vec3(.75,.56,.42),(1.-re)*.45*ss(.08,.2,u)*ss(.45,.28,u));return mix(c,k,ss(b,-b,d)*(1.-.12*u));}
vec3 conta(vec2 p,vec3 c,float f){vec2 g=floor(p/.13)*.13+.065;vec2 e=N[0].xy;for(int i=1;i<8;i++){if(float(i)>=Q)break;if(length(p-N[i].xy)<length(p-e))e=N[i].xy;}float r=0.;int k=0;for(int i=0;i<8;i++){if(float(i)>=Q)break;if(e==N[i].xy){r=N[i].z;k=int(K[i]+.5);}}vec4 m=mac(g-e,r,k,1.);float l=dot(m.rgb,vec3(.3,.59,.11)),bl=m.b-m.r;float s=step((g.x-e.x)/(r*1.3),f*2.2-1.1);vec2 h=abs(p-g);float qd=step(max(h.x,h.y),.05);if(m.a>.6&&s>.5){if(bl>.04)c=mix(c,vec3(.10,.86,.93),qd*.95);else if(l<.23)c=mix(c,vec3(1.,.90,.10),qd*.95);}
  float li=ss(.09,.03,abs((p.x-e.x)-(f*2.2-1.1)*r*1.3))*step(f,.985)*step(.01,f);c=mix(c,vec3(1.),li*.9);float bo=bordo((p-e)*vec2(.88,1.12),r,.17,1.9,11.);if(k==5)c=mix(c,vec3(1.),ss(.07,.02,abs(bo-.35))*step(.98,f)*step(.5,fract(atan(p.y-e.y,p.x-e.x)*7.)));return c;}
vec3 lente(vec2 q,vec3 A,vec3 B,vec3 bg){float r=length(q);vec3 c;if(B.y>1.5)c=dallalto(q,B.z);else if(B.y>.5)c=sezione(q,B.z);else{vec2 p=A.xy+q*A.z*(1.-.05*r*r);c=scena(p,B.x,1.);if(B.z>.001)c=conta(p,c,B.z);}
  if(B.y<.5||B.y>1.5){c*=1.06-.16*r*r*B.x;}c*=1.-.22*ss(.86,1.,r);return c;}
void main(){vec2 u=(gl_FragCoord.xy-.5*R)/R.y;vec2 p=V.xy+u*V.z;float px=1./R.y;vec3 c=W.x>.5?sfoc(p):scena(p,0.,1.);if(W.x>.5)c*=.93;
  if(L1.z>.001){float d=length(u-L1.xy);c*=1.-.25*ss(L1.z*1.35,L1.z,d);if(d<L1.z)c=mix(c,mix(lente((u-L1.xy)/L1.z,A1,B1,c),c,W.z),ss(L1.z,L1.z-px*1.5,d));}
  if(L2.z>.001){float d=length(u-L2.xy);c*=1.-.25*ss(L2.z*1.35,L2.z,d)*step(L2.z,d);if(d<L2.z)c=mix(c,mix(lente((u-L2.xy)/L2.z,A2,B2,c),c,W.z),ss(L2.z,L2.z-px*1.5,d));}
  o=vec4(c*W.y,1.);}`;
export const FOTO = TESTA + `uniform vec3 S,G;
vec3 mondo(vec2 p){vec3 c=scena(p,0.,.5);if(G.x>.5){vec2 q=p-vec2(3.5,-18.);float r=length(q);float om=ss(13.8,11.,length(q-vec2(.9,-.9)));c*=1.-.42*om*step(11.6,r);if(r<11.6){vec3 k=r>8.6?vec3(.83,.68,.36):vec3(.76,.77,.78);float an=atan(q.y,q.x);k*=.80+.30*(.5+.5*sin(an*2.+.9))+.06*vn(q*3.);k*=1.-.35*ss(.35,.0,abs(r-8.6))-.3*ss(.4,.0,abs(r-11.4));float uno=max(step(abs(q.x-.4),.95)*step(abs(q.y),4.6),step(abs(q.y-3.2+(q.x+1.6)*-.75),.75)*step(abs(q.x+1.),1.4));k*=1.-.22*uno;c=k;}}return c;}
void main(){vec2 u=(gl_FragCoord.xy-.5*R)/R.y;vec2 p=V.xy+u*V.z;vec3 c=vec3(0.);float n=0.;if(S.x+S.y<.02){c=mondo(p);n=1.;}else for(int i=0;i<16;i++){float f=float(i),a=f*2.39996,r=sqrt((f+.5)/16.);vec2 d=vec2(cos(a),sin(a))*r*S.x+vec2(.86,.5)*(f/15.-.5)*S.y;c+=mondo(p+d);n+=1.;}c/=n;
  c*=mix(vec3(1.),vec3(1.10,.93,.70),G.y);float om=G.z*ss(-.25,.35,u.x*.8-u.y*.5+.06);c*=1.-.55*om;
  if(S.z>.01){float r=length(u-vec2(.02,.10));c=mix(c,vec3(1.,.985,.96),S.z*(.98*ss(.25,.03,r)+.35*ss(.5,.1,r)));c*=1.-.30*S.z*ss(.25,.62,r);c=mix(c,vec3(dot(c,vec3(.33))),.18*S.z);}
  c+=(h1(gl_FragCoord.xy+fract(T)*91.)-.5)*(.02+.06*G.z+.05*G.y);o=vec4(c,1.);}`;
export const TATUAGGIO = TESTA + `uniform sampler2D M;uniform vec3 I,J;
void main(){vec2 u=(gl_FragCoord.xy-.5*R)/R.y;vec2 p=u*70.+vec2(200.);vec3 c=pelle(p,0.,.7);vec2 t=u*vec2(1.,1.)+.5+wa(p*.5)*.004;vec4 m=texture(M,t);if(t.x<0.||t.x>1.)m=vec4(0.);m.rgb/=1.;
  float g=vn(p*4.5)*.5+vn(p*9.+4.)*.5,ch=fb(p*.33);
  vec4 k=vec4(I,J.x);vec4 q;for(int i=0;i<4;i++){float s=1.-k[i];q[i]=m[i]*ss(s*1.12-.10,s*1.12+.22,.35*g+.65*ch+.18)*(.45+.55*k[i]);}
  c=mix(c,c*vec3(.98,.78,.28),q.a*.86);c=mix(c,vec3(.10,.42,.33),q.b*.84);c=mix(c,vec3(.74,.10,.13),q.g*.86);c=mix(c,mix(vec3(.075,.09,.12),vec3(.26,.35,.42),1.-k.x),q.r*.93);
  float tot=max(max(m.r*k.x,m.g*k.y),max(m.b*k.z,m.a*J.x));vec4 v=vor(p*.55);float b=J.y*ss(J.z+.02,J.z-.05,t.x)*tot;c=mix(c,vec3(.985,.965,.95),b*(.62+.38*ss(.45,.1,v.x)));float ro=J.y*ss(J.z+.02,J.z-.05,t.x)*ss(.0,.5,max(texture(M,t+vec2(.012,0.)).r+texture(M,t-vec2(.012,0.)).r+texture(M,t+vec2(0.,.012)).g,tot));c=mix(c,vec3(.90,.42,.40),.30*ro*(1.-b));
  c*=1.05-.35*dot(u,u);o=vec4(c,1.);}`;
/** Millimetri di raggio con cui ogni macchia si presenta di solito. */
export const RAGGIO = [2.9, 5.6, 2.1, 3, 3.6, 4.8, 2.1, 5];
/** Disegna la maschera del tatuaggio: un cuore rosso con contorno nero, foglie verdi e un nastro giallo. */
export const disegnaTatuaggio = (n = 1024) => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d')!; x.fillStyle = '#000'; x.fillRect(0, 0, n, n); x.globalCompositeOperation = 'lighter'; const canali: Record<string, HTMLCanvasElement> = {}; const strato = (k: string, f: (g: CanvasRenderingContext2D) => void) => { const s = document.createElement('canvas'); s.width = s.height = n; const g = s.getContext('2d')!; g.scale(n / 100, n / 100); g.lineJoin = g.lineCap = 'round'; f(g); canali[k] = s; };
  const cuore = new Path2D('M50 70C38 59 27 49 27 38C27 29.500 33 24.500 39.500 24.500C44.500 24.500 48 27.500 50 31.500C52 27.500 55.500 24.500 60.500 24.500C67 24.500 73 29.500 73 38C73 49 62 59 50 70Z'), nastro = new Path2D('M20 53C32 45 42 47 50 50.500C58 54 68 55.500 80 48L78.500 59C68 65.500 58 64.500 50 61C42 57.500 32 56 21.500 63Z'), code = new Path2D('M21 54.500L13 57.500L17 61.500L14 67L22.500 62.500ZM79.500 49.500L87.500 46L84 51.500L87 56.500L78.800 58.500Z');
  const foglia = (a: number, cx: number, cy: number, s: number) => { const p = new Path2D(), m = new DOMMatrix().translate(cx, cy).rotate(a).scale(s); p.addPath(new Path2D('M0 0C5 -6 13 -6.500 19 0C13 6 5 5 0 0Z'), m); return p; }, vena = (a: number, cx: number, cy: number, s: number) => { const p = new Path2D(), m = new DOMMatrix().translate(cx, cy).rotate(a).scale(s); p.addPath(new Path2D('M1 0C7 -.8 12 -.6 17 0M6 -.4L9 -3.200M6 -.4L9 2.400M11 -.5L13.500 -2.600M11 -.5L13.500 1.800'), m); return p; };
  const F: [number, number, number, number][] = [[128, 44, 66, 1], [52, 56, 66, 1], [160, 36, 60, .86], [20, 64, 60, .86], [90, 50, 71, .92]]; const togli = (g: CanvasRenderingContext2D, ...ps: Path2D[]) => { g.globalCompositeOperation = 'destination-out'; ps.forEach((p) => g.fill(p)); g.globalCompositeOperation = 'source-over'; };
  strato('r', (g) => { g.strokeStyle = '#f00'; g.lineWidth = 1; F.forEach((f) => { g.stroke(foglia(...f)); }); g.lineWidth = .6; F.forEach((f) => g.stroke(vena(...f))); togli(g, cuore); g.lineWidth = 1.500; g.stroke(cuore); togli(g, nastro, code); g.lineWidth = 1.200; g.stroke(code); g.stroke(nastro); g.lineWidth = .55; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(62 + i * 1.100, 30 + i * 1.600); g.lineTo(65.500 + i * .750, 28.500 + i * 1.750); g.stroke(); } });
  strato('g', (g) => { g.fillStyle = '#0f0'; g.fill(cuore); togli(g, nastro, code); }); strato('b', (g) => { g.fillStyle = '#00f'; F.forEach((f) => g.fill(foglia(...f))); togli(g, cuore, nastro, code); }); strato('a', (g) => { g.fillStyle = '#fff'; g.fill(nastro); g.fill(code); });
  const px = (k: string) => canali[k].getContext('2d')!.getImageData(0, 0, n, n).data, r = px('r'), g = px('g'), b = px('b'), a = px('a'), d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n * 4; i += 4) { const j = ((n - 1 - ((i / 4 / n) | 0)) * n + ((i / 4) % n)) * 4; d[i] = r[j + 3]; d[i + 1] = g[j + 3]; d[i + 2] = b[j + 3]; d[i + 3] = a[j + 3]; } return { d, n }; };
