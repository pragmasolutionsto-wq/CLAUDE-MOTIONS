"""Scaletta (regali di Natale): farmacista + vetrine prodotti dal volantino, dai tempi parola.
Scrive regali/shots.json   uso: python3 regali/shots.py"""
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
SH = [  # nome, tipo, inizio, transizione — farmacista + vetrine prodotti dal volantino
    ('f_hook', 'face', 0.0, 'none'),
    ('f_q', 'face', SE[1]['t'] - 0.02, 'none'),
    ('beauty', 'mg', SE[2]['t'] - 0.04, 'cube'),
    ('devices', 'mg', SE[3]['t'] - 0.04, 'cube'),
    ('flyer', 'mg', SE[4]['t'] - 0.04, 'cube'),
    ('f_visit', 'face', SE[6]['t'] - 0.04, 'cube'),
    ('end', 'mg', END + 0.1, 'cube'),
]
out = []
for i, (name, kind, a, tr) in enumerate(SH):
    b = SH[i + 1][2] if i + 1 < len(SH) else DUR
    out.append({'name': name, 'kind': kind, 'a': round(a, 3), 'b': round(b, 3), 'tr': tr})
K = {
    'regalo0': s(0, 'regalo'), 'piacere': s(0, 'piacere'), 'paura': s(0, 'paura'), 'succede': s(0, 'succede'),
    'domanda': s(1, 'domanda'), 'coccolarsi': s(1, 'coccolarsi'), 'utile1': s(1, 'utile'), 'salute': s(1, 'salute'),
    'rituale': s(2, 'rituale'), 'pochette': s(2, 'pochette'), 'proposta': s(2, 'proposta'), 'makeup': s(2, 'make-up'),
    'strumento': s(3, 'strumento'), 'misuratore': s(3, 'misuratore'), 'aerosol': s(3, 'aerosol'), 'scegliamo': s(3, 'scegliamo'), 'adatto': s(3, 'adatto'),
    'volantino': s(4, 'volantino'), 'trovi': s(5, 'trovi'), 'budget': s(5, 'budget'),
    'vieni': s(6, 'vieni'), 'piazza': s(6, 'piazza'), 'giusto': s(6, 'giusto'), 'insieme': s(6, 'insieme'), 'calma': s(6, 'calma'),
}
json.dump({'shots': out, 'k': {k: round(v, 3) for k, v in K.items()}}, open(f'{D}/shots.json', 'w'), indent=1)
for o in out: print(f"{o['name']:9s} {o['kind']:4s} {o['a']:6.2f} {o['b']:6.2f} {o['b'] - o['a']:5.2f} {o['tr']}")
