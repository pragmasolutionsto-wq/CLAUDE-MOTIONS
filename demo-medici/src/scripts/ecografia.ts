// Ecografia in tempo reale, senza librerie: un feto disegnato con funzioni di distanza, tagliato dal piano della sonda (o ricostruito in 3D).
// Riusabile per altri ginecologi. `v`: sett (10-36), az (rotazione della sonda, 0 = lungo il corpo, PI/2 = di traverso), x/z (spostamento), inc (inclinazione), prof (profondità in unità), g3 (0 sezione, 1 ricostruzione), ry/rx (giro in 3D).
export interface VistaEco { sett: number; az: number; x: number; z: number; inc: number; prof: number; ry: number; rx: number; zoom: number }
export const ECO: VistaEco = { sett: 21, az: 0, x: 0.5, z: 0, inc: 0, prof: 2.1, ry: 0.5, rx: 0.2, zoom: 1 };
const VS = `#version 300 es
in vec2 a;out vec2 u;void main(){u=a;gl_Position=vec4(a,0.,1.);}`;
const FS = `#version 300 es
precision highp float;in vec2 u;out vec4 o;
uniform vec2 R;uniform float T,S,G3,PR;uniform vec4 PO;uniform vec3 CAM;uniform float PASSI;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float sm(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float el(vec3 p,vec3 r){float k=length(p/r);return k*(k-1.)/max(length(p/(r*r)),1e-3);}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r;}
float cap2(vec3 p,vec3 a,vec3 b,float r,float s){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r,s,h);}
// proporzioni secondo la settimana: tr = tronco, mb = grossezza degli arti, sc = grandezza
float tr,mb,sc;
vec3 an(vec3 p){return vec3(p.x,p.y,abs(p.z));}
vec3 tq(float x,float y,float z){return vec3(.3+(x-.3)*tr,y*mix(.8,1.05,clamp((tr-.6)/.5,0.,1.)),z*mix(.8,1.08,clamp((tr-.6)/.5,0.,1.)));}
float testa(vec3 p){float d=el(p-vec3(-.05,.0,0.),vec3(.285,.315,.245));
 d=sm(d,el(p-vec3(.10,.15,0.),vec3(.17,.16,.155)),.1);           // viso
 d=sm(d,el(p-vec3(-.045,.262,0.),vec3(.13,.055,.13)),.05);        // fronte
 d=sm(d,cap2(p,vec3(.05,.285,0.),vec3(.112,.335,0.),.014,.026),.055);  // naso
 d=sm(d,length(p-vec3(.166,.303,0.))-.022,.035);                  // labbro
 d=sm(d,length(p-vec3(.197,.292,0.))-.02,.03);
 d=sm(d,el(p-vec3(.245,.255,0.),vec3(.045,.045,.05)),.05);         // mento
 vec3 q=an(p);d=sm(d,el(q-vec3(.12,.23,.075),vec3(.075,.06,.06)),.06); // guance
 d=-sm(-d,length(q-vec3(.055,.292,.072))-.026,.04);               // orbite
 d=sm(d,el(q-vec3(.045,.302,.07),vec3(.022,.018,.034)),.02);
 vec3 e=q-vec3(.07,.02,.236);d=sm(d,max(el(e,vec3(.062,.05,.022)),-(length(e-vec3(0.,0.,.022))-.026)),.02);
 return d;}
float corpo(vec3 p){float d=testa(p);vec3 q=an(p);
 d=sm(d,cap2(p,vec3(.14,-.05,0.),tq(.42,-.04,0.),.12,.13),.1);
 float t=el(p-tq(.56,-.03,0.),vec3(.27*tr,.19,.185));t=sm(t,el(p-tq(.84,.0,0.),vec3(.28*tr,.22,.205)),.12);t=sm(t,el(p-tq(1.09,-.06,0.),vec3(.18*tr,.16,.18)),.12);d=sm(d,t,.08);
 vec3 a0=tq(.44,.03,.17),a1=tq(.61,.17,.28),a2=vec3(.385,.335,.14);
 d=sm(d,cap2(q,a0,a1,.082*mb,.062*mb),.06);d=sm(d,cap2(q,a1,a2,.060*mb,.040*mb),.03);
 vec3 m=a2+vec3(-.045,.02,-.02);d=sm(d,el(q-m,vec3(.052,.034,.046)*mb),.03);
 for(int i=0;i<4;i++){float k=float(i);d=sm(d,cap(q,m+vec3(-.02,.004,-.034+.022*k),m+vec3(-.088+.008*abs(k-1.5),-.012,-.042+.026*k),.0125*mb),.012);}
 vec3 l0=tq(1.1,.0,.105),l1=tq(.93,.34,.15),l2=tq(1.2,.27,.06);
 d=sm(d,cap2(q,l0,l1,.115*mb,.078*mb),.07);d=sm(d,cap2(q,l1,l2,.074*mb,.044*mb),.035);
 vec3 f=l2+vec3(.035,.0,.0);vec3 fq=(q-f)*vec3(1.35,1.,.85);d=sm(d,cap2(fq,vec3(0.,.0,0.),vec3(-.02,.135,.012),.038*mb,.036*mb)*.85,.03);for(int i=0;i<5;i++){float k=float(i);d=sm(d,length(q-f-vec3(-.018,.168-.008*k,-.026+.017*k))-(.0165-.0016*k)*mb,.012);}
 return d;}
float vert(vec3 p){float x=clamp(p.x,.2,.3+.83*tr);float y=-.125-.05*sin((x-.2)*3.0/tr*.9)-.0;float f=.046*mix(.75,1.,tr);float i=(floor(p.x/f)+.5)*f;i=clamp(i,.2,.3+.83*tr);vec3 q=vec3(p.x-i,p.y-y,abs(p.z));float a=el(q-vec3(0.,.012,0.),vec3(.0135,.013,.018));float b=el(q-vec3(0.,-.028,.03),vec3(.010,.012,.010));return min(a,b);}
float cranio(vec3 p){float d=el(p-vec3(-.05,.0,0.),vec3(.272,.302,.232));d=abs(d)-.006;d=max(d,p.x-.15-p.y*.35);
 float v=el(p-vec3(.11,.17,0.),vec3(.12,.13,.11));d=min(d,max(abs(v)-.007,-(p.y-.2)));d=min(d,cap(p,vec3(.06,.285,0.),vec3(.1,.325,0.),.008));vec3 q=an(p);d=min(d,cap(q,vec3(.16,.1,.10),vec3(.225,.245,.02),.010));return d;}
float ossa(vec3 p){float d=min(cranio(p),vert(p));vec3 q=an(p);
 float g=el(p-tq(.56,-.02,0.),vec3(.235*tr,.168,.165));float c=max(abs(g)-.007,abs(fract(p.x/(.052*tr)+p.y*.8)-.5)*.052*tr-.009);c=max(c,-(.17-abs(p.x-tq(.56,0.,0.).x)/tr)*-1.-.02);if(q.z>.05*tr)d=min(d,c);
 vec3 a0=tq(.44,.03,.17),a1=tq(.61,.17,.28),a2=vec3(.385,.335,.14);d=min(d,cap(q,mix(a0,a1,.12),mix(a0,a1,.9),.016*mb));d=min(d,cap(q,mix(a1,a2,.12),mix(a1,a2,.86),.012*mb));
 vec3 l0=tq(1.1,.0,.105),l1=tq(.93,.34,.15),l2=tq(1.2,.27,.06);d=min(d,cap(q,mix(l0,l1,.1),mix(l0,l1,.9),.019*mb));d=min(d,cap(q,mix(l1,l2,.1),mix(l1,l2,.88),.013*mb));
 return d;}
float batti(){float f=fract(T*2.4);return exp(-pow((f-.18)/.09,2.))-.35*exp(-pow((f-.45)/.12,2.));}
// eco di un punto: restituisce luminosità 0-1
vec3 mondo(vec2 s){float c=cos(PO.x),n=sin(PO.x);float ci=cos(PO.w),si=sin(PO.w);vec3 X=vec3(c,0.,n),Z=vec3(-n,0.,c),D=vec3(0.,-1.,0.);vec3 D2=D*ci+Z*si;return vec3(PO.y,mix(.74,1.04,S),PO.z)+X*s.x+D2*s.y;}
float eco(vec3 w,float r,out float os){w+=(vec3(vn(w.xy*46.+w.z*31.),vn(w.yx*51.+w.z*27.+9.),vn(w.zy*44.+3.))-.5)*.0115;vec3 p=w/sc;p-=vec3(0.);float d=corpo(p);os=ossa(p)*sc;
 float ut=el(w-vec3(.42,-.1,0.)*mix(.7,1.,S),vec3(1.32,.74,.95)*mix(.62,1.12,S));float pt=.21*smoothstep(-.02,-.34,w.y)*smoothstep(1.15,.55,abs(w.x-.75))*mix(.8,1.1,S);float pl=ut+pt*(.9+.25*vn(w.xz*4.))+.012*vn(w.xy*17.);
 float b;
 if(ut>0.){float y=r;b=.17+.26*vn(vec2(w.x*2.+w.z*2.,w.y*15.))+.16*vn(w.xy*7.+w.z*5.)-.16*smoothstep(.55,.85,vn(w.xy*3.1+w.z*2.+4.));b+=.30*smoothstep(.018,.0,abs(y-.10-.01*sin(w.x*3.)));b+=.24*smoothstep(.014,.0,abs(y-.17-.012*sin(w.x*4.+1.)));b+=.4*smoothstep(.03,.0,ut);b*=mix(1.2,.66,smoothstep(.12,.55,y));}
 else if(pt>.02&&pl>0.&&d>.015){b=.40+.16*vn(w.xy*11.+w.z*9.)-.18*smoothstep(.6,.9,vn(w.xy*5.+7.));b+=.16*smoothstep(.022,.0,abs(pl));}
 else{b=.028+.03*vn(w.xy*7.);b+=.10*smoothstep(.55,.0,r)*vn(vec2(w.x*2.,w.y*30.));
  float cz=.05*sin(w.x*26.),cy=.05*cos(w.x*26.);vec3 k0=tq(.84,.2,0.)*sc;float cd=length(vec2(w.y-(k0.y+.10+(w.x-k0.x)*.35)-cy*.6,w.z+.16-cz))-.02;if(w.x>k0.x&&w.x<k0.x+.42)b=max(b,.42*smoothstep(.014,.0,cd));}
 if(d<0.){float ob0=0.;float f=vn3(p*vec3(26.,34.,30.));b=.25+.17*f+.22*vn(p.xy*9.+p.z*7.);float t=testa(p);
  if(t<-.015&&p.x<.225){float cv=el(p-vec3(-.05,0.,0.),vec3(.262,.292,.222));cv=max(cv,p.x-.14-p.y*.35);if(cv<0.){b=.15+.10*f+.05*vn(p.xy*14.);b+=.42*smoothstep(.008,.0,abs(p.z))*smoothstep(-.02,-.05,cv)*abs(sin(PO.x));vec3 q=an(p);float ch=el(q-vec3(-.06,-.06,.075),vec3(.12,.035,.028));b=mix(b,.55,smoothstep(.01,-.01,ch));float ve=el(q-vec3(-.05,.04,.055),vec3(.10,.07,.018));b=mix(b,.02,smoothstep(.006,-.004,ve));float cb=el(q-vec3(.07,-.17,.05),vec3(.055,.045,.055));b=mix(b,.30+.2*sin(p.y*220.),smoothstep(.01,-.01,cb));}}
  vec3 c0=tq(.57,.03,.02);float bt=batti();vec3 hq=p-c0;float he=el(hq,vec3(.10*tr,.098,.092)*(1.+.05*bt));
  float po=el(an(p)-tq(.55,-.02,.09),vec3(.17*tr,.125,.075));b=mix(b,.42+.16*f,smoothstep(.01,-.01,po));
  if(he<.014){vec2 y=mat2(.80,-.60,.60,.80)*hq.yz/tr;float z=hq.x/tr*.8;float k=bt*.006;float ch=el(vec3(y.x-.030,y.y-.031,z),vec3(.040-k*1.6,.022-k,.05));ch=min(ch,el(vec3(y.x-.026,y.y+.030,z),vec3(.036-k*1.4,.023-k,.05)));ch=min(ch,el(vec3(y.x+.040,y.y-.029,z),vec3(.024+k,.024+k,.045)));ch=min(ch,el(vec3(y.x+.040,y.y+.028,z),vec3(.023+k,.023+k,.045)));b=mix(b,mix(.02,.56,smoothstep(-.004,.006,ch)),smoothstep(.0,-.012,he));b+=.34*smoothstep(.012,.0,abs(he))*(1.-ob0);}
  float st=el(p-tq(.76,.03,.09),vec3(.05,.04,.035));b=mix(b,.015,smoothstep(.004,-.006,st));float bl=el(p-tq(1.03,.06,0.),vec3(.04,.035,.03));b=mix(b,.015,smoothstep(.004,-.006,bl));
  float ao=length(p.yz-vec2(-.095,.0))-.012*(1.+.12*bt);if(p.x>.5&&p.x<1.)b=mix(b,.02,smoothstep(.004,-.003,ao));
  float mr=length(p.yz-vec2(-.112,.0))-.008;if(p.x>.2&&p.x<.95)b=mix(b,.05,smoothstep(.003,-.003,mr)*.7);
  b+=.22*smoothstep(.016,.0,-d);}
 return b;}
void main(){sc=mix(.62,1.18,S);tr=mix(.62,1.12,smoothstep(0.,.8,S));mb=mix(.78,1.12,S);float asp=R.x/R.y;
 if(G3<.5){
  vec2 s=vec2(u.x*asp,1.-u.y)*.5;float r0=.17,ap=.60;vec2 c=vec2(0.,-r0*cos(ap)+.012);vec2 q=s-c;float r=length(q)-r0,th=atan(q.x,q.y);float rm=.985-c.y-r0;
  if(r<0.||r>rm||abs(th)>ap){o=vec4(0.,0.,0.,1.);return;}
  float t=floor(T*18.);vec2 dir=vec2(sin(th),cos(th));vec3 w=mondo((c+dir*(r0+r)-vec2(0.,c.y+r0))*PR);float dep=r*PR;float os;float b=eco(w,dep,os);
  float ob=smoothstep(.013*sc,.0,os);
  float e=.012;float on,of;eco(w,dep,on);vec3 wu=mondo((c+dir*(r0+r-e)-vec2(0.,c.y+r0))*PR);float df=corpo(wu/sc)-corpo(w/sc);float spec=clamp(df*sc/(e*PR),0.,1.);
  float dd=corpo(w/sc)*sc;b+=.42*spec*smoothstep(.03,.0,abs(dd));b=mix(b,1.02,ob*(.34+.66*spec));
  float sh=0.;float jt=h1(floor(vec2(th*900.,r*500.)));for(int i=1;i<=26;i++){float k=(float(i)-jt)/26.;vec3 ws=mondo((c+dir*(r0+r*(1.-k))-vec2(0.,c.y+r0))*PR);float od=ossa(ws/sc)*sc;sh=max(sh,smoothstep(.034,.0,od));}
  b*=1.-.62*sh*(1.-ob);
  vec2 g=vec2(th*(70.+r*120.)*1.5,r*330.);float n1=vn(g+t*vec2(3.7,.0)*.0+vec2(t*.13,0.)),n2=h1(floor(g*1.3)+floor(t*.5)),n3=vn(g*.45+31.);float sp=.45+.9*n1*n1+.35*n2*n1+.25*n3;b*=sp;b*=.9+.2*sin(th*310.)*.35;b*=mix(1.18,.72,r/rm);b*=smoothstep(0.,.02,r)*smoothstep(ap,ap-.012,abs(th))*smoothstep(rm,rm-.01,r);
  b=pow(clamp(b,0.,1.),1.12);b=b/(b+.55)*1.5;o=vec4(b*vec3(.955,.97,1.),1.);return;}
 vec2 s=vec2(u.x*asp,u.y);float cy=cos(CAM.x),sy=sin(CAM.x),cx=cos(CAM.y),sx=sin(CAM.y);vec3 ce=vec3(mix(.42,.56,S),.02,0.);
 vec3 F=normalize(vec3(-sy*cx,-sx,-cy*cx)),X=normalize(cross(F,vec3(0.,1.,0.))),Y=cross(X,F);vec3 ro=ce-F*3.4,rd=normalize(F*3.4+(X*s.x+Y*s.y)*mix(.74,.92,S)/CAM.z);float d=2.,dst;bool hit=false;float mn=9.;
 for(int i=0;i<80;i++){dst=corpo(ro+rd*d);mn=min(mn,dst);if(dst<.0018){hit=true;break;}d+=dst*.82;if(d>5.)break;}
 vec3 bg=vec3(.035,.018,.012);float gr=h1(gl_FragCoord.xy+fract(T)*7.);
 if(!hit){float a=exp(-mn*16.);o=vec4(bg+vec3(.20,.10,.05)*a*.5+gr*.012,1.);return;}
 vec3 p=ro+rd*d;vec2 E=vec2(.0035,0.);vec3 n=normalize(vec3(corpo(p+E.xyy)-corpo(p-E.xyy),corpo(p+E.yxy)-corpo(p-E.yxy),corpo(p+E.yyx)-corpo(p-E.yyx)));
 float bu=vn3(p*38.)*.6+vn3(p*90.)*.4;n=normalize(n+(bu-.5)*.32);vec3 L=normalize(X*-.55+Y*.75-F*.55);float df=max(0.,dot(n,L)),fr=pow(1.-max(0.,dot(n,-rd)),2.2);float ao=clamp(corpo(p+n*.07)/.07,0.,1.);
 float sha=1.,t=.04;for(int i=0;i<14;i++){float q=corpo(p+L*t);sha=min(sha,7.*q/t);t+=clamp(q,.02,.09);if(sha<.02||t>.9)break;}sha=clamp(sha,0.,1.);
 float l=(.16+.84*df*(.35+.65*sha))*(.45+.55*ao)+.10*fr;l*=.86+.28*bu;vec3 c=mix(vec3(.13,.045,.02),vec3(.78,.42,.22),smoothstep(0.,.62,l));c=mix(c,vec3(1.,.84,.64),smoothstep(.5,1.05,l));o=vec4(c*(.95+.08*gr),1.);}`;
