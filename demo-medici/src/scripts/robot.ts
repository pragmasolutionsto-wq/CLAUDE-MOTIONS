// Chirurgia robotica del ginocchio in 3D (three.js): femore e tibia veri con i sei tagli della protesi già calcolati, componenti ricavate dalla forma del ginocchio, protesi parziali, antenne, puntatore, braccio robotico con lama o fresa.
// Geometria delle ossa: Z-Anatomy / BodyParts3D, CC BY-SA 4.0 (credito nel footer). Protesi, antenne e braccio sono generati. 1 unità = 100 mm. Ginocchio destro, interno = +x, davanti = +z.
// Un solo renderer disegna in più canvas 2D: disegna(tela). Riusabile per altri ortopedici.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Group, Mesh, BufferGeometry, BufferAttribute, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, ShaderMaterial, DirectionalLight, HemisphereLight,
  Vector2, Vector3, Matrix4, Quaternion, Raycaster, Plane, PMREMGenerator, CylinderGeometry, SphereGeometry, BoxGeometry, TorusGeometry, LatheGeometry, TubeGeometry, CatmullRomCurve3, InstancedMesh, ACESFilmicToneMapping, SRGBColorSpace,
  PCFShadowMap, DoubleSide, AdditiveBlending, PlaneGeometry, DataTexture, RedFormat, LinearFilter, type Material,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

type Pezzo = { pos: Float32Array; idx: Uint16Array; ao: Uint8Array; c?: Uint8Array };
export type DatiR = { asse: [number, number]; rotula: number[]; piani: Record<string, [number, number, number, number]>; orlo: [number, number][]; parti: Record<string, Pezzo> };
let cache: Promise<DatiR> | null = null;
export const caricaRobot = (url: string) => (cache ??= fetch(url).then((r) => { if (!r.ok) throw new Error('modello'); return new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }).then((buf) => {
  const n = new DataView(buf).getUint32(0, true); const h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); const B = new Uint8Array(buf, 4 + n); const parti: DatiR['parti'] = {}; let o = 0; const M = 2 ** h.bit - 1;
  const u16 = (m: number, f: (v: number, i: number) => void) => { for (let i = 0; i < m; i++) f(B[o + i] | (B[o + m + i] << 8), i); o += 2 * m; };
  const u8 = (m: number) => { const r = new Uint8Array(m); let v = 0; for (let i = 0; i < m; i++) r[i] = v = (v + B[o + i]) & 255; o += m; return r; };
  for (const [k, p] of Object.entries(h.parti as Record<string, any>)) {
    const pos = new Float32Array(p.nv * 3), idx = new Uint16Array(p.ni);
    for (let j = 0; j < 3; j++) { let v = 0; const e = (p.mx[j] - p.mn[j]) / M; u16(p.nv, (d, i) => { v += d & 1 ? -(d + 1) / 2 : d / 2; pos[i * 3 + j] = p.mn[j] + v * e; }); }
    let alto = 0; u16(p.ni, (d, i) => { const v = alto - d; idx[i] = v; if (v >= alto) alto = v + 1; });
    const ao = u8(p.nv); parti[k] = { pos, idx, ao, c: p.c === undefined ? undefined : u8(p.nv) };
  }
  return { ...h, parti } as DatiR;
}));

