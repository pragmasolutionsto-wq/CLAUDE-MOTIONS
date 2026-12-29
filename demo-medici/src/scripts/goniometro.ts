// Interazioni del layout "goniometro".
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { Spalla, caricaSpalla, BASE, ss, type Stato } from './spalla3d';
gsap.registerPlugin(ScrollTrigger);

const q = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const qa = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));
const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const largo = matchMedia('(min-width: 1024px) and (prefers-reduced-motion: no-preference)');
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const WA = 'https://wa.me/393938165088?text=';
const messaggio = (t: string) => WA + encodeURIComponent(t);
const premi = (g: HTMLElement[], b: HTMLElement) => g.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
const modello = q<HTMLImageElement>('[data-poster]').getAttribute('src')!.replace('spalla-libera.webp', 'spalla.bin');
const css = getComputedStyle(document.documentElement); const col = (n: string, d: string) => css.getPropertyValue(n).trim() || d;
const OPZ = { fondo: '#EDF3F0', verde: col('--c-brand', '#1F4B49'), dolore: '#D8452E', segno: '#E2572F' };
const vista = (el: Element, f: (v: boolean) => void, m = '60px') => new IntersectionObserver(([e]) => f(e.isIntersecting), { rootMargin: m }).observe(el);
const testo = (el: Element, t: string) => { if (el.textContent !== t) el.textContent = t; };

if (!ridotto) {
  const lenis = new Lenis({ lerp: 0.12, anchors: { offset: -94 } });
  lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
  gsap.from('[data-riga]', { yPercent: 105, duration: 1, ease: 'power4.out', stagger: 0.09 });
  gsap.from('[data-entra]', { opacity: 0, y: 16, duration: 0.8, delay: 0.45, stagger: 0.1 });
  gsap.fromTo('[data-mira-c]', { strokeDashoffset: 289 }, { strokeDashoffset: 0, duration: 1.3, delay: 1, ease: 'power2.inOut' });
}

// ================= FOTO E SCENA =================
const scena = q('[data-scena]'), hero = q('[data-hero]'), palco = q('[data-palco]'), foto = q('[data-foto]'), img = q<HTMLImageElement>('[data-foto-img]'), mira = q('[data-mira]'), testoH = q('[data-testo]'); const tappe = qa('[data-t]');
let G = { x: 0, y: 0 };
const trovaGonio = () => { // il goniometro nella foto: 47,4% da sinistra, 48,3% dall'alto
  const w = foto.offsetWidth, h = foto.offsetHeight, s = Math.max(w / 1300, h / 1629), [px, py] = getComputedStyle(img).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
  G = { x: (w - 1300 * s) * px + 1300 * s * 0.4742, y: (h - 1629 * s) * py + 1629 * s * 0.4838 }; mira.style.left = `${G.x}px`; mira.style.top = `${G.y + 4}px`;
};
trovaGonio(); addEventListener('resize', trovaGonio);

