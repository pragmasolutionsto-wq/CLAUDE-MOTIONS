// Pagina "ottica" (Dott.ssa Lo Presti): scena nell'oculare, ottica da guidare, giorni degli esami, colposcopia da pennellare, follicolo, laser, menopausa.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { Ottica, ISTERO, COLPO, FOLLI } from './ottica';
gsap.registerPlugin(ScrollTrigger);
const q = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!; const qa = <T extends Element = HTMLElement>(s: string) => Array.from(document.querySelectorAll<T>(s));
const D = JSON.parse(q('#ot-dati').textContent!); const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches, largo = matchMedia('(min-width: 1024px)');
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)); const lerp = (a: number, b: number, t: number) => a + (b - a) * t; const sm = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const posta = (t: string) => `mailto:${D.mail}?subject=${encodeURIComponent(D.ogg)}&body=${encodeURIComponent(t)}`; const premi = (l: HTMLElement[], a: HTMLElement) => l.forEach((b) => b.setAttribute('aria-pressed', String(b === a)));
let lenis: Lenis | null = null; if (!ridotto) { lenis = new Lenis({ duration: 1.05 }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis!.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
document.addEventListener('click', (e) => { const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]'); if (!a) return; const d = document.querySelector<HTMLElement>(a.getAttribute('href')!); if (!d) return;
  if (a.dataset.motivo) { const s = q<HTMLSelectElement>('#prenota select[name=motivo]'), o = Array.from(s.options).find((k) => k.textContent === a.dataset.motivo); if (o) { s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); } }
  if (lenis) { e.preventDefault(); lenis.scrollTo(d, { offset: -90 }); } });
/** Esegue f a ogni fotogramma solo quando l'elemento è vicino allo schermo. */
const vivo = (el: Element, f: (ms: number) => void) => { let on = false, u = 0; const g = (t: number) => { if (!on) return; f(Math.min(100, t - u || 16)); u = t; requestAnimationFrame(g); }; new IntersectionObserver(([e]) => { if (e.isIntersecting && !on) { on = true; u = 0; requestAnimationFrame(g); } else if (!e.isIntersecting) on = false; }, { rootMargin: '60px' }).observe(el); };
const viste: Ottica[] = []; addEventListener('resize', () => viste.forEach((v) => v.misura()));
const riserva = (c: HTMLCanvasElement, i: HTMLImageElement) => { c.hidden = true; i.hidden = false; };

// ---------- hero
const sel = q<HTMLSelectElement>('[data-motivo-h]'), invia = q<HTMLAnchorElement>('[data-invia]'); sel.addEventListener('change', () => { invia.href = posta(`Buongiorno Dottoressa, vorrei prenotare una visita per ${sel.value}.`); });
if (!ridotto) {
  gsap.fromTo('[data-hero-f]', { clipPath: 'circle(9% at 53% 32%)' }, { clipPath: 'circle(120% at 53% 32%)', duration: 1.7, ease: 'power3.inOut', clearProps: 'clipPath' });
  gsap.from('[data-riga]', { yPercent: 110, duration: 1, ease: 'power4.out', stagger: 0.12, delay: 0.45 }); gsap.from('[data-entra]', { y: 22, opacity: 0, duration: 0.8, stagger: 0.1, delay: 0.95, clearProps: 'all' });
}

