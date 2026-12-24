// "Spedizione Lanzarote" — 24 dicembre: traghetto, Timanfaya e calima.
// NB: Freeze blocca al massimo all'ultimo frame della composizione (vedi nota in Santa.tsx).
import React from 'react';
import {AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Achievement, C, Cap, CastCard, Clip, F, FPS, Flash, NewsBar, Photo, Stamp, Sub, VHS, Vignette, W, Zoom, ease, lerp} from './kit';
import {makeMovie} from './Movie';
import {Lanza3D} from './lanza3d';
import type {AudioCue, MusicCue, ShotDef} from './shots';

const SAND = '#d9b98a', LAVA = '#b3261e', NIGHT = '#141018';

/** tempo a pezzi: [durata in frame, secondo sorgente iniziale, velocità (0 = fermo immagine)] */
type Seg = [number, number, number];
const segs = (list: Seg[]) => (f: number) => {
  let a = 0;
  for (const [len, t0, sp] of list) { if (f < a + len) return t0 + ((f - a) / FPS) * sp; a += len; }
  const l = list[list.length - 1]; return l[1] + (l[0] / FPS) * l[2];
};
const total = (list: Seg[]) => list.reduce((a, x) => a + x[0], 0);
/** audio dei pezzi a velocità 1 (voce normalizzata a/lv_<n>.m4a) */
const voice = (n: string, list: Seg[], vol = 1): AudioCue[] => {
  let a = 0; const out: AudioCue[] = [];
  for (const [len, t0, sp] of list) { if (sp === 1) out.push({src: `a/lv_${n}.m4a`, from: a, start: t0, len, vol}); a += len; }
  return out;
};
const raw = (n: string, start: number, len: number, vol = 0.4, from = 0): AudioCue => ({src: `l/${n}.mp4`, from, start, len, vol});
const L = (n: string) => `l/${n}.mp4`;

/* ───────── elementi grafici ───────── */
/** barra tipo videogioco */
const Meter: React.FC<{label: string; pct: number; col: string; y?: number; from?: number; unit?: string}> = ({label, pct, col, y = 330, from = 0, unit = '%'}) => {
  const f = useCurrentFrame();
  const a = lerp(f, from, from + 10, 0, 1, ease);
  const shake = pct > 85 ? Math.sin(f * 1.9) * 5 : 0;
  return (
    <div style={{position: 'absolute', left: 60, right: 60, top: y, opacity: a, transform: `translate(${shake}px, ${(1 - a) * -60}px)`}}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontFamily: F.black, color: '#fff', textShadow: '0 3px 10px #000, 0 0 3px #000'}}>
        <span style={{fontSize: 40, letterSpacing: 3}}>{label}</span>
        <span style={{fontSize: 64, color: col}}>{Math.round(pct)}{unit}</span>
      </div>
      <div style={{height: 34, background: 'rgba(0,0,0,.7)', border: '4px solid #fff', borderRadius: 20, overflow: 'hidden'}}>
        <div style={{width: `${Math.max(0, Math.min(100, pct))}%`, height: '100%', background: col}} />
      </div>
    </div>
  );
};
/** polvere in sovrimpressione: amt 0..1 */
const Dust: React.FC<{amt: number}> = ({amt}) => {
  const f = useCurrentFrame();
  if (amt <= 0) return null;
  return (
    <AbsoluteFill style={{pointerEvents: 'none', overflow: 'hidden'}}>
      <AbsoluteFill style={{background: SAND, opacity: amt * 0.3}} />
      {Array.from({length: 12}, (_, i) => {
        const sp = 9 + (i % 5) * 4;
        const x = ((i * 421 + f * sp) % 2600) - 1100;
        return <div key={i} style={{position: 'absolute', left: x, top: 100 + ((i * 173) % 1700), width: 1000, height: 90 + (i % 4) * 70, background: 'rgba(236,205,155,.55)', filter: 'blur(50px)', opacity: amt * 0.8}} />;
      })}
      {Array.from({length: 60}, (_, i) => {
        const sp = 26 + (i % 7) * 9;
        const x = ((i * 197 + f * sp) % 1400) - 160;
        return <div key={'p' + i} style={{position: 'absolute', left: x, top: ((i * 331) % 1920) + Math.sin(f / 6 + i) * 14, width: 30 + (i % 3) * 22, height: 4, borderRadius: 4, background: 'rgba(255,236,200,.8)', opacity: amt * 0.75}} />;
      })}
    </AbsoluteFill>
  );
};
/** etichetta con freccia che punta in (x,y) */
const Tag: React.FC<{x: number; y: number; from: number; to?: number; text: string; sub?: string; col?: string; side?: 'l' | 'r'}> = ({x, y, from, to = 9999, text, sub, col = C.sun, side = 'r'}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < from || f >= to) return null;
  const sp = spring({frame: f - from, fps, config: {damping: 12, stiffness: 180}});
  const dx = side === 'r' ? 1 : -1;
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `scale(${sp})`, transformOrigin: '0 0'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: 150, height: 6, background: col, transformOrigin: '0 50%', transform: `rotate(${side === 'r' ? 35 : 145}deg)`}} />
      <div style={{position: 'absolute', left: side === 'r' ? 110 : undefined, right: side === 'l' ? 110 : undefined, top: 70, whiteSpace: 'nowrap', textAlign: side === 'r' ? 'left' : 'right'}}>
        <div style={{display: 'inline-block', fontFamily: F.meme, fontSize: 58, color: '#000', background: col, padding: '2px 20px 0', transform: `rotate(${-2 * dx}deg)`}}>{text}</div>
        {sub ? <div><span style={{fontFamily: F.body, fontWeight: 800, fontSize: 32, color: '#fff', background: '#000', padding: '4px 14px'}}>{sub}</span></div> : null}
      </div>
    </div>
  );
};
/** cartello tappa */
const Tappa: React.FC<{n: number; name: string; sub: string; col?: string; to?: number}> = ({n, name, sub, col = C.sun, to = 75}) => {
  const f = useCurrentFrame();
  if (f >= to) return null;
  const a = lerp(f, 0, 10, 0, 1, ease) * lerp(f, to - 8, to, 1, 0);
  return (
    <div style={{position: 'absolute', left: 0, top: 300, transform: `translateX(${(1 - a) * -900}px)`}}>
      <div style={{background: col, color: '#000', fontFamily: F.black, fontSize: 40, padding: '6px 30px 6px 60px', display: 'inline-block', letterSpacing: 4}}>TAPPA {n} DI 4</div>
      <div style={{background: '#000', color: '#fff', fontFamily: F.meme, fontSize: 120, lineHeight: 1, padding: '10px 40px 4px 60px', textTransform: 'uppercase'}}>{name}</div>
      <div style={{background: 'rgba(0,0,0,.75)', color: col, fontFamily: F.body, fontWeight: 800, fontStyle: 'italic', fontSize: 42, padding: '6px 30px 8px 60px', display: 'inline-block'}}>{sub}</div>
    </div>
  );
};

