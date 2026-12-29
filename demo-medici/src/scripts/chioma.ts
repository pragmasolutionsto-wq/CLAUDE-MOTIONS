// Motore "chioma": una testa da manichino con migliaia di capelli in 3D (three.js, tutto generato dal codice: nessun modello, nessun credito).
// Ogni capello è una curva pettinata una volta sola sul processore e salvata in una texture; lo shader la accorcia, la assottiglia, la fa cadere o la porta sul profilo del marchio.
// Unità: circa mezza testa = 1. az = 0 si vede da dietro, 180 da davanti. Stato in BASE.
import * as THREE from 'three';
export const BASE = { az: 0, el: 6, dist: 7.4, tx: 0, ty: -0.35, ox: 0, oy: 0, marchio: 0, mx: 0, my: 0, ms: 1, corti: 0, fase: 0, eff: 0, area: 0, uomo: 0, donna: 0, vento: 0.5, testa: 1, luce: 1, sparsi: 0, r: 0.055, g: 0.033, b: 0.028 };
export type StatoC = typeof BASE;
export const COLORI: Record<string, [number, number, number]> = { neri: [0.03, 0.024, 0.026], castani: [0.13, 0.06, 0.032], biondi: [0.62, 0.42, 0.2], rossi: [0.42, 0.13, 0.045], grigi: [0.52, 0.52, 0.54] };
export type VistaC = { c: HTMLCanvasElement; x: CanvasRenderingContext2D; s: StatoC; w: number; h: number };
// contorni del marchio (sinistro e destro), ricampionati per lunghezza
const SX = [0.026,0.993,0.039,0.95,0.055,0.907,0.068,0.863,0.08,0.819,0.089,0.774,0.096,0.728,0.1,0.682,0.1,0.636,0.097,0.59,0.091,0.545,0.081,0.5,0.068,0.456,0.051,0.413,0.031,0.372,0.008,0.331,-0.017,0.293,-0.045,0.256,-0.075,0.221,-0.105,0.187,-0.137,0.153,-0.168,0.119,-0.199,0.085,-0.228,0.049,-0.255,0.012,-0.281,-0.026,-0.305,-0.066,-0.326,-0.106,-0.345,-0.148,-0.363,-0.191,-0.377,-0.235,-0.389,-0.279,-0.398,-0.324,-0.404,-0.37,-0.408,-0.416,-0.409,-0.462,-0.407,-0.508,-0.402,-0.554,-0.395,-0.599,-0.386,-0.644,-0.375,-0.689,-0.361,-0.733,-0.346,-0.776,-0.329,-0.819,-0.31,-0.861,-0.285,-0.9,-0.256,-0.936,-0.224,-0.968,-0.187,-0.996], DX = [0.026,0.993,0.068,0.96,0.106,0.921,0.139,0.878,0.167,0.831,0.19,0.782,0.208,0.731,0.223,0.679,0.233,0.626,0.241,0.572,0.254,0.52,0.278,0.472,0.312,0.429,0.351,0.392,0.394,0.359,0.425,0.316,0.399,0.271,0.365,0.229,0.364,0.177,0.394,0.132,0.389,0.083,0.391,0.04,0.389,-0.01,0.372,-0.06,0.376,-0.114,0.367,-0.167,0.333,-0.208,0.283,-0.228,0.229,-0.235,0.175,-0.233,0.121,-0.231,0.067,-0.236,0.015,-0.251,-0.034,-0.273,-0.079,-0.304,-0.119,-0.341,-0.155,-0.381,-0.187,-0.425,-0.214,-0.471,-0.236,-0.521,-0.251,-0.573,-0.259,-0.627,-0.261,-0.681,-0.256,-0.735,-0.246,-0.788,-0.234,-0.841,-0.219,-0.893,-0.202,-0.944,-0.187,-0.996];
const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = (a: number, b: number, v: number) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); }, gs = (v: number, s: number) => Math.exp(-(v * v) / (s * s));
type V3 = [number, number, number]; const norma = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/** raggio della testa lungo una direzione (viso verso +z) */
function raggio(nx: number, ny: number, nz: number) {
  const E = 2.35; let r = 1 / Math.pow(Math.pow(Math.abs(nx) / 0.755, E) + Math.pow(Math.abs(ny) / 0.99, E) + Math.pow(Math.abs(nz) / (nz < 0 ? 0.93 : 0.88), E), 1 / E); const ax = Math.abs(nx), giu = sm(0.1, -0.9, ny);
  r *= 1 - giu * (0.24 * ax + (nz < 0 ? 0.32 * -nz : 0)); if (nz > 0) { const f = nz * nz; r += f * (0.17 * gs(nx, 0.1 + 0.05 * sm(0, -0.3, ny)) * sm(0.12, -0.24, ny) * sm(-0.36, -0.26, ny) - 0.075 * gs(ax - 0.3, 0.15) * gs(ny - 0.02, 0.11) + 0.035 * gs(ny - 0.16, 0.08) * gs(nx, 0.5) + 0.05 * gs(nx, 0.17) * (gs(ny + 0.47, 0.045) + 0.9 * gs(ny + 0.56, 0.05)) - 0.02 * gs(nx, 0.2) * gs(ny + 0.65, 0.05) + 0.075 * gs(nx, 0.2) * gs(ny + 0.79, 0.11) + 0.03 * gs(ax - 0.42, 0.16) * gs(ny + 0.2, 0.14)); }
  return r;
}
// collo e spalle: anelli [y, rx, rz, cz]
const BUSTO = [[-0.5, 0.42, 0.44, -0.12], [-0.95, 0.4, 0.42, -0.13], [-1.25, 0.42, 0.42, -0.14], [-1.45, 0.52, 0.45, -0.13], [-1.6, 0.8, 0.5, -0.12], [-1.74, 1.2, 0.54, -0.1], [-1.92, 1.5, 0.56, -0.08], [-2.2, 1.64, 0.58, -0.05], [-2.7, 1.66, 0.6, 0], [-3.6, 1.6, 0.6, 0]];
const anello = (y: number) => { let i = 0; while (i < BUSTO.length - 2 && y < BUSTO[i + 1][0]) i++; const a = BUSTO[i], b = BUSTO[i + 1], t = sm(0, 1, (y - a[0]) / (b[0] - a[0])) * 0.5 + cl((y - a[0]) / (b[0] - a[0])) * 0.5; return [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * t); };
/** attaccatura dei capelli: altezza minima (in gradi) per ogni direzione, 0 = fronte, 180 = nuca */
const ATT = [[0, 37], [22, 36], [42, 37], [58, 24], [72, 4], [82, -6], [92, 10], [108, 2], [122, -14], [150, -27], [180, -30]];
const attacco = (f: number) => { let i = 0; while (i < ATT.length - 2 && f > ATT[i + 1][0]) i++; const [a, h] = ATT[i], [b, k] = ATT[i + 1]; return h + (k - h) * cl((f - a) / (b - a)); };

