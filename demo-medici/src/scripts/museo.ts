// Interazioni del layout "museo".
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { Sala, SANA, type Vista, type Riq } from './visione';
gsap.registerPlugin(ScrollTrigger);

const q = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const qa = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));
const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches; const largo = matchMedia('(min-width: 1024px)'); const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)); const mix = (a: number, b: number, t: number) => a + (b - a) * t; const ss = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const D = JSON.parse(q('#mu-dati').textContent!) as { wa: string; quadri: any[]; ponte: any[]; viste: any[]; epoche: any[] };
const premi = (g: HTMLElement[], b: HTMLElement) => g.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
const vista = (el: Element, f: (v: boolean) => void, m = '80px') => new IntersectionObserver(([e]) => f(e.isIntersecting), { rootMargin: m }).observe(el);
const tab = (g: HTMLElement[], f: (b: HTMLElement) => void) => g.forEach((b, i) => { const vai = (x: HTMLElement) => { g.forEach((y) => { y.setAttribute('aria-selected', String(y === x)); y.tabIndex = y === x ? 0 : -1; }); f(x); }; b.addEventListener('click', () => vai(b)); b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = g[(i + d + g.length) % g.length]; n.focus(); vai(n); }); });

let lenis: Lenis | null = null;
if (!ridotto) {
  lenis = new Lenis({ lerp: 0.12, anchors: { offset: -94 } }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis!.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
  gsap.from('[data-riga]', { yPercent: 108, duration: 1.05, ease: 'power4.out', stagger: 0.1 }); gsap.from('[data-entra]', { opacity: 0, y: 16, duration: 0.8, delay: 0.5, stagger: 0.1 });
}
const scorri = (y: number) => (lenis ? lenis.scrollTo(y, { duration: 1.1 }) : scrollTo({ top: y, behavior: 'instant' as ScrollBehavior }));

// ================= IL PONTE =================
const scena = q('[data-scena]'), hero = q('[data-hero]'), palco = q('[data-palco]'), tela = q<HTMLCanvasElement>('[data-tela]'), cart = q('[data-cart]'), date = qa('[data-data]'), anni = qa('[data-anno]'), aiuto = q('[data-aiuto]');
const PARETE: [number, number, number] = [0.8, 0.855, 0.91], TERRA: [number, number, number] = [0.43, 0.42, 0.42];
let S: Sala | null = null, vivo = false;
if (!ridotto) { try { S = new Sala(tela, PARETE, TERRA); } catch { S = null; } }
const INIZIO = 0.31;
if (S) {
  const s = S; vivo = true; document.documentElement.dataset.vivo = 'si'; s.misura(); let inVista = true, prog = 0, corr = -1, ultima = '', lx = 0, ly = 0, lr = 0, sopra = false;
  const misure = () => { s.misura(); ultima = ''; };
  const leggi = () => { const r = scena.getBoundingClientRect(), H = palco.offsetHeight, top = parseFloat(getComputedStyle(palco).top) || 0, ini = largo.matches ? 0 : hero.offsetHeight; prog = clamp((top - r.top - ini) / Math.max(1, scena.offsetHeight - H - ini)); };
  s.carica('ponte', q<HTMLImageElement>('[data-palco-img]').src).then(() => { s.mostra('ponte'); palco.dataset.pronto = 'si'; ultima = ''; });
  const appeso = (k: number): Riq => { const pc = largo.matches, a = 1280 / 1032; const h = pc ? Math.min(s.H * 0.58, s.W * 0.33) : Math.min(s.H * 0.62, (s.W * 0.74) / a), w = h * a; const cx = pc ? mix(s.W + w * 0.5 - 26, s.W * 0.67, k) : s.W / 2, cy = pc ? s.H * 0.43 : s.H * 0.45; return { x: cx - w / 2, y: cy - h / 2, w, h }; };
  const disegna = (dt: number) => {
    if (!inVista) return; leggi(); const d = prog - corr; corr = corr < 0 || Math.abs(d) < 0.0003 ? prog : corr + d * (1 - Math.pow(0.0015, dt)); const p = corr, pc = largo.matches;
    const k = pc ? ss(0, 0.15, p) : 1, z = ss(pc ? 0.2 : 0.09, INIZIO - 0.01, p); const A = appeso(k), lw = Math.max(s.W, s.H * (1280 / 1032)) * (1.02 + 0.07 * p), lh = lw / (1280 / 1032); const B = { x: (s.W - lw) / 2, y: (s.H - lh) * 0.22, w: lw, h: lh };
    s.riquadro = { x: mix(A.x, B.x, z), y: mix(A.y, B.y, z), w: mix(A.w, B.w, z), h: mix(A.h, B.h, z) }; s.cornice = pc ? 20 : 11; s.suolo = s.H * (pc ? 0.13 : 0.12);
    if (pc) { hero.style.transform = `translate3d(${(-k * 104).toFixed(2)}%,0,0)`; hero.style.visibility = k > 0.995 ? 'hidden' : ''; } else if (hero.style.transform) { hero.style.transform = ''; hero.style.visibility = ''; }
    const c = pc ? ss(0.09, 0.15, p) * (1 - ss(0.19, 0.23, p)) : 1 - ss(INIZIO - 0.06, INIZIO - 0.02, p); cart.style.opacity = c.toFixed(3); cart.style.visibility = c < 0.02 ? 'hidden' : 'visible';
    const f = clamp((p - INIZIO) / (1 - INIZIO)) * 5, i = p < INIZIO - 0.02 ? -1 : Math.min(4, Math.floor(f)), t = clamp(f - Math.max(0, i)), n = Math.max(0, i), a = D.ponte[n], b = D.ponte[Math.min(4, n + 1)], u = n < 4 ? ss(0.62, 1, t) : 0;
    s.vista.giallo = mix(a.g, b.g, u); s.vista.opaco = mix(a.o, b.o, u); s.vista.blu = mix(a.b, b.b, u);
    date.forEach((el, j) => { const v = j === i; if ((el.dataset.on === 'si') !== v) el.dataset.on = v ? 'si' : 'no'; }); anni.forEach((el, j) => { const v = String(j === n); if (el.getAttribute('aria-pressed') !== v) el.setAttribute('aria-pressed', v); }); palco.dataset.dentro = i >= 0 ? 'si' : 'no';
    const malato = s.vista.giallo + s.vista.opaco + s.vista.blu > 0.12 && i >= 0; lr = mix(lr, sopra && malato ? Math.min(150, s.H * 0.2) : 0, 1 - Math.pow(0.002, dt)); if (lr < 0.5) lr = 0; s.lente = { x: lx, y: ly, r: lr }; aiuto.style.opacity = malato && !(sopra && !mouse) ? '1' : '0';
    const chiave = [s.riquadro.x, s.riquadro.y, s.riquadro.w, s.vista.giallo, s.vista.opaco, s.vista.blu, lx * +(lr > 0), ly * +(lr > 0), lr, s.W].map((v) => v.toFixed(3)).join(); if (chiave !== ultima) { ultima = chiave; s.disegna(); }
  };
  gsap.ticker.add((_t, ms) => disegna(Math.min(0.1, ms / 1000))); vista(scena, (v) => (inVista = v)); vista(palco, (v) => document.body.classList.toggle('mu-dentro', v && !largo.matches), '-45% 0px -45% 0px'); addEventListener('resize', misure); largo.addEventListener('change', misure);
  if (!mouse) { aiuto.textContent = 'Tenga premuto il quadro: nel cerchio vede un occhio sano'; const giu = (e: PointerEvent) => { const r = tela.getBoundingClientRect(); lx = e.clientX - r.left; ly = Math.max(60, e.clientY - r.top - 40); sopra = true; }; tela.addEventListener('pointerdown', giu); tela.addEventListener('pointermove', (e) => sopra && giu(e)); ['pointerup', 'pointercancel', 'pointerleave'].forEach((k) => tela.addEventListener(k, () => (sopra = false))); tela.addEventListener('contextmenu', (e) => e.preventDefault()); }
  if (mouse) { palco.addEventListener('pointermove', (e) => { const r = tela.getBoundingClientRect(); lx = e.clientX - r.left; ly = e.clientY - r.top; sopra = !(e.target as Element).closest('.mu-date li, .mu-anni'); }); palco.addEventListener('pointerleave', () => (sopra = false)); }
  anni.forEach((b, i) => b.addEventListener('click', () => { const H = palco.offsetHeight, top = parseFloat(getComputedStyle(palco).top) || 0, ini = largo.matches ? 0 : hero.offsetHeight; const p = INIZIO + ((1 - INIZIO) * (i + 0.32)) / 5; scorri(scena.getBoundingClientRect().top + scrollY - top + ini + p * (scena.offsetHeight - H - ini)); }));
}

// ================= SEI MODI DI VEDERE =================
const sala = q('[data-sala]'), salaTela = q<HTMLCanvasElement>('[data-sala-tela]'), salaImg = q<HTMLImageElement>('[data-sala-img]'), targa = q('[data-targa]'), mira = q('[data-mira]'), grav = q<HTMLInputElement>('[data-grav]'), sano = q('[data-sano]'), chips = qa('[data-vista]'), bq = qa('[data-quadro]');
let V: Sala | null = null, malattia = 'cataratta', quadro = 'girasoli', forza = 1; const att: Vista = { ...SANA }; let occ = { x: 0.5, y: 0.42 }, occM = { x: 0.5, y: 0.42 }, toccato = false, dist = 1;
try { V = new Sala(salaTela, [0.165, 0.265, 0.42], [0.3, 0.29, 0.3]); } catch { V = null; }
const meta = (): Vista => { const g = +grav.value / 100, o: Vista = { ...SANA }; if (malattia === 'cataratta') { o.giallo = 0.12 + 0.88 * g; o.opaco = 0.15 + 0.85 * g; } else (o as any)[malattia === 'distacco' ? 'distacco' : malattia] = 0.12 + 0.88 * g; return o; };
const filtroRiserva = () => { const g = +grav.value / 100, s = sano.getAttribute('aria-pressed') === 'true'; salaImg.style.filter = s ? 'none' : malattia === 'cataratta' ? `sepia(${g}) brightness(${1 - 0.4 * g}) blur(${3 * g}px)` : malattia === 'miopia' ? `blur(${5 * g}px)` : `contrast(${1 - 0.4 * g}) blur(${2 * g}px)`; };
const metti = (id: string) => { quadro = id; const k = D.quadri.find((x) => x.id === id); targa.textContent = `${k.autore}, ${k.titolo}, ${k.anno}`; premi(bq, bq.find((b) => b.dataset.quadro === id)!); salaImg.src = k.img; if (V) V.carica(id, k.img).then(() => { if (quadro === id) V!.mostra(id); }); };
const etichetta = () => grav.setAttribute('aria-valuetext', +grav.value < 34 ? 'all’inizio' : +grav.value < 67 ? 'media' : 'avanzata');
tab(chips, (b) => { malattia = b.dataset.vista!; qa('[data-sch]').forEach((s) => (s.hidden = s.dataset.sch !== malattia)); q('#v-scheda').setAttribute('aria-labelledby', b.id); metti(D.viste.find((v) => v.id === malattia).quadro); sano.setAttribute('aria-pressed', 'false'); testoSano(); if (!V) filtroRiserva(); const c = q('[data-chips]'); c.scrollTo({ left: b.offsetLeft - c.clientWidth / 2 + b.offsetWidth / 2, behavior: ridotto ? 'instant' as ScrollBehavior : 'smooth' }); if (!ridotto) gsap.fromTo(`[data-sch="${malattia}"] > *`, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, stagger: 0.05, ease: 'power2.out', clearProps: 'all' }); });
const testoSano = () => (q('span', sano).textContent = sano.getAttribute('aria-pressed') === 'true' ? 'Torni al disturbo' : 'Veda con un occhio sano');
bq.forEach((b) => b.addEventListener('click', () => metti(b.dataset.quadro!))); grav.addEventListener('input', () => { etichetta(); if (!V) filtroRiserva(); });
sano.addEventListener('click', () => { sano.setAttribute('aria-pressed', String(sano.getAttribute('aria-pressed') !== 'true')); testoSano(); if (!V) filtroRiserva(); });
if (V) {
  const v = V; sala.dataset.pronto = 'si'; v.ritaglia = true; let on = false, ultima = '', resta = 0, corrente: Riq | null = null; metti('girasoli');
  const guarda = (e: PointerEvent) => { const r = sala.getBoundingClientRect(); occM = { x: clamp((e.clientX - r.left) / r.width), y: clamp((e.clientY - r.top) / r.height) }; toccato = true; };
  sala.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) guarda(e); }); sala.addEventListener('pointerdown', guarda);
  sala.addEventListener('keydown', (e) => { const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as any)[e.key]; if (!d) return; e.preventDefault(); toccato = true; occM = { x: clamp(occM.x + d[0] * 0.06), y: clamp(occM.y + d[1] * 0.06) }; });
  const giro = (t: number, ms: number) => {
    if (!on || !v.b) return; const dt = Math.min(0.1, ms / 1000), e = ridotto ? 1 : 1 - Math.pow(0.004, dt), T = v.tex.get(v.b)!, a = T.w / T.h; v.misura(1.5);
    forza = mix(forza, sano.getAttribute('aria-pressed') === 'true' ? 0 : 1, e); const m = meta(); (Object.keys(SANA) as (keyof Vista)[]).forEach((k) => { att[k] = mix(att[k], m[k], e); if (Math.abs(att[k] - m[k]) < 0.002) att[k] = m[k]; v.vista[k] = att[k] * (forza < 0.004 ? 0 : forza); });
    if (!toccato && !ridotto) occM = { x: 0.5 + 0.13 * Math.sin(t * 0.45), y: 0.4 + 0.09 * Math.sin(t * 0.62 + 1) }; occ.x = mix(occ.x, occM.x, e); occ.y = mix(occ.y, occM.y, e); v.occhio = { x: occ.x, y: occ.y };
    dist = mix(dist, malattia === 'miopia' ? 0.6 : 1, e); v.suolo = v.H * 0.13; const h0 = Math.min((v.H - v.suolo) * 0.78, (v.W * 0.84) / a) * dist, w = h0 * a, r = { x: (v.W - w) / 2, y: (v.H - v.suolo) * 0.48 - h0 / 2, w, h: h0 };
    corrente = corrente ? { x: mix(corrente.x, r.x, e), y: mix(corrente.y, r.y, e), w: mix(corrente.w, r.w, e), h: mix(corrente.h, r.h, e) } : r; v.riquadro = corrente; v.cornice = Math.max(8, v.H * 0.024) * mix(0.7, 1, dist); v.mix = ridotto ? 1 : clamp(v.mix + dt / 0.7); if (!ridotto) v.tempo = t;
    mira.style.transform = `translate(${(occ.x * v.W).toFixed(1)}px,${(occ.y * v.H).toFixed(1)}px)`; const mobile = att.diabete + att.distacco + att.macula > 0.01 && forza > 0.01 && !ridotto;
    const c = [...Object.values(v.vista), v.occhio.x, v.occhio.y, corrente.x, corrente.w, corrente.h, v.mix, v.W, v.H].map((k) => (k as number).toFixed(3)).join() + v.b; if (c !== ultima) resta = 3; if (mobile || resta-- > 0) { ultima = c; v.disegna(); }
  };
  gsap.ticker.add(giro); vista(sala, (x) => (on = x), '200px');
} else filtroRiserva();

