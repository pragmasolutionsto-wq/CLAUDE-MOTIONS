// Cuore umano in 3D che batte davvero (three.js): pareti, valvole, papillari, coronarie, vene, sangue che scorre, sezione, gabbia toracica.
// Modello: BodyParts3D 4.0, © The Database Center for Life Science, CC BY 4.0 (credito obbligatorio nel footer). File: cuore.bin (e torace.bin, facoltativo), letti con modello3d.ts.
// Unità: 1 = 1 cm, origine al centro del cuore, +x = sinistra della persona, +y in alto, +z davanti. Riusabile per altri cardiologi e cardiochirurghi.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Group, Mesh, BufferGeometry, BufferAttribute, InstancedBufferGeometry, InstancedBufferAttribute, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, SphereGeometry, CylinderGeometry, TubeGeometry, CatmullRomCurve3,
  DirectionalLight, HemisphereLight, Vector3, Vector4, PMREMGenerator, ACESFilmicToneMapping, SRGBColorSpace, DoubleSide, FrontSide, type Material,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { carica as leggi, type Dati } from './modello3d';
export const carica = leggi;

export type StatoQ = {
  az: number; el: number; dist: number; tx: number; ty: number; tz: number; ox: number; oy: number; fov: number;
  /** contrazione dei ventricoli e degli atri 0-1, apertura delle valvole d'ingresso e d'uscita 0-1: di solito li riempie `battito()` */
  sv: number; sa: number; am: number; au: number;
  /** forza del battito (1 = riposo), cuore dilatato, pareti spesse, zona senza sangue davanti (discendente anteriore), restringimento visibile */
  forza: number; dil: number; spes: number; isc: number; stenosi: number;
  /** 0 = pieno, 1 = pareti trasparenti; `taglio` 0-1 fa entrare il piano di sezione; `sangue` = globuli; `torace` = costole; `cor` = coronarie accese */
  vetro: number; taglio: number; sangue: number; torace: number; cor: number; arrossa: number;
  /** testina dello stetoscopio (punto sul torace) e sonda: 0 = nascoste */
  ste: number; sx: number; sy: number; sz: number; sonda: number; giu: number;
};
export const RIPOSO: StatoQ = { az: 0, el: 0.06, dist: 34, tx: 0, ty: 0.9, tz: 0, ox: 0, oy: 0, fov: 26, sv: 0, sa: 0, am: 1, au: 0, forza: 1, dil: 0, spes: 0, isc: 0, stenosi: 0, vetro: 0, taglio: 0, sangue: 0, torace: 0, cor: 0, arrossa: 0, ste: 0, sx: 2, sy: 0, sz: 8, sonda: 0, giu: 0 };
export type VistaQ = { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; s: StatoQ; fondo: string; w: number; h: number };
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)); const ss = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Dalla fase del battito (0-1, 0 = complesso QRS) e dalla frequenza: contrazione, valvole. Più il cuore è veloce, più si accorcia la diastole. */
export const battito = (f: number, fc: number) => {
  const D = 60 / fc, t = (f % 1) * D, S = Math.min(0.31, 0.2 + 0.11 * (D / 0.86)), pr = Math.min(0.16, D * 0.22);
  const sv = t < S ? ss(0.03, S * 0.86, t) : 1 - ss(S, S + Math.min(0.2, (D - S) * 0.6), t); const a = t > D - pr ? ss(D - pr, D - pr * 0.45, t) : 1 - ss(0, 0.1, t);
  const am = t > S + 0.05 || t < 0.015 ? ss(S + 0.05, S + 0.13, t < 0.015 ? 9 : t) * (0.72 + 0.28 * Math.max(a, 1 - ss(S + 0.12, S + 0.3, t))) : 0, au = ss(0.05, 0.09, t) * (1 - ss(S - 0.02, S + 0.02, t)); return { sv, sa: t > D - pr ? a : a * 0.9, am: t < 0.05 ? am * (1 - ss(0, 0.045, t)) : am, au };
};
/** Deformazione del battito, in GLSL: la usano sia le pareti sia l'ecografia (scripts/eco.ts). B = (ventricoli, atri, mitrale aperta, aorta aperta), Q = (forza, dilatazione, spessore, ischemia) */
export const DEFORMA = `uniform vec4 B,Q;
const vec3 AX=vec3(.4736,-.3423,.8115), MI=vec3(.633,-.588,-2.086), TR=vec3(-2.68,-.55,.40), AO=vec3(-.56,2.30,-.80), PO=vec3(-.05,3.18,1.57);
vec3 deforma(vec3 p,float isc){
  vec3 a=p-MI; float t=dot(a,AX); vec3 r=a-AX*t; float rr=dot(r,r), v=smoothstep(-1.1,1.2,t), giu=smoothstep(-6.5,-.6,t);
  float forza=B.x*Q.x*(1.-.88*isc*smoothstep(1.,3.5,t));
  float k=forza*v*(.30*exp(-rr/5.5)+.105); k-=Q.y*v*(.10+.16*exp(-rr/9.)); k+=Q.z*v*.30*exp(-rr/3.6);
  float an=.16*forza*v*(t/6.-.25)*exp(-rr/26.); vec3 w=cross(AX,r); r=(r*cos(an)+w*sin(an))*(1.-k);
  t+=forza*1.35*giu*smoothstep(7.4,.2,t)-Q.y*.7*smoothstep(1.,7.,t);
  vec3 q=MI+AX*t+r; float at=(1.-smoothstep(-.9,.4,t))*smoothstep(-6.4,-3.2,t);
  vec3 c=p.x<-2.2?vec3(-4.2,.8,.4):vec3(-.2,1.2,-3.3); q=mix(q,c+(q-c)*(1.-.13*B.y),at); return q; }`;
