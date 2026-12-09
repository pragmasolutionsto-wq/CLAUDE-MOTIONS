"""Colonna sonora Luxor: 80 s, 120 BPM, sezioni allineate alle scene di timeline.json.
calma (edificio, impianto) -> tensione (innesco) -> impatto (bulbo) -> spinta (percorso acqua) -> respiro (60 minuti) -> esito.
uso: python3 luxor/score.py out/luxor_score.wav"""
import sys, json, os, wave
import numpy as np
from scipy.signal import lfilter, butter

tl = json.load(open(os.path.join(os.path.dirname(__file__), 'timeline.json')))
SR = 44100; DUR = float(tl['duration']); N = int(SR * DUR); B = 60 / tl['bpm']
T1, T2, T3, T4, T5, T6, T7, T8, TEND = tl['scenes']
rng = np.random.default_rng(5)
L = np.zeros(N); R = np.zeros(N)
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def put(sig, at, g=1.0, pan=0.5):
    s = int(at * SR)
    if s >= N or s < 0: return
    e = min(N, s + len(sig)); sg = sig[:e - s] * g
    L[s:e] += sg * (1 - pan) * 1.4; R[s:e] += sg * pan * 1.4
def env(n, a, d):
    t = np.arange(n) / SR; return np.minimum(1, t / a) * np.exp(-t / d)
def lp(x, f): b, a = butter(2, min(f, SR / 2 - 100) / (SR / 2)); return lfilter(b, a, x)
def hp(x, f): b, a = butter(2, f / (SR / 2), 'high'); return lfilter(b, a, x)
def noise(n): return rng.standard_normal(n)
def kick(g=1.0):
    n = int(0.4 * SR); t = np.arange(n) / SR; f = 44 + 120 * np.exp(-t * 26)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.16) + 0.2 * noise(n) * np.exp(-t / 0.006)) * g
def hat(g=1.0, d=0.04):
    n = int(0.15 * SR); return hp(noise(n), 7000) * env(n, 0.0005, d) * g
def tick(g=1.0):
    n = int(0.05 * SR); return hp(noise(n), 3000) * env(n, 0.0004, 0.01) * g
def pluck(m, g=1.0, d=0.3):
    n = int(d * 5 * SR); t = np.arange(n) / SR; f = hz(m)
    x = np.sin(2 * np.pi * f * t) + 0.45 * np.sin(4 * np.pi * f * t) * np.exp(-t / 0.2) + 0.2 * np.sin(6 * np.pi * f * t) * np.exp(-t / 0.08)
    return lp(x, 5200) * env(n, 0.003, d) * g
def bell(m, g=1.0, d=0.9):
    n = int(2.6 * SR); t = np.arange(n) / SR; f = hz(m)
    x = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t / 0.5) + 0.3 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t / 0.2)
    return x * env(n, 0.002, d) * g
def bass(m, d=0.35, g=1.0):
    n = int(d * 3 * SR); t = np.arange(n) / SR; f = hz(m)
    return lp(np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t) + 0.15 * np.sign(np.sin(2 * np.pi * f * t)), 800) * env(n, 0.005, d) * g
def pad(ms, d, g=1.0, cut=2200):
    n = int(d * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for m in ms:
        for det in (-0.09, 0, 0.09):
            f = hz(m) * (1 + det * 0.01); x += np.sin(2 * np.pi * f * t) + 0.5 * np.sin(4 * np.pi * f * t)
    a = np.minimum(1, t / 0.5) * np.minimum(1, (d - t) / 0.8)
    return lp(x, cut) * a * g * 0.07
def whoosh(d=0.6, g=1.0, up=True):
    n = int(d * SR); t = np.arange(n) / SR; x = noise(n); out = np.zeros(n); blk = 1024
    for i in range(0, n, blk):
        p = i / n; out[i:i + blk] = lp(x[i:i + blk], 300 + 6000 * (p if up else 1 - p) ** 1.6)
    sh = (t / d) ** 2 if up else (1 - t / d) ** 2
    return hp(out, 200) * sh * g * np.minimum(1, (d - t) / 0.03)
def boom(g=1.0):
    n = int(1.6 * SR); t = np.arange(n) / SR; f = 38 + 80 * np.exp(-t * 7)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.55) + hp(noise(n), 800) * np.exp(-t / 0.3) * 0.35) * g
