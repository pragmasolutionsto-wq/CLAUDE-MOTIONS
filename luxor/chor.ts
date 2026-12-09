// Coreografia: tutto lo stato del film in funzione del tempo t [s]. Usata sia dal canvas 3D sia dall'HUD.
import {FLOORS, NF, NODES, OPEN, PIPE_H, MAXDIST, sprOfFloor, PUMP} from './data';
import {clamp, eIO, eO3, lerp, prog, SC} from './util';

export const W = 1920, H = 1080;
export const [T0, T1, T2, T3, T4, T5, T6] = SC;

// ---- camera ----
export type Cam = {az: number; el: number; r: number; tx: number; ty: number; tz: number; ox: number; oy: number};
const EXP = 2.3; // metri di distacco per piano in vista esplosa
export const floorDy = (fi: number, ex: number) => (fi - 2) * EXP * ex;
const yF = (fi: number) => FLOORS[fi].y + PIPE_H + floorDy(fi, 1);
//            t    az   el    r    tx   ty        tz  ox   oy
const KEYS: number[][] = [
  [0, -42, 10, 118, 17, 8, 8, 0, 20],
  [T1, -26, 15, 100, 17, 9, 8, 0, 20],
  [7.6, -34, 20, 46, 0, -5.5, 8, 0, 0],
  [10.5, -24, 17, 52, 3, -3, 8, 0, 0],
  [15.5, 12, 15, 104, 17, 10, 8, -120, 10],
  [T2, 18, 15, 104, 17, 10, 8, -120, 10],
  [20.2, 26, 17, 150, 17, 15, 8, 150, 0],
  [21.3, 27, 17, 150, 17, 15, 8, 150, 0],
  [23.6, 38, 36, 31, 9.5, yF(10) - 1, 8, -150, 30],
  [29.3, 50, 33, 30, 9.5, yF(10) - 1, 8, -150, 30],
  [31.8, -24, 42, 58, 22, yF(2), 8, -90, 30],
  [36.8, -14, 39, 56, 22, yF(2), 8, -90, 30],
  [39.4, -38, 26, 40, -3, yF(0) - 2.4, 8, -170, 0],
  [T3, -28, 24, 39, -3, yF(0) - 2.4, 8, -170, 0],
  [46.5, 28, 14, 106, 17, 10, 8, 0, 10],
  [49.5, 36, 14, 106, 17, 10, 8, 0, 10],
  [51.5, 42, 13, 112, 17, 10, 8, -400, 10],
  [T4, 58, 13, 112, 17, 10, 8, -400, 10],
  [64, 66, 12, 122, 17, 10, 8, 0, 0],
  [T5, 84, 12, 122, 17, 10, 8, 0, 0],
  [76, 92, 13, 104, 17, 10, 8, 0, -40],
  [T6, 112, 13, 100, 17, 10, 8, 0, -40],
];
export const camAt = (t: number): Cam => {
  let i = 0;
  while (i < KEYS.length - 2 && t >= KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const dt = b[0] - a[0];
  // tratti lunghi = deriva lenta lineare, tratti corti = volo con ease
  const x = clamp((t - a[0]) / dt);
  const lin = Math.abs(b[3] - a[3]) < 2 && Math.abs(b[5] - a[5]) < 1 && Math.abs(b[4] - a[4]) < 1;
  const e = lin ? x : eIO(x);
  const v = a.map((av, k) => lerp(av, b[k], e));
  return {az: v[1], el: v[2], r: v[3], tx: v[4], ty: v[5], tz: v[6], ox: v[7], oy: v[8]};
};
export type P3 = [number, number, number];
export const projector = (c: Cam) => {
  const az = (c.az * Math.PI) / 180, el = (c.el * Math.PI) / 180;
  const px = c.tx + c.r * Math.cos(el) * Math.sin(az), py = c.ty + c.r * Math.sin(el), pz = c.tz + c.r * Math.cos(el) * Math.cos(az);
  let fx = c.tx - px, fy = c.ty - py, fz = c.tz - pz;
  const fl = Math.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl;
  let rx = -fz, rz = fx; const rl = Math.hypot(rx, rz); rx /= rl; rz /= rl; // right = f × up
  const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy; // up = right × f
  const foc = H / 2 / Math.tan((30 * Math.PI) / 360);
  return (x: number, y: number, z: number): [number, number, number, number] | null => {
    const dx = x - px, dy = y - py, dz = z - pz;
    const cz = dx * fx + dy * fy + dz * fz;
    if (cz < 0.5) return null;
    const s = foc / cz;
    return [W / 2 + c.ox + (dx * rx + dz * rz) * s, H / 2 + c.oy - (dx * ux + dy * uy + dz * uz) * s, cz, s];
  };
};

// ---- selezioni della scena "livelli" ----
export const SEL = [
  {fi: 10, click: 21.3, from: 22.2, to: 29.2},
  {fi: 2, click: 29.6, from: 30.4, to: 36.8},
  {fi: 0, click: 37.2, from: 38, to: 43.6},
];
export const PICK = sprOfFloor(2)[19]; // erogatore "cliccato" al piano terra
export const PICK_T = 33.6;
export const OPEN_T = OPEN.map((_, i) => 24 + i * 0.28);

export type State = {
  t: number; cam: Cam; explode: number; floorA: number[]; floorIn: number[];
  front: number; press: number; dim: number; sel: number; tank: number; pumpOn: number;
};
export const stateAt = (t: number): State => {
  const explode = eIO(prog(t, T2 + 0.2, T2 + 2.2)) - eIO(prog(t, T3 + 0.3, T3 + 2.4));
  let sel = -1;
  const floorA = FLOORS.map(() => 1);
  for (const s of SEL) {
    const k = eO3(prog(t, s.click, s.click + 0.7)) * (1 - prog(t, s.to + 0.2, s.to + 0.9));
    if (k > 0.01) {
      if (t >= s.click && t < s.to + 0.4) sel = s.fi;
      for (let i = 0; i < NF; i++) if (i !== s.fi) floorA[i] = Math.min(floorA[i], 1 - 0.9 * k);
    }
  }
  // la centrale sta al piano S2: quando è selezionato S2 il resto resta appena leggibile
  return {
    t, cam: camAt(t), explode, floorA, sel,
    floorIn: FLOORS.map((_, i) => eO3(prog(t, 0.5 + i * 0.3, 1.5 + i * 0.3))),
    front: -12 + (MAXDIST + 14) * eIO(prog(t, T1 + 0.6, T2 - 2.6)),
    press: prog(t, T3 + 1.6, T3 + 5.2),
    dim: Math.max(eIO(prog(t, T4 - 0.3, T4 + 1)) * (1 - eIO(prog(t, T5 - 0.6, T5 + 0.8))) * 0.72, 0),
    tank: eO3(prog(t, T1 - 0.4, T1 + 1.4)),
    pumpOn: prog(t, T1 + 0.6, T1 + 1),
  };
};
export const pumpNode = NODES[PUMP];
