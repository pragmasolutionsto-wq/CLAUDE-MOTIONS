"""Ripulisce le righe grezze, ne misura la fedeltà al copione e ricava i tempi delle parole.
uso: python post_voci.py <grezze> <pulite> <modello_whisper> [id,...]"""
import sys,os,json,re,difflib,unicodedata,wave,numpy as np,librosa
from scipy.signal import butter,sosfilt,resample_poly
sys.path.insert(0,os.path.join(os.path.dirname(__file__),'..'))
from copione import SCENE
from faster_whisper import WhisperModel
raw,out,wm=sys.argv[1:4]; only=set(sys.argv[4].split(',')) if len(sys.argv)>4 else None; os.makedirs(out,exist_ok=True)
m=WhisperModel(wm,device="cpu",compute_type="int8",cpu_threads=2); SR=48000
nz=lambda s:re.sub(r"[^a-z0-9]","",unicodedata.normalize("NFD",s.lower()))
def comp(x):
    e=np.sqrt(np.convolve(x**2,np.ones(960)/960,'same'))+1e-6; g=np.minimum(1,(0.12/e)**0.45); g=np.convolve(g,np.ones(2400)/2400,'same'); return x*g
for s in SCENE:
    for (i,v,txt,sub,_) in s[3]:
        f=f"{raw}/{i}.wav"
        if not os.path.exists(f) or (only and i not in only): continue
        y,_=librosa.load(f,sr=SR); y=sosfilt(butter(2,75,'high',fs=SR,output='sos'),y)
        a,b=librosa.effects.trim(y,top_db=38,frame_length=2048,hop_length=256)[1]; y=y[max(0,a-1200):min(len(y),b+3600)]
        y=y/np.sqrt(np.mean(y[np.abs(y)>.02]**2))*0.13; y=comp(y); hs=sosfilt(butter(1,3200,'high',fs=SR,output='sos'),y); y=y+0.22*hs
        y=y/np.sqrt(np.mean(y[np.abs(y)>.02]**2))*0.12; y=np.tanh(y*1.1)/1.1
        n=len(y); y[:480]*=np.linspace(0,1,480); y[-1200:]*=np.linspace(1,0,1200)
        with wave.open(f"{out}/{i}.wav","wb") as h: h.setnchannels(1); h.setsampwidth(2); h.setframerate(SR); h.writeframes((np.clip(y,-1,1)*32767).astype("<i2").tobytes())
        z=librosa.resample(y.astype(np.float32),orig_sr=SR,target_sr=16000); seg,_=m.transcribe(z,language="it",beam_size=5,word_timestamps=True)
        W=[w for q in seg for w in q.words]; H=[nz(w.word) for w in W]; toks=txt.split(); T=[nz(x) for x in toks]; t=[None]*len(T)
        for blk in difflib.SequenceMatcher(None,T,H,autojunk=False).get_matching_blocks():
            for k in range(blk.size): t[blk.a+k]=W[blk.b+k].start
        d=n/SR; known=[(-1,0.0)]+[(k,x) for k,x in enumerate(t) if x is not None]+[(len(T),d)]
        for (k0,x0),(k1,x1) in zip(known,known[1:]):
            c=[len(toks[k])+1 for k in range(max(k0,0),k1)]; tot=sum(c) or 1; acc=0
            for j,k in enumerate(range(max(k0,0),k1)):
                if t[k] is None: t[k]=x0+(x1-x0)*acc/tot
                acc+=c[j]
        json.dump([[a,round(float(b),3)] for a,b in zip(toks,t)],open(f"{out}/{i}.json","w"),ensure_ascii=False)
        J=lambda L:"".join(L); hyp=J(H); sc=max(difflib.SequenceMatcher(None,nz(r),hyp,autojunk=False).ratio() for r in (txt,sub or txt))
        print(f"{i:4s} {v} {d:5.1f}s {len(txt)/d:4.1f}c/s fedeltà {sc:.2f} {'<<<' if sc<.93 else ''} {''.join(w.word for w in W) if sc<.97 else ''}",flush=True)
