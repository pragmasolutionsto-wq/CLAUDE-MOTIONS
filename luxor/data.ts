// Modello dell'impianto sprinkler Hotel Luxor.
// GEOMETRIA: reale, letta dal modello SketchUp dello studio con tools/extract.py -> network.json
//   (tubazioni, diametri dalle sezioni, erogatori, piani, vasca, pompa). I tratti "dedotti" sono collegamenti
//   che nel modello non sono disegnati e che l'estrattore ha chiuso in linea retta.
// IDRAULICA: calcolo DIMOSTRATIVO (Hazen-Williams su rete ad albero). I numeri NON sono quelli della relazione Namirial.
//   Quando arrivano i dati veri: compilare REALE qui sotto e mettere DEMO = false.
import net from './network.json';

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

// assi: SketchUp (x, y, z in alto) -> scena (x, y in alto, z) mantenendo la terna destrorsa
const cv = (p: number[]): [number, number, number] => [p[0], p[2], -p[1]];

// quota di calpestio = quota dell'etichetta di piano nel modello - 1,01 m (l'etichetta "PIANO T" sta a +1,01)
const LABEL_DZ = (net.floors as [string, number][]).find((f) => f[0] === 'PIANO T')![1];
const SHORT: Record<string, string> = {'PIANO S2': 'S2', 'PIANO S1': 'S1', 'PIANO T': 'PT'};
export const FLOORS = (net.floors as [string, number][]).map(([name, z]) => ({
  id: SHORT[name] ?? name.replace('PIANO ', 'P'),
  name: name === 'PIANO T' ? 'Piano terra' : name.startsWith('PIANO S') ? `Piano interrato ${name.slice(6)}` : `Piano ${name.slice(6)}`,
  y: Math.round((z - LABEL_DZ) * 100) / 100,
}));
export const NF = FLOORS.length;
// un tubo a soffitto appartiene al piano che ha sotto: soglia a 0,8 m sopra il calpestio
export const floorOf = (y: number) => {
  let f = 0;
  for (let i = 0; i < NF; i++) if (y > FLOORS[i].y + 0.8) f = i;
  return f;
};

export type Kind = 'pump' | 'pipe' | 'spr';
export type Node = {
  id: number; x: number; y: number; z: number; floor: number; parent: number;
  dn: number; len: number; kind: Kind; dist: number; open: boolean; inferred: boolean;
  q: number; // portata nel tratto verso il nodo [L/min]
  p: number; // pressione al nodo [bar]
  tag: string;
};

export const NODES: Node[] = [];
const cnt: number[] = FLOORS.map(() => 0);
(net.nodes as number[][]).forEach((r, id) => {
  const [x, y, z] = cv(r);
  const par = r[3] >= 0 ? NODES[r[3]] : null;
  const len = par ? Math.hypot(x - par.x, y - par.y, z - par.z) : 0;
  const floor = floorOf(y);
  const kind: Kind = id === 0 ? 'pump' : r[5] === 1 ? 'spr' : 'pipe';
  NODES.push({
    id, x, y, z, floor, parent: r[3], dn: r[4], len, kind, dist: par ? par.dist + len : 0, open: false, inferred: r[5] === 2, q: 0, p: 0,
    tag: kind === 'spr' ? `${FLOORS[floor].id}-${String(++cnt[floor]).padStart(2, '0')}` : '',
  });
});
export const PUMP = 0;
export const PUMP_POS = cv(net.pump);
const [t0, t1] = [cv(net.tank[0]), cv(net.tank[1])];
export const TANK = {x0: Math.min(t0[0], t1[0]), x1: Math.max(t0[0], t1[0]), y0: Math.min(t0[1], t1[1]), y1: Math.max(t0[1], t1[1]), z0: Math.min(t0[2], t1[2]), z1: Math.max(t0[2], t1[2])};
export const VALVES = (net.valves as number[][]).map(cv);
export const SPR = NODES.filter((n) => n.kind === 'spr');
export const sprOfFloor = (fi: number) => SPR.filter((n) => n.floor === fi);
// Volume dell'edificio: il modello contiene solo l'impianto, quindi l'ingombro si ricava dagli erogatori.
// Per avere una massa leggibile i livelli sono raggruppati: interrati, basamento, piani tipo, ultimo piano.
const GROUPS = [[0, 1], [2, 3], [4, 5, 6, 7, 8, 9], [10]];
export const EXTENT = FLOORS.map((_, fi) => {
  const grp = GROUPS.find((g) => g.includes(fi)) ?? [fi];
  const ns = SPR.filter((n) => grp.includes(n.floor));
  const xs = ns.map((n) => n.x), zs = ns.map((n) => n.z);
  return {x0: Math.min(...xs) - 2.2, x1: Math.max(...xs) + 2.2, z0: Math.min(...zs) - 2.2, z1: Math.max(...zs) + 2.2};
});

