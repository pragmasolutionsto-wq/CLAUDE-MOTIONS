// Interattivi della demo Pistocchi (layout "lacrima"): si entra nella luce della sala e si segue una lacrima, cinque problemi delle palpebre, prova del colorante, un mese dopo l'intervento, mappa dei luoghi di lavoro.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { Ottica } from './ottica';
import { PALPEBRA, BASEP, applica, type StatoP } from './palpebra';
gsap.registerPlugin(ScrollTrigger);
const q = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!; const qa = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));
const D = JSON.parse(q('#vl-dati').textContent!); const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches, largo = matchMedia('(min-width: 1000px)');
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)); const lerp = (a: number, b: number, t: number) => a + (b - a) * t; const sm = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const premi = (l: HTMLElement[], a: HTMLElement | null) => l.forEach((b) => b.setAttribute('aria-pressed', String(b === a)));
let lenis: Lenis | null = null; if (!ridotto) { lenis = new Lenis({ duration: 1.05 }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis!.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
document.addEventListener('click', (e) => { const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]'); if (!a) return; const d = document.querySelector<HTMLElement>(a.getAttribute('href')!); if (!d) return;
  if (a.dataset.motivo) { const s = q<HTMLSelectElement>('#prenota select[name=motivo]'), i = Array.from(s.options).findIndex((o) => o.textContent === a.dataset.motivo); if (i >= 0) { s.selectedIndex = i; s.dispatchEvent(new Event('change', { bubbles: true })); } }
  if (a.dataset.sedeVai) { const s = q<HTMLSelectElement>('#prenota select[name=sede]'); s.selectedIndex = +a.dataset.sedeVai; s.dispatchEvent(new Event('change', { bubbles: true })); }
  if (lenis) { e.preventDefault(); lenis.scrollTo(d, { offset: d.hasAttribute('data-scena') ? 0 : -90 }); } });
const visto = (el: Element, f: (v: boolean) => void) => new IntersectionObserver(([e]) => f(e.isIntersecting), { rootMargin: '80px' }).observe(el);
const ciclo = (el: Element, f: (ms: number, t: number) => void) => { let on = false, u = 0; const g = (t: number) => { if (!on) return; f(Math.min(120, t - u), t); u = t; requestAnimationFrame(g); }; visto(el, (v) => { if (v && !on) { on = true; u = performance.now(); requestAnimationFrame(g); } else if (!v) on = false; }); };
if (!ridotto) { gsap.from('[data-riga]', { yPercent: 110, duration: 1, ease: 'power4.out', stagger: 0.1, delay: 0.15 }); gsap.from('[data-entra]', { y: 22, opacity: 0, duration: 0.8, stagger: 0.1, delay: 0.5, clearProps: 'all' }); }
let mx = 0, my = 0; addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });

/** Un occhio che si muove verso lo stato voluto, batte le palpebre e guarda il puntatore. Ridisegna solo quando serve. */
class Occhio {
  O: Ottica; s: StatoP = { ...BASEP }; m: StatoP = { ...BASEP }; private bat = 1; private pross = 1800; private da = 0; private firma = ''; segue = true; vel = 190; larga = 0;
  constructor(public c: HTMLCanvasElement, lato: number) { this.O = new Ottica(c, PALPEBRA, lato); if (!this.O.ok) throw new Error('webgl'); addEventListener('resize', () => { this.O.misura(); this.firma = ''; }); }
  salta() { Object.assign(this.s, this.m); }
  battito(ms: number) { this.da += ms; if (this.da > this.pross) { const f = this.da - this.pross; this.bat = f < 90 ? 1 - f / 90 : f < 130 ? 0 : f < 300 ? sm(130, 300, f) : 1; if (f > 300) { this.da = 0; this.pross = 2600 + Math.random() * 3200; } } return this.bat; }
  passo(ms: number) { const k = ridotto ? 1 : 1 - Math.exp(-ms / this.vel); for (const n of Object.keys(this.s) as (keyof StatoP)[]) this.s[n] = n === 'blo' ? this.m[n] : lerp(this.s[n], this.m[n], k);
    if (this.segue && !ridotto && largo.matches) { const r = this.c.getBoundingClientRect(); this.m.gx = clamp((mx - r.left - r.width / 2) / innerWidth * 1.5, -1, 1); this.m.gy = clamp(-(my - r.top - r.height / 2) / innerHeight * 1.3, -1, 1); }
    this.disegna({ ...this.s, apre: this.s.apre * (ridotto ? 1 : this.battito(ms)) }, ms); }
  disegna(s: StatoP, ms = 16) { if (this.larga) s = { ...s, h: Math.max(s.h, this.larga * (s.tras > 0 ? 1 + 0.27 * s.tras : 1) * this.c.clientHeight / Math.max(1, this.c.clientWidth)) }; const f = Object.values(s).map((v) => v.toFixed(3)).join() + ((s.tras > 0.05 && s.via > 0.05) || s.dcr > 0.05 ? performance.now() : ''); if (!ridotto && f === this.firma) return; this.firma = f; if (!this.c.width || this.c.clientWidth < 2) this.O.misura(); applica(this.O, s); this.O.disegna(ms); }
}
const monta = (c: string, img: string, lato: number, box: string, f: (o: Occhio) => void) => { const el = q<HTMLCanvasElement>(c); try { const o = new Occhio(el, lato); ciclo(q(box), (ms) => o.passo(ms)); f(o); return o; } catch { el.hidden = true; q(img).hidden = false; return null; } };

