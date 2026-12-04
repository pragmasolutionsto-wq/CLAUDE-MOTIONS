"""Racconto dell'evento "Da Titolare di farmacia a Leader che ispira" sulla musica (120 BPM, battito ogni 0,5s).

Sezioni musicali: intro piano 0-18 · pieno 18-66 · pausa emotiva 66-82 · pieno 82-114 · coda 114-120.
Ogni inquadratura cade su un battito; le testimonianze durano quanto la frase.
Scrive public/timeline.json (letto da Remotion e da audio.py)."""
import json, os

import numpy as np
import soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a)
END = 119.0

# testimonianze: clip, inizio, fine (secondi nel video originale), mostra = video in campo / solo voce sulle foto
QUOTES = {
    'scavare': dict(clip=3, a=11.70, b=19.25),  # "non avrei mai pensato di scavare così tanto all'interno del mio spirito"
    'casa': dict(clip=1, a=13.85, b=16.10),  # "ieri mi sono sentito a casa"
    'rete': dict(clip=3, a=38.30, b=43.90),  # "la rete è importante, è importante che capiamo che non siamo soli"
    'sola': dict(clip=4, a=18.25, b=22.95),  # "la cosa che mi è piaciuta di più è il fatto di sapere che non sono sola"
    'coach': dict(clip=2, a=25.40, b=33.25),  # "voglio ringraziare tutti i coach e soprattutto i miei amici di viaggio"
    'viaggio': dict(clip=7, a=29.30, b=35.75),  # "era come pensare ai compagni di viaggio appena conosciuti"
    'grazie': dict(clip=11, a=6.60, b=9.30),  # "grazie, grazie, grazie..."
    'passi': dict(clip=13, a=11.50, b=18.10),  # "vediamo la strada tracciata davanti a noi ... a piccoli passi ce la facciamo"
    'strada': dict(clip=12, a=24.95, b=27.30),  # "adesso sappiamo che c'è una strada lunga, ma la strada c'è"
}


def vad_trim(q):
    """stringe inizio/fine della citazione sul parlato reale"""
    x, sr = sf.read(P('src', f"t{q['clip']}.wav"))
    hop = sr // 100
    db = 20 * np.log10(np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) + 1e-9 for i in range(0, len(x) - hop, hop)]))
    on = db > np.percentile(db, 95) - 24
    a, b = int(q['a'] * 100), int(q['b'] * 100)
    idx = [i for i in range(max(0, a - 25), min(len(on), b + 25)) if on[i]]
    s = max(idx[0] / 100 - 0.08, q['a'] - 0.12)
    e = min(idx[-1] / 100 + 0.18, q['b'] + 0.12)
    return round(s, 2), round(e, 2)


shots, quotes, texts = [], [], []


def ph(t0, t1, key, mode='fill', **kw):
    shots.append(dict(t0=t0, t1=t1, kind='ph', key=key, mode=mode, **kw))


def vid(t0, name, **kw):
    """testimonianza in video: la durata è quella della frase"""
    q = QUOTES[name]
    s, e = vad_trim(q)
    shots.append(dict(t0=t0, t1=round(t0 + e - s, 2), kind='vid', clip=q['clip'], src=s))
    quotes.append(dict(t0=t0, t1=round(t0 + e - s, 2), clip=q['clip'], src=s, name=name))
    return round(t0 + e - s, 2)


def vo(t0, name):
    """testimonianza solo voce, sopra le foto"""
    q = QUOTES[name]
    s, e = vad_trim(q)
    quotes.append(dict(t0=t0, t1=round(t0 + e - s, 2), clip=q['clip'], src=s, name=name))
    return round(t0 + e - s, 2)


def card(t0, t1, kind, **kw):
    shots.append(dict(t0=t0, t1=t1, kind=kind, **kw))


def txt(t0, t1, kind, **kw):
    texts.append(dict(t0=t0, t1=t1, kind=kind, **kw))


