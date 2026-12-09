import React, {useLayoutEffect, useRef} from 'react';
import {CRIT, FLOORS, FLOWING, FOOT, MAXDIST, NF, NODES, OPEN, P_RANGE, PUMP, SPR, TANK} from './data';
import {floorDy, H, OPEN_T, PICK, PICK_T, projector, State, T2, T3, T5, W} from './chor';
import {clamp, eBack, eO3, lerp, prog, win} from './util';

type RGB = [number, number, number];
const CYAN: RGB = [70, 215, 255];
const STOPS: [number, RGB][] = [[0, [255, 84, 72]], [0.22, [255, 190, 60]], [0.5, [46, 230, 168]], [1, [52, 130, 255]]];
export const pressRGB = (p: number): RGB => {
  const x = clamp((p - P_RANGE[0]) / (P_RANGE[1] - P_RANGE[0]));
  let i = 0;
  while (i < STOPS.length - 2 && x > STOPS[i + 1][0]) i++;
  const [a, ca] = STOPS[i], [b, cb] = STOPS[i + 1];
  const k = clamp((x - a) / (b - a));
  return [lerp(ca[0], cb[0], k), lerp(ca[1], cb[1], k), lerp(ca[2], cb[2], k)];
};
const rgba = (c: RGB, a: number) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const LW: Record<number, number> = {100: 3.4, 80: 3.0, 65: 2.5, 50: 2.1, 32: 1.5, 25: 1.2};
const YB = FLOORS[0].y;

