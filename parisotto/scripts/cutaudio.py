"""Rende l'audio tagliato dall'EDL (micro-fade su ogni giunta) per verifica."""
import json, sys, subprocess
src, edl, out = sys.argv[1:4]
P = json.load(open(edl))["pieces"]
f = []
for i, p in enumerate(P):
    d = p["src_e"] - p["src_s"]
    f.append(f"[0:a]atrim={p['src_s']}:{p['src_e']},asetpts=N/SR/TB,afade=t=in:d=0.012,afade=t=out:st={d-0.012:.3f}:d=0.012[a{i}]")
f.append("".join(f"[a{i}]" for i in range(len(P))) + f"concat=n={len(P)}:v=0:a=1[out]")
subprocess.run(["ffmpeg","-v","error","-y","-i",src,"-filter_complex",";".join(f),"-map","[out]","-ar","48000",out], check=True)
