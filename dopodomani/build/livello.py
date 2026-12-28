"""Stampa la catena ffmpeg che porta il mix a -15 LUFS senza far pompare la musica (guadagno fisso + limiter)."""
import subprocess,re,sys
r=subprocess.run(["ffmpeg","-hide_banner","-i",sys.argv[1],"-af","ebur128=framelog=quiet","-f","null","-"],capture_output=True,text=True).stderr
i=float(re.findall(r"I:\s+(-?[\d.]+) LUFS",r)[-1])
print("volume=%.2fdB,alimiter=limit=0.82:attack=4:release=80:level=false"%(-15-i))
