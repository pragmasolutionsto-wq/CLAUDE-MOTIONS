// Spalla 3D interattiva (three.js). Geometria reale: Z-Anatomy / BodyParts3D, CC BY-SA 4.0 (credito obbligatorio nel footer).
// L'origine è il centro della testa dell'omero. Omero e scapola si muovono insieme (circa due gradi a uno), la clavicola segue;
// i muscoli scorrono sulla testa dell'omero nel vertex shader (aW: 0 = attaccato alla scapola, 1 = attaccato all'omero).
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Group, Mesh, BufferGeometry, BufferAttribute, MeshPhysicalMaterial, MeshBasicMaterial, MeshDepthMaterial,
  DirectionalLight, HemisphereLight, Vector3, Matrix4, Quaternion, PMREMGenerator, PlaneGeometry, RingGeometry, CanvasTexture, RGBADepthPacking,
  ACESFilmicToneMapping, SRGBColorSpace, PCFShadowMap, DoubleSide,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

type Voce = { mn: number[]; mx: number[]; nv: number; ni: number; v: number; i: number; a: number; c?: number };
export type Dati = { a0: number; r: number; SC: number[]; AC: number[]; gomito: number[]; parti: Record<string, { pos: Float32Array; idx: Uint16Array; ao: Uint8Array; c?: Uint8Array }> };
let cache: Promise<Dati> | null = null;
export const caricaSpalla = (url: string) => (cache ??= fetch(url).then((r) => { if (!r.ok) throw new Error('modello'); return new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }).then((buf) => {
  const n = new DataView(buf).getUint32(0, true); const h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); const B = new Uint8Array(buf, 4 + n); const parti: Dati['parti'] = {}; let o = 0; const M = 2 ** h.bit - 1;
  // formato di scripts/comprimi3d.py: byte bassi e alti separati, differenze tra vicini
  const u16 = (m: number, f: (v: number, i: number) => void) => { for (let i = 0; i < m; i++) f(B[o + i] | (B[o + m + i] << 8), i); o += 2 * m; };
  const u8 = (m: number) => { const r = new Uint8Array(m); let v = 0; for (let i = 0; i < m; i++) r[i] = v = (v + B[o + i]) & 255; o += m; return r; };
  for (const [k, p] of Object.entries(h.parti as Record<string, Voce>)) {
    const pos = new Float32Array(p.nv * 3), idx = new Uint16Array(p.ni);
    for (let j = 0; j < 3; j++) { let v = 0; const e = (p.mx[j] - p.mn[j]) / M; u16(p.nv, (d, i) => { v += d & 1 ? -(d + 1) / 2 : d / 2; pos[i * 3 + j] = p.mn[j] + v * e; }); }
    let alto = 0; u16(p.ni, (d, i) => { const v = alto - d; idx[i] = v; if (v >= alto) alto = v + 1; });
    const ao = u8(p.nv); parti[k] = { pos, idx, ao, c: p.c === undefined ? undefined : u8(p.nv) };
  }
  return { ...h, parti } as Dati;
}));

export type Stato = {
  elev: number; piano: number; rot: number; scivola: number; az: number; el: number; dist: number; tx: number; ty: number; tz: number; ox: number; oy: number;
  gonio: number; cuffia: number; deltoide: number; borsa: number; capsula: number; gabbia: number; lesione: number; infiamma: number; rigida: number; preme: number;
};
export const BASE: Stato = {
  elev: 10, piano: 0, rot: 0, scivola: 0, az: 0, el: 0.02, dist: 15, tx: 0.6, ty: -0.8, tz: 0, ox: 0, oy: 0,
  gonio: 0, cuffia: 1, deltoide: 0, borsa: 1, capsula: 1, gabbia: 1, lesione: 0, infiamma: 0, rigida: 0, preme: 0,
};
export const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const RAD = Math.PI / 180, Z = new Vector3(0, 0, 1), Y = new Vector3(0, 1, 0);
const CUFFIA = ['sovra', 'infra', 'sottos', 'rotondo'];
const PELLE = [...CUFFIA, 'deltoide', 'bicipite', 'borsa', 'capsula'];

