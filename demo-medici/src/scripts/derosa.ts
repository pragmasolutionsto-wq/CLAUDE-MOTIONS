// Pagina "binocolo" (Dott.ssa De Rosa): dalla foto doppia ai due occhi 3D, segua il dito con muscoli fermi, cover test, retina con la lente, punto cieco, palpebre e cataratta.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { carica, Occhi, BASE, type Stato, type Vista } from './occhi3d';
import { retina, lente, PUNTI } from './fondo';
gsap.registerPlugin(ScrollTrigger);
const q = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!; const qa = <T extends Element = HTMLElement>(s: string) => Array.from(document.querySelectorAll<T>(s));
const D = JSON.parse(q('#bi-dati').textContent!); const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches, largo = matchMedia('(min-width: 1024px)');
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)); const lerp = (a: number, b: number, t: number) => a + (b - a) * t; const sm = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const scrivi = (t: string) => `mailto:${D.mail}?subject=${encodeURIComponent(D.ogg)}&body=${encodeURIComponent(t)}`; const premi = (l: HTMLElement[], a: HTMLElement | null) => l.forEach((b) => b.setAttribute('aria-pressed', String(b === a)));
let lenis: Lenis | null = null; if (!ridotto) { lenis = new Lenis({ duration: 1.05 }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis!.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
document.addEventListener('click', (e) => { const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]'); if (!a) return; const d = document.querySelector<HTMLElement>(a.getAttribute('href')!); if (!d) return;
  if (a.dataset.motivo) { const s = q<HTMLSelectElement>('#prenota select[name=motivo]'), i = Array.from(s.options).findIndex((o) => o.textContent === a.dataset.motivo); if (i >= 0) { s.selectedIndex = i; s.dispatchEvent(new Event('change', { bubbles: true })); } }
  if (lenis) { e.preventDefault(); lenis.scrollTo(d, { offset: -90 }); } });
const GHIACCIO = '#e8eff1', VERDE = '#0a7c80', INDACO = '#3d4b8e', CX = 3.0546;

// ---------- viste 3D: si ridisegnano solo quando servono
type Quadro = { v: Vista; sporco: boolean; on: boolean; vivo?: (ms: number, t: number) => boolean };
let S: Occhi | null = null; const quadri: Quadro[] = [];
const vai = (k: Quadro | null, a: Partial<Stato>, durata = 0.9, ease = 'power2.inOut') => { if (!k) return; gsap.to(k.v.s, { ...a, duration: ridotto ? 0 : durata, ease, overwrite: 'auto', onUpdate: () => { k.sporco = true; }, onComplete: () => { k.sporco = true; } }); k.sporco = true; };
const quadro = (sel: string, s: Partial<Stato>, fondo: string): Quadro | null => { if (!S) return null; const c = q<HTMLCanvasElement>(sel); const k: Quadro = { v: S.vista(c, s, fondo), sporco: true, on: false }; new ResizeObserver(() => { S!.misura(k.v); k.sporco = true; }).observe(c); new IntersectionObserver(([e]) => { k.on = e.isIntersecting; if (k.on) k.sporco = true; }, { rootMargin: '80px' }).observe(c); quadri.push(k); return k; };
let media = 16, prima = 0, conta = 0, lavoro = false; const alleggerisci = () => { if (!S || S.q <= 0.7) return; S.q = S.q > 1 ? 1 : 0.7; quadri.forEach((k) => { S!.misura(k.v); k.sporco = true; }); media = 30; conta = 0; };
let ultimaV = 0; const giro = (t = 0) => { requestAnimationFrame(giro); const ms = Math.min(100, t - prima); if (lavoro && prima) { media = lerp(media, Math.min(400, t - prima), 0.15); if (++conta > 12 && media > 48) alleggerisci(); } prima = t; lavoro = false; const pronto = media < 40 || t - ultimaV > media * 2.5;
  for (const k of quadri) if (k.on) { if (k.vivo && pronto && k.vivo(ms, t)) { k.sporco = true; ultimaV = t; } if (k.sporco) { k.sporco = false; S!.disegna(k.v); lavoro = true; } } };

// ---------- hero
{
  const inv = q<HTMLAnchorElement>('[data-invia]'), a = q<HTMLSelectElement>('[data-motivo-h]'), b = q<HTMLSelectElement>('[data-eta-h]'); let chi = 'me';
  const agg = () => { q('[data-lab-me]').hidden = chi !== 'me'; q('[data-lab-bimbo]').hidden = chi === 'me'; inv.href = scrivi(chi === 'me' ? `Buongiorno Dottoressa, vorrei prenotare una visita per ${a.value}.` : `Buongiorno Dottoressa, vorrei prenotare una visita per mio figlio. Ha ${b.value}.`); };
  [a, b].forEach((s) => s.addEventListener('change', agg)); qa('[data-chi]').forEach((k) => k.addEventListener('click', () => { chi = k.dataset.chi!; premi(qa('[data-chi]'), k); agg(); })); agg();
  if (!ridotto) { gsap.from('[data-riga]', { yPercent: 110, duration: 1, ease: 'power4.out', stagger: 0.12, delay: 0.15 }); gsap.from('[data-entra]', { y: 22, opacity: 0, duration: 0.8, stagger: 0.1, delay: 0.5, clearProps: 'all' }); gsap.fromTo('[data-scorre]', { yPercent: -14 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.bi-es__f', scrub: true } }); }
  const T: Record<string, string> = { via: 'I due occhi non sono allineati. Se è comparso all’improvviso, vada oggi al pronto soccorso e non guidi. Se c’è da tempo, prenoti un esame ortottico.', resta: 'Il problema è dentro quell’occhio: un difetto di vista, un occhio secco, una cataratta. Di solito non è urgente. La visito e lo cerchiamo.' };
  qa('[data-doppio]').forEach((k) => k.addEventListener('click', () => { premi(qa('[data-doppio]'), k); q('[data-doppio-t]').textContent = T[k.dataset.doppio!]; }));
}

// ---------- scena: due cerchi, due occhi. Prima del modello si vedono solo i cerchi della foto.
const cerchi = qa('[data-cerchio]'); const fusione = { d: ridotto ? 0 : 0.3 }; let vistaScena: Quadro | null = null;
function scena() {
  const sez = q('[data-scena]'), palco = q('[data-palco]'), hero = q('.bi-hero'), pan = q('[data-pannello]'), c3 = q<HTMLCanvasElement>('[data-c-scena]'), tappe = qa('[data-tappa]'); document.documentElement.dataset.vivo = 'si'; gsap.to(fusione, { d: 0, duration: 2.1, delay: 0.35, ease: 'power3.inOut' });
  let sc = 0, primo = true, mostra = -9, ultimo = ''; const ang = (z: number) => (Math.atan(CX / z) * 180) / Math.PI;
  const A: Partial<Stato> = { dist: 26, bs: 0, osso: 0.42 };
  const K: [number, Partial<Stato>][] = [[0, { ...A, osso: 0, muscoli: 0, nervi: 0 }], [0.05, A], [0.14, A], [0.24, { az: 0.72, el: 0.34, dist: 19, tx: 1.9, ty: 0.1, tz: -0.8, lx: 24, rx: 24, osso: 0.22 }], [0.35, { az: 1.02, el: 0.3, dist: 17, tx: 2.4, ty: 0.1, tz: -0.9, lx: -20, rx: -20, osso: 0.22 }], [0.45, { el: 1.18, dist: 31, tz: 3.2, bs: 0.42, bz: 15, by: 0, lx: -ang(15), rx: ang(15), assi: 1, asse: 13.8, osso: 0.3 }], [0.57, { el: 1.18, dist: 31, tz: 3.2, bs: 0.42, bz: 6, by: 0, lx: -ang(6), rx: ang(6), assi: 1, asse: 5.1, osso: 0.3 }], [0.66, { el: 1.5, dist: 27, tz: -3.2, muscoli: 0, segnale: 1, osso: 0.42 }], [0.78, { el: 1.5, dist: 25, tz: -3.4, muscoli: 0, segnale: 1, osso: 0.42 }], [0.87, { ...A, dist: 24, rx: 20 }], [0.94, { ...A, dist: 24, rx: 0, lx: -18, copL: 1 }], [1, { ...A, dist: 24, rx: 0, lx: -18, copL: 1 }]];
  let u = performance.now(); const passo = (t: number) => {
    requestAnimationFrame(passo); const ms = Math.min(100, t - u); u = t; const r = sez.getBoundingClientRect(); if (r.bottom < -50 || r.top > innerHeight) return;
    const g = largo.matches, top = parseFloat(getComputedStyle(palco).top) || 0, w = palco.clientWidth, h = palco.clientHeight, ho = hero.offsetHeight, y = Math.max(0, top - r.top); sc = primo || Math.abs(sc - y) > h * 1.5 ? y : lerp(sc, y, 1 - Math.pow(0.0004, ms / 1000)); primo = false;
    const ini = g ? h * 0.06 : ho - h * 0.42, lun = h * (g ? 1.1 : 0.9), kk = clamp((sc - ini) / lun), fine = ini + lun, p = clamp((sc - fine) / Math.max(1, sez.offsetHeight - h - fine));
    if (g) { const e = sm(0.02, 0.45, kk); pan.style.transform = `translate(${-e * 112}%,${Math.min(y, ho)}px)`; pan.style.visibility = e > 0.99 ? 'hidden' : 'visible'; } else { pan.style.transform = ''; pan.style.visibility = ''; }
    // stato 3D
    let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], f = sm(a[0], b[0], p), stato = {} as any; for (const n of Object.keys(BASE)) stato[n] = lerp((a[1] as any)[n] ?? (BASE as any)[n], (b[1] as any)[n] ?? (BASE as any)[n], f);
    const vert = clamp((stato.el - 0.6) / 0.6); if (g) { stato.ox = 0.2; if (w / h < 1.5) stato.dist *= 1.15; } else { stato.oy = 0.14; stato.dist *= lerp(1.66, 1.3 + 0.42 * clamp((stato.el - 1.2) / 0.3), Math.max(vert, sm(0.16, 0.24, p) * (1 - sm(0.36, 0.45, p)))); }
    if (p < 0.16) { const o = sm(0, 0.03, p) * (1 - sm(0.12, 0.16, p)), z = t / 1000; stato.lx = stato.rx = Math.sin(z * 0.8) * 15 * o + stato.lx * (1 - o); stato.ly = stato.ry = Math.sin(z * 0.53 + 1) * 8 * o; }
    // cerchi della foto: dalla posizione di partenza ai due bulbi
    const Hx = g ? w * 0.735 : w * 0.5, Hy = g ? h * 0.5 : h * 0.29, Rh = g ? Math.min(h * 0.445, w * 0.235) : Math.min(w * 0.43, h * 0.27); const vis = 2 * stato.dist * Math.tan((12 * Math.PI) / 180), px = h / vis, Rf = 1.314 * px, ex = w * (0.5 + (stato.ox || 0)), ey = h * (0.5 - (stato.oy || 0)); const e = sm(0.08, 0.86, kk), R = Math.exp(lerp(Math.log(Rh), Math.log(Rf), e)), op = 1 - sm(0.84, 0.97, kk), im = String(1 - sm(0.62, 0.8, kk));
    cerchi.forEach((c, j) => { const s = j ? 1 : -1, X = lerp(Hx, ex + s * CX * px, e) + s * fusione.d * Rh * 0.5, Y = lerp(Hy, ey, e); c.style.transform = `translate(${X - R}px,${Y - R}px) scale(${R / 200})`; c.style.opacity = String(op * (j ? lerp(0.5, 1, sm(0.1, 0.4, kk)) : 1)); c.style.visibility = op < 0.01 ? 'hidden' : 'visible'; (c.firstElementChild as HTMLElement).style.opacity = im; });
    c3.style.opacity = String(sm(0.76, 0.88, kk)); if (vistaScena && kk > 0.6) { Object.assign(vistaScena.v.s, stato); const anima = p < 0.16 || stato.segnale > 0.01, fi = anima ? String(Math.floor(t / (media > 40 ? 90 : 16))) : `${p.toFixed(5)}|${kk.toFixed(3)}|${w}|${h}`; if (fi !== ultimo || vistaScena.sporco) { ultimo = fi; vistaScena.sporco = false; S!.disegna(vistaScena.v); lavoro = true; } }
    const n = kk < 0.96 ? -1 : p < 0.17 ? 0 : p < 0.39 ? 1 : p < 0.61 ? 2 : p < 0.82 ? 3 : 4; if (n !== mostra) { mostra = n; tappe.forEach((el, j) => { el.dataset.on = j === n ? 'si' : 'no'; }); } document.body.classList.toggle('bi-dentro', kk > 0.5 && r.bottom > h * 0.8);
  }; requestAnimationFrame(passo);
}

// ---------- segua il dito
function dito() {
  const k = quadro('[data-c-dito]', { dist: largo.matches ? 22.5 : 29, osso: 0.2, nervi: 1, bs: 0.34, bz: 9 }, '#ffffff'); let caso = 'sano', tx = 0, ty = 0, ax = 0, ay = 0, bx = 0, by = 0, tocco = false; const FERMI: Record<string, string[]> = { sano: [], laterale: ['r_rl'], obliquo: ['r_os'], terzo: ['r_rm', 'r_rs', 'r_ri', 'r_oi'] };
  const malato = (x: number, y: number): [number, number] => caso === 'laterale' ? [x < 0 ? 5 + x * 0.1 : 5 + x * 0.85, y] : caso === 'obliquo' ? [x, y + 4 + clamp(-y / 20) * (6 + 6 * clamp(0.5 + x / 50))] : caso === 'terzo' ? [clamp(-19 + x * 0.12, -24, -16), -6 + clamp(y / 20, -1, 0) * 4] : [x, y];
  const NOMI = (): string => { const l: string[] = []; if (ax < -6) l.push('a destra lavorano il retto laterale dell’occhio destro e il mediale del sinistro'); if (ax > 6) l.push('a sinistra lavorano il retto laterale dell’occhio sinistro e il mediale del destro'); if (ay > 6) l.push('in alto lavorano i retti superiori e gli obliqui inferiori'); if (ay < -6) l.push('in basso lavorano i retti inferiori e gli obliqui superiori'); return l.length ? 'Guardando ' + l.join('; ') + '.' : 'Guardando dritto, i muscoli si tengono in equilibrio.'; };
  const pa = q('[data-palla-a]'), pb = q('[data-palla-b]'); let testo = '';
  const metti = () => { const [mx, my] = malato(ax, ay); if (k) { const s = k.v.s; s.lx = ax; s.ly = ay; s.rx = mx; s.ry = my; s.rt = caso === 'obliquo' ? 7 : 0; s.bx = Math.tan((ax * Math.PI) / 180) * 9; s.by = Math.tan((ay * Math.PI) / 180) * 9; k.sporco = true; } const z = 1.75, dx = mx - ax, dy = ay - my; pa.style.transform = `translate(${-ax * z - dx * z * 0.5}px,${-ay * z}px)`; pb.style.transform = `translate(${-ax * z + dx * z * 0.5}px,${-ay * z - dy * z}px)`; pb.style.opacity = Math.abs(dx) + Math.abs(dy) < 0.6 ? '0' : '.62'; const n = NOMI(); if (n !== testo) { testo = n; q('[data-lavora]').textContent = n; } };
  const mira = (x: number, y: number) => { tx = clamp(x, -27, 27); ty = clamp(y, -20, 20); if (ridotto || !k) { ax = tx; ay = ty; metti(); } const v = [tx < -9 ? -1 : tx > 9 ? 1 : 0, ty < -7 ? -1 : ty > 7 ? 1 : 0].join(); premi(qa('[data-dir]'), q(`[data-dir="${v}"]`)); };
  if (k) k.vivo = (ms, t) => { if (!tocco && !ridotto) { const z = t / 1000; tx = Math.sin(z * 0.75) * 22; ty = Math.sin(z * 0.41) * 9; } if (Math.abs(tx - ax) + Math.abs(ty - ay) < 0.02) return false; const e = 1 - Math.pow(0.002, ms / 1000); ax = lerp(ax, tx, e); ay = lerp(ay, ty, e); metti(); return true; };
  const c = q<HTMLCanvasElement>('[data-c-dito]'); const da = (e: PointerEvent) => { const r = c.getBoundingClientRect(); tocco = true; mira(((e.clientX - r.left) / r.width - 0.5) * 62, (0.5 - (e.clientY - r.top) / r.height) * 50); }; c.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) da(e); }); c.addEventListener('pointerdown', da);
  qa('[data-dir]').forEach((b) => b.addEventListener('click', () => { tocco = true; const [x, y] = b.dataset.dir!.split(',').map(Number); mira(x * 24, y * 17); }));
  const mostra = (id: string) => { caso = id; const m = D.muscoli.find((z: any) => z.id === id); premi(qa('[data-musc]'), q(`[data-musc="${id}"]`)); q('[data-musc-t]').textContent = m.titolo; q('[data-musc-d]').textContent = m.testo; q<HTMLAnchorElement>('[data-dito-m]').href = scrivi(`Buongiorno Dottoressa, vorrei prenotare una visita per ${m.frase}.`); if (k) k.v.fermi = new Set(FERMI[id]); metti(); };
  qa('[data-musc]').forEach((b) => b.addEventListener('click', () => { const id = b.dataset.musc!; mostra(id); if (tocco || ridotto) { tocco = true; if (id === 'laterale') mira(-24, 0); if (id === 'obliquo') mira(14, -17); if (id === 'terzo') mira(0, 0); } })); mostra('sano');
}