// ---------- scena: s2 -> oculare -> utero
type K = [number, number, number, number, number, number, number]; // avanzamento, x, y, z, rotazione, inclinazione, polipo
const via: K[] = [[0.17, 0, 0, -0.25, 0, 0, 0], [0.4, 0, 0, 1.12, 0, 0, 0], [0.55, 0, 0, 1.9, 0, 0, 0], [0.63, -0.18, 0, 2.55, -0.62, 0, 0], [0.74, -0.34, 0, 2.95, -0.76, 0, 1], [0.86, 0.02, -0.03, 2.08, 0.2, 0.05, 1], [1, 0.1, 0, 2.25, 0.2, 0.06, 1]];
const scena = q('[data-scena]'), palco = q('[data-palco]'), s2 = q<HTMLImageElement>('[data-s2]');
if (!ridotto) {
  const c = q<HTMLCanvasElement>('[data-ist]'), V = new Ottica(c, ISTERO, 640);
  if (V.ok) {
    document.documentElement.dataset.vivo = 'si'; viste.push(V); V.misura(); V.set('Z', 0.95); const tappe = qa('[data-tappa]'), invito = q('[data-invito]'); let mostra = -1, p = 0;
    const OC = { x: 0.496, y: 0.284 }; // l'oculare nella foto (frazioni)
    vivo(scena, (ms) => {
      const r = scena.getBoundingClientRect(), top = parseFloat(getComputedStyle(palco).top) || 0, w = palco.clientWidth, h = palco.clientHeight; const g = clamp((top - r.top) / Math.max(1, scena.offsetHeight - h)); p = lerp(p, g, 1 - Math.pow(0.0006, ms / 1000)); if (Math.abs(p - g) > 0.3) p = g;
      const ap = sm(0.03, 0.17, p), z = Math.pow(11, sm(0, 0.16, p)); const sc = Math.max(w / 1600, h / 1200), fx = largo.matches ? 0.5 : 0.36, iw = 1600 * sc, ih = 1200 * sc, ox = (w - iw) * fx + iw * OC.x, oy = (h - ih) * 0.35 + ih * OC.y;
      const D1 = c.clientWidth, cx = c.offsetLeft + D1 / 2, cy = c.offsetTop + D1 / 2, k = sm(0.06, 0.17, p), px = lerp(ox, cx, k), py = lerp(oy, cy, k);
      s2.style.transformOrigin = '0 0'; s2.style.transform = `translate(${px - ox * z}px,${py - oy * z}px) scale(${z})`; s2.style.opacity = String(1 - sm(0.11, 0.165, p));
      const r0 = (ih * 0.026 * z) / (D1 / 2); const sc2 = ap <= 0 ? 0 : clamp(lerp(r0, 1, sm(0.1, 0.17, p)) * sm(0.02, 0.07, p), 0, 1.04); c.style.transform = `translate(${px - cx}px,${py - cy}px) scale(${sc2})`; invito.style.opacity = String(1 - sm(0.01, 0.05, p));
      let i = 0; while (i < via.length - 2 && p > via[i + 1][0]) i++; const a = via[i], b = via[i + 1], t = sm(a[0], b[0], p), v = a.map((n, j) => lerp(n, b[j], t)); const s = performance.now() / 1000, m = 0.012;
      V.set('P', v[1] + Math.sin(s * 0.9) * m, v[2] + Math.cos(s * 0.7) * m, v[3]); V.set('A', v[4] + Math.sin(s * 0.5) * 0.02, v[5] + Math.cos(s * 0.6) * 0.02, Math.sin(s * 0.3) * 0.03 + (1 - sm(0.17, 0.5, p)) * 0.5); V.set('C', v[6], 0, 0); if (sc2 > 0) V.disegna(ms);
      const n = p < 0.2 ? -1 : p < 0.42 ? 0 : p < 0.58 ? 1 : p < 0.79 ? 2 : 3; if (n !== mostra) { mostra = n; tappe.forEach((e, j) => { e.dataset.on = j === n ? 'si' : 'no'; }); }
      document.body.classList.toggle('ot-dentro', r.top <= top + 40 && r.bottom > h * 0.6);
    });
  }
}

