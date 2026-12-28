"""Colonna sonora e mix finale di DOPODOMANI, tutto sintetizzato. Legge timeline.json e le voci pulite.
uso: python3 build/musica.py <cartella_voci> <uscita.wav>"""
import sys,os,json,wave,re,unicodedata,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
V,OUT=sys.argv[1:3]; ROOT=os.path.join(os.path.dirname(__file__),'..'); TL=json.load(open(f"{ROOT}/timeline.json")); SR=48000; N=int((TL["total"]+.5)*SR)
rng=np.random.default_rng(27); bed=np.zeros((2,N),np.float32); fx=np.zeros((2,N),np.float32); wet=np.zeros((2,N),np.float32); vo=np.zeros(N,np.float32)
hz=lambda m:440*2**((m-69)/12); nz=lambda s:re.sub(r"[^a-z0-9]","",unicodedata.normalize("NFD",s.lower()))
def filt(x,f,k): return sosfilt(butter(2,f,k,fs=SR,output='sos'),x)
def put(sig,at,g=1.,pan=0.,bus=None,rev=0.):
    b=bed if bus is None else bus; s=int(at*SR)
    if s<0: sig=sig[-s:]; s=0
    e=min(N,s+len(sig)); 
    if e<=s: return
    x=(sig[:e-s]*g).astype(np.float32); l,r=np.cos((pan+1)*np.pi/4)*1.2,np.sin((pan+1)*np.pi/4)*1.2
    b[0,s:e]+=x*l; b[1,s:e]+=x*r
    if rev: wet[0,s:e]+=x*l*rev; wet[1,s:e]+=x*r*rev
T=lambda d:np.arange(int(d*SR))/SR
def saw(f,t,n=14): return sum(np.sin(2*np.pi*f*k*t+k)/k for k in range(1,n) if f*k<9000)
def stab(m,d=.22,b=1800):   # archi/ottoni corti
    t=T(d+.25); x=sum(saw(hz(m)*(1+q),t) for q in(-.003,0,.003))/3; return filt(x,b,'low')*np.minimum(1,t/.006)*np.exp(-np.maximum(0,t-d*.5)/.09)*.5
def pluck(m,d=.3): t=T(d*4); f=hz(m); return (np.sin(2*np.pi*f*t)+.4*np.sin(4*np.pi*f*t)*np.exp(-t/.08)+.15*np.sin(6*np.pi*f*t)*np.exp(-t/.04))*np.minimum(1,t/.003)*np.exp(-t/d)*.4
def piano(m,d=1.6): t=T(d*2.4); f=hz(m); return sum(np.sin(2*np.pi*f*k*(1+.0004*k*k)*t)*np.exp(-t*(1+.7*k)/d)/k**1.35 for k in range(1,8))*np.minimum(1,t/.004)*.42
def pad(ms,d,b=1500,a=1.2):
    t=T(d); x=sum(saw(hz(m)*(1+q),t,9) for m in ms for q in(-.0035,.0035)); return filt(x,b,'low')*np.minimum(1,t/a)*np.minimum(1,(d-t)/min(1.2,d/2))*.12/np.sqrt(len(ms))