// ---------- cover test
function cover() {
  const k = quadro('[data-c-cover]', { dist: largo.matches ? 16 : 25, osso: 0, nervi: 0, muscoli: 1 }, VERDE); let caso = 'dentro', cop = 'n'; const DEV: Record<string, number> = { dritti: 0, dentro: 20, fuori: -20, nascosto: 0 };
  const agg = (subito = false) => { const c = D.cover.find((z: any) => z.id === caso), d = DEV[caso]; premi(qa('[data-caso-c]'), q(`[data-caso-c="${caso}"]`)); qa('[data-copri]').forEach((b) => { const s = b.dataset.copri === cop; b.setAttribute('aria-pressed', String(s)); b.textContent = `${s ? 'Scopra' : 'Copra'} il ${b.dataset.copri === 'd' ? 'destro' : 'sinistro'}`; }); q('[data-cover-t]').textContent = c.t[cop];
    const f = caso === 'nascosto' ? 13 : 0; const st: Partial<Stato> = { copL: cop === 's' ? 1 : 0, copR: cop === 'd' ? 1 : 0 }; const occ: Partial<Stato> = cop === 's' ? { rx: 0, lx: d ? -d : f } : cop === 'd' ? { lx: 0, rx: d ? d : -f } : { lx: 0, rx: d }; if (!k) return; vai(k, st, 0.5); if (subito) vai(k, occ, 0.3); else gsap.delayedCall(ridotto ? 0 : 0.38, () => vai(k, occ, 0.42, 'power3.out')); };
  qa('[data-caso-c]').forEach((b) => b.addEventListener('click', () => { caso = b.dataset.casoC!; cop = 'n'; agg(true); })); const copri = (o: string) => { cop = cop === o ? 'n' : o; agg(); }; qa('[data-copri]').forEach((b) => b.addEventListener('click', () => copri(b.dataset.copri!)));
  const c = q<HTMLCanvasElement>('[data-c-cover]'); c.addEventListener('click', (e) => { const r = c.getBoundingClientRect(); copri(e.clientX - r.left < r.width / 2 ? 'd' : 's'); }); agg(true);
}