export class Spalla {
  s: Stato = { ...BASE }; scena = new Scene(); cam = new PerspectiveCamera(26, 1, 0.1, 80); r: WebGLRenderer;
  gC = new Group(); gS = new Group(); gO = new Group(); gonio = new Group(); braccio = new Group(); arco!: Mesh; parti: Record<string, Mesh> = {};
  private mat: Record<string, MeshPhysicalMaterial & { u: Record<string, { value: any }> }> = {}; private pelle = { uAsse: { value: new Vector3(0, 0, 1) }, uAng: { value: 0 } };
  private w = 1; private h = 1; private SC: Vector3; private AC: Vector3; private a0: number; private lastArco = -1; centro = new Vector3(); mano = new Vector3(); private t0 = performance.now();

  constructor(public canvas: HTMLCanvasElement, d: Dati, public opz: { fondo: string; verde: string; dolore: string; segno: string }) {
    const pic = matchMedia('(max-width: 767px)').matches;
    this.r = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); this.r.setPixelRatio(Math.min(devicePixelRatio, pic ? 1.75 : 2));
    this.r.toneMapping = ACESFilmicToneMapping; this.r.toneMappingExposure = 0.94; this.r.outputColorSpace = SRGBColorSpace; this.r.shadowMap.enabled = true; this.r.shadowMap.type = PCFShadowMap;
    this.scena.background = new Color(opz.fondo); const pm = new PMREMGenerator(this.r); this.scena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.scena.environmentIntensity = 0.42; pm.dispose();
    const k = new DirectionalLight(0xffffff, 2.5); k.position.set(-4, 6, 8); k.castShadow = true; k.shadow.mapSize.set(pic ? 1024 : 2048, pic ? 1024 : 2048);
    Object.assign(k.shadow.camera, { left: -6.5, right: 4.5, top: 6.5, bottom: -6.5, near: 1, far: 20 }); k.shadow.bias = -0.0009; k.shadow.normalBias = 0.02; k.shadow.radius = 4;
    const rim = new DirectionalLight(0xd4f1e4, 0.9); rim.position.set(6, 2, -6);
    this.scena.add(k, rim, new HemisphereLight(0xffffff, 0xa9bab2, 0.55), this.gC, this.gS, this.gonio); this.gS.add(this.gO);
    this.SC = new Vector3().fromArray(d.SC); this.AC = new Vector3().fromArray(d.AC); this.a0 = d.a0;