const VERT = `precision highp float; precision highp int; precision highp sampler2D;
in vec2 position; in float idx; in vec3 rad; in vec4 ca; uniform sampler2D tC, tM; uniform mat4 P, V, M; uniform vec2 ris; uniform float tempo, marchio, corti, fase, eff, area, uomo, donna, vento, pt, sparsi, larg; uniform vec3 trM;
out vec3 vT, vW; out float vS, vL, vF, vR, vMa; out float vO;
float ss(float a,float b,float v){return smoothstep(a,b,v);}
ivec2 cella(float i){int k=int(idx);return ivec2((k%32)*int(pt)+int(i),k/32);}
vec3 leggi(sampler2D t,float s){float f=clamp(s,0.,1.)*(pt-1.);float i=min(floor(f),pt-2.);return mix(texelFetch(t,cella(i),0).xyz,texelFetch(t,cella(i+1.),0).xyz,f-i);}
void main(){
  float u=position.x, lato=position.y; vec3 d=normalize(rad); float cade=0., sott=1., lung=1.;
  // telogen effluvium: cadono in modo diffuso
  float k=.62*eff; cade=max(cade,ss(0.,.07,k-ca.x));
  // areata: chiazze tonde che si allargano
  if(area>0.){vec3 c0=normalize(vec3(.42,.62,-.66)),c1=normalize(vec3(-.5,.25,-.83)),c2=normalize(vec3(.12,.05,-1.)),c3=normalize(vec3(-.35,.9,-.2)); float q=max(max(acos(clamp(dot(d,c0),-1.,1.))*-1.+area*.42,acos(clamp(dot(d,c1),-1.,1.))*-1.+(area-.3)*.42),max(acos(clamp(dot(d,c2),-1.,1.))*-1.+(area-.55)*.46,acos(clamp(dot(d,c3),-1.,1.))*-1.+(area-.75)*.6)); cade=max(cade,ss(-.012,.012,q+(ca.y-.5)*.03));}
  // androgenetica: il capello prima si assottiglia e si accorcia, poi manca
  float az=abs(d.x); if(uomo>0.){float ver=exp(-pow(acos(clamp(dot(d,normalize(vec3(0.,.84,-.54))),-1.,1.))/(.2+.42*uomo),2.)*1.6), tem=ss(.0,.55,d.z)*ss(.12,.42,az+.12*uomo)*ss(.35,.6,d.y), fr=ss(.05,.5,d.z)*ss(.4,.7,d.y), v=max(ver*ss(.12,.7,uomo),max(tem*ss(0.,.45,uomo),fr*ss(.45,1.,uomo))); v=max(v,ss(.62,.86,d.y)*ss(.6,1.,uomo)); float m=clamp(v*1.25,0.,1.); sott*=1.-.72*m; lung*=1.-.66*m; cade=max(cade,ss(0.,.08,m*.98-ca.x*.9-.06));}
  if(donna>0.){float v=exp(-pow(d.x/(.1+.42*donna),2.))*ss(.42,.72,d.y)*ss(.86,.66,d.z*step(0.,d.z)+.0)*donna; sott*=1.-.6*v; lung*=1.-.25*v; cade=max(cade,ss(0.,.08,v*.8-ca.x));}
  cade=max(cade,ss(0.,.05,sparsi-ca.z)); cade*=1.-marchio;
  float cort=mix(1.,.105+.05*ca.w,corti); float s=u*mix(1.,cort*lung*(1.-.22*ca.y),1.-marchio);
  vec3 a=leggi(tC,s), b=leggi(tC,min(1.,s+.02)), c=leggi(tC,max(0.,s-.02)); vec3 t=normalize(b-c+1e-5);
  float w=vento*s*s; a+=vec3(sin(tempo*.9+a.y*1.7+ca.x*2.),.15*sin(tempo*1.3+ca.y*6.),.6*cos(tempo*.7+a.y*1.3+ca.y*3.))*w*.05;
  vec3 pw=(M*vec4(a,1.)).xyz, tw=normalize(mat3(M)*t);
  // caduta: scende, si allarga e sparisce
  pw+=vec3((ca.y-.5)*1.4,-3.6*cade,(ca.w-.5)*1.2)*cade*cade; float via=step(.985,cade);
  // sul profilo del marchio
  float mm=ss(ca.w*.55,ca.w*.55+.45,marchio); vec3 l0=leggi(tM,u), l1=leggi(tM,min(1.,u+.02)), l2=leggi(tM,max(0.,u-.02)); vec3 lp=l0*trM.z+vec3(trM.xy,0.); lp.x+=sin(tempo*.8+u*4.+ca.x*1.5)*.012*vento*trM.z; vec3 lt=normalize(l1-l2+1e-5);
  vec3 arco=vec3(0.,.0,1.1)*sin(3.1416*mm); pw=mix(pw,lp,mm)+arco; tw=normalize(mix(tw,lt,mm)+1e-4);
  vec4 q0=V*vec4(pw,1.), q=P*q0, qt=P*(V*vec4(pw+tw*.02,1.)); vec2 e=normalize((qt.xy/qt.w-q.xy/q.w)*ris+1e-6); vec2 n=vec2(-e.y,e.x);
  float px=P[1][1]*ris.y*.5/q.w; float lw=larg*mix(sott,.62,mm)*(1.-.75*pow(u,3.))*(.75+.5*ca.z)*px*(1.-via); lw=max(lw,(1.-via)*.55); q.xy+=n*lato*lw/ris*2.*.5*q.w; if(via>.5)q=vec4(2.,2.,2.,1.);
  gl_Position=q; vT=tw; vW=pw; vS=s; vL=lato; vR=ca.x; vMa=mm; vO=clamp(.25+.75*ca.w*(.6+.4*ss(-.5,.9,d.y)),0.,1.); vF=fase>0.?(ca.z<.1?1.:ca.z<.12?.5:0.):0.;
}`;
const FRAG = `precision highp float; in vec3 vT,vW; in float vS,vL,vF,vR,vMa,vO; out vec4 o; uniform vec3 col, occhio, blu; uniform float fase, luce;
void main(){ vec3 T=normalize(vT), E=normalize(occhio-vW); vec3 L1=normalize(vec3(-.5,.9,.75)), L2=normalize(vec3(.9,.25,-.1)); 
  float d1=sqrt(max(0.,1.-pow(dot(T,L1),2.))), d2=sqrt(max(0.,1.-pow(dot(T,L2),2.))); vec3 H1=normalize(L1+E), H2=normalize(L2+E); float s1=sqrt(max(0.,1.-pow(dot(T,H1)+.06+(vR-.5)*.09,2.))), s2=sqrt(max(0.,1.-pow(dot(T,H1)-.1+(vO-.5)*.12,2.))), s3=sqrt(max(0.,1.-pow(dot(T,H2),2.)));
  vec3 c=mix(col,blu,vMa); c*=.6+.8*vR; c=mix(c,vec3(.55,.72,1.),vMa*step(.86,vO)*.35); if(fase>0.){vec3 f=vF>.9?vec3(.86,.16,.3):vF>.4?vec3(.95,.62,.12):blu; c=mix(c,f*(.75+.4*vR),fase);}
  float om=mix(.42+.58*vO,1.,vMa*.7)*mix(.5+.5*smoothstep(0.,.12,vS),1.,vMa); float gir=1.-.35*vL*vL;
  vec3 r=c*(.38+.75*d1*max(.25,.5+.5*dot(L1,E))+.28*d2)*om*gir; float for_=mix(1.,.5,vMa); r+=((c*1.6+vec3(.05))*pow(s1,80.)*.4+c*2.4*pow(s2,26.)*.5+(c*1.5+vec3(.008))*pow(s3,40.)*.5)*om*for_;
  r*=luce; r=r/(1.+.18*r); o=vec4(pow(clamp(r,0.,1.),vec3(1./2.2)),1.); }`;