/* ═════════ 1 · COLD OPEN (474) ═════════ */
const Cold: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const FZ = 81, RW = 234;
  if (f >= RW) {
    const l = f - RW;
    const reels: [string, number, number][] = [['514', 14, 9], ['491', 9, 9], ['474', 12, 9], ['462', 7, 9]];
    const cur = reels[Math.min(reels.length - 1, Math.floor(l / 9))], loc = l % 9;
    return (
      <AbsoluteFill style={{background: '#000'}}>
        <AbsoluteFill style={{filter: 'saturate(1.5) contrast(1.15)', transform: `translateX(${Math.sin(f * 2.3) * 8}px)`}}>
          <Clip src={L(cur[0])} t={() => Math.max(0, cur[1] - (loc / FPS) * 9)} />
        </AbsoluteFill>
        <VHS />
        <div style={{position: 'absolute', left: 70, top: 200, fontFamily: F.bebas, fontSize: 110, color: '#fff', textShadow: '5px 0 #f0f, -5px 0 #0ff'}}>◀◀ REW</div>
        <div style={{position: 'absolute', right: 70, top: 215, fontFamily: F.bebas, fontSize: 70, color: '#fff', textShadow: '4px 0 #f0f, -4px 0 #0ff'}}>{String(10 - Math.floor(l / 20)).padStart(2, '0')}:{String(50 - l).padStart(2, '0')}</div>
      </AbsoluteFill>
    );
  }
  const fz = f >= FZ;
  return (
    <AbsoluteFill>
      <Zoom sc={fz ? lerp(f, FZ, FZ + 8, 1, 2.1, ease) + (f - FZ) * 0.001 : 1} ox={56} oy={22} filter={fz ? 'grayscale(.85) contrast(1.15)' : undefined}>
        <Clip src={L('474')} t={segs([[FZ, 22.5, 1], [200, 25.2, 0]])} />
      </Zoom>
      {!fz ? <Stamp time="10:50" place="24 DIC · IN MEZZO AL MARE" /> : null}
      <Sub from={12} to={46}>Fatemi scendere!</Sub>
      <Sub from={51} to={FZ}>Che idea di merda.</Sub>
      <Flash at={FZ} len={6} />
      {fz ? <Vignette amt={0.6} /> : null}
      <Cap from={FZ + 8} to={150} y={1150} size={120} color={C.sun} anim="slam">Questa{'\n'}è Aurora.</Cap>
      <Cap from={150} to={206} y={1130} size={84}>L’idea della gita in barca{'\n'}era sua.</Cap>
      <Cap from={206} to={RW} y={1180} size={130} color={C.pink} anim="slam">Riavvolgiamo.</Cap>
      {fz && f < 206 ? <Tag x={470} y={560} from={FZ + 14} text="AURORA" sub="e la sua porta" /> : null}
    </AbsoluteFill>
  );
};

/* ═════════ 2 · TITOLO ═════════ */
const Title: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s1 = spring({frame: f - 6, fps, config: {damping: 11, stiffness: 160}});
  const s2 = spring({frame: f - 26, fps, config: {damping: 10, stiffness: 200}});
  return (
    <AbsoluteFill style={{background: NIGHT}}>
      <AbsoluteFill style={{filter: 'brightness(.5) saturate(1.3)', transform: `scale(${1.1 + f * 0.0012})`}}><Clip src={L('487')} t={segs([[dur, 9, 1]])} /></AbsoluteFill>
      <Dust amt={lerp(f, 60, dur, 0, 0.9)} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 440, textAlign: 'center', fontFamily: F.black, fontSize: 44, color: '#000', opacity: lerp(f, 0, 8)}}>
        <span style={{background: C.sun, padding: '6px 26px', letterSpacing: 6}}>24 DICEMBRE · VIGILIA</span>
      </div>
      <div style={{position: 'absolute', left: 40, right: 40, top: 540, textAlign: 'center', fontFamily: F.meme, fontSize: 150, lineHeight: 0.95, color: '#fff', transform: `scale(${0.3 + 0.7 * s1})`, opacity: Math.min(1, s1 * 2), textShadow: '0 10px 0 #000, 0 0 60px rgba(0,0,0,.8)'}}>SPEDIZIONE</div>
      <div style={{position: 'absolute', left: 20, right: 20, top: 700, textAlign: 'center', fontFamily: F.meme, fontSize: 205, lineHeight: 0.95, color: LAVA, WebkitTextStroke: '5px #fff', transform: `scale(${interpolate(s2, [0, 1], [3, 1])}) rotate(-3deg)`, opacity: Math.min(1, s2 * 2), textShadow: '0 12px 0 #000'}}>LANZAROTE</div>
      <Cap from={56} y={980} size={62} font={F.hand} color={C.sun} rot={-2}>cronaca di una catastrofe{'\n'}annunciata</Cap>
      <Cap from={92} y={1320} size={46} bg="#000" font={F.black}>mare mosso · vulcani · tempesta di sabbia</Cap>
      <Vignette amt={0.6} />
    </AbsoluteFill>
  );
};

