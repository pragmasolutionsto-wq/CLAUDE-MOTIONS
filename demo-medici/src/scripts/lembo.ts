// Lembo di pelle in 3D sotto una lampada: neo, dermatoscopio, losanga, asportazione, chiusura, punti, cicatrice nel tempo.
// three.js, tutto generato dal codice (nessun modello, nessun credito). Riusabile per dermatologi e chirurghi plastici. Misure in mm, pelle sul piano xy, z verso chi guarda.
// La chiusura è una formula, non una simulazione: si può scorrere avanti e indietro. Un solo renderer disegna in più canvas 2D.
import { WebGLRenderer, Scene, PerspectiveCamera, OrthographicCamera, Mesh, BufferGeometry, BufferAttribute, PlaneGeometry, ShaderMaterial, WebGLRenderTarget, RepeatWrapping, LinearMipmapLinearFilter, LinearFilter, Vector2, Vector3, DoubleSide, LatheGeometry, Color, type IUniform } from 'three';
export type StatoL = Record<string, number>;
export const BASE: StatoL = {
  az: 0, el: 0.95, dist: 62, tx: 0, ty: 0, ox: 0, oy: 0, // camera (el = altezza in radianti: 1.57 = dall'alto)
  la: 2.4, lh: 16, ld: 30, lr: 30, luce: 1, // lampada: direzione, altezza, distanza, raggio della macchia di luce
  d: 8, marg: 2, ang: 0, pieghe: 0, // neo, margine, losanga e linee di tensione (gradi)
  neo: 1, segno: 0, linee: 0, derm: 0, taglio: 0, alza: 0, via: 0, chiude: 0, punti: 0, fili: 1, tempo: 0, tens: 0, peli: 1, tono: 0,
};
export interface VistaL { c: HTMLCanvasElement; x: CanvasRenderingContext2D; s: StatoL; w: number; h: number }
const PROF = 3.6; const G = Math.PI / 180;
const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lunghezza = (d: number, marg: number) => (d + marg * 2) * 3.2;

