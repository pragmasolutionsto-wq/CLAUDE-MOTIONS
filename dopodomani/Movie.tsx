import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame} from 'remotion';
import '@fontsource-variable/archivo/standard.css';
import timeline from './timeline.json';
import {Ctx, FF, Mark, Scene, TagMark, fgOf} from './kit';
import * as A from './scene1';
import * as B from './scene2';
import * as C from './scene3';
import {FPS, GROUND, H, INK, MESI, PAPER, RED, Tag, W, YEL, eIO, lerp, prog} from './theme';

const S: Record<string, React.FC> = {
  titoli: A.Titoli, sigla: A.Sigla, regole: A.Regole, gennaio: A.Gennaio, febbraio: A.Febbraio,
  marzo: B.Marzo, aprile: B.Aprile, maggio: B.Maggio, giugno: B.Giugno, luglio: B.Luglio, taiwan: B.Taiwan,
  eclissi: C.Eclissi, caldo: C.Caldo, ottobre: C.Ottobre, novembre: C.Novembre, dicembre: C.Dicembre, belle: C.Belle, chiusura: C.Chiusura,
};
const MESE: Record<string, number> = {gennaio: 0, febbraio: 1, marzo: 2, aprile: 3, maggio: 4, giugno: 5, luglio: 6, taiwan: 7, eclissi: 7, caldo: 7, ottobre: 9, novembre: 10, dicembre: 11, belle: 11, chiusura: 11};
const scenes = timeline.scenes as unknown as Scene[];

