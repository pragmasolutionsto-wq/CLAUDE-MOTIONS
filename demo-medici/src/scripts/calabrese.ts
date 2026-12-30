// Interattivi della demo Calabrese (layout "fibra"): la sala si spegne e si entra nell'occhio con la luce in mano, che cosa si vede quando la retina si ammala, iniezioni con intervallo da decidere, bolla di gas e posizione della testa.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { Quaternion, Vector3, Euler } from 'three';
import { Vitreo, BASEV, type StatoV } from './vitreo';
import { Modellino, BASEB, dirRetina, quota, type StatoB } from './modellino';
import { Ottica } from './ottica';
import { OCT, VISTA } from './macula';
import { retina } from './fondo';
gsap.registerPlugin(ScrollTrigger);
const q = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!; const qa = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));
const D = JSON.parse(q('#fb-dati').textContent!); const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches, largo = matchMedia('(min-width: 1000px)');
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
const dp = new URLSearchParams(location.search).get('oggi'); const oggi = dp ? new Date(`${dp}T12:00:00`) : new Date(new Date().setHours(12, 0, 0, 0));
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre']; const traSett = (n: number) => { const d = new Date(oggi); d.setDate(d.getDate() + n * 7); return d; };
const gm = (d: Date) => `${d.getDate() === 1 ? '1º' : d.getDate()} ${MESI[d.getMonth()]} ${d.getFullYear()}`;
let base: HTMLCanvasElement | null = null; const fondo = () => (base ??= retina());