// ---------- retina
{
  const c = q<HTMLCanvasElement>('[data-c-ret]'); let tex: HTMLCanvasElement | null = null, on = false, sporco = true, px = 800, py = 700, tx = 820, ty = 730, acc = ridotto ? 1 : 0, trovato = '', mano = false; const mostra = (id: string) => { trovato = id; premi(qa('[data-ret]'), q(`[data-ret="${id}"]`)); q('[data-ret-t]').textContent = D.retina.find((z: any) => z.id === id).testo; sporco = true; };
  const mis = () => { const w = c.clientWidth, h = c.clientHeight, d = Math.min(1.75, devicePixelRatio); if (!w) return; c.width = Math.round(w * d); c.height = Math.round(h * d); sporco = true; }; new ResizeObserver(mis).observe(c); mis();
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !tex) tex = retina(); if (on && !mano && !ridotto) gsap.to({ v: acc }, { v: 1, duration: 1.4, onUpdate() { acc = (this.targets()[0] as any).v; sporco = true; } }); }, { rootMargin: '-10% 0px' }).observe(c);
  c.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' && !e.buttons) return; mano = true; const r = c.getBoundingClientRect(); tx = 750 - ((e.clientX - r.left) / r.width - 0.5) * 1500; ty = 750 - ((e.clientY - r.top) / r.height - 0.5) * 1300; tx = clamp(tx, 200, 1300); ty = clamp(ty, 220, 1280); });
  qa('[data-ret]').forEach((b) => b.addEventListener('click', () => { mano = true; const p = PUNTI[b.dataset.ret!]; tx = p[0]; ty = p[1]; mostra(b.dataset.ret!); }));
  let u = 0; const g = (t: number) => { requestAnimationFrame(g); const ms = Math.min(100, t - u); u = t; if (!on || !tex) return; const z = t / 1000; if (!mano && !ridotto) { tx = 820 + Math.sin(z * 0.45) * 190; ty = 720 + Math.sin(z * 0.62) * 120; } const e = ridotto ? 1 : 1 - Math.pow(0.004, ms / 1000); if (!sporco && Math.abs(tx - px) + Math.abs(ty - py) < 0.3) return; px = lerp(px, tx, e); py = lerp(py, ty, e); sporco = false; if (mano) for (const [id, p] of Object.entries(PUNTI)) if (id !== trovato && Math.hypot(p[0] - px, p[1] - py) < 90) { mostra(id); break; } lente(c, tex, px, py, acc, trovato && Math.hypot(PUNTI[trovato][0] - px, PUNTI[trovato][1] - py) < 330 ? PUNTI[trovato] : null); }; requestAnimationFrame(g);
}

