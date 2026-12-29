// Interazioni del layout "fessura".
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { Lampada, type Caso, type Luce } from './lampada';
gsap.registerPlugin(ScrollTrigger);

const q = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const qa = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));
const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const largo = matchMedia('(min-width: 1024px) and (prefers-reduced-motion: no-preference)');
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const liscio = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const WA = 'https://wa.me/393920616000?text=';
const messaggio = (t: string) => WA + encodeURIComponent(t);
const premi = (g: HTMLElement[], b: HTMLElement) => g.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
const visibile = (el: Element, f: (v: boolean) => void, m = '80px') => new IntersectionObserver(([e]) => f(e.isIntersecting), { rootMargin: m }).observe(el);

if (!ridotto) {
  const lenis = new Lenis({ lerp: 0.12, anchors: { offset: -94 } });
  lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
}

// ================= LAMPADA =================
const scena = q('[data-scena]'); const palco = q('[data-palco]'); const tela = q('[data-tela]'); const hero = q('[data-hero]'); const fotoH = q('[data-foto]'); const testoH = q('[data-testo]');
const pan = qa('[data-pan]'); const casi = JSON.parse(q('script[data-casi]').textContent!) as { id: Caso; luce: Luce; s: number; vede: string; testo: string; fare: string; motivo: string }[];
const cur = Object.fromEntries(qa<HTMLInputElement>('[data-c]').map((c) => [c.dataset.c!, c])) as Record<'s' | 'w' | 't', HTMLInputElement>;
const but = q('[data-but]'); const butN = q('[data-but-n]'); const poster = q<HTMLImageElement>('[data-poster]');
let L: Lampada | null = null; let toccato = false; let progresso = 0; let caso = 'sano'; let luce: Luce = 'fessura';
try { L = new Lampada(q<HTMLCanvasElement>('[data-canvas]'), [0.0863, 0.0353, 0.0549]); scena.dataset.webgl = 'si'; } catch { scena.dataset.webgl = 'no'; }

const posa = () => {
  if (!L) return; const W = tela.clientWidth, H = tela.clientHeight;
  if (largo.matches) { const t = liscio(progresso); L.posa(mix(0.31, 0.3, t), mix(0.27, 0.42, t), mix(Math.min(H * 0.27, W * 0.16), Math.min(H * 0.325, W * 0.215), t)); L.v.uSfuma = mix(3.2, 2.75, t); }
  else { L.posa(0.5, 0.48, Math.min(H * 0.38, W * 0.3)); L.v.uSfuma = 2.6; }
};
const mostraCaso = (id: string) => {
  const c = casi.find((x) => x.id === id)!; caso = id; const s = q('[data-scheda]');
  premi(qa('[data-caso]'), q(`[data-caso="${id}"]`));
  const scrivi = () => { q('[data-s-vede]').textContent = c.vede; q('[data-s-testo]').textContent = c.testo; q('[data-s-fare]').textContent = c.fare; };
  if (ridotto) scrivi(); else gsap.to(s, { opacity: 0, y: 8, duration: 0.16, overwrite: true, onComplete: () => { scrivi(); gsap.to(s, { opacity: 1, y: 0, duration: 0.35 }); } });
  const frase = ({ visita: 'un controllo della vista', cataratta: 'la cataratta', urgenza: 'un’urgenza agli occhi', secco: 'l’occhio secco', altro: 'uno pterigio' } as Record<string, string>)[c.motivo];
  q<HTMLAnchorElement>('[data-s-wa]').href = messaggio(`Buongiorno Dottore, vorrei prenotare una visita per ${frase}.`);
  q('[data-s-wa]').textContent = c.motivo === 'urgenza' ? 'Mi scriva subito' : 'Prenoti la visita';
  poster.src = poster.src.replace(/occhio-\w+\.webp/, `occhio-${id}.webp`);
  L?.caso(id as Caso); cambiaLuce(c.luce); cur.s.value = String(c.s * 100); if (L) { L.m.uS = c.s; L.v.uTb = 0; if (id === 'secco') L.batti(); }
  but.hidden = id !== 'secco' || !L;
};
const cambiaLuce = (l: Luce) => { luce = l; premi(qa('[data-luce]'), q(`[data-luce="${l}"]`)); L?.luce(l); cur.s.disabled = cur.w.disabled = cur.t.disabled = l !== 'fessura'; if (L && l === 'fessura') { L.mgx = 0; L.mgy = 0; } };
qa('[data-caso]').forEach((b) => b.addEventListener('click', () => { toccato = true; mostraCaso(b.dataset.caso!); }));
qa('[data-luce]').forEach((b) => b.addEventListener('click', () => { toccato = true; cambiaLuce(b.dataset.luce as Luce); }));
qa('[data-colore]').forEach((b) => b.addEventListener('click', () => { premi(qa('[data-colore]'), b); L?.colore(b.dataset.colore!); }));
q('[data-batti]').addEventListener('click', () => L?.batti());
cur.s.addEventListener('input', () => { toccato = true; if (L) L.m.uS = +cur.s.value / 100; });
cur.w.addEventListener('input', () => { toccato = true; if (L) L.m.uW = +cur.w.value / 120; });
cur.t.addEventListener('input', () => { toccato = true; if (L) L.m.uT = +cur.t.value / 100; });

