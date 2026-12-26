// "La Grande Traversata" — 26 dicembre: da Corralejo a Morro Jable e ritorno.
// Ogni spezzone è un file già tagliato (morro_cuts.json → scripts/prep_morro.sh → public/m/c_<id>.mp4),
// così i frame sorgente restano bassi e Freeze non sbaglia vicino alla fine del film.
// Regola di ritmo: nessuna scritta resta meno di 2,5 s; le schede riassunto tengono ferma l'ultima riga almeno 4 s.
import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, Cap, Clip, F, FPS, Flash, H, Stamp, Sub, Vignette, W, Zoom, ease, lerp} from './kit';
import {makeMovie} from './Movie';
import {Prop3D, Route3D, STOPS} from './morro3d';
import type {AudioCue, MusicCue, ShotDef} from './shots';
import CUTS from './morro_cuts.json';

const GOLD = '#f5c542', PINK = C.pink, RED = '#d32f2f', NAVY = '#0d2a4a', GREEN = '#2e9a4f', TEAL = '#00838f', ORANGE = '#f57c00', NIGHT = '#141018';
const cutLen = (id: string) => Math.round(((CUTS as any)[id][2] - (CUTS as any)[id][1]) * FPS);
const cutA = (id: string) => (CUTS as any)[id][1] as number;

/** riga di sottotitolo: [inizio sorgente (s), fine sorgente (s), testo, chi] — tempi del file originale */
type Line = [number, number, string, string?];
type Part = {c: string; lines?: Line[]; vol?: number; zoom?: [number, number, number]; filter?: string};
const partsDur = (ps: Part[]) => ps.reduce((a, p) => a + cutLen(p.c), 0);
const partsAudio = (ps: Part[], vol = 1): AudioCue[] => {
  let a = 0; const out: AudioCue[] = [];
  for (const p of ps) { out.push({src: `m/c_${p.c}.mp4`, from: a, start: 0, len: cutLen(p.c), vol: p.vol ?? vol}); a += cutLen(p.c); }
  return out;
};
/** frame locale di un istante (secondi del file originale) dentro la parte i */
const pAt = (ps: Part[], i: number, sec: number) => ps.slice(0, i).reduce((a, p) => a + cutLen(p.c), 0) + Math.round((sec - cutA(ps[i].c)) * FPS);
const Parts: React.FC<{ps: Part[]; children?: React.ReactNode; suby?: number}> = ({ps, children, suby = 1470}) => {
  const f = useCurrentFrame();
  let a = 0, idx = ps.length - 1, st = 0;
  for (let i = 0; i < ps.length; i++) { const l = cutLen(ps[i].c); if (f < a + l) { idx = i; st = a; break; } a += l; st = a - l; }
  const p = ps[idx];
  const z = p.zoom ?? [1, 50, 50];
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Zoom sc={z[0]} ox={z[1]} oy={z[2]} filter={p.filter}><Clip src={`m/c_${p.c}.mp4`} t={(g) => Math.max(0, Math.min(cutLen(p.c) - 1, g - st)) / FPS} /></Zoom>
      {children}
      {ps.map((q, i) => (q.lines ?? []).map(([s, e, txt, who], j) => (
        <Sub key={`${i}-${j}`} from={pAt(ps, i, s)} to={pAt(ps, i, e)} who={who} col={who === 'AURORA' ? PINK : C.sun} y={suby}>{txt}</Sub>
      )))}
    </AbsoluteFill>
  );
};

