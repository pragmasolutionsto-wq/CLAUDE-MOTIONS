"""Mix finale: domanda AI + voce dottore (pulita) + musica in ducking + sound design sintetizzato.
Uso: mix.py data.json question.mp3 cut.wav music.mp3 out.wav
I tempi degli effetti arrivano dalle stesse ancore usate dalle grafiche (data.json)."""
import json, os, sys, subprocess
import numpy as np

data_p, q_p, cut_p, music_p, out_p = sys.argv[1:6]
D = json.load(open(data_p))
A = D["anchors"]
SR = 48000
import re, os.path as _p
_T = open(_p.join(_p.dirname(_p.abspath(__file__)), "..", "theme.ts")).read()
_num = lambda k: float(re.search(rf"export const {k} = ([\d.]+)", _T).group(1))
HOOK, Q_OFF, OUTRO = _num("HOOK"), _num("Q_OFFSET"), _num("OUTRO")
DOC = D["duration"]
OUT0 = HOOK + DOC
TOTAL = OUT0 + OUTRO
MUSIC_AT = 3.9  # il climax della traccia (91.5s) cade sul reveal del logo (OUT0+0.8)

N = int(TOTAL * SR) + SR
sfx = np.zeros(N, np.float32)
rng = np.random.default_rng(7)
t_ = lambda d: np.arange(int(d * SR)) / SR


def put(x, at, g=1.0):
    i = int(at * SR)
    j = min(N, i + len(x))
    if i < N:
        sfx[i:j] += g * x[: j - i]


def env(n, a, r):
    e = np.ones(n, np.float32)
    na, nr = int(a * SR), int(r * SR)
    e[:na] = np.linspace(0, 1, na) if na else 1
    if nr:
        e[-nr:] *= np.exp(-np.linspace(0, 6, nr))
    return e


def lp(x, k):  # passa-basso one-pole
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)):
        acc += k * (x[i] - acc); y[i] = acc
    return y


def bandsweep(d, f0, f1):  # rumore filtrato con sweep (whoosh)
    n = int(d * SR)
    noise = rng.standard_normal(n).astype(np.float32)
    f = np.geomspace(f0, f1, n)
    ph = np.cumsum(2 * np.pi * f / SR)
    # modulazione ad anello del rumore passa-basso = banda che si sposta
    base = lp(noise, 0.08)
    return base * np.sin(ph) * 2.2


def whoosh(d=0.55, up=True, g=0.25):
    x = bandsweep(d, 300, 3500) if up else bandsweep(d, 3500, 250)
    e = np.sin(np.linspace(0, np.pi, len(x))) ** 1.6
    return (x * e * g).astype(np.float32)


def thump(f=55, d=0.45, g=0.5):
    tt = t_(d)
    fr = f * (1 + 1.5 * np.exp(-tt * 30))
    x = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-tt * 9)
    return (x * g).astype(np.float32)


def impact():
    tt = t_(2.2)
    sub = np.sin(2 * np.pi * np.cumsum(38 * (1 + 2.5 * np.exp(-tt * 12))) / SR) * np.exp(-tt * 2.2)
    nz = lp(rng.standard_normal(len(tt)).astype(np.float32), 0.05) * np.exp(-tt * 7) * 3
    return ((sub * 0.9 + nz * 0.35) * 0.55).astype(np.float32)


def riser(d=1.0):
    x = bandsweep(d, 200, 6000)
    e = np.linspace(0, 1, len(x)) ** 2.2
    return (x * e * 0.22).astype(np.float32)


def tick(g=0.18):
    tt = t_(0.03)
    x = np.sin(2 * np.pi * 2400 * tt) * np.exp(-tt * 260)
    return (x * g).astype(np.float32)


def beep(f=1046.5, d=0.16, g=0.14):
    tt = t_(d + 0.25)
    x = (np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(2 * np.pi * 2 * f * tt)) * env(len(tt), 0.004, 0.3)
    x[int(d * SR):] *= np.exp(-np.linspace(0, 8, len(x) - int(d * SR)))
    return (x * g).astype(np.float32)


def chime(g=0.12):
    tt = t_(1.6)
    x = sum(np.sin(2 * np.pi * f * tt) * a for f, a in [(880, 1), (1318.5, 0.6), (1760, 0.3)]) * np.exp(-tt * 3)
    return (x * g).astype(np.float32)


