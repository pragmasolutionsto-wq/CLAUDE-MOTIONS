// Legge i modelli .bin compressi con scripts/comprimi3d.py (usato da occhi3d.ts e riusabile per nuovi motori).
type Parte = { pos: Float32Array; idx: Uint16Array; ao: Uint8Array; c?: Uint8Array };
export type Dati = { perni: Record<string, number[]>; parti: Record<string, Parte> };
const cache = new Map<string, Promise<Dati>>();
const scarica = (url: string): Promise<Dati> => ( fetch(url).then((r) => { if (!r.ok) throw new Error('modello'); return new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }).then((buf) => {
  // formato di scripts/comprimi3d.py: byte bassi e alti separati, differenze tra vicini
  const n = new DataView(buf).getUint32(0, true); const h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); const B = new Uint8Array(buf, 4 + n); const parti: Dati['parti'] = {}; let o = 0; const M = 2 ** h.bit - 1;
  const u16 = (m: number, f: (v: number, i: number) => void) => { for (let i = 0; i < m; i++) f(B[o + i] | (B[o + m + i] << 8), i); o += 2 * m; };
  const u8 = (m: number) => { const r = new Uint8Array(m); let v = 0; for (let i = 0; i < m; i++) r[i] = v = (v + B[o + i]) & 255; o += m; return r; };
  for (const [k, p] of Object.entries(h.parti as Record<string, any>)) {
    const pos = new Float32Array(p.nv * 3), idx = new Uint16Array(p.ni);
    for (let j = 0; j < 3; j++) { let v = 0; const e = (p.mx[j] - p.mn[j]) / M; u16(p.nv, (d, i) => { v += d & 1 ? -(d + 1) / 2 : d / 2; pos[i * 3 + j] = p.mn[j] + v * e; }); }
    let alto = 0; u16(p.ni, (d, i) => { const v = alto - d; idx[i] = v; if (v >= alto) alto = v + 1; });
    const ao = u8(p.nv); parti[k] = { pos, idx, ao, c: p.c === undefined ? undefined : u8(p.nv) };
  }
  return { perni: h.perni, parti };
}));
export const carica = (url: string) => { if (!cache.has(url)) cache.set(url, scarica(url)); return cache.get(url)!; };
