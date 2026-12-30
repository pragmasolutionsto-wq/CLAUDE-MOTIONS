// Dentro l'occhio durante un intervento di retina, visto dal microscopio: è buio e la luce arriva da una fibra ottica tenuta in mano (three.js con shader propri, tutto generato dal codice: nessun modello, nessun credito).
// Punti sulla retina in px 0-1500 della foto di fondo.ts. `lx,ly` = dove punta la luce, `fx,fy` = dove lavora il secondo ferro, `fd` = distanza della sua punta dalla retina, `ferro` 0 nessuno, 1 vitrectomo, 2 pinza, 3 laser, 4 ago.
import { WebGLRenderer, Scene, PerspectiveCamera, Mesh, BufferGeometry, BufferAttribute, CylinderGeometry, ShaderMaterial, CanvasTexture, Vector2, Vector3, Quaternion, LineSegments, Points, LinearSRGBColorSpace, NoColorSpace, DoubleSide, AdditiveBlending, LinearMipmapLinearFilter, Raycaster, type Texture } from 'three';
import { dirRetina } from './modellino';
export type StatoV = { cx: number; cy: number; fov: number; lx: number; ly: number; ld: number; luce: number; amb: number; ferro: number; entra: number; fx: number; fy: number; fd: number; apre: number; vit: number; tolto: number; rughe: number; memb: number; pela: number; foro: number; dist: number; rott: number; gas: number; punti: number; spara: number; farm: number; sx: number; sy: number };
export const BASEV: StatoV = { cx: 780, cy: 750, fov: 60, lx: 760, ly: 720, ld: 0.75, luce: 1, amb: 0.05, ferro: 0, entra: 0, fx: 900, fy: 600, fd: 0.35, apre: 0, vit: 0, tolto: 0, rughe: 0, memb: 0, pela: 0, foro: 0, dist: 0, rott: 0, gas: 0, punti: 0, spara: 0, farm: 0, sx: 0, sy: 0 };
const TM = 1.72; const uv = (x: number, y: number) => new Vector2((x - 750) / 750, (750 - y) / 750);
const COM = `precision highp float;uniform float T,uI,uAmb,rughe,foro,dist,rott,gas,punti,spara,farm;uniform vec3 L,Ld,A,B,A2,B2;uniform float Ar;uniform vec2 uF;
#define TM 1.72
const vec2 MAC=vec2(-.12,-.04),NER=vec2(.3133,.02),STR=vec2(-.30,.40);
vec3 D(vec2 q){float a=length(q),t=a*TM;float k=a>1e-4?sin(t)/a:TM;return vec3(q*k,-cos(t));}
float h1(vec2 p){p=fract(p*vec2(.1031,.11369)*3.);p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x*1.7);}
float vn(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
float bolla(vec2 q){vec2 d=(q-vec2(-.33,.36))/vec2(.60,.50);float a=atan(d.y,d.x);return ss(1.02+.09*sin(a*3.+1.)+.05*sin(a*7.),.25,length(d));}
float H(vec2 q){float h=0.;if(dist>.002){float b=bolla(q);h+=dist*(.23*b+b*(.13*(vn(q*3.6+vec2(T*.12,-T*.08))-.5)+.028*(vn(q*8.-T*.1)-.5)));}
  vec2 m=q-MAC;float r=length(m);if(foro>.002)h+=foro*.022*exp(-pow((r-.052)/.022,2.));
  if(rughe>.002){float a=atan(m.y-.03,m.x-.05);float w=ss(.36,.05,r);h+=rughe*w*.0052*(sin(a*19.+4.*vn(m*16.))*ss(.015,.09,r)+.8*sin(m.x*92.+m.y*40.+5.*vn(m*11.)));}
  h+=.0006*vn(q*46.);return h;}
vec3 P(vec2 q){return D(q)*(.92-H(q));}
float seg(vec3 p,vec3 l,vec3 a,vec3 b,float r){vec3 u=l-p,v=b-a,w=p-a;float aa=dot(u,u),bb=dot(u,v),c=dot(v,v),d=dot(u,w),e=dot(v,w),z=aa*c-bb*bb;float s=clamp((bb*e-c*d)/max(z,1e-5),0.02,.98);float t=clamp((bb*s+e)/c,0.,1.);s=clamp((bb*t-d)/aa,0.02,.98);float g=length(w+u*s-v*t);float pen=.006+.10*s*length(u)*.35;return ss(r-pen*.5,r+pen,g);}
float luceA(vec3 p,vec3 n,out vec3 l){vec3 d=L-p;float r=length(d);l=d/r;float c=ss(.62,.965,dot(-l,Ld));return uI*c*max(0.,dot(n,l))*1.9/(.32+r*r*2.6);}
vec3 tono(vec3 c){c=c/(c+.62)*1.52;return c;}
`;
const VRET = COM + `varying vec2 q;varying vec3 w;void main(){q=uv*2.-1.;w=P(q);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const FRET = COM + `uniform sampler2D M;varying vec2 q;varying vec3 w;
void main(){float a=length(q);if(a>1.)discard;vec2 m=q-MAC;float r=length(m);
  float bo=.044*foro*(1.+.10*sin(atan(m.y,m.x)*5.+1.));bool buco=r<bo;
  vec2 s=(q-STR)/.075;float fer=length(s*vec2(1.,.9));float tag=ss(.75,.9,rott)*0.+rott;bool str=tag>.02&&fer<tag&&!(length((s-vec2(0.,-.55))*vec2(1.1,.9))<.80*tag);
  vec2 e=vec2(.0022,0.);vec3 p0=P(q),n=normalize(cross(P(q+e.xy)-p0,P(q+e.yx)-p0));if(dot(n,p0)>0.)n=-n;
  vec3 c=texture2D(M,q*.5+.5).rgb;float hh=dist*bolla(q);
  c=mix(c,vec3(.74,.60,.53)*(.42+.80*dot(c,vec3(.45))),.55*ss(.03,.35,hh));
  float orlo=foro*exp(-pow((r-bo-.012)/.012,2.));c=mix(c,vec3(.93,.74,.58),.45*orlo);
  if(tag>.02){float f=abs(fer-tag);c=mix(c,vec3(.95,.82,.70),.75*ss(.16,.02,f)*step(-.35,s.y+.55));}
  if(buco)c=vec3(.42,.06,.035)*(.8+.5*vn(q*90.));if(str)c=vec3(.60,.16,.08)*(.7+.6*vn(q*30.));
  // colpi di laser intorno alla rottura
  for(int i=0;i<26;i++){float k=float(i);if(k>=punti)break;float g=mod(k,13.)/13.*6.2832+(k>=13.?.24:0.);float rr=k>=13.?.185:.135;vec2 z=STR+vec2(cos(g),sin(g))*rr*vec2(1.,1.05);float d=length(q-z);c=mix(c,vec3(.95,.92,.80),.86*ss(.019,.010,d));c=mix(c,vec3(.70,.42,.28),.35*ss(.034,.02,d)*ss(.012,.02,d));}
  vec3 l;float lu=luceA(w,n,l);if(hh>.001){vec3 dl=L-w;float rl=length(dl);dl/=rl;float wr=.55+.45*dot(n,dl);float cc=ss(.62,.965,dot(-dl,Ld));lu=mix(lu,uI*cc*max(wr,.12)*1.15/(.55+rl*rl*2.4),ss(0.,.2,hh));}float om=1.;if(Ar>0.)om=seg(w,L,A,B,Ar);lu*=mix(.10,1.,om);
  vec3 v=normalize(cameraPosition-w),hv=normalize(l+v);float bagn=.5+.5*vn(q*22.);float sp=pow(max(0.,dot(n,hv)),46.)*.30*bagn+pow(max(0.,dot(n,hv)),420.)*.8;
  float amb=uAmb*(.35+.65*max(0.,n.z));vec3 k=c*(lu*1.25+amb)+vec3(1.,.96,.88)*sp*min(lu,1.)*(buco||str?.1:1.);
  // livello dell'aria che scende verso il nervo
  if(gas>.002&&gas<.998){float g=mix(1.25,.05,gas)*(1.+.03*sin(atan(q.y,q.x)*4.+T*.7));float d=length((q-NER)*vec2(1.,.94));float f=exp(-pow((d-g)/.0055,2.));k+=vec3(.95,.98,1.)*f*(.06+lu*.75);k*=1.+.22*ss(g-.10,g,d)*ss(g+.002,g,d);k=mix(k,k*vec3(.90,.95,1.03)+.012,ss(g,g+.02,d));}
  if(spara>.01){float d=length(q-uF);k+=vec3(.12,1.,.52)*(spara*(ss(.020,.004,d)*1.6+.55*exp(-d*d*240.)));}
  k*=ss(1.,.90,a);gl_FragColor=vec4(tono(k),1.);}`;
const FSOTTO = COM + `varying vec2 q;varying vec3 w;void main(){float a=length(q);if(a>1.)discard;vec3 n=-normalize(w),l;float lu=luceA(w,n,l);float t=vn(q*14.+3.*vn(q*6.));vec3 c=mix(vec3(.50,.12,.06),vec3(.80,.30,.14),t);gl_FragColor=vec4(tono(c*(lu*.8+uAmb*.6)*ss(1.,.9,a)),1.);}`;
// membrana colorata di blu che si solleva verso la punta della pinza
const VMEM = COM + `uniform float pela;uniform vec3 uP;varying vec2 z;varying float al;varying vec3 w,nn;
vec3 pos(vec2 s){vec2 d=normalize(vec2(.62,.78)),t=vec2(-d.y,d.x);float a=dot(s,d),b=dot(s,t);float f=1.-2.15*pela;vec2 q=MAC+s*.215;if(a<=f)return D(q)*(.914-H(q));
  float e=(a-f)/max(.001,1.-f);vec2 q0=MAC+(d*f+t*b)*.215;vec3 p0=D(q0)*(.914-H(q0));vec3 tip=uP;float k=pow(e,.82);vec3 ctr=p0*.90+D(MAC+(d*(f+.30))*.215)*.02;vec3 r=mix(mix(p0,ctr,k),mix(ctr,tip,k),k);r+=.010*sin(b*9.+e*7.+T*1.3)*e*(1.-e)*4.*normalize(cross(tip-p0,vec3(0.,0.,1.)));return r;}