// ---------- la scena: dalla luce della sala alla strada delle lacrime
type K = [number, number]; const ser = (T: number, ...k: K[]) => { if (T <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (T <= k[i][0]) return lerp(k[i - 1][1], k[i][1], sm(k[i - 1][0], k[i][0], T)); return k[k.length - 1][1]; };
export function stato(T: number, t: number, pc: boolean): StatoP {
  const s: StatoP = { ...BASEP }, i = Math.min(5, Math.floor(T)), f = T - i; const z = pc ? 1 : 0.98;
  s.cx = ser(T, [0, 0.05], [0.85, 0.05], [1.15, -0.62], [1.85, -0.62], [2.15, 1.12], [2.85, 1.12], [3.2, 1.2], [4, 1.05], [4.9, 0.95], [5.2, 1.5]); s.cy = ser(T, [0, 0.02], [0.85, 0.02], [1.15, 0.42], [1.85, 0.42], [2.15, -0.16], [2.85, -0.16], [3.2, -0.75], [4.9, -0.75], [5.2, -0.72]);
  s.h = z * ser(T, [0, pc ? 3.7 : 4.8], [0.85, pc ? 3.5 : 4.6], [1.15, 3.1], [1.85, 3], [2.15, 1.55], [2.85, 1.45], [3.2, 4.1], [4.9, 4.2], [5.2, 3.7]);
  s.tras = ser(T, [0.95, 0], [1.2, 1], [1.95, 1], [2.15, 0.35], [2.7, 0.35], [3.05, 1]); s.via = ser(T, [1.1, 0], [1.6, 0.3], [2.1, 0.36], [2.75, 0.43], [3.1, 0.46], [3.85, 1], [4, 1], [4.05, 0.8], [5, 0.8]);
  s.men = ser(T, [0, 0.12], [1.3, 0.16], [2.2, 0.5], [2.8, 0.34], [3.8, 0.1], [4.15, 0.2], [4.6, 1], [5.2, 1], [5.7, 0.12]); s.blo = i >= 4 ? 3 : 0; s.gon = ser(T, [4.1, 0], [4.7, 1], [5.2, 1], [5.6, 0]); s.ros = ser(T, [4.2, 0], [4.7, 0.5], [5.2, 0.5], [5.7, 0]); s.goc = i === 4 ? sm(0.35, 0.95, f) : 0; s.dcr = i === 5 ? sm(0.2, 0.5, f) : 0;
  if (i === 0) { const b = [0.34, 0.62].reduce((a, p) => Math.min(a, clamp(Math.abs(f - p) / 0.09)), 1); s.apre = sm(0, 1, b); } if (i === 1 || i === 3) s.apre = 1 - 0.92 * Math.max(0, 1 - Math.abs(((t / 1000) % 3.6) - 0.2) / 0.13);
  s.gx = Math.sin(t / 2100) * 0.12; return s;
}
function scena() {
  const sez = q('[data-scena]'), palco = q('[data-palco]'), pan = q('[data-pannello]'), foto = q('[data-foto]'), im = q('img', foto), bianco = q('[data-bianco]'), tela = q<HTMLCanvasElement>('[data-c-scena]'), carta = q('[data-carta]'), tappe = qa('[data-tappa]'), vai = qa('[data-vai]');
  document.documentElement.dataset.vivo = 'si'; let E: Occhio; try { E = new Occhio(tela, 780); } catch (e) { delete document.documentElement.dataset.vivo; throw e; }
  const N = tappe.length; let sc = 0, mostra = -2, T = 0; const LUN = 1.15;
  vai.forEach((b, i) => b.addEventListener('click', () => { const h = palco.clientHeight, lun = h * LUN, top = sez.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(palco).top) || 0), y = top + lun + ((i + 0.72) / N) * (sez.offsetHeight - h - lun); if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else scrollTo(0, y); }));
  const FX = 0.875, FY = 0.885; // punto più luminoso della foto
  ciclo(sez, (ms, t) => { const h = palco.clientHeight, W = palco.clientWidth, lun = h * LUN, r = sez.getBoundingClientRect(), top = parseFloat(getComputedStyle(palco).top) || 0, y = clamp(top - r.top, 0, sez.offsetHeight - h); sc += (y - sc) * (1 - Math.exp(-ms / 90)); if (Math.abs(y - sc) < 0.4) sc = y;
    const p = clamp(sc / lun), pc = largo.matches; T = clamp((sc - lun) / (sez.offsetHeight - h - lun)) * N;
    // la foto: cornice iniziale, poi la camera entra nella luce
    const w0 = pc ? Math.max(W * 0.52, h * 0.68) : W, h0 = w0 * 1.3333, x0 = pc ? W - w0 : 0, y0 = pc ? -h0 * 0.075 : -h0 * 0.085; const e = Math.pow(sm(0.04, 0.86, p), 1.5), S = Math.exp(e * 2.75); const bx = x0 + FX * w0, by = y0 + FY * h0; const tx = lerp(bx, pc ? W * 0.68 : W * 0.5, sm(0.1, 0.8, p)), ty = lerp(by, pc ? h * 0.5 : h * 0.34, sm(0.1, 0.8, p));
    if (p < 1) { foto.style.visibility = 'visible'; im.style.width = `${w0}px`; im.style.transform = `translate3d(${Math.max(tx - FX * w0 * S, Math.min(x0, W - w0 * S))}px,${Math.max(ty - FY * h0 * S, Math.min(y0, h - h0 * S))}px,0) scale(${S})`; bianco.style.opacity = String(sm(0.5, 0.86, p)); foto.style.clipPath = pc || p > 0.3 ? 'none' : `inset(0 0 ${Math.max(0, (h - h * 0.54) * (1 - sm(0, 0.3, p)))}px 0)`; foto.style.opacity = '1'; if (p > 0.88) foto.style.opacity = String(1 - sm(0.88, 0.99, p)); } else foto.style.visibility = 'hidden';
    const via = sm(0.04, 0.3, p); pan.style.opacity = String(1 - via); pan.style.transform = `translate3d(0,${-via * 50}px,0)`; pan.style.visibility = via > 0.98 ? 'hidden' : 'visible';
    if (p > 0.82) { const s = stato(T, t, pc); s.lux = 1 - sm(0.88, 1, p); if (T < 0.12) s.apre = Math.min(s.apre, sm(0.9, 1, p)); if (pc && !ridotto) { const b = tela.getBoundingClientRect(); s.gx += clamp((mx - b.left - b.width / 2) / innerWidth, -0.5, 0.5) * 0.7; } E.disegna(s, ms); } tela.style.visibility = p > 0.82 ? 'visible' : 'hidden';
    const i = p >= 1 ? Math.min(N - 1, Math.floor(T)) : -1; carta.dataset.on = i >= 0 ? 'si' : 'no'; if (i !== mostra) { mostra = i; tappe.forEach((x, k) => (x.dataset.on = k === i ? 'si' : k < i ? 'prima' : 'dopo')); vai.forEach((b, k) => (k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'))); }
    vai.forEach((b, k) => b.style.setProperty('--p', String(clamp(T - k)))); });
}
if (!ridotto) try { scena(); } catch { /* restano foto e passi fermi */ }

// ---------- palpebre
{ const btn = qa('[data-pal]'), g = q<HTMLInputElement>('[data-grado]'), cam = q('[data-cam]'), fg = q<HTMLImageElement>('[data-pal-img]'); let id = 0; let O: Occhio | null = null;
  const agg = () => { const P = D.palpebre[id], v = +g.value / 100; cam.dataset.q = P.id; cam.style.setProperty('--v', String(v)); q('[data-pa-v]').textContent = P.vista[v < 0.34 ? 0 : v < 0.7 ? 1 : 2];
    if (!O) return; const m: StatoP = { ...BASEP, cx: 0.1, cy: 0.08, h: 4.1 }; if (P.id === 'pelle') m.der = 0.12 + v * 0.88; if (P.id === 'ptosi') m.pto = v * 0.98; if (P.id === 'dentro') { m.ent = 0.35 + 0.65 * v; m.ros = 0.15 + v * 0.8; m.men = 0.25 + v * 0.35; } if (P.id === 'fuori') { m.ect = 0.25 + v * 0.75; m.men = 0.4 + v * 0.3; m.goc = v > 0.6 ? 0.55 : 0; } if (P.id === 'gialle') m.xan = 0.35 + v * 0.65; O.m = m; };
  const mostra = (i: number) => { id = i; premi(btn, btn[i]); const P = D.palpebre[i]; q('[data-pa-t]').textContent = P.titolo; q('[data-pa-d]').textContent = P.testo; q('[data-pa-c]').textContent = P.cura; q('[data-pa-p]').dataset.motivo = P.mot; const a = q<HTMLAnchorElement>('[data-pa-a]'); a.href = D.base + P.href; a.textContent = P.link; fg.src = `${D.I}p-${P.id}.webp`; agg(); };
  btn.forEach((b, i) => b.addEventListener('click', () => mostra(i))); g.addEventListener('input', agg); O = monta('[data-c-pal]', '[data-pal-img]', 640, '[data-pal-box]', (o) => { o.larga = 4.1; o.s = { ...BASEP, cx: 0.1, cy: 0.08, h: 4.1 }; }); mostra(0); }

// ---------- la prova del colorante
{ const btn = qa('[data-cau]'), min = q<HTMLInputElement>('[data-minuti]'), pel = q('[data-pelle]'), parti = q('[data-parti]'), et = q('[data-pr-m]'), fg = q<HTMLImageElement>('[data-pro-img]'); let id = 3, sotto = false, corre = 0, O: Occhio | null = null;
  const agg = () => { const C = D.prova[id], m = +min.value / 10, fine = m >= 4.9, u = Math.floor(m + 0.02), se = Math.round(((m - u) * 60) / 5) * 5; et.textContent = m < 0.05 ? 'Pronto' : `${u}:${String(Math.max(0, se) % 60).padStart(2, '0')}`; q('[data-pr-t]').textContent = m < 0.05 ? C.prima : fine ? C.titolo : 'Aspettiamo i cinque minuti'; q('[data-pr-d]').textContent = m < 0.05 ? C.inizio : fine ? C.testo : C.durante; const ur = q('[data-pr-u]'); ur.hidden = !(fine && C.urg); ur.textContent = C.urg ?? ''; q('[data-pr-az]').hidden = !fine; q('[data-pr-w]').hidden = !C.urg;
    pel.setAttribute('aria-pressed', String(sotto)); fg.src = `${D.I}c-${id === 0 || id === 1 ? 'aperto' : 'chiuso'}.webp`; if (!O) return;
    const s: StatoP = { ...BASEP, cx: sotto ? 0.62 : 0.12, cy: sotto ? -0.5 : -0.3, h: sotto ? 4.6 : 4.2, tras: sotto ? 1 : 0 }, on = sm(0, 0.12, m), k = C.id; if (k === 'canale') s.gon = 0.55; if (k === 'fuori') s.ect = 0.62; if (k === 'vento') s.ros = 0.55;
    const pas = k === 'niente' || k === 'vento'; const resta = pas ? 1 - sm(0.3, 3.4, m) : 1 - 0.12 * m / 5; s.men = m < 0.02 ? (k === 'niente' ? 0.1 : k === 'vento' ? 0.05 : 0.45) : 0.08 + 0.78 * resta; s.colo = on * (pas ? 0.15 + 0.85 * resta : 1);
    s.blo = k === 'canalicolo' ? 2 : k === 'canale' ? 3 : 0; s.via = m < 0.02 ? 0 : pas ? lerp(0.38, 1, sm(0.2, 3, m)) : k === 'fuori' ? 0.36 : k === 'canalicolo' ? lerp(0.38, 0.55, sm(0.2, 1.6, m)) : lerp(0.38, 0.8, sm(0.2, 2.4, m)); s.goc = pas ? 0 : sm(1.6, 5, m) * 0.95; O.m = s; };
  const ferma = () => { cancelAnimationFrame(corre); corre = 0; };
  const via = () => { ferma(); if (ridotto) { min.value = '50'; agg(); return; } const t0 = performance.now(); const f = (t: number) => { const k = clamp((t - t0) / 6500); min.value = String(Math.round(k * 50)); agg(); if (k < 1) corre = requestAnimationFrame(f); else corre = 0; }; min.value = '0'; corre = requestAnimationFrame(f); };
  btn.forEach((b, i) => b.addEventListener('click', () => { id = i; premi(btn, b); if (O && !ridotto) { O.m = { ...O.m, via: 0, goc: 0 }; O.s.via = 0; O.s.goc = 0; } if (+min.value > 0) via(); else agg(); })); parti.addEventListener('click', via); min.addEventListener('input', () => { ferma(); agg(); }); pel.addEventListener('click', () => { sotto = !sotto; agg(); });
  O = monta('[data-c-pro]', '[data-pro-img]', 660, '[data-pro-box]', (o) => { o.larga = 4; }); agg(); O?.salta(); }

// ---------- un mese dopo
{ const r = q<HTMLInputElement>('[data-giorno]'), tac = qa('[data-vaig]'), fg = q<HTMLImageElement>('[data-dopo-img]'); let O: Occhio | null = null; let ultimo = '';
  const agg = () => { const g = +r.value, d = [...D.dopo].reverse().find((v: any) => g >= v.da); q('[data-do-g]').textContent = g < 0 ? 'Prima' : g === 0 ? 'La sera stessa' : g === 1 ? 'Il giorno dopo' : `Dopo ${g} giorni`; if (ultimo !== d.da) { ultimo = d.da; q('[data-do-t]').textContent = d.testo; q('[data-do-l]').innerHTML = d.cose.map((c: string) => `<li>${c}</li>`).join(''); fg.src = `${D.I}d-${d.img}.webp`; }
    tac.forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.vaig! === g))); if (!O) return; O.m = { ...BASEP, cx: 0.1, cy: 0.05, h: 3.9, der: g < 0 ? 0.88 : 0, seg: g < 0 ? 1 : g <= 6 ? 1 : 0, cuc: g < 0 ? 0 : g <= 6 ? 1 : g <= 9 ? 0.18 : 0, liv: g < 0 ? 0 : g === 0 ? 0.6 : g <= 2 ? 1 : Math.pow(clamp(1 - (g - 2) / 17), 1.2), gia: sm(4, 11, g), apre: g < 0 ? 1 : g === 0 ? 0.66 : g <= 2 ? 0.58 : lerp(0.58, 1, sm(2, 10, g)), men: g >= 0 && g < 7 ? 0.3 : 0.14 }; };
  r.addEventListener('input', agg); tac.forEach((b) => b.addEventListener('click', () => { r.value = b.dataset.vaig!; agg(); })); O = monta('[data-c-dopo]', '[data-dopo-img]', 700, '[data-dopo-box]', (o) => { o.larga = 4; }); agg(); O?.salta(); }