// ---------- punto cieco
{
  const campo = q('[data-campo]'), pt = q('[data-punto]'), r = q<HTMLInputElement>('[data-pos]'), parti = q('[data-parti]'), es = q('[data-cieca-e]'); let occ = 'd', va = false, pos = 100, verso = -1;
  const metti = () => { campo.style.setProperty('--p', String(pos / 100)); r.value = String(Math.round(pos)); }; const testo = () => { const [ch, fx] = occ === 'd' ? ['sinistro', 'destro'] : ['destro', 'sinistro']; campo.dataset.lato = occ; q('[data-cieca-i]').textContent = `Chiuda l’occhio ${ch}. Con il ${fx} fissi la croce, senza seguire il punto. ${largo.matches ? 'Stia a circa mezzo metro dallo schermo.' : 'Tenga il telefono a circa 20 centimetri dal viso.'} Quando il punto sparisce, lo fermi.`; };
  const ferma = (s: boolean) => { va = !s; parti.textContent = va ? 'Fermi il punto' : 'Muova il punto'; }; parti.addEventListener('click', () => { es.hidden = true; delete campo.dataset.trovato; ferma(va); }); q('[data-sparito]').addEventListener('click', () => { ferma(true); es.hidden = false; campo.dataset.trovato = 'si'; }); r.addEventListener('input', () => { ferma(true); pos = Number(r.value); metti(); });
  qa('[data-aperto]').forEach((b) => b.addEventListener('click', () => { occ = b.dataset.aperto!; premi(qa('[data-aperto]'), b); pos = 100; ferma(true); es.hidden = true; delete campo.dataset.trovato; testo(); metti(); })); let u = 0; const g = (t: number) => { requestAnimationFrame(g); const ms = Math.min(100, t - u); u = t; if (!va) return; pos += verso * ms * 0.011; if (pos < 8) { pos = 8; verso = 1; } if (pos > 100) { pos = 100; verso = -1; } metti(); }; requestAnimationFrame(g); testo(); metti();
}