export const BASER = {
  flex: 0, perno: 0.5, az: 0.4, el: 0.12, dist: 5.4, tx: 0, ty: 0, tz: 0.05, ox: 0, oy: 0,
  tac: 0, // 0 = solo linee della TAC, 1 = osso ricostruito
  linee: 0, ant: 0, pen: 0, punti: 0, piano: 0, tagli: 0, braccio: 0, prot: 0, inserto: 1, rotula: 1, lati: 1, osso: 1,
  fT: 0, fR: 0, fY: 0, tT: 0, usM: 0, usL: 0, usP: 0, unM: 0, unL: 0, unP: 0, fresa: 0, maschera: 0, vasi: 0, menischi: 1, crociato: 1, femore: 1,
};
export type StatoR = typeof BASER;
const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)); export const sR = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const RAD = Math.PI / 180, Y = new Vector3(0, 1, 0);
export const TAGLI = ['fD', 'fA', 'fP', 'fK', 'fQ', 't'] as const;
// avanzamento della lama nel piano: punto di arrivo e direzione, nel sistema dell'osso
const LAMA: Record<string, { p: [number, number, number]; d: [number, number, number]; l: number; n: [number, number, number] }> = {
  fD: { p: [0.02, 0, -0.2], d: [0, 0, -1], l: 0.72, n: [0, -1, 0] }, fA: { p: [0, 0.5, 0.395], d: [0, 1, 0.19], l: 0.66, n: [0, 0.19, -1] }, fP: { p: [0.03, 0.3, -0.115], d: [0, 1, 0], l: 0.5, n: [0, 0, -1] },
  fK: { p: [0.02, 0.13, 0.33], d: [0, 1.05, 1], l: 0.42, n: [0, -1, 1.05] }, fQ: { p: [0.03, 0.1, -0.13], d: [0, 1, -1], l: 0.42, n: [0, -1, -1] }, t: { p: [0, -0.222, -0.16], d: [0, -0.07, -1], l: 0.7, n: [0, 1, -0.07] },
};
const RUMORE = `float h31(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float rumore(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

export class Robot {
  s: StatoR = { ...BASER }; tela = document.createElement('canvas'); r: WebGLRenderer; scena = new Scene(); cam = new PerspectiveCamera(26, 1, 0.1, 60);
  radice = new Group(); gF = new Group(); gT = new Group(); gR = new Group(); parti: Record<string, Mesh> = {}; punta = new Vector3(); lato = new Vector2(); verde = new Color('#2FBF71');
  // per la fresa guidata: posizione della punta sul piano della tibia; null = la decide `tagli`
  mano: { x: number; z: number; alza: number; trema: number } | null = null; verso: [number, number, number] = [0.8, -0.85, -0.12]; mask = new DataTexture(new Uint8Array(96 * 96), 96, 96, RedFormat);
  private os: Record<string, any> = {}; private U = { uTac: { value: 0 }, uVerde: { value: 0 }, uUs: { value: new Vector3() }, uMask: { value: this.mask }, uMon: { value: 0 }, uAcc: { value: this.verde } };
  private linee: Mesh[] = []; private foglio!: Mesh; private antF = new Group(); private antT = new Group(); private penna = new Group(); private pti!: InstancedMesh; private siti: { p: Vector3; t: boolean; n: Vector3 }[] = [];
  private b = { base: new Group(), l1: new Group(), l2: new Group(), polso: new Group(), lama: new Group(), fresa: new Group() }; private ferri: Record<string, MeshStandardMaterial> = {}; private w = 0; private h = 0; spalla = new Vector3(-4.3, -0.9, 3.2); private vasi = new Group();
  private rest: Record<string, { p: Float32Array; w: Float32Array }> = {}; private ultF = -99;

  constructor(public d: DatiR) {
    this.r = new WebGLRenderer({ canvas: this.tela, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }); this.r.setClearColor(0, 0); this.r.toneMapping = ACESFilmicToneMapping; this.r.toneMappingExposure = 0.92; this.r.outputColorSpace = SRGBColorSpace; this.r.shadowMap.enabled = true; this.r.shadowMap.type = PCFShadowMap;
    const pm = new PMREMGenerator(this.r); this.scena.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture; this.scena.environmentIntensity = 0.34; pm.dispose(); this.mask.magFilter = this.mask.minFilter = LinearFilter;
    const k = new DirectionalLight(0xfffaf2, 2.3); k.position.set(2.6, 4.4, 4.2); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); Object.assign(k.shadow.camera, { left: -1.8, right: 1.8, top: 1.8, bottom: -1.8, near: 1, far: 12 }); k.shadow.bias = -0.0006; k.shadow.normalBias = 0.012; k.shadow.radius = 4;
    const rim = new DirectionalLight(0x8fc0ff, 1.6); rim.position.set(-3.5, 1.5, -3); this.scena.add(k, rim, new HemisphereLight(0xe6f1ff, 0x142236, 0.32), this.radice); this.radice.add(this.gF, this.gT, this.gR);
    const osso = this.osso(false), pezzo = this.osso(true);
    const geo = (n: string) => { const p = d.parti[n], g = new BufferGeometry(), nv = p.pos.length / 3; g.setAttribute('position', new BufferAttribute(p.pos, 3)); g.setIndex(new BufferAttribute(p.idx, 1)); const a = new Float32Array(nv * 2); for (let i = 0; i < nv; i++) { a[i * 2] = p.ao[i] / 255; a[i * 2 + 1] = p.c ? p.c[i] / 127 : 0; } g.setAttribute('aX', new BufferAttribute(a, 2)); g.computeVertexNormals(); return g; };
    const agg = (n: string, g: Group, m: Material) => { const o = new Mesh(geo(n), m); o.name = n; o.castShadow = o.receiveShadow = true; g.add(o); return (this.parti[n] = o); };
    agg('femC', this.gF, osso); for (const n of ['fD', 'fA', 'fP', 'fK', 'fQ']) agg(n, this.gF, pezzo); agg('tibC', this.gT, osso); for (const n of ['tM', 'tL', 'tC']) agg(n, this.gT, pezzo); agg('perone', this.gT, osso); agg('rotula', this.gR, osso);
    const metal = new MeshPhysicalMaterial({ color: 0xdfe5ea, metalness: 1, roughness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.1, envMapIntensity: 2.6 }), titanio = new MeshPhysicalMaterial({ color: 0xa9b2ba, metalness: 1, roughness: 0.42, envMapIntensity: 2 }), plast = new MeshPhysicalMaterial({ color: 0xf5f7f8, roughness: 0.32, clearcoat: 0.35 });
    agg('pF', this.gF, metal); agg('pT', this.gT, titanio); agg('pI', this.gT, plast); agg('uM', this.gF, metal); agg('uL', this.gF, metal); agg('uP', this.gF, metal); agg('tMp', this.gT, titanio); agg('tLp', this.gT, titanio); agg('iM', this.gT, plast); agg('iL', this.gT, plast);
    const leg = new MeshPhysicalMaterial({ color: 0xe6dccd, roughness: 0.42, clearcoat: 0.4 }), men = new MeshPhysicalMaterial({ color: 0xbcd6de, roughness: 0.34, clearcoat: 0.6 }); agg('mm', this.gT, men); agg('ml', this.gT, men);
    for (const n of ['cme', 'cla', 'lcp']) { const o = agg(n, this.radice, leg), p = d.parti[n].pos; let y0 = 9, y1 = -9; for (let i = 1; i < p.length; i += 3) { y0 = Math.min(y0, p[i]); y1 = Math.max(y1, p[i]); } const w = new Float32Array(p.length / 3); for (let i = 0; i < w.length; i++) w[i] = 1 - sR(y0 + (y1 - y0) * 0.1, y1 - (y1 - y0) * 0.1, p[i * 3 + 1]); this.rest[n] = { p: p.slice(), w }; o.frustumCulled = false; }

    // linee della TAC
    const ml = new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uK: { value: 0 }, uTac: this.U.uTac, uC: { value: new Color('#6FB7FF') } }, vertexShader: 'varying vec3 vP;varying vec3 vN;varying vec3 vV;void main(){vP=position;vec4 m=modelViewMatrix*vec4(position,1.);vV=-m.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*m;}',
      fragmentShader: 'uniform float uK,uTac;uniform vec3 uC;varying vec3 vP;varying vec3 vN;varying vec3 vV;void main(){float y=vP.y*24.;float w=fwidth(y);float l=1.-smoothstep(w*.7,w*1.7,abs(fract(y)-.5));l*=1.-smoothstep(.35,.9,w);float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.);float sotto=smoothstep(0.,.02,mix(1.75,-2.1,uTac)-vP.y);float fine=smoothstep(1.55,.7,abs(vP.y));gl_FragColor=vec4(uC,(l*.75+f*.35+.04)*uK*fine*sotto);}' });
    for (const [n, g] of [['femC', this.gF], ['fD', this.gF], ['fA', this.gF], ['fP', this.gF], ['fK', this.gF], ['fQ', this.gF], ['tibC', this.gT], ['tM', this.gT], ['tL', this.gT], ['tC', this.gT], ['perone', this.gT], ['rotula', this.gR]] as [string, Group][]) { const o = new Mesh(this.parti[n].geometry, ml); o.renderOrder = 3; g.add(o); this.linee.push(o); }
    this.foglio = new Mesh(new PlaneGeometry(1.7, 1.5), new MeshBasicMaterial({ color: 0x6fb7ff, transparent: true, opacity: 0.16, side: DoubleSide, depthWrite: false })); this.foglio.rotation.x = -Math.PI / 2; this.foglio.position.z = 0.1; this.foglio.renderOrder = 4; this.radice.add(this.foglio);
    const bordo = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial({ color: 0xa8d5ff })); for (const [x, y, a, b2] of [[0, 0.75, 1.7, 0.008], [0, -0.75, 1.7, 0.008], [0.85, 0, 0.008, 1.5], [-0.85, 0, 0.008, 1.5]]) { const o = bordo.clone(); o.position.set(x, y, 0); o.scale.set(a, b2, 0.008); this.foglio.add(o); }
    this.ferramenta(); this.sagoma(); this.punti(); this.radice.add(this.vasi);
    const tubo = (c: number, x: number) => { const m = new Mesh(new TubeGeometry(new CatmullRomCurve3([new Vector3(x + 0.05, 0.7, -0.3), new Vector3(x, 0.1, -0.42), new Vector3(x - 0.02, -0.25, -0.37), new Vector3(x - 0.06, -0.9, -0.3)]), 40, 0.036, 12), new MeshPhysicalMaterial({ color: c, roughness: 0.4, clearcoat: 0.5 })); m.castShadow = true; m.name = 'vaso'; this.vasi.add(m); }; tubo(0xb3262b, 0.0); tubo(0x3c5fa8, 0.09);
  }

  private osso(pezzo: boolean) {
    const m = new MeshPhysicalMaterial({ color: 0xe9e0cd, roughness: 0.55, clearcoat: 0.15, clearcoatRoughness: 0.4, transparent: true }); const k = { uPz: { value: pezzo ? 1 : 0 } };
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.U, k); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aX;varying vec2 vX;varying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvX=aX;vL=position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vX;varying vec3 vL;uniform float uTac,uVerde,uPz,uMon;uniform vec3 uUs,uAcc;uniform sampler2D uMask;${RUMORE}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        float taglioY=mix(1.75,-2.1,uTac); if(vL.y<taglioY) discard;
        vec2 mu=vec2((vL.x+.48)/.96,(vL.z+.4)/.96); float mk=texture2D(uMask,mu).r*uMon; if(uPz>.5&&mk>.5) discard;
        float cap=smoothstep(1.4,1.6,vX.y),car=cl01(vX.y)*(1.-cap);
        float gr=rumore(vL*vec3(26.,9.,26.))*.5+rumore(vL*62.)*.5; diffuseColor.rgb*=mix(1.,.84+.22*gr,1.-car);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.90,.93),car*.9);
        float por=rumore(vL*vec3(58.))*.6+rumore(vL*vec3(120.))*.4; vec3 spu=mix(vec3(.62,.36,.25),vec3(.86,.66,.49),smoothstep(.25,.7,por)); diffuseColor.rgb=mix(diffuseColor.rgb,spu,cap);
        if(uPz<.5&&uMon>.5){float bo=0.;for(int i=0;i<8;i++){float a=float(i)*.785;bo+=texture2D(uMask,mu+vec2(cos(a),sin(a))*.018).r;}diffuseColor.rgb*=mix(1.,.35+.65*smoothstep(.45,1.,bo/8.),cap);}
        float oc=smoothstep(.1,.95,vX.x);diffuseColor.rgb*=mix(vec3(.34,.30,.29),vec3(1.),mix(oc,1.,cap));
        float gi=smoothstep(.34,.0,vL.y)*smoothstep(-.42,-.2,vL.y);
        float us=max(max(uUs.x*smoothstep(.06,.16,vL.x)*smoothstep(.30,.14,vL.z),uUs.y*smoothstep(-.05,-.14,vL.x)*smoothstep(.30,.14,vL.z)),uUs.z*smoothstep(.22,.34,vL.z)*step(-.05,vL.y))*car;
        float mac=smoothstep(.30,.55,rumore(vL*vec3(9.,9.,7.))*.6+rumore(vL*28.)*.4+us*.18-.09);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.62,.05,.035),vec3(.74,.36,.22),mac*.7),us*(.72+.28*mac));
        diffuseColor.rgb=mix(diffuseColor.rgb,uAcc*(.42+.36*gr),uPz*uVerde*.92);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.22,car*.8*(1.-us)),.85,cap);')
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>\nfloat lu=smoothstep(.06,.0,vL.y-taglioY)*step(.002,1.-uTac);gl_FragColor.rgb+=vec3(.35,.70,1.)*lu;gl_FragColor.a*=smoothstep(1.14,.8,vL.y)*smoothstep(-1.12,-.75,vL.y);gl_FragColor.rgb*=1.;`);
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'float cl01(float x){return clamp(x,0.,1.);}\nvoid main() {');
    }; m.customProgramCacheKey = () => 'osso' + pezzo; return m;
  }

  private mat() {
    const f = this.ferri; if (!f.bianco) { f.bianco = new MeshPhysicalMaterial({ color: 0xeef1f3, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15 }); f.blu = new MeshPhysicalMaterial({ color: 0x164a80, roughness: 0.32, metalness: 0.35, clearcoat: 0.9 }); f.scuro = new MeshStandardMaterial({ color: 0x22282e, roughness: 0.6 }); f.acciaio = new MeshStandardMaterial({ color: 0xc9d1d8, metalness: 1, roughness: 0.24 }); f.luce = new MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.55 }); f.grigio = new MeshStandardMaterial({ color: 0x9aa5ae, roughness: 0.4, metalness: 0.6 }); }
    return f;
  }
  private cil(g: Group, r1: number, r2: number, l: number, y: number, m: Material, seg = 32) { const o = new Mesh(new CylinderGeometry(r1, r2, l, seg), m); o.position.y = y; o.castShadow = true; g.add(o); return o; }
  // braccio: ogni segmento parte da y=0 e va verso +y
  private sagoma() {
    const f = this.mat(), b = this.b; const giro = (p: [number, number][], m: Material) => { const o = new Mesh(new LatheGeometry(p.map(([x, y]) => new Vector2(x, y)), 48), m); o.castShadow = true; return o; };
    const prof = (l: number, a: number, m: number, z: number): [number, number][] => { const o: [number, number][] = []; for (let i = 0; i <= 12; i++) { const t = (i / 12) * (Math.PI / 2); o.push([a * Math.sin(t), -a * Math.cos(t)]); } for (let i = 1; i < 14; i++) { const t = i / 14, e = 1 - t; o.push([a * e * e + 2 * m * t * e + z * t * t, l * t]); } for (let i = 0; i <= 12; i++) { const t = (i / 12) * (Math.PI / 2); o.push([z * Math.cos(t), l + z * Math.sin(t)]); } return o; };
    // colonna
    b.base.add(giro([[0, 0.62], [0.3, 0.58], [0.6, 0.42], [0.82, 0.1], [0.92, -0.4], [0.98, -1.2], [1.0, -4], [0, -4]], f.blu)); const nodo = new Mesh(new SphereGeometry(0.6, 40, 28), f.bianco); nodo.position.y = 0.25; nodo.castShadow = true; b.base.add(nodo);
    // primo segmento
    b.l1.add(giro(prof(3.1, 0.56, 0.34, 0.42), f.bianco)); const tappo = (g: Group, y: number, r: number, e: number) => { for (const s of [-1, 1]) { const o = new Mesh(new CylinderGeometry(r, r, 0.12, 40), f.bianco); o.rotation.z = Math.PI / 2; o.position.set(s * e, y, 0); o.castShadow = true; g.add(o); const v = new Mesh(new CylinderGeometry(r * 0.34, r * 0.34, 0.13, 6), f.grigio); v.rotation.z = Math.PI / 2; v.position.set(s * (e + 0.012), y, 0); g.add(v); } }; tappo(b.l1, 3.1, 0.38, 0.4);
    // secondo segmento con la maniglia ad anello
    b.l2.add(giro(prof(2.7, 0.44, 0.36, 0.25), f.bianco)); this.cil(b.l2, 0.262, 0.262, 0.1, 2.2, f.blu); this.cil(b.l2, 0.3, 0.33, 0.05, 1.5, f.grigio);
    const an = new Mesh(new TorusGeometry(0.42, 0.085, 18, 48), f.bianco); an.rotation.y = Math.PI / 2; an.position.set(0, -0.35, -0.52); an.castShadow = true; b.l2.add(an);
    // polso e portautensile, asse +y = verso la punta
    this.cil(b.polso, 0.2, 0.22, 0.26, -0.02, f.scuro); this.cil(b.polso, 0.17, 0.19, 0.5, 0.33, f.blu); this.cil(b.polso, 0.12, 0.17, 0.12, 0.64, f.grigio); this.cil(b.polso, 0.085, 0.1, 0.24, 0.8, f.acciaio); const imp = new Mesh(new BoxGeometry(0.17, 0.2, 0.46), f.blu); imp.position.set(0, 0.32, -0.32); imp.rotation.x = 0.16; imp.castShadow = true; b.polso.add(imp); const gr = new Mesh(new BoxGeometry(0.06, 0.12, 0.1), f.scuro); gr.position.set(0, 0.46, -0.2); b.polso.add(gr);
    const cavo = new Mesh(new TubeGeometry(new CatmullRomCurve3([new Vector3(0, 0.12, -0.5), new Vector3(0.1, -0.35, -0.62), new Vector3(0.12, -1.1, -0.42), new Vector3(0.05, -1.7, -0.3)]), 40, 0.035, 10), f.scuro); cavo.castShadow = true; b.polso.add(cavo);
    const la = new BoxGeometry(0.21, 0.72, 0.011); const lam = new Mesh(la, f.acciaio); lam.position.y = 1.26; lam.castShadow = true; b.lama.add(lam); for (let i = 0; i < 9; i++) { const t = new Mesh(new CylinderGeometry(0, 0.013, 0.03, 4), f.acciaio); t.position.set(-0.092 + i * 0.023, 1.632, 0); b.lama.add(t); } const mor = new Mesh(new BoxGeometry(0.15, 0.14, 0.07), f.grigio); mor.position.y = 0.94; b.lama.add(mor);
    this.cil(b.fresa, 0.022, 0.03, 0.66, 1.2, f.acciaio); const ball = new Mesh(new SphereGeometry(0.036, 24, 18), f.acciaio); ball.position.y = 1.55; b.fresa.add(ball); for (let i = 0; i < 6; i++) { const o = new Mesh(new TorusGeometry(0.0365, 0.004, 6, 24, Math.PI), f.grigio); o.position.y = 1.55; o.rotation.y = (i * Math.PI) / 6; b.fresa.add(o); }
    b.polso.add(b.lama, b.fresa); this.scena.add(b.base, b.l1, b.l2, b.polso);
  }
  private ferramenta() {
    const f = this.mat(); const antenna = (g: Group) => { for (const x of [-0.07, 0.07]) { const o = this.cil(g, 0.017, 0.017, 0.95, 0.2, f.acciaio, 14); o.position.x = x; } const m = new Mesh(new BoxGeometry(0.27, 0.09, 0.09), f.grigio); m.position.y = 0.44; m.castShadow = true; g.add(m); this.cil(g, 0.03, 0.03, 0.26, 0.62, f.scuro, 16);
      const pi = new Mesh(new BoxGeometry(0.66, 0.07, 0.035), f.scuro); pi.position.y = 0.76; pi.castShadow = true; g.add(pi); const pv = new Mesh(new BoxGeometry(0.07, 0.5, 0.035), f.scuro); pv.position.y = 0.96; pv.castShadow = true; g.add(pv); for (const [x, y] of [[-0.31, 0.76], [0.31, 0.76], [0, 0.98], [0, 1.2]]) { const o = new Mesh(new SphereGeometry(0.06, 24, 18), f.luce); o.position.set(x, y, 0.035); o.castShadow = true; g.add(o); } };
    antenna(this.antF); antenna(this.antT); this.gF.add(this.antF); this.gT.add(this.antT);
    const p = this.penna; this.cil(p, 0.012, 0.003, 0.34, 0.17, f.acciaio, 16); this.cil(p, 0.045, 0.02, 0.18, 0.42, f.blu, 24); this.cil(p, 0.048, 0.045, 0.7, 0.86, f.bianco, 24); const t = new Mesh(new BoxGeometry(0.4, 0.05, 0.03), f.scuro); t.position.y = 1.24; p.add(t); for (const x of [-0.18, 0, 0.18]) { const o = new Mesh(new SphereGeometry(0.048, 20, 14), f.luce); o.position.set(x, 1.24 + (x ? 0 : 0.13), 0.03); p.add(o); } this.scena.add(p);
  }
  private punti() {
    // punti sulla cartilagine rivolti in avanti e in basso, sparsi in modo regolare
    const out = this.siti; const pr = (n: string, t: boolean, ok: (x: number, y: number, z: number, m: Vector3) => boolean, q: number, d: number) => { const g = this.parti[n].geometry, p = g.getAttribute('position'), m = g.getAttribute('normal'), a = g.getAttribute('aX'), v = new Vector3(), k = new Vector3(); let c = 0; const da = out.length; for (let j = 0; j < p.count && c < q; j++) { const i = (j * 397) % p.count; if (a.getY(i) > 1.4 || a.getY(i) < 0.4) continue; v.fromBufferAttribute(p, i); k.fromBufferAttribute(m, i); if (!ok(v.x, v.y, v.z, k)) continue; if (out.slice(da).some((o) => o.p.distanceTo(v) < d)) continue; out.push({ p: v.clone(), t, n: k.clone() }); c++; } };
    pr('fD', false, (_x, _y, _z, m) => m.y < -0.35, 14, 0.09); pr('fA', false, (_x, y, _z, m) => m.z > 0.3 && y > 0, 10, 0.09); pr('tM', true, (_x, _y, z, m) => m.y > 0.6 && z > -0.1, 7, 0.08); pr('tL', true, (_x, _y, z, m) => m.y > 0.6 && z > -0.1, 6, 0.08);
    const sx = out.filter((o) => !o.t).sort((a, b) => a.p.x + a.p.y * 0.4 - b.p.x - b.p.y * 0.4), dx = out.filter((o) => o.t).sort((a, b) => a.p.x - b.p.x); this.siti = [...sx, ...dx]; this.pti = new InstancedMesh(new SphereGeometry(0.0145, 14, 10), new MeshBasicMaterial({ color: 0x46e58c }), this.siti.length); this.pti.frustumCulled = false; this.scena.add(this.pti);
  }
  private gira(v: Vector3, a: number) { const [ay, az] = this.d.asse, c = Math.cos(a), s = Math.sin(a), y = v.y - ay, z = v.z - az; v.y = y * c - z * s + ay; v.z = y * s + z * c + az; return v; }
  private matr(a: number, g: Group, sp = 0) { const [ay, az] = this.d.asse; g.matrixAutoUpdate = false; g.matrix.makeTranslation(0, ay, az).multiply(new Matrix4().makeRotationX(a)).multiply(new Matrix4().makeTranslation(0, -ay, -az + sp)); g.matrixWorldNeedsUpdate = true; }
  private piega(f: number) {
    this.ultF = f; const a = f * RAD; this.matr(a, this.gT); const ix = Math.min(this.d.rotula.length - 1.001, Math.max(0, f / 10)), i0 = Math.floor(ix); this.matr(a * 0.7, this.gR, this.d.rotula[i0] + (this.d.rotula[i0 + 1] - this.d.rotula[i0]) * (ix - i0));
    const v = new Vector3(), q = new Vector3(); for (const [n, { p, w }] of Object.entries(this.rest)) { const at = this.parti[n].geometry.getAttribute('position') as BufferAttribute; for (let i = 0; i < w.length; i++) { v.fromArray(p, i * 3); q.copy(v); this.gira(q, a); v.lerp(q, w[i]); at.setXYZ(i, v.x, v.y, v.z); } at.needsUpdate = true; this.parti[n].geometry.computeVertexNormals(); }
  }
  /** posa del braccio: punta T, direzione D verso l'osso, normale N della lama */
  private tendi(T: Vector3, D: Vector3, N: Vector3, k: number, lung: number) {
    const b = this.b; const via = 1 - k; const S = this.spalla.clone().add(new Vector3(3.4 * via * Math.sign(this.spalla.x), 0.4 * via, 1.2 * via)); const riposo = new Vector3(S.x - 2.6 * Math.sign(this.spalla.x), S.y + 3.1, S.z - 0.4); const Tt = T.clone().lerp(riposo.clone().addScaledVector(D, lung), via * via);
    const P = Tt.clone().addScaledVector(D, -lung); const L1 = 3.1, L2 = 2.7 + 0.2; const v = P.clone().sub(S); let dd = v.length(); const max = L1 + L2 - 0.05; if (dd > max) { S.addScaledVector(v.clone().normalize(), dd - max); v.copy(P).sub(S); dd = max; }
    const u = v.clone().normalize(), a = (L1 * L1 - L2 * L2 + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)); const polo = new Vector3(-0.35, 1, 0.15); polo.addScaledVector(u, -polo.dot(u)).normalize(); const E = S.clone().addScaledVector(u, a).addScaledVector(polo, h);
    const perp = u.clone().cross(polo).normalize(); const orienta = (g: Group, da: Vector3, a2: Vector3) => { const y = a2.clone().sub(da).normalize(), x = perp, z = x.clone().cross(y).normalize(); g.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(x, y, z)); g.position.copy(da); };
    b.base.position.copy(S); orienta(b.l1, S, E); orienta(b.l2, E, P); const x = D.clone().cross(N).normalize(), z = x.clone().cross(D).normalize(); b.polso.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(x, D, z)); b.polso.position.copy(P);
  }
  private inMondo(v: [number, number, number] | Vector3, g: Group, dir = false) { const o = Array.isArray(v) ? new Vector3(...v) : v.clone(); return dir ? o.transformDirection(g.matrixWorld) : o.applyMatrix4(g.matrixWorld); }

  disegna(c: HTMLCanvasElement, t: number, dpr = Math.min(devicePixelRatio, innerWidth < 768 ? 1.6 : 1.75)) {
    const w = c.clientWidth, h = c.clientHeight; if (!w || !h) return false; const W = Math.round(w * dpr), H = Math.round(h * dpr); if (this.w !== W || this.h !== H) { this.w = W; this.h = H; this.r.setSize(W, H, false); } if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const s = this.s, P = this.parti, U = this.U; this.lato.set(w, h); if (Math.abs(s.flex - this.ultF) > 0.02) this.piega(s.flex); this.radice.rotation.x = -(s.flex * RAD) * s.perno; this.radice.updateMatrixWorld(true);
    U.uTac.value = s.tac; U.uVerde.value = s.piano; U.uUs.value.set(s.usM, s.usL, s.usP); U.uMon.value = s.maschera;
    // pezzi: prima la lama entra, poi il pezzo si stacca
    TAGLI.forEach((n, i) => { const k = cl(s.tagli - i), v = sR(0.78, 1, k), L = LAMA[n], N = new Vector3(...L.n).normalize(); for (const m of n === 't' ? ['tM', 'tL', 'tC'] : [n]) { const o = P[m]; const un = m === 'tM' ? s.unM : m === 'tL' ? s.unL : 0; o.visible = s.osso > 0.01 && v < 0.995 && un < 0.5; o.position.copy(N).multiplyScalar(v * 0.55); o.scale.setScalar(1 - v * 0.45); } });
    for (const n of ['femC', 'tibC', 'perone']) P[n].visible = s.osso > 0.01; if (s.femore < 0.5) for (const n of ['femC', 'fD', 'fA', 'fP', 'fK', 'fQ', 'cme', 'cla']) P[n].visible = false; P.rotula.visible = s.rotula > 0.04 && s.osso > 0.01; P.rotula.position.set(-(1 - s.rotula) * 0.5, 0, (1 - s.rotula) * 0.9); P.mm.visible = P.ml.visible = s.menischi > 0.5 && s.tac > 0.62; if (s.unM > 0.5) P.mm.visible = false; if (s.unL > 0.5) P.ml.visible = false; P.cme.visible = P.cla.visible = s.femore > 0.5 && s.lati > 0.5 && s.tac > 0.62; P.lcp.visible = s.crociato > 0.5 && s.tac > 0.62;
    const ml = this.linee[0].material as ShaderMaterial; ml.uniforms.uK.value = s.linee; this.linee.forEach((o) => (o.visible = s.linee > 0.01)); this.foglio.visible = s.linee > 0.05 && s.tac > 0.002 && s.tac < 0.998; this.foglio.position.y = 1.75 - 3.85 * s.tac; (this.foglio.material as MeshBasicMaterial).opacity = 0.16 * s.linee;
    // protesi
    const via = 1 - s.prot; const arr = (n: string, k: number, d: Vector3) => { const o = P[n]; o.visible = k > 0.01; o.position.copy(d).multiplyScalar((1 - k) * (1 - k)); }; arr('pF', s.prot, new Vector3(0, -0.9, 0.9)); arr('pT', s.prot, new Vector3(0, 0.75, 0.9)); arr('pI', s.prot > 0.01 ? cl(s.inserto) * sR(0.3, 1, s.prot) : 0, new Vector3(0, 0.25, 1.3)); void via;
    const ruota = (o: Mesh, rx: number, ry: number, rz: number, cy: number, cz: number) => { o.rotation.set(rx, ry, rz); const c0 = new Vector3(0, cy, cz), c1 = c0.clone().applyEuler(o.rotation); o.position.add(c0.sub(c1)); }; ruota(P.pF, 0, s.fR * RAD, s.fT * RAD, 0, 0.1); P.pF.position.y += s.fY / 100; ruota(P.pT, 0, 0, s.tT * RAD, -0.2, 0.06); ruota(P.pI, 0, 0, s.tT * RAD, -0.2, 0.06);
    arr('uM', s.unM, new Vector3(0.1, -0.7, 0.7)); arr('uL', s.unL, new Vector3(-0.1, -0.7, 0.7)); arr('uP', s.unP, new Vector3(0, 0.1, 1.1)); arr('tMp', s.unM, new Vector3(0.3, 0.3, 0.9)); arr('iM', s.unM, new Vector3(0.3, 0.6, 1.2)); arr('tLp', s.unL, new Vector3(-0.3, 0.3, 0.9)); arr('iL', s.unL, new Vector3(-0.3, 0.6, 1.2)); P.iM.position.y += 0; this.vasi.visible = s.vasi > 0.5;
    // antenne e puntatore
    const an = (g: Group, k: number, p: Vector3, d: Vector3) => { g.visible = k > 0.01; if (!g.visible) return; d.normalize(); g.position.copy(p).addScaledVector(d, (1 - k) * 1.6); g.quaternion.setFromUnitVectors(Y, d); g.scale.setScalar(0.72); }; an(this.antF, s.ant, new Vector3(0.12, 0.86, 0.42), new Vector3(0.55, 0.28, 1)); an(this.antT, s.ant, new Vector3(0.12, -0.86, 0.34), new Vector3(0.6, -0.12, 1));
    const N = this.siti.length, np = s.punti * N, M4 = new Matrix4(); for (let i = 0; i < N; i++) { const o = this.siti[i], k = sR(0, 0.6, np - i) * (s.piano > 0.5 ? 0 : 1); const p = this.inMondo(o.p, o.t ? this.gT : this.gF); M4.makeScale(k, k, k).setPosition(p); this.pti.setMatrixAt(i, M4); } this.pti.instanceMatrix.needsUpdate = true; this.pti.visible = s.punti > 0.001 && s.tagli < 0.02;
    this.penna.visible = s.pen > 0.01; if (this.penna.visible) { const f = cl(np, 0, N - 1), i = Math.floor(f), g = sR(0.35, 1, f - i), a = this.siti[i], b2 = this.siti[Math.min(N - 1, i + 1)]; const p = this.inMondo(a.p, a.t ? this.gT : this.gF).lerp(this.inMondo(b2.p, b2.t ? this.gT : this.gF), g), n = this.inMondo(a.n, a.t ? this.gT : this.gF, true).lerp(this.inMondo(b2.n, b2.t ? this.gT : this.gF, true), g); const d = n.multiplyScalar(0.75).add(new Vector3(0.45, 0.35, 0.9)).normalize(); p.addScaledVector(d, Math.sin(Math.PI * g) * 0.06 + (1 - s.pen) * 2.6); this.penna.position.copy(p); this.penna.quaternion.setFromUnitVectors(Y, d); }
    // braccio
    const br = this.b; const on = s.braccio > 0.005; for (const g of [br.base, br.l1, br.l2, br.polso]) g.visible = on; br.lama.visible = s.fresa < 0.5; br.fresa.visible = s.fresa >= 0.5;
    if (on) {
      if (this.mano) { const m = this.mano, y = -0.205 + (m.z - 0.08) * 0.07 + 0.028 + m.alza; const T = this.inMondo([m.x, y, m.z], this.gT); if (m.trema) T.add(new Vector3(Math.sin(t * 190) * 0.004, 0, Math.cos(t * 230) * 0.004).multiplyScalar(m.trema)); this.punta.copy(T); this.tendi(T, this.inMondo(this.verso, this.gT, true).normalize(), this.inMondo([0, 0.5, -1], this.gT, true).normalize(), s.braccio, 1.58); }
      else { const k = cl(s.tagli, 0, 5.999), i = Math.floor(k), f = k - i; const posa = (j: number, a: number) => { const n = TAGLI[j], L = LAMA[n], g = n === 't' ? this.gT : this.gF; const D = this.inMondo(L.d, g, true).normalize(), Nn = this.inMondo(L.n, g, true).normalize(); const T = this.inMondo(L.p, g).addScaledVector(D, -L.l * (1 - a)); return { T, D, N: Nn }; };
        // 0-0.7 entra, 0.7-0.82 esce, poi va al taglio dopo
        let A = posa(i, f < 0.7 ? sR(0, 0.7, f) : 1 - sR(0.7, 0.84, f)); if (f > 0.8 && i < 5) { const q = sR(0.8, 1, f), B = posa(i + 1, 0); A = { T: A.T.lerp(B.T, q).add(new Vector3(0, 0.1, 0.5).multiplyScalar(Math.sin(Math.PI * q))), D: A.D.lerp(B.D, q).normalize(), N: A.N.lerp(B.N, q).normalize() }; }
        if (s.tagli >= 5.8) A.T.addScaledVector(A.D, -sR(5.8, 6, s.tagli) * 0.7); const lavora = f > 0.04 && f < 0.74; if (lavora) { const X = A.D.clone().cross(A.N).normalize(); A.T.addScaledVector(X, Math.sin(t * 2.6) * 0.1); br.lama.rotation.z = Math.sin(t * 95) * 0.03; } else br.lama.rotation.z = 0; this.punta.copy(A.T); this.tendi(A.T, A.D, A.N, s.braccio, 1.63); }
    }
    const cs = Math.cos(s.el), C = this.cam; C.aspect = w / h; C.position.set(s.tx + s.dist * Math.sin(s.az) * cs, s.ty + s.dist * Math.sin(s.el), s.tz + s.dist * Math.cos(s.az) * cs); C.lookAt(s.tx, s.ty, s.tz); C.setViewOffset(w, h, -s.ox * w, s.oy * h, w, h); C.updateProjectionMatrix();
    this.r.render(this.scena, C); const x = c.getContext('2d')!; x.clearRect(0, 0, W, H); x.drawImage(this.tela, 0, 0, W, H); return true;
  }
  /** punto dell'osso ('F' femore, 'T' tibia, 'W' mondo) in pixel della tela */
  schermo(p: [number, number, number] | Vector3, g: 'F' | 'T' | 'W' = 'W') { const v = g === 'W' ? (Array.isArray(p) ? new Vector3(...p) : p.clone()) : this.inMondo(p, g === 'F' ? this.gF : this.gT); v.project(this.cam); return { x: (v.x * 0.5 + 0.5) * this.lato.x, y: (-v.y * 0.5 + 0.5) * this.lato.y }; }
  /** dal dito al piano di taglio della tibia (coordinate della tibia) */
  sulPiano(x: number, y: number) { const rc = new Raycaster(); rc.setFromCamera(new Vector2((x / this.lato.x) * 2 - 1, -(y / this.lato.y) * 2 + 1), this.cam); const inv = this.gT.matrixWorld.clone().invert(), o = rc.ray.origin.clone().applyMatrix4(inv), d = rc.ray.direction.clone().transformDirection(inv); const q = new Plane().setFromNormalAndCoplanarPoint(new Vector3(0, 1, -0.07).normalize(), new Vector3(0, -0.19, 0.08)); const h = rc.ray.clone(); h.origin.copy(o); h.direction.copy(d); const v = h.intersectPlane(q, new Vector3()); return v ? { x: v.x, z: v.z } : null; }
}
void Quaternion;
