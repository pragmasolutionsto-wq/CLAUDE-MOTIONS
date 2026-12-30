// Gesti sportivi per atleta.ts: fotogrammi chiave in gradi, interpolati con una curva morbida. Destro di mano e di piede.
import { ZERO, type Posa, type Palla, type Atleta, Vector3 } from './atleta';
type Q = [number, Partial<Posa>];
/** Dove sta la palla: 'm' tra le mani, 'r'/'l' in una mano, oppure un punto; il quarto numero è l'arco. */
type B = [number, 'm' | 'r' | 'l' | number[], number?];
export type Gesto = { q: Q[]; b?: B[]; tipo: number; r: number; pini?: [number, number, 'l' | 'r', number, number][]; giri?: number; ciclo?: boolean };
const mix = (a: number, b: number, t: number) => a + (b - a) * t, liscia = (t: number) => t * t * (3 - 2 * t), stretto = (t: number) => Math.min(1, Math.max(0, t));
const cache = new WeakMap<Gesto, Record<string, [number, number][]>>();
const tracce = (g: Gesto) => { let c = cache.get(g); if (!c) { c = {}; for (const [t, p] of g.q) for (const [k, v] of Object.entries(p)) (c[k] ??= []).push([t, v as number]); cache.set(g, c); } return c; };
/** Curva di Hermite con pendenze limitate: niente rimbalzi oltre i valori chiave. */
const curva = (a: [number, number][], t: number, ciclo = false) => {
  const n = a.length; if (n === 1) return a[0][1]; if (!ciclo) { if (t <= a[0][0]) return a[0][1]; if (t >= a[n - 1][0]) return a[n - 1][1]; } let i = 0; while (i < n - 2 && t > a[i + 1][0]) i++;
  const [x0, y0] = a[i], [x1, y1] = a[i + 1], h = x1 - x0, d = (y1 - y0) / h; const pr = i > 0 ? a[i - 1] : ciclo ? [a[n - 2][0] - 1, a[n - 2][1]] : null, su = i < n - 2 ? a[i + 2] : ciclo ? [a[1][0] + 1, a[1][1]] : null;
  const dp = pr ? (y0 - pr[1]) / (x0 - pr[0]) : 0, ds = su ? (su[1] - y1) / (su[0] - x1) : 0; const m0 = pr && dp * d > 0 ? (2 * dp * d) / (dp + d) : 0, m1 = su && ds * d > 0 ? (2 * ds * d) / (ds + d) : 0;
  const u = (t - x0) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * y0 + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * y1 + (u3 - u2) * h * m1;
};
export const posa = (g: Gesto, t: number, extra: Partial<Posa> = {}): Posa => { const P = { ...ZERO }; for (const [k, a] of Object.entries(tracce(g))) P[k] = curva(a, t, g.ciclo); return Object.assign(P, extra) as Posa; };
export const pino = (g: Gesto, t: number) => { for (const [a, b, l, x, z] of g.pini ?? []) if (t >= a && t <= b) return { l, x, z, k: 1 }; return null; };
/** Da chiamare dopo A.metti(): la palla segue le mani. */
export const palla = (A: Atleta, g: Gesto, t: number): Palla | null => {
  if (!g.b) return null; const dove = (x: B[1]) => { if (Array.isArray(x)) return new Vector3(x[0], x[1], x[2]); if (x === 'm') { const a = A.mano('l'), b = A.mano('r'); return a.add(b).multiplyScalar(0.5); } const p = A.mano(x), d = A.punto('man_' + x, [(x === 'l' ? 1 : -1) * 2.72, 7.95, 1.0 + g.r * 1.12]); return d; };
  const b = g.b; let i = 0; while (i < b.length - 2 && t > b[i + 1][0]) i++; const u = stretto((t - b[i][0]) / (b[i + 1][0] - b[i][0])), p = dove(b[i][1]).lerp(dove(b[i + 1][1]), b[i + 1][2] !== undefined ? u : liscia(u)); const h = b[i + 1][2] ?? 0; p.y += 4 * h * u * (1 - u);
  const a = t * (g.giri ?? 6); return { x: p.x, y: Math.max(g.r, p.y), z: p.z, r: g.r, tipo: g.tipo, rx: -a, ry: 0.6, rz: 0.4 };
};
const su = (o: Partial<Posa>) => o;
const due = (o: Record<string, number>): Partial<Posa> => Object.fromEntries(Object.entries(o).flatMap(([k, v]) => [[k + 'L', v], [k + 'R', v]]));

