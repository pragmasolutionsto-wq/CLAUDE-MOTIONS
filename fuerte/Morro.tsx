// "Benvenuti al Sud" — 26 dicembre: da Corralejo a Morro Jable e ritorno.
// Seconda stesura: diario di viaggio. Niente schede inventate: solo girato, voci vere, orari e luoghi.
// Tre elementi grafici in tutto: Place (ora + luogo), Diary (una riga scritta a mano), Chap (titolo di capitolo sul girato).
import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, Cap, Clip, F, FPS, H, Sub, Vignette, W, Zoom, ease, lerp} from './kit';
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


/* ───────── grafica: tre elementi, sempre uguali ───────── */
const SH = '0 2px 18px rgba(0,0,0,.85), 0 0 4px rgba(0,0,0,.6)';
const fade = (f: number, from: number, to: number, d = 18) => lerp(f, from, from + d, 0, 1, ease) * lerp(f, to - d, to, 1, 0);
const Place: React.FC<{time?: string; place: string; from?: number; len?: number}> = ({time, place, from = 12, len = 130}) => {
  const f = useCurrentFrame();
  const to = from + len;
  if (f < from || f >= to) return null;
  const a = fade(f, from, to);
  return (
    <div style={{position: 'absolute', left: 64, top: 210, opacity: a, color: '#fff', textShadow: SH}}>
      <div style={{width: lerp(f, from, from + 26, 0, 120, ease), height: 4, background: '#fff', marginBottom: 14}} />
      {time ? <div style={{fontFamily: F.bebas, fontSize: 96, lineHeight: 0.95, letterSpacing: 4}}>{time}</div> : null}
      <div style={{fontFamily: F.body, fontWeight: 700, fontSize: 36, letterSpacing: 6, textTransform: 'uppercase'}}>{place}</div>
    </div>
  );
};
const Diary: React.FC<{children: string; from: number; len?: number; y?: number; size?: number}> = ({children, from, len = 120, y = 1240, size = 68}) => {
  const f = useCurrentFrame();
  const to = from + len;
  if (f < from || f >= to) return null;
  return <div style={{position: 'absolute', left: 70, right: 70, top: y, textAlign: 'center', opacity: fade(f, from, to), transform: `translateY(${lerp(f, from, from + 24, 14, 0, ease)}px)`, fontFamily: F.hand, fontSize: size, lineHeight: 1.2, color: '#fff', textShadow: SH, whiteSpace: 'pre-line'}}>{children}</div>;
};
const Chap: React.FC<{n: string; title: string; sub: string; from?: number; len?: number}> = ({n, title, sub, from = 10, len = 120}) => {
  const f = useCurrentFrame();
  const to = from + len;
  if (f < from || f >= to) return null;
  const a = fade(f, from, to, 22);
  return (
    <AbsoluteFill style={{opacity: a}}>
      <AbsoluteFill style={{background: 'rgba(0,0,0,.34)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 760, textAlign: 'center', color: '#fff', textShadow: SH}}>
        <div style={{fontFamily: F.body, fontWeight: 700, fontSize: 34, letterSpacing: 14}}>{n}</div>
        <div style={{width: lerp(f, from, from + 30, 0, 200, ease), height: 4, background: '#fff', margin: '22px auto 18px'}} />
        <div style={{fontFamily: F.bebas, fontSize: 170, lineHeight: 1, letterSpacing: lerp(f, from, to, 8, 16)}}>{title}</div>
        <div style={{fontFamily: F.hand, fontSize: 62, marginTop: 14}}>{sub}</div>
      </div>
    </AbsoluteFill>
  );
};
const Tag: React.FC<{text: string; from?: number; len?: number}> = ({text, from = 10, len = 150}) => {
  const f = useCurrentFrame();
  const to = from + len;
  if (f < from || f >= to) return null;
  return <div style={{position: 'absolute', left: 64, top: 220, opacity: fade(f, from, to), fontFamily: F.body, fontWeight: 800, fontSize: 32, letterSpacing: 5, color: '#fff', background: 'rgba(0,0,0,.55)', padding: '10px 20px', borderLeft: `8px solid ${PINK}`, textTransform: 'uppercase'}}>{text}</div>;
};

/* sigle da programma TV: "AURORA <verbo> COSE" */
const Burst: React.FC<{a: string; b: string; speed?: number}> = ({a, b, speed = 1}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: a, overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: W / 2 - 1600, top: H / 2 - 1600, width: 3200, height: 3200, background: `repeating-conic-gradient(${a} 0deg 10deg, ${b} 10deg 20deg)`, transform: `rotate(${f * 0.35 * speed}deg)`}} />
      <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, rgba(255,255,255,.2) 0%, rgba(255,255,255,0) 45%, rgba(0,0,0,.5) 100%)'}} />
    </AbsoluteFill>
  );
};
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
      <Prop3D kind={prop} y={2.3} size={1.12} />
      <div style={{...T, top: 1000, fontSize: 170, color: '#fff', transform: `scale(${s1})`}}>AURORA</div>
      <div style={{...T, top: 1160, fontSize: 210, color: GOLD, transform: `scale(${interpolate(s2, [0, 1], [2.6, 1])}) rotate(-3deg)`, opacity: Math.min(1, s2 * 2)}}>{verb}</div>
      <div style={{...T, top: 1370, fontSize: 170, color: '#fff', transform: `scale(${s3})`}}>COSE</div>
      <Cap from={44} y={1600} size={44} font={F.black} bg="#000">{sub}</Cap>
    </AbsoluteFill>
  );
};
const ShowOrd1 = mkShow('ORDINA', 'ANTEPRIMA · prossimamente l’episodio completo', '#00897b', '#26a69a', 'glass');
const ShowSpiega = mkShow('SPIEGA', 'PUNTATA LAMPO · in esterna', '#d81b60', '#ff6aa6', 'ptero');
const ShowOrd2 = mkShow('ORDINA', 'ANTEPRIMA · il caso dell’albicocca', '#00897b', '#26a69a', 'apricot');

