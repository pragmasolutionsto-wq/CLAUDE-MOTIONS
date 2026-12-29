// Occhio alla lampada a fessura, disegnato in tempo reale (WebGL puro, nessuna libreria).
// Ottica semplificata ma coerente: il piano di luce entra inclinato, quindi cornea, iride e cristallino vengono colpiti in punti diversi.
// Unità: 1 = raggio dell'iride. Riusabile per altri oculisti.
const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FRAG = `precision highp float;
uniform vec2 uRes,uC,uGaze;uniform float uR,uS,uW,uT,uDif,uFes,uBlu,uPup,uPal,uTb,uTime,uCat,uAbr,uDry,uUve,uPte,uCe,uSfuma;uniform vec3 uI1,uI2,uFondo;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float np(vec2 p,float P){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=mod(i.x,P),b=mod(i.x+1.,P);return mix(mix(h(vec2(a,i.y)),h(vec2(b,i.y)),f.x),mix(h(vec2(a,i.y+1.)),h(vec2(b,i.y+1.)),f.x),f.y);}
float fb(vec2 p){return n(p)*.5+n(p*2.1+7.)*.27+n(p*4.3+3.)*.15+n(p*8.7)*.08;}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
float fin(float x,float a,float b,float s){return ss(a-s,a+s,x)*(1.-ss(b-s,b+s,x));}
void main(){
  vec2 p=(gl_FragCoord.xy-uC)/uR;vec2 e=p-uGaze;float r=length(e),a=atan(e.y,e.x),A=(a+3.14159)/6.28318;
  float T=uT,w=uW;
  // palpebre
  float yU=.90-.10*p.x*p.x-.02*p.x,yL=-1.13+.085*p.x*p.x;yU+=uGaze.y*.45;yU=mix(yU,yL+.015,uPal);
  float sU=p.y-yU,sL=yL-p.y,fuori=max(sU,sL);
  // superfici
  float zc=.53-(1.3-sqrt(max(1.69-r*r,.02)));float th=.085;
  float zr=(uS-e.x)/T;            // quota a cui il piano di luce incontra il raggio di vista
  float bz=(w/T)*.8+.012;
  // ---- sclera
  float gran=fb(e*3.);vec3 scl=mix(vec3(.86,.82,.80),vec3(.95,.93,.91),gran);
  vec2 v=vec2(A*46.,r*2.3);v.x+=(fb(e*2.4)-.5)*7.;float ve=1.-abs(np(v,46.)*2.-1.);ve=pow(ve,9.);float ve2=1.-abs(n(vec2(A*120.+fb(e*5.)*7.,r*5.))*2.-1.);ve2=pow(ve2,8.);
  float rosso=.22+uUve*.75+uAbr*.42+uCe*.5+uDry*.28+uPte*.2;float lon=ss(1.02,1.9,r);
  scl=mix(scl,vec3(.72,.16,.14),clamp((ve*.75*lon+ve2*.35)*rosso,0.,.85));
  scl=mix(scl,vec3(.78,.32,.38),uUve*.55*(1.-ss(1.,1.5,r)));
  scl*=1.-.28*ss(1.1,2.8,r);
  // ---- iride
  float pr=uPup*(1.+uUve*(.13*sin(a*3.+1.)+.1*sin(a*5.+2.2)-.12));
  float ri=clamp((r-pr)/(1.-pr),0.,1.);
  float onda=(np(vec2(A*18.,r*3.),18.)-.5)*.9;
  float f1=np(vec2(A*150.+onda*3.,ri*2.2),150.),f2=np(vec2(A*310.+onda*5.,ri*4.),310.),f3=np(vec2(A*64.+onda*2.,ri*1.4+4.),64.);
  float fib=f1*.5+f2*.25+f3*.35;
  float coll=.26+.05*np(vec2(A*26.,1.),26.);float anel=exp(-pow((ri-coll)*13.,2.));
  vec3 ir=mix(uI1,uI2,ss(.18,.95,fib*.95+.12-.22*ri));
  ir=mix(ir,uI2*1.25+vec3(.10,.055,.0),(1.-ss(coll-.05,coll+.12,ri))*.55);
  ir+=anel*.10*uI2*2.;
  float cr=ss(.60,.86,np(vec2(A*22.+onda,ri*3.2),22.))*ss(.16,.34,ri)*(1.-ss(.55,.9,ri));ir*=1.-cr*.55;
  float sol=ss(.58,.7,ri)*(.5+.5*sin(ri*70.+f3*3.));ir*=1.-sol*.10;
  ir*=1.-.72*ss(.80,1.,ri);ir*=ss(-.02,.07,ri)*.55+.45;
  // ---- pupilla e cristallino
  float dp=ss(pr+.018,pr-.018,r);
  vec3 dentro=vec3(.012,.008,.012);
  float lente=ss(pr,0.,r);
  dentro=mix(dentro,mix(vec3(.55,.46,.33),vec3(.80,.77,.70),fb(e*5.)),uCat*.62*(.55+.45*lente));
  vec3 occhio=mix(scl,ir,ss(1.035,.965,r));occhio=mix(occhio,dentro,dp);
  // ---- pterigio
  float px=-e.x-.42;float bordo=(px*.52+.045)*(1.+.25*(fb(e*6.)-.5));float pt=ss(.0,.09,px)*ss(.03,-.05,abs(e.y+.03)-bordo)*uPte;
  float vp=1.-abs(n(vec2(e.x*2.4,e.y/(max(px,.05)*.5+.12)*8.+fb(e*4.)*3.))*2.-1.);vp=pow(vp,5.);
  vec3 cpt=mix(vec3(.90,.70,.66),vec3(.74,.14,.13),vp*.8);occhio=mix(occhio,cpt,pt*(.72+.25*vp));
  // ---- corpo estraneo
  vec2 pce=e-vec2(.40,.24);float dce=length(pce*vec2(1.,1.15))+.02*(n(e*40.)-.5);
  occhio=mix(occhio,vec3(.70,.62,.55),uCe*.65*(ss(.15,.07,dce)));occhio=mix(occhio,vec3(.42,.17,.05),uCe*.8*ss(.075,.05,dce));occhio=mix(occhio,vec3(.05,.03,.03),uCe*ss(.045,.03,dce));
  // ---- cute delle palpebre
  float gr=fb(p*7.)*.5+n(p*46.)*.18;vec3 pel=mix(vec3(.50,.30,.24),vec3(.74,.50,.41),gr);
  float dm=max(fuori,0.);pel=mix(vec3(.80,.47,.42),pel,ss(.0,.085,dm));pel*=.42+.58*ss(.5,.05,dm);
  float piega=exp(-pow((sU-.40-.03*sin(p.x*2.))*24.,2.))*step(0.,sU);pel*=1.-.55*piega;
  float tl=sU/.46;float lx=p.x*(1.-.16*tl)-.05*tl*tl*sign(p.x)+(n(vec2(p.x*2.6,1.))-.5)*.34*tl+(n(vec2(p.x*9.,5.))-.5)*.10*tl;float ix=lx*15.+.8*n(vec2(p.x*5.,2.));float id=floor(ix);float jj=h(vec2(id,3.));float cen=abs(fract(ix)-.5-(jj-.5)*.6*tl);
  float cig=ss((.13+.14*h(vec2(id,7.)))*(1.-.8*tl)+.03,.0,cen)*step(0.,sU+.02)*ss(1.,.72,tl/(.42+.62*h(vec2(id,5.))));
  float tl2=sL/.26;float ix2=(p.x*(1.-.08*tl2))*13.;float j2=h(vec2(floor(ix2),9.));float cig2=ss(.13*(1.-tl2)+.03,.0,abs(fract(ix2)-.5-(j2-.5)*.7*tl2))*step(.05,tl2)*ss(1.,.7,tl2/(.55+.4*j2));
  pel=mix(pel,vec3(.05,.025,.02),clamp(cig*.95+cig2*.7,0.,1.));
  float apre=ss(.012,-.012,fuori);
  float ombra=ss(-.42,.0,sU);occhio*=1.-.5*ombra;occhio*=1.-.18*ss(-.2,0.,sL);
  vec3 base=mix(pel,occhio,apre);
  // ================= LUCE
  vec3 col=vec3(0.);
  float cono=ss(2.7,.5,length(p*vec2(.78,1.)));
  col+=base*vec3(1.02,.97,.93)*uDif*(.30+.78*cono);
  col+=base*vec3(.85,.72,.70)*uFes*.20*cono;
  // fascio sulle superfici opache
  float zs=-(max(r-1.,0.))*.30;float zi=r<1.?0.:zs;
  float zl=sU>0.?.12:sL>0.?.10:zi;float dF=e.x+zl*T-uS;float ban=ss(w+.022,w-.022,abs(dF));
  float alt=ss(1.45,1.1,abs(p.y));vec3 cal=vec3(1.18,1.06,.92);
  float opa=apre>.5?(1.-dp):.8;
  col+=base*cal*uFes*ban*alt*opa*1.45;
  // velo di luce attorno al fascio
  col+=vec3(.55,.42,.36)*uFes*exp(-abs(dF)*5.)*.05*alt;
  if(apre>.01){
    float co=ss(1.06,.98,r);
    float vis=1.-ss(-.05,.0,sU);
    // cornea in sezione
    float se=fin(zr,zc-th,zc,bz)*co*vis;float ep=exp(-pow((zr-zc)/(bz*.9+.006),2.))*co*vis,en=exp(-pow((zr-zc+th)/(bz*.9+.006),2.))*co*vis;
    float str=.75+.25*n(e*vec2(30.,60.));
    vec3 cc=vec3(.62,.74,.90);col+=uFes*apre*(se*cc*.34*str+ep*vec3(.95,1.,1.)*.36+en*vec3(.95,.85,.75)*.16);
    // camera anteriore: fascio visibile solo se c'e infiammazione
    float ca=fin(zr,.03,zc-th,bz)*co*vis;vec2 g=vec2(e.x*15.,e.y*15.-uTime*.22);vec2 gi=floor(g);float cel=ss(.17,.05,length(fract(g)-.5-.55*(vec2(h(gi),h(gi+9.))-.5)))*step(.58,h(gi+4.));
    col+=uFes*apre*uUve*ca*(vec3(.50,.42,.34)*.26+cel*vec3(1.,.93,.8)*.85);
    // cristallino in sezione, dentro la pupilla
    float za=-.03-(1.7-sqrt(max(2.89-r*r,0.))),zp=-.78+(1.05-sqrt(max(1.1-r*r,.01)));
    float li=fin(zr,zp,za,bz)*dp*vis;float prof=clamp((za-zr)/.75,0.,1.);
    float nuc=exp(-pow((prof-.5)*3.4,2.));
    vec3 lc=mix(vec3(.36,.42,.48)*(1.-.6*prof),mix(vec3(.80,.74,.60),vec3(.80,.50,.20),nuc)*(1.05-.35*prof)*(.75+.5*fb(e*vec2(9.,5.))),uCat);
    col+=uFes*apre*(li*lc*mix(.42,1.05,uCat)+exp(-pow((zr-za)/(bz+.01),2.))*dp*vis*.26*vec3(.9,.95,1.));
    // riflesso della lampada
    vec2 rf=e-vec2(-.20+T*.16,.27);float rq=ss(.012,-.004,max(abs(rf.x)-.035,abs(rf.y)-.10));float al=exp(-dot(rf,rf)*30.);
    float qr=uDif*.95+uFes*.35;col+=apre*vis*qr*(rq*vec3(1.)*.95+al*.10);
    vec2 r2=e-vec2(.42,-.40);col+=apre*uDif*.10*ss(.10,.02,abs(length(r2*vec2(1.,1.6))-.22))*ss(-.3,.4,-r2.x-r2.y);
    // bordo umido della palpebra
    float men=exp(-pow((sL+.03)*42.,2.));col+=apre*men*(uDif*.30+uFes*ban*.8)*.8;
    // ================= FLUORESCEINA
    vec3 ver=vec3(.42,1.,.18);
    float velo=(.045+.05*fb(e*vec2(2.,5.)+vec2(0.,uTb*.05)))*ss(1.7,.6,r);
    float ini=mix(13.,3.6,uDry);float cre=clamp((uTb-ini)/8.,0.,1.);float ro=fb(e*4.2+11.);float buchi=ss(.40+.02,.40-.06,ro+.30-cre*.42)*step(.001,cre)*co;
    velo*=1.-.96*buchi;
    float punt=uDry*ss(.70,.84,n(e*44.+n(e*13.)*3.))*ss(-.1,-.55,e.y)*co*.55;
    vec2 qa=e-vec2(.20,-.16);float da=length(qa*vec2(1.,1.25))+.14*(fb(e*5.+3.)-.5);float ab=uAbr*ss(.31,.25,da);
    float so=uCe*ss(.11,.06,dce)*.9;
    float gl=velo+punt+ab*(.72+.28*fb(e*12.))+uAbr*.22*exp(-max(da-.26,0.)*9.)+so+men*.75;
    col+=uBlu*(base*vec3(.05,.13,.85)*(.35+.6*cono)*.9+apre*ver*gl*(.5+.6*cono));
    col+=uBlu*apre*vis*(rq*vec3(.45,.6,1.)*.9);
  } else col+=uBlu*base*vec3(.05,.13,.85)*(.35+.6*cono)*.9;
  float vi=ss(uSfuma,uSfuma*.42,length(p*vec2(.86,1.)));
  col=mix(uFondo,col,vi);col+=(h(gl_FragCoord.xy+fract(uTime)*60.)-.5)*.022;
  col=1.-exp(-col*1.35);col=pow(col,vec3(1.04));
  gl_FragColor=vec4(mix(uFondo,col,ss(0.,.35,vi)),1.);
}`;