export const TIRO: Gesto = { tipo: 1, r: 1.2, giri: -7,
  q: [
    [0, { y: 0, fl: 8, inc: 4, nf: -8, ...due({ an: 22, gi: 34, ca: 14, aa: 6, ar: 4, el: 34, pi: 18, go: 98, pr: 80, ro: -18, po: 0, va: 0, di: 0 }) }],
    [0.24, { y: 0, fl: 20, inc: 16, nf: -26, ...due({ an: 78, gi: 88, ca: 30, el: 26, go: 92, po: 0, va: 0 }) }],
    [0.42, { y: 0, fl: 0, inc: 2, nf: -8, ...due({ an: 8, gi: 10, ca: -26, di: 28 }), elR: 104, piR: 12, goR: 118, prR: 150, roR: 6, poR: -58, elL: 104, piL: 6, goL: 104, prL: 80, roL: -20, poL: -8 }],
    [0.56, { y: 4.2, fl: -4, inc: 0, nf: -4, ...due({ an: 2, gi: 8, ca: -38, di: 6 }), elR: 138, piR: 12, goR: 52, prR: 150, poR: -54, elL: 124, piL: 2, goL: 84, prL: 86, poL: -4 }],
    [0.62, { y: 4.0, elR: 152, goR: 6, poR: 52, elL: 132, goL: 58 }],
    [0.78, { y: 0, fl: 6, inc: 4, nf: 0, ...due({ an: 24, gi: 22, ca: -20, di: 6, va: 0 }), elR: 140, goR: 8, poR: 56, elL: 96, goL: 50 }],
    [0.88, { y: 0, fl: 20, inc: 16, nf: -14, ...due({ an: 66, gi: 74, ca: 26, di: 0 }), vaL: -13, vaR: 0, arL: -16, arR: 4, elR: 84, goR: 40, poR: 20, elL: 60, piL: 40, goL: 50 }],
    [1, { y: 0, fl: 6, inc: 4, nf: 0, ...due({ an: 18, gi: 26, ca: 10, va: 0, ar: 4, el: 30, pi: 40, go: 40, pr: 80, po: 0 }) }],
  ],
  b: [[0, 'm'], [0.42, 'm'], [0.6, 'm'], [0.63, 'r'], [1, [-1.2, 26, 34], 5]] };

const M = (o: Partial<Posa>) => { const r: Partial<Posa> = {}; for (const [k, v] of Object.entries(o)) { if (k.endsWith('L')) r[k.slice(0, -1) + 'R'] = v; else if (k.endsWith('R')) r[k.slice(0, -1) + 'L'] = v; else r[k] = ['giro', 'rol', 'lt', 'tw', 'nt', 'x'].includes(k) ? -(v as number) : v; } return r; };
const c1: Partial<Posa> = { y: 0, inc: 9, fl: 6, nf: -10, tw: -14, giro: 5, rol: 2, anL: 34, giL: 24, caL: 6, diL: 0, anR: -4, giR: 96, caR: -28, elL: -44, piL: 8, goL: 78, prL: 70, elR: 58, piR: 14, goR: 96, prR: 90 };
const c2: Partial<Posa> = { y: 0, inc: 10, fl: 6, nf: -10, tw: 4, giro: 0, rol: 4, anL: 6, giL: 34, caL: 22, diL: 0, anR: 52, giR: 122, caR: -6, elL: 6, piL: 8, goL: 84, prL: 80, elR: 6, piR: 10, goR: 84, prR: 80 };
const c3: Partial<Posa> = { y: 0, inc: 11, fl: 5, nf: -10, tw: 16, giro: -6, rol: 2, anL: -20, giL: 10, caL: -22, diL: 34, anR: 86, giR: 96, caR: 8, elL: 60, piL: 14, goL: 98, prL: 90, elR: -46, piR: 8, goR: 76, prR: 70 };
const c4: Partial<Posa> = { y: 0.9, inc: 10, fl: 5, nf: -10, tw: 12, giro: -5, rol: 0, anL: -14, giL: 54, caL: -34, diL: 8, anR: 74, giR: 34, caR: 6, elL: 62, piL: 14, goL: 98, prL: 90, elR: -44, piR: 8, goR: 76, prR: 70 };
export const SCATTO: Gesto = { tipo: 2, r: 1.1, ciclo: true, q: [[0, c1], [0.12, c2], [0.3, c3], [0.42, c4], [0.5, M(c1)], [0.62, M(c2)], [0.8, M(c3)], [0.92, M(c4)], [1, c1]] };

