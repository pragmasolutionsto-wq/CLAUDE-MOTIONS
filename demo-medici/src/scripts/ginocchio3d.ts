// Ginocchio 3D interattivo (three.js). Geometria reale: Z-Anatomy / BodyParts3D, CC BY-SA 4.0 (credito nel footer).
// Le ossa ruotano attorno all'asse dei condili; i legamenti si deformano tra femore e tibia; tendine rotuleo e quadricipite sono generati.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Group, Mesh, BufferGeometry, BufferAttribute, MeshPhysicalMaterial, MeshBasicMaterial,
  DirectionalLight, HemisphereLight, PointLight, Vector3, Matrix4, Raycaster, Vector2, PMREMGenerator, CylinderGeometry, CatmullRomCurve3,
  ACESFilmicToneMapping, SRGBColorSpace, PCFShadowMap, Points, PointsMaterial, DoubleSide, FrontSide,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

type Parte = { mn: number[]; mx: number[]; nv: number; ni: number; v: number; i: number; a: number; c?: number };
export type Dati = { asse: [number, number]; rotula: number[]; parti: Record<string, { pos: Float32Array; idx: Uint16Array; ao: Uint8Array; cart?: Uint8Array }> };

let cache: Promise<Dati> | null = null;
export const caricaGinocchio = (url: string) => (cache ??= fetch(url).then((r) => { if (!r.ok) throw new Error('modello'); return r.arrayBuffer(); }).then((buf) => {
  const n = new DataView(buf).getUint32(0, true);
  const h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as { asse: [number, number]; rotula: number[]; parti: Record<string, Parte> };
  const b0 = 4 + n; const parti: Dati['parti'] = {};
  for (const [k, p] of Object.entries(h.parti)) {
    const q = new Uint16Array(buf, b0 + p.v, p.nv * 3); const pos = new Float32Array(p.nv * 3);
    for (let i = 0; i < pos.length; i++) pos[i] = p.mn[i % 3] + (q[i] / 65535) * (p.mx[i % 3] - p.mn[i % 3]);
    parti[k] = { pos, idx: new Uint16Array(buf, b0 + p.i, p.ni), ao: new Uint8Array(buf, b0 + p.a, p.nv), cart: p.c !== undefined ? new Uint8Array(buf, b0 + p.c, p.nv) : undefined };
  }
  return { asse: h.asse, rotula: h.rotula, parti };
}));