type K = Partial<Stato> & { u: number };
const kf: K[] = [
  { u: 0, dist: 8.5, tx: 0, ty: -0.25, elev: 10, gonio: 1, gabbia: 0, cuffia: 1 },
  { u: 0.07, dist: 15.5, tx: -0.2, ty: -0.5, elev: 10, gonio: 1, gabbia: 1 },
  { u: 0.2, dist: 14.5, tx: -0.3, ty: -0.3, elev: 40, gonio: 1, gabbia: 1 },
  { u: 0.27, dist: 7.4, tx: -0.1, ty: 0.1, az: -0.62, el: 0.3, elev: 62, gonio: 0, gabbia: 0.35, infiamma: 1, preme: 0.6 },
  { u: 0.4, dist: 7.2, tx: -0.1, ty: 0.25, az: -0.5, el: 0.34, elev: 108, gonio: 0, gabbia: 0.35, infiamma: 1, preme: 0.6 },
  { u: 0.47, dist: 17, tx: -0.2, ty: 0.6, az: 0, elev: 125, gonio: 1, gabbia: 1 },
  { u: 0.6, dist: 19, tx: -0.2, ty: 1.2, az: 0, elev: 172, gonio: 1, gabbia: 1 },
  { u: 0.68, dist: 10.5, tx: 0.2, ty: -0.1, az: 2.95, el: 0.08, elev: 60, gonio: 0, gabbia: 0.3 },
  { u: 0.8, dist: 10, tx: 0.2, ty: -0.1, az: 3.3, el: 0.12, elev: 60, gonio: 0, gabbia: 0.3 },
  { u: 0.88, dist: 13.5, tx: -0.2, ty: -0.2, az: Math.PI * 2, elev: 70, gonio: 1, gabbia: 0.5, cuffia: 0.12, rigida: 1, borsa: 0 },
  { u: 1, dist: 12.5, tx: -0.2, ty: -0.2, az: Math.PI * 2, elev: 70, gonio: 1, gabbia: 0.5, cuffia: 0.12, rigida: 1, borsa: 0 },
];
const stato = (u: number): Stato => {
  let i = 0; while (i < kf.length - 2 && u > kf[i + 1].u) i++; const a = { ...BASE, ...kf[i] } as any, b = { ...BASE, ...kf[i + 1] } as any, t = ss(kf[i].u, kf[i + 1].u, u), o: any = {};
  for (const k of Object.keys(BASE)) o[k] = mix(a[k], b[k], t); return o;
};
const finestre = [[0.05, 0.215], [0.255, 0.415], [0.455, 0.625], [0.665, 0.81], [0.85, 1.01]];
let A: Spalla | null = null, B: Spalla | null = null, inScena = false, prog = 0, corr = 0; const gradiN = q('[data-gradi-n]'), gradi = q('[data-gradi]');
const disegnaScena = (force = false) => {
  const pc = largo.matches; const d = prog - corr; corr = Math.abs(d) < 0.0004 || force ? prog : corr + d * (1 - Math.pow(0.82, passi));
  const p = corr, H = palco.clientHeight, W = palco.clientWidth; const z = pc ? clamp(p / 0.13) : 1, u = pc ? clamp((p - 0.1) / 0.9) : p;
  if (pc) {
    const off = hero.offsetWidth - foto.offsetWidth, cx = W * 0.7, cy = H * 0.5; const e = Math.pow(z, 1.25), k = Math.pow(9, e), m = ss(0.1, 0.9, z);
    foto.style.transformOrigin = `${G.x}px ${G.y}px`; foto.style.transform = z > 0 ? `translate(${(cx - off - G.x) * m}px,${(cy - G.y) * m}px) scale(${k})` : '';
    testoH.style.opacity = String(1 - ss(0.02, 0.32, z)); testoH.style.transform = `translateX(${-60 * ss(0, 0.4, z)}px)`; testoH.style.pointerEvents = z > 0.3 ? 'none' : ''; mira.style.opacity = String(1 - ss(0, 0.25, z));
    hero.style.opacity = String(1 - ss(0.72, 1, z)); hero.classList.toggle('via', z >= 1);
  }
  const s = stato(ridotto ? 0.2 : u); s.ox = pc ? 0.2 : 0; if (!pc) { s.dist *= 1.22; s.oy = -0.05; }
  if (A) { Object.assign(A.s, s); A.disegna(); }
  if (!ridotto) {
    const n = Math.round(s.elev); testo(gradiN, String(n)); gradi.classList.toggle('duole', s.infiamma > 0.4 || s.rigida > 0.5); gradi.style.opacity = String(pc ? ss(0.75, 1, z) : 1);
    tappe.forEach((t, i) => { const [a, b] = finestre[i], o = Math.min(i || pc ? ss(a - 0.025, a + 0.02, u) : 1, i === 4 ? 1 : 1 - ss(b - 0.02, b + 0.015, u)); t.style.opacity = String(o); t.style.visibility = o > 0.01 ? 'visible' : 'hidden'; if (pc) t.style.transform = `translateY(${(1 - o) * (u < (a + b) / 2 ? 34 : -34)}px)`; });
  }
};
if (!ridotto) {
  ScrollTrigger.create({ trigger: scena, start: () => (largo.matches ? 'top 94px' : `top+=${hero.offsetHeight} 94px`), end: 'bottom bottom', invalidateOnRefresh: true, onUpdate: (t) => { prog = t.progress; }, onRefresh: (t) => { prog = t.progress; } });
}
const provaGL = () => { const c = document.createElement('canvas'); return !!(c.getContext('webgl2')); };
const senza3d = () => { palco.dataset.webgl = 'no'; q('[data-banco]').dataset.webgl = 'no'; };

