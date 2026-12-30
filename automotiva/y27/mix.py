"""Audio del reel Y27: musica con drop sullo sfondamento del 2026 + suono del piano sequenza."""
import subprocess, sys

W = 'automotiva/work/y27/'
DUR = 410 / 24
T_SMASH = 9.29   # impatto sul 2026 nel montato
DROP = 15.0      # drop nella traccia music3
off = DROP - T_SMASH
video, dst = sys.argv[1], sys.argv[2]
fc = (
    f"[1:a]atrim=start={off},asetpts=PTS-STARTPTS,afade=t=in:d=0.3,volume=0.75[mu];"
    f"[2:a]afade=t=in:d=0.15,volume=0.9,afade=t=out:st=13:d=2.3[fx];"
    f"[mu][fx]amix=inputs=2:normalize=0,afade=t=out:st={DUR - 1.3}:d=1.3,loudnorm=I=-15:TP=-2:LRA=11[o]"
)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', video, '-i', W + 'music3.wav', '-i', W + 'ONE.wav',
                '-filter_complex', fc, '-map', '0:v', '-map', '[o]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k',
                '-t', str(DUR), '-movflags', '+faststart', dst], check=True)
