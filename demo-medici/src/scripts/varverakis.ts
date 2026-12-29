// Pagina "scheletro" (Dott. Varverakis): dalla foto vera allo scheletro 3D, dove fa male / sport, strade della sciatica, carico sul disco, regole di Ottawa, osso ed età, calcio.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { carica, Scheletro, BASE, PIEDE, PUNTI, type Stato, type Vista } from './scheletro3d';
import { Ottica } from './ottica';
gsap.registerPlugin(ScrollTrigger);
const q = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!; const qa = <T extends Element = HTMLElement>(s: string) => Array.from(document.querySelectorAll<T>(s));
const D = JSON.parse(q('#sk-dati').textContent!); const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches, largo = matchMedia('(min-width: 1024px)');
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)); const lerp = (a: number, b: number, t: number) => a + (b - a) * t; const sm = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const wa = (t: string) => `https://wa.me/${D.wa}?text=${encodeURIComponent(t)}`; const premi = (l: HTMLElement[], a: HTMLElement | null) => l.forEach((b) => b.setAttribute('aria-pressed', String(b === a)));
let lenis: Lenis | null = null; if (!ridotto) { lenis = new Lenis({ duration: 1.05 }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis!.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
const scegli = (nome: string, f: (o: HTMLOptionElement, i: number) => boolean) => { const s = q<HTMLSelectElement>(`#prenota select[name=${nome}]`), i = Array.from(s.options).findIndex(f); if (i >= 0) { s.selectedIndex = i; s.dispatchEvent(new Event('change', { bubbles: true })); } };
document.addEventListener('click', (e) => { const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]'); if (!a) return; const d = document.querySelector<HTMLElement>(a.getAttribute('href')!); if (!d) return;
  if (a.dataset.motivo) scegli('motivo', (o) => o.textContent === a.dataset.motivo); if (a.dataset.sede) scegli('sede', (_, i) => i === Number(a.dataset.sede)); if (a.dataset.casa) scegli('sede', (_, i) => i === 2);
  if (lenis) { e.preventDefault(); lenis.scrollTo(d, { offset: -90 }); } });

const COLONNA = new Set(['C', 'T', 'L'].flatMap((c, i) => Array.from({ length: [7, 12, 5][i] }, (_, n) => [c + (n + 1), 'd' + c + (n + 1)]).flat()));
const PARETE = '#5c6f7c', NEBBIA = '#dfe6ea', CUPO = '#3d1019', CIELO = '#c6d4dd';
// ---------- viste: si ridisegnano solo quando servono
type Quadro = { v: Vista; sporco: boolean; sempre?: boolean; on: boolean };
let S: Scheletro | null = null; const quadri: Quadro[] = [];
const vai = (k: Quadro | null, a: Partial<Stato>, durata = 1.1) => { if (!k) return; gsap.to(k.v.s, { ...a, duration: ridotto ? 0 : durata, ease: 'power2.inOut', overwrite: 'auto', onUpdate: () => { k.sporco = true; }, onComplete: () => { k.sporco = true; } }); k.sporco = true; };
const quadro = (sel: string, s: Partial<Stato>, fondo: string): Quadro | null => { if (!S) return null; const c = q<HTMLCanvasElement>(sel); const k: Quadro = { v: S.vista(c, s, fondo), sporco: true, on: false }; new ResizeObserver(() => { S!.misura(k.v); k.sporco = true; }).observe(c); new IntersectionObserver(([e]) => { k.on = e.isIntersecting; if (k.on) k.sporco = true; }, { rootMargin: '80px' }).observe(c); quadri.push(k); return k; };
// computer lento: prima si abbassa la risoluzione, poi si diradano le animazioni continue
let media = 16, prima = 0, conta = 0, ultimaC = 0, lavoro = false; const alleggerisci = () => { if (!S || S.q <= 0.7) return; S.q = S.q > 1 ? 1 : 0.7; quadri.forEach((k) => { S!.misura(k.v); k.sporco = true; }); media = 30; conta = 0; };
const giro = (t = 0) => { requestAnimationFrame(giro); if (lavoro && prima) { media = lerp(media, Math.min(400, t - prima), 0.15); if (++conta > 12 && media > 48) alleggerisci(); } prima = t; lavoro = false;
  const continua = !ridotto && t - ultimaC > (media > 40 ? media * 3 : 24); for (const k of quadri) if (k.on && (k.sporco || (k.sempre && continua))) { if (k.sempre) ultimaC = t; k.sporco = false; S!.disegna(k.v); lavoro = true; } };
const riserve = () => qa<HTMLImageElement>('[data-ris]').forEach((i) => { if (i.dataset.ris === 'osso') return; (i.parentElement!.querySelector('canvas') as HTMLElement).hidden = true; i.hidden = false; });

// ---------- hero
{
  const a = q<HTMLSelectElement>('[data-motivo-h]'), b = q<HTMLSelectElement>('[data-dove-h]'), inv = q<HTMLAnchorElement>('[data-invia]'); const agg = () => { inv.href = wa(`Buongiorno Dottore, vorrei prenotare una visita per ${a.value}, ${b.value}.`); }; [a, b].forEach((s) => s.addEventListener('change', agg));
  if (!ridotto) { gsap.from('[data-riga]', { yPercent: 110, duration: 1, ease: 'power4.out', stagger: 0.12, delay: 0.15 }); gsap.from('[data-entra]', { y: 22, opacity: 0, duration: 0.8, stagger: 0.1, delay: 0.5, clearProps: 'all' }); }
  const f = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long' }); const o = new URLSearchParams(location.search).get('oggi'); qa('[data-prossimo]').forEach((e) => { const d = o ? new Date(o + 'T09:00:00') : new Date(); do d.setDate(d.getDate() + 1); while (d.getDay() !== Number(e.dataset.prossimo) || ['1-1', '6-1', '25-4', '1-5', '2-6', '15-8', '1-11', '8-12', '25-12', '26-12'].includes(`${d.getDate()}-${d.getMonth() + 1}`)); e.textContent = `il prossimo è il ${f.format(d)}`; });
  if (!ridotto) gsap.fromTo('[data-scorre]', { yPercent: -12 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.sk-sedi__i', scrub: true } });
}

// ---------- scena: lo scheletro della foto diventa 3D
function scena3d() {
  const scena = q('[data-scena]'), palco = q('[data-palco]'), hero = q('.sk-hero'), pan = q('[data-pannello]'), foto = q<HTMLImageElement>('[data-foto]'), tappe = qa('[data-tappa]'); document.documentElement.dataset.vivo = 'si';
  const k = quadro('[data-c-scena]', {}, PARETE)!; k.on = false; const LOMBARE = new Set(['L4', 'L5', 'dL4', 'dL5', 'sacro', 'nervo_r', 'nervo_l', 'cauda']); let mostra = -9, sc = 0, primo = true, ultimo = -1;
  // riprese: avanzamento, stato (dx = quanto spostare il soggetto a destra su schermi larghi)
  const T: Partial<Stato> = { az: 0.5, el: 0.1, dist: 16, tx: 0, ty: 13.9, tz: 0.2 }, B: Partial<Stato> = { az: 2.3, el: 0.12, dist: 7.6, tx: -0.1, ty: 9.7, tz: 0.1, nervo: 1, velo: 0.85 }, O: Partial<Stato> = { az: 1.45, el: 0.06, dist: 14.5, tx: 0, ty: 12.6, tz: 0.3, velo: 0.82, vernice: 0.3 }, F: Partial<Stato> = { az: -1.05, el: 0.22, dist: 7, tx: -0.9, ty: 0.75, tz: 0.55, tendini: 1 }, Z: Partial<Stato> = { az: -0.3, el: 0.04, dist: 43, tx: 0, ty: 8.7, tz: 0.2 };
  const K: [number, Partial<Stato>][] = [[0, T], [0.13, { ...T, az: 0.75 }], [0.25, { ...B, ernia: 0 }], [0.4, { ...B, az: 1.9, el: 0.2, dist: 6.4, ernia: 1 }], [0.52, { ...O, crollo: 0 }], [0.63, { ...O, az: 1.6, crollo: 1 }], [0.75, F], [0.87, { ...F, az: -1.35 }], [0.97, Z], [1, Z]];
  const ciclo = (t0: number) => {
    let u = t0; const passo = (t: number) => {
      requestAnimationFrame(passo); const ms = Math.min(100, t - u); u = t; const r = scena.getBoundingClientRect(); if (r.bottom < -50 || r.top > innerHeight) return;
      const g = largo.matches, top = parseFloat(getComputedStyle(palco).top) || 0, w = palco.clientWidth, h = palco.clientHeight, ho = hero.offsetHeight, y = Math.max(0, top - r.top); sc = primo || Math.abs(sc - y) > h * 1.5 ? y : lerp(sc, y, 1 - Math.pow(0.0004, ms / 1000)); primo = false;
      const ini = g ? 0 : ho - h * 0.22, kk = clamp((sc - ini) / (h * (g ? 1.15 : 1))), fine = ini + h * (g ? 1.15 : 1), p = clamp((sc - fine) / Math.max(1, scena.offsetHeight - h - fine));
      // rettangolo della foto sul palco
      const fw = g ? Math.max(w * 0.46, h * 0.75) : Math.max(w, h * 0.76), fh = (fw * 4) / 3, z = g ? lerp(1, 1.12, sm(0, 0.6, kk)) : lerp(1, 1.4, sm(0.4, 0.75, kk)); const fx = g ? w - fw : -(fw - w) * 0.42, fy = -(fh - h) * 0.42; const cx = fx + fw * 0.698, cy = fy + fh * 0.573, mx = g ? 0 : (w * 0.5 - cx) * sm(0.4, 0.75, kk), my = g ? 0 : (h * 0.36 - cy) * sm(0.4, 0.75, kk);
      const X = cx + mx, Y = cy + my, W = fw * z; foto.style.width = fw + 'px'; foto.style.transform = `translate(${X - (cx - fx) * z}px,${Y - (cy - fy) * z}px) scale(${z})`; const op = 1 - sm(0.42, 0.72, kk); foto.style.opacity = String(op); foto.style.visibility = op < 0.01 ? 'hidden' : 'visible';
      if (g) { const e = sm(0.02, 0.6, kk); pan.style.transform = `translate(${-e * 104}%,${Math.min(y, ho)}px)`; pan.style.visibility = e > 0.99 ? 'hidden' : 'visible'; } else { pan.style.transform = ''; pan.style.visibility = ''; }
      // stato di partenza: teschio 3D sopra quello della foto
      const px = (W / 1500) * 201, d0 = h / (2 * Math.tan((13 * Math.PI) / 180) * px), A: Stato = { ...BASE, az: 0.06, el: 0.03, dist: d0, tx: 0, ty: 16.05, tz: 0.55, ox: (X - w / 2) / w, oy: (h / 2 - Y) / h, ombra: 0 };
      let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], t1 = sm(a[0], b[0], p), dx = g ? 0.17 : 0, dy = g ? 0 : 0.17; const m = { ...BASE, ombra: 1 } as any; for (const n of Object.keys(BASE)) m[n] = lerp((a[1] as any)[n] ?? (BASE as any)[n], (b[1] as any)[n] ?? (BASE as any)[n], t1); m.ox = dx; m.oy = dy; if (!g) m.dist *= 1.5 + 0.35 * (1 - sm(0.13, 0.22, p)); if (g && w / h < 1.5) m.dist *= 1.12;
      const e = sm(0.62, 1, kk), F0 = k.v.s as any; for (const n of Object.keys(BASE)) F0[n] = n === 'dist' ? Math.exp(lerp(Math.log(A.dist), Math.log(m.dist), e)) : lerp((A as any)[n], m[n], e);
      k.v.livello = p > 0.2 && p < 0.46 ? 'L5' : undefined; const os = p > 0.46 && p < 0.7; k.v.luce = os ? COLONNA : LOMBARE; k.v.aloni = os ? [[0, 11.2, 0.5, 0.85, sm(0.53, 0.62, p) * 0.9]] : undefined; const firma = kk * 7 + p * 31 + w + h; if (op < 0.995 && firma !== ultimo) { ultimo = firma; S!.disegna(k.v); lavoro = true; }
      const n = kk < 0.94 ? -1 : p < 0.18 ? 0 : p < 0.45 ? 1 : p < 0.68 ? 2 : p < 0.9 ? 3 : 4; if (n !== mostra) { mostra = n; tappe.forEach((el, j) => { el.dataset.on = j === n ? 'si' : 'no'; }); q('.sk-tappe').dataset.aperto = n < 0 ? 'no' : 'si'; } document.body.classList.toggle('sk-dentro', kk > 0.5 && r.bottom > h * 0.8);
    }; requestAnimationFrame(passo);
  }; ciclo(performance.now());
}

// ---------- dove fa male, per punto o per sport
const POSE: Record<string, Partial<Stato>> = {
  corsa: { torace: 6, bacino: 8, ancaR: 62, ginR: 78, cavR: 0, ancaL: -12, ginL: 38, cavL: -30, spR: -48, gomR: 88, spL: 48, gomL: 92, abL: 4, abR: 4, az: -1.05, alto: 0.5 },
  calcio: { torace: 8, bacino: -4, ancaR: 66, ginR: 22, cavR: 20, ancaL: -6, ginL: 14, cavL: -16, spL: 55, abL: 38, gomL: 25, spR: -35, abR: 42, gomR: 25, az: -0.95 },
  pallavolo: { lombi: -14, torace: -8, spR: 168, spL: 150, gomR: 28, gomL: 8, abR: 6, abL: 8, ancaR: -8, ginR: 46, ancaL: -4, ginL: 58, cavR: 28, cavL: 30, alto: 1.6, az: -0.8, collo: -14, ty: 10.4, dist: 52 },
  tennis: { torace: 6, bacino: 6, spR: 62, abR: 40, gomR: 38, spL: 30, abL: 40, gomL: 50, ancaR: 24, ginR: 36, cavR: -18, ancaL: 14, ginL: 24, cavL: -16, az: -0.6 },
  bici: { lombi: 34, torace: 14, collo: -44, bacino: 42, spL: 58, spR: 58, gomL: 22, gomR: 22, ancaR: 112, ginR: 88, cavR: 0, ancaL: 64, ginL: 40, cavL: 0, az: -1.35, alto: 1.2 },
  nuoto: { giro: 86, lombi: -6, collo: -8, spR: 172, gomR: 4, spL: 30, gomL: 24, ancaR: 8, ancaL: -10, ginR: 4, ginL: 16, cavR: 50, cavL: 50, az: -1.2, el: 0.2, alto: 8, ty: 7.6, tz: 1.5, dist: 60, ombra: 0 },
  sci: { lombi: 20, torace: 8, bacino: 30, collo: -30, ancaL: 98, ancaR: 98, ginL: 92, ginR: 92, cavL: -24, cavR: -24, spL: 48, spR: 48, gomL: 70, gomR: 70, abL: 14, abR: 14, az: -1.0 },
  pesi: { lombi: 4, bacino: 34, collo: -14, ancaL: 118, ancaR: 118, ginL: 112, ginR: 112, cavL: -28, cavR: -28, spL: 60, spR: 60, gomL: 120, gomR: 120, abL: 26, abR: 26, az: -0.9 },
};
const NEUTRA: Partial<Stato> = { lombi: 0, torace: 0, collo: 0, bacino: 0, ancaL: 0, ancaR: 0, ginL: 0, ginR: 0, cavL: 0, cavR: 0, spL: 0, spR: 0, abL: 0, abR: 0, gomL: 0, gomR: 0, giro: 0, alto: 0, ombra: 1, el: 0.04 };
const ZG: Record<string, number[]> = Object.fromEntries(D.zone.map((z: any) => [z.id, z.p])); ZG.tibia = [-0.72, 2.6, 0.3, 0.95];
let kDove: Quadro | null = null, modo = 'zona', scelta = '';
const dst = () => (largo.matches ? 43 : 45);
function vediZona(id: string, daTocco = false) {
  const z = D.zone.find((k: any) => k.id === id); scelta = id; premi(qa('[data-zona]'), q(`[data-zona="${id}"]`)); q('[data-zona-e]').innerHTML = `<h3 class="font-head">${z.titolo}</h3><p>${z.puo}</p><p><b>Intanto.</b> ${z.fare}</p><p class="sk-subito"><b>Non aspetti.</b> ${z.subito}</p>`;
  q<HTMLAnchorElement>('[data-dove-m]').href = wa(`Buongiorno Dottore, vorrei prenotare una visita per ${z.frase}.`); if (!kDove) return; kDove.v.aloni = [z.p];
  const dietro = id === 'dorso' || id === 'tallone' || id === 'schiena'; const alto = clamp(z.p[1], 3.2, 13.6); vai(kDove, { ...NEUTRA, dist: 21, ty: alto, tx: z.p[0] * 0.5, ...(daTocco ? {} : { az: id === 'tallone' ? -2.2 : dietro ? 2.7 : id === 'gomito' ? -0.9 : -0.35 }) });
}
function vediSport(id: string) {
  const s = D.sport.find((k: any) => k.id === id); premi(qa('[data-sport]'), q(`[data-sport="${id}"]`)); q('[data-sport-e]').innerHTML = `<h3 class="font-head">${s.nome}</h3><ul>${s.v.map((v: any) => `<li><b>${v.nome}</b> ${v.cosa}</li>`).join('')}</ul><p>${s.nota}</p>`;
  q<HTMLAnchorElement>('[data-dove-m]').href = wa(`Buongiorno Dottore, vorrei prenotare una visita per un trauma sportivo (${s.nome.toLowerCase()}).`); if (!kDove) return; kDove.v.aloni = s.v.map((v: any) => ZG[v.z]); vai(kDove, { ...NEUTRA, dist: dst(), ty: 8.4, tx: 0, tz: 0.3, ...POSE[id] }, 1.3);
}
function dove() {
  kDove = quadro('[data-c-dove]', { az: -0.3, dist: dst(), ty: 8.6 }, NEBBIA); const box = q('[data-q-dove]'), c = q<HTMLCanvasElement>('[data-c-dove]');
  qa('[data-zona]').forEach((b) => b.addEventListener('click', () => vediZona(b.dataset.zona!))); qa('[data-sport]').forEach((b) => b.addEventListener('click', () => vediSport(b.dataset.sport!)));
  qa('[data-modo-d]').forEach((b) => b.addEventListener('click', () => { modo = b.dataset.modoD!; premi(qa('[data-modo-d]'), b); qa('[data-pan]').forEach((p) => { p.hidden = p.dataset.pan !== modo; }); if (modo === 'sport') vediSport('corsa'); else vediZona(scelta || 'schiena'); }));
  if (!kDove) { q('[data-gira]').hidden = true; vediZona('schiena'); return; }
  q('[data-zona-e]').innerHTML = '<p>Trascini per girarlo. Poi tocchi un osso.</p>'; const g = q('[data-gira]'); g.addEventListener('click', () => { const s = kDove!.v.s, f = Math.cos(s.az) > 0; vai(kDove, { az: f ? Math.PI : 0 }); g.textContent = f ? 'Lo giri di fronte' : 'Lo giri di spalle'; });
  let x0 = 0, a0 = 0, mosso = 0, giu = false; c.addEventListener('pointerdown', (e) => { giu = true; x0 = e.clientX; a0 = kDove!.v.s.az; mosso = 0; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', (e) => { if (!giu) return; mosso = Math.max(mosso, Math.abs(e.clientX - x0)); if (mosso > 4) { gsap.killTweensOf(kDove!.v.s, 'az'); kDove!.v.s.az = a0 - (e.clientX - x0) * 0.011; kDove!.sporco = true; } }); c.addEventListener('pointercancel', () => { giu = false; });
  c.addEventListener('pointerup', (e) => { if (!giu) return; giu = false; if (mosso > 6 || modo !== 'zona') return; const r = c.getBoundingClientRect(), h = S!.tocca(kDove!.v, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); if (!h) return; let m = '', dm = 1e9; for (const z of D.zone) { const d = Math.hypot(-Math.abs(h.p.x) - z.p[0], h.p.y - z.p[1], (h.p.z - z.p[2]) * 0.8) / Math.sqrt(z.p[3]); if (d < dm) { dm = d; m = z.id; } } if (h.osso === 'cranio' || h.osso === 'mandibola') m = 'collo'; vediZona(m, true); });
  if (!ridotto) ScrollTrigger.create({ trigger: box, start: 'top 65%', once: true, onEnter: () => { if (!scelta && modo === 'zona') gsap.fromTo(kDove!.v.s, { az: -2.4 }, { az: -0.3, duration: 2, ease: 'power2.out', onUpdate: () => { kDove!.sporco = true; } }); } });
}

// ---------- strade della sciatica
function sciatica() {
  const k = quadro('[data-c-liv]', { az: 2.55, el: 0.06, dist: 33, tx: -0.4, ty: 5.6, tz: 0.1, nervo: 1, velo: 0.72, ernia: 1, ombra: 0.6, dischi: 1 }, CUPO); if (k) { k.sempre = true; }
  const mostra = (id: string) => { const l = D.livelli.find((z: any) => z.id === id); premi(qa('[data-liv]'), q(`[data-liv="${id}"]`)); q('[data-liv-t]').innerHTML = `Di solito è il disco <b>${l.disco}</b>. ${l.forza}`; q<HTMLAnchorElement>('[data-liv-m]').href = wa(`Buongiorno Dottore, vorrei prenotare una visita per mal di schiena. Il dolore scende così: ${l.dove.charAt(0).toLowerCase() + l.dove.slice(1)}`); if (!k) return; const giu = { L3: 'L4', L4: 'L5', L5: 'sacro' }[id]!; k.v.livello = id; k.v.radice = id; k.v.luce = new Set([id, giu, 'd' + id, 'cauda']); k.v.s.ernia = ridotto ? 1 : 0; vai(k, { ernia: 1, az: id === 'L3' ? -0.55 : id === 'L4' ? -1.25 : 2.6 }, 1.2); };
  qa('[data-liv]').forEach((b) => b.addEventListener('click', () => mostra(b.dataset.liv!))); mostra('L5');
}
// ---------- carico sul disco
const POSTURE: Record<string, Partial<Stato>> = {
  supino: { giro: -90, ancaL: 14, ancaR: 14, ginL: 26, ginR: 26, letto: 1, az: -1.25, el: 0.2, ty: 1.2, tz: -0.4, dist: 54, cavL: 20, cavR: 20, alto: 4 },
  scomposto: { bacino: -24, lombi: 22, torace: 10, collo: 6, ancaL: 66, ancaR: 66, ginL: 78, ginR: 78, cavL: 12, cavR: 12, sedia: 1, spL: 18, spR: 18, gomL: 45, gomR: 45, ty: 6.6, dist: 39 },
  seduto: { ancaL: 88, ancaR: 88, ginL: 88, ginR: 88, sedia: 1, spL: 24, spR: 24, gomL: 50, gomR: 50, ty: 6.6, dist: 39 },
  piedi: {},
  chinato: { bacino: 34, lombi: 40, torace: 12, ancaL: 34, ancaR: 34, spL: 82, spR: 82, tz: 1.4 },
  vicino: { bacino: 6, lombi: 2, ancaL: 10, ancaR: 10, ginL: 8, ginR: 8, cavL: -4, cavR: -4, spL: 6, spR: 6, gomL: 72, gomR: 72, cassa: 1, tz: 0.8 },
  gambe: { bacino: 38, lombi: 10, torace: 4, collo: -12, ancaL: 122, ancaR: 122, ginL: 108, ginR: 108, cavL: -24, cavR: -24, spL: 50, spR: 50, gomL: 6, gomR: 6, cassa: 1, ty: 6.2, tz: 0.8, dist: 39 },
  curvo: { bacino: 48, lombi: 46, torace: 18, collo: -6, ancaL: 58, ancaR: 58, ginL: 14, ginR: 14, cavL: -4, cavR: -4, spL: 112, spR: 112, cassa: 1, ty: 6.6, tz: 1.3 },
};
function posture() {
  const base: Partial<Stato> = { ...NEUTRA, az: -1.25, el: 0.1, dist: 43, tx: 0, ty: 8.2, tz: 0.4, sedia: 0, letto: 0, cassa: 0 }; const k = quadro('[data-c-post]', { ...base }, CUPO);
  const mostra = (id: string) => { const p = D.posture.find((z: any) => z.id === id); premi(qa('[data-post]'), q(`[data-post="${id}"]`)); q('[data-post-t]').textContent = p.testo; if (!k) return; k.v.aloni = [[0, 9.75, 0.35, lerp(0.55, 1.5, p.v / 2.3), clamp(0.3 + p.v / 2)]]; vai(k, { ...base, ...POSTURE[id] }, 1.2); };
  qa('[data-post]').forEach((b) => b.addEventListener('click', () => mostra(b.dataset.post!))); mostra('piedi');
}
// ---------- regole di Ottawa
function caviglia() {
  const k = quadro('[data-c-cav]', { az: -1.2, el: 0.2, dist: 9.4, tx: -0.9, ty: 1.15, tz: 0.55, tendini: 1 }, CIELO); if (k) { k.v.luce = new Set([...PIEDE, 'tibia_r', 'perone_r', 'achille_r', 'fascia', 'patl', 'cfl', 'delt']); k.v.s.velo = 0.9; }
  const male = new Set<string>(); let passi = true; const RG: Record<string, number> = { esterno: 0.34, interno: 0.36, quinto: 0.36, scafoide: 0.34 };
  const agg = () => { const n = male.size, si = n > 0 || !passi; q('[data-verd]').dataset.stato = si ? 'si' : 'no'; q('[data-verd-t]').textContent = si ? 'Sì, faccia la radiografia' : 'La frattura è molto improbabile'; q('[data-verd-d]').textContent = !passi && n ? 'Fa male sull’osso e non riesce a camminare: vada oggi al pronto soccorso.' : !passi ? 'Se non riesce a fare quattro passi serve una lastra, anche se i punti non fanno male.' : n ? 'Il dolore premendo sull’osso basta per chiederla. Intanto non carichi il piede.' : 'Di solito è una distorsione dei legamenti. Se tra una settimana non va meglio, La visito.';
    const nomi = qa('[data-punto]').filter((b) => male.has(b.dataset.punto!)).map((b) => b.querySelector('b')!.textContent!.toLowerCase()); q<HTMLAnchorElement>('[data-cav-m]').href = wa(`Buongiorno Dottore, vorrei prenotare una visita per una storta alla caviglia. ${n ? `Mi fa male premendo qui: ${nomi.join(', ')}.` : 'Premendo sull’osso non fa male.'} ${passi ? 'Riesco a fare quattro passi.' : 'Non riesco a fare quattro passi.'}`); if (k) { k.v.aloni = Object.entries(PUNTI).map(([id, P]) => [...P.p, RG[id], male.has(id) ? 1 : 0.32]); k.sporco = true; } };
  const tocca = (id: string) => { const b = q(`[data-punto="${id}"]`); if (male.has(id)) male.delete(id); else male.add(id); b.setAttribute('aria-pressed', String(male.has(id))); b.querySelector('i')!.textContent = male.has(id) ? 'fa male' : 'non fa male'; const est = id === 'esterno' || id === 'quinto'; vai(k, { az: est ? -1.35 : 1.0, el: est ? 0.18 : 0.3 }, 0.9); agg(); };
  qa('[data-punto]').forEach((b) => b.addEventListener('click', () => tocca(b.dataset.punto!))); qa('[data-passi]').forEach((b) => b.addEventListener('click', () => { premi(qa('[data-passi]'), b); passi = b.dataset.passi === 'si'; agg(); }));
  const c = q<HTMLCanvasElement>('[data-c-cav]'); c.addEventListener('click', (e) => { if (!k) return; const r = c.getBoundingClientRect(), h = S!.tocca(k.v, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, [...PIEDE, 'tibia_r', 'perone_r']); if (!h) return; let m = '', dm = 0.75; for (const [id, P] of Object.entries(PUNTI)) { const d = Math.hypot(h.p.x - P.p[0], h.p.y - P.p[1], h.p.z - P.p[2]); if (d < dm) { dm = d; m = id; } } if (m) tocca(m); }); agg();
}
// ---------- l'osso
const OSSO = `#version 300 es
precision highp float; uniform vec2 R; uniform float T,P; out vec4 o;
float gi(vec3 p){ return dot(sin(p),cos(p.zxy)); }
float map(vec3 p){ vec3 w=p*4.4+1.15*vec3(sin(p.y*2.3+p.z*1.4),sin(p.z*1.9+p.x*1.7+1.),sin(p.x*2.6+p.y*1.2+2.))+.5*sin(p.yzx*5.3+vec3(0.,2.,4.)); float v=sin(p.x*1.9+.7)*sin(p.y*1.6+2.1)*sin(p.z*1.7+1.1); float s=mix(.12,1.02,P)+.62*P*v+.12*sin(p.x*7.+p.y*5.)*P; return max((s-gi(w))*.09,-.0-p.z); }
void main(){ vec2 u=(gl_FragCoord.xy*2.-R)/R.y; float a=.34*sin(T*.16),b=.16*sin(T*.11+1.); vec3 ro=vec3(0.,0.,-3.3),rd=normalize(vec3(u*.62,1.)); mat2 A=mat2(cos(a),-sin(a),sin(a),cos(a)),B=mat2(cos(b),-sin(b),sin(b),cos(b)); rd.yz=B*rd.yz; rd.xz=A*rd.xz; ro.yz=B*ro.yz; ro.xz=A*ro.xz; ro.xy+=vec2(.6,.35); float t=max(0.,-ro.z/rd.z-.02),d; for(int i=0;i<130;i++){ d=map(ro+rd*t); if(d<.0018*t||t>9.) break; t+=d; }
 vec3 bg=vec3(.16,.035,.055),c=bg; if(t<9.){ vec3 p=ro+rd*t; vec2 e=vec2(.004,0); vec3 n=normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx))); vec3 L=normalize(vec3(-.55,.75,-.6)); float l=max(0.,dot(n,L)),ao=clamp(map(p+n*.12)/.035,0.,1.)*.55+.45,z=max(0.,p.z); vec3 k=mix(vec3(.97,.92,.82),vec3(.93,.80,.68),clamp(z*.6,0.,1.)); c=(k*(l*.85+.4)+vec3(.35,.12,.12)*max(0.,n.x)*.25)*ao; c+=pow(max(0.,dot(reflect(rd,n),L)),22.)*.16; c=mix(c,bg,1.-exp(-z*.95)); } o=vec4(pow(c,vec3(.9)),1.); }`;
function osso() {
  const c = q<HTMLCanvasElement>('[data-c-osso]'), V = new Ottica(c, OSSO, 520), st = { p: 0.05 }; let sx = 'd'; const e = q<HTMLInputElement>('[data-eta]');
  const massa = (a: number) => sx === 'd' ? (a < 38 ? 100 : a < 50 ? 100 - (a - 38) * 0.35 : a < 58 ? 95.8 - (a - 50) * 1.9 : 80.6 - (a - 58) * 0.62) : (a < 40 ? 100 : 100 - (a - 40) * 0.5);
  const agg = () => { const a = Number(e.value), m = Math.max(60, Math.round(massa(a))); q('[data-eta-n]').textContent = String(a); q('[data-eta-t]').textContent = m >= 99 ? 'È il momento in cui l’osso è più pieno. Quello che si costruisce adesso serve dopo.' : `In media resta circa il ${m}% dell’osso che aveva a trent’anni. ${sx === 'd' ? (a < 50 ? 'La perdita vera comincia con la menopausa.' : a < 60 ? 'Sono gli anni in cui si perde più in fretta.' : a >= 65 ? 'A quest’età la MOC è consigliata anche se sta bene.' : 'Se ha fattori di rischio è il momento della MOC.') : a < 65 ? 'Negli uomini la perdita è lenta e costante.' : a >= 70 ? 'A quest’età un controllo ha senso anche per un uomo.' : 'Conta molto se fuma o prende cortisone.'}`; gsap.to(st, { p: clamp((100 - m) / 40) * 0.93 + 0.04, duration: ridotto ? 0 : 0.7, overwrite: true, onUpdate: () => { sporco = true; } }); sporco = true; };
  let sporco = true; e.addEventListener('input', agg); qa('[data-sesso]').forEach((b) => b.addEventListener('click', () => { premi(qa('[data-sesso]'), b); sx = b.dataset.sesso!; agg(); })); agg();
  if (!V.ok) { c.hidden = true; q('[data-ris=osso]').hidden = false; return; } new ResizeObserver(() => { V.misura(); sporco = true; }).observe(c); let on = false, u = 0; new IntersectionObserver(([k]) => { on = k.isIntersecting; }).observe(c); const g = (t: number) => { requestAnimationFrame(g); if (!on || (ridotto && !sporco)) { u = t; return; } if (!ridotto && !sporco && t - u < 32) return; sporco = false; V.set('P', st.p); V.disegna(Math.min(100, t - u) / 2); u = t; }; requestAnimationFrame(g);
}
function crollo() {
  const k = quadro('[data-c-crollo]', { az: 1.5, el: 0.03, dist: 15.5, ty: 12.6, tz: 0.35, vernice: 0.3, velo: 0.8, ombra: 0 }, PARETE); if (k) k.v.luce = COLONNA; const r = q<HTMLInputElement>('[data-cm]');
  const agg = () => { const n = Number(r.value); q('[data-cm-n]').textContent = String(n); q('[data-cm-t]').textContent = n === 0 ? 'Si misuri, e confronti con l’altezza scritta sulla carta d’identità.' : n <= 2 ? 'Uno o due centimetri con gli anni sono normali: i dischi si assottigliano.' : n === 3 ? 'È al limite. Se ha anche mal di schiena o è in menopausa, vale la pena di controllare.' : 'Può essere una vertebra che ha ceduto. Servono una radiografia della colonna e una MOC.'; if (k) k.v.aloni = n > 3 ? [[0, 11.2, 0.45, 0.75, 0.75]] : []; vai(k, { crollo: clamp((n - 1.5) / 5) }, 0.6); }; r.addEventListener('input', agg); agg();
}
{ let tot = 0; const n: number[] = D.cibi.map(() => 0), z = q('[data-azzera]'); const agg = () => { q('[data-mg]').textContent = String(tot); q('[data-mg-b]').style.setProperty('--l', String(Math.min(1, tot / 1200))); q('[data-mg-b]').dataset.pieno = tot >= 1000 ? 'si' : 'no'; z.hidden = !tot; qa('[data-cibo]').forEach((b, i) => { b.dataset.on = n[i] ? 'si' : 'no'; b.querySelector('b')!.textContent = n[i] > 1 ? `${n[i]} × ${D.cibi[i].mg}` : D.cibi[i].mg; }); };
  qa('[data-cibo]').forEach((b, i) => b.addEventListener('click', () => { n[i]++; tot += D.cibi[i].mg; agg(); })); z.addEventListener('click', () => { n.fill(0); tot = 0; agg(); }); agg(); }

// ---------- avvio
osso(); const pezzi = () => { dove(); sciatica(); posture(); caviglia(); crollo(); };
const prova = document.createElement('canvas').getContext('webgl2');
if (prova) { prova.getExtension('WEBGL_lose_context')?.loseContext(); carica(D.I + 'scheletro.bin').then((d) => { S = new Scheletro(d); (window as any).__sk = S; if (!ridotto) scena3d(); pezzi(); const f = quadro('[data-c-fine]', { az: -0.5, el: 0.02, dist: 19, ty: 14, tx: -1.6, spR: 150, abR: 26, gomR: 42, ombra: 0 }, '#7a1c2e'); if (f) f.v.aloni = []; requestAnimationFrame(giro); ScrollTrigger.refresh(); }).catch((e) => { console.warn(e); riserve(); pezzi(); }); } else { riserve(); pezzi(); }
