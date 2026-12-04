"""Colonna sonora del racconto: musica (Runway, 120 BPM) + voci delle testimonianze dalla timeline.
La musica è protagonista; sotto ogni voce scende (ducking morbido) e risale subito dopo. Master -14 LUFS."""
import json, os, subprocess
import numpy as np
import soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a)
OUT = P('..', 'out', 'evento')
os.makedirs(OUT, exist_ok=True)
SR = 48000
TL = json.load(open(P('public', 'timeline.json')))
END = TL['end']


def run(*a):
    subprocess.run(a, check=True)


def speech_rms(x):
    fr = SR // 100
    e = np.array([np.sqrt(np.mean(x[i:i + fr] ** 2)) for i in range(0, len(x) - fr, fr)])
    e = e[e > np.percentile(e, 95) * 0.1]
    return np.sqrt(np.mean(e ** 2))


# ───────── voci
N = int(END * SR)
voice = np.zeros(N)
clips = {}
for q in TL['quotes']:
    if q['clip'] not in clips:
        x, sr = sf.read(P('src', f"t{q['clip']}.wav"))
        assert sr == SR
        clips[q['clip']] = x
ref = np.median([speech_rms(x) for x in clips.values()])
F = int(0.03 * SR)
for q in TL['quotes']:
    x = clips[q['clip']]
    a = int(q['src'] * SR)
    seg = x[a:a + int((q['t1'] - q['t0']) * SR)].copy() * (ref / speech_rms(x))
    ramp = np.linspace(0, 1, F)
    seg[:F] *= ramp
    seg[-F:] *= ramp[::-1]
    o = int(q['t0'] * SR)
    voice[o:o + len(seg)] += seg
sf.write(P(OUT, 'voice_raw.wav'), voice, SR)
# telefoni diversi: pulizia, voce più presente, compressione per renderle omogenee
run('ffmpeg', '-v', 'error', '-y', '-i', P(OUT, 'voice_raw.wav'), '-af',
    'highpass=f=90,afftdn=nr=10:nf=-40,equalizer=f=250:t=q:w=1.1:g=-2.5,equalizer=f=3000:t=q:w=1.2:g=3,'
    'deesser=i=0.3,acompressor=threshold=-24dB:ratio=3.5:attack=5:release=120:makeup=4dB,alimiter=limit=0.89:level=false',
    '-ar', str(SR), P(OUT, 'voice.wav'))
voice, _ = sf.read(P(OUT, 'voice.wav'))
voice = voice[:N]

# ───────── musica
run('ffmpeg', '-v', 'error', '-y', '-i', P('src', 'music.mp3'), '-ar', str(SR), '-ac', '2', P(OUT, 'music.wav'))
m, _ = sf.read(P(OUT, 'music.wav'))
m = m[:N]
if len(m) < N:
    m = np.concatenate([m, np.zeros((N - len(m), 2))])
fo = int(1.2 * SR)
m[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 2


def lufs_ish(x):
    x = x.mean(1) if x.ndim > 1 else x
    fr = SR // 10
    e = np.array([np.mean(x[i:i + fr] ** 2) for i in range(0, len(x) - fr, fr)])
    e = e[e > np.percentile(e, 50) * 0.1]
    return 10 * np.log10(np.mean(e) + 1e-12)


talk_mask = np.zeros(N, bool)
for q in TL['quotes']:
    talk_mask[int(q['t0'] * SR):int(q['t1'] * SR)] = True
gain_m = 10 ** ((lufs_ish(voice[talk_mask]) - lufs_ish(m)) / 20)

# ducking: -12 dB sotto la voce (attacco 150ms, rilascio 500ms), musica piena altrove
hop = SR // 100
# quanto abbassare dipende da quanto è forte la musica in quel punto: sotto la voce sta ~11 dB più bassa
# (nella pausa al piano la musica è già piano, quindi scende poco)
def db_(x):
    return 10 * np.log10(np.mean(x ** 2) + 1e-12)
duck = np.zeros(N // hop + 1)
for q in TL['quotes']:
    a, b = int(q['t0'] * SR), int(q['t1'] * SR)
    need = (db_(voice[a:b]) - 11) - db_((m[a:b] * gain_m).mean(1))
    duck[a // hop:b // hop + 1] = min(-1.5, max(-12.0, need))
tgt = duck[:len(range(0, N, hop))]
env = np.zeros_like(tgt)
env[0] = tgt[0]
for i in range(1, len(tgt)):
    tau = 0.15 if tgt[i] < env[i - 1] else 0.5
    env[i] = env[i - 1] + (tgt[i] - env[i - 1]) * (1 - np.exp(-0.01 / tau))
g = np.interp(np.arange(N) / SR, np.arange(len(env)) / 100, 10 ** (env / 20))[:, None]
bed = m * gain_m * g
mix = bed + voice[:, None]
sf.write(P(OUT, 'mix_pre.wav'), mix, SR, subtype='FLOAT')
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', P(OUT, 'mix_pre.wav'), '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
j = json.loads(r[r.rindex('{'):r.rindex('}') + 1])
run('ffmpeg', '-v', 'error', '-y', '-i', P(OUT, 'mix_pre.wav'), '-af',
    f"loudnorm=I=-14:TP=-1.5:LRA=9:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true",
    '-ar', str(SR), P(OUT, 'mix.wav'))


def db(x):
    return 10 * np.log10(np.mean(x ** 2) + 1e-12)


for q in TL['quotes']:
    a, b = int(q['t0'] * SR), int(q['t1'] * SR)
    print(f"{q['name']:8s} voce {db(voice[a:b]):6.1f}  musica {db(bed[a:b].mean(1)):6.1f}")
print('musica piena', round(db(bed[int(20 * SR):int(29 * SR)].mean(1)), 1))
