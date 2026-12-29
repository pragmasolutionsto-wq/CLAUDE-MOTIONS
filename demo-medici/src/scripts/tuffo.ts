// Motore "tuffo": una camera che entra dentro le foto, una dopo l'altra, attraverso un foro (lampada, lente, anelli, pupilla).
// Canvas 2D, nessuna libreria. Riusabile: basta dare a ogni foto il centro e il raggio del foro (in frazioni della larghezza e dell'altezza).
export type Foro = { x: number; y: number; r: number; sx?: number; ang?: number };
export type Tappa = { src: string; w: number; h: number; foro?: Foro; pc: [number, number]; mob: [number, number]; disco?: { x: number; y: number; r: number } };
type T = { s: number; x: number; y: number };
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)); const mix = (a: number, b: number, t: number) => a + (b - a) * t; const ss = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const carica = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

export class Tuffo {
  W = 0; H = 0; d = 1; c: CanvasRenderingContext2D; img: (HTMLImageElement | null)[]; stretta: HTMLCanvasElement | null = null;
  constructor(public tela: HTMLCanvasElement, public tappe: Tappa[], public ingresso: { src: string; ox: number; oy: number; k: number; pc: [number, number]; mob: [number, number] }) { this.c = tela.getContext('2d', { alpha: false })!; this.img = tappe.map(() => null); }
  misura() { this.W = this.tela.clientWidth; this.H = this.tela.clientHeight; this.d = Math.min(devicePixelRatio || 1, this.W < 700 ? 2 : 1.5); this.tela.width = Math.round(this.W * this.d); this.tela.height = Math.round(this.H * this.d); }
  async avvia() {
    const [a, b] = await Promise.all([carica(this.ingresso.src), carica(this.tappe[0].src)]); this.img[0] = b; const t = this.tappe[0];
    // la foto stretta con i bordi sfumati, per fondersi con quella larga
    const o = document.createElement('canvas'); o.width = t.w; o.height = t.h; const c = o.getContext('2d')!; c.drawImage(a, 0, 0, t.w, t.h); c.globalCompositeOperation = 'destination-in';
    for (const [x0, y0, x1, y1] of [[0, 0, t.w * 0.16, 0], [0, 0, 0, t.h * 0.16], [0, t.h, 0, t.h * 0.88]]) { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, t.w, t.h); } this.stretta = o; this.intera = a;
    this.tappe.slice(1).forEach((k, i) => carica(k.src).then((m) => { this.img[i + 1] = m; this.nuova?.(); }));
  }
  intera: HTMLImageElement | null = null; nuova: (() => void) | null = null;
  copri(t: Tappa): T {
    if (t.disco) { const pc = this.W >= 1024, R = pc ? Math.min(this.H * 0.45, this.W * 0.27) : Math.min(this.W * 0.46, this.H * 0.3), s = R / (t.disco.r * t.w), cx = pc ? this.W * 0.67 : this.W / 2, cy = pc ? this.H * 0.48 : this.H * 0.34; return { s, x: cx - t.disco.x * t.w * s, y: cy - t.disco.y * t.h * s }; }
    return this.quadro(t.w, t.h, this.W >= 1024 ? t.pc : t.mob);
  }
  quadro(w: number, h: number, f: [number, number]): T { const s = Math.max(this.W / w, this.H / h) * 1.01; return { s, x: clamp(this.W / 2 - f[0] * w * s, this.W - w * s, 0), y: clamp(this.H / 2 - f[1] * h * s, this.H - h * s, 0) }; }
  metti(i: number, t: T, a = 1) { const m = this.img[i], k = this.tappe[i]; if (!m || a <= 0) return; this.c.globalAlpha = a; this.c.drawImage(m, t.x, t.y, k.w * t.s, k.h * t.s); this.c.globalAlpha = 1; }
  // zoom tra due inquadrature attorno a un punto fisso
  tra(a: T, b: T, t: number): T { const s = a.s * Math.pow(b.s / a.s, t); const e = Math.abs(a.s - b.s) < 1e-6 ? t : (1 / a.s - 1 / s) / (1 / a.s - 1 / b.s); const k = (p: number, q: number) => { const pa = -p / a.s, pb = -q / b.s, v = pa + (pb - pa) * e; return -v * s; }; return { s, x: k(a.x, b.x), y: k(a.y, b.y) }; }
  inizio() { this.c.setTransform(this.d, 0, 0, this.d, 0, 0); this.c.fillStyle = '#000'; this.c.fillRect(0, 0, this.W, this.H); this.c.imageSmoothingQuality = 'high'; }
  arretra(z: number) {
    this.inizio(); const t = this.tappe[0], g = this.ingresso; if (!this.stretta) return; const h = this.quadro(t.w, t.h, this.W >= 1024 ? g.pc : g.mob); const a: T = { s: h.s / g.k, x: h.x - g.ox * t.w * (h.s / g.k), y: h.y - g.oy * t.h * (h.s / g.k) }; const q = this.tra(a, this.copri(t), z);
    this.metti(0, q); const al = 1 - ss(0.3, 0.85, z); const disegna = (m: CanvasImageSource, al: number) => { if (al <= 0) return; this.c.globalAlpha = al; this.c.drawImage(m, q.x + g.ox * t.w * q.s, q.y + g.oy * t.h * q.s, t.w * g.k * q.s, t.h * g.k * q.s); this.c.globalAlpha = 1; }; disegna(this.stretta, al); disegna(this.intera!, z <= 0 ? 1 : 1 - ss(0, 0.06, z));
  }
  entra(i: number, t: number) {
    this.inizio(); const k = this.tappe[i], A = this.copri(k), f = k.foro; if (!f || t <= 0) { this.metti(i, A); return; }
    const c = this.c, W = this.W, H = this.H, R1 = Math.hypot(W, H) * 0.56 * (f.sx ? 1 / f.sx : 1), hx = f.x * k.w, hy = f.y * k.h, s1 = R1 / (f.r * k.w), B: T = { s: s1, x: W / 2 - hx * s1, y: H / 2 - hy * s1 }; const Q = this.tra(A, B, t); this.metti(i, Q);
    const r = f.r * k.w * Q.s, px = Q.x + hx * Q.s, py = Q.y + hy * Q.s, al = ss(0.03, 0.3, t); if (al <= 0) return;
    c.save(); c.globalAlpha = al; c.beginPath(); c.ellipse(px, py, r, r * (f.sx || 1), f.ang || 0, 0, 7); c.clip(); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    // la foto dopo riempie sempre tutta la parte visibile del foro, e alla fine coincide con lo schermo
    const n = this.tappe[i + 1], N = this.copri(n); if (n.disco) { const D = n.disco.r * n.w * N.s, cx = N.x + n.disco.x * n.w * N.s, cy = N.y + n.disco.y * n.h * N.s, z = Math.min((r * 0.97) / D, mix((r * 0.97) / D, 1, ss(0.55, 1, t))), o = ss(0.6, 1, t), qx = px + (cx - W / 2) * o, qy = py + (cy - H / 2) * o; this.metti(i + 1, { s: N.s * z, x: qx - n.disco.x * n.w * N.s * z, y: qy - n.disco.y * n.h * N.s * z }, al); }
    else { const iw = N.x + n.w * N.s - W / 2, ih = N.y + n.h * N.s - H / 2, z = Math.max(r / R1, (px - Math.max(0, px - r)) / (W / 2 - N.x), (Math.min(W, px + r) - px) / iw, (py - Math.max(0, py - r)) / (H / 2 - N.y), (Math.min(H, py + r) - py) / ih); this.metti(i + 1, { s: N.s * z, x: px + (N.x - W / 2) * z, y: py + (N.y - H / 2) * z }, al); }
    if (r < Math.hypot(W, H)) { const g = c.createRadialGradient(px, py, r * 0.55, px, py, r); g.addColorStop(0, 'rgba(4,8,9,0)'); g.addColorStop(1, `rgba(4,8,9,${0.85 * (1 - ss(0.6, 1, t))})`); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, 0, W, H); } c.restore(); c.globalAlpha = 1;
  }
}