/* ═════════ 3 · HOTEL (461) ═════════ */
const HOTEL: Seg[] = [[105, 0.3, 1], [189, 7.4, 1]];
const Hotel: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Clip src={L('461')} t={segs(HOTEL)} />
    <Stamp time="09:22" place="CORRALEJO · CAMPO BASE" to={100} />
    <Sub from={9} to={50}>Andiamo?</Sub>
    <Sub from={78} to={105}>Dove?</Sub>
    <Sub from={112} to={170}>A Lanzarote.</Sub>
    <Sub from={183} to={216}>Cosa c’è a Lanzarote?</Sub>
    <Sub from={219} to={290}>Non lo sappiamo. Lo scopriremo.</Sub>
    <Achievement from={226} to={292} title="PIANO DELLA GIORNATA" text="«Non lo sappiamo»" />
  </AbsoluteFill>
);

/* ═════════ 4 · BUS (462) ═════════ */
const BUS: Seg[] = [[228, 0.2, 1]];
const Bus: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Clip src={L('462')} t={segs(BUS)} />
      <Stamp time="09:55" place="BUS · CANARIE, 21°" to={90} />
      <Sub from={3} to={84} who="MEME">Questa è l’aria condizionata che io prendo.</Sub>
      <Sub from={111} to={152} who="AURORA" col={C.pink}>Ma non eravamo al caldo?</Sub>
      <Sub from={165} to={226} who="MEME">No no… caldo è un’altra cosa.</Sub>
      {f > 36 && f < 108 ? <Tag x={560} y={700} from={36} text="AURORA" sub="outfit: Siberia" col={C.pink} /> : null}
    </AbsoluteFill>
  );
};

/* ═════════ 5 · TRAVERSATA 3D ═════════ */
const Strait: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Lanza3D dur={dur} mode="ferry" />
      <Cap from={10} to={110} y={1330} size={96} anim="slam">25 minuti di mare.</Cap>
      <Cap from={110} to={dur - 10} y={1330} size={72} color={C.sun}>Cosa potrà mai{'\n'}andare storto.</Cap>
      <Meter label="OTTIMISMO DI AURORA" pct={lerp(f, 30, dur - 20, 100, 38)} col="#7ed957" y={1600} from={20} />
    </AbsoluteFill>
  );
};

/* ═════════ 6 · IMBARCO (464, 465) ═════════ */
const Board: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      {f < 66 ? <Clip src={L('464')} t={segs([[66, 1.2, 1.6]])} /> : <Clip src={L('465')} t={(x) => 1 + ((x - 66) / FPS) * 1.6} />}
      <Stamp time="10:16" place="PORTO DI CORRALEJO" />
      <Cap from={8} to={64} y={1300} size={100} anim="slam">Si sale.</Cap>
      <Cap from={72} y={1300} size={76} color={C.sun}>Ultimi passi{'\n'}da persona serena.</Cap>
    </AbsoluteFill>
  );
};

/* ═════════ 7 · LA MISSIONE (466) ═════════ */
const MISSION: Seg[] = [[234, 0, 1]];
const Mission: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const left = Math.max(0, 25 * 60 - Math.floor(f / 3));
  return (
    <AbsoluteFill>
      <Clip src={L('466')} t={segs(MISSION)} />
      <Sub from={50} to={112} who="AURORA" col={C.pink}>Qua la missione è sopravvivere, oggi.</Sub>
      <Sub from={192} to={232} who="AURORA" col={C.pink}>25 minuti.</Sub>
      <div style={{position: 'absolute', left: 60, top: 300, opacity: lerp(f, 60, 70), border: `5px solid ${C.red}`, background: 'rgba(0,0,0,.72)', padding: '14px 26px', transform: 'rotate(-2deg)'}}>
        <div style={{fontFamily: F.black, fontSize: 34, color: C.red, letterSpacing: 4}}>● MISSIONE</div>
        <div style={{fontFamily: F.meme, fontSize: 84, color: '#fff', lineHeight: 1}}>SOPRAVVIVERE</div>
        <div style={{fontFamily: F.bebas, fontSize: 110, color: C.sun, lineHeight: 1}}>{String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}</div>
      </div>
    </AbsoluteFill>
  );
};

/* ═════════ 8 · JACK SPARROW (472, 473) ═════════ */
const SPARROW: Seg[] = [[48, 1, 1], [105, 0, 1], [78, 3.45, 0]];
const Sparrow: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      {f < 48 ? <Clip src={L('472')} t={segs([[48, 1, 1]])} /> : <Clip src={L('473')} t={(x) => segs([[105, 0, 1], [78, 3.45, 0]])(x - 48)} />}
      <Cap from={4} to={48} y={420} size={84}>Nel frattempo, a poppa:</Cap>
      <Sub from={52} to={150} who="MEME">Sono il capitán Jack Sparrow.</Sub>
      <Flash at={153} len={5} max={0.7} />
      <CastCard from={153} to={231} name="MEME" role="capitano (autoproclamato)" lines={['Mal di mare: nessuno', 'Empatia: da verificare']} col={C.sun} />
    </AbsoluteFill>
  );
};

/* ═════════ 9 · PERPLESSA (471) ═════════ */
const PERP: Seg[] = [[96, 20.6, 1]];
const Perplessa: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Zoom sc={1.35} ox={45} oy={35}><Clip src={L('471')} t={segs(PERP)} /></Zoom>
    <Stamp time="10:47" place="MINUTO 4 DI 25" col={C.red} />
    <Sub from={38} to={90} who="MEME">È perplessa!</Sub>
    <Meter label="NAUSEA" pct={34} col={C.sun} y={1640} from={6} />
  </AbsoluteFill>
);

