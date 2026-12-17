# Alfa MiTo Veloce 2018 — apertura sul furto (estratto telecamera con conteggio), poi stessa grammatica dei reel:
# parlato tagliato, dettagli sopra la voce, numeri e tag a tempo, momenti in bianco e nero con la musica ferma
import json, os, re, sys
R = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, R)
from segs import SEGS
FPS = 30; END = 3.4
SW = json.load(open(os.path.join(R, '../work/f1/segwords.json')))
GOLD = re.compile(r'^(ruba|così|capitano|Alfa|MiTo|grigio|tappezzeria|Veloce|170|cavalli|TCT|43\.000|2018|cromature|fari|specchietti|carbon|look|portiere|logo|Alcantara|Bellissimo|DNA|dinamica|aderenza|sentire|due|volte)$', re.I)
q = lambda x: round(round(x * FPS) / FPS, 4)
t, segs, words = 0.0, [], []
for k, ((c, a, b, txt, o), ws) in enumerate(zip(SEGS, SW)):
    d = q(b - a)
    same = bool(segs) and segs[-1]['clip'] == c
    z = (1.14 if segs[-1]['z'] == 1.0 else 1.0) if same else 1.0
    if o.get('land') or o.get('jump') or o.get('fix'): z = 1.0
    sg = dict(clip=c, i=a, o=b, at=round(t, 4), d=d, z=z, rate=1.0, mute=bool(o.get('mute')), nat=bool(o.get('nat') or o.get('land')), bw=bool(o.get('bw')), fix=bool(o.get('fix')), txt=txt)
    if o.get('bleep'): sg['bleep'] = [round(t + o['bleep'][0] - a, 3), round(t + o['bleep'][1] - a, 3)]
    if o.get('land'): land = round(t, 4)
    segs.append(sg)
    for j, (wt, w) in enumerate(ws):
        e = ws[j + 1][0] if j + 1 < len(ws) else min(wt + 0.7, b - a)
        words.append(dict(t=round(t + wt, 3), e=round(t + e, 3), w=w, seg=k))
    t = round(t + d, 4)
total = t
F = lambda prefix, n=0: [i for i, s in enumerate(segs) if s['txt'].startswith(prefix)][n]
S = lambda i: segs[i]['at']
E_ = lambda i: q(segs[i]['at'] + segs[i]['d'])
W = lambda i, word, n=0: [x['t'] for x in words if x['seg'] == i and x['w'].lower().strip(',:.?!…') == word.lower()][n]

subs, cur = [], []
for w in words:
    if cur and (cur[-1]['seg'] != w['seg'] or len(cur) >= 3 or sum(len(x['w']) + 1 for x in cur) + len(w['w']) > 17 or cur[-1]['w'][-1] in '.?!:…'):
        subs.append(cur); cur = []
    cur.append(w)
subs.append(cur)
chunks = []
for k, c in enumerate(subs):
    e = c[-1]['e'] + 0.12
    if k + 1 < len(subs): e = min(e, subs[k + 1][0]['t'])
    e = min(e, E_(c[-1]['seg']))
    chunks.append(dict(t=c[0]['t'], e=round(e, 3), words=[dict(w=x['w'].rstrip(',:'), t=x['t'], g=bool(GOLD.match(x['w'].strip(',:.?!…')))) for x in c]))

cc = [i for i, s in enumerate(segs) if s['clip'] == 'cctv'][0]
ex = [i for i, s in enumerate(segs) if s['clip'] == '0240'][0]
dite, capi, ric, gri, ti, vel, cv, tct, km, anno, gua, det, spe, car, por, sed, tes, cvb, dna, din, nor, man, fin1, fin2, fin3 = (F(p) for p in ['E poi dite', 'Sono cose', 'E noi ci', 'Se le volete', 'Alfa Romeo MiTo', 'Veloce,', '170 cavalli,', 'cambio automatico', '43.000', "L'anno", 'Guardiamo', 'Dettagli con', 'specchietti', 'Il carbon', 'Anche qui', 'Sedili', 'Tessuto', 'I suoi 170', 'il mitico', 'una guida', 'normale e', 'Manu,', "Un'altra", 'come dice', 'non la trovi'])
TR = ['whip', 'zoom', 'whipL', 'slide']
P = lambda src, x0, x1, z0=1.0, z1=1.06: dict(kind='p', src=src, x0=x0, x1=x1, z0=z0, z1=z1)
V = lambda src, frm, rate=1: dict(kind='v', src=src, frm=frm, rate=rate)
B = [
    dict(s=W(ric, 'questa') - 0.1, e=E_(ric), **V('0209', 0.6)),
    dict(s=S(vel), e=E_(vel), **V('0211', 0.8)),
    dict(s=S(cv), e=E_(cv), **V('0208', 1.2)),
    dict(s=S(anno), e=E_(anno), **V('0210', 0.8)),
    dict(s=W(gua, 'alcuni') - 0.1, e=E_(gua), **V('0215', 0.5)),
    dict(s=S(spe), e=E_(spe), **V('0214', 0.4)),
    dict(s=W(cvb, 'gestiti') - 0.1, e=E_(cvb), **V('0219', 0.6)),
    dict(s=S(dna) + 0.5, e=E_(din), **V('0245', 0.9)),
    dict(s=S(fin1), e=E_(fin1), **V('0213', 0.5)),
]
cuts = sorted({s['at'] for s in segs} | {total})
for k, b in enumerate(B):
    b.update(tr=TR[k % 4], s=q(b['s']), e=q(b['e']))
    for c in cuts:
        if 0 < c - b['e'] < 0.35: b['e'] = c
        if 0 < b['s'] - c < 0.25: b['s'] = c