// ================= LA MUOVA LEI =================
type Q = { id: string; nome: string; max: number; aiuto: number; titolo: string; testo: string; gira: string; fare: string; motivo: string; frase: string; art: string | null };
const quadri = JSON.parse(q('script[data-spalle]').textContent!) as Q[]; let Qd = quadri[0]; const banco = q('[data-banco]'), prova = q('[data-prova]'), mano = q('[data-mano]'), alza = q<HTMLInputElement>('[data-alza]'), segn = q('[data-segnale]'), lett = q('[data-lettura]'), lettN = q('[data-n]'), rN = q('[data-r-n]');
const viste: Record<string, Partial<Stato>> = { davanti: { az: 0, el: 0.02, dist: 18.5, tx: -0.7, ty: 0.1, gonio: 1, gabbia: 1 }, dietro: { az: Math.PI, el: 0.04, dist: 18, tx: -0.9, ty: 0, gonio: 0, gabbia: 0.4 }, vicino: { az: -0.6, el: 0.34, dist: 7.6, tx: -0.15, ty: 0.05, gonio: 0, gabbia: 0.35 } };
let passi = 1, vistaOra = 'davanti', voluto = 10, aiuto = false, gira = false, inBanco = false, presa = false, v = 10, vel = 0; const cam: any = { ...viste.davanti }; const eff = { infiamma: 0, preme: 0, lesione: 0, rigida: 0, scivola: 0, rot: 0, cuffia: 1 };
const limite = () => (aiuto ? Qd.aiuto : Qd.max);
const voglio = (g: number) => { voluto = clamp(g, 10, 175); alza.value = String(Math.round(voluto)); if (!B) leggi(clamp(voluto, 10, limite())); };
const leggi = (g: number) => {
  const n = String(Math.round(g)), fermo = limite() < 160 && voluto > limite() + 3 && g > limite() - 4, arcoD = Qd.id === 'conflitto' && g > 58 && g < 122, fuori = Qd.id === 'instabile' && gira && g > 70;
  testo(lettN, n); testo(rN, `${n}°`); alza.setAttribute('aria-valuetext', `${n} gradi`); const m = fermo ? 'Si ferma qui' : arcoD ? 'Qui fa male' : fuori ? 'Scivola in avanti' : ''; lett.classList.toggle('duole', !!m); segn.classList.toggle('on', !!m); testo(segn, m); banco.dataset.gradi = n;
};
const camVista = () => (vistaOra === 'vicino' && Qd.id === 'cuffia' ? { ...viste.vicino, az: -0.25, el: 0.8 } : viste[vistaOra]);
const inquadra = () => { if (ridotto) Object.assign(cam, camVista()); else gsap.to(cam, { ...camVista(), duration: 1.1, ease: 'power2.inOut', overwrite: true }); };
const mostra = (id: string) => {
  Qd = quadri.find((x) => x.id === id)!; premi(qa('[data-quadro]'), q(`[data-quadro="${id}"]`)); if (gira) { gira = false; q('[data-ruota]').setAttribute('aria-pressed', 'false'); } if (aiuto) { aiuto = false; q('[data-aiuto]').setAttribute('aria-pressed', 'false'); }
  const sch = q('[data-scheda]'); const scrivi = () => { testo(q('[data-s-titolo]'), Qd.titolo); testo(q('[data-s-testo]'), Qd.testo); testo(q('[data-s-gira]'), Qd.gira); testo(q('[data-s-fare]'), Qd.fare); q('[data-s-gira]').classList.toggle('on', gira); const a = q<HTMLAnchorElement>('[data-s-art]'); a.hidden = !Qd.art; if (Qd.art) a.href = Qd.art; };
  inquadra(); q<HTMLAnchorElement>('[data-s-wa]').href = messaggio(`Buongiorno Dottore, vorrei prenotare una visita per ${Qd.frase}.`);
  if (ridotto) scrivi(); else gsap.to(sch, { opacity: 0, duration: 0.14, overwrite: true, onComplete: () => { scrivi(); gsap.to(sch, { opacity: 1, duration: 0.3 }); } });
  const po = q<HTMLImageElement>('[data-poster2]'); if (!B) po.src = po.src.replace(/spalla-\w+\.webp/, `spalla-${id}.webp`);
  if (toccato) voglio(id === 'instabile' ? 95 : id === 'conflitto' ? 90 : 175); else leggi(v);
};
let toccato = false; const tocca = () => { toccato = true; };
qa('[data-quadro]').forEach((b) => b.addEventListener('click', () => { tocca(); mostra(b.dataset.quadro!); }));
qa('[data-vista]').forEach((b) => b.addEventListener('click', () => { vistaOra = b.dataset.vista!; premi(qa('[data-vista]'), b); inquadra(); }));
q('[data-aiuto]').addEventListener('click', (e) => { tocca(); aiuto = !aiuto; (e.currentTarget as HTMLElement).setAttribute('aria-pressed', String(aiuto)); voglio(aiuto ? 175 : Math.min(voluto, 175)); });
q('[data-ruota]').addEventListener('click', (e) => { tocca(); gira = !gira; (e.currentTarget as HTMLElement).setAttribute('aria-pressed', String(gira)); q('[data-s-gira]').classList.toggle('on', gira); if (gira && voluto < 80) voglio(90); else if (!B) voglio(voluto); });
alza.addEventListener('input', () => { tocca(); voglio(+alza.value); });
const angolo = (e: PointerEvent) => { if (!B) return; const r = prova.getBoundingClientRect(), c = B.schermo(B.centro); let dx = e.clientX - r.left - c.x; const dy = e.clientY - r.top - c.y; if (Math.cos(cam.az) < 0) dx = -dx; let g = (Math.atan2(-dx, dy) * 180) / Math.PI; if (g < 0) g = g < -90 ? 175 : 10; tocca(); voglio(g); };
const afferra = (el: HTMLElement) => { el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && el !== mano) return; if ((e.target as Element).closest('.go-viste')) return; presa = true; el.setPointerCapture(e.pointerId); angolo(e); }); el.addEventListener('pointermove', (e) => { if (presa) angolo(e); }); ['pointerup', 'pointercancel'].forEach((n) => el.addEventListener(n, () => { presa = false; })); };
afferra(mano); afferra(q('[data-canvas2]'));
mano.addEventListener('keydown', (e) => { const d = { ArrowUp: 5, ArrowRight: 5, ArrowDown: -5, ArrowLeft: -5 }[e.key]; if (d) { e.preventDefault(); tocca(); voglio(voluto + d); } });
const disegnaBanco = () => {
  if (!B) return; const lim = limite(), oltre = Math.max(0, voluto - lim), meta = Math.min(voluto, lim) + (oltre ? Math.min(5, oltre * 0.08) * (0.6 + 0.4 * Math.sin(performance.now() / 90)) * (presa ? 1 : 0.25) : 0);
  if (ridotto) v = meta; else for (let k = 0; k < passi; k++) { vel += (meta - v) * 0.035; vel *= 0.74; v += vel; } v = clamp(v, 6, 178);
  const a = (k: keyof typeof eff, t: number) => { eff[k] = ridotto ? t : eff[k] + (t - eff[k]) * (1 - Math.pow(0.88, passi)); }; const id = Qd.id, arc = ss(50, 68, v) * (1 - ss(112, 130, v));
  a('infiamma', id === 'conflitto' ? 0.25 + 0.75 * arc : 0); a('preme', id === 'conflitto' ? arc : 0); a('lesione', id === 'cuffia' ? 1 : 0); a('rigida', id === 'congelata' ? 1 : 0); a('rot', gira ? (id === 'congelata' ? 8 : 42) : 0); a('scivola', id === 'instabile' && gira ? ss(55, 85, v) * 0.7 : 0); a('cuffia', id === 'congelata' || (id === 'instabile' && gira) ? 0.12 : 1);
  Object.assign(B.s, BASE, cam, eff, { elev: v, ox: innerWidth >= 1024 ? -0.05 : 0, capsula: id === 'instabile' && gira ? 0.25 : 1, borsa: id === 'cuffia' || eff.cuffia < 0.5 ? 0 : 1 }); B.disegna();
  const g = B.mano.clone().sub(B.centro).multiplyScalar(vistaOra === 'vicino' ? 0.16 : 0.53).add(B.centro), p = B.schermo(g); mano.style.transform = `translate(${p.x}px,${p.y}px)`; leggi(v);
};
if (!ridotto) ScrollTrigger.create({ trigger: prova, start: 'top 55%', once: true, onEnter: () => { if (!toccato) voglio(150); } });

