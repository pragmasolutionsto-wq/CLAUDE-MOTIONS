import React, {useLayoutEffect, useRef} from 'react';
import {EXTENT, FIRE_FLOOR, FLOORS, FLOWING, NF, NODES, OPEN, PUMP_POS, SPR, TANK} from './data';
import {along, FIRE, H, PATH_LEN, projector, ROOM, State, T2, T5, T_BULB, T_OUT, W} from './chor';
import {clamp, lerp, prog} from './util';

export const PAPER = '#F4F0E6', INK = '#1C2733', RED = '#D63C26', BLUE = '#1667D9';
const ink = (a: number) => `rgba(28,39,51,${a})`;
const red = (a: number) => `rgba(214,60,38,${a})`;
const blue = (a: number) => `rgba(22,103,217,${a})`;
const LW: Record<number, number> = {125: 3.4, 100: 3.2, 80: 2.8, 65: 2.4, 50: 2.0, 40: 1.7, 32: 1.4, 25: 1.1};

const draw = (g: CanvasRenderingContext2D, st: State) => {
  const {t, cam} = st;
  const pr = projector(cam);
  const k = clamp(cam.s / 20, 0.85, 2.4); // spessori: crescono un po' quando si zooma
  const seg = (a: number[], b: number[], f = 1) => {
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(lerp(a[0], b[0], f), lerp(a[1], b[1], f)); g.stroke();
  };
  const poly = (pts: number[][]) => {
    g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath();
  };
  g.setLineDash([]); g.lineCap = 'round'; g.lineJoin = 'round';

  // carta millimetrata
  g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
  for (let x = 0; x <= W; x += 24) { g.strokeStyle = ink(x % 120 === 0 ? 0.07 : 0.028); g.lineWidth = 1; seg([x + 0.5, 0], [x + 0.5, H]); }
  for (let y = 0; y <= H; y += 24) { g.strokeStyle = ink(y % 120 === 0 ? 0.07 : 0.028); g.lineWidth = 1; seg([0, y + 0.5], [W, y + 0.5]); }

  // linea di terra (quota 0,00)
  const e0 = EXTENT[2], gIn = st.build[2];
  if (gIn > 0) {
    const m = 7, c = [pr(e0.x0 - m, 0, e0.z0 - m), pr(e0.x1 + m, 0, e0.z0 - m), pr(e0.x1 + m, 0, e0.z1 + m), pr(e0.x0 - m, 0, e0.z1 + m)];
    g.setLineDash([10, 7]); g.strokeStyle = ink(0.28 * gIn); g.lineWidth = 1;
    for (let i = 0; i < 4; i++) seg(c[i], c[(i + 1) % 4], clamp(gIn * 4 - i));
    g.setLineDash([]);
  }

  // edificio: un volume per livello, disegnato spigolo dopo spigolo
  const ba = lerp(0.82, 0.2, st.ghost);
  for (let fi = 0; fi < NF; fi++) {
    const b = st.build[fi];
    if (b <= 0) continue;
    const e = EXTENT[fi], y0 = FLOORS[fi].y, y1 = fi < NF - 1 ? FLOORS[fi + 1].y : y0 + 3.2;
    const lo = [pr(e.x0, y0, e.z0), pr(e.x1, y0, e.z0), pr(e.x1, y0, e.z1), pr(e.x0, y0, e.z1)];
    const hi = [pr(e.x0, y1, e.z0), pr(e.x1, y1, e.z0), pr(e.x1, y1, e.z1), pr(e.x0, y1, e.z1)];
    const hot = fi === FIRE_FLOOR ? st.fire : 0;
    if (b >= 1) { poly(lo); g.fillStyle = hot > 0 ? red(0.05 * hot) : ink(0.012 + 0.012 * (1 - st.ghost)); g.fill(); }
    g.strokeStyle = ink(ba + 0.25 * hot); g.lineWidth = (fi < 2 ? 1 : 1.3) * (1 + 0.5 * hot);
    if (fi < 2) g.setLineDash([7, 5]);
    for (let i = 0; i < 4; i++) seg(lo[i], lo[(i + 1) % 4], clamp(b * 12 - i));
    for (let i = 0; i < 4; i++) seg(lo[i], hi[i], clamp(b * 12 - 4 - i));
    for (let i = 0; i < 4; i++) seg(hi[i], hi[(i + 1) % 4], clamp(b * 12 - 8 - i));
    g.setLineDash([]);
  }

  // vasca di accumulo
  const tb = st.build[0];
  if (tb > 0) {
    const T = TANK, ring = (y: number) => [pr(T.x0, y, T.z0), pr(T.x1, y, T.z0), pr(T.x1, y, T.z1), pr(T.x0, y, T.z1)];
    const lo = ring(T.y0), hi = ring(T.y1), wl = ring(lerp(T.y0, T.y1, 0.9 * st.tank));
    if (tb >= 1) {
      g.fillStyle = blue(0.1);
      for (let i = 0; i < 4; i++) { poly([lo[i], lo[(i + 1) % 4], wl[(i + 1) % 4], wl[i]]); g.fill(); }
      poly(wl); g.fillStyle = blue(0.22); g.fill(); g.strokeStyle = blue(0.8); g.lineWidth = 1.2; g.stroke();
    }
    g.strokeStyle = ink(0.8); g.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) { seg(lo[i], lo[(i + 1) % 4], clamp(tb * 12 - i)); seg(lo[i], hi[i], clamp(tb * 12 - 4 - i)); seg(hi[i], hi[(i + 1) % 4], clamp(tb * 12 - 8 - i)); }
  }

  // stanza dell'incendio
  if (st.fire > 0.01 || (t > T_BULB && t < T_OUT + 4)) {
    const a = Math.max(st.fire, t > T_BULB ? 0.5 * (1 - prog(t, T_OUT + 2, T_OUT + 4)) : 0);
    const y = FIRE[1] + 0.03, c = [pr(ROOM.x0, y, ROOM.z0), pr(ROOM.x1, y, ROOM.z0), pr(ROOM.x1, y, ROOM.z1), pr(ROOM.x0, y, ROOM.z1)];
    poly(c); g.fillStyle = red(0.1 * st.fire); g.fill();
    g.setLineDash([9, 6]); g.strokeStyle = red(0.85 * a); g.lineWidth = 1.6; g.stroke(); g.setLineDash([]);
  }

  // rete: tratto a china, spessore per diametro
  for (let i = 1; i < NODES.length; i++) {
    const n = NODES[i], a = NODES[n.parent];
    if (st.net <= a.dist) continue;
    const f = clamp((st.net - a.dist) / Math.max(n.len, 1e-6));
    const A = pr(a.x, a.y, a.z), B = pr(n.x, n.y, n.z);
    g.strokeStyle = ink(n.inferred ? 0.5 : 0.9); g.lineWidth = LW[n.dn] * k * 0.8;
    if (n.inferred) g.setLineDash([5, 4]);
    seg(A, B, f);
    if (n.inferred) g.setLineDash([]);
    if (f < 1 && t < T2 + 9.5) { g.fillStyle = INK; g.beginPath(); g.arc(lerp(A[0], B[0], f), lerp(A[1], B[1], f), 2.6, 0, 7); g.fill(); }
  }

  // acqua in movimento lungo il percorso attivo
  if (st.water > 0) {
    for (let i = 1; i < NODES.length; i++) {
      if (!FLOWING.has(i)) continue;
      const n = NODES[i], a = NODES[n.parent];
      if (st.water <= a.dist) continue;
      const f = clamp((st.water - a.dist) / Math.max(n.len, 1e-6));
      const A = pr(a.x, a.y, a.z), B = pr(n.x, n.y, n.z);
      g.strokeStyle = blue(0.2); g.lineWidth = LW[n.dn] * k * 4.2; seg(A, B, f);
      g.strokeStyle = BLUE; g.lineWidth = LW[n.dn] * k * 1.7; seg(A, B, f);
      g.setLineDash([2, 13]); g.lineDashOffset = -(t * 70 - a.dist * cam.s); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = Math.max(LW[n.dn] * k * 0.6, 1.2);
      seg(A, B, f); g.setLineDash([]); g.lineDashOffset = 0;
    }
    if (st.water < PATH_LEN) {
      const h = along(st.water), q = pr(h[0], h[1], h[2]);
      g.fillStyle = blue(0.22); g.beginPath(); g.arc(q[0], q[1], 16, 0, 7); g.fill();
      g.fillStyle = BLUE; g.beginPath(); g.arc(q[0], q[1], 6, 0, 7); g.fill();
    }
  }

  // gruppo di pompaggio: simbolo da schema (cerchio + triangolo)
  if (tb > 0.5) {
    const q = pr(PUMP_POS[0], PUMP_POS[1], PUMP_POS[2]), r = clamp(cam.s * 0.75, 9, 34), on = st.pumpOn;
    g.fillStyle = PAPER; g.beginPath(); g.arc(q[0], q[1], r, 0, 7); g.fill();
    if (on > 0) { g.fillStyle = blue(0.16 * on); g.fill(); }
    g.strokeStyle = on > 0 ? BLUE : INK; g.lineWidth = 2; g.stroke();
    const rot = on > 0 ? t * 5 : -Math.PI / 2;
    g.beginPath();
    for (let i = 0; i < 3; i++) { const an = rot + (i * 2 * Math.PI) / 3; const p = [q[0] + Math.cos(an) * r * 0.62, q[1] + Math.sin(an) * r * 0.62]; i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }
    g.closePath(); g.fillStyle = on > 0 ? BLUE : INK; g.fill();
    if (on > 0 && on < 1.01 && t < T5) for (let i = 0; i < 2; i++) {
      const ph = (t * 1.1 + i * 0.5) % 1; g.strokeStyle = blue((1 - ph) * 0.6); g.lineWidth = 1.5; g.beginPath(); g.arc(q[0], q[1], r * (1 + ph * 1.8), 0, 7); g.stroke();
    }
  }

  // erogatori
  for (const n of SPR) {
    if (st.net < n.dist) continue;
    const q = pr(n.x, n.y, n.z), r = clamp(cam.s * 0.15, 2.1, 9.5);
    const oi = n.open ? OPEN.indexOf(n) : -1, o = oi >= 0 ? st.open[oi] : 0;
    if (o > 0.01) {
      // getto: ventaglio di gocce dalla testina al pavimento + impronta bagnata
      const yf = FLOORS[n.floor].y + 0.04, R = 1.95 * o, rim: number[][] = [];
      for (let i = 0; i < 26; i++) rim.push(pr(n.x + Math.cos((i / 26) * 6.2832) * R, yf, n.z + Math.sin((i / 26) * 6.2832) * R));
      poly(rim); g.fillStyle = blue(0.13 * o); g.fill(); g.strokeStyle = blue(0.7 * o); g.lineWidth = 1.2; g.stroke();
      g.setLineDash([4, 7]); g.lineDashOffset = -t * 60; g.strokeStyle = blue(0.75 * o); g.lineWidth = 1.3;
      for (let i = 0; i < 26; i += 2) {
        const m = pr(n.x + Math.cos((i / 26) * 6.2832) * R * 0.72, lerp(n.y, yf, 0.42), n.z + Math.sin((i / 26) * 6.2832) * R * 0.72);
        g.beginPath(); g.moveTo(q[0], q[1]); g.quadraticCurveTo(m[0], m[1], rim[i][0], rim[i][1]); g.stroke();
      }
      g.setLineDash([]); g.lineDashOffset = 0;
    }
    g.fillStyle = o > 0 ? BLUE : PAPER; g.beginPath(); g.arc(q[0], q[1], r, 0, 7); g.fill();
    g.strokeStyle = o > 0 ? BLUE : INK; g.lineWidth = 1.2 * Math.min(k, 1.6); g.stroke();
    if (r > 5) { g.strokeStyle = o > 0 ? PAPER : INK; g.lineWidth = 1.1; seg([q[0] - r * 0.55, q[1]], [q[0] + r * 0.55, q[1]]); seg([q[0], q[1] - r * 0.55], [q[0], q[1] + r * 0.55]); }
    // rottura del bulbo: lampo sul primo erogatore
    if (oi === 0) { const fl = prog(t, T_BULB, T_BULB + 0.7); if (fl > 0 && fl < 1) { g.strokeStyle = red(1 - fl); g.lineWidth = 3; g.beginPath(); g.arc(q[0], q[1], r + fl * 70, 0, 7); g.stroke(); } }
  }

  // fuoco: fiamme a campitura rossa + calore che sale
  if (st.fire > 0.01) {
    const f = st.fire, base = pr(FIRE[0], FIRE[1], FIRE[2]), u = cam.s * (0.5 + 1.25 * f);
    for (let i = 0; i < 3; i++) { const ph = (t * 0.8 + i / 3) % 1; g.strokeStyle = red((1 - ph) * 0.5 * f); g.lineWidth = 1.4; g.beginPath(); g.ellipse(base[0], base[1], u * (0.6 + ph * 2.4), u * (0.6 + ph * 2.4) * Math.sin((cam.el * Math.PI) / 180), 0, 0, 7); g.stroke(); }
    for (let j = 0; j < 3; j++) {
      const s = u * (1 - j * 0.28), wob = Math.sin(t * (8 + j * 3) + j) * 0.12, x = base[0] + (j - 1) * u * 0.18 * (j === 0 ? 0 : 1), y = base[1];
      g.beginPath(); g.moveTo(x - s * 0.5, y);
      g.bezierCurveTo(x - s * 0.75, y - s * 0.7, x - s * 0.1 + wob * s, y - s * 1.0, x + wob * s * 1.6, y - s * (1.75 + 0.15 * Math.sin(t * 11 + j)));
      g.bezierCurveTo(x + s * 0.2 + wob * s, y - s * 1.0, x + s * 0.8, y - s * 0.7, x + s * 0.5, y);
      g.closePath(); g.fillStyle = j === 0 ? red(0.9 * Math.min(1, f * 1.5)) : j === 1 ? `rgba(240,120,40,${0.9 * f})` : `rgba(250,205,90,${0.95 * f})`; g.fill();
    }
    g.strokeStyle = red(0.45 * f); g.lineWidth = 1.3;
    for (let i = 0; i < 4; i++) {
      const x = base[0] + (i - 1.5) * u * 0.55; g.beginPath();
      for (let s = 0; s <= 1; s += 0.05) { const yy = base[1] - u * 1.9 - s * cam.s * 1.6, xx = x + Math.sin(s * 9 + t * 5 + i) * 5; s ? g.lineTo(xx, yy) : g.moveTo(xx, yy); }
      g.stroke();
    }
  }

  // bordo carta
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, H * 1.1);
  vg.addColorStop(0, 'rgba(120,90,40,0)'); vg.addColorStop(1, 'rgba(120,90,40,0.16)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
};

export const Draw: React.FC<{st: State}> = ({st}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const g = ref.current?.getContext('2d');
    if (g) draw(g, st);
  });
  return <canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0, width: W, height: H}} />;
};
