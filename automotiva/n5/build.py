# Peugeot 208 GT 2022 — stessa grammatica dei reel: parlato tagliato, dettagli e foto sopra la voce, numeri e tag a tempo,
# gag in bianco e nero con la musica ferma, bip sulle parolacce
import json, os, re, sys
R = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, R)
from segs import SEGS
FPS = 30; END = 3.4
SW = json.load(open(os.path.join(R, '../work/n5/segwords.json')))
GOLD = re.compile(r'^(così|due|volte|Peugeot|208|chicca|GT|Line|perla|17|pollici|LED|technology|posteriori|interni|100|chili|confortevole|volante|visibilità|Virtual|3D|roba|Keyless|navigatore|soft|touch|imparare|luci|signorina|panoramico|spettacolo|automatico|sette|rapporti|richiesta|retrocamera|360|motorizzazione|1\.200|131|cavalli|42\.000|Bellissimo|figata|prenderla|\*\*\*)$', re.I)
q = lambda x: round(round(x * FPS) / FPS, 4)
t, segs, words = 0.0, [], []
for k, ((c, a, b, txt, o), ws) in enumerate(zip(SEGS, SW)):
    d = q(b - a)
    same = bool(segs) and segs[-1]['clip'] == c
    z = (1.14 if segs[-1]['z'] == 1.0 else 1.0) if same else 1.0
    if o.get('land') or o.get('jump'): z = 1.0
    sg = dict(clip=c, i=a, o=b, at=round(t, 4), d=d, z=z, rate=1.0, mute=bool(o.get('mute')), nat=bool(o.get('nat') or o.get('land')), bw=bool(o.get('bw')), txt=txt)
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

gt, ce, fl, fp, ad, sp, vo, lg, vi, nv, tt, ca, tc, mo, fin = (F(p) for p in ['Peugeot 208 GT', 'bianco perla', 'Fari full LED technology', 'Full LED posteriori', 'Adesso passiamo', 'lo spazio', 'Abbiamo il volante', 'sempre logato', 'il Virtual', 'navigatore…', 'Soprattutto', 'Cosa possiamo', 'La telecamera:', '1.200', 'Vieni a'])
TR = ['whip', 'zoom', 'whipL', 'slide']
P = lambda src, x0, x1, z0=1.0, z1=1.06: dict(kind='p', src=src, x0=x0, x1=x1, z0=z0, z1=z1)
V = lambda src, frm, rate=1: dict(kind='v', src=src, frm=frm, rate=rate)
B = [
    dict(s=W(gt, 'GT') - 0.1, e=E_(gt), **V('9974', 0.2)),
    dict(s=W(ce, 'cerchi') - 0.1, e=E_(ce), **V('9971', 0.4)),
    dict(s=W(fl, 'full') - 0.1, e=E_(fl), **V('9972', 0.5)),
    dict(s=W(fp, 'posteriori') - 0.35, e=E_(fp), **V('9975', 0.6)),
    dict(s=S(ad), e=E_(ad), **P('p_08', 0.3, 0.5, 1.0, 1.08)),
    dict(s=W(sp, 'confortevole') - 0.1, e=E_(sp), **V('9992', 1.2)),
    dict(s=W(vo, 'ridimensionato') - 0.1, e=W(vo, 'per') - 0.05, **V('9993', 0.5)),
    dict(s=S(vi), e=E_(vi), **V('9973', 1.2)),
    dict(s=S(nv), e=E_(nv), **P('p_11', 0.36, 0.52)),
    dict(s=W(tt, 'tetto') - 0.15, e=E_(tt + 1), **P('p_07', 0.36, 0.6, 1.0, 1.0)),
    dict(s=W(ca, 'cambio') - 0.1, e=E_(ca + 1), **P('p_13', 0.42, 0.56, 1.02, 1.1)),
    dict(s=W(mo, 'cilindrata') - 0.1, e=W(mo, '131') - 0.05, **V('9979', 0.6)),
    dict(s=W(mo, '42.000') - 0.1, e=E_(mo), **P('p_14', 0.42, 0.58, 1.05, 1.12)),
]
cuts = sorted({s['at'] for s in segs} | {total})
for k, b in enumerate(B):
    b.update(tr=TR[k % 4], s=q(b['s']), e=q(b['e']))
    for c in cuts:
        if 0 < c - b['e'] < 0.35: b['e'] = c
        if 0 < b['s'] - c < 0.25: b['s'] = c
rets = [b['e'] for b in B if b['e'] < total - 0.05]

