// Una figura umana in 3D che cresce da neonato ad adulto, con zone della pelle arrossate (WebGL2, tutto generato dal codice, si usa con la classe Ottica di ottica.ts). Riusabile per dermatologi e pediatri.
//  A = altezza, semialtezza della testa, altezza dell'anca · B = mezza larghezza spalle, mezza larghezza anche, spessore degli arti · C = braccio, piede, pancia (tutto in altezze della figura adulta)
//  Z = quanto si vedono le zone: lattante, bambino, adulto · Y = giro in radianti, inquadratura in altezza, spostamento verso l'alto · F = colore di fondo
const ETA: [number, number[]][] = [[0, [0.56, 0.077, 0.2, 0.066, 0.045, 0.036, 0.2, 0.05, 0.02]], [2, [0.64, 0.079, 0.25, 0.076, 0.05, 0.036, 0.25, 0.06, 0.014]], [7, [0.76, 0.076, 0.34, 0.09, 0.055, 0.034, 0.32, 0.075, 0.004]], [14, [0.91, 0.072, 0.44, 0.11, 0.068, 0.037, 0.4, 0.09, 0]], [20, [1, 0.07, 0.485, 0.128, 0.074, 0.042, 0.44, 0.098, 0]], [70, [0.985, 0.07, 0.475, 0.124, 0.078, 0.042, 0.44, 0.098, 0.006]]];
export const corpo = (a: number) => { let i = 0; while (i < ETA.length - 2 && a > ETA[i + 1][0]) i++; const [x, p] = ETA[i], [y, q] = ETA[i + 1], t = Math.min(1, Math.max(0, (a - x) / (y - x))); return p.map((v, k) => v + (q[k] - v) * t); };
export const FIGURA = `#version 300 es
precision highp float;out vec4 o;uniform vec2 R;uniform float T;uniform vec3 A,B,C,Z,Y,F;
#define ss smoothstep
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float eli(vec3 p,vec3 r){float k=length(p/r);return k*(k-1.)/max(.001,length(p/(r*r)));}
float con(vec3 p,vec3 a,vec3 b,float r,float s){vec3 d=b-a,q=p-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r,s,h);}
vec3 sp,go,po,ma,an,gi,ca,te;float L;
void giunti(){L=B.z;float col=A.x-2.*A.y,sh=col-.022-.018*A.x;te=vec3(0.,A.x-A.y,.012);sp=vec3(B.x-L*.75,sh,0.);float b=C.x*.43;go=sp+vec3(.045+L*.6,-b,-.006);po=go+vec3(.028,-b*.93,.03);ma=po+vec3(.006,-C.x*.12,.012);an=vec3(B.y*.62,A.z,0.);gi=vec3(B.y*.66,A.z*.535,.008);ca=vec3(B.y*.66,.034,-.012);}
float map(vec3 p){p.x=abs(p.x);vec3 h=p-te;float hr=A.y;
  float d=eli(h-vec3(0.,hr*.16,-hr*.06),vec3(hr*.79,hr*.86,hr*.92));d=smin(d,eli(h-vec3(0.,-hr*.42,hr*.16),vec3(hr*.56,hr*.6,hr*.62)),hr*.35);d=smin(d,con(h,vec3(0.,hr*.02,hr*.84),vec3(0.,-hr*.22,hr*.93),hr*.05,hr*.1),hr*.16);d=min(d,eli(h-vec3(hr*.8,-hr*.02,-hr*.06),vec3(hr*.09,hr*.23,hr*.15)));
  d=smin(d,con(p,vec3(0.,te.y-hr*.6,-hr*.12),vec3(0.,sp.y+.004,-.012),hr*.46,hr*.52),.022);
  float t=con(p*vec3(1.,1.,1.45),vec3(0.,sp.y-B.x*.34,0.),vec3(0.,A.z+.055,.0),B.x*.72,B.x*.6);t=smin(t,con(p*vec3(1.,1.,1.3),vec3(0.,sp.y-.004,-.006),sp,L*1.05,L*1.06),.035);t=smin(t,eli(p-vec3(0.,A.z+.035,-.004),vec3(B.y*1.18,.075*A.x+.02,B.y*.95)),.04);t=smin(t,eli(p-vec3(0.,A.z+.1*A.x,B.x*.26),vec3(B.x*.66,.09*A.x,B.x*.3+C.z)),.03);d=smin(d,t,.03);
  float b=con(p,sp,go,L*.95,L*.68);b=smin(b,con(p,go,po,L*.7,L*.46),.03);b=smin(b,eli(p-ma,vec3(L*.36,C.x*.115,L*.62)),.012);b=smin(b,con(p,po+vec3(0.,-.012,.018),ma+vec3(-.004,-C.x*.02,.03),L*.2,L*.17),.008);d=smin(d,b,.018);
  float g=con(p,an,gi,L*1.5,L*.95);g=smin(g,con(p,gi,ca,L*.93,L*.56),.04);g=smin(g,eli(p-mix(gi,ca,.28)-vec3(0.,0.,-L*.34),vec3(L*.84,A.z*.17,L*.78)),.035);g=smin(g,con(p,ca+vec3(0.,-.012,-.004),vec3(ca.x+.008,.014,C.y*.72),L*.56,L*.36),.014);g=max(g,-p.y+.002);d=smin(d,g,.045);return d;}
vec3 nor(vec3 p){vec2 e=vec2(.0016,0.);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}
float G(vec3 p,vec3 c,vec3 r){vec3 q=(p-c)/r;return exp(-dot(q,q));}
float zone(vec3 p,vec3 n){p.x=abs(p.x);float hr=A.y,m=0.,av=ss(-.1,.45,n.z),di=ss(-.1,.45,-n.z);vec3 e=vec3(L*.9,L*1.25,L*1.6);
  m=max(m,Z.x*av*max(G(p,te+vec3(hr*.5,-hr*.3,hr*.6),vec3(hr*.36,hr*.36,hr*.7)),.8*G(p,te+vec3(0.,hr*.62,hr*.6),vec3(hr*.6,hr*.24,hr*.6))));m=max(m,Z.x*ss(-.2,.5,n.x*.5-n.z*.8)*G(p,mix(go,po,.35),vec3(L*1.2,L*2.2,L*2.)));m=max(m,Z.x*av*G(p,mix(gi,ca,.4),vec3(L*1.2,A.z*.17,L*2.)));
  float pg=max(av*G(p,go,e),di*G(p,gi+vec3(0.,0.,-.01),vec3(L*1.2,L*1.5,L*2.)));m=max(m,max(Z.y,Z.z*.9)*pg);m=max(m,Z.y*max(G(p,po,vec3(L,L*.75,L*1.4)),ss(-.3,.4,n.x)*.9*G(p,ma,vec3(L,C.x*.07,L*1.4))));m=max(m,Z.y*.95*av*G(p,te+vec3(hr*.33,hr*.03,hr*.8),vec3(hr*.24,hr*.13,hr*.5)));
  m=max(m,Z.z*.95*G(p,vec3(0.,sp.y+.022,0.),vec3(.06,.022,.07)));m=max(m,Z.z*ss(-.5,.3,n.x+n.y)*G(p,ma,vec3(L*1.2,C.x*.12,L*1.8)));m=max(m,Z.z*ss(-.1,.5,n.y)*G(p,vec3(ca.x+.004,.03,C.y*.4),vec3(L*1.3,.03,C.y*.6)));m=max(m,Z.z*av*max(G(p,te+vec3(hr*.33,hr*.03,hr*.8),vec3(hr*.26,hr*.16,hr*.5)),G(p,te+vec3(0.,-hr*.5,hr*.7),vec3(hr*.32,hr*.17,hr*.5))));return m;}
void main(){giunti();vec2 u=(gl_FragCoord.xy-.5*R)/R.y*Y.y;u.y+=Y.z;float c=cos(Y.x),s=sin(Y.x);mat3 M=mat3(c,0.,-s,0.,1.,0.,s,0.,c);vec3 col=F;
  vec3 ro=M*vec3(u.x,u.y+.07,1.2),rd=M*normalize(vec3(0.,-.06,-1.));
  {float t=-ro.y/rd.y;vec3 g=ro+rd*t;if(t>0.){vec3 k=g;k.x=abs(k.x);float v=.5*exp(-dot((k.xz-vec2(ca.x,.02))/vec2(.05,.075),(k.xz-vec2(ca.x,.02))/vec2(.05,.075)))+.2*exp(-dot(g.xz/vec2(.2,.16),g.xz/vec2(.2,.16)));col*=1.-v*.55;}}
  float t=.4,d=1.;for(int i=0;i<90;i++){d=map(ro+rd*t);if(d<.0007||t>2.4)break;t+=d*.86;}
  if(t<2.4&&d<.004){vec3 p=ro+rd*t,n=nor(p),l=M*normalize(vec3(-.55,.75,.75)),l2=M*normalize(vec3(.9,.1,.2));float dif=max(0.,dot(n,l)),r=max(0.,dot(n,l2)),oc=clamp(map(p+n*.03)/.03,0.,1.)*.6+.4*clamp(map(p+n*.08)/.08,0.,1.),fr=pow(1.-max(0.,-dot(n,rd)),3.);
    vec3 b=vec3(.62,.56,.70);float z=zone(p,n),w=vn(p*95.)*.6+vn(p*210.)*.4;float m=ss(.3,.72,z*(.72+.62*w));vec3 rs=mix(vec3(.80,.16,.17),vec3(.93,.36,.33),vn(p*300.));b=mix(b,rs,m*.92);b=mix(b,vec3(.8,.5,.6),ss(.1,.5,z)*.35*(1.-m));
    vec3 k=b*(vec3(.36,.33,.40)*oc*1.25+vec3(1.02,.98,.94)*dif*mix(.55,1.,oc)+vec3(.5,.55,.8)*r*.3)+vec3(.55,.55,.75)*fr*.16*oc;k+=.12*pow(max(0.,dot(reflect(rd,n),l)),24.)*(1.-.5*m);k=k/(1.+.15*k);col=mix(pow(clamp(k,0.,1.),vec3(1./2.2)),F,ss(.0012,.004,d));}
  o=vec4(col,1.);}`;
