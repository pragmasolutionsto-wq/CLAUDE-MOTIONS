// Un filo solo, in 3D: una linea continua che passa da una forma all'altra. WebGL2 senza librerie, riusabile (basta un tracciato SVG o una funzione).
export const NP = 1300; const LATI = 8;
export type Forma = Float32Array;
/** Tracciato SVG → forma. `w` larghezza e `h` altezza del disegno, `alto` = altezza voluta in unità; `z(t)` = profondità lungo la linea. */
export function daTracciato(d: string, w: number, h: number, alto: number, z: (t: number) => number = () => 0): Forma {
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); const L = p.getTotalLength(), o = new Float32Array(NP * 3), k = alto / h;
  for (let i = 0; i < NP; i++) { const t = i / (NP - 1), q = p.getPointAtLength(L * t); o[i * 3] = (q.x - w / 2) * k; o[i * 3 + 1] = (h / 2 - q.y) * k; o[i * 3 + 2] = z(t); } return liscia(o, 2);
}
export function daFunzione(f: (t: number) => [number, number, number]): Forma { const n = 6000, P: number[][] = [], S = [0]; for (let i = 0; i <= n; i++) { P.push(f(i / n)); if (i) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2])); } const o = new Float32Array(NP * 3); let j = 0; for (let i = 0; i < NP; i++) { const s = (S[n] * i) / (NP - 1); while (j < n - 1 && S[j + 1] < s) j++; const u = Math.min(1, Math.max(0, (s - S[j]) / (S[j + 1] - S[j] || 1))); for (let c = 0; c < 3; c++) o[i * 3 + c] = P[j][c] + (P[j + 1][c] - P[j][c]) * u; } return o; }
/** Versione distesa di una forma: serve a metà del passaggio, quando il filo si scioglie. */
function distesa(f: Forma): Forma { let o = f.slice(); for (const r of [60, 60, 40]) { const a = o, S = new Float64Array((NP + 1) * 3); for (let i = 0; i < NP; i++) for (let c = 0; c < 3; c++) S[(i + 1) * 3 + c] = S[i * 3 + c] + a[i * 3 + c]; o = new Float32Array(NP * 3); for (let i = 0; i < NP; i++) { const k = Math.min(r, i, NP - 1 - i), b = i - k, e = i + k + 1; for (let c = 0; c < 3; c++) o[i * 3 + c] = (S[e * 3 + c] - S[b * 3 + c]) / (e - b); } } return o; }
function liscia(o: Forma, giri: number) { for (let g = 0; g < giri; g++) { const a = o.slice(); for (let i = 1; i < NP - 1; i++) for (let c = 0; c < 3; c++) o[i * 3 + c] = (a[i * 3 - 3 + c] + 2 * a[i * 3 + c] + a[i * 3 + 3 + c]) / 4; } return o; }
const VS = `#version 300 es
in vec3 p,n;uniform mat4 M;uniform mat3 N;uniform vec3 O;out vec3 vn;out float vz;void main(){vn=N*n;vec4 q=M*vec4(p,1.);vz=q.w;gl_Position=q+vec4(O.xy*q.w,O.z*q.w,0.);}`;
const FS = `#version 300 es
precision highp float;in vec3 vn;in float vz;uniform vec3 C;uniform float OM;uniform vec4 F;uniform float FZ,FR;out vec4 o;
void main(){if(F.z>0.&&vz>FZ){vec2 q=abs(gl_FragCoord.xy-F.xy)-F.zw+FR;if(length(max(q,0.))+min(max(q.x,q.y),0.)<FR)discard;}
if(OM>.5){o=vec4(C,1.);return;}vec3 n=normalize(vn);float d=max(0.,dot(n,normalize(vec3(-.45,.75,.6)))),f=max(0.,dot(n,normalize(vec3(.7,-.4,.35))));float s=pow(max(0.,dot(n,normalize(vec3(-.32,.62,.95)))),38.);vec3 c=C*(.50+.62*d+.14*f)+vec3(.55)*s;o=vec4(c,1.);}`;
export interface VistaFilo { rx: number; ry: number; rz: number; s: number; x: number; y: number; disegno: number; inizio: number; spess: number; onda: number }
export const FILO: VistaFilo = { rx: 0, ry: 0, rz: 0, s: 1, x: 0, y: 0, disegno: 1, inizio: 0, spess: 0.02, onda: 0 };
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export class Filo {
  v: VistaFilo = { ...FILO }; ok = false; colore = [0.749, 0, 0.373]; ombra: number[] | null = [0.92, 0.9, 0.95]; foro: { x: number; y: number; w: number; h: number; r: number } | null = null; topo = { x: 0, y: 0, k: 0 };
  P = new Float32Array(NP * 3); private D: Record<string, Forma> = {}; private B = new Float32Array(NP * LATI * 6); private gl!: WebGL2RenderingContext; private U: Record<string, WebGLUniformLocation | null> = {}; private nIdx = 0; W = 1; H = 1;
  constructor(public canvas: HTMLCanvasElement, public forme: Record<string, Forma>) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) return; this.gl = gl;
    const s = (t: number, c: string) => { const h = gl.createShader(t)!; gl.shaderSource(h, c); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(h)); return h; };
    const p = gl.createProgram()!; gl.attachShader(p, s(gl.VERTEX_SHADER, VS)); gl.attachShader(p, s(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return; gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, this.B.byteLength, gl.DYNAMIC_DRAW); for (const [n, o] of [['p', 0], ['n', 12]] as const) { const a = gl.getAttribLocation(p, n); if (a < 0) continue; gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 24, o); }
    const I = new Uint16Array((NP - 1) * LATI * 6); let k = 0; for (let i = 0; i < NP - 1; i++) for (let j = 0; j < LATI; j++) { const a = i * LATI + j, b = i * LATI + ((j + 1) % LATI), c = a + LATI, d = b + LATI; I.set([a, c, b, b, c, d], k); k += 6; } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); this.nIdx = k;
    for (const n of ['M', 'N', 'O', 'C', 'OM', 'F', 'FZ', 'FR']) this.U[n] = gl.getUniformLocation(p, n); gl.enable(gl.DEPTH_TEST); this.ok = true; this.misura();
  }
  misura() { const r = this.canvas.getBoundingClientRect(); if (!r.width || !this.ok) return; const d = Math.min(2, devicePixelRatio); this.W = r.width; this.H = r.height; this.canvas.width = Math.round(r.width * d); this.canvas.height = Math.round(r.height * d); this.gl.viewport(0, 0, this.canvas.width, this.canvas.height); }
  /** Passa da `a` a `b` (t 0-1); l'inizio del filo parte prima della fine. */
  mescola(a: string, b: string, t: number, tempo = 0) {
    const A = this.forme[a], C = this.forme[b], Ad = (this.D[a] ??= distesa(A)), Cd = (this.D[b] ??= distesa(C)), P = this.P, on = this.v.onda;
    for (let i = 0; i < NP; i++) { const u = i / (NP - 1), e = t <= 0 ? 0 : t >= 1 ? 1 : ss(u * 0.42, u * 0.42 + 0.58, t), g = Math.sin(e * Math.PI), j = i * 3; for (let c = 0; c < 3; c++) { const x = A[j + c] + (Ad[j + c] - A[j + c]) * g, y = C[j + c] + (Cd[j + c] - C[j + c]) * g; P[j + c] = x + (y - x) * e; } if (g > 0.001) { P[j] += g * 0.32 * Math.sin(u * 9 + 1.3); P[j + 1] += g * 0.24 * Math.sin(u * 12.4); P[j + 2] += g * 0.75 * Math.sin(u * 7.5 + 0.6); } if (on) { P[j + 2] += on * Math.sin(u * 22 + tempo * 1.1); P[j + 1] += on * 0.5 * Math.sin(u * 17 - tempo * 0.9); } }
  }
  disegna() {
    if (!this.ok) return; const { gl, U, v, P, B } = this, i0 = Math.floor(v.inizio * (NP - 1)), i1 = Math.max(i0 + 2, Math.round(v.disegno * (NP - 1)));
    const cx = Math.cos(v.rx), sx = Math.sin(v.rx), cy = Math.cos(v.ry), sy = Math.sin(v.ry), cz = Math.cos(v.rz), sz = Math.sin(v.rz); const R = [cy * cz, cx * sz + sx * sy * cz, sx * sz - cx * sy * cz, -cy * sz, cx * cz - sx * sy * sz, sx * cz + cx * sy * sz, sy, -sx * cy, cx * cy];
    let nx = 0, ny = 0, nz = 1; const tk = this.topo.k, k = this.H / this.W;
    for (let i = 0; i < NP; i++) {
      const a = Math.max(0, i - 1) * 3, b = Math.min(NP - 1, i + 1) * 3; let tx = P[b] - P[a], ty = P[b + 1] - P[a + 1], tz = P[b + 2] - P[a + 2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; const d = nx * tx + ny * ty + nz * tz; nx -= d * tx; ny -= d * ty; nz -= d * tz; let m = Math.hypot(nx, ny, nz); if (m < 1e-4) { nx = Math.abs(ty) < 0.9 ? 0 : 1; ny = Math.abs(ty) < 0.9 ? 1 : 0; nz = 0; const e = nx * tx + ny * ty; nx -= e * tx; ny -= e * ty; nz = -e * tz; m = Math.hypot(nx, ny, nz); } nx /= m; ny /= m; nz /= m; const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx;
      const da = Math.min(i - i0, i1 - i), r = (v.spess / v.s) * (da < 0 ? 0 : Math.min(1, 0.25 + da / 16)); let px = P[i * 3], py = P[i * 3 + 1], pz = P[i * 3 + 2];
      if (tk > 0.01) { const X = (R[0] * px + R[3] * py + R[6] * pz) * v.s + v.x, Y = (R[1] * px + R[4] * py + R[7] * pz) * v.s + v.y, dx = X - this.topo.x, dy = Y - this.topo.y, q = Math.exp(-(dx * dx + dy * dy) / 0.09) * tk * 0.17; const ax = (dx / 0.3) * q, ay = (dy / 0.3) * q, az = q * 1.6; px += (R[0] * ax + R[1] * ay + R[2] * az) / v.s; py += (R[3] * ax + R[4] * ay + R[5] * az) / v.s; pz += (R[6] * ax + R[7] * ay + R[8] * az) / v.s; }
      for (let j = 0; j < LATI; j++) { const c = CS[j], s = SN[j], o = (i * LATI + j) * 6, ex = nx * c + bx * s, ey = ny * c + by * s, ez = nz * c + bz * s; B[o] = px + ex * r; B[o + 1] = py + ey * r; B[o + 2] = pz + ez * r; B[o + 3] = ex; B[o + 4] = ey; B[o + 5] = ez; }
    }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, B); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // prospettiva: l'altezza della tela vale 2 unità a z = 0
    const D = 5, n = 1, f = 12, A = (f + n) / (n - f), E = (2 * f * n) / (n - f), S = v.s, px = D * k, py = D; const M = new Float32Array(16);
    for (let c = 0; c < 3; c++) { const x = R[c * 3] * S, y = R[c * 3 + 1] * S, z = R[c * 3 + 2] * S; M[c * 4] = x * px; M[c * 4 + 1] = y * py; M[c * 4 + 2] = z * A; M[c * 4 + 3] = -z; } M[12] = v.x * px; M[13] = v.y * py; M[14] = -D * A + E; M[15] = D;
    gl.uniformMatrix4fv(U.M, false, M); gl.uniformMatrix3fv(U.N, false, R); const q = this.canvas.width / this.W, F = this.foro; gl.uniform4f(U.F, F ? (F.x + F.w / 2) * q : 0, F ? this.canvas.height - (F.y + F.h / 2) * q : 0, F ? (F.w / 2) * q : 0, F ? (F.h / 2) * q : 0); gl.uniform1f(U.FR, F ? F.r * q : 0); gl.uniform1f(U.FZ, D);
    const primo = i0 * LATI * 6, quanti = Math.max(0, Math.min(this.nIdx, i1 * LATI * 6) - primo);
    if (this.ombra) { gl.uniform1f(U.OM, 1); gl.uniform3fv(U.C, this.ombra); gl.uniform3f(U.O, 0.055 * k, -0.075, 0.02); gl.disable(gl.DEPTH_TEST); gl.drawElements(gl.TRIANGLES, quanti, gl.UNSIGNED_SHORT, primo * 2); gl.enable(gl.DEPTH_TEST); }
    gl.uniform1f(U.OM, 0); gl.uniform3fv(U.C, this.colore); gl.uniform3f(U.O, 0, 0, 0); gl.drawElements(gl.TRIANGLES, quanti, gl.UNSIGNED_SHORT, primo * 2);
  }
}
const CS = Array.from({ length: LATI }, (_, j) => Math.cos((j / LATI) * Math.PI * 2)), SN = Array.from({ length: LATI }, (_, j) => Math.sin((j / LATI) * Math.PI * 2));
