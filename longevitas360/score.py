"""Sound design LongeVitas 360 (8 s), sincronizzato su timing.json.
Pad caldo in Re maggiore, scintillii sulle apparizioni, whoosh che seguono l'orbita (panning reale),
rintocco cristallino + sub morbido alla nascita del 360, accordo aperto finale.
uso: python3 longevitas360/score.py out/l360_score.wav"""
import sys, json, os, wave
import numpy as np
from scipy.signal import butter, lfilter, fftconvolve

T = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'timing.json')))
SR = 48000
DUR = float(T['duration'])
N = int(SR * DUR)
rng = np.random.default_rng(7)
dry = np.zeros((2, N))   # va nel riverbero
send = np.zeros((2, N))  # solo riverbero (code lunghe)


def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def lp(x, f, o=2): b, a = butter(o, min(f, SR / 2 - 100) / (SR / 2)); return lfilter(b, a, x)
def hp(x, f, o=2): b, a = butter(o, f / (SR / 2), 'high'); return lfilter(b, a, x)
def bp(x, lo, hi): b, a = butter(2, [lo / (SR / 2), min(hi, SR / 2 - 100) / (SR / 2)], 'band'); return lfilter(b, a, x)
def tt(n): return np.arange(n) / SR


def put(sig, at, g=1.0, pan=0.5, rev=0.35, buf=None):
    s = int(at * SR)
    if s >= N: return
    if s < 0: sig = sig[-s:]; s = 0
    e = min(N, s + len(sig)); x = sig[:e - s] * g
    if np.ndim(pan) == 0:
        l, r = np.cos(pan * np.pi / 2), np.sin(pan * np.pi / 2)
    else:
        p = np.asarray(pan)[:e - s]; l, r = np.cos(p * np.pi / 2), np.sin(p * np.pi / 2)
    dry[0, s:e] += x * l * (1 - rev * 0.3); dry[1, s:e] += x * r * (1 - rev * 0.3)
    send[0, s:e] += x * l * rev; send[1, s:e] += x * r * rev


def bell(m, d=2.5, bright=1.0):
    n = int(d * SR); t = tt(n); f = hz(m)
    x = (np.sin(2 * np.pi * f * t) * np.exp(-t / (d * 0.45))
         + 0.45 * bright * np.sin(2 * np.pi * f * 2.0 * t) * np.exp(-t / (d * 0.22))
         + 0.3 * bright * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t / (d * 0.12))
         + 0.18 * bright * np.sin(2 * np.pi * f * 4.17 * t) * np.exp(-t / (d * 0.06)))
    return x * np.minimum(1, t / 0.002)


def pluck(m, d=1.6):
    n = int(d * SR); t = tt(n); f = hz(m)
    x = sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (1.2 + k * 1.6)) / k for k in range(1, 6))
    return lp(x, 6000) * np.minimum(1, t / 0.003)


def pad(notes, d, cutoff=1800, att=1.2, rel=1.0):
    n = int(d * SR); t = tt(n); x = np.zeros(n)
    for m in notes:
        for det in (-7, 0, 7):  # cent
            f = hz(m) * 2 ** (det / 1200)
            ph = rng.uniform(0, 2 * np.pi)
            x += np.sin(2 * np.pi * f * t + ph) + 0.35 * np.sin(4 * np.pi * f * t + ph) + 0.12 * np.sin(6 * np.pi * f * t + ph)
    env = np.minimum(1, t / att) * np.minimum(1, (d - t) / rel)
    return lp(x, cutoff) * np.clip(env, 0, 1) / (len(notes) * 3)


def noise(n): return rng.standard_normal(n)


def swell(d, lo=400, hi=9000, curve=2.0):
    """aria che cresce (reverse cymbal / riser)"""
    n = int(d * SR); x = noise(n); out = np.zeros(n); blk = 512
    for i in range(0, n, blk):
        p = (i / n) ** curve; f = lo + (hi - lo) * p
        out[i:i + blk] = x[i:i + blk]
    out = hp(out, 300)
    t = tt(n)
    sh = (t / d) ** 2.6
    return lp(out, hi) * sh