// ---------- avvio 3D ----------
let ultimo = 0; const giro = (t: number) => {
  const f = t * 60; if (f - ultimo < 0.9) return; passi = Math.round(clamp(f - ultimo, 1, 12)); ultimo = f;
  if (inScena && !ridotto) disegnaScena(); if (inBanco) disegnaBanco();
};
if (!provaGL()) { senza3d(); disegnaScena(true); gsap.ticker.add(giro); }
else caricaSpalla(modello).then(async (d) => {
  await (document as any).fonts?.load('700 40px "Big Shoulders"').catch(() => {});
  try { A = new Spalla(q<HTMLCanvasElement>('[data-canvas]'), d, OPZ); palco.dataset.webgl = 'si'; A.misura(); disegnaScena(true); } catch { senza3d(); return; }
  vista(prova, () => { if (B) return; try { B = new Spalla(q<HTMLCanvasElement>('[data-canvas2]'), d, OPZ); banco.dataset.webgl = 'si'; B.misura(); disegnaBanco(); } catch { banco.dataset.webgl = 'no'; } }, '900px');
  const ri = () => { A?.misura(); B?.misura(); disegnaScena(true); disegnaBanco(); }; new ResizeObserver(ri).observe(q('[data-tela]')); new ResizeObserver(ri).observe(prova);
  gsap.ticker.add(giro);
}).catch(() => { senza3d(); gsap.ticker.add(giro); });
vista(scena, (x) => { inScena = x; }); new IntersectionObserver(([e]) => document.body.classList.toggle('go-dentro', e.isIntersecting), { rootMargin: '-60% 0px -30% 0px' }).observe(palco); vista(prova, (x) => { inBanco = x; });

