// Tre "viste" ginecologiche in tempo reale (WebGL2, nessuna libreria, tutto generato dal codice). Riusabile per altri ginecologi.
//  - ISTERO: dentro l'utero con l'isteroscopio. P = posizione, A = rotazione/inclinazione/giro, C = (polipo, mioma, setto) da 0 a 1.
//  - COLPO: il collo dell'utero al colposcopio. M = maschera dei liquidi (rosso = acido acetico, verde = Lugol), K = area da studiare 0/1.
//  - FOLLI: ecografia dell'ovaio e dell'endometrio. D = giorno del ciclo.
const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const BASE = `#version 300 es
precision highp float;out vec4 o;uniform vec2 R;uniform float T;
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return vn(p)*.55+vn(p*2.1+3.)*.29+vn(p*4.3+9.)*.16;}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
`;
export const ISTERO = BASE + `uniform vec3 P,A,C;uniform float Z;
float muro(vec3 p){
  float z=p.z,g=ss(1.45,3.9,z),w=.17+.98*g,h=.17+.25*ss(1.4,2.5,z);
  float os=exp(-pow((z-1.5)/.13,2.))*.062;w-=os;h-=os;
  float k=length(vec2(p.x/w,p.y/h));float d=(1.-k)*min(w,h);
  float an=atan(p.y,p.x),ca=1.-ss(1.25,1.55,z);d-=ca*.021*(.5+.5*sin(z*30.+sin(an*3.)*1.3+an))*ss(-.6,.1,z);
  d-=(1.-ca)*.016*sin(p.x*7.+1.)*sin(p.y*8.+z*5.);
  d=smin(d,(4.02-.2*p.x*p.x-z)*.92,.3);
  vec3 q=vec3(abs(p.x),p.y,p.z)-vec3(.9,.0,3.58),u=normalize(vec3(.86,0.,.5));float t=dot(q,u);float r=length(q-u*t);
  float tu=min(.1-.035*clamp(t*2.,0.,1.)-r,t+.3);return -smin(-d,-tu,.1);}
float solidi(vec3 p){float s=9.;
  if(C.x>.01){float k=C.x;vec3 c=vec3(.36+.022*sin(T*1.1),.09-.02*cos(T*.9)+(1.-k)*.25,2.78+.02*sin(T*.7));vec3 a=vec3(.4,.36,2.98),b=c-a,q=p-a;float t=clamp(dot(q,b)/dot(b,b),0.,1.);float st=length(q-b*t)-.055*k;vec3 e=(p-c)/vec3(.86,1.,1.18);float bo=length(e)-.165*k-.012*sin(p.x*19.+p.z*13.)*sin(p.y*17.);s=min(s,smin(st,bo,.09));}
  if(C.y>.01)s=min(s,length(p-vec3(-.44,-.42-.4*(1.-C.y),3.02))-.40*C.y-.01*sin(p.x*6.)*sin(p.z*7.));
  if(C.z>.01){float z0=mix(4.,2.62,C.z),hw=.02+.13*max(0.,p.z-z0);vec2 e=vec2(abs(p.x+.02*sin(p.y*6.))-hw,z0-p.z);s=min(s,length(max(e,0.))+min(max(e.x,e.y),0.)-.055);}
  return s;}
float map(vec3 p){return smin(muro(p),solidi(p),.05);}
void main(){vec2 u=(gl_FragCoord.xy*2.-R)/R.y;float rr=length(u);if(rr>1.02){o=vec4(0.,0.,0.,1.);return;}
  u*=1.+.16*rr*rr;float c=cos(A.z),s=sin(A.z);u=mat2(c,-s,s,c)*u;
  float cy=cos(A.x),sy=sin(A.x),cp=cos(A.y),sp=sin(A.y);vec3 F=vec3(sy*cp,sp,cy*cp),X=normalize(cross(vec3(0.,1.,0.),F)),Y=cross(F,X);
  vec3 rd=normalize(F*Z+X*u.x+Y*u.y),ro=P;float t=.02,d=0.;for(int i=0;i<72;i++){d=map(ro+rd*t);if(d<.0016||t>6.)break;t+=d*.93;}
  vec3 p=ro+rd*t;vec2 e=vec2(.004,0.);vec3 n=normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));
  float so=solidi(p),mu=muro(p),sol=ss(.03,-.03,so-mu);float my=sol*C.y*ss(.06,-.02,p.x),po=sol*C.x*ss(-.02,.06,p.x)*(1.-C.z),se=sol*C.z;
  float can=1.-ss(1.3,1.7,p.z);
  vec3 b1=vec3(vn(p*22.),vn(p*22.+7.),vn(p*22.+13.))-.5,b2=vec3(vn(p*55.),vn(p*55.+5.),vn(p*55.+11.))-.5;n=normalize(n+b1*.2*(1.-.5*sol)+b2*.16*(1.-.6*sol));
  float f1=fb(p*3.2),f2=fb(p*9.);vec3 k=mix(vec3(.80,.36,.29),vec3(.93,.62,.53),ss(.3,.7,f1));k=mix(k,vec3(.72,.24,.2),.4*ss(.55,.8,f2));
  float pit=vn(p*30.);k=mix(k,vec3(.99,.82,.74),.34*ss(.68,.9,pit)*(1.-can));
  float ve=ss(.05,.0,abs(vn(p*5.3+2.)-.5)-.0)*ss(.4,.62,vn(p*2.3+5.)),v2=ss(.06,.0,abs(vn(p*12.+4.)-.5))*ss(.45,.7,vn(p*4.+1.));k=mix(k,vec3(.62,.1,.1),.55*max(ve,.6*v2)*(1.-.5*can));
  k=mix(k,vec3(.95,.66,.6)*(.86+.2*f2),can*.75);
  vec3 kp=mix(vec3(.93,.55,.47),vec3(.98,.74,.66),f1);kp=mix(kp,vec3(.68,.13,.12),.36*ss(.045,.0,abs(vn(p*vec3(15.,8.,15.)+1.)-.5)));k=mix(k,kp,po);
  vec3 km=mix(vec3(.95,.80,.71),vec3(.99,.90,.84),f1);km=mix(km,vec3(.66,.14,.13),.5*ss(.05,.0,abs(vn(p*7.+8.)-.5))*ss(.35,.6,vn(p*2.+3.)));k=mix(k,km,my);
  k=mix(k,mix(k,vec3(.95,.72,.66),.55),se);
  float ao=clamp(map(p+n*.09)/.09,0.,1.);float ld=max(0.,dot(n,-rd));float at=1./(1.05+.56*t*t);
  float li=(.20+.95*ld)*at*(.38+.62*ao)*(1.12-.42*rr*rr);vec3 c3=k*li*1.5;c3+=vec3(1.,.97,.92)*pow(ld,46.)*.42*min(at,1.1)*(.5+.8*b2.x+.4);
  c3=mix(c3,vec3(.20,.045,.035)*at*1.2,ss(3.,6.,t));c3+=vec3(.05,.012,.008);
  float sp1=0.;for(int i=0;i<5;i++){float fi=float(i);vec2 c0=vec2(sin(fi*2.4+T*.07*(1.+fi*.2)),cos(fi*3.7+T*.05))*.8;sp1+=ss(.013+.006*sin(fi),.0,length(u-c0));}c3+=sp1*.10;
  c3=c3/(c3+.62)*1.42;c3=pow(c3,vec3(.96,1.04,1.06));c3*=ss(1.01,.965,rr);o=vec4(c3,1.);}`;
