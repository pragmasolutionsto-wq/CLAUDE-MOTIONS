import React, {createContext, useContext, useLayoutEffect, useMemo, useRef} from 'react';
import {useCurrentFrame} from 'remotion';
import {geoOrthographic, geoPath, geoGraticule10, geoDistance} from 'd3-geo';
import {feature} from 'topojson-client';
import w50 from 'world-atlas/countries-50m.json';
import w10 from 'world-atlas/countries-10m.json';
import {FPS, GROUND, INK, PAPER, RED, YEL, H, W, Tag, clamp, eIO, eO, inn, lerp, prog} from './theme';

export const FF = "'Archivo Variable', sans-serif";

/* ---------- tempo e parole ---------- */
type Line = {s: number; e: number; v: string; w: [string, number][]};
export type Scene = {id: string; start: number; dur: number; lines: Record<string, Line>};
export const Ctx = createContext<Scene>({id: '', start: 0, dur: 0, lines: {}});
export const useT = () => useCurrentFrame() / FPS;
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
/** cue('ap2','Spagna') = istante in cui la voce dice la parola; cue('ap2') = inizio riga. */
export const useCue = () => {
  const sc = useContext(Ctx);
  return (id: string, word?: string, d = 0) => {
    const l = sc.lines[id];
    if (!l) throw new Error('riga ' + id);
    if (!word) return l.s + d;
    const k = l.w.find((x) => norm(x[0]).startsWith(norm(word)) || norm(x[0]).endsWith(norm(word)));
    if (!k) throw new Error(`parola "${word}" assente in ${id}`);
    return k[1] + d;
  };
};
export const useScene = () => useContext(Ctx);
/** Colore del testo di servizio: segue il fondo dei pannelli interni, non solo quello della rubrica. */
const CAMBI: Record<string, [string, string, string][]> = {
  luglio: [['lu2', '', INK]], caldo: [['ca2', '', PAPER]], ottobre: [['ot3', '', PAPER]], novembre: [['no2', '', PAPER]], dicembre: [['di3', '', INK]],
  aprile: [['ap3', '', PAPER]], belle: [['be1', 'pordenone', PAPER], ['be2', '', INK]],
};
export const fgOf = (sc: Scene, t: number) => {
  let c = GROUND[sc.id]?.[1] ?? PAPER;
  (CAMBI[sc.id] ?? []).forEach(([l, w, col]) => { const L = sc.lines[l]; const at = w ? L.w.find((x) => norm(x[0]).startsWith(w))![1] : L.s; if (t > at - 0.12) c = col; });
  return c;
};

/* ---------- tipografia ---------- */
export const Txt: React.FC<{x?: number; y?: number; s: number; w?: number; st?: number; c?: string; lh?: number; ls?: number; al?: 'left' | 'right' | 'center'; mw?: number; o?: number; children: React.ReactNode; style?: React.CSSProperties}> =
  ({x, y, s, w = 700, st = 100, c, lh = 1, ls = 0, al = 'left', mw, o = 1, children, style}) => (
    <div style={{position: x === undefined ? 'relative' : 'absolute', left: al === 'right' ? undefined : al === 'center' ? (x ?? 0) - (mw ?? 1600) / 2 : x, right: al === 'right' ? W - (x ?? 0) : undefined, top: y, fontFamily: FF, fontSize: s, fontWeight: w, fontStretch: `${st}%`, color: c, lineHeight: lh, letterSpacing: `${ls}em`, textAlign: al, width: al === 'center' ? mw ?? 1600 : mw, whiteSpace: mw || al === 'center' ? 'normal' : 'nowrap', opacity: o, fontVariantNumeric: 'tabular-nums', ...style}}>{children}</div>
  );

/** Titolo di rubrica: entra strettissimo e si allarga fino alla larghezza data. */
export const Title: React.FC<{x: number; y: number; s: number; at: number; lines: string[]; st?: number; from?: number; c?: string; w?: number; lh?: number; gap?: number}> =
  ({x, y, s, at, lines, st = 78, from = 62, c, w = 850, lh = 0.92, gap = 0.09}) => {
    const t = useT();
    return <div style={{position: 'absolute', left: x, top: y}}>
      {lines.map((l, i) => {
        const p = inn(t, at + i * gap, 0.7);
        return <div key={i} style={{overflow: 'hidden', height: s * lh * 1.16, marginBottom: -s * lh * 0.16}}>
          <div style={{fontFamily: FF, fontSize: s, fontWeight: w, lineHeight: lh * 1.16, whiteSpace: 'nowrap', color: c, letterSpacing: '-0.015em', fontStretch: `${lerp(from, st, p)}%`, transform: `translateY(${(1 - p) * 105}%)`}}>{l}</div>
        </div>;
      })}
    </div>;
  };

