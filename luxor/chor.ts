// Coreografia: tutto lo stato del film in funzione del tempo t [s]. Usata dal disegno (canvas) e dai testi (HUD).
import {CRIT, EXTENT, FIRE_FLOOR, FLOORS, MAXDIST, NF, NODES, OPEN, PUMP_POS, RES, TANK, WORST} from './data';
import {clamp, eIO, eO3, lerp, prog, SC} from './util';

export const W = 1920, H = 1080;
export const [T1, T2, T3, T4, T5, T6, T7, T8, TEND] = SC;
// T1 edificio · T2 impianto · T3 innesco · T4 intervento · T5 percorso acqua · T6 sessanta minuti · T7 esito · T8 chiusura

// ---- geometria di scena ----
export const CENTER: [number, number, number] = [9, 10, -10];
export const FIRE: [number, number, number] = [
  OPEN.reduce((s, n) => s + n.x, 0) / OPEN.length,
  FLOORS[FIRE_FLOOR].y,
  OPEN.reduce((s, n) => s + n.z, 0) / OPEN.length,
];
export const ROOM = {
  x0: Math.min(...OPEN.map((n) => n.x)) - 1.6, x1: Math.max(...OPEN.map((n) => n.x)) + 1.6,
  z0: Math.min(...OPEN.map((n) => n.z)) - 1.6, z1: Math.max(...OPEN.map((n) => n.z)) + 1.6,
};
// percorso critico pompa -> erogatore più sfavorito, per far viaggiare la camera con l'acqua
const PATH = [...CRIT].map((i) => NODES[i]).sort((a, b) => a.dist - b.dist);
export const PATH_LEN = WORST.dist;
// pressione [bar] e quota [m] lungo il percorso critico, alla distanza d dalla pompa
export const pressAlong = (d: number) => {
  let i = 0;
  while (i < PATH.length - 2 && PATH[i + 1].dist < d) i++;
  const a = PATH[i], b = PATH[i + 1], k = clamp((d - a.dist) / Math.max(b.dist - a.dist, 1e-6));
  return lerp(a.p, b.p, k);
};
export const along = (d: number): [number, number, number] => {
  let i = 0;
  while (i < PATH.length - 2 && PATH[i + 1].dist < d) i++;
  const a = PATH[i], b = PATH[i + 1], k = clamp((d - a.dist) / Math.max(b.dist - a.dist, 1e-6));
  return [lerp(a.x, b.x, k), lerp(a.y, b.y, k), lerp(a.z, b.z, k)];
};

