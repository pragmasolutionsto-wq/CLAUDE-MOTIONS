# Ford Fiesta ST-Line 2017 — reel di sole foto dell'annuncio, montato sui battiti (118 BPM, primo battito a 0.02 s)
import json, os
R = os.path.dirname(os.path.abspath(__file__))
FPS = 30; BT = 60 / 118; PH = 0.02; END = 3.6
q = lambda x: round(round(x * FPS) / FPS, 4)
b = lambda n: q(PH + n * BT)          # tempo del battito n
P = lambda src, x0, x1, z0=1.0, z1=1.08: dict(kind='p', src=src, x0=x0, x1=x1, z0=z0, z1=z1)
C = lambda src, ry0=-14, ry1=10, y=520, bx=0.5: dict(kind='card', src=src, ry0=ry0, ry1=ry1, y=y, bx=bx)
# (battito inizio, battito fine, inquadratura, transizione)
SH = [
    (0, 2, P('p_02', 0.5, 0.5, 1.25, 1.0), 'zoom'),
    (2, 4, P('p_05', 0.4, 0.4, 1.0, 1.2), 'whip'),
    (4, 8, C('p_01', -16, 8, 640), 'zoom'),
    (8, 12, C('p_03', 14, -8, 700), 'whipL'),
    (12, 14, P('p_05', 0.36, 0.44, 1.0, 1.14), 'zoom'),
    (14, 16, P('p_04', 0.38, 0.62, 1.05, 1.05), 'slide'),
    (16, 20, P('p_06', 0.42, 0.66, 1.0, 1.06), 'whip'),
    (20, 24, P('p_07', 0.72, 0.52, 1.0, 1.08), 'whipL'),
    (24, 28, dict(kind='strips', items=[dict(src='p_09', label='NAVIGATORE', at=0.0), dict(src='p_10', label='CARPLAY + ANDROID AUTO', at=q(BT), dy=20), dict(src='p_11', label='CLIMA BIZONA', at=q(2 * BT), dy=-10)]), 'cut'),
    (28, 30, P('p_08', 0.5, 0.56, 1.0, 1.12), 'zoom'),
    (30, 34, C('p_01', 10, -12, 700), 'zoom'),
    (34, 34.5, P('p_02', 0.5, 0.5, 1.1, 1.2), 'cut'),
    (34.5, 35, P('p_05', 0.4, 0.4, 1.1, 1.2), 'cut'),
    (35, 35.5, P('p_04', 0.5, 0.5, 1.1, 1.2), 'cut'),
    (35.5, 36, P('p_03', 0.62, 0.62, 1.1, 1.2), 'cut'),
]
B = [dict(s=b(a), e=b(z), tr=tr, **sh) for a, z, sh, tr in SH]
total = b(36)
hook = []
T = lambda n, txt: [txt, round(b(n) + 0.02, 3)]
fx = [
    dict(k='punch', s=b(0) + 0.02, e=b(4), a='QUESTA', b='NON LA TROVI', c='DUE VOLTE', at=[0, q(BT), q(2 * BT)]),
    dict(k='title', s=b(4), e=b(8), a='FORD FIESTA', b='ST-LINE', tags=[T(5, '2017'), T(6, '3 PORTE'), T(7, 'ROSSO')]),
    dict(k='num', s=b(8), e=b(12), n=125, unit='CV', label='1.0 ECOBOOST', frm=40),
    dict(k='tags', s=b(12), e=b(16), items=[T(12, 'CERCHI IN LEGA'), T(14, 'VETRI OSCURATI')]),
    dict(k='stack', s=b(16), e=b(24), items=[T(16, 'INTERNI ST-LINE'), T(18, 'CUCITURE ROSSE'), T(20, 'SEDILI RISCALDATI'), T(22, 'VOLANTE RISCALDATO')]),
    dict(k='tags', s=b(28), e=b(30), items=[T(28, 'VOLANTE MULTIFUNZIONE')]),
    dict(k='num', s=b(30), e=b(34), n=90231, unit='KM', label='CHILOMETRI', frm=60000, big=1),
]
for f in fx:
    f['s'], f['e'] = q(f['s']), q(f['e'])
sfx = [dict(t=x['s'], n='hit', db=-10) for x in B[:4]] + [dict(t=round(x['s'] - 0.1, 3), n='whoosh', db=-14) for x in B[4:11]]
sfx += [dict(t=f['s'], n='hit', db=-10) for f in fx if f['k'] == 'num']
sfx += [dict(t=it[1], n='tick', db=-13) for f in fx for it in f.get('items', []) + f.get('tags', [])]
sfx += [dict(t=b(25), n='whoosh', db=-14), dict(t=b(26), n='whoosh', db=-14)]
sfx += [dict(t=x['s'], n='tick', db=-9) for x in B[11:]] + [dict(t=b(32), n='riser', db=-12), dict(t=total, n='hit', db=-6)]
tl = dict(fps=FPS, total=total, dur=round(total + END, 4), segs=[], hook=hook, silence=[[-2, -1]], bw=[], bleeps=[], jump=dict(t=-10, pre=0.5, post=0.6), broll=B,
          rets=[x['s'] for x in B], subs=[], fx=fx, sfx=sfx, end=dict(kind='p', src='p_01', x0=0.36, x1=0.44, z0=1.04, z1=1.14))
json.dump(tl, open(os.path.join(R, 'timeline.json'), 'w'), ensure_ascii=False, indent=1)
print(f'totale {total + END:.2f}s, {len(B)} inquadrature, {len(fx)} grafiche')
