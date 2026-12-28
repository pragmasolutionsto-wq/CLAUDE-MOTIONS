// Interazioni del layout "artroscopia". three.js si carica dopo la pagina: finché non c'è, la lente mostra un'immagine del modello.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import type { Ginocchio, Stato } from './ginocchio3d';
gsap.registerPlugin(ScrollTrigger);

const q = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const qa = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));
const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const grande = matchMedia('(min-width: 1024px)');
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const liscio = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };
const WA = 'https://wa.me/393285944051?text=';

let lenis: Lenis | null = null;
if (!ridotto) {
  lenis = new Lenis({ lerp: 0.11, anchors: { offset: -94 } });
  lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis!.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
}

const viaggio = q('[data-viaggio]'); const palco = q('[data-palco]'); const lente = q('[data-lente]'); const anello = q<SVGElement>('[data-anello]');
const caps = qa('[data-cap]'); const campo = q('[data-campo]'); const giro = q<SVGCircleElement>('[data-giro]'); const guida = q('[data-guida]'); const testo = q('[data-testo]');
const visibile = (el: Element, f: (v: boolean) => void, margine = '120px') => new IntersectionObserver(([e]) => f(e.isIntersecting), { rootMargin: margine }).observe(el);

// ---------- Modello 3D ----------
type Modulo = typeof import('./ginocchio3d');
let modulo: Promise<Modulo> | null = null;
const crea = async (canvas: HTMLCanvasElement, opz: { fondo: string; chiaro?: boolean; polvere?: boolean }): Promise<Ginocchio | null> => {
  try { modulo ??= import('./ginocchio3d'); const k = await modulo; const d = await k.caricaGinocchio(viaggio.dataset.modello!); return new k.Ginocchio(canvas, d, { ...opz, accento: '#35C3EE' }); }
  catch (e) { console.warn('Modello 3D non disponibile', e); return null; }
};

// ---------- Viaggio ----------
const PI2 = Math.PI * 2;
const K: Partial<Stato>[] = [
  { flex: 24, az: 0.7, el: 0.06, dist: 9.4, fov: 30 },
  { flex: 88, az: 1.2, el: 0.08, dist: 5.4 },
  { flex: 18, az: 0.4, el: 0.12, dist: 2.7, gFemore: 1, gRotula: 1, gTendini: 1 },
  { flex: 26, az: 0.85, el: 0.1, dist: 2.3, gFemore: 1, gRotula: 1, gTendini: 1, tear: 1 },
  { flex: 8, az: 0.3, el: 1.02, dist: 2.7, gFemore: 1, gRotula: 1, gTendini: 1, tear: 1, ty: -0.06 },
  { flex: 25, az: 2.5, el: 0.72, dist: 2.3, gFemore: 1, gRotula: 1, gTendini: 1, tear: 1, ramp: 1, ty: -0.1 },
  { flex: 75, az: PI2 - 1.0, el: 0.1, dist: 6, perno: 0, scope: 1, gTendini: 0.8, tear: 1, ramp: 1 },
  { flex: 75, az: PI2 - 0.2, el: -0.4, dist: 0.44, fov: 66, perno: 0, dentro: 1, scope: 1, tear: 1, ty: 0.03, tz: -0.05 },
  { flex: 20, az: PI2 + 0.55, el: 0.1, dist: 3.5, gFemore: 1, gTibia: 1, gRotula: 1, gTendini: 1, graft: 1, tear: 1 },
];
const EVID = [null, null, 'lca', null, null, null, null, null, null];
let gv: Ginocchio | null = null; let vVis = true; let fasi: number[] = []; let top0 = 0; let mira: Stato | null = null; let puntX = 0, puntY = 0, px = 0, py = 0; let ultimaR = -1;
const misuraViaggio = () => {
  top0 = viaggio.getBoundingClientRect().top + scrollY - 94; const H = lente.clientHeight;
  fasi = [0, ...caps.map((c) => { const t = q('.ar-cap__t', c).getBoundingClientRect(); return t.top + scrollY + t.height / 2 - 94 - H * (grande.matches ? 0.5 : 0.74) - top0; })];
};
const lenteBase = () => { const w = lente.clientWidth, h = lente.clientHeight; return grande.matches ? { x: w * 0.535, y: h * 0.7, r: Math.min(h * 0.235, 185) } : { x: w - 76, y: h * 0.34 - 68, r: 54 }; };

