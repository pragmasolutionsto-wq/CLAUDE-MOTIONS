# Mini JCW Challenge Edition — stessa grammatica dei reel: parlato tagliato, dettagli sopra la voce, numeri e tag a tempo,
# gag in bianco e nero con la musica ferma, bip, scarico in primo piano e la transizione del "tuffo" in auto con atterraggio dall'alto
import json, os, re, sys
R = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, R)
from segs import SEGS
FPS = 30; END = 3.4
SW = json.load(open(os.path.join(R, '../work/n4/segwords.json')))
GOLD = re.compile(r'^(così|due|volte|Mini|Works|Challenge|Edition|Cooper|chicca|retro|Spettacolo|scarichi|Brum|interni|dentro|bellezza|potenza|regole|Fantastico|Palette|automatico|sedili|giaguaro|Alcantara|animalisti|Ecopelle|ecopelle|231|cavalli|go-kart|pazzesca|correre|Manu|comprala|\*\*\*)$', re.I)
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

ce, fa, re_, opt, pal, sed, ch, cv, gk, tn = F('Cerchi'), F('Faretti'), F('Che bel retro'), F('Vabbè'), F('Palette'), F('I sedili'), F('il richiamo'), F('231'), F('che tutte'), F('Quindi hanno')
TR = ['whip', 'zoom', 'whipL', 'slide']
B = [
    dict(s=W(ce, 'logati') - 0.1, e=E_(ce), src='0004', frm=0.5),
    dict(s=W(fa, 'anteriori') - 0.1, e=E_(fa), src='0005', frm=0.4),
    dict(s=W(re_, 'retro') - 0.1, e=E_(re_), src='0007', frm=0.3),
    dict(s=W(opt, 'retrocamera') - 0.15, e=W(opt + 1, 'tutto') - 0.05, src='0009', frm=0.3),
    dict(s=W(pal, 'volante') - 0.3, e=E_(pal + 1), src='0010', frm=0.6),
    dict(s=S(ch), e=E_(ch), src='0012', frm=0.0, rate=0.62),
    dict(s=W(cv, 'cavalli') - 0.1, e=E_(cv), src='0006', frm=0.4),
    dict(s=W(gk, 'go-kart') - 0.1, e=W(gk, 'hanno') - 0.05, src='0008', frm=0.3),
    dict(s=W(tn, 'tenuta') - 0.1, e=W(tn, 'Questo') - 0.05, src='0011', frm=0.2),
]
cuts = sorted({s['at'] for s in segs} | {total})
for k, b in enumerate(B):
    b.update(kind='v', tr=TR[k % 4], s=q(b['s']), e=q(b['e'])); b.setdefault('rate', 1)
    for c in cuts:
        if 0 < c - b['e'] < 0.35: b['e'] = c
        if 0 < b['s'] - c < 0.25: b['s'] = c
rets = [b['e'] for b in B if b['e'] < total - 0.05]

fx = [
    dict(k='title', s=S(1) + 0.03, e=E_(2), a='MINI JCW', b='CHALLENGE EDITION', tags=[['231 CV', S(2) + 0.05]]),
    dict(k='tags', s=W(ce, 'logati') - 0.05, e=E_(ce), items=[['CERCHI JOHN COOPER', W(ce, 'logati') - 0.05]]),
    dict(k='tags', s=W(fa, 'abbaglianti') - 0.05, e=E_(fa + 1), items=[['FARETTI ABBAGLIANTI', W(fa, 'abbaglianti') - 0.05], ['UNA CHICCA', W(fa + 1, 'chicca') - 0.05]]),
    dict(k='tags', s=S(12) + 0.15, e=E_(12), items=[['ASCOLTA.', S(12) + 0.15]]),
    dict(k='stack', s=W(opt, 'retrocamera') - 0.05, e=E_(opt + 1), items=[['RETROCAMERA', W(opt, 'retrocamera') - 0.05], ['NAVIGATORE', W(opt + 1, 'navigatore') - 0.05]]),
    dict(k='stack', s=W(pal, 'Palette') - 0.05, e=E_(pal + 1), items=[['PALETTE AL VOLANTE', W(pal, 'Palette') - 0.05], ['CAMBIO AUTOMATICO', W(pal + 1, 'cambio') - 0.05]]),
    dict(k='tags', s=W(ch, 'Challenge') - 0.05, e=E_(ch), items=[['CHALLENGE EDITION', W(ch, 'Challenge') - 0.05]]),
    dict(k='num', s=W(cv, '231') - 0.02, e=E_(cv), n=231, unit='CV', label='PURA POTENZA', frm=120),
    dict(k='tags', s=W(gk, 'go-kart') - 0.05, e=E_(gk), items=[['COME UN GO-KART', W(gk, 'go-kart') - 0.05]]),
    dict(k='tags', s=W(tn, 'tenuta') - 0.05, e=E_(tn), items=[['TENUTA DI STRADA PAZZESCA', W(tn, 'tenuta') - 0.05]]),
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
nat = [[s['at'], q(s['at'] + s['d'])] for s in segs if s['clip'] == '0019']
jump = dict(t=land, pre=0.42, post=0.6)
# musica in silenzio: gag in b/n, scarico, e il mezzo secondo del volo prima dell'atterraggio
silence = sorted(bw + nat + [[q(land - 0.5), land]])
bleeps = [s['bleep'] for s in segs if 'bleep' in s]
sfx = [dict(t=S(1), n='hit', db=-9), dict(t=S(2), n='hit', db=-10)]
sfx += [dict(t=round(b['s'] - 0.1, 3), n='whoosh', db=-14) for b in B]
sfx += [dict(t=f['s'], n='hit', db=-11) for f in fx if f['k'] == 'num']
sfx += [dict(t=it[1], n='tick', db=-13) for f in fx for it in f.get('items', [])]
sfx += [dict(t=a, n='stop', db=-12) for a, b in bw] + [dict(t=b, n='hit', db=-10) for a, b in bw + nat]
sfx += [dict(t=round(land - 0.5, 3), n='riser', db=-9), dict(t=round(land - 0.02, 3), n='thud', db=-3), dict(t=total, n='hit', db=-7)]
inbw = lambda x: any(a - 0.02 <= x < b - 0.05 for a, b in bw + nat)
sfx = [s for s in sfx if s['n'] in ('stop', 'hit', 'thud', 'riser') or not inbw(s['t'])]
tl = dict(fps=FPS, total=total, dur=round(total + END, 4), segs=segs, hook=[], silence=silence, bw=bw, bleeps=bleeps, jump=jump, broll=B, rets=rets, subs=chunks, fx=fx, sfx=sfx,
          end=dict(kind='v', src='0024', frm=9.6, rate=1))
json.dump(tl, open(os.path.join(R, 'timeline.json'), 'w'), ensure_ascii=False, indent=1)
print(f'parlato fino a {total:.2f}s, totale {total + END:.2f}s, {len(chunks)} blocchi, {len(B)} inserti, {len(fx)} grafiche; atterraggio a {land}')
print('b/n', bw, 'bip', bleeps, 'silenzi', silence)
for b in B: print('  inserto', b['s'], b['e'], b['src'], round(b['e'] - b['s'], 2), b['tr'])