// ---------- guidi Lei
{
  const c = q<HTMLCanvasElement>('[data-gui]'), im = q<HTMLImageElement>('[data-gui-r]'), V = new Ottica(c, ISTERO, 640), S = { y: 0, i: 0, z: 0.58, a: 0, b: 0, c: 0 }, M = { y: 0, i: 0, z: 0.58 }, prof = q<HTMLInputElement>('[data-prof]'), aiuto = q('[data-gui-a]'); const osti = { dx: false, sx: false }; let sporco = true, tocco = 0;
  const quadri: Record<string, number[]> = { normale: [0, 0, 0.58, 0, 0, 0], polipo: [0.14, 0.04, 0.61, 1, 0, 0], mioma: [-0.2, -0.1, 0.63, 0, 1, 0], setto: [0, 0, 0.56, 0, 0, 1] };
  const bott = qa('[data-caso]'); bott.forEach((b) => b.addEventListener('click', () => { premi(bott, b); const k = D.casi.find((e: any) => e.id === b.dataset.caso); q('[data-caso-t]').textContent = k.testo; q('[data-caso-c]').textContent = k.come; im.src = `${D.I}ist-${k.id}.webp`; const [y, i, z, a, e, s] = quadri[k.id]; const d = ridotto ? 0 : 1.2; gsap.to(M, { y, i, z, duration: d * 0.8, ease: 'power2.inOut', overwrite: true }); gsap.to(S, { a, b: e, c: s, duration: d, ease: 'power2.inOut', overwrite: true, onUpdate: () => { sporco = true; } }); prof.value = String(Math.round(z * 100)); sporco = true; }));
  const muovi = () => { sporco = true; aiuto.dataset.on = 'no'; gsap.killTweensOf(M); }; prof.addEventListener('input', () => { muovi(); M.z = Number(prof.value) / 100; });
  if (!V.ok) { riserva(c, im); prof.closest('label')!.hidden = true; q('.ot-osti').hidden = true; aiuto.hidden = true; } else {
    viste.push(V); V.set('Z', 0.95); let gx = 0, gy = 0, giu = false;
    c.addEventListener('pointerdown', (e) => { giu = true; gx = e.clientX; gy = e.clientY; c.setPointerCapture(e.pointerId); muovi(); }); c.addEventListener('pointermove', (e) => { if (!giu) return; const f = 2.6 / c.clientWidth; M.y = clamp(M.y - (e.clientX - gx) * f, -1.15, 1.15); M.i = clamp(M.i + (e.clientY - gy) * f, -0.6, 0.6); gx = e.clientX; gy = e.clientY; sporco = true; }); const su = () => { giu = false; }; c.addEventListener('pointerup', su); c.addEventListener('pointercancel', su);
    c.addEventListener('keydown', (e) => { const k: Record<string, () => void> = { ArrowLeft: () => { M.y = clamp(M.y - 0.1, -1.15, 1.15); }, ArrowRight: () => { M.y = clamp(M.y + 0.1, -1.15, 1.15); }, ArrowUp: () => { M.i = clamp(M.i + 0.08, -0.6, 0.6); }, ArrowDown: () => { M.i = clamp(M.i - 0.08, -0.6, 0.6); }, '+': () => { M.z = clamp(M.z + 0.05); }, '-': () => { M.z = clamp(M.z - 0.05); } }; if (!k[e.key]) return; e.preventDefault(); muovi(); k[e.key](); prof.value = String(Math.round(M.z * 100)); });
    vivo(c, (ms) => { const e = 1 - Math.pow(0.002, ms / 1000); S.y = lerp(S.y, M.y, e); S.i = lerp(S.i, M.i, e); S.z = lerp(S.z, M.z, e); const fermo = Math.abs(S.y - M.y) + Math.abs(S.i - M.i) + Math.abs(S.z - M.z) < 0.001; if (ridotto && fermo && !sporco) return; sporco = false; tocco += ms / 1000;
      const z = lerp(0.1, 3.15, S.z), amp = sm(1.5, 3, z), x = S.y * 0.34 * amp * (1 - 0.8 * S.c), s = ridotto ? 0 : tocco, ry = S.y * lerp(0.35, 1, sm(1.2, 2.1, z)), ri = S.i * lerp(0.4, 1, sm(1.2, 2.1, z)); V.set('P', x + Math.sin(s * 0.8) * 0.01, S.i * 0.08 * amp + Math.cos(s * 0.7) * 0.01, z); V.set('A', ry, ri, Math.sin(s * 0.3) * 0.025); V.set('C', S.a, S.b, S.c); V.disegna(ms);
      if (z > 2.1) (['dx', 'sx'] as const).forEach((l) => { const g = l === 'dx' ? -1 : 1, a = Math.atan2(g * 0.98 - x, 3.62 - z); if (!osti[l] && aiuto.dataset.on === 'no' && Math.abs(a - ry) < 0.2 && Math.abs(ri) < 0.22) { osti[l] = true; const o = q(`[data-osto=${l}]`); o.dataset.on = 'si'; o.textContent = l === 'dx' ? 'Destro trovato' : 'Sinistro trovato'; } }); });
  }
}