const passoViaggio = (dt: number) => {
  const y = scrollY - top0; const W = palco.clientWidth, H = lente.clientHeight; const b = lenteBase();
  // apertura della lente
  const a = ridotto ? (y > fasi[1] * 0.45 ? 1 : 0) : liscio(y / (fasi[1] * 0.62)); const R = Math.hypot(W, H);
  px += (puntX - px) * 0.06; py += (puntY - py) * 0.06;
  const cx = b.x + (W / 2 - b.x) * a + px * 16 * (1 - a), cy = b.y + (H / 2 - b.y) * a + py * 12 * (1 - a); const r = b.r + (R - b.r) * a * a;
  palco.style.setProperty('--x', `${cx.toFixed(1)}px`); palco.style.setProperty('--y', `${cy.toFixed(1)}px`);
  if (r !== ultimaR) { palco.style.setProperty('--r', `${r.toFixed(1)}px`); palco.style.setProperty('--an', String(1 - liscio((a - 0.5) * 3))); ultimaR = r; }
  const dentroViaggio = a > 0.9; testo.inert = dentroViaggio; guida.classList.toggle('on', dentroViaggio && y < fasi[fasi.length - 1] + H * 0.35);
  // tappa corrente
  let i = 0; while (i < fasi.length - 2 && y >= fasi[i + 1]) i++;
  const grezzo = clamp((y - fasi[i]) / Math.max(1, fasi[i + 1] - fasi[i])); const t = ridotto ? (grezzo > 0.5 ? 1 : 0) : liscio((grezzo - 0.16) / 0.68); const vicino = grezzo > 0.5 ? i + 1 : i;
  giro.style.strokeDashoffset = String(113.1 * (1 - clamp(y / fasi[fasi.length - 1])));
  palco.dataset.tappa = vicino ? caps[vicino - 1].dataset.cap! : 'apertura';
  if (!gv) return;
  const g = gv; const base = ({ ...BASEv } as Stato); const A = { ...base, ...K[i] }, B = { ...base, ...K[i + 1] };
  const o = {} as Stato; (Object.keys(base) as (keyof Stato)[]).forEach((k) => { o[k] = A[k] + (B[k] - A[k]) * t; });
  // da fuori a dentro la distanza cala in modo esponenziale, altrimenti "sbatte" sull'osso
  o.dist = Math.exp(Math.log(A.dist) + (Math.log(B.dist) - Math.log(A.dist)) * t);
  if (!grande.matches) { o.dist *= 1 + 0.32 * (1 - o.dentro); }
  const lx = cx / W - 0.5, ly = 0.5 - cy / H; const vx = grande.matches ? (o.dentro > 0.01 ? 0.16 : 0.17) : 0, vy = grande.matches ? 0 : 0.23;
  o.ox = lx * (1 - a) + vx * a; o.oy = ly * (1 - a) + vy * a;
  if (!mira) { mira = { ...o }; }
  const f = ridotto ? 1 : 1 - Math.exp(-dt * 9); (Object.keys(o) as (keyof Stato)[]).forEach((k) => { mira![k] += (o[k] - mira![k]) * (k === 'ox' || k === 'oy' ? 1 : f); });
  Object.assign(g.s, mira); const ora = performance.now() / 1000;
  if (!ridotto) { g.s.az += (Math.sin(ora * 0.45) * 0.12 + px * 0.16) * (1 - mira.dentro * 0.75); g.s.el += py * 0.05 * (1 - mira.dentro * 0.6); g.s.flex += (Math.sin(ora * 0.9) * 0.5 + 0.5) * 46 * (1 - a); }
  g.scelta = EVID[vicino];
  const cs = 1 + (1 - liscio((mira.dentro - 0.5) / 0.45)) * 5; campo.style.visibility = mira.dentro > 0.45 ? 'visible' : 'hidden'; palco.style.setProperty('--cs', cs.toFixed(3)); palco.style.setProperty('--cx', grande.matches ? '66%' : '50%');
  g.disegna(dt);
};
let BASEv = {} as Stato;
const avviaViaggio = async () => {
  gv = await crea(q<HTMLCanvasElement>('[data-tela-viaggio]'), { fondo: '#04111F', polvere: true }); if (!gv) { viaggio.dataset.tre = 'no'; return; }
  BASEv = (await modulo!).BASE; passoViaggio(0.016); q('[data-poster]').remove(); viaggio.dataset.tre = 'si';
};
visibile(viaggio, (v) => { vVis = v; });
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !ridotto) { puntX = (e.clientX / innerWidth) * 2 - 1; puntY = (e.clientY / innerHeight) * 2 - 1; } }, { passive: true });