export const CALCIO: Gesto = { tipo: 2, r: 1.1, giri: -9,
  q: [
    [0, { y: 0, x: 0, z: -7.5, giro: 24, inc: 8, fl: 6, nf: -6, tw: 0, rol: 0, lt: 0, anL: 48, giL: 58, caL: 4, aaL: 2, vaL: 0, anR: -12, giR: 30, caR: -22, diR: 24, aaR: 4, arR: 0, elL: -10, piL: 50, goL: 50, prL: 60, elR: 24, piR: 30, goR: 60, prR: 60 }],
    [0.26, { z: -3.4, giro: 34, inc: 2, fl: 2, tw: -18, rol: -6, anL: 38, giL: 16, caL: 6, aaL: 8, anR: -26, giR: 62, caR: -34, diR: 0, aaR: 12, elL: 78, piL: 84, goL: 24, elR: -34, piR: 40, goR: 34 }],
    [0.42, { z: -1.7, giro: 26, inc: -6, fl: 4, tw: -26, rol: -12, lt: 4, anL: 18, giL: 32, caL: 16, aaL: 12, anR: -30, giR: 104, caR: -36, aaR: 18, arR: 8, elL: 96, piL: 86, goL: 16, elR: -40, piR: 44, goR: 26 }],
    [0.55, { z: -1.1, giro: 2, inc: -8, fl: 14, tw: 4, rol: -14, lt: 6, anL: 8, giL: 28, caL: 14, aaL: 14, anR: 28, giR: 38, caR: -38, aaR: 12, arR: 18, elL: 80, piL: 60, goL: 22, elR: -20, piR: 60, goR: 20 }],
    [0.68, { z: -0.7, giro: -18, inc: -10, fl: 24, tw: 16, rol: -10, anL: 4, giL: 18, caL: 4, diL: 0, aaL: 12, anR: 84, giR: 10, caR: -30, aaR: 2, arR: 12, elL: 46, piL: 26, goL: 38, elR: 20, piR: 84, goR: 18 }],
    [0.84, { z: 0.6, giro: -20, inc: -2, fl: 14, tw: 8, rol: -4, anL: 0, giL: 14, caL: -8, diL: 14, aaL: 6, anR: 58, giR: 34, caR: -12, elL: 24, goL: 44, elR: 30, piR: 70, goR: 30 }],
    [1, { z: 2.6, giro: -8, inc: 4, fl: 6, tw: 0, rol: 0, lt: 0, anL: -12, giL: 28, caL: -18, diL: 22, aaL: 2, anR: 26, giR: 20, caR: 6, aaR: 2, arR: 0, elL: 14, piL: 50, goL: 50, elR: 14, piR: 50, goR: 50 }],
  ],
  pini: [[0.26, 0.8, 'l', 1.9, -0.6]], b: [[0, [-1.1, 1.1, 1.7]], [0.545, [-1.1, 1.1, 1.7]], [1, [1.5, 9, 48], 3]] };