export class Ecografia {
  v: VistaEco = { ...ECO }; g3 = false; ok = false; scala = 1; private gl!: WebGL2RenderingContext; private U: Record<string, WebGLUniformLocation | null> = {}; private t0 = performance.now(); private lento = 0;
  constructor(public canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) return; this.gl = gl;
    const s = (t: number, c: string) => { const h = gl.createShader(t)!; gl.shaderSource(h, c); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(h)); return h; };
    const p = gl.createProgram()!; gl.attachShader(p, s(gl.VERTEX_SHADER, VS)); gl.attachShader(p, s(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return; gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['R', 'T', 'S', 'G3', 'PR', 'PO', 'CAM']) this.U[n] = gl.getUniformLocation(p, n); this.ok = true; this.misura();
  }
  misura() { if (!this.ok) return; const c = this.canvas, r = c.getBoundingClientRect(); if (!r.width) return; const lato = Math.min(620, r.height * Math.min(1.5, devicePixelRatio)) * this.scala; c.height = Math.round(lato); c.width = Math.round((lato * r.width) / r.height); this.gl.viewport(0, 0, c.width, c.height); }
  get s() { return Math.min(1, Math.max(0, (this.v.sett - 11) / 24)); }
  disegna(ms = 16) {
    if (!this.ok) return; if (ms > 48) this.lento++; else this.lento = Math.max(0, this.lento - 1); if (this.lento > 8 && this.scala > 0.45) { this.scala *= 0.8; this.lento = 0; this.misura(); }
    const { gl, U, v } = this; gl.uniform2f(U.R, this.canvas.width, this.canvas.height); gl.uniform1f(U.T, ((performance.now() - this.t0) / 1000) % 600); gl.uniform1f(U.S, this.s); gl.uniform1f(U.G3, this.g3 ? 1 : 0); gl.uniform1f(U.PR, v.prof * 1.0); gl.uniform4f(U.PO, v.az, v.x, v.z, v.inc); gl.uniform3f(U.CAM, v.ry, v.rx, v.zoom); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /** Punto del feto (coordinate anatomiche) → pixel dell'immagine in sezione, con la distanza dal piano. */
  punto(x: number, y: number, z: number) {
    const { v, s } = this, sc = 0.62 + 0.56 * s, k = Math.min(1, s / 0.8), ts = k * k * (3 - 2 * k), tr = 0.62 + 0.5 * ts, w = [x > 0.3 ? 0.3 + (x - 0.3) * tr : x, y, z].map((n) => n * sc), c = Math.cos(v.az), n = Math.sin(v.az), dx = w[0] - v.x, dy = w[1] - (0.74 + 0.3 * s), dz = w[2] - v.z;
    const sx = dx * c + dz * n, zz = -dx * n + dz * c, D = -dy, sy = D * Math.cos(v.inc) + zz * Math.sin(v.inc), fuori = -D * Math.sin(v.inc) + zz * Math.cos(v.inc), r = this.canvas.getBoundingClientRect(), H = r.height, c0 = 0.012 - 0.17 * Math.cos(0.6) + 0.17;
    return { x: r.width / 2 + (sx / v.prof) * H, y: (sy / v.prof + c0) * H, fuori };
  }
}