/* logo del titolo: omaggio alla locandina, sole a raggi e scritta tonda */
const SudLogo: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sun = spring({frame: f - 6, fps, config: {damping: 13, stiffness: 90}});
  const t1 = spring({frame: f - 22, fps, config: {damping: 12, stiffness: 140}});
  const t2 = spring({frame: f - 36, fps, config: {damping: 9, stiffness: 170}});
  const ST: React.CSSProperties = {WebkitTextStroke: '14px #fff', paintOrder: 'stroke fill', fontFamily: F.meme, lineHeight: 1, textAlign: 'center', filter: 'drop-shadow(0 8px 14px rgba(0,0,0,.45))'};
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 480}}>
      <div style={{position: 'relative', width: 560, height: 300, margin: '0 auto', overflow: 'hidden'}}>
        <div style={{position: 'absolute', left: 0, top: 20 + (1 - sun) * 300, width: 560, height: 560, transform: `rotate(${f * 0.5}deg)`}}>
          {Array.from({length: 14}, (_, i) => <div key={i} style={{position: 'absolute', left: 262, top: 0, width: 36, height: 280, transformOrigin: '50% 100%', transform: `rotate(${i * (360 / 14)}deg)`}}><div style={{width: 36, height: 84, borderRadius: 18, background: '#ffc21a', border: '6px solid #fff'}} /></div>)}
          <div style={{position: 'absolute', left: 110, top: 110, width: 340, height: 340, borderRadius: 340, background: 'radial-gradient(circle at 40% 35%, #ffe45c, #ffb300)', border: '10px solid #fff'}} />
        </div>
      </div>
      <div style={{...ST, fontSize: 190, color: '#f39200', transform: `scale(${t1}) rotate(-3deg)`, marginTop: -20, letterSpacing: 2}}>Benvenuti</div>
      <div style={{...ST, fontSize: 300, color: '#e3211c', transform: `scale(${interpolate(t2, [0, 1], [2.4, 1])}) rotate(-3deg)`, opacity: Math.min(1, t2 * 2), marginTop: -30}}><span style={{fontSize: 170, color: '#f39200'}}>al </span>SUD</div>
    </div>
  );
};

