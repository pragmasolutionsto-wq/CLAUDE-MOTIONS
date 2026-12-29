# Comprime un modello .bin (spalla3d) senza togliere triangoli: riordina, codifica le differenze, gzip.
# Uso: python3 -I scripts/comprimi3d.py entrata.bin uscita.bin   (lettura: caricaSpalla in spalla3d.ts)
import sys, struct, json, gzip
import numpy as np
b = open(sys.argv[1], 'rb').read(); n = struct.unpack('<I', b[:4])[0]; h = json.loads(b[4:4 + n]); B = b[4 + n:]
BIT = int(sys.argv[3]) if len(sys.argv) > 3 else 13  # 12 basta per modelli con molte parti piccole
def ordina(f, nv):
    """facce vicine una dopo l'altra (riusa gli ultimi vertici), vertici in ordine di primo uso"""
    v2f = [[] for _ in range(nv)]
    for i, t in enumerate(f):
        for x in t: v2f[x].append(i)
    fatta = np.zeros(len(f), bool); fuori = []; from collections import deque
    for s in range(len(f)):
        if fatta[s]: continue
        q = deque([s]); fatta[s] = True
        while q:
            i = q.popleft(); fuori.append(f[i])
            for x in f[i]:
                for j in v2f[x]:
                    if not fatta[j]: fatta[j] = True; q.append(j)
    fuori = np.array(fuori); mappa = -np.ones(nv, int); c = 0
    for x in fuori.ravel():
        if mappa[x] < 0: mappa[x] = c; c += 1
    for x in range(nv):
        if mappa[x] < 0: mappa[x] = c; c += 1
    return mappa[fuori], np.argsort(mappa)
zz = lambda d: np.where(d >= 0, 2 * d, -2 * d - 1).astype('<u2')
def piani(a): a = a.astype('<u2'); return (a & 255).astype('u1').tobytes() + (a >> 8).astype('u1').tobytes()
out = b''; parti = {}
for k, p in h['parti'].items():
    q = np.frombuffer(B, '<u2', p['nv'] * 3, p['v']).reshape(-1, 3).astype(int); f = np.frombuffer(B, '<u2', p['ni'], p['i']).reshape(-1, 3).astype(int)
    ao = np.frombuffer(B, 'u1', p['nv'], p['a']); f, o = ordina(f, p['nv']); q = np.round(q[o] / 65535 * (2**BIT - 1)).astype(int)
    e = dict(mn=p['mn'], mx=p['mx'], nv=p['nv'], ni=p['ni']); out += b''.join(piani(zz(np.diff(q[:, j], prepend=0))) for j in range(3))
    r = f.ravel(); alto = np.maximum.accumulate(np.concatenate([[-1], r]))[:-1] + 1; out += piani(alto - r)
    out += np.diff(ao[o].astype(int), prepend=0).astype('u1').tobytes()
    if 'c' in p: e['c'] = 1; c = np.frombuffer(B, 'u1', p['nv'], p['c'])[o]; out += np.diff(c.astype(int), prepend=0).astype('u1').tobytes()
    parti[k] = e
h['parti'] = parti; h['bit'] = BIT; j = json.dumps(h, separators=(',', ':')).encode()
z = gzip.compress(struct.pack('<I', len(j)) + j + out, 9, mtime=0); open(sys.argv[2], 'wb').write(z); print('KB', len(b) // 1024, '->', len(z) // 1024)