export type Stato = {
  flex: number; perno: number; az: number; el: number; dist: number; tx: number; ty: number; tz: number; fov: number; ox: number; oy: number;
  gFemore: number; gTibia: number; gRotula: number; gTendini: number; tear: number; graft: number; scope: number; ramp: number; dentro: number; part: number;
};
export const BASE: Stato = {
  flex: 0, perno: 0.5, az: 0.5, el: 0.08, dist: 4.4, tx: 0, ty: 0.02, tz: 0.08, fov: 30, ox: 0, oy: 0,
  gFemore: 0, gTibia: 0, gRotula: 0, gTendini: 0, tear: 0, graft: 0, scope: 0, ramp: 0, dentro: 0, part: 1,
};
const LEG = ['lca', 'lcp', 'cme', 'cla'];
const liscio = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class Ginocchio {
  s: Stato = { ...BASE };
  scelta: string | null = null;
  scena = new Scene(); cam = new PerspectiveCamera(30, 1, 0.02, 40); r: WebGLRenderer;
  radice = new Group(); gF = new Group(); gT = new Group(); gR = new Group();
  parti: Record<string, Mesh> = {};
  private mat: Record<string, MeshPhysicalMaterial & { u: Record<string, { value: any }> }> = {};
  private rest: Record<string, { p: Float32Array; w: Float32Array }> = {};
  private luce = new Color(); private fondo = new Color(); private sangue = new Color('#4a1712'); private evid: Record<string, number> = {};
  private innesto!: Mesh; private tendR!: Mesh; private tendQ!: Mesh; private scopio!: Group; private faro = new PointLight(0xfff1e4, 0, 3, 1.6);
  private pulviscolo?: Points; private asse: [number, number] = [0, 0]; private spinte: number[] = [0]; private lastFlex = -1; private lastGraft = -1;
  private aF = new Vector3(); private aT = new Vector3(); private t0 = performance.now(); private w = 1; private h = 1;

  constructor(public canvas: HTMLCanvasElement, d: Dati, public opz: { fondo: string; chiaro?: boolean; polvere?: boolean; accento: string }) {
    const pic = matchMedia('(max-width: 767px)').matches;
    this.r = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.setPixelRatio(Math.min(devicePixelRatio, pic ? 1.75 : 2)); this.r.toneMapping = ACESFilmicToneMapping; this.r.toneMappingExposure = opz.chiaro ? 0.98 : 1.0;
    this.r.outputColorSpace = SRGBColorSpace; this.r.shadowMap.enabled = true; this.r.shadowMap.type = PCFShadowMap;
    this.luce.set(opz.accento);
    const fondo = new Color(opz.fondo); this.scena.background = fondo.clone(); this.fondo.copy(fondo);
    const pm = new PMREMGenerator(this.r); this.scena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.scena.environmentIntensity = opz.chiaro ? 0.4 : 0.28; pm.dispose();
    const k = new DirectionalLight(0xffffff, opz.chiaro ? 2.3 : 2.5); k.position.set(2.2, 3, 3.4); k.castShadow = true; k.shadow.mapSize.set(1024, 1024);
    Object.assign(k.shadow.camera, { left: -1.4, right: 1.4, top: 1.6, bottom: -1.6, near: 1, far: 9 }); k.shadow.bias = -0.0008; k.shadow.normalBias = 0.012; k.shadow.radius = 5;
    const rim = new DirectionalLight(opz.accento, opz.chiaro ? 0.5 : 3.2); rim.position.set(-3, 1, -2.4);
    this.scena.add(k, rim, new HemisphereLight(0xdff2ff, opz.chiaro ? 0xb9c4cc : 0x0a2036, opz.chiaro ? 0.5 : 0.4), this.radice, this.cam);
    this.cam.add(this.faro); this.faro.position.set(0.03, 0.03, 0);
    this.asse = d.asse; this.spinte = d.rotula; this.radice.add(this.gF, this.gT, this.gR);

    const osso = 0xe9e2d3, cartil = 0xcfe6ef;
    const g = (n: string) => {
      const p = d.parti[n]; const b = new BufferGeometry(); b.setAttribute('position', new BufferAttribute(p.pos.slice(), 3)); b.setIndex(new BufferAttribute(p.idx, 1));
      const c = new Float32Array(p.pos.length / 3); if (p.cart) for (let i = 0; i < c.length; i++) c[i] = p.cart[i] / 255; b.setAttribute('aC', new BufferAttribute(c, 1)); b.setAttribute('aO', new BufferAttribute(Float32Array.from(p.ao, (k) => k / 255), 1));
      b.computeVertexNormals(); return b;
    };
    const agg = (n: string, gr: Group, m: MeshPhysicalMaterial, geo?: BufferGeometry) => { const me = new Mesh(geo ?? g(n), m); me.name = n; me.castShadow = me.receiveShadow = true; this.parti[n] = me; gr.add(me); return me; };
    agg('femore', this.gF, this.m('femore', osso, 0.55, cartil)); agg('tibia', this.gT, this.m('tibia', osso, 0.55, cartil)); agg('perone', this.gT, this.m('perone', osso, 0.55, cartil)); agg('rotula', this.gR, this.m('rotula', osso, 0.55, cartil));
    agg('mm', this.gT, this.m('mm', 0x8fc7de, 0.3)); agg('ml', this.gT, this.m('ml', 0x8fc7de, 0.3));
    agg('hoffa', this.gT, this.m('hoffa', 0xe6c67a, 0.5)); agg('trasv', this.gT, this.m('trasv', 0xd8dcd6, 0.4));
    for (const n of LEG) {
      const me = agg(n, this.radice as Group, this.m(n, n === 'lca' ? 0xef9f86 : n === 'lcp' ? 0xe0bd94 : 0xdfe3df, 0.38)); const p = me.geometry.getAttribute('position').array as Float32Array;
      // peso 0 = attaccato al femore, 1 = attaccato alla tibia
      let y0 = 9, y1 = -9; for (let i = 1; i < p.length; i += 3) { y0 = Math.min(y0, p[i]); y1 = Math.max(y1, p[i]); }
      const cA = new Vector3(), cB = new Vector3(); let na = 0, nb = 0; const v = new Vector3();
      for (let i = 0; i < p.length; i += 3) { v.fromArray(p, i); if (v.y > y1 - (y1 - y0) * 0.22) { cA.add(v); na++; } if (v.y < y0 + (y1 - y0) * 0.22) { cB.add(v); nb++; } }
      cA.divideScalar(na); cB.divideScalar(nb); const dir = cB.clone().sub(cA); const L2 = dir.lengthSq(); const w = new Float32Array(p.length / 3);
      for (let i = 0; i < w.length; i++) { v.fromArray(p, i * 3).sub(cA); w[i] = Math.min(1, Math.max(0, v.dot(dir) / L2)); }
      me.geometry.setAttribute('aL', new BufferAttribute(w.slice(), 1)); this.rest[n] = { p: p.slice(), w: w.map((x) => liscio(0.06, 0.94, x)) as Float32Array };
      if (n === 'lca') { this.aF.copy(cA); this.aT.copy(cB); }
    }
    const nastro = (n: string, col: number, rug = 0.36, anelli = 26) => {
      const S = 14, b = new BufferGeometry(); b.setAttribute('position', new BufferAttribute(new Float32Array((anelli + 1) * S * 3), 3)); b.setAttribute('aC', new BufferAttribute(new Float32Array((anelli + 1) * S), 1)); b.setAttribute('aO', new BufferAttribute(new Float32Array((anelli + 1) * S).fill(1), 1));
      const ix: number[] = []; for (let a = 0; a < anelli; a++) for (let c = 0; c < S; c++) { const p = a * S + c, q = a * S + ((c + 1) % S); ix.push(p, q, p + S, q, q + S, p + S); } b.setIndex(ix);
      const me = agg(n, this.radice as Group, this.m(n, col, rug), b); me.frustumCulled = false; (me.material as any).side = DoubleSide; return me;
    };
    this.tendR = nastro('tendR', 0xe2e6e2); this.tendQ = nastro('tendQ', 0xd9b3a4, 0.45); this.innesto = nastro('innesto', 0x35c3ee, 0.3, 48);

    // artroscopio
    const met = new MeshPhysicalMaterial({ color: 0xb9c6d0, metalness: 1, roughness: 0.24 }); this.scopio = new Group();
    const cil = (r: number, l: number, y: number, m: any) => { const c = new Mesh(new CylinderGeometry(r, r, l, 28), m); c.position.y = y; this.scopio.add(c); return c; };
    cil(0.026, 1.5, 0.75, met); cil(0.04, 0.9, 1.05, met); cil(0.085, 0.16, 1.55, met); cil(0.12, 0.42, 1.84, new MeshPhysicalMaterial({ color: 0x18222c, roughness: 0.45 }));
    cil(0.024, 0.012, -0.004, new MeshBasicMaterial({ color: 0xffffff })); this.radice.add(this.scopio); this.scopio.visible = false;

    if (opz.polvere) {
      const N = pic ? 70 : 150, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) { p[i * 3] = (Math.random() - 0.5) * 5; p[i * 3 + 1] = (Math.random() - 0.5) * 3.4; p[i * 3 + 2] = (Math.random() - 0.5) * 3; }
      const b = new BufferGeometry(); b.setAttribute('position', new BufferAttribute(p, 3));
      this.pulviscolo = new Points(b, new PointsMaterial({ color: 0x8fd6f2, size: 0.012, transparent: true, opacity: 0.55, depthWrite: false })); this.scena.add(this.pulviscolo);
    }
    this.misura();
  }

  private m(n: string, col: number, rug: number, cart?: number) {
    const m = new MeshPhysicalMaterial({ color: col, roughness: rug, clearcoat: cart ? 0.12 : 0.55, clearcoatRoughness: 0.35 }) as any;
    const f = new Color(this.opz.fondo).convertLinearToSRGB(), a = new Color(this.opz.accento);
    m.u = { uFondo: { value: f }, uGhost: { value: 0 }, uCart: { value: new Color(cart ?? 0xffffff) }, uHaCart: { value: cart ? 1 : 0 }, uEv: { value: 0 }, uAcc: { value: a.clone().convertLinearToSRGB() }, uTear: { value: 0 }, uTaglio: { value: n === 'femore' || n === 'tendQ' ? 1 : n === 'tibia' || n === 'perone' ? -1 : 0 }, uRamp: { value: 0 }, uDentro: { value: 0 }, uTinta: { value: this.opz.chiaro ? 1 : 0 } };
    m.onBeforeCompile = (sh: any) => {
      Object.assign(sh.uniforms, m.u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute float aC; attribute float aO; varying float vO; ${n === 'lca' ? 'attribute float aL;' : ''} varying float vC; varying float vL; varying vec3 vLoc;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvC = aC; vO = aO; vL = ${n === 'lca' ? 'aL' : '0.'}; vLoc = position;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying float vC; varying float vL; varying float vO; varying vec3 vLoc; uniform vec3 uFondo,uCart,uAcc; uniform float uGhost,uHaCart,uEv,uTear,uTaglio,uRamp,uDentro,uTinta;
        float h31(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        float rumore(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        float grana = rumore(vLoc*vec3(26.,9.,26.))*.5 + rumore(vLoc*60.)*.5;
        diffuseColor.rgb *= mix(1., .86 + .2*grana, 1. - vC);
        diffuseColor.rgb = mix(diffuseColor.rgb, uCart, vC*uHaCart*.92);
        float occ = smoothstep(.12,.98,vO); diffuseColor.rgb *= mix(vec3(.30,.27,.27), vec3(1.), occ);
        ${n === 'lca' ? 'float str = abs(vL-.5)*2. + (rumore(vLoc*vec3(70.,14.,70.))-.5)*.55; if (uTear > .001 && str < uTear*.42) discard; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62,.12,.1), uTear*smoothstep(.75,.3,str)*.8);' : ''}
        ${n === 'mm' ? 'float rz = smoothstep(-.10,-.16,vLoc.z)*smoothstep(.05,.13,vLoc.x); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.75,.13,.1), uRamp*rz*(.55+.45*grana));' : ''}`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .2, vC*uHaCart*.8);`)
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        float fr = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 1.7);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uAcc, uEv*(.42 + .4*fr));
        vec3 velo = mix(uAcc, vec3(.0,.36,.58), uTinta);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, velo, uGhost*.88);
        gl_FragColor.a = mix(1., fr*.78 + .035, uGhost);
        float t = uTaglio > .5 ? smoothstep(.62,1.42,vLoc.y) : uTaglio < -.5 ? smoothstep(-.72,-1.72,vLoc.y) : 0.;
        if (uGhost > .02) gl_FragColor.a *= uTaglio > .5 ? 1.-smoothstep(mix(.5,.3,uTinta),mix(1.08,.8,uTinta),vLoc.y) : 1.-t; else gl_FragColor.rgb = mix(gl_FragColor.rgb, uFondo, t);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb*vec3(1.06,.93,.86), uDentro*.7);`);
    };
    m.customProgramCacheKey = () => (n === 'lca' || n === 'mm' ? n : 'base');
    this.mat[n] = m; return m as MeshPhysicalMaterial;
  }

  misura() {
    const c = this.canvas.parentElement!; const w = c.clientWidth, h = c.clientHeight; if (!w || !h) return;
    this.w = w; this.h = h; this.r.setSize(w, h, false); this.cam.aspect = w / h;
  }

  private gira(v: Vector3, a: number) { const [ay, az] = this.asse, c = Math.cos(a), s = Math.sin(a), y = v.y - ay, z = v.z - az; v.y = y * c - z * s + ay; v.z = y * s + z * c + az; return v; }
  private matr(a: number, g: Group, spinta = 0) {
    const [ay, az] = this.asse; g.matrixAutoUpdate = false;
    g.matrix.makeTranslation(0, ay, az).multiply(new Matrix4().makeRotationX(a)).multiply(new Matrix4().makeTranslation(0, -ay, -az + spinta)); g.matrixWorldNeedsUpdate = true;
  }
  private tubo(me: Mesh, pts: Vector3[], larg: (t: number) => [number, number], fine = 1) {
    const cv = new CatmullRomCurve3(pts, false, 'centripetal'); const pos = me.geometry.getAttribute('position') as BufferAttribute; const S = 14, A = pos.count / S - 1;
    const p = new Vector3(), t = new Vector3(), n = new Vector3(), b = new Vector3(), X = new Vector3(1, 0, 0);
    for (let a = 0; a <= A; a++) {
      const u = (a / A) * Math.max(0.001, fine); cv.getPoint(u, p); cv.getTangent(u, t); b.copy(X).addScaledVector(t, -X.dot(t)).normalize(); n.crossVectors(t, b).normalize(); const [lx, ln] = larg(u);
      for (let c = 0; c < S; c++) { const an = (c / S) * Math.PI * 2, co = Math.cos(an) * lx, si = Math.sin(an) * ln; pos.setXYZ(a * S + c, p.x + b.x * co + n.x * si, p.y + b.y * co + n.y * si, p.z + b.z * co + n.z * si); }
    }
    pos.needsUpdate = true; me.geometry.computeVertexNormals();
  }

  private piega(f: number) {
    const a = (f * Math.PI) / 180; this.lastFlex = f; this.matr(a, this.gT); const ap = a * 0.7; const ix = Math.min(this.spinte.length - 1.001, Math.max(0, f / 10)), i0 = Math.floor(ix); const sp = this.spinte[i0] + (this.spinte[i0 + 1] - this.spinte[i0]) * (ix - i0); this.matr(ap, this.gR, sp);
    const v = new Vector3(), q = new Vector3();
    for (const n of LEG) {
      const { p, w } = this.rest[n]; const at = this.parti[n].geometry.getAttribute('position') as BufferAttribute;
      for (let i = 0; i < w.length; i++) { v.fromArray(p, i * 3); q.copy(v); this.gira(q, a); v.lerp(q, w[i]); at.setXYZ(i, v.x, v.y, v.z); }
      at.needsUpdate = true; this.parti[n].geometry.computeVertexNormals(); this.parti[n].geometry.computeBoundingSphere();
    }
    const R = (x: number, y: number, z: number) => { const k = new Vector3(x, y, z + sp); return this.gira(k, ap); }; const T = (x: number, y: number, z: number) => this.gira(new Vector3(x, y, z), a);
    this.tubo(this.tendR, [R(-0.075, 0.0, 0.535), R(-0.075, -0.1, 0.5), R(-0.075, -0.16, 0.465).lerp(T(-0.075, -0.2, 0.44), 0.25), T(-0.07, -0.36, 0.375), T(-0.065, -0.47, 0.335)], (t) => [0.125 - 0.03 * t, 0.026 + 0.012 * Math.sin(t * Math.PI)]);
    const alto = new Vector3(-0.06, 1.55, 0.3); const troc = this.gira(new Vector3(-0.06, 0.47, 0.44), ap * 0.35);
    this.tubo(this.tendQ, [R(-0.075, 0.12, 0.5), R(-0.075, 0.3, 0.47), troc, new Vector3(-0.06, 0.95, 0.37), alto], (t) => [0.13 + 0.12 * t, 0.03 + 0.1 * t * t]);
  }
  private metti(gr: number) {
    this.lastGraft = gr; const a = (this.lastFlex * Math.PI) / 180; const F = this.aF, T = this.aT;
    const pt = [new Vector3(T.x + 0.3, T.y - 0.62, T.z + 0.2), new Vector3(T.x + 0.12, T.y - 0.24, T.z + 0.075), T.clone()].map((p) => this.gira(p, a));
    this.tubo(this.innesto, [...pt, F.clone(), new Vector3(F.x - 0.14, F.y + 0.17, F.z + 0.01), new Vector3(F.x - 0.36, F.y + 0.44, F.z + 0.03)], () => [0.044, 0.044], gr);
  }

  disegna(dt = 0.016) {
    const s = this.s, t = (performance.now() - this.t0) / 1000;
    if (Math.abs(s.flex - this.lastFlex) > 0.02) { this.piega(s.flex); this.lastGraft = -1; }
    if (s.graft > 0.002) { if (Math.abs(s.graft - this.lastGraft) > 0.001) this.metti(s.graft); }
    this.innesto.visible = s.graft > 0.01; this.radice.rotation.x = -((s.flex * Math.PI) / 180) * s.perno;
    const gh: Record<string, number> = { femore: s.gFemore, tibia: s.gTibia, perone: s.gTibia, rotula: s.gRotula, tendR: s.gTendini, tendQ: s.gTendini, hoffa: s.gTendini, cme: s.gTendini, cla: s.gTendini };
    for (const [n, m] of Object.entries(this.mat)) {
      const g = gh[n] ?? 0, u = m.u; const ob = this.scelta === n ? 1 : 0; this.evid[n] = (this.evid[n] ?? 0) + (ob - (this.evid[n] ?? 0)) * Math.min(1, dt * 7);
      u.uGhost.value = this.scelta === n ? g * (1 - this.evid[n]) : g; u.uEv.value = this.evid[n] * (0.75 + 0.25 * Math.sin(t * 3)); u.uTear.value = s.tear; u.uRamp.value = s.ramp; u.uDentro.value = s.dentro;
      const tr = u.uGhost.value > 0.02; if (m.transparent !== tr) { m.transparent = tr; m.depthWrite = !tr; m.needsUpdate = true; } const me = this.parti[n]; if (me) { me.castShadow = !tr; me.renderOrder = tr ? 2 : 0; if (n !== 'innesto') me.visible = !(n === 'lca' && s.graft > 0.35) && !(s.dentro > 0.45 && ['hoffa', 'cme', 'cla', 'tendR', 'tendQ', 'rotula', 'trasv'].includes(n)); }
    }
    this.scopio.visible = s.scope > 0.01 && s.dentro < 0.6 && s.graft < 0.02;
    if (this.scopio.visible) { const a = new Vector3(-0.07, -0.06, 0.3), da = a.clone().addScaledVector(new Vector3(-0.36, -0.1, 1).normalize(), 0.9); const p = da.clone().lerp(a, s.scope); this.scopio.position.copy(p); this.scopio.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), da.clone().sub(a).normalize()); }
    this.faro.intensity = s.dentro * 0.55; this.scena.environmentIntensity = (this.opz.chiaro ? 0.4 : 0.28) * (1 - s.dentro * 0.55);
    (this.scena.background as Color).copy(this.fondo).lerp(this.sangue, liscio(0.4, 1, s.dentro));
    const c = this.cam, ce = Math.cos(s.el); c.position.set(s.tx + s.dist * Math.sin(s.az) * ce, s.ty + s.dist * Math.sin(s.el), s.tz + s.dist * Math.cos(s.az) * ce); c.lookAt(s.tx, s.ty, s.tz); c.fov = s.fov;
    if (Math.abs(s.ox) > 0.001 || Math.abs(s.oy) > 0.001) c.setViewOffset(this.w, this.h, -s.ox * this.w, s.oy * this.h, this.w, this.h); else c.clearViewOffset(); c.updateProjectionMatrix();
    if (this.pulviscolo) { this.pulviscolo.rotation.y = t * 0.02; this.pulviscolo.position.y = Math.sin(t * 0.25) * 0.08; (this.pulviscolo.material as PointsMaterial).opacity = 0.55 * s.part * (1 - s.dentro * 0.6); }
    this.r.render(this.scena, c);
  }

  // posizione a schermo di una struttura (per etichette)
  proietta(n: string, out = { x: 0, y: 0 }) {
    const me = this.parti[n]; if (!me.geometry.boundingSphere) me.geometry.computeBoundingSphere(); const v = me.geometry.boundingSphere!.center.clone().applyMatrix4(me.matrixWorld).project(this.cam);
    out.x = (v.x * 0.5 + 0.5) * this.w; out.y = (-v.y * 0.5 + 0.5) * this.h; return out;
  }
  tocca(x: number, y: number, validi: string[]) {
    const rc = new Raycaster(); rc.setFromCamera(new Vector2((x / this.w) * 2 - 1, -(y / this.h) * 2 + 1), this.cam);
    const hits = rc.intersectObjects(validi.map((n) => this.parti[n]).filter((k) => k.visible), false);
    // le parti in trasparenza cedono il passo a quelle piene che stanno dietro
    const piena = hits.find((h) => (this.mat[h.object.name]?.u.uGhost.value ?? 0) < 0.3); return (piena ?? hits[0])?.object.name ?? null;
  }
}
void FrontSide;
