# Ford Fiesta ST-Line 2017 — reel con clip generate dalle foto dell'annuncio + voce narrante.
# Montato sui battiti della musica (128 BPM, primo battito a 0.02 s); la voce parte a VO.
import json, os, sys
R = os.path.dirname(os.path.abspath(__file__)); W = os.path.join(R, '../work/n7')
VOICE = sys.argv[1] if len(sys.argv) > 1 else 'A'
FPS = 30; BT = 60 / 128; PH = 0.02; END = 4.8; VO = 1.0
q = lambda x: round(round(x * FPS) / FPS, 4)
b = lambda n: q(PH + n * BT)
P = lambda src, x0, x1, z0=1.0, z1=1.08: dict(kind='p', src=src, x0=x0, x1=x1, z0=z0, z1=z1)
V = lambda src, frm, z0=1.0, z1=1.05, o='50% 50%': dict(kind='v', src=src, frm=frm, rate=1, z0=z0, z1=z1, o=o)
TL = lambda src, y0, y1, z0=1.0, z1=1.1: dict(kind='tall', src=src, y0=y0, y1=y1, z0=z0, z1=z1)
SH = [
    (0, 1, P('p_05', 0.4, 0.4, 1.0, 1.15), 'zoom'),
    (1, 2, P('p_02', 0.5, 0.5, 1.2, 1.05), 'zoom'),
    (2, 8, V('road', 0.0, 1.0, 1.06), 'zoom'),
    (8, 15, V('hero', 0.0, 1.16, 1.26, '46% 56%'), 'whip'),
    (15, 22, V('orbit', 0.0, 1.12, 1.3, '52% 56%'), 'whipL'),
    (22, 27, V('road', 2.6, 1.06, 1.14), 'zoom'),
    (27, 29.5, TL('i6', 0.5, 0.5, 1.0, 1.1), 'whip'),
    (29.5, 34, TL('i7', 0.5, 0.56, 1.0, 1.12), 'whipL'),
    (34, 35.5, P('p_09', 0.5, 0.5, 1.0, 1.08), 'zoom'),
    (35.5, 37, P('p_10', 0.5, 0.5, 1.0, 1.08), 'slide'),
    (37, 40, P('p_11', 0.5, 0.5, 1.0, 1.06), 'whip'),
    (40, 42, P('p_11', 0.5, 0.5, 1.25, 1.4), 'zoom'),
    (42, 44.5, P('p_08', 0.5, 0.56, 1.0, 1.12), 'whipL'),
    (44.5, 48, V('orbit', 3.3, 1.3, 1.4, '54% 56%'), 'zoom'),
    (48, 51.5, V('hero', 3.3, 1.26, 1.32, '46% 56%'), 'whip'),
]
B = [dict(s=b(a), e=b(z), tr=tr, **sh) for a, z, sh, tr in SH]
total = b(51.5)
# ---- sottotitoli dalla voce: tempi parola dal riconoscimento, testo dal copione ----
ws = json.load(open(f'{W}/asr_{VOICE}.json'))
TXT = "Allora, questa non la trovi due volte. È una Fiesta ST Line, tre porte, rossa. Sotto ha il mille Eco Boost, 125 cavalli e ti dico, va che è un piacere. Dentro è messa bene: sedili sportivi con le cuciture rosse, navigatore, CarPlay. E d'inverno ringrazi, perché ha sedili e volante riscaldati. 90.000 km, del 2017. Se ti piace, scrivici.".split()
TXT[TXT.index("E")] = "E_"; i = TXT.index("E_"); TXT[i:i + 2] = ["E", "d'inverno"]
assert len(ws) == len(TXT), (len(ws), len(TXT))
W_ = [dict(t=round(VO + t, 3), w=w) for (t, _), w in zip(ws, TXT)]
vend = VO + float(os.popen(f'ffprobe -v error -show_entries format=duration -of csv=p=0 {W}/vo_{VOICE}.mp3').read())
# gruppi di parole (indice di inizio di ogni gruppo); la frase d'apertura la mostra la grafica
CH = [7, 12, 15, 21, 23, 26, 31, 35, 37, 41, 42, 43, 46, 49, 52, 54, 56, 59, 60]
subs = []
for a, z in zip(CH, CH[1:]):
    g = W_[a:z]; nxt = W_[z]['t'] if z < len(W_) else vend
    wd = []
    for x in g:
        w = x['w'].strip('.,:')
        if wd and (wd[-1]['w'], w) in (('ST', 'Line'), ('Eco', 'Boost')): wd[-1]['w'] += ('-' if w == 'Line' else '') + w
        else: wd.append(dict(t=x['t'], w=w))
    subs.append(dict(t=g[0]['t'], e=round(min(nxt, g[-1]['t'] + 1.2), 3), words=wd))
subs = [s for s in subs if s['t'] < total - 0.1]
wt = lambda word, k=0: [x['t'] for x in W_ if x['w'].strip('.,:') == word][k]
T = lambda t, txt: [txt, round(t, 3)]
fx = [
    dict(k='punch', top=200, s=wt('questa') - 0.05, e=b(8), a='QUESTA', b='NON LA TROVI', c='DUE VOLTE', at=[0.05, round(wt('non') - wt('questa') + 0.05, 3), round(wt('due') - wt('questa') + 0.05, 3)]),
    dict(k='title', s=wt('Fiesta') - 0.05, e=b(15), a='FORD FIESTA', b='ST-LINE', tags=[T(wt('tre'), '3 PORTE'), T(wt('rossa'), 'ROSSO')]),
    dict(k='num', s=wt('125') - 0.05, e=b(22), n=125, unit='CV', label='1.0 ECOBOOST', frm=40),
    dict(k='stack', s=wt('sedili', 1) - 0.05, e=b(44.5), items=[T(wt('sedili', 1), 'SEDILI RISCALDATI'), T(wt('volante'), 'VOLANTE RISCALDATO')]),
    dict(k='num', s=wt('90.000') - 0.05, e=b(48), n=90231, unit='KM', label='CHILOMETRI', frm=60000, big=1),
    dict(k='tags', s=wt('2017') - 0.05, e=total, items=[T(wt('2017'), 'ANNO 2017')]),
]
for f in fx:
    f['s'], f['e'] = q(f['s']), q(f['e'])
sfx = [dict(t=x['s'], n='hit', db=-9) for x in B[:3]] + [dict(t=round(x['s'] - 0.1, 3), n='whoosh', db=-15) for x in B[3:]]
sfx += [dict(t=f['s'], n='hit', db=-10) for f in fx if f['k'] == 'num']
sfx += [dict(t=it[1], n='tick', db=-14) for f in fx for it in f.get('items', []) + f.get('tags', [])]
sfx += [dict(t=total, n='hit', db=-7)]
tl = dict(fps=FPS, total=total, dur=round(total + END, 4), vo=VO, voice=VOICE, segs=[], hook=[], silence=[[-2, -1]], bw=[], bleeps=[], jump=dict(t=-10, pre=0.5, post=0.6), broll=B,
          rets=[x['s'] for x in B], subs=subs, fx=fx, sfx=sfx, end=dict(kind='v', src='hero', frm=0.0, rate=1, z0=1.16, z1=1.24, o='46% 56%'))
json.dump(tl, open(os.path.join(R, 'timeline.json'), 'w'), ensure_ascii=False, indent=1)
print(f'totale {total + END:.2f}s, voce fino a {vend:.2f}s, {len(B)} inquadrature, {len(subs)} sottotitoli')
for s in subs: print(s['t'], s['e'], ' '.join(x['w'] for x in s['words']))