/* ═════════ 10 · LA PORTA (474) ═════════ */
const DOOR1: Seg[] = [[294, 0.5, 1]];
const Door1: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const z = lerp(f, 180, 192, 1, 1.9, ease);
  return (
    <AbsoluteFill>
      <Zoom sc={z} ox={44} oy={24}><Clip src={L('474')} t={segs(DOOR1)} /></Zoom>
      <Sub from={6} to={80} who="MEME">Se io sono il capitán Jack Sparrow…</Sub>
      <Sub from={82} to={176} who="MEME">…abbiamo una persona che la sta vivendo un po’ diversamente.</Sub>
      <Sub from={180} to={268} who="MEME">Ha deciso di aggrapparsi a una porta di sicurezza…</Sub>
      <Sub from={270} to={294} who="MEME">…e sta lì.</Sub>
      {f >= 196 ? <Tag x={600} y={520} from={196} text="PORTA DI SICUREZZA" sub="migliore amica dalle 10:47" col="#7ed957" side="l" /> : null}
      <Meter label="NAUSEA" pct={lerp(f, 0, 294, 40, 68)} col={C.sun} y={300} />
    </AbsoluteFill>
  );
};
const DOOR2: Seg[] = [[198, 12, 1], [27, 20.85, 1], [159, 22.7, 1]];
const Door2: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const last = f >= 225;
  const pct = lerp(f, 0, 225, 68, 92) + (last ? lerp(f, 225, 300, 0, 7) : 0);
  return (
    <AbsoluteFill>
      <Zoom sc={last ? lerp(f, 268, 276, 1.5, 2.1, ease) : 1.25} ox={last ? 56 : 44} oy={last ? 22 : 32}><Clip src={L('474')} t={segs(DOOR2)} /></Zoom>
      <Sub from={3} to={66} who="MEME">Oh no… a lei non le piace la barca. Aiuto.</Sub>
      <Sub from={69} to={122} who="MEME">Proprio, la barca non è il suo.</Sub>
      <Sub from={141} to={198} who="MEME">Datele un’isola a ’sta donna, poverina.</Sub>
      <Sub from={200} to={225} who="MEME">Non ce la fa più.</Sub>
      <Sub from={231} to={266}>Fatemi scendere!</Sub>
      <Sub from={270} to={302}>Che idea di merda.</Sub>
      <Sub from={306} to={338} who="MEME">Idea tua, amore mio.</Sub>
      <Sub from={340} to={384} who="MEME">Tu volevi fare questa esperienza.</Sub>
      <Meter label="NAUSEA" pct={pct} col={pct > 85 ? C.red : C.sun} y={300} />
      <Flash at={270} len={5} max={0.6} />
      <Cap from={306} y={560} size={96} color={C.sun} anim="slam" rot={-3}>Verbalizzato.</Cap>
    </AbsoluteFill>
  );
};

/* ═════════ 11 · GIRO DELL'ISOLA 3D (voce guida 475) ═════════ */
const ROUTE_DUR = 432;
const Route: React.FC<{dur: number}> = ({dur}) => (
  <AbsoluteFill>
    <Lanza3D dur={dur} mode="route" pins={[34, 96, 232, 348]} />
    <Cap from={4} to={70} y={1300} size={110} color="#7ed957" anim="slam">Terraferma!</Cap>
    <Cap from={76} to={dur - 60} y={1560} size={50} bg="#000" font={F.black}>4 tappe · 5 ore · 1 sopravvissuta</Cap>
    <Sub from={10} to={70} y={1420}>Il primo è l’aloe vera…</Sub>
    <Sub from={74} to={150} y={1420}>…poi il parco nazionale di Timanfaya, i vulcani…</Sub>
    <Sub from={212} to={290} y={1420}>…poi La Geria…</Sub>
    <Sub from={300} to={420} y={1420}>…e finalmente El Golfo, con la laguna verde.</Sub>
  </AbsoluteFill>
);

/* ═════════ 12 · ALOE (479, 478) ═════════ */
const ALOE: Seg[] = [[168, 0, 1]];
const Aloe: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Clip src={L('479')} t={segs(ALOE)} />
    <Tappa n={1} name="Aloe" sub="un’azienda. Con museo." col="#7ed957" to={70} />
    <Sub from={74} to={166} who="MEME">Siamo venuti a visitare un’azienda che fa aloe vera.</Sub>
  </AbsoluteFill>
);
const Cube: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Clip src={L('478')} t={segs([[108, 0.2, 1]])} />
    <Cap from={6} to={60} y={330} size={84}>Degustazione di aloe.</Cap>
    <Cap from={60} y={330} size={100} color="#7ed957" anim="slam">Sa di: pianta.</Cap>
  </AbsoluteFill>
);

/* ═════════ 13 · TIMANFAYA / MARTE (485, 491) ═════════ */
const MarsIn: React.FC<{dur: number}> = ({dur}) => (
  <AbsoluteFill>
    <Clip src={L('485')} t={segs([[dur, 13, 2.2]])} />
    <Tappa n={2} name="Timanfaya" sub="o Marte. Difficile dirlo." col={C.red} to={dur} />
    <Stamp time="12:20" place="MONTAÑAS DEL FUEGO" col={C.red} />
  </AbsoluteFill>
);
const WIND: Seg[] = [[294, 2.6, 1]];
const Wind: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Clip src={L('491')} t={segs(WIND)} />
    <Sub from={15} to={56} who="MEME">Dove siamo?</Sub>
    <Sub from={87} to={128} who="AURORA" col={C.pink}>Siamo a Lanzarote.</Sub>
    <Sub from={176} to={226} who="AURORA" col={C.pink}>…la valle marziana.</Sub>
    <Sub from={246} to={290} who="AURORA" col={C.pink}>Ce l’ho fatta.</Sub>
    <Meter label="VENTO" pct={lerp(60, 0, 1, 62, 62)} col={C.sea} y={300} unit=" km/h" from={30} />
    <Cap from={130} to={176} y={520} size={70} color={C.sun}>Capelli: ovunque.</Cap>
  </AbsoluteFill>
);