fx = [
    dict(k='title', s=S(2) + 0.03, e=E_(3), a='PEUGEOT 208', b='GT', tags=[['2022', S(2) + 0.5], ['131 CV', S(3) + 0.05]]),
    dict(k='tags', s=W(ce, 'bianco') - 0.05, e=W(ce, 'cerchi') - 0.1, items=[['BIANCO PERLA', W(ce, 'bianco') - 0.05]]),
    dict(k='num', s=W(ce, '17') - 0.02, e=E_(ce), n=17, unit='″', label='CERCHI IN LEGA', frm=12),
    dict(k='tags', s=W(fl, 'full') - 0.05, e=E_(fp), items=[['FARI FULL LED', W(fl, 'full') - 0.05], ['FULL LED POSTERIORI', W(fp, 'Full') - 0.05]]),
    dict(k='stack', s=W(vo, 'volante') - 0.05, e=E_(vi + 1), items=[['VOLANTE COMPATTO', W(vo, 'volante') - 0.05], ['GT LINE', W(lg, 'GT') - 0.05], ['VIRTUAL 3D', W(vi, 'Virtual') - 0.05]]),
    dict(k='stack', s=S(nv - 1) + 0.05, e=E_(nv), items=[['KEYLESS', S(nv - 1) + 0.05], ['NAVIGATORE', W(nv, 'navigatore…') - 0.05 if False else S(nv) + 0.05]]),
    dict(k='tags', s=W(tt, 'tetto') - 0.05, e=E_(tt + 1), items=[['TETTO PANORAMICO', W(tt, 'tetto') - 0.05]]),
    dict(k='stack', s=W(ca, 'cambio') - 0.05, e=E_(ca + 2), items=[['CAMBIO AUTOMATICO', W(ca, 'cambio') - 0.05], ['7 RAPPORTI', W(ca + 1, 'sette') - 0.05]]),
    dict(k='stack', s=W(tc, 'retrocamera') - 0.05, e=E_(tc), items=[['RETROCAMERA', W(tc, 'retrocamera') - 0.05]]),
    dict(k='num', s=W(tc + 1, '360') - 0.05, e=E_(tc + 1), n=360, unit='°', label='TELECAMERA', frm=180),
    dict(k='num', s=W(mo, '131') - 0.02, e=W(mo, '42.000') - 0.1, n=131, unit='CV', label='1.2 PURETECH', frm=60),
    dict(k='num', s=W(mo, '42.000') - 0.02, e=E_(mo), n=42892, unit='KM', label='CHILOMETRI', frm=30000, big=1),
    dict(k='punch', s=segs[-2]['bleep'][1] + 0.1, e=E_(len(segs) - 2), a='IN REALTÀ', b='SI CHIUDE', c='DA SOLA'),
]
for f in fx:
    f['s'], f['e'] = q(f['s']), q(f['e'])
    for it in f.get('items', []): it[1] = round(it[1], 3)

bw = []
for s in segs:
    if s['bw']:
        a, b = s['at'], q(s['at'] + s['d'])
        if bw and abs(bw[-1][1] - a) < 0.05: bw[-1][1] = b
        else: bw.append([a, b])
nat = []
jump = dict(t=-10, pre=0.5, post=0.6)
silence = sorted(bw)
bleeps = [s['bleep'] for s in segs if 'bleep' in s]
sfx = [dict(t=S(1), n='hit', db=-9), dict(t=S(2), n='hit', db=-10)]
sfx += [dict(t=round(b['s'] - 0.1, 3), n='whoosh', db=-14) for b in B]
sfx += [dict(t=f['s'], n='hit', db=-11) for f in fx if f['k'] in ('num', 'punch')]
sfx += [dict(t=it[1], n='tick', db=-13) for f in fx for it in f.get('items', [])]
sfx += [dict(t=a, n='stop', db=-12) for a, b in bw] + [dict(t=b, n='hit', db=-10) for a, b in bw + nat]
sfx += [dict(t=total, n='hit', db=-7)]
inbw = lambda x: any(a - 0.02 <= x < b - 0.05 for a, b in bw + nat)
sfx = [s for s in sfx if s['n'] in ('stop', 'hit', 'thud', 'riser') or not inbw(s['t'])]
tl = dict(fps=FPS, total=total, dur=round(total + END, 4), segs=segs, hook=[], silence=silence, bw=bw, bleeps=bleeps, jump=jump, broll=B, rets=rets, subs=chunks, fx=fx, sfx=sfx,
          end=dict(kind='p', src='p_01', x0=0.36, x1=0.42, z0=1.04, z1=1.12))
json.dump(tl, open(os.path.join(R, 'timeline.json'), 'w'), ensure_ascii=False, indent=1)
print(f'parlato fino a {total:.2f}s, totale {total + END:.2f}s, {len(chunks)} blocchi, {len(B)} inserti, {len(fx)} grafiche')
print('b/n', bw, 'bip', bleeps, 'silenzi', silence)
for b in B: print('  inserto', b['s'], b['e'], b['src'], round(b['e'] - b['s'], 2), b['tr'])