// ---------- interventi
function interventi() {
  const k = quadro('[data-c-caso]', { primo: 1, dist: 12, iride: 1, cataratta: 0.7 }, '#ffffff'); let caso = 'cataratta', gx = 0, gy = 0, sbatti = 2500; const r = q<HTMLInputElement>('[data-grado]'); const VISTA: Record<string, Partial<Stato>> = { cataratta: { az: 0, el: 0, dist: 9.6 }, calazio: { az: 0.22, el: 0.04, dist: 11.2, ty: 0.15 }, pterigio: { az: 0.12, el: 0, dist: 9.8, tx: -0.2 }, ectropion: { az: -0.35, el: -0.06, dist: 11.4, ty: -0.15 }, entropion: { az: -0.42, el: -0.02, dist: 10, ty: -0.15 } };
  const stato = (): Partial<Stato> => { const g = Number(r.value) / 100; return { cataratta: 0, calazio: 0, pterigio: 0, ectropion: 0, entropion: 0, [caso]: g, rosso: caso === 'entropion' || caso === 'ectropion' ? g * 0.55 : caso === 'pterigio' ? g * 0.3 : 0 }; };
  const agg = (durata = 0.25) => { const c = D.casi.find((z: any) => z.id === caso), g = Number(r.value); q('[data-caso-t]').textContent = c.liv[g < 12 ? 0 : g < 62 ? 1 : 2]; vai(k, { ...stato(), ...(durata > 0.5 ? { tx: 0, ty: 0, ...VISTA[caso] } : {}) }, durata); };
  qa('[data-caso]').forEach((b) => b.addEventListener('click', () => { caso = b.dataset.caso!; premi(qa('[data-caso]'), b); const c = D.casi.find((z: any) => z.id === caso); r.value = '75'; q('[data-caso-i]').textContent = c.cosa; q('[data-caso-m]').dataset.motivo = c.mot; q<HTMLAnchorElement>('[data-caso-a]').href = `/${D.slug}/${c.art}`; q<HTMLImageElement>('[data-ris-caso]').src = `${D.I}c-${caso}.webp`; agg(0.9); })); r.addEventListener('input', () => agg());
  q('[data-caso-i]').textContent = D.casi[0].cosa; if (k) Object.assign(k.v.s, VISTA.cataratta); agg();
  const c = q<HTMLCanvasElement>('[data-c-caso]'); addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || !k?.on) return; const b = c.getBoundingClientRect(); gx = clamp((e.clientX - b.left - b.width / 2) / b.width, -1, 1) * 15; gy = clamp((b.top + b.height / 2 - e.clientY) / b.height, -1, 1) * 10; }, { passive: true });
  if (k && !ridotto) k.vivo = (ms, t) => { const s = k.v.s, e = 1 - Math.pow(0.01, ms / 1000); let m = false; if (Math.abs(gx - s.lx) + Math.abs(gy - s.ly) > 0.05) { s.lx = lerp(s.lx, gx, e); s.ly = lerp(s.ly, gy, e); m = true; } if (t > sbatti) { sbatti = t + 3400 + Math.random() * 2600; gsap.timeline().to(s, { chiudi: 1, duration: 0.09, ease: 'power2.in' }).to(s, { chiudi: 0, duration: 0.17, ease: 'power2.out' }); } if (s.chiudi > 0.001) m = true; return m; };
}