/* ═════════ 14 · SASSI, GEYSER, POLLO (489, 493, 495) ═════════ */
const STONES: Seg[] = [[138, 0, 1]];
const Stones: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Clip src={L('489')} t={segs(STONES)} />
    <Sub from={2} to={64} who="MEME">Queste non riesce a tenerle in mano…</Sub>
    <Sub from={64} to={120} who="MEME">…tanto sono calde. Senti?</Sub>
    <Cap from={70} y={330} size={66} bg={C.red} font={F.black}>SASSI BOLLENTI · omaggio della casa</Cap>
  </AbsoluteFill>
);
const Geyser: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Zoom sc={f >= 52 ? 1.5 + Math.sin(f * 2) * 0.01 : 1.5} ox={24} oy={40}><Clip src={L('493')} t={segs([[110, 17.6, 1]])} /></Zoom>
      <Cap from={4} to={50} y={1300} size={80}>Un secchio d’acqua{'\n'}nel buco.</Cap>
      <Flash at={52} len={6} max={0.7} />
      <Cap from={54} y={1300} size={150} color={C.sea} anim="slam">GEYSER.</Cap>
    </AbsoluteFill>
  );
};
const Pollo: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Clip src={L('495')} t={segs([[108, 4.6, 1]])} />
    <Cap from={6} to={56} y={1280} size={90}>Pollo cotto{'\n'}sul vulcano.</Cap>
    <Cap from={56} y={1300} size={120} color={C.sun} anim="slam">Giuro.</Cap>
    <Achievement from={40} to={104} title="FINORA" text="Tutto sotto controllo" />
  </AbsoluteFill>
);

/* ═════════ 15 · ARRIVA LA CALIMA ═════════ */
const Calima3D: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Lanza3D dur={dur} mode="calima" />
      <Cap from={6} to={62} y={330} size={84}>Poi è arrivata lei.</Cap>
      <Cap from={64} y={300} size={210} color={LAVA} anim="slam" outline={10}>CALIMA</Cap>
      {f >= 96 ? (
        <div style={{position: 'absolute', left: 70, right: 70, top: 560, opacity: lerp(f, 96, 106), background: 'rgba(0,0,0,.8)', borderLeft: `12px solid ${C.sand}`, padding: '18px 26px'}}>
          <div style={{fontFamily: F.body, fontStyle: 'italic', fontWeight: 400, fontSize: 36, color: C.sand}}>ca·lì·ma, s.f.</div>
          <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 44, color: '#fff', lineHeight: 1.25}}>Polvere del Sahara portata dal vento sulle Canarie. Consegna a domicilio, non richiesta.</div>
        </div>
      ) : null}
      <NewsBar from={120} to={dur} head="ALLERTA CALIMA SU LANZAROTE" ticker="Visibilità in calo · Turisti perplessi · Una donna chiede «ma è nebbia?» · Il Sahara: «prego» · " />
    </AbsoluteFill>
  );
};
const Vis: React.FC<{src: string; list: Seg[]; time: string; a: number; b: number; d0: number; d1: number; children?: React.ReactNode}> = ({src, list, time, a, b, d0, d1, children}) => {
  const f = useCurrentFrame();
  const n = total(list);
  const pct = lerp(f, 0, n, a, b);
  return (
    <AbsoluteFill>
      <Clip src={L(src)} t={segs(list)} />
      <Dust amt={lerp(f, 0, n, d0, d1)} />
      <Stamp time={time} place="TIMANFAYA" col={C.sand} />
      <Meter label="VISIBILITÀ" pct={pct} col={pct > 50 ? '#7ed957' : pct > 25 ? C.sun : C.red} y={330} />
      {children}
    </AbsoluteFill>
  );
};
const Cal1: React.FC<{dur: number}> = () => (
  <Vis src="501" list={[[120, 0.3, 1]]} time="13:27" a={78} b={60} d0={0} d1={0.25}>
    <Cap from={20} y={1320} size={84}>«È un po’ di foschia.»</Cap>
  </Vis>
);
const Cal2: React.FC<{dur: number}> = () => (
  <Vis src="505" list={[[160, 0.2, 1]]} time="13:32" a={60} b={31} d0={0.25} d1={0.6}>
    <Cap from={50} y={1320} size={84} color={C.sun}>«È tanta foschia.»</Cap>
  </Vis>
);
const CAL3: Seg[] = [[162, 7.5, 1]];
const Cal3: React.FC<{dur: number}> = () => (
  <Vis src="506" list={CAL3} time="13:36" a={31} b={12} d0={0.6} d1={1}>
    <Sub from={16} to={78}>No, è incredibile.</Sub>
    <Sub from={108} to={160}>Non ho mai visto una roba del genere.</Sub>
  </Vis>
);