if (L) {
  const lam = L; lam.m.uS = 0.42; lam.m.uW = 0.05; lam.m.uT = 0.75; lam.luce('fessura');
  const muovi = (e: PointerEvent) => {
    const r = tela.getBoundingClientRect(); const [x, y] = lam.punto(e.clientX - r.left, e.clientY - r.top);
    if (luce === 'fessura') { lam.m.uS = clamp(x, -1.35, 1.35); cur.s.value = String(Math.round(lam.m.uS * 100)); } else { lam.mgx = clamp(x * 0.1, -0.16, 0.16); lam.mgy = clamp(y * 0.09, -0.1, 0.1); }
  };
  palco.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || !(e.target as Element).closest('[data-tela],[data-hero]')) return; if (largo.matches && e.clientX > innerWidth * 0.62) return; toccato = true; muovi(e); });
  let giu = false; tela.addEventListener('pointerdown', (e) => { giu = true; toccato = true; muovi(e); }); addEventListener('pointerup', () => (giu = false)); addEventListener('pointercancel', () => (giu = false));
  tela.addEventListener('pointermove', (e) => { if (giu && e.pointerType !== 'mouse') muovi(e); });
  let t = 0, prossimo = 5;
  const giro = (dt: number) => {
    t += dt; if (!toccato && luce === 'fessura') { lam.m.uS = 0.12 + Math.sin(t * 0.55) * 0.62; cur.s.value = String(Math.round(lam.m.uS * 100)); }
    if (caso !== 'secco' && t > prossimo) { lam.batti(); prossimo = t + 4.5 + Math.random() * 4; }
    if (!but.hidden) { const v = lam.v.uTb; butN.textContent = Math.min(v, 20).toFixed(1).replace('.', ','); but.dataset.rotto = v > 4.4 ? 'si' : 'no'; }
    posa();
  };
  const fermo = () => { lam.fermo = true; posa(); lam.passo(0.01); lam.v.uTb = caso === 'secco' ? 8 : 1; lam.disegna(); if (!but.hidden) butN.textContent = '8,0'; };
  if (ridotto) { fermo(); scena.addEventListener('click', () => requestAnimationFrame(fermo)); scena.addEventListener('input', fermo); tela.addEventListener('pointermove', fermo); addEventListener('resize', fermo); }
  else visibile(tela, (v) => (v ? lam.avvia(giro) : lam.ferma()), '0px');
}
const scorri = () => {
  if (!largo.matches) { gsap.set([fotoH, testoH, hero, ...pan], { clearProps: 'all' }); hero.inert = false; pan.forEach((p) => (p.inert = false)); return; }
  const corsa = scena.offsetHeight - palco.offsetHeight; const y = clamp((scrollY + 94 - scena.offsetTop) / (corsa * 0.62)); progresso = y;
  const e = liscio(y); gsap.set(fotoH, { xPercent: e * 104 }); gsap.set(testoH, { opacity: clamp(1 - y * 2.4), y: -y * 60 }); hero.style.pointerEvents = y > 0.4 ? 'none' : ''; hero.inert = y > 0.6;
  const p = liscio((y - 0.5) / 0.5); pan.forEach((k, i) => { gsap.set(k, { opacity: p, y: (1 - p) * (40 + i * 18) }); k.style.pointerEvents = p > 0.5 ? '' : 'none'; k.inert = p < 0.5; });
};
addEventListener('scroll', scorri, { passive: true }); addEventListener('resize', scorri); largo.addEventListener('change', scorri); scorri();
if (!ridotto) {
  gsap.from('[data-riga]', { yPercent: 110, duration: 1.1, ease: 'power4.out', stagger: 0.12, delay: 0.15 });
  gsap.from('[data-entra]', { opacity: 0, y: 20, duration: 0.9, ease: 'power3.out', stagger: 0.12, delay: 0.55 });
  gsap.from('[data-foto] img', { scale: 1.12, duration: 1.8, ease: 'power3.out' });
}

