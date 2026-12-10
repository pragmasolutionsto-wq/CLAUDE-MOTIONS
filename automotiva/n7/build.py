# Ford Fiesta ST-Line — reel presentato dall'umanoide AutoMotiva (voce James).
# I tagli seguono il parlato (tempi parola dal riconoscimento); la voce parte a VO.
import json, os
R = os.path.dirname(os.path.abspath(__file__)); W = os.path.join(R, '../work/n7')
FPS = 30; VO = 0.4; END = 3.9
q = lambda x: round(round(x * FPS) / FPS, 4)
v = lambda t: q(VO + t)                     # tempo voce -> tempo video
P = lambda src, x0, x1, z0=1.0, z1=1.08: dict(kind='p', src=src, x0=x0, x1=x1, z0=z0, z1=z1)
V = lambda src, frm, z0=1.0, z1=1.05, o='50% 50%': dict(kind='v', src=src, frm=frm, rate=1, z0=z0, z1=z1, o=o)
TL = lambda src, y0, y1, z0=1.0, z1=1.1: dict(kind='tall', src=src, y0=y0, y1=y1, z0=z0, z1=z1)
# scene: (inizio voce, fine voce, modo, parlato, inquadratura, entrata)
#  split = lui sopra che parla, auto sotto · full = auto a tutto schermo con lui nel cerchio · wide = lui a figura intera
SC = [
    (-VO, 4.02, 'split', 'wall', V('hero', 0.0, 1.1, 1.2, '46% 56%'), 'zoom'),
    (4.02, 6.26, 'wide', None, V('wide1', 0.3, 1.0, 1.05), 'zoom'),
    (6.26, 7.7, 'full', 'wall', V('orbit', 0.2, 1.1, 1.2, '52% 56%'), 'whip'),
    (7.7, 9.56, 'split', 'wall', V('hero', 2.6, 1.2, 1.3, '46% 56%'), 'zoom'),
    (9.56, 12.2, 'full', 'side', V('road', 0.0, 1.0, 1.08), 'whipL'),
    (12.2, 15.88, 'split', 'side', V('road', 1.3, 1.06, 1.16), 'zoom'),
    (15.88, 16.86, 'full', 'side', P('p_05', 0.5, 0.5, 1.0, 1.1), 'whip'),
    (16.86, 18.04, 'full', 'side', V('orbit', 1.2, 1.2, 1.3, '52% 52%'), 'zoom'),
    (18.04, 19.5, 'wide', None, V('wide2', 0.4, 1.0, 1.05), 'zoom'),
    (19.5, 20.86, 'full', 'side', TL('i7', 0.55, 0.6, 1.05, 1.2), 'whipL'),
    (20.86, 21.58, 'full', 'side', P('p_09', 0.5, 0.5, 1.0, 1.06), 'zoom'),
    (21.58, 22.3, 'full', 'side', P('p_10', 0.5, 0.5, 1.0, 1.06), 'slide'),
    (22.3, 24.12, 'full', 'side', P('p_11', 0.5, 0.5, 1.0, 1.12), 'whip'),
    (24.12, 27.08, 'split', 'side', TL('i7', 0.6, 0.62, 1.2, 1.3), 'zoom'),
    (27.08, 29.96, 'full', 'wall', V('hero', 1.6, 1.2, 1.3, '46% 56%'), 'whipL'),
    (29.96, 33.7, 'split', 'wall', V('orbit', 0.0, 1.1, 1.2, '52% 56%'), 'zoom'),
]
B = [dict(s=max(0, v(a)), e=v(z), tr=tr, mode=m, talk=tk, **sh) for a, z, m, tk, sh, tr in SC]
total = B[-1]['e']
# ---- sottotitoli: tempi dal riconoscimento, testo dal copione ----
ws = json.load(open(f'{W}/asr.json'))
TXT = "Davide oggi è impegnato. Quindi ve la presento io. Ford Fiesta S T Line. Tre porte, rossa. E questa non la trovi due volte. Mille Eco Boost, 125 cavalli. Io un cuore non ce l'ho... ma questo motore me lo fa quasi venire. Cerchi in lega, vetri oscurati. Dentro: sedili sportivi con le cuciture rosse, navigatore, Car Play. Sedili e volante riscaldati. A me non servono. A voi, a gennaio, sì. 90.000 km, anno 2017. Il prezzo? Non sono programmato per dirlo. Venite a vederla.".split()
assert len(ws) == len(TXT), (len(ws), len(TXT))
W_ = [dict(t=round(VO + t, 3), w=w) for (t, _), w in zip(ws, TXT)]
vend = VO + float(os.popen(f'ffprobe -v error -show_entries format=duration -of csv=p=0 {W}/vo.mp3').read())
JOIN = {('S', 'T'): 'ST', ('ST', 'Line'): 'ST-Line', ('Eco', 'Boost'): 'EcoBoost', ('Car', 'Play'): 'CarPlay'}
# inizio di ogni gruppo di parole (frase per frase, 2-4 parole)
CH = [0, 4, 7, 9, 14, 17, 24, 27, 29, 32, 35, 38, 41, 43, 46, 48, 49, 51, 55, 56, 58, 62, 66, 68, 71, 73, 75, 77, 79, 82, 85]
SKIP = {9, 17}   # modello e frase firma: li mostra la grafica
subs = []
for a, z in zip(CH, CH[1:]):
    if a in SKIP: continue
    g = W_[a:z]; nxt = W_[z]['t'] if z < len(W_) else vend
    wd = []
    for x in g:
        w = x['w'].strip('.,:')
        if wd and (wd[-1]['w'], w) in JOIN: wd[-1]['w'] = JOIN[(wd[-1]['w'], w)]
        else: wd.append(dict(t=x['t'], w=w if not x['w'].endswith('?') else x['w']))
    subs.append(dict(t=g[0]['t'], e=round(min(nxt, g[-1]['t'] + 1.3), 3), words=wd))