// ---------- il giorno giusto
{
  const um = q<HTMLInputElement>('[data-um]'), cy = q<HTMLInputElement>('[data-ciclo]'), righe = qa('[data-esame]'), num = q('[data-numeri]'), gr = q('[data-ciclo-g]'), segno = q('[data-oggi]'); const og = new URLSearchParams(location.search).get('oggi'), oggi = og ? new Date(og + 'T12:00:00') : new Date(); oggi.setHours(12, 0, 0, 0);
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; um.max = iso(oggi); const piu = (d: Date, n: number) => { const e = new Date(d); e.setDate(e.getDate() + n); return e; }; const gg = new Intl.DateTimeFormat('it-IT', { day: 'numeric' }), gm = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long' });
  const fin = (id: string, n: number): [number, number] => { const o = n - 14; return ({ isteroscopia: [7, Math.max(9, Math.min(13, o - 1))], pap: [7, n], eco: [5, Math.max(8, Math.min(10, o - 2))], monitoraggio: [Math.max(6, o - 4), o + 2], isg: [6, Math.max(8, o - 2)] } as Record<string, [number, number]>)[id]; }; let att = 'isteroscopia';
  const agg = () => {
    const n = Number(cy.value), v = um.value ? new Date(um.value + 'T12:00:00') : null; q('[data-ciclo-n]').textContent = String(n); gr.style.setProperty('--n', String(n)); num.innerHTML = Array.from({ length: n }, (_, i) => `<span${i < 5 ? ' class="m"' : ''}${(i + 1) % 7 && i ? ' data-p' : ''}>${i + 1}</span>`).join('');
    righe.forEach((r) => { const [a, b] = fin(r.dataset.esame!, n), e = r.querySelector<HTMLElement>('em')!; e.style.left = `${((a - 1) / n) * 100}%`; e.style.width = `${((b - a + 1) / n) * 100}%`; e.textContent = `${a}-${b}`; });
    const e = D.esami.find((k: any) => k.id === att), [a, b] = fin(att, n), d = q('[data-esito-d]'), nt = q('[data-esito-n]'); q('[data-esito-t]').textContent = e.testo; q('[data-esito-m]').dataset.motivo = e.mot; segno.hidden = true;
    const passati = v ? Math.round((oggi.getTime() - v.getTime()) / 864e5) : -1; if (!v || passati < 0 || passati > 60) { d.textContent = `Dal giorno ${a} al giorno ${b}`; nt.textContent = v && passati < 0 ? 'La data è nel futuro: controlli.' : v ? 'Sono passati più di due mesi: meglio parlarne al telefono.' : 'Metta la data dell’ultimo ciclo e Le dico i giorni sul calendario.'; return; }
    const giro = Math.floor(passati / n), oggiG = passati - giro * n; segno.hidden = false; segno.style.setProperty('--g', String(oggiG)); const base = piu(v, giro * n), dopo = oggiG + 1 > b, da = piu(base, a - 1 + (dopo ? n : 0)), al = piu(base, b - 1 + (dopo ? n : 0));
    d.textContent = da.getMonth() === al.getMonth() ? `${gg.format(da)}-${gm.format(al)}` : `${gm.format(da)} - ${gm.format(al)}`; nt.textContent = dopo ? 'Per questo mese i giorni sono passati: sono le date del prossimo ciclo, calcolate sulla media.' : oggiG + 1 >= a ? 'Ci siamo adesso: telefoni.' : 'Date calcolate sulla durata media del Suo ciclo.';
  };
  righe.forEach((r) => r.addEventListener('click', () => { att = r.dataset.esame!; premi(righe, r); agg(); })); um.addEventListener('input', agg); cy.addEventListener('input', agg); agg();
  if (!ridotto) gsap.from(righe.map((r) => r.querySelector('em')!), { scaleX: 0, transformOrigin: '0 50%', duration: 0.9, ease: 'power3.out', stagger: 0.09, scrollTrigger: { trigger: gr, start: 'top 78%' }, clearProps: 'transform' });
}

