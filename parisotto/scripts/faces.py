"""Face-safe: rileva il volto (YuNet) su doc.mp4 ogni 2 frame e scrive in data.json
chin (mento, px sorgente) e ftop. Le grafiche usano questi dati per non coprire MAI il volto.
Uso: faces.py yunet.onnx public/doc.mp4 data.json"""
import cv2, json, sys
model, video, data_p = sys.argv[1:4]
det = cv2.FaceDetectorYN.create(model, "", (540, 960), 0.6)
cap = cv2.VideoCapture(video)
chin, top, f, last = [], [], 0, (450.0, 1000.0)
while True:
    ok, fr = cap.read()
    if not ok:
        break
    if f % 2 == 0:
        _, fc = det.detect(cv2.resize(fr, (540, 960)))
        if fc is not None and len(fc):
            x, y, w, h = [float(v) * 2 for v in fc[0][:4]]
            last = (y, y + h * 1.08)
        top.append(round(last[0])); chin.append(round(last[1]))
    f += 1
D = json.load(open(data_p))
D["chin"], D["ftop"] = chin, top
json.dump(D, open(data_p, "w"), ensure_ascii=False)
print(len(chin), "campioni; mento max", max(chin))