export const COLPO = BASE + `uniform sampler2D M;uniform float K;
vec2 vor(vec2 x){vec2 n=floor(x),f=fract(x);float a=9.,b=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),r=g+vec2(h1(vec3(n+g,1.)),h1(vec3(n+g,7.)))-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(sqrt(a),sqrt(b)-sqrt(a));}
float alt(vec2 u){float r=length(u),a=.42*sqrt(max(0.,1.-r*r*.92));a-=.20*exp(-dot(u/vec2(.17,.075),u/vec2(.17,.075)));a+=.012*fb(vec3(u*7.,1.));float e=1.-ss(.24,.32,r+.07*(fb(vec3(u*4.,3.))-.5)*2.);a+=e*.022*(1.-vor(u*24.).x);return a;}
void main(){vec2 s=(gl_FragCoord.xy*2.-R)/R.y;float rr=length(s);if(rr>1.02){o=vec4(0.,0.,0.,1.);return;}
  vec2 u=s*.93+vec2(sin(T*.31),cos(T*.26))*.008;float r=length(u*vec2(1.,1.05));vec2 m=texture(M,gl_FragCoord.xy/R).rg;
  float n1=fb(vec3(u*4.,3.))-.5,ec=1.-ss(.262,.292,r+.14*n1),n2=fb(vec3(u*11.,5.));vec2 vo=vor(u*24.);
  vec3 sq=mix(vec3(.90,.60,.56),vec3(.82,.46,.45),ss(.3,.75,fb(vec3(u*3.,8.))));float ve=ss(.05,.0,abs(vn(vec3(u*8.,2.))-.5))*ss(.5,.7,vn(vec3(u*3.,4.)));sq=mix(sq,vec3(.70,.2,.22),.38*ve);
  vec3 co=mix(vec3(.80,.27,.23),vec3(.62,.13,.13),ss(.15,.7,vo.x));
  vec2 lc=u-vec2(.20,.35);float la=atan(lc.y,lc.x);float ld=length(lc*vec2(.85,1.25))-(.175+.045*sin(la*3.+1.)+.03*sin(la*7.)+.05*n1);float le=ss(.012,-.012,ld)*(1.-ec)*K;
  float hal=ss(.12,.0,abs(r+.14*n1-.31))*(1.-ec);
  vec2 mo=vor(u*30.);float mos=ss(.10,.02,mo.y);
  float A=m.r,L=m.g;
  sq=mix(sq,vec3(.93,.72,.68),.28*A);sq=mix(sq,vec3(.95,.82,.78),.35*hal*A);co=mix(co,mix(vec3(.90,.62,.57),vec3(.74,.33,.31),ss(.1,.6,vo.x)),.75*A);
  vec3 lw=mix(vec3(.97,.94,.90),vec3(.80,.42,.38),.55*mos*ss(-.02,-.06,ld));vec3 base=mix(sq,lw,le*(.10+.90*A));
  vec3 br=mix(vec3(.30,.125,.05),vec3(.17,.06,.025),ss(.3,.75,n2));base=mix(base,mix(br,mix(vec3(.87,.63,.22),vec3(.74,.47,.13),n2),le),L*.94);co=mix(co,mix(vec3(.80,.40,.26),vec3(.56,.20,.12),ss(.1,.6,vo.x)),L*.75);
  vec3 k=mix(base,co,ec);
  float o1=length(u/vec2(.115,.034)+vec2(0.,u.x*u.x*9.));k=mix(k,vec3(.13,.02,.02),ss(1.25,.7,o1));
  float fo=ss(.86,.96,r+.03*n1);k=mix(k,mix(vec3(.66,.27,.28),vec3(.34,.13,.05),L)*(.55+.45*sin(atan(u.y,u.x)*9.+n1*8.)*.3),fo);
  vec2 e=vec2(.006,0.);vec3 n=normalize(vec3(alt(u-e.xy)-alt(u+e.xy),alt(u-e.yx)-alt(u+e.yx),.014));vec3 l=normalize(vec3(-.30,-.28,1.));float df=max(0.,dot(n,l));vec3 H=normalize(l+vec3(0.,0.,1.));
  float lu=.24+.98*df;lu*=1.08-.5*rr*rr;lu*=1.-.45*ss(.84,.95,r)*ss(1.08,.95,r);vec3 c=k*lu*1.12;c+=vec3(1.,.98,.95)*pow(max(0.,dot(n,H)),150.)*.2*ss(.46,.7,fb(vec3(u*16.,T*.02)));
  float bo=ss(.02,.3,m.r*(1.-m.r)*4.)*.12*(1.-L);c+=bo;c=c/(c+.6)*1.5;c*=ss(1.01,.965,rr);o=vec4(c,1.);}`;
