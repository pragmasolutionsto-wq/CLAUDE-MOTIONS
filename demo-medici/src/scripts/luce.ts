// La luce nella pelle (WebGL2, tutto generato dal codice: nessun modello, nessun credito). Riusabile per altri dermatologi con laser, fototerapia o fotodinamica.
// Un prisma di vetro (rifrazione vera, tre indici) scompone un raggio in sei fasci; sotto c'è una sezione di pelle. Quanto entra ogni luce non è disegnato: lo calcola un trasporto Monte Carlo (passi casuali, assorbimento, diffusione) che si accumula fotogramma per fotogramma.
export const LUCI = [
  { id: 'uvb', c: [0.45, 0.24, 0.86], aE: 13, aD: 9, s: 14 }, { id: 'blu', c: [0.1, 0.42, 0.98], aE: 3.4, aD: 4.6, s: 16 }, { id: 'verde', c: [0.1, 0.74, 0.36], aE: 2.2, aD: 2.6, s: 15 },
  { id: 'rosso', c: [0.95, 0.13, 0.14], aE: 0.9, aD: 1.1, s: 12 }, { id: 'infra', c: [0.7, 0.05, 0.2], aE: 0.35, aD: 0.45, s: 8 }, { id: 'co2', c: [0.98, 0.45, 0.12], aE: 34, aD: 34, s: 1 },
];
export const LESIONI = ['psoriasi', 'acne', 'capillari', 'cheratosi', 'pelo', 'verruca', 'vitiligine', 'macchia', 'neo', 'ruga'] as const;
export type Lesione = (typeof LESIONI)[number];
const GX = 160, GY = 72, X0 = 1.4, Y1 = 1.1, MB = 0.2;
export class Trasporto { // unità della sezione: 0 = superficie, 1.1 = grasso
  g = new Float32Array(GX * GY); n = 0; k = 0;
  azzera(k: number) { this.g.fill(0); this.n = 0; this.k = k; }
  passo(p: { x: number; y: number; a: number; w: number }) { const l = LUCI[this.k], a = p.y < 0.15 ? l.aE : l.aD, mt = a + l.s, r = -Math.log(1 - Math.random()) / mt; p.x += Math.sin(p.a) * r; p.y += Math.cos(p.a) * r; const d = (p.w * a) / mt; p.w -= d; p.a += (Math.random() + Math.random() - 1) * 1.5; return d; }
  lancia(n: number) { const l = LUCI[this.k];
    for (let i = 0; i < n; i++) { const p = { x: (Math.random() + Math.random() + Math.random() - 1.5) * 1.05 * MB, y: 0, a: 0, w: 1 };
      for (let j = 0; j < 90 && p.w > 0.01; j++) { const d = this.passo(p); if (p.y < 0 || p.y > Y1 || Math.abs(p.x) > X0) break; const a = p.y < 0.15 ? l.aE : l.aD; this.g[((p.y / Y1) * GY | 0) * GX + (((p.x + X0) / (2 * X0)) * GX | 0)] += d / a; } }
    this.n += n; }
}
const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const FS = `#version 300 es
precision highp float;out vec4 O;
uniform vec2 R,P;uniform float T,buio,S,sc,Lx,rot,foto,eff,ps,vetro,inc,pelo,fg,sez,spr;uniform vec4 fr;uniform float an[6],b[6],L[10];uniform vec3 C[6],Cl,carta;uniform sampler2D F,H;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){return vec2(h1(p),h1(p+17.3));}
float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*no(p);p=p*2.03+7.1;a*=.5;}return s;}
vec3 vo(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,c=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=h2(i+g)*.8+.1;float d=length(g+o-f);if(d<a){c=a;a=d;id=h1(i+g+3.7);}else if(d<c)c=d;}return vec3(a,c-a,id);}
float bu(float x,float w){return exp(-pow(x/w,4.));}
float sup(float x){float s=.006*sin(x*17.)+.004*sin(x*41.+1.);
 s+=L[0]*.045*bu(x,.36)*(1.-.6*eff);s+=L[1]*.085*exp(-x*x/.02)*(1.-.5*eff);s+=L[3]*(.02+.018*no(vec2(x*40.,2.)))*bu(x,.26)*(1.-.7*eff);
 float w=L[5]*bu(x,.2)*(1.-.92*eff);s+=w*(.17+.05*cos(x*62.));s+=L[8]*.05*bu(x,.17);s-=L[9]*.1*exp(-pow(x/.045,2.))*(1.-.55*eff);return s;}
float seg(vec2 p,vec2 a,vec2 c){vec2 q=p-a,d=c-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
// follicolo: x = asse, spessore del pelo, gonfiore
void foll(vec2 u,float x0,float spes,float inf,inout vec3 c,inout float hh,inout vec3 em){
 float ax=x0-.2*u.y,dx=u.x-ax;float yb=.64;vec2 bu0=vec2(x0-.2*yb,yb);
 // ghiandola
 vec2 gc=vec2(x0+.09,.27);float gl=9.;for(int i=0;i<4;i++){vec2 o=vec2(.045*cos(float(i)*1.7),.045*sin(float(i)*1.9)+.01);gl=min(gl,length(u-gc-o)-.042-.02*inf);}
 float m=smoothstep(.006,-.004,gl);vec3 v=vo(u*34.);c=mix(c,vec3(.96,.83,.56)*(.86+.2*smoothstep(.02,.2,v.y)),m);hh+=m*.02;
 float ra=.03+.07*inf*exp(-pow((u.y-.13)/.13,2.));float in0=step(u.y,yb);
 float sh=smoothstep(ra+.012,ra,abs(dx))*in0;float bb=length((u-bu0)*vec2(1.,.8))-.062;float mb=smoothstep(.006,-.004,bb);
 c=mix(c,vec3(.80,.47,.46),sh);c=mix(c,vec3(.71,.36,.42),mb);hh+=.02*sh+.03*mb*sqrt(max(0.,1.-pow((bb+.062)/.062,2.)));
 vec3 pl=mix(vec3(.96,.92,.72),vec3(.24,.17,.13),smoothstep(.05,-.05,u.y+sup(u.x)-.01));float mp=smoothstep(ra-.004,ra-.02,abs(dx))*inf*smoothstep(.36,.28,u.y);c=mix(c,pl,mp);
 float pap=length((u-bu0-vec2(0.,.03))*vec2(1.4,1.))-.026;c=mix(c,vec3(.78,.22,.25),smoothstep(.004,-.004,pap));
 c=mix(c,vec3(.93,.72,.66),smoothstep(ra-.004,ra-.012,abs(dx))*in0*(1.-inf)*.7);float hr=smoothstep(spes+.004,spes-.003,abs(dx))*step(u.y,yb-.0);vec3 hc=mix(vec3(.20,.12,.09),vec3(.62,.5,.42),eff*L[4]);c=mix(c,hc,hr*(1.-mp));hh+=hr*.012;
 em+=vec3(1.,.55,.2)*mb*L[4]*eff*(1.-eff)*2.5;}
vec3 pelle(vec2 u,out float dep){float s=sup(u.x);dep=u.y+s;
 float ri=.5+.5*sin(u.x*27.+.8*sin(u.x*7.));float ps0=L[0]*bu(u.x,.38)*(1.-.6*eff);float ve=L[5]*bu(u.x,.21)*(1.-.9*eff);
 float th=.085+.05*ri+ps0*(.06+.15*ri*ri)+ve*(.17+.05*ri)+L[3]*bu(u.x,.28)*.03+.012*no(u*18.);float co=.022+ps0*.04+ve*.05+L[3]*bu(u.x,.26)*.03*(1.-.7*eff);
 float hh=0.;vec3 em=vec3(0.);vec3 c;
 // derma
 vec2 w=u*vec2(3.2,8.)+vec2(fb(u*5.)*2.4,fb(u*4.+9.)*2.);float fi=fb(w*vec2(1.,3.1));float fi2=sin(w.y*9.+fi*7.);
 c=mix(vec3(.90,.66,.60),vec3(.83,.55,.50),fi);c+=.055*fi2*smoothstep(.12,.4,dep);hh+=.0035*fi2+.009*fi;
 c=mix(c,vec3(.93,.60,.55),smoothstep(.3,.14,dep)*.6);
 // grasso
 float gy=.82+.06*sin(u.x*4.+1.)+.05*fb(u*4.);float gm=smoothstep(gy-.012,gy+.012,u.y);vec3 v=vo(u*vec2(6.2,6.8)+3.);vec3 gr=mix(vec3(.99,.88,.62),vec3(.96,.78,.48),v.z);gr=mix(vec3(.93,.72,.62),gr,smoothstep(.02,.11,v.y));c=mix(c,gr,gm);hh=mix(hh,.07*sqrt(smoothstep(0.,.45,v.y)),gm);
 // vasi
 float dil=L[2]*bu(u.x,.42)*(1.-.75*eff);float inf=L[0]*bu(u.x,.4)*(1.-.5*eff)+L[1]*bu(u.x,.22)+.5*L[3]*bu(u.x,.3);c=mix(c,c*vec3(1.02,.74,.72),clamp(inf,0.,1.)*smoothstep(.75,.1,dep));
 float y1=.37+.03*sin(u.x*5.+.6),y2=.7+.03*sin(u.x*4.+2.);float d1=abs(u.y-y1)-.011-.008*dil,d2=abs(u.y-y2)-.02,d3=abs(u.y-y2-.055)-.015;
 float cx=(fract(((u.x+.012*sin(u.y*31.+floor(u.x*4.3)))*27.+.8*sin(u.x*7.))/6.2832+.25)-.5)*6.2832/27.;float lo=max(abs(abs(cx)-.013-.012*dil)-.0045-.007*dil-.004*ps0,max(th*.55+.03-dep,u.y-y1));
 float tel=9.;if(L[2]>.01){float yy=.19+.035*sin(u.x*21.)+.02*sin(u.x*47.);tel=max(abs(u.y+s-yy)*.75-.03*dil,abs(u.x)-.4);}
 float dv=min(min(d1,d3),min(lo,tel));float mv=smoothstep(.005,-.003,dv)*(1.-gm);c=mix(c,vec3(.80,.10,.13),mv);hh+=mv*.02;float mw=smoothstep(.005,-.003,d2);c=mix(c,vec3(.36,.30,.56),mw);hh+=mw*.02;
 // epidermide
 float me=smoothstep(th+.006,th-.006,dep);vec3 k=vo(u*vec2(46.,52.)*(1.-.18*ve));vec3 ep=mix(vec3(.93,.68,.62),vec3(.88,.55,.54),k.z);ep=mix(ep*.86,ep,smoothstep(.02,.16,k.y));ep=mix(ep,vec3(.55,.28,.40),smoothstep(.2,.14,k.x)*.75);
 float ba=max(smoothstep(th-.034,th-.012,dep),L[7]*bu(u.x,.2)*(1.-.8*eff)*smoothstep(.02,.07,dep));float mel=(1.-L[6]*bu(u.x,.4)*(1.-.45*eff))*.6+L[7]*bu(u.x,.24)*(1.-.75*eff)*1.3;ep=mix(ep,vec3(.36,.20,.13),ba*clamp(mel,0.,.95)*(.65+.35*k.z));
 ep=mix(ep,vec3(.42,.20,.36),L[3]*bu(u.x,.26)*(1.-.8*eff)*smoothstep(.3,.75,dep/th)*smoothstep(.3,.18,k.x));
 c=mix(c,ep,me);hh=mix(hh,.012*smoothstep(0.,.3,k.y),me);
 float mc=smoothstep(co+.004,co-.004,dep);float la=sin(dep*420.+fb(u*vec2(9.,30.))*9.);c=mix(c,mix(vec3(.95,.84,.74),vec3(.97,.93,.88),clamp(ps0+ve,0.,1.))+.05*la,mc);hh=mix(hh,.004*la,mc);
 if(L[8]>.01){vec2 q=u;float ne=0.;for(int i=0;i<9;i++){vec2 o=vec2(-.15+.0375*float(i),.13+.05*fract(float(i)*.618));ne=max(ne,smoothstep(.034,.02,length((q-o)*vec2(1.,.8))));}c=mix(c,vec3(.34,.19,.13)*(.8+.5*k.z),ne*L[8]*.92);hh+=ne*.01*L[8];}
 foll(u,.78,.009,0.,c,hh,em);foll(u,-.7,.008,0.,c,hh,em);if(L[4]+L[1]>.01)foll(u,.06,.016*pelo,L[1]*(1.-.6*eff),c,hh,em);if(pelo<.7){foll(u,.34,.007,0.,c,hh,em);foll(u,-.3,.007,0.,c,hh,em);}
 vec3 n=normalize(vec3(-dFdx(hh)*R.y*sc,-dFdy(hh)*R.y*sc,1.6));float l=.72+.42*dot(n,normalize(vec3(-.5,.7,.7)));
 float fl=0.;if(abs(u.x)<1.4){float d=max(dep,.004);fl=texture(F,vec2(u.x/2.8+.5,min(d,1.09)/1.1)).r;fl=fl*fl*fg*smoothstep(1.4,.6,abs(u.x));}
 vec3 am=mix(vec3(1.06),vec3(.40,.41,.50),buio)*mix(1.,.8,smoothstep(.2,1.1,dep)*buio);float f1=fl/(1.+fl*.8);vec3 r=c*l*(am+(Cl*.85+.15)*f1*mix(1.3,2.6,buio))+Cl*f1*mix(.0,.26,buio)+em;
 return r;}
float ban(vec2 q,int i,out float s){vec2 d=q-P,D=vec2(sin(an[i]),-cos(an[i]));s=dot(d,D);float e=abs(dot(d,vec2(D.y,-D.x)));float hw=.006+s*spr*(1.+buio*b[i]*2.);return smoothstep(hw+.0025,hw-.0025,e)*step(0.,s);}
vec3 muro(vec2 q){float gn=(fb(q*160.)-.5)*.022+(fb(q*3.)-.5)*.03;vec3 w=carta+gn*foto;vec2 uv=(q-fr.xy)/fr.zw*.5+.5;
 if(foto>.001&&uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){vec3 t=texture(H,vec2(uv.x,1.-uv.y)).rgb;float m=smoothstep(0.,.14,uv.x)*smoothstep(1.,.92,uv.y);w=mix(w,t,m*foto);}
 vec3 nt=vec3(.028,.045,.075)*(1.+.5*fb(q*2.+T*.03));w=mix(w,nt,buio);
 // raggio bianco che arriva
 vec2 D=normalize(vec2(-1.,.42+.5*buio));vec2 d=q-P;float s=dot(d,D),e=abs(dot(d,vec2(D.y,-D.x)));float m=smoothstep(.0135,.0105,e)*step(0.,s)*inc;w=mix(w,vec3(1.),m*mix(.95,.62,buio));
 float hz=.75+.5*fb(q*5.-T*vec2(.05,.03));
 for(int i=0;i<6;i++){if(b[i]<.004)continue;float ss;float k=ban(q,i,ss)*b[i];w=mix(w*mix(vec3(1.),mix(vec3(1.),C[i],.8),k*(1.-buio)),w+C[i]*k*hz*.85/(1.+ss*.5),buio);}
 return w;}
vec3 env(vec3 d){float a=smoothstep(.1,.9,d.y)*.8+smoothstep(.72,.95,-d.x+.2*d.y)*.9+smoothstep(.93,.98,d.x)*.5;return mix(vec3(.80,.84,.9),vec3(.05,.07,.11),buio)*(.55+.25*d.y)+a*mix(.9,.6,buio);}
mat3 rm(){float a=.62,c=cos(a),s=sin(a),x=-.42,cx=cos(x),sx=sin(x),cr=cos(rot),sr=sin(rot);mat3 Y=mat3(c,0,-s,0,1,0,s,0,c),X=mat3(1,0,0,0,cx,sx,0,-sx,cx),Z=mat3(cr,sr,0,-sr,cr,0,0,0,1);return Y*X*Z;}
vec4 pi_(int i){if(i<3){float a=1.5708+float(i)*2.0944+3.14159;return vec4(cos(a),sin(a),0.,.5);}return vec4(0.,0.,i==3?1.:-1.,.62);}
void main(){vec2 q=(gl_FragCoord.xy-.5*R)/R.y;vec3 c;vec2 u=vec2(q.x-Lx,S-q.y)/sc;
 float su=sez>.5?sup(u.x):-99.;float al=1.;
 if(sez>.5&&u.y+su>0.){float dp;c=pelle(u,dp);c*=smoothstep(0.,.012,dp)*.25+.75;}
 else{c=muro(q);
  if(sez>.5){// peli e bagliore sopra la pelle
   float px=R.y*sc;for(int i=0;i<3;i++){float x0=i==0?.78:i==1?-.7:.06,sp=i==2?.016*pelo:.0085;float on=i==2?L[4]*(1.-eff):1.;if(on<.02)continue;float ln=i==2?.34:.2;float ax=x0-.2*u.y+.5*u.y*u.y;float t=-u.y/ln;if(t<1.&&t>-.1){float wd=sp*(1.-t*.8);c=mix(c,vec3(.17,.11,.09)*mix(1.,.5,buio),smoothstep(wd+1./px,wd-1./px,abs(u.x-ax))*on);}}
   c+=Cl*exp(-max(0.,-(u.y+su))*22.)*bu(u.x,.26)*fg*.012*buio;}
  if(vetro>.01&&length(q-P)<ps*1.55){mat3 M=rm();vec3 o=transpose(M)*vec3((q-P)/ps,4.),d=transpose(M)*vec3(0.,0.,-1.);float tn=-9.,tf=9.,t2=-9.;vec3 n=vec3(0.);
   for(int i=0;i<5;i++){vec4 p=pi_(i);float dn=dot(d,p.xyz),k=(p.w-dot(o,p.xyz))/dn;if(dn<0.){if(k>tn){t2=tn;tn=k;n=p.xyz;}else if(k>t2)t2=k;}else tf=min(tf,k);}
   if(tn<tf&&tf<8.9){vec3 g=vec3(0.);vec3 p0=o+d*tn;
    for(int ch=0;ch<3;ch++){float io=1.47+.045*float(ch);vec3 r=refract(d,n,1./io),p=p0,x=vec3(0.);bool ok=false;
     for(int j=0;j<3;j++){float e=9.;vec3 m=vec3(0.);for(int i=0;i<5;i++){vec4 z=pi_(i);float dn=dot(r,z.xyz);if(dn>1e-4){float k=(z.w-dot(p,z.xyz))/dn;if(k<e&&k>-1e-3){e=k;m=z.xyz;}}}p+=r*e;x=refract(r,-m,io);if(dot(x,x)>.01){ok=true;break;}r=reflect(r,m);}
     vec3 wd=M*(ok?x:r),wp=M*p;float v;if(ok&&wd.z<-.12){vec2 q2=P+(wp.xy+wd.xy/(-wd.z)*(wp.z+1.6))*ps;v=muro(q2)[ch];v=mix(v,env(wd)[ch],.12);}else v=env(wd)[ch];g[ch]=v*(ch==0?.95:ch==1?.975:1.);}
    float fz=.04+.96*pow(1.-abs(dot(d,n)),5.);g+=env(M*reflect(d,n))*(fz*.75+.045);float ed=smoothstep(.03,.0,tn-t2)*step(-8.,t2)+smoothstep(.05,.0,tf-tn);g=mix(g,vec3(1.),clamp(ed,0.,1.)*.62);
    c=mix(c,g,vetro*smoothstep(0.,.02,tf-tn));}
  }}
 c+=(h1(gl_FragCoord.xy+fract(T))-.5)*.008;O=vec4(c,al);}`;