/* ---------- etichetta di verità ---------- */
const TAGS: Record<Tag, {l: string; bg: string; fg: string}> = {
  agenda: {l: 'IN AGENDA', bg: INK, fg: PAPER},
  fatto: {l: 'FATTO', bg: INK, fg: PAPER},
  previsione: {l: 'PREVISIONE', bg: PAPER, fg: INK},
  scenario: {l: 'SCENARIO', bg: YEL, fg: INK},
};
export const TagMark: React.FC<{k: Tag; s: number; c: string}> = ({k, s, c}) => (
  <svg width={s} height={s} viewBox="0 0 20 20" style={{display: 'block'}}>
    {(k === 'agenda' || k === 'fatto') && <rect x={1.5} y={1.5} width={17} height={17} fill={c} />}
    {k === 'previsione' && <><rect x={2.5} y={2.5} width={15} height={15} fill="none" stroke={c} strokeWidth={3} /><rect x={2} y={10} width={16} height={8} fill={c} /></>}
    {k === 'scenario' && <rect x={2.5} y={2.5} width={15} height={15} fill="none" stroke={c} strokeWidth={3} strokeDasharray="4.4 3.1" />}
  </svg>
);
export const Chip: React.FC<{k: Tag; s?: number}> = ({k, s = 30}) => {
  const g = TAGS[k];
  return <div style={{display: 'inline-flex', alignItems: 'center', gap: s * 0.42, background: g.bg, color: g.fg, border: `${Math.max(3, s * 0.1)}px solid ${g.bg === INK ? PAPER : INK}`, padding: `${s * 0.26}px ${s * 0.6}px ${s * 0.26}px ${s * 0.5}px`, fontFamily: FF, fontWeight: 800, fontStretch: '88%', fontSize: s, lineHeight: 1.05, whiteSpace: 'nowrap'}}>
    <TagMark k={k} s={s * 0.78} c={g.fg} />{g.l}</div>;
};
/** Riga etichetta + fonte, in basso a sinistra. Elenco di [istante, tipo, testo]. */
export const Fonti: React.FC<{items: [number, Tag, string][]}> = ({items}) => {
  const t = useT();
  let i = -1;
  items.forEach((x, k) => { if (t >= x[0]) i = k; });
  if (i < 0) return null;
  const [at, k, txt] = items[i];
  const p = inn(t, at, 0.4);
  return <div style={{position: 'absolute', left: 80, top: 908, display: 'flex', alignItems: 'stretch'}}>
    <div style={{transform: `translateX(${(1 - p) * -40}px)`, opacity: p}}><Chip k={k} /></div>
    <div style={{fontFamily: FF, fontWeight: 540, fontSize: 27, fontStretch: '92%', color: PAPER, background: INK, display: 'flex', alignItems: 'center', padding: '0 22px 1px 20px', whiteSpace: 'nowrap', clipPath: `inset(0 ${(1 - p) * 100}% 0 0)`}}>{txt}</div>
  </div>;
};

/* ---------- marchio: ieri, domani, dopodomani ---------- */
export const Mark: React.FC<{s: number; c: string; jump?: number; r?: string}> = ({s, c, jump = 1, r = RED}) => {
  const x = lerp(0, 48, jump), y = -Math.sin(clamp(jump) * Math.PI) * 26;
  return <svg width={s * 3.4} height={s} viewBox="0 0 68 20" style={{overflow: 'visible', display: 'block'}}>
    <rect x={1.75} y={1.75} width={16.5} height={16.5} fill="none" stroke={c} strokeWidth={3.5} />
    <rect x={25.75} y={1.75} width={16.5} height={16.5} fill="none" stroke={c} strokeWidth={3.5} />
    <rect x={x} y={y} width={20} height={20} fill={r} />
  </svg>;
};