// ================= MISURI LA SUA SPALLA =================
{
  const val: Record<string, number | null> = { destro: null, sinistro: null }; let lato = 'destro'; const quad = q('[data-quadrante]'), svg = q<SVGSVGElement>('svg', quad), ran = q<HTMLInputElement>('[data-q-range]'), sens = q<HTMLButtonElement>('[data-sensore]'), es = q('[data-esito]'), inv = q<HTMLAnchorElement>('[data-invia]');
  const P = (g: number, r: number, s: number) => `${(s * r * Math.sin((g * Math.PI) / 180)).toFixed(1)} ${(r * Math.cos((g * Math.PI) / 180)).toFixed(1)}`; const seg = (l: string) => (l === 'destro' ? -1 : 1);
  const arco = (g: number, r: number, s: number) => (g < 1 ? '' : `M0 ${r}A${r} ${r} 0 0 ${s < 0 ? 1 : 0} ${P(Math.min(g, 179.9), r, s)}`);
  const lancia = (g: number) => { const s = seg(lato); q('[data-q-lancia]').setAttribute('transform', `rotate(${-s * g})`); q('[data-q-arco]').setAttribute('d', arco(g, 126, s)); testo(q('[data-q-n]'), String(Math.round(g))); ran.value = String(Math.round(g)); };
  const altro = () => (lato === 'destro' ? 'sinistro' : 'destro');
  const esito = () => {
    for (const k of ['destro', 'sinistro']) testo(q(`[data-val="${k}"]`), val[k] === null ? '–' : `${Math.round(val[k]!)}°`); const o = val[altro()]; q('[data-q-altro]').setAttribute('d', o === null ? '' : arco(o, 126, -seg(lato)));
    const { destro: d, sinistro: s } = val; let t = 'Segni il primo braccio.';
    if (d !== null && s !== null) { const df = Math.round(Math.abs(d - s)), min = Math.min(d, s); t = df >= 15 ? `C’è una differenza di ${df} gradi: il ${d < s ? 'destro' : 'sinistro'} arriva meno in alto. Se dura da qualche settimana, conviene capire perché.` : min < 140 ? 'I due bracci arrivano alla stessa altezza, ma nessuno dei due arriva in cima. Ne parliamo in visita.' : 'I due bracci arrivano quasi alla stessa altezza. Se non c’è dolore, è un buon segno.'; }
    else if (d !== null || s !== null) t = `Bene. Ora il ${d === null ? 'destro' : 'sinistro'}, per il confronto.`;
    testo(es, t); inv.hidden = d === null || s === null; if (d !== null && s !== null) inv.href = messaggio(`Buongiorno Dottore, vorrei prenotare una visita per la spalla. Alzando il braccio di lato arrivo a circa ${Math.round(d)}° con il destro e ${Math.round(s)}° con il sinistro.`);
    if (!misurando) testo(sens, val[lato] === null ? `Cominci con il ${lato}` : `Rifaccia il ${lato}`);
  };
  let misurando = false; const scegli = (l: string) => { lato = l; premi(qa('[data-lato]'), q(`[data-lato="${l}"]`)); lancia(val[l] ?? 10); esito(); }; const segna = (g: number) => { val[lato] = g; lancia(g); esito(); };
  qa('[data-lato]').forEach((b) => b.addEventListener('click', () => { if (!misurando) scegli(b.dataset.lato!); })); ran.addEventListener('input', () => segna(+ran.value));
  let tira = false; const da = (e: PointerEvent) => { const r = svg.getBoundingClientRect(); const dx = (e.clientX - r.left - r.width / 2) * seg(lato), dy = e.clientY - r.top - r.height / 2; let g = (Math.atan2(dx, dy) * 180) / Math.PI; if (g < 0) g = g < -90 ? 180 : 0; segna(g); };
  svg.addEventListener('pointerdown', (e) => { if (misurando) return; tira = true; svg.setPointerCapture(e.pointerId); da(e); }); svg.addEventListener('pointermove', (e) => { if (tira) da(e); }); ['pointerup', 'pointercancel'].forEach((n) => svg.addEventListener(n, () => { tira = false; }));
  // Il telefono: l'angolo è quello tra la gravità adesso e la gravità con il braccio lungo il fianco. Vale in qualunque modo lo si tenga.
  const tel = matchMedia('(pointer: coarse)').matches && 'DeviceMotionEvent' in window; if (tel) { sens.hidden = false; q('[data-solo-tel]').hidden = false; q('[data-solo-pc]').hidden = true; }
  let gv: number[] | null = null, zero: number[] | null = null, picco = 0, ora = 0; const len = (a: number[]) => Math.hypot(a[0], a[1], a[2]);
  const senti = (e: DeviceMotionEvent) => { const a = e.accelerationIncludingGravity; if (!a || a.x === null) return; const n = [a.x!, a.y!, a.z!]; gv = gv ? gv.map((k, i) => k * 0.82 + n[i] * 0.18) : n; if (!zero) return; const c = (gv[0] * zero[0] + gv[1] * zero[1] + gv[2] * zero[2]) / (len(gv) * len(zero) || 1); ora = (Math.acos(clamp(c, -1, 1)) * 180) / Math.PI; picco = Math.max(picco, ora); lancia(ora); };
  const attesa = (ms: number) => new Promise((r) => setTimeout(r, ms));
  sens.addEventListener('click', async () => {
    if (misurando) return; misurando = true; sens.setAttribute('aria-disabled', 'true');
    try { const D = DeviceMotionEvent as any; if (D.requestPermission && (await D.requestPermission()) !== 'granted') throw 0; } catch { misurando = false; sens.removeAttribute('aria-disabled'); testo(es, 'Senza il permesso il telefono non può misurare. Può trascinare la lancetta qui sotto.'); return; }
    gv = zero = null; picco = 0; addEventListener('devicemotion', senti); lancia(0); testo(es, 'Braccio lungo il fianco, telefono in mano.');
    for (const n of [3, 2, 1]) { testo(sens, `Fermo… ${n}`); await attesa(900); }
    if (!gv) { removeEventListener('devicemotion', senti); misurando = false; sens.removeAttribute('aria-disabled'); esito(); testo(es, 'Il telefono non manda i dati del movimento. Può trascinare la lancetta qui sotto.'); return; }
    zero = [...(gv as number[])]; navigator.vibrate?.(60); testo(es, 'Alzi il braccio di lato, piano. Si fermi se fa male.'); for (let n = 8; n > 0; n--) { testo(sens, `Alzi… ${n}`); await attesa(1000); }
    navigator.vibrate?.([60, 80, 60]); removeEventListener('devicemotion', senti); misurando = false; sens.removeAttribute('aria-disabled'); segna(picco); if (val[altro()] === null) { const g = picco; await attesa(1400); if (val[lato] === g && !misurando) scegli(altro()); }
  });
  lancia(10); if (!ridotto) { const o = { g: 10 }; gsap.to(o, { g: 165, duration: 2, ease: 'power2.inOut', yoyo: true, repeat: 1, scrollTrigger: { trigger: quad, start: 'top 60%', once: true }, onUpdate: () => { if (val.destro === null && val.sinistro === null && !misurando) lancia(o.g); } }); }
}