export const SCHIACCIATA: Gesto = { tipo: 0, r: 1.05, giri: 9,
  q: [
    [0, { y: 0, z: -4, giro: -16, inc: 22, fl: 22, nf: -34, tw: 0, ...due({ an: 78, gi: 84, ca: 28, aa: 5 }), ...due({ el: -58, pi: 14, go: 12, pr: 60, ro: 0, po: 0, di: 0 }) }],
    [0.2, { y: 0, z: -2.6, giro: -22, inc: 4, fl: -4, nf: -14, ...due({ an: 4, gi: 8, ca: -32, di: 30 }), elL: 108, piL: 8, goL: 24, elR: 92, piR: 14, goR: 42 }],
    [0.4, { y: 6.2, z: -1, giro: -40, inc: -4, fl: -20, nf: -4, tw: -20, lt: 0, anL: -8, giL: 58, caL: -34, anR: -16, giR: 74, caR: -34, ...due({ di: 0 }), elL: 146, piL: 18, goL: 14, prL: 90, elR: 96, piR: 98, goR: 112, roR: -62, prR: 90, poR: -20 }],
    [0.52, { y: 6.9, z: 0, giro: -8, inc: 0, fl: 0, nf: -4, tw: 6, lt: 10, anL: 16, giL: 44, anR: 6, giR: 52, elL: 96, piL: 24, goL: 34, elR: 160, piR: 34, goR: 14, roR: -40, prR: 150, poR: 0 }],
    [0.6, { y: 6.2, z: 0.6, giro: 12, inc: 6, fl: 22, tw: 14, lt: 6, anL: 34, giL: 30, anR: 34, giR: 32, elL: 40, goL: 60, elR: 116, piR: 4, goR: 12, roR: 10, prR: 150, poR: 38 }],
    [0.8, { y: 0, z: 2, giro: 8, inc: 8, fl: 16, tw: 4, lt: 0, nf: -6, ...due({ an: 30, gi: 26, ca: -16 }), elL: 32, piL: 60, goL: 50, elR: 34, piR: -10, goR: 30, poR: 10 }],
    [0.9, { y: 0, z: 2.4, inc: 16, fl: 22, nf: -18, ...due({ an: 68, gi: 78, ca: 26 }), elR: 26, piR: 40, goR: 50, elL: 30 }],
    [1, { y: 0, z: 2.6, giro: 0, inc: 6, fl: 8, nf: -4, ...due({ an: 26, gi: 32, ca: 12, el: 24, pi: 40, go: 50, pr: 70, po: 0 }) }],
  ],
  b: [[0, [-1.6, 17, 6]], [0.5, [-2.1, 27.0, 1.6], 4], [0.53, [-2.1, 27.0, 1.7]], [1, [1, 3, 60], 0]] };

export const RACCOLTA: Gesto = { tipo: 1, r: 1.2, giri: 0,
  q: [
    [0, { y: 0, fl: 0, inc: 0, nf: 0, ...due({ an: 2, gi: 4, ca: 2, aa: 5, ar: 4, el: 6, pi: 40, go: 14, pr: 80 }) }],
    [0.4, { fl: 62, inc: 54, nf: -20, ...due({ an: 40, gi: 14, ca: 0, el: 66, pi: 6, go: 6, pr: 80, ro: -14 }) }],
    [0.55, { fl: 66, inc: 58, nf: -24, ...due({ an: 42, gi: 16, ca: 0, el: 70, pi: 2, go: 8, pr: 80, ro: -16 }) }],
    [1, { fl: 4, inc: 2, nf: -4, ...due({ an: 6, gi: 10, ca: 4, el: 30, pi: 12, go: 92, pr: 80, ro: -18 }) }],
  ],
  b: [[0, [0, 1.2, 4.4]], [0.5, [0, 1.2, 4.4]], [0.6, 'm'], [1, 'm']] };
/** Atterraggio sul bordo esterno del piede destro: la storta. */
export const STORTA: Gesto = { tipo: 1, r: 1.2, giri: 3,
  q: [
    [0, { y: 4, z: 0, fl: 4, inc: 2, rol: 0, nf: -6, lt: 0, anR: 14, giR: 18, caR: -26, inR: 6, arR: 6, aaR: 6, anL: 22, giL: 44, caL: -20, aaL: 6, elR: 96, piR: 40, goR: 44, elL: 84, piL: 50, goL: 50, ...due({ pr: 80, po: 0, di: 0, ro: 0 }) }],
    [0.4, { y: 0, rol: 0, anR: 14, giR: 14, caR: -26, inR: 20, anL: 34, giL: 58 }],
    [0.56, { y: 0, fl: 14, inc: 4, rol: 7, lt: -8, anR: 30, giR: 38, caR: -14, inR: 40, aaR: 14, anL: 46, giL: 76, caL: -10, elR: 70, piR: 84, goR: 26, elL: 92, piL: 84, goL: 30 }],
    [0.72, { fl: 26, inc: 12, rol: 5, anR: 44, giR: 58, caR: 4, inR: 26, anL: 52, giL: 80 }],
    [1, { y: 0, fl: 30, inc: 16, rol: 2, lt: 0, nf: -20, anR: 40, giR: 46, caR: 6, inR: 4, aaR: 6, anL: 64, giL: 92, caL: -16, elR: 44, piR: 30, goR: 40, elL: 44, piL: 30, goL: 40 }],
  ],
  b: [[0, [2.4, 24, 6]], [0.6, [4.4, 1.2, 9]], [1, [6, 1.2, 14], 2]] };
