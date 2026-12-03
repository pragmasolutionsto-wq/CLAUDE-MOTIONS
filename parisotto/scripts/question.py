"""Domanda AI: inserisce pause di respiro tra le frasi, scrive public/question.mp3 e aggiorna
data.json (q = tempi parola, qEnv = inviluppo per l'onda animata).
Uso: question.py tts.mp3 tts_whisper.json data.json public/question.mp3 "2.49:0.35,5.43:0.30"
(cut:pausa in secondi, sul file TTS originale)"""
import json, subprocess, sys
import numpy as np

tts, trj, data_p, out_mp3, spec = sys.argv[1:6]
SR, FPS = 48000, 30
a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", tts, "-f", "s16le", "-ac", "1", "-ar", str(SR), "-"],
                                 capture_output=True).stdout, np.int16).astype(np.float32) / 32768
P = sorted((float(c), float(p)) for c, p in (x.split(":") for x in spec.split(",") if x))
parts, prev = [], 0
for c, p in P:
    parts += [a[int(prev * SR):int(c * SR)], np.zeros(int(p * SR), np.float32)]
    prev = c
parts.append(a[int(prev * SR):])
y = np.concatenate(parts)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libmp3lame",
                "-b:a", "256k", out_mp3], input=y.tobytes(), check=True)
shift = lambda t: t + sum(p for c, p in P if t >= c)
Q = []
for s in json.load(open(trj)):
    for st, en, w in s["w"]:
        Q.append({"w": w.strip(), "s": round(shift(st), 2), "e": round(shift(en), 2)})
# grafia a schermo
fix = {"dicono": "dicono:", "non": "«Non", "colonna.": "colonna.»", "schiena,": "schiena."}
for q in Q:
    q["w"] = fix.get(q["w"], q["w"])
for i in range(1, len(Q)):  # maiuscola dopo il punto
    if Q[i - 1]["w"].rstrip("»").endswith((".", "?", "!")):
        Q[i]["w"] = Q[i]["w"][0].upper() + Q[i]["w"][1:]
hop = SR // FPS
env = [float(np.sqrt((y[i:i + hop] ** 2).mean())) for i in range(0, len(y) - hop, hop)]
m = max(env) or 1
D = json.load(open(data_p))
D["q"] = [{"w": q["w"], "s": q["s"]} for q in Q]
D["qEnv"] = [round(min(1, (v / m) ** 0.7), 3) for v in env]
json.dump(D, open(data_p, "w"), ensure_ascii=False)
print(" ".join(f'{q["w"]}@{q["s"]}' for q in Q), f"| durata {len(y)/SR:.2f}s")