void main(){z=uv*2.-1.;w=pos(z);vec2 e=vec2(.02,0.);nn=normalize(cross(pos(z+e.xy)-w,pos(z+e.yx)-w));vec2 d=normalize(vec2(.62,.78));al=ss(1.-2.15*pela-.02,1.-2.15*pela+.05,dot(z,d));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const FMEM = COM + `uniform float memb;varying vec2 z;varying float al;varying vec3 w,nn;void main(){float a=atan(z.y,z.x),r=length(z);float bo=.88+.07*sin(a*5.+1.)+.05*sin(a*11.)+.06*(vn(z*7.)-.5);if(r>bo)discard;vec3 n=nn;if(dot(n,w)>0.)n=-n;vec3 l;float lu=luceA(w,n,l);lu=max(lu,.35*luceA(w,-n,l));vec3 v=normalize(cameraPosition-w);float f=pow(1.-abs(dot(nn,v)),2.);float sp=pow(max(0.,dot(n,normalize(l+v))),60.);float ve=vn(z*9.+vn(z*3.)*4.);
  vec3 c=mix(vec3(.02,.20,.62),vec3(.10,.42,.86),ve);float o=memb*(.40+.20*ve+.24*al+.25*f*al+.22*ss(.10,.0,bo-r));gl_FragColor=vec4(tono(c*(lu*.62+uAmb)+sp*lu*.22),clamp(o,0.,.92));}`;
const VFER = `varying vec3 w,n;varying float y;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=normalize(mat3(modelMatrix)*normal);y=position.y;gl_Position=projectionMatrix*viewMatrix*p;}`;
const FFER = COM + `uniform float tipo,op;varying vec3 w,n;varying float y;void main(){vec3 N=normalize(n),l;float lu=luceA(w,N,l);vec3 v=normalize(cameraPosition-w);float f=1.-abs(dot(N,v));vec3 r=reflect(-v,N);float env=.30+.70*ss(-.2,.9,r.z)*ss(.0,.55,abs(r.x));float ret=max(0.,-N.z);
  vec3 c=vec3(.62,.66,.70)*(.10+.22*env+lu*1.3)+vec3(.85,.34,.16)*ret*uI*.30*ss(.9,.2,length(w-D(uF)*.9))+vec3(1.)*pow(max(0.,dot(N,normalize(l+v))),40.)*lu;c*=1.-.45*f;
  if(tipo<.5){float g=ss(.035,.0,y);c=mix(c*.75,vec3(1.5,1.42,1.2)*uI,g);}
  if(tipo>.5&&tipo<1.5){float g=ss(.012,.004,abs(y-.038))*step(.25,N.z*.5+.5+N.x*.2);c=mix(c,vec3(.03),g);}
  if(tipo>2.5&&tipo<3.5)c=mix(c,vec3(.15,1.4,.7),ss(.02,.0,y)*(.4+.6*spara));gl_FragColor=vec4(tono(c),op);}`;
const VFIL = COM + `attribute float ord;attribute vec3 sem;uniform vec3 uP;uniform float tolto,vit;varying float o;void main(){vec3 p=position+.02*sin(sem*9.+T*.5+position.yzx*4.);float k=ss(ord,ord+.16,tolto*1.16);p=mix(p,uP,k*k);vec3 d=L-p;float r=length(d);float c=ss(.55,.95,dot(-d/r,Ld));o=vit*(1.-ss(.7,1.,k))*(.07+uI*c*.95/(.3+r*r*1.6))*(1.+2.*k);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const FFIL = `varying float o;void main(){gl_FragColor=vec4(vec3(.86,.93,.96)*o,o);}`;
const FCONO = COM + `varying vec3 w,n;varying float y;void main(){vec3 v=normalize(cameraPosition-w);float f=pow(abs(dot(normalize(n),v)),1.6);float k=ss(1.,.05,y)*f*uI*.085;gl_FragColor=vec4(vec3(1.,.93,.78)*k,k);}`;
const VPUN = COM + `attribute float ord;uniform vec3 uP;uniform float px;varying float o;void main(){float f=farm*1.5-ord*.5;f=clamp(f,0.,1.);vec3 s=position;vec3 p=uP+vec3(s.x*.34,s.y*.30-.30*f*(.6+.4*s.z),s.z*.30-.05)*f*(.35+.65*f)+.03*sin(s*8.+T*.8)*f;float r=length(p);if(r>.86)p*=.86/r;vec3 d=L-p;float c=ss(.5,.95,dot(-normalize(d),Ld));o=ss(0.,.05,f)*ss(1.,.55,farm*.62+ord*.1)*(.12+.5*c*uI);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);gl_PointSize=px*(3.+5.*fract(ord*17.))*(1.+f*1.5);}`;
const FPUN = `varying float o;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.0,d)*o;gl_FragColor=vec4(vec3(.90,.97,1.)*a,a);}`;
const griglia = (n: number) => { const g = new BufferGeometry(), p = new Float32Array((n + 1) ** 2 * 3), u = new Float32Array((n + 1) ** 2 * 2), ix: number[] = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const o = j * (n + 1) + i; u[o * 2] = i / n; u[o * 2 + 1] = j / n; if (i < n && j < n) ix.push(o, o + 1, o + n + 1, o + 1, o + n + 2, o + n + 1); } g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('uv', new BufferAttribute(u, 2)); g.setIndex(ix); return g; };
export class Vitreo {
  q = Math.min(devicePixelRatio, 1.6); tex: Texture; private R: WebGLRenderer; private S = new Scene(); private C = new PerspectiveCamera(60, 1, 0.02, 6); private U: Record<string, { value: any }> = {}; private luce: Mesh; private cono: Mesh; private ferri: Mesh[] = []; private gan: Mesh[] = []; private mem: Mesh; private fili: LineSegments; private pt: any; private sotto: Mesh; private W = 1; private H = 1; private lento = 0;
  constructor(public canvas: HTMLCanvasElement, retina: HTMLCanvasElement) {
    const R = (this.R = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })); R.setPixelRatio(1); R.outputColorSpace = LinearSRGBColorSpace; R.setClearColor(0x060403, 1);
    const t = new CanvasTexture(retina); t.colorSpace = NoColorSpace; t.anisotropy = 4; t.minFilter = LinearMipmapLinearFilter; this.tex = t; const U = this.U; for (const n of ['T', 'uI', 'uAmb', 'rughe', 'foro', 'dist', 'rott', 'gas', 'punti', 'spara', 'farm', 'Ar', 'pela', 'memb', 'tolto', 'vit', 'px']) U[n] = { value: 0 }; for (const n of ['L', 'Ld', 'A', 'B', 'A2', 'B2', 'uP']) U[n] = { value: new Vector3() }; U.uF = { value: new Vector2() }; U.M = { value: t };
    const mat = (v: string, f: string, o: any = {}) => new ShaderMaterial({ uniforms: { ...U, ...(o.u || {}) }, vertexShader: v, fragmentShader: f, side: DoubleSide, ...o.m }); const add = (m: any, ord = 0) => { m.frustumCulled = false; m.renderOrder = ord; this.S.add(m); return m; };
    const g = griglia(230); add(new Mesh(g, mat(VRET, FRET))); this.sotto = add(new Mesh(griglia(60), mat(COM + `varying vec2 q;varying vec3 w;void main(){q=uv*2.-1.;w=D(q)*.955;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, FSOTTO)), -1);
    this.mem = add(new Mesh(griglia(80), mat(VMEM, FMEM, { m: { transparent: true, depthWrite: false } })), 3);
    const tubo = (r0: number, r1: number, l: number, tipo: number) => add(new Mesh(new CylinderGeometry(r1, r0, l, 36, 1).translate(0, l / 2, 0), mat(VFER, FFER, { u: { tipo: { value: tipo }, op: { value: 1 } } })), 2);
    this.luce = tubo(0.0145, 0.0145, 2, 0); this.ferri = [tubo(0.0165, 0.0165, 2, 1), tubo(0.0135, 0.0135, 2, 2), tubo(0.0125, 0.0125, 2, 3), tubo(0.0055, 0.0055, 2, 4)]; this.gan = [tubo(0.0022, 0.0062, 0.1, 2), tubo(0.0022, 0.0062, 0.1, 2)];
    this.cono = add(new Mesh(new CylinderGeometry(0.62, 0.012, 1, 48, 1, true).translate(0, 0.5, 0), mat(VFER, FCONO, { m: { transparent: true, depthWrite: false, blending: AdditiveBlending } })), 5);
    let s = 7; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647; const p: number[] = [], o: number[] = [], e: number[] = []; for (let i = 0; i < 620; i++) { let a = new Vector3(rn() - 0.5, rn() - 0.5, rn() - 0.5).normalize().multiplyScalar(Math.cbrt(rn()) * 0.74); let d = new Vector3(rn() - 0.5, rn() - 0.5, rn() - 0.5).normalize(); const or = Math.min(0.86, Math.max(0, 0.42 - a.x * 0.35 - a.y * 0.2 + rn() * 0.3)), se = [rn(), rn(), rn()]; for (let j = 0; j < 9 + rn() * 12; j++) { const b = a.clone().addScaledVector(d, 0.032); if (b.length() > 0.84) break; p.push(...a.toArray(), ...b.toArray()); o.push(or, or); e.push(...se, ...se); d.add(new Vector3(rn() - 0.5, rn() - 0.5, rn() - 0.5).multiplyScalar(0.7)).normalize(); a = b; } }
    const fg = new BufferGeometry(); fg.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); fg.setAttribute('ord', new BufferAttribute(new Float32Array(o), 1)); fg.setAttribute('sem', new BufferAttribute(new Float32Array(e), 3)); this.fili = add(new LineSegments(fg, mat(VFIL, FFIL, { m: { transparent: true, depthWrite: false, blending: AdditiveBlending } })), 6);
    const n = 420, pp = new Float32Array(n * 3), po = new Float32Array(n); for (let i = 0; i < n; i++) { const v = new Vector3(rn() - 0.5, rn() - 0.5, rn() - 0.5).normalize().multiplyScalar(Math.sqrt(rn())); pp.set(v.toArray(), i * 3); po[i] = rn(); } const pg = new BufferGeometry(); pg.setAttribute('position', new BufferAttribute(pp, 3)); pg.setAttribute('ord', new BufferAttribute(po, 1)); this.pt = new Points(pg, mat(VPUN, FPUN, { m: { transparent: true, depthWrite: false, blending: AdditiveBlending } })); add(this.pt, 7); this.misura();
  }
  misura() { const c = this.canvas; if (!c.clientWidth) return; this.W = c.clientWidth; this.H = c.clientHeight; const k = Math.min(1, 1500 / this.W); this.R.setSize(Math.round(this.W * this.q * k), Math.round(this.H * this.q * k), false); this.C.aspect = this.W / this.H; this.C.updateProjectionMatrix(); }
  /** punto della retina (px 0-1500) sotto il dito */
  tocca(x: number, y: number): [number, number] | null { const b = this.canvas.getBoundingClientRect(), R = new Raycaster(); this.C.updateMatrixWorld(); R.setFromCamera(new Vector2(((x - b.left) / b.width) * 2 - 1, 1 - ((y - b.top) / b.height) * 2), this.C); const o = R.ray.origin, d = R.ray.direction, bb = o.dot(d), c = o.lengthSq() - 0.92 * 0.92, z = bb * bb - c; if (z < 0) return null; const p = o.clone().addScaledVector(d, -bb + Math.sqrt(z)).normalize(), t = Math.acos(Math.max(-1, Math.min(1, -p.z))), a = Math.min(0.98, t / TM), s = Math.hypot(p.x, p.y) || 1; return [750 + (p.x / s) * a * 750, 750 - (p.y / s) * a * 750]; }
  pix(x: number, y: number, r = 0.92): [number, number] { const v = dirRetina(x, y).multiplyScalar(r).project(this.C); return [((v.x + 1) / 2) * this.W, ((1 - v.y) / 2) * this.H]; }
  private posa(m: Mesh, p: Vector3, d: Vector3) { m.position.copy(p); m.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d)); }
  disegna(s: StatoV, ms = 16) {
    if (ms > 55) this.lento++; else this.lento = Math.max(0, this.lento - 1); if (this.lento > 8 && this.q > 0.6) { this.q *= 0.8; this.lento = 0; this.misura(); }
    const { U, C } = this; C.position.set(0, 0, 0.74); C.fov = s.fov; C.setViewOffset(this.W, this.H, -s.sx * this.W, -s.sy * this.H, this.W, this.H); C.lookAt(dirRetina(s.cx, s.cy).multiplyScalar(0.92)); C.updateMatrixWorld();
    U.T.value = (performance.now() / 1000) % 900; for (const [n, v] of [['uI', s.luce], ['uAmb', s.amb], ['rughe', s.rughe], ['foro', s.foro], ['dist', s.dist], ['rott', s.rott], ['gas', s.gas], ['punti', s.punti], ['spara', s.spara], ['farm', s.farm], ['pela', s.pela], ['memb', s.memb], ['tolto', s.tolto], ['vit', s.vit], ['px', this.q * (this.H / 700)]] as [string, number][]) U[n].value = v;
    const stretto = this.W < this.H; const inA = new Vector3(stretto ? -0.52 : -0.6, stretto ? -0.5 : -0.62, 0.36), inB = new Vector3(stretto ? 0.6 : 0.82, 0.3, 0.42);
    const mira = dirRetina(s.lx, s.ly).multiplyScalar(0.92), vL = inA.clone().sub(mira).normalize(), tip = mira.clone().addScaledVector(vL, Math.max(0.12, s.ld)); U.L.value.copy(tip); U.Ld.value.copy(vL).negate(); this.posa(this.luce, tip, vL); this.luce.visible = this.cono.visible = s.luce > 0.02; this.posa(this.cono, tip, vL.clone().negate()); this.cono.scale.set(s.ld, s.ld * 1.05, s.ld); this.cono.visible &&= s.vit * (1 - s.tolto) > 0.02 || s.farm > 0.02;
    const f = dirRetina(s.fx, s.fy).multiplyScalar(0.92), vF = inB.clone().sub(f).normalize(), pF = f.clone().addScaledVector(vF, s.fd + (1 - s.entra) * 1.6), on = s.ferro > 0 && s.entra > 0.01; U.uF.value.copy(uv(s.fx, s.fy)); U.uP.value.copy(pF); U.A.value.copy(pF); U.B.value.copy(pF).addScaledVector(vF, 1.2); U.Ar.value = on ? [0, 0.0165, 0.0135, 0.0125, 0.0055][s.ferro] : 0;
    this.ferri.forEach((m, i) => { m.visible = on && s.ferro === i + 1; const base = i === 1 ? pF.clone().addScaledVector(vF, 0.095) : pF; if (m.visible) this.posa(m, base, vF); }); const lat = new Vector3().crossVectors(vF, new Vector3(0, 0, 1)).normalize(); this.gan.forEach((m, i) => { m.visible = on && s.ferro === 2; if (m.visible) { const k = (i ? 1 : -1) * (0.0025 + 0.018 * s.apre), p = pF.clone().addScaledVector(lat, k); this.posa(m, p, pF.clone().addScaledVector(vF, 0.1).sub(p).normalize()); } });
    this.mem.visible = s.memb > 0.01; this.fili.visible = s.vit > 0.01 && s.tolto < 0.995; this.pt.visible = s.farm > 0.01 && s.farm < 1.6; this.sotto.visible = s.dist > 0.01 || s.foro > 0.01 || s.rott > 0.01; this.R.render(this.S, C);
  }
}