export type Caso = 'sano' | 'cataratta' | 'abrasione' | 'secco' | 'uveite' | 'pterigio' | 'corpo';
export type Luce = 'diffusa' | 'fessura' | 'blu';
export const OCCHI: Record<string, [number[], number[]]> = {
  castano: [[0.13, 0.05, 0.02], [0.50, 0.25, 0.09]],
  verde: [[0.10, 0.15, 0.07], [0.46, 0.50, 0.26]],
  azzurro: [[0.08, 0.17, 0.27], [0.50, 0.68, 0.80]],
  grigio: [[0.14, 0.17, 0.20], [0.58, 0.63, 0.66]],
};
const NUM = ['uR', 'uS', 'uW', 'uT', 'uDif', 'uFes', 'uBlu', 'uPup', 'uPal', 'uTb', 'uTime', 'uCat', 'uAbr', 'uDry', 'uUve', 'uPte', 'uCe', 'uSfuma'] as const;
type K = (typeof NUM)[number];

export class Lampada {
  gl: WebGLRenderingContext; u: Record<string, WebGLUniformLocation | null> = {};
  v: Record<K, number> = { uR: 200, uS: 0.3, uW: 0.05, uT: 0.75, uDif: 0, uFes: 1, uBlu: 0, uPup: 0.38, uPal: 0, uTb: 1, uTime: 0, uCat: 0, uAbr: 0, uDry: 0, uUve: 0, uPte: 0, uCe: 0, uSfuma: 2.5 };
  m: Partial<Record<K, number>> = {}; // valori a cui tendere
  cx = 0.5; cy = 0.5; gx = 0; gy = 0; mgx = 0; mgy = 0; iride = [...OCCHI.castano[0], ...OCCHI.castano[1]]; mIride = [...this.iride];
  attiva = false; fermo = false; base = 0.38; private raf = 0; private t0 = 0; private chiusa = -1;
  alBattito: (() => void) | null = null;
  constructor(public canvas: HTMLCanvasElement, fondo: number[]) {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('niente WebGL'); this.gl = gl;
    const c = (t: number, s: string) => { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x) || 'shader'); return x; };
    const P = gl.createProgram()!; gl.attachShader(P, c(gl.VERTEX_SHADER, VERT)); gl.attachShader(P, c(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(P); gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(P, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const k of [...NUM, 'uRes', 'uC', 'uGaze', 'uI1', 'uI2', 'uFondo']) this.u[k] = gl.getUniformLocation(P, k);
    gl.uniform3f(this.u.uFondo, fondo[0], fondo[1], fondo[2]);
  }
  misura() {
    const d = Math.min(devicePixelRatio || 1, 1.5); const w = Math.round(this.canvas.clientWidth * d), h = Math.round(this.canvas.clientHeight * d);
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; this.gl.viewport(0, 0, w, h); }
  }
  /** centro (0-1 dall'alto a sinistra) e raggio dell'iride in px CSS */
  posa(cx: number, cy: number, r: number) { this.cx = cx; this.cy = cy; this.v.uR = r; }
  /** da px CSS del canvas a unità dell'occhio */
  punto(x: number, y: number): [number, number] { return [(x - this.cx * this.canvas.clientWidth) / this.v.uR, (this.cy * this.canvas.clientHeight - y) / this.v.uR]; }
  luce(l: Luce) { Object.assign(this.m, { uDif: l === 'diffusa' ? 1 : 0, uFes: l === 'fessura' ? 1 : 0, uBlu: l === 'blu' ? 1 : 0 }); this.base = l === 'diffusa' ? 0.3 : l === 'blu' ? 0.42 : 0.4; }
  caso(c: Caso) { const k: Record<string, K> = { cataratta: 'uCat', abrasione: 'uAbr', secco: 'uDry', uveite: 'uUve', pterigio: 'uPte', corpo: 'uCe' }; for (const [n, x] of Object.entries(k)) this.m[x] = n === c ? 1 : 0; }
  colore(n: string) { const o = OCCHI[n]; if (o) this.mIride = [...o[0], ...o[1]]; }
  batti() { if (this.chiusa < 0) this.chiusa = 0; }
  passo(dt: number) {
    const f = this.fermo ? 1 : 1 - Math.exp(-dt * 7);
    for (const k of Object.keys(this.m) as K[]) this.v[k] += (this.m[k]! - this.v[k]) * f;
    this.gx += (this.mgx - this.gx) * f * 0.6; this.gy += (this.mgy - this.gy) * f * 0.6;
    this.iride = this.iride.map((x, i) => x + (this.mIride[i] - x) * f);
    // riflesso fotomotore: quando il fascio attraversa la pupilla, la pupilla si stringe
    const colpo = this.v.uFes * Math.exp(-Math.pow((this.v.uS - 0.05) / 0.32, 2)); const mp = this.base - 0.13 * colpo * (1 - this.v.uCat * 0.8) + this.v.uCat * 0.06 - this.v.uUve * 0.12;
    this.v.uPup += (mp - this.v.uPup) * (this.fermo ? 1 : 1 - Math.exp(-dt * 3.2));
    this.v.uTime += dt; this.v.uTb += dt;
    if (this.chiusa >= 0) { this.chiusa += dt; const t = this.chiusa / 0.34; this.v.uPal = Math.min(1, Math.sin(Math.min(1, t) * Math.PI) * 1.25); if (t > 0.5 && this.v.uTb > 0.2) { this.v.uTb = 0; this.alBattito?.(); } if (t >= 1) { this.chiusa = -1; this.v.uPal = 0; } }
  }
  disegna() {
    this.misura(); const { gl, u, v, canvas } = this; const d = canvas.width / Math.max(1, canvas.clientWidth);
    for (const k of NUM) gl.uniform1f(u[k], k === 'uR' ? v.uR * d : v[k]);
    gl.uniform2f(u.uRes, canvas.width, canvas.height); gl.uniform2f(u.uC, this.cx * canvas.width, (1 - this.cy) * canvas.height); gl.uniform2f(u.uGaze, this.gx, this.gy);
    gl.uniform3f(u.uI1, this.iride[0], this.iride[1], this.iride[2]); gl.uniform3f(u.uI2, this.iride[3], this.iride[4], this.iride[5]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  avvia(prima?: (dt: number) => void) {
    if (this.attiva) return; this.attiva = true; this.t0 = performance.now();
    const giro = (t: number) => { if (!this.attiva) return; const dt = Math.min(0.06, (t - this.t0) / 1000); this.t0 = t; prima?.(dt); this.passo(dt); this.disegna(); this.raf = requestAnimationFrame(giro); };
    this.raf = requestAnimationFrame(giro);
  }
  ferma() { this.attiva = false; cancelAnimationFrame(this.raf); }
}
