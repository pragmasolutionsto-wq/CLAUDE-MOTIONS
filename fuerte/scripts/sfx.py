"""Effetti sonori sintetizzati -> fuerte/public/a/sfx_*.wav"""
import numpy as np, wave, os
SR = 48000
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'a')
rng = np.random.default_rng(7)

def save(name, x, peak=0.9):
    x = np.asarray(x, dtype=np.float64)
    x = x / (np.abs(x).max() + 1e-9) * peak
    st = np.stack([x, x], 1)
    w = wave.open(os.path.join(OUT, f'sfx_{name}.wav'), 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype(np.int16).tobytes()); w.close()

def t(d): return np.arange(int(SR * d)) / SR
def env(n, a, r):
    e = np.ones(n); na, nr = int(a * SR), int(r * SR)
    e[:na] = np.linspace(0, 1, na); e[-nr:] = np.linspace(1, 0, nr) ** 2; return e
def bp_noise(d, f0, f1, q=3.0):
    """rumore con filtro passa-banda che scorre da f0 a f1 (state variable filter)"""
    n = int(SR * d); x = rng.standard_normal(n); y = np.zeros(n); lo = bd = 0.0
    fs = np.geomspace(f0, f1, n)
    for i in range(n):
        f = 2 * np.sin(np.pi * fs[i] / SR)
        hi = x[i] - lo - bd / q; bd += f * hi; lo += f * bd; y[i] = bd
    return y

# whoosh
d = 0.45; n = int(SR * d); w = bp_noise(d, 300, 5000) * np.sin(np.pi * np.arange(n) / n) ** 1.5; save('whoosh', w, 0.7)
d = 0.7; n = int(SR * d); w = bp_noise(d, 4000, 250) * np.sin(np.pi * np.arange(n) / n) ** 1.2; save('whoosh2', w, 0.7)
# boom (colpo basso da meme)
x = t(1.3); f = 38 + 110 * np.exp(-x * 22); ph = 2 * np.pi * np.cumsum(f) / SR
b = np.tanh(2.8 * np.sin(ph)) * np.exp(-x * 3.2); b[:400] += rng.standard_normal(400) * np.linspace(.6, 0, 400); save('boom', b, 0.95)
# impatto cinematografico
x = t(2.2); f = 30 + 60 * np.exp(-x * 8); ph = 2 * np.pi * np.cumsum(f) / SR
c = np.tanh(3 * np.sin(ph)) * np.exp(-x * 1.8) + 0.5 * bp_noise(2.2, 2500, 150) * np.exp(-x * 3); save('impact', c, 0.95)
# ding (obiettivo sbloccato)
x = t(1.4); dg = sum(np.sin(2 * np.pi * f0 * x) * np.exp(-x * dk) * a for f0, dk, a in [(1318.5, 3, 1), (2637, 5, .5), (3955, 8, .25)])
x2 = t(1.2); dg2 = sum(np.sin(2 * np.pi * f0 * x2) * np.exp(-x2 * dk) * a for f0, dk, a in [(1760, 3, 1), (3520, 5, .5), (5280, 8, .2)])
o = np.zeros(int(SR * 1.6)); o[:len(dg)] += dg; s = int(.13 * SR); o[s:s + len(dg2)] += dg2; save('ding', o, 0.6)
# pop
x = t(.12); f = 900 * np.exp(-x * 30) + 200; save('pop', np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 40), 0.6)
# record scratch
d = .55; n = int(SR * d); x = t(d); pos = np.cumsum(1.2 * np.sin(2 * np.pi * 3.2 * x) * (1 - x / d) + .1) / SR
sc = np.sin(2 * np.pi * 900 * pos * 6) * .5 + bp_noise(d, 3000, 800, 6) * np.abs(np.sin(2 * np.pi * 3.2 * x)); save('scratch', sc * env(n, .005, .12), 0.8)
# rewind (nastro)
d = 1.6; n = int(SR * d); x = t(d); f = 600 + 1800 * (x / d) + 150 * np.sin(2 * np.pi * 28 * x)
rw = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .3 * (0.6 + .4 * np.sin(2 * np.pi * 14 * x)) + bp_noise(d, 2000, 6000) * .5; save('rewind', rw * env(n, .02, .08), 0.5)
# trombone triste (wah wah wah waaah)
notes = [(311.1, .38), (293.7, .38), (277.2, .38), (261.6, 1.1)]; out = []
for f0, d in notes:
    x = t(d); vib = 1 + .012 * np.sin(2 * np.pi * 5.5 * x) * (x / d); bend = 1 - .03 * (x / d) ** 2 if d > 1 else 1
    ph = 2 * np.pi * np.cumsum(f0 * vib * bend) / SR
    s = sum(np.sin(k * ph) / k for k in range(1, 9)); wah = .55 + .45 * np.sin(np.pi * np.minimum(x / d * 1.2, 1))
    out.append(s * wah * env(len(x), .03, .1 if d < 1 else .5))
