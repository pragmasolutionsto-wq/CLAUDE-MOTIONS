# Jeep Avenger: reel dal girato reale del venditore (iPhone 4K HLG) -> cut.mp4 1080x1920 SDR + timeline.json per le grafiche
# uso: python3 build.py <cartella MOV> <cartella words.json>
import json, os, re, subprocess, sys
R = os.path.dirname(os.path.abspath(__file__))
SRC, AUD = sys.argv[1], sys.argv[2]
OUT = os.path.join(R, '../public/avenger')
TMP = os.path.join(R, '../work/avenger')
os.makedirs(OUT, exist_ok=True); os.makedirs(TMP, exist_ok=True)
FPS = 30
WORDS = json.load(open(os.path.join(AUD, 'words.json')))
TM = ('zscale=w=1080:h=1920,zscale=t=linear:npl=200,format=gbrpf32le,zscale=p=bt709,'
      'tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,eq=contrast=1.06:saturation=1.08')

# A = parlato (pezzi [in,out] dello stesso clip, jump cut) + inserti B-roll sopra la voce (parola che li fa partire, clip, in)
# B = montaggio senza voce (solo musica). E = coda sotto la chiusura.
PROG = [
    ('A', '0269', [(0.00, 1.05), (1.38, 3.35)], []),
    ('A', '0270', [(0.35, 2.50), (2.95, 7.70)], []),
    ('B', [('0264', 0.3, 0.9), ('0256', 1.0, 0.8), ('0257', 0.4, 0.8), ('0265', 0.5, 0.9)]),
    ('A', '0270', [(8.85, 10.00), (11.65, 12.30)], []),
    ('A', '0271', [(1.60, 3.45)], []),
    ('A', '0272', [(0.00, 1.90), (3.85, 5.30), (5.60, 7.50)], []),
    ('A', '0271', [(4.00, 4.50), (4.95, 7.80)], []),
    ('B', [('0259', 0.6, 1.2)]),
    ('A', '0273', [(1.55, 8.35), (8.60, 12.10)], []),
    ('A', '0273', [(13.45, 17.60)], [('navigatore', '0262', 2.4), ('cambio', '0261', 2.0)]),
    ('A', '0273', [(20.20, 21.35)], []),
    ('A', '0273', [(24.45, 30.00)], [("'Apple", '0260', 0.3), ('Mirror', '0261', 0.3)]),
    ('A', '0273', [(34.10, 36.08)], []),
    ('A', '0274', [(1.65, 5.72), (7.10, 8.45), (9.40, 10.20)], []),
    ('E', '0274', 10.25, 3.6),
]
FIX = {'sito': 'siedo', 'Senape!': 'Senape!', 'senape?': 'senape?'}
GOLD = re.compile(r'^(13\.890|2023|80\.000|chilometri|senape|gialla|giallo|figa|navigatore|manuale|carplay|android|auto|mirror|screen|reale|cliente|freddo|tutto|due|volte)$', re.I)

def q(x): return round(round(x * FPS) / FPS, 4)

