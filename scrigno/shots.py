"""Scaletta (scrigno delle sorprese): farmacista + scrigno dal volantino, dai tempi parola.
Scrive scrigno/shots.json   uso: python3 scrigno/shots.py"""
import json, os, re

D = os.path.dirname(os.path.abspath(__file__))
WS = json.load(open(f'{D}/words.json')); SE = json.load(open(f'{D}/sents.json')); T = json.load(open(f'{D}/timeline.json'))
norm = lambda s: re.sub(r"[^\wàèéìòóù'€-]", '', s.lower())
def s(k, word, n=1):
    c = 0
    for t, ww, kk in WS:
        if kk == k and norm(ww) == word:
            c += 1
            if c == n: return t
    raise KeyError((k, word))
END = SE[-1]['end']; DUR = END + T['tail']
SH = [  # nome, tipo, inizio, transizione — farmacista + scrigno del volantino
    ('f_hook', 'face', 0.0, 'none'),
    ('f_us', 'face', SE[1]['t'] - 0.02, 'none'),
    ('chest', 'mg', s(1, 'il') - 0.1, 'cube'),
    ('rules', 'mg', SE[2]['t'] - 0.04, 'whip'),
    ('f_gift', 'face', SE[3]['t'] - 0.04, 'cube'),
    ('f_help', 'face', SE[4]['t'] - 0.02, 'none'),
    ('f_visit', 'face', SE[5]['t'] - 0.02, 'none'),
    ('end', 'mg', END + 0.1, 'cube'),
]
out = []
for i, (name, kind, a, tr) in enumerate(SH):
    b = SH[i + 1][2] if i + 1 < len(SH) else DUR
    out.append({'name': name, 'kind': kind, 'a': round(a, 3), 'b': round(b, 3), 'tr': tr})
K = {
    'corri': s(0, 'corri'), 'tutti': s(0, 'tutti'), 'fine': s(0, 'fine'), 'nessuno': s(0, 'nessuno'),
    'pensiamo': s(1, 'pensiamo'), 'dal': s(1, 'dal'), 'v24': s(1, '24'), 'scrigno1': s(1, 'scrigno'), 'sorprese': s(1, 'sorprese'),
    'almeno': s(2, 'almeno'), 'cosmesi': s(2, 'cosmesi'), 'apri': s(2, 'apri'), 'scopri': s(2, 'scopri'),
    'regalo3': s(3, 'regalo'), 'persona': s(3, 'persona'), 'ricevi': s(3, 'ricevi'), 'te3': s(3, 'te'),
    'cominciare': s(4, 'cominciare'), 'aiutiamo': s(4, 'aiutiamo'), 'piccolo': s(4, 'piccolo'), 'importante': s(4, 'importante'), 'pensando': s(4, 'pensando'),
    'vieni': s(5, 'vieni'), 'piazza': s(5, 'piazza'), 'entro': s(5, 'entro'), 'scegliamo': s(5, 'scegliamo'), 'apri5': s(5, 'apri'),
}
json.dump({'shots': out, 'k': {k: round(v, 3) for k, v in K.items()}}, open(f'{D}/shots.json', 'w'), indent=1)
for o in out: print(f"{o['name']:9s} {o['kind']:4s} {o['a']:6.2f} {o['b']:6.2f} {o['b'] - o['a']:5.2f} {o['tr']}")