export const FOLLI = BASE + `uniform float D,G,E,F;
float el(vec2 p,vec2 c,vec2 r,float a){p-=c;float s=sin(a),k=cos(a);p=mat2(k,-s,s,k)*p;return (length(p/r)-1.)*min(r.x,r.y);}
float eco(vec2 p,out float liq){liq=0.;float b=.20+.16*fb(vec3(p*.09,1.))+.10*ss(6.,0.,abs(p.y-17.-2.*sin(p.x*.07)));
  float ut=el(p,vec2(-19.,40.),vec2(28.,15.5),-.16);b=mix(b,.30+.07*vn(vec3(p*.4,2.)),ss(.6,-.6,ut));b+=.34*ss(1.1,.0,abs(ut));
  vec2 q=p-vec2(-22.,39.6);float s=sin(-.16),k=cos(-.16);q=mat2(k,-s,s,k)*q;float lun=1.-ss(15.,18.5,abs(q.x)),hh=E*.5*sqrt(max(.05,1.-pow(q.x/20.,2.)));float ed=abs(q.y)-hh;float dn=mix(.17,.80,F);b=mix(b,dn,lun*ss(.5,-.5,ed));b+=lun*(1.-F)*(.62*ss(.75,.0,abs(ed))+.55*ss(.6,.0,abs(q.y)));
  float ov=el(p,vec2(27.,41.),vec2(18.5,14.)+max(0.,G-14.)*.18,.12);b=mix(b,.36+.09*vn(vec3(p*.5,4.)),ss(.7,-.7,ov));b+=.26*ss(1.,.0,abs(ov));
  vec4 pc[6];pc[0]=vec4(14.5,36.,2.6,0.);pc[1]=vec4(40.,37.,2.3,0.);pc[2]=vec4(38.5,46.,2.7,0.);pc[3]=vec4(16.,46.,2.1,0.);pc[4]=vec4(33.,31.8,1.9,0.);pc[5]=vec4(22.,51.2,1.8,0.);
  for(int i=0;i<6;i++){float d=length((p-pc[i].xy)*vec2(1.,1.08))-pc[i].z;float m=ss(.45,-.45,d);b=mix(b,.02,m);liq=max(liq,m);b+=.28*ss(.8,.0,abs(d-.4));}
  vec2 g=p-vec2(26.5,41.5);float an=atan(g.y,g.x),ir=F*(1.6*sin(an*3.+1.)+1.1*sin(an*5.));float d=length(g*vec2(1.,1.07))-G*.5-ir;float m=ss(.5,-.5,d);float lace=F*(.16+.5*ss(.12,.0,abs(vn(vec3(g*.45,3.))-.5)));b=mix(b,.02+lace,m);liq=max(liq,m*(1.-.7*F));b+=.42*ss(1.2,.0,abs(d-.5));
  if(F>.01){float fl=el(p,vec2(6.,60.),vec2(17.,3.6),-.1);float z=ss(.5,-.5,fl)*F;b=mix(b,.03,z);liq=max(liq,z);}
  return b;}
void main(){vec2 x=vec2(gl_FragCoord.x-R.x*.5,R.y-gl_FragCoord.y)/R.y;float H=78.;vec2 p=vec2(x.x*H,x.y*H);vec2 c=vec2(0.,-34.);vec2 v=p-c;float r=length(v),th=atan(v.x,v.y);float r0=37.,r1=108.;
  if(r<r0||r>r1||abs(th)>.66){o=vec4(.031,.043,.094,1.);return;}
  float l,b=eco(p,l),en=0.,lz;for(int i=1;i<=9;i++){vec2 q=c+normalize(v)*(r-float(i)*1.9);if(r-float(i)*1.9<r0)break;eco(q,lz);en+=lz;}b*=1.+.17*en*(1.-l);
  float t=floor(T*14.);vec2 g=vec2(th*170.,r*1.5);float n=vn(vec3(g*vec2(1.,1.),t*.21)),n2=h1(vec3(floor(g*1.7),mod(t,17.))),n3=vn(vec3(g*.42,9.));b*=.34+1.0*n*n+.36*n2*n+.34*n3;b+=.018*n2;
  b*=mix(1.12,.74,(r-r0)/(r1-r0));b*=ss(.66,.645,abs(th))*ss(r1,r1-1.5,r)*ss(r0,r0+.8,r);b=pow(clamp(b,0.,1.),.94);b=b/(b+.42)*1.42;o=vec4(b*vec3(.93,.97,1.)+vec3(.012,.018,.04),1.);}`;
