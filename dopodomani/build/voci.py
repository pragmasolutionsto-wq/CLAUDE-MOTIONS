"""Genera le righe del copione. uso: python voci.py <cartella_modello> <ref.wav> <A|B> <uscita> [id,id,...] [seed]
Il testo di riferimento è quello letto in ref.wav."""
import sys,os,torch,numpy as np,soundfile as sf,re
sys.path.insert(0,os.path.join(os.path.dirname(__file__),'..'))
from copione import SCENE
from qwen_tts import Qwen3TTSModel
model,ref,who,out=sys.argv[1:5]; ids=set(sys.argv[5].split(",")) if len(sys.argv)>5 and sys.argv[5] else None; seed=int(sys.argv[6]) if len(sys.argv)>6 else 11
R="Sono le venti del trentuno dicembre duemilaventisette. Buonasera. A Gaza è attesa la forza internazionale di stabilizzazione."
torch.set_num_threads(2); os.makedirs(out,exist_ok=True)
m=Qwen3TTSModel.from_pretrained(model,device_map="cpu",dtype=torch.bfloat16); pr=m.create_voice_clone_prompt(ref_audio=ref,ref_text=R)
for s in SCENE:
    for (i,v,txt,_,_) in s[3]:
        if v!=who or (ids and i not in ids) or (not ids and os.path.exists(f"{out}/{i}.wav")): continue
        torch.manual_seed(seed); w,sr=m.generate_voice_clone(text=txt,language="Italian",voice_clone_prompt=pr)
        sf.write(f"{out}/{i}.wav",w[0],sr,subtype="PCM_16"); print(i,round(len(w[0])/sr,1),flush=True)
