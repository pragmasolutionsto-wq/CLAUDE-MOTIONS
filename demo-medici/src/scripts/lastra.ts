// Radiografie vere in 3D: per ogni raggio si somma quanto osso, carne e metallo attraversa (WebGL2, nessuna libreria).
// Un solo contesto disegna in più canvas 2D. Stesso modello, due modi di guardarlo: lastra (`lato` < 0) e osso vero, divisi da una linea che si sposta.
// Modelli lastra.bin (bacino, gamba, protesi) e lastra-s.bin (spalla): Z-Anatomy e BodyParts3D, CC BY-SA 4.0: credito obbligatorio nel footer. Unità: decimetri. Destra del paziente = x negativa.
import type { Dati } from './modello3d';
export { carica } from './modello3d';
export type StatoL = { scena: number; cx: number; cy: number; cz: number; alt: number; az: number; el: number; ox: number; oy: number; lato: number; lo: number; hi: number; carne: number; usA: number; usG: number; varo: number; proA: number; proT: number; proM: number; esp: number; lega: number; braccio: number; calc: number; rotta: number; vera: number; fuori: number };
/** `lato`: posizione della linea tra lastra e osso (0 = tutta lastra, 1 = tutto osso). `lo`/`hi`: contrasto della pellicola. */
export const POSA: StatoL = { scena: 0, cx: -0.55, cy: 8.55, cz: 0.45, alt: 3.4, az: 0, el: 0, ox: 0, oy: 0, lato: 0, lo: 0.42, hi: 2.1, carne: 1, usA: 0, usG: 0, varo: 0, proA: 0, proT: 0, proM: 0, esp: 0, lega: 1, braccio: 0, calc: 0, rotta: 0, vera: 0, fuori: 0 };
export type VistaL = { c: HTMLCanvasElement; x: CanvasRenderingContext2D; s: StatoL; w: number; h: number; fondo: [number, number, number] };
export const TESTA = [-0.8352, 8.6094, 0.486], GIN = [-0.765, 4.33, 0.16], CAV = [-0.725, 0.76, 0.14], OMERO = [-0.018, -0.007, 0.012];
const DIST = 11;
type M4 = Float32Array; const id = (): M4 => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const mul = (a: M4, b: M4): M4 => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[i * 4 + j] += a[k * 4 + j] * b[i * 4 + k]; return o; };
const tr = (x: number, y: number, z: number) => { const m = id(); m[12] = x; m[13] = y; m[14] = z; return m; };
const ry = (a: number) => { const m = id(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; }; const rx = (a: number) => { const m = id(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; }; const rz = (a: number) => { const m = id(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; };
const attorno = (p: number[], r: M4) => mul(tr(p[0], p[1], p[2]), mul(r, tr(-p[0], -p[1], -p[2])));

const VS = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 ac;
uniform mat4 uM, uV; uniform vec4 uP; uniform int uK; uniform float uMir, uUsA, uUsG, uProA, uProT, uProM;
out vec3 vV, vN, vO; out vec2 vAC; out float vT;
const vec3 T = vec3(-.8352, 8.6094, .486), CN = vec3(-1.04, 8.26, .421), DN = vec3(.5, .851, .158);
vec3 gob(vec3 q, vec3 c, float r, float a) { vec3 d = q - c; return normalize(d + 1e-4) * a * exp(-dot(d, d) / (r * r)); }
void main() {
  vec3 q = p; vT = 0.; float g = float(uMir > 0.);
  if (uK == 1) { // femore
    float a = uUsA * g; vec3 d = q - T; float r = length(d); if (r < .3) q -= d / max(r, .01) * a * .035 * smoothstep(.1, 1., dot(d / max(r, .01), normalize(vec3(.25, 1., .1))));
    q += n * a * (.05 * exp(-dot(q - vec3(-1.03, 8.72, .5), q - vec3(-1.03, 8.72, .5)) / .006) + .055 * exp(-dot(q - vec3(-.82, 8.33, .47), q - vec3(-.82, 8.33, .47)) / .005));
    float b = uUsG * g; q += n * b * (.04 * exp(-dot(q.xy - vec2(-.385, 4.42), q.xy - vec2(-.385, 4.42)) / .004) + .022 * exp(-dot(q.xy - vec2(-1.15, 4.44), q.xy - vec2(-1.15, 4.44)) / .004));
    if (uProA * g > .5) { float h = dot(q - CN, DN), l = (q.x + 1.165) * 1.; vT = min(h, l) * 30.; if (h > 0. && l > 0.) { if (h < l || l > .09 || q.y < 8.2) { q -= DN * h; vec3 e = q - CN; float r = length(e); if (r > .165) q = CN + e / r * .165; } else q.x = -1.165; } }
    if (uProT * g > .5 && q.y < 5.3) { float zM = .45 + max(0., q.y - 4.76) * 1.2, zm = -.15 - max(0., q.y - 4.5) * 2.5; vec2 k = q.yz - vec2(4.56, .12); vT = max(max(4.39 - q.y, q.z - zM), max(dot(k, vec2(-.707, .707)) - .35, max(dot(k, vec2(-.707, -.707)) - .33, zm - q.z))) * 30.; if (q.y < 4.39) q.y = 4.39; k = q.yz - vec2(4.56, .12); float e = dot(k, vec2(-.707, .707)); if (e > .35) q.yz -= vec2(-.707, .707) * (e - .35); e = dot(k, vec2(-.707, -.707)); if (e > .33) q.yz -= vec2(-.707, -.707) * (e - .33); q.z = clamp(q.z, zm, zM); }
    else if (uProM * g > .5 && q.x > -.63 && q.y < 4.6) { vec2 k = q.yz - vec2(4.56, .12); float e = length(k); vT = -1.;  }
  } else if (uK == 2) { // bacino
    float s = sign(-p.x); if (uUsA > 0. && s > 0.) q += n * uUsA * .06 * exp(-dot(q - vec3(-1.09, 8.83, .5), q - vec3(-1.09, 8.83, .5)) / .005);
    if (uProA > .5) { vec3 d = q - T; float r = length(d); vT = (.272 - r) * 30.; if (r < .272) q = T + d / r * .272; }
  } else if (uK == 3) { // tibia
    float b = uUsG * g; q += n * b * (.045 * exp(-dot(q.xy - vec2(-.38, 4.2), q.xy - vec2(-.38, 4.2)) / .004) + .02 * exp(-dot(q.xy - vec2(-1.15, 4.18), q.xy - vec2(-1.15, 4.18)) / .004)); q.y -= b * .012 * smoothstep(-.7, -.6, q.x) * smoothstep(4.2, 4.26, q.y);
    if (uProT * g > .5) { vT = (q.y - 4.2) * 30.; q.y = min(q.y, 4.2); } else if (uProM * g > .5) { float t = 4.22 + max(0., -.645 - q.x) * 6.; vT = (q.y - t) * 30.; q.y = min(q.y, t); }
  }
  vO = q; q.x *= uMir; vec4 w = uV * uM * vec4(q, 1.); vec3 nn = n; nn.x *= uMir; vN = mat3(uV) * mat3(uM) * nn; vV = w.xyz; vAC = ac;
  gl_Position = vec4((w.x * uP.x) + uP.z * -w.z, (w.y * uP.y) + uP.w * -w.z, (-w.z - ${DIST}.) * -w.z / 6., -w.z);
}`;
const RUM = `float ha(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float no(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(ha(i),ha(i+vec3(1,0,0)),f.x),mix(ha(i+vec3(0,1,0)),ha(i+vec3(1,1,0)),f.x),f.y),mix(mix(ha(i+vec3(0,0,1)),ha(i+vec3(1,0,1)),f.x),mix(ha(i+vec3(0,1,1)),ha(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const FX = `#version 300 es
precision highp float; in vec3 vV, vN, vO; in vec2 vAC; in float vT; uniform int uMat; uniform float uMir, uA, uUsA; out vec4 o; ${RUM}
void main() {
  bool fr = gl_FrontFacing; if (uMir < 0.) fr = !fr; float d = (length(vV) - ${DIST}.) * (fr ? -1. : 1.);
  if (uMat == 1) { o = vec4(0., d * uA, 0., 0.); return; } if (uMat == 2) { o = vec4(0., 0., d * uA, 0.); return; } if (uMat == 3) { o = vec4(d * uA * .5, 0., 0., 0.); return; } if (uMat == 4) { o = vec4(0., -d * uA * .8, 0., 0.); return; }
  vec3 n = normalize(vN); if (vT > .02) n = normalize(cross(dFdx(vV), dFdy(vV))); float nv = max(abs(dot(n, normalize(vV))), .02), t = vAC.y * .425;
  float tr = no(vO * vec3(34., 15., 34.)) * .6 + no(vO * vec3(70., 34., 70.) + 7.) * .4; float gu = min(t / nv, sqrt(.3 * t)) * mix(.55 + .9 * tr, 1., smoothstep(.02, .05, t));
  o = vec4(d * mix(.86, .3, smoothstep(.016, .05, t)) + gu * 8.5, 0., 0., 0.) * uA; }`;
const FO = `#version 300 es
precision highp float; in vec3 vV, vN, vO; in vec2 vAC; in float vT; uniform int uMat; uniform float uMir, uA, uUsA, uUsG; uniform vec3 uCol; out vec4 o; ${RUM}
void main() {
  bool fr = gl_FrontFacing; if (uMir < 0.) fr = !fr; vec3 n = normalize(vN); if (vT > .02) { n = normalize(cross(dFdx(vV), dFdy(vV))); } vec3 v = normalize(-vV); if (dot(n, v) < 0.) n = -n;
  vec3 L = normalize(vec3(-.45, .7, .75)), L2 = normalize(vec3(.8, .15, .3)); float ao = uMat == 0 ? mix(.3, 1., pow(vAC.x * 4.05, 1.1)) : 1.; ao = min(ao, 1.); float df = max(dot(n, L), 0.), d2 = max(dot(n, L2), 0.), em = .5 + .5 * n.y; vec3 h = normalize(L + v), c = uCol;
  if (uMat == 2) { vec3 r = reflect(-v, n); float s = smoothstep(.1, .5, r.y) * .75 + smoothstep(.75, .8, r.x) * .45 + smoothstep(-.35, -.6, r.x) * smoothstep(-.9, -.6, r.x) * .5; c = uCol * (.22 + .62 * s + .22 * df) + pow(max(dot(n, h), 0.), 90.) * .7; float fi = no(vO * 240.); if (uA > 1.5) c = uCol * (.35 + .5 * df + .15 * em) * (.78 + .4 * fi); }
  else { if (uMat == 0) { float t = no(vO * 9.) * .6 + no(vO * 26.) * .4; c *= .93 + .1 * t; c = mix(c, c * vec3(1.01, .95, .87), smoothstep(.45, .8, t) * .5); if (vT > 0.) c = vec3(.9, .74, .62) * (.8 + .36 * no(vO * 95.)); }
    c = c * (vec3(1.02, .98, .93) * df * 1.02 + vec3(.55, .68, .75) * d2 * .32 + mix(vec3(.34, .33, .33), vec3(.5, .53, .55), em) * .62) * ao; c += pow(max(dot(n, h), 0.), uMat == 3 ? 40. : 22.) * (uMat == 3 ? .35 : .1); c += pow(1. - max(dot(n, v), 0.), 3.) * .1; }
  o = vec4(pow(clamp(c, 0., 1.), vec3(.95)), 1.); }`;
const VQ = `#version 300 es
out vec2 u; void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); u = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const FQ = `#version 300 es
precision highp float; in vec2 u; uniform sampler2D tX, tO; uniform vec4 uF; uniform vec3 uFon; uniform vec2 uR; uniform vec4 uB[12]; uniform float uBa[12]; uniform int uNb; uniform vec2 uS; uniform float uVelo; out vec4 o; ${RUM}
void main() {
  vec4 a = texture(tX, u * uS); float A = max(a.r, 0.), G = max(a.g, 0.) * .42, M = max(a.b, 0.);
  for (int i = 0; i < uNb; i++) { vec2 d = (u - uB[i].xy) * vec2(uR.x / uR.y, 1.); float r2 = dot(d, d) / (uB[i].z * uB[i].z); if (r2 < 9.) { float nn = no(vec3(d * 46. / uB[i].z * .1, float(i))); A += uBa[i] * exp(-pow(r2, uB[i].w)) * (.55 + .9 * nn); } }
  A = max(A, 0.); float g = no(vec3(u * uR / 95., 3.)) - .5; float T = A * .92 + G * (1. + .1 * g) + M * 26.; float v = (T - uF.x) / (uF.y - uF.x); v = v < 0. ? .035 * exp(v * 3.) : v; v = 1. - exp(-1.75 * v) ; v = pow(clamp(v * 1.08, 0., 1.), 1.12); v = mix(v, 1., smoothstep(.7, 2.6, M * 26.) * .8);
  float gr = ha(vec3(floor(u * uR * .75), 1.7)) - .5; v += gr * .035 * (1. - v * .5); vec3 film = mix(vec3(.012, .02, .028), vec3(.93, .975, .985), v); film = mix(film, film * vec3(.93, 1., 1.03), .6);
  vec4 b = texture(tO, u * uS); vec3 os = mix(uFon, b.rgb, b.a); float k = uF.z <= 0. ? 0. : uF.z >= 1. ? 1. : smoothstep(-.6, .6, (uF.z - u.x) * uR.x); film *= 1. - uVelo; os = mix(os, uFon, uVelo); o = vec4(mix(film, os, k), 1.);
}`;
type Pezzo = { v: WebGLVertexArrayObject; n: number };
type Disegno = { p: string; k?: number; mat: number; a?: number; m?: M4; mir?: number; col?: number[]; solo?: 'x' | 'o' };
const OSSO = [0.9, 0.87, 0.8], ACC = [0.78, 0.81, 0.85], TIT = [0.72, 0.74, 0.77], PLA = [0.93, 0.95, 0.96], LEG = [0.86, 0.72, 0.62], MEN = [0.62, 0.78, 0.86];
export class Lastra {
  c = document.createElement('canvas'); gl: WebGL2RenderingContext; q = 1; private pz: Record<string, Pezzo> = {}; private px: WebGLProgram; private po: WebGLProgram; private pq: WebGLProgram; private u: Map<WebGLProgram, Record<string, WebGLUniformLocation>> = new Map(); private W = 0; private H = 0; private fb: any = null; private vuoto: WebGLVertexArrayObject; private f32: boolean;
  constructor(d: Dati) {
    const gl = this.c.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); if (!gl) throw new Error('webgl'); this.gl = gl; if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('float'); this.f32 = !!gl.getExtension('EXT_float_blend');
    this.px = this.prog(VS, FX); this.po = this.prog(VS, FO); this.pq = this.prog(VQ, FQ); this.vuoto = gl.createVertexArray()!; this.metti(d);
  }
  private prog(v: string, f: string) { const gl = this.gl, p = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const h = gl.createShader(t)!; gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h) || 'shader'); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link'); const u: any = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i)!; const k = a.name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, a.name); } this.u.set(p, u); return p; }
  metti(d: Dati) { const gl = this.gl; for (const [k, p] of Object.entries(d.parti)) {
    const nv = p.pos.length / 3, N = new Float32Array(nv * 3), P = p.pos, I = p.idx; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const o of [a, b, c]) { N[o] += x; N[o + 1] += y; N[o + 2] += z; } }
    const B = new Float32Array(nv * 8); for (let i = 0; i < nv; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; B.set([P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N[i * 3] / l, N[i * 3 + 1] / l, N[i * 3 + 2] / l, p.ao[i] / 255, (p.c ? p.c[i] : 6) / 255], i * 8); }
    const v = gl.createVertexArray()!; gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, B, gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 32, o); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); this.pz[k] = { v, n: I.length }; } gl.bindVertexArray(null); }
  get spalla() { return !!this.pz.omero; }
  vista(c: HTMLCanvasElement, s: Partial<StatoL>, fondo = '#EDF1F0'): VistaL { const f = parseInt(fondo.slice(1), 16); const v: VistaL = { c, x: c.getContext('2d')!, s: { ...POSA, ...s }, w: 0, h: 0, fondo: [(f >> 16) / 255, ((f >> 8) & 255) / 255, (f & 255) / 255] }; this.misura(v); return v; }
  misura(v: VistaL) { const r = Math.min(devicePixelRatio || 1, 2) * this.q, w = Math.round(v.c.clientWidth * r), h = Math.round(v.c.clientHeight * r); if (w && h && (w !== v.w || h !== v.h)) { v.w = v.c.width = w; v.h = v.c.height = h; } }
  private tela(w: number, h: number) { const gl = this.gl; if (this.W >= w && this.H >= h) return; w = this.W = Math.max(this.W, w); h = this.H = Math.max(this.H, h); this.c.width = w; this.c.height = h; if (this.fb) { for (const t of this.fb.t) gl.deleteTexture(t); for (const r of this.fb.r) gl.deleteRenderbuffer(r); for (const f of this.fb.f) gl.deleteFramebuffer(f); }
    const T: WebGLTexture[] = [], R: WebGLRenderbuffer[] = [], F: WebGLFramebuffer[] = []; const crea = (fmt: number, base: number, tipo: number, prof: boolean) => { const max = Math.min(4, ...Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER, fmt, gl.SAMPLES) as Int32Array).slice(0, 1)); const t = gl.createTexture()!; T.push(t); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, fmt === gl.RGBA8 ? gl.LINEAR : gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); const fd = gl.createFramebuffer()!; F.push(fd); gl.bindFramebuffer(gl.FRAMEBUFFER, fd); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); void base; void tipo;
      const fm = gl.createFramebuffer()!; F.push(fm); gl.bindFramebuffer(gl.FRAMEBUFFER, fm); const r = gl.createRenderbuffer()!; R.push(r); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, max > 1 ? max : 0, fmt, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, r); if (prof) { const z = gl.createRenderbuffer()!; R.push(z); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, max > 1 ? max : 0, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z); } if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('fb'); return { t, fd, fm }; };
    const x = crea(this.f32 ? gl.RGBA32F : gl.RGBA16F, 0, 0, false), o = crea(gl.RGBA8, 0, 0, true); this.fb = { x, o, t: T, r: R, f: F }; }
  private lista(s: StatoL): Disegno[] {
    const L: Disegno[] = []; const v3 = (x: number, y: number, z: number, k: number) => tr(x * k, y * k, z * k);
    if (s.scena > 0.5) { const a = (s.braccio * Math.PI) / 180, sc = attorno([0.55, -0.35, -0.3], rz(-a * 0.32)), om = mul(mul(sc, tr(0.004, 0.012 + s.rotta * 0.055, 0)), attorno(OMERO, rz(-(a * 0.68)))); const cl = attorno([1.5, 0.1, 0.7], rz(-a * 0.12)); void v3;
      L.push({ p: 'torace', mat: 1, a: s.carne, solo: 'x' }, { p: 'aria', mat: 4, a: s.carne, solo: 'x' }, { p: 'braccio', mat: 1, a: s.carne, m: om, solo: 'x' }, { p: 'gabbia', mat: 0, k: 9 }, { p: 'scapola', mat: 0, m: sc, k: 9 }, { p: 'clavicola', mat: 0, m: cl, k: 9 }, { p: 'omero', mat: 0, m: om, k: 9 }); return L; }
    const e = s.esp, sano = 1 - s.usA, f = tr(-0.022 * sano + 0.006 * s.usA, -0.04 * sano + 0.012 * s.usA, 0), pr = s.proA > 0.5 ? tr(-0.5 * e, -0.62 * e, 0) : f, fs2 = tr(0.022, -0.04, 0); const va = (s.varo * Math.PI) / 180, chius = s.proT > 0.5 || s.proM > 0.5 ? 0 : s.usG; const giu = s.proT > 0.5 ? -0.8 * e : s.proM > 0.5 ? -0.25 * e : 0; const ti = mul(tr(0, s.proT > 0.5 ? giu : giu + -0.016 * (1 - chius * 0.4), 0), attorno([-1.0, 4.31, 0.15], rz(chius * 0.04))); const tv = mul(attorno(GIN, rz(va)), ti), gT = mul(pr, tv), gL = fs2;
    L.push({ p: 'carne', mat: 1, a: s.carne, solo: 'x' }, { p: 'bacino', mat: 0, k: 2 }, { p: 'sacro', mat: 0, k: 9 }, { p: 'L5', mat: 0, k: 9 }, { p: 'L4', mat: 0, k: 9 }, { p: 'femore', mat: 0, k: 1, m: pr }, { p: 'femore', mat: 0, k: 1, m: fs2, mir: -1 });
    for (const [n, k] of [['tibia', 3], ['perone', 9], ['talo', 9], ['calcagno', 9]] as const) L.push({ p: n, mat: 0, k, m: gT }, { p: n, mat: 0, k, m: gL, mir: -1 }); L.push({ p: 'rotula', mat: 0, k: 9, m: mul(pr, tr(0, s.proT > 0.5 ? 0.02 + 0.42 * e : 0, s.proT > 0.5 ? 0.04 + 0.3 * e : 0)) }, { p: 'rotula', mat: 0, k: 9, m: gL, mir: -1 });
    if (s.lega > 0.5) { if (s.proT < 0.5) L.push({ p: 'lca', mat: 1, col: LEG, m: pr, solo: 'o' }, { p: 'lcp', mat: 1, col: LEG, m: pr, solo: 'o' }, { p: 'ml', mat: 3, col: MEN, m: gT, solo: 'o' }); if (s.proT < 0.5 && s.proM < 0.5 && s.usG < 0.6) L.push({ p: 'mm', mat: 3, col: MEN, m: gT, solo: 'o' }); }
    if (s.proA > 0.5) { const n = (k: number) => tr(-0.5 * k, -0.62 * k, 0), g = mul(n(1.0 * e), tr(-0.03 * e, 0.62 * e, 0)); L.push({ p: 'coppa', mat: 2, a: 1.7, col: TIT, m: n(0.22 * e) }, { p: 'inserto', mat: 3, a: 0.4, col: PLA, m: n(0.52 * e) }, { p: 'testaP', mat: 2, a: 1, col: [0.95, 0.78, 0.76], m: n(0.86 * e) }, { p: 'collo', mat: 2, a: 1, col: ACC, m: g }, { p: 'stelo', mat: 2, a: 1.7, col: TIT, m: g }); }
    if (s.proT > 0.5) { const b = mul(pr, attorno(GIN, rz(va))); L.push({ p: 'femT', mat: 2, a: 1, col: ACC, m: v3(0, -0.2, 0.0, e) }, { p: 'insT', mat: 3, a: 0.4, col: PLA, m: mul(v3(0, -0.36, 0, e), b) }, { p: 'tibT', mat: 2, a: 1, col: ACC, m: mul(v3(0, -0.52, 0, e), b) }, { p: 'chiglia', mat: 2, a: 1.7, col: TIT, m: mul(v3(0, -0.52, 0, e), b) }); }
    if (s.proM > 0.5) { const b = mul(pr, attorno(GIN, rz(va))); L.push({ p: 'femM', mat: 2, a: 1, col: ACC, m: v3(0.16, -0.06, 0.08, e) }, { p: 'insM', mat: 3, a: 0.4, col: PLA, m: mul(v3(0.2, -0.09, 0.08, e), b) }, { p: 'tibM', mat: 2, a: 1, col: ACC, m: mul(v3(0.2, -0.15, 0.08, e), b) }); }
    return L;
  }
  private camera(v: VistaL) { const s = v.s, V = mul(tr(0, 0, -DIST), mul(rx(s.el), mul(ry(s.az), tr(-s.cx, -s.cy, -s.cz)))), f = (2 * DIST) / s.alt; return { V, P: [f / (v.w / v.h), f, s.ox * 2, s.oy * 2] }; }
  /** punto del modello -> pixel CSS dentro il canvas */
  schermo(v: VistaL, p: number[]) { const { V, P } = this.camera(v), g = (i: number) => V[i] * p[0] + V[4 + i] * p[1] + V[8 + i] * p[2] + V[12 + i], z = -g(2); return { x: ((g(0) * P[0]) / z + P[2]) * 0.5 * v.c.clientWidth + v.c.clientWidth / 2, y: v.c.clientHeight / 2 - ((g(1) * P[1]) / z + P[3]) * 0.5 * v.c.clientHeight }; }
  private macchie(s: StatoL): [number[], number, number, number][] { const o: [number[], number, number, number][] = []; const a = s.usA * (s.proA > 0.5 ? 0 : 1), g = s.usG * (s.proM > 0.5 || s.proT > 0.5 ? 0 : 1);
    if (s.scena > 0.5) { if (s.calc > 0) { const b = (s.braccio * Math.PI) / 180; const P = (x: number, y: number) => [OMERO[0] + x * Math.cos(b) + y * Math.sin(b), OMERO[1] - x * Math.sin(b) + y * Math.cos(b), 0.05]; o.push([P(-0.13, 0.215), 0.052, 1.9 * s.calc, 1.6], [P(-0.075, 0.235), 0.036, 1.6 * s.calc, 1.8], [P(-0.185, 0.18), 0.03, 1.3 * s.calc, 1.6]); } return o; }
    if (a > 0.01) o.push([[-0.86, 8.86, 0.5], 0.1, 0.75 * a, 1], [[-0.93, 8.8, 0.5], 0.05, 0.4 * a, 1], [[-0.88, 8.74, 0.5], 0.032, -0.5 * a, 1.5], [[-0.8, 8.93, 0.5], 0.03, -0.45 * a, 1.5], [[-0.78, 8.76, 0.5], 0.022, -0.35 * a, 1.5]);
    if (g > 0.01) o.push([[-0.5, 4.27, 0.15], 0.13, 0.5 * g, 1], [[-0.52, 4.35, 0.15], 0.1, 0.35 * g, 1], [[-0.53, 4.12, 0.15], 0.03, -0.35 * g, 1.5]); return o; }
  disegna(v: VistaL) {
    if (!v.w) return; const gl = this.gl, s = v.s, w = v.w, h = v.h; this.tela(w, h); const { V, P } = this.camera(v), D = this.lista(s);
    const giro = (p: WebGLProgram, modo: 'x' | 'o') => { gl.useProgram(p); const u = this.u.get(p)!; gl.uniformMatrix4fv(u.uV, false, V); gl.uniform4fv(u.uP, P); gl.uniform1f(u.uUsA, s.usA); gl.uniform1f(u.uUsG, s.usG); gl.uniform1f(u.uProA, s.proA); gl.uniform1f(u.uProT, s.proT); gl.uniform1f(u.uProM, s.proM);
      for (const d of D) { if (d.solo && d.solo !== modo) continue; const z = this.pz[d.p]; if (!z) continue; gl.uniformMatrix4fv(u.uM, false, d.m ?? id()); gl.uniform1i(u.uK, d.k ?? 0); gl.uniform1i(u.uMat, d.mat); gl.uniform1f(u.uMir, d.mir ?? 1); gl.uniform1f(u.uA, modo === 'x' && d.mat === 2 ? 1 : d.a ?? 1); if (u.uCol) gl.uniform3fv(u.uCol, d.col ?? OSSO); gl.bindVertexArray(z.v); gl.drawElements(gl.TRIANGLES, z.n, gl.UNSIGNED_SHORT, 0); } };
    const risolvi = (f: any, filtro = gl.NEAREST) => { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, f.fm); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, f.fd); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, filtro); };
    gl.viewport(0, 0, w, h); gl.disable(gl.CULL_FACE); gl.clearColor(0, 0, 0, 0);
    if (s.lato < 0.999) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb.x.fm); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); giro(this.px, 'x'); gl.disable(gl.BLEND); risolvi(this.fb.x); }
    if (s.lato > 0.001) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb.o.fm); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); giro(this.po, 'o'); gl.disable(gl.DEPTH_TEST); risolvi(this.fb.o); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(this.pq); const u = this.u.get(this.pq)!; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fb.x.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.fb.o.t); gl.uniform1i(u.tX, 0); gl.uniform1i(u.tO, 1);
    // si legge solo l'angolo usato delle texture: l'uv va da 0 a 1 sul quadro, la scala la fa il vertice
    gl.uniform4f(u.uF, s.lo, s.hi, s.lato, 0); gl.uniform3fv(u.uFon, v.fondo); gl.uniform2f(u.uR, w, h); const B = this.macchie(s), b4 = new Float32Array(48), ba = new Float32Array(12); B.forEach(([p, r, a, e], i) => { const k = this.schermo(v, p); b4.set([k.x / v.c.clientWidth, 1 - k.y / v.c.clientHeight, r / s.alt, e], i * 4); ba[i] = a; }); gl.uniform4fv(u.uB, b4); gl.uniform1fv(u.uBa, ba); gl.uniform1i(u.uNb, B.length);
    gl.uniform1f(u.uVelo, s.fuori); gl.uniform2f(u.uS, w / this.W, h / this.H); gl.bindVertexArray(this.vuoto); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); v.x.drawImage(this.c, 0, this.H - h, w, h, 0, 0, w, h);
  }
}