// ================= URGENZE =================
type Urg = { id: string; nome: string; livello: string; titolo: string; fare: string[]; no: string[]; frase: string; timer: number };
const urg = JSON.parse(q('script[data-urg]').textContent!) as Urg[]; const pronto = q('[data-pronto]'); const LIV: Record<string, string> = { '118': 'Pronto soccorso', oggi: 'In giornata', visita: 'Nei prossimi giorni' };
const timer = q('[data-timer]'); const tN = q('[data-t-n]'); const tVia = q('[data-t-via]'); const acqua = q('[data-acqua]'); let resta = 900, gira = 0;
const scriviTempo = () => { tN.textContent = `${Math.floor(resta / 60)}:${String(resta % 60).padStart(2, '0')}`; acqua.style.setProperty('--liv', String(1 - resta / 900)); };
const fermaTempo = () => { clearInterval(gira); gira = 0; pronto.dataset.lava = 'no'; };
tVia.addEventListener('click', () => {
  if (gira) { fermaTempo(); tVia.textContent = 'Riprenda'; return; }
  if (resta <= 0) resta = 900; pronto.dataset.lava = 'si'; tVia.textContent = 'Pausa'; const fine = Date.now() + resta * 1000;
  gira = window.setInterval(() => { resta = Math.max(0, Math.round((fine - Date.now()) / 1000)); scriviTempo(); if (!resta) { fermaTempo(); tVia.textContent = 'Ricominci'; q('[data-p-titolo]').textContent = 'Ora vada in pronto soccorso.'; } }, 250);
});
const mostraUrg = (i: number, anima = true) => {
  const u = urg[i]; premi(qa('[data-u]'), q(`[data-u="${i}"]`)); fermaTempo(); resta = 900; tVia.textContent = 'Parta con il lavaggio'; scriviTempo();
  pronto.dataset.liv = u.livello; q('[data-p-liv]').textContent = LIV[u.livello]; q('[data-p-titolo]').textContent = u.titolo;
  const lista = (s: string, v: string[]) => q(s).replaceChildren(...v.map((t) => Object.assign(document.createElement('li'), { textContent: t }))); lista('[data-p-fare]', u.fare); lista('[data-p-no]', u.no);
  timer.hidden = !u.timer; const tel = q<HTMLAnchorElement>('[data-p-tel]'); const w = q<HTMLAnchorElement>('[data-p-wa]'); const em = u.livello === '118';
  tel.href = em ? 'tel:118' : 'tel:+393920616000'; q('[data-p-tel-t]').textContent = em ? 'Chiami il 118' : 'Mi chiami: 392 061 6000'; w.hidden = em; if (!em) w.href = messaggio(`Buongiorno Dottore, Le scrivo per ${u.frase}. Quando può vedermi?`);
  if (anima && !ridotto) gsap.fromTo(qa('[data-p-titolo],[data-p-fare] li,[data-p-no] li', pronto), { opacity: 0, x: 18 }, { opacity: 1, x: 0, duration: 0.4, stagger: 0.04, ease: 'power2.out', overwrite: true });
};
qa('[data-u]').forEach((b) => b.addEventListener('click', () => { mostraUrg(+b.dataset.u!); if (innerWidth < 1024) scrollTo({ top: pronto.getBoundingClientRect().top + scrollY - 110, behavior: ridotto ? 'auto' : 'smooth' }); })); mostraUrg(0, false);
// Studio aperto adesso? (ora italiana)
const adesso = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()).map((x) => [x.type, x.value])); return { g: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), h: +p.hour + +p.minute / 60 }; };
{ const { g, h } = adesso(); const [a, b, f] = g === 0 ? [0, 0, ''] : g === 6 ? [15, 18.5, '18.30'] : [9, 20, '20'];
  q('[data-stato]').textContent = h >= +a && h < +b ? `In questo momento è orario di studio, fino alle ${f}.` : 'In questo momento lo studio è chiuso.'; q(`[data-orari] [data-g="${g}"]`).classList.add('oggi'); }