// ================= ZONE, PREZZI, PRENOTAZIONE =================
qa<HTMLDetailsElement>('[data-zona]').forEach((d) => d.addEventListener('toggle', () => { if (!d.open) return; qa<HTMLDetailsElement>('[data-zona]').forEach((o) => { if (o !== d) o.open = false; }); if (!ridotto) { gsap.fromTo(q('img', d), { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.7, ease: 'power3.out' }); } ScrollTrigger.refresh(); }));
const scegliOpz = (nome: string, t: string) => { const s = q<HTMLSelectElement>(`#prenota select[name=${nome}]`); const o = s && [...s.options].find((x) => x.value === t || x.textContent!.includes(t)); if (o) { s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); } };
qa('[data-vai-sede]').forEach((a) => a.addEventListener('click', () => scegliOpz('sede', a.dataset.vaiSede!))); qa('[data-motivo]').forEach((a) => a.addEventListener('click', () => scegliOpz('motivo', a.dataset.motivo!)));
{
  const voci = qa<HTMLInputElement>('[data-listino] input'), wa = q<HTMLAnchorElement>('[data-tot-wa]'), tot = { n: 130 };
  const somma = () => { const s = voci.filter((v) => v.checked), n = s.reduce((a, v) => a + +v.value, 0); const scrivi = () => testo(q('[data-tot]'), String(Math.round(tot.n))); if (ridotto) { tot.n = n; scrivi(); } else gsap.to(tot, { n, duration: 0.5, overwrite: true, onUpdate: scrivi }); testo(q('[data-tot-voci]'), s.length ? s.map((v) => v.dataset.nome).join(', ') : 'Scelga almeno una voce.'); const f = s.map((v) => v.dataset.frase!), l = f.length > 1 ? `${f.slice(0, -1).join(', ')} e ${f.at(-1)}` : f[0]; wa.href = messaggio(f.length ? `Buongiorno Dottore, vorrei prenotare ${l}.` : 'Buongiorno Dottore, vorrei prenotare una visita ortopedica.'); wa.lastChild!.textContent = s.length > 1 ? ' Prenoti queste prestazioni' : ' Prenoti'; };
  voci.forEach((v) => v.addEventListener('change', () => { if (v.checked && v.dataset.id === 'eco' && !voci[0].checked && !voci[1].checked) voci[0].checked = true; if (v.checked && v.dataset.id === 'visita') voci[1].checked = false; if (v.checked && v.dataset.id === 'controllo') voci[0].checked = false; somma(); })); somma();
}