/* ───────── grafica condivisa ───────── */
const Burst: React.FC<{a: string; b: string; speed?: number}> = ({a, b, speed = 1}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: a, overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: W / 2 - 1600, top: H / 2 - 1600, width: 3200, height: 3200, background: `repeating-conic-gradient(${a} 0deg 10deg, ${b} 10deg 20deg)`, transform: `rotate(${f * 0.35 * speed}deg)`}} />
      <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, rgba(255,255,255,.2) 0%, rgba(255,255,255,0) 45%, rgba(0,0,0,.5) 100%)'}} />
    </AbsoluteFill>
  );
};
/** barra di viaggio: sempre uguale, in alto, durante la traversata */
const Hud: React.FC<{km: number; stage: string; km1?: number}> = ({km, stage, km1}) => {
  const f = useCurrentFrame();
  const a = lerp(f, 0, 14, 0, 1, ease);
  const k = km1 === undefined ? km : lerp(f, 20, 110, km, km1);
  return (
    <div style={{position: 'absolute', left: 48, right: 48, top: 150, opacity: a, transform: `translateY(${(1 - a) * -40}px)`}}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontFamily: F.black, color: '#fff', textShadow: '0 2px 10px rgba(0,0,0,.9)'}}>
        <span style={{fontSize: 34, letterSpacing: 3, background: NAVY, padding: '6px 16px', borderRadius: 8}}>{stage}</span>
        <span style={{fontSize: 40}}><span style={{color: GOLD, fontSize: 56}}>{Math.round(k)}</span> / 120 km</span>
      </div>
      <div style={{height: 14, marginTop: 10, background: 'rgba(0,0,0,.6)', borderRadius: 10, border: '3px solid #fff', position: 'relative'}}>
        <div style={{width: `${(k / 120) * 100}%`, height: '100%', background: PINK, borderRadius: 8}} />
        <div style={{position: 'absolute', left: `calc(${(k / 120) * 100}% - 18px)`, top: -15, fontSize: 34}}>🚗</div>
      </div>
    </div>
  );
};
/** etichetta in alto a sinistra, sobria */
const Chip: React.FC<{text: string; col?: string; from?: number; to?: number; fg?: string}> = ({text, col = NAVY, from = 6, to = 99999, fg = '#fff'}) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  const a = lerp(f, from, from + 12, 0, 1, ease) * lerp(f, to - 10, to, 1, 0);
  return <div style={{position: 'absolute', left: 0, top: 300, opacity: a, transform: `translateX(${(1 - a) * -120}px)`, background: col, color: fg, fontFamily: F.black, fontSize: 36, letterSpacing: 3, padding: '10px 26px 10px 48px', borderRadius: '0 12px 12px 0', boxShadow: '0 6px 18px rgba(0,0,0,.35)'}}>{text}</div>;
};
/** scheda riassunto: una riga ogni `step` frame, poi resta ferma */
const Sheet: React.FC<{title: string; rows: [string, string, string?][]; from?: number; step?: number; top?: number; col?: string}> = ({title, rows, from = 10, step = 34, top = 1000, col = GOLD}) => {
  const f = useCurrentFrame();
  const a = lerp(f, from - 8, from + 6, 0, 1, ease);
  return (
    <div style={{position: 'absolute', left: 70, right: 70, top, opacity: a, background: 'rgba(10,12,24,.86)', border: `4px solid ${col}`, borderRadius: 22, padding: '26px 38px 30px', boxShadow: '0 16px 40px rgba(0,0,0,.5)'}}>
      <div style={{fontFamily: F.black, fontSize: 38, color: col, letterSpacing: 4, marginBottom: 12}}>{title}</div>
      {rows.map(([k, v, c2], i) => {
        const r = lerp(f, from + 14 + i * step, from + 28 + i * step, 0, 1, ease);
        return (
          <div key={i} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 20, borderTop: i ? '2px solid rgba(255,255,255,.16)' : 'none', padding: '12px 0', opacity: r, transform: `translateX(${(1 - r) * 40}px)`}}>
            <span style={{fontFamily: F.body, fontWeight: 700, fontSize: 40, color: '#fff'}}>{k}</span>
            <span style={{fontFamily: F.meme, fontSize: 60, color: c2 ?? '#fff', whiteSpace: 'nowrap'}}>{v}</span>
          </div>
        );
      })}
    </div>
  );
};
const Counter: React.FC<{label: string; n: number; at: number; icon: string}> = ({label, n, at, icon}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const a = lerp(f, 4, 16, 0, 1, ease);
  const sp = spring({frame: f - at, fps, config: {damping: 9, stiffness: 200}});
  const shown = f >= at ? n : n - 1;
  return (
    <div style={{position: 'absolute', right: 48, top: 240, opacity: a, display: 'flex', alignItems: 'center', gap: 16, background: 'rgba(10,12,24,.86)', border: `4px solid ${GOLD}`, borderRadius: 18, padding: '10px 22px'}}>
      <span style={{fontSize: 54}}>{icon}</span>
      <div><div style={{fontFamily: F.black, fontSize: 24, color: '#fff', letterSpacing: 3}}>{label}</div>
        <div style={{fontFamily: F.meme, fontSize: 80, color: GOLD, lineHeight: 0.95, transform: `scale(${f >= at ? interpolate(sp, [0, 1], [1.8, 1]) : 1})`, transformOrigin: '0 50%'}}>{shown}</div></div>
    </div>
  );
};
/** correzione a schermo ("fact check") */
const Fact: React.FC<{from: number; to: number; said: string; real: string; y?: number}> = ({from, to, said, real, y = 520}) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  const a = lerp(f, from, from + 12, 0, 1, ease) * lerp(f, to - 10, to, 1, 0);
  const b = lerp(f, from + 30, from + 44, 0, 1, ease);
  return (
    <div style={{position: 'absolute', left: 70, right: 70, top: y, opacity: a, background: 'rgba(10,12,24,.88)', borderLeft: `12px solid ${RED}`, borderRadius: 14, padding: '18px 28px'}}>
      <div style={{fontFamily: F.black, fontSize: 28, color: RED, letterSpacing: 4}}>VERIFICA DEI FATTI</div>
      <div style={{fontFamily: F.body, fontWeight: 700, fontSize: 44, color: '#fff'}}>Dichiarato: <span style={{textDecoration: b > 0.5 ? 'line-through' : 'none', color: '#ffb3b3'}}>{said}</span></div>
      <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 48, color: '#7ed957', opacity: b}}>Reale: {real}</div>
    </div>
  );
};
const mkChap = (n: number, title: string, sub: string, a: string, b: string, prop?: any): React.FC<{dur: number}> => ({dur}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = spring({frame: f - 4, fps, config: {damping: 12, stiffness: 150}});
  return (
    <AbsoluteFill>
      <Burst a={a} b={b} speed={1.4} />
      {prop ? <Prop3D kind={prop} y={2.2} size={prop === 'lighthouse' ? 0.75 : 1} /> : null}
      <div style={{position: 'absolute', left: 0, right: 0, top: 1020, textAlign: 'center'}}><span style={{background: '#fff', color: '#000', fontFamily: F.black, fontSize: 40, padding: '6px 26px', letterSpacing: 8}}>CAPITOLO {n}</span></div>
      <div style={{position: 'absolute', left: 40, right: 40, top: 1120, textAlign: 'center', fontFamily: F.meme, fontSize: 150, lineHeight: 1, color: '#fff', WebkitTextStroke: '9px #000', paintOrder: 'stroke fill', transform: `scale(${sp}) rotate(-2deg)`}}>{title}</div>
      <Cap from={16} y={1480} size={46} font={F.black} bg="#000">{sub}</Cap>
    </AbsoluteFill>
  );
};
/** bumper da programma TV: "AURORA <verbo> COSE" */
const mkShow = (verb: string, sub: string, col: string, col2: string, prop: any): React.FC<{dur: number}> => () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s1 = spring({frame: f - 4, fps, config: {damping: 11, stiffness: 170}});
  const s2 = spring({frame: f - 16, fps, config: {damping: 9, stiffness: 190}});
  const s3 = spring({frame: f - 28, fps, config: {damping: 11, stiffness: 170}});
  const T: React.CSSProperties = {position: 'absolute', left: 0, right: 0, textAlign: 'center', fontFamily: F.meme, lineHeight: 1, WebkitTextStroke: '10px #000', paintOrder: 'stroke fill'};
  return (
    <AbsoluteFill>
      <Burst a={col} b={col2} speed={2} />
      <Prop3D kind={prop} y={2.3} size={prop === 'glass' ? 1.15 : 1.1} />
      <div style={{...T, top: 1000, fontSize: 170, color: '#fff', transform: `scale(${s1})`}}>AURORA</div>
      <div style={{...T, top: 1160, fontSize: 210, color: GOLD, transform: `scale(${interpolate(s2, [0, 1], [2.6, 1])}) rotate(-3deg)`, opacity: Math.min(1, s2 * 2)}}>{verb}</div>
      <div style={{...T, top: 1370, fontSize: 170, color: '#fff', transform: `scale(${s3})`}}>COSE</div>
      <Cap from={44} y={1600} size={44} font={F.black} bg="#000">{sub}</Cap>
    </AbsoluteFill>
  );
};
const Sticker: React.FC<{x: number; y: number; size: number; from?: number}> = ({x, y, size, from = 0}) => {
  const f = useCurrentFrame();
  if (f < from) return null;
  return (
    <div style={{position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: size, background: GOLD, border: '10px solid #000', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', transform: `rotate(${-8 + Math.sin(f / 14) * 4}deg) scale(${lerp(f, from, from + 10, 0, 1, ease)})`, boxShadow: '0 10px 30px rgba(0,0,0,.5)'}}>
      <span style={{fontSize: size * 0.34}}>🌵</span>
      <span style={{fontFamily: F.black, fontSize: size * 0.085, letterSpacing: 2, whiteSpace: 'nowrap'}}>AREA PROTETTA</span>
    </div>
  );
};

/* ═════════ 0 · SVEGLIA ═════════ */
const P_NIGHT: Part[] = [{c: 'night', vol: 0.5}];
const Night: React.FC<{dur: number}> = () => (
  <Parts ps={P_NIGHT}>
    <Vignette amt={0.6} />
    <Stamp time="04:40" place="CORRALEJO · STANZA 0 STELLE DI SONNO" />
    <Cap from={14} to={90} y={1300} size={76}>Ore 4:40. Qualcuno è sveglio.</Cap>
    <Cap from={90} y={1300} size={84} color={GOLD}>Non è lui.</Cap>
  </Parts>
);
const P_CRISTO: Part[] = [{c: 'cristo', lines: [[10.6, 12.0, 'Il Cristo Redentore…', 'AURORA'], [12.1, 15.3, '…la Pietà.', 'AURORA']]}];
const Cristo: React.FC<{dur: number}> = () => (
  <Parts ps={P_CRISTO}>
    <Stamp time="08:32" place="QUATTRO ORE DOPO · STESSA POSIZIONE" />
    <Chip text="IL CAPO SPEDIZIONE · FASE DI PREPARAZIONE" from={20} />
  </Parts>
);
const P_SPIN: Part[] = [{c: 'dorme', vol: 0.4, zoom: [1.1, 50, 40]}, {c: 'spinoff', lines: [[1.7, 4.2, 'Uno spin-off.', 'AURORA']]}];
const Spin: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  return (
    <Parts ps={P_SPIN}>
      <Cap from={8} to={110} y={380} size={70}>Partenza prevista: «presto».</Cap>
      {f >= dur - 40 ? <Cap from={dur - 40} y={380} size={110} color={GOLD} anim="slam">È VIVO.</Cap> : null}
      <Flash at={dur - 40} len={6} max={0.7} />
    </Parts>
  );
};
const Title: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s1 = spring({frame: f - 8, fps, config: {damping: 12, stiffness: 150}});
  const s2 = spring({frame: f - 26, fps, config: {damping: 10, stiffness: 180}});
  const T: React.CSSProperties = {position: 'absolute', left: 0, right: 0, textAlign: 'center', fontFamily: F.meme, lineHeight: 1, WebkitTextStroke: '10px #000', paintOrder: 'stroke fill'};
  return (
    <AbsoluteFill>
      <Burst a="#e65100" b="#fb8c00" speed={1.2} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 640, height: 200, background: '#2b2b2b', transform: 'skewY(-4deg)'}}>
        {Array.from({length: 9}, (_, i) => <div key={i} style={{position: 'absolute', top: 92, left: ((i * 180 - f * 22) % 1620 + 1620) % 1620 - 180, width: 100, height: 16, background: '#fff'}} />)}
      </div>
      <Prop3D kind="car" y={1.05} size={1.0} />
      <div style={{...T, top: 980, fontSize: 130, color: '#fff', transform: `scale(${s1})`}}>LA GRANDE</div>
      <div style={{...T, top: 1110, fontSize: 196, color: GOLD, transform: `scale(${interpolate(s2, [0, 1], [2.8, 1])}) rotate(-3deg)`, opacity: Math.min(1, s2 * 2)}}>TRAVERSATA</div>
      <Cap from={56} y={1400} size={50} font={F.black} bg="#000">Corralejo → Morro Jable · 26 dicembre</Cap>
      <Cap from={96} y={1540} size={56} font={F.hand} color="#fff" rot={-2}>un'isola intera, una macchina rossa,{'\n'}nessun piano</Cap>
    </AbsoluteFill>
  );
};

