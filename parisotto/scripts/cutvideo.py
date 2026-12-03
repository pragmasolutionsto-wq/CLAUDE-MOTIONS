"""Rende il girato tagliato dall'EDL pezzo per pezzo (poca RAM): 1080x1920 30fps H.264, leggero grade, muto."""
import json, sys, subprocess, os, tempfile
src, edl, out = sys.argv[1:4]
P = json.load(open(edl))["pieces"]
tmp = tempfile.mkdtemp(dir=os.path.dirname(out))
VF = ("fps=30,eq=contrast=1.07:saturation=1.06:gamma=0.98,colorbalance=rs=0.015:bs=-0.01:rh=0.01,"
      "unsharp=5:5:0.45,format=yuv420p")
lst = []
for i, p in enumerate(P):
    o = f"{tmp}/p{i:02d}.mp4"
    n = round((p['src_e'] - p['src_s']) * 30)
    subprocess.run(["ffmpeg","-v","error","-y","-ss",f"{p['src_s']:.3f}","-i",src,"-frames:v",str(n),"-an",
                    "-vf",VF,"-c:v","libx264","-crf","14","-preset","medium","-g","15",o], check=True)
    lst.append(f"file '{o}'")
open(f"{tmp}/l.txt","w").write("\n".join(lst))
subprocess.run(["ffmpeg","-v","error","-y","-f","concat","-safe","0","-i",f"{tmp}/l.txt","-c","copy",out], check=True)
subprocess.run(["rm","-rf",tmp])