/* ---------- mappa/globo su canvas ---------- */
const F50: any[] = (feature(w50 as any, (w50 as any).objects.countries) as any).features;
const F10: any[] = (feature(w10 as any, (w10 as any).objects.countries) as any).features;
export type View = {lon: number; lat: number; k: number; roll?: number};
/** Interpola tra inquadrature: [istante, vista, durata del movimento]. */
export const camera = (t: number, keys: [number, View, number?][]): View => {
  let v = {...keys[0][1]};
  for (let i = 1; i < keys.length; i++) {
    const [at, b, d = 1.6] = keys[i];
    const p = eIO(prog(t, at, at + d));
    if (p <= 0) break;
    v = {lon: lerp(v.lon, b.lon, p), lat: lerp(v.lat, b.lat, p), k: Math.exp(lerp(Math.log(v.k), Math.log(b.k), p)), roll: lerp(v.roll ?? 0, b.roll ?? 0, p)};
  }
  return v;
};
export const proj = (v: View, cx = W / 2, cy = H / 2) => geoOrthographic().rotate([-v.lon, -v.lat, v.roll ?? 0]).scale(v.k).translate([cx, cy]).clipAngle(90).clipExtent([[-60, -60], [W + 60, H + 60]]).precision(0.4);
export const visible = (v: View, ll: [number, number]) => geoDistance([v.lon, v.lat], ll) < 1.5;
export const Geo: React.FC<{
  v: View; cx?: number; cy?: number; sea: string; land: string; line?: string; lw?: number; hi?: Record<string, string>; hiOutline?: string; only?: string[]; fine?: boolean; grat?: string; o?: number;
  draw?: (ctx: CanvasRenderingContext2D, p: ReturnType<typeof proj>, path: any) => void;
}> = ({v, cx, cy, sea, land, line, lw = 1.5, hi = {}, fine, grat, o = 1, draw}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const p = proj(v, cx, cy);
  const feats = fine ? F10 : F50;
  // a zoom alti disegna solo i paesi vicini
  const near = useMemo(() => {
    const R = Math.max(0.35, Math.min(1.62, (W * 0.75) / v.k + 0.35));
    return feats.filter((f) => {
      const g = f.geometry; const ps = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
      return v.k < 2200 || ps.some((q: any) => { const r = q[0]; for (let i = 0; i < r.length; i += 12) if (geoDistance([v.lon, v.lat], r[i]) < R) return true; return false; });
    });
  }, [Math.round(v.lon * 2), Math.round(v.lat * 2), Math.round(Math.log(v.k) * 4), fine]);
  useLayoutEffect(() => {
    const c = ref.current!.getContext('2d')!;
    c.clearRect(0, 0, W, H);
    const path = geoPath(p, c);
    c.beginPath(); path({type: 'Sphere'} as any); c.fillStyle = sea; c.fill();
    if (grat) { c.beginPath(); path(geoGraticule10()); c.strokeStyle = grat; c.lineWidth = 1; c.stroke(); }
    c.beginPath(); near.forEach((f) => path(f)); c.fillStyle = land; c.fill();
    if (line) { c.strokeStyle = line; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
    near.forEach((f) => { const h = hi[f.properties.name]; if (h) { c.beginPath(); path(f); c.fillStyle = h; c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = lw; c.stroke(); } } });
    draw?.(c, p, path);
  });
  return <canvas ref={ref} width={W} height={H} style={{position: 'absolute', left: 0, top: 0, opacity: o}} />;
};
export const Svg: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', ...style}}>{children}</svg>
);
/** Etichetta su mappa: punto + bandierina. */
export const Pin: React.FC<{xy: [number, number]; l: string; p: number; c?: string; bg?: string; s?: number; dx?: number; dy?: number; sub?: string}> = ({xy, l, p, c = PAPER, bg = INK, s = 34, dx = 26, dy = -20, sub}) => p <= 0 ? null : (
  <div style={{position: 'absolute', left: xy[0], top: xy[1]}}>
    <div style={{position: 'absolute', left: -9, top: -9, width: 18, height: 18, background: bg, transform: `scale(${clamp(p)})`}} />
    <div style={{position: 'absolute', left: dx, top: dy, background: bg, color: c, padding: '7px 14px 8px', fontFamily: FF, fontWeight: 760, fontSize: s, fontStretch: '86%', lineHeight: 1, whiteSpace: 'nowrap', clipPath: `inset(0 ${(1 - clamp(p)) * 100}% 0 0)`}}>{l}{sub && <div style={{fontSize: s * 0.7, fontWeight: 560, marginTop: 5}}>{sub}</div>}</div>
  </div>
);
export {F10, F50};