rets = [b['e'] for b in B if b['e'] < total - 0.05]

c0 = S(cc)
CARS = [c0 + 0.85, c0 + 3.45, c0 + 6.25, c0 + 8.15]
fx = [
    dict(k='cam', s=c0 + 0.02, e=E_(cc + 2), label='È SUCCESSO DAVVERO', items=[['E UNA…', CARS[0]], ['E DUE…', CARS[1]], ['E TRE…', CARS[2]], ['E QUATTRO.', CARS[3]]]),
    dict(k='title', s=S(ti) + 0.03, e=S(cv), a='ALFA MiTo', b='VELOCE', tags=[]),
    dict(k='num', s=S(cv) + 0.05, e=E_(cv), n=170, unit='CV', label='POTENZA', frm=60),
    dict(k='stack', s=S(tct) + 0.05, e=E_(tct), items=[['CAMBIO AUTOMATICO', S(tct) + 0.05], ['TCT', W(tct, 'TCT') - 0.05]]),
    dict(k='num', s=S(km) + 0.05, e=E_(km), n=43000, unit='KM', label='CHILOMETRI', frm=30000, big=1),
    dict(k='num', s=W(anno, '2018') - 0.1, e=E_(anno), n=2018, unit='', label='ANNO', frm=2000, big=1, raw=1),
    dict(k='stack', s=W(det, 'cromature') - 0.05, e=E_(spe), items=[['CROMATURE', W(det, 'cromature') - 0.05], ['BORDO FARI', W(det, 'bordo') - 0.05], ['SPECCHIETTI', S(spe) + 0.05]]),
    dict(k='stack', s=W(car, 'carbon') - 0.05, e=E_(por), items=[['CARBON LOOK', W(car, 'carbon') - 0.05], ['ANCHE SULLE PORTIERE', W(por, 'portiere') - 0.1]]),
    dict(k='stack', s=W(sed, 'logo') - 0.05, e=E_(tes), items=[['LOGO ALFA ROMEO', W(sed, 'logo') - 0.05], ['TESSUTO + ALCANTARA', S(tes) + 0.1]]),
    dict(k='title', s=W(dna, 'Alfa') - 0.05, e=E_(nor), a='ALFA DNA', b='', tags=[['DYNAMIC', W(din, 'dinamica') - 0.05], ['NORMAL', S(nor) + 0.05], ['ALL WEATHER', W(nor, 'fondi') - 0.05]]),
    dict(k='punch', s=S(ex) + 0.5, e=E_(ex), a='SENTI', b='CHE', c='VOCE'),
]
slams = CARS
for f in fx:
    f['s'], f['e'] = q(f['s']), q(f['e'])
    for it in f.get('items', []): it[1] = round(it[1], 3)

bw = []
for s in segs:
    if s['bw']:
        a, b = s['at'], q(s['at'] + s['d'])
        if bw and abs(bw[-1][1] - a) < 0.05: bw[-1][1] = b
        else: bw.append([a, b])
nat = [[S(ex), E_(ex)]]
jump = dict(t=-10, pre=0.5, post=0.6)
silence = sorted(bw + nat)
bleeps = [s['bleep'] for s in segs if 'bleep' in s]
sfx = [dict(t=max(0, c0 - 0.9), n='riser', db=-10), dict(t=c0, n='hit', db=-6)] + [dict(t=x, n='thud', db=-5) for x in CARS] + [dict(t=E_(cc + 2), n='hit', db=-8)]
sfx += [dict(t=round(b['s'] - 0.1, 3), n='whoosh', db=-14) for b in B]
sfx += [dict(t=f['s'], n='hit', db=-11) for f in fx if f['k'] in ('num', 'punch')]
sfx += [dict(t=it[1], n='tick', db=-13) for f in fx for it in f.get('items', [])]
sfx += [dict(t=a, n='stop', db=-12) for a, b in bw] + [dict(t=b, n='hit', db=-10) for a, b in bw + nat]
sfx += [dict(t=total, n='hit', db=-7)]
inbw = lambda x: any(a - 0.02 <= x < b - 0.05 for a, b in bw + nat)
sfx = [s for s in sfx if s['n'] in ('stop', 'hit', 'thud', 'riser') or not inbw(s['t'])]
tl = dict(fps=FPS, total=total, dur=round(total + END, 4), segs=segs, hook=[], silence=silence, bw=bw, bleeps=bleeps, jump=jump, slams=slams, broll=B, rets=rets, subs=chunks, fx=fx, sfx=sfx,
          end=dict(kind='v', src='0210', frm=0.3, rate=0.5))
json.dump(tl, open(os.path.join(R, 'timeline.json'), 'w'), ensure_ascii=False, indent=1)
print(f'parlato fino a {total:.2f}s, totale {total + END:.2f}s, {len(chunks)} blocchi, {len(B)} inserti, {len(fx)} grafiche')
print('b/n', bw, 'bip', bleeps, 'silenzi', silence)
for b in B: print('  inserto', b['s'], b['e'], b['src'], round(b['e'] - b['s'], 2), b['tr'])
