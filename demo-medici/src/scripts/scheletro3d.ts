// Scheletro 3D intero e articolato (three.js). Geometria reale: Z-Anatomy / BodyParts3D, CC BY-SA 4.0 (credito obbligatorio nel footer).
// Un solo contesto WebGL per tutta la pagina: ogni vista è un canvas 2D che riceve il fotogramma (le geometrie si caricano una volta sola).
// Unità: 1 = 10 cm, piedi a y = 0, fronte verso +z, destra del corpo verso -x. Colori sulle ossa: rosso = origine del muscolo, blu = inserzione.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Group, Mesh, BufferGeometry, BufferAttribute, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, ShadowMaterial, PlaneGeometry, BoxGeometry, TubeGeometry, CatmullRomCurve3,
  DirectionalLight, HemisphereLight, Vector2, Vector3, Raycaster, PMREMGenerator, ACESFilmicToneMapping, SRGBColorSpace, PCFShadowMap, DoubleSide, FrontSide, Vector4,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

type Parte = { pos: Float32Array; idx: Uint16Array; ao: Uint8Array; c?: Uint8Array };
export type Dati = { perni: Record<string, number[]>; parti: Record<string, Parte> };
let cache: Promise<Dati> | null = null;
export const carica = (url: string) => (cache ??= fetch(url).then((r) => { if (!r.ok) throw new Error('modello'); return new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }).then((buf) => {
  // formato di scripts/comprimi3d.py: byte bassi e alti separati, differenze tra vicini
  const n = new DataView(buf).getUint32(0, true); const h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); const B = new Uint8Array(buf, 4 + n); const parti: Dati['parti'] = {}; let o = 0; const M = 2 ** h.bit - 1;
  const u16 = (m: number, f: (v: number, i: number) => void) => { for (let i = 0; i < m; i++) f(B[o + i] | (B[o + m + i] << 8), i); o += 2 * m; };
  const u8 = (m: number) => { const r = new Uint8Array(m); let v = 0; for (let i = 0; i < m; i++) r[i] = v = (v + B[o + i]) & 255; o += m; return r; };
  for (const [k, p] of Object.entries(h.parti as Record<string, any>)) {
    const pos = new Float32Array(p.nv * 3), idx = new Uint16Array(p.ni);
    for (let j = 0; j < 3; j++) { let v = 0; const e = (p.mx[j] - p.mn[j]) / M; u16(p.nv, (d, i) => { v += d & 1 ? -(d + 1) / 2 : d / 2; pos[i * 3 + j] = p.mn[j] + v * e; }); }
    let alto = 0; u16(p.ni, (d, i) => { const v = alto - d; idx[i] = v; if (v >= alto) alto = v + 1; });
    const ao = u8(p.nv); parti[k] = { pos, idx, ao, c: p.c === undefined ? undefined : u8(p.nv) };
  }
  return { perni: h.perni, parti };
}));

/** Posa in gradi. Positivo = in avanti (tronco, anca, spalla), piegato (ginocchio, gomito). */
export type Posa = { lombi: number; torace: number; collo: number; bacino: number; ancaL: number; ancaR: number; ginL: number; ginR: number; cavL: number; cavR: number; spL: number; spR: number; abL: number; abR: number; gomL: number; gomR: number; giro: number; alto: number };
export const DRITTA: Posa = { lombi: 0, torace: 0, collo: 0, bacino: 0, ancaL: 0, ancaR: 0, ginL: 0, ginR: 0, cavL: 0, cavR: 0, spL: 0, spR: 0, abL: 0, abR: 0, gomL: 0, gomR: 0, giro: 0, alto: 0 };
export type Stato = Posa & {
  az: number; el: number; dist: number; tx: number; ty: number; tz: number; ox: number; oy: number; fov: number;
  vernice: number; nervo: number; tendini: number; velo: number; dischi: number; ernia: number; crollo: number; cassa: number; sedia: number; letto: number; ombra: number;
};
export const BASE: Stato = { ...DRITTA, az: 0, el: 0.04, dist: 42, tx: 0, ty: 8.7, tz: 0.3, ox: 0, oy: 0, fov: 26, vernice: 1, nervo: 0, tendini: 0, velo: 0, dischi: 1, ernia: 0, crollo: 0, cassa: 0, sedia: 0, letto: 0, ombra: 1 };
export type Vista = { canvas: HTMLCanvasElement; s: Stato; fondo: string; luce?: Set<string>; colore?: string; livello?: string; radice?: string; aloni?: number[][]; w: number; h: number; ctx: CanvasRenderingContext2D };