// ---------- la mappa dei luoghi
{ const box = q('[data-mappa-box]'), c = q<HTMLCanvasElement>('[data-c-mappa]'), x = c.getContext('2d')!, btn = qa('[data-luogo]'); let id = 0, W = 0, H = 0, P: number[] = [], sporco = true, k = 1, tocco = false, primo = 0; const L = D.viaggio as any[]; const cam = { lo: L[0].lo, la: L[0].la, z: L[0].z }, da = { ...cam };
  const misura = () => { const d = Math.min(2, devicePixelRatio); W = c.clientWidth; H = c.clientHeight; c.width = W * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); sporco = true; };
  const pos = (lo: number, la: number): [number, number] => { const s = H / cam.z; return [W * 0.5 + (lo - cam.lo) * s, H * 0.5 - (la - cam.la) * s * 1.12]; };
  const area = (lo: number, la: number) => (lo > -18 && lo < 52 && la < 37 && la > -36 && !(lo > 35 && la > 12 && lo > 43 + (12 - la))) || (lo > 34 && lo < 60 && la > 12 && la < 38);
  const dis = (t: number) => { x.clearRect(0, 0, W, H); const s = H / cam.z, V = L[id], r = clamp(s * 0.4, 1.3, 5.5); for (let i = 0; i < P.length; i += 2) { const la = P[i] / 10, lo = P[i + 1] / 10, [a, b] = pos(lo, la); if (a < -8 || b < -8 || a > W + 8 || b > H + 8) continue; const on = V.zona && area(lo, la); x.fillStyle = on ? '#82E0FF' : '#5B93AB'; x.beginPath(); x.arc(a, b, on ? r * (0.8 + 0.45 * sm(-0.3, 1, Math.sin(t / 650 + lo * 0.16 + la * 0.11))) : r, 0, 7); x.fill(); }
    const v = L[id - 1]; if (v && !V.zona) { const [ax, ay] = pos(v.lo, v.la), [bx, by] = pos(V.lo, V.la), n = 60, u = sm(0.15, 0.95, k), d = Math.hypot(bx - ax, by - ay); if (d > 14) { x.strokeStyle = '#82E0FF'; x.lineWidth = 2.5; x.beginPath(); for (let i = 0; i <= n * u; i++) { const f = i / n, a = lerp(ax, bx, f) + Math.sin(f * Math.PI) * d * 0.14, b = lerp(ay, by, f); i ? x.lineTo(a, b) : x.moveTo(a, b); } x.stroke(); } }
    L.forEach((l, i) => { if (l.zona || i > id) return; const [a, b] = pos(l.lo, l.la), q1 = i === id; if (q1) { x.fillStyle = 'rgba(130,224,255,.28)'; x.beginPath(); x.arc(a, b, 15 + (ridotto ? 0 : 5 * Math.sin(t / 480)), 0, 7); x.fill(); } x.fillStyle = q1 ? '#fff' : '#82E0FF'; x.beginPath(); x.arc(a, b, q1 ? 7.5 : 5, 0, 7); x.fill(); }); };
  const vai = (i: number) => { id = i; premi(btn, btn[i]); Object.assign(da, cam); k = ridotto ? 1 : 0; const V = L[i]; if (ridotto) { cam.lo = V.lo; cam.la = V.la; cam.z = V.z; } q('[data-ma-a]').textContent = V.anni; q('[data-ma-t]').textContent = V.testo; sporco = true; if (ridotto) dis(0); };
  btn.forEach((b, i) => b.addEventListener('click', () => { tocco = true; vai(i); })); fetch(`${D.I}terra.json`).then((r) => r.json()).then((d) => { P = d; sporco = true; if (ridotto) { misura(); dis(0); } }); addEventListener('resize', () => { misura(); if (ridotto) dis(0); }); misura(); vai(0);
  if (!ridotto) ciclo(box, (ms, t) => { if (Math.abs(c.clientWidth - W) > 1) misura(); const V = L[id]; if (k < 1) { k = Math.min(1, k + ms / 1700); const e = sm(0, 0.8, k); cam.lo = lerp(da.lo, V.lo, e); cam.la = lerp(da.la, V.la, e); cam.z = lerp(da.z, V.z, e) + Math.sin(e * Math.PI) * Math.min(26, Math.abs(da.la - V.la) * 0.35); sporco = true; } else if (!tocco) { primo += ms; if (primo > 1500) { primo = 0; if (id < L.length - 1) vai(id + 1); else tocco = true; } } dis(t); }); }
if (!ridotto) { gsap.from('.vl-stu__g figure > div', { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'power3.inOut', stagger: 0.14, clearProps: 'clipPath', scrollTrigger: { trigger: '.vl-stu__g', start: 'top 78%' } }); gsap.fromTo('.vl-chi__f img', { yPercent: -7 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.vl-chi__f', start: 'top bottom', end: 'bottom top', scrub: true } }); }
(window as any).__pronto = true;