    const agg = (n: string, gr: Group, col: number, rug: number, o: { cart?: number; pelle?: boolean } = {}) => {
      const p = d.parti[n], b = new BufferGeometry(); b.setAttribute('position', new BufferAttribute(p.pos, 3)); b.setIndex(new BufferAttribute(p.idx, 1));
      b.setAttribute('aO', new BufferAttribute(Float32Array.from(p.ao, (x) => x / 255), 1)); b.setAttribute('aW', new BufferAttribute(p.c ? Float32Array.from(p.c, (x) => (x / 255) * (n === 'borsa' ? 0.3 : 1)) : new Float32Array(p.pos.length / 3), 1)); b.computeVertexNormals();
      const m = this.materiale(n, col, rug, o); const me = new Mesh(b, m); me.name = n; me.castShadow = me.receiveShadow = true; me.frustumCulled = false;
      if (o.pelle) { const dm = new MeshDepthMaterial({ depthPacking: RGBADepthPacking }); dm.onBeforeCompile = (sh) => this.inietta(sh); me.customDepthMaterial = dm; }
      this.parti[n] = me; gr.add(me);
    };
    const osso = 0xe2d3b4;
    agg('gabbia', this.scena as unknown as Group, 0xd9ceb6, 0.62); agg('clavicola', this.gC, osso, 0.52); agg('scapola', this.gS, osso, 0.52, { cart: 0xbfdde2 }); agg('omero', this.gO, osso, 0.5, { cart: 0xc6e3e8 }); agg('mano', this.gO, osso, 0.55);
    agg('cercine', this.gS, 0xa8d3d6, 0.3); agg('coracoacr', this.gS, 0xe9e4d6, 0.4);
    agg('sovra', this.gS, 0xb4483c, 0.46, { pelle: true }); agg('infra', this.gS, 0xa94437, 0.48, { pelle: true }); agg('sottos', this.gS, 0xa6463b, 0.48, { pelle: true }); agg('rotondo', this.gS, 0x9c3d33, 0.48, { pelle: true });
    agg('bicipite', this.gS, 0xb0574a, 0.46, { pelle: true }); agg('deltoide', this.gS, 0xb14d40, 0.5, { pelle: true }); agg('borsa', this.gS, 0x7fc4d8, 0.18, { pelle: true }); agg('capsula', this.gS, 0xdccfb8, 0.42, { pelle: true });
    this.costruisciGonio(); this.misura();
  }

  private inietta(sh: any) {
    Object.assign(sh.uniforms, this.pelle);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute float aW; uniform vec3 uAsse; uniform float uAng;
      vec3 gira(vec3 p, float a){ float c=cos(a), s=sin(a); return p*c + cross(uAsse,p)*s + uAsse*dot(uAsse,p)*(1.-c); }`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = gira(objectNormal, uAng*aW);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = gira(transformed, uAng*aW);');
  }
  private materiale(n: string, col: number, rug: number, o: { cart?: number; pelle?: boolean }) {
    const m = new MeshPhysicalMaterial({ color: col, roughness: rug, clearcoat: o.pelle ? 0.5 : 0.14, clearcoatRoughness: 0.38, side: n === 'capsula' || n === 'borsa' ? DoubleSide : undefined }) as any;
    m.u = { uVelo: { value: 0 }, uTinta: { value: new Color(this.opz.verde) }, uCart: { value: new Color(o.cart ?? 0xffffff) }, uRosso: { value: 0 }, uDol: { value: new Color(this.opz.dolore) }, uBuco: { value: 0 }, uGonfia: { value: 0 } };
    const fibra = CUFFIA.includes(n) || n === 'deltoide' || n === 'bicipite';
    m.onBeforeCompile = (sh: any) => {
      if (o.pelle) this.inietta(sh); else sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aW;');
      Object.assign(sh.uniforms, m.u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aO; varying float vO; varying float vW; varying vec3 vLoc; uniform float uGonfia;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=aO; vW=aW; vLoc=position; transformed += normalize(objectNormal)*uGonfia;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying float vO,vW; varying vec3 vLoc; uniform vec3 uTinta,uCart,uDol; uniform float uVelo,uRosso,uBuco;
        float h31(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        float rum(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        ${fibra ? `float fi = rum(vLoc*vec3(${n === 'deltoide' || n === 'bicipite' ? '26.,3.,26.' : '4.,30.,30.'}))*.6 + rum(vLoc*44.)*.4; diffuseColor.rgb *= .8 + .36*fi;
        float ten = ${n === 'deltoide' ? 'smoothstep(.82,1.,vW)' : n === 'bicipite' ? 'smoothstep(-.75,-.35,vLoc.y)+smoothstep(-2.5,-2.9,vLoc.y)' : 'smoothstep(.12,.72,vW)'}; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80,.71,.61)*(.86+.2*fi), clamp(ten,0.,1.)*.92);`
        : `float gr = rum(vLoc*15.)*.5 + rum(vLoc*48.)*.5; diffuseColor.rgb *= .88 + .2*gr;`}
        ${o.cart ? 'diffuseColor.rgb = mix(diffuseColor.rgb, uCart, smoothstep(.25,.7,vW)*.9);' : ''}
        ${n === 'sovra' ? 'vec3 qb = (vLoc-vec3(-.17,.14,.0))*vec3(1.,.55,1.); float bb = length(qb) + (rum(vLoc*26.)-.5)*.09; if (uBuco>.001 && bb < uBuco*.27) discard; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5,.06,.05), uBuco*smoothstep(.42,.27,bb));' : ''}
        diffuseColor.rgb = mix(diffuseColor.rgb, uDol*.8, uRosso*.82);
        diffuseColor.rgb *= mix(vec3(.36,.33,.32), vec3(1.), smoothstep(.08,.95,vO));`)
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uDol*(.62+.38*vO), uRosso*.6);
        float fr = pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),1.6);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(uTinta, vec3(1.), .25), uVelo*.7); gl_FragColor.a = mix(1., (fr*.62+.05)*clamp((1.-uVelo)*1.5,0.,1.), smoothstep(0.,.25,uVelo));`);
    };
    m.customProgramCacheKey = () => n; this.mat[n] = m; return m as MeshPhysicalMaterial;
  }

  private costruisciGonio() {
    const V = this.opz.verde, S = 1024, PX = S / 2.6; // 2,6 unità = 1024 px
    const base = document.createElement('canvas'); base.width = S; base.height = S * 2; const c = base.getContext('2d')!; const cx = S / 2, cy = S / 2;
    const lastra = (g: CanvasRenderingContext2D, dis: () => void) => { g.save(); dis(); g.fillStyle = 'rgba(214,240,228,.34)'; g.fill(); g.lineWidth = 5; g.strokeStyle = V; g.stroke(); g.restore(); };
    const asta = (g: CanvasRenderingContext2D, w: number, l: number, x: number, y: number) => { g.beginPath(); g.moveTo(x - w, y); g.lineTo(x - w, y + l - w); g.quadraticCurveTo(x - w, y + l, x, y + l); g.quadraticCurveTo(x + w, y + l, x + w, y + l - w); g.lineTo(x + w, y); g.closePath(); };
    lastra(c, () => { asta(c, 62, S * 1.42, cx, cy); }); c.clearRect(cx - 70, cy, 140, 410);
    lastra(c, () => { c.beginPath(); c.arc(cx, cy, 440, 0, Math.PI * 2); c.moveTo(cx + 168, cy); c.arc(cx, cy, 168, 0, Math.PI * 2, true); });
    c.strokeStyle = V; c.fillStyle = V; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 40px "Big Shoulders", "Big Shoulders Display", sans-serif';
    for (let g = 0; g <= 180; g += 2) { const a = (90 + g) * RAD; for (const sg of [1, -1]) { const an = sg === 1 ? a : Math.PI - a; const l = g % 10 === 0 ? 46 : g % 10 === 5 ? 30 : 20; c.lineWidth = g % 10 === 0 ? 5 : 2.4; c.beginPath(); c.moveTo(cx + Math.cos(an) * 432, cy + Math.sin(an) * 432); c.lineTo(cx + Math.cos(an) * (432 - l), cy + Math.sin(an) * (432 - l)); c.stroke(); if (g % 20 === 0 && (sg === 1 || (g && g < 180))) { c.save(); c.translate(cx + Math.cos(an) * 352, cy + Math.sin(an) * 352); c.rotate(an - Math.PI / 2 + (g > 100 ? Math.PI : 0)); c.fillText(String(g), 0, 0); c.restore(); } } }
    for (const rr of [292, 176]) { c.lineWidth = 2.4; c.beginPath(); c.arc(cx, cy, rr, 0, Math.PI * 2); c.stroke(); }
    for (let i = 0; i < 26; i++) { c.lineWidth = i % 5 ? 2 : 4; c.beginPath(); c.moveTo(cx - 56, cy + 470 + i * 36); c.lineTo(cx - 56 + (i % 5 ? 22 : 42), cy + 470 + i * 36); c.stroke(); }
    const mob = document.createElement('canvas'); mob.width = 256; mob.height = S * 2; const d = mob.getContext('2d')!; lastra(d, () => asta(d, 54, S * 1.55, 128, 200));
    d.strokeStyle = this.opz.segno; d.lineWidth = 8; d.beginPath(); d.moveTo(128, 200); d.lineTo(128, 200 + S * 1.5); d.stroke();
    d.fillStyle = V; d.beginPath(); d.arc(128, 200, 40, 0, 7); d.fill(); d.fillStyle = '#fff'; d.beginPath(); d.arc(128, 200, 13, 0, 7); d.fill();
    const piano = (cv: HTMLCanvasElement, w: number, h: number, oy: number, z: number) => { const t = new CanvasTexture(cv); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; const g = new PlaneGeometry(w, h); g.translate(0, oy, z); const me = new Mesh(g, new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false })); return me; };
    const mb = piano(base, S / PX, (S * 2) / PX, -(S * 2) / PX / 2 + cy / PX, 0); const mm = piano(mob, 256 / PX, (S * 2) / PX, -(S * 2) / PX / 2 + 200 / PX, 0.02);
    this.arco = new Mesh(new RingGeometry(0.46, 0.72, 64, 1, 0, 0.1), new MeshBasicMaterial({ color: new Color(this.opz.segno), transparent: true, opacity: 0.9, depthWrite: false, side: DoubleSide, toneMapped: false }));
    mb.renderOrder = 5; this.arco.renderOrder = 6; mm.renderOrder = 7; this.arco.position.z = 0.01; this.braccio.add(mm); this.gonio.add(mb, this.arco, this.braccio);
  }

  misura() { const c = this.canvas.parentElement!, w = c.clientWidth, h = c.clientHeight; if (!w || !h) return; this.w = w; this.h = h; this.r.setSize(w, h, false); this.cam.aspect = w / h; }

  private posa() {
    const s = this.s, th = Math.max(0, s.elev), up = Math.max(0, th - this.a0); const lib = 1 - s.rigida * 0.0;
    const ts = up * (0.12 + 0.24 * ss(10, 90, up)) * lib, tc = ts * 0.45; const pf = 1 - s.piano / 90 * 0.45;
    // clavicola attorno allo sterno, scapola agganciata alla clavicola
    const qc = new Quaternion().setFromAxisAngle(Z, -tc * RAD * pf); this.gC.matrixAutoUpdate = false; this.gC.matrix.makeTranslation(this.SC.x, this.SC.y, this.SC.z).multiply(new Matrix4().makeRotationFromQuaternion(qc)).multiply(new Matrix4().makeTranslation(-this.SC.x, -this.SC.y, -this.SC.z)); this.gC.matrixWorldNeedsUpdate = true;
    const ac = this.AC.clone().applyMatrix4(this.gC.matrix); const qs = new Quaternion().setFromAxisAngle(Z, -ts * RAD * pf).multiply(new Quaternion().setFromAxisAngle(Y, (s.piano / 90) * 14 * RAD));
    this.gS.matrixAutoUpdate = false; this.gS.matrix.makeTranslation(ac.x, ac.y, ac.z).multiply(new Matrix4().makeRotationFromQuaternion(qs)).multiply(new Matrix4().makeTranslation(-this.AC.x, -this.AC.y, -this.AC.z)); this.gS.matrixWorldNeedsUpdate = true;
    // omero: asse del piano di elevazione, più la rotazione esterna che libera il trochite
    const pa = s.piano * RAD, asse = new Vector3(-Math.sin(pa), 0, Math.cos(pa)); const re = ss(35, 140, th) * 48 * pf + s.rot;
    const qh = new Quaternion().setFromAxisAngle(asse, -up * RAD).multiply(new Quaternion().setFromAxisAngle(Y, -re * RAD)); if (s.piano > 1) { const q0 = new Quaternion().setFromAxisAngle(Z, this.a0 * RAD * (s.piano / 90)); qh.multiply(q0); }
    const rel = qs.clone().invert().multiply(qh); if (rel.w < 0) rel.set(-rel.x, -rel.y, -rel.z, -rel.w);
    const an = 2 * Math.acos(Math.min(1, rel.w)), sn = Math.sqrt(Math.max(1e-9, 1 - rel.w * rel.w)); this.pelle.uAsse.value.set(rel.x / sn, rel.y / sn, rel.z / sn).normalize(); this.pelle.uAng.value = an;
    this.gO.quaternion.copy(rel); this.gO.position.set(0.02 * s.scivola, -0.06 * s.scivola, 0.17 * s.scivola);
    this.centro.set(0, 0, 0).applyMatrix4(this.gS.matrix);
    // direzione vera dell'omero, letta dal modello
    const g = new Vector3(-0.52, -2.82, -0.07).applyQuaternion(qh); this.mano.copy(g).multiplyScalar(2).add(this.centro);
    this.gonio.position.copy(this.centro).add(new Vector3(0, 0, 1.15)); this.gonio.rotation.y = s.piano > 45 ? Math.PI / 2 : 0; if (s.piano > 45) this.gonio.position.set(this.centro.x - 1.0, this.centro.y, this.centro.z);
    this.braccio.rotation.z = -th * RAD; if (Math.abs(th - this.lastArco) > 0.2) { this.lastArco = th; this.arco.geometry.dispose(); this.arco.geometry = new RingGeometry(0.46, 0.72, 72, 1, -Math.PI / 2 - th * RAD, Math.max(0.001, th * RAD)); }
  }

  disegna() {
    const s = this.s, t = (performance.now() - this.t0) / 1000; this.posa();
    const vis: Record<string, number> = { gabbia: s.gabbia, deltoide: s.deltoide, borsa: s.borsa, capsula: s.capsula, bicipite: s.cuffia }; CUFFIA.forEach((n) => (vis[n] = s.cuffia));
    const pulsa = 0.84 + 0.16 * Math.sin(t * 4);
    for (const [n, m] of Object.entries(this.mat)) {
      const v = vis[n] ?? 1, velo = 1 - v, u = m.u; u.uVelo.value = velo; const tr = velo > 0.02; if (m.transparent !== tr) { m.transparent = tr; m.depthWrite = !tr; m.needsUpdate = true; }
      const me = this.parti[n]; me.visible = v > 0.015; me.castShadow = v > 0.5; me.renderOrder = tr ? 2 : 0;
      if (n === 'borsa') u.uRosso.value = s.infiamma * pulsa; if (n === 'sovra') { u.uBuco.value = s.lesione; u.uRosso.value = s.preme * 0.75 * pulsa; } if (n === 'capsula') { u.uRosso.value = s.rigida * (0.7 + 0.3 * pulsa); u.uGonfia.value = s.rigida * 0.022; }
    }
    (this.gonio.children[0] as Mesh<any, MeshBasicMaterial>).material.opacity = s.gonio; ((this.braccio.children[0] as Mesh).material as MeshBasicMaterial).opacity = s.gonio; (this.arco.material as MeshBasicMaterial).opacity = s.gonio * 0.9; this.gonio.visible = s.gonio > 0.01;
    const c = this.cam, ce = Math.cos(s.el); c.position.set(s.tx + s.dist * Math.sin(s.az) * ce, s.ty + s.dist * Math.sin(s.el), s.tz + s.dist * Math.cos(s.az) * ce); c.lookAt(s.tx, s.ty, s.tz);
    if (Math.abs(s.ox) + Math.abs(s.oy) > 0.001) c.setViewOffset(this.w, this.h, -s.ox * this.w, s.oy * this.h, this.w, this.h); else c.clearViewOffset(); c.updateProjectionMatrix();
    this.r.render(this.scena, c);
  }
  // posizione a schermo di un punto (centro della spalla, mano)
  schermo(v: Vector3) { const p = v.clone().project(this.cam); return { x: (p.x * 0.5 + 0.5) * this.w, y: (-p.y * 0.5 + 0.5) * this.h }; }
}