def glitter(d=0.9, g=1.0):
    n = int(d * SR); t = tt(n); x = hp(noise(n), 7000) * np.exp(-t / (d * 0.35)) * np.minimum(1, t / 0.08) * 0.25
    for k in range(7):
        at = rng.uniform(0, d * 0.6); m = rng.choice([86, 88, 90, 93, 95, 98])
        b = bell(m, 0.6, 0.6) * 0.12; s = int(at * SR); e = min(n, s + len(b)); x[s:e] += b[:e - s]
    return x * g


# ---------------- tempi ----------------
lvIn, hbIn = T['lvIn'], T['hbIn']
o0, o1 = T['orbit'], T['collapse']
draw, flash = T['draw'], T['flash']

# --- pad di base (Dmaj9), filtro che si apre verso l'orbita, cala prima dell'impatto ---
p1 = pad([50, 57, 62, 66, 69, 76], flash + 0.2, cutoff=1500, att=1.6, rel=0.6)
n1 = len(p1); t1 = tt(n1)
duck = 1 - 0.85 * np.clip((t1 - (o1 - 0.15)) / 0.35, 0, 1)
build = 0.75 + 0.6 * np.clip((t1 - o0) / (o1 - o0), 0, 1) ** 1.5
put(p1 * duck * build, 0.0, 0.55, 0.5, 0.5)
# basso caldo
bn = int((flash + 0.2) * SR); bt = tt(bn)
bass = lp(np.sin(2 * np.pi * hz(38) * bt) + 0.25 * np.sin(2 * np.pi * hz(50) * bt), 300) * np.minimum(1, bt / 1.5) * (1 - 0.9 * np.clip((bt - (o1 - 0.1)) / 0.3, 0, 1))
put(bass, 0.0, 0.16, 0.5, 0.1)

# --- apparizioni dei loghi: arpeggio arpa + aria + scintillio ---
for at, notes, pan in ((lvIn, [74, 81, 86], 0.3), (hbIn, [78, 83, 90], 0.7)):
    put(swell(0.55, 600, 8000), at - 0.35, 0.12, pan, 0.6)
    for i, m in enumerate(notes):
        put(pluck(m), at + 0.12 + i * 0.075, 0.16 - i * 0.03, pan + (i - 1) * 0.08, 0.55)
put(glitter(1.0), T['lvSheen'], 0.5, 0.3, 0.6)
put(glitter(1.0), T['hbSheen'], 0.5, 0.7, 0.6)
# filo d'oro che si incontra
put(bell(98, 1.8, 0.5), T['link'] + 0.48, 0.07, 0.5, 0.7)
put(bell(93, 1.8, 0.5), T['link'] + 0.5, 0.05, 0.5, 0.7)

# --- orbita: whoosh che seguono ciascun logo (stessa legge del video) ---
on = int((o1 - o0 + 0.25) * SR)
t = tt(on)
u = np.clip(t / (o1 - o0), 0, 1)
a = u ** 2.15
for start in (np.pi, 0.0):
    th = start + 2.25 * 2 * np.pi * a
    speed = np.gradient(th) * SR
    sp = speed / speed.max()
    depth = np.sin(th)
    pan = 0.5 + 0.42 * np.cos(th)
    x = noise(on); out = np.zeros(on); blk = 256
    zi = None
    for i in range(0, on, blk):
        f = 500 + 5200 * sp[i] * (0.6 + 0.4 * (depth[i] + 1) / 2)
        b, aa = butter(2, [max(80, f * 0.35) / (SR / 2), min(f * 1.6, SR / 2 - 200) / (SR / 2)], 'band')
        out[i:i + blk] = lfilter(b, aa, x[i:i + blk])
    amp = (sp ** 1.4) * (0.55 + 0.45 * (depth + 1) / 2) * (1 - np.clip((t - (o1 - o0) + 0.05) / 0.2, 0, 1))
    put(out * amp, o0, 0.55, pan, 0.4)
# riser tonale + aria che cresce fino al collasso
rn = int((o1 - o0 + 0.05) * SR); rt = tt(rn); ru = rt / rt[-1]
glide = hz(62) * 2 ** (ru ** 2 * 2.0)
ph = 2 * np.pi * np.cumsum(glide) / SR
riser = (np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.15 * np.sin(3.01 * ph)) * ru ** 2.4
put(lp(riser, 5000), o0, 0.07, 0.5, 0.6)
put(swell(o1 - o0 + 0.05, 500, 12000, 1.5), o0, 0.22, 0.5, 0.5)