/* ═════════ PROLOGO · la sveglia ═════════ */
const P_SVEGLIA: Part[] = [
  {c: 'night', vol: 0.5},
  {c: 'cristo', lines: [[10.6, 12.0, 'Il Cristo Redentore…', 'AURORA'], [12.1, 15.3, '…la Pietà.', 'AURORA']]},
  {c: 'spinoff', lines: [[1.7, 4.2, 'Uno spin-off.', 'AURORA']]},
];
const Sveglia: React.FC<{dur: number}> = () => (
  <Parts ps={P_SVEGLIA}>
    <Vignette amt={0.35} />
    <Place time="04:40" place="Corralejo" from={10} len={120} />
    <Diary from={30} len={110}>Aurora è già sveglia.</Diary>
    <Place time="08:32" place="Stessa stanza" from={cutLen('night') + 8} len={120} />
  </Parts>
);

/* ═════════ I · LA STRADA ═════════ */
const P_TITOLO: Part[] = [{c: 'dune', vol: 0.3}, {c: 'para', vol: 0.3}];
const Titolo: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const a = lerp(f, dur - 16, dur - 2, 1, 0);
  return (
    <Parts ps={P_TITOLO}>
      <AbsoluteFill style={{background: 'rgba(255,255,255,.18)', opacity: a}} />
      <AbsoluteFill style={{opacity: a}}>
        <SudLogo />
        <div style={{position: 'absolute', left: 0, right: 0, top: 1330, textAlign: 'center', color: '#fff', textShadow: SH, opacity: lerp(f, 60, 80)}}>
          <div style={{fontFamily: F.hand, fontSize: 64}}>un film di Aurora e Meme</div>
          <div style={{width: 220, height: 4, background: '#fff', margin: '22px auto'}} />
          <div style={{fontFamily: F.body, fontWeight: 700, fontSize: 30, letterSpacing: 3, whiteSpace: 'nowrap'}}>FUERTEVENTURA · DA CORRALEJO A MORRO JABLE</div>
          <div style={{fontFamily: F.body, fontWeight: 600, fontSize: 32, letterSpacing: 6, marginTop: 10}}>26 DICEMBRE</div>
        </div>
      </AbsoluteFill>
    </Parts>
  );
};
const Map1: React.FC<{dur: number}> = ({dur}) => (
  <Route3D dur={dur} p0={0} p1={STOPS.dune} wide pins={[{k: 'corralejo', at: 14, col: PINK, sub: 'partenza · 10:00'}, {k: 'morro', at: 60, col: GOLD, sub: '120 km più a sud'}]} />
);
const P_STRADA1: Part[] = [{c: 'vulc', vol: 0.3}, {c: 'citta', vol: 0.3}, {c: 'aerei', vol: 0.4}, {c: 'aerei2', vol: 0.4}];
const Strada1: React.FC<{dur: number}> = () => (
  <Parts ps={P_STRADA1}>
    <Place place="FV-1 · verso sud" from={12} len={120} />
    <Diary from={cutLen('vulc') + cutLen('citta') + 20} len={130}>Prima sosta: gli aerei che atterrano.</Diary>
  </Parts>
);
const P_FOCUS: Part[] = [{c: 'focus', lines: [[6.4, 8.0, 'L’iPhone non mette più a fuoco…', 'AURORA'], [8.1, 10.4, '…forse devo fare così.', 'AURORA']]}];
const Focus: React.FC<{dur: number}> = () => <Parts ps={P_FOCUS} />;
const Map2: React.FC<{dur: number}> = ({dur}) => (
  <Route3D dur={dur} p0={STOPS.dune} p1={STOPS.sosta} pins={[{k: 'aeroporto', at: 40, col: C.sea}]} />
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
      <Place time="10:45" place="Sosta lungo la FV-2" from={10} len={120} />
      {f >= s3 ? <div style={{position: 'absolute', left: 390, top: 1220, width: 440, height: 440, borderRadius: 440, background: 'rgba(245,197,66,.97)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 190, transform: `scale(${lerp(f, s3, s3 + 10, 0, 1, ease)})`}}>🌵</div> : null}
    </Parts>
  );
};
const P_STRADA2: Part[] = [{c: 'palme', lines: [[0.0, 1.9, 'La bella vegetazione…'], [2.1, 5.6, '…las palmas.']]}, {c: 'sota', vol: 0.3}, {c: 'gloria', lines: [[0.2, 3.6, 'Ultimi sassi prima della gloria.']]}];
const Strada2: React.FC<{dur: number}> = () => (
  <Parts ps={P_STRADA2}>
    <Place place="Sotavento" from={cutLen('palme') + 10} len={120} />
    <Diary from={cutLen('palme') + 24} len={120}>Dune fino al mare.</Diary>
  </Parts>
);
const Map3: React.FC<{dur: number}> = ({dur}) => (
  <Route3D dur={dur} p0={STOPS.sosta} p1={1} pins={[{k: 'sotavento', at: 40, col: C.sea}, {k: 'morro', at: dur - 80, col: GOLD, sub: 'arrivo · 11:31'}]} />
);

/* ═════════ II · MORRO JABLE ═════════ */
const P_ARRIVO: Part[] = [{c: 'ingresso', vol: 0.3}, {c: 'arrivo', lines: [[2.9, 5.2, 'Ahia! Ah, che mi son fatta!', 'AURORA'], [5.6, 7.6, 'Tredici anni dopo!', 'AURORA'], [7.8, 9.8, 'Vittoria!', 'AURORA']]}];
const Arrivo: React.FC<{dur: number}> = () => (
  <Parts ps={P_ARRIVO}>
    <Chap n="CAPITOLO DUE" title="MORRO JABLE" sub="tredici anni dopo" from={14} len={140} />
    <Place time="11:31" place="Morro Jable" from={cutLen('ingresso') + 8} len={110} />
  </Parts>
);
const P_STATUE: Part[] = [{c: 'statue', vol: 0.3}, {c: 'statue2', vol: 0.3}, {c: 'bimbi1', vol: 0.3}];
const Statue: React.FC<{dur: number}> = () => {
  const a = cutLen('statue'), b = a + cutLen('statue2');
  return (
    <Parts ps={P_STATUE}>
      <Tag text="I Bambini del Sole" from={10} len={150} />
      <Diary from={24} len={a - 30}>{'Guardano tutti il cielo.\nAspettano le astronavi dalle Pleiadi.'}</Diary>
      <Prop3D kind="ufo" x={-1.0} y={1.7} size={0.85} from={a + 6} to={b} />
      <Diary from={a + 50} len={b - a - 54} y={1320}>Eccone una.</Diary>
      <Diary from={b + 14} len={110}>A dicembre, col cappello di Natale.</Diary>
    </Parts>
  );
};
const Foto: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pics: [string, number, number, number][] = [['0668', 8, 80, -4], ['0505', 60, 460, 3]];
  return (
    <AbsoluteFill style={{background: '#1b1512'}}>
      <Img src={staticFile('mp/0497.jpg')} style={{position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(14px) brightness(.55)', transform: `scale(${1.15 + (f / dur) * 0.06})`}} />
      {pics.map(([n, at, x, r], i) => {
        const s = spring({frame: f - at, fps, config: {damping: 16, stiffness: 90}});
        return (
          <div key={n} style={{position: 'absolute', left: x, top: 240 + i * 740, width: 540, background: '#fff', padding: 18, transform: `rotate(${r}deg) translateY(${(1 - s) * 120}px)`, opacity: s, boxShadow: '0 20px 50px rgba(0,0,0,.6)'}}>
            <Img src={staticFile(`mp/${n}.jpg`)} style={{width: '100%', height: 640, objectFit: 'cover', display: 'block'}} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
const P_BAR: Part[] = [{c: 'ord1', lines: [[8.6, 10.5, 'Una Coca normale.', 'AURORA'], [10.8, 12.6, 'Una normale Coca.', 'AURORA'], [13.2, 14.9, 'Una Coca e un americano?'], [15.0, 16.4, 'Sì.', 'AURORA']]}, {c: 'gatto1', vol: 0.4}];
const Bar: React.FC<{dur: number}> = () => (
  <Parts ps={P_BAR}>
    <Diary from={cutLen('ord1') + 16} len={120}>Il primo gatto della giornata.</Diary>
  </Parts>
);

/* ═════════ III · IL MARE ═════════ */
const P_FARO: Part[] = [{c: 'faro', lines: [[1.4, 3.4, 'Un tuffo nel passato.', 'AURORA'], [3.5, 7.7, 'Sto pensando: perché devono esserci due fari?', 'AURORA'], [7.9, 10.6, 'Uno probabilmente è questo…', 'AURORA'], [10.7, 13.8, '…e l’altro non so se è quello di Jandía.', 'AURORA']]}];
const Faro: React.FC<{dur: number}> = () => (
  <Parts ps={P_FARO}><Place time="13:05" place="Verso il faro" from={10} len={110} /></Parts>
);
const P_MARE: Part[] = [{c: 'faro2', vol: 0.3}, {c: 'lettino', vol: 0.4}, {c: 'sabbia', vol: 0.4}, {c: 'torre', vol: 0.4}, {c: 'chiringuito', vol: 0.3}, {c: 'passerella', vol: 0}];
const Mare: React.FC<{dur: number}> = () => {
  const a = cutLen('faro2'), b = a + cutLen('lettino') + cutLen('sabbia');
  return (
    <Parts ps={P_MARE}>
      <Chap n="CAPITOLO TRE" title="IL MARE" sub="Playa del Matorral" from={14} len={120} />
      <Diary from={a + 20} len={130}>Vento, sole, quasi nessuno.</Diary>
      <Diary from={b + cutLen('torre') + 20} len={130}>Seduti davanti all’oceano.</Diary>
    </Parts>
  );
};
const P_PTERO: Part[] = [
  {c: 'ptero1', lines: [[0.0, 1.2, 'Spiegaci cos’è.', 'MEME']]},
  {c: 'ptero2', lines: [
    [6.7, 9.6, 'Un esemplare…', 'AURORA'], [9.7, 11.2, '…di pterodattilo dei mari.', 'AURORA'], [11.3, 15.2, 'Perché ha chiaramente delle ali, che si possono vedere.', 'AURORA'],
    [16.4, 21.8, 'E ancora oggi non si sa esattamente a che animale appartenga.', 'AURORA'], [22.3, 25.3, 'Non si sa nel senso che non lo sai tu, o non lo sa nessuno?', 'MEME'],
    [25.4, 26.4, 'No, non lo sa nessuno.', 'AURORA'], [26.5, 29.9, 'Io so cos’è: è lo pterodattilo dei mari.', 'AURORA'], [30.7, 32.4, 'Chiaro?', 'AURORA'], [33.1, 34.3, 'Evidente.', 'MEME'],
  ]},
];
const PteroS: React.FC<{dur: number}> = () => (
  <Parts ps={P_PTERO} />
);
const P_PAESE: Part[] = [
  {c: 'gatto2', vol: 0.4}, {c: 'gatto3', vol: 0.4},
  {c: 'souv1', lines: [[0.6, 4.9, 'Noi ci stiamo facendo una domanda, da qualche giorno.', 'AURORA'], [5.0, 8.1, 'Perché di ogni dimensione ci sono…', 'AURORA'], [8.2, 11.3, '…e sono degli utensili di base: dei cavatappi.', 'AURORA']]},
  {c: 'souv2', lines: [[14.1, 16.1, 'Culi dappertutto.', 'AURORA'], [16.2, 19.1, 'Anche qua, guarda: anche calamite.', 'AURORA'], [19.2, 23.8, 'Non c’è censura. Ed è giusto.', 'AURORA']]},
];
const Paese: React.FC<{dur: number}> = () => (
  <Parts ps={P_PAESE}>
    <Place place="In paese" from={10} len={110} />
    <Diary from={24} len={130}>Altri due gatti.</Diary>
  </Parts>
);
const P_ALB: Part[] = [
  {c: 'alb_a', lines: [[0.0, 2.5, 'Come si dice «albicocca»?', 'AURORA'], [2.7, 4.6, 'Albicocca… succo di frutta?', 'AURORA']]},
  {c: 'alb_b', lines: [[8.1, 10.2, '«Albicocca», sorry… aspetta un momento.', 'AURORA'], [10.3, 12.9, 'Guarda un po’ su Google.', 'AURORA']]},
  {c: 'alb_d', lines: [[75.3, 78.4, 'Pesca? Ok… no, pesca no.', 'AURORA'], [78.5, 81.9, 'Cos’hai? Che succhi hai?', 'AURORA'], [83.6, 85.5, '«Bueno, te traigo la carta.»'], [86.2, 87.9, '«Y mira lo que te gusta.»']]},
  {c: 'alb_e', lines: [[89.2, 91.4, 'Non esiste l’albicocca, qua in Spagna?', 'AURORA'], [91.5, 93.4, 'Com’è possibile?', 'AURORA'], [94.3, 96.4, 'No ma adesso, sei serio?', 'AURORA'], [97.3, 98.8, 'Non esiste l’albicocca?', 'AURORA'], [98.9, 101.8, 'Secondo me non sanno cos’è l’albicocca.', 'AURORA']]},
  {c: 'alb_f', lines: [[104.2, 106.6, 'Ma scusa, di che paese è l’albicocca?', 'AURORA'], [106.7, 108.2, 'È di Cuneo.', 'MEME']]},
  {c: 'alb_h', lines: [[142.5, 144.4, '«Zumo de albaricoque».', 'MEME'], [144.5, 148.5, 'Infatti gliel’ho fatto vedere! Ma questo non sa cos’è.', 'AURORA']]},
];
const Alb: React.FC<{dur: number}> = () => (
  <Parts ps={P_ALB}>
    <Place time="16:08" place="Ultimo bar prima di ripartire" from={10} len={120} />
  </Parts>
);
const P_RES: Part[] = [
  {c: 'res1', lines: [[0.0, 2.6, 'Fammi un resoconto della giornata.', 'MEME'], [3.7, 5.1, 'No… bello.', 'AURORA'], [5.2, 8.5, 'Ho preso freddo a 200 km da Corralejo, di base.', 'AURORA'], [8.7, 10.5, 'E a 2000 km da casa.', 'MEME']]},
  {c: 'res2', lines: [[18.6, 20.8, 'È stata una bella esperienza.', 'AURORA'], [21.7, 24.4, 'Ho visto il pesce, i Bambini del Sole…', 'AURORA'], [25.2, 26.8, '…lo pterodattilo.', 'AURORA'], [26.9, 30.2, 'Però ci spareremo un tramonto, adesso, mostruoso.', 'AURORA']]},
];
const Res: React.FC<{dur: number}> = () => <Parts ps={P_RES} />;

/* ═════════ IV · IL RITORNO ═════════ */
const P_RIT: Part[] = [{c: 'rit0', vol: 0.25}, {c: 'rit2', vol: 0.25}, {c: 'rit1', vol: 0.25}, {c: 'felice', lines: [[2.0, 2.8, 'La tua felicità?', 'AURORA'], [2.9, 4.6, 'Sono felice.', 'MEME']], vol: 0.9}, {c: 'guida', vol: 0.25}, {c: 'rit3', vol: 0.25}, {c: 'rit4', vol: 0.25}];
const Ritorno: React.FC<{dur: number}> = () => (
  <Parts ps={P_RIT}>
    <Chap n="CAPITOLO QUATTRO" title="IL RITORNO" sub="con il sole in faccia" from={14} len={130} />
    <Vignette amt={0.3} />
  </Parts>
);
const P_SERA: Part[] = [{c: 'aerei3', lines: [[3.3, 6.4, 'Fermiamoci a vedere gli aerei che partono.']], vol: 0.8}, {c: 'dusk1', vol: 0.25}, {c: 'tram', vol: 0.25}, {c: 'dusk2', vol: 0.25}];
const Sera: React.FC<{dur: number}> = () => (
  <Parts ps={P_SERA}>
    <Vignette amt={0.4} />
    <Diary from={cutLen('aerei3') + cutLen('dusk1') + 30} len={150}>{'La giornata è cominciata con gli aerei.\nFinisce con gli aerei.'}</Diary>
  </Parts>
);
const MapBack: React.FC<{dur: number}> = ({dur}) => (
  <Route3D dur={dur} p0={1} p1={0} dusk wide pins={[{k: 'corralejo', at: dur - 90, col: PINK}]} />
);
const P_FINE: Part[] = [{c: 'dusk3', vol: 0.2}, {c: 'fine', vol: 0.2}];
const Fine: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const t0 = cutLen('dusk3');
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{opacity: lerp(f, t0 + 150, t0 + 200, 1, 0.25)}}><Parts ps={P_FINE} /></AbsoluteFill>
      <Vignette amt={0.5} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 760, textAlign: 'center', opacity: lerp(f, t0 + 30, t0 + 60), fontFamily: F.hand, fontSize: 92, color: '#fff', textShadow: '0 4px 30px rgba(0,0,0,.9)', lineHeight: 1.15, whiteSpace: 'pre-line'}}>Tredici anni dopo,{'\n'}ne valeva la pena.</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1100, textAlign: 'center', opacity: lerp(f, t0 + 170, t0 + 200), fontFamily: F.bebas, fontSize: 60, color: '#fff', letterSpacing: 12}}>BENVENUTI AL SUD</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1190, textAlign: 'center', opacity: lerp(f, t0 + 190, t0 + 220), fontFamily: F.body, fontWeight: 600, fontSize: 34, color: '#fff', lineHeight: 1.6, whiteSpace: 'pre-line', letterSpacing: 2}}>{'Aurora e Meme\nFuerteventura · 26.12.2026\n\nProssimamente: «Aurora ordina cose»'}</div>
      <AbsoluteFill style={{background: '#000', opacity: lerp(f, dur - 30, dur - 4)}} />
    </AbsoluteFill>
  );
};

