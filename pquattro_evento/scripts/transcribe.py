"""Trascrive le testimonianze (faster-whisper medium, italiano) con tempi parola per parola -> trascrizioni/Tnn.json"""
import json, os, sys, glob
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
model = WhisperModel(sys.argv[1], device='cpu', compute_type='int8', cpu_threads=4)
os.makedirs(os.path.join(ROOT, 'trascrizioni'), exist_ok=True)
for wav in sorted(glob.glob(os.path.join(ROOT, 'src', 't*.wav')), key=lambda p: int(os.path.basename(p)[1:-4])):
    n = int(os.path.basename(wav)[1:-4])
    out = os.path.join(ROOT, 'trascrizioni', f'T{n:02d}.json')
    if os.path.exists(out):
        continue
    x, sr = sf.read(wav, dtype='float32')
    audio = resample_poly(x, 1, sr // 16000).astype(np.float32)  # 48k -> 16k
    segs, _ = model.transcribe(audio, language='it', word_timestamps=True, vad_filter=True, beam_size=5)
    data = [dict(s=round(s.start, 2), e=round(s.end, 2), text=s.text.strip(), words=[dict(w=w.word.strip(), s=round(w.start, 2), e=round(w.end, 2)) for w in s.words]) for s in segs]
    json.dump(data, open(out, 'w'), ensure_ascii=False, indent=1)
    print(f'T{n:02d}', ' '.join(d['text'] for d in data), flush=True)