// ---------- la scena: la sala si spegne, si entra nell'occhio, la luce la muove chi guarda
const PX = 940, PY = 768, FW = 2400, FH = 1350; const STR: [number, number] = [525, 450]; // punto acceso sul telo; rottura della retina
const punto = (k: number): [number, number] => { const g = ((k % 13) / 13) * 6.2832 + (k >= 13 ? 0.24 : 0), r = k >= 13 ? 0.185 : 0.135; return [STR[0] + Math.cos(g) * r * 750, STR[1] - Math.sin(g) * r * 1.05 * 750]; };
type K = [number, number]; const ser = (T: number, ...k: K[]) => { if (T <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (T <= k[i][0]) return lerp(k[i - 1][1], k[i][1], sm(k[i - 1][0], k[i][0], T)); return k[k.length - 1][1]; };
export function stato(T: number, t: number, pc: boolean): StatoV {
  const s: StatoV = { ...BASEV }, i = Math.min(5, Math.floor(T)), f = T - i, w = t / 1000; const z = pc ? 1 : 1.12;
  s.cx = ser(T, [0, 780], [1.75, 780], [2.15, 700], [2.95, 700], [3.2, 640], [4.9, 700], [5.2, 640]); s.cy = ser(T, [0, 750], [1.75, 750], [2.15, 765], [2.95, 765], [3.2, 620], [4.9, 660], [5.2, 560]); s.fov = z * ser(T, [0, 64], [1.75, 60], [2.15, 34], [2.95, 34], [3.2, 60], [4.9, 58], [5.2, 44]);
  s.lx = ser(T, [0, 760], [1.8, 740], [2.15, 690], [2.95, 690], [3.2, 600], [4.9, 640], [5.2, 570]) + Math.sin(w * 0.55) * (i === 0 ? 210 : 46); s.ly = ser(T, [0, 740], [1.8, 720], [2.15, 770], [2.95, 770], [3.2, 580], [4.9, 620], [5.2, 510]) + Math.cos(w * 0.43) * (i === 0 ? 150 : 34); s.ld = ser(T, [0, 0.74], [1, 0.9], [1.8, 0.85], [2.15, 0.52], [2.95, 0.52], [3.2, 0.86], [4.9, 0.86], [5.2, 0.7]);
  s.vit = i < 2 ? ser(T, [0, 0.3], [0.9, 0.3], [1.1, 1]) : 0; s.tolto = i === 1 ? sm(0.25, 0.86, f) : 0; s.memb = ser(T, [1.9, 0], [2.12, 1], [2.86, 1], [2.96, 0]); s.pela = i === 2 ? sm(0.42, 0.86, f) : 0; s.rughe = ser(T, [1.9, 0], [2.12, 1], [2.45, 1], [2.9, 0.12], [3, 0]);
  s.dist = ser(T, [2.98, 0], [3.4, 1], [4.2, 1], [4.8, 0]); s.rott = ser(T, [3.05, 0], [3.35, 1]); s.gas = i === 4 ? sm(0.24, 0.9, f) : T >= 5 ? 1 : 0;
  s.ferro = [0, 1, 2, 0, 1, 3][i]; s.entra = s.ferro ? sm(0.08, 0.28, f) * (i === 5 ? 1 : 1 - sm(0.9, 0.99, f)) : 0;
  if (i === 1) { s.fx = 800 + Math.sin(w * 0.9) * 130 - f * 60; s.fy = 650 + Math.cos(w * 0.7) * 95; s.fd = 0.5 + 0.12 * Math.sin(w * 1.1); }
  if (i === 2) { s.fx = lerp(760, 690, s.pela); s.fy = lerp(690, 735, s.pela); s.fd = lerp(0.03, 0.46, s.pela) + 0.006 * Math.sin(w * 1.6); s.apre = s.pela > 0.01 ? 0 : 1 - sm(0.3, 0.4, f); }
  if (i === 4) { s.fx = 940; s.fy = 720; s.fd = 0.1; }
  if (i === 5) { const n = sm(0.22, 0.8, f) * 26; s.punti = Math.floor(n); const [a, b] = punto(Math.min(25, s.punti)), fr = n % 1; s.fx = a; s.fy = b; s.fd = 0.24; s.spara = n > 0.02 && n < 25.99 ? sm(0.45, 0.6, fr) * (1 - sm(0.85, 1, fr)) : 0; }
  return s;
}
function scena() {
  const sez = q('[data-scena]'), palco = q('[data-palco]'), pan = q('[data-pannello]'), foto = q('[data-foto]'), cam = q('[data-camera]'), buia = q('[data-buia]'), tela = q<HTMLCanvasElement>('[data-c-scena]'), carta = q('[data-carta]'), tappe = qa('[data-tappa]'), vai = qa('[data-vai]'), mano = q('[data-mano]');
  document.documentElement.dataset.vivo = 'si'; let M: Vitreo; try { M = new Vitreo(tela, fondo()); } catch (e) { delete document.documentElement.dataset.vivo; throw e; }
  const N = tappe.length; let sc = 0, primo = true, mostra = -2, u = performance.now(), T = 0, dito: [number, number] | null = null, tocco = -1e9, lx = 760, ly = 740, usata = false;
  const lunghi = () => ({ h: palco.clientHeight, lun: palco.clientHeight * 1.3 });
  vai.forEach((b, i) => b.addEventListener('click', () => { const { h, lun } = lunghi(), top = sez.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(palco).top) || 0), y = top + lun + ((i + (i === 0 ? 0.5 : 0.8)) / N) * (sez.offsetHeight - h - lun); lenis ? lenis.scrollTo(y, { duration: 2.2 }) : scrollTo({ top: y }); }));
  const segui = (e: PointerEvent) => { if (mostra < 0) return; dito = [e.clientX, e.clientY]; tocco = performance.now(); if (!usata) { usata = true; mano.dataset.via = 'si'; } }; palco.addEventListener('pointermove', segui); palco.addEventListener('pointerdown', segui);
  new ResizeObserver(() => M.misura()).observe(palco);
  const passo = (t: number) => {
    requestAnimationFrame(passo); const ms = Math.min(120, t - u); u = t; const r = sez.getBoundingClientRect(); document.body.classList.toggle('fb-in', r.bottom > innerHeight * 0.6 && r.top < -innerHeight * 0.3); if (r.bottom < -50 || r.top > innerHeight) return;
    const top = parseFloat(getComputedStyle(palco).top) || 0, w = palco.clientWidth, { h, lun } = lunghi(), y = Math.max(0, top - r.top); sc = primo || Math.abs(sc - y) > h * 2 ? y : lerp(sc, y, 1 - Math.pow(0.0005, ms / 1000)); primo = false; const kk = clamp(sc / lun), p = clamp((sc - lun) / Math.max(1, sez.offsetHeight - h - lun)); T = p * (N - 0.02); const pc = largo.matches;
    // la foto: prima dentro il suo riquadro, poi a tutta scena mentre la sala si spegne
    const L0 = pc ? w * 0.385 : 0, H0 = pc ? h : Math.min(h * 0.56, w * 1.02), a = sm(0.02, 0.4, kk), Lx = lerp(L0, 0, a), Hx = lerp(H0, h, a), W0 = w - L0; const s0 = Math.max(W0 / (pc ? 1660 : 1000), H0 / FH), s1 = Math.max(w / FW, h / FH) * 1.05, zoom = sm(0.34, 0.86, kk); const s = lerp(s0, s1, a) * Math.pow(pc ? 6 : 7, zoom);
    const x0 = pc ? L0 - 190 * s0 : -250 * s0, y0 = pc ? Math.min(0, (H0 - FH * s0) * 0.35) : Math.min(0, H0 - FH * s0) * 0.5, ax = x0 + PX * s0, ay = y0 + PY * s0, bx = clamp(w * 0.5, w - (FW - PX) * s1, PX * s1), by = clamp(h * 0.5, h - (FH - PY) * s1, PY * s1); const px = lerp(ax, bx, a), py = lerp(ay, by, a);
    foto.style.clipPath = `inset(0 0 ${h - Hx}px ${Lx}px)`; cam.style.transform = `translate(${px - PX * s}px,${py - PY * s}px) scale(${s})`; buia.style.opacity = String(sm(0.16, 0.44, kk)); foto.style.visibility = kk > 0.92 ? 'hidden' : 'visible';
    pan.style.opacity = String(1 - sm(0.03, 0.2, kk)); pan.style.visibility = kk > 0.21 ? 'hidden' : 'visible'; if (!pc) pan.style.setProperty('--ty', `${H0}px`);
    const apre = sm(0.52, 0.9, kk), raggio = apre * apre * Math.hypot(w, h) * 0.75 + (apre > 0 ? 14 * s0 : 0); tela.style.visibility = apre > 0 ? 'visible' : 'hidden'; tela.style.clipPath = apre >= 1 ? 'none' : `circle(${raggio}px at ${px}px ${py}px)`;
    const at = kk < 0.94 ? -1 : Math.min(N - 1, Math.floor(T)); if (at !== mostra) { mostra = at; tappe.forEach((l, i) => { l.dataset.on = i === at ? 'si' : i < at ? 'prima' : ''; }); vai.forEach((b, i) => { if (i === at) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); carta.dataset.on = at >= 0 ? 'si' : ''; mano.dataset.on = at >= 0 ? 'si' : ''; }
    if (apre > 0) { const st = stato(T, t, pc); st.sx = pc ? 0.15 * sm(0.6, 1, kk) : 0; st.sy = pc ? 0 : -(carta.offsetHeight / 2 / h) * sm(0.6, 1, kk); const m = dito && t - tocco < 3200 ? M.tocca(dito[0], dito[1]) : null; const [gx, gy] = m || [st.lx, st.ly], v = 1 - Math.pow(m ? 0.0004 : 0.06, ms / 1000); lx = lerp(lx, gx, v); ly = lerp(ly, gy, v); st.lx = lx; st.ly = ly; st.luce = sm(0.5, 0.8, kk) * (st.gas > 0 && T < 5 ? 1.05 : 1); M.disegna(st, ms); }
  }; requestAnimationFrame(passo); (window as any).__fb = { M, get T() { return T; }, get luce() { return [lx, ly]; } };
}

