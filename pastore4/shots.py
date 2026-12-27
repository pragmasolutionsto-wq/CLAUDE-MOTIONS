"""Scaletta del montaggio (Pastore, pelle e freddo) dai tempi della voce: inquadrature [a, b], tipo (clip 3D / motion graphics) e transizione d'ingresso.
Scrive pastore4/shots.json (usato da Movie.tsx, prep_ai.py, sfx.py)   uso: python3 pastore4/shots.py"""
import json, os, re

D = os.path.dirname(os.path.abspath(__file__))
T = json.load(open(f'{D}/timeline.json')); WS = json.load(open(f'{D}/words.json'))
norm = lambda s: re.sub(r"[^\wàèéìòóù'€-]", '', s.lower())
def s(k, word, n=1):  # n-esima occorrenza della parola nella frase k
    c = 0
    for t, ww, kk in WS:
        if kk == k and norm(ww) == word:
            c += 1
            if c == n: return t
    raise KeyError((k, word))
st = lambda k: T['sents'][k]['t'] - 0.12  # taglio poco prima della frase
P = 0.05
SH = [  # nome, tipo, inizio, transizione d'ingresso
    ('morning', 'clip', 0.0, 'none'),
    ('midday', 'clip', s(0, 'ma') - P, 'whip'),
    ('wind', 'clip', st(1), 'cube'),
    ('water', 'clip', s(1, 'la') - P, 'whip'),
    ('know', 'gfx', st(2), 'whip'),
    ('cream', 'clip', st(3), 'cube'),
    ('comfort', 'clip', st(4), 'whip'),
    ('towel', 'clip', st(5), 'cube'),
    ('hands', 'clip', st(6), 'whip'),
    ('lips', 'clip', st(7), 'whip'),
    ('talk', 'clip', st(8), 'cube'),
    ('end', 'clip', s(8, 'raccontaci') - 0.1, 'cube'),
]
SRC = {}
out = []
for i, (name, kind, a, tr) in enumerate(SH):
    b = SH[i + 1][2] if i + 1 < len(SH) else T['duration']
    out.append({'name': name, 'src': SRC.get(name, name), 'kind': kind, 'a': round(a, 3), 'b': round(b, 3), 'tr': tr})
W = {  # chiave: (frase, parola, occorrenza)
    'crema0': (0, 'crema'), 'mattino': (0, 'mattino'), 'meta': (0, 'metà'), 'tirare0': (0, 'tirare'),
    'inverno': (1, 'inverno'), 'vento': (1, 'vento'), 'secca': (1, 'secca'), 'riscaldate': (1, 'riscaldate'), 'perde': (1, 'perde'), 'acqua': (1, 'acqua'),
    'cosa': (2, 'cosa'), 'sapere': (2, 'sapere'),
    'crema3': (3, 'crema'), 'idratino': (3, 'idratino'), 'proteggano': (3, 'proteggano'), 'barriera': (3, 'barriera'),
    'efficace': (4, 'efficace'), 'comfort4': (4, 'comfort'), 'duraturo': (4, 'duraturo'), 'non4': (4, 'non'), 'tempo': (4, 'tempo'),
    'detersione': (5, 'detersione'), 'tampona': (5, 'tampona'), 'senza': (5, 'senza'), 'applica5': (5, 'applica'), 'umida': (5, 'umida'),
    'mani': (6, 'mani'), 'lavaggio': (6, 'lavaggio'),
    'uscire': (7, 'uscire'), 'labbra': (7, 'labbra'), 'balsamo': (7, 'balsamo'),
    'vieni': (8, 'vieni'), 'farmacia8': (8, 'farmacia'), 'raccontaci': (8, 'raccontaci'),
}
K = {}
for k, v in W.items():
    K[k] = s(v[0], v[1], *v[2:])
json.dump({'shots': out, 'k': {k: round(v, 3) for k, v in K.items()}}, open(f'{D}/shots.json', 'w'), indent=1)
for o in out: print(f"{o['name']:11s} {o['kind']:4s} {o['a']:6.2f} {o['b']:6.2f} {o['b'] - o['a']:5.2f} {o['tr']}")