/* ═════════ 16 · LA GERIA (511, 512, 514) ═════════ */
const GERIA: Seg[] = [[63, 0.5, 1], [111, 6.4, 1], [201, 14.3, 1]];
const Geria: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Clip src={L('511')} t={segs(GERIA)} />
      <Dust amt={0.45} />
      {f < 60 ? <Tappa n={3} name="La Geria" sub="vigneti nella cenere" col="#b06cff" to={60} /> : null}
      <Sub from={9} to={56}>Non ce la posso fare.</Sub>
      <Sub from={70} to={172}>Non so come siamo finiti in una vineria a Lanzarote.</Sub>
      <Sub from={180} to={262}>Se vedo una vigna…</Sub>
      <Sub from={262} to={318}>…potremmo essere tranquillamente in provincia di Pavia.</Sub>
      <Sub from={322} to={372}>O anche a Pino Torinese.</Sub>
      {f >= 268 ? (
        <div style={{position: 'absolute', left: 56, top: 190, transform: `rotate(-2deg) scale(${lerp(f, 268, 276, 0.6, 1, ease)})`, transformOrigin: '0 0'}}>
          <div style={{fontFamily: F.bebas, fontSize: 60, color: '#fff', background: '#000', padding: '0 18px', textDecoration: f >= 276 ? 'line-through' : 'none', textDecorationColor: C.red, display: 'inline-block'}}>LA GERIA, LANZAROTE</div>
          <div style={{fontFamily: F.bebas, fontSize: 84, color: '#000', background: C.sun, padding: '0 18px', display: 'table', marginTop: 6}}>{f >= 330 ? 'PINO TORINESE (TO)' : 'OLTREPÒ PAVESE (PV)'}</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
const BOMBE: Seg[] = [[357, 0, 1]];
const Bombe: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Clip src={L('512')} t={segs(BOMBE)} />
    <Dust amt={0.4} />
    <Sub from={2} to={76} who="MEME">La mia guida mi spiega le bombe di Lanzarote.</Sub>
    <Sub from={80} to={166} who="AURORA" col={C.pink}>No, dovresti spiegare tu le bombe di Lanzarote…</Sub>
    <Sub from={170} to={292} who="AURORA" col={C.pink}>…com’è andata un quarto d’ora fa nel cesso, eh?</Sub>
    <Sub from={300} to={356} who="MEME">Ah. QUELLE bombe di Lanzarote.</Sub>
    <Cap from={176} to={292} y={330} size={54} bg={C.red} font={F.black}>⚠ ATTIVITÀ VULCANICA RISERVATA</Cap>
    <Flash at={300} len={5} max={0.6} />
  </AbsoluteFill>
);
const MARTE: Seg[] = [[402, 0, 1], [39, 14.3, 1], [72, 18.2, 1], [48, 20.6, 0]];
const Marte: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Zoom sc={f >= 513 ? lerp(f, 513, 523, 1, 1.5, ease) : 1} ox={25} oy={38}><Clip src={L('514')} t={segs(MARTE)} /></Zoom>
      <Dust amt={0.5} />
      <Sub from={2} to={50} who="MEME">Senti, Aurora…</Sub>
      <Sub from={87} to={192} who="MEME">…come cazzo è che mi hai portato su Marte?</Sub>
      <Sub from={213} to={262} who="MEME">Non c’è nulla.</Sub>
      <Sub from={270} to={352} who="AURORA" col={C.pink}>Guarda bene… ci sono i marziani.</Sub>
      <Sub from={360} to={400} who="AURORA" col={C.pink}>Guarda i marziani!</Sub>
      <Sub from={408} to={441} who="MEME">Dove vai?</Sub>
      <Sub from={453} to={510} who="MEME">Ma mi lasci qua?</Sub>
      <Flash at={513} len={5} max={0.7} />
      <Cap from={516} y={1180} size={140} color={C.sun} anim="slam">Lo lascia lì.</Cap>
    </AbsoluteFill>
  );
};

/* ═════════ 17 · EL GOLFO (516, 520) ═════════ */
const Golfo: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Clip src={L('516')} t={segs([[126, 0.2, 1]])} />
    <Dust amt={0.55} />
    <Tappa n={4} name="El Golfo" sub="vista mare. Dicono." col={C.sea} to={70} />
    <Meter label="VISIBILITÀ" pct={12} col={C.red} y={1560} from={70} />
  </AbsoluteFill>
);
const Laguna: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Clip src={L('520')} t={segs([[156, 0.6, 1]])} />
      <Dust amt={0.5} />
      <Cap from={6} to={70} y={330} size={84}>La famosa laguna verde.</Cap>
      {f >= 70 ? <Tag x={500} y={1060} from={70} text="ECCOLA" sub="(quella macchiolina)" col="#7ed957" /> : null}
      <Cap from={100} y={1500} size={64} color={C.sun}>Ne è valsa la pena?{'\n'}Chiedete alla porta.</Cap>
    </AbsoluteFill>
  );
};

/* ═════════ 18 · RITORNO (3D + 521) ═════════ */
const Back3D: React.FC<{dur: number}> = ({dur}) => (
  <AbsoluteFill>
    <Lanza3D dur={dur} mode="ferry" back />
    <Dust amt={0.35} />
    <Cap from={8} y={1330} size={96} anim="slam">E adesso…{'\n'}il ritorno.</Cap>
    <Meter label="OTTIMISMO DI AURORA" pct={3} col={C.red} y={1640} from={20} />
  </AbsoluteFill>
);
const Ritorno: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Clip src={L('521')} t={segs([[180, 0.3, 1]])} />
    <Stamp time="16:33" place="STESSO MARE · PIÙ SABBIA" />
    <Cap from={20} to={100} y={420} size={84}>Altri 25 minuti.</Cap>
    <Cap from={100} y={420} size={76} color={C.sun}>Nessuna porta{'\n'}è stata risparmiata.</Cap>
  </AbsoluteFill>
);

/* ═════════ 19 · VERBALE ═════════ */
const Report: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const rows: [string, string, string?][] = [
    ['Minuti di traghetto', '50', C.sun], ['Porte di sicurezza abbracciate', '1', '#7ed957'], ['Jack Sparrow a bordo', '1 abusivo'],
    ['Visibilità media', '12%', C.red], ['Sabbia del Sahara ingerita', '2 etti'], ['Marziani avvistati', '0'], ['«È stata un’idea tua»', '1 volta', C.pink],
  ];
  const st = spring({frame: f - 232, fps, config: {damping: 11, stiffness: 220}});
  return (
    <AbsoluteFill style={{background: `radial-gradient(circle at 50% 30%, #4a2a1c 0%, ${NIGHT} 75%)`}}>
      <Dust amt={0.35} />
      <div style={{position: 'absolute', left: 60, right: 60, top: 230, textAlign: 'center'}}>
        <div style={{fontFamily: F.black, fontSize: 40, color: '#000', background: C.sun, display: 'inline-block', padding: '4px 22px', letterSpacing: 5}}>SPEDIZIONE LANZAROTE</div>
        <div style={{fontFamily: F.meme, fontSize: 150, color: '#fff', lineHeight: 1.05}}>VERBALE</div>
      </div>
      {rows.map(([k, v, col], i) => {
        const a = lerp(f, 20 + i * 26, 30 + i * 26, 0, 1, ease);
        return (
          <div key={i} style={{position: 'absolute', left: 70, right: 70, top: 560 + i * 118, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: '3px dashed rgba(255,255,255,.3)', paddingBottom: 8, opacity: a, transform: `translateX(${(1 - a) * -80}px)`}}>
            <span style={{fontFamily: F.body, fontWeight: 800, fontSize: 42, color: '#fff', whiteSpace: 'nowrap'}}>{k}</span>
            <span style={{fontFamily: F.meme, fontSize: 72, color: col ?? '#fff', whiteSpace: 'nowrap'}}>{v}</span>
          </div>
        );
      })}
      <div style={{position: 'absolute', left: 150, top: 1420, transform: `rotate(-7deg) scale(${interpolate(st, [0, 1], [3, 1])})`, opacity: Math.min(1, st * 2), border: `12px solid ${C.red}`, color: C.red, fontFamily: F.black, fontSize: 96, padding: '6px 36px', background: 'rgba(20,16,24,.85)', letterSpacing: 3, textAlign: 'center', lineHeight: 1.05}}>DA RIFARE</div>
      <Cap from={262} y={1680} size={60} font={F.hand} color={C.pink} rot={-2}>(lei: «mai più»)</Cap>
    </AbsoluteFill>
  );
};