/* ═════════ SCALETTA ═════════ */
const P = (id: string, ps: Part[], Cmp: React.FC<{dur: number}>, x: Partial<ShotDef> = {}): ShotDef => ({id, dur: partsDur(ps), C: Cmp, audio: partsAudio(ps), sfx: [], ...x});
export const MORRO_SHOTS: ShotDef[] = [
  P('sveglia', P_SVEGLIA, Sveglia),
  P('titolo', P_TITOLO, Titolo, {tin: 'dip'}),
  {id: 'map1', dur: 210, tin: 'fade', C: Map1, sfx: []},
  P('strada1', P_STRADA1, Strada1, {tin: 'fade'}),
  P('focus', P_FOCUS, Focus, {tin: 'cut', mus: 0.3}),
  {id: 'map2', dur: 180, tin: 'fade', C: Map2, sfx: []},
  P('pipi', P_PIPI, Pipi, {tin: 'fade', mus: 0.22}),
  P('strada2', P_STRADA2, Strada2, {tin: 'fade', mus: 0.5}),
  {id: 'map3', dur: 240, tin: 'fade', C: Map3, sfx: []},
  P('arrivo', P_ARRIVO, Arrivo, {tin: 'fade', mus: 0.4}),
  P('statue', P_STATUE, Statue, {tin: 'fade', sfx: [[cutLen('statue') + 6, 'riser', 0.6], [cutLen('statue') + 58, 'choir', 0.5]]}),
  {id: 'foto', dur: 210, tin: 'fade', C: Foto, sfx: [[8, 'shutter', 0.5], [60, 'shutter', 0.5]]},
  {id: 'show1', dur: 135, tin: 'flash', C: ShowOrd1, sfx: [[0, 'impact', 0.7], [16, 'boom', 0.8]]},
  P('bar', P_BAR, Bar, {tin: 'cut', mus: 0.35}),
  P('faro', P_FARO, Faro, {tin: 'fade', mus: 0.35}),
  P('mare', P_MARE, Mare, {tin: 'fade'}),
  {id: 'show2', dur: 135, tin: 'flash', C: ShowSpiega, sfx: [[0, 'impact', 0.7], [16, 'boom', 0.8]]},
  P('ptero', P_PTERO, PteroS, {tin: 'cut', mus: 0.3}),
  P('paese', P_PAESE, Paese, {tin: 'fade', mus: 0.4}),
  {id: 'show3', dur: 135, tin: 'flash', C: ShowOrd2, sfx: [[0, 'impact', 0.7], [16, 'boom', 0.8]]},
  P('alb', P_ALB, Alb, {tin: 'cut', mus: 0.4}),
  P('res', P_RES, Res, {tin: 'fade', mus: 0.35}),
  P('ritorno', P_RIT, Ritorno, {tin: 'dip', mus: 0.75}),
  P('sera', P_SERA, Sera, {tin: 'fade', mus: 0.8}),
  {id: 'mapback', dur: 240, tin: 'fade', C: MapBack, sfx: []},
  {id: 'fine', dur: partsDur(P_FINE) + 150, tin: 'fade', C: Fine, audio: partsAudio(P_FINE, 0.15), sfx: []},
];
export const MORRO_MUSIC: MusicCue[] = [
  {src: 'a/chill.mp3', fromShot: 'sveglia', toShot: 'sveglia', start: 0, vol: 0.4, fin: 20, fout: 30},
  {src: 'a/traversata.mp3', fromShot: 'titolo', toShot: 'map3', start: 0, vol: 0.7, fin: 10, fout: 40},
  {src: 'a/spiaggia.mp3', fromShot: 'arrivo', toShot: 'foto', start: 24, vol: 0.65, fin: 20, fout: 30},
  {src: 'a/sigla.mp3', fromShot: 'show1', toShot: 'show1', start: 0, vol: 0.8, fin: 1, fout: 12},
  {src: 'a/rumba.mp3', fromShot: 'bar', toShot: 'bar', start: 0, vol: 0.5, fin: 15, fout: 30},
  {src: 'a/spiaggia.mp3', fromShot: 'faro', toShot: 'mare', start: 60, vol: 0.7, fin: 20, fout: 40},
  {src: 'a/sigla.mp3', fromShot: 'show2', toShot: 'show2', start: 0, vol: 0.8, fin: 1, fout: 12},
  {src: 'a/rumba.mp3', fromShot: 'ptero', toShot: 'paese', start: 40, vol: 0.5, fin: 20, fout: 30},
  {src: 'a/sigla.mp3', fromShot: 'show3', toShot: 'show3', start: 0, vol: 0.8, fin: 1, fout: 12},
  {src: 'a/indagine.mp3', fromShot: 'alb', toShot: 'alb', start: 0, vol: 0.7, fin: 15, fout: 40},
  {src: 'a/chill.mp3', fromShot: 'res', toShot: 'res', start: 20, vol: 0.45, fin: 20, fout: 40},
  {src: 'a/tramonto.mp3', fromShot: 'ritorno', toShot: 'fine', start: 6, vol: 0.85, fin: 30, fout: 60},
];
export const Morro = makeMovie(MORRO_SHOTS, MORRO_MUSIC);