# --- disegno dell'anello: tono di vetro che gira nello spazio stereo ---
dn = int((flash - draw) * SR); dt = tt(dn); du = dt / dt[-1]
ang = -np.pi / 2 + du * 2 * np.pi
pan_r = 0.5 + 0.4 * np.cos(ang)
gl = hz(81) * 2 ** (du * 5 / 12)
gph = 2 * np.pi * np.cumsum(gl) / SR
glass = (np.sin(gph) + 0.4 * np.sin(2 * gph) * np.exp(-0 * dt) + 0.25 * np.sin(3.98 * gph)) * np.minimum(1, dt / 0.05) * (0.5 + 0.5 * du)
put(glass, draw, 0.05, pan_r, 0.6)
air = hp(noise(dn), 2500) * (0.3 + du) * 0.5
put(lp(air, 9000), draw, 0.12, pan_r, 0.5)

# --- nascita del 360: sub morbido + rintocco cristallino + accordo aperto ---
sn = int(2.2 * SR); st_ = tt(sn)
sf = 62 * np.exp(-st_ * 2.2) + 34
sub = np.sin(2 * np.pi * np.cumsum(sf) / SR) * np.exp(-st_ / 0.7) * np.minimum(1, st_ / 0.004)
put(sub, flash, 0.42, 0.5, 0.05)
put(lp(noise(int(0.5 * SR)), 2500) * np.exp(-tt(int(0.5 * SR)) / 0.08), flash, 0.12, 0.5, 0.7)
for m, g, pn in ((74, 0.22, 0.45), (81, 0.18, 0.55), (86, 0.16, 0.4), (90, 0.12, 0.6), (93, 0.09, 0.5), (98, 0.06, 0.5)):
    put(bell(m, 3.2), flash, g, pn, 0.65)
put(glitter(1.4), flash + 0.02, 0.6, 0.5, 0.7)
end_d = DUR - flash
p2 = pad([50, 57, 62, 66, 69, 73, 76, 81], end_d, cutoff=2600, att=0.25, rel=0.9)
put(p2, flash, 0.62, 0.5, 0.55)
bn2 = int(end_d * SR); bt2 = tt(bn2)
put(lp(np.sin(2 * np.pi * hz(38) * bt2) + 0.15 * np.sin(2 * np.pi * hz(50) * bt2), 260) * np.minimum(1, bt2 / 0.05) * np.minimum(1, (end_d - bt2) / 0.9), flash, 0.17, 0.5, 0.05)

# --- scritta, 360, claim ---
wn = int(0.9 * SR); wt = tt(wn)
put(lp(hp(noise(wn), 1500), 7000) * np.sin(np.pi * wt / wt[-1]) ** 2, T['word'] - 0.1, 0.06, np.linspace(0.25, 0.75, wn), 0.5)
put(bell(93, 2.2, 0.6), T['num'] + 0.15, 0.07, 0.62, 0.7)
put(glitter(1.2), T['sheen'], 0.45, 0.6, 0.7)
for i, m in enumerate((74, 78, 81)):
    put(pluck(m, 2.4), T['claim'] + 0.05 + i * 0.12, 0.13, 0.4 + i * 0.1, 0.6)

# ---------------- riverbero ----------------
def ir(d=3.4, seed=0):
    r = np.random.default_rng(seed); n = int(d * SR); t = tt(n)
    x = r.standard_normal(n) * np.exp(-t / 0.9)
    x = lp(x, 7000) * 0.7 + lp(x, 2500) * 0.3
    x[:int(0.012 * SR)] = 0
    return x / np.sqrt(np.sum(x ** 2))
wet = np.stack([fftconvolve(send[0] + 0.25 * dry[0], ir(seed=1))[:N], fftconvolve(send[1] + 0.25 * dry[1], ir(seed=2))[:N]])
mixd = dry + wet * 1.5

# chiusura morbida
ft = tt(N)
mixd *= np.clip((DUR - ft) / 0.7, 0, 1) ** 1.5
mixd = hp(mixd, 22)
mixd = np.tanh(mixd / np.max(np.abs(mixd)) * 1.15) / np.tanh(1.15) * 0.89

out = sys.argv[1] if len(sys.argv) > 1 else 'score.wav'
os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
data = (np.clip(mixd.T, -1, 1) * 32767).astype('<i2')
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(data.tobytes())
print(out, f'{DUR}s')