export class Ottica {
  ok = false; scala = 1; private gl!: WebGL2RenderingContext; private pr!: WebGLProgram; private U = new Map<string, WebGLUniformLocation | null>(); private t0 = performance.now(); private lento = 0; private tx: WebGLTexture | null = null;
  constructor(public canvas: HTMLCanvasElement, fs: string, private lato = 620, trasparente = false) {
    const gl = canvas.getContext('webgl2', { alpha: trasparente, antialias: false, powerPreference: 'high-performance' }); if (!gl) return; this.gl = gl;
    const s = (t: number, c: string) => { const h = gl.createShader(t)!; gl.shaderSource(h, c); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(h)); return h; };
    const p = (this.pr = gl.createProgram()!); gl.attachShader(p, s(gl.VERTEX_SHADER, VS)); gl.attachShader(p, s(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return; gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); this.ok = true; this.misura();
  }
  private u(n: string) { if (!this.U.has(n)) this.U.set(n, this.gl.getUniformLocation(this.pr, n)); return this.U.get(n)!; }
  set(n: string, ...v: number[]) { if (!this.ok) return; const { gl } = this, l = this.u(n); if (v.length === 1) gl.uniform1f(l, v[0]); else if (v.length === 2) gl.uniform2f(l, v[0], v[1]); else gl.uniform3f(l, v[0], v[1], v[2]); }
  /** Carica una maschera quadrata RGBA (usata dal colposcopio). */
  maschera(c: HTMLCanvasElement) { if (!this.ok) return; const { gl } = this; if (!this.tx) { this.tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tx); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); } gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); }
  /** Come maschera(), ma da un array RGBA gia' con la prima riga in basso: i quattro canali restano indipendenti (niente alfa premoltiplicato). */
  dati(d: Uint8Array, n: number) { if (!this.ok) return; const { gl } = this; if (!this.tx) { this.tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tx); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); } gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); }
  misura() { if (!this.ok) return; const c = this.canvas, r = { width: c.clientWidth, height: c.clientHeight }; if (!r.width) return; const h = Math.min(this.lato, r.height * Math.min(1.5, devicePixelRatio)) * this.scala; c.height = Math.round(h); c.width = Math.round((h * r.width) / r.height); this.gl.viewport(0, 0, c.width, c.height); }
  disegna(ms = 16) { if (!this.ok) return; if (ms > 48) this.lento++; else this.lento = Math.max(0, this.lento - 1); if (this.lento > 8 && this.scala > 0.45) { this.scala *= 0.8; this.lento = 0; this.misura(); } this.set('R', this.canvas.width, this.canvas.height); this.set('T', ((performance.now() - this.t0) / 1000) % 600); this.gl.drawArrays(this.gl.TRIANGLES, 0, 3); }
}
