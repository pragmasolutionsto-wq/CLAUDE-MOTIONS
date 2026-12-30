// Atleta 3D intero, ossa e muscoli veri, che esegue gesti sportivi (three.js). Geometria: Z-Anatomy / BodyParts3D, CC BY-SA 4.0 (credito obbligatorio nel footer).
// Un solo contesto WebGL per tutta la pagina: ogni vista è un canvas 2D trasparente che riceve il fotogramma.
// Unità: 1 = 10 cm, piedi a y = 0, fronte verso +z, destra del corpo verso -x. Angoli in gradi.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Bone, Skeleton, SkinnedMesh, Mesh, BufferGeometry, BufferAttribute, MeshPhysicalMaterial, MeshBasicMaterial, ShadowMaterial, BoxGeometry, DoubleSide, PlaneGeometry, SphereGeometry, CylinderGeometry, TorusGeometry,
  DirectionalLight, HemisphereLight, Vector3, Quaternion, Euler, PMREMGenerator, ACESFilmicToneMapping, SRGBColorSpace, PCFShadowMap, DataTexture, RGBAFormat, FloatType, NearestFilter, LinearFilter, RepeatWrapping, CanvasTexture, Group, Matrix4,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

type Parte = { o: number[]; pos: Float32Array; idx: Uint32Array; ao: Uint8Array; w: Uint8Array[]; sp?: Uint8Array };
export type Dati = { ossa: [string, number, number[]][]; parti: Record<string, Parte> };
let cache: Promise<Dati> | null = null;
/** Formato di prep.py (stesso schema di scripts/comprimi3d.py: byte bassi e alti separati, differenze tra vicini). */
export const carica = (url: string) => (cache ??= fetch(url).then((r) => { if (!r.ok) throw new Error('modello'); return new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }).then((buf) => {
  const n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), B = new Uint8Array(buf, 4 + n), parti: Dati['parti'] = {}, M = 2 ** h.bit - 1; let o = 0;
  const u16 = (m: number, f: (v: number, i: number) => void) => { for (let i = 0; i < m; i++) f(B[o + i] | (B[o + m + i] << 8), i); o += 2 * m; };
  const u8 = (m: number) => { const r = new Uint8Array(m); let v = 0; for (let i = 0; i < m; i++) r[i] = v = (v + B[o + i]) & 255; o += m; return r; };
  for (const [k, p] of Object.entries(h.parti as Record<string, any>)) {
    const pos = new Float32Array(p.nv * 3), idx = new Uint32Array(p.ni);
    for (let j = 0; j < 3; j++) { let v = 0; const e = (p.mx[j] - p.mn[j]) / M; u16(p.nv, (d, i) => { v += d & 1 ? -(d + 1) / 2 : d / 2; pos[i * 3 + j] = p.mn[j] + v * e; }); }
    let alto = 0; u16(p.ni, (d, i) => { const v = alto - d; idx[i] = v; if (v >= alto) alto = v + 1; });
    const ao = u8(p.nv), w: Uint8Array[] = []; for (let j = 0; j < p.o.length - 1; j++) w.push(u8(p.nv)); parti[k] = { o: p.o, pos, idx, ao, w, sp: p.m ? u8(p.nv) : undefined };
  }
  return { ossa: h.ossa, parti };
}));