// ---------- che cosa vede Lei
function sintomi() {
  const box = q('[data-vista]'), cg = q<HTMLCanvasElement>('[data-c-vista]'), c = q<HTMLCanvasElement>('[data-c-sopra]'), x = c.getContext('2d')!, btn = qa('[data-sint]'), im = q<HTMLImageElement>('[data-vista-img]'); let id = 0, k = 0, O: Ottica | null = null, W = 0, H = 0, mx = 0, my = 0, ex = 0, ey = 0, vx = 0;
  let se = 5; const rn = () => (se = (se * 16807) % 2147483647) / 2147483647; const mos = Array.from({ length: 120 }, (_, i) => ({ x: rn(), y: rn(), r: 2 + rn() * 5, z: 0.4 + rn() * 0.9, filo: i % 5 === 0 ? Array.from({ length: 9 }, () => (rn() - 0.5) * 1.5) : null }));
  const mostra = (i: number) => { id = i; k = ridotto ? 1 : 0; const S = D.sintomi[i]; premi(btn, btn[i]); box.dataset.q = S.id; q('[data-si-t]').textContent = S.titolo; q('[data-si-d]').textContent = S.testo; const p = q('[data-si-q]'); p.textContent = S.quando; p.dataset.liv = String(S.liv); q('[data-si-u]').hidden = S.liv < 2; q<HTMLAnchorElement>('[data-si-p]').dataset.motivo = S.mot; q('[data-si-p]').hidden = S.liv >= 2; if (ridotto || !O) setTimeout(() => passo(16, 4300), 30); };
  btn.forEach((b, i) => b.addEventListener('click', () => mostra(i)));
  const misura = () => { W = box.clientWidth; H = box.clientHeight; const d = Math.min(2, devicePixelRatio); c.width = W * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); O?.misura(); };
  const via = () => { try { const t = document.createElement('canvas'); t.width = t.height = 1024; const nw = im.naturalWidth, nh = im.naturalHeight; t.getContext('2d')!.drawImage(im, (nw - nh) / 2, 0, nh, nh, 0, 0, 1024, 1024); O = new Ottica(cg, VISTA, 900); if (!O.ok) O = null; else { O.maschera(t); im.style.opacity = '0'; } } catch { O = null; } if (!O) cg.hidden = true; misura(); if (ridotto) passo(16, 4300); };
  new ResizeObserver(misura).observe(box); box.addEventListener('pointermove', (e) => { const b = box.getBoundingClientRect(); mx = (e.clientX - b.left) / b.width - 0.5; my = (e.clientY - b.top) / b.height - 0.5; });
  const passo = (ms: number, t: number) => {
    k = Math.min(1, k + ms / 1500); const e = sm(0, 1, k), S = D.sintomi[id].id as string; const ox = ex; ex = lerp(ex, mx, 0.05); ey = lerp(ey, my, 0.05); vx = lerp(vx, ex - ox, 0.1);
    if (O) { O.set('F', S === 'storte' ? e * 0.95 : 0); O.set('X', 0); O.set('C', 0); O.set('S', Math.min(0.62, (0.98 * H) / W)); O.set('P', 0.5 + ex * 0.05, 0.5 - ey * 0.05); O.disegna(ms); } else { const f = `${D.I}${S === 'storte' ? 'v-storte' : 'strada'}.webp`; if (im.getAttribute('src') !== f) im.src = f; }
    x.clearRect(0, 0, W, H); const R = Math.max(W, H);
    if (S === 'mosche') for (const m of mos) { const X = ((m.x + ex * 0.35 * m.z + Math.sin(t / 2600 + m.y * 9) * 0.012 + 2) % 1) * W, Y = ((m.y * 1.2 - 0.1 + (t / 60000) * m.z + ey * 0.3 * m.z + 2) % 1.1) * H - 0.05 * H; x.globalAlpha = e * (0.4 + 0.4 * m.z); if (m.filo) { x.strokeStyle = '#1b2024'; x.lineWidth = m.r * 0.55; x.beginPath(); let a = m.x * 6, px = X, py = Y; x.moveTo(px, py); m.filo.forEach((g) => { a += g; px += Math.cos(a) * 11; py += Math.sin(a) * 11; x.lineTo(px, py); }); x.stroke(); } else { x.fillStyle = '#171b1f'; x.beginPath(); x.ellipse(X, Y, m.r, m.r * 0.8, m.x * 3, 0, 7); x.fill(); } }
    if (S === 'lampi') { const g = (t % 2600) / 2600, b = g < 0.05 ? g / 0.05 : g < 0.12 ? 0.35 : g < 0.17 ? 1 : Math.max(0, 1 - (g - 0.17) / 0.22), v = Math.floor(t / 2600) % 3; const al = ridotto ? 0.8 : b * e; for (const [l, o] of [[W * 0.05, 0.12], [W * 0.022, 0.3], [W * 0.007, 1]]) { x.globalAlpha = al * o; x.strokeStyle = '#eef8ff'; x.lineWidth = l; x.lineCap = 'round'; x.beginPath(); const cx = W * 0.5, cy = H * 0.5, a0 = -0.75 + v * 0.2; for (let i = 0; i <= 26; i++) { const a = a0 + (i / 26) * 1.25, z = 1 + 0.022 * Math.sin(i * 2.7 + v) + 0.014 * Math.sin(i * 5.3); const X = cx + Math.cos(a) * W * 0.455 * z, Y = cy + Math.sin(a) * H * 0.47 * z; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); } }
    if (S === 'tenda') { const d = e * 0.56 + 0.012 * Math.sin(t / 1300); for (let i = 0; i < 12; i++) { x.globalAlpha = i === 11 ? 1 : 0.16; x.fillStyle = '#0b0c0f'; x.beginPath(); const of = (1 - i / 11) * W * 0.075; x.moveTo(-9, -9); for (let j = 0; j <= 20; j++) { const Y = (j / 20) * (H + 20) - 10, f = Y / H; x.lineTo(W * (d * 1.02 - f * 0.34 * e + 0.016 * Math.sin(f * 7 + t / 900)) + of - W * 0.05, Y); } x.lineTo(-9, H + 9); x.fill(); } }
    if (S === 'macchia') { const g = x.createRadialGradient(W * (0.5 + ex * 0.4), H * (0.52 + ey * 0.4), R * 0.02, W * (0.5 + ex * 0.4), H * (0.52 + ey * 0.4), R * 0.2); g.addColorStop(0, 'rgba(70,66,68,.97)'); g.addColorStop(0.5, 'rgba(76,72,74,.88)'); g.addColorStop(1, 'rgba(90,86,88,0)'); x.globalAlpha = e; x.fillStyle = g; x.fillRect(0, 0, W, H); } x.globalAlpha = 1;
  }; mostra(0);
  im.complete && im.naturalWidth ? via() : im.addEventListener('load', via, { once: true }); if (!ridotto) ciclo(box, passo);
}