/** Variante: zone intere del corpo da ungere, invece delle zone arrossate. Z = viso e collo, davanti, dietro · H = braccia e mani, gambe e piedi, (libero) */
export const FIGURA_CREMA = FIGURA.replace('uniform vec3 A,B,C,Z,Y,F;', 'uniform vec3 A,B,C,Z,Y,F,H;').replace(/float zone\([\s\S]*?return m;\}/, `float zone(vec3 p,vec3 n){p.x=abs(p.x);float hr=A.y,m=0.;vec3 a=sp+vec3(-L*.2,L*.6,0.),b=ma;float bx=con(p,sp,go,L*1.35,L*1.1);bx=min(bx,con(p,go,po,L*1.1,L*.9));bx=min(bx,length(p-ma)-C.x*.17);float ar=ss(.012,-.004,bx)*ss(sp.x-L*.9,sp.x-L*.3,p.x+max(0.,(sp.y-L-p.y))*.9);
  float col=te.y-hr*.62,co=sp.y+.012,ga=A.z+.01-.045*ss(0.,.09,p.x);float vi=ss(co-.006,co+.006,p.y)*(1.-ar);vi*=1.-ss(-.15,-.45,n.z)*ss(col,col+.03,p.y);vi*=1.-ss(hr*.45,hr*.62,p.y-te.y);float le=ss(ga+.006,ga-.006,p.y)*(1.-ar);if(n.z<0.)le*=ss(A.z-.03+.006,A.z-.03-.006,p.y);float tr=(1.-ar)*(1.-ss(co-.006,co+.006,p.y))*(1.-le);
  m=Z.x*vi+H.x*ar+H.y*le+tr*mix(Z.z,Z.y,ss(-.12,.12,n.z+.05));return m;}`).replace('float m=ss(.3,.72,z*(.72+.62*w));', 'float m=ss(.35,.65,z);').replace('vec3 rs=mix(vec3(.80,.16,.17),vec3(.93,.36,.33),vn(p*300.));', 'vec3 rs=mix(vec3(.93,.60,.22),vec3(1.,.72,.34),vn(p*60.)*.5+.5*vn(p*150.));').replace('b=mix(b,vec3(.8,.5,.6),ss(.1,.5,z)*.35*(1.-m));', '').replace('vec3 b=vec3(.62,.56,.70)', 'vec3 b=vec3(.62,.72,.70)');