# ── 1. INTRO (piano): la sala che aspetta
ph(0.0, 4.0, 'w2_0384', kb=(1.18, 1.06), cx=0.55)
ph(4.0, 7.0, 'w1_i5018', kb=(1.04, 1.14))
ph(7.0, 10.0, 'w1_i5021', kb=(1.12, 1.02))
ph(10.0, 13.0, 'w1_i5023', kb=(1.02, 1.16))
ph(13.0, 16.0, 'w1_0190', mode='fit', kb=(1.0, 1.06))
ph(16.0, 18.0, 'w1_0198', kb=(1.05, 1.15))
txt(0.6, 6.6, 'title')
txt(10.3, 12.8, 'kicker', text='2 WEEKEND · 44 ORE')
txt(13.4, 17.6, 'kicker', text='FARMACISTI TITOLARI, INSIEME')

# ── 2. 1° WEEKEND (pieno)
card(18.0, 19.0, 'slam', n='1°')
# apertura del weekend: formatrice e partecipanti a tempo
for t0, t1, k in [(19, 20, 'w1_0193'), (20, 20.5, 'w1_0221'), (20.5, 21, 'w1_0222')]:
    ph(t0, t1, k, kb=(1.08, 1.12))
ph(21.0, 22.0, 'w1_0208', kb=(1.1, 1.04), cx=0.27)
ph(22.0, 24.0, 'w1_0202', kb=(1.04, 1.12))
txt(22.2, 23.9, 'words', words=['ESSERE', 'FARE', 'AVERE'])
ph(26, 27, 'w1_0213', mode='fit', kb=(1.0, 1.05))
for t0, t1, k in [(24, 25, 'w1_0207'), (25, 26, 'w1_0212'), (27, 28, 'w1_0215'), (28, 28.5, 'w1_0216'), (28.5, 29, 'w1_0217'), (29, 30, 'w1_0219')]:
    ph(t0, t1, k, kb=(1.06, 1.12))
e = vid(30.0, 'scavare')
ph(e, 38.5, 'w1_0230', kb=(1.04, 1.12))
txt(e + 0.1, 38.95, 'kicker', text='LE EMOZIONI')
ph(38.5, 39.0, 'w1_0231', kb=(1.1, 1.14))
ph(39.0, 40.0, 'w1_0264', kb=(1.06, 1.12))
for t0, t1, k in [(40, 41, 'w1_0239'), (41, 42, 'w1_0240'), (42, 42.5, 'w1_0244'), (42.5, 43, 'w1_0245'), (43, 44, 'w1_0250')]:
    ph(t0, t1, k, kb=(1.06, 1.12))
e = vid(44.0, 'casa')
ph(e, 48.0, 'w1_0249', kb=(1.04, 1.14), cx=0.40)
for t0, t1, k in [(48, 50, 'w1_0268'), (50, 51, 'w1_0269'), (51, 52.5, 'w1_0270'), (52.5, 54.5, 'w1_0271')]:
    ph(t0, t1, k, kb=(1.04, 1.12))
txt(48.1, 49.9, 'kicker', text='LA RETE')
vo(48.4, 'rete')
e = vid(54.5, 'sola')
for t0, t1, k in [(e, 59.5, 'w1_0272'), (59.5, 60, 'w1_0273'), (60, 61, 'w1_0278'), (61, 62, 'w1_0283'), (62, 62.5, 'w1_0284'), (62.5, 63, 'w1_0285')]:
    ph(t0, t1, k, kb=(1.06, 1.12))
ph(63.0, 65.0, 'w1_0287', kb=(1.04, 1.1))
txt(63.1, 65.9, 'quote', text='Che cosa è davvero importante per te nella vita?')
ph(65.0, 66.0, 'w1_0288', kb=(1.06, 1.1))

