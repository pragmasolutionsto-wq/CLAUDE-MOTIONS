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


def duo(t0, t1, a, b, **kw):
    """due momenti impilati (ogni foto quasi intera, niente ritagli forzati)"""
    shots.append(dict(t0=t0, t1=t1, kind='duo', keys=[a, b], **kw))


# Selezione curata: solo scatti nitidi e con espressioni vere; ogni persona al massimo due volte e mai di fila;
# Anna Maria (formatrice) in 4 scatti. Primo piano a tutto schermo solo per i ritratti; scene intere incorniciate.

# ── 1. INTRO (piano): si comincia
ph(0.0, 5.0, 'w1_0234', kb=(1.16, 1.04), cx=0.5)
ph(5.0, 7.0, 'w1_i5023', kb=(1.02, 1.12))
ph(7.0, 10.0, 'w1_0190', mode='fit', kb=(1.0, 1.06))
duo(10.0, 13.0, 'w1_0204', 'w1_0206')
duo(13.0, 16.0, 'w1_0207', 'w1_0208')
ph(16.0, 18.0, 'w1_0212', kb=(1.04, 1.12))
txt(0.6, 4.85, 'title')
txt(7.3, 9.8, 'kicker', text='2 WEEKEND · 44 ORE')
txt(13.4, 17.6, 'kicker', text='FARMACISTI TITOLARI, INSIEME')

# ── 2. 1° WEEKEND (pieno)
card(18.0, 19.0, 'slam', n='1°')
for t0, t1, k in [(19, 20, 'w1_0193'), (20, 21, 'w1_0215'), (21, 22, 'w1_0216')]:
    ph(t0, t1, k, kb=(1.06, 1.12))
ph(22.0, 24.0, 'w1_0202', kb=(1.04, 1.12))
txt(22.2, 23.9, 'words', words=['ESSERE', 'FARE', 'AVERE'])
for t0, t1, k in [(24, 25, 'w1_0217'), (25, 26, 'w1_0211')]:
    ph(t0, t1, k, kb=(1.06, 1.12))
duo(26.0, 27.0, 'w1_0218', 'w1_0219')
ph(27.0, 28.0, 'w1_0257', kb=(1.06, 1.12))
duo(28.0, 30.0, 'w1_0226', 'w1_0224')
e = vid(30.0, 'scavare')
ph(e, 38.5, 'w1_0231', kb=(1.04, 1.12))
txt(e + 0.1, 38.45, 'kicker', text='LE EMOZIONI')
duo(38.5, 40.0, 'w1_0229', 'w1_0235')
ph(40.0, 41.0, 'w1_0238', mode='fit', kb=(1.0, 1.05))
ph(41.0, 42.0, 'w1_0244', kb=(1.06, 1.12))
ph(42.0, 43.0, 'w1_0259', kb=(1.06, 1.12))
ph(43.0, 44.0, 'w1_0262', kb=(1.06, 1.12))
e = vid(44.0, 'casa')
ph(e, 48.0, 'w1_0249', mode='fit', kb=(1.0, 1.08))
ph(48.0, 50.0, 'w1_0268', mode='fit', kb=(1.0, 1.06))
ph(50.0, 51.5, 'w1_0271', kb=(1.04, 1.12))
ph(51.5, 53.0, 'w1_0264', mode='fit', kb=(1.0, 1.06))
ph(53.0, 54.5, 'w1_0245', kb=(1.04, 1.1))
txt(48.1, 49.9, 'kicker', text='LA RETE')
vo(48.4, 'rete')
e = vid(54.5, 'sola')
duo(e, 61.0, 'w1_0272', 'w1_0279')
ph(61.0, 62.0, 'w1_0284', kb=(1.06, 1.12))
ph(62.0, 63.0, 'w1_0289', kb=(1.06, 1.12))
ph(63.0, 65.0, 'w1_0287', mode='fit', kb=(1.0, 1.05))
txt(63.1, 64.95, 'quote', text='Che cosa è davvero importante per te nella vita?')
duo(65.0, 66.0, 'w1_0290', 'w1_0292')

# ── 3. PAUSA EMOTIVA (piano): grazie, compagni di viaggio
ph(66.0, 69.0, 'w2_0294', mode='fit', kb=(1.0, 1.06))
ph(69.0, 72.0, 'w2_0299', kb=(1.04, 1.1))
ph(72.0, 74.5, 'w2_0305', kb=(1.08, 1.02))
vo(66.4, 'coach')
ph(74.5, 76.5, 'w1_0250', kb=(1.04, 1.1))
duo(76.5, 80.5, 'w2_0308', 'w2_0455')
vo(74.7, 'viaggio')
ph(80.5, 82.0, 'w2_0386', kb=(1.0, 1.25))

# ── 4. 2° WEEKEND (pieno)
card(82.0, 83.0, 'slam', n='2°')
ph(83.0, 84.0, 'w2_0366', kb=(1.06, 1.12))
ph(84.0, 85.0, 'w2_0380', kb=(1.06, 1.12))
duo(85.0, 87.0, 'w2_0358', 'w2_0390')
duo(87.0, 89.0, 'w2_0397', 'w2_0404')
ph(89.0, 90.0, 'w2_0405', mode='fit', kb=(1.0, 1.05))
e = vid(90.0, 'grazie')
ph(e, 94.0, 'w2_0409', mode='fit', kb=(1.0, 1.05))
ph(94.0, 95.0, 'w2_0430', kb=(1.06, 1.12))
ph(95.0, 96.0, 'w2_0420', kb=(1.06, 1.12))
ph(96.0, 97.0, 'w2_0440', kb=(1.04, 1.1), cx=0.33)
ph(97.0, 99.0, 'w2_0444', mode='fit', kb=(1.0, 1.06))
txt(97.1, 98.95, 'quote', text='Con consapevolezza, il diverso diventa una risorsa.')
ph(99.0, 100.0, 'w2_0461', kb=(1.06, 1.12))
e = vid(100.0, 'passi')

# ── 5. FINALE: il gruppo, la strada
ph(e, 111.0, 'w2_0467', mode='fit', kb=(1.0, 1.08))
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
used = [k for s_ in shots for k in (s_.get('keys') or [s_.get('key')]) if k]
print('foto usate', len(used), 'doppie:', sorted({k for k in used if used.count(k) > 1}))
print('inquadrature', len(shots))