/** Passo lento, un ciclo. */
const p1: Partial<Posa> = { y: 0, inc: 2, fl: 2, tw: -5, giro: 4, rol: 0, anL: 26, giL: 6, caL: 4, inL: 0, diL: 0, anR: -10, giR: 26, caR: -14, diR: 26, aaL: 2, aaR: 2, elL: -16, piL: 10, goL: 18, elR: 20, piR: 14, goR: 28, prL: 80, prR: 80 };
const p2: Partial<Posa> = { y: 0, inc: 2, fl: 2, tw: 0, giro: 0, rol: 3, anL: 12, giL: 14, caL: 6, diL: 0, anR: 14, giR: 56, caR: -4, diR: 0, elL: 2, goL: 20, elR: 4, goR: 22 };
const p3: Partial<Posa> = { y: 0, inc: 2, fl: 2, tw: 4, giro: -3, rol: 1, anL: -4, giL: 6, caL: 10, diL: 4, anR: 34, giR: 30, caR: 4, diR: 0, elL: 16, goL: 26, elR: -12, goR: 18 };
export const PASSO: Gesto = { tipo: 0, r: 1, ciclo: true, q: [[0, p1], [0.17, p2], [0.36, p3], [0.5, M(p1)], [0.67, M(p2)], [0.86, M(p3)], [1, p1]] };
/** Salto in lungo su una gamba (sinistra); per la destra si usa specchia(). */
export const SALTO: Gesto = { tipo: 1, r: 0, q: [
  [0, { y: 0, inc: 10, fl: 10, nf: -14, anL: 40, giL: 52, caL: 22, diL: 0, anR: 10, giR: 86, caR: -10, ...due({ el: -40, pi: 14, go: 20, pr: 60, aa: 3 }) }],
  [0.3, { y: 0, inc: 24, fl: 4, anL: -12, giL: 10, caL: -30, diL: 34, anR: 58, giR: 84, ...due({ el: 84, pi: 24, go: 30 }) }],
  [0.5, { y: 2.2, inc: 10, fl: 12, anL: 44, giL: 50, caL: -6, diL: 0, anR: 26, giR: 80, ...due({ el: 96, pi: 40, go: 24 }) }],
  [0.7, { y: 0, inc: 4, fl: 16, anL: 54, giL: 24, caL: 6, anR: 12, giR: 78, ...due({ el: 72, pi: 50, go: 20 }) }],
  [0.82, { y: 0, inc: 18, fl: 24, nf: -22, anL: 74, giL: 78, caL: 30, anR: 26, giR: 84, ...due({ el: 66, pi: 56, go: 24 }) }],
  [1, { y: 0, inc: 6, fl: 8, nf: -8, anL: 26, giL: 32, caL: 12, anR: 14, giR: 74, ...due({ el: 40, pi: 64, go: 30 }) }]] };
export const specchia = (P: Posa) => ({ ...ZERO, ...M(P) }) as Posa;
export const fondi = (a: Posa, b: Posa, k: number): Posa => { if (k <= 0) return a; if (k >= 1) return b; const r: Posa = {}; for (const n of Object.keys(ZERO)) r[n] = a[n] + (b[n] - a[n]) * k; return r; };
export const GESTI = { storta: STORTA, passo: PASSO, salto: SALTO, tiro: TIRO, scatto: SCATTO, calcio: CALCIO, schiacciata: SCHIACCIATA, raccolta: RACCOLTA };