# ── 3. PAUSA EMOTIVA (piano): grazie, compagni di viaggio
ph(66.0, 69.0, 'w2_0294', mode='fit', kb=(1.0, 1.06))
ph(69.0, 72.0, 'w2_0298', kb=(1.04, 1.1))
ph(72.0, 74.5, 'w2_0305', kb=(1.08, 1.02))
vo(66.4, 'coach')
ph(74.5, 76.5, 'w1_0245', kb=(1.04, 1.1))
ph(76.5, 78.5, 'w1_0262', kb=(1.1, 1.04))
ph(78.5, 80.5, 'w2_0454', mode='fit', kb=(1.0, 1.06))
vo(74.7, 'viaggio')
ph(80.5, 82.0, 'w2_0386', kb=(1.0, 1.25))

# ── 4. 2° WEEKEND (pieno)
card(82.0, 83.0, 'slam', n='2°')
for t0, t1, k in [(83, 84, 'w2_0308'), (84, 85, 'w2_0362'), (85, 86, 'w2_0366'), (86, 86.5, 'w2_0388'), (86.5, 87, 'w2_0390'), (87, 87.5, 'w2_0391'),
                  (87.5, 88, 'w2_0392'), (88, 89, 'w2_0404'), (89, 89.5, 'w2_0405'), (89.5, 90, 'w2_0406')]:
    ph(t0, t1, k, kb=(1.06, 1.12))
e = vid(90.0, 'grazie')
ph(e, 94, 'w2_0410', kb=(1.06, 1.12), cx=0.73)
for t0, t1, k in [(94, 95, 'w2_0434'), (95, 95.5, 'w2_0436'), (95.5, 96, 'w2_0437'), (96, 97, 'w2_0440')]:
    ph(t0, t1, k, kb=(1.06, 1.12))
ph(97.0, 99.0, 'w2_0444', kb=(1.02, 1.1))
txt(97.1, 98.95, 'quote', text='Con consapevolezza, il diverso diventa una risorsa.')
ph(99, 99.5, 'w2_0451', mode='fit', kb=(1.0, 1.04))
for t0, t1, k in [(99.5, 100, 'w2_0453')]:
    ph(t0, t1, k, kb=(1.06, 1.12))
e = vid(100.0, 'passi')

# ── 5. FINALE: il gruppo, la strada
ph(e, 111.0, 'w2_0466', mode='fit', kb=(1.0, 1.08))
s = vo(e + 0.3, 'strada')
txt(e + 0.2, 111.0, 'big', text='La strada c’è.')
card(111.0, 114.0, 'cover')
card(114.0, END, 'logo')

# parole delle citazioni (tempi Whisper) per i sottotitoli, in tempo montato
for q in quotes:
    tr = json.load(open(P('trascrizioni', f"T{q['clip']:02d}.json")))
    ws = [w for seg in tr for w in seg['words'] if q['src'] - 0.05 <= w['s'] < q['src'] + (q['t1'] - q['t0']) - 0.1]
    out = []
    for w in ws:
        if w['w'].startswith("'") and out:  # Whisper spezza gli apostrofi: "all 'interno" -> "all’interno"
            out[-1]['w'] += '’' + w['w'][1:]
            out[-1]['te'] = round(q['t0'] + w['e'] - q['src'], 2)
            continue
        out.append(dict(w=w['w'], t=round(q['t0'] + w['s'] - q['src'], 2), te=round(q['t0'] + w['e'] - q['src'], 2)))
    q['words'] = out

json.dump(dict(end=END, shots=shots, quotes=quotes, texts=texts), open(P('public', 'timeline.json'), 'w'), indent=1, ensure_ascii=False)
for q in quotes:
    print(f"{q['name']:8s} {q['t0']:6.2f}-{q['t1']:6.2f}  clip T{q['clip']:02d} da {q['src']:.2f}")
# controlli: niente buchi né sovrapposizioni tra inquadrature
sh = sorted(shots, key=lambda s: s['t0'])
for a, b in zip(sh, sh[1:]):
    if abs(a['t1'] - b['t0']) > 0.01:
        print('BUCO/SOVRAPPOSIZIONE', a['t0'], a['t1'], '->', b['t0'], b.get('key'))
print('inquadrature', len(shots))
