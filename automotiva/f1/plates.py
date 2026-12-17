# targhe: rilevatore YOLO a riquadri sul MOV originale (4K) -> scatole per frame, poi sfocatura nei proxy 1080x1920
import cv2, json, os, sys, numpy as np, logging
logging.disable(logging.CRITICAL)
from open_image_models import LicensePlateDetector
R = os.path.dirname(os.path.abspath(__file__))
det = LicensePlateDetector(detection_model="yolo-v9-t-640-license-plate-end2end", conf_thresh=0.2)
def boxes(im):
    H, W = im.shape[:2]; out = []
    def run(x0, y0, x1, y1):
        for r in det.predict(im[y0:y1, x0:x1]):
            b = r.bounding_box; out.append([b.x1 + x0, b.y1 + y0, b.x2 + x0, b.y2 + y0, float(r.confidence)])
    run(0, 0, W, H)
    T = 1200
    for y in range(0, H - T // 2, T - 240):
        for x in range(0, W - T // 2, T - 240):
            run(min(x, W - T), min(y, H - T), min(x, W - T) + T, min(y, H - T) + T)
    return out
if __name__ == '__main__':
    RG = json.load(open(f'{R}/../work/f1/ranges.json'))
    for c in sys.argv[1:]:
        cap = cv2.VideoCapture(f'{R}/../raw/f1/IMG_{c}.MOV'); res = []; n = 0; fps = cap.get(5)
        while True:
            ok = cap.grab()
            if not ok: break
            use = n % 3 == 0 and any(a <= n / fps <= b for a, b in RG.get(c, [[0, 999]]))
            res.append(boxes(cap.retrieve()[1]) if use else None); n += 1
        json.dump(dict(w=int(cap.get(3)), h=int(cap.get(4)), fps=fps, frames=res), open(f'{R}/../work/f1/pl_{c}.json', 'w'))
        print(c, n, 'frame', sum(len(r) for r in res if r), 'scatole', flush=True)