vpieces, apieces, subs_words, cuts = [], [], [], []
t = 0.0
blk_t = []
for blk in PROG:
    blk_t.append(t)
    if blk[0] == 'A':
        _, src, segs, ins = blk
        ws = WORDS.get(src, [])
        for k, (a, b) in enumerate(segs):
            a, b = q(a), q(b)
            d = q(b - a)
            # inserti che cadono in questo pezzo
            trig = []
            for word, bsrc, bin_ in ins:
                hit = next((w for w in ws if w[2].strip(',.?!') == word.strip(',.?!') and a <= w[0] < b), None)
                if hit: trig.append((q(hit[0] - a), bsrc, bin_))
            trig.sort()
            pos = 0.0
            zoom = 1.0 if k % 2 == 0 else 1.14
            for j, (off, bsrc, bin_) in enumerate(trig):
                if off > pos: vpieces.append(dict(src=src, i=q(a + pos), d=q(off - pos), t=q(t + pos), z=zoom, k='a'))
                end = trig[j + 1][0] if j + 1 < len(trig) else d
                vpieces.append(dict(src=bsrc, i=bin_, d=q(end - off), t=q(t + off), z=1.0, k='b'))
                pos = end
            if pos < d: vpieces.append(dict(src=src, i=q(a + pos), d=q(d - pos), t=q(t + pos), z=zoom, k='a'))
            apieces.append(dict(src=src, i=a, d=d, t=q(t)))
            cuts.append(q(t))
            # parole: unisce token tipo ".890" e "'auto" alla parola prima
            toks = []
            for w in ws:
                own = next((i for i, (x, y) in enumerate(segs) if x + 0.1 < w[1] <= y + 0.15), None)
                if own is None: own = next((i for i, (x, y) in enumerate(segs) if x - 0.45 <= w[0] < y - 0.05), None)
                if own != k: continue
                tx = w[2].strip()
                if toks and (tx.startswith('.') or tx.startswith("'")) and re.search(r'[\w]$', toks[-1][1]):
                    toks[-1][1] += tx
                else:
                    toks.append([w[0], tx])
            for s0, tx in toks:
                subs_words.append(dict(t=q(t + max(0, s0 - a)), w=FIX.get(tx, tx)))
            t = q(t + d)
    elif blk[0] == 'B':
        cuts.append(q(t))
        for bsrc, bin_, d in blk[1]:
            vpieces.append(dict(src=bsrc, i=bin_, d=d, t=q(t), z=1.0, k='b'))
            t = q(t + d)
    else:
        _, src, a, d = blk
        cuts.append(q(t))
        vpieces.append(dict(src=src, i=a, d=d, t=q(t), z=1.0, k='e'))
        end_start = q(t)
        t = q(t + d)
DUR = t

def run(c): subprocess.run(c, check=True)

# video: un mp4 per pezzo (tonemap HLG->SDR), poi concat
lst = os.path.join(TMP, 'v.txt')
with open(lst, 'w') as f:
    for n, p in enumerate(vpieces):
        o = os.path.join(TMP, f"v_{p['src']}_{p['i']}_{p['d']}.mp4")  # cache per contenuto
        if not os.path.exists(o) or '--force' in sys.argv:
            run(['ffmpeg', '-v', 'error', '-y', '-ss', str(p['i']), '-i', f"{SRC}/{p['src']}.MOV", '-frames:v', str(round(p['d'] * FPS)),
                 '-vf', TM + f',fps={FPS}', '-an', '-c:v', 'libx264', '-crf', '14', '-preset', 'fast', o])
        f.write(f"file '{o}'\n")
run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', os.path.join(OUT, 'cut.mp4')])

# voce: pezzi con micro-fade, piazzati sul tempo d'uscita
ins, fl = [], []
for n, p in enumerate(apieces):
    ins += ['-ss', str(p['i']), '-t', str(p['d']), '-i', f"{SRC}/{p['src']}.MOV"]
    ms = int(round(p['t'] * 1000))
    fl.append(f"[{n}:a]aformat=sample_rates=48000:channel_layouts=mono,afade=t=in:d=0.015,afade=t=out:st={p['d'] - 0.03}:d=0.03,adelay={ms}[a{n}]")
fl.append(''.join(f'[a{n}]' for n in range(len(apieces))) + f'amix=inputs={len(apieces)}:normalize=0,apad,atrim=0:{DUR},'
          'highpass=f=90,acompressor=threshold=-20dB:ratio=3:attack=5:release=120:makeup=4,loudnorm=I=-16:TP=-1.5[out]')
run(['ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', ';'.join(fl), '-map', '[out]', '-ar', '48000', os.path.join(TMP, 'voice.wav')])

