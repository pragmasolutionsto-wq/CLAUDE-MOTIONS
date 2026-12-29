// Ecocardiogramma in tempo reale (WebGL2, nessuna libreria): taglia il volume di un cuore vero (cuore-eco.bin) dove punta la sonda, con lo stesso battito di cuore3d.ts.
// Volume ricavato da BodyParts3D 4.0, © The Database Center for Life Science, CC BY 4.0 (credito obbligatorio nel footer). Riusabile per altri cardiologi.
import { DEFORMA } from './cuore3d';
type V3 = [number, number, number];
const V = { piu: (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], per: (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k], dot: (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], uno: (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
const AX: V3 = [0.4736, -0.3423, 0.8115], MI: V3 = [0.633, -0.588, -2.086];
export type Sonda = { p: V3; d: V3; l: V3; prof: number };
const orto = (l: V3, d: V3) => V.uno(V.piu(l, d, -V.dot(l, d)));
/** le tre finestre classiche: dall'apice (quattro camere), dallo sterno in lungo, dallo sterno di traverso */
export const FINESTRE: Record<'quattro' | 'lungo' | 'corto', Sonda> = (() => {
  const p1: V3 = [5.0, -4.0, 5.3], d1 = V.uno(V.piu([-1.0, 0.45, -1.2], p1, -1)); const p2: V3 = [0.35, 1.0, 6.4], d2 = V.uno(V.piu([1.0, -0.2, -1.0], p2, -1)); const c = V.piu(MI, AX, 3.0), su = orto([-0.35, 0.55, 1], AX), p3 = V.piu(c, su, 5.6);
  return { quattro: { p: p1, d: d1, l: orto([3.31, -0.04, -2.5], d1), prof: 12.4 }, lungo: { p: p2, d: d2, l: orto([-4.4, 5.2, -4], d2), prof: 11.2 }, corto: { p: p3, d: V.per(su, -1), l: V.uno(V.cross(su, AX)), prof: 10.2 } };
})();
/** ruota la sonda sul suo asse (rot) e la inclina (inc), in gradi */
export const muovi = (s: Sonda, rot: number, inc: number): Sonda => { const R = (rot * Math.PI) / 180, I = (inc * Math.PI) / 180, n = V.cross(s.d, s.l); const l = V.uno(V.piu(V.per(s.l, Math.cos(R)), n, Math.sin(R))), n2 = V.cross(s.d, l); return { p: s.p, d: V.uno(V.piu(V.per(s.d, Math.cos(I)), n2, Math.sin(I))), l, prof: s.prof }; };
export const mescola = (a: Sonda, b: Sonda, t: number): Sonda => { const m = (x: V3, y: V3): V3 => [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]; const d = V.uno(m(a.d, b.d)); return { p: m(a.p, b.p), d, l: orto(m(a.l, b.l), d), prof: a.prof + (b.prof - a.prof) * t }; };
export const APERTO = 0.66;

const FS = `#version 300 es
precision highp float;precision highp sampler3D;out vec4 o;uniform vec2 R;uniform float T;uniform sampler3D X;uniform vec3 P,D,L,lo,hi;uniform float prof,col,perde;
${DEFORMA}
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
vec3 inv(vec3 q){vec3 p=q;for(int i=0;i<4;i++)p=q-(deforma(p,0.)-p);return p;}
vec3 lem(vec3 p,vec3 C){vec3 a=p-C;float h=dot(a,AX),ch=1.-B.z;vec3 r=a-AX*h;float f=(h+.4*(1.-ch)+.35*ch)/(2.6*(1.-ch)+1.2*ch);if(f<0.||f>1.05||length(r)>2.1)return p;float k=mix(1.,mix(1.,.2,pow(f,.8)),ch);r/=k;if(length(r)>2.3)return vec3(99.);return C+AX*(f*2.6-.4)+r;}
vec3 vol(vec3 p){return texture(X,(p-lo)/(hi-lo)).rgb;}
void main(){
  vec2 u=vec2((gl_FragCoord.x-.5*R.x)/R.y,1.-gl_FragCoord.y/R.y);u.y-=.035;u*=1.09;float z=length(u),an=atan(u.x,u.y);float A=${APERTO.toFixed(2)};
  float dentro=smoothstep(A+.004,A-.004,abs(an))*smoothstep(1.003,.997,z)*smoothstep(.028,.034,z);if(dentro<.001){o=vec4(.018,.024,.036,1.);return;}
  float dep=z*prof;vec3 dir=D*cos(an)+L*sin(an),q=P+dir*dep;vec3 p=inv(q);vec3 t=vol(p);bool f=any(lessThan(p,lo))||any(greaterThan(p,hi));
  float S=(t.r*2.-1.)*.9,fu=f?1.:smoothstep(.25,.75,t.b);if(f)S=.9;
  float g1=(vol(inv(q+dir*.16)).r-vol(inv(q-dir*.16)).r)*2.*.9/.32;if(f)g1=0.;
  float G=.6;{vec3 pm=p.x<-1.2?lem(p,TR):lem(p,MI);G=(vol(pm).g*2.-1.)*.6*mix(1.,.62,1.-B.z);if(f||pm.x>50.)G=.6;}
  float gr=vn(vec2(z*230.,an*(60.+160.*z)))*.6+vn(vec2(z*120.+p.x*2.,an*(38.+70.*z)+p.y*2.))*.55;gr=pow(gr,1.7);float gf=vn(vec2(z*300.+T*13.,an*150.-T*9.));
  float mus=smoothstep(.07,-.07,S);float b=mus*(.15+.62*gr);b+=smoothstep(.17,.0,abs(S))*abs(g1)*(.38+.55*gr)*(1.-.35*fu);
  b=max(b,smoothstep(.10,-.03,G)*(.55+.55*gr)*(1.-fu));
  float amb=(.10+.26*gr)*(.55+.45*vn(vec2(z*9.,an*6.)))*mix(1.,.55,smoothstep(.55,1.,z));b=mix(b,max(amb,b*.55),fu);b+=smoothstep(.32,.05,abs(S-.05))*fu*.42*(.5+.7*gr)*smoothstep(.35,.6,z);
  b+=(1.-mus)*(1.-fu)*(.018+.05*gf*gr);b*=.72+.5*smoothstep(0.,.45,z);b*=1.-.28*smoothstep(A*.75,A,abs(an));b+=smoothstep(.10,.03,z)*(.35+.4*gr);b*=.90+.14*gf;
  b=1.-exp(-b*1.75);vec3 c=vec3(b*.95,b*.985,b*1.03);
  if(col>.01){float sang=(1.-mus)*(1.-fu)*smoothstep(.02,.12,S);vec3 v=vec3(0.);float w=0.,tu=0.;
    {vec3 a=p-MI;float h=dot(a,AX),r=length(a-AX*h);float k=exp(-r*r/(.7+.12*max(h,0.)))*smoothstep(-1.4,-.2,h)*smoothstep(4.6,2.6,h)*B.z;v+=AX*k;w+=k;}
    {vec3 a=p-TR;float h=dot(a,AX),r=length(a-AX*h);float k=exp(-r*r/1.1)*smoothstep(-1.4,-.2,h)*smoothstep(3.6,1.8,h)*B.z*.8;v+=AX*k;w+=k;}
    {vec3 e=AO-vec3(1.7,-.6,1.1);float l=length(e);e/=l;vec3 a=p-vec3(1.7,-.6,1.1);float h=dot(a,e),r=length(a-e*h);float k=exp(-r*r/.75)*smoothstep(-.6,.6,h)*smoothstep(l+2.4,l+.6,h)*B.w*1.15;v+=e*k;w+=k;}
    {vec3 e=normalize(vec3(-.30,.62,-.72));vec3 a=p-(MI+AX*.15);float h=dot(a,e),r=length(a-e*h);float k=exp(-r*r/(.10+.20*max(h,0.)))*smoothstep(-.1,.25,h)*smoothstep(4.4,3.,h)*smoothstep(.12,.4,B.x)*(1.-B.z)*perde*1.5;v+=e*k;w+=k;tu+=k;}
    float vel=-dot(v,dir);float am=clamp(w,0.,1.)*sang*col;float mo=vn(vec2(z*60.,an*46.)+T*vec2(3.,2.));vec3 ro=mix(vec3(.55,.02,.02),vec3(1.,.72,.10),clamp(vel*.9-.15+mo*.3,0.,1.)),bl=mix(vec3(.02,.08,.55),vec3(.25,.85,1.),clamp(-vel*.9-.15+mo*.3,0.,1.));vec3 k=vel>0.?ro:bl;k=mix(k,mo>.52?vec3(1.,.85,.15):mo>.4?vec3(.15,.9,.55):vec3(.1,.4,1.),clamp(tu*1.3,0.,.9));c=mix(c,k,smoothstep(.16,.42,am*(.7+.6*mo)));}
  o=vec4(mix(vec3(.018,.024,.036),c,dentro),1.);}`;

export type Volume = { n: V3; lo: V3; hi: V3; dati: Uint8Array };
export const caricaVolume = async (url: string): Promise<Volume> => {
  const r = await fetch(url); if (!r.ok) throw new Error('volume'); const b = await new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); const B = new Uint8Array(b, 4 + n), [X, Y, Z] = h.n, N = X * Y * Z, d = new Uint8Array(N * 4);
  for (let c = 0; c < 3; c++) for (let i = 0, v = 0; i < N; i++) { if (i % X === 0) v = 0; v = (v + B[c * N + i]) & 255; d[i * 4 + c] = v; } return { n: h.n, lo: h.lo, hi: h.hi, dati: d };
};
export class Eco {
  private gl: WebGL2RenderingContext; private U: Record<string, WebGLUniformLocation | null> = {}; private t0 = performance.now(); private lento = 0; private scala = 1; sonda: Sonda = FINESTRE.quattro; colore = 0; perde = 0;
  constructor(private c: HTMLCanvasElement, private v: Volume) {
    const gl = (this.gl = c.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true })!); if (!gl) throw new Error('webgl2'); const sh = (t: number, s: string) => { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x) || 'shader'); return x; };
    const p = gl.createProgram()!; gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.bindAttribLocation(p, 0, 'a'); const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['R', 'T', 'P', 'D', 'L', 'lo', 'hi', 'prof', 'col', 'perde', 'B', 'Q']) this.U[n] = gl.getUniformLocation(p, n); gl.bindTexture(gl.TEXTURE_3D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, v.n[0], v.n[1], v.n[2], 0, gl.RGBA, gl.UNSIGNED_BYTE, v.dati); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.CLAMP_TO_EDGE); this.misura();
  }
  misura() { const c = this.c; if (!c.clientWidth) return; const q = Math.min(devicePixelRatio, 1.5, Math.sqrt(6.5e5 / (c.clientWidth * c.clientHeight))) * this.scala; c.width = Math.round(c.clientWidth * q); c.height = Math.round(c.clientHeight * q); this.gl.viewport(0, 0, c.width, c.height); }
  /** dove cade sullo schermo (0-1, 0-1) un punto del cuore visto da questa sonda, e quanto è fuori dal piano (cm) */
  dove(q: V3) { const s = this.sonda, a = V.piu(q, s.p, -1), x = V.dot(a, s.l), y = V.dot(a, s.d), z = Math.abs(V.dot(a, V.cross(s.d, s.l))); const k = 1 / (s.prof * 1.09), h = this.c.clientHeight, w = this.c.clientWidth; return { x: (w * 0.5 + x * k * h) / w, y: y * k + 0.035, z }; }
  disegna(b: { sv: number; sa: number; am: number; au: number }, Q: { forza: number; dil: number; spes: number }, ms = 16) {
    if (!this.c.width || !this.c.clientWidth) return; if (ms > 55) this.lento++; else this.lento = Math.max(0, this.lento - 1); if (this.lento > 10 && this.scala > 0.5) { this.scala *= 0.8; this.lento = 0; this.misura(); }
    const { gl, U, sonda: s, v } = this; gl.uniform2f(U.R, this.c.width, this.c.height); gl.uniform1f(U.T, ((performance.now() - this.t0) / 1000) % 300); gl.uniform3f(U.P, ...s.p); gl.uniform3f(U.D, ...s.d); gl.uniform3f(U.L, ...s.l); gl.uniform3f(U.lo, ...v.lo); gl.uniform3f(U.hi, ...v.hi); gl.uniform1f(U.prof, s.prof); gl.uniform1f(U.col, this.colore); gl.uniform1f(U.perde, this.perde); gl.uniform4f(U.B, b.sv, b.sa, b.am, b.au); gl.uniform4f(U.Q, Q.forza, Q.dil, Q.spes, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