// ---------- iniezioni: allungare, tenere o accorciare
function iniezioni() {
  const box = q('[data-inie]'), cv = q<HTMLCanvasElement>('[data-c-oct]'), casi = qa('[data-occhio]'), az = qa<HTMLButtonElement>('[data-scelta]'), riga = q('[data-riga-anno]'); const TOL = [13, 8, 5]; let id = 0, sett = 8, inter = 4, F = 0, vis = 0, visite: { s: number; f: number }[] = [], fine = false; let O: Ottica | null = null; try { O = new Ottica(cv, OCT, 620); if (!O.ok) O = null; } catch { O = null; } if (!O) { cv.hidden = true; q('[data-oct-img]').hidden = false; }
  const disegna = () => { if (O) { O.set('F', vis); O.set('X', 0.12); O.set('C', 0.8); O.disegna(); } };
  const scrivi = (msg?: string) => {
    q('[data-in-d]').textContent = fine ? 'Un anno dopo' : gm(traSett(sett)); q('[data-in-n]').textContent = String(visite.length); q('[data-in-u]').textContent = visite.length === 1 ? 'iniezione' : 'iniezioni';
    const liq = F > 0.06; q('[data-in-t]').textContent = fine ? D.inie.fine : liq ? D.inie.bagnata : D.inie.asciutta; q('[data-in-p]').textContent = msg || (fine ? '' : visite.length === 3 ? D.inie.avvio : ''); q('[data-in-i]').textContent = fine ? '' : `Ultimo intervallo: ${inter} settimane.`; q('[data-inie]').dataset.liq = liq ? 'si' : '';
    if (!O) q<HTMLImageElement>('[data-oct-img]').src = `${D.I}oct-${liq ? 'bagnata' : 'asciutta'}.webp`;
    riga.innerHTML = Array.from({ length: 12 }, (_, i) => `<i style="left:${(i / 12) * 100}%"></i>`).join('') + visite.map((v) => `<b data-l="${v.f > 0.06 ? 'si' : ''}" style="left:${(v.s / 52) * 100}%"></b>`).join(''); az.forEach((b) => (b.hidden = fine)); q('[data-in-via]').hidden = false;
    const da = vis; gsap.killTweensOf(cv); const o = { v: da }; gsap.to(o, { v: F, duration: ridotto ? 0.01 : 1.1, ease: 'power2.inOut', onUpdate: () => { vis = o.v; disegna(); } });
  };
  const apri = (i: number) => { id = i; premi(casi, casi[i]); sett = 8; inter = 4; F = 0; fine = false; visite = [{ s: 0, f: 1 }, { s: 4, f: 0.4 }, { s: 8, f: 0 }]; scrivi(); };
  az.forEach((b) => b.addEventListener('click', () => { const d = +b.dataset.scelta!, prima = F; inter = clamp(inter + d, 4, 16); const n = sett + inter; const r = Math.max(0, (inter - TOL[id]) / 5) + (prima > 0.06 && d >= 0 ? prima * 0.55 : 0); let msg = ''; if (prima > 0.06 && d > 0) msg = D.inie.errore; else if (prima > 0.06 && d < 0) msg = D.inie.giusto; else if (prima <= 0.06 && d < 0) msg = D.inie.troppo; else if (r > 0.06 && prima <= 0.06) msg = D.inie.limite; else if (prima > 0.06) msg = D.inie.fermo; else msg = d > 0 ? D.inie.calmo : D.inie.tenuto;
    if (n > 52) { fine = true; F = 0; sett = 52; const x = visite.length; scrivi(`${x} iniezioni in un anno. Una al mese, a calendario fisso, sarebbero state 12.${visite.filter((v, i) => i > 2 && v.f > 0.06).length > 2 ? ' La retina però è rimasta bagnata più volte: con le visite si cerca di evitarlo.' : ''}`); return; }
    sett = n; F = clamp(r, 0, 0.95); visite.push({ s: sett, f: F }); scrivi(msg); }));
  casi.forEach((b, i) => b.addEventListener('click', () => apri(i))); q('[data-in-via]').addEventListener('click', () => apri(id)); new ResizeObserver(() => { O?.misura(); disegna(); }).observe(cv.parentElement!); apri(0); (window as any).__in = { get F() { return F; }, get s() { return sett; } };
  if (O && !ridotto) ciclo(box, (ms) => { O!.set('F', vis); O!.set('X', 0.12); O!.set('C', 0.8); O!.disegna(ms); });
}