// ---- camera assonometrica (ortografica, come una tavola) ----
export type Cam = {az: number; el: number; s: number; tx: number; ty: number; tz: number; ox: number; oy: number};
const C = CENTER, F = FIRE, P = PUMP_POS;
export const WATER_A = T5 + 3, WATER_B = T6 - 3.5; // l'acqua percorre il tracciato in questo intervallo
//             t    az  el   s   tx    ty    tz   ox    oy
const KEYS: number[][] = [
  [0, 28, 20, 18.5, C[0], C[1], C[2], 120, 10],
  [T2, 36, 21, 19.5, C[0], C[1], C[2], 120, 10],
  [T3 - 0.4, 46, 22, 19.5, C[0], C[1], C[2], 120, 10],
  [T3 + 2.6, 54, 30, 60, F[0], F[1] + 1.4, F[2], -160, 40],
  [T5 - 0.2, 64, 30, 62, F[0], F[1] + 1.4, F[2], -160, 40],
  [T5 + 2.6, 26, 22, 44, (P[0] + TANK.x0) / 2, P[1] + 1.5, (P[2] + TANK.z0) / 2 + 3, 230, 60],
  [WATER_A, 30, 22, 44, P[0], P[1] + 1.5, P[2], 230, 60],
  [WATER_B, 58, 28, 50, WORST.x, WORST.y - 1, WORST.z, 230, 60],
  [T6 - 0.6, 62, 28, 52, WORST.x, WORST.y - 1, WORST.z, 230, 60],
  [T6 + 2, 40, 21, 19, C[0], C[1], C[2], -230, 10],
  [T7 - 0.4, 48, 21, 19, C[0], C[1], C[2], -230, 10],
  [T7 + 2, 52, 21, 16.5, C[0], C[1], C[2], -470, 0],
  [T8 - 0.4, 60, 21, 16.5, C[0], C[1], C[2], -470, 0],
  [T8 + 2, 64, 21, 17.5, C[0], C[1], C[2], -420, -10],
  [TEND, 72, 21, 17.5, C[0], C[1], C[2], -420, -10],
];
export const camAt = (t: number): Cam => {
  let i = 0;
  while (i < KEYS.length - 2 && t >= KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const x = clamp((t - a[0]) / (b[0] - a[0]));
  const hold = Math.abs(b[3] - a[3]) < 3 && Math.hypot(b[4] - a[4], b[5] - a[5], b[6] - a[6]) < 1 && Math.abs(b[7] - a[7]) < 5;
  const e = hold ? x : eIO(x);
  const v = a.map((av, k) => lerp(av, b[k], e));
  const c: Cam = {az: v[1], el: v[2], s: v[3], tx: v[4], ty: v[5], tz: v[6], ox: v[7], oy: v[8]};
  // mentre l'acqua corre, la camera la segue lungo il tracciato
  if (t > WATER_A && t < WATER_B) {
    const p = along(eIO(prog(t, WATER_A, WATER_B)) * PATH_LEN);
    c.tx = p[0]; c.ty = p[1] + 0.5; c.tz = p[2];
  }
  return c;
};
export const projector = (c: Cam) => {
  const az = (c.az * Math.PI) / 180, el = (c.el * Math.PI) / 180;
  const ca = Math.cos(az), sa = Math.sin(az), ce = Math.cos(el), se = Math.sin(el);
  return (x: number, y: number, z: number): [number, number] => {
    const dx = x - c.tx, dy = y - c.ty, dz = z - c.tz;
    const xr = dx * ca - dz * sa, zr = dx * sa + dz * ca;
    return [W / 2 + c.ox + xr * c.s, H / 2 + c.oy - (dy * ce - zr * se) * c.s];
  };
};

// ---- tempi della simulazione (ILLUSTRATIVI: non derivano dal calcolo) ----
export const T_FIRE = T3 + 2.2; // innesco
export const T_BULB = T4; // rottura del bulbo
export const OPEN_T = OPEN.map((_, i) => T_BULB + 0.15 + (i === 0 ? 0 : 1.6 + i * 0.75)); // il primo, poi gli altri dell'area
export const T_PUMP = T4 + 6.2;
export const T_OUT = T6 + 3.5; // incendio sotto controllo
const SIM: [number, number][] = [[T_FIRE, 0], [T_BULB, 78], [T5, 95], [T6, 150], [T6 + 7.5, 3600], [TEND, 3600]];
export const simAt = (t: number) => {
  if (t <= SIM[0][0]) return -1;
  let i = 0;
  while (i < SIM.length - 2 && t >= SIM[i + 1][0]) i++;
  return lerp(SIM[i][1], SIM[i + 1][1], clamp((t - SIM[i][0]) / (SIM[i + 1][0] - SIM[i][0])));
};

export type State = {
  t: number; cam: Cam; build: number[]; ghost: number; net: number; fire: number; temp: number;
  open: number[]; pumpOn: number; water: number; press: number; tank: number; sim: number; fade: number;
};
const P_STATIC = Math.round((RES.pAvail + 1.2) * 10) / 10; // pressione a riposo (dimostrativa)
export const stateAt = (t: number): State => {
  const sim = simAt(t);
  const dropped = lerp(P_STATIC, RES.pReq * 0.72, eO3(prog(t, T_BULB + 0.2, T_PUMP)));
  return {
    t, cam: camAt(t), sim,
    build: FLOORS.map((_, i) => eIO(prog(t, 0.7 + i * 0.36, 2.3 + i * 0.36))),
    ghost: eIO(prog(t, T2 - 0.2, T2 + 1.4)),
    net: eIO(prog(t, T2 + 0.6, T3 - 2.4)) * (MAXDIST + 4),
    fire: eO3(prog(t, T_FIRE, T_BULB)) * (1 - eIO(prog(t, T_OUT - 3.5, T_OUT))),
    temp: lerp(22, 68, Math.pow(prog(t, T_FIRE, T_BULB), 1.6)) + (t > T_BULB ? 0 : 0),
    open: OPEN_T.map((o) => eO3(prog(t, o, o + 0.6))),
    pumpOn: prog(t, T_PUMP, T_PUMP + 0.4),
    water: eIO(prog(t, WATER_A, WATER_B)) * (PATH_LEN + 6),
    press: t < T_PUMP ? dropped : lerp(RES.pReq * 0.72, RES.pAvail, eO3(prog(t, T_PUMP, T_PUMP + 1.6))),
    tank: 1 - (RES.tankReq / RES.tankAvail) * clamp(sim / 3600),
    fade: Math.min(prog(t, 0, 0.5), 1 - prog(t, TEND - 0.6, TEND)),
  };
};
export {P_STATIC, EXTENT, NF};