// ---------- Esplora ----------
type S = { id: string; nome: string; serve: string; rompe: string; sente: string; esami: string; vista: { az: number; el: number; dist: number; flex: number; ghost: number }; motivo: string; art: string | null };
const es = q('[data-esplora]'); const STR = JSON.parse(es.dataset.dati!) as S[]; const SIN = JSON.parse(es.dataset.sintomi!) as { nome: string; s: string[] }[];
const boxE = q('[data-tela-box]'); const piega = q<HTMLInputElement>('[data-piega]'); const ossa = q('[data-ossa]'); const etich = q('[data-etichetta]');
let ge: Ginocchio | null = null; let eVis = false; const ev = { az: 0.55, el: 0.12, dist: 4, flex: 20, ghost: 1 }; let giraSolo = !ridotto; const VALIDI = STR.map((s) => s.id);
const riempi = (i: HTMLInputElement) => i.style.setProperty('--p', `${((Number(i.value) - Number(i.min)) / (Number(i.max) - Number(i.min))) * 100}%`);
const scriviPiega = () => { q('[data-piega-out]').textContent = `${piega.value}°`; riempi(piega); };
const scegli = (id: string, vicine: string[] = []) => {
  const s = STR.find((k) => k.id === id)!; es.dataset.scelta = id; giraSolo = false;
  q('[data-s-nome]').textContent = s.nome; q('[data-s-serve]').textContent = s.serve; q('[data-s-rompe]').textContent = s.rompe; q('[data-s-sente]').textContent = s.sente; q('[data-s-esami]').textContent = s.esami;
  q<HTMLAnchorElement>('[data-s-wa]').href = WA + encodeURIComponent(`Buongiorno Dottore, vorrei prenotare una visita al ginocchio (${s.nome.toLowerCase()}).`);
  const art = q<HTMLAnchorElement>('[data-s-art]'); art.hidden = !s.art; if (s.art) art.href = s.art;
  qa('[data-struttura]').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.struttura === id)); b.classList.toggle('vicina', vicine.includes(b.dataset.struttura!)); });
  const v = s.vista; const az = v.az + Math.round((ev.az - v.az) / PI2) * PI2; ossa.setAttribute('aria-pressed', String(v.ghost > 0.5));
  const d = v.dist * (grande.matches ? 1.3 : 1.5); const agg = () => { piega.value = String(Math.round(ev.flex)); scriviPiega(); };
  gsap.killTweensOf(ev); if (ridotto) { Object.assign(ev, { ...v, az, dist: d }); agg(); } else gsap.to(ev, { az, el: v.el, dist: d, flex: v.flex, ghost: v.ghost, duration: 1.3, ease: 'power3.inOut', onUpdate: agg });
  if (ge) ge.scelta = id;
};
qa('[data-struttura]').forEach((b) => b.addEventListener('click', () => { qa('[data-sintomo]').forEach((k) => k.setAttribute('aria-pressed', 'false')); scegli(b.dataset.struttura!); }));
qa('[data-sintomo]').forEach((b) => b.addEventListener('click', () => { qa('[data-sintomo]').forEach((k) => k.setAttribute('aria-pressed', String(k === b))); const s = SIN[Number(b.dataset.sintomo)].s; scegli(s[0], s); }));
piega.addEventListener('input', () => { giraSolo = false; gsap.killTweensOf(ev); ev.flex = Number(piega.value); scriviPiega(); });
ossa.addEventListener('click', () => { const on = ossa.getAttribute('aria-pressed') !== 'true'; ossa.setAttribute('aria-pressed', String(on)); gsap.to(ev, { ghost: on ? 1 : 0, duration: ridotto ? 0 : 0.6, overwrite: 'auto' }); });
let giu: { x: number; y: number; mosso: number } | null = null;
const invito = q('[data-invito]'); const viaInvito = () => gsap.to(invito, { opacity: 0, duration: 0.3 });
boxE.addEventListener('pointerdown', (e) => { giu = { x: e.clientX, y: e.clientY, mosso: 0 }; giraSolo = false; gsap.killTweensOf(ev, 'az,el'); boxE.setPointerCapture(e.pointerId); });
boxE.addEventListener('pointermove', (e) => {
  const r = boxE.getBoundingClientRect();
  if (giu) { const dx = e.clientX - giu.x, dy = e.clientY - giu.y; giu.x = e.clientX; giu.y = e.clientY; giu.mosso += Math.abs(dx) + Math.abs(dy); ev.az -= dx * 0.009; if (e.pointerType === 'mouse') ev.el = clamp(ev.el + dy * 0.007, -0.7, 1.3); if (giu.mosso > 12) viaInvito(); etich.hidden = true; return; }
  if (!ge || e.pointerType !== 'mouse') return; const n = ge.tocca(e.clientX - r.left, e.clientY - r.top, VALIDI); const s = STR.find((k) => k.id === n); boxE.style.cursor = s ? 'pointer' : ''; etich.hidden = !s;
  if (s) { etich.textContent = s.nome; etich.style.transform = `translate(${e.clientX - r.left}px, ${e.clientY - r.top}px)`; }
});
boxE.addEventListener('pointerleave', () => { etich.hidden = true; });
boxE.addEventListener('pointerup', (e) => { if (giu && giu.mosso < 6 && ge) { const r = boxE.getBoundingClientRect(); const n = ge.tocca(e.clientX - r.left, e.clientY - r.top, VALIDI); if (n) { qa('[data-sintomo]').forEach((k) => k.setAttribute('aria-pressed', 'false')); scegli(n); } } giu = null; });
boxE.addEventListener('pointercancel', () => { giu = null; });
boxE.addEventListener('keydown', (e) => { const d: Record<string, [number, number]> = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, 0.15], ArrowDown: [0, -0.15] }; const k = d[e.key]; if (!k) return; e.preventDefault(); giraSolo = false; viaInvito(); gsap.killTweensOf(ev, 'az,el'); ev.az += k[0]; ev.el = clamp(ev.el + k[1], -0.7, 1.3); });
const passoEsplora = (dt: number) => {
  if (!ge) return; if (giraSolo) ev.az += dt * 0.25; const s = ge.s; s.az = ev.az; s.el = ev.el; s.dist = ev.dist; s.flex = ev.flex; s.gFemore = ev.ghost; s.gRotula = ev.ghost; s.gTendini = ev.ghost; ge.disegna(dt); boxE.dataset.az = ev.az.toFixed(2);
};
scegli('lca'); giraSolo = !ridotto; scriviPiega();

