// Colonna vertebrale intera che si muove davvero: lastra a raggi X, osso e pelle dallo stesso modello (WebGL2, nessuna libreria).
// Ogni vertebra ha la sua matrice (27 livelli: 0 gambe, 1 bacino, 2 L5 ... 6 L1, 7 T12 ... 18 T1, 19 C7 ... 25 C1, 26 testa); coste, muscoli e pelle la seguono.
// Un solo contesto disegna in più canvas 2D. Modello colonna.bin: Z-Anatomy e BodyParts3D, CC BY-SA 4.0: credito obbligatorio nel footer. Unità: decimetri, fronte verso +z, destra del corpo x negativa.
import type { Dati } from './modello3d';
export { carica } from './modello3d';
export const LIVELLI = ['', 'bacino', 'L5', 'L4', 'L3', 'L2', 'L1', 'T12', 'T11', 'T10', 'T9', 'T8', 'T7', 'T6', 'T5', 'T4', 'T3', 'T2', 'T1', 'C7', 'C6', 'C5', 'C4', 'C3', 'C2', 'C1', 'testa'];
/**
 * `cobb` gradi della curva dorsale; `cifo`/`lord` gradi in più o in meno; `testa` gradi di collo in avanti; `piega` flessione della schiena, `anca` flessione alle anche;
 * `braL`/`braR` braccio alzato in avanti (gradi); `densita` 1 = osso pieno; `rotte` = livello -> quanto è schiacciata davanti (0-0,7);
 * `opaco` 0 lastra, 1 osso o pelle; `pelle` 1 = il corpo da fuori; `sel` due livelli in arancio; `lente` [x, y, raggio] in quota di larghezza: dentro si vede l'altra faccia; `topo` curve di livello sulla schiena.
 */