// ================= CHI SONO =================
if (largo.matches) {
  const righe = qa('[data-chi] [data-anno]'), an = q('[data-chi-anno]'), ruota = q('[data-chi-ruota]'); gsap.to(ruota, { rotation: 180, svgOrigin: '0 0', ease: 'none', scrollTrigger: { trigger: '.go-storia', start: 'top 60%', end: 'bottom 50%', scrub: 0.6 } });
  const metti = (r: HTMLElement) => { const t = r.dataset.anno!; if (an.textContent === t) return; an.textContent = t; an.style.fontSize = t.length > 5 ? '46px' : ''; gsap.fromTo(an, { opacity: 0 }, { opacity: 1, duration: 0.35 }); };
  righe.forEach((r) => ScrollTrigger.create({ trigger: r, start: 'top 55%', end: 'bottom 55%', onToggle: (t) => { if (t.isActive) metti(r); } }));
}
if (!ridotto) qa('.go-storia figure img').forEach((i) => gsap.from(i, { clipPath: 'inset(0 0 100% 0)', duration: 1, ease: 'power3.out', scrollTrigger: { trigger: i, start: 'top 85%', once: true } }));

// ================= ESERCIZI =================
{
  const E = JSON.parse(q('script[data-eserdati]').textContent!) as { nome: string; testo: string; sec: number; rip: number; come: string }[]; let i = 0, serie = 0, resta = 0, stato: 'fermo' | 'pronto' | 'tieni' | 'riposo' | 'fine' = 'fermo', id = 0, fine = 0; const via = q('[data-t-via]'), N = q('[data-t-n]'), S = q('[data-t-stato]'), arc = q('[data-t-arco]');
  const corsa = (f: number) => arc.setAttribute('stroke-dasharray', `${(f * 100).toFixed(1)} 100`); const barre = () => (q('[data-t-serie]').innerHTML = Array.from({ length: E[i].rip }, (_, k) => `<i class="${k < serie ? 'ok' : ''}"></i>`).join(''));
  const ferma = () => { clearInterval(id); stato = 'fermo'; testo(via, 'Avvii'); testo(N, String(E[i].sec)); testo(S, 'secondi'); corsa(0); };
  const scegli = (k: number) => { i = (k + E.length) % E.length; serie = 0; ferma(); barre(); premi(qa('[data-ese]'), q(`[data-ese="${i}"]`)); testo(q('[data-t-nome]'), E[i].nome); testo(q('[data-t-testo]'), E[i].testo); testo(q('[data-t-come]'), E[i].come); };
  const fase = (s: typeof stato, sec: number, t: string) => { stato = s; resta = sec; fine = performance.now() + sec * 1000; testo(S, t); testo(N, String(sec)); };
  const batti = () => { const r = Math.max(0, (fine - performance.now()) / 1000); testo(N, String(Math.ceil(r))); corsa(stato === 'tieni' ? 1 - r / resta : stato === 'riposo' ? r / resta : 0); if (r > 0) return; if (stato === 'pronto' || stato === 'riposo') fase('tieni', E[i].sec, `volta ${serie + 1} di ${E[i].rip}`); else { serie++; barre(); navigator.vibrate?.(80); if (serie >= E[i].rip) { clearInterval(id); stato = 'fine'; corsa(1); testo(N, '0'); testo(S, 'Finito'); testo(via, 'Da capo'); } else fase('riposo', 5, 'riposi'); } };
  via.addEventListener('click', () => { if (stato === 'pronto' || stato === 'tieni' || stato === 'riposo') { serie = 0; barre(); ferma(); return; } serie = 0; barre(); testo(via, 'Fermi'); fase('pronto', 3, 'si prepari'); clearInterval(id); id = window.setInterval(batti, 100); });
  q('[data-t-poi]').addEventListener('click', () => scegli(i + 1)); qa('[data-ese]').forEach((b) => b.addEventListener('click', () => scegli(+b.dataset.ese!)));
}
qa('[data-yt]').forEach((b) => b.addEventListener('click', () => { const d = document.createElement('div'); d.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0" title="${b.getAttribute('aria-label')}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`; b.replaceWith(d); }));