// ---------- Recupero ----------
type R = { n: string; u: string; titolo: string; testo: string; flex: number; attivo: number[]; pdf: string | null };
const rs = q('[data-recupero]'); const REC = JSON.parse(rs.dataset.rec!) as R[]; const cur = q<HTMLInputElement>('[data-r-cursore]');
let gr: Ginocchio | null = null; let rVis = false; const rv = { flex: 0, n: 1 }; let toccato = false; let idx = -1;
const tappa = (i: number) => {
  i = clamp(i, 0, REC.length - 1); if (i === idx) return; const prima = idx >= 0 ? REC[idx].attivo : []; idx = i; const r = REC[i]; cur.value = String(i); riempi(cur); rs.dataset.tappa = String(i);
  cur.setAttribute('aria-valuetext', `${r.n} ${r.u}: ${r.titolo}`); q('[data-r-u]').textContent = r.u; q('[data-r-u]').classList.toggle('-order-1', r.u === 'giorno'); q('[data-r-titolo]').textContent = r.titolo; q('[data-r-testo]').textContent = r.testo;
  const pdf = q<HTMLAnchorElement>('[data-r-pdf]'); pdf.hidden = !r.pdf; if (r.pdf) pdf.href = r.pdf;
  qa('[data-att]').forEach((a) => { const k = Number(a.dataset.att); a.classList.toggle('si', r.attivo.includes(k)); a.classList.toggle('nuova', r.attivo.includes(k) && !prima.includes(k)); });
  qa('[data-tacca]').forEach((t) => t.classList.toggle('ora', Number(t.dataset.tacca) === i));
  const num = q('[data-r-n]'), gra = q('[data-r-gradi]'); const fine = () => { num.textContent = String(Math.round(rv.n)); gra.textContent = String(Math.round(rv.flex)); };
  gsap.killTweensOf(rv); if (ridotto) { rv.flex = r.flex; rv.n = Number(r.n); fine(); } else gsap.to(rv, { flex: r.flex, n: Number(r.n), duration: 0.8, ease: 'power2.out', onUpdate: fine, onComplete: fine });
};
cur.addEventListener('input', () => { toccato = true; tappa(Number(cur.value)); });
qa('[data-tacca]').forEach((t) => t.addEventListener('click', () => { toccato = true; tappa(Number(t.dataset.tacca)); }));
tappa(0);
const passoRec = (dt: number) => { if (!gr) return; Object.assign(gr.s, { flex: rv.flex, az: 1.32 + (ridotto ? 0 : Math.sin(performance.now() / 2600) * 0.12), el: 0.06, dist: 5.2, perno: 0.62, gFemore: 0.9, gTibia: 0.9, gRotula: 0.9, gTendini: 0.9, graft: 1, tz: 0.02, ty: 0.05 }); gr.disegna(dt); };