// ================= 1698 ORE =================
const ore = q('[data-ore]'); const oc = q<HTMLCanvasElement>('[data-ore-c]'); const oN = q('[data-ore-n]'); let oreP = ridotto ? 1 : 0;
const disegnaOre = () => {
  const d = Math.min(devicePixelRatio || 1, 2), W = oc.clientWidth, H = oc.clientHeight; if (!W) return; oc.width = W * d; oc.height = H * d; const c = oc.getContext('2d')!; c.scale(d, d);
  const N = 1698; const cw = Math.sqrt((W * H) / N / 1.9); const col = Math.ceil(W / cw), rig = Math.ceil(N / col); const w = W / col, h = H / rig; const n = Math.round(oreP * N);
  for (let i = 0; i < N; i++) { const on = i < n; c.fillStyle = on ? 'rgba(29,13,20,.36)' : 'rgba(29,13,20,.09)'; const x = (i % col) * w, y = Math.floor(i / col) * h; c.fillRect(x + w * 0.38, y + h * 0.18, Math.max(1.4, w * 0.2), h * 0.64); }
  oN.textContent = String(n);
};
disegnaOre(); addEventListener('resize', disegnaOre);
if (!ridotto) ScrollTrigger.create({ trigger: ore, start: 'top 85%', end: 'center 45%', onUpdate: (s) => { oreP = s.progress; disegnaOre(); } });

// ================= COSA CURO =================
const cime = qa<HTMLImageElement>('[data-cimg]');
qa<HTMLDetailsElement>('[data-cura]').forEach((d) => d.addEventListener('toggle', () => { if (!d.open) return; cime.forEach((i) => i.classList.toggle('on', i.dataset.cimg === d.dataset.cura)); qa<HTMLDetailsElement>('[data-cura]').forEach((o) => { if (o !== d) o.open = false; }); setTimeout(() => ScrollTrigger.refresh(), 400); }));

