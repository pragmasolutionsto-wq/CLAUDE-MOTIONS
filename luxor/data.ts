// Modello dell'impianto sprinkler Hotel Luxor.
// GEOMETRIA: ricostruita a occhio dal video originale (quote di piano lette dal video), NON dal modello reale.
// IDRAULICA: calcolo dimostrativo (Hazen-Williams su rete ad albero). I numeri NON sono quelli della relazione Namirial.
// Quando arrivano i dati veri: compilare REALE qui sotto e mettere DEMO = false.
import {rnd} from './util';

export const DEMO = true;

export const INFO = {
  building: 'HOTEL LUXOR',
  owner: 'Soc. Turistica Hotel S.p.A.',
  studio: 'Studio Arch. Wajdy Haddad',
  tool: 'Namirial Sprinkler',
  norm: 'UNI EN 12845',
  contacts: '', // es. 'tel · email · sito' — vuoto = riga omessa
};

// Valori ufficiali della relazione: se presenti sovrascrivono quelli calcolati (stesse chiavi di RES).
export const REALE: Partial<Results> = {};

export type Results = {
  nFloors: number; nSpr: number; pipeM: number; geoM: number;
  hazard: string; density: number; area: number; K: number; nOpen: number;
  qReq: number; pReq: number; pMin: number; qMinSpr: number;
  pGeo: number; pFric: number;
  qAvail: number; pAvail: number; pump0: number;
  tankReq: number; tankAvail: number; minutes: number;
};

export const FLOORS = [
  {id: 'S2', name: 'Piano interrato S2', y: -7.88},
  {id: 'S1', name: 'Piano interrato S1', y: -3.95},
  {id: 'PT', name: 'Piano terra', y: 0},
  {id: 'P1', name: 'Piano 1', y: 4.52},
  {id: 'P2', name: 'Piano 2', y: 7.77},
  {id: 'P3', name: 'Piano 3', y: 11.02},
  {id: 'P4', name: 'Piano 4', y: 14.27},
  {id: 'P5', name: 'Piano 5', y: 17.52},
  {id: 'P6', name: 'Piano 6', y: 20.77},
  {id: 'P7', name: 'Piano 7', y: 24.02},
  {id: 'P8', name: 'Piano 8', y: 27.07},
];
export const NF = FLOORS.length;
export const FOOT = {x0: 0, x1: 44, z0: 0, z1: 16};
export const TANK = {x0: -16, x1: -5, z0: 4, z1: 12, h: 3.2};
export const PIPE_H = 2.9; // quota tubazioni sopra il pavimento
const YB = FLOORS[0].y;

export type Kind = 'tank' | 'pump' | 'riser' | 'main' | 'branch' | 'spr';
export type Node = {
  id: number; x: number; y: number; z: number; floor: number; parent: number;
  dn: number; len: number; kind: Kind; dist: number; open: boolean;
  q: number; // portata nel tratto verso il nodo [L/min]
  p: number; // pressione al nodo [bar]
  tag: string;
};

// [n. punti sul collettore, erogatori lato nord, lato sud]
const LAYOUT: [number, number, number][] = [
  [3, 1, 1], [6, 2, 1], [11, 2, 1], [11, 2, 1],
  [11, 1, 1], [11, 1, 1], [11, 1, 1], [11, 1, 1], [11, 1, 1], [11, 1, 1],
  [4, 1, 1],
];
const STEP = 3.6;
const RISER = {x: 2, z: 8};

export const NODES: Node[] = [];
const add = (n: Omit<Node, 'id' | 'dist' | 'q' | 'p' | 'len' | 'open' | 'tag'> & {tag?: string}) => {
  const par = NODES[n.parent];
  const len = par ? Math.abs(n.x - par.x) + Math.abs(n.y - par.y) + Math.abs(n.z - par.z) : 0;
  NODES.push({...n, id: NODES.length, len, dist: par ? par.dist + len : 0, q: 0, p: 0, open: false, tag: n.tag ?? ''});
  return NODES.length - 1;
};

const r = rnd(7);
const tank = add({x: TANK.x1, y: YB + 0.7, z: 8, floor: 0, parent: -1, dn: 100, kind: 'tank'});
export const PUMP = add({x: -1.8, y: YB + 0.7, z: 8, floor: 0, parent: tank, dn: 100, kind: 'pump'});
let riser = add({x: RISER.x, y: YB + 0.7, z: RISER.z, floor: 0, parent: PUMP, dn: 100, kind: 'riser'});
FLOORS.forEach((f, fi) => {
  riser = add({x: RISER.x, y: f.y + PIPE_H, z: RISER.z, floor: fi, parent: riser, dn: fi <= 3 ? 100 : 80, kind: 'riser'});
  const [nm, nN, nS] = LAYOUT[fi];
  let main = riser;
  let k = 0;
  for (let i = 0; i < nm; i++) {
    main = add({x: RISER.x + STEP * (i + 1), y: f.y + PIPE_H, z: RISER.z, floor: fi, parent: main, dn: i < nm / 2 ? 65 : 50, kind: 'main'});
    for (const [side, cnt] of [[1, nN], [-1, nS]] as const) {
      let b = main;
      for (let j = 0; j < cnt; j++) {
        const z = RISER.z + side * (2.4 + 3.3 * j + (r() - 0.5) * 0.5);
        b = add({x: NODES[main].x, y: f.y + PIPE_H, z, floor: fi, parent: b, dn: j < cnt - 1 ? 32 : 25, kind: 'spr', tag: `${f.id}-${String(++k).padStart(2, '0')}`});
      }
    }
  }
});