const draw = (g: CanvasRenderingContext2D, st: State) => {
  const {t, explode: ex} = st;
  const pr = projector(st.cam);
  const dy = (fi: number) => floorDy(fi, ex);
  const line = (a: number[] | null, b: number[] | null) => {
    if (!a || !b) return;
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
  };
  const poly = (pts: (number[] | null)[]) => {
    if (pts.some((p) => !p)) return false;
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p![0], p![1]) : g.moveTo(p![0], p![1])));
    g.closePath();
    return true;
  };

  // fondo
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#04080F';
  g.fillRect(0, 0, W, H);
  const cx = W / 2 + st.cam.ox, bg = g.createRadialGradient(cx, H * 0.56, 0, cx, H * 0.56, 1000);
  bg.addColorStop(0, 'rgba(22,62,112,0.55)'); bg.addColorStop(0.55, 'rgba(10,28,56,0.28)'); bg.addColorStop(1, 'rgba(4,8,15,0)');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'lighter';
  g.lineCap = 'round'; g.lineJoin = 'round';

  // griglia a terra
  const gy = YB + dy(0) - 0.02, gin = prog(t, 0, 1.6);
  g.lineWidth = 1;
  for (let k = -44; k <= 88; k += 4) {
    for (let s = -44; s < 88; s += 8) {
      for (const dir of [0, 1]) {
        const x0 = dir ? k : s, z0 = dir ? s - 20 : k - 20, x1 = dir ? k : s + 8, z1 = dir ? s - 12 : k - 20;
        const d = Math.hypot((x0 + x1) / 2 - 17, (z0 + z1) / 2 - 8);
        const a = 0.2 * Math.exp(-(d * d) / (40 * 40)) * gin * (1 - 0.5 * ex);
        if (a < 0.006) continue;
        g.strokeStyle = `rgba(90,160,230,${a})`;
        line(pr(x0, gy, z0), pr(x1, gy, z1));
      }
    }
  }

  // solai + spigoli dell'edificio
  const corners = (y: number) => [pr(FOOT.x0, y, FOOT.z0), pr(FOOT.x1, y, FOOT.z0), pr(FOOT.x1, y, FOOT.z1), pr(FOOT.x0, y, FOOT.z1)];
  let prev: (number[] | null)[] | null = null;
  for (let fi = 0; fi <= NF; fi++) {
    const roof = fi === NF, f = FLOORS[Math.min(fi, NF - 1)];
    const a = st.floorIn[Math.min(fi, NF - 1)] * (roof ? 0.5 * st.floorA[NF - 1] : st.floorA[fi]);
    const y = (roof ? f.y + 3.3 : f.y) + dy(Math.min(fi, NF - 1)) - (1 - st.floorIn[Math.min(fi, NF - 1)]) * 5;
    const c = corners(y);
    if (poly(c)) {
      if (!roof) { g.fillStyle = `rgba(60,140,255,${0.04 * a + (st.sel === fi ? 0.05 : 0)})`; g.fill(); }
      g.strokeStyle = `rgba(130,195,255,${(st.sel === fi ? 0.75 : 0.4) * a})`; g.lineWidth = st.sel === fi ? 1.8 : 1.1; g.stroke();
    }
    if (prev && ex < 0.98) {
      g.strokeStyle = `rgba(130,195,255,${0.2 * a * (1 - ex)})`; g.lineWidth = 1;
      for (let k = 0; k < 4; k++) line(prev[k], c[k]);
    }
    prev = c;
  }

  // vasca
  const ta = st.tank * Math.max(st.floorA[0], 0.1);
  if (ta > 0.01) {
    const y0 = YB + dy(0), lvl = y0 + TANK.h * 0.8 * st.tank + Math.sin(t * 1.8) * 0.03;
    const ring = (y: number) => [pr(TANK.x0, y, TANK.z0), pr(TANK.x1, y, TANK.z0), pr(TANK.x1, y, TANK.z1), pr(TANK.x0, y, TANK.z1)];
    const b = ring(y0), tp = ring(y0 + TANK.h), wl = ring(lvl);
    g.fillStyle = `rgba(40,190,255,${0.07 * ta})`;
    for (let k = 0; k < 4; k++) if (poly([b[k], b[(k + 1) % 4], wl[(k + 1) % 4], wl[k]])) g.fill();
    if (poly(wl)) { g.fillStyle = `rgba(70,220,255,${0.22 * ta})`; g.fill(); g.strokeStyle = `rgba(150,240,255,${0.7 * ta})`; g.lineWidth = 1.2; g.stroke(); }
    g.strokeStyle = `rgba(130,215,255,${0.75 * ta})`; g.lineWidth = 1.5;
    if (poly(b)) g.stroke();
    if (poly(tp)) g.stroke();
    for (let k = 0; k < 4; k++) line(b[k], tp[k]);
  }

  // tubazioni
  const wipe = st.press * (MAXDIST + 24);
  const flowOn = Math.max(win(t, 23.4, 29.4, 0.6, 0.5), prog(t, T3 + 4.5, T3 + 5.5));
  for (let i = 1; i < NODES.length; i++) {
    const n = NODES[i], a = NODES[n.parent];
    if (st.front <= a.dist) continue;
    const fr = clamp((st.front - a.dist) / n.len);
    const fa = n.kind === 'riser' ? Math.max(st.floorA[n.floor], st.floorA[a.floor], 0.22) : st.floorA[n.floor];
    const ya = a.y + dy(a.floor), yb = n.y + dy(n.floor);
    const A = pr(a.x, ya, a.z), B = pr(lerp(a.x, n.x, fr), lerp(ya, yb, fr), lerp(a.z, n.z, fr));
    if (!A || !B) continue;
    const k = clamp((wipe - n.dist) / 24);
    const pc = pressRGB(n.p), c: RGB = [lerp(CYAN[0], pc[0], k), lerp(CYAN[1], pc[1], k), lerp(CYAN[2], pc[2], k)];
    const crit = CRIT.has(i) || FLOWING.has(i) ? 1 + 0.7 * flowOn : 1;
    const w = LW[n.dn] * clamp((A[3] + B[3]) / 40, 0.6, 2.7) * crit;
    g.strokeStyle = rgba(c, 0.1 * fa); g.lineWidth = w * 4.6; line(A, B);
    g.strokeStyle = rgba(c, 0.95 * fa); g.lineWidth = w; line(A, B);
    if (fr < 1) {
      g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.arc(B[0], B[1], 3.2, 0, 7); g.fill();
      g.fillStyle = 'rgba(120,230,255,0.25)'; g.beginPath(); g.arc(B[0], B[1], 11, 0, 7); g.fill();
    }
    // gocce in movimento lungo il percorso attivo
    if (flowOn > 0.01 && FLOWING.has(i)) {
      const sp = 4.2, off = (((t * 11 - a.dist) % sp) + sp) % sp;
      g.fillStyle = `rgba(255,255,255,${0.9 * flowOn * fa})`;
      for (let d = off; d < n.len; d += sp) {
        const q = pr(lerp(a.x, n.x, d / n.len), lerp(ya, yb, d / n.len), lerp(a.z, n.z, d / n.len));
        if (q) { g.beginPath(); g.arc(q[0], q[1], clamp(q[3] * 0.09, 1.6, 4.5), 0, 7); g.fill(); }
      }
    }
  }

  // gruppo di pompaggio
  const pn = NODES[PUMP], pa = st.tank * Math.max(st.floorA[0], 0.1);
  const pp = pr(pn.x, pn.y + dy(0), pn.z);
  if (pp && pa > 0.01) {
    const s = pp[3];
    g.fillStyle = `rgba(255,140,60,${0.85 * pa})`; g.beginPath(); g.arc(pp[0], pp[1], clamp(s * 0.55, 4, 30), 0, 7); g.fill();
    g.fillStyle = `rgba(255,140,60,${0.14 * pa})`; g.beginPath(); g.arc(pp[0], pp[1], clamp(s * 1.5, 10, 80), 0, 7); g.fill();
    if (st.pumpOn > 0) for (let k = 0; k < 2; k++) {
      const ph = (t * 0.9 + k * 0.5) % 1;
      g.strokeStyle = `rgba(255,170,90,${(1 - ph) * 0.7 * pa * st.pumpOn})`; g.lineWidth = 1.6;
      g.beginPath(); g.arc(pp[0], pp[1], clamp(s * (0.6 + ph * 2.2), 5, 130), 0, 7); g.stroke();
    }
  }

  // erogatori
  const cone = (n: (typeof SPR)[number], o: number, fa: number, c: RGB) => {
    const yh = n.y - 0.25 + dy(n.floor), yf = FLOORS[n.floor].y + dy(n.floor) + 0.04, R = 1.95 * o;
    const ap = pr(n.x, yh, n.z);
    if (!ap) return;
    const rim: number[][] = [];
    for (let k = 0; k < 28; k++) { const q = pr(n.x + Math.cos((k / 28) * 6.2832) * R, yf, n.z + Math.sin((k / 28) * 6.2832) * R); if (!q) return; rim.push(q); }
    g.fillStyle = rgba(c, 0.2 * o * fa); poly(rim); g.fill();
    g.strokeStyle = rgba(c, 0.8 * o * fa); g.lineWidth = 1.3; g.stroke();
    let l = rim[0], rr = rim[0];
    for (const q of rim) { if (q[0] < l[0]) l = q; if (q[0] > rr[0]) rr = q; }
    g.fillStyle = rgba(c, 0.1 * o * fa); poly([ap, l, rr]); g.fill();
    g.setLineDash([3, 9]); g.lineDashOffset = -t * 46; g.strokeStyle = `rgba(210,245,255,${0.55 * o * fa})`; g.lineWidth = 1.2;
    for (let k = 0; k < 28; k += 2) line(ap, rim[k]);
    g.setLineDash([]);
  };
  for (const n of SPR) {
    if (st.front < n.dist) continue;
    const fa = st.floorA[n.floor];
    const q = pr(n.x, n.y - 0.25 + dy(n.floor), n.z);
    if (!q) continue;
    const k = clamp((wipe - n.dist) / 24), pc = pressRGB(n.p);
    const c: RGB = [lerp(CYAN[0], pc[0], k), lerp(CYAN[1], pc[1], k), lerp(CYAN[2], pc[2], k)];
    const pop = t < T2 ? eBack(prog(st.front - n.dist, 0, 5)) : 1;
    const rad = clamp(q[3] * 0.17, 1.7, 10) * pop;
    let o = 0;
    if (n.open) { const i = OPEN.indexOf(n); o = Math.max(eO3(prog(t, OPEN_T[i], OPEN_T[i] + 0.7)) * (1 - prog(t, 29, 29.6)), eO3(prog(t, T3 + 5 + i * 0.12, T3 + 5.8 + i * 0.12)) * (1 - prog(t, T5 - 0.5, T5))); }
    if (n === PICK) o = Math.max(o, win(t, PICK_T, 36.8, 0.5, 0.4));
    if (o > 0.01) cone(n, o, fa, c);
    g.fillStyle = rgba(c, 0.18 * fa); g.beginPath(); g.arc(q[0], q[1], rad * 2.6, 0, 7); g.fill();
    g.fillStyle = rgba(c, fa); g.beginPath(); g.arc(q[0], q[1], rad, 0, 7); g.fill();
    g.fillStyle = `rgba(255,255,255,${(0.55 + 0.45 * o) * fa})`; g.beginPath(); g.arc(q[0], q[1], rad * 0.45, 0, 7); g.fill();
  }

  // velo per le scene a pannello
  g.globalCompositeOperation = 'source-over';
  if (st.dim > 0.001) { g.fillStyle = `rgba(4,8,15,${st.dim})`; g.fillRect(0, 0, W, H); }
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.05);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
};

export const Scene3D: React.FC<{st: State}> = ({st}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const g = ref.current?.getContext('2d');
    if (g) draw(g, st);
  });
  return <canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0, width: W, height: H}} />;
};
