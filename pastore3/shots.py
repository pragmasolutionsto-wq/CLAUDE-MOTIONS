"""Scaletta del montaggio (Pastore, intestino e difese) dai tempi della voce: inquadrature [a, b], tipo (clip 3D / motion graphics) e transizione d'ingresso.
Scrive pastore3/shots.json (usato da Movie.tsx, prep_ai.py, sfx.py)   uso: python3 pastore3/shots.py"""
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
    ('feast', 'clip', 0.0, 'none'),
    ('belly', 'clip', s(0, 'ma') - P, 'whip'),
    ('shield', 'clip', s(0, 'e') - P, 'cube'),
    ('micro', 'clip', st(1), 'cube'),
    ('gut', 'clip', s(1, 'e') - P, 'whip'),
    ('shield2', 'clip', s(1, 'e', 2) - P, 'whip'),
    ('balance', 'clip', st(2), 'cube'),
    ('struggle', 'clip', s(2, 'ma') - P, 'whip'),
    ('indoor', 'clip', s(2, 'proprio') - P, 'whip'),
    ('table', 'clip', st(3), 'cube'),
    ('fiber', 'clip', s(3, 'frutta') - 0.2, 'whip'),
    ('scale', 'clip', s(3, "l'organizzazione") - P, 'whip'),
    ('antib', 'clip', st(4), 'cube'),
    ('probio', 'clip', s(4, 'possono') - P, 'whip'),
    ('shelf', 'clip', s(4, 'ma') - P, 'whip'),
    ('talk', 'clip', st(5), 'cube'),
    ('end', 'clip', s(5, 'ti', 2) - 0.1, 'cube'),
]
SRC = {'shield2': 'shield'}
out = []
for i, (name, kind, a, tr) in enumerate(SH):
    b = SH[i + 1][2] if i + 1 < len(SH) else T['duration']
    out.append({'name': name, 'src': SRC.get(name, name), 'kind': kind, 'a': round(a, 3), 'b': round(b, 3), 'tr': tr})
W = {  # chiave: (frase, parola, occorrenza)
    'pranzi': (0, 'pranzi'), 'dolci': (0, 'dolci'), 'tavole': (0, 'tavole'), 'feste0': (0, 'feste'), 'intestino0': (0, 'intestino'), 'accorge': (0, 'accorge'),
    'prendendoti': (0, 'prendendoti'), 'difese0': (0, 'difese'),
    'microbiota1': (1, 'microbiota'), 'batteri1': (1, 'batteri'), 'lavorano1': (1, 'lavorano'), 'solo': (1, 'solo'), 'digerire': (1, 'digerire'), 'ospita': (1, 'ospita'),
    'difese1': (1, 'difese'), 'dialoga': (1, 'dialoga'), 'sistema': (1, 'sistema'),
    'equilibrio2': (2, 'equilibrio'), 'meglio': (2, 'meglio'), 'pasti': (2, 'pasti'), 'difficolta': (2, 'difficoltà'), 'insieme2': (2, 'insieme'), 'chiuso': (2, 'chiuso'),
    'influenza': (2, 'influenza'), 'malanni': (2, 'malanni'), 'persona': (2, 'persona'),
    'senza': (3, 'senza'), 'festa': (3, 'festa?'), 'tavola': (3, 'tavola'), 'frutta': (3, 'frutta'), 'verdura': (3, 'verdura'), 'cereali': (3, 'cereali'), 'fibre': (3, 'fibre'),
    'cibo': (3, 'cibo'), 'mondiale': (3, 'mondiale'), 'g25': (3, '25'), 'giorno3': (3, 'giorno'), 'acqua': (3, 'acqua'),
    'terapia': (4, 'terapia'), 'alimentazione': (4, 'alimentazione'), 'probiotici': (4, 'probiotici'), 'lattobacilli': (4, 'lattobacilli'), 'bifido': (4, 'bifidobatteri'),
    'tutti': (4, 'tutti'), 'uguali': (4, 'uguali'),
    'vieni': (5, 'vieni'), 'noi5': (5, 'noi'), 'scegliere': (5, 'scegliere'), 'davvero': (5, 'davvero'), 'aspettiamo': (5, 'aspettiamo'),
}
K = {}
for k, v in W.items():
    w = v[1].rstrip('?')
    K[k] = s(v[0], w, *v[2:])
json.dump({'shots': out, 'k': {k: round(v, 3) for k, v in K.items()}}, open(f'{D}/shots.json', 'w'), indent=1)
for o in out: print(f"{o['name']:11s} {o['kind']:4s} {o['a']:6.2f} {o['b']:6.2f} {o['b'] - o['a']:5.2f} {o['tr']}")