/** Posa. fl/lt/tw busto (avanti, lato, torsione) · nf/nt collo · braccio: el alzata, pi piano (0 avanti, 90 di lato), ro rotazione, go gomito, pr pronazione, po polso · gamba: an anca, aa apertura, ar rotazione, gi ginocchio, va valgo, ca caviglia (+ punta in su), in inversione, di dita. */
export type Posa = Record<string, number>;
export const ZERO: Posa = { x: 0, y: 0, z: 0, giro: 0, inc: 0, rol: 0, fl: 0, lt: 0, tw: 0, nf: 0, nt: 0 };
for (const l of ['L', 'R']) for (const k of ['el', 'pi', 'ro', 'go', 'pr', 'po', 'an', 'aa', 'ar', 'gi', 'va', 'ca', 'in', 'di']) ZERO[k + l] = k === 'pi' ? 60 : 0;
export type Palla = { x: number; y: number; z: number; r: number; tipo: number; rx: number; ry: number; rz: number };
export type Stato = { az: number; el: number; dist: number; tx: number; ty: number; tz: number; ox: number; oy: number; fov: number; carne: number; ossa: number; ombra: number; campo: number; campoZ: number; acqua: number; argilla: string; osso: string; fermo?: boolean };
export const BASE: Stato = { az: 0, el: 0.05, dist: 46, tx: 0, ty: 8.6, tz: 0, ox: 0, oy: 0, fov: 26, carne: 1, ossa: 1, ombra: 1, campo: 0, campoZ: 0, acqua: 0, argilla: '#b9b4ad', osso: '#efe8d8' };
/** Fuoco: muscoli accesi (nome senza lato, o con _l/_r) con intensità 0-1. */
export type Vista = { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; w: number; h: number; s: Stato; posa: Posa; palla?: Palla | null; fuoco: Record<string, number>; colore: string; finestra?: { osso: string; p: number[]; r: number; k: number } | null; punti?: { osso: string; p: number[]; k: number }[]; pino?: { l: 'l' | 'r'; x: number; z: number; k: number } | null; attrezzi?: string | null };
const RAD = Math.PI / 180, V = (a: number[]) => new Vector3(a[0], a[1], a[2]), X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);

/** Superficie del pallone: 0 pallavolo (spicchi gialli e blu), 1 basket, 2 calcio. */
function palloni() {
  const W = 1024, H = 512, ico: number[][] = []; const f = (1 + Math.sqrt(5)) / 2; for (const a of [-1, 1]) for (const b of [-f, f]) { ico.push([0, a, b], [a, b, 0], [b, 0, a]); } ico.forEach((v) => { const n = Math.hypot(v[0], v[1], v[2]); v[0] /= n; v[1] /= n; v[2] /= n; });
  return [0, 1, 2].map((tipo) => {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!, im = g.createImageData(W, H), D = im.data;
    for (let j = 0; j < H; j++) { const th = ((j + 0.5) / H) * Math.PI, y = Math.cos(th), s = Math.sin(th); for (let i = 0; i < W; i++) {
      const ph = ((i + 0.5) / W) * 2 * Math.PI, x = -Math.cos(ph) * s, z = Math.sin(ph) * s; let R = 0, G = 0, B = 0; const lin = (d: number, w: number) => Math.min(1, Math.max(0, (d - w) / 0.008));
      if (tipo === 1) {
        const pel = 0.94 + 0.1 * Math.sin(i * 1.9) * Math.sin(j * 1.9); let d = Math.min(Math.abs(x), Math.abs(y)); const q = Math.abs(Math.hypot(Math.abs(x) - 1.02, z * 0.0 + y * 1.0) - 0.62); d = Math.min(d, q); const k = lin(d, 0.014); R = (206 * k + 22 * (1 - k)) * pel; G = (96 * k + 18 * (1 - k)) * pel; B = (36 * k + 16 * (1 - k)) * pel;
      } else if (tipo === 2) {
        let a = -1, b = -1; for (const v of ico) { const p = v[0] * x + v[1] * y + v[2] * z; if (p > a) { b = a; a = p; } else if (p > b) b = p; } let c3 = -1; for (const v of ico) { const p = v[0] * x + v[1] * y + v[2] * z; if (p < b && p > c3) c3 = p; }
        const da = Math.acos(Math.min(1, a)), penta = da < 0.345 + 0.05 * (1 - Math.min(1, (a - b) * 3)); const esa = Math.abs(a - b) < 0.016 && !penta; const bordo = Math.abs(da - 0.372) < 0.011; const v = penta ? 26 : esa || bordo ? 150 : 246; R = v; G = v; B = v + (penta ? 8 : 0);
      } else {
        const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z); let u = 0, v = 0; if (ax >= ay && ax >= az) { u = y / ax; v = z / ax; } else if (ay >= az) { u = z / ay; v = x / ay; } else { u = x / az; v = y / az; }
        const st = u * 1.5 + 0.16 * (1 - v * v) , t = Math.abs(st); const banda = t < 0.5 ? 1 : 0; const k = Math.min(lin(Math.abs(t - 0.5), 0.02), lin(1 - Math.max(Math.abs(u), Math.abs(v)), 0.02)); const pel = 0.96 + 0.06 * Math.sin(i * 1.3) * Math.sin(j * 1.3); const co = banda ? [240, 222, 66] : [44, 44, 132]; R = co[0] * pel * (0.55 + 0.45 * k); G = co[1] * pel * (0.55 + 0.45 * k); B = co[2] * pel * (0.55 + 0.45 * k);
      }
      const o = (j * W + i) * 4; D[o] = R; D[o + 1] = G; D[o + 2] = B; D[o + 3] = 255;
    } }
    g.putImageData(im, 0, 0); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = RepeatWrapping; t.anisotropy = 8; t.magFilter = LinearFilter; return t;
  });
}