// ---------- gas e testa
const POSE: Record<string, [number, number, number]> = { dritto: [0, 0, 0], giu: [82, 0, 0], supino: [-86, 0, 0], destro: [0, 0, 84], sinistro: [0, 0, -84] }; // beccheggio, imbardata, rollio in gradi
const ROTT: [number, number][] = [[690, 330], [300, 700], [700, 1190], [660, 780]]; const DUR = [7, 16, 56];
function gas() {
  const box = q('[data-gas-box]'), cv = q<HTMLCanvasElement>('[data-c-gas]'), pose = qa('[data-posa]'), rot = qa('[data-rott]'), gz = qa('[data-gas]'), gi = q<HTMLInputElement>('[data-giorno]'); let M: Modellino | null = null; try { const c = document.createElement('canvas'); c.width = c.height = 1500; c.getContext('2d')!.drawImage(fondo(), 0, 0); M = new Modellino(cv, c); } catch { M = null; cv.hidden = true; q('[data-gas-img]').hidden = false; }
  let posa = 'dritto', ir = 3, ig = 1, g = 3, sporco = true; const RD = Math.PI / 180, quat = (n: string) => { const [a, b, c] = POSE[n]; return new Quaternion().setFromEuler(new Euler(a * RD, b * RD, c * RD, 'XYZ')); }; const guarda = new Quaternion().setFromEuler(new Euler(0.2, -0.86, 0, 'XYZ')); let att = quat(posa); const st: StatoB = { ...BASEB, base: 0, mus: 0, dav: 0, cri: 0, vit: 0.4, iri: 0.9, cor: 1, ret: 0.46, bolla: 0.54, fz: 0 }; let vol = 0.54;
  const volume = (d: number) => 0.72 * Math.pow(Math.max(0, 1 - d / DUR[ig]), 1.4);
  const copre = (n: string, i: number, v: number) => { const d = dirRetina(...ROTT[i]).applyQuaternion(quat(n)); return v > 0.01 && d.y > 1 - 2 * quota(v) + 0.03; };
  const scrivi = () => {
    const v = volume(g), c = copre(posa, ir, v), G = D.gas; q('[data-ga-g]').textContent = g === 0 ? 'Il giorno dell’intervento' : `Giorno ${g}`; const e = q('[data-ga-e]'); e.dataset.ok = v < 0.01 ? 'via' : c ? 'si' : 'no'; e.textContent = v < 0.01 ? 'La bolla è sparita' : c ? 'La bolla appoggia sulla rottura' : 'La bolla non la tocca';
    const buone = Object.keys(POSE).filter((n) => copre(n, ir, v)); q('[data-ga-t]').textContent = v < 0.01 ? G.finita : c ? (g < 5 ? G.bene0 : G.bene) : buone.length ? `Provi ${buone.map((n) => G.nomi[n]).slice(0, 2).join(' oppure ')}.` : G.piccola; q('[data-ga-v]').textContent = v < 0.01 ? G.vedo[2] : v > 0.6 ? G.vedo[0] : G.vedo[1];
    const vs = q('[data-ga-vista]'); vs.style.setProperty('--liv', `${(1 - quota(v)) * 100}%`); vs.dataset.via = v < 0.01 ? 'si' : ''; gi.setAttribute('aria-valuetext', q('[data-ga-g]').textContent!); if (!M) q<HTMLImageElement>('[data-gas-img]').src = `${D.I}gas-${posa}.webp`; sporco = true;
  };
  pose.forEach((b) => b.addEventListener('click', () => { posa = b.dataset.posa!; premi(pose, b); scrivi(); })); rot.forEach((b, i) => b.addEventListener('click', () => { ir = i; premi(rot, b); scrivi(); })); gz.forEach((b, i) => b.addEventListener('click', () => { ig = i; premi(gz, b); gi.max = String(DUR[i]); g = Math.min(g, DUR[i]); gi.value = String(g); q('[data-ga-d]').textContent = D.gas.tipi[i].dura; scrivi(); })); gi.addEventListener('input', () => { g = +gi.value; scrivi(); });
  const passo = (ms: number) => { if (!M) return; const m = quat(posa), d = att.angleTo(m), v = volume(g); if (!sporco && d < 0.002 && Math.abs(vol - v) < 0.002) return; att.slerp(m, ridotto ? 1 : 1 - Math.pow(0.03, ms / 1000)); vol = ridotto ? v : lerp(vol, v, 1 - Math.pow(0.01, ms / 1000)); const w = cv.clientWidth, h = cv.clientHeight; if (!w) return; st.posa = guarda.clone().multiply(att); st.bolla = vol; st.segno = ROTT[ir]; st.x = w / 2; st.y = h * 0.5; st.r = Math.min(w, h) * 0.36; sporco = d > 0.002; M.disegna(st, ms); };
  if (M) { new ResizeObserver(() => { M!.misura(); sporco = true; passo(16); }).observe(cv.parentElement!); ciclo(box, passo); } q('[data-ga-d]').textContent = D.gas.tipi[1].dura; scrivi(); void Vector3; (window as any).__gas = { copre, volume };
}

if (!ridotto) { try { scena(); } catch (e) { console.warn(e); } }
sintomi(); iniezioni(); gas();
if (!ridotto) qa('[data-conta]').forEach((e) => { const n = +e.dataset.conta!, o = { v: 0 }; ScrollTrigger.create({ trigger: e, start: 'top 88%', once: true, onEnter: () => gsap.to(o, { v: n, duration: 1.7, ease: 'power2.out', onUpdate: () => { e.textContent = Math.round(o.v).toLocaleString('it-IT', { useGrouping: true }).replace(/^(\d)(\d{3})$/, '$1.$2'); } }) }); });
(window as any).__pronto = true;