# --- hook: drone + battito ---
dd = HOOK + 0.6
tt = t_(dd)
drone = (np.sin(2 * np.pi * 55 * tt) * 0.5 + np.sin(2 * np.pi * 82.4 * tt) * 0.25 + np.sin(2 * np.pi * 110.3 * tt) * 0.12)
drone *= 0.75 + 0.25 * np.sin(2 * np.pi * 0.23 * tt)
drone += lp(rng.standard_normal(len(tt)).astype(np.float32), 0.02) * 0.6
drone *= np.clip(tt / 1.2, 0, 1) * np.clip((dd - tt) / 0.5, 0, 1)
put(drone.astype(np.float32), 0, 0.12)
hb = 0.5
while hb < HOOK - 0.6:
    put(thump(48, 0.4, 0.42), hb)
    put(thump(44, 0.4, 0.28), hb + 0.26)
    hb += 1.45
put(impact(), Q_OFF + D["q"][17]["s"] - 0.02)
put(riser(1.0), HOOK - 1.0)
put(whoosh(0.7, False, 0.3), HOOK - 0.08)
put(thump(40, 0.8, 0.45), HOOK)

# --- girato: transizioni b-roll e grafiche ---
d2f = lambda d: HOOK + d
for k in ("micro_a", "robot_a", "mri_a"):
    put(whoosh(0.5, True, 0.2), d2f(A[k] - 0.3))
put(whoosh(0.45, False, 0.16), d2f(A["mri_b"] - 0.25))
for k in ("past_a", "quote_a", "obj_a", "cnt_a"):
    put(whoosh(0.42, True, 0.1), d2f(A[k] - 0.12))
for k in ("risk_a", "buone"):
    put(whoosh(0.6, False, 0.12), d2f(A[k] - 0.2))
# barrato + timbro
sc = bandsweep(0.35, 2500, 600) * np.exp(-np.linspace(0, 3, int(0.35 * SR)))
put((sc * 0.16).astype(np.float32), d2f(A["strike"]))
put(thump(70, 0.35, 0.38), d2f(A["stamp"] + 0.05))
# check
for k in ("dolore", "vita"):
    put(tick(0.2), d2f(A[k] - 0.02)); put(beep(1318.5, 0.05, 0.06), d2f(A[k]))
# contatore 500: tick che rallentano come l'easing (easeOutCubic) da cnt_a+0.35 a n500+0.2
c0, c1 = A["cnt_a"] + 0.35, A["n500"] + 0.2
for j in range(18):
    v = j / 17  # valore normalizzato del numero
    u = 1 - (1 - v) ** (1 / 3)  # tempo normalizzato (inverso easeOutCubic)
    put(tick(0.12), d2f(c0 + (c1 - c0) * u))
put(chime(0.1), d2f(A["n500"] + 0.2))
put(chime(0.08), d2f(A["risultati"] - 0.1))

# --- outro ---
put(whoosh(0.7, True, 0.22), OUT0 - 0.35)
put(beep(1046.5, 0.12, 0.12), OUT0 + 0.42)
put(beep(1046.5, 0.12, 0.09), OUT0 + 1.42)
put(thump(46, 1.2, 0.35), OUT0 + 0.8)

sfx_st = np.clip(np.stack([sfx, sfx], 1), -1, 1)
tmp = out_p + ".sfx.wav"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", tmp],
               input=sfx_st.astype(np.float32).tobytes(), check=True)

VOICE = ("highpass=f=80,afftdn=nf=-28,equalizer=f=200:t=q:w=1.2:g=-3,equalizer=f=2800:t=q:w=1.2:g=3.5,"
         "equalizer=f=5500:t=q:w=1.5:g=1.5,equalizer=f=10000:t=q:w=1.5:g=1.5,"
         "acompressor=threshold=-26dB:ratio=4:attack=5:release=120:makeup=4,"
         "acompressor=threshold=-12dB:ratio=6:attack=2:release=60,"
         "loudnorm=I=-13:TP=-2:LRA=4")
QV = ("highpass=f=70,equalizer=f=3000:t=q:w=1.4:g=1.5,acompressor=threshold=-20dB:ratio=2.5:attack=10:release=150,"
      "loudnorm=I=-13.5:TP=-2:LRA=5")
L, UP = 0.75, 1.6
H, O = HOOK, OUT0
MUSIC_ENV = (f"if(lt(t,{H}),1,if(lt(t,{H+0.8}),1-(t-{H})/0.8*{1-L},if(lt(t,{O-0.4}),{L},"
             f"if(lt(t,{O+0.2}),{L}+(t-{O-0.4})/0.6*{UP-L},{UP}))))")
WEIGHTS = os.environ.get("STEM_WEIGHTS", "1 1 1")  # debug: "1 0 0" solo voce, "0 1 0" solo musica
FINAL = ""