def bass(m,d=.35): t=T(d*2.2); f=hz(m); return filt(np.sin(2*np.pi*f*t)+.4*saw(f,t,8),420,'low')*np.minimum(1,t/.005)*np.exp(-t/d)*.8
def kick(g=1): t=T(.4); return np.sin(2*np.pi*np.cumsum(46+120*np.exp(-t*30))/SR)*np.exp(-t/.14)*g
def tom(m=40): t=T(1.); return np.sin(2*np.pi*np.cumsum(hz(m)*(1+.6*np.exp(-t*18)))/SR)*np.exp(-t/.28)+.15*filt(rng.standard_normal(len(t)),900,'low')*np.exp(-t/.05)
def hat(d=.03): t=T(.12); return filt(rng.standard_normal(len(t)),7500,'high')*np.exp(-t/d)*.3
def clap(): t=T(.25); return filt(rng.standard_normal(len(t)),1300,'high')*(np.exp(-t/.05)+.5*np.exp(-np.abs(t-.014)/.006))*.35
def boom(g=1): t=T(2.4); return (np.sin(2*np.pi*np.cumsum(34+70*np.exp(-t*7))/SR)*np.exp(-t/.75)+.22*filt(rng.standard_normal(len(t)),1400,'low')*np.exp(-t/.25))*g
def tick(): t=T(.05); return (np.sin(2*np.pi*2100*t)+.5*np.sin(2*np.pi*3400*t))*np.exp(-t/.007)*.4
def whoosh(d=.6): 
    t=T(d); x=filt(rng.standard_normal(len(t)),500,'high'); lo=filt(x,1600,'low'); p=t/d; return (lo*(1-p)+x*p*.7)*np.sin(np.pi*p**1.6)**2*.42
def slam(): t=T(.5); return filt(rng.standard_normal(len(t)),700,'low')*np.exp(-t/.05)*1.3+np.sin(2*np.pi*70*t)*np.exp(-t/.09)
def paper(): t=T(.09); return filt(rng.standard_normal(len(t)),2600,'high')*np.exp(-t/.02)*.35
def glass(m): t=T(3.5); f=hz(m); return (np.sin(2*np.pi*f*t)+.3*np.sin(2*np.pi*f*2.76*t)*np.exp(-t/.5))*np.exp(-t/1.2)*np.minimum(1,t/.01)*.3
S={s["id"]:s for s in TL["scenes"]}
def cue(sc,l,w=None,d=0.):
    L=S[sc]["lines"][l]; 
    if not w: return S[sc]["start"]+L["s"]+d
    return S[sc]["start"]+next(x[1] for x in L["w"] if nz(x[0]).startswith(nz(w)) or nz(x[0]).endswith(nz(w)))+d