// ================= L'INTERVENTO =================
const NS = 'http://www.w3.org/2000/svg'; const occhio = q<SVGSVGElement>('[data-occhio]'), cri = q<SVGGElement>('[data-cristallino]'), iol = q<SVGGElement>('[data-iol]'), pezzi = q<SVGGElement>('[data-pezzi]'), stru = q<SVGGElement>('[data-strumento]'), cornea = q<SVGPathElement>('[data-cornea]'), zon = q<SVGGElement>('[data-zonule]'), rg = qa<SVGPathElement>('[data-rg]'), mano = q<HTMLInputElement>('[data-mano]'), esito = q('[data-esito]'), esitoImg = q('[data-esito-img]');
cornea.setAttribute('pathLength', '100'); const rg2 = rg.map((r) => { const c = r.cloneNode() as SVGPathElement; r.parentNode!.appendChild(c); return c; }); const L0 = { x: 318, y: 220 };
const PZ = [[-10, -38], [8, -34], [-14, -18], [10, -14], [-4, 0], [15, 6], [-15, 12], [4, 22], [-8, 36], [10, 40]].map(([x, y], i) => { const p = document.createElementNS(NS, 'polygon'); const r = 13 + (i % 3) * 2; p.setAttribute('points', Array.from({ length: 6 }, (_, j) => { const a = (j / 6) * 6.283 + i, k = r * (0.78 + 0.3 * ((i * 7 + j * 5) % 4) / 4); return `${(Math.cos(a) * k * 0.85).toFixed(1)},${(Math.sin(a) * k).toFixed(1)}`; }).join(' ')); p.setAttribute('fill', '#D9B45B'); p.setAttribute('stroke', '#F3DFA6'); p.setAttribute('stroke-width', '2'); pezzi.appendChild(p); return { p, x, y, i }; });
let epoca = 'ago', gesto = 0;
const asta = (E: number[], T: number[], w: number, lung: number, punta = '#fff') => { const dx = E[0] - T[0], dy = E[1] - T[1], l = Math.hypot(dx, dy) || 1, H = [E[0] + (dx / l) * lung, E[1] + (dy / l) * lung], M = [E[0] + (dx / l) * 40, E[1] + (dy / l) * 40]; return `<path d="M${M} L${T}" stroke="${punta}" stroke-width="${w}" fill="none"/><path d="M${H} L${M}" stroke="#E0452A" stroke-width="${w + 9}" fill="none"/>`; };
const tr = (x: number, y: number, r = 0, sx = 1, sy = sx) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(1)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`;
const opera = (t: number) => {
  gesto = t; let nudo = 0, luce = 0, fuoco = 0, taglio = 0, zo = 1; const mostraC = epoca === 'ago' || epoca === 'taglio'; cri.style.display = mostraC ? '' : 'none'; pezzi.style.display = epoca === 'ultrasuoni' ? '' : 'none'; iol.style.display = epoca === 'lente' ? '' : 'none';
  if (epoca === 'ago') { const a = ss(0, 0.28, t), b = ss(0.28, 1, t); const T = b > 0 ? [mix(316, 366, b), mix(164, 304, b)] : [mix(268, 316, a), mix(104, 164, a)]; cri.setAttribute('transform', tr(mix(L0.x, 392, b), mix(L0.y, 350, b), 74 * b)); stru.innerHTML = asta([266, 104], T, 5, 120); nudo = ss(0.35, 0.9, t); zo = 1 - ss(0.3, 0.42, t); }
  if (epoca === 'taglio') { taglio = ss(0, 0.2, t); const b = ss(0.2, 1, t), x = b < 0.45 ? mix(L0.x, 236, b / 0.45) : mix(236, 96, (b - 0.45) / 0.55), y = b < 0.45 ? mix(L0.y, 226, b / 0.45) : mix(226, 352, (b - 0.45) / 0.55), s = 1 - 0.3 * Math.sin(Math.min(1, b / 0.6) * 3.1416); cri.setAttribute('transform', tr(x, y, 62 * ss(0.4, 1, b), 1, s)); const T = [mix(190, x + 20, ss(0.12, 0.35, t)), mix(320, y + 16, ss(0.12, 0.35, t))]; stru.innerHTML = t < 0.98 ? asta([Math.min(226, T[0] - 10), Math.max(292, T[1] + 26)], T, 5, 90) : ''; nudo = ss(0.5, 0.95, t); zo = 1 - ss(0.2, 0.3, t); }
  if (epoca === 'ultrasuoni') { taglio = 0.35; const a = ss(0, 0.2, t), T = [mix(236, 306, a), mix(168, 204, a)]; let o = ''; if (t > 0.18 && t < 0.97) for (let i = 0; i < 3; i++) o += `<circle cx="${T[0]}" cy="${T[1]}" r="${(12 + ((t * 9 + i / 3) % 1) * 34).toFixed(1)}" fill="none" stroke="#fff" stroke-width="2" opacity="${(0.7 * (1 - ((t * 9 + i / 3) % 1))).toFixed(2)}"/>`; stru.innerHTML = asta([222, 160], T, 10, 110) + o; PZ.forEach(({ p, x, y, i }) => { const k = ss(0.22 + i * 0.062, 0.4 + i * 0.062, t), sp = ss(0.12, 0.24, t) * 0.16; p.setAttribute('transform', tr(mix(L0.x + x * (1 + sp), T[0], k), mix(L0.y + y * (1 + sp), T[1], k), k * 160, 1 - k)); }); nudo = ss(0.4, 1, t); zo = 1; }
  if (epoca === 'lente') { taglio = 0.35; const a = ss(0, 0.45, t), ap = ss(0.5, 0.92, t), T = t < 0.45 ? [mix(232, 306, a), mix(166, 214, a)] : [mix(306, 176, ss(0.45, 0.75, t)), mix(214, 128, ss(0.45, 0.75, t))]; stru.innerHTML = asta(t < 0.45 ? [222, 160] : [T[0] - 12, T[1] - 8], T, 11, 100); iol.setAttribute('transform', tr(mix(T[0], L0.x, ss(0.42, 0.55, t)), mix(T[1], L0.y, ss(0.42, 0.55, t)), mix(-58, 0, ss(0.45, 0.7, t)), 1, mix(0.24, 1, ap))); iol.style.opacity = String(ss(0.16, 0.3, t)); nudo = 1; fuoco = ap; zo = 1; }
  zon.style.opacity = String(zo); luce = nudo; cornea.setAttribute('stroke-dasharray', epoca === 'taglio' ? `${72 - 12 * taglio} ${28 * taglio + 0.01} 100` : taglio ? '26 7 100' : '100 0');
  [-62, 0, 62].forEach((dy, i) => { const y1 = 220 + dy, y2 = 220 + dy * 0.74, y3 = 220 + dy * mix(luce > 0.01 ? 0.62 : 0.2, 0, fuoco); rg[i].setAttribute('d', `M0 ${y1} L214 ${y1} L318 ${y2}`); rg2[i].setAttribute('d', `M318 ${y2} L574 ${y3.toFixed(1)}`); rg[i].setAttribute('stroke', '#FFE08A'); rg2[i].setAttribute('stroke', '#FFE08A'); rg2[i].style.opacity = mix(0.16, 1, luce).toFixed(2); });
  const F = epoca === 'lente' ? [0, 1, 1, mix(9, 0, fuoco)] : [mix(0.8, 0, nudo), mix(0.62, 1.06, nudo), mix(0.75, 1, nudo), mix(3.5, 9, nudo)]; esitoImg.style.filter = `sepia(${F[0].toFixed(2)}) brightness(${F[1].toFixed(2)}) contrast(${F[2].toFixed(2)}) blur(${F[3].toFixed(1)}px)`;
  const e = D.epoche.find((k) => k.id === epoca), s = t > 0.94 ? e.fine : t < 0.04 ? (epoca === 'lente' ? 'Senza cristallino: luce sì, nitidezza no.' : 'Così vede prima di cominciare.') : 'L’intervento è in corso.'; if (esito.textContent !== s) esito.textContent = s;
};
let prova: gsap.core.Tween | null = null; const dimostra = () => { prova?.kill(); const o = { t: 0 }; if (ridotto) { mano.value = '100'; opera(1); return; } prova = gsap.to(o, { t: 1, duration: 3.6, delay: 0.35, ease: 'power1.inOut', onUpdate: () => { mano.value = String(Math.round(o.t * 100)); opera(o.t); } }); };
mano.addEventListener('pointerdown', () => prova?.kill()); mano.addEventListener('keydown', () => prova?.kill()); mano.addEventListener('input', () => { prova?.kill(); opera(+mano.value / 100); });
tab(qa('[data-epoca]'), (b) => { epoca = b.dataset.epoca!; qa('[data-ep]').forEach((x) => (x.hidden = x.dataset.ep !== epoca)); q('#e-scheda').setAttribute('aria-labelledby', b.id); q('[data-gesto]').textContent = D.epoche.find((k) => k.id === epoca).gesto; mano.value = '0'; opera(0); dimostra(); });
opera(0); let fatto = false; vista(occhio, (v) => { if (v && !fatto) { fatto = true; dimostra(); } }, '-30% 0px');

// ================= STRUMENTI, QUADRERIA =================
const sb = qa('[data-str-b]'); const mostraS = (b: HTMLElement) => { const i = b.dataset.strB; premi(sb, b); qa('[data-str-f]').forEach((x) => x.classList.toggle('on', x.dataset.strF === i)); qa('[data-str-d]').forEach((x) => (x.hidden = x.dataset.strD !== i)); };
sb.forEach((b) => { b.addEventListener('click', () => mostraS(b)); if (mouse) b.addEventListener('mouseenter', () => mostraS(b)); });
const ft = qa('[data-tema]'); ft.forEach((b) => b.addEventListener('click', () => { premi(ft, b); const li = qa('[data-altri] li'); li.forEach((x) => (x.hidden = b.dataset.tema !== 'Tutti' && x.dataset.t !== b.dataset.tema)); if (!ridotto) gsap.fromTo(li.filter((x) => !x.hidden), { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, stagger: 0.03, clearProps: 'all' }); ScrollTrigger.refresh(); }));

if (!ridotto) {
  const mm = gsap.matchMedia(); mm.add('(min-width: 1024px)', () => { qa('.mu-app').forEach((a, i) => gsap.fromTo(a, { y: [70, 130, 40, 100][i] }, { y: [-30, -60, -20, -50][i], ease: 'none', scrollTrigger: { trigger: '.mu-quadreria', start: 'top bottom', end: 'bottom top', scrub: 0.6 } })); });
  gsap.from('.mu-app__q', { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'power3.inOut', stagger: 0.12, clearProps: 'clipPath', scrollTrigger: { trigger: '.mu-quadreria', start: 'top 80%', once: true } });
  qa('[data-conta]').forEach((el) => { const n = +el.dataset.conta!, o = { v: 0 }; gsap.to(o, { v: n, duration: 1.6, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true }, onStart: () => { el.style.minWidth = el.offsetWidth + 'px'; }, onUpdate: () => (el.textContent = Math.round(o.v).toString().replace(/\B(?=(\d{3})+$)/g, '.')) }); });
  gsap.fromTo('.mu-dove__b', { y: 60 }, { y: -40, ease: 'none', scrollTrigger: { trigger: '.mu-dove', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
}

// ================= PRENOTAZIONE =================
const sel = q<HTMLSelectElement>('[data-motivo-select]'), inv = q<HTMLAnchorElement>('[data-invia]'); const agg = () => (inv.href = `https://wa.me/${D.wa}?text=${encodeURIComponent(`Buongiorno Dottore, vorrei prenotare una visita per ${sel.value}.`)}`); sel.addEventListener('change', agg); agg();
qa('[data-motivo]').forEach((a) => a.addEventListener('click', () => { const s = q<HTMLSelectElement>('#prenota select[name=motivo]'), o = s && [...s.options].find((x) => x.textContent!.trim() === a.dataset.motivo || x.value === a.dataset.motivo); if (o) { s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); } }));