export type Stato = { buio: number; S: number; sc: number; Lx: number; rot: number; foto: number; eff: number; ps: number; px: number; py: number; vetro: number; inc: number; pelo: number; fg: number; sez: number; spr: number; fr: number[]; an: number[]; b: number[]; l: number[]; carta: number[] };
export class Luce {
  gl: WebGL2RenderingContext; s: Stato = { buio: 0, S: -0.1, sc: 0.5, Lx: 0, rot: 0, foto: 0, eff: 0, ps: 0.13, px: 0, py: 0, vetro: 1, inc: 1, pelo: 1, fg: 1, sez: 0, spr: 0.03, fr: [0, 0, 1, 1], an: [0, 0, 0, 0, 0, 0], b: [0, 0, 0, 0, 0, 0], l: new Array(10).fill(0), carta: [1, 1, 1] };
  t = new Trasporto(); k = 0; w = 0; h = 0; tempo = 0; dpr = 1; private u: Record<string, WebGLUniformLocation | null> = {}; private tf: WebGLTexture; private th: WebGLTexture; private buf = new Uint8Array(GX * GY); private col = [0, 0, 0];
  constructor(public canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true }); if (!gl) throw new Error('webgl2'); this.gl = gl;
    const p = gl.createProgram()!; for (const [t, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as [number, string][]) { const s = gl.createShader(t)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader'); gl.attachShader(p, s); }
    gl.linkProgram(p); gl.useProgram(p); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['R', 'P', 'T', 'buio', 'S', 'sc', 'Lx', 'rot', 'foto', 'eff', 'ps', 'vetro', 'inc', 'pelo', 'fg', 'sez', 'spr', 'fr', 'an', 'b', 'L', 'C', 'Cl', 'carta', 'F', 'H']) this.u[n] = gl.getUniformLocation(p, n);
    const tx = (un: number) => { const t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0 + un); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    this.tf = tx(0); this.th = tx(1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([225, 226, 228, 255])); gl.uniform1i(this.u.F, 0); gl.uniform1i(this.u.H, 1); gl.uniform3fv(this.u.C, LUCI.flatMap((l) => l.c));
    this.accendi(0);
  }
  immagine(im: TexImageSource) { const gl = this.gl; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.th); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); }
  misura(max = 1.5) { const r = this.canvas.getBoundingClientRect(); if (!r.width) return false; this.dpr = Math.min(devicePixelRatio, max); const w = Math.round(r.width * this.dpr), h = Math.round(r.height * this.dpr); if (w !== this.canvas.width || h !== this.canvas.height) { this.canvas.width = w; this.canvas.height = h; } this.w = r.width; this.h = r.height; return true; }
  accendi(k: number) { this.k = k; this.t.azzera(Math.max(0, k)); this.col = k < 0 ? [0, 0, 0] : LUCI[k].c; }
  pronta(n = 9000) { if (this.k >= 0) this.t.lancia(n); }
  disegna(dt = 0) { const gl = this.gl, u = this.u, s = this.s; this.tempo += dt; if (this.k >= 0 && this.t.n < 26000 && s.sez) this.t.lancia(700);
    const m = this.t.n ? 6200 / this.t.n : 0, g = this.t.g; for (let i = 0; i < g.length; i++) this.buf[i] = Math.min(255, Math.sqrt(g[i] * m) * 150);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tf); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, GX, GY, 0, gl.RED, gl.UNSIGNED_BYTE, this.buf);
    gl.uniform2f(u.R, this.canvas.width, this.canvas.height); gl.uniform2f(u.P, s.px, s.py); gl.uniform1f(u.T, this.tempo); for (const n of ['buio', 'S', 'sc', 'Lx', 'rot', 'foto', 'eff', 'ps', 'vetro', 'inc', 'pelo', 'sez', 'spr'] as const) gl.uniform1f(u[n], s[n]);
    gl.uniform1f(u.fg, this.k < 0 ? 0 : s.fg * 1.6); gl.uniform4fv(u.fr, s.fr); gl.uniform1fv(u.an, s.an); gl.uniform1fv(u.b, s.b); gl.uniform1fv(u.L, s.l); gl.uniform3fv(u.Cl, this.col); gl.uniform3fv(u.carta, s.carta); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  /** punto della sezione (x, profondità) in pixel CSS */
  punto(x: number, y: number) { return [this.w / 2 + (this.s.Lx + x * this.s.sc) * this.h, this.h / 2 - (this.s.S - y * this.s.sc) * this.h]; }
}