def mode_at(t):
    for x in B:
        if x['s'] <= t < x['e']: return x['mode']
    return 'split'
for s in subs: s['top'] = dict(split=905, full=1010, wide=1250)[mode_at(s['t'] + 0.02)]
wt = lambda word, k=0: [x['t'] for x in W_ if x['w'].strip('.,:?') == word][k]
T = lambda t, txt: [txt, round(t, 3)]
fx = [
    dict(k='title', s=wt('Ford') - 0.05, e=v(7.7), a='FORD FIESTA', b='ST-LINE', tags=[T(wt('Tre'), '3 PORTE'), T(wt('rossa'), 'ROSSA')]),
    dict(k='punch', top=1330, s=wt('questa') - 0.05, e=v(9.56), a='QUESTA', b='NON LA TROVI', c='DUE VOLTE', at=[0.05, round(wt('non') - wt('questa') + 0.05, 3), round(wt('due') - wt('questa') + 0.05, 3)]),
    dict(k='num', s=wt('125') - 0.05, e=v(12.2), n=125, unit='CV', label='1.0 ECOBOOST', frm=40),
    dict(k='stack', s=wt('Cerchi') - 0.05, e=v(18.04), items=[T(wt('Cerchi'), 'CERCHI IN LEGA'), T(wt('vetri'), 'VETRI OSCURATI')]),
    dict(k='stack', s=wt('navigatore') - 0.05, e=v(22.3), items=[T(wt('navigatore'), 'NAVIGATORE'), T(wt('Car'), 'APPLE CARPLAY')]),
    dict(k='stack', s=wt('Sedili') - 0.05, e=v(24.12), items=[T(wt('Sedili'), 'SEDILI RISCALDATI'), T(wt('volante'), 'VOLANTE RISCALDATO')]),
    dict(k='num', s=wt('90.000') - 0.05, e=v(28.42), n=90231, unit='KM', label='CHILOMETRI', frm=60000, big=1),
    dict(k='tags', s=wt('anno') - 0.05, e=v(29.96), items=[T(wt('anno'), 'ANNO 2017')]),
]
for f in fx: f['s'], f['e'] = q(f['s']), q(f['e'])
sfx = [dict(t=round(x['s'] - (0.1 if x['tr'] != 'zoom' else 0), 3), n='hit' if x['tr'] == 'zoom' else 'whoosh', db=-11 if x['tr'] == 'zoom' else -15) for x in B[1:]]
sfx += [dict(t=f['s'], n='hit', db=-10) for f in fx if f['k'] == 'num']
sfx += [dict(t=it[1], n='tick', db=-14) for f in fx for it in f.get('items', []) + f.get('tags', [])]
sfx += [dict(t=total, n='hit', db=-7)]
pips = []
for x in B:
    if x['mode'] != 'full': continue
    if pips and pips[-1]['e'] == x['s'] and pips[-1]['talk'] == x['talk']: pips[-1]['e'] = x['e']
    else: pips.append(dict(s=x['s'], e=x['e'], talk=x['talk']))
tl = dict(fps=FPS, pips=pips, total=total, dur=round(total + END, 4), vo=VO, broll=B, subs=subs, fx=fx, sfx=sfx, silence=[[-2, -1]],
          end=dict(kind='v', src='wide1', frm=2.0, rate=0.6, z0=1.0, z1=1.06))
json.dump(tl, open(os.path.join(R, 'timeline.json'), 'w'), ensure_ascii=False, indent=1)
print(f'totale {total + END:.2f}s, voce fino a {vend:.2f}s, {len(B)} scene, {len(subs)} sottotitoli')
for s in subs: print(s['t'], s['e'], s['top'], ' '.join(x['w'] for x in s['words']))