/* ═════════ 1 · LA TRAVERSATA ═════════ */
const Map1: React.FC<{dur: number}> = ({dur}) => (
  <AbsoluteFill>
    <Route3D dur={dur} p0={0} p1={STOPS.dune} wide pins={[{k: 'corralejo', at: 14, col: PINK, sub: 'partenza · ore 10:00'}, {k: 'morro', at: 60, col: GOLD, sub: 'destinazione'}]} />
    <Cap from={100} y={1560} size={60} font={F.black} bg="#000">120 km · tutta l'isola, da nord a sud</Cap>
  </AbsoluteFill>
);
const P_DUNE: Part[] = [{c: 'dune', vol: 0.35}, {c: 'para', vol: 0.35}];
const Dune: React.FC<{dur: number}> = () => (
  <Parts ps={P_DUNE}>
    <Hud km={3} km1={14} stage="TAPPA 1 · DUNE" />
    <Cap from={150} y={1320} size={70}>Traffico aereo: intenso.</Cap>
  </Parts>
);
const P_AEREI: Part[] = [{c: 'vulc', vol: 0.35}, {c: 'aerei', vol: 0.4}, {c: 'aerei2', vol: 0.4}];
const Aerei: React.FC<{dur: number}> = () => (
  <Parts ps={P_AEREI}>
    <Hud km={24} km1={38} stage="TAPPA 2 · AEROPORTO" />
    <Prop3D kind="plane" y={0.6} size={0.9} from={cutLen('vulc') + 10} to={cutLen('vulc') + 150} fly />
    <Cap from={cutLen('vulc') + 20} to={cutLen('vulc') + 150} y={1320} size={70}>Sosta culturale:{'\n'}guardare gli aerei.</Cap>
  </Parts>
);
const P_FOCUS: Part[] = [{c: 'focus', lines: [[6.4, 8.0, 'L’iPhone non mette più a fuoco…', 'AURORA'], [8.1, 10.4, '…forse devo fare così.', 'AURORA']]}];
const Focus: React.FC<{dur: number}> = () => (
  <Parts ps={P_FOCUS}><Hud km={46} stage="GUASTO TECNICO" /></Parts>
);
const Map2: React.FC<{dur: number}> = ({dur}) => (
  <AbsoluteFill>
    <Route3D dur={dur} p0={STOPS.dune} p1={STOPS.sosta} pins={[{k: 'aeroporto', at: 40, col: C.sea, sub: 'aerei guardati: tutti'}, {k: 'sosta', at: dur - 60, col: RED, sub: 'emergenza a bordo'}]} />
  </AbsoluteFill>
);
const P_PIPI: Part[] = [
  {c: 'pipi1', lines: [[0.0, 2.3, 'Abbiamo individuato la cosiddetta…', 'MEME'], [2.4, 5.3, '…«Caleta de la Pisadora».', 'MEME'], [5.4, 9.6, 'Eh sì, però non è un posto molto intimo, in questo momento.', 'AURORA']]},
  {c: 'pipi2', lines: [[10.0, 12.9, 'E vabbè, mettiti dietro la porta.', 'MEME'], [13.0, 14.6, 'Mi vedono tutti!', 'AURORA']]},
  {c: 'pipi3', lines: [[33.4, 35.6, 'Tanto questo non lo puoi mettere nel video.', 'AURORA'], [35.7, 36.8, 'Non si può? — No.'], [36.9, 39.2, 'Ce lo teniamo io e te.', 'MEME'], [39.4, 40.5, 'Ma quanta ne hai?', 'MEME'], [40.6, 42.2, 'È tanta.', 'AURORA']]},
];
const Pipi: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const s3 = pAt(P_PIPI, 2, 33.2);
  return (
    <Parts ps={P_PIPI} suby={1680}>
      <Chip text="KM 62 · SOSTA NON PROGRAMMATA" col={RED} to={s3} />
      {f >= pAt(P_PIPI, 0, 2.4) && f < pAt(P_PIPI, 1, 10) ? (
        <div style={{position: 'absolute', left: 90, right: 90, top: 420, opacity: lerp(f, pAt(P_PIPI, 0, 2.4), pAt(P_PIPI, 0, 2.4) + 12), background: '#0b6b3a', border: '8px solid #fff', borderRadius: 18, padding: '20px 30px', textAlign: 'center', boxShadow: '0 12px 30px rgba(0,0,0,.5)'}}>
          <div style={{fontFamily: F.black, fontSize: 30, color: '#fff', letterSpacing: 6}}>SITIO DE INTERÉS TURÍSTICO</div>
          <div style={{fontFamily: F.meme, fontSize: 84, color: '#fff', lineHeight: 1.05}}>CALETA DE LA PISADORA</div>
          <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 36, color: GOLD}}>Privacy ★☆☆☆☆ · Panorama ★★★★★</div>
        </div>
      ) : null}
      {f >= s3 ? <Sticker x={610} y={1440} size={440} from={s3} /> : null}
      {f >= pAt(P_PIPI, 2, 37.2) ? <Cap from={pAt(P_PIPI, 2, 37.2)} y={380} size={76} color={GOLD}>(L'ha messo nel video.)</Cap> : null}
    </Parts>
  );
};
const P_PALME: Part[] = [{c: 'palme', lines: [[0.0, 1.9, 'La bella vegetazione…'], [2.1, 5.6, '…las palmas.']]}, {c: 'sota', vol: 0.35}];
const Palme: React.FC<{dur: number}> = () => (
  <Parts ps={P_PALME}>
    <Hud km={78} km1={104} stage="TAPPA 3 · SOTAVENTO" />
  </Parts>
);
const P_GLORIA: Part[] = [{c: 'gloria', lines: [[0.2, 3.6, 'Ultimi sassi prima della gloria.']]}];
const Gloria: React.FC<{dur: number}> = () => (
  <Parts ps={P_GLORIA}><Hud km={112} km1={118} stage="ULTIMO CHILOMETRO" /></Parts>
);
const Map3: React.FC<{dur: number}> = ({dur}) => (
  <AbsoluteFill>
    <Route3D dur={dur} p0={STOPS.sosta} p1={1} pins={[{k: 'sotavento', at: 50, col: C.sea, sub: 'dune, vento, ancora dune'}, {k: 'morro', at: dur - 80, col: GOLD, sub: 'arrivo · ore 11:31'}]} />
    <Cap from={dur - 70} y={1560} size={90} color={GOLD} anim="slam">ARRIVATI.</Cap>
  </AbsoluteFill>
);