export class Atleta {
  r: WebGLRenderer; scena = new Scene(); cam = new PerspectiveCamera(26, 1, 0.5, 260); b: Record<string, Bone> = {}; p: Record<string, Vector3> = {}; q: number; sfera: Mesh; attrezzi: Record<string, Group> = {};
  private sk: Skeleton; private mO: SkinnedMesh; private mM: SkinnedMesh; private nomi: string[] = []; private tex: DataTexture; private luce: DirectionalLight; private suolo: Mesh; private campo: Mesh; private pelo: Mesh; private vasca: Mesh; private W = 0; private H = 0; private balls: CanvasTexture[];
  private u = { uF: { value: null as any }, uCol: { value: new Color('#ff4b1f') }, uFin: { value: new Vector3() }, uFr: { value: 0 }, uCarne: { value: 1 }, uOssa: { value: 1 }, uAq: { value: -9 }, uT: { value: 0 }, uP: { value: [0, 1, 2, 3].map(() => new Vector3(0, -99, 0)) }, uPk: { value: [0, 0, 0, 0] } };
  constructor(d: Dati) {
    const pic = matchMedia('(max-width: 767px)').matches; this.q = Math.min(devicePixelRatio, 1.75);
    this.r = new WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); this.r.setPixelRatio(1); this.r.setClearColor(0, 0);
    this.r.toneMapping = ACESFilmicToneMapping; this.r.toneMappingExposure = 1.05; this.r.outputColorSpace = SRGBColorSpace; this.r.shadowMap.enabled = true; this.r.shadowMap.type = PCFShadowMap;
    const pm = new PMREMGenerator(this.r); this.scena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.scena.environmentIntensity = 0.42; pm.dispose();
    const k = (this.luce = new DirectionalLight(0xfff4e4, 2.7)); k.castShadow = true; k.shadow.mapSize.set(pic ? 1024 : 2048, pic ? 1024 : 2048); k.shadow.bias = -0.0009; k.shadow.normalBias = 0.03; k.shadow.radius = 4;
    const rim = new DirectionalLight(0x9fb4ff, 1.5); rim.position.set(14, 12, -18); this.scena.add(k, k.target, rim, new HemisphereLight(0xffffff, 0x6e6a78, 0.45));
    const lista: Bone[] = []; for (const [n, su, pv] of d.ossa) { const o = new Bone(); this.p[n] = V(pv); o.position.copy(this.p[n]); if (su >= 0) { o.position.sub(this.p[d.ossa[su][0]]); lista[su].add(o); } this.b[n] = o; lista.push(o); }
    const radice = lista[0]; radice.updateMatrixWorld(true); this.sk = new Skeleton(lista);
    const unisci = (sel: (k: string) => boolean) => {
      const ks = Object.keys(d.parti).filter(sel); let nv = 0, ni = 0; ks.forEach((k) => { nv += d.parti[k].pos.length / 3; ni += d.parti[k].idx.length; });
      const pos = new Float32Array(nv * 3), idx = new Uint32Array(ni), ao = new Float32Array(nv), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), id = new Float32Array(nv), sp = new Float32Array(nv); let o = 0, oi = 0;
      for (const k of ks) { const p = d.parti[k], n = p.pos.length / 3; let g = 255; if (p.sp) { g = this.nomi.length; this.nomi.push(k.slice(2)); } pos.set(p.pos, o * 3); for (let i = 0; i < p.idx.length; i++) idx[oi + i] = p.idx[i] + o;
        for (let i = 0; i < n; i++) { ao[o + i] = p.ao[i] / 31; id[o + i] = g; sp[o + i] = p.sp ? p.sp[i] / 15 : 0; let r = 1; const w = p.o.map((b, j) => { const v = j < p.o.length - 1 ? p.w[j][i] / 63 : Math.max(0, r); r -= v; return [b, v]; }).sort((a, b) => b[1] - a[1]).slice(0, 4); const s = w.reduce((a, b) => a + b[1], 0) || 1; w.forEach(([b, v], j) => { si[(o + i) * 4 + j] = b; sw[(o + i) * 4 + j] = v / s; }); }
        o += n; oi += p.idx.length; }
      const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setIndex(new BufferAttribute(idx, 1)); g.setAttribute('aO', new BufferAttribute(ao, 1)); g.setAttribute('aI', new BufferAttribute(id, 1)); g.setAttribute('aS', new BufferAttribute(sp, 1)); g.setAttribute('skinIndex', new BufferAttribute(si, 4)); g.setAttribute('skinWeight', new BufferAttribute(sw, 4)); g.computeVertexNormals(); return g;
    };
    const gO = unisci((k) => !k.startsWith('m_')), gM = unisci((k) => k.startsWith('m_'));
    this.tex = new DataTexture(new Float32Array(256 * 4), 256, 1, RGBAFormat, FloatType); this.tex.minFilter = this.tex.magFilter = NearestFilter; this.tex.needsUpdate = true; this.u.uF.value = this.tex;
    this.mO = new SkinnedMesh(gO, this.materiale(false)); this.mM = new SkinnedMesh(gM, this.materiale(true)); this.scena.add(radice);
    for (const m of [this.mO, this.mM]) { m.bind(this.sk, new Matrix4()); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.scena.add(m); }
    this.suolo = new Mesh(new PlaneGeometry(200, 200), new ShadowMaterial({ opacity: 0.3 })); this.suolo.rotation.x = -Math.PI / 2; this.suolo.receiveShadow = true; this.scena.add(this.suolo);
    // righe del campo (12 x 12 m) e vasca
    const c = document.createElement('canvas'); c.width = c.height = 2048; const g = c.getContext('2d')!; const K = 2048 / 12; g.strokeStyle = '#fff'; g.lineWidth = 8; const re = (x: number, y: number, w: number, h: number) => g.strokeRect(x * K, y * K, w * K, h * K); const ar = (x: number, y: number, r: number) => { g.beginPath(); g.arc(x * K, y * K, r * K, 0, 7); g.stroke(); };
    re(3.55, 0.2, 4.9, 5.8); ar(6, 6, 1.8); ar(6, 1.8, 6.6); g.beginPath(); g.moveTo(0, 0.2 * K); g.lineTo(2048, 0.2 * K); g.moveTo(0, 9.8 * K); g.lineTo(2048, 9.8 * K); g.stroke();
    const tc = new CanvasTexture(c); tc.anisotropy = 8; tc.wrapT = RepeatWrapping; this.campo = new Mesh(new PlaneGeometry(120, 120), new MeshBasicMaterial({ map: tc, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); this.campo.rotation.x = -Math.PI / 2; this.campo.position.y = 0.01; this.campo.renderOrder = 1; this.scena.add(this.campo);
    const pg = new PlaneGeometry(15, 15, 40, 40); pg.rotateX(-Math.PI / 2); this.pelo = new Mesh(pg, new MeshPhysicalMaterial({ color: 0x9fd2ee, transparent: true, opacity: 0.42, roughness: 0.08, clearcoat: 1, depthWrite: false, side: DoubleSide })); this.pelo.renderOrder = 4;
    const vg = new BoxGeometry(15, 1, 15); vg.translate(0, 0.5, 0); this.vasca = new Mesh(vg, new MeshBasicMaterial({ color: 0x2f7fb4, transparent: true, opacity: 0.26, depthWrite: false, toneMapped: false })); this.vasca.renderOrder = 3; this.scena.add(this.pelo, this.vasca);
    this.balls = palloni(); this.sfera = new Mesh(new SphereGeometry(1, 64, 48), new MeshPhysicalMaterial({ map: this.balls[0], roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35 })); this.sfera.castShadow = this.sfera.receiveShadow = true; this.sfera.visible = false; this.scena.add(this.sfera);
  }
  private materiale(mus: boolean) {
    const m = new MeshPhysicalMaterial({ color: mus ? '#b9b4ad' : '#efe8d8', roughness: mus ? 0.5 : 0.52, clearcoat: mus ? 0.3 : 0.15, clearcoatRoughness: 0.45 }) as any;
    m.onBeforeCompile = (sh: any) => {
      Object.assign(sh.uniforms, this.u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aO,aI,aS; varying float vO,vS; varying vec4 vF; varying vec3 vL,vM; uniform sampler2D uF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=aO; vS=aS; vL=position; vF=texelFetch(uF,ivec2(int(aI+.5),0),0);').replace('#include <project_vertex>', '#include <project_vertex>\nvM=(modelMatrix*vec4(transformed,1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying float vO,vS; varying vec4 vF; varying vec3 vL,vM; uniform vec3 uCol,uFin; uniform float uFr,uCarne,uOssa,uAq,uT; uniform vec3 uP[4]; uniform float uPk[4];
        float h31(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        float rum(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
        .replace('#include <clipping_planes_fragment>', mus ? `#include <clipping_planes_fragment>
        float gn=rum(vL*7.)*.6+rum(vL*21.)*.4; if(gn>uCarne*1.25-.12) discard; float dF=length(vM-uFin); float bF=1e3; if(uFr>.01){ bF=dF-uFr-(gn-.5)*.12; if(bF<0.) discard; }` : '#include <clipping_planes_fragment>\nif(uOssa<.99&&rum(vL*5.)>uOssa*1.2-.1) discard;')
        .replace('#include <color_fragment>', `#include <color_fragment>
        ${mus ? `float fib=rum(vec3(vL.x*26.,vL.y*2.6,vL.z*26.))*.6+rum(vec3(vL.x*60.,vL.y*5.,vL.z*60.))*.4; float car=smoothstep(.1,.75,vS); diffuseColor.rgb*=mix(vec3(1.32,1.3,1.24),vec3(.84,.8,.8),car)*(.8+.38*fib);
        float ac=vF.x; diffuseColor.rgb=mix(diffuseColor.rgb,uCol*(.42+.75*fib)*mix(1.25,.9,car),ac); if(bF<.09) diffuseColor.rgb=mix(uCol*.7,diffuseColor.rgb,smoothstep(.03,.09,bF));` : 'float gr=rum(vL*9.)*.5+rum(vL*31.)*.5; diffuseColor.rgb*=.9+.16*gr;'}
        diffuseColor.rgb*=mix(vec3(.3,.27,.28),vec3(1.),smoothstep(.02,.9,vO));
        float al=0.; for(int i=0;i<4;i++) al=max(al,uPk[i]*(1.-smoothstep(.16,.62,length(vM-uP[i])))); diffuseColor.rgb=mix(diffuseColor.rgb,uCol*.9,al*.9);
        float sott=smoothstep(.04,-.04,vM.y-uAq); float ca=pow(rum(vec3(vM.xz*.9+uT*.35,uT*.5)),3.)*1.6; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.36,.68,.86)+vec3(.02,.09,.14)+ca*.16,sott*.92);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uCol*al*.55;${mus ? 'totalEmissiveRadiance+=uCol*ac*.2;' : ''}`);
    };
    m.customProgramCacheKey = () => (mus ? 'mus' : 'oss'); return m as MeshPhysicalMaterial;
  }
  vista(canvas: HTMLCanvasElement, s: Partial<Stato> = {}): Vista { const v: Vista = { canvas, ctx: canvas.getContext('2d')!, w: 0, h: 0, s: { ...BASE, ...s }, posa: { ...ZERO }, fuoco: {}, colore: '#ff4b1f' }; this.misura(v); return v; }
  misura(v: Vista) { const w = v.canvas.clientWidth, h = v.canvas.clientHeight; if (!w || !h) return; v.w = w; v.h = h; const q = Math.min(this.q, Math.sqrt(2.4e6 / (w * h))); v.canvas.width = Math.round(w * q); v.canvas.height = Math.round(h * q); }
  /** Applica la posa allo scheletro; i piedi (il punto più basso) stanno a y del suolo più posa.y. */
  metti(P: Posa, pino?: Vista['pino']) {
    const B = this.b, e = new Euler(), q = new Quaternion(), q2 = new Quaternion(), ax = new Vector3();
    B.bac.position.copy(this.p.bac); B.bac.quaternion.setFromEuler(e.set(P.inc * RAD, P.giro * RAD, P.rol * RAD, 'YXZ'));
    for (const [n, k] of [['l5', 0.24], ['l3', 0.24], ['l1', 0.22], ['tor', 0.3]] as const) B[n].quaternion.setFromEuler(e.set(P.fl * k * RAD, P.tw * (n === 'tor' ? 0.7 : 0.1) * RAD, P.lt * k * RAD, 'XYZ'));
    for (const [n, k] of [['col', 0.32], ['col2', 0.33], ['testa', 0.35]] as const) B[n].quaternion.setFromEuler(e.set(P.nf * k * RAD, P.nt * k * RAD, 0));
    for (const [l, L, s] of [['l', 'L', 1], ['r', 'R', -1]] as const) {
      const el = P['el' + L], pi = P['pi' + L] * RAD, sc = Math.max(0, el - 30) * 0.24;
      B['spa_' + l].quaternion.setFromEuler(e.set(0, 0, s * sc * RAD)); ax.set(-Math.cos(pi), 0, s * Math.sin(pi)); q.setFromAxisAngle(ax, el * RAD); q2.setFromEuler(e.set(0, 0, -s * sc * RAD)); q.premultiply(q2); q2.setFromAxisAngle(Y, s * P['ro' + L] * RAD); B['bra_' + l].quaternion.copy(q.multiply(q2));
      B['ava_' + l].quaternion.setFromAxisAngle(ax.set(-1, 0, 0), P['go' + L] * RAD).multiply(q2.setFromAxisAngle(ax.copy(this.p['man_' + l]).sub(this.p['ava_' + l]).normalize(), s * P['pr' + L] * RAD));
      B['man_' + l].quaternion.setFromAxisAngle(X, -P['po' + L] * RAD);
      q.setFromAxisAngle(X, -P['an' + L] * RAD); q2.setFromAxisAngle(Z, s * P['aa' + L] * RAD); q.premultiply(q2); q2.setFromAxisAngle(Y, s * P['ar' + L] * RAD); B['cos_' + l].quaternion.copy(q.multiply(q2));
      q.setFromAxisAngle(X, P['gi' + L] * RAD); q2.setFromAxisAngle(Z, s * P['va' + L] * RAD); B['gam_' + l].quaternion.copy(q2.multiply(q)); B['rot_' + l].quaternion.setFromAxisAngle(X, P['gi' + L] * 0.66 * RAD).premultiply(q2.setFromAxisAngle(Z, s * P['va' + L] * 0.5 * RAD));
      B['pie_' + l].quaternion.setFromEuler(e.set(-P['ca' + L] * RAD, 0, s * P['in' + L] * RAD)); B['dit_' + l].quaternion.setFromAxisAngle(X, -P['di' + L] * RAD);
    }
    B.bac.updateMatrixWorld(true); let m = 1e9; for (const l of ['l', 'r']) for (const a of this.suola(l)) m = Math.min(m, a.y);
    B.bac.position.y += P.y - m; B.bac.position.x += P.x; B.bac.position.z += P.z - this.p.bac.z; B.bac.updateMatrixWorld(true);
    if (pino && pino.k > 0) { const a = this.suola(pino.l)[1]; B.bac.position.x += (pino.x - a.x) * pino.k; B.bac.position.z += (pino.z - a.z) * pino.k; B.bac.updateMatrixWorld(true); }
  }
  /** Tallone, avampiede, punta nel mondo. */
  suola(l: string) { const s = l === 'l' ? 1 : -1; return [this.punto('pie_' + l, [s * 0.72, 0.03, -0.32]), this.punto('pie_' + l, [s * 0.95, 0.05, 1.35]), this.punto('dit_' + l, [s * 0.95, 0.05, 2.2])]; }
  punto(osso: string, p: number[]) { return V(p).sub(this.p[osso]).applyMatrix4(this.b[osso].matrixWorld); }
  /** Centro del palmo. */
  mano(l: string) { const s = l === 'l' ? 1 : -1; return this.punto('man_' + l, [s * 2.72, 7.95, 1.0]); }
  schermo(v: Vista, w: Vector3) { const q = w.clone().project(this.cam); return { x: (q.x * 0.5 + 0.5) * v.w, y: (0.5 - q.y * 0.5) * v.h }; }
  camera(v: Vista) {
    const s = v.s, c = this.cam; c.aspect = v.w / v.h; c.fov = s.fov; const ce = Math.cos(s.el); c.position.set(s.tx + s.dist * Math.sin(s.az) * ce, s.ty + s.dist * Math.sin(s.el), s.tz + s.dist * Math.cos(s.az) * ce); c.lookAt(s.tx, s.ty, s.tz);
    if (Math.abs(s.ox) + Math.abs(s.oy) > 1e-4) c.setViewOffset(v.w, v.h, -s.ox * v.w, s.oy * v.h, v.w, v.h); else c.clearViewOffset(); c.updateProjectionMatrix(); c.updateMatrixWorld();
  }
  disegna(v: Vista) {
    if (!v.w) return; const s = v.s, W = v.canvas.width, H = v.canvas.height; if (this.W !== W || this.H !== H) { this.W = W; this.H = H; this.r.setSize(W, H, false); }
    this.metti(v.posa, v.pino); const D = this.tex.image.data as Float32Array; this.nomi.forEach((n, i) => { D[i * 4] = v.fuoco[n] ?? v.fuoco[n.slice(0, -2)] ?? 0; }); this.tex.needsUpdate = true; this.u.uCol.value.set(v.colore);
    this.u.uFr.value = v.finestra ? v.finestra.r * v.finestra.k : 0; if (v.finestra) this.u.uFin.value.copy(this.punto(v.finestra.osso, v.finestra.p));
    for (let i = 0; i < 4; i++) { const a = v.punti?.[i]; this.u.uPk.value[i] = a ? a.k : 0; if (a) this.u.uP.value[i].copy(this.punto(a.osso, a.p)); }
    this.u.uCarne.value = s.carne; this.u.uOssa.value = s.ossa; this.u.uAq.value = s.acqua > 0.01 ? s.acqua : -9; this.u.uT.value = performance.now() / 1000; this.mM.visible = s.carne > 0.01; this.mO.visible = s.ossa > 0.01; (this.mM.material as any).color.set(s.argilla); (this.mO.material as any).color.set(s.osso);
    const b = v.palla; this.sfera.visible = !!b && b.r > 0.01; if (b) { this.sfera.position.set(b.x, b.y, b.z); this.sfera.scale.setScalar(b.r); this.sfera.rotation.set(b.rx, b.ry, b.rz); const m = this.sfera.material as any; const t = this.balls[b.tipo]; if (m.map !== t) m.map = t; }
    for (const [k, g] of Object.entries(this.attrezzi)) (g.userData.parti as Group[]).forEach((x) => (x.visible = v.attrezzi === k));
    this.campo.visible = s.campo > 0.01; (this.campo.material as MeshBasicMaterial).opacity = s.campo; (this.campo.material as MeshBasicMaterial).map!.offset.y = s.campoZ / 120;
    const aq = s.acqua > 0.01; this.pelo.visible = this.vasca.visible = aq; if (aq) { this.vasca.scale.y = s.acqua; const P = this.pelo.geometry.attributes.position as BufferAttribute, t = performance.now() / 1000; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, 0.07 * Math.sin(x * 1.3 + t * 1.5) + 0.06 * Math.sin(z * 1.7 - t * 1.2 + x * 0.6)); } P.needsUpdate = true; this.pelo.geometry.computeVertexNormals(); this.pelo.position.y = s.acqua; }
    this.suolo.visible = s.ombra > 0.01; (this.suolo.material as ShadowMaterial).opacity = 0.34 * s.ombra; this.camera(v);
    const k = this.luce, m = Math.min(16, Math.max(3, s.dist * 0.26)), a = s.az - 0.7; k.target.position.set(s.tx, s.ty, s.tz); k.position.set(s.tx + Math.sin(a) * 24, s.ty + 22, s.tz + Math.cos(a) * 24); Object.assign(k.shadow.camera, { left: -m, right: m, top: m, bottom: -m, near: 4, far: 70 }); k.shadow.camera.updateProjectionMatrix();
    this.r.render(this.scena, this.cam); v.ctx.clearRect(0, 0, W, H); v.ctx.drawImage(this.r.domElement, 0, 0);
  }
}
/** Attacca un oggetto a un osso: le posizioni sono nelle coordinate del corpo a riposo. */
export const attacca = (A: Atleta, nome: string, osso: string, o: Mesh, pos: number[], verso?: number[]) => { const g = (A.attrezzi[nome] ??= new Group()); const s = new Group(); s.userData.osso = osso; if (verso) o.quaternion.setFromUnitVectors(Y, V(verso).normalize()); o.position.copy(V(pos)).sub(A.p[osso]); o.castShadow = true; s.add(o); A.b[osso].add(s); (g.userData.parti ??= []).push(s); };
export { V, X, Y, Z, RAD, Group, Mesh, CylinderGeometry, TorusGeometry, MeshPhysicalMaterial, Vector3 };
