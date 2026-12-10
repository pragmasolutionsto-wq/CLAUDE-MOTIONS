# Ford Fiesta ST-Line — reel presentato dall'umanoide AutoMotiva in scena accanto all'auto (voce James).
# Scene parlate riallineate alla voce (retime.py), tra una e l'altra solo riprese video dell'auto. Tagli netti.
import json, os
R = os.path.dirname(os.path.abspath(__file__)); W = os.path.join(R, '../work/n7')
FPS = 30; VO = 0.2; END = 3.6; PRE = 0.2
q = lambda x: round(round(x * FPS) / FPS, 4)
v = lambda t: q(VO + t)
V = lambda src, frm, z0=1.0, z1=1.04, o='50% 50%': dict(kind='v', src=src, frm=frm, rate=1, z0=z0, z1=z1, o=o)
talk = lambda k, seg0, a: V('r' + k, round(a - (seg0 - PRE), 3), 1.0, 1.0)   # clip parlata: tempo file = tempo voce - inizio battuta + PRE
SC = [
    (-0.2, 2.95, talk('A', 0.0, -0.2)),
    (2.95, 6.5, V('orbit', 0.3, 1.1, 1.18, '52% 56%')),
    (6.5, 8.95, V('road', 0.4, 1.0, 1.06)),
    (8.95, 13.1, talk('B', 9.15, 8.95)),
    (13.1, 15.3, V('orbit', 1.6, 1.16, 1.24, '52% 54%')),
    (15.3, 18.1, V('seats', 0.4, 1.0, 1.04)),
    (18.1, 19.35, V('dash', 1.6, 1.0, 1.05)),
    (19.35, 24.5, talk('C', 19.55, 19.35)),
    (24.5, 27.15, V('hero', 1.2, 1.16, 1.24, '46% 56%')),
    (27.15, 30.95, talk('D', 27.35, 27.15)),
]
B = [dict(s=v(a), e=v(z), tr='cut', mode='full', talk=None, **sh) for a, z, sh in SC]
total = B[-1]['e']
ws = json.load(open(f'{W}/asr3.json'))
TXT = "Una Fiesta_così non la trovi due volte. Ford Fiesta ST Line. Tre porte, rossa. Mille Eco Boost, 125 cavalli. Io un cuore non ce l'ho... ma questo motore me lo fa quasi venire. Cerchi in lega, vetri oscurati. Dentro: sedili sportivi con le cuciture rosse, navigatore, Car Play. Sedili e volante riscaldati. A me non servono. A voi, a gennaio, sì. 90.000 km, anno 2017. Il prezzo? Non sono programmato per dirlo. Venite a vederla.".split()
assert len(ws) == len(TXT), (len(ws), len(TXT))
W_ = [dict(t=round(VO + t, 3), w=w.replace('_', ' ')) for (t, _), w in zip(ws, TXT)]
vend = VO + 30.95
JOIN = {('ST', 'Line'): 'ST-Line', ('Eco', 'Boost'): 'EcoBoost', ('Car', 'Play'): 'CarPlay'}
CH = [0, 2, 5, 7, 11, 14, 17, 19, 22, 25, 28, 31, 33, 36, 38, 39, 41, 45, 46, 48, 52, 56, 58, 61, 63, 65, 67, 69, 72, 75]
SKIP = {7}
subs = []
for a, z in zip(CH, CH[1:]):
    if a in SKIP: continue
    g = W_[a:z]; nxt = W_[z]['t'] if z < len(W_) else vend
    wd = []
    for x in g:
        w = x['w'].strip('.,:')
        if wd and (wd[-1]['w'], w) in JOIN: wd[-1]['w'] = JOIN[(wd[-1]['w'], w)]
        else: wd.append(dict(t=x['t'], w=w))
    e = min(nxt, g[-1]['t'] + 1.2)
    cut = [x['e'] for x in B if x['s'] <= g[0]['t'] < x['e']]
    if cut: e = min(e, cut[0])
    subs.append(dict(t=g[0]['t'], e=round(e, 3), words=wd, top=1360))
wt = lambda word, k=0: [x['t'] for x in W_ if x['w'].strip('.,:?') == word][k]
T = lambda t, txt: [txt, round(t, 3)]
fx = [
    dict(k='title', s=wt('Ford') - 0.05, e=v(6.5), a='FORD FIESTA', b='ST-LINE', tags=[T(wt('Tre'), '3 PORTE'), T(wt('rossa'), 'ROSSA')]),
    dict(k='num', s=wt('125') - 0.05, e=v(8.95), n=125, unit='CV', label='1.0 ECOBOOST', frm=40),
    dict(k='stack', s=wt('Cerchi') - 0.05, e=v(15.3), items=[T(wt('Cerchi'), 'CERCHI IN LEGA'), T(wt('vetri'), 'VETRI OSCURATI')]),
    dict(k='stack', s=wt('navigatore') - 0.05, e=v(19.35), items=[T(wt('navigatore'), 'NAVIGATORE'), T(wt('Car'), 'APPLE CARPLAY')]),
    dict(k='stack', s=wt('Sedili') - 0.05, e=v(21.4), items=[T(wt('Sedili'), 'SEDILI RISCALDATI'), T(wt('volante'), 'VOLANTE RISCALDATO')]),
    dict(k='num', s=wt('90.000') - 0.05, e=v(25.9), n=90231, unit='KM', label='CHILOMETRI', frm=60000, big=1),
    dict(k='tags', s=wt('anno') - 0.05, e=v(27.15), items=[T(wt('anno'), 'ANNO 2017')]),
]
for f in fx: f['s'], f['e'] = q(f['s']), q(f['e'])
sfx = [dict(t=round(x['s'] - 0.08, 3), n='whoosh', db=-19) for x in B[1:]]
sfx += [dict(t=f['s'], n='hit', db=-13) for f in fx if f['k'] == 'num']
sfx += [dict(t=it[1], n='tick', db=-16) for f in fx for it in f.get('items', []) + f.get('tags', [])]
sfx += [dict(t=total, n='hit', db=-9)]
tl = dict(fps=FPS, pips=[], total=total, dur=round(total + END, 4), vo=VO, broll=B, subs=subs, fx=fx, sfx=sfx, silence=[[-2, -1]],
          end=dict(kind='v', src='hero', frm=0.0, rate=1, z0=1.16, z1=1.24, o='46% 56%'))
json.dump(tl, open(os.path.join(R, 'timeline.json'), 'w'), ensure_ascii=False, indent=1)
print(f'totale {total + END:.2f}s, {len(B)} scene, {len(subs)} sottotitoli')
for s in subs: print(s['t'], s['e'], ' '.join(x['w'] for x in s['words']))
