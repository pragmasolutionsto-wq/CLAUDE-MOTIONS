"""Audio del reel Y27: musica con drop sullo sfondamento del 2026, suoni dei tre clip."""
import subprocess, sys
import numpy as np, soundfile as sf

W = 'automotiva/work/y27/'
SR, FPS = 48000, 24
S1_FROM, S1_LEN, S2_FROM, S2_LEN, S3_LEN, HOLD = 4, 136, 12, 157, 168, 30
DUR = (S1_LEN + S2_LEN + S3_LEN + HOLD) / FPS
T2, T3 = S1_LEN / FPS, (S1_LEN + S2_LEN) / FPS
T_SMASH = T2 + (float(sys.argv[3]) - S2_FROM / FPS)  # impatto sul 2026
DROP = 12.80

subprocess.run(f'ffmpeg -v error -y -i {W}music2.mp3 -ar {SR} -ac 2 {W}music2.wav', shell=True, check=True)
m, _ = sf.read(W + 'music2.wav', dtype='float32')
s = lambda t: int(round(t * SR))
mus = m[s(DROP - T_SMASH):]
n = s(DUR)
out = np.zeros((n, 2), 'float32')
out[:min(n, len(mus))] = mus[:n]
out[:s(0.4)] *= np.linspace(0, 1, s(0.4))[:, None]
sf.write(W + 'music_edit.wav', out, SR)
print('drop a', round(T_SMASH, 2), 's; durata', round(DUR, 2))

video, dst = sys.argv[1], sys.argv[2]
fc = (
    f"[1:a]volume=0.6[mu];"
    f"[2:a]atrim={S1_FROM / FPS}:{(S1_FROM + S1_LEN) / FPS},asetpts=PTS-STARTPTS,afade=t=in:d=0.15,afade=t=out:st={T2 - 0.08}:d=0.08,volume=1.0[a];"
    f"[3:a]atrim={S2_FROM / FPS}:{(S2_FROM + S2_LEN) / FPS},asetpts=PTS-STARTPTS,afade=t=in:d=0.05,afade=t=out:st={S2_LEN / FPS - 0.15}:d=0.15,volume=1.15,adelay={int(T2 * 1000)}:all=1[b];"
    f"[4:a]afade=t=in:d=0.05,afade=t=out:st=5:d=2,volume=0.8,adelay={int(T3 * 1000)}:all=1[c];"
    f"[mu][a][b][c]amix=inputs=4:normalize=0,afade=t=out:st={DUR - 1.2}:d=1.2,loudnorm=I=-15:TP=-2:LRA=11[o]"
)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', video, '-i', W + 'music_edit.wav', '-i', W + 'S1.wav', '-i', W + 'S2.wav', '-i', W + 'S3.wav',
                '-filter_complex', fc, '-map', '0:v', '-map', '[o]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-t', str(DUR), '-movflags', '+faststart', dst], check=True)
