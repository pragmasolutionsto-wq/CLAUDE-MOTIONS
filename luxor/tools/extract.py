"""Estrae la rete sprinkler dal modello SketchUp (.skp 2021+) -> network.json
uso: python3 luxor/tools/extract.py modello.skp luxor/network.json
Legge: tubazioni (asse + diametro dalle sezioni circolari), erogatori, etichette di piano, vasca, valvole.
Poi ricostruisce la topologia (chi alimenta chi) partendo dal punto più vicino alla vasca."""
import sys, json, collections, zipfile, os, re
sys.path.insert(0, os.path.dirname(__file__))
from skp import N, build, leb
import numpy as np

src, dst = sys.argv[1], sys.argv[2]
raw = zipfile.ZipFile(src).read('model.dat')
root = build(raw, 0, len(raw))[0]
IN = 0.0254
defs = {}
for d in root.path(0x01f9, 0x1770, 0x1771).all(0x157c):
    e = d.one(0x1388)
    defs[e.path(0x07d0, 0x05dc, 0x05de).raw] = (d.one(0x157e).str(), e)
byname = {v[0]: v[1] for v in defs.values()}

def mat(n):
    f = n.f64(); M = np.eye(4)
    M[:3, 0] = f[0:3]; M[:3, 1] = f[3:6]; M[:3, 2] = f[6:9]; M[:3, 3] = f[9:12]
    return M / f[12]
def verts(e):
    c = e.one(0x1389)
    return {v.path(0x05dc, 0x05de).raw: np.array(v.one(0x09c5).f64()) for v in (c.all(0x09c4) if c and c.kids else [])}
def edges(e):
    c = e.one(0x138a)
    return [(x.one(0x0bb9).raw, x.one(0x0bba).raw) for x in (c.all(0x0bb8) if c and c.kids else [])]
def insts(e):
    out = []
    c = e.one(0x138c)
    out += c.all(0x1964) if c and c.kids else []
    c = e.one(0x138d)
    out += [g.one(0x1964) for g in (c.all(0x1d4c) if c and c.kids else [])]
    return out
def tp(M, p): q = M @ np.array([p[0], p[1], p[2], 1.0]); return q[:3] / q[3]

placed = collections.defaultdict(list)
def walk(e, M):
    for i in insts(e):
        name, de = defs[i.one(0x1967).raw]
        W = M @ mat(i.one(0x1966))
        placed[name].append(W); walk(de, W)
me = root.path(0x01f6, 0x1388)
walk(me, np.eye(4))