// ---------- colposcopia
{
  const c = q<HTMLCanvasElement>('[data-colpo]'), im = q<HTMLImageElement>('[data-colpo-r]'), pen = q('[data-pennello]'), V = new Ottica(c, COLPO, 620), testo = q('[data-colpo-d]'), liq = qa('[data-liq]'), aree = qa('[data-area]'); const m = document.createElement('canvas'); m.width = m.height = 192; const g = m.getContext('2d', { willReadFrequently: true })!; g.fillStyle = '#000'; g.fillRect(0, 0, 192, 192); const S = { l: 0, k: 1, kk: 1 }; let cambia = true, a = 0, b = 0, giu = false, sporco = true;
  const dillo = () => { const t = !a && !b ? 'Così, senza niente, la mucosa è rosa ovunque e le differenze si vedono poco.' : b ? (S.k ? 'Dove la mucosa è sana lo iodio la colora di marrone. L’area da studiare resta gialla: lì faccio una piccola biopsia.' : 'Tutto marrone in modo uniforme: la mucosa è sana. Il centro resta rosa ed è normale.') : S.k ? 'Ecco una zona bianca. Lì le cellule si moltiplicano più in fretta: non è una diagnosi, è un punto da guardare meglio.' : 'Nessuna zona bianca: l’aceto non ha trovato niente da studiare.'; if (testo.textContent !== t) testo.textContent = t; im.src = `${D.I}colpo-${b ? 'lugol' : a ? 'aceto' : 'base'}${S.k || (!a && !b) ? '' : '-reg'}.webp`; };
  const leggi = () => { const d = g.getImageData(0, 0, 192, 192).data; let r = 0, v = 0, n = 0; for (let y = 24; y < 168; y += 6) for (let x = 24; x < 168; x += 6) { const i = (y * 192 + x) * 4; r += d[i]; v += d[i + 1]; n += 255; } a = r / n > 0.13 ? 1 : 0; b = v / n > 0.13 ? 1 : 0; dillo(); };
  const passa = (x: number, y: number, r = 27, f = 0.55) => { g.globalCompositeOperation = 'lighter'; const k = g.createRadialGradient(x, y, 0, x, y, r); const col = S.l ? '0,255,0' : '255,0,0'; k.addColorStop(0, `rgba(${col},${f})`); k.addColorStop(0.55, `rgba(${col},${f * 0.7})`); k.addColorStop(1, `rgba(${col},0)`); g.fillStyle = k; g.fillRect(x - r, y - r, r * 2, r * 2); cambia = true; };
  liq.forEach((k) => k.addEventListener('click', () => { S.l = Number(k.dataset.liq); premi(liq, k); pen.dataset.liq = String(S.l); })); aree.forEach((k) => k.addEventListener('click', () => { S.k = Number(k.dataset.area); premi(aree, k); if (ridotto) S.kk = S.k; else gsap.to(S, { kk: S.k, duration: 0.5, onUpdate: () => { sporco = true; } }); sporco = true; dillo(); }));
  q('[data-pulisci]').addEventListener('click', () => { g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, 192, 192); cambia = true; leggi(); });
  q('[data-tutto]').addEventListener('click', () => { if (ridotto || !V.ok) { g.globalCompositeOperation = 'lighter'; g.fillStyle = S.l ? '#0f0' : '#f00'; g.fillRect(0, 0, 192, 192); cambia = true; leggi(); return; } const t = { v: 0 }; gsap.to(t, { v: 1, duration: 1.7, ease: 'none', onUpdate: () => { for (let i = 0; i < 3; i++) { const v = clamp(t.v - i * 0.008), y = 12 + v * 168, x = 96 + Math.sin(v * 34) * 84; passa(x, y, 36, 0.5); } }, onComplete: () => { g.globalCompositeOperation = 'lighter'; g.fillStyle = S.l ? 'rgba(0,255,0,.6)' : 'rgba(255,0,0,.6)'; g.fillRect(0, 0, 192, 192); cambia = true; leggi(); } }); });
  if (!V.ok) { riserva(c, im); pen.hidden = true; } else {
    viste.push(V); let ux = -1, uy = 0; const pos = (e: PointerEvent) => { const r = c.getBoundingClientRect(); pen.style.transform = `translate(${e.clientX - r.left}px,${e.clientY - r.top}px)`; return [((e.clientX - r.left) / r.width) * 192, ((e.clientY - r.top) / r.height) * 192]; };
    c.addEventListener('pointerdown', (e) => { giu = true; c.setPointerCapture(e.pointerId); [ux, uy] = pos(e); passa(ux, uy); }); c.addEventListener('pointermove', (e) => { const [x, y] = pos(e); pen.dataset.on = 'si'; if (!giu) return; const n = Math.ceil(Math.hypot(x - ux, y - uy) / 9); for (let i = 1; i <= n; i++) passa(lerp(ux, x, i / n), lerp(uy, y, i / n), 27, 0.3); ux = x; uy = y; }); const su = () => { if (giu) leggi(); giu = false; }; c.addEventListener('pointerup', su); c.addEventListener('pointercancel', su); c.addEventListener('pointerleave', () => { pen.dataset.on = 'no'; });
    V.maschera(m); vivo(c, (ms) => { if (cambia) { V.maschera(m); cambia = false; sporco = true; } if (ridotto && !sporco) return; sporco = false; V.set('K', S.kk); V.disegna(ms); });
  }
  dillo();
}