/* ═════════ 2 · L'ARRIVO ═════════ */
const P_ARRIVO: Part[] = [{c: 'arrivo', lines: [[2.9, 5.2, 'Ahia! Ah, che mi son fatta!', 'AURORA'], [5.6, 7.6, 'Tredici anni dopo!', 'AURORA'], [7.8, 9.8, 'Vittoria!', 'AURORA']]}];
const Arrivo: React.FC<{dur: number}> = () => (
  <Parts ps={P_ARRIVO}>
    <Stamp time="11:31" place="MORRO JABLE · SBARCO" />
  </Parts>
);
const Anni: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const y = Math.round(lerp(f, 20, 110, 2013, 2026, ease));
  return (
    <AbsoluteFill>
      <Burst a="#6a1b9a" b="#8e3fc0" speed={0.8} />
      <Prop3D kind="lighthouse" y={2.1} size={0.8} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 1010, textAlign: 'center', fontFamily: F.black, fontSize: 44, color: '#fff', letterSpacing: 6}}>L'ULTIMA VOLTA DI AURORA QUI</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1080, textAlign: 'center', fontFamily: F.meme, fontSize: 300, color: GOLD, WebkitTextStroke: '12px #000', paintOrder: 'stroke fill', lineHeight: 1}}>{y}</div>
      <Cap from={116} y={1440} size={70} color="#fff">Tredici anni dopo, è tornata.</Cap>
      <Cap from={150} y={1580} size={50} font={F.hand} color="#fff" rot={-2}>(stavolta con uno che dorme fino alle 8:32)</Cap>
    </AbsoluteFill>
  );
};
const P_BIMBI: Part[] = [{c: 'bimbi1', vol: 0.35}, {c: 'bimbi2', vol: 0.35}];
const Bimbi: React.FC<{dur: number}> = () => (
  <Parts ps={P_BIMBI}>
    <Chip text="COMITATO DI ACCOGLIENZA" col={ORANGE} />
    <Cap from={20} to={130} y={1320} size={72}>I Bambini del Sole.</Cap>
    <Cap from={140} y={1320} size={64} color={GOLD}>Sì: hanno il cappello di Natale.</Cap>
  </Parts>
);
const Foto: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pics: [string, number, number, number, string][] = [['0668', 8, 80, -5, 'Aurora e la delegazione'], ['0505', 70, 470, 4, 'Il capo spedizione, sveglio']];
  return (
    <AbsoluteFill>
      <Burst a={ORANGE} b="#ff9d2e" speed={0.6} />
      {pics.map(([n, at, x, r, cap], i) => {
        const s = spring({frame: f - at, fps, config: {damping: 13, stiffness: 120}});
        return (
          <div key={n} style={{position: 'absolute', left: x, top: 250 + i * 760, width: 540, background: '#fff', padding: '18px 18px 0', transform: `rotate(${r}deg) scale(${s}) translateY(${(1 - s) * 300}px)`, boxShadow: '0 20px 50px rgba(0,0,0,.5)'}}>
            <Img src={staticFile(`mp/${n}.jpg`)} style={{width: '100%', height: 620, objectFit: 'cover', display: 'block'}} />
            <div style={{fontFamily: F.hand, fontSize: 38, color: '#222', textAlign: 'center', whiteSpace: 'nowrap', padding: '10px 0 14px'}}>{cap}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/* ═════════ 3 · AURORA ORDINA COSE (anteprima) ═════════ */
const ShowOrd1 = mkShow('ORDINA', 'ANTEPRIMA · prossimamente l’episodio completo', '#00897b', '#26a69a', 'glass');
const P_ORD1: Part[] = [{c: 'ord1', lines: [[8.6, 10.5, 'Una Coca normale.', 'AURORA'], [10.8, 12.6, 'Una normale Coca.', 'AURORA'], [13.2, 14.9, 'Una Coca e un americano?'], [15.0, 16.4, 'Sì.', 'AURORA']]}];
const Ord1: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const rows: [number, string][] = [[10.5, '1 × Coca normale'], [12.6, '1 × normale Coca'], [14.9, '1 × americano']];
  return (
    <Parts ps={P_ORD1}>
      <Chip text="AURORA ORDINA COSE · caso n° 1" col="#00897b" />
      <div style={{position: 'absolute', right: 50, top: 330, width: 440, background: '#fffdf2', padding: '18px 24px 22px', transform: 'rotate(3deg)', boxShadow: '0 12px 30px rgba(0,0,0,.45)', fontFamily: 'monospace', color: '#222'}}>
        <div style={{fontSize: 34, fontWeight: 800, borderBottom: '3px dashed #999', paddingBottom: 8}}>COMANDA TAV. 4</div>
        {rows.map(([t, s], i) => <div key={i} style={{fontSize: 34, padding: '8px 0', opacity: f >= pAt(P_ORD1, 0, t) ? 1 : 0}}>{s}</div>)}
        <div style={{fontSize: 26, color: RED, fontWeight: 800, opacity: f >= pAt(P_ORD1, 0, 14.9) + 20 ? 1 : 0}}>(la stessa Coca, due volte)</div>
      </div>
    </Parts>
  );
};
const P_GATTO1: Part[] = [{c: 'gatto1', vol: 0.4}];
const Gatto1: React.FC<{dur: number}> = () => (
  <Parts ps={P_GATTO1}>
    <Counter label="GATTI ACCAREZZATI" n={1} at={40} icon="🐈" />
    <Cap from={20} y={1320} size={70}>Nel frattempo, al tavolo accanto.</Cap>
  </Parts>
);

/* ═════════ 4 · TREDICI ANNI DOPO ═════════ */
const Ch4 = mkChap(4, 'IL FARO', 'un tuffo nel passato', TEAL, '#26a5b0', 'lighthouse');
const P_FARO: Part[] = [{c: 'faro', lines: [[1.4, 3.4, 'Un tuffo nel passato.', 'AURORA'], [3.5, 7.7, 'Sto pensando: perché devono esserci due fari?', 'AURORA'], [7.9, 10.6, 'Uno probabilmente è questo…', 'AURORA'], [10.7, 13.8, '…e l’altro non so se è quello di Jandía.', 'AURORA']]}];
const Faro: React.FC<{dur: number}> = () => (
  <Parts ps={P_FARO}>
    <Stamp time="13:05" place="VERSO IL FARO DI MORRO JABLE" />
  </Parts>
);
const FaroCard: React.FC<{dur: number}> = ({dur}) => (
  <AbsoluteFill>
    <Photoish src="mp/0677.jpg" dur={dur} />
    <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,.15) 0%, rgba(0,0,0,.55) 100%)'}} />
    <Prop3D kind="lighthouse" x={-1.1} y={1.6} size={0.9} />
    <Sheet title="FARO DI MORRO JABLE" top={1080} col="#7fd6ee" rows={[['Altezza', '59 metri'], ['Fari secondo Aurora', '2', GOLD], ['Fari trovati', '1', RED]]} />
  </AbsoluteFill>
);
const Photoish: React.FC<{src: string; dur: number}> = ({src, dur}) => {
  const f = useCurrentFrame();
  return <Img src={staticFile(src)} style={{position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.05 + (f / dur) * 0.1})`}} />;
};
const P_SPIAGGIA: Part[] = [{c: 'lettino', vol: 0.4}, {c: 'torre', vol: 0.4}];
const Spiaggia: React.FC<{dur: number}> = () => (
  <Parts ps={P_SPIAGGIA}>
    <Chip text="PLAYA DEL MATORRAL" col={TEAL} />
    <Cap from={20} to={130} y={1320} size={70}>Il capo spedizione, al lavoro.</Cap>
    <Cap from={150} y={1320} size={64} color={GOLD}>120 km per fare questo. Ne valeva la pena.</Cap>
  </Parts>
);

/* ═════════ 5 · AURORA SPIEGA COSE (puntata lampo) ═════════ */
const ShowSpiega = mkShow('SPIEGA', 'PUNTATA LAMPO · paleontologia marina', '#d81b60', '#ff6aa6', 'ptero');
const P_PTERO: Part[] = [
  {c: 'ptero1', lines: [[0.0, 1.2, 'Spiegaci cos’è.', 'MEME']]},
  {c: 'ptero2', lines: [
    [6.7, 9.6, 'Un esemplare…', 'AURORA'], [9.7, 11.2, '…di pterodattilo dei mari.', 'AURORA'], [11.3, 15.2, 'Perché ha chiaramente delle ali, che si possono vedere.', 'AURORA'],
    [16.4, 21.8, 'E ancora oggi non si sa esattamente a che animale appartenga.', 'AURORA'], [22.3, 25.3, 'Non si sa nel senso che non lo sai tu, o non lo sa nessuno?', 'MEME'],
    [25.4, 26.4, 'No, non lo sa nessuno.', 'AURORA'], [26.5, 29.9, 'Io so cos’è: è lo pterodattilo dei mari.', 'AURORA'], [30.7, 32.4, 'Chiaro?', 'AURORA'], [33.1, 34.3, 'Evidente.', 'MEME'],
  ]},
];
const PteroS: React.FC<{dur: number}> = () => (
  <Parts ps={P_PTERO}>
    <Chip text="AURORA SPIEGA COSE · in esterna" col="#d81b60" />
  </Parts>
);
const PteroCard: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Burst a={NAVY} b="#163a63" speed={0.6} />
    <Prop3D kind="ptero" y={2.3} size={1.25} />
    <Sheet title="SCHEDA SCIENTIFICA" top={1000} col={PINK} step={44} rows={[['Nome', 'Pterodattilo dei mari', GOLD], ['Fonte', 'Aurora'], ['Verificato da', 'nessuno', RED], ['In realtà', 'è una balena', '#7ed957']]} />
  </AbsoluteFill>
);

/* ═════════ 6 · FAUNA E ARTIGIANATO ═════════ */
const P_GATTI: Part[] = [{c: 'gatto2', vol: 0.4}, {c: 'gatto3', vol: 0.4}];
const Gatti: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const b = cutLen('gatto2');
  return (
    <Parts ps={P_GATTI}>
      {f < b ? <Counter label="GATTI ACCAREZZATI" n={2} at={40} icon="🐈" /> : <Counter label="GATTI ACCAREZZATI" n={3} at={b + 40} icon="🐈" />}
      <Cap from={16} to={b - 6} y={1320} size={68}>Fauna locale: il gatto da cactus.</Cap>
      <Cap from={b + 16} y={1320} size={68}>E il gatto da marciapiede.</Cap>
    </Parts>
  );
};
const P_SOUV: Part[] = [
  {c: 'souv1', lines: [[0.6, 4.9, 'Noi ci stiamo facendo una domanda, da qualche giorno.', 'AURORA'], [5.0, 8.1, 'Perché di ogni dimensione ci sono…', 'AURORA'], [8.2, 11.3, '…e sono degli utensili di base: dei cavatappi.', 'AURORA']]},
  {c: 'souv2', lines: [[14.1, 16.1, 'Culi dappertutto.', 'AURORA'], [16.2, 19.1, 'Anche qua, guarda: anche calamite.', 'AURORA'], [19.2, 23.8, 'Non c’è censura. Ed è giusto.', 'AURORA']]},
];
const Souv: React.FC<{dur: number}> = () => (
  <Parts ps={P_SOUV}>
    <Chip text="ARTIGIANATO LOCALE · reportage" col="#6a1b9a" />
  </Parts>
);

/* ═════════ 7 · IL CASO DELL'ALBICOCCA ═════════ */
const ShowOrd2 = mkShow('ORDINA', 'ANTEPRIMA · il caso dell’albicocca', '#00897b', '#26a69a', 'apricot');
const ALB_T0 = 0; // secondi sorgente a inizio caso
const P_ALB1: Part[] = [
  {c: 'alb_a', lines: [[0.0, 2.5, 'Come si dice «albicocca»?', 'AURORA'], [2.7, 4.6, 'Albicocca… succo di frutta?', 'AURORA']]},
  {c: 'alb_b', lines: [[8.1, 10.2, '«Albicocca», sorry… aspetta un momento.', 'AURORA'], [10.3, 12.9, 'Guarda un po’ su Google.', 'AURORA']]},
  {c: 'alb_c', lines: [[15.9, 18.4, 'Dai, come si dice… tu cosa prendi?', 'AURORA'], [18.6, 20.8, 'Coca-Cola. Normale.', 'MEME']]},
];
const P_ALB2: Part[] = [
  {c: 'alb_d', lines: [[75.3, 78.4, 'Pesca? Ok… no, pesca no.', 'AURORA'], [78.5, 81.9, 'Cos’hai? Che succhi hai?', 'AURORA'], [83.6, 85.5, '«Bueno, te traigo la carta.»', 'CAMERIERE'], [86.2, 87.9, '«Y mira lo que te gusta.»', 'CAMERIERE']]},
  {c: 'alb_e', lines: [[89.2, 91.4, 'Non esiste l’albicocca, qua in Spagna?', 'AURORA'], [91.5, 93.4, 'Com’è possibile?', 'AURORA'], [94.3, 96.4, 'No ma adesso, sei serio?', 'AURORA'], [97.3, 98.8, 'Non esiste l’albicocca?', 'AURORA'], [98.9, 101.8, 'Secondo me non sanno cos’è l’albicocca.', 'AURORA']]},
  {c: 'alb_f', lines: [[104.2, 106.6, 'Ma scusa, di che paese è l’albicocca?', 'AURORA'], [106.7, 108.2, 'È di Cuneo.', 'MEME']]},
];
const P_ALB3: Part[] = [
  {c: 'alb_g', lines: [[110.8, 113.1, 'Chiedi a ChatGPT…', 'AURORA'], [113.2, 116.2, 'ChatGPT dice che si dice come hai detto tu.', 'MEME']]},
  {c: 'alb_h', lines: [[142.5, 144.4, '«Zumo de albaricoque».', 'MEME'], [144.5, 148.5, 'Infatti gliel’ho fatto vedere! Ma questo non sa cos’è.', 'AURORA']]},
];
const Timer: React.FC<{ps: Part[]; attempts: [number, number, string][]}> = ({ps, attempts}) => {
  const f = useCurrentFrame();
  // tempo reale del girato: parte corrente + posizione
  let a = 0, src = cutA(ps[0].c);
  for (const p of ps) { const l = cutLen(p.c); if (f < a + l) { src = cutA(p.c) + (f - a) / FPS; break; } a += l; src = cutA(p.c) + l / FPS; }
  const t = Math.max(0, src - ALB_T0), mm = Math.floor(t / 60), ss = Math.floor(t % 60);
  let cur: [number, number, string] | null = null;
  for (const at of attempts) if (f >= at[0]) cur = at;
  return (
    <>
      <div style={{position: 'absolute', left: 48, top: 240, background: 'rgba(10,12,24,.88)', border: `4px solid ${RED}`, borderRadius: 16, padding: '8px 22px 10px'}}>
        <div style={{fontFamily: F.black, fontSize: 24, color: '#fff', letterSpacing: 3}}>TEMPO DI ORDINAZIONE</div>
        <div style={{fontFamily: 'monospace', fontWeight: 800, fontSize: 74, color: RED, lineHeight: 1}}>{String(mm).padStart(2, '0')}:{String(ss).padStart(2, '0')}</div>
      </div>
      {cur ? (
        <div style={{position: 'absolute', right: 48, top: 240, width: 470, background: 'rgba(10,12,24,.88)', border: `4px solid ${GOLD}`, borderRadius: 16, padding: '8px 22px 12px', opacity: lerp(f, cur[0], cur[0] + 10)}}>
          <div style={{fontFamily: F.black, fontSize: 24, color: GOLD, letterSpacing: 3}}>TENTATIVO N° {cur[1]}</div>
          <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 38, color: '#fff', lineHeight: 1.15}}>{cur[2]}</div>
        </div>
      ) : null}
    </>
  );
};
const Alb1: React.FC<{dur: number}> = () => (
  <Parts ps={P_ALB1}>
    <Timer ps={P_ALB1} attempts={[[10, 1, 'Dirlo in italiano'], [pAt(P_ALB1, 1, 8.1), 2, 'Dirlo in italiano, più forte'], [pAt(P_ALB1, 1, 10.3), 3, 'Google']]} />
  </Parts>
);
const Alb2: React.FC<{dur: number}> = () => (
  <Parts ps={P_ALB2}>
    <Timer ps={P_ALB2} attempts={[[6, 4, 'Ripiegare sulla pesca'], [pAt(P_ALB2, 0, 83.6), 5, 'Farsi portare il menù'], [pAt(P_ALB2, 1, 89.2), 6, 'Negare l’evidenza'], [pAt(P_ALB2, 2, 104.2), 7, 'Geografia']]} />
  </Parts>
);
const AlbCard: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Burst a="#bf360c" b="#e65100" speed={0.6} />
    <Prop3D kind="apricot" y={2.3} size={1.15} />
    <Sheet title="ALBICOCCA · SCHEDA TECNICA" top={1020} col={GOLD} step={44} rows={[['In spagnolo', 'albaricoque', '#7ed957'], ['Origine reale', 'Asia centrale'], ['Origine secondo il tavolo', 'Cuneo', GOLD]]} />
  </AbsoluteFill>
);
const Alb3: React.FC<{dur: number}> = () => (
  <Parts ps={P_ALB3}>
    <Timer ps={P_ALB3} attempts={[[6, 8, 'Intelligenza artificiale'], [pAt(P_ALB3, 1, 142.5), 9, 'Mostrare il telefono al cameriere']]} />
  </Parts>
);
const AlbEnd: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Burst a="#00897b" b="#26a69a" speed={0.8} />
    <Prop3D kind="glass" y={2.4} size={1.1} />
    <Sheet title="ESITO DELL’ORDINAZIONE" top={1000} col={GOLD} step={44} rows={[['Durata', '2 min 28 s', RED], ['Tentativi', '9'], ['Tecnologie impiegate', 'Google, ChatGPT'], ['Succo all’albicocca', 'non pervenuto', RED]]} />
    <Cap from={200} y={1660} size={46} font={F.black} bg="#000">PROSSIMAMENTE · «Aurora ordina cose», l’episodio completo</Cap>
  </AbsoluteFill>
);

/* ═════════ 8 · IL RESOCONTO ═════════ */
const P_RES: Part[] = [
  {c: 'res1', lines: [[0.0, 2.6, 'Fammi un resoconto della giornata.', 'MEME'], [3.7, 5.1, 'No… bello.', 'AURORA'], [5.2, 8.5, 'Ho preso freddo a 200 km da Corralejo, di base.', 'AURORA'], [8.7, 10.5, 'E a 2000 km da casa.', 'MEME']]},
  {c: 'res2', lines: [[18.6, 20.8, 'È stata una bella esperienza.', 'AURORA'], [21.7, 24.4, 'Ho visto il pesce, i Bambini del Sole…', 'AURORA'], [25.2, 26.8, '…lo pterodattilo.', 'AURORA'], [26.9, 30.2, 'Però ci spareremo un tramonto, adesso, mostruoso.', 'AURORA']]},
];
const Res: React.FC<{dur: number}> = () => (
  <Parts ps={P_RES}>
    <Chip text="CONFERENZA STAMPA DI FINE MISSIONE" col={NAVY} />
    <Fact from={pAt(P_RES, 0, 6.1)} to={pAt(P_RES, 0, 6.1) + 110} said="200 km" real="120 km" />
    <Fact from={pAt(P_RES, 0, 9.4) + 30} to={pAt(P_RES, 1, 18.6) + 70} said="2000 km" real="circa 3000 km" />
  </Parts>
);
const Bilancio: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Burst a={NIGHT} b="#231a2e" speed={0.5} />
    <Prop3D kind="cat" y={2.5} size={1.1} />
    <Sheet title="BILANCIO DELLA SPEDIZIONE" top={900} step={40} rows={[['Chilometri (andata e ritorno)', '240'], ['Soste non programmate', '1'], ['Gatti accarezzati', '3', GOLD], ['Pterodattili identificati', '1', GOLD], ['Albicocche trovate', '0', RED], ['Anni di attesa di Aurora', '13', '#7ed957']]} />
  </AbsoluteFill>
);

/* ═════════ 9 · IL RITORNO ═════════ */
const P_RIT: Part[] = [{c: 'rit1', vol: 0.25}, {c: 'felice', lines: [[2.0, 2.8, 'La tua felicità?', 'AURORA'], [2.9, 4.6, 'Sono felice.', 'MEME']], vol: 0.9}, {c: 'guida', vol: 0.25}];
const Ritorno: React.FC<{dur: number}> = () => (
  <Parts ps={P_RIT}>
    <Stamp time="17:21" place="FV-2 · DIREZIONE NORD" to={cutLen('rit1')} />
    <Vignette amt={0.35} />
  </Parts>
);
const P_AER3: Part[] = [{c: 'aerei3', lines: [[3.3, 6.4, 'Fermiamoci a vedere gli aerei che partono.']], vol: 0.8}, {c: 'tram', vol: 0.25}];
const Aerei3: React.FC<{dur: number}> = () => (
  <Parts ps={P_AER3}><Vignette amt={0.4} /></Parts>
);
const MapBack: React.FC<{dur: number}> = ({dur}) => (
  <AbsoluteFill>
    <Route3D dur={dur} p0={1} p1={0} dusk wide pins={[{k: 'corralejo', at: dur - 90, col: PINK, sub: 'casa (per ora)'}]} />
    <Cap from={30} to={150} y={1560} size={60} font={F.black} bg="#000">E poi, tutto al contrario.</Cap>
  </AbsoluteFill>
);
const P_FINE: Part[] = [{c: 'fine', vol: 0.2}];
const Fine: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{opacity: lerp(f, 150, 200, 1, 0.25)}}><Parts ps={P_FINE} /></AbsoluteFill>
      <Vignette amt={0.5} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 760, textAlign: 'center', opacity: lerp(f, 40, 70), fontFamily: F.hand, fontSize: 92, color: '#fff', textShadow: '0 4px 30px rgba(0,0,0,.9)', lineHeight: 1.15, whiteSpace: 'pre-line'}}>Tredici anni dopo,{'\n'}ne valeva la pena.</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1100, textAlign: 'center', opacity: lerp(f, 170, 200), fontFamily: F.black, fontSize: 36, color: GOLD, letterSpacing: 8}}>LA GRANDE TRAVERSATA</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1170, textAlign: 'center', opacity: lerp(f, 190, 220), fontFamily: F.body, fontWeight: 700, fontSize: 36, color: '#fff', lineHeight: 1.6, whiteSpace: 'pre-line'}}>{'con AURORA e MEME\nFuerteventura · 26.12.2026\n\nProssimamente: «Aurora ordina cose»'}</div>
      <AbsoluteFill style={{background: '#000', opacity: lerp(f, dur - 30, dur - 4)}} />
    </AbsoluteFill>
  );
};

/* ═════════ SCALETTA ═════════ */
const P = (id: string, ps: Part[], Cmp: React.FC<{dur: number}>, x: Partial<ShotDef> = {}): ShotDef => ({id, dur: partsDur(ps), C: Cmp, audio: partsAudio(ps), sfx: [], ...x});
export const MORRO_SHOTS: ShotDef[] = [
  P('night', P_NIGHT, Night, {sfx: [[14, 'tick', 0.7], [90, 'pop', 0.7]]}),
  P('cristo', P_CRISTO, Cristo, {tin: 'flash', sfx: [[0, 'choir', 0.5]]}),
  P('spin', P_SPIN, Spin, {tin: 'cut', sfx: [[partsDur(P_SPIN) - 40, 'boom', 1], [partsDur(P_SPIN) - 38, 'impact', 0.8]]}),
  {id: 'title', dur: 210, tin: 'flash', C: Title, sfx: [[0, 'impact', 0.9], [26, 'boom', 1], [6, 'whoosh', 0.7]]},
  {id: 'map1', dur: 240, tin: 'iris', C: Map1, sfx: [[14, 'pop', 0.8], [60, 'pop', 0.8], [0, 'whoosh2', 0.5]]},
  P('dune', P_DUNE, Dune, {tin: 'whipL', mus: 0.6, sfx: [[0, 'whoosh', 0.6]]}),
  P('aerei', P_AEREI, Aerei, {tin: 'whipL', mus: 0.6, sfx: [[0, 'whoosh', 0.6], [cutLen('vulc') + 10, 'whoosh2', 0.6]]}),
  P('focus', P_FOCUS, Focus, {tin: 'cut', mus: 0.3, sfx: [[0, 'scratch', 0.6]]}),
  {id: 'map2', dur: 210, tin: 'zoom', C: Map2, sfx: [[40, 'pop', 0.8], [150, 'pop', 0.8], [152, 'news', 0.5]]},
  P('pipi', P_PIPI, Pipi, {tin: 'glitch', mus: 0.22, sfx: [[pAt(P_PIPI, 0, 2.4), 'ding', 0.7], [pAt(P_PIPI, 2, 33.2), 'boing', 0.9], [pAt(P_PIPI, 2, 37.2), 'pop', 0.8]]}),
  P('palme', P_PALME, Palme, {tin: 'whipR', mus: 0.4, sfx: [[0, 'whoosh', 0.6]]}),
  P('gloria', P_GLORIA, Gloria, {tin: 'cut', mus: 0.35}),
  {id: 'map3', dur: 270, tin: 'zoom', C: Map3, sfx: [[50, 'pop', 0.8], [190, 'pop', 0.9], [200, 'boom', 1], [202, 'ding', 0.8]]},
  P('arrivo', P_ARRIVO, Arrivo, {tin: 'flash', mus: 0.25}),
  {id: 'anni', dur: 270, tin: 'push', C: Anni, sfx: [[20, 'riser', 0.5], [110, 'boom', 0.9], [116, 'bell', 0.6]]},
  P('bimbi', P_BIMBI, Bimbi, {tin: 'whipL', sfx: [[0, 'whoosh', 0.6], [140, 'pop', 0.7]]}),
  {id: 'foto', dur: 200, tin: 'push', C: Foto, sfx: [[8, 'shutter', 0.8], [70, 'shutter', 0.8]]},
  {id: 'show1', dur: 135, tin: 'flash', C: ShowOrd1, sfx: [[0, 'impact', 0.8], [16, 'boom', 0.9]]},
  P('ord1', P_ORD1, Ord1, {tin: 'cut', mus: 0.3, sfx: [[pAt(P_ORD1, 0, 10.5), 'tick'], [pAt(P_ORD1, 0, 12.6), 'tick'], [pAt(P_ORD1, 0, 14.9), 'tick'], [pAt(P_ORD1, 0, 14.9) + 20, 'sad', 0.6]]}),
  P('gatto1', P_GATTO1, Gatto1, {tin: 'whipR', sfx: [[0, 'whoosh', 0.5], [40, 'ding', 0.8]]}),
  {id: 'ch4', dur: 120, tin: 'flash', C: Ch4, sfx: [[0, 'impact', 0.7]]},
  P('faro', P_FARO, Faro, {tin: 'fade', mus: 0.35}),
  {id: 'farocard', dur: 300, tin: 'fade', C: FaroCard, sfx: [[24, 'tick'], [58, 'tick'], [92, 'tick'], [94, 'sad', 0.5]]},
  P('spiaggia', P_SPIAGGIA, Spiaggia, {tin: 'fade', sfx: [[150, 'pop', 0.6]]}),
  {id: 'show2', dur: 135, tin: 'flash', C: ShowSpiega, sfx: [[0, 'impact', 0.8], [16, 'boom', 0.9]]},
  P('ptero', P_PTERO, PteroS, {tin: 'cut', mus: 0.25, sfx: [[pAt(P_PTERO, 1, 9.7), 'choir', 0.4], [pAt(P_PTERO, 1, 33.1), 'ding', 0.7]]}),
  {id: 'pterocard', dur: 330, tin: 'push', C: PteroCard, sfx: [[24, 'tick'], [68, 'tick'], [112, 'tick'], [156, 'tick'], [158, 'boing', 0.8]]},
  P('gatti', P_GATTI, Gatti, {tin: 'whipL', sfx: [[0, 'whoosh', 0.5], [40, 'ding', 0.8], [cutLen('gatto2') + 40, 'ding', 0.8]]}),
  P('souv', P_SOUV, Souv, {tin: 'whipR', mus: 0.3, sfx: [[0, 'whoosh', 0.5], [pAt(P_SOUV, 1, 14.1), 'boing', 0.7]]}),
  {id: 'show3', dur: 135, tin: 'flash', C: ShowOrd2, sfx: [[0, 'impact', 0.8], [16, 'boom', 0.9]]},
  P('alb1', P_ALB1, Alb1, {tin: 'cut', mus: 0.45, sfx: [[10, 'tick'], [pAt(P_ALB1, 1, 8.1), 'tick'], [pAt(P_ALB1, 1, 10.3), 'tick']]}),
  P('alb2', P_ALB2, Alb2, {tin: 'glitch', mus: 0.45, sfx: [[6, 'tick'], [pAt(P_ALB2, 0, 83.6), 'tick'], [pAt(P_ALB2, 1, 89.2), 'news', 0.5], [pAt(P_ALB2, 2, 106.7), 'boom', 0.9]]}),
  {id: 'albcard', dur: 290, tin: 'push', C: AlbCard, sfx: [[24, 'tick'], [68, 'tick'], [112, 'tick'], [114, 'boing', 0.8]]},
  P('alb3', P_ALB3, Alb3, {tin: 'cut', mus: 0.45, sfx: [[6, 'tick'], [pAt(P_ALB3, 1, 142.5), 'tick']]}),
  {id: 'albend', dur: 400, tin: 'push', C: AlbEnd, sfx: [[24, 'tick'], [68, 'tick'], [112, 'tick'], [156, 'tick'], [158, 'sad', 0.8], [200, 'pop', 0.7]]},
  P('res', P_RES, Res, {tin: 'fade', mus: 0.3, sfx: [[pAt(P_RES, 0, 6.1) + 30, 'scratch', 0.5], [pAt(P_RES, 0, 9.4) + 60, 'scratch', 0.5]]}),
  {id: 'bilancio', dur: 420, tin: 'push', C: Bilancio, sfx: [[24, 'tick'], [64, 'tick'], [104, 'tick'], [144, 'tick'], [184, 'tick'], [224, 'tick'], [226, 'bell', 0.6]]},
  P('ritorno', P_RIT, Ritorno, {tin: 'dip', mus: 0.75}),
  P('aerei3', P_AER3, Aerei3, {tin: 'fade', mus: 0.8}),
  {id: 'mapback', dur: 270, tin: 'fade', C: MapBack, sfx: [[180, 'pop', 0.6]]},
  {id: 'fine', dur: 330, tin: 'fade', C: Fine, audio: [{src: 'm/c_fine.mp4', from: 0, start: 0, len: cutLen('fine'), vol: 0.15}], sfx: []},
];
export const MORRO_MUSIC: MusicCue[] = [
  {src: 'a/sneaky.mp3', fromShot: 'night', toShot: 'spin', start: 0, vol: 0.5, fin: 10, fout: 4, cutEnd: 40},
  {src: 'a/traversata.mp3', fromShot: 'title', toShot: 'map3', start: 1.5, vol: 0.7, fin: 2, fout: 30},
  {src: 'a/spiaggia.mp3', fromShot: 'arrivo', toShot: 'foto', start: 24, vol: 0.65, fin: 14, fout: 16},
  {src: 'a/sigla.mp3', fromShot: 'show1', toShot: 'show1', start: 0, vol: 0.8, fin: 1, fout: 12},
  {src: 'a/rumba.mp3', fromShot: 'ord1', toShot: 'gatto1', start: 0, vol: 0.6, fin: 8, fout: 16},
  {src: 'a/spiaggia.mp3', fromShot: 'ch4', toShot: 'spiaggia', start: 60, vol: 0.65, fin: 10, fout: 20},
  {src: 'a/sigla.mp3', fromShot: 'show2', toShot: 'show2', start: 0, vol: 0.8, fin: 1, fout: 12},
  {src: 'a/epic.mp3', fromShot: 'ptero', toShot: 'pterocard', start: 0, vol: 0.6, fin: 10, fout: 24},
  {src: 'a/rumba.mp3', fromShot: 'gatti', toShot: 'souv', start: 40, vol: 0.6, fin: 8, fout: 16},
  {src: 'a/sigla.mp3', fromShot: 'show3', toShot: 'show3', start: 0, vol: 0.8, fin: 1, fout: 12},
  {src: 'a/indagine.mp3', fromShot: 'alb1', toShot: 'albend', start: 0, vol: 0.85, fin: 8, fout: 40},
  {src: 'a/rumba.mp3', fromShot: 'res', toShot: 'bilancio', start: 86, vol: 0.55, fin: 10, fout: 30},
  {src: 'a/tramonto.mp3', fromShot: 'ritorno', toShot: 'fine', start: 28, vol: 0.85, fin: 30, fout: 60},
];
export const Morro = makeMovie(MORRO_SHOTS, MORRO_MUSIC);