def pipes_of(e, M):
    """sezioni circolari (anelli di vertici uniti da spigoli corti) collegate da spigoli lunghi = tratti di tubo.
    Lavora in coordinate mondo [m]: le istanze hanno scale non uniformi."""
    V = {k: tp(M, v) * IN for k, v in verts(e).items()}
    deg = collections.Counter()
    for a, b in edges(e): deg[a] += 1; deg[b] += 1
    V = {k: v for k, v in V.items() if deg[k] >= 3}  # i vertici dei cilindri hanno 3 spigoli; quelli delle linee d'asse 1-2
    if len(V) < 16: return []
    ed = [(a, b, float(np.linalg.norm(V[a] - V[b]))) for a, b in edges(e) if a in V and b in V]
    if len(ed) < 24: return []
    thr = 1.7 * float(np.median([l for _, _, l in ed]))  # in un cilindro 2 spigoli su 3 stanno sulle sezioni
    par = {k: k for k in V}
    def find(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    longe = []
    for a, b, l in ed:
        if l < thr: par[find(a)] = find(b)
        else: longe.append((a, b))
    rings = collections.defaultdict(list)
    for k in V: rings[find(k)].append(V[k])
    info = {}
    for k, pts in rings.items():
        if len(pts) < 8: continue
        pts = np.array(pts); c = pts.mean(0); r = np.linalg.norm(pts - c, axis=1)
        if r.max() > 2.2 * r.min() + 0.002: continue  # non è una sezione circolare
        # sezione tagliata a 45° = ellisse (asse minore = raggio vero); schiacciata di poco = scala non uniforme
        info[k] = (c, 2 * (r.min() if r.max() > 1.25 * r.min() else float(np.sqrt(r.min() * r.max()))))
    seg = {}
    for a, b in longe:
        ra, rb = find(a), find(b)
        if ra != rb and ra in info and rb in info: seg[tuple(sorted((ra, rb)))] = (info[ra][0], info[rb][0], min(info[ra][1], info[rb][1]))
    return list(seg.values())

OD = {33.7: 25, 42.4: 32, 48.3: 40, 60.3: 50, 76.1: 65, 88.9: 80, 114.3: 100, 139.7: 125}
SKIP = {'Fire Sprinkler', 'cono (1)', 'Robinet#2', 'BrideDn100#1', 'acqua', 'Hotel Luxor Soc.', 'Group#1'}
segs, junk = [], collections.Counter()
def push(A, B, mm, who):
    od = min(OD, key=lambda o: abs(o - mm))
    if abs(od - mm) > 9 or np.linalg.norm(A - B) < 0.02: junk[f'{who} ø{mm:.0f}'] += 1; return
    segs.append([A, B, OD[od]])
for name, Ms in placed.items():
    if name in SKIP or name.startswith('PIA'): continue
    for M in Ms:
        for a, b, dia in pipes_of(byname[name], M): push(a, b, dia * 1000, name)
for a, b, dia in pipes_of(me, np.eye(4)): push(a, b, dia * 1000, 'root')

# tratti disegnati come semplici linee (asse senza cilindro): si tengono solo se non doppiano un tubo già letto
lines = []
def loose(e, M):
    V = {k: tp(M, v) * IN for k, v in verts(e).items()}
    deg = collections.Counter()
    for a, b in edges(e): deg[a] += 1; deg[b] += 1
    for a, b in edges(e):
        if a in V and b in V and deg[a] <= 2 and deg[b] <= 2 and np.linalg.norm(V[a] - V[b]) > 0.15: lines.append((V[a], V[b]))
for name, Ms in placed.items():
    if name in SKIP or name.startswith('PIA') or name in ('Gruppo149#1', 'Gruppo178#1'): continue
    for M in Ms: loose(byname[name], M)
loose(me, np.eye(4) / IN * IN)
def dseg(p, A, B):
    d = B - A; t = min(1, max(0, float((p - A) @ d) / float(d @ d))); return float(np.linalg.norm(A + d * t - p))
ncyl = len(segs); added = 0
for A, B in lines:
    dup = any(dseg(A, s[0], s[1]) < 0.12 and dseg(B, s[0], s[1]) < 0.12 for s in segs)
    if not dup: segs.append([A, B, 0]); added += 1
print(f'tubi a cilindro {ncyl} | linee candidate {len(lines)} | linee non doppie aggiunte {added}')

def bbmid(name): b = byname[name].one(0x13a0).f64(); return [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2]
def centers(name): return [tp(M, bbmid(name)) * IN for M in placed.get(name, [])]
def world_bbox(name):
    b = byname[name].one(0x13a0).f64(); out = []
    for M in placed.get(name, []):
        pts = np.array([tp(M, (b[i], b[j], b[k])) * IN for i in (0, 3) for j in (1, 4) for k in (2, 5)])
        out.append((pts.min(0), pts.max(0)))
    return out
spr = centers('Fire Sprinkler')
floors = sorted(((n, centers(n)[0]) for n in placed if n.startswith('PIA')), key=lambda x: x[1][2])
tank = world_bbox('Gruppo#13')[0]; water = world_bbox('acqua')[0]

# ---- topologia ----
TOL = 0.09
# 1) spezza i tratti dove un estremo di un altro tratto cade a metà (derivazioni a T)
ends = [p for s in segs for p in (s[0], s[1])]
out = []
for A, B, dn in segs:
    d = B - A; L = np.linalg.norm(d); u = d / L; cuts = [0.0, L]
    for p in ends:
        t = float(np.dot(p - A, u))
        if TOL < t < L - TOL and np.linalg.norm(A + u * t - p) < TOL: cuts.append(t)
    cuts = sorted(set(round(c, 3) for c in cuts))
    for c0, c1 in zip(cuts, cuts[1:]):
        if c1 - c0 > 0.01: out.append((A + u * c0, A + u * c1, dn))
# 2) nodi = estremi fusi entro tolleranza
nodes = []
def nid(p):
    for i, q in enumerate(nodes):
        if abs(q[0] - p[0]) < TOL and abs(q[1] - p[1]) < TOL and abs(q[2] - p[2]) < TOL: return i
    nodes.append(p); return len(nodes) - 1
E = []
for A, B, dn in out:
    a, b = nid(A), nid(B)
    if a != b: E.append((a, b, dn))

P = lambda: np.array(nodes)
def comps_of():
    adj = collections.defaultdict(list)
    for a, b, dn in E: adj[a].append(b); adj[b].append(a)
    comp = {}; cs = []
    for s0 in range(len(nodes)):
        if s0 in comp: continue
        st = [s0]; comp[s0] = len(cs); mem = [s0]
        while st:
            x = st.pop()
            for y in adj[x]:
                if y not in comp: comp[y] = len(cs); st.append(y); mem.append(y)
        cs.append(mem)
    return sorted(cs, key=len, reverse=True), comp
def nearest_on_edges(p, ok):
    """punto più vicino a p sui tratti i cui nodi soddisfano ok(a) -> (dist, indice tratto, t, punto)"""
    best = (1e9, -1, 0, None)
    for k, (a, b, dn) in enumerate(E):
        if not ok(a): continue
        A, B = nodes[a], nodes[b]; d = B - A; L2 = float(d @ d)
        if L2 < 1e-8: continue
        t = min(1, max(0, float((p - A) @ d) / L2)); q = A + d * t; dist = float(np.linalg.norm(q - p))
        if dist < best[0]: best = (dist, k, t, q)
    return best
def tap(k, t, q):
    """nodo sul tratto k nel punto q (spezza il tratto se serve)"""
    a, b, dn = E[k]; L = np.linalg.norm(nodes[b] - nodes[a])
    if t * L < TOL: return a
    if (1 - t) * L < TOL: return b
    nodes.append(q); m = len(nodes) - 1
    E[k] = (a, m, dn); E.append((m, b, dn)); return m

cs, comp = comps_of()
n0 = len(cs); gaps = []; inferred = set()
# 3) ricuce le componenti staccate (valvole, flange e raccordi non sono tubi: lasciano buchi)
while len(cs) > 1:
    main = set(cs[0]); best = None
    for c in cs[1:]:
        for i in c:
            if sum(1 for a, b, _ in E if a == i or b == i) != 1: continue  # solo estremi liberi
            d, k, t, q = nearest_on_edges(nodes[i], lambda a: a in main)
            if best is None or d < best[0]: best = (d, i, k, t, q)
    if best is None or best[0] > 5: break
    d, i, k, t, q = best
    dn = next(x[2] for x in E if x[0] == i or x[1] == i)
    m = tap(k, t, q)
    if m != i: E.append((m, i, dn)); inferred.add(frozenset((m, i)))
    gaps.append(round(d, 2)); cs, comp = comps_of()

main = set(cs[0]); drop = sum(len(c) for c in cs[1:])
E = [x for x in E if x[0] in main]
print(f'componenti: {n0} -> {len(cs)} (nodi isolati scartati: {drop}) | ponti aggiunti {len(gaps)}: max {max(gaps):.2f} m, oltre 1.5 m: {[g for g in gaps if g > 1.5]}')
# 4) erogatori: calata dal tubo più vicino
sn = []; far = []
for sp in spr:
    d, k, t, q = nearest_on_edges(sp, lambda a: a in main)
    m = tap(k, t, q); nodes.append(sp); E.append((m, len(nodes) - 1, 25)); sn.append(len(nodes) - 1)
    if d > 1.0: far.append(round(d, 2))
print('erogatori', len(spr), '| calate oltre 1 m:', far)
# 5) albero dall'alimentazione: sorgente = estremo libero di diametro massimo più vicino alla vasca
pump = centers('Gruppo#14')[0]  # il cubo rosso del gruppo di pompaggio
srcn = min(set(x for e_ in E for x in e_[:2]), key=lambda i: np.linalg.norm(nodes[i] - pump))
adj = collections.defaultdict(list)
for a, b, dn in E: adj[a].append((b, dn)); adj[b].append((a, dn))
# albero = cammini di minima resistenza idraulica (l'acqua preferisce i tubi grossi); DN ignoto vale 65 per l'instradamento
import heapq
parent = {}; pdn = {}; order = []; best = {srcn: 0.0}; hq = [(0.0, srcn, -1, 100)]
while hq:
    c, x, par, dn = heapq.heappop(hq)
    if x in parent: continue
    parent[x] = par; pdn[x] = dn; order.append(x)
    for y, d in adj[x]:
        if y in parent: continue
        w = c + float(np.linalg.norm(nodes[x] - nodes[y])) / (d or 65) ** 4.87 * 1e9
        if w < best.get(y, 1e99): best[y] = w; heapq.heappush(hq, (w, y, x, d))
# tratti a linea senza diametro: almeno grande quanto il tubo più grosso che alimentano
kids = collections.defaultdict(list)
for n in order:
    if parent[n] >= 0: kids[parent[n]].append(n)
sub = {}
for n in reversed(order): sub[n] = max([pdn[k] or sub[k] for k in kids[n]] or [0])
for n in order:
    if pdn[n] == 0: pdn[n] = sub[n] or (pdn[parent[n]] if parent[n] >= 0 else 25) or 25
print('pompa', pump.round(2), 'sorgente', nodes[srcn].round(2), '| nodi raggiunti', len(order), '/', len(nodes), '| anelli chiusi', len(E) - (len(nodes) - 1))
idx = {n: i for i, n in enumerate(order)}
sset = set(sn)
fz = [(n, float(c[2])) for n, c in floors]
bydn = collections.Counter()
out = []
for n in order:
    p = nodes[n]; par = parent[n]
    if par >= 0: bydn[pdn[n]] += float(np.linalg.norm(p - nodes[par]))
    out.append([round(float(p[0]), 3), round(float(p[1]), 3), round(float(p[2]), 3), idx[par] if par >= 0 else -1, pdn[n], 1 if n in sset else 2 if frozenset((n, par)) in inferred else 0])
print('lunghezze per DN (m):', {k: round(v, 1) for k, v in sorted(bydn.items())}, 'tot', round(sum(bydn.values()), 1))
print('tratti dedotti (non modellati): %d, %.1f m' % (len(inferred), sum(np.linalg.norm(nodes[a] - nodes[b]) for a, b in map(tuple, inferred))))
json.dump({'unit': 'm, z in alto (assi SketchUp)', 'cols': 'x y z padre DN tipo(0 tubo, 1 erogatore, 2 tratto dedotto)', 'nodes': out, 'pump': pump.round(3).tolist(), 'floors': [[re.sub(r'#\d+$', '', n).replace('PIABO', 'PIANO'), round(z, 3)] for n, z in fz],
           'tank': [tank[0].round(3).tolist(), tank[1].round(3).tolist()], 'valves': [c.round(3).tolist() for c in centers('Robinet#2')]}, open(dst, 'w'))
print('scritto', dst)