// ---------- follicolo
{
  const c = q<HTMLCanvasElement>('[data-folli]'), im = q<HTMLImageElement>('[data-folli-r]'), V = new Ottica(c, FOLLI, 620), r = q<HTMLInputElement>('[data-fgi]'), S = { d: 12 }; let sporco = true, toccato = false; const punti: [number, number, number][] = [[3, 5, 3.5], [7, 10, 5.5], [10, 14.5, 7.5], [12, 18, 9], [14, 21.5, 10.5], [14.6, 15, 10.8], [17, 16, 12], [21, 15, 12.5]];
  const val = (d: number) => { let i = 0; while (i < punti.length - 2 && d > punti[i + 1][0]) i++; const a = punti[i], b = punti[i + 1], t = clamp((d - a[0]) / (b[0] - a[0])); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };
  const agg = () => { const [f, e] = val(S.d), rotto = S.d > 14.15; q('[data-fg]').textContent = `Giorno ${Math.round(S.d)}`; q('[data-fm]').textContent = String(Math.round(rotto ? e : f)); q('[data-fm]').parentElement!.dataset.r = rotto ? 'endometrio' : 'follicolo'; const t = S.d < 8 ? 'Tanti follicoli piccoli, tutti simili. Uno comincia a staccarsi dal gruppo.' : S.d < 12.5 ? 'Ha preso il largo: cresce di circa due millimetri al giorno. Anche l’endometrio si ispessisce.' : !rotto ? 'È pronto. Sono i giorni più fertili del mese.' : 'Si è rotto e ha liberato l’ovocita. Al suo posto c’è il corpo luteo, e l’endometrio è chiaro e spesso.'; if (q('[data-fd]').textContent !== t) q('[data-fd]').textContent = t; im.src = `${D.I}folli-${S.d < 8 ? 5 : rotto ? 17 : 12}.webp`; sporco = true; };
  r.addEventListener('input', () => { toccato = true; gsap.killTweensOf(S); S.d = Number(r.value); agg(); }); agg();
  if (!V.ok) riserva(c, im); else { viste.push(V); vivo(c, (ms) => { if (ridotto && !sporco) return; sporco = false; const [f, e] = val(S.d); V.set('G', f); V.set('E', e); V.set('F', sm(14.1, 14.7, S.d)); V.disegna(ms); }); }
  if (!ridotto) { S.d = 3; r.value = '3'; agg(); ScrollTrigger.create({ trigger: c, start: 'top 62%', once: true, onEnter: () => { if (!toccato) gsap.to(S, { d: 13.8, duration: 5.5, ease: 'power1.inOut', onUpdate: () => { r.value = String(S.d); agg(); } }); } }); }
}