// ================= PRESSIONE =================
{
  const svg = q<SVGSVGElement>('[data-pr-svg]'); const c = q<HTMLInputElement>('[data-pr-c]'); const bott = q('[data-pr-curva]');
  const p = (h: number) => 16.2 + 8.6 * Math.exp(-Math.pow((h - 5.6) / 2.5, 2)) + 1.1 * Math.cos(((h - 22) / 24) * Math.PI * 2);
  const X = (h: number) => 44 + (h / 24) * 700, Y = (v: number) => 350 - ((v - 10) / 18) * 320; const ns = 'http://www.w3.org/2000/svg';
  const el = (n: string, a: Record<string, string | number>, t?: string) => { const e = document.createElementNS(ns, n); for (const k in a) e.setAttribute(k, String(a[k])); if (t) e.textContent = t; svg.append(e); return e; };
  el('rect', { x: X(8), y: 30, width: X(20) - X(8), height: 320, fill: '#fff' }); el('text', { x: X(14), y: 54, 'text-anchor': 'middle', class: 'fs-asse' }, 'orario delle visite');
  for (const v of [10, 15, 20, 25]) { el('line', { x1: 44, x2: 744, y1: Y(v), y2: Y(v), stroke: 'var(--c-line)' }); el('text', { x: 34, y: Y(v) + 5, 'text-anchor': 'end', class: 'fs-asse' }, String(v)); }
  el('line', { x1: 44, x2: 744, y1: Y(21), y2: Y(21), stroke: 'var(--c-urgenza)', 'stroke-width': 2, 'stroke-dasharray': '7 6' }); el('text', { x: 744, y: Y(21) - 9, 'text-anchor': 'end', class: 'fs-asse', style: 'fill:var(--c-urgenza)' }, 'soglia di attenzione');
  for (const h of [0, 4, 8, 12, 16, 20, 24]) el('text', { x: X(h), y: 378, 'text-anchor': 'middle', class: 'fs-asse' }, String(h));
  const pt = Array.from({ length: 145 }, (_, i) => `${X(i / 6).toFixed(1)} ${Y(p(i / 6)).toFixed(1)}`); const linea = el('path', { d: 'M' + pt.join('L'), fill: 'none', stroke: 'var(--c-brand)', 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) as SVGPathElement;
  const len = linea.getTotalLength(); linea.style.strokeDasharray = `${len}`; linea.style.strokeDashoffset = `${len}`;
  const picchi = el('g', { opacity: 0 }); const cer = document.createElementNS(ns, 'circle'); [['cx', X(5.6)], ['cy', Y(p(5.6))], ['r', 9], ['fill', 'var(--c-urgenza)']].forEach(([k, v]) => cer.setAttribute(String(k), String(v))); const tx = document.createElementNS(ns, 'text'); tx.setAttribute('x', String(X(5.6) + 16)); tx.setAttribute('y', String(Y(p(5.6)) + 2)); tx.setAttribute('class', 'fs-picco'); tx.textContent = `${Math.round(p(5.6))} alle 5.30`; picchi.append(cer, tx);
  const asta = el('line', { y1: 350, stroke: 'var(--c-ink)', 'stroke-width': 2 }); const punto = el('circle', { r: 13, fill: 'var(--c-brand2)', stroke: 'var(--c-ink)', 'stroke-width': 3 }); let curva = false;
  const agg = () => { const h = +c.value, v = p(h); punto.setAttribute('cx', String(X(h))); punto.setAttribute('cy', String(Y(v))); asta.setAttribute('x1', String(X(h))); asta.setAttribute('x2', String(X(h))); asta.setAttribute('y2', String(Y(v))); q('[data-pr-n]').textContent = String(Math.round(v)); const t = `${Math.floor(h)}${h % 1 ? '.30' : ''}`; q('[data-pr-h]').textContent = t; c.setAttribute('aria-valuetext', `ore ${t}, ${Math.round(v)} millimetri di mercurio`);
    q('[data-pr-e]').textContent = curva ? 'Ma alle 5.30 era a ' + Math.round(p(5.6)) + '.' : 'Sembra tutto a posto.'; };
  c.addEventListener('input', agg); agg();
  bott.addEventListener('click', () => { curva = !curva; bott.setAttribute('aria-pressed', String(curva)); bott.textContent = curva ? 'Torni alla misura singola' : 'Faccia la curva'; gsap.to(linea, { strokeDashoffset: curva ? 0 : len, duration: ridotto ? 0 : 1.6, ease: 'power2.inOut' }); gsap.to(picchi, { opacity: curva ? 1 : 0, duration: ridotto ? 0 : 0.4, delay: curva && !ridotto ? 0.8 : 0 }); agg(); });
}

// ================= STRUMENTI =================
{
  const r = q('[data-rotaia]'); const passo = () => (r.firstElementChild as HTMLElement).offsetWidth + 20;
  qa('[data-st]').forEach((b) => b.addEventListener('click', () => r.scrollBy({ left: +b.dataset.st! * passo(), behavior: ridotto ? 'auto' : 'smooth' })));
  let x0 = 0, s0 = 0, giu = false; r.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; giu = true; x0 = e.clientX; s0 = r.scrollLeft; r.classList.add('trascina'); }); addEventListener('pointermove', (e) => { if (giu) r.scrollLeft = s0 - (e.clientX - x0); }); addEventListener('pointerup', () => { giu = false; r.classList.remove('trascina'); });
  if (!ridotto) gsap.from(r.children, { x: 90, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.07, scrollTrigger: { trigger: r, start: 'top 85%', once: true } });
}

