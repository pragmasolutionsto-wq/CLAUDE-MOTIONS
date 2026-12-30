// Un vetrino di Pap test al microscopio (colorazione di Papanicolaou), tutto generato dal codice (WebGL2, classe `Ottica`): nessun credito.
// Riusabile per altri ginecologi. `px/py` = punto inquadrato, `h` = altezza inquadrata in micron, `alt` 0-1 = quanto è diversa la cellula al centro del vetrino (0,0), `coil` = alone chiaro attorno al nucleo (tipico dell'HPV), `quante` 0-1 = quante cellule attorno sono coinvolte, `foc` 0-1 = fuori fuoco.
import type { Ottica } from './ottica';
export interface StatoV { px: number; py: number; h: number; alt: number; coil: number; quante: number; foc: number }
export const BASEVE: StatoV = { px: 0, py: 0, h: 260, alt: 0, coil: 0, quante: 0, foc: 0 };
export const applicaV = (O: Ottica, s: StatoV) => { O.set('P', s.px, s.py, s.h); O.set('C', s.alt, s.coil, s.quante); O.set('F', s.foc); };
/** Centro della cellula diversa, in micron. */
export const DIVERSA: [number, number] = [118, -64];
export const VETRINO = `#version 300 es
precision highp float;out vec4 o;uniform vec2 R;uniform float T,F;uniform vec3 P,C;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){return vec2(h(p),h(p+31.7));}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+3.)*.29+vn(p*4.3+9.)*.16;}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
const vec2 D=vec2(118.,-64.);
vec3 col;
// una cellula: c centro, s seme, a quanto è alterata, k alone
void cella(vec2 p,vec2 c,float s,float a,float k,float bl){
 vec2 q=p-c;float an=atan(q.y,q.x),r=length(q);if(r>62.)return;
 float g=mix(26.+12.*h(vec2(s,1.)),mix(24.,15.,ss(.5,1.,a)),a);
 float br=1.+.10*sin(an*3.+s*40.)+.08*sin(an*5.+s*91.)+.05*sin(an*2.+s*17.);br=mix(br,1.+.05*sin(an*2.+s*9.),a*.6);
 float d=r-g*br;float m=ss(bl,-bl,d);if(m<=0.)return;
 float t=h(vec2(s,3.));vec3 cy=t<.62?mix(vec3(.60,.83,.84),vec3(.52,.76,.80),h(vec2(s,4.))):mix(vec3(.96,.72,.70),vec3(.95,.62,.56),h(vec2(s,5.)));cy=mix(cy,vec3(.50,.68,.78),a*.55);
 float pi=.5+.5*sin(dot(q,vec2(cos(s*30.),sin(s*30.)))*.22+4.*vn(p*.05+s*9.));cy*=.955+.05*pi;cy+=(fb(p*.35+s*30.)-.5)*.07;cy*=1.-.12*ss(-5.,0.,d);
 float op=.62;
 // ripiegatura del bordo
 float fo=ss(1.6+bl,.0,abs(dot(q,vec2(cos(s*50.),sin(s*50.)))-g*.62-2.*sin(dot(q,vec2(-sin(s*50.),cos(s*50.)))*.15)))*step(.45,h(vec2(s,8.)))*(1.-a);cy*=1.-.13*fo;
 col=mix(col,col*mix(vec3(1.),cy,op+.3*a)*1.03,m);
 vec2 n=(h2(vec2(s,11.))-.5)*g*.35;float nr=mix(3.6,mix(7.2,9.0,ss(.5,1.,a)),a)*(1.+.12*(h(vec2(s,12.))-.5));vec2 w=q-n;float na=atan(w.y,w.x);float ir=1.+a*(.10*sin(na*2.+s*20.)+.08*sin(na*3.+s*44.)+.05*sin(na*5.));
 float nd=length(w*vec2(1.,1.+.18*sin(s*70.)))-nr*ir;
 // alone chiaro
 float al=ss(bl,-bl,nd-mix(4.,9.5,k)-1.5*sin(na*3.+s*8.))*k;col=mix(col,vec3(.965,.965,.955),al*.80);col*=1.-.16*k*ss(2.2+bl,0.,abs(nd-mix(4.,9.5,k)-1.5*sin(na*3.+s*8.)));
 vec3 nc=mix(vec3(.36,.30,.48),vec3(.20,.14,.36),a);nc*=.86+.5*(fb(p*mix(.9,.65,a)+s*20.)-.35)*(.5+a);float nm=ss(bl*.8,-bl*.8,nd);col=mix(col,nc,nm*.94);col*=1.-.25*a*ss(.9+bl*.5,0.,abs(nd));}
void main(){vec2 u=(gl_FragCoord.xy-.5*R)/R.y;vec2 p=P.xy+u*P.z;float px=P.z/R.y;float bl=max(px*.8,.35)+F*7.;
 col=vec3(.965,.962,.948)*(1.-.05*fb(p*.01));
 float L=46.;vec2 i=floor(p/L);
 for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){vec2 g=i+vec2(k,j);for(int z=0;z<2;z++){vec2 e=g+float(z)*57.;if(h(e+5.)>mix(.62,.40,float(z))*(.45+1.0*vn(g*.33+2.)))continue;vec2 c=(g+.15+.7*h2(e))*L;float dd=length(c-D);if(dd<44.)continue;float vic=ss(150.,60.,dd)*C.z;float a=C.x*vic*step(h(e+3.),C.z*.8);cella(p,c,h(e+9.),a,C.y*step(.01,a)*.9,bl);}}
 cella(p,D,.37,C.x,C.y,bl);
 // globuli bianchi
 {float M=31.;vec2 q=floor(p/M);for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){vec2 g=q+vec2(k,j);if(h(g+77.)>.14)continue;vec2 c=(g+h2(g+7.))*M;vec2 w=p-c;float a=min(min(length(w-vec2(1.7,.6)),length(w-vec2(-1.5,1.3))),length(w-vec2(.0,-1.8)))-1.75;col=mix(col,col*vec3(.86,.90,.93),ss(bl,-bl,length(w)-5.2)*.7);col=mix(col,vec3(.24,.18,.40),ss(bl,-bl,a)*.9);}}
 float v=length(u);col*=1.-.10*v*v;col=pow(clamp(col,0.,1.),vec3(1.06));col+=(h(gl_FragCoord.xy)-.5)*.012;o=vec4(col,1.);}`;