// ---------- laser
{
  const T: Record<string, string> = { co2: 'Il CO₂ si ferma in superficie. Asporta con precisione: lo uso per i condilomi e, guidata dal colposcopio, sul collo dell’utero.', er: 'La luce a 1540 nm lascia intatta la superficie e scalda il tessuto più in basso, dove ci sono le fibre.', due: 'Usate insieme lavorano su due livelli nella stessa seduta. È il trattamento che valuto per secchezza e atrofia vaginale.' }; let luce = 'due'; const b = qa('[data-luce]'), g = qa('[data-fascio]');
  const spara = () => { q('[data-luce-t]').textContent = T[luce]; const co = luce !== 'er', er = luce !== 'co2', po = qa('[data-pozzo]'), cn = qa('[data-cono]'), ra = qa('[data-raggio]'); if (ridotto) { gsap.set(po, { opacity: co ? 1 : 0 }); gsap.set(cn, { opacity: er ? 0.55 : 0 }); return; } const tt = [...po, ...cn, ...ra]; gsap.killTweensOf(tt); gsap.set(tt, { opacity: 0 });
    g.forEach((_, i) => { const t = 0.15 + i * 0.11; gsap.set(ra[i], { stroke: co ? '#18B7BA' : '#F0623F' }); gsap.fromTo(ra[i], { opacity: 0 }, { opacity: 1, duration: 0.06, delay: t, yoyo: true, repeat: 1, repeatDelay: 0.1 }); if (co) gsap.fromTo(po[i], { opacity: 0, scaleY: 0.1, transformOrigin: '50% 0%' }, { opacity: 1, scaleY: 1, duration: 0.25, delay: t + 0.05, ease: 'power3.out' }); if (er) gsap.fromTo(cn[i], { opacity: 0, scaleY: 0.2, transformOrigin: '50% 0%' }, { opacity: 0.6, scaleY: 1, duration: 0.9, delay: t + 0.1, ease: 'power2.out' }); }); };
  b.forEach((k) => k.addEventListener('click', () => { luce = k.dataset.luce!; premi(b, k); spara(); })); q('[data-impulso]').addEventListener('click', spara); q('[data-luce-t]').textContent = T.due; if (ridotto) spara(); else ScrollTrigger.create({ trigger: '[data-tess]', start: 'top 75%', once: true, onEnter: spara });
}