// ---------- avvio
if (!ridotto) scena(); const pezzi = () => { dito(); cover(); interventi(); };
const riserve = () => { qa<HTMLImageElement>('[data-ris],[data-ris-caso]').forEach((i) => { (i.parentElement!.querySelector('canvas') as HTMLElement).hidden = true; i.hidden = false; }); };
const niente = () => { riserve(); pezzi(); document.documentElement.removeAttribute('data-vivo'); };
const prova = document.createElement('canvas').getContext('webgl2');
if (prova) { prova.getExtension('WEBGL_lose_context')?.loseContext(); carica(D.I + 'occhi.bin').then((d) => { S = new Occhi(d); (window as any).__bi = S; if (!ridotto) { vistaScena = quadro('[data-c-scena]', {}, GHIACCIO); if (vistaScena) quadri.splice(quadri.indexOf(vistaScena), 1); } pezzi(); const f = quadro('[data-c-fine]', { dist: 17, az: -0.5, el: 0.12, tx: 1, tz: -1, osso: 0, ox: 0 }, INDACO); if (f && !ridotto) f.vivo = (_ms, t) => { const s = f.v.s; s.lx = s.rx = Math.sin(t / 1700) * 20 - 8; s.ly = s.ry = Math.sin(t / 2600) * 7; return true; }; requestAnimationFrame(giro); ScrollTrigger.refresh(); }).catch((e) => { console.warn(e); niente(); }); } else niente();