export type StatoC = { cx: number; cy: number; cz: number; alt: number; az: number; el: number; ox: number; oy: number; lo: number; hi: number; carne: number; cobb: number; cifo: number; lord: number; testa: number; piega: number; anca: number; braL: number; braR: number; densita: number; rotte: Record<number, number>; opaco: number; pelle: number; lente: [number, number, number]; topo: number; griglia: number; sel: [number, number]; regioni: number; braccia: number; fuori: number };
export const POSAC: StatoC = { cx: 0, cy: 12, cz: 0.4, alt: 10.6, az: Math.PI, el: 0, ox: 0, oy: 0, lo: 0.35, hi: 2.4, carne: 1, cobb: 0, cifo: 0, lord: 0, testa: 0, piega: 0, anca: 0, braL: 0, braR: 0, densita: 1, rotte: {}, opaco: 0, pelle: 0, lente: [0, 0, 0], topo: 0, griglia: 0, sel: [-9, -9], regioni: 0, braccia: 1, fuori: 0 };
export type VistaC = { c: HTMLCanvasElement; x: CanvasRenderingContext2D; s: StatoC; w: number; h: number; fondo: [number, number, number]; m?: M4[]; k?: string; giu?: number; max: number };
const DIST = 26, N = 27, RAD = Math.PI / 180, ANCA = [0, 8.61, 0.486], SPALLA = [1.675, 13.82, 0.27];
export type M4 = Float32Array; const id = (): M4 => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const mul = (a: M4, b: M4): M4 => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[i * 4 + j] += a[k * 4 + j] * b[i * 4 + k]; return o; };
const tr = (x: number, y: number, z: number) => { const m = id(); m[12] = x; m[13] = y; m[14] = z; return m; };
const ry = (a: number) => { const m = id(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; }; const rx = (a: number) => { const m = id(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; }; const rz = (a: number) => { const m = id(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; };
const attorno = (p: number[], r: M4) => mul(tr(p[0], p[1], p[2]), mul(r, tr(-p[0], -p[1], -p[2])));
export const punto = (m: M4, p: number[]) => [0, 1, 2].map((i) => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]);
const sm = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const VS = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 ac;
uniform mat4 uB[${N}], uV, uA; uniform vec4 uP; uniform vec4 uR; out vec3 vV, vN, vO; out vec2 vAC; out float vR;
void main() { vec3 q = p; float l = ac.y * 28.33333; vR = 0.;
  // vertebra schiacciata davanti: uR = livello, quanto, centro y, centro z
  if (uR.y > 0. && abs(l - uR.x) < .1) { float w = smoothstep(-.2, .2, q.z - uR.w), h = clamp((q.y - uR.z + .15) / .3, 0., 1.4); float c = step(uR.w - .24, q.z); q.y -= uR.y * .3 * w * h * c; q.z += uR.y * .05 * w * (1. - abs(2. * h - 1.)) * c; vR = uR.y * w * c; }
  q = (uA * vec4(q, 1.)).xyz; vec3 nn = mat3(uA) * n; float f = fract(l + 1e-3); int i = int(l + 1e-3); mat4 M = f < .03 ? uB[i] : uB[i] * (1. - f) + uB[min(i + 1, ${N - 1})] * f;
  vO = p; vec4 w = uV * M * vec4(q, 1.); vN = mat3(uV) * mat3(M) * nn; vV = w.xyz; vAC = vec2(ac.x, l); gl_Position = vec4(w.x * uP.x + uP.z * -w.z, w.y * uP.y + uP.w * -w.z, (-w.z - ${DIST}.) * -w.z / 14., -w.z); }`;
const RUM = `float ha(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float no(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(ha(i),ha(i+vec3(1,0,0)),f.x),mix(ha(i+vec3(0,1,0)),ha(i+vec3(1,1,0)),f.x),f.y),mix(mix(ha(i+vec3(0,0,1)),ha(i+vec3(1,0,1)),f.x),mix(ha(i+vec3(0,1,1)),ha(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const FX = `#version 300 es
precision highp float; in vec3 vV, vN, vO; in vec2 vAC; in float vR; uniform int uMat; uniform float uA1, uDen; uniform vec2 uSel; out vec4 o; ${RUM}
void main() { float d = (length(vV) - ${DIST}.) * (gl_FrontFacing ? -1. : 1.);
  if (uMat == 1) { o = vec4(0., d * uA1, 0., 0.); return; } if (uMat == 2) { o = vec4(0., -d * uA1 * .82, 0., 0.); return; }
  vec3 n = normalize(vN); float nv = max(abs(dot(n, normalize(vV))), .04), t = .012; float tr = no(vO * vec3(40., 17., 40.)) * .6 + no(vO * vec3(80., 40., 80.) + 7.) * .4;
  float gu = min(t / nv, sqrt(.3 * t)) * (.55 + .9 * tr); float a = d * .8 * uDen * (1. + vR * 1.2) + gu * 7. * mix(.72, 1., uDen); a *= uA1; o = vec4(a, 0., 0., min(abs(vAC.y - uSel.x), abs(vAC.y - uSel.y)) < .1 ? a : 0.); }`;
const FO = `#version 300 es
precision highp float; in vec3 vV, vN, vO; in vec2 vAC; in float vR; uniform int uMat; uniform float uReg, uTopo; uniform vec2 uSel; uniform vec3 uCol; out vec4 o; ${RUM}
void main() { vec3 n = normalize(vN), v = normalize(-vV); if (dot(n, v) < 0.) n = -n; vec3 L = normalize(vec3(-.55, .75, .7)), L2 = normalize(vec3(.85, .1, .25)); float ao = min(1., mix(.34, 1., pow(vAC.x * 4.05, 1.1))), df = max(dot(n, L), 0.), d2 = max(dot(n, L2), 0.), em = .5 + .5 * n.y; vec3 h = normalize(L + v), c = uCol;
  if (uMat == 0) { float t = no(vO * 9.) * .6 + no(vO * 26.) * .4; c *= .93 + .1 * t; c = mix(c, c * vec3(1.01, .95, .87), smoothstep(.45, .8, t) * .5);
    if (uReg > 0.) { float l = vAC.y; vec3 r = l > 18.6 && l < 25.9 ? vec3(.42, .78, .96) : l > 6.6 && l < 18.6 ? vec3(.95, .93, .86) : l > 1.6 && l < 6.6 ? vec3(.33, .55, .82) : c; c = mix(c, r * (.93 + .1 * t), uReg); }
    if (l_sel(0.) > 0.) c = mix(c, vec3(1., .72, .3), .8); }
  float ruv = uMat == 5 ? 0. : 1.; vec3 a = mix(vec3(.34, .36, .4), vec3(.55, .6, .64), em); c = c * (vec3(1.03, .99, .94) * df * .98 + vec3(.5, .68, .82) * d2 * .36 + a * .62) * ao; c += pow(max(dot(n, h), 0.), 24.) * .09; c += pow(1. - max(dot(n, v), 0.), 3.) * .12;
  if (uMat == 5 && uTopo > 0.) { float z = -vV.z * 5.2, f = abs(fract(z) - .5) / fwidth(z); float li = 1. - smoothstep(.7, 1.7, f); float z2 = z / 4., f2 = abs(fract(z2) - .5) / fwidth(z2); li = max(li * .6, 1. - smoothstep(1., 2.2, f2)); c = mix(c, vec3(.05, .24, .4), li * uTopo * .8 * smoothstep(.12, .4, dot(n, v))); }
  o = vec4(pow(clamp(c, 0., 1.), vec3(.95)), 1.); }`.replace('void main() {', 'float l_sel(float x) { return step(min(abs(vAC.y - uSel.x), abs(vAC.y - uSel.y)), .1); }\nvoid main() {');
const VQ = `#version 300 es
out vec2 u; void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); u = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const FQ = `#version 300 es
precision highp float; in vec2 u; uniform sampler2D tX, tO; uniform vec4 uF; uniform vec3 uFon, uLe; uniform vec2 uR, uS; uniform vec4 uG; out vec4 o; ${RUM}
void main() { vec4 a = texture(tX, u * uS); float A = max(a.r, 0.), G = max(a.g, 0.) * .42; float g = no(vec3(u * uR / 95., 3.)) - .5;
  float T = A * .86 + G * (1. + .08 * g), v = (T - uF.x) / (uF.y - uF.x); v = v < 0. ? .035 * exp(v * 3.) : v + .035; v = 1. - exp(-1.75 * v); v = pow(clamp(v * 1.08, 0., 1.), 1.12);
  float gr = ha(vec3(floor(u * uR * .75), 1.7)) - .5; v += gr * .03 * (1. - v * .5); vec3 film = mix(vec3(.014, .05, .085), vec3(.42, .72, .9), smoothstep(0., .62, v)); film = mix(film, vec3(.965, .99, 1.), smoothstep(.45, 1., v));
  if (a.a > .001) film = mix(film, vec3(1., .66, .2) * (.35 + .75 * v), min(.75, a.a * 5.));
  if (uG.x > 0.) { vec2 m = (u - .5) * uG.zw + vec2(0., uG.y), q = abs(fract(m * 2.) - .5) / (fwidth(m * 2.) + 1e-5); float li = 1. - smoothstep(.4, 1.3, min(q.x, q.y)); film += li * uG.x * vec3(.42, .66, .8) * .5; }
  vec4 b = texture(tO, u * uS); vec3 os = mix(uFon, b.rgb, b.a); float k = uF.z; if (uLe.z > 0.) { float d = length((u - vec2(uLe.x, 1. - uLe.y)) * vec2(1., uR.y / uR.x)); float e = smoothstep(uLe.z + 1. / uR.x, uLe.z - 1. / uR.x, d); k = mix(k, 1. - k, e); }
  o = vec4(mix(film, os, k), 1.); if (uLe.z > 0.) { float d = length((u - vec2(uLe.x, 1. - uLe.y)) * vec2(1., uR.y / uR.x)) - uLe.z; o.rgb = mix(o.rgb, vec3(1.), smoothstep(3.6, 2.2, abs(d * uR.x))); } o.rgb = mix(o.rgb, uFon, uF.w); }`;
type Pezzo = { v: WebGLVertexArrayObject; n: number }; type Dis = { p: string; mat: number; a?: number; m?: M4; col?: number[]; solo?: 'x' | 'o' };
const OSSO = [0.92, 0.89, 0.82], DISCO = [0.55, 0.76, 0.86], CART = [0.76, 0.83, 0.86], PELLE = [0.79, 0.84, 0.88];

export class Colonna {
  c = document.createElement('canvas'); gl: WebGL2RenderingContext; q = 1; d: Dati; private pz: Record<string, Pezzo> = {}; private px: WebGLProgram; private po: WebGLProgram; private pq: WebGLProgram; private u = new Map<WebGLProgram, Record<string, WebGLUniformLocation>>(); private W = 0; private H = 0; private fb: any = null; private vuoto: WebGLVertexArrayObject; private f32: boolean; private no: string[];
  constructor(d: Dati) {
    this.d = d; const gl = this.c.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); if (!gl) throw new Error('webgl'); this.gl = gl; if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('float'); this.f32 = !!gl.getExtension('EXT_float_blend');
    this.px = this.prog(VS, FX); this.po = this.prog(VS, FO); this.pq = this.prog(VQ, FQ); this.vuoto = gl.createVertexArray()!; this.metti(d); this.no = Object.keys(d.parti);
  }
  private prog(v: string, f: string) { const gl = this.gl, p = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const h = gl.createShader(t)!; gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h) || 'shader'); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link'); const u: any = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i)!; u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); } this.u.set(p, u); return p; }
  private metti(d: Dati) { const gl = this.gl; for (const [k, p] of Object.entries(d.parti)) {
    const nv = p.pos.length / 3, NN = new Float32Array(nv * 3), P = p.pos, I = p.idx; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const o of [a, b, c]) { NN[o] += x; NN[o + 1] += y; NN[o + 2] += z; } }
    const B = new Float32Array(nv * 8); for (let i = 0; i < nv; i++) { const l = Math.hypot(NN[i * 3], NN[i * 3 + 1], NN[i * 3 + 2]) || 1; B.set([P[i * 3], P[i * 3 + 1], P[i * 3 + 2], NN[i * 3] / l, NN[i * 3 + 1] / l, NN[i * 3 + 2] / l, p.ao[i] / 255, (p.c ? p.c[i] : 0) / 255], i * 8); }
    const v = gl.createVertexArray()!; gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, B, gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 32, o); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); this.pz[k] = { v, n: I.length }; } gl.bindVertexArray(null); }
  vista(c: HTMLCanvasElement, s: Partial<StatoC>, fondo = '#EEF2F5'): VistaC { const f = parseInt(fondo.slice(1), 16); const v: VistaC = { c, x: c.getContext('2d')!, s: { ...POSAC, ...s }, w: 0, h: 0, max: 1.5e6, fondo: [(f >> 16) / 255, ((f >> 8) & 255) / 255, (f & 255) / 255] }; this.misura(v); return v; }
  misura(v: VistaC) { let r = Math.min(devicePixelRatio || 1, 2); const px = v.c.clientWidth * v.c.clientHeight * r * r, tetto = v.max * this.q; if (px > tetto) r *= Math.sqrt(tetto / px); const w = Math.round(v.c.clientWidth * r), h = Math.round(v.c.clientHeight * r); if (w && h && (w !== v.w || h !== v.h)) { v.w = v.c.width = w; v.h = v.c.height = h; v.k = ''; return true; } return false; }
  private tela(w: number, h: number) { const gl = this.gl; if (this.W >= w && this.H >= h) return; w = this.W = Math.max(this.W, w); h = this.H = Math.max(this.H, h); this.c.width = w; this.c.height = h; if (this.fb) { for (const t of this.fb.t) gl.deleteTexture(t); for (const r of this.fb.r) gl.deleteRenderbuffer(r); for (const f of this.fb.f) gl.deleteFramebuffer(f); }
    const T: WebGLTexture[] = [], R: WebGLRenderbuffer[] = [], F: WebGLFramebuffer[] = []; const crea = (fmt: number, prof: boolean) => { const max = Math.min(4, (gl.getInternalformatParameter(gl.RENDERBUFFER, fmt, gl.SAMPLES) as Int32Array)[0] || 0); const t = gl.createTexture()!; T.push(t); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, fmt === gl.RGBA8 ? gl.LINEAR : gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); const fd = gl.createFramebuffer()!; F.push(fd); gl.bindFramebuffer(gl.FRAMEBUFFER, fd); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      const fm = gl.createFramebuffer()!; F.push(fm); gl.bindFramebuffer(gl.FRAMEBUFFER, fm); const r = gl.createRenderbuffer()!; R.push(r); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, max > 1 ? max : 0, fmt, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, r); if (prof) { const z = gl.createRenderbuffer()!; R.push(z); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, max > 1 ? max : 0, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z); } if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('fb'); return { t, fd, fm }; };
    const x = crea(this.f32 ? gl.RGBA32F : gl.RGBA16F, false), o = crea(gl.RGBA8, true); this.fb = { x, o, t: T, r: R, f: F }; }

  /** inclinazione laterale di ogni livello (gradi): curva dorsale destra tra T5 (livello 14) e L1 (6), apice T8-T9, con il compenso sotto che riporta la testa sul bacino */
  inclina(cobb: number): number[] { const J = this.d.perni; const f = (b: number) => { const K: [number, number][] = [[1, 0], [2.5, b], [6, cobb / 2], [10, 0], [14, -cobb / 2], [19, 0], [26, 0]]; return Array.from({ length: N }, (_, i) => { if (i <= 1) return 0; for (let k = 1; k < K.length; k++) if (i <= K[k][0]) { const t = (i - K[k - 1][0]) / (K[k][0] - K[k - 1][0]); return K[k - 1][1] + (K[k][1] - K[k - 1][1]) * (0.5 - 0.5 * Math.cos(Math.PI * t)); } return 0; }); };
    const sc = (t: number[]) => { let x = 0; for (let i = 2; i < 19; i++) x += Math.sin(t[i] * RAD) * (J['j' + (i + 1)][1] - J['j' + i][1]); return x; }; let a = -60, b = 60; for (let k = 0; k < 24; k++) { const m = (a + b) / 2; if (sc(f(m)) > 0) b = m; else a = m; } return f((a + b) / 2); }
  /** matrici dei livelli per questa posa */
  posa(s: StatoC): M4[] { const J = this.d.perni, M: M4[] = [id()], t = this.inclina(s.cobb); let B = attorno(ANCA, rx(s.anca * RAD)); M.push(B); let somma = 0;
    for (let i = 2; i < N; i++) { const dt = (t[i] - t[i - 1]) * RAD; const g = (k: number, c: number, l: number) => Math.exp(-(((k - c) / l) ** 2)); const giro = -s.cobb * 0.31 * (g(i, 10, 4) - g(i - 1, 10, 4)) + s.cobb * 0.1 * (g(i, 4, 2.2) - g(i - 1, 4, 2.2));
      const lom = i <= 6, dor = i > 6 && i <= 18, col = i > 18; let p = lom ? s.piega * 0.6 / 5 - s.lord / 5 : dor ? s.piega * 0.4 / 12 + s.cifo / 12 : 0; if (lom) p += 0; const r = i > 2 ? s.rotte[i - 1] ?? 0 : 0; let giu = 0; if (r > 0) { p += Math.atan((r * 0.3) / 0.36) / RAD; giu = r * 0.15; }
      if (col) p += i < 24 ? s.testa / 5 : -s.testa / 3 - Math.min(48, Math.max(0, somma - s.piega)) / 3; else somma += p;
      const R = mul(rz(dt), mul(rx(p * RAD), ry(giro * RAD))); B = mul(B, mul(tr(0, -giu, 0), attorno(J['j' + i], R))); M.push(B); }
    return M; }
  matrici(v: VistaC): M4[] { const s = v.s, k = [s.cobb, s.cifo, s.lord, s.testa, s.piega, s.anca, JSON.stringify(s.rotte)].join(); if (v.k !== k || !v.m) { v.m = this.posa(s); v.k = k; const a = v.m[17]; v.giu = Math.atan2(a[6], a[5]) / RAD; // le braccia pendono sempre
     } return v.m; }
  /** altezza in cm dal bacino alla cima della testa */
  statura(s: StatoC) { const M = this.posa(s); return (punto(M[26], [0, 17.06, 0.5])[1] - 8.6) * 10; }
  private lista(v: VistaC): Dis[] { const s = v.s, L: Dis[] = [], g = v.giu ?? 0; const dL = mul(attorno([1.35, 13.7, 0], rz(-Math.min(s.braL, 140) * 0.0028)), id()), dR = attorno([-1.35, 13.7, 0], rz(Math.min(s.braR, 140) * 0.0028)); const bL = mul(dL, attorno(SPALLA, mul(rz(s.braL * 0.0011), rx(-(s.braL + g) * RAD)))), bR = mul(dR, attorno([-SPALLA[0], SPALLA[1], SPALLA[2]], mul(rz(-s.braR * 0.0011), rx(-(s.braR + g) * RAD))));
    L.push({ p: 'carne', mat: 1, a: s.carne, solo: 'x' }, { p: 'aria', mat: 2, a: s.carne, solo: 'x' }); const br = s.braccia > 0.5; if (br) L.push({ p: 'br_l', mat: 1, a: s.carne, m: bL, solo: 'x' }, { p: 'br_r', mat: 1, a: s.carne, m: bR, solo: 'x' });
    if (s.pelle > 0.5) L.push({ p: br ? 'statua' : 'carne', mat: 5, col: PELLE, solo: 'o' }); // la statua ha le braccia lungo i fianchi
    const fuori = s.pelle > 0.5; for (const k of this.no) { if (['carne', 'aria', 'br_l', 'br_r', 'statua'].includes(k)) continue; const arto = /^(omero|avam|mano)_/.test(k), sp = k.startsWith('spalla_'); if ((arto || sp) && !br) continue; const l = k.endsWith('_l'), molle = k[0] === 'd' || k === 'cartcost'; if (molle && fuori) continue;
      L.push({ p: k, mat: 0, col: k[0] === 'd' ? DISCO : k === 'cartcost' ? CART : OSSO, m: arto ? (l ? bL : bR) : sp ? (l ? dL : dR) : undefined, solo: molle ? 'o' : fuori ? 'x' : undefined }); }
    return L; }
  private camera(v: VistaC) { const s = v.s, V = mul(tr(0, 0, -DIST), mul(rx(s.el), mul(ry(s.az), tr(-s.cx, -s.cy, -s.cz)))), f = (2 * DIST) / s.alt; return { V, P: [f / (v.w / v.h), f, s.ox * 2, s.oy * 2] }; }
  /** punto del modello, attaccato al livello `l`, in pixel CSS dentro il canvas */
  schermo(v: VistaC, p: number[], l = 0) { const { V, P } = this.camera(v), a = punto(this.matrici(v)[l], p), g = (i: number) => V[i] * a[0] + V[4 + i] * a[1] + V[8 + i] * a[2] + V[12 + i], z = -g(2); return { x: ((g(0) * P[0]) / z + P[2]) * 0.5 * v.c.clientWidth + v.c.clientWidth / 2, y: v.c.clientHeight / 2 - ((g(1) * P[1]) / z + P[3]) * 0.5 * v.c.clientHeight }; }
  disegna(v: VistaC) {
    if (!v.w) return; const gl = this.gl, s = v.s, w = v.w, h = v.h; this.tela(w, h); const { V, P } = this.camera(v), M = this.matrici(v), D = this.lista(v), mm = new Float32Array(N * 16); M.forEach((m, i) => mm.set(m, i * 16)); const I = id();
    const giro = (p: WebGLProgram, modo: 'x' | 'o') => { gl.useProgram(p); const u = this.u.get(p)!; gl.uniformMatrix4fv(u.uV, false, V); gl.uniformMatrix4fv(u.uB, false, mm); gl.uniform4fv(u.uP, P); if (u.uDen) gl.uniform1f(u.uDen, s.densita); if (u.uSel) gl.uniform2fv(u.uSel, s.sel); if (u.uReg) gl.uniform1f(u.uReg, s.regioni); if (u.uTopo) gl.uniform1f(u.uTopo, s.topo);
      for (const d of D) { if (d.solo && d.solo !== modo) continue; const z = this.pz[d.p]; if (!z) continue; const l = LIVELLI.indexOf(d.p), r = l > 1 ? s.rotte[l] ?? 0 : 0; if (r > 0) { const c = this.d.perni['c' + d.p]; gl.uniform4f(u.uR, l, r, c[1], c[2]); } else gl.uniform4f(u.uR, -9, 0, 0, 0); gl.uniformMatrix4fv(u.uA, false, d.m ?? I); gl.uniform1i(u.uMat, d.mat); if (u.uA1) gl.uniform1f(u.uA1, d.a ?? 1); if (u.uCol) gl.uniform3fv(u.uCol, d.col ?? OSSO); gl.bindVertexArray(z.v); gl.drawElements(gl.TRIANGLES, z.n, gl.UNSIGNED_SHORT, 0); } };
    const risolvi = (f: any) => { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, f.fm); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, f.fd); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); };
    gl.viewport(0, 0, w, h); gl.disable(gl.CULL_FACE); gl.clearColor(0, 0, 0, 0); const le = s.lente[2] > 0;
    if (s.opaco < 0.999 || le) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb.x.fm); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); giro(this.px, 'x'); gl.disable(gl.BLEND); risolvi(this.fb.x); }
    if (s.opaco > 0.001 || le) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb.o.fm); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); giro(this.po, 'o'); gl.disable(gl.DEPTH_TEST); risolvi(this.fb.o); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(this.pq); const u = this.u.get(this.pq)!; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fb.x.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.fb.o.t); gl.uniform1i(u.tX, 0); gl.uniform1i(u.tO, 1);
    gl.uniform4f(u.uF, s.lo, s.hi, s.opaco, s.fuori); gl.uniform3fv(u.uFon, v.fondo); gl.uniform3fv(u.uLe, s.lente); gl.uniform2f(u.uR, w, h); gl.uniform4f(u.uG, s.griglia, s.cy, (s.alt * w) / h, s.alt); gl.uniform2f(u.uS, w / this.W, h / this.H); gl.bindVertexArray(this.vuoto); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); v.x.drawImage(this.c, 0, this.H - h, w, h, 0, 0, w, h);
  }
}
