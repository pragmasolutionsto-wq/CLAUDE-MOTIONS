// Sala del museo in WebGL2, senza librerie: una parete, un quadro in cornice e lo sguardo di chi li guarda.
// Le malattie agiscono su tutta la scena (parete compresa), non solo sulla tela. Riusabile: basta un'immagine.
export interface Vista { giallo: number; opaco: number; blu: number; glaucoma: number; macula: number; diabete: number; distacco: number; miopia: number }
export const SANA: Vista = { giallo: 0, opaco: 0, blu: 0, glaucoma: 0, macula: 0, diabete: 0, distacco: 0, miopia: 0 };
export interface Riq { x: number; y: number; w: number; h: number }

const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D uA, uB; uniform float uMix; uniform vec2 uRes; uniform vec4 uQ; uniform float uCor; uniform vec3 uMuro, uTerra; uniform float uSuolo;
uniform vec4 uTa, uTb; // ritaglio: scala xy, offset xy
uniform float uPieno, uTex, uTempo, uS; uniform vec2 uOcchio; uniform vec3 uLente;
uniform float giallo, opaco, blu, glaucoma, macula, diabete, distacco, miopia;
out vec4 col;
float h2(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y); }
float fb(vec2 p){ return n2(p)*.55+n2(p*2.1+7.)*.3+n2(p*4.3+3.)*.15; }
float riq(vec2 p, vec4 q, float s){ vec2 a = p-q.xy, b = q.xy+q.zw-p; float d = min(min(a.x,a.y),min(b.x,b.y)); return smoothstep(-s,s,d); }
vec3 tela(vec2 uv, float r){ float lod = max(0., log2(max(r,.001)*uTex*1.1)); vec2 c = clamp(uv,0.,1.); return mix(textureLod(uA, c*uTa.xy+uTa.zw, lod).rgb, textureLod(uB, c*uTb.xy+uTb.zw, lod).rgb, uMix); }
// la scena vista in un punto, con un raggio di sfocatura in pixel
vec3 punto(vec2 p, float r){
  if (uPieno > .5) return tela((p-uQ.xy)/uQ.zw, r/uQ.w);
  float s = max(.75, r); vec3 c = uMuro;
  if (uSuolo > 0.) { float g = uRes.y - uSuolo; c = mix(c, uTerra, smoothstep(-s,s,p.y-g)); c = mix(c, uMuro*1.12, smoothstep(-s,s,p.y-g+7.*uS)*(1.-smoothstep(-s,s,p.y-g))); }
  if (uCor > 0.) {
    vec4 f = vec4(uQ.xy-uCor, uQ.zw+uCor*2.);
    c *= 1. - .34*riq(p, vec4(f.xy+vec2(uCor*.25,uCor*.7), f.zw), max(s, uCor*1.1));
    c = mix(c, vec3(.16,.115,.085), riq(p,f,s)); c = mix(c, vec3(.27,.2,.145), riq(p, vec4(f.xy+uCor*.3, f.zw-uCor*.6), s)); c = mix(c, vec3(.71,.56,.31), riq(p, vec4(uQ.xy-uCor*.22, uQ.zw+uCor*.44), s));
  }
  vec2 uv = (p-uQ.xy)/uQ.zw; return mix(c, tela(uv, r/uQ.w), riq(p, uQ, s));
}
vec3 scena(vec2 p, float r){
  if (r < .8) return punto(p, 0.);
  vec3 c = punto(p, r*.5)*2.; float w = 2.;
  for (int i=0;i<11;i++){ float a = float(i)*2.39996, d = sqrt((float(i)+.5)/11.)*r; c += punto(p+vec2(cos(a),sin(a))*d, r*.42); w += 1.; }
  return c/w;
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y); float U = min(uRes.x, uRes.y);
  float sano = uLente.z > 0. ? 1.-smoothstep(uLente.z-1.5, uLente.z+1.5, distance(p,uLente.xy)) : 0.;
  vec2 g = (p-uOcchio)/U; float d = length(g); vec2 q = p; float r = 0.;
  // macula: le linee si piegano attorno al centro
  if (macula > 0.) { float R = .1+.17*macula, k = exp(-pow(d/(R*1.7),2.)); vec2 o = vec2(fb(g*9.+4.)-.5, fb(g*9.+19.)-.5); q += (o*.13 + g*.22)*k*macula*U; r += k*macula*U*.012; }
  // retinopatia: zone sfocate
  float zone = 0.; if (diabete > 0.) { zone = smoothstep(.5,.66, fb(g*3.2+vec2(uTempo*.012,3.)))*diabete; r += zone*U*.02 + diabete*U*.0025; }
  r += miopia*U*.017 + opaco*U*.0095;
  // glaucoma: i lati si perdono, ad arco
  float perso = 0.; if (glaucoma > 0.) { float ang = atan(g.y,g.x); float arco = .16*sin(ang*2.+.6)+.12*(fb(g*4.+2.)-.5)*2.; float dentro = mix(.86,.2,glaucoma); perso = smoothstep(dentro, dentro+.3, d+arco*(1.-.55*glaucoma)); perso = max(perso, smoothstep(.02,.1,g.y*-1.)*smoothstep(.12,.2,d)*(1.-smoothstep(.34,.46,d))*smoothstep(.15,.6,glaucoma)*.8*mix(.35,1.,smoothstep(-.3,.15,g.x))); r += perso*U*.05; }
  r *= 1.-sano; q = mix(q, p, sano);
  vec3 c = scena(q, r), netto = c;
  if (opaco > 0. || giallo > 0. || blu > 0.) {
    if (opaco > .02) { c = mix(c, punto(q+vec2(.014,.007)*U*opaco, r*.8), .32*opaco); vec3 v = punto(q, U*.11); float l = dot(v,vec3(.3,.6,.1)); c = mix(c, vec3(l)*vec3(1.02,1.,.95)+.05, .34*opaco); }
    c = mix(c, c*vec3(1.02,.84,.42)+vec3(.02,.008,0.), min(1.,giallo*1.7)*.85);
    float tardo = smoothstep(.45,1.,giallo); float L = dot(c,vec3(.35,.55,.1)); c = mix(c, mix(vec3(L),c,.75)*vec3(1.04,.64,.42)*.92+vec3(.05,.014,0.), tardo);
    c = mix(c, c*vec3(.66,.88,1.12)+vec3(.0,.035,.12), blu);
  }
  if (glaucoma > 0.) { float L = dot(c,vec3(.3,.6,.1)); c = mix(c, vec3(L)*vec3(.46,.48,.52)+.045, perso*.93); }
  if (macula > 0.) { float R = .05+.17*macula; float o = d+(fb(g*7.+uTempo*.02)-.5)*.09; float m = (1.-smoothstep(R*.45,R*1.15,o))*smoothstep(0.,.25,macula); float L = dot(c,vec3(.3,.6,.1)); c = mix(c, vec3(.17,.165,.18)+L*.1, m*.95); }
  if (diabete > 0.) { vec2 w = g*4.2+vec2(sin(uTempo*.11)*.25, uTempo*.03); float b = fb(w*1.3+31.); float T = mix(.8,.56,diabete); float m = smoothstep(T,T+.07,b)*smoothstep(.02,.09,d); c = mix(c, vec3(.105,.06,.062), m*.9); float fil = smoothstep(.02,.0,abs(fb(g*2.6+vec2(9.,uTempo*.02))-.5))*smoothstep(.5,.62,fb(g*1.7+50.)); c = mix(c, vec3(.16,.08,.08), fil*.5*diabete); }
  if (distacco > 0.) { vec2 s = p/uRes; float o = (fb(vec2(s.x*3.,uTempo*.05))-.5)*.16; float e = dot(s-vec2(1.,0.), normalize(vec2(-.62,.78))) + o; float L = mix(-.05,.74,distacco); float m = 1.-smoothstep(L-.09,L+.03,e); c = mix(c, vec3(.055,.06,.085), m*.965);
    for (int i=0;i<16;i++){ float f=float(i); vec2 k = vec2(h2(vec2(f,1.7)),h2(vec2(3.1,f))); k += vec2(sin(uTempo*.21+f*1.9)*.02, cos(uTempo*.17+f)*.02) + (uOcchio/uRes-.5)*.12; float z = (.0024+.0055*h2(vec2(f,9.)))*U; c = mix(c, vec3(.07), (1.-smoothstep(z*.5,z*1.5,distance(p,k*uRes)))*.75*smoothstep(0.,.3,distacco)); }
    float lampo = pow(max(0.,sin(uTempo*.7)),14.); vec2 a = (s-vec2(-.04,.5))*vec2(uRes.x/uRes.y,1.); float ar = smoothstep(.02,.0,abs(length(a*vec2(1.,.6))-.16)); c += vec3(.55,.62,.75)*ar*lampo*.55*distacco; }
  c = mix(c, punto(p,0.), sano);
  if (uLente.z > 0.) c = mix(c, vec3(1.), smoothstep(2.6*uS,1.2*uS,abs(distance(p,uLente.xy)-uLente.z)));
  col = vec4(c,1.);
}`;

export class Sala {
  gl: WebGL2RenderingContext; prog: WebGLProgram; u: Record<string, WebGLUniformLocation | null> = {}; tex = new Map<string, { t: WebGLTexture; w: number; h: number }>();
  dpr = 1; W = 0; H = 0; a = ''; b = ''; mix = 1; vista: Vista = { ...SANA }; occhio = { x: 0.5, y: 0.5 }; lente = { x: 0, y: 0, r: 0 }; riquadro: Riq = { x: 0, y: 0, w: 1, h: 1 }; cornice = 0; suolo = 0; qualita = 1; private lenti = 0; private prima = 0; tempo = 0; ritaglia = false;
  constructor(public canvas: HTMLCanvasElement, public muro: [number, number, number], public terra: [number, number, number]) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) throw new Error('webgl2'); this.gl = gl;
    const sh = (t: number, s: string) => { const o = gl.createShader(t)!; gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) || 'shader'); return o; };
    this.prog = gl.createProgram()!; gl.attachShader(this.prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(this.prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(this.prog); if (!gl.getProgramParameter(this.prog, gl.LINK_STATUS)) throw new Error('link');
    gl.useProgram(this.prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(this.prog, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    const n = gl.getProgramParameter(this.prog, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(this.prog, i)!.name; this.u[k] = gl.getUniformLocation(this.prog, k); }
    this.misura();
  }
  misura(max = 1.5) { const W = this.canvas.clientWidth, H = this.canvas.clientHeight; if (!W || !H) return; this.dpr = Math.min(devicePixelRatio || 1, max) * this.qualita; this.W = W; this.H = H; const w = Math.round(W * this.dpr), h = Math.round(H * this.dpr); if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; } }
  async carica(id: string, src: string) {
    if (this.tex.has(id)) return; const im = new Image(); im.src = src; await im.decode(); const gl = this.gl, S = im.naturalWidth > 1000 ? 2048 : 1024;
    const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, S, S);
    const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.tex.set(id, { t, w: im.naturalWidth, h: im.naturalHeight });
  }
  mostra(id: string) { if (id === this.b || !this.tex.has(id)) return; this.a = this.b || id; this.b = id; this.mix = this.a === id ? 1 : 0; }
  private taglio(id: string): number[] { const T = this.tex.get(id)!, q = this.riquadro; if (!this.ritaglia) return [1, 1, 0, 0]; const k = q.w / q.h / (T.w / T.h); return k > 1 ? [1, 1 / k, 0, (1 - 1 / k) * 0.42] : [k, 1, (1 - k) / 2, 0]; }
  disegna() {
    const { gl, u, vista: v } = this; if (!this.b || !this.W) return; const ora = performance.now(), passo = ora - this.prima; this.prima = ora; // telefoni lenti: meno pixel
    if (passo < 400) { this.lenti = passo > 42 ? this.lenti + 1 : Math.max(0, this.lenti - 0.5); if (this.lenti > 8 && this.qualita > 0.5) { this.qualita *= 0.75; this.lenti = 0; this.misura(); } } const D = this.dpr; const A = this.tex.get(this.a)!, B = this.tex.get(this.b)!; gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.t); gl.uniform1i(u.uA, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.t); gl.uniform1i(u.uB, 1); gl.activeTexture(gl.TEXTURE0);
    const q = this.riquadro, m = this.mix; gl.uniform1f(u.uPieno, q.x <= 0 && q.y <= 0 && q.x + q.w >= this.W && q.y + q.h >= this.H ? 1 : 0); gl.uniform1f(u.uMix, m * m * (3 - 2 * m)); gl.uniform2f(u.uRes, this.canvas.width, this.canvas.height); gl.uniform4f(u.uQ, q.x * D, q.y * D, q.w * D, q.h * D); gl.uniform1f(u.uCor, this.cornice * D); gl.uniform3fv(u.uMuro, this.muro); gl.uniform3fv(u.uTerra, this.terra); gl.uniform1f(u.uSuolo, this.suolo * D);
    gl.uniform4fv(u.uTa, this.taglio(this.a)); gl.uniform4fv(u.uTb, this.taglio(this.b)); gl.uniform1f(u.uTex, B.w > 1000 ? 2048 : 1024); gl.uniform1f(u.uTempo, this.tempo); gl.uniform1f(u.uS, D); gl.uniform2f(u.uOcchio, this.occhio.x * this.canvas.width, this.occhio.y * this.canvas.height); gl.uniform3f(u.uLente, this.lente.x * D, this.lente.y * D, this.lente.r * D);
    for (const k of Object.keys(v) as (keyof Vista)[]) gl.uniform1f(u[k], v[k]); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
