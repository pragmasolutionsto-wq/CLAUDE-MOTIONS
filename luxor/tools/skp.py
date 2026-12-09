"""Lettore minimale del formato SketchUp 2021+ (model.dat = albero TLV: tag u16, len u32, payload)."""
import struct
LEAF = {0x05de,0x09c5,0x0bb9,0x0bba,0x0bbb,0x0dad,0x1966,0x1967,0x1968,0x138e,0x157d,0x157e,0x07d1,0x07d2,0x07d3,0x4c2d,0x13a0,0x0fa1,0x0fa2,0x4a39,0x4a3a,0x4a3b,0x4a3c}
class N:
    __slots__ = ('tag', 'raw', 'kids')
    def __init__(s, tag, raw, kids): s.tag, s.raw, s.kids = tag, raw, kids
    def all(s, tag): return [k for k in (s.kids or []) if k.tag == tag]
    def one(s, tag):
        for k in (s.kids or []):
            if k.tag == tag: return k
        return None
    def path(s, *tags):
        n = s
        for t in tags:
            n = n.one(t) if n else None
        return n
    def f64(s): return struct.unpack('<%dd' % (len(s.raw) // 8), s.raw[:len(s.raw) // 8 * 8])
    def id(s): return leb(s.raw)[0] if s.raw else None
    def str(s):
        try: return s.raw.decode('utf-8')
        except Exception: return s.raw.decode('latin1')
def leb(b, p=0):
    v = 0; sh = 0
    while True:
        c = b[p]; p += 1; v |= (c & 0x7f) << sh; sh += 7
        if c < 0x80: return v, p
def parse(b, s, e):
    out = []; p = s
    while p < e:
        if p + 6 > e: return None
        tag, ln = struct.unpack_from('<HI', b, p)
        if p + 6 + ln > e: return None
        out.append((tag, p + 6, p + 6 + ln)); p += 6 + ln
    return out
def build(b, s, e):
    r = parse(b, s, e)
    if r is None: return None
    out = []
    for tag, a, c in r:
        kids = None
        if tag not in LEAF and c - a >= 6: kids = build(b, a, c)
        out.append(N(tag, b[a:c], kids))
    return out
def load(path):
    b = open(path, 'rb').read()
    return build(b, 0, len(b))[0]
def eid(n):
    """id dell'entità: 0x07d0/0x05dc/0x05de oppure 0x05dc/0x05de"""
    x = n.path(0x07d0, 0x05dc, 0x05de) or n.path(0x05dc, 0x05de)
    return x.id() if x else None