// ---------- Avvio e ciclo ----------
visibile(es, (v) => { eVis = v; if (v && !ge) crea(q<HTMLCanvasElement>('[data-tela-esplora]'), { fondo: '#ECF0F3', chiaro: true }).then((g) => { ge ??= g; if (g) { g.scelta = es.dataset.scelta!; es.dataset.tre = 'si'; } }); }, '400px');
visibile(q('.ar-tela-rec'), (v) => { rVis = v; if (v && !gr) crea(q<HTMLCanvasElement>('[data-tela-rec]'), { fondo: '#FFFFFF', chiaro: true }).then((g) => { gr ??= g; if (g) rs.dataset.tre = 'si'; }); }, '400px');
let ult = performance.now();
gsap.ticker.add(() => { const n = performance.now(); const dt = Math.min(0.05, (n - ult) / 1000); ult = n; if (vVis) passoViaggio(dt); if (eVis) passoEsplora(dt); if (rVis) passoRec(dt); });
let rit = 0; addEventListener('resize', () => { clearTimeout(rit); rit = window.setTimeout(() => { misuraViaggio(); [gv, ge, gr].forEach((g) => g?.misura()); ultimaR = -1; }, 120); });
misuraViaggio(); passoViaggio(0.016); document.fonts?.ready.then(misuraViaggio); addEventListener('load', () => { misuraViaggio(); ScrollTrigger.refresh(); });
'requestIdleCallback' in window ? requestIdleCallback(() => avviaViaggio(), { timeout: 900 }) : setTimeout(avviaViaggio, 200);
// i link ai capitoli portano al punto in cui il capitolo è a fuoco
document.addEventListener('click', (e) => { const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#cap-"]'); if (!a) return; e.preventDefault(); e.stopPropagation(); const i = caps.findIndex((c) => `#${c.id}` === a.getAttribute('href')); const y = top0 + fasi[i + 1]; if (lenis) lenis.scrollTo(y, { duration: 2.4 }); else scrollTo({ top: y, behavior: 'instant' }); }, true);

// ---------- Esercizi ----------
const ant = q('[data-anteprima]'); const antImg = q<HTMLImageElement>('img', ant);
if (!ridotto && matchMedia('(hover: hover)').matches) {
  const ax = gsap.quickTo(ant, 'x', { duration: 0.5, ease: 'power3' }), ay = gsap.quickTo(ant, 'y', { duration: 0.5, ease: 'power3' });
  const el = q('[data-elenco]'); qa('[data-pdf]').forEach((r) => r.addEventListener('pointerenter', () => { antImg.src = r.dataset.pdf!; gsap.to(ant, { opacity: 1, scale: 1, rotate: -3, duration: 0.3 }); }));
  gsap.set(ant, { scale: 0.85 }); el.addEventListener('pointermove', (e) => { ax(Math.min(innerWidth - 270, e.clientX + 40)); ay(clamp(e.clientY - 170, 100, innerHeight - 360)); }); el.addEventListener('pointerleave', () => gsap.to(ant, { opacity: 0, scale: 0.85, duration: 0.25 }));
}
const dia = q<HTMLDialogElement>('[data-dialogo]'); const vb = q('[data-video-box]');
q('[data-video]').addEventListener('click', (e) => { const f = document.createElement('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${(e.currentTarget as HTMLElement).dataset.video}?autoplay=1&rel=0`; f.title = 'Video'; f.allow = 'autoplay; encrypted-media; fullscreen'; vb.replaceChildren(f); dia.showModal(); lenis?.stop(); });
q('[data-chiudi]').addEventListener('click', () => dia.close()); dia.addEventListener('close', () => { vb.replaceChildren(); lenis?.start(); }); dia.addEventListener('click', (e) => { if (e.target === dia) dia.close(); });

// ---------- Studio: si passa da una stanza all'altra attraverso la lente ----------
const st = q('[data-studio]'); const ST = JSON.parse(q('[data-st-dati]', st).textContent!) as { nome: string; testo: string }[]; const stanze = qa('[data-stanza]', st); let si = 0; let corre = false;
const vaiStanza = (n: number) => {
  if (corre || n === si || n < 0) return; n = n % ST.length; const da = stanze[si], a = stanze[n]; si = n; st.dataset.ora = String(n);
  q('[data-st-nome]').textContent = ST[n].nome; q('[data-st-testo]').textContent = ST[n].testo; q<HTMLButtonElement>('[data-st-indietro]').disabled = n === 0; q('[data-st-avanti]').childNodes[0].textContent = n === ST.length - 1 ? 'Ricominci ' : 'Avanti ';
  stanze.forEach((s) => { s.style.zIndex = s === a ? '3' : s === da ? '2' : '1'; }); a.style.visibility = 'visible';
  if (ridotto) { da.style.visibility = 'hidden'; return; }
  corre = true; gsap.fromTo(a, { clipPath: 'circle(0% at 62% 48%)', scale: 1.15 }, { clipPath: 'circle(110% at 62% 48%)', scale: 1, duration: 1.2, ease: 'power3.inOut', onComplete: () => { da.style.visibility = 'hidden'; a.style.clipPath = ''; corre = false; } }); gsap.fromTo(da, { scale: 1 }, { scale: 1.25, duration: 1.2, ease: 'power3.inOut', onComplete: () => { gsap.set(da, { scale: 1 }); } });
};
q('[data-st-avanti]').addEventListener('click', () => vaiStanza(si + 1)); q('[data-st-indietro]').addEventListener('click', () => vaiStanza(si - 1));
if (!ridotto) st.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') gsap.to(st, { '--ox': `${((e.clientX / innerWidth) * 100).toFixed(1)}%`, duration: 1, overwrite: 'auto' }); });

// ---------- Prenota da una sede ----------
qa('[data-vai-sede]').forEach((a) => a.addEventListener('click', () => { const s = q<HTMLSelectElement>('#prenota select[name="sede"]'); s.value = a.dataset.vaiSede!; s.dispatchEvent(new Event('change', { bubbles: true })); }));

// ---------- Entrate ----------
if (!ridotto) {
  const h = q('[data-titolo]'); const p = (h.textContent ?? '').trim().split(/\s+/); h.setAttribute('aria-label', p.join(' '));
  h.innerHTML = p.map((w) => `<span aria-hidden="true" style="display:inline-block;overflow:hidden;padding-bottom:.14em;margin-bottom:-.14em;vertical-align:bottom"><span style="display:inline-block">${w}</span></span>`).join(' ');
  gsap.from(h.querySelectorAll(':scope > span > span'), { yPercent: 115, duration: 0.95, stagger: 0.05, ease: 'power3.out', delay: 0.1 });
  gsap.from('[data-entra]', { y: 20, opacity: 0, duration: 0.8, stagger: 0.09, ease: 'power3.out', delay: 0.45 });
  gsap.from('[data-foto-hero]', { scale: 1.14, duration: 1.8, ease: 'power3.out' }); gsap.from(lente, { scale: 0, transformOrigin: `${lenteBase().x}px ${lenteBase().y}px`, duration: 1.1, ease: 'back.out(1.4)', delay: 0.55, clearProps: 'transform,transformOrigin' });
  gsap.from(anello, { scale: 0, rotate: -120, duration: 1.2, ease: 'back.out(1.3)', delay: 0.55 });
  const larga = grande.matches; gsap.fromTo('[data-tappe-l]', larga ? { scaleX: 0 } : { scaleY: 0 }, { scaleX: 1, scaleY: 1, ease: 'none', scrollTrigger: { trigger: '[data-tappe]', start: 'top 80%', end: larga ? 'top 30%' : 'bottom 60%', scrub: true } });
  gsap.from('[data-tappe] > li', { y: 26, opacity: 0, stagger: 0.12, duration: 0.7, scrollTrigger: { trigger: '[data-tappe]', start: 'top 82%', once: true } });
  gsap.fromTo('[data-firma]', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.8, ease: 'power1.inOut', scrollTrigger: { trigger: '[data-firma]', start: 'top 88%', once: true } });
  gsap.from('[data-tondo]', { clipPath: 'circle(0% at 50% 50%)', duration: 1.3, ease: 'power3.inOut', scrollTrigger: { trigger: '[data-tondo]', start: 'top 80%', once: true } });
  gsap.from('[data-zoom]', { scale: 1.18, ease: 'none', scrollTrigger: { trigger: '#premio', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('[data-elenco] > li', { x: 60, opacity: 0, stagger: 0.07, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: '[data-elenco]', start: 'top 82%', once: true } });
  ScrollTrigger.create({ trigger: rs, start: 'top 45%', once: true, onEnter: () => { let i = 0; const t = window.setInterval(() => { if (toccato || i >= 5) { clearInterval(t); return; } tappa(++i); }, 1100); } });
}
