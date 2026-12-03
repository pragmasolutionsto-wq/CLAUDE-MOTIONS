"""Genera parisotto/data.json: parole (sottotitoli), domanda AI, inviluppo audio domanda, giunte, durata.
Uso: build_data.py cut_tr.json edl.json question.mp3 out.json"""
import json, sys, subprocess, re
import numpy as np

cut_tr, edl_p, q_audio, out_path = sys.argv[1:5]
FPS = 30

FIX = {"microchieurgiche": "microchirurgiche", "microchiorgiche": "microchirurgiche", "miniinvasive": "mini-invasive", "gravati": "aggravati"}

words = []
for s in json.load(open(cut_tr)):
    for a, b, w in s["w"]:
        w = w.strip()
        if not w:
            continue
        key = re.sub(r"[^\wàèéìòù'-]", "", w.lower())
        if key in FIX:
            w = w.replace(key, FIX[key]) if key in w else FIX[key]
        words.append({"w": w, "s": round(a, 3), "e": round(b, 3)})

# fonde apostrofi/trattini e correzioni contestuali
merged = []
for w in words:
    if merged and (w["w"].startswith("'") or w["w"].startswith("-")):
        merged[-1]["w"] += w["w"]; merged[-1]["e"] = w["e"]
    else:
        merged.append(w)
words = merged
norm = lambda x: re.sub(r"[^\wàèéìòù'-]", "", x.lower())
out = []
i = 0
while i < len(words):
    w = dict(words[i]); n = words[i + 1] if i + 1 < len(words) else None
    k = norm(w["w"])
    if k == "micro" and n and norm(n["w"]).startswith("chirurgic"):
        w["w"] = "micro" + n["w"]; w["e"] = n["e"]; i += 1
    elif k == "mini" and n and norm(n["w"]).startswith("invasiv"):
        w["w"] = "mini-" + n["w"]; w["e"] = n["e"]; i += 1
    elif k == "ora" and n and norm(n["w"]) == "oggi":
        w["w"] = "Ancora"
    elif k == "e" and n and norm(n["w"]) == "questa" and out and norm(out[-1]["w"]) == "schiena":
        out[-1]["w"] = "schiena."; w["w"] = "E"
    elif k == "e" and n and norm(n["w"]) in ("fermazione", "affermazione"):
        w["w"] = "Questa"
    elif k == "fermazione":
        w["w"] = w["w"].replace("fermazione", "affermazione")
    elif k == "quindici":
        w["w"] = w["w"].replace("quindici", "15")
    out.append(w); i += 1
    # "va fatta da chi": Whisper a volte perde il "da" (nell'audio c'e, verificato)
    if norm(w["w"]) == "fatta" and n and norm(n["w"]) == "chi":
        out.append({"w": "da", "s": w["e"], "e": round(w["e"] + 0.14, 3)})
words = out
words[0]["w"] = words[0]["w"][0].upper() + words[0]["w"][1:]
# maiuscola dopo il punto
for j in range(1, len(words)):
    if words[j - 1]["w"].endswith((".", "?", "!")):
        words[j]["w"] = words[j]["w"][0].upper() + words[j]["w"][1:]

# ancore: tempi delle frasi chiave per agganciare grafiche e b-roll
NW = [norm(w["w"]) for w in words]
def find(phrase, after=0):
    ph = phrase.split()
    for j in range(after, len(NW) - len(ph) + 1):
        if all(NW[j + q] == ph[q] for q in range(len(ph))):
            return j
    raise SystemExit(f"frase non trovata: {phrase}")
S = lambda ph: words[find(ph)]["s"]
E = lambda ph: words[find(ph) + len(ph.split()) - 1]["e"]
A = {
    "past_a": S("fino a"), "thirty": S("trent'anni"), "limitati": S("limitati"), "complicanze": S("complicanze"),
    "past_b": E("complicanze") + 0.35,
    "quote_a": S("no non ti far") - 0.2, "strike": S("oggi non è più vera"), "stamp": S("più vera"), "quote_b": E("più vera") + 0.55,
    "anni_a": S("negli ultimi"), "micro_a": S("tecniche"), "robot_a": S("il supporto"), "mri_a": S("anche le immagini"),
    "precise": S("precise"),
    "risk_a": S("oggi non è più come") - 0.15, "risk2": S("così rischiosa"), "risk_b": E("così rischiosa") + 0.4,
    "obj_a": S("si cerca"), "sistemare": S("sistemare"), "dolore": S("meno dolore"), "vita": S("qualità"),
    "obj_b": S("rimane") - 0.15, "alta": S("alta complessità"), "alta_b": E("alta complessità") + 0.5,
    "cnt_a": S("da chi ha") - 0.1, "n500": S("500"), "cnt_b": S("in buone mani") - 0.12,
    "buone": S("in buone mani"), "risultati": S("risultati"),
}
A["mri_b"] = min(A["mri_a"] + 5.0, E("precise") + 0.35)
A = {k: round(v, 3) for k, v in A.items()}

edl = json.load(open(edl_p))
cuts = sorted({round(p["t"], 3) for p in edl["pieces"]})

# Domanda AI: tempi parola (da trascrizione della voce Elena)
Q = [("Dottore,", 0.00), ("devo", 1.10), ("operarmi", 1.38), ("alla", 1.94), ("schiena.", 2.16),
     ("Ma", 3.74), ("tutti", 3.86), ("mi", 4.16), ("dicono:", 4.42), ("«Non", 5.02), ("farti", 5.46),
     ("toccare", 5.84), ("la", 6.20), ("colonna.»", 6.46), ("È", 7.72), ("davvero", 7.90),
     ("così", 8.30), ("pericoloso?", 8.66)]

# inviluppo voce domanda per l'onda animata (1 valore per frame)
a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", q_audio, "-f", "s16le", "-ac", "1", "-ar", "48000", "-"],
                                 capture_output=True).stdout, np.int16).astype(np.float32) / 32768
hop = 48000 // FPS
env = [float(np.sqrt((a[i:i + hop] ** 2).mean())) for i in range(0, len(a) - hop, hop)]
m = max(env) or 1
env = [round(min(1, (v / m) ** 0.7), 3) for v in env]

json.dump({"anchors": A, "words": words, "cuts": cuts, "duration": edl["duration"], "q": [{"w": w, "s": s} for w, s in Q],
           "qEnv": env}, open(out_path, "w"), ensure_ascii=False)
print(len(words), "parole;", len(cuts), "giunte;", " ".join(w["w"] for w in words))