// ---------- menopausa
{
  const est = (e: number) => { const base = 1 - 0.86 * sm(45, 54, e), on = sm(41, 47, e) * (1 - sm(50.5, 54, e)); return base + on * (0.2 * Math.sin(e * 5.1) + 0.13 * Math.sin(e * 9.7 + 1) + 0.06 * Math.sin(e * 15)); }; const X = (e: number) => ((e - 38) / 26) * 1200, Y = (v: number) => 300 - v * 220; const tr = (a: number, b: number) => 'M' + Array.from({ length: Math.max(2, Math.round((b - a) * 12)) }, (_, i) => { const e = a + ((b - a) * i) / (Math.max(2, Math.round((b - a) * 12)) - 1); return `${X(e).toFixed(1)} ${Y(est(e)).toFixed(1)}`; }).join('L');
  const r = q<HTMLInputElement>('[data-eta]'), o = q('[data-curva-o]'), n = q('[data-eta-n]'); q('[data-curva-f]').setAttribute('d', tr(38, 64)); const S = { e: 49 };
  const agg = () => { const e = S.e, x = (X(e) / 1200) * 100, y = (Y(est(e)) / 330) * 100; q('[data-curva-p]').setAttribute('d', tr(38, Math.max(38.2, e))); o.style.left = `${x}%`; o.style.top = `${y}%`; n.style.left = `${clamp(x, 0, 100)}%`; n.style.translate = `${-x}% 0`; const i = Math.round(e); n.textContent = `${i} anni`; const t = i < 40 ? 'Se il ciclo sparisce prima dei 40 anni non è «normale»: va studiato.' : i < 45 ? 'Di solito i cicli sono ancora regolari. Se cambiano, vale la pena capire perché.' : i < 50 ? 'Perimenopausa: cicli che si accorciano, saltano, diventano abbondanti. Le vampate possono cominciare prima che il ciclo finisca.' : i < 54 ? 'L’età in cui la menopausa arriva più spesso. È confermata dopo dodici mesi senza ciclo.' : i < 60 ? 'Le vampate spesso si calmano, la secchezza no: senza cure tende ad aumentare.' : 'Contano ossa, cuore e pavimento pelvico. I controlli dal ginecologo non finiscono con il ciclo.'; if (q('[data-eta-t]').textContent !== t) q('[data-eta-t]').textContent = t; };
  r.addEventListener('input', () => { gsap.to(S, { e: Number(r.value), duration: ridotto ? 0 : 0.35, overwrite: true, onUpdate: agg, onComplete: agg }); }); agg(); if (!ridotto) { S.e = 38; agg(); ScrollTrigger.create({ trigger: '.ot-curva', start: 'top 70%', once: true, onEnter: () => gsap.to(S, { e: Number(r.value), duration: 2.4, ease: 'power2.inOut', onUpdate: agg }) }); }
  const b = qa('[data-sint]'); const lista = () => { const l = b.filter((k) => k.getAttribute('aria-pressed') === 'true').map((k) => D.sintomi.find((s: any) => s.id === k.dataset.sint)); q('[data-sint-l]').innerHTML = l.length ? l.map((s: any) => `<li>${s.voce}</li>`).join('') : '<li>Tocchi uno o più disturbi, anche piccoli.</li>'; q<HTMLAnchorElement>('[data-sint-m]').href = posta(`Buongiorno Dottoressa, vorrei prenotare una visita per la menopausa.${l.length ? ` I miei disturbi: ${l.map((s: any) => s.nome.toLowerCase()).join(', ')}.` : ''}`); };
  b.forEach((k) => k.addEventListener('click', () => { k.setAttribute('aria-pressed', String(k.getAttribute('aria-pressed') !== 'true')); lista(); })); lista();
}

// ---------- resto
q('[data-video]').addEventListener('click', (e) => { const b = e.currentTarget as HTMLElement; q('[data-video-q]').innerHTML = `<iframe class="ot-video" src="https://www.youtube-nocookie.com/embed/${b.dataset.video}?autoplay=1" title="Video di presentazione della Dott.ssa Lo Presti" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`; b.hidden = true; });
{ const d = new Date().getDay(); q(`[data-orari-s] [data-g="${d}"]`).dataset.oggi = 'si'; }
if (!ridotto) {
  const st = q('[data-studio]'); gsap.to(st, { x: () => -(st.scrollWidth - innerWidth + 32), ease: 'none', scrollTrigger: { trigger: st, start: 'top 92%', end: 'bottom 8%', scrub: 0.6, invalidateOnRefresh: true } });
  gsap.fromTo('[data-scorre]', { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: '[data-scorre]', scrub: true } }); qa('[data-serv]').forEach((e) => gsap.from(e.children, { y: 34, opacity: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: e, start: 'top 88%' } }));
  gsap.fromTo('[data-cerchi] circle', { attr: { r: 4 } }, { attr: { r: (i: number) => [90, 165, 240, 295][i] }, ease: 'none', scrollTrigger: { trigger: '.ot-fine', start: 'top 95%', end: 'center 55%', scrub: 0.5 } });
}