// ================= GLOBO =================
{
  const v = q('[data-viaggio]'); const k = q<HTMLCanvasElement>('[data-globo]'); const c = k.getContext('2d')!; const li = qa('[data-tappa]'); const R = Math.PI / 180;
  const T = li.map((l) => ({ la: +l.dataset.lat! * R, lo: +l.dataset.lon! * R, n: q('.fs-tappe__l', l).textContent! })); let terra: Float32Array | null = null; let attiva = 0, la = 0.72, lo = 0.2, mla = T[0].la, mlo = T[0].lo, avanza = 1, zoom = 1, mzoom = 1, vis = false, raf = 0, prima = 0, trasc = 0, trY = 0;
  const vett = (a: number, o: number): [number, number, number] => [Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)];
  const disegna = () => {
    const d = Math.min(devicePixelRatio || 1, 1.75), W = k.clientWidth, H = k.clientHeight; if (k.width !== Math.round(W * d) || k.height !== Math.round(H * d)) { k.width = Math.round(W * d); k.height = Math.round(H * d); } c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H);
    const r = Math.min(W, H) * 0.46 * zoom, cx = W / 2, cy = H / 2, A = la + trY, O = lo + trasc, ca = Math.cos(A), sa = Math.sin(A), co = Math.cos(O), so = Math.sin(O);
    const pr = (x: number, y: number, z: number): [number, number, number] => { const x1 = x * co - z * so, z1 = x * so + z * co; return [cx + x1 * r, cy - (y * ca - z1 * sa) * r, y * sa + z1 * ca]; };
    c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fillStyle = '#23101A'; c.fill();
    if (terra) for (let i = 0; i < terra.length; i += 3) { const [px, py, pz] = pr(terra[i], terra[i + 1], terra[i + 2]); if (pz < 0.02 || px < -5 || px > W + 5 || py < -5 || py > H + 5) continue; c.fillStyle = `rgba(224,138,46,${0.22 + pz * 0.62})`; const g = (0.9 + pz * 1.15) * (r / 260); c.fillRect(px - g, py - g, g * 2, g * 2); }
    c.lineCap = 'round';
    for (let i = 0; i < attiva; i++) { const a = vett(T[i].la, T[i].lo), b = vett(T[i + 1].la, T[i + 1].lo); const w = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1)); if (w < 0.001) continue; const fine = i === attiva - 1 ? avanza : 1; c.beginPath(); let su = false;
      for (let s = 0; s <= 48 * fine; s++) { const t = s / 48, f = Math.sin((1 - t) * w) / Math.sin(w), g = Math.sin(t * w) / Math.sin(w), al = 1 + Math.sin(t * Math.PI) * Math.min(0.28, w * 0.35); const [px, py, pz] = pr((a[0] * f + b[0] * g) * al, (a[1] * f + b[1] * g) * al, (a[2] * f + b[2] * g) * al); if (pz < -0.05) { su = false; continue; } if (su) c.lineTo(px, py); else c.moveTo(px, py); su = true; }
      c.strokeStyle = i === attiva - 1 ? '#fff' : 'rgba(255,255,255,.34)'; c.lineWidth = i === attiva - 1 ? 3 : 1.6; c.stroke(); }
    T.forEach((t, i) => { if (i > attiva) return; const [px, py, pz] = pr(...vett(t.la, t.lo)); if (pz < 0) return; const q0 = i === attiva; c.beginPath(); c.arc(px, py, q0 ? 9 : 4, 0, 7); c.fillStyle = q0 ? '#fff' : 'rgba(255,255,255,.75)'; c.fill(); if (q0) { c.font = '700 30px "Sofia Sans Extra Condensed"'; const w = c.measureText(t.n).width; const sx = px + 20 + w + 18 > W ? px - 34 - w : px + 18; c.fillStyle = '#fff'; c.fillRect(sx, py - 20, w + 18, 40); c.fillStyle = '#16090E'; c.textBaseline = 'middle'; c.fillText(t.n, sx + 9, py + 2); } });
  };
  const passo = (t: number) => { if (!vis) return; const dt = Math.min(0.05, (t - prima) / 1000); prima = t; const f = 1 - Math.exp(-dt * 3.2); la += (mla - la) * f; let dl = mlo - lo; dl = Math.atan2(Math.sin(dl), Math.cos(dl)); lo += dl * f; zoom += (mzoom - zoom) * f; avanza = Math.min(1, avanza + dt * 0.9); if (!giuG) { trasc *= 1 - f; trY *= 1 - f; } disegna(); raf = requestAnimationFrame(passo); };
  const vai = (i: number) => { if (i === attiva && li[i].classList.contains('on')) return; attiva = i; avanza = ridotto ? 1 : 0; mla = clamp(T[i].la * 0.9, -0.5, 0.95); mlo = T[i].lo; mzoom = [1.06, 1.06, 1, 0.92, 0.92, 1.06, 1, 1, 1.06][i] ?? 1; v.dataset.ora = String(i); li.forEach((l, j) => { l.classList.toggle('on', i === j); q('button', l).setAttribute('aria-current', i === j ? 'step' : 'false'); }); if (ridotto) { la = mla; lo = mlo; zoom = mzoom; disegna(); } };
  let giuG = false, gx = 0, gy = 0; k.addEventListener('pointerdown', (e) => { giuG = true; gx = e.clientX; gy = e.clientY; k.setPointerCapture(e.pointerId); }); k.addEventListener('pointermove', (e) => { if (!giuG) return; trasc -= (e.clientX - gx) * 0.006; trY = clamp(trY + (e.clientY - gy) * 0.004, -0.8, 0.8); gx = e.clientX; gy = e.clientY; if (ridotto) disegna(); }); const su = () => (giuG = false); k.addEventListener('pointerup', su); k.addEventListener('pointercancel', su);
  li.forEach((l, i) => q('button', l).addEventListener('click', () => { if (innerWidth >= 1024 && !ridotto) scrollTo({ top: l.getBoundingClientRect().top + scrollY - innerHeight * 0.45, behavior: 'smooth' }); vai(i); }));
  if (!ridotto) li.forEach((l, i) => ScrollTrigger.create({ trigger: l, start: innerWidth < 1024 ? 'top 82%' : 'top 58%', end: innerWidth < 1024 ? 'bottom 82%' : 'bottom 58%', onToggle: (s) => s.isActive && vai(i) }));
  vai(0); visibile(k, (x) => { vis = x; if (x) { if (!terra) fetch(v.dataset.terra!).then((r) => r.json()).then((a: number[]) => { terra = new Float32Array((a.length / 2) * 3); for (let i = 0; i < a.length / 2; i++) terra.set(vett((a[i * 2] / 10) * R, (a[i * 2 + 1] / 10) * R), i * 3); v.dataset.pronto = 'si'; if (ridotto) disegna(); }); prima = performance.now(); if (ridotto) disegna(); else raf = requestAnimationFrame(passo); } else cancelAnimationFrame(raf); });
}

// ================= VARIE =================
if (!ridotto) {
  gsap.fromTo('[data-scriv] img', { yPercent: -9 }, { yPercent: 9, ease: 'none', scrollTrigger: { trigger: '[data-scriv]', start: 'top bottom', end: 'bottom top', scrub: true } });
}
qa('[data-vai-sede]').forEach((a) => a.addEventListener('click', () => { const s = q<HTMLSelectElement>('#prenota select[name=sede]'); const o = [...s.options].find((x) => x.value === a.dataset.vaiSede || x.textContent!.includes(a.dataset.vaiSede!.includes('Ugento') ? 'Ugento' : 'Lecce')); if (o) { s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); } }));