const RAD = Math.PI / 180, V = (a: number[]) => new Vector3(a[0], a[1], a[2]);
export const PIEDE = ['talo', 'calcagno', 'scafoide', 'cuboide', 'cunei', 'meta1', 'meta24', 'meta5', 'dita'];
export const LOMBI = ['L1', 'L2', 'L3', 'L4', 'L5'];
const TENDINI = ['achille_r', 'achille_l', 'fascia', 'patl', 'cfl', 'delt'];

export class Scheletro {
  r: WebGLRenderer; scena = new Scene(); cam = new PerspectiveCamera(26, 1, 0.5, 200); parti: Record<string, Mesh> = {}; g: Record<string, Group> = {};
  private mat: Record<string, any> = {}; private p: Record<string, Vector3> = {}; private luce: DirectionalLight; private suolo: Mesh; private cassa: Mesh; private sedia = new Group(); private letto: Mesh; private vie: Record<string, Mesh> = {}; private uT = { value: 0 }; private uG = { value: [0, 1, 2, 3].map(() => new Vector4(0, -9, 0, 1)) }; private uGi = { value: [0, 0, 0, 0] }; private t0 = performance.now(); private ray = new Raycaster(); q: number;
  private W = 0; private H = 0;

  constructor(d: Dati) {
    const pic = matchMedia('(max-width: 767px)').matches; this.q = Math.min(devicePixelRatio, pic ? 1.75 : 1.75);
    this.r = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }); this.r.setPixelRatio(1);
    this.r.toneMapping = ACESFilmicToneMapping; this.r.toneMappingExposure = 1; this.r.outputColorSpace = SRGBColorSpace; this.r.shadowMap.enabled = true; this.r.shadowMap.type = PCFShadowMap;
    const pm = new PMREMGenerator(this.r); this.scena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.scena.environmentIntensity = 0.45; pm.dispose();
    const k = (this.luce = new DirectionalLight(0xfff6e8, 2.5)); k.castShadow = true; k.shadow.mapSize.set(pic ? 1024 : 2048, pic ? 1024 : 2048); k.shadow.bias = -0.0008; k.shadow.normalBias = 0.02; k.shadow.radius = 4;
    const rim = new DirectionalLight(0xbfd6e6, 1.1); rim.position.set(12, 14, -16); this.scena.add(k, k.target, rim, new HemisphereLight(0xffffff, 0x8a97a0, 0.5));
    for (const [n, v] of Object.entries(d.perni)) this.p[n] = V(v); this.p.bacino = this.p.anca_l.clone().add(this.p.anca_r).multiplyScalar(0.5);

    // gerarchia: bacino → lombi → torace → collo e braccia; bacino → gambe
    const gr = (n: string, su: string | null, perno: Vector3) => { const g = new Group(); g.userData.perno = perno; const s = su ? this.g[su] : null; g.position.copy(perno); if (s) { g.position.sub(s.userData.perno); s.add(g); } else this.scena.add(g); this.g[n] = g; };
    gr('radice', null, new Vector3()); gr('bacino', 'radice', this.p.bacino); let su = 'bacino'; const catena = ['L5', 'L4', 'L3', 'L2', 'L1', 'T12', 'T11', 'T10', 'T9', 'T8', 'T7', 'T6', 'T5', 'T4', 'T3', 'T2', 'T1', 'C7', 'C6', 'C5', 'C4', 'C3', 'C2'];
    for (const v of catena) { const di = this.p['d' + v]; gr('d' + v, su, di); gr(v, su, di); su = v; }
    for (const l of ['l', 'r']) { gr('spalla_' + l, 'T8', this.p['spalla_' + l]); gr('gom_' + l, 'spalla_' + l, this.p['gom_' + l]); gr('anca_' + l, 'bacino', this.p['anca_' + l]); gr('rot_' + l, 'anca_' + l, this.p['gin_' + l]); gr('gin_' + l, 'anca_' + l, this.p['gin_' + l]); gr('cav_' + l, 'gin_' + l, this.p['cav_' + l]); }

    const dove = (n: string) => {
      if (/^[CTL]\d+$/.test(n)) return n === 'C1' ? 'C2' : n; if (/^[dn][CTL]\d+$/.test(n)) return 'd' + n.slice(1);
      const l = n.slice(-1); if (n === 'cranio' || n === 'mandibola') return 'C2'; if (n === 'coste' || n === 'cartcost' || n.startsWith('spalla_')) return 'T8';
      if (n.startsWith('omero')) return 'spalla_' + l; if (/^(avam|mano)/.test(n)) return 'gom_' + l; if (n.startsWith('femore')) return 'anca_' + l; if (n.startsWith('rotula')) return 'rot_' + l; if (/^(tibia|perone|achille)/.test(n)) return 'gin_' + l;
      if (n === 'piede_l') return 'cav_l'; if (PIEDE.includes(n) || ['fascia', 'patl', 'cfl', 'delt'].includes(n)) return 'cav_r'; return 'bacino';
    };
    for (const [n, p] of Object.entries(d.parti)) {
      const b = new BufferGeometry(); b.setAttribute('position', new BufferAttribute(p.pos, 3)); b.setIndex(new BufferAttribute(p.idx, 1));
      b.setAttribute('aO', new BufferAttribute(Float32Array.from(p.ao, (x) => x / 31), 1)); b.setAttribute('aC', new BufferAttribute(p.c ? Float32Array.from(p.c, (x) => (x - 8) / 7) : new Float32Array(p.pos.length / 3), 1)); b.computeVertexNormals();
      const g = this.g[dove(n)]; const me = new Mesh(b, this.materiale(n)); me.name = n; me.castShadow = me.receiveShadow = true; me.position.copy(g.userData.perno).multiplyScalar(-1); g.add(me); this.parti[n] = me; b.computeBoundingBox(); b.computeBoundingSphere();
    }
    // le tre strade del dolore: radici L4, L5, S1 (gamba destra)
    const via = (n: string, pt: number[][], col: number) => { const g = new TubeGeometry(new CatmullRomCurve3(pt.map(V)), 160, 0.075, 10); const m = new MeshBasicMaterial({ color: 0xff8a5c, transparent: true, toneMapped: false }); m.onBeforeCompile = (sh) => { sh.uniforms.uT = this.uT; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vS;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvS = uv.x;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vS; uniform float uT;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\nfloat on = fract(vS*1.6 - uT*.55); gl_FragColor.rgb = mix(gl_FragColor.rgb*.78, vec3(1.,.93,.84), smoothstep(.72,1.,on)*.85);'); }; (m as any).defines = { USE_UV: '' }; const me = new Mesh(g, m); me.visible = false; this.scena.add(me); this.vie[n] = me; };
    via('L3', [[-0.2, 10.1, 0.15], [-0.5, 9.7, 0.55], [-0.95, 9.1, 1.0], [-1.25, 8.0, 0.95], [-1.05, 6.6, 0.95], [-0.62, 5.2, 0.85], [-0.28, 4.4, 0.5], [-0.3, 3.0, 0.45], [-0.42, 1.6, 0.35], [-0.45, 0.85, 0.3]], 0xd23a3f);
    via('L4', [[-0.2, 9.75, 0.1], [-0.7, 9.3, -0.1], [-1.35, 8.6, -0.05], [-1.62, 7.6, 0.2], [-1.4, 6.0, 0.25], [-1.2, 4.7, 0.2], [-1.3, 3.6, 0.25], [-1.25, 2.2, 0.35], [-1.0, 1.0, 0.55], [-0.9, 0.72, 0.9], [-0.78, 0.55, 1.4], [-0.72, 0.4, 1.85]], 0xd23a3f);
    via('L5', [[-0.2, 9.45, 0.0], [-0.6, 9.0, -0.35], [-0.95, 8.3, -0.5], [-0.98, 7.0, -0.35], [-0.85, 5.6, -0.35], [-0.8, 4.4, -0.35], [-0.85, 3.2, -0.45], [-0.9, 1.8, -0.4], [-0.95, 0.8, -0.35], [-1.0, 0.35, 0.05], [-1.2, 0.3, 0.7], [-1.42, 0.25, 1.4]], 0xd23a3f);

    // oggetti di scena
    const sm = (c: number, r = 0.6) => new MeshStandardMaterial({ color: c, roughness: r });
    this.suolo = new Mesh(new PlaneGeometry(120, 120), new ShadowMaterial({ opacity: 0.26 })); this.suolo.rotation.x = -Math.PI / 2; this.suolo.receiveShadow = true;
    this.cassa = new Mesh(new BoxGeometry(3.4, 2.1, 2.3), sm(0xc3a07a, 0.85)); this.cassa.castShadow = this.cassa.receiveShadow = true;
    const box = (x: number, y: number, z: number, a: number, b: number, c: number) => { const m = new Mesh(new BoxGeometry(a, b, c), sm(0x5a1f2b, 0.7)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; this.sedia.add(m); };
    box(0, -0.2, 0.6, 4.4, 0.35, 4.2); for (const x of [-2, 2]) for (const z of [-1.3, 2.5]) box(x, -2.4, z, 0.24, 4.1, 0.24); box(0, 2.9, -1.45, 4.4, 2.6, 0.26); box(-2, 0.8, -1.42, 0.24, 2.2, 0.2); box(2, 0.8, -1.42, 0.24, 2.2, 0.2);
    this.letto = new Mesh(new BoxGeometry(6, 1.1, 19), sm(0x5a1f2b, 0.75)); this.letto.receiveShadow = true; this.scena.add(this.suolo, this.cassa, this.sedia, this.letto);
  }

  private materiale(n: string) {
    const disco = /^d[CTL]\d+$/.test(n), nucleo = /^n[CTL]\d+$/.test(n), nervo = /^(nervo|cauda)/.test(n), tend = TENDINI.includes(n), cart = n === 'cartcost';
    const col = disco ? 0xa9c4d3 : nucleo ? 0x4b9fd0 : nervo ? 0xf0cf5a : tend ? 0xe9e6dc : cart ? 0x9aa3bd : 0xe9e1cd;
    const m = new MeshPhysicalMaterial({ color: col, roughness: disco || cart ? 0.35 : nervo ? 0.42 : 0.5, clearcoat: disco || cart ? 0.4 : 0.18, clearcoatRoughness: 0.4, side: n === 'fascia' ? DoubleSide : FrontSide }) as any;
    m.u = { uVelo: { value: 0 }, uVern: { value: 1 }, uAcc: { value: 0 }, uCol: { value: new Color('#d23a3f') }, uCrollo: { value: 0 }, uTinta: { value: new Color('#9fb2bd') }, uG: this.uG, uGi: this.uGi };
    const crolla = n === 'T12' || n === 'L1';
    m.onBeforeCompile = (sh: any) => {
      Object.assign(sh.uniforms, m.u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aO; attribute float aC; varying float vO; varying float vC; varying vec3 vLoc; uniform float uCrollo;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvO=aO; vC=aC; vLoc=position;${crolla ? `\nfloat cr=uCrollo*smoothstep(${n === 'T12' ? '.12,.5' : '.2,.62'},position.z); transformed.y=mix(position.y,${n === 'T12' ? '11.28' : '10.93'},cr*.62); transformed.z+=cr*.05*sin(position.y*40.);` : ''}`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying float vO,vC; varying vec3 vLoc; uniform vec3 uTinta,uCol; uniform float uVelo,uVern,uAcc; uniform vec4 uG[4]; uniform float uGi[4];
        float h31(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        float rum(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        float gr = rum(vLoc*9.)*.5 + rum(vLoc*31.)*.5; diffuseColor.rgb *= .9 + .16*gr;
        ${nervo || disco || nucleo || cart || tend ? '' : 'float bo=(gr-.5)*.22; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42,.014,.026), smoothstep(.34,.52,vC+bo)*uVern*.94); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.022,.12,.36), smoothstep(.34,.52,-vC+bo)*uVern*.9);'}
        float ac = uAcc, al = 0.; for(int i=0;i<4;i++) al = max(al, uGi[i]*(1.-smoothstep(uG[i].w*.3,uG[i].w,length(vLoc-uG[i].xyz)))); ac = max(ac, al);
        diffuseColor.rgb = mix(diffuseColor.rgb, uCol*.85, ac*.88);
        diffuseColor.rgb *= mix(vec3(.34,.31,.30), vec3(1.), smoothstep(.02,.92,vO));`)
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uCol*(.6+.45*vO), ac*.42);
        float fr = pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),1.5);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uTinta, uVelo*.75); gl_FragColor.a = mix(1., fr*.55+.05, uVelo);`);
    };
    m.customProgramCacheKey = () => (crolla ? n : disco || nucleo || cart || tend || nervo ? 'm' : 'o'); this.mat[n] = m; return m as MeshPhysicalMaterial;
  }

  vista(canvas: HTMLCanvasElement, s: Partial<Stato>, fondo: string): Vista { const v = { canvas, s: { ...BASE, ...s }, fondo, w: 0, h: 0, ctx: canvas.getContext('2d', { alpha: false })! } as Vista; this.misura(v); return v; }
  misura(v: Vista) { const w = v.canvas.clientWidth, h = v.canvas.clientHeight; if (!w || !h) return; v.w = w; v.h = h; const q = Math.min(this.q, Math.sqrt(2.6e6 / (w * h))); v.canvas.width = Math.round(w * q); v.canvas.height = Math.round(h * q); }

  private posa(s: Stato) {
    const G = this.g, x = (n: string, a: number) => (G[n].rotation.x = a * RAD);
    x('bacino', s.bacino); const q = [0.3, 0.26, 0.2, 0.14, 0.1]; ['L5', 'L4', 'L3', 'L2', 'L1'].forEach((v, i) => { x(v, s.lombi * q[i]); x('d' + v, s.lombi * q[i] * 0.5); });
    const cr = s.crollo * 17; x('T12', s.torace * 0.4); x('dT12', s.torace * 0.2); x('T11', s.torace * 0.3 + cr); x('dT11', s.torace * 0.15 + cr * 0.5); x('T10', s.torace * 0.3); x('dT10', s.torace * 0.15);
    ['C7', 'C6', 'C5', 'C4', 'C3', 'C2'].forEach((v) => { x(v, (s.collo - cr * 0.7) / 6); x('d' + v, (s.collo - cr * 0.7) / 12); });
    for (const [l, L] of [['l', 'L'], ['r', 'R']] as const) { const z = l === 'l' ? 1 : -1, S = s as any; G['spalla_' + l].rotation.set(-S['sp' + L] * RAD, 0, z * S['ab' + L] * RAD); x('gom_' + l, -S['gom' + L]); x('anca_' + l, -S['anca' + L]); x('gin_' + l, S['gin' + L]); x('rot_' + l, S['gin' + L] * 0.55); x('cav_' + l, S['cav' + L]); }
    G.radice.rotation.x = s.giro * RAD; G.radice.position.set(0, 0, 0); G.radice.updateMatrixWorld(true);
    // appoggio: i piedi (o la schiena, se sdraiato) toccano terra
    if (Math.abs(s.giro) < 45) { const a = new Vector3(), b = new Vector3(); this.g.cav_l.getWorldPosition(a); this.g.cav_r.getWorldPosition(b); const m = Math.min(a.y, b.y) - 0.751; G.radice.position.set(0, -m + s.alto, 0); const bz = new Vector3(); G.bacino.getWorldPosition(bz); G.radice.position.z = -(a.z + b.z) / 2 + 0.15; G.radice.updateMatrixWorld(true); }
    else { G.radice.position.set(0, s.alto, s.giro > 0 ? -8.6 : 8.6); G.radice.updateMatrixWorld(true); }
  }

  private accendi(v: Vista, tutto = false) {
    const s = v.s, t = (performance.now() - this.t0) / 1000, pul = 0.8 + 0.2 * Math.sin(t * 4), L = v.livello, tinta = v.fondo;
    for (let i = 0; i < 4; i++) { const a = v.aloni?.[i]; this.uGi.value[i] = a ? (a[4] ?? 1) : 0; if (a) this.uG.value[i].set(a[0], a[1], a[2], a[3]); }
    for (const [n, m] of Object.entries(this.mat)) {
      const me = this.parti[n], u = m.u; let vel = 0, vis = true, acc = 0; const inLuce = v.luce?.has(n) ?? false;
      if (/^(nervo|cauda)/.test(n)) { vis = s.nervo > 0.02; vel = 1 - s.nervo; }
      else if (TENDINI.includes(n)) { vis = s.tendini > 0.02; vel = 1 - s.tendini; }
      else if (/^n/.test(n) && n.length < 4) vis = s.dischi > 0.5 && !!L && n === 'n' + L;
      else if (v.luce?.size && s.velo > 0.01 && !inLuce && !(L && ['n' + L].includes(n))) vel = s.velo;
      if (inLuce) acc = s.velo < 0.01 || v.colore ? pul : 0;
      if (L && n === 'd' + L) { vel = Math.max(vel, 0.55); acc = 0; }
      me.position.x = -me.parent!.userData.perno.x; me.scale.setScalar(1);
      if (L && n === 'n' + L) { const p = me.parent!.userData.perno as Vector3; const e = s.ernia; me.scale.set(1 + e * 0.5, 1 - e * 0.1, 1 + e * 1.1); me.position.set(-p.x * me.scale.x - e * 0.1, -p.y * me.scale.y, -p.z * me.scale.z - e * 0.24); acc = e; }
      u.uVelo.value = vel; u.uAcc.value = acc; u.uVern.value = s.vernice; u.uCrollo.value = s.crollo; (u.uTinta.value as Color).set(tinta).lerp(new Color('#ffffff'), 0.45); if (v.colore) (u.uCol.value as Color).set(v.colore); else (u.uCol.value as Color).set('#d23a3f');
            const tr = vel > 0.02; if (m.transparent !== tr) { m.transparent = tr; m.depthWrite = !tr; m.needsUpdate = true; } me.visible = vis || tutto; me.castShadow = vis && vel < 0.5; me.renderOrder = tr ? 2 : 0;
    }
    for (const [k, me] of Object.entries(this.vie)) { me.visible = v.radice === k; } this.uT.value = t;
  }

  disegna(v: Vista) {
    if (!v.w) return; const s = v.s; const W = v.canvas.width, H = v.canvas.height; if (this.W !== W || this.H !== H) { this.W = W; this.H = H; this.r.setSize(W, H, false); }
    this.posa(s); this.accendi(v); this.scena.background = new Color(v.fondo);
    this.suolo.visible = s.ombra > 0.01; (this.suolo.material as ShadowMaterial).opacity = 0.26 * s.ombra; this.suolo.position.y = s.letto > 0.5 ? -6 : 0;
    this.sedia.visible = s.sedia > 0.02; if (this.sedia.visible) { const b = new Vector3(); this.g.bacino.getWorldPosition(b); this.sedia.position.set(0, 4.55 - (1 - s.sedia) * 6, b.z - 0.3); this.sedia.scale.setScalar(1); }
    this.letto.visible = s.letto > 0.02; this.letto.position.set(0, -0.62 - (1 - s.letto) * 6 + s.alto - 0.45, 0);
    this.cassa.visible = s.cassa > 0.02; if (this.cassa.visible) { const a = new Vector3(), b = new Vector3(); const p = V([2.75, 7.6, 0.9]).sub(this.p.gom_l); a.copy(p).applyMatrix4(this.g.gom_l.matrixWorld); p.set(-2.75, 7.6, 0.9).sub(this.p.gom_r); b.copy(p).applyMatrix4(this.g.gom_r.matrixWorld); this.cassa.position.copy(a.add(b).multiplyScalar(0.5)); this.cassa.position.y = Math.max(1.06, this.cassa.position.y - 0.2); this.cassa.position.z += 0.35; this.cassa.scale.setScalar(Math.max(0.01, s.cassa)); }
    const c = this.cam; c.aspect = v.w / v.h; c.fov = s.fov; const ce = Math.cos(s.el); c.position.set(s.tx + s.dist * Math.sin(s.az) * ce, s.ty + s.dist * Math.sin(s.el), s.tz + s.dist * Math.cos(s.az) * ce); c.lookAt(s.tx, s.ty, s.tz);
    if (Math.abs(s.ox) + Math.abs(s.oy) > 0.001) c.setViewOffset(v.w, v.h, -s.ox * v.w, s.oy * v.h, v.w, v.h); else c.clearViewOffset(); c.updateProjectionMatrix(); c.updateMatrixWorld();
    const k = this.luce, m = Math.min(12, Math.max(1.6, s.dist * 0.3)); k.target.position.set(s.tx, s.ty, s.tz); const a = s.az - 0.62; k.position.set(s.tx + Math.sin(a) * 22, s.ty + 17, s.tz + Math.cos(a) * 22); Object.assign(k.shadow.camera, { left: -m, right: m, top: m, bottom: -m, near: 4, far: 60 }); k.shadow.camera.updateProjectionMatrix();
    this.r.render(this.scena, c); v.ctx.drawImage(this.r.domElement, 0, 0);
  }

  /** Osso toccato: x, y in frazioni del canvas (0-1). */
  tocca(v: Vista, x: number, y: number, tra?: string[]): { osso: string; p: Vector3 } | null {
    this.disegna(v); this.ray.setFromCamera(new Vector2(x * 2 - 1, 1 - y * 2), this.cam); const L = (tra ?? Object.keys(this.parti)).map((n) => this.parti[n]).filter((m) => m.visible && !/^(nervo|cauda|n[LTC])/.test(m.name)); const h = this.ray.intersectObjects(L, false)[0]; if (!h) return null;
    return { osso: h.object.name, p: h.object.worldToLocal(h.point.clone()) };
  }
  /** Posizione a schermo (px CSS) di un punto espresso nelle coordinate del modello, attaccato a un osso. */
  schermo(v: Vista, osso: string, p: number[]) { const w = V(p).applyMatrix4(this.parti[osso].matrixWorld).project(this.cam); return { x: (w.x * 0.5 + 0.5) * v.w, y: (0.5 - w.y * 0.5) * v.h }; }
}
/** Punti di Ottawa sul piede destro: margine posteriore dei malleoli, scafoide, base del quinto metatarso. */
export const PUNTI: Record<string, { osso: string; p: number[] }> = {
  esterno: { osso: 'perone_r', p: [-1.08, 0.78, -0.02] }, interno: { osso: 'tibia_r', p: [-0.46, 0.92, 0.12] }, scafoide: { osso: 'scafoide', p: [-0.55, 0.62, 0.5] }, quinto: { osso: 'meta5', p: [-1.12, 0.26, 0.42] },
};
