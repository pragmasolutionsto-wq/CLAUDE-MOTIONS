"""Costruisce l'EDL del girato: segmenti (in secondi sorgente) -> tagli agganciati ai minimi di energia,
pause interne compresse. Scrive edl.json (pezzi sorgente + mappa parole sul nuovo timeline)."""
import json, sys, subprocess, numpy as np
wav, trj, out = sys.argv[1:4]
SR = 16000
a = np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",wav,"-f","s16le","-ac","1","-ar",str(SR),"-"],capture_output=True).stdout,np.int16).astype(np.float32)/32768
hop = 160  # 10ms
rms = np.sqrt(np.convolve(a**2, np.ones(400)/400, 'same')[::hop] + 1e-12)
db = 20*np.log10(rms)
floor = np.percentile(db, 10)
SIL = floor + 5
def snap(t, lo, hi):
    i0, i1 = max(0,int((t+lo)*100)), int((t+hi)*100)
    return (i0 + int(np.argmin(db[i0:i1]))) / 100

# (start, end) sorgente, poi rifiniti
SEG = [
  ("S1", 3.14, 10.36),
  ("S2a", 29.04, 31.55), ("S2b", 33.10, 35.36), ("S2c", 37.92, 41.78),
  ("S3a", 42.40, 43.18), ("S3b", 52.38, 57.20),
  ("S4a", 59.84, 61.92), ("S4b", 68.96, 71.34),
  ("S5a", 71.82, 72.82),  # "La chirurgia"
  ("S5b", 73.96, 74.80),  # "vertebrale,"
  ("S5c", 77.34, 81.08), ("S5d", 81.66, 84.26), ("S5e", 89.32, 93.52),
  ("S6", 94.24, 99.46),
  ("S7a", 105.60, 107.40), ("S7b", 109.30, 113.30),
  ("S11a", 219.18, 226.56), ("S11c", 229.82, 230.86), ("S11d", 231.48, 234.86),
  ("S8", 113.58, 117.54),
  ("S9a", 139.76, 141.50), ("S9b", 143.96, 152.86),
  ("S10", 157.92, 165.64),
]
words = [w for s in json.load(open(trj)) for w in s["w"]]
pieces = []
for name, s, e in SEG:
    s2 = snap(s, -0.15, 0.03) if name not in ('S9b','S10','S4a','S5d','S2c') else s; e2 = snap(e, -0.03, 0.10)
    # comprimi silenzi interni > 0.32s a 0.16s
    i0, i1 = int(s2*100), int(e2*100)
    sil = db[i0:i1] < SIL
    cur = s2; j = 0; n = len(sil)
    while j < n:
        if sil[j]:
            k = j
            while k < n and sil[k]: k += 1
            if (k-j) > 40 and j > 0 and k < n:
                cs = (i0+j)/100 + 0.08; ce = (i0+k)/100 - 0.08
                pieces.append([name, cur, cs]); cur = ce
                print(f'  {name}: pausa {(i0+j)/100:.2f}-{(i0+k)/100:.2f} compressa', file=sys.stderr)
            j = k
        else: j += 1
    pieces.append([name, cur, e2])
# timeline (durate quantizzate a frame 30fps: audio e video restano allineati)
pieces = [[n, s, s + round((e - s) * 30) / 30] for n, s, e in pieces]
t = 0; out_pieces = []; out_words = []
for name, s, e in pieces:
    for w in words:
        mid = (w[0]+w[1])/2
        if s <= mid < e:
            out_words.append({"w": w[2].strip(), "s": round(t + max(w[0],s) - s, 3), "e": round(t + min(w[1],e) - s, 3), "seg": name})
    out_pieces.append({"seg": name, "src_s": round(s,3), "src_e": round(e,3), "t": round(t,3)})
    t += e - s
json.dump({"pieces": out_pieces, "words": out_words, "duration": round(t,3)}, open(out,"w"), ensure_ascii=False, indent=1)
print(f"pezzi {len(out_pieces)}  durata {t:.2f}s")
print(" ".join(w["w"] for w in out_words))