def ff_proc(src, filt, out):
    """Processa un ramo in un file separato (mono 48k) e ne riallinea l'inizio al sorgente.
    Alcuni filtri (loudnorm, afftdn) spostano il segnale: misuro il ritardo con cross-correlazione
    dell'inviluppo e lo compenso, cosi la voce resta a tempo con le labbra."""
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-af", f"aresample={SR},{filt},aresample={SR}" if filt else f"aresample={SR}",
                    "-ac", "1", "-ar", str(SR), "-f", "f32le", out], check=True)
    y = np.fromfile(out, np.float32)
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                                     capture_output=True).stdout, np.float32)
    hop = SR // 200  # 5 ms
    envl = lambda s: np.log(np.sqrt((s[: len(s) // hop * hop].reshape(-1, hop) ** 2).mean(1)) + 1e-4)
    ex, ey = envl(x), envl(y)
    n = min(len(ex), len(ey)) - 130
    def corr(k):  # k>0: y in ritardo di k campioni d'inviluppo
        return np.corrcoef(ey[60 + k:60 + k + n - 130], ex[60:60 + n - 130])[0, 1]
    best = max(range(-60, 61), key=corr)
    sh = best * hop  # >0: y in ritardo
    y = y[sh:] if sh > 0 else np.concatenate([np.zeros(-sh, np.float32), y])
    y = y[: len(x)] if len(y) >= len(x) else np.concatenate([y, np.zeros(len(x) - len(y), np.float32)])
    print(f"  {os.path.basename(src)}: ritardo filtri {best*5:+d} ms compensato")
    return y


def place(sig, at, n):
    o = np.zeros(n, np.float32); i = int(round(at * SR)); j = min(n, i + len(sig)); o[i:j] = sig[: j - i]; return o


NT = int(round(TOTAL * SR))
tmpd = out_p + ".d"; os.makedirs(tmpd, exist_ok=True)
q = place(ff_proc(q_p, QV, f"{tmpd}/q.f32"), Q_OFF, NT)
v = place(ff_proc(cut_p, VOICE, f"{tmpd}/v.f32"), HOOK, NT)
vo = q + v
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", music_p, "-ac", "1", "-ar", str(SR), "-f", "f32le", f"{tmpd}/m.f32"], check=True)
mu = place(np.fromfile(f"{tmpd}/m.f32", np.float32) * 10 ** (-3 / 20), MUSIC_AT, NT)
tt = np.arange(NT) / SR
env = np.where(tt < H, 1, np.where(tt < H + 0.8, 1 - (tt - H) / 0.8 * (1 - L),
      np.where(tt < O - 0.4, L, np.where(tt < O + 0.2, L + (tt - (O - 0.4)) / 0.6 * (UP - L), UP))))
fade = np.clip((TOTAL - tt) / 0.9, 0, 1)
mu = (mu * env * fade).astype(np.float32)
fx = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", tmp, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                                  capture_output=True).stdout, np.float32)
fx = place(fx, 0, NT)
for nm, arr in (("vo", vo), ("mu", mu), ("fx", fx)):
    arr.astype(np.float32).tofile(f"{tmpd}/{nm}.f32")
wv, wm, wx = (float(w) for w in WEIGHTS.split())
RAW = ["-f", "f32le", "-ar", str(SR), "-ac", "1", "-i"]
fc = (f"[0:a]asplit=2[vo1][key];"
      f"[1:a][key]sidechaincompress=threshold=0.05:ratio=3:attack=30:release=600:makeup=1[mud];"
      f"[vo1][mud][2:a]amix=inputs=3:normalize=0:duration=first:weights={wv} {wm} {wx},{FINAL}aresample={SR}[out]")
subprocess.run(["ffmpeg", "-v", "error", "-y"] + RAW + [f"{tmpd}/vo.f32"] + RAW + [f"{tmpd}/mu.f32"] + RAW + [f"{tmpd}/fx.f32"] +
               ["-filter_complex", fc, "-map", "[out]", "-ac", "2", out_p], check=True)
if "STEM_WEIGHTS" not in os.environ:  # master: guadagno misurato fino a -11 LUFS + limiter (niente loudnorm: sposta il tempo)
    st = subprocess.run(["ffmpeg", "-hide_banner", "-i", out_p, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    I = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", st)[-1])
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", out_p, "-af",
                    f"volume={-11 - I:.2f}dB,alimiter=limit=0.87:attack=2:release=60:latency=1:level=disabled",
                    f"{tmpd}/m.wav"], check=True)
    subprocess.run(["mv", f"{tmpd}/m.wav", out_p], check=True)
subprocess.run(["rm", "-rf", tmp, tmpd])
print(f"mix ok: {TOTAL:.2f}s")
