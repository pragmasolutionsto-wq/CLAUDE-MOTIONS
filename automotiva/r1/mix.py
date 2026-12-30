"""Audio del reel R1: musica (drop al passaggio, 2 battute ripetute), SFX dei clip, voce auguri."""
import subprocess, sys
import numpy as np, soundfile as sf

W = 'automotiva/work/r1/'
SR = 48000
FPS = 24
A_FROM, A_LEN, B_FROM, B_LEN, C_LEN, HOLD = 30, 68, 0, 201, 144, 28
DUR = (A_LEN + B_LEN + C_LEN + HOLD) / FPS
T_BOOM = 2.5  # l'auto esce di quadro: qui entra il drop
DROP, LOOP = 12.80, 1.60  # drop nella traccia, 1 battuta a 150 BPM
T_VO = (A_LEN + B_LEN) / FPS + 2.3 + 0.55

subprocess.run(f'ffmpeg -v error -y -i {W}music2.mp3 -ar {SR} -ac 2 {W}music2.wav', shell=True, check=True)
m, _ = sf.read(W + 'music2.wav', dtype='float32')
s = lambda t: int(round(t * SR))
a = m[s(DROP - T_BOOM):s(DROP + LOOP)].copy()
b = m[s(DROP):].copy()
x = s(0.012)
fo = np.cos(np.linspace(0, np.pi / 2, x))[:, None]
a[-x:] = a[-x:] * fo + m[s(DROP) - x:s(DROP)] * np.sin(np.linspace(0, np.pi / 2, x))[:, None]
mus = np.concatenate([a, b])
# coda: eco sull'ultimo colpo
n = s(DUR + 0.5)
out = np.zeros((n, 2), 'float32')
out[:min(n, len(mus))] = mus[:n]
end = len(mus) - s(2.4)
tail = mus[end - s(0.8):end]
for k, g in enumerate([0.42, 0.26, 0.15, 0.08, 0.04]):
    p = end + s(0.4) * k
    if p < n:
        seg = tail[:n - p] * g
        out[p:p + len(seg)] += seg * np.linspace(1, 0, len(seg))[:, None]
out[:s(0.3)] *= np.linspace(0, 1, s(0.3))[:, None]
sf.write(W + 'music_edit.wav', out, SR)
print('musica: fine colpo a', round(end / SR, 2), 's; durata video', round(DUR, 2))

video, dst = sys.argv[1], sys.argv[2]
tB, tC = A_LEN / FPS, (A_LEN + B_LEN) / FPS
fc = (
    f"[1:a]volume=0.62[mu];"
    f"[2:a]atrim={A_FROM / FPS}:{(A_FROM + A_LEN) / FPS + 0.5},asetpts=PTS-STARTPTS,afade=t=in:d=0.2,afade=t=out:st={A_LEN / FPS}:d=0.5,volume=1.1[a];"
    f"[3:a]atrim={B_FROM / FPS}:{(B_FROM + B_LEN) / FPS},asetpts=PTS-STARTPTS,afade=t=in:d=0.05,afade=t=out:st={B_LEN / FPS - 0.2}:d=0.2,volume=1.1,adelay={int(tB * 1000)}:all=1[b];"
    f"[4:a]afade=t=in:d=0.05,afade=t=out:st=4.5:d=1.5,volume=0.8,adelay={int(tC * 1000)}:all=1[c];"
    f"[5:a]aresample={SR},highpass=f=70,acompressor=threshold=-20dB:ratio=3:makeup=5,aformat=channel_layouts=stereo,adelay={int(T_VO * 1000)}:all=1,apad=whole_dur={DUR},asplit=2[vo][sc];"
    f"[mu][a][b][c]amix=inputs=4:normalize=0[bed];"
    f"[bed][sc]sidechaincompress=threshold=0.015:ratio=7:attack=15:release=300[duck];"
    f"[duck][vo]amix=inputs=2:normalize=0:weights=1 2.2,afade=t=out:st={DUR - 0.5}:d=0.5,loudnorm=I=-15.5:TP=-2:LRA=11[o]"
)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', video, '-i', W + 'music_edit.wav', '-i', W + 'A.wav', '-i', W + 'B.wav', '-i', W + 'C.wav', '-i', W + 'vo2.mp3',
                '-filter_complex', fc, '-map', '0:v', '-map', '[o]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-t', str(DUR), '-movflags', '+faststart', dst], check=True)