const COM = `
uniform float d,W,L,ang,pieghe,neo,chiude,tens,alza,via,tempo,segno,linee,derm,taglio,luce,lr,tono,fili,punti; uniform vec3 lp,cp,buio; uniform sampler2D M;
#define PROF ${PROF.toFixed(1)}
vec2 R(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
float sm(float a,float b,float x){return smoothstep(a,b,x);}
float Hx(float x){float s=2.*x/L;return .5*W*pow(max(0.,1.-s*s),1.3);}
float Cx(float x){return sm(0.,1.,chiude*1.7-.7*min(1.,abs(2.*x/L)));}
float nevo(vec2 p){float a=atan(p.y,p.x);float r=length(p*vec2(.94,1.05))/(d*.5);return r*(1.+.035*sin(a*3.+1.)+.03*sin(a*5.+2.4)+.018*sin(a*11.));}
float cupola(vec2 p){float r=nevo(p);return neo*d*.085*(1.-sm(.15,1.12,r));}
/* dalla pelle ferma alla pelle tirata */
vec3 defo(vec2 p0,float chi){vec2 p=R(p0,-ang);float h=Hx(p.x),c=Cx(p.x)*chi,a=abs(p.y),s=p.y<0.?-1.:1.,q=max(0.,a-h);
 float y=a<h?s*a*(1.-c):s*(a-h*c*exp(-q/13.));
 float cor=c*h*(.10+.10*tens)*exp(-q/1.5)*(1.-sm(.05,.7,tempo));
 vec2 e=vec2(abs(p.x)-L*.5,p.y);float ore=chiude*chi*(.4+.9*tens)*exp(-dot(e,e)/9.)*(1.-.75*sm(.1,1.,tempo));
 float z=cor+ore-.0011*dot(p0,p0)+.35*sin(p0.x*.09+1.)*cos(p0.y*.07);
 return vec3(R(vec2(p.x,y),ang),z);}
`;
const LUCE = `
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
float pozza(vec3 w){float r=length(w.xy-lp.xy*.10)/lr;return luce*(1.-sm(.28,1.,r));}
vec3 fine(vec3 c,vec3 w){c*=1.12;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
`;
const VPELLE = `${COM} varying vec2 vP; varying vec3 vW,vN; uniform float pezzo; uniform vec3 pos; uniform vec2 incl;
vec3 giro(vec3 p){p.yz=R(p.yz,incl.x);p.xz=R(p.xz,incl.y);return p+pos;}
vec3 f(vec2 p){vec3 w=defo(p,1.-pezzo);w.z+=cupola(p)*(pezzo>.5?1.:1.-via);return pezzo>.5?giro(w):w;}
void main(){vec2 p=position.xy;vP=p;vec3 w=f(p),a=f(p+vec2(.12,0.)),b=f(p+vec2(0.,.12));vec3 k=cross(a-w,b-w);vN=dot(k,k)<1e-7?vec3(0.,0.,1.):normalize(k);vW=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const FPELLE = `${COM}${LUCE} varying vec2 vP; varying vec3 vW,vN; uniform float pezzo; uniform vec3 pos;
vec4 T(vec2 p){return texture2D(M,R(p,-pieghe)*vec2(1./13.,1./10.));}
void main(){
 vec2 p=R(vP,-ang);float h=Hx(p.x),de=abs(p.y)-h;bool dentro=de<0.&&abs(p.x)<L*.5;
 if(pezzo>.5){if(!dentro)discard;}else if(dentro&&via>.5&&chiude<.985)discard;
 vec4 t=T(vP);float e=.05;vec2 g=vec2(T(vP+vec2(e,0.)).r-t.r,T(vP+vec2(0.,e)).r-t.r);
 float cx=Cx(p.x);float dl=abs(p.y)<h?0.:de;/* distanza dalla cicatrice */
 float nelT=1.-sm(L*.46,L*.53,abs(p.x));
 float largo=(.16+.42*sm(.0,.25,tempo)*(.7+tens*1.7))*nelT;float cic=chiude>.9?(1.-sm(largo*.55,largo*1.25,dl))*nelT:0.;
 float rN=nevo(vP);float mN=neo*(1.-sm(.86,1.06,rN+(t.b-.5)*.35))*(pezzo>.5?1.:1.-via);
 vec3 n=normalize(vN);if(pezzo<.5&&via>.5&&chiude>.98)n=normalize(mix(vec3(0.,0.,1.),n,sm(.0,.5,de)));float ril=mix(1.15,.45,derm)*(1.-.35*mN)*(1.-.85*cic);n=normalize(n+vec3(-g*ril*1.2,0.));
 vec3 pelle=mix(lin(vec3(.90,.725,.64)),lin(vec3(.50,.325,.24)),tono);pelle*=.90+.22*t.b;pelle=mix(pelle,pelle*vec3(1.02,.80,.76),(1.-t.b)*.5);pelle*=mix(.90,1.015,sm(.0,.35,t.r));pelle*=1.-.22*t.a;
 vec3 br=mix(lin(vec3(.45,.295,.235)),lin(vec3(.27,.165,.135)),(1.-sm(.0,.75,rN))*.7+t.b*.3);
 float rete=t.g*sm(1.05,.55,rN)*.0+t.g;vec3 brD=mix(lin(vec3(.66,.44,.32)),lin(vec3(.26,.13,.085)),clamp(rete*1.15+(1.-sm(.05,.5,rN))*.55,0.,1.));
 vec3 pD=pelle*vec3(1.10,.94,.92);
 float cer=1.-sm(9.1,9.25,length(vP));float dD=derm*cer;
 vec3 col=mix(mix(pelle,br,mN),mix(pD,brD,neo*(1.-sm(.80,1.10,rN+(t.g-.3)*.35))),dD);
 /* linee di tensione */
 vec2 q=R(vP,-pieghe);float yy=q.y+1.1*sin(q.x*.075)+.4*sin(q.x*.19+2.);float per=4.2;float fl=abs(fract(yy/per+.5)-.5)*per;float ml=linee*(1.-sm(.10,.10+fwidth(yy)*1.3,fl))*.8;col=mix(col,lin(vec3(.09,.36,.33)),ml);
 /* penna dermografica: viola, a tratti */
 {float ap=(p.x/L+.5);float av=sm(ap-.02,ap+.02,segno*1.06-.02);float w=.17;float m=(1.-sm(w,w+.12,abs(de)))*step(abs(p.x),L*.5)*av*step(.001,segno);m*=.75+.35*t.r;m*=1.-.75*sm(0.,.05,tempo)-.25*sm(.05,.06,tempo);col=mix(col,lin(vec3(.27,.12,.47)),clamp(m,0.,1.)*.92);}
 /* incisione */
 {float ap=(p.x/L+.5);float av=step(ap,taglio*1.02-.01)*step(.001,taglio)*(1.-step(.02,chiude));float m=(1.-sm(.05,.16,abs(de)))*step(abs(p.x),L*.5)*av*(1.-step(.05,alza));col=mix(col,lin(vec3(.44,.06,.06)),m);}
 /* attorno alla ferita: rosa, poi pallida dove tira */
 float vic=exp(-dl/2.6)*nelT*step(.001,chiude+alza);float inf=(1.-sm(.02,.42,tempo));col*=mix(vec3(1.),vec3(1.05,.80,.78),vic*.75*inf*(1.-mN));col=mix(col,col*1.28+.02,chiude*tens*exp(-pow((dl-3.4)/2.6,2.))*nelT*(1.-sm(.0,.3,tempo))*.8);
 /* cicatrice */
 vec3 cr=mix(lin(vec3(.52,.10,.09)),lin(vec3(.86,.44,.40)),sm(0.,.12,tempo));cr=mix(cr,pelle*1.16+vec3(.035,.02,.02),sm(.2,1.,tempo)*(1.-.35*tens));col=mix(col,cr,cic);
 if(derm<.5||cer<.5){} 
 /* lampada */
 vec3 l=lp-vW,v=normalize(cp-vW);l=normalize(l);float nl=dot(n,l);vec3 dif=clamp((nl+vec3(.34,.16,.10))/(1.+vec3(.34,.16,.10)),0.,1.);vec3 hh=normalize(l+v);float nh=max(0.,dot(n,hh));float ru=mix(.36,.5,t.b);float a2=ru*ru*ru*ru;float D=a2/(3.1416*pow(nh*nh*(a2-1.)+1.,2.));float fr=.035+.965*pow(1.-max(0.,dot(v,hh)),5.);float sp=D*fr*.30*max(0.,nl);
 float pz=pozza(vW);float om=1.;
 if(pezzo<.5){vec2 o=vW.xy-(pos.xy-normalize(lp.xy)*pos.z*.55);o=R(o,-ang);om=1.-.62*alza*sm(0.,.25,alza)*exp(-pow(o.x/(L*.42),2.)-pow(o.y/(W*.5),2.))*(1.-sm(.75,1.,alza));}
 vec3 kl=vec3(1.,.90,.77)*2.75*pz*om;vec3 amb=vec3(.055,.05,.06)*(.35+.65*pz);
 vec3 c=col*(dif*kl+amb)+sp*kl*(1.-.7*cic)*(1.-dD*.9);
 /* dermatoscopio: luce bianca polarizzata, niente riflessi */
 vec3 cd=col*vec3(1.55,1.50,1.46)*(1.-.18*pow(length(vP)/9.2,4.));c=mix(c,cd,dD);c*=1.-derm*.55*(1.-cer)*exp(-max(0.,length(vP)-9.2)/5.);
 c=fine(c,vW);c=mix(buio,c,max(sm(0.,.30,pz),dD));gl_FragColor=vec4(c,1.);}`;
const VINT = `${COM} attribute vec4 dati; varying vec3 vW,vN; varying vec4 vD; varying vec2 vP; uniform float pezzo; uniform vec3 pos; uniform vec2 incl;
vec3 giro(vec3 p){p.yz=R(p.yz,incl.x);p.xz=R(p.xz,incl.y);return p+pos;}
void main(){float x=dati.x*L*.5*.999,h=Hx(x);float dep=PROF*pow(max(0.,1.-dati.x*dati.x),.35);float pi=dati.w;vec2 p0=R(vec2(x,dati.y*(h+(pi<.5?.02:0.))),ang);vec3 w=defo(p0,1.-pezzo);if(pi<.5&&pezzo>.5)w.z+=0.;
 float c=Cx(x)*(1.-pezzo);w.z-=dati.z*dep*(1.-.55*c);vec3 n=pi<.5?vec3(R(vec2(0.,-dati.y),ang),.25):vec3(0.,0.,1.);if(pezzo>.5){w=giro(w);n=giro(n*(pi<.5?-1.:-1.))-pos;}vN=normalize(n);vW=w;vD=dati;vP=p0;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const FINT = `${COM}${LUCE} varying vec3 vW,vN; varying vec4 vD; varying vec2 vP; uniform float pezzo;
void main(){vec4 t=texture2D(M,vP*.11+vD.z*.13),t2=texture2D(M,vP*.045+.3);float z=vD.z;vec3 fat=mix(lin(vec3(.93,.72,.42)),lin(vec3(.80,.50,.28)),sm(.25,.0,t2.r)*.9);vec3 der=mix(lin(vec3(.93,.66,.60)),lin(vec3(.84,.47,.43)),t.b);
 vec3 c=mix(lin(vec3(.66,.40,.32)),der,sm(.03,.08,z));c=mix(c,fat,sm(.50,.66,z+(t.b-.5)*.22));if(vD.w>.5)c=mix(fat,lin(vec3(.80,.34,.30)),.18+.3*t.b);
 vec3 l=normalize(lp-vW),v=normalize(cp-vW),n=normalize(vN+vec3((t.rg-.5)*.5,0.));if(dot(n,v)<0.)n=-n;float nl=dot(n,l)*.5+.5;float ao=pezzo>.5?.85:mix(1.,.42,z*(vD.w>.5?1.:.8));if(pezzo>.5)nl=max(nl,.72);vec3 h=normalize(l+v);float sp=pow(max(0.,dot(n,h)),42.)*.35;float pz=pozza(vW);vec3 kl=vec3(1.,.86,.70)*2.5*pz;
 vec3 o=c*(nl*nl*kl*ao+.05)+sp*kl*ao;o=fine(o,vW);gl_FragColor=vec4(mix(buio,o,sm(0.,.30,pz)),1.);}`;
const VPELO = `${COM} attribute vec2 rad; attribute vec4 cur; varying float vT; varying vec3 vW,vN; uniform float peli;
void main(){vec3 b=defo(rad,1.);vec2 q=R(rad,-ang);float ok=peli*step(.01,abs(q.y)-Hx(q.x)-.5+step(L*.5,abs(q.x))*99.)*step(d*.62,length(rad));float t=cur.x,ln=cur.z;float a=cur.y+pieghe;vec2 di=vec2(cos(a),sin(a));vec3 c=b+vec3(di*ln*(t*.55+t*t*.45),ln*(.62*t-.50*t*t));float r=.055*(1.-t*.85)*ok;vec3 si=vec3(-di.y,di.x,0.);vec3 n=si*cos(cur.w)+vec3(0.,0.,1.)*sin(cur.w);vT=t;vN=n;vW=c+n*r;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
const FPELO = `${COM}${LUCE} varying float vT; varying vec3 vW,vN; void main(){vec3 l=normalize(lp-vW);float pz=pozza(vW);vec3 c=lin(vec3(.23,.14,.10))*(.4+abs(dot(normalize(vN),l)))*vec3(1.,.86,.7)*2.6*pz+pow(abs(dot(normalize(vN),normalize(l+normalize(cp-vW)))),20.)*.12*pz;c=fine(c,vW);gl_FragColor=vec4(mix(buio,c,sm(0.,.30,pz)),1.);}`;
const VFILO = `${COM} attribute vec4 filo; attribute vec4 cur; varying vec3 vW,vN; varying float vV; /* filo: xi (-1..1), ordine 0..1, tipo, lato; cur: t, angolo, quanti, - */
void main(){float x=filo.x*L*.5,h=Hx(x),c=Cx(x);float av=clamp(punti*cur.z-filo.y*cur.z,0.,1.);float t=cur.x;float Ye=h*(1.-c)+2.1;vec3 ce,ta;float z0=.12+c*h*(.10+.10*tens);
 if(filo.z<.5){float tt=min(t,av*2.-1.);float y=tt*Ye;ce=vec3(x,y,z0+.42*(1.-pow(abs(tt),5.))-.35*pow(abs(tt),12.));ta=normalize(vec3(0.,1.,-2.*tt*.4));}
 else{float k=max(0.,av*3.-2.);float s=filo.w;ce=vec3(x+s*(t*1.9*k)+.12*s,Ye*.80+t*k*1.25,z0+.48+k*(1.15*t-1.0*t*t));ta=normalize(vec3(s,.6,.5-t));}
 vec3 u=normalize(cross(ta,vec3(1.,.13,.2)));vec3 v=cross(ta,u);vec3 n=u*cos(cur.y)+v*sin(cur.y);float r=.135*fili*step(.001,av);if(filo.z>.5&&t<.12)r*=2.1;ce+=n*r;ce.xy=R(ce.xy,ang);ce.z+=-.0011*dot(ce.xy,ce.xy)+.35*sin(ce.x*.09+1.)*cos(ce.y*.07);n.xy=R(n.xy,ang);vN=n;vW=ce;gl_Position=projectionMatrix*viewMatrix*vec4(ce,1.);}`;
const FFILO = `${COM}${LUCE} varying vec3 vW,vN; void main(){vec3 l=normalize(lp-vW),v=normalize(cp-vW),n=normalize(vN);float pz=pozza(vW);vec3 c=lin(vec3(.12,.19,.50))*(max(0.,dot(n,l))*2.8+.25)*pz+pow(max(0.,dot(n,normalize(l+v))),40.)*.8*pz;c=fine(c,vW);gl_FragColor=vec4(mix(buio,c,sm(0.,.30,pz)),1.);}`;
const VSEMP = `${COM} varying vec3 vW,vN; void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FMET = `${COM}${LUCE} varying vec3 vW,vN; uniform vec3 tinta; uniform float met; void main(){vec3 l=normalize(lp-vW),v=normalize(cp-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;vec3 r=reflect(-v,n);float pz=.35+.65*pozza(vW);float s=pow(max(0.,dot(r,l)),mix(18.,60.,met));vec3 amb=mix(vec3(.02),vec3(.55,.42,.32)*sm(-.3,.9,r.z),met);vec3 c=tinta*(max(0.,dot(n,l))*1.8*pz+.06)+amb*tinta+s*vec3(1.,.9,.75)*mix(.7,2.4,met)*pz;c+=pow(1.-max(0.,dot(n,v)),4.)*.10;gl_FragColor=vec4(fine(c,vW),1.);}`;
const FMAPPA = `precision highp float; varying vec2 u; vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);} float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5453);}
vec2 vor(vec2 x,float n){x*=n;vec2 i=floor(x),f=fract(x);float a=9.,b=9.;for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){vec2 g=vec2(k,j);vec2 o=h2(mod(i+g,n));float q=length(g+o*.9-f);if(q<a){b=a;a=q;}else if(q<b)b=q;}return vec2(a,b-a);}
float vn(vec2 x,float n){x*=n;vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h1(mod(i,n)),h1(mod(i+vec2(1,0),n)),f.x),mix(h1(mod(i+vec2(0,1),n)),h1(mod(i+vec2(1,1),n)),f.x),f.y);}
void main(){vec2 w=u+.012*vec2(vn(u,8.),vn(u+.37,8.));vec2 a=vor(w,17.),b=vor(w+.21,41.),c=vor(w+.4,30.);float r=.55*smoothstep(0.,.42,a.y)*(1.-.35*a.x)+.33*smoothstep(0.,.45,b.y)+.12*vn(u,110.);float re=1.-smoothstep(.05,.34,c.y);float f=.5*vn(u,5.)+.3*vn(u,11.)+.2*vn(u,29.);float po=1.-smoothstep(.05,.13,a.x);gl_FragColor=vec4(r,re,f,po*step(.55,h1(floor(w*17.))));}`;

export class Lembo {
  q = Math.min(devicePixelRatio, 1.75); private r: WebGLRenderer; private sc = new Scene(); private cam = new PerspectiveCamera(26, 1, 1, 400); private W = 0; private H = 0;
  private u: Record<string, IUniform> = {}; private pU: Record<string, IUniform> = {}; private agoU: any; private ago!: Mesh; private anello!: Mesh; private inter: Mesh[] = []; private pelle: Mesh[] = []; private filo!: Mesh; private n = 0;
  constructor(buio = '#1b1412') {
    this.r = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); this.r.setPixelRatio(1);
    for (const k of ['d', 'W', 'L', 'ang', 'pieghe', 'neo', 'chiude', 'tens', 'alza', 'via', 'tempo', 'segno', 'linee', 'derm', 'taglio', 'luce', 'lr', 'tono', 'fili', 'punti', 'peli']) this.u[k] = { value: 0 };
    const b = new Color(buio); b.convertLinearToSRGB(); Object.assign(this.u, { lp: { value: new Vector3() }, cp: { value: new Vector3() }, buio: { value: new Vector3(b.r, b.g, b.b) }, M: { value: this.mappa() }, pos: { value: new Vector3() }, incl: { value: new Vector2() } }); this.r.setClearColor(new Color(buio), 1);
    this.r.outputColorSpace = 'srgb'; const mat = (v: string, f: string, x: Record<string, IUniform> = {}) => new ShaderMaterial({ vertexShader: v, fragmentShader: f, uniforms: { ...this.u, ...x }, side: DoubleSide });
    const agg = (g: BufferGeometry, m: ShaderMaterial) => { const k = new Mesh(g, m); k.frustumCulled = false; this.sc.add(k); return k; };
    const g = new PlaneGeometry(110, 110, 300, 300); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) for (const s of [0, 1]) { const v = (s ? p.getY(i) : p.getX(i)) / 55; const k = 55 * (0.42 * v + 0.58 * v * v * v); s ? p.setY(i, k) : p.setX(i, k); } }
    for (const pz of [0, 1]) { this.pelle.push(agg(g, mat(VPELLE, FPELLE, { pezzo: { value: pz } }))); this.inter.push(agg(this.geoInterno(), mat(VINT, FINT, { pezzo: { value: pz } }))); }
    agg(this.geoPeli(), mat(VPELO, FPELO)); this.filo = agg(this.geoFili(1), mat(VFILO, FFILO));
    this.agoU = { tinta: { value: new Vector3(0.62, 0.6, 0.58) }, met: { value: 1 } }; this.ago = agg(this.geoAgo(), mat(VSEMP, FMET, this.agoU));
    const pr = [[9.3, 0.6], [9.3, 7.2], [9.9, 8], [11.6, 8], [12.1, 7.4], [12.1, 1.8], [11.2, 0.5], [9.3, 0.6]].map(([a, z]) => new Vector2(a, z)); const la = new LatheGeometry(pr, 96); la.rotateX(Math.PI / 2); la.computeVertexNormals(); this.anello = agg(la, mat(VSEMP, FMET, { tinta: { value: new Vector3(0.035, 0.035, 0.04) }, met: { value: 0 } }));
    this.r.compile(this.sc, this.cam); void this.pU;
  }
  private mappa() { const rt = new WebGLRenderTarget(1024, 1024, { wrapS: RepeatWrapping, wrapT: RepeatWrapping, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, depthBuffer: false, anisotropy: 8 }); const s = new Scene(), g = new PlaneGeometry(2, 2); s.add(new Mesh(g, new ShaderMaterial({ vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: FMAPPA }))); this.r.setRenderTarget(rt); this.r.render(s, new OrthographicCamera()); this.r.setRenderTarget(null); return rt.texture; }
  private geoInterno() { const D: number[] = [], P: number[] = [], I: number[] = []; const N = 90, K = 10; for (const [pi, lati] of [[0, [-1, 1]], [1, [0]]] as [number, number[]][]) for (const s of lati) { const b = D.length / 4; for (let i = 0; i <= N; i++) for (let j = 0; j <= K; j++) { const u = -Math.cos((i / N) * Math.PI); D.push(u, pi ? (j / K) * 2 - 1 : s, pi ? 1 : j / K, pi); P.push(0, 0, 0); } for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const a = b + i * (K + 1) + j; I.push(a, a + 1, a + K + 1, a + 1, a + K + 2, a + K + 1); } } return this.geo(P, I, { dati: [D, 4] }); }
  private geo(P: number[], I: number[], at: Record<string, [number[], number]>) { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); for (const k in at) g.setAttribute(k, new BufferAttribute(new Float32Array(at[k][0]), at[k][1])); g.setIndex(I); return g; }
  private geoPeli() { let s = 77; const rn = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const P: number[] = [], A: number[] = [], C: number[] = [], I: number[] = []; for (let k = 0; k < 150; k++) { const x = (rn() - 0.5) * 66, y = (rn() - 0.5) * 60, a = -0.55 + (rn() - 0.5) * 0.9, l = 4 + rn() * 4.5, b = P.length / 3; for (let i = 0; i <= 9; i++) for (let j = 0; j < 4; j++) { P.push(0, 0, 0); A.push(x, y); C.push(i / 9, a, l, (j / 4) * Math.PI * 2); } for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const p = b + i * 4 + j, q = b + i * 4 + ((j + 1) % 4); I.push(p, q, p + 4, q, q + 4, p + 4); } } return this.geo(P, I, { rad: [A, 2], cur: [C, 4] }); }
  private geoFili(n: number) { const P: number[] = [], F: number[] = [], C: number[] = [], I: number[] = []; const xs = Array.from({ length: n }, (_, i) => (n === 1 ? 0 : ((i + 0.5) / n) * 2 - 1)).map((v) => v * 0.93); const ord = xs.map((_, i) => i).sort((a, b) => Math.abs(xs[a]) - Math.abs(xs[b])); ord.forEach((id, o) => { for (const [ti, la] of [[0, 0], [1, 1], [1, -1]]) { const b = P.length / 3, S = ti ? 12 : 26; for (let i = 0; i <= S; i++) for (let j = 0; j < 7; j++) { P.push(0, 0, 0); F.push(xs[id], o / n, ti, la); C.push(ti ? i / S : (i / S) * 2 - 1, (j / 7) * Math.PI * 2, n, 0); } for (let i = 0; i < S; i++) for (let j = 0; j < 7; j++) { const p = b + i * 7 + j, q = b + i * 7 + ((j + 1) % 7); I.push(p, q, p + 7, q, q + 7, p + 7); } } }); return this.geo(P, I, { filo: [F, 4], cur: [C, 4] }); }
  private geoAgo() { const P: number[] = [], N: number[] = [], I: number[] = []; const R = 3.3, S = 46, K = 10, A = 2.5; for (let i = 0; i <= S; i++) { const t = i / S, a = t * A, r = 0.21 * Math.min(1, (1 - t) * 4.5 + 0.02); for (let j = 0; j < K; j++) { const f = (j / K) * Math.PI * 2; const nx = Math.sin(f), nr = Math.cos(f); P.push(nx * r, Math.cos(a) * (R + nr * r), Math.sin(a) * (R + nr * r)); N.push(nx, Math.cos(a) * nr, Math.sin(a) * nr); } } for (let i = 0; i < S; i++) for (let j = 0; j < K; j++) { const p = i * K + j, q = i * K + ((j + 1) % K); I.push(p, q, p + K, q, q + K, p + K); } const g = this.geo(P, I, { normal: [N, 3] }); return g; }
  vista(c: HTMLCanvasElement, s: Partial<StatoL>): VistaL { const v: VistaL = { c, x: c.getContext('2d')!, s: { ...BASE, ...s } as StatoL, w: 0, h: 0 }; this.misura(v); return v; }
  misura(v: VistaL) { const w = Math.round(v.c.clientWidth * this.q), h = Math.round(v.c.clientHeight * this.q); if (w && h && (w !== v.w || h !== v.h)) { v.w = v.c.width = w; v.h = v.c.height = h; } }
  /** quanti punti servono per una losanga di lunghezza L */
  static punti(L: number) { return Math.max(3, Math.round(L / 5.2)); }
  disegna(v: VistaL) {
    if (!v.w) this.misura(v); if (!v.w) return; const s = v.s, { w, h } = v, u = this.u; if (w > this.W || h > this.H) { this.W = Math.max(this.W, w); this.H = Math.max(this.H, h); this.r.setSize(this.W, this.H, false); } this.r.setViewport(0, 0, w, h); this.r.setScissor(0, 0, w, h); this.r.setScissorTest(true);
    for (const k of ['d', 'neo', 'chiude', 'tens', 'alza', 'tempo', 'segno', 'linee', 'derm', 'taglio', 'luce', 'lr', 'tono', 'fili', 'punti', 'peli']) u[k].value = s[k]; const W = s.d + s.marg * 2, L = lunghezza(s.d, s.marg), a = s.ang * G; u.W.value = W; u.L.value = L; u.ang.value = a; u.pieghe.value = s.pieghe * G; const via = s.alza > 0.004 || s.via > 0.5; u.via.value = via ? 1 : 0;
    const cs = { x: Math.cos(s.la) * s.ld, y: Math.sin(s.la) * s.ld }; u.lp.value.set(cs.x, cs.y, s.lh);
    const n = Lembo.punti(L); if (n !== this.n) { this.n = n; this.filo.geometry.dispose(); this.filo.geometry = this.geoFili(n); }
    const ez = cl(s.alza); u.pos.value.set(-Math.sin(a) * ez * 10 + ez * ez * 8, Math.cos(a) * ez * 6 + ez * ez * 10, ez * 15 + ez * ez * 12); u.incl.value.set(-0.75 * ez, 0.3 * ez); this.pelle[1].visible = this.inter[1].visible = via && s.alza < 0.985 && s.via < 0.5; this.inter[0].visible = via && s.chiude < 0.995; this.filo.visible = s.punti > 0.001 && s.fili > 0.02; this.anello.visible = s.derm > 0.01; this.anello.position.set(0, 0, 0.6 + (1 - s.derm) * 26); u.derm.value = cl((s.derm - 0.7) / 0.3);
    // l'ago gira attorno al punto che sta mettendo
    { const k = s.punti * n, i = Math.floor(k), f = k - i; const on = s.punti > 0.001 && s.punti < 0.999 && f < 0.62; this.ago.visible = on; if (on) { const xs = Array.from({ length: n }, (_, j) => (((j + 0.5) / n) * 2 - 1) * 0.93).sort((p, q) => Math.abs(p) - Math.abs(q)); const x = (xs[Math.min(n - 1, i)] * L) / 2; this.ago.position.set(Math.cos(a) * x, Math.sin(a) * x, 0.9); this.ago.rotation.set(0, 0, a); this.ago.rotateX(-0.4 - (f / 0.62) * 4.6 + Math.PI); } }
    const ca = this.cam; ca.aspect = w / h; ca.setViewOffset(w, h, -s.ox * w, s.oy * h, w, h); const ce = Math.cos(s.el); ca.position.set(s.tx + s.dist * Math.sin(s.az) * ce, s.ty - s.dist * Math.cos(s.az) * ce, s.dist * Math.sin(s.el)); ca.up.set(0, 0, 1); if (s.el > 1.5) ca.up.set(Math.sin(s.az), Math.cos(s.az), 0); ca.lookAt(s.tx, s.ty, 0); ca.updateProjectionMatrix(); u.cp.value.copy(ca.position);
    this.r.render(this.sc, ca); v.x.drawImage(this.r.domElement, 0, this.r.domElement.height - h, w, h, 0, 0, w, h);
  }
  /** punto dello schermo (0..1) → mm sulla pelle, per trascinare la losanga */
  tocca(v: VistaL, fx: number, fy: number): [number, number] { const s = v.s; const ca = this.cam; ca.aspect = v.w / v.h; ca.setViewOffset(v.w, v.h, -s.ox * v.w, s.oy * v.h, v.w, v.h); const ce = Math.cos(s.el); ca.position.set(s.tx + s.dist * Math.sin(s.az) * ce, s.ty - s.dist * Math.cos(s.az) * ce, s.dist * Math.sin(s.el)); ca.up.set(0, 0, 1); ca.lookAt(s.tx, s.ty, 0); ca.updateProjectionMatrix(); ca.updateMatrixWorld(); const p = new Vector3(fx * 2 - 1, 1 - fy * 2, 0.5).unproject(ca).sub(ca.position); const t = -ca.position.z / p.z; return [ca.position.x + p.x * t, ca.position.y + p.y * t]; }
}