export class Chioma {
  r: THREE.WebGLRenderer; scena = new THREE.Scene(); cam = new THREE.PerspectiveCamera(26, 1, 0.1, 60); u: Record<string, { value: any }>; perno = new THREE.Group(); n: number; q = 1; manichino: THREE.MeshStandardMaterial; testaM: THREE.Mesh[] = [];
  constructor(n = 22000, pt = 26) {
    this.n = n; this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true }); this.r.setPixelRatio(1); this.r.setClearColor(0, 0); this.r.outputColorSpace = THREE.SRGBColorSpace;
    // --- pettina
    let seme = 7; const caso = () => { seme = (seme * 16807) % 2147483647; return seme / 2147483647; };
    n = Math.ceil(n / 32) * 32; const C = new Float32Array(n * pt * 4), Mk = new Float32Array(n * pt * 4), cel = (i: number, j: number) => (Math.floor(i / 32) * 32 * pt + (i % 32) * pt + j) * 4, rad = new Float32Array(n * 3), ca = new Float32Array(n * 4), idx = new Float32Array(n); let k = 0, t = 0; const AU = Math.PI * (3 - Math.sqrt(5)), N = Math.round(n * 1.95); const passo = 3.15 / (pt - 1), SUB = 2;
    for (let giro = 0; giro < 3 && k < n; giro++) for (t = 0; t < N && k < n; t++) {
      const y = 1 - (2 * (t + caso())) / N, a = t * AU + giro * 1.7 + (caso() - 0.5) * 0.3, rr = Math.sqrt(Math.max(0, 1 - y * y)), d: V3 = [Math.cos(a) * rr, y, Math.sin(a) * rr]; const f = (Math.atan2(Math.abs(d[0]), d[2]) * 180) / Math.PI, e = (Math.asin(y) * 180) / Math.PI; if (e < attacco(f) + (caso() - 0.5) * 5) continue;
      const R = raggio(...d); let p: V3 = [d[0] * R, d[1] * R, d[2] * R]; const q = [caso(), caso(), caso(), caso()]; idx[k] = k; rad.set(d, k * 3); ca.set(q, k * 4);
      const lato = Math.sign(d[0] + (caso() - 0.5) * 0.03) || 1, alto = sm(0.5, 0.98, d[1]), fr = sm(-0.15, 0.75, d[2]), strato = 0.018 + 0.085 * sm(-0.5, 1, d[1]) + 0.035 * q[3], az = Math.atan2(d[0], d[2]), oc = az * 9 + d[1] * 5, lk = Math.sin(Math.round(oc) * 12.9898) * 43758.5453, lock = lk - Math.floor(lk), dl = oc - Math.round(oc), ond = (caso() - 0.5) * 0.5;
      let v = norma([d[0] + lato * alto * 1.1, d[1] * (0.3 - 0.1 * alto) - 0.35 * (1 - alto), d[2] - fr * 0.75 - alto * 0.55 + (caso() - 0.5) * 0.25 - fr * 0.7]); v[1] += fr * 0.55;
      for (let j = 0; j < pt; j++) {
        const l = j / (pt - 1), am = 0.075 * sm(0.18, 0.75, l), fz = l * 13 + lock * 6.283, hh = Math.hypot(p[0], p[2]) || 1; const stringi = dl * 0.075 * sm(0.3, 1, l); C.set([p[0] + am * Math.sin(fz) * Math.abs(p[2] / hh) - stringi * Math.cos(az), p[1], p[2] + am * Math.sin(fz) * Math.abs(p[0] / hh) + stringi * Math.sin(az), 1], cel(k, j));
        for (let h = 0; h < SUB; h++) {
          const g: V3 = [lato * 0.1 * alto * (1 - l) + 0.05 * Math.sin(p[1] * 3.2 + ond * 6), -1, -0.62 * sm(-0.35, 0.5, p[2]) * sm(-1.3, -0.4, p[1]) - 0.05]; const mo = 0.34 / SUB + 0.1; v = norma([v[0] + g[0] * mo, v[1] + g[1] * mo, v[2] + g[2] * mo]);
          p = [p[0] + (v[0] * passo) / SUB, p[1] + (v[1] * passo) / SUB, p[2] + (v[2] * passo) / SUB];
          const m = Math.hypot(...p), u = norma(p), lim = raggio(...u) + strato * sm(0, 0.12, l + h * 0.02); const tira = 0.5 * Math.max(sm(-0.1, 0.4, p[1]), 1 - sm(0.12, 0.3, l)) * sm(-0.62, -0.5, p[1]); if (m > lim && tira > 0) { const k = lim + (m - lim) * (1 - tira); p = [u[0] * k, u[1] * k, u[2] * k]; } if (m < lim) { p = [u[0] * lim, u[1] * lim, u[2] * lim]; const dn = v[0] * u[0] + v[1] * u[1] + v[2] * u[2]; if (dn < 0) v = norma([v[0] - dn * u[0], v[1] - dn * u[1], v[2] - dn * u[2]]); }
          if (p[1] < -0.55) { const [rx, rz, cz] = anello(p[1]), X = rx + strato * 0.8, Z = rz + strato * 0.8, e2 = Math.hypot(p[0] / X, (p[2] - cz) / Z); if (e2 < 1) { p[0] /= e2; p[2] = cz + (p[2] - cz) / e2; } }
        }
      }
      k++;
    }
    this.n = k; const kk = k;
    for (let i = 0; i < kk; i++) { const s = Math.pow(ca[i * 4], 0.9), j0 = (ca[i * 4 + 2] - 0.5) * 0.03; for (let j = 0; j < pt; j++) { const f = cl(j / (pt - 1) + j0) * 48, a = Math.min(47, Math.floor(f)), b = f - a; const z = (A: number[], c: number) => A[a * 2 + c] + (A[a * 2 + 2 + c] - A[a * 2 + c]) * b; Mk.set([z(SX, 0) + (z(DX, 0) - z(SX, 0)) * s, z(SX, 1) + (z(DX, 1) - z(SX, 1)) * s, (ca[i * 4 + 3] - 0.5) * 0.12, 1], cel(i, j)); } }
    const tex = (a: Float32Array) => { const x = new THREE.DataTexture(a, pt * 32, n / 32, THREE.RGBAFormat, THREE.FloatType); x.needsUpdate = true; return x; };
    const g = new THREE.InstancedBufferGeometry(); const SG = pt + 2, po: number[] = [], ix: number[] = []; for (let j = 0; j <= SG; j++) { const s = j / SG; po.push(s, -1, s, 1); if (j < SG) { const b = j * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } } g.setAttribute('position', new THREE.Float32BufferAttribute(po, 2)); g.setIndex(ix); g.instanceCount = kk; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9);
    g.setAttribute('idx', new THREE.InstancedBufferAttribute(idx, 1)); g.setAttribute('rad', new THREE.InstancedBufferAttribute(rad, 3)); g.setAttribute('ca', new THREE.InstancedBufferAttribute(ca, 4));
    const U: any = { tC: tex(C), tM: tex(Mk), P: this.cam.projectionMatrix, V: this.cam.matrixWorldInverse, M: this.perno.matrixWorld, ris: new THREE.Vector2(1, 1), pt, larg: 0.0098 * Math.sqrt(15000 / kk), trM: new THREE.Vector3(0, 0, 1), col: new THREE.Color(), blu: new THREE.Vector3(0, 0.12, 0.69), occhio: new THREE.Vector3(), tempo: 0 }; for (const m of ['marchio', 'corti', 'fase', 'eff', 'area', 'uomo', 'donna', 'vento', 'sparsi', 'luce']) U[m] = 0; this.u = Object.fromEntries(Object.entries(U).map(([a, b]) => [a, { value: b }]));
    const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u, side: THREE.DoubleSide }); const cap = new THREE.Mesh(g, mat); cap.frustumCulled = false; this.scena.add(cap);
    // --- manichino
    this.manichino = new THREE.MeshStandardMaterial({ color: 0xcfc6da, roughness: 0.62, transparent: true }); const sf = new THREE.SphereGeometry(1, 128, 96), pp = sf.attributes.position; for (let i = 0; i < pp.count; i++) { const d = norma([pp.getX(i), pp.getY(i), pp.getZ(i)]), R = raggio(...d); pp.setXYZ(i, d[0] * R, d[1] * R, d[2] * R); } sf.computeVertexNormals();
    // niente cucitura: le normali del primo e dell'ultimo meridiano coincidono
    const nn = sf.attributes.normal; for (let y = 0; y <= 96; y++) { const a = y * 129, b = a + 128, m = norma([nn.getX(a) + nn.getX(b), nn.getY(a) + nn.getY(b), nn.getZ(a) + nn.getZ(b)]); nn.setXYZ(a, ...m); nn.setXYZ(b, ...m); }
    const bu = new THREE.BufferGeometry(), bp: number[] = [], bi: number[] = [], NR = 70, NA = 72; for (let i = 0; i <= NR; i++) { const y = -0.5 - (3.1 * i) / NR, [rx, rz, cz] = anello(y); for (let j = 0; j <= NA; j++) { const a = (j / NA) * Math.PI * 2; bp.push(Math.cos(a) * rx, y, cz + Math.sin(a) * rz); if (i < NR && j < NA) { const o = i * (NA + 1) + j; bi.push(o, o + 1, o + NA + 1, o + 1, o + NA + 2, o + NA + 1); } } } bu.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bu.setIndex(bi); bu.computeVertexNormals();
    const or = (s: number) => { const e = new THREE.SphereGeometry(1, 28, 20), x = e.attributes.position; for (let i = 0; i < x.count; i++) { const a = x.getX(i), b = x.getY(i), c = x.getZ(i), dl = Math.hypot(b, c), inc = -0.55 * gs(dl - 0.45, 0.25) * (a * s > 0 ? 1 : 0); x.setXYZ(i, s * (0.735 + 0.06 * a * s + 0.09 * Math.max(0, -c) + inc * 0.06), -0.14 + b * 0.215 * (1 - 0.12 * c), -0.06 + c * 0.125 * (b < 0 ? 1 + b * 0.35 : 1)); } e.computeVertexNormals(); return e; };
    for (const ge of [sf, bu, or(1), or(-1)]) { const m = new THREE.Mesh(ge, this.manichino); this.manichino.side = THREE.DoubleSide; this.testaM.push(m); this.perno.add(m); } this.scena.add(this.perno);
    const l1 = new THREE.DirectionalLight(0xfff6ee, 2.3); l1.position.set(-3, 5, 4.5); const l2 = new THREE.DirectionalLight(0xbfd0ff, 0.8); l2.position.set(5, 1, -0.5); this.scena.add(l1, l2, new THREE.HemisphereLight(0xffffff, 0xb7a9c9, 1.35));
  }
  vista(c: HTMLCanvasElement, s: Partial<StatoC> = {}): VistaC { const v = { c, x: c.getContext('2d')!, s: { ...BASE, ...s }, w: 0, h: 0 }; this.misura(v); return v; }
  misura(v: VistaC) { const d = Math.min(devicePixelRatio || 1, 2) * this.q; v.w = Math.round(v.c.clientWidth * d); v.h = Math.round(v.c.clientHeight * d); if (v.w && (v.c.width !== v.w || v.c.height !== v.h)) { v.c.width = v.w; v.c.height = v.h; } }
  disegna(v: VistaC, tempo = 0) {
    if (!v.w || !v.h) return; const s = v.s, g = Math.PI / 180, z = this.r.getSize(new THREE.Vector2()); if (z.x !== v.w || z.y !== v.h) this.r.setSize(v.w, v.h, false); this.cam.aspect = v.w / v.h; this.cam.setViewOffset(v.w, v.h, -s.ox * v.w, s.oy * v.h, v.w, v.h);
    const e = s.el * g * (1 - s.marchio); this.cam.position.set(0, s.ty * (1 - s.marchio) + Math.sin(e) * s.dist, Math.cos(e) * s.dist); this.cam.up.set(0, 1, 0); this.cam.lookAt(0, s.ty * (1 - s.marchio), 0); this.cam.updateMatrixWorld(true); this.perno.rotation.y = (180 + s.az) * g; this.perno.position.x = s.tx; this.perno.updateMatrixWorld(true);
    const u = this.u; for (const m of ['marchio', 'corti', 'fase', 'eff', 'area', 'uomo', 'donna', 'vento', 'sparsi', 'luce']) u[m].value = (s as any)[m]; u.tempo.value = tempo; u.ris.value.set(v.w, v.h); u.trM.value.set(s.mx, s.my, s.ms); u.col.value.setRGB(s.r, s.g, s.b, THREE.LinearSRGBColorSpace); u.occhio.value.copy(this.cam.position);
    this.manichino.opacity = s.testa; for (const m of this.testaM) m.visible = s.testa > 0.01; this.r.render(this.scena, this.cam); v.x.clearRect(0, 0, v.w, v.h); v.x.drawImage(this.r.domElement, 0, 0, v.w, v.h);
  }
}