# sottotitoli: blocchi da max 3 parole, rottura su punteggiatura o pausa
subs, cur = [], []
for j, w in enumerate(subs_words):
    if cur and (len(cur) >= 3 or w['t'] - cur[-1]['t'] > 0.7 or re.search(r'[\.,\?!]$', cur[-1]['w'])):
        subs.append(cur); cur = []
    cur.append(w)
subs.append(cur)
SUBS = []
for k, c in enumerate(subs):
    e = c[-1]['t'] + 0.55
    if k + 1 < len(subs): e = min(e, subs[k + 1][0]['t'])
    e = min(e, end_start)
    SUBS.append(dict(t=c[0]['t'], e=round(e, 3), words=[dict(w=x['w'].rstrip(',.'), t=x['t'], g=bool(GOLD.match(x['w'].strip(',.?!')))) for x in c]))

def at(word, n=1):
    hits = [w['t'] for w in subs_words if w['w'].strip(',.?!').lower() == word.strip(',.?!').lower()]
    return hits[n - 1]

# kinetic: parole grandi in alto che entrano con la voce
KW = [
    dict(t=at('così'), e=at('Eppure') - 0.05, lines=['NON LA', 'RICOMPRI', 'DUE VOLTE'], gold=[2], k='stack'),
    dict(t=at('13.890'), e=at('un') - 0.02, lines=['13.890€'], k='price'),
    dict(t=at('2023'), e=at('80.000') - 0.02, lines=['2023'], k='big'),
    dict(t=at('80.000'), e=at('non', 2) + 0.1, lines=['80.000', 'KM'], gold=[1], k='count', n=80000),
    dict(t=blk_t[2], e=blk_t[3], lines=['JEEP', 'AVENGER'], gold=[1], k='stack'),
    dict(t=at('giallo'), e=at('senape', 2) - 0.02, lines=['GIALLO', 'O SENAPE?'], gold=[1], k='stack'),
    dict(t=at('senape', 2), e=blk_t[5] + 0.3, lines=['SENAPE.'], gold=[0], k='big'),
    dict(t=at('cliente'), e=at('No') - 0.02, lines=['UN CLIENTE?'], gold=[0], k='big'),
    dict(t=at('guarda'), e=blk_t[8] - 0.02, lines=['GUARDA', 'DENTRO'], gold=[1], k='stack'),
    dict(t=at('navigatore'), e=at('cambio') - 0.02, lines=['NAVIGATORE'], k='big'),
    dict(t=at('cambio'), e=at('fa', 2) + 0.2, lines=['CAMBIO', 'MANUALE'], gold=[1], k='stack'),
    dict(t=at('freddo'), e=at('però', 2) - 0.05, lines=['BRRR…'], gold=[0], k='big'),
    dict(t=at("l'Apple"), e=at('Android') - 0.02, lines=['APPLE', 'CARPLAY'], gold=[1], k='stack'),
    dict(t=at('Android'), e=at('Mirror') - 0.02, lines=['ANDROID', 'AUTO'], gold=[1], k='stack'),
    dict(t=at('Mirror'), e=at('13.890', 2) - 0.05, lines=['MIRROR', 'SCREEN'], gold=[1], k='stack'),
    dict(t=at('13.890', 2), e=at('13.890', 3) - 0.05, lines=['13.890€'], k='price'),
    dict(t=at('13.890', 3), e=at('fai') - 0.02, lines=['13.890€', 'PREZZO REALE'], gold=[1], k='price'),
]
for x in KW: x['t'] = round(x['t'], 3); x['e'] = round(x['e'], 3)
tl = dict(fps=FPS, dur=DUR, end=end_start, pieces=vpieces, cuts=cuts, subs=SUBS, kw=KW)
json.dump(tl, open(os.path.join(R, 'timeline.json'), 'w'), ensure_ascii=False, indent=1)
print('durata', DUR, 'pezzi', len(vpieces))
print(' | '.join(' '.join(w['w'] for w in s['words']) for s in SUBS))
