// Confronto dei nei a due schermi (WebGL2, tutto generato dal codice): la stessa zona di pelle un anno fa e oggi. Un neo solo è cambiato; `zoom` porta tutti e due gli schermi su quel neo, come al videodermatoscopio.
const N = 20;
const FS = `#version 300 es
precision highp float;out vec4 O;uniform vec2 R;uniform float z,gap,T;uniform vec4 M[${N}];uniform int K;uniform vec2 fc;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*no(p);p=p*2.03+7.1;a*=.5;}return s;}
vec3 vo(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,c=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=vec2(h1(i+g),h1(i+g+17.3))*.8+.1;float d=length(g+o-f);if(d<a){c=a;a=d;id=h1(i+g+3.7);}else if(d<c)c=d;}return vec3(a,c-a,id);}
void main(){vec2 f=gl_FragCoord.xy;float w=(R.x-gap)*.5;float pn=step(w+gap*.5,f.x);f.x-=pn*(w+gap);if(f.x<0.||f.x>w){O=vec4(1.);return;}
 vec2 v=(f-.5*vec2(w,R.y))/R.y;float sc=mix(1.,.115,z);vec2 q=v*sc+fc*z;
 float px=sc/R.y;
 vec3 c=mix(vec3(.90,.70,.60),vec3(.93,.76,.67),fb(q*3.));c*=.93+.1*fb(q*1.3+4.)-.10*dot(v,v);
 vec3 k=vo(q*62.);vec3 k2=vo(q*23.+3.);if(z>.3){vec3 k3=vo(q*260.+vec2(no(q*90.),no(q*90.+5.))*2.);k.y=mix(k.y,min(k.y,k3.y*1.6),smoothstep(.3,1.,z));}float hh=smoothstep(0.,.25,k.y)*.5+smoothstep(0.,.18,k2.y);float g=dFdx(hh)*.7+dFdy(hh)*.7;c+=clamp(g*.16*mix(.55,1.3,z),-.07,.07);c=mix(c,c*vec3(1.03,.93,.90),.5*fb(q*19.));
 for(int i=0;i<${N};i++){vec4 m=M[i];float ch=i==K?pn:0.;vec2 d=q-m.xy;float r=m.z*(1.+.5*ch);if(length(d)>r*2.4)continue;float a=atan(d.y,d.x);float ir=1.+(.10+.10*ch)*sin(a*2.+m.w*9.)+(.04+.10*ch)*sin(a*3.+m.w*21.)+(.02+.045*ch)*sin(a*7.+m.w*5.)+.05*ch*sin(a*11.+2.)+.05*(no(d/r*3.+m.w*50.)-.5);
  d+=ch*r*vec2(.12,-.08);float l=length(d)/(r*ir);float e=mix(.24,.15,ch)+px/r;float mk=smoothstep(1.+e,1.-e,l);
  vec2 dq=d/r+.12*vec2(no(d/r*5.),no(d/r*5.+9.));float nt=smoothstep(.0,.3,vo(dq*mix(8.,10.,ch)+m.w*30.).y);nt=mix(1.,nt,smoothstep(.2,.6,no(d/r*2.+m.w*8.)));vec3 b=mix(vec3(.50,.29,.18),vec3(.70,.47,.33),fract(m.w*7.3));b=mix(b,b*.72,smoothstep(.8,.1,l)*.6);b=mix(b*.72,b*1.06,mix(.6,nt,.35+.65*z));
  if(ch>.5){float dk=smoothstep(.36,.72,fb(d/r*1.7+m.w*13.)+.18*dot(d/r,vec2(.6,.5)));b=mix(b,vec3(.20,.12,.10),dk*.85);b=mix(b,vec3(.47,.42,.45),smoothstep(.52,.72,fb(d/r*1.9+31.))*.55);}
  float lu=clamp(dot(d/r,vec2(-.5,.6)),-1.,1.)*.05;c=mix(c,b+lu+(k.y-.2)*.05,mk*.93);}
 float vg=smoothstep(.72,.35,length(v*vec2(R.y/w*.62,1.)));c*=mix(1.,.72+.28*vg,.6);O=vec4(c,1.);}`;
export class Mappa {
  gl: WebGL2RenderingContext; m: number[][] = []; k = 0; z = 0; w = 0; h = 0; gap = 14; private u: Record<string, WebGLUniformLocation | null> = {};
  constructor(public canvas: HTMLCanvasElement) { const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true }); if (!gl) throw new Error('webgl2'); this.gl = gl; const p = gl.createProgram()!;
    for (const [t, src] of [[gl.VERTEX_SHADER, '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, FS]] as [number, string][]) { const s = gl.createShader(t)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader'); gl.attachShader(p, s); }
    gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); for (const n of ['R', 'z', 'gap', 'T', 'M', 'K', 'fc']) this.u[n] = gl.getUniformLocation(p, n); }
  misura() { const r = this.canvas.getBoundingClientRect(); if (!r.width) return; const d = Math.min(devicePixelRatio, 2); this.canvas.width = Math.round(r.width * d); this.canvas.height = Math.round(r.height * d); this.w = r.width; this.h = r.height; }
  /** larghezza di metà schermo in unità (altezza = 1) */
  get lar() { return (this.w - this.gap) / 2 / this.h; }
  semina(seme: number) { let s = seme * 7919 + 13; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; for (let i = 0; i < 9; i++) r(); this.m = []; const X = this.lar / 2 - 0.045; let g = 0;
    while (this.m.length < N && g++ < 4000) { const x = (r() * 2 - 1) * X, y = (r() * 2 - 1) * 0.44, q = 0.009 + 0.011 * r() * r(); if (this.m.every((a) => Math.hypot(a[0] - x, a[1] - y) > 0.075)) this.m.push([x, y, q, r()]); } while (this.m.length < N) this.m.push([9, 9, 0.01, 0]);
    const c = this.m.map((a, i) => [Math.hypot(a[0] / X, a[1] / 0.44), i]).filter((a) => a[0] < 0.8 && this.m.every((b, j) => j === a[1] || Math.hypot(b[0] - this.m[a[1]][0], b[1] - this.m[a[1]][1]) > 0.098)); if (!c.length) return this.semina(seme + 101); this.k = c[Math.floor(r() * c.length)][1]; this.m[this.k][2] = 0.0135; this.z = 0; }
  disegna() { const gl = this.gl, u = this.u, W = this.canvas.width; gl.viewport(0, 0, W, this.canvas.height); gl.uniform2f(u.R, W, this.canvas.height); gl.uniform1f(u.z, this.z); gl.uniform1f(u.gap, (this.gap * W) / this.w); gl.uniform4fv(u.M, this.m.flat()); gl.uniform1i(u.K, this.k); gl.uniform2f(u.fc, this.m[this.k][0], this.m[this.k][1]); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  /** neo più vicino a un punto in pixel CSS del canvas: indice, schermo, distanza in px */
  tocca(x: number, y: number) { const w = (this.w - this.gap) / 2, p = x > w + this.gap / 2 ? 1 : 0, lx = (x - p * (w + this.gap) - w / 2) / this.h, ly = (this.h / 2 - y) / this.h; let i = -1, d = 1e9; this.m.forEach((a, j) => { const e = Math.hypot(a[0] - lx, a[1] - ly); if (e < d) { d = e; i = j; } }); return { i, p, d: d * this.h }; }
  punto(i: number, p: number) { const w = (this.w - this.gap) / 2; return [p * (w + this.gap) + w / 2 + this.m[i][0] * this.h, this.h / 2 - this.m[i][1] * this.h]; }
}
