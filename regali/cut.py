"""Scaletta del parlato (regali di Natale): frasi scelte su raw/merged.mov (stessa base tempi dell'mp3 trascritto), pause lunghe accorciate.
Scrive timeline.json (segmenti tenuti), words.json [[t_out, parola, frase]], sents.json   uso: python3 psa_live/cut.py"""
import json, os, re, subprocess

D = os.path.dirname(os.path.abspath(__file__))
# frase: (inizio, fine) nel file unito, testo dalla trascrizione di Meme. 
FR = [  # testo da Whisper (ripulito); tagliata la validità del volantino come da indicazioni
    (2.45, 9.25, "Ogni anno è la stessa storia: vuoi fare un regalo che faccia davvero piacere, ma hai paura di sbagliare. Succede a tutti."),
    (13.25, 19.56, "Allora, partiamo da una domanda: chi lo riceverà ha voglia di coccolarsi, o di qualcosa di utile per la sua salute?"),
    (22.98, 31.38, "Se ama prendersi cura di sé, c'è un piccolo rituale di bellezza: una pochette Farmacisti Preparatori, una proposta viso o idee per il make-up."),
    (35.44, 44.25, "Se invece desidera uno strumento utile, come un misuratore di pressione o un apparecchio per aerosol, lo scegliamo insieme in base all'uso, perché non è adatto a tutti."),
    (48.15, 50.14, "E nel nostro volantino di dicembre"),
    (52.14, 54.15, "trovi il regalo per ogni budget."),
    (57.18, 64.25, "Vieni a trovarci in farmacia, in piazza Plebiscito: il regalo giusto lo troviamo insieme, con calma."),
]
GAP_MAX, KEEP = 0.38, 0.14  # pause più lunghe di GAP_MAX ridotte a 2*KEEP
out = subprocess.run(['ffmpeg', '-hide_banner', '-i', f'{D}/raw/merged.mov', '-af', 'silencedetect=n=-34dB:d=0.18', '-f', 'null', '-'], capture_output=True, text=True).stderr
st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', out)]
en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', out)]
SIL = list(zip(st, en))
syl = lambda w: max(1, len(re.findall(r'[aeiouàèéìòóù]+', w.lower())))
segs, words, sents, t = [], [], [], 0.0
for k, (a, b, txt) in enumerate(FR):
    # parlato dentro la frase = [a,b] meno i silenzi
    v, cur = [], a
    for s0, s1 in SIL:
        if s1 <= a or s0 >= b: continue
        if s0 > cur: v.append([cur, s0])
        cur = max(cur, s1)
    if cur < b: v.append([cur, b])
    v = [x for x in v if x[1] - x[0] > 0.06]
    # segmenti tenuti: unisce i pezzi con pause brevi, accorcia le lunghe
    keep = [[v[0][0] - 0.08, v[0][1]]]
    for p, q in v[1:]:
        if p - keep[-1][1] <= GAP_MAX: keep[-1][1] = q
        else: keep[-1][1] += KEEP; keep.append([p - KEEP, q])
    keep[-1][1] += 0.12
    t0 = t
    for p, q in keep:
        segs.append({'in': round(p, 3), 'out': round(q, 3), 'k': k}); t += q - p
    # parole: sillabe distribuite sul parlato, poi mappate nel tempo di uscita
    toks, n = txt.split(), []
    for i, w in enumerate(toks):
        m = re.match(r'^(.*)\|(\d+)(.*)$', w)
        if m: toks[i] = m.group(1) + m.group(3); n.append(int(m.group(2)))
        else: n.append(syl(w))
    lens = [q - p for p, q in v]; V = sum(lens); tot = sum(n); c = 0
    def src_at(f):
        r = f * V
        for (p, q), L in zip(v, lens):
            if r <= L: return p + r
            r -= L
        return v[-1][1]
    def to_out(x):
        acc = t0
        for p, q in keep:
            if x < q: return acc + max(0, x - p)
            acc += q - p
        return acc
    for w, q in zip(toks, n):
        words.append([round(to_out(src_at(c / tot)), 3), w, k]); c += q
    sents.append({'t': round(t0, 3), 'end': round(t, 3), 'txt': re.sub(r'\|\d+', '', txt)})
json.dump({'fps': 30, 'tail': 4.2, 'src': 'raw/merged.mov', 'segs': segs}, open(f'{D}/timeline.json', 'w'), indent=1)
json.dump(words, open(f'{D}/words.json', 'w'), ensure_ascii=False)
json.dump(sents, open(f'{D}/sents.json', 'w'), ensure_ascii=False, indent=1)
print('segmenti', len(segs), 'parlato', round(t, 2), 'totale', round(t + 4.2, 2))
for s in sents: print(s['t'], s['end'], s['txt'][:60])