/* ═════════ 20 · TITOLI DI CODA ═════════ */
const Credits: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const lines: [string, string][] = [['REGIA', 'Capitán Jack Sparrow'], ['PROTAGONISTA SUO MALGRADO', 'Aurora'], ['MIGLIORE ATTRICE NON PROTAGONISTA', 'La porta di sicurezza'], ['EFFETTI SPECIALI', 'Deserto del Sahara'], ['CATERING', 'Un vulcano']];
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Photo src="lp/IMG_0503.jpg" dur={dur} from={[1.05, 0, 0]} to={[1.2, -2, 0]} style={{filter: 'brightness(.45)'}} />
      <Dust amt={0.3} />
      {lines.map(([k, v], i) => {
        const a = lerp(f, 10 + i * 30, 22 + i * 30, 0, 1, ease) * lerp(f, 178, 190, 1, 0);
        return (
          <div key={i} style={{position: 'absolute', left: 60, right: 60, top: 330 + i * 210, textAlign: 'center', opacity: a, transform: `translateY(${(1 - a) * 30}px)`}}>
            <div style={{fontFamily: F.black, fontSize: 32, color: C.sun, letterSpacing: 5}}>{k}</div>
            <div style={{fontFamily: F.meme, fontSize: 84, color: '#fff', textTransform: 'uppercase', lineHeight: 1.1}}>{v}</div>
          </div>
        );
      })}
      <Cap from={192} y={700} size={130} color="#fff">Buon Natale</Cap>
      <Cap from={206} y={870} size={150} color={LAVA} anim="slam" outline={8}>da Marte.</Cap>
      <Cap from={236} y={1140} size={50} font={F.hand} color={C.sun}>Nessuna Aurora è stata abbandonata{'\n'}su un traghetto durante le riprese.</Cap>
      <AbsoluteFill style={{background: '#000', opacity: lerp(f, dur - 24, dur - 2)}} />
    </AbsoluteFill>
  );
};