export const SPR = NODES.filter((n) => n.kind === 'spr');
export const sprOfFloor = (fi: number) => SPR.filter((n) => n.floor === fi);

// ---- idraulica dimostrativa ----
const DI: Record<number, number> = {25: 27.3, 32: 36.0, 40: 41.9, 50: 53.1, 65: 68.9, 80: 80.9, 100: 105.3};
const C = 120, KF = 80, EQ = 1.25; // EQ: maggiorazione per lunghezze equivalenti
const DENS = 5, AREA = 72, A_SPR = 12; // OH1: 5 mm/min su 72 m², 12 m² per erogatore
const N_OPEN = AREA / A_SPR;
const P_MIN = Math.pow((DENS * A_SPR) / KF, 2);
const hw = (q: number, dn: number, len: number) => (6.05e5 * Math.pow(q, 1.85) * len * EQ) / (Math.pow(C, 1.85) * Math.pow(DI[dn], 4.87));

// area operativa più sfavorita: gli N erogatori idraulicamente più lontani dell'ultimo piano
const top = sprOfFloor(NF - 1).sort((a, b) => b.dist - a.dist).slice(0, N_OPEN);
top.forEach((n) => (n.open = true));
export const OPEN = top.sort((a, b) => a.x - b.x || a.z - b.z);

const solve = (pSrc: number) => {
  const q = NODES.map((n) => (n.open ? 60 : 0));
  const p = NODES.map(() => 0);
  let Q = q.slice();
  for (let it = 0; it < 80; it++) {
    Q = q.slice();
    for (let i = NODES.length - 1; i > 0; i--) Q[NODES[i].parent] += Q[i];
    p[0] = 0.25; p[PUMP] = pSrc;
    for (let i = PUMP + 1; i < NODES.length; i++) {
      const n = NODES[i], a = NODES[n.parent];
      p[i] = p[n.parent] - hw(Q[i], n.dn, n.len) - 0.0981 * (n.y - a.y);
    }
    for (let i = 0; i < NODES.length; i++) if (NODES[i].open) q[i] = 0.5 * q[i] + 0.5 * KF * Math.sqrt(Math.max(p[i], 0));
  }
  return {p, Q, pMin: Math.min(...OPEN.map((n) => p[n.id]))};
};
let lo = 1, hi = 20;
for (let i = 0; i < 50; i++) {
  const m = (lo + hi) / 2;
  if (solve(m).pMin < P_MIN) lo = m; else hi = m;
}
const sol = solve(hi);
NODES.forEach((n, i) => { n.p = sol.p[i]; n.q = sol.Q[i]; });

// percorso critico: dalla pompa all'erogatore più sfavorito
export const WORST = OPEN.reduce((a, b) => (a.p < b.p ? a : b));
export const CRIT = new Set<number>();
for (let i = WORST.id; i >= 0; i = NODES[i].parent) CRIT.add(i);
export const FLOWING = new Set(NODES.filter((n) => n.q > 0).map((n) => n.id));

const qReq = sol.Q[PUMP];
const pReq = hi;
const pGeo = 0.0981 * (WORST.y - NODES[PUMP].y);
const pAvail = Math.round(pReq * 1.17 * 10) / 10;
const calc: Results = {
  nFloors: NF, nSpr: SPR.length,
  pipeM: Math.round(NODES.reduce((s, n) => s + n.len, 0) / 10) * 10,
  geoM: WORST.y - NODES[PUMP].y,
  hazard: 'OH1', density: DENS, area: AREA, K: KF, nOpen: N_OPEN,
  qReq, pReq, pMin: sol.pMin, qMinSpr: KF * Math.sqrt(sol.pMin),
  pGeo, pFric: pReq - pGeo - sol.pMin,
  qAvail: Math.ceil((qReq * 1.45) / 50) * 50, pAvail, pump0: Math.round(pAvail * 1.13 * 10) / 10,
  minutes: 60, tankReq: (qReq * 60) / 1000,
  tankAvail: Math.round((TANK.x1 - TANK.x0) * (TANK.z1 - TANK.z0) * 0.55),
};
export const RES: Results = {...calc, ...REALE};
// curva pompa P(Q) = pump0 - c·Q², passante per (qReq, pAvail)
export const pumpCurve = (q: number) => RES.pump0 - ((RES.pump0 - RES.pAvail) / (RES.qReq * RES.qReq)) * q * q;
export const OK = RES.pAvail >= RES.pReq && RES.qAvail >= RES.qReq && RES.tankAvail >= RES.tankReq;
export const MARGIN = RES.pAvail / RES.pReq - 1;
export const MAXDIST = Math.max(...NODES.map((n) => n.dist));
export const P_RANGE: [number, number] = [0.5, Math.ceil(RES.pReq)];