// ---- idraulica dimostrativa ----
const DI: Record<number, number> = {25: 27.3, 32: 36.0, 40: 41.9, 50: 53.1, 65: 68.9, 80: 80.9, 100: 105.3, 125: 130.0};
const C = 120, KF = 80, EQ = 1.25; // EQ: maggiorazione per lunghezze equivalenti
const DENS = 5, AREA = 72, A_SPR = 12; // OH1: 5 mm/min su 72 m², 12 m² per erogatore
const N_OPEN = AREA / A_SPR;
const P_MIN = Math.pow((DENS * A_SPR) / KF, 2);
const hw = (q: number, dn: number, len: number) => (6.05e5 * Math.pow(q, 1.85) * len * EQ) / (Math.pow(C, 1.85) * Math.pow(DI[dn], 4.87));

// area operativa più sfavorita (dimostrativa): piano più alto con almeno N erogatori, i N più vicini al più lontano dalla pompa
let fTop = NF - 1;
while (sprOfFloor(fTop).length < N_OPEN) fTop--;
export const FIRE_FLOOR = fTop;
const far = sprOfFloor(fTop).reduce((a, b) => (a.dist > b.dist ? a : b));
export const OPEN = sprOfFloor(fTop)
  .sort((a, b) => Math.hypot(a.x - far.x, a.z - far.z) - Math.hypot(b.x - far.x, b.z - far.z))
  .slice(0, N_OPEN);
OPEN.forEach((n) => (n.open = true));

// Diametro usato SOLO nel calcolo dimostrativo: i DN letti dal modello sulle diramazioni sono incerti (alcuni tratti
// sono semplici linee), quindi si applica un minimo in base agli erogatori serviti. Il DN mostrato a video resta quello del modello.
const fed = NODES.map((n) => (n.kind === 'spr' ? 1 : 0));
for (let i = NODES.length - 1; i > 0; i--) fed[NODES[i].parent] += fed[i];
const dnCalc = NODES.map((n, i) => Math.max(n.dn, fed[i] <= 1 ? 25 : fed[i] <= 3 ? 32 : fed[i] <= 6 ? 40 : fed[i] <= 10 ? 50 : 65));

const solve = (pSrc: number) => {
  const q: number[] = NODES.map((n) => (n.open ? 60 : 0));
  const p = NODES.map(() => 0);
  let Q = q.slice();
  for (let it = 0; it < 1500; it++) {
    Q = q.slice();
    for (let i = NODES.length - 1; i > 0; i--) Q[NODES[i].parent] += Q[i];
    p[PUMP] = pSrc;
    for (let i = 1; i < NODES.length; i++) {
      const n = NODES[i], a = NODES[n.parent];
      p[i] = p[n.parent] - hw(Q[i], dnCalc[i], n.len) - 0.0981 * (n.y - a.y);
    }
    // rilassamento lento: la rete reale ha tratti DN25 lunghi e l'iterazione diretta oscilla
    for (let i = 0; i < NODES.length; i++) if (NODES[i].open) q[i] = 0.95 * q[i] + 0.05 * KF * Math.sqrt(Math.max(p[i], 0));
  }
  return {p, Q, pMin: Math.min(...OPEN.map((n) => p[n.id]))};
};
let lo = 0.5, hi = 20;
for (let i = 0; i < 34; i++) {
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
  tankAvail: Math.round((TANK.x1 - TANK.x0) * (TANK.z1 - TANK.z0) * (TANK.y1 - TANK.y0) * 0.85),
};
export const RES: Results = {...calc, ...REALE};
// curva pompa P(Q) = pump0 - c·Q², passante per (qReq, pAvail)
export const pumpCurve = (q: number) => RES.pump0 - ((RES.pump0 - RES.pAvail) / (RES.qReq * RES.qReq)) * q * q;
export const OK = RES.pAvail >= RES.pReq && RES.qAvail >= RES.qReq && RES.tankAvail >= RES.tankReq;
export const MARGIN = RES.pAvail / RES.pReq - 1;
export const MAXDIST = Math.max(...NODES.map((n) => n.dist));
export const P_RANGE: [number, number] = [0.5, Math.ceil(RES.pReq)];
