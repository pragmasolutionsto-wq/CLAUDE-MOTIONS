# riallinea le clip parlate ai tempi della voce (ancore: tempo clip -> tempo battuta), porta a 1080x1920 30fps
import subprocess, os
R = os.path.dirname(os.path.abspath(__file__)); P = os.path.join(R, '../public/n7'); PRE = 0.2
A = dict(
    A=[(0.35, 0.0), (7.0, 6.65)],
    B=[(0.32, 0.0), (1.28, 0.96), (2.24, 1.84), (4.32, 3.44), (5.0, 3.97)],
    C=[(0.72, 0.0), (1.92, 1.2), (2.8, 2.0), (4.0, 3.2), (4.72, 3.92), (5.52, 4.56), (6.0, 4.95)],
    D=[(0.24, 0.0), (0.56, 0.32), (1.52, 0.96), (2.24, 1.44), (3.04, 2.16), (3.76, 2.64), (4.48, 3.2), (5.0, 3.6)],
)
for k, an in A.items():
    an = [(an[0][0] - PRE, -PRE)] + an
    parts = []; n = len(an) - 1
    for i, ((c0, j0), (c1, j1)) in enumerate(zip(an, an[1:])):
        parts.append(f"[0:v]trim={c0}:{c1},setpts=(PTS-STARTPTS)*{(j1 - j0) / (c1 - c0):.5f}[v{i}]")
    fc = ';'.join(parts) + ';' + ''.join(f'[v{i}]' for i in range(n)) + f"concat=n={n}:v=1,fps=30,scale=1080:1920:flags=lanczos,unsharp=5:5:0.6[o]"
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{P}/p{k}.mp4', '-filter_complex', fc, '-map', '[o]', '-an', '-c:v', 'libx264', '-crf', '14', '-preset', 'medium', '-pix_fmt', 'yuv420p', f'{P}/r{k}.mp4'], check=True)
    print(k, os.popen(f'ffprobe -v error -show_entries format=duration -of csv=p=0 {P}/r{k}.mp4').read().strip())