def drone(m, d, g=1.0):
    n = int(d * SR); t = np.arange(n) / SR; f = hz(m)
    x = np.sin(2 * np.pi * f * t) + 0.6 * np.sin(2 * np.pi * f * 1.5 * t + np.sin(t * 2)) + 0.4 * np.sign(np.sin(2 * np.pi * f * 0.5 * t))
    return lp(x, 380) * (t / d) ** 1.5 * np.minimum(1, (d - t) / 0.05) * g * 0.3

CALM = [[57, 64, 69, 72], [53, 60, 65, 69], [48, 55, 64, 67], [55, 62, 67, 71]]      # Am F C G
TENSE = [[57, 60, 64], [56, 59, 64], [57, 60, 65], [56, 62, 64]]                       # Am E/G# Dm/A E
WIN = [[60, 64, 67, 72], [55, 62, 67, 71], [57, 64, 69, 72], [53, 60, 65, 69]]         # C G Am F
nb = int(DUR / B)
for k in range(nb):
    at = k * B; bar = k // 4; beat = k % 4
    if at < T3:                                   # edificio + impianto: la tavola si disegna
        ch = CALM[bar % 4]
        if beat == 0: put(pad(ch, 4 * B + 0.6, 0.9), at)
        if at >= 1: put(pluck(ch[(k * 3) % 4] + 12, 0.22 if at < T2 else 0.3, 0.35), at + (B / 2 if k % 2 else 0), pan=0.3 + 0.1 * (k % 4))
        if at >= T2:
            put(tick(0.35), at, pan=0.7); put(tick(0.2), at + B / 2, pan=0.3)
            if beat == 0: put(bass(ch[0] - 24, 0.5, 0.5), at)
    elif at < T4:                                 # innesco: battito e tensione che sale
        ch = TENSE[bar % 4]
        if beat == 0: put(pad(ch, 4 * B + 0.4, 0.8, 1400), at)
        put(kick(0.5), at); put(kick(0.3), at + B * 0.28)
        if at > T3 + 3: put(tick(0.3), at + B / 2, pan=0.65)
    elif at < T5:                                 # intervento
        ch = TENSE[bar % 4]
        if beat == 0: put(pad(ch, 4 * B + 0.4, 0.9, 1800), at)
        put(kick(0.8), at); put(hat(0.2), at + B / 2, pan=0.6)
        put(bass(ch[0] - 24, 0.3, 0.7), at + B / 2)
        if at > T4 + 4:
            for j in range(2): put(pluck(ch[(k + j) % 3] + 12, 0.3, 0.2), at + j * B / 2, pan=0.35 + 0.3 * j)
    elif at < T6:                                 # percorso dell'acqua: spinta
        ch = CALM[bar % 4]; lift = min(1.0, (at - T5) / 6)
        if beat == 0: put(pad(ch, 4 * B + 0.4, 1.0), at)
        put(kick(0.9), at); put(bass(ch[0] - 24, 0.3, 0.8), at + B / 2)
        put(hat(0.22), at + B / 2, pan=0.62); put(hat(0.12), at + B / 4, pan=0.4); put(hat(0.12), at + 3 * B / 4, pan=0.4)
        for j, note in enumerate([ch[0], ch[1], ch[2], ch[3]]):
            put(pluck(note + 12 + (12 if at > T5 + 10 and j % 2 else 0), 0.34 * lift, 0.28), at + j * B / 4, pan=0.3 + 0.12 * j)
    elif at < T7:                                 # sessanta minuti: respiro, orologio
        ch = WIN[bar % 4]
        if beat == 0: put(pad(ch, 4 * B + 0.6, 1.0), at); put(bass(ch[0] - 24, 0.6, 0.6), at)
        put(tick(0.5), at, pan=0.4); put(tick(0.3), at + B / 2, pan=0.6)
        if beat in (0, 2): put(bell(ch[(k // 2) % 4] + 12, 0.16), at, pan=0.6)
    elif at < T8:                                 # esito
        ch = WIN[bar % 4]
        if beat == 0: put(pad(ch, 4 * B + 0.6, 1.0), at)
        if at < T7 + 7.5:
            put(kick(0.45), at)
            if beat % 2 == 0: put(pluck(ch[0] + 12, 0.25, 0.3), at)
        else:
            put(kick(0.85), at); put(bass(ch[0] - 24, 0.3, 0.75), at + B / 2); put(hat(0.2), at + B / 2, pan=0.6)
            for j, note in enumerate(ch): put(pluck(note + 12, 0.36, 0.3), at + j * B / 4, pan=0.3 + 0.12 * j)
    else:                                         # chiusura
        ch = WIN[bar % 4]
        if beat == 0: put(pad(ch, 4 * B + 0.8, 1.0), at); put(bass(ch[0] - 24, 0.7, 0.55), at)
        if beat in (0, 2): put(bell(ch[(k // 2) % 4] + 12, 0.2), at, pan=0.5)
# eventi
for s in (T2, T3, T5, T6, T7, T8): put(whoosh(0.5, 0.45), s - 0.46); put(boom(0.45), s)
put(drone(33, T4 - T3 - 0.1, 1.0), T3 + 0.1)                 # la tensione sale fino alla rottura del bulbo
put(whoosh(1.4, 0.9), T4 - 1.4)
put(boom(1.0), T4); put(hp(noise(int(0.25 * SR)), 4000) * env(int(0.25 * SR), 0.0005, 0.05), T4, 0.7)   # il bulbo si rompe
for j, m in enumerate([76, 79, 84]): put(bell(m, 0.25), T4 + 0.02 + j * 0.05, pan=0.3 + 0.2 * j)
for i in range(1, 6): put(hat(0.5, 0.09), T4 + 0.15 + 1.6 + i * 0.75, pan=0.3 + 0.08 * i)       # gli altri erogatori
put(boom(0.8), T4 + 6.2); put(whoosh(0.8, 0.5), T4 + 5.4)   # parte la pompa
for i in range(3): put(boom(0.4), T7 + 2.2 + i * 1.5); put(bell(72 + i * 4, 0.2), T7 + 2.2 + i * 1.5)
put(whoosh(0.5, 0.7), T7 + 7.1); put(boom(1.0), T7 + 7.6)   # timbro
for j, m in enumerate([72, 76, 79, 84, 88]): put(bell(m, 0.26), T7 + 7.62 + j * 0.06, pan=0.25 + 0.12 * j)
fi = np.minimum(1, np.arange(N) / SR / 0.4); fo = np.minimum(1, (N - np.arange(N)) / SR / 2.2)
L *= fi * fo; R *= fi * fo
def verb(x):
    out = x.copy()
    for d, g in ((0.043, 0.25), (0.071, 0.18), (0.113, 0.12), (0.19, 0.07)):
        k = int(d * SR); out[k:] += x[:-k] * g
    return out
L = verb(L); R = verb(R)
m = max(np.abs(L).max(), np.abs(R).max()); L, R = np.tanh(L / m * 1.6) / np.tanh(1.6) * 0.9, np.tanh(R / m * 1.6) / np.tanh(1.6) * 0.9
w = wave.open(sys.argv[1], 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((np.stack([L, R], 1) * 32767).astype('<i2').tobytes()); w.close()
print('ok', sys.argv[1])
