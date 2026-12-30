"""Audio del reel Y27: musica con drop sullo sfondamento del 2026 + suoni dei due tratti del piano sequenza."""
import subprocess, sys

W = 'automotiva/work/y27/'
DUR = 680 / 24
T_END = 368 / 24  # inizio del tratto finale
T_SMASH = 9.29    # impatto sul 2026 nel montato
DROP = 15.0       # drop nella traccia music3
off = DROP - T_SMASH
video, dst = sys.argv[1], sys.argv[2]
fc = (
    f"[1:a]atrim=start={off},asetpts=PTS-STARTPTS,afade=t=in:d=0.3,volume=0.75[mu];"
    f"[2:a]afade=t=in:d=0.15,volume=0.9[fx];"
    f"[3:a]afade=t=in:d=0.05,volume=0.8,afade=t=out:st=11.40:d=1.5,adelay={int(T_END * 1000)}:all=1[fy];"
    f"[mu][fx][fy]amix=inputs=3:normalize=0,afade=t=out:st={DUR - 1.5}:d=1.5,loudnorm=I=-15:TP=-2:LRA=11[o]"
)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', video, '-i', W + 'music3x.wav', '-i', W + 'ONE.wav', '-i', W + 'END.wav',
                '-filter_complex', fc, '-map', '0:v', '-map', '[o]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k',
                '-t', str(DUR), '-movflags', '+faststart', dst], check=True)