const TICK: [Tag, string][] = [
  ['agenda', 'Sanremo, dal 16 al 20 febbraio'], ['previsione', 'BCE: inflazione dell\'area euro al 3,1% nel 2027'], ['scenario', 'ONU, per la prima volta una donna segretaria generale'],
  ['agenda', 'Expo a Belgrado, dal 15 maggio al 15 agosto'], ['agenda', 'Finale di Champions League a Madrid il 5 giugno'], ['scenario', 'Droni sul Baltico, la NATO attiva le consultazioni dell\'articolo 4'],
  ['previsione', 'OCSE: l\'economia mondiale cresce del 3,3%'], ['agenda', 'Coppa d\'Africa dal 19 giugno in Kenya, Uganda e Tanzania'], ['scenario', 'Ponte sullo Stretto, la prima pietra slitta ancora'],
  ['agenda', 'COP32 ad Addis Abeba, dall\'8 al 19 novembre'], ['previsione', 'Sud Sudan: 11,7 milioni di persone avranno bisogno di aiuti'], ['agenda', 'AI Act, dal 2 dicembre le prime regole sui sistemi ad alto rischio'],
  ['scenario', 'Attacco informatico, tre aeroporti europei fermi per ore'], ['agenda', 'Nigeria al voto il 16 gennaio'], ['agenda', 'Mondiali di rugby in Australia dal 1° ottobre'],
  ['scenario', 'Vendemmia anticipata di tre settimane in mezza Italia'], ['agenda', 'Ryder Cup in Irlanda, dal 17 al 19 settembre'], ['previsione', 'Data center: la domanda di elettricità raddoppia entro il 2030'],
  ['agenda', 'Al cinema The Legend of Zelda, dal 30 aprile'], ['scenario', 'BCE, a dicembre il primo taglio dei tassi'],
];
const Ticker: React.FC<{t: number}> = ({t}) => (
  <div style={{position: 'absolute', left: 0, top: 1006, width: W, height: 74, background: INK, overflow: 'hidden', borderTop: `4px solid ${PAPER}`, boxSizing: 'border-box'}}>
    <div style={{position: 'absolute', left: 0, top: 0, display: 'flex', width: 'max-content', height: 70, alignItems: 'center', transform: `translateX(${W - ((t * 128) % 16000)}px)`, willChange: 'transform'}}>
      {TICK.map(([k, s], i) => <div key={i} style={{display: 'flex', alignItems: 'center', gap: 16, paddingRight: 76, flex: 'none'}}><TagMark k={k} s={26} c={k === 'scenario' ? YEL : PAPER} /><span style={{fontFamily: FF, fontSize: 31, fontWeight: 580, fontStretch: '94%', color: k === 'scenario' ? YEL : PAPER, whiteSpace: 'nowrap'}}>{s}</span></div>)}
    </div>
    <div style={{position: 'absolute', left: 0, top: 0, height: 70, background: RED, color: PAPER, display: 'flex', alignItems: 'center', padding: '0 30px 0 80px', fontFamily: FF, fontWeight: 860, fontSize: 31, fontStretch: '92%'}}>SIMULAZIONE</div>
  </div>
);
const Testata: React.FC<{t: number; id: string; local: number; dur: number; prev: number; fgc?: string}> = ({t, id, local, prev, fgc}) => {
  const fg = fgc ?? fgOf(scenes.find((x) => x.id === id)!, local);
  const m = MESE[id]; const p = eIO(prog(local, 0, 0.7));
  let pos = m === undefined ? 0 : lerp(prev, m, p); if (id === 'chiusura') pos = lerp(11, 0, eIO(prog(local, 3.4, 6)));
  const s = Math.floor(t); const clock = `20:0${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; const x0 = 640, w = 74;
  return <div style={{position: 'absolute', left: 0, top: 0, width: W, height: 100, color: fg, fontFamily: FF}}>
    <div style={{position: 'absolute', left: 80, top: 44, display: 'flex', gap: 18, alignItems: 'center'}}><Mark s={24} c={fg} r={fg} /><span style={{fontWeight: 860, fontStretch: '104%', fontSize: 31, lineHeight: 1}}>DOPODOMANI</span></div>
    {m !== undefined && <><div style={{position: 'absolute', left: x0 + pos * w, top: 36, width: w, height: 40, background: fg}} />
      {MESI.map((n, i) => { const on = Math.abs(i - pos) < 0.5; return <div key={n} style={{position: 'absolute', left: x0 + i * w, top: 43, width: w, textAlign: 'center', fontSize: 25, fontWeight: on ? 860 : 560, fontStretch: '88%', color: on ? (fg === INK ? PAPER : INK) : fg, opacity: on ? 1 : i < pos ? 0.95 : 0.55}}>{n}</div>; })}</>}
    <div style={{position: 'absolute', right: 80, top: 43, fontSize: 29, fontWeight: 660, fontStretch: '94%', fontVariantNumeric: 'tabular-nums'}}>31.12.2027&nbsp;&nbsp;{clock}</div>
  </div>;
};
export const Movie: React.FC<{audio?: boolean}> = ({audio}) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const i = Math.max(0, scenes.findIndex((s) => t < s.start + s.dur - 1e-6)); const sc = scenes[i]; const loc = t - sc.start;
  const prev = i > 0 ? MESE[scenes[i - 1].id] ?? -1.2 : 0;
  const bare = sc.id === 'titoli' || sc.id === 'sigla';
  const TR = 0.5; // la rubrica nuova entra come una lastra
  const order = ['L', 'B', 'R', 'T'];
  return <AbsoluteFill style={{background: INK, color: INK, fontFamily: FF}}>
    {scenes.map((s, k) => {
      const a = Math.round(s.start * FPS), over = k < scenes.length - 1 && k > 0 ? 16 : k === 0 ? 0 : 0, d = Math.round(s.dur * FPS) + over;
      if (f < a || f >= a + d) return null;
      const Comp = S[s.id]; const p = k === 0 || k === 1 ? 1 : eIO(prog(t - s.start, 0, TR)); const o = order[k % 4]; const r = (1 - p) * 100;
      const clip = p >= 1 ? undefined : o === 'L' ? `inset(0 0 0 ${r}%)` : o === 'B' ? `inset(${r}% 0 0 0)` : o === 'R' ? `inset(0 ${r}% 0 0)` : `inset(0 0 ${r}% 0)`;
      return <Sequence key={s.id} from={a} durationInFrames={d} layout="none"><Ctx.Provider value={s}><AbsoluteFill style={{background: GROUND[s.id][0], clipPath: clip, overflow: 'hidden'}}><Comp /></AbsoluteFill></Ctx.Provider></Sequence>;
    })}
    {/* durante la tendina la testata è doppia: ogni metà col colore giusto per il fondo che ha sotto */}
    {!bare && (() => {
      const q = (1 - eIO(prog(loc, 0, TR))) * 100, o = order[i % 4], k = 100 - q, old = scenes[i - 1]; const h = {t, id: sc.id, local: loc, dur: sc.dur, prev};
      const nw = o === 'L' ? `inset(0 0 0 ${q}%)` : o === 'B' ? `inset(${q}% 0 0 0)` : o === 'R' ? `inset(0 ${q}% 0 0)` : `inset(0 0 ${q}% 0)`;
      const od = o === 'L' ? `inset(0 ${k}% 0 0)` : o === 'B' ? `inset(0 0 ${k}% 0)` : o === 'R' ? `inset(0 0 0 ${k}%)` : `inset(${k}% 0 0 0)`;
      return <>{q > 0 && old.id !== 'sigla' && <AbsoluteFill style={{clipPath: od}}><Testata {...h} fgc={fgOf(old, old.dur + loc)} /></AbsoluteFill>}<AbsoluteFill style={{clipPath: q > 0 ? nw : undefined}}><Testata {...h} /></AbsoluteFill></>;
    })()}
    {t > scenes[1].start + scenes[1].dur && <div style={{position: 'absolute', inset: 0, transform: `translateY(${(1 - eIO(prog(t, scenes[2].start, scenes[2].start + 0.6))) * 90}px)`, opacity: sc.id === 'chiusura' ? 1 - prog(loc, sc.dur - 0.8, sc.dur - 0.1) : 1}}><Ticker t={t - scenes[2].start} /></div>}
    {bare && <div style={{position: 'absolute', left: 80, top: 1016, background: RED, color: PAPER, fontFamily: FF, fontWeight: 860, fontSize: 28, fontStretch: '92%', padding: '8px 18px 9px'}}>SIMULAZIONE</div>}
    {audio && <Audio src={staticFile('mix.wav')} />}
  </AbsoluteFill>;
};
export const TOTAL = Math.round((timeline.total as number) * FPS);