save('sad', np.concatenate(out), 0.6)
# shutter
x = t(.09); k = rng.standard_normal(len(x)) * np.exp(-x * 90); sh = np.zeros(int(SR * .22)); sh[:len(k)] += k; s = int(.1 * SR); sh[s:s + len(k)] += k * .8; save('shutter', sh, 0.6)
# sting TG
x = t(1.6); o = np.zeros(len(x))
for i, f0 in enumerate([523.3, 659.3, 784, 1046.5]):
    s = int(i * .11 * SR); xx = x[:len(x) - s]; o[s:] += (np.sign(np.sin(2 * np.pi * f0 * xx)) * .4 + np.sin(2 * np.pi * f0 * xx)) * np.exp(-xx * 3.5)
save('news', o, 0.5)
# riser
d = 1.8; n = int(SR * d); x = t(d); save('riser', bp_noise(d, 200, 7000, 2) * (x / d) ** 2 + .3 * np.sin(2 * np.pi * np.cumsum(120 + 700 * (x / d) ** 2) / SR) * (x / d) ** 2, 0.6)
# tick (contatore)
x = t(.03); save('tick', np.sin(2 * np.pi * 2200 * x) * np.exp(-x * 160), 0.4)
# splash
d = 1.3; n = int(SR * d); x = t(d); save('splash', bp_noise(d, 5000, 500, 1.2) * np.exp(-x * 3) * np.minimum(x * 60, 1), 0.8)
print(sorted(f for f in os.listdir(OUT) if f.startswith('sfx_')))
# --- spin-off "Santa Aurora" ---
# boing (molla)
d = .55; x = t(d); f = 180 + 260 * np.exp(-x * 5) * (1 + .5 * np.sin(2 * np.pi * 13 * x)); save('boing', np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 5), 0.7)
# campana
d = 2.6; x = t(d); save('bell', sum(a * np.sin(2 * np.pi * 440 * r * x) * np.exp(-x * dk) for r, a, dk in [(1, 1, 1.6), (2.0, .6, 2.2), (2.76, .45, 3), (5.4, .25, 5), (8.9, .12, 8)]), 0.6)
# coro "aaah" (miracolo)
d = 1.8; x = t(d); ch = np.zeros(len(x))
for f0 in [261.6, 329.6, 392.0, 523.3]:
    for dt in [-.4, 0, .5]:
        ph = 2 * np.pi * np.cumsum(f0 * (1 + dt / 100) * (1 + .006 * np.sin(2 * np.pi * 5.2 * x + f0))) / SR
        ch += sum(np.sin(k * ph) / k ** 1.6 for k in range(1, 7))
save('choir', ch * env(len(x), .12, .9), 0.6)
print(sorted(f for f in os.listdir(OUT) if f.startswith('sfx_')))