/* ═════════ SCALETTA ═════════ */
export const LANZA_SHOTS: ShotDef[] = [
  {id: 'cold', dur: 270, C: Cold, mus: 0, audio: [{src: 'a/lv_474.m4a', from: 0, start: 22.5, len: 84, vol: 1}], sfx: [[81, 'scratch', 1], [89, 'boom', 0.9], [150, 'pop', 0.8], [206, 'boom', 0.8], [234, 'rewind', 0.9]]},
  {id: 'title', dur: 156, tin: 'flash', C: Title, sfx: [[0, 'impact', 0.9], [6, 'whoosh', 0.7], [26, 'boom', 1], [56, 'pop', 0.6]]},
  {id: 'hotel', dur: total(HOTEL), tin: 'whipL', C: Hotel, mus: 0.3, audio: voice('461', HOTEL), sfx: [[0, 'whoosh', 0.6], [226, 'ding', 0.7]]},
  {id: 'bus', dur: total(BUS), tin: 'whipR', C: Bus, mus: 0.3, audio: voice('462', BUS), sfx: [[0, 'whoosh', 0.6], [36, 'pop', 0.7]]},
  {id: 'strait', dur: 240, tin: 'iris', C: Strait, sfx: [[0, 'whoosh2', 0.6], [10, 'boom', 0.8], [110, 'pop', 0.7]]},
  {id: 'board', dur: 132, tin: 'whipL', C: Board, audio: [raw('464', 1.2, 66, 0.3), raw('465', 1, 66, 0.3, 66)], sfx: [[0, 'whoosh', 0.6], [8, 'boom', 0.8]]},
  {id: 'mission', dur: total(MISSION), tin: 'whipU', C: Mission, mus: 0.25, audio: voice('466', MISSION), sfx: [[0, 'whoosh', 0.5], [60, 'impact', 0.7], [192, 'tick'], [202, 'tick'], [212, 'tick']]},
  {id: 'sparrow', dur: total(SPARROW), tin: 'whipR', C: Sparrow, mus: 0.35, audio: [raw('472', 1, 48, 0.5), {src: 'a/lv_473.m4a', from: 48, start: 0, len: 105, vol: 1}], sfx: [[0, 'whoosh', 0.6], [153, 'boom', 1], [156, 'shutter', 0.8]]},
  {id: 'perplessa', dur: total(PERP), tin: 'zoom', C: Perplessa, mus: 0.3, audio: voice('471', PERP), sfx: [[0, 'whoosh2', 0.5]]},
  {id: 'door1', dur: total(DOOR1), tin: 'whipL', C: Door1, mus: 0.22, audio: voice('474', DOOR1), sfx: [[0, 'whoosh', 0.5], [180, 'whoosh2', 0.6], [196, 'pop', 0.8]]},
  {id: 'door2', dur: total(DOOR2), tin: 'cut', C: Door2, mus: 0.22, audio: voice('474', DOOR2), sfx: [[270, 'boom', 0.9], [306, 'impact', 0.8]]},
  {id: 'route', dur: ROUTE_DUR, tin: 'iris', C: Route, mus: 0.45, audio: [{src: 'a/lv_475.m4a', from: 10, start: 0, len: 414, vol: 0.9}], sfx: [[0, 'whoosh2', 0.6], [4, 'ding', 0.8], [34, 'pop', 0.9], [96, 'pop', 0.9], [232, 'pop', 0.9], [348, 'pop', 0.9]]},
  {id: 'aloe', dur: total(ALOE), tin: 'whipL', C: Aloe, mus: 0.3, audio: voice('479', ALOE), sfx: [[0, 'whoosh', 0.6]]},
  {id: 'cube', dur: 108, tin: 'cut', C: Cube, audio: [{src: 'a/lv_478.m4a', from: 0, start: 0.2, len: 108, vol: 0.5}], sfx: [[60, 'boom', 0.9]]},
  {id: 'marsin', dur: 96, tin: 'push', C: MarsIn, sfx: [[2, 'impact', 0.8]]},
  {id: 'wind', dur: total(WIND), tin: 'whipU', C: Wind, mus: 0.25, audio: voice('491', WIND), sfx: [[0, 'whoosh', 0.7], [130, 'pop', 0.6]]},
  {id: 'stones', dur: total(STONES), tin: 'whipL', C: Stones, mus: 0.3, audio: voice('489', STONES), sfx: [[0, 'whoosh', 0.6], [70, 'pop', 0.7]]},
  {id: 'geyser', dur: 110, tin: 'cut', C: Geyser, audio: [raw('493', 17.6, 110, 0.7)], sfx: [[24, 'riser', 0.5], [52, 'splash', 1], [54, 'boom', 1]]},
  {id: 'pollo', dur: 108, tin: 'whipR', C: Pollo, audio: [raw('495', 4.6, 108, 0.3)], sfx: [[0, 'whoosh', 0.6], [56, 'boom', 0.9], [40, 'ding', 0.6]]},
  {id: 'calima3d', dur: 240, tin: 'dip', C: Calima3D, sfx: [[64, 'impact', 1], [66, 'boom', 1], [120, 'news', 0.7]]},
  {id: 'cal1', dur: 120, tin: 'whipL', C: Cal1, audio: [raw('501', 0.3, 120, 0.5)], sfx: [[0, 'whoosh', 0.6]]},
  {id: 'cal2', dur: 160, tin: 'cut', C: Cal2, audio: [raw('505', 0.2, 160, 0.5)], sfx: [[50, 'pop', 0.7]]},
  {id: 'cal3', dur: total(CAL3), tin: 'cut', C: Cal3, mus: 0.3, audio: voice('506', CAL3), sfx: []},
  {id: 'geria', dur: total(GERIA), tin: 'whipL', C: Geria, mus: 0.22, audio: voice('511', GERIA), sfx: [[0, 'whoosh', 0.6], [268, 'pop', 0.8], [276, 'scratch', 0.6], [330, 'pop', 0.8]]},
  {id: 'bombe', dur: total(BOMBE), tin: 'whipR', C: Bombe, mus: 0.2, audio: voice('512', BOMBE), sfx: [[0, 'whoosh', 0.6], [300, 'boom', 0.9]]},
  {id: 'marte', dur: total(MARTE), tin: 'whipL', C: Marte, mus: 0.2, audio: voice('514', MARTE), sfx: [[0, 'whoosh', 0.6], [513, 'boom', 1], [516, 'sad', 0.8]]},
  {id: 'golfo', dur: 126, tin: 'push', C: Golfo, audio: [raw('516', 0.2, 126, 0.5)], sfx: [[2, 'impact', 0.7]]},
  {id: 'laguna', dur: 156, tin: 'cut', C: Laguna, audio: [raw('520', 0.6, 156, 0.4)], sfx: [[70, 'pop', 0.8]]},
  {id: 'back3d', dur: 150, tin: 'iris', C: Back3D, sfx: [[0, 'whoosh2', 0.6], [8, 'boom', 0.8]]},
  {id: 'ritorno', dur: 180, tin: 'whipL', C: Ritorno, audio: [raw('521', 0.3, 180, 0.45)], sfx: [[0, 'whoosh', 0.6], [100, 'pop', 0.7]]},
  {id: 'report', dur: 310, tin: 'fade', C: Report, sfx: [...[0, 1, 2, 3, 4, 5, 6].map((i) => [20 + i * 26, 'tick', 0.9] as [number, string, number]), [232, 'boom', 1], [234, 'impact', 0.8]]},
  {id: 'credits', dur: 300, tin: 'fade', C: Credits, sfx: [[206, 'boom', 0.8]]},
];

const SH_END = 104.2;
const tail = (ids: string[]) => ids.reduce((a, id) => a + (LANZA_SHOTS.find((x) => x.id === id)?.dur ?? 0), 0) / FPS;
export const LANZA_MUSIC: MusicCue[] = [
  {src: 'a/funk.mp3', fromShot: 'title', toShot: 'bus', start: 0, vol: 0.55, fin: 1, fout: 18},
  {src: 'a/shanty.mp3', fromShot: 'strait', toShot: 'door2', start: 0, vol: 0.6, fin: 8, fout: 20},
  {src: 'a/latin.mp3', fromShot: 'route', toShot: 'cube', start: 57.45, vol: 0.6, fin: 10, fout: 15},
  {src: 'a/epic.mp3', fromShot: 'marsin', toShot: 'pollo', start: 9.2, vol: 0.6, fin: 8, fout: 30},
  {src: 'a/calima.mp3', fromShot: 'calima3d', toShot: 'laguna', start: 4, vol: 0.68, fin: 12, fout: 25},
  {src: 'a/shanty.mp3', fromShot: 'back3d', toShot: 'credits', start: SH_END - tail(['back3d', 'ritorno', 'report', 'credits']) + 1.5, vol: 0.6, fin: 10, fout: 30},
];
export const Lanza = makeMovie(LANZA_SHOTS, LANZA_MUSIC);
