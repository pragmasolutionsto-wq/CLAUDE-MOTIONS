"""Costruisce timeline.json (scene, righe, parole) e sottotitoli.srt.
Se i wav delle righe esistono usa le durate vere, altrimenti le stima: così la grafica si può montare prima della voce.
uso: python3 build/tempi.py [cartella_voci]"""
import sys,os,json,wave,re
sys.path.insert(0,os.path.join(os.path.dirname(__file__),'..'))
from copione import SCENE
V=sys.argv[1] if len(sys.argv)>1 else None
root=os.path.join(os.path.dirname(__file__),'..'); t0=0.0; out={"scenes":[]}; srt=[]
def ts(x): return "%02d:%02d:%02d,%03d"%(x//3600,x%3600//60,x%60,round(x%1*1000)%1000)
for name,pre,post,lines in SCENE:
    t=pre; L={}
    for (i,v,txt,sub,gap) in lines:
        f=f"{V}/{i}.wav" if V else None; w=None
        if f and os.path.exists(f):
            with wave.open(f) as h: d=h.getnframes()/h.getframerate()
            jf=f"{V}/{i}.json"
            if os.path.exists(jf): w=json.load(open(jf))
        else: d=len(txt)/14.5
        if not w:
            toks=txt.split(); n=sum(len(x)+1 for x in toks); a=0; w=[]
            for x in toks: w.append([x,round(a/n*d,2)]); a+=len(x)+1
        L[i]={"s":round(t,3),"e":round(t+d,3),"v":v,"w":[[x[0],round(t+x[1],3)] for x in w]}
        # sottotitoli: spezza in blocchi di max ~80 caratteri
        s=sub or txt; parts=[]; cur=""
        for x in s.split():
            if len(cur)+len(x)+1>80 or (cur and re.search(r"[.?!]»?$",cur) and len(cur)>34): parts.append(cur); cur=x
            else: cur=(cur+" "+x).strip()
        parts.append(cur); n=sum(map(len,parts)); a=0
        for p in parts:
            srt.append((t0+t+a/n*d,t0+t+(a+len(p))/n*d,p)); a+=len(p)
        t+=d+gap
    dur=round((t+post)*30)/30
    out["scenes"].append({"id":name,"start":round(t0,4),"dur":round(dur,4),"lines":L}); t0+=dur
out["total"]=round(t0,4)
json.dump(out,open(f"{root}/timeline.json","w"),ensure_ascii=False)
with open(f"{root}/sottotitoli.srt","w") as h:
    for k,(a,b,p) in enumerate(srt,1): h.write(f"{k}\n{ts(a)} --> {ts(b)}\n{p}\n\n")
print("totale %.1fs = %d:%02d"%(t0,t0//60,t0%60)); 
for s in out["scenes"]: print("  %-9s %6.1f  +%.1f"%(s["id"],s["start"],s["dur"]))
