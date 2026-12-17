# sfoca le targhe nei proxy 1080x1920: scatole di plates.py (dilatate nel tempo e nello spazio) -> mosaico + sfocatura
import cv2, json, os, subprocess, sys, glob, shutil, numpy as np
R = os.path.dirname(os.path.abspath(__file__)); W = f'{R}/../work/f1'; P = f'{R}/../public/f1'
os.makedirs(f'{W}/clean', exist_ok=True)
EXTRA = json.load(open(f'{R}/plates_extra.json')) if os.path.exists(f'{R}/plates_extra.json') else {}
SKIP = {'0242', '0251', '0243', '0245', '0250', '0214', '0215', '0219'}   # interni e dettagli: solo falsi positivi (schermo, cuciture), controllati a vista
for j in sorted(glob.glob(f'{W}/pl_*.json')):
    c = os.path.basename(j)[3:7]
    if len(sys.argv) > 1 and c not in sys.argv[1:]: continue
    d = json.load(open(j)); fr = d['frames']
    ok_ = lambda b: c not in SKIP and b[4] >= 0.3 and not (b[3] - b[1] > 2.2 * (b[2] - b[0]) and b[0] > 20) and not (c == '0208' and (b[1] + b[3]) / 2 < d['h'] * 0.42)
    fr = [[b for b in f if ok_(b)] if f else f for f in fr]; sx = 1080 / d['w']; sy = 1920 / d['h']
    clean = f'{W}/clean/{c}.mp4'
    if not os.path.exists(clean): shutil.copy(f'{P}/{c}.mp4', clean)
    cap = cv2.VideoCapture(clean)
    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '1080x1920', '-r', '30', '-i', '-', '-c:v', 'libx264', '-preset', 'fast', '-crf', '17', '-pix_fmt', 'yuv420p', f'{P}/{c}.mp4'], stdin=subprocess.PIPE)
    n = 0; tot = 0
    while True:
        ok, im = cap.read()
        if not ok: break
        k = round(n * len(fr) / max(1, cap.get(7)))   # il proxy è a 30 fps, l'originale quasi: stesso indice in proporzione
        bs = [b for i in range(max(0, k - 5), min(len(fr), k + 6)) if fr[i] for b in fr[i]] + [e[2:] + [1] for e in EXTRA.get(c, []) if e[0] <= n / 30 <= e[1]]
        for x1, y1, x2, y2, _ in bs:
            if _ != 1: x1, x2, y1, y2 = x1 * sx, x2 * sx, y1 * sy, y2 * sy
            w, h = x2 - x1, y2 - y1
            a, b_, e, f = int(max(0, x1 - w * 0.22 - 6)), int(max(0, y1 - h * 0.3 - 6)), int(min(1080, x2 + w * 0.22 + 6)), int(min(1920, y2 + h * 0.3 + 6))
            if e - a < 4 or f - b_ < 4: continue
            roi = im[b_:f, a:e]
            s = cv2.resize(cv2.resize(roi, (max(2, (e - a) // 14), max(2, (f - b_) // 14)), interpolation=cv2.INTER_AREA), (e - a, f - b_), interpolation=cv2.INTER_LINEAR)
            kk = max(9, ((e - a) // 3) | 1)
            im[b_:f, a:e] = cv2.GaussianBlur(s, (kk, kk), 0); tot += 1
        ff.stdin.write(im.tobytes()); n += 1
    ff.stdin.close(); ff.wait()
    print(c, n, 'frame,', tot, 'sfocature')
