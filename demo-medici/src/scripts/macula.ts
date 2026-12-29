// La macula vista in sezione (OCT) e quello che vede l'occhio quando si gonfia: due fragment shader da usare con la classe `Ottica` di ottica.ts. Tutto generato dal codice; `VISTA` deforma una foto caricata con `maschera()`. Riusabile per altri oculisti.
// OCT: F = liquido 0..1, X = posizione del rigonfiamento (-1..1), C = cisti nella retina 0..1.
// VISTA: F e X come sopra, S = lato della foto visibile (zoom), P = centro della foto.
const TESTA = `#version 300 es
precision highp float;out vec4 o;uniform vec2 R;uniform float T;uniform float F,X,C;
float h1(vec2 p){p=fract(p*vec2(.1031,.11369)*3.);p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x*1.7);}
float vn(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.03+3.1)*.27+vn(p*4.1+7.7)*.15+vn(p*8.3+1.3)*.08;}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
`;
export const OCT = TESTA + `float riga(float y,float c,float w){return ss(w,w*.25,abs(y-c));}
void main(){vec2 u=(gl_FragCoord.xy*2.-R)/R.y;float A=R.x/R.y;float x=u.x/A;
  float cu=.10*x*x;float g=(x-X*.55);float du=F*.30*exp(-g*g*16.)*ss(1.1,.0,abs(g)*1.6);float pit=exp(-x*x*34.);
  float y=u.y*.74+.13-cu;                       // 0 = epitelio pigmentato
  float rpe=.010*sin(x*7.)+F*.05*exp(-(g+.12)*(g+.12)*70.)+F*.035*exp(-(g-.16)*(g-.16)*90.);
  float b=rpe+du+.05;                             // base dei fotorecettori
  float onl=.13+.07*pit,opl=.028*(1.-pit*.7),inl=.07*(1.-pit*.98),ipl=.055*(1.-pit*.98),gcl=.08*(1.-pit)*(.72+.6*exp(-pow(abs(abs(x)-.34)/.18,2.))),nfl=(.022+.030*ss(.3,1.,x)+.012*ss(.3,1.,-x))*(1.-pit);
  float sp=F*C*.06*exp(-g*g*9.);onl+=sp;inl+=sp*.8;
  float y1=b+onl,y2=y1+opl,y3=y2+inl,y4=y3+ipl,y5=y4+gcl,y6=y5+nfl;
  float v=.045;float e=.012;
  float ch=ss(-.34-.05*sin(x*3.),-.02,y-rpe);float por=fb(vec2(x*A*7.,y*13.));v=mix(v,.30*ch*(.5+.9*por),step(y,rpe-.012));
  v=mix(v,.10,ss(b-e,b,y)*ss(y1+e,y1,y));v=mix(v,.44,ss(y1-e,y1,y)*ss(y2+e,y2,y));v=mix(v,.19,ss(y2-e*.4,y2+e,y)*ss(y3+e,y3,y));v=mix(v,.40,ss(y3-e,y3,y)*ss(y4+e,y4,y));v=mix(v,.25,ss(y4-e,y4,y)*ss(y5+e,y5,y));v=mix(v,.80,ss(y5-e,y5,y)*ss(y6+e*.6,y6,y)*step(.004,nfl));
  v+=.22*riga(y,y6,.012)*step(.5,1.-ss(y6+.01,y6+.02,y));
  v=max(v,.30*riga(y,b+.040,.010));v=max(v,.74*riga(y,b+.006,.016)*(1.-.45*F*exp(-g*g*40.)));
  float sub=ss(rpe+.016,rpe+.026,y)*ss(b-.010,b-.022,y);v=mix(v,.035,sub*step(.03,du));
  v=max(v,.95*riga(y,rpe,.021));
  // cisti nella retina
  if(F*C>.02)for(int i=0;i<7;i++){float k=float(i);vec2 c=vec2(X*.55+(h1(vec2(k,2.))-.5)*.62,0.);float loc=mix(y1-.05,y2+.04,step(.5,h1(vec2(k,5.))))+0.;vec2 r=vec2(.030+.045*h1(vec2(k,8.)),.024+.036*h1(vec2(k,9.)))*ss(.05*k,.35+.09*k,F*C);vec2 d=(vec2(x,y)-vec2(c.x,loc))/max(r,vec2(.001));float m=ss(1.08,.86,length(d));v=mix(v,.05,m*step(.004,r.y));v+=.16*ss(.16,.0,abs(length(d)-1.05))*step(.004,r.y);}
  v*=1.-.42*step(y,rpe-.02)*F*exp(-g*g*12.);
  float sk=h1(floor(gl_FragCoord.xy*vec2(.62,.9))+3.),s2=h1(floor(gl_FragCoord.xy)+9.);v*=.60+.80*(.6*sk+.4*s2);v+=.03*s2;v*=ss(1.02,.93,abs(x));
  v=pow(clamp(v*1.25,0.,1.),.92);o=vec4(vec3(.96,.99,1.)*v,1.);}`;
export const VISTA = TESTA + `uniform sampler2D M;uniform float S;uniform vec2 P;
void main(){vec2 u=(gl_FragCoord.xy*2.-R)/R.y;float A=R.x/R.y;vec2 c=vec2(-X*.62,0.);vec2 d=u-c;float r=length(d*vec2(1.,1.1));
  float w=F*exp(-r*r*3.4);vec2 q=u-d*w*.58+w*.095*vec2(sin(d.y*10.+1.),cos(d.x*9.));q.y+=.13*w*sin(d.x*6.);
  vec2 t=P+q*S*.5;vec3 k=vec3(0.);float bl=F*F*.011*exp(-r*r*5.)*S;for(int i=0;i<9;i++){float a=float(i)*.785;float m=i==8?0.:1.;k+=texture(M,t+vec2(cos(a),sin(a))*bl*m).rgb;}k/=9.;
  float om=F*F*exp(-r*r*8.);k=mix(k,k*vec3(.50,.47,.48)+.04,om*.80);o=vec4(k,1.);}`;
