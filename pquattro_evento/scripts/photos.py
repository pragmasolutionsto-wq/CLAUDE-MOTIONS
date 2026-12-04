"""Foto evento -> public/ph: orientamento EXIF, bilanciamento del bianco parziale (gray-world 45%), leggero contrasto,
altezza 2200px; rileva i volti (OpenCV) per centrare i ritagli verticali. Scrive public/photos.json."""
import glob, json, os
import cv2
import numpy as np
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cc = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
H = 2200
ROT = {'w1_i5023': -90}  # il kit è fotografato dall'alto, ruotato: lo raddrizziamo
ONLY = set(os.environ.get('ONLY', '').split(',')) - {''}
meta = json.load(open(os.path.join(ROOT, 'public', 'photos.json'))) if ONLY else {}
for f in sorted(glob.glob(os.path.join(ROOT, 'src', 'w*', '*.JPG')) + glob.glob(os.path.join(ROOT, 'src', 'w*', '*.jpeg'))):
    wk = os.path.basename(os.path.dirname(f))
    key = f"{wk}_{os.path.splitext(os.path.basename(f))[0].replace('DSC_', '').replace('IMG_', 'i')}"
    if ONLY and key not in ONLY:
        continue
    im = ImageOps.exif_transpose(Image.open(f)).convert('RGB')
    if key in ROT:
        im = im.rotate(ROT[key], expand=True)
    im = im.resize((round(im.width * H / im.height), H), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32)
    mean = a.reshape(-1, 3).mean(0)
    gain = 1 + 0.45 * (mean.mean() / mean - 1)
    a = a * gain
    lo, hi = np.percentile(a, 0.5), np.percentile(a, 99.6)
    a = np.clip((a - lo) / (hi - lo) * 255 * 1.0, 0, 255)
    a = 255 * ((a / 255) ** 0.95)  # un filo più luminose
    out = Image.fromarray(a.astype(np.uint8))
    out.save(os.path.join(ROOT, 'public', 'ph', key + '.jpg'), quality=90)
    g = cv2.cvtColor(np.asarray(out.resize((out.width // 3, out.height // 3))), cv2.COLOR_RGB2GRAY)
    faces = cc.detectMultiScale(g, 1.1, 7, minSize=(28, 28))
    fl = [[int(x * 3), int(y * 3), int(w * 3), int(h * 3)] for x, y, w, h in faces]
    meta[key] = dict(w=out.width, h=out.height, faces=fl)
    print(key, len(fl), flush=True)
json.dump(meta, open(os.path.join(ROOT, 'public', 'photos.json'), 'w'))
