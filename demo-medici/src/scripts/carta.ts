// Striscia di carta da elettrocardiogramma in 3D (three.js): carta millimetrata vera (25 mm/s, 10 mm/mV) che si piega senza stirarsi, tracciato calcolato, penna rossa.
// Tutto generato dal codice, nessun credito. Riusabile per altri cardiologi: cambiare `battiti` (il tracciato) e `STAZ` (dove la carta è piana).
// Unità: 1 = 20 mm di carta. s = distanza lungo la striscia; 1,25 unità = 1 secondo; 0,5 unità = 1 mV.
import { WebGLRenderer, Scene, PerspectiveCamera, BufferGeometry, BufferAttribute, Mesh, MeshLambertMaterial, MeshDepthMaterial, DirectionalLight, HemisphereLight, DataTexture, RedFormat, FloatType, DoubleSide, PCFShadowMap, Vector3, Vector4, SRGBColorSpace, RGBADepthPacking } from 'three';
export const LUNGA = 67, SEC = 1.25, MV = 0.5, HZ = 250, STAZ = [8.6, 20.5, 32.2, 44.4, 56.6];
const g = (t: number, m: number, s: number) => Math.exp(-((t - m) ** 2) / (2 * s * s)); const sm = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export type Battito = { t: number; tipo: 'n' | 'x' | 'f' | 's'; rr: number };
/** un battito visto a `d` secondi dall'inizio del QRS (n = normale, x = extrasistole, f = fibrillazione, s = sotto sforzo con ST basso) */
export const onda = (d: number, tipo: Battito['tipo'], rr: number, st = 1) => {
  const k = Math.sqrt(Math.min(1.05, rr / 0.9)); let v = 0; if (tipo === 'x') return 1.15 * g(d, 0.055, 0.036) - 0.5 * g(d, 0.225, 0.075);
  v += -0.1 * g(d, -0.022, 0.009) + 1.05 * g(d, 0, 0.0115) - 0.26 * g(d, 0.025, 0.012); const T = 0.27 * k; v += (tipo === 's' ? 0.13 : 0.27) * (d < T ? g(d, T, 0.056 * k) : g(d, T, 0.037 * k)); if (tipo !== 'f') v += 0.13 * g(d, -0.158 * k, 0.026 * k); if (tipo === 's') v -= st * 0.24 * sm(0.03, 0.05, d) * sm(T + 0.03, T - 0.07, d); return v;
};
/** ondine irregolari al posto della P */
export const tremolio = (t: number) => 0.05 * Math.sin(t * 38 + Math.sin(t * 3.1) * 2) + 0.035 * Math.sin(t * 53 + 1.3) + 0.025 * Math.sin(t * 27.3 + Math.sin(t * 5.3));
const lista = () => { const b: Battito[] = []; let t = 0.42; const C = STAZ[2] / SEC, cas = [0.62, 1.04, 0.74, 0.55, 0.92, 0.68, 1.18, 0.58, 0.83, 0.64, 0.98, 0.71, 0.6, 1.1]; let fi = 0, extra = false; while (t < LUNGA / SEC + 1) { const s = t * SEC; if (s > 50.6) { b.push({ t, tipo: 's', rr: 0.43 }); t += 0.43; } else if (s > 38.4) { const rr = cas[fi++ % cas.length]; b.push({ t, tipo: 'f', rr }); t += rr; } else { b.push({ t, tipo: 'n', rr: 0.96 }); if (!extra && t + 0.58 > C - 0.35) { extra = true; b.push({ t: t + 0.58, tipo: 'x', rr: 1.34 }); t += 1.92; } else t += 0.96; } } return b; };
export const battiti = lista();
const segnale = () => { const n = 2048 * 8, a = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / HZ; let v = 0; for (const b of battiti) { const d = t - b.t; if (d > -0.35 && d < 0.75) v += onda(d, b.tipo, b.rr); } const f = sm(38.6 / SEC, 39.4 / SEC, t) * sm(50.6 / SEC, 50 / SEC, t); a[i] = v + f * tremolio(t); } return a; };
export type StatoC = { /** 0 = forma d'apertura, 1 = in viaggio */ via: number; onda: number; penna: number; s: number; az: number; el: number; dist: number; ox: number; oy: number; y: number; seg: number[]; quad: number };
const TAGLI = 1100, RIGHE = 4;
export class Carta {
  r: WebGLRenderer; scena = new Scene(); cam = new PerspectiveCamera(30, 1, 0.1, 120); q = Math.min(devicePixelRatio, 1.75); w = 0; h = 0; dati = segnale();
  private pos = new Float32Array((TAGLI + 1) * (RIGHE + 1) * 3); private nor = new Float32Array((TAGLI + 1) * (RIGHE + 1) * 3); private geo = new BufferGeometry(); private px = new Float32Array(TAGLI + 1); private pz = new Float32Array(TAGLI + 1); private th = new Float32Array(TAGLI + 1); private luce = new DirectionalLight(0xffffff, 2.1); private ult = '';
  u = { D: { value: null as DataTexture | null }, penna: { value: 0 }, cerchi: { value: [0, 1, 2, 3].map(() => new Vector4()) }, kc: { value: [0, 0, 0, 0] }, quad: { value: new Vector4(0, 0, 0, 0) }, kq: { value: 0 } };
  constructor(public c: HTMLCanvasElement) {
    this.r = new WebGLRenderer({ canvas: c, antialias: true, alpha: true, powerPreference: 'high-performance' }); this.r.outputColorSpace = SRGBColorSpace; this.r.shadowMap.enabled = true; this.r.shadowMap.type = PCFShadowMap; const T = new DataTexture(this.dati, 2048, 8, RedFormat, FloatType); T.needsUpdate = true; this.u.D.value = T;
    const uv = new Float32Array((TAGLI + 1) * (RIGHE + 1) * 2), idx: number[] = []; for (let i = 0; i <= TAGLI; i++) for (let j = 0; j <= RIGHE; j++) { const k = i * (RIGHE + 1) + j; uv[k * 2] = (i / TAGLI) * LUNGA; uv[k * 2 + 1] = (j / RIGHE) * 2 - 1; if (i < TAGLI && j < RIGHE) { const a = k, b = k + 1, d = k + RIGHE + 1; idx.push(a, d, b, b, d, d + 1); } }
    this.geo.setAttribute('position', new BufferAttribute(this.pos, 3)); this.geo.setAttribute('normal', new BufferAttribute(this.nor, 3)); this.geo.setAttribute('uv', new BufferAttribute(uv, 2)); this.geo.setIndex(idx);
    const m = new MeshLambertMaterial({ color: 0xffffff, side: DoubleSide }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, this.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vC;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=uv;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vC; uniform sampler2D D; uniform float penna,kc[4],kq; uniform vec4 cerchi[4],quad;
float val(int i){ return texelFetch(D,ivec2(i&2047,i>>11),0).r*${MV.toFixed(2)}; }
float riga(float x,float p,float l){ float f=fwidth(x)/p, d=abs(fract(x/p-.5)-.5)*p; float w=max(l,fwidth(x)*.55); return (1.-smoothstep(w*.5,w*.5+fwidth(x),d))*min(1.,l/w*1.15)*smoothstep(.62,.22,f); }
float seg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,r=b-a; return length(q-r*clamp(dot(q,r)/dot(r,r),0.,1.)); }
float rum(vec2 x){ vec2 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); vec4 h=fract(sin(vec4(dot(i,vec2(12.9,78.2)),dot(i+vec2(1,0),vec2(12.9,78.2)),dot(i+vec2(0,1),vec2(12.9,78.2)),dot(i+vec2(1,1),vec2(12.9,78.2))))*43758.5); return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }`)
      .replace('#include <color_fragment>', `{ vec2 u=vC; vec3 c=vec3(.985,.985,.99); bool ret=!gl_FrontFacing; float gf=max(riga(u.x,.05,.0036),riga(u.y,.05,.0036)), gg=max(riga(u.x,.25,.009),riga(u.y,.25,.009)); vec3 ro=vec3(.93,.35,.36); float bo=smoothstep(.985,.965,abs(u.y));
        c=mix(c,ro,(gf*.42+gg*.62)*bo*(ret?.16:1.)); float pg=abs(fract(u.x/11.3+.4)-.5)*11.3; c*=1.-.10*smoothstep(.02,.0,pg);
        if(!ret){ if(kq>.001){ vec2 a=smoothstep(quad.xy-.004,quad.xy+.004,u)*smoothstep(quad.zw+.004,quad.zw-.004,u); c=mix(c,vec3(.0,.42,.76),a.x*a.y*kq*.55); }
          float t=u.x/${SEC.toFixed(2)}*${HZ.toFixed(1)}; int i0=int(floor(t)); float px=max(fwidth(u.x),fwidth(u.y)), d=9.; int R=px>.02?7:5; for(int k=-R;k<R;k++){ int i=i0+k; if(i<0) continue; d=min(d,seg(vec2(u.x,u.y+.10),vec2(float(i)/${HZ.toFixed(1)}*${SEC.toFixed(2)},val(i)),vec2(float(i+1)/${HZ.toFixed(1)}*${SEC.toFixed(2)},val(i+1)))); }
          float w=max(.0125,px*.75); float ink=smoothstep(w+px*.9,w-px*.2,d)*step(u.x,penna)*(.86+.14*rum(u*90.)); c=mix(c,vec3(.045,.055,.10),ink*min(1.,.016/w+.25));
          for(int k=0;k<4;k++){ if(kc[k]<=.001) continue; vec2 e=(u-cerchi[k].xy)/cerchi[k].zw; float a=atan(e.y,e.x), l=length(e), w1=.045+.03*rum(vec2(a*2.,float(k)*7.)); float giro=mod(a+2.2,6.2832)/6.2832; float r=1.+.05*sin(a*2.+float(k))+.05*giro; float dd=abs(l-r)*min(cerchi[k].z,cerchi[k].w); float pe=smoothstep(.016+px,.016-px*.3,dd)*step(giro,kc[k]); c=mix(c,vec3(.86,.05,.10),pe*(.72+.28*rum(u*60.))); }
          float dp=length(vec2(u.x-penna,u.y+.10-val(int(penna/${SEC.toFixed(2)}*${HZ.toFixed(1)})))); c=mix(c,vec3(.89,.06,.11),smoothstep(.05,.04,dp)*step(penna,${(LUNGA - 0.5).toFixed(1)})); }
        diffuseColor.rgb=c; }`); };
    const o = new Mesh(this.geo, m); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.customDepthMaterial = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide }); const L = this.luce; L.castShadow = true; L.shadow.mapSize.set(2048, 2048); L.shadow.bias = -0.002; L.shadow.normalBias = 0.03; L.shadow.radius = 5; const k = L.shadow.camera; k.left = -9; k.right = 9; k.top = 7; k.bottom = -7; k.near = 1; k.far = 40; this.scena.add(o, L, L.target, new HemisphereLight(0xffffff, 0xdfe8f2, 1.55)); this.misura();
  }
  misura() { const { clientWidth: w, clientHeight: h } = this.c; if (!w || !h) return false; if (w !== this.w || h !== this.h) { this.w = w; this.h = h; this.r.setPixelRatio(Math.min(this.q, Math.sqrt(3.2e6 / (w * h)))); this.r.setSize(w, h, false); } return true; }
  /** piega la striscia: la curva è data dalla direzione, quindi la carta non si allunga mai */
  piega(via: number, t: number) {
    const ds = LUNGA / TAGLI, { px, pz, th } = this; const A = [1.75, -1.9, 1.95, -1.8, 1.7]; let x = 0, z = 0; for (let i = 0; i <= TAGLI; i++) {
      const s = i * ds; let a = 0; for (let k = 0; k < 5; k++) { const c = k < 4 ? (STAZ[k] + STAZ[k + 1]) / 2 : 63.5, l = k < 4 ? (STAZ[k + 1] - STAZ[k]) / 2 - 2.7 : 3.4; const v = (s - c) / l; if (Math.abs(v) < 1) a += A[k] * Math.sin(Math.PI * v) * (0.5 + 0.5 * Math.cos(Math.PI * v)) * 1.5; }
      const capo = Math.max(0, 3.6 - s); const b = -0.4 * capo * capo; const h = 0.34 * Math.sin(s * 0.62 - 0.6 + t * 0.35) * sm(1, 6, s) + 0.1 * Math.sin(s * 1.3 - t * 0.6);
      th[i] = b + (1 - via) * h + via * (a + 0.02 * Math.sin(s * 0.9 - t * 0.8)); }
    for (let i = 0; i <= TAGLI; i++) { px[i] = x; pz[i] = z; x += Math.cos(th[i]) * ds; z += Math.sin(th[i]) * ds; }
    for (let i = 0, k = 0; i <= TAGLI; i++) for (let j = 0; j <= RIGHE; j++, k += 3) { this.pos[k] = px[i]; this.pos[k + 1] = (j / RIGHE) * 2 - 1; this.pos[k + 2] = pz[i]; this.nor[k] = -Math.sin(th[i]); this.nor[k + 1] = 0; this.nor[k + 2] = Math.cos(th[i]); }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
  }
  punto(s: number, y = 0) { const f = Math.min(TAGLI - 1.001, Math.max(0, (s / LUNGA) * TAGLI)), i = Math.floor(f), k = f - i; return new Vector3(this.px[i] + (this.px[i + 1] - this.px[i]) * k, y, this.pz[i] + (this.pz[i + 1] - this.pz[i]) * k); }
  /** punto sullo schermo, in px, di una posizione sulla carta */
  schermo(s: number, y: number) { const p = this.punto(s, y).project(this.cam); return { x: ((p.x + 1) / 2) * this.w, y: ((1 - p.y) / 2) * this.h }; }
  valore(s: number) { return this.dati[Math.max(0, Math.round((s / SEC) * HZ))] * MV - 0.1; }
  disegna(o: StatoC, t: number) {
    if (!this.misura()) return; const chiave = o.via.toFixed(4) + (t * 30 | 0); if (chiave !== this.ult) { this.piega(o.via, t); this.ult = chiave; } const p = this.punto(o.s), c = this.cam; c.aspect = this.w / this.h; p.y = o.y; c.position.set(p.x + Math.sin(o.az) * Math.cos(o.el) * o.dist, p.y + Math.sin(o.el) * o.dist, p.z + Math.cos(o.az) * Math.cos(o.el) * o.dist); c.lookAt(p); c.setViewOffset(this.w, this.h, -o.ox * this.w, o.oy * this.h, this.w, this.h); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    this.luce.target.position.copy(p); this.luce.position.set(p.x - 6, p.y + 10, p.z + 13); this.u.penna.value = o.penna; this.u.kq.value = o.quad; o.seg.forEach((v, i) => (this.u.kc.value[i] = v)); this.r.render(this.scena, c);
  }
}