MOT=[62,69,74,72,77]   # cinque note: do-po-do-ma-ni
# ---- letti musicali: (tonica, scala per gli arpeggi, accordi, bpm, stile)
Dm=[[50,57,62,65],[46,53,58,65],[48,55,60,64],[45,52,57,60]]
MOOD={"regole":(100,"pulse",[[50,57,62,64]]),"gennaio":(108,"news",Dm),"febbraio":(72,"drone",[[38,45,50,51],[36,43,50,53]]),"marzo":(104,"warm",[[53,60,65,69],[50,57,62,65],[58,62,65,70],[48,55,60,64]]),
"aprile":(112,"march",[[45,52,57,60],[41,48,57,60],[43,50,55,59],[40,47,52,56]]),"maggio":(96,"tense",[[38,45,50,53],[39,46,51,55]]),"giugno":(80,"space",[[50,57,64,66],[47,54,62,66],[43,50,59,66],[45,52,61,64]]),
"luglio":(122,"sun",[[55,59,62,67],[52,55,59,64],[48,55,60,64],[50,54,57,62]]),"taiwan":(88,"tense",[[36,43,48,51],[37,44,49,52]]),"eclissi":(60,"glass",[[50,57,60,65],[46,53,58,62],[43,50,58,62]]),
"caldo":(92,"tense",[[40,47,52,55],[41,48,53,56]]),"ottobre":(126,"tech",[[45,52,57,60],[41,48,53,57],[43,50,55,62],[40,47,52,55]]),"novembre":(66,"snow",[[50,57,62,65],[46,53,58,62],[43,50,58,62],[45,52,57,61]]),
"dicembre":(84,"warm2",[[50,57,62,65],[43,50,58,62],[46,53,58,65],[45,52,57,61]]),"belle":(116,"sun",[[53,57,60,65],[58,62,65,70],[50,57,62,65],[48,55,60,64]]),"chiusura":(76,"space",[[46,53,62,65],[48,55,60,64],[50,57,62,65]])}
for sid,(bpm,st,ch) in MOOD.items():
    s=S[sid]; t0=s["start"]; end=t0+s["dur"]; b=60/bpm; bar=4*b; k=0; t=t0
    stop=cue("novembre","no1","tacciono") if sid=="novembre" else end
    while t<end-.3:
        c=ch[k%len(ch)]; d=min(bar,end-t)+.6
        if st in("news","march","warm","warm2","sun","space","tense","pulse","snow","glass","drone"):
            long={"space":1300,"glass":900,"drone":500,"snow":900,"tense":700}.get(st,1100); put(pad(c,d,long,.5 if k else .15),t,.9,rev=.5)
        for q in range(16):
            x=t+q*b/4
            if x>end-.15: break
            hum=rng.uniform(.8,1.05)
            if st=="news" and q%2==0: put(stab(c[1+(q//2)%3],.1,1300),x,.2*hum,(-1)**(q//2)*.35,rev=.2)
            if st=="march" and q in(0,3,4,8,11,12): put(stab(c[(q)%4]+12,.12,1500),x,.2*hum,.2,rev=.3)
            if st in("news","march","pulse") and q%8==0: put(bass(c[0]-12,.3),x,.42)
            if st in("warm","warm2") and q%2==0: put(piano(c[[0,2,3,1,2,3,2,1][q//2]]+12,1.1) if st=="warm2" else pluck(c[[0,2,3,1,3,2,1,2][q//2]]+12,.35),x,.26*hum,rng.uniform(-.4,.4),rev=.5)
            if st=="tense":
                if q%4==0: put(bass(c[0],.22),x,.38 if q%8==0 else .2)
                if q in(0,6,10): put(tom(38+q//5),x,.24,rev=.4)
                if q%2: put(tick(),x,.05)
            if st=="drone" and q in(0,10): put(tom(33),x,.3,rev=.8)
            if st=="space" and q%4==0: put(pluck(c[(q//4+k)%4]+24,.7),x,.15,rng.uniform(-.7,.7),rev=1.)
            if st=="sun":
                if q%4==0: put(kick(.5),x,.5)
                if q in(4,12): put(clap(),x,.3,rev=.3)
                if q%4==2: put(stab(c[1]+12,.07,2200),x,.14,-.3); put(stab(c[2]+12,.07,2200),x,.14,.3)
                if q in(0,3,6,8,11,14): put(bass(c[0]-12 if c[0]>50 else c[0],.16),x,.36)
                put(hat(),x,.09*hum)
            if st=="tech":
                put(pluck(c[[0,3,1,2,3,1,2,3,0,2,3,1,2,3,1,2][q]]+12,.09),x,.24*hum,np.sin(q)*.5,rev=.15)
                if q%4==0: put(kick(.5),x,.5); put(bass(c[0]-12,.14),x,.34)
                if q%4==2: put(hat(.05),x,.16)
            if st=="snow":
                if x<stop and q%4==0: put(tom(36),x,.36,rev=.7)
                if x<stop and q%2: put(tom(43),x,.1,rev=.5)
                if x>=stop and q in(0,6,10): put(piano(c[[1,0,2][[0,6,10].index(q)]]+12,2.4),x,.34,rev=1.1)
            if st=="glass" and q in(0,5,11): put(glass(c[(q+k)%4]+24),x,.24,rng.uniform(-.6,.6),rev=1.2)
        t+=bar; k+=1
# ---- titoli
t0=S["titoli"]["start"]; te=t0+S["titoli"]["dur"]; x=0
while x<te: put(tick(),x,.2 if int(x)%2==0 else .13,.15); x+=1
put(boom(.8),.05,1,bus=fx,rev=.6); put(pad([38,45,50],te,600,2),0,1.2,rev=.4)
b=60/120; x=cue("titoli","t1",d=-.1); i=0
while x<te-.05: put(stab([50,50,53,50,57,50,55,53][i%8],.09,1500),x,.24,(-1)**i*.3,rev=.2); (i%4==0) and put(bass(38,.25),x,.45); x+=b/2; i+=1
for l in("t1","t2","t3","t4"): put(whoosh(.45),cue("titoli",l,d=-.55),.7,bus=fx); put(boom(.7),cue("titoli",l,d=-.1),.8,bus=fx,rev=.4); put(stab(62,.3,2600),cue("titoli",l,d=-.1),.5,bus=fx,rev=.6)
put(whoosh(.6),cue("titoli","t5",d=-.65),.7,bus=fx)
# ---- sigla: 6 secondi, 160 BPM, 16 battiti
g0=S["sigla"]["start"]; b=60/160; put(whoosh(1.),g0-.95,1.1,bus=fx); put(boom(1.),g0,1,bus=fx,rev=.6)
for i in range(32):
    x=g0+i*b/2; c=[[50,57,62],[46,53,58],[48,55,60],[50,57,62]][min(3,i//8)]
    if i<27: put(stab(c[[0,1,2,1][i%4]]+12,.08,2400),x,.42,(-1)**i*.4,rev=.25)
    if i%2==0 and i<24: put(kick(.8),x,.7)
    if i%4==2 and i<24: put(tom(45),x,.4,rev=.4)
    if i%8==0 and i<26: put(bass(c[0]-12,.7),x,.9); put(pad([n+12 for n in c],8*b/2+.3,2600,.05),x,2.2,rev=.6)
hits=[3.95,4.13,4.31,4.49,4.75]
def motif(t,g=1,times=hits,o=0,off=3.95):
    for n,h in zip(MOT,times): 
        for q in(0,12): put(stab(n+q+o,.18 if h!=times[-1] else 1.1,3200),t+h-off,.55*g/(1+q/12),rev=.7)
        put(piano(n+12+o,1.2),t+h-off,.4*g,rev=.6)
motif(g0+3.95); put(boom(1.1),g0+4.75,1,bus=fx,rev=.8); put(tom(38),g0+4.75,.8,rev=.6); put(pad([50,57,65,69,74],2.2,2400,.02),g0+4.75,2.2,rev=.8)
# ---- cambi di rubrica
for s in TL["scenes"][2:]:
    a=s["start"]; soft=s["id"] in("eclissi","novembre","chiusura"); put(whoosh(.7),a-.42,.45 if soft else .85,bus=fx,rev=.2)
    if not soft:
        put(boom(.55),a+.12,.6,bus=fx,rev=.3)
        for j,n in enumerate((62,69,74)): put(stab(n,.08,2600),a+.1+j*.1,.2,-.3+j*.3,rev=.5)
# ---- rumori agganciati alle parole
E=lambda sig,at,g=1,p=0,r=.25: put(sig,at,g,p,fx,r)
for l in("r1","r2","r3"): E(slam(),cue("regole",l,d=0 if l!="r1" else 1.2),.35)
E(slam(),cue("gennaio","ge4","chiudere",.3),.8); E(slam(),cue("gennaio","ge4","russo",.65),.8)
E(slam(),cue("marzo","ma3","arrivano",.2),1.1); E(slam(),cue("marzo","ma3","due",.3),1.2)
for w in("Spagna","Polonia","Italia"): E(pluck({"Spagna":69,"Polonia":72,"Italia":76}[w],.5),cue("aprile","ap2",w),.5)
for j in range(16): E(paper(),cue("maggio","mg3",d=.1+j*.11),.6,.4)
for j in range(3): E(whoosh(.35),cue("maggio","mg4",d=.8+j*.28),.5,-.4)
E(slam(),cue("giugno","gi2","aggancio",.45),.8,0,.8); [E(glass(81+q),cue("giugno","gi2","aggancio",.5),.5,0,1) for q in(0,7)]
for l,w in(("lu2","contanti"),("lu3",None)): E(slam(),cue("luglio",l,w),.6)
E(boom(.7),cue("taiwan","ta2","sbarco",.1),.8,0,.5)
E(boom(.9),cue("eclissi","ec2","totale",0),.55,0,1.2)
for j in range(14): E(tick(),cue("ottobre","ot1","investimenti",.1+j*.16),.45,.4)
E(boom(.9),cue("ottobre","ot2","venti",0),.7)
E(slam(),cue("dicembre","di1","mese",.2),.5)
a=cue("chiusura","ch1","Niente",-.3); d=cue("chiusura","ch1","accaduto",.5)-a
for j in range(46): E(tick(),a+d*(.5-.5*np.cos(np.pi*j/45)),.3,np.sin(j)*.6)
rv=whoosh(1.4); E(rv,a+d-1.35,.8)
m0=cue("chiusura","ch3","dopodomani",.75); motif(m0,.8,[0,.2,.4,.6,.95],0,0); put(pad([50,57,65,69,74],3.4,1800,.05),m0+.95,1.6,rev=.9); E(boom(.8),m0+.95,.8,0,.8)
# ---- riverbero
n=int(2.6*SR); tt=np.arange(n)/SR; ir=[filt(rng.standard_normal(n),5200,'low')*np.exp(-tt/.55)*np.minimum(1,tt/.012) for _ in(0,1)]
rev=np.stack([fftconvolve(wet[c],ir[c]/np.sqrt((ir[c]**2).sum()))[:N] for c in(0,1)])*.42
# ---- voci
for s in TL["scenes"]:
    for l,L in s["lines"].items():
        with wave.open(f"{V}/{l}.wav") as h: x=np.frombuffer(h.readframes(h.getnframes()),"<i2").astype(np.float32)/32768
        a=int((s["start"]+L["s"])*SR); vo[a:a+len(x)]+=x[:N-a]
act=np.zeros(N,np.float32)
for s in TL["scenes"]:
    for L in s["lines"].values(): act[int((s["start"]+L["s"]-.12)*SR):int((s["start"]+L["e"]+.1)*SR)]=1
k=int(.22*SR); cs=np.cumsum(np.concatenate([[0],act])); duck=np.zeros(N); duck[k//2:k//2+N-k+1]=(cs[k:]-cs[:-k])/k
rms=lambda x:np.sqrt(np.mean(x**2)+1e-12); mus=bed+rev; ref=rms(vo[act>0]); 
# livella ogni rubrica: stesso peso percepito sotto la voce
for s in TL["scenes"]:
    a,b_=int(s["start"]*SR),int((s["start"]+s["dur"])*SR); 
    r=rms(mus[:,a:b_]); g=np.clip({"sigla":.15,"titoli":.06}.get(s["id"],.062)/r,.2,4); f=min(4800,(b_-a)//2); env=np.full(b_-a,g); mus[:,a:b_]*=env
mus*= (1-.62*duck); fx*=(1-.45*duck)
mix=np.stack([vo,vo])*1.0+mus*.95+fx*.42
e=int((TL["total"]-.05)*SR); f=int(1.1*SR); mix[:,e-f:e]*=np.cos(np.linspace(0,np.pi/2,f))**2; mix=mix[:,:e]
mix=np.tanh(mix*1.15)/1.15; mix*=.9/np.abs(mix).max()
with wave.open(OUT,"wb") as h: h.setnchannels(2); h.setsampwidth(2); h.setframerate(SR); h.writeframes((mix.T*32767).astype("<i2").tobytes())
va=act[:e]>0; print("voce/musica sotto voce: %.1f dB"%(20*np.log10(ref/rms(mus[:,:e][:,va]))),"  picco sigla rms %.3f"%rms(mix[:,int(g0*SR):int((g0+6)*SR)]),"  voce rms %.3f"%ref)