const RUM = `float h31(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float rum(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); } float fbm(vec3 p){ return .5*rum(p)+.25*rum(p*2.03+3.1)+.125*rum(p*4.1+7.)+.0625*rum(p*8.2+1.); }`;
type Tipo = 'muscolo' | 'arteria' | 'vena' | 'cor' | 'corv' | 'valvola' | 'semil' | 'pap';
const PARTI: [string, Tipo, number][] = [['vent', 'muscolo', 0], ['la', 'muscolo', 0], ['ra', 'muscolo', 0], ['rosso', 'arteria', 0], ['blu', 'vena', 0], ['cava', 'vena', 0], ['vp', 'arteria', 1], ['mit', 'valvola', 0], ['tri', 'valvola', 1], ['aov', 'semil', 0], ['pov', 'semil', 1], ['pap', 'pap', 0], ['iva', 'cor', 1], ['cx', 'cor', 0], ['cdx', 'cor', 0], ['ven', 'corv', 0]];

export class Cuore {
  q = Math.min(devicePixelRatio, 1.75); private r: WebGLRenderer; private scena = new Scene(); private cam = new PerspectiveCamera(26, 1, 0.5, 300); private W = 0; private H = 0;
  private u = { B: { value: new Vector4() }, Q: { value: new Vector4(1, 0, 0, 0) }, piano: { value: new Vector4(0, 0, 1, 99) }, vetro: { value: 0 }, stenosi: { value: 0 }, cor: { value: 0 }, arrossa: { value: 0 }, acceso: { value: 0 } };
  private pezzi: { m: Mesh; t: Tipo }[] = []; private glob: Mesh; private uG = { op: { value: 0 } }; private percorsi: { c: CatmullRomCurve3; ro: boolean; r: number[] }[] = []; private us: Float32Array; private gpos: Float32Array; private lato: Uint8Array; private caso: Float32Array; private NG = 1300; private torace: Mesh | null = null; private uT = { value: 0 }; private ste = new Group(); private sonda = new Group();
  constructor(private d: Dati, tor?: Dati) {
    this.r = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); this.r.setPixelRatio(1); this.r.toneMapping = ACESFilmicToneMapping; this.r.outputColorSpace = SRGBColorSpace; this.r.toneMappingExposure = 0.92;
    const pm = new PMREMGenerator(this.r); this.scena.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture; this.scena.environmentIntensity = 0.36; const k = new DirectionalLight(0xfff6ee, 2.5); k.position.set(-7, 11, 13); const b = new DirectionalLight(0xbfd8ff, 1.1); b.position.set(12, 3, -6); this.scena.add(k, b, new HemisphereLight(0xffffff, 0x8a93a5, 0.5));
    for (const [n, t, v] of PARTI) { const m = new Mesh(this.geo(n), this.materiale(t, v)); m.frustumCulled = false; this.scena.add(m); this.pezzi.push({ m, t }); }
    // globuli: due circuiti, destro (blu) e sinistro (rosso)
    const c = (p: number[][], r: number[], ro: boolean) => this.percorsi.push({ c: new CatmullRomCurve3(p.map((v) => new Vector3(...(v as [number, number, number])))), ro, r });
    c([[-4.2, 8.4, -1.2], [-4.2, 5.6, -1], [-4.3, 2.4, 0], [-3.9, 0.2, 0.6], [-2.6, -0.7, 0.8], [-1, -1.6, 2.2], [0.3, -2.2, 3.4], [0.5, -0.4, 3.6], [0.2, 1.6, 2.9], [-0.05, 3.2, 1.6], [0.1, 4.8, 0.4], [1.2, 6, -1.6], [3.6, 5.2, -4.4]], [0.55, 0.7, 1.1, 0.9, 0.75, 0.9, 0.7, 0.8, 0.7, 0.65, 0.7, 0.6, 0.4], false);
    c([[4.6, 3.4, -2.6], [2.4, 3.6, -3.6], [0.6, 2, -3.6], [0.6, 0.4, -3], [0.8, -0.8, -1.4], [2, -1.6, 0.6], [2.7, -2, 1.9], [1.7, -0.6, 1.2], [0.4, 0.9, 0.1], [-0.55, 2.3, -0.8], [-1.6, 4.4, -0.5], [-1.9, 6.6, -0.9], [-0.7, 8.4, -2.6], [0.1, 7.9, -5.2], [0.3, 6.2, -6.8]], [0.35, 0.5, 0.9, 0.8, 0.75, 0.9, 0.6, 0.7, 0.65, 0.6, 0.75, 0.75, 0.7, 0.65, 0.6], true);
    this.us = new Float32Array(this.NG); this.lato = new Uint8Array(this.NG); this.caso = new Float32Array(this.NG * 3); this.gpos = new Float32Array(this.NG * 3); let sd = 7; const rn = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }; const col = new Float32Array(this.NG * 3);
    for (let i = 0; i < this.NG; i++) { this.lato[i] = i % 2; this.us[i] = rn(); const a = rn() * 6.283, rr = Math.sqrt(rn()); this.caso[i * 3] = Math.cos(a) * rr; this.caso[i * 3 + 1] = Math.sin(a) * rr; this.caso[i * 3 + 2] = rn(); const k2 = 0.8 + rn() * 0.35; col.set(i % 2 ? [0.8 * k2, 0.035, 0.04] : [0.07, 0.12 * k2, 0.5 * k2], i * 3); }
    const g0 = new SphereGeometry(0.115, 10, 7), g = new InstancedBufferGeometry(); g.index = g0.index; g.setAttribute('position', g0.attributes.position); g.setAttribute('normal', g0.attributes.normal); g.setAttribute('ip', new InstancedBufferAttribute(this.gpos, 3)); g.setAttribute('ic', new InstancedBufferAttribute(col, 3)); g.setAttribute('ir', new InstancedBufferAttribute(this.caso, 3)); g.instanceCount = this.NG;
    const mg = new MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.35, clearcoat: 0.5, transparent: true }); mg.customProgramCacheKey = () => 'glob'; mg.onBeforeCompile = (s) => { Object.assign(s.uniforms, this.u, this.uG); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 ip,ic,ir; varying vec3 vC; ${DEFORMA}`).replace('#include <begin_vertex>', 'vC=ic; float an=ir.z*40.+ip.y*1.3; vec3 pp=position*vec3(1.,.42,1.); pp=vec3(pp.x*cos(an)-pp.y*sin(an),pp.x*sin(an)+pp.y*cos(an),pp.z); vec3 transformed=deforma(ip,0.)+pp*(.75+.5*ir.z);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; uniform float op;').replace('#include <color_fragment>', 'diffuseColor=vec4(vC,op);'); };
    this.glob = new Mesh(g, mg); this.glob.frustumCulled = false; this.glob.renderOrder = 3; this.scena.add(this.glob);
    if (tor) this.metti(tor); this.attrezzi();
  }
  /** aggiunge le costole (torace.bin), anche dopo */
  metti(t: Dati) { const p = t.parti.torace, g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(p.pos, 3)); g.setIndex(new BufferAttribute(p.idx, 1)); g.computeVertexNormals(); const m = new MeshStandardMaterial({ color: 0xd9d2c2, roughness: 0.7, transparent: true, depthWrite: false, side: FrontSide }); m.customProgramCacheKey = () => 'torace'; m.onBeforeCompile = (s) => { s.uniforms.ot = this.uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float ot; varying vec3 vP;').replace('#include <opaque_fragment>', 'float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),1.5); diffuseColor.a=ot*mix(.34,.92,fr)*smoothstep(-9.,-1.,vP.z)*smoothstep(-19.,-9.,vP.y); if(!gl_FrontFacing) discard;\n#include <opaque_fragment>'); }; this.torace = new Mesh(g, m); this.torace.renderOrder = 6; this.scena.add(this.torace); }
  private attrezzi() {
    const ac = new MeshPhysicalMaterial({ color: 0xc9ced6, metalness: 0.9, roughness: 0.22 }), mb = new MeshStandardMaterial({ color: 0xe9ebee, roughness: 0.5 }), tu = new MeshPhysicalMaterial({ color: 0x16264f, roughness: 0.42, clearcoat: 0.4 }); const cil = (a: number, b: number, h: number, z: number, m: Material) => { const g = new Mesh(new CylinderGeometry(a, b, h, 48).rotateX(Math.PI / 2), m); g.position.z = z; return g; };
    this.ste.add(cil(1.75, 1.85, 0.5, 0.25, ac), cil(1.55, 1.55, 0.06, -0.02, mb), cil(1.25, 1.7, 0.35, 0.65, ac), cil(0.45, 0.5, 0.8, 1.1, ac)); this.ste.add(new Mesh(new TubeGeometry(new CatmullRomCurve3([[0, 0, 1.3], [0.2, 0.9, 2.2], [1.6, 3.4, 3], [4.6, 7, 3.4], [6, 13, 3], [5, 24, 2]].map((p) => new Vector3(...(p as [number, number, number])))), 90, 0.32, 12), tu)); this.scena.add(this.ste);
    const so = new MeshPhysicalMaterial({ color: 0xeceff3, roughness: 0.4, clearcoat: 0.4 }); const tes = new Mesh(new SphereGeometry(1, 32, 20), new MeshStandardMaterial({ color: 0x2a3140, roughness: 0.6 })); tes.scale.set(1.35, 0.8, 0.55); const co = new Mesh(new CylinderGeometry(0.62, 1.05, 4.6, 36).rotateX(Math.PI / 2), so); co.scale.x = 1.15; co.position.z = 2.5; const fi = new Mesh(new TubeGeometry(new CatmullRomCurve3([[0, 0, 4.6], [0, -0.4, 7], [2, -3, 9], [6, -9, 9], [9, -20, 6]].map((p) => new Vector3(...(p as [number, number, number])))), 60, 0.26, 10), new MeshStandardMaterial({ color: 0x3a4252, roughness: 0.6 })); this.sonda.add(tes, co, fi);
    const V = [0, 0, 0], I: number[] = []; const N = 40, A = 0.7, R = 13; for (let i = 0; i <= N; i++) { const a = -A + (2 * A * i) / N; V.push(Math.sin(a) * R, 0, -Math.cos(a) * R); if (i) I.push(0, i, i + 1); } const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(V), 3)); g.setIndex(I); const vt = new Mesh(g, new MeshBasicMaterial({ color: 0x5fb4ff, transparent: true, opacity: 0.3, side: DoubleSide, depthWrite: false })); vt.renderOrder = 7; this.sonda.add(vt); this.scena.add(this.sonda);
  }
  /** orienta la sonda: punta p, direzione del fascio d, asse laterale l (stessi vettori di eco.ts) */
  punta(p: number[], d: number[], l: number[]) { const D = new Vector3(...(d as [number, number, number])).normalize(), L = new Vector3(...(l as [number, number, number])).normalize(), N = new Vector3().crossVectors(D, L).normalize(); const L2 = new Vector3().crossVectors(N, D).normalize(); this.sonda.matrixAutoUpdate = true; this.sonda.position.set(p[0], p[1], p[2]); const Z = D.clone().negate(), Y = new Vector3().crossVectors(Z, L2); this.sonda.matrix.makeBasis(L2, Y, Z); this.sonda.quaternion.setFromRotationMatrix(this.sonda.matrix); }
  private geo(n: string) { const p = this.d.parti[n], g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(p.pos, 3)); g.setIndex(new BufferAttribute(p.idx, 1)); const nv = p.pos.length / 3, e = new Float32Array(nv * 3); for (let i = 0; i < nv; i++) { e[i * 3] = (p.ao[i] & 15) / 15; e[i * 3 + 1] = (p.ao[i] >> 4) / 15; e[i * 3 + 2] = p.c ? p.c[i] / 255 : 0; } g.setAttribute('ex', new BufferAttribute(e, 3)); g.computeVertexNormals(); return g; }
  private materiale(t: Tipo, v: number) {
    const m = new MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.42, clearcoat: t === 'muscolo' || t === 'cor' ? 0.55 : 0.35, clearcoatRoughness: 0.3, side: DoubleSide, transparent: true }); m.customProgramCacheKey = () => 'cuore-' + t + v; const muove = t === 'valvola' ? `{ vec3 C=${v ? 'TR' : 'MI'}; vec3 a=p-C; float h=dot(a,AX); if(h>-.4){ vec3 r=a-AX*h; float f=clamp((h+.4)/2.6,0.,1.), ch=1.-B.z; r*=mix(1.,mix(1.,.12,pow(f,.8)),ch); h=mix(h,-.35+.75*f,ch); p=C+AX*h+r; } }` : t === 'semil' ? `{ vec3 C=${v ? 'PO' : 'AO'}, N=${v ? 'normalize(vec3(-.05,.86,-.5))' : 'normalize(vec3(-.42,.9,.1))'}; vec3 a=p-C; float h=dot(a,N); vec3 r=a-N*h; float l=length(r); r*=mix(1.,max(1.,.95/max(l,.12)),B.w*.9); p=C+N*h+r; }` : '';
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 ex; varying vec3 vL,vE; ${DEFORMA}\nvec3 posa(vec3 p){ ${muove} return deforma(p,ex.z*Q.w); }`)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normal; { vec3 t1=normalize(abs(normal.y)<.9?cross(normal,vec3(0.,1.,0.)):cross(normal,vec3(1.,0.,0.))),t2=cross(normal,t1); vec3 p0=posa(position); objectNormal=normalize(cross(posa(position+t1*.05)-p0,posa(position+t2*.05)-p0)); if(dot(objectNormal,normal)<0.) objectNormal=-objectNormal; }')
        .replace('#include <begin_vertex>', 'vec3 transformed=posa(position); vL=position; vE=ex;');
      const colore = t === 'muscolo' ? `float fi=rum(vec3(vL.x*5.+vL.y*3.,vL.y*2.2-vL.z*4.,vL.z*2.)*2.2), n=fbm(vL*1.6), n2=fbm(vL*4.3+7.); vec3 mu=mix(vec3(.235,.018,.014),vec3(.44,.058,.040),.35*fi+.65*n); mu=mix(mu,mu*1.18+vec3(.10,.0,.0),arrossa);
          vec3 gr=mix(vec3(.62,.36,.13),vec3(.80,.56,.27),n2); float fa=smoothstep(.50,.92,vE.y*(.40+.95*n2)); mu=mix(mu,vec3(.46,.17,.10),.25*smoothstep(.55,.8,n2)); diffuseColor.rgb=mix(mu,gr,fa*.8); float is=vE.z*Q.w; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.095,.045,.13)*(.75+.7*n2),is*.9); diffuseColor.rgb*=mix(.45,1.,vE.x);`
        : t === 'arteria' ? `float n=fbm(vL*2.6); diffuseColor.rgb=mix(vec3(.55,.10,.07),vec3(.72,.24,.17),n)*mix(.5,1.,vE.x);` : t === 'vena' ? `float n=fbm(vL*2.6); diffuseColor.rgb=mix(vec3(.07,.12,.33),vec3(.17,.24,.48),n)*mix(.5,1.,vE.x);`
        : t === 'cor' ? `diffuseColor.rgb=mix(vec3(.50,.03,.02),vec3(.85,.06,.03),cor);${v ? 'float st=length(vL-vec3(3.05,2.05,2.05)); float giu=smoothstep(2.3,1.7,vL.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.05,.13),stenosi*giu*.92);' : ''}` : t === 'corv' ? 'diffuseColor.rgb=vec3(.09,.12,.33);' : t === 'pap' ? 'diffuseColor.rgb=mix(vec3(.36,.045,.035),vec3(.52,.11,.08),fbm(vL*3.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.14,.26),vE.z*Q.w*.85);' : 'diffuseColor.rgb=mix(vec3(.74,.55,.44),vec3(.88,.74,.62),fbm(vL*3.));';
      const emi = t === 'cor' ? `totalEmissiveRadiance+=vec3(.85,.07,.03)*cor*.55${v ? '*(1.-stenosi*smoothstep(2.3,1.7,vL.y))' : ''};` : t === 'corv' ? '' : '';
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec4 piano,Q; uniform float vetro,stenosi,cor,arrossa; varying vec3 vL,vE; bool cap=false; ${RUM}`)
        .replace('#include <color_fragment>', `if(dot(vL,piano.xyz)>piano.w) discard; ${t === 'valvola' || t === 'semil' ? '' : 'cap=!gl_FrontFacing;'} ${colore} if(cap){ diffuseColor.rgb=${t === 'muscolo' || t === 'pap' ? 'mix(vec3(.46,.07,.055),vec3(.60,.14,.10),fbm(vL*vec3(5.,5.,5.)))' : t === 'vena' || t === 'corv' ? 'vec3(.22,.27,.50)' : 'vec3(.74,.33,.24)'}; ${t === 'muscolo' ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.14,.07,.16),vE.z*Q.w*.85);' : ''} }`)
        .replace('#include <normal_fragment_maps>', `if(cap) normal=normalize((viewMatrix*vec4(piano.xyz,0.)).xyz); ${t === 'muscolo' ? 'else { vec3 g=vL*7.; float e=.35,a=fbm(g),b1=fbm(g+vec3(e,0.,0.)),b2=fbm(g+vec3(0.,e,0.)); normal=normalize(normal-vec3(b1-a,b2-a,0.)*1.15); }' : ''}`)
        .replace('#include <emissivemap_fragment>', emi)
        .replace('#include <opaque_fragment>', t === 'muscolo' || t === 'arteria' || t === 'vena' || t === 'corv' ? `float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),1.7); diffuseColor.a=mix(1.,${t === 'corv' ? '.0' : 'mix(.05,.62,fr)'},vetro);\n#include <opaque_fragment>` : '#include <opaque_fragment>');
    }; return m;
  }
  /** fa avanzare i globuli: `dt` in secondi, `portata` = velocità (1 = riposo) */
  scorri(dt: number, s: StatoQ, portata = 1) {
    for (let i = 0; i < this.NG; i++) { const L = this.lato[i], P = this.percorsi[L], u = this.us[i], mi = L ? 0.3 : 0.3, us = L ? 0.6 : 0.72; const vel = u < mi ? 0.1 + 0.32 * s.am : u < us ? 0.03 + 0.5 * s.am * ss(us, mi, u) + 0.75 * s.au * ss(mi + 0.05, us, u) : 0.1 + 0.8 * s.au; let n = u + dt * vel * portata * (0.8 + 0.4 * this.caso[i * 3 + 2]) * 0.55; if (n >= 1) n -= 1; this.us[i] = n; const c = P.c.getPoint(n), k = n * (P.r.length - 1), j = Math.floor(k), r = P.r[j] + (P.r[Math.min(j + 1, P.r.length - 1)] - P.r[j]) * (k - j); this.gpos[i * 3] = c.x + this.caso[i * 3] * r; this.gpos[i * 3 + 1] = c.y + this.caso[i * 3 + 1] * r * 0.9; this.gpos[i * 3 + 2] = c.z + (this.caso[i * 3 + 2] * 2 - 1) * r * 0.8; }
    ((this.glob.geometry as InstancedBufferGeometry).attributes.ip as InstancedBufferAttribute).needsUpdate = true;
  }
  vista(canvas: HTMLCanvasElement, s: Partial<StatoQ>, fondo: string): VistaQ { const v = { canvas, s: { ...RIPOSO, ...s }, fondo, w: 0, h: 0, ctx: canvas.getContext('2d', { alpha: false })! } as VistaQ; this.misura(v); return v; }
  misura(v: VistaQ) { const w = v.canvas.clientWidth, h = v.canvas.clientHeight; if (!w || !h) return; v.w = w; v.h = h; const q = Math.min(this.q, Math.sqrt(2.4e6 / (w * h))); v.canvas.width = Math.round(w * q); v.canvas.height = Math.round(h * q); }
  private camera(v: VistaQ) { const s = v.s, c = this.cam; c.fov = s.fov; c.aspect = v.w / v.h; const t = new Vector3(s.tx, s.ty, s.tz); c.position.set(t.x + Math.sin(s.az) * Math.cos(s.el) * s.dist, t.y + Math.sin(s.el) * s.dist, t.z + Math.cos(s.az) * Math.cos(s.el) * s.dist); c.up.set(0, 1, 0); c.lookAt(t); c.setViewOffset(v.w, v.h, -s.ox * v.w, s.oy * v.h, v.w, v.h); c.near = Math.max(0.5, s.dist - 30); c.far = s.dist + 60; c.updateProjectionMatrix(); c.updateMatrixWorld(true); }
  /** posizione in px sullo schermo di un punto del modello */
  schermo(v: VistaQ, x: number, y: number, z: number) { this.camera(v); const p = new Vector3(x, y, z).project(this.cam); return { x: ((p.x + 1) / 2) * v.w, y: ((1 - p.y) / 2) * v.h }; }
  disegna(v: VistaQ, fermo = false) {
    if (!v.w) return; const s = v.s, W = v.canvas.width, H = v.canvas.height; if (this.W !== W || this.H !== H) { this.W = W; this.H = H; this.r.setSize(W, H, false); } this.r.setClearColor(new Color(v.fondo), 1); this.camera(v);
    this.u.B.value.set(s.sv, s.sa, s.am, s.au); this.u.Q.value.set(s.forza, s.dil, s.spes, s.isc); this.u.vetro.value = s.vetro; this.u.stenosi.value = s.stenosi; this.u.cor.value = s.cor; this.u.arrossa.value = s.arrossa; const n = new Vector3(0.22, 0.42, 0.88).normalize(); this.u.piano.value.set(n.x, n.y, n.z, s.taglio > 0.001 ? 7 - 6.35 * s.taglio : 99);
    const vt = s.vetro > 0.02; for (const p of this.pezzi) { const m = p.m.material as MeshPhysicalMaterial, tr = p.t === 'muscolo' || p.t === 'arteria' || p.t === 'vena' || p.t === 'corv'; m.depthWrite = !(tr && vt); m.side = tr && vt && s.taglio < 0.01 ? FrontSide : DoubleSide; p.m.renderOrder = tr && vt ? 4 : 0; p.m.visible = !((p.t === 'corv' || (vt && p.t === 'pap')) && s.vetro > 0.95 && p.t === 'corv'); }
    this.glob.visible = s.sangue > 0.01; this.uG.op.value = s.sangue; if (this.torace) this.torace.visible = s.torace > 0.01; this.uT.value = s.torace;
    this.ste.visible = s.ste > 0.01; this.ste.position.set(s.sx, s.sy, s.sz + (1 - s.ste) * 14); this.ste.rotation.set(-0.12 - s.sy * 0.01, s.sx * 0.045, 0); this.sonda.visible = s.sonda > 0.01;
    void fermo; this.r.render(this.scena, this.cam); v.ctx.fillStyle = v.fondo; v.ctx.fillRect(0, 0, W, H); v.ctx.drawImage(this.r.domElement, 0, 0);
  }
}
