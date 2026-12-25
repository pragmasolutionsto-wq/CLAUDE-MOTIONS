// "Natale a Fuerteventura" — 25 dicembre: vento a El Cotillo, la saga dell'aquilone, le dune al tramonto.
// Non è in ordine cronologico: la saga si chiude prima, il film finisce sul cinque contro il sole.
// I clip delle ultime scene sono tagliati (640b, 634b, 630b): Freeze non regge frame sorgente oltre la fine della composizione.
import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, Cap, CastCard, Clip, F, FPS, Flash, H, Stamp, Sub, Vignette, W, Zoom, ease, lerp} from './kit';
import {makeMovie} from './Movie';
import {Kite3D} from './natale3d';
import type {AudioCue, MusicCue, ShotDef} from './shots';

const RED = '#c62828', GREEN = '#1b7a3e', GOLD = '#f5c542', NIGHT = '#141018', PINK = C.pink;
type Seg = [number, number, number];
const segs = (list: Seg[]) => (f: number) => {
  let a = 0;
  for (const [len, t0, sp] of list) { if (f < a + len) return t0 + ((f - a) / FPS) * sp; a += len; }
  const l = list[list.length - 1]; return l[1] + (l[0] / FPS) * l[2];
};
const total = (list: Seg[]) => list.reduce((a, x) => a + x[0], 0);
/** frame locale di un istante sorgente */
const at = (list: Seg[], sec: number) => {
  let a = 0;
  for (const [len, t0, sp] of list) { if (sp > 0 && sec >= t0 - 0.05 && sec <= t0 + (len / FPS) * sp + 0.05) return Math.round(a + ((sec - t0) / sp) * FPS); a += len; }
  return a;
};
const voice = (n: string, list: Seg[], vol = 1): AudioCue[] => {
  let a = 0; const out: AudioCue[] = [];
  for (const [len, t0, sp] of list) { if (sp === 1) out.push({src: `a/xv_${n}.m4a`, from: a, start: t0, len, vol}); a += len; }
  return out;
};
const X = (n: string) => `x/${n}.mp4`;
type Line = [number, number, string, string?];

/* ───────── grafica ───────── */
const Burst: React.FC<{a: string; b: string; speed?: number}> = ({a, b, speed = 1}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: a, overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: W / 2 - 1600, top: H / 2 - 1600, width: 3200, height: 3200, background: `repeating-conic-gradient(${a} 0deg 10deg, ${b} 10deg 20deg)`, transform: `rotate(${f * 0.5 * speed}deg)`}} />
      <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, rgba(255,255,255,.22) 0%, rgba(255,255,255,0) 45%, rgba(0,0,0,.45) 100%)'}} />
    </AbsoluteFill>
  );
};
const Meter: React.FC<{label: string; pct: number; col: string; y?: number; from?: number; unit?: string; val?: string}> = ({label, pct, col, y = 330, from = 0, unit = '%', val}) => {
  const f = useCurrentFrame();
  const a = lerp(f, from, from + 10, 0, 1, ease);
  const shake = pct > 85 ? Math.sin(f * 1.9) * 5 : 0;
  return (
    <div style={{position: 'absolute', left: 60, right: 60, top: y, opacity: a, transform: `translate(${shake}px, ${(1 - a) * -60}px)`}}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontFamily: F.black, color: '#fff', textShadow: '0 3px 10px #000, 0 0 3px #000'}}>
        <span style={{fontSize: 40, letterSpacing: 3}}>{label}</span>
        <span style={{fontSize: 64, color: col}}>{val ?? `${Math.round(pct)}${unit}`}</span>
      </div>
      <div style={{height: 34, background: 'rgba(0,0,0,.7)', border: '4px solid #fff', borderRadius: 20, overflow: 'hidden'}}><div style={{width: `${Math.max(0, Math.min(100, pct))}%`, height: '100%', background: col}} /></div>
    </div>
  );
};
/** tabellone tentativi/voli, in alto */
const Score: React.FC<{tries: number | string; flights: number | string; from?: number; y?: number}> = ({tries, flights, from = 0, y = 300}) => {
  const f = useCurrentFrame();
  if (f < from) return null;
  const a = lerp(f, from, from + 10, 0, 1, ease);
  const cell = (k: string, v: number | string, col: string) => (
    <div style={{background: 'rgba(0,0,0,.78)', border: `5px solid ${col}`, borderRadius: 16, padding: '4px 22px 8px', textAlign: 'center', minWidth: 210}}>
      <div style={{fontFamily: F.meme, fontSize: 92, color: col, lineHeight: 1}}>{v}</div>
      <div style={{fontFamily: F.black, fontSize: 26, color: '#fff', letterSpacing: 3}}>{k}</div>
    </div>
  );
  return <div style={{position: 'absolute', left: 50, top: y, display: 'flex', gap: 16, opacity: a, transform: `translateX(${(1 - a) * -300}px)`}}>{cell('TENTATIVI', tries, GOLD)}{cell('VOLI', flights, flights === 0 ? RED : '#7ed957')}</div>;
};
const Tag: React.FC<{x: number; y: number; from: number; to?: number; text: string; sub?: string; col?: string; side?: 'l' | 'r'}> = ({x, y, from, to = 9999, text, sub, col = GOLD, side = 'r'}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < from || f >= to) return null;
  const sp = spring({frame: f - from, fps, config: {damping: 12, stiffness: 180}});
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `scale(${sp})`, transformOrigin: '0 0'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: 130, height: 6, background: col, transformOrigin: '0 50%', transform: `rotate(${side === 'r' ? 35 : 145}deg)`}} />
      <div style={{position: 'absolute', left: side === 'r' ? 95 : undefined, right: side === 'l' ? 95 : undefined, top: 62, whiteSpace: 'nowrap', textAlign: side === 'r' ? 'left' : 'right'}}>
        <div style={{display: 'inline-block', fontFamily: F.meme, fontSize: 56, color: '#000', background: col, padding: '2px 18px 0'}}>{text}</div>
        {sub ? <div><span style={{fontFamily: F.body, fontWeight: 800, fontSize: 30, color: '#fff', background: '#000', padding: '4px 12px'}}>{sub}</span></div> : null}
      </div>
    </div>
  );
};
/** scena parlata generica */
const Talk: React.FC<{src: string; list: Seg[]; lines?: Line[]; children?: React.ReactNode; zoom?: number; ox?: number; oy?: number; filter?: string; suby?: number}> = ({src, list, lines = [], children, zoom = 1, ox = 50, oy = 50, filter, suby = 1470}) => (
  <AbsoluteFill style={{background: '#000'}}>
    <Zoom sc={zoom} ox={ox} oy={oy} filter={filter}><Clip src={X(src)} t={segs(list)} /></Zoom>
    {children}
    {lines.map(([a, b, txt, who], i) => <Sub key={i} from={at(list, a)} to={at(list, b)} who={who} col={who === 'AURORA' ? PINK : C.sun} y={suby}>{txt}</Sub>)}
  </AbsoluteFill>
);
const mkChap = (n: number, title: string, sub: string, a: string, b: string): React.FC<{dur: number}> => ({dur}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = spring({frame: f - 3, fps, config: {damping: 11, stiffness: 190}});
  return (
    <AbsoluteFill>
      <Burst a={a} b={b} speed={1.8} />
      <Kite3D dur={dur} size={0.55} cy={2.6} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 640, textAlign: 'center'}}><span style={{background: '#fff', color: '#000', fontFamily: F.black, fontSize: 44, padding: '6px 26px', letterSpacing: 8}}>CAPITOLO {n}</span></div>
      <div style={{position: 'absolute', left: 30, right: 30, top: 760, textAlign: 'center', fontFamily: F.meme, fontSize: 170, lineHeight: 1, color: '#fff', WebkitTextStroke: '10px #000', paintOrder: 'stroke fill', transform: `scale(${sp}) rotate(-3deg)`}}>{title}</div>
      <Cap from={10} y={1180} size={48} font={F.black} bg="#000">{sub}</Cap>
    </AbsoluteFill>
  );
};
/** fascia stile documentario */
const Doc: React.FC<{ep: string; title: string}> = ({ep, title}) => {
  const f = useCurrentFrame();
  const a = lerp(f, 6, 20, 0, 1, ease);
  return (
    <div style={{position: 'absolute', left: 0, top: 230, opacity: a, transform: `translateX(${(1 - a) * -200}px)`}}>
      <div style={{background: GOLD, color: '#000', fontFamily: F.black, fontSize: 28, padding: '6px 20px 6px 50px', letterSpacing: 5, display: 'inline-block'}}>I GRANDI DOCUMENTARI DELLE DUNE · {ep}</div>
      <div><span style={{background: 'rgba(0,0,0,.75)', color: '#fff', fontFamily: 'Georgia, serif', fontStyle: 'italic', fontSize: 54, padding: '6px 28px 10px 50px', display: 'inline-block'}}>{title}</span></div>
    </div>
  );
};

/* ═════════ APERTURA ═════════ */
const COLD_A: Seg[] = [[186, 3.4, 1]];
const COLD_B: Seg[] = [[87, 19.7, 1], [60, 22.6, 0]];
const Cold: React.FC<{dur: number}> = () => (
  <Talk src="385" list={COLD_A}>
    <Stamp time="12:04" place="25 DICEMBRE · FUERTEVENTURA" />
    <Cap from={20} to={110} y={1300} size={84}>Un uomo.{'\n'}Un aquilone.</Cap>
    <Cap from={112} y={1300} size={84} color={GOLD}>Un’isola famosa{'\n'}per il vento.</Cap>
  </Talk>
);
const Cold2: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  return (
    <Talk src="386" list={COLD_B} lines={[[20.0, 22.5, 'Questa è la rubrica dell’attività fallita.', 'AURORA']]} filter={f >= 87 ? 'grayscale(.9) contrast(1.15)' : undefined}>
      <Flash at={87} len={6} />
      <Cap from={92} y={600} size={130} color={RED} anim="slam" outline={8}>FALLITA.</Cap>
    </Talk>
  );
};
const Title: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s1 = spring({frame: f - 6, fps, config: {damping: 11, stiffness: 160}});
  const s2 = spring({frame: f - 24, fps, config: {damping: 10, stiffness: 200}});
  return (
    <AbsoluteFill>
      <Burst a="#1565c0" b="#1e88e5" speed={1.2} />
      <Kite3D dur={dur} crash={118} size={0.8} cy={2.5} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 800, textAlign: 'center', fontFamily: F.meme, fontSize: 170, color: '#fff', WebkitTextStroke: '8px #000', paintOrder: 'stroke fill', transform: `scale(${0.3 + 0.7 * s1})`, opacity: Math.min(1, s1 * 2), lineHeight: 1}}>NATALE A</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 960, textAlign: 'center', fontFamily: F.meme, fontSize: 230, color: GOLD, WebkitTextStroke: '10px #000', paintOrder: 'stroke fill', transform: `scale(${interpolate(s2, [0, 1], [3, 1])}) rotate(-3deg)`, opacity: Math.min(1, s2 * 2), lineHeight: 1}}>FUERTE</div>
      <Cap from={50} y={1240} size={56} font={F.black} bg="#000">un uomo · un aquilone · troppo vento</Cap>
      <Cap from={84} y={1380} size={58} font={F.hand} color="#fff" rot={-2}>con la partecipazione di Marco e Federica{'\n'}(da Novara, con pazienza)</Cap>
    </AbsoluteFill>
  );
};

/* ═════════ CAP. 1 · IL VENTO ═════════ */
const Ch1 = mkChap(1, 'IL VENTO', 'El Cotillo · mattina di Natale', '#00838f', '#26a5b0');
const MALD: Seg[] = [[84, 10.5, 1]];
const Maldive: React.FC<{dur: number}> = () => (
  <Talk src="526" list={MALD} lines={[[11.4, 13.0, '…come alle Maldive.', 'AURORA']]}>
    <Stamp time="11:15" place="EL COTILLO · LA CONCHA" />
    <Tag x={940} y={290} from={30} text="MALDIVE" sub="con 60 km/h di vento" col="#7ed957" side="l" />
  </Talk>
);
const Blown: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Clip src={X('525')} t={segs([[96, 2.4, 1]])} />
      <Cap from={4} to={50} y={420} size={84}>Le Maldive, però:</Cap>
      <Meter label="VENTO" pct={lerp(f, 0, 90, 40, 96)} col={C.sea} y={300} val={`${Math.round(lerp(f, 0, 90, 28, 64))} km/h`} from={50} />
    </AbsoluteFill>
  );
};
const TEMP: Seg[] = [[129, 0, 1], [96, 4.3, 1.5]];
const Tempesta: React.FC<{dur: number}> = () => (
  <Talk src="529" list={TEMP} lines={[[0.05, 1.5, 'Tempesta di vento…', 'MEME'], [1.6, 4.2, '…poche difficoltà.', 'MEME']]}>
    <Tag x={470} y={1090} from={132} text="AURORA" sub="assetto aerodinamico" col={PINK} />
  </Talk>
);
const Walk2: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Clip src={X('530')} t={segs([[150, 0.3, 1.2]])} />
    <Cap from={10} to={80} y={420} size={76}>Piega consigliata: 45°.</Cap>
    <Cap from={80} y={420} size={76} color={GOLD}>Capelli: fate voi.</Cap>
  </AbsoluteFill>
);
const Arma: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Clip src={X('531')} t={segs([[105, 0.2, 1], [75, 3.7, 0]])} />
      <Flash at={105} len={5} max={0.7} />
      {f >= 105 ? <Vignette amt={0.5} /> : null}
      <CastCard from={105} to={180} name="MEME" role="pilota (aspirante)" lines={['Dotazione: 1 aquilone, incartato', 'Esperienza di volo: nessuna']} col={GOLD} />
      {f < 105 ? <Tag x={470} y={1000} from={30} text="L’AQUILONE" sub="ancora nella confezione" col={RED} /> : null}
    </AbsoluteFill>
  );
};
const COT: Seg[] = [[96, 2.0, 1]];
const Cotillo: React.FC<{dur: number}> = () => (
  <Talk src="532" list={COT} lines={[[2.9, 4.6, 'Natale dal Cotillo!', 'MEME']]}>
    <Cap from={54} y={330} size={70} color="#fff" bg={RED} font={F.black}>🎄 BUON NATALE (a 64 km/h)</Cap>
  </Talk>
);
const Rocks: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Clip src={X('533')} t={segs([[96, 0.2, 1]])} />
    <Stamp time="11:52" place="VERSO IL CAMPO DI VOLO" />
    <Cap from={20} y={1320} size={84}>Si va a fare la storia.</Cap>
  </AbsoluteFill>
);

/* ═════════ CAP. 2 · LA SAGA ═════════ */
const Ch2 = mkChap(2, 'LA SAGA', 'primo atto · «quanto vuoi che sia difficile»', RED, '#e04a4a');
const Try1: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Zoom sc={1.5} ox={50} oy={33}><Clip src={X('384')} t={segs([[168, 0.4, 1]])} /></Zoom>
    <Score tries={1} flights={0} />
    <Cap from={8} to={70} y={1320} size={84}>Tentativo n° 1.</Cap>
    <Cap from={110} y={1320} size={100} color={RED} anim="slam">Giù.</Cap>
  </AbsoluteFill>
);
const UNICO: Seg[] = [[126, 0, 1], [162, 7.0, 1]];
const Unico: React.FC<{dur: number}> = () => (
  <Talk src="387" list={UNICO} zoom={1.4} ox={50} oy={55} lines={[[0.1, 2.2, 'L’unico che non riesce a far volare…', 'AURORA'], [2.2, 4.1, '…un aquilone a Fuerteventura.', 'AURORA'], [7.2, 9.8, 'Tra un po’ volo io. Voliamo tutti.', 'AURORA'], [9.9, 12.3, 'Ma l’aquilone no.', 'AURORA']]}>
    <Score tries={4} flights={0} />
  </Talk>
);
const Replay: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Zoom sc={1.5} ox={55} oy={38}><Clip src={X('385')} t={segs([[150, 6.6, 0.55]])} /></Zoom>
      <AbsoluteFill style={{border: '14px solid #fff', boxSizing: 'border-box', opacity: 0.85}} />
      <div style={{position: 'absolute', left: 60, top: 300, fontFamily: F.black, fontSize: 60, color: '#fff', background: RED, padding: '4px 22px', opacity: f % 24 < 16 ? 1 : 0.3, letterSpacing: 4}}>● REPLAY</div>
      <Cap from={20} to={90} y={1340} size={70}>Analisi al rallentatore:</Cap>
      <Cap from={90} y={1340} size={84} color={GOLD}>sì, cade proprio così.</Cap>
    </AbsoluteFill>
  );
};
const GONIO: Seg[] = [[342, 2.8, 1]];
const Gonio: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const items: [number, string, boolean][] = [[3.1, 'Cambiare location', true], [4.5, 'Preparazione', true], [6.1, 'Coordinamento', true], [8.3, 'Goniometro', true], [12.1, 'Volo', false]];
  return (
    <Talk src="413" list={GONIO} lines={[[3.1, 4.4, 'Cambiare location…', 'AURORA'], [4.5, 6.0, '…preparazione…', 'AURORA'], [6.1, 7.6, '…coordinamento…', 'AURORA'], [8.3, 9.0, '…goniometro…', 'AURORA'], [9.1, 9.9, 'Vai!', 'AURORA'], [12.0, 13.7, 'Non ci siamo ancora.', 'AURORA']]}>
      <div style={{position: 'absolute', left: 50, top: 290, background: 'rgba(0,0,0,.78)', border: `5px solid ${GOLD}`, borderRadius: 16, padding: '14px 26px 16px'}}>
        <div style={{fontFamily: F.black, fontSize: 30, color: GOLD, letterSpacing: 4, marginBottom: 6}}>PROTOCOLLO DI LANCIO</div>
        {items.map(([t, label, ok], i) => {
          const on = f >= at(GONIO, t);
          return <div key={i} style={{fontFamily: F.body, fontWeight: 800, fontSize: 42, color: on ? (ok ? '#7ed957' : RED) : 'rgba(255,255,255,.45)', lineHeight: 1.3}}>{on ? (ok ? '✔' : '✘') : '☐'} {label}</div>;
        })}
      </div>
    </Talk>
  );
};
const DUE: Seg[] = [[66, 0.5, 1]];
const DueOre: React.FC<{dur: number}> = () => (
  <Talk src="421" list={DUE} lines={[[0.8, 2.4, 'Due ore dopo.', 'AURORA']]}>
    <Cap from={10} y={700} size={150} color="#fff" anim="slam" outline={8}>DUE ORE{'\n'}DOPO</Cap>
  </Talk>
);
const GIUSTO: Seg[] = [[186, 3.3, 1]];
const Giusto: React.FC<{dur: number}> = () => (
  <Talk src="423" list={GIUSTO} zoom={1.3} ox={45} oy={45} lines={[[5.1, 6.4, 'Tutto giusto.', 'AURORA']]}>
    <Score tries={23} flights={0} />
    <Cap from={150} y={1280} size={90} color={RED} anim="slam">(No.)</Cap>
  </Talk>
);
const Bilancio: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Burst a={NIGHT} b="#231a2e" speed={0.6} />
      <Kite3D dur={dur} crash={30} size={0.7} cy={2.3} />
      <Cap from={0} y={300} size={70} font={F.black} bg={RED}>BILANCIO DEL MATTINO</Cap>
      <div style={{position: 'absolute', left: 90, right: 90, top: 1080}}>
        {[['Tentativi', '23', GOLD], ['Voli', '0', RED], ['Goniometri consultati', '1', '#fff'], ['Morale', 'alto (immotivato)', '#7ed957']].map(([k, v, col], i) => {
          const a = lerp(f, 30 + i * 14, 40 + i * 14, 0, 1, ease);
          return <div key={i} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: '3px dashed rgba(255,255,255,.3)', padding: '6px 0', opacity: a}}><span style={{fontFamily: F.body, fontWeight: 800, fontSize: 42, color: '#fff'}}>{k}</span><span style={{fontFamily: F.meme, fontSize: 66, color: col}}>{v}</span></div>;
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ═════════ INTERMEZZO ═════════ */
const Pool: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Clip src={X('542')} t={segs([[156, 0.2, 1]])} />
    <Stamp time="14:44" place="RITIRO STRATEGICO" />
    <Cap from={50} to={110} y={1300} size={76}>Il pilota riflette.</Cap>
    <Cap from={110} y={1300} size={76} color={PINK}>La copilota: spenta.</Cap>
  </AbsoluteFill>
);
const BAN: Seg[] = [[150, 0.6, 1]];
const Banana: React.FC<{dur: number}> = () => (
  <Talk src="553" list={BAN} lines={[[0.9, 2.2, 'Vuoi la banana?', 'MEME'], [3.8, 4.6, 'Sì!', 'AURORA']]}>
    <Stamp time="16:48" place="CORRALEJO" />
  </Talk>
);

/* ═════════ CAP. 3 · LE DUNE ═════════ */
const Ch3 = mkChap(3, 'LE DUNE', 'arrivano i rinforzi da Novara', '#e65100', '#fb8c00');
const Car: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Clip src={X('554')} t={segs([[126, 3.6, 1]])} />
    <Stamp time="17:16" place="DIREZIONE DUNE DI CORRALEJO" />
    <Cap from={30} y={1320} size={76}>Ultima ora di luce.{'\n'}Ultima occasione.</Cap>
  </AbsoluteFill>
);
const Novara: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Clip src={X('555')} t={segs([[165, 15.6, 1]])} />
    <CastCard from={24} to={160} name="MARCO & FEDERICA" role="da Novara · rinforzi" lines={['Missione: far volare un aquilone', 'e sopportare noi due']} col="#7ed957" />
  </AbsoluteFill>
);
const DIM: Seg[] = [[141, 0.2, 1]];
const Dimenticato: React.FC<{dur: number}> = () => (
  <Talk src="438" list={DIM} lines={[[1.3, 3.8, 'Abbiamo dimenticato l’aquilone. Ovviamente.', 'AURORA']]}>
    <Tag x={330} y={560} from={8} to={70} text="MEME" col={GOLD} side="l" />
    <Tag x={560} y={600} from={16} to={70} text="MARCO" col="#7ed957" />
    <Cap from={96} y={330} size={80} color={RED} anim="slam">Ovviamente.</Cap>
  </Talk>
);

/* ═════════ CAP. 4 · LA SAGA, FINALE ═════════ */
const Ch4 = mkChap(4, 'LA RIVINCITA', 'secondo atto · sei ore dopo', GREEN, '#2a9d58');
const RINF: Seg[] = [[96, 1.2, 1], [258, 6.8, 1]];
const Rinforzi: React.FC<{dur: number}> = () => (
  <Talk src="456" list={RINF} lines={[[1.8, 3.6, 'Arrivano i rinforzi.', 'AURORA'], [7.2, 8.4, 'Eccolo!', 'AURORA'], [12.0, 13.2, 'Si è schiantato…', 'AURORA'], [13.3, 15.2, '…ma ha volato!', 'AURORA']]}>
    <Stamp time="17:58" place="DUNE · L’AQUILONE È STATO RECUPERATO" to={96} />
    <Score tries={24} flights={1} from={at(RINF, 13.3)} />
  </Talk>
);
const SUPP: Seg[] = [[105, 6.8, 1], [249, 13.4, 1]];
const Supporter: React.FC<{dur: number}> = () => (
  <Talk src="457" list={SUPP} lines={[[7.1, 9.9, 'Peccato che non lo manovri lui.', 'AURORA'], [13.6, 15.7, 'Da lontano non si vede.', 'AURORA'], [17.1, 19.0, 'Sì sì, bravissimo.', 'AURORA'], [20.2, 21.5, 'Abbiamo un supporter.', 'AURORA']]}>
    <Cap from={20} to={104} y={330} size={58} font={F.black} bg="#7ed957" color="#000">AI COMANDI: MARCO · al primo colpo</Cap>
    <Cap from={at(SUPP, 17.1)} y={330} size={58} font={F.black} bg={GOLD} color="#000">MEME · ruolo: tifoso</Cap>
  </Talk>
);
const CRISTO: Seg[] = [[201, 0, 1]];
const Cristo: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  return (
    <Talk src="646" list={CRISTO} zoom={f >= 126 ? lerp(f, 126, 136, 1, 1.25, ease) : 1} ox={50} oy={62} lines={[[0.05, 1.3, 'Vittoria!'], [3.2, 5.3, 'La posa del Cristo che ce l’ha fatta.']]}>
      {f >= 140 ? <Tag x={640} y={1120} from={140} text="MARCO" sub="12 secondi di pratica" col="#7ed957" /> : null}
    </Talk>
  );
};
const DELEGA: Seg[] = [[81, 0, 1], [99, 8.4, 1], [273, 15.0, 1], [165, 39.2, 1], [126, 61.5, 1], [102, 74.8, 1]];
const Delega: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const P = at(DELEGA, 18.7);
  const sp = spring({frame: f - P, fps, config: {damping: 11, stiffness: 180}});
  const show = f >= P && f < P + 38;
  return (
    <Talk src="459" list={DELEGA} lines={[
      [0.0, 2.5, 'Questa si chiama: delegare.', 'AURORA'], [8.5, 9.4, 'Passaggio di consegne.', 'AURORA'], [9.5, 11.6, 'Vediamo se ce la fa.', 'AURORA'],
      [15.2, 18.6, 'E dopo dodici ore…', 'AURORA'], [18.7, 23.8, '…Fantozzi riuscì a tenere in aria un aquilone.', 'AURORA'],
      [39.3, 41.2, 'Sono le sei del pomeriggio…', 'AURORA'], [41.2, 44.6, '…ed è da stamattina che proviamo in questa impresa.', 'AURORA'],
      [61.6, 63.0, 'Non so neanche più dov’è…', 'AURORA'], [63.0, 65.5, 'Ah, eccolo lì. È andato.', 'AURORA'],
      [75.0, 76.4, 'Riproviamoci.', 'AURORA'], [76.5, 78.1, 'Non finirà mai.', 'AURORA'],
    ]}>
      {f < 81 ? <Cap from={30} to={81} y={330} size={110} color={GOLD} anim="slam">DELEGARE.</Cap> : null}
      {f >= at(DELEGA, 15.2) && f < at(DELEGA, 39.2) ? <Score tries={25} flights={2} from={at(DELEGA, 15.2)} /> : null}
      {show ? (
        <div style={{position: 'absolute', right: 50, top: 260, width: 400, transform: `scale(${sp * lerp(f, P + 30, P + 38, 1, 0)}) rotate(6deg)`, transformOrigin: '100% 0', border: '10px solid #fff', boxShadow: '0 14px 30px rgba(0,0,0,.6)'}}>
          <Img src={staticFile('xp/0654.jpg')} style={{width: '100%', display: 'block'}} />
        </div>
      ) : null}
      {f >= at(DELEGA, 63.0) && f < at(DELEGA, 74.8) ? <Cap from={at(DELEGA, 64.2)} y={330} size={100} color={RED} anim="slam">È andato.</Cap> : null}
    </Talk>
  );
};
const Verdetto: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const st = spring({frame: f - 96, fps, config: {damping: 10, stiffness: 220}});
  return (
    <AbsoluteFill>
      <Burst a={GREEN} b="#2a9d58" speed={1.3} />
      <Kite3D dur={dur} size={0.7} cy={2.6} />
      <Cap from={0} y={800} size={70} font={F.black} bg="#000">VERDETTO DELLA SAGA</Cap>
      <div style={{position: 'absolute', left: 90, right: 90, top: 960}}>
        {[['Ore di tentativi', '6', GOLD], ['Aquiloni dimenticati in hotel', '1', '#fff'], ['Voli di Marco', 'subito', '#7ed957'], ['Voli di Meme', '1 (su delega)', GOLD]].map(([k, v, col], i) => {
          const a = lerp(f, 12 + i * 16, 22 + i * 16, 0, 1, ease);
          return <div key={i} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: '3px dashed rgba(255,255,255,.45)', padding: '6px 0', opacity: a}}><span style={{fontFamily: F.body, fontWeight: 800, fontSize: 40, color: '#fff'}}>{k}</span><span style={{fontFamily: F.meme, fontSize: 62, color: col, whiteSpace: 'nowrap'}}>{v}</span></div>;
        })}
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1480, textAlign: 'center', transform: `rotate(-5deg) scale(${interpolate(st, [0, 1], [3, 1])})`, opacity: Math.min(1, st * 2)}}><span style={{display: 'inline-block', border: `12px solid ${GOLD}`, color: GOLD, background: 'rgba(0,0,0,.85)', fontFamily: F.black, fontSize: 84, padding: '6px 30px', letterSpacing: 2}}>HA VOLATO.</span></div>
    </AbsoluteFill>
  );
};

/* ═════════ CAP. 5 · I DOCUMENTARI ═════════ */
const Ch5 = mkChap(5, 'L’ORA D’ORO', 'due documentari, un tramonto', '#6a1b9a', '#8e3fc0');
const PERLE: Seg[] = [[66, 0, 1], [84, 6.5, 1]];
const Perle: React.FC<{dur: number}> = () => (
  <Talk src="560" list={PERLE} lines={[[0.0, 1.6, 'Aurora spiega cose.', 'MEME'], [6.7, 9.2, 'Perle di saggezza, in questo momento.', 'MEME']]}>
    <Cap from={10} to={66} y={330} size={56} font={F.black} bg={PINK}>AURORA SPIEGA COSE · puntata 2</Cap>
    <Cap from={96} y={330} size={56} font={F.black} bg="#000">(non ha spiegato niente)</Cap>
  </Talk>
);
const DOC1: Seg[] = [[486, 2.8, 1], [66, 19.5, 1], [195, 23.8, 1]];
const Doc1: React.FC<{dur: number}> = () => (
  <Talk src="571" list={DOC1} filter="saturate(1.1)" lines={[
    [3.0, 5.2, 'Aurora va…', 'MEME'], [5.3, 8.8, '…verso l’orizzonte, nel deserto.', 'MEME'], [8.9, 12.0, 'Va verso dove nessuno le romperà il cazzo…', 'MEME'],
    [12.0, 14.0, '…dove potrà essere se stessa…', 'MEME'], [14.1, 16.6, '…dove potrà dire a tutti, impunemente:', 'MEME'], [16.7, 18.9, '«Mi avete rotto i coglioni.»', 'MEME'],
    [19.7, 21.6, 'E sta tornando.', 'MEME'], [24.0, 26.0, 'Sei proprio sicura di non voler andare?', 'MEME'], [26.0, 28.4, 'Andavi bene. Sei bellissima.', 'MEME'], [28.5, 30.3, 'Sei di nuovo qui. Cazzo.', 'MEME'],
  ]}>
    <Doc ep="EP. 1" title="La femmina verso l’orizzonte" />
  </Talk>
);
const DOC2: Seg[] = [[417, 0.6, 1], [342, 15.6, 1], [66, 30.1, 1]];
const Doc2: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const drops: [number, string][] = [[7.4, 'RESPONSABILITÀ'], [8.8, 'FALLIMENTI'], [9.6, 'PARTITA IVA'], [10.4, 'SRL'], [11.5, 'TASSE'], [12.9, 'ANCHE LE TASSE']];
  return (
    <Talk src="572" list={DOC2} filter="saturate(1.1)" lines={[
      [0.8, 3.7, 'In questo panorama vediamo un uomo…', 'AURORA'], [3.8, 7.3, '…che si allontana.', 'AURORA'], [7.4, 8.8, 'Dalle proprie responsabilità…', 'AURORA'], [8.8, 9.6, '…dai fallimenti…', 'AURORA'],
      [9.6, 11.3, '…dalla partita IVA, dall’SRL…', 'AURORA'], [11.4, 14.4, '…dalle tasse. Anche dalle tasse.', 'AURORA'], [15.8, 20.8, 'E va verso le pale eoliche che ci sono là dietro…', 'AURORA'],
      [20.9, 24.6, '…pensando che forse, tutto sommato…', 'AURORA'], [24.7, 27.0, '…ha trovato il posto.', 'AURORA'], [30.2, 32.2, 'Ma dove va, senza di me?', 'AURORA'],
    ]}>
      <Doc ep="EP. 2" title="Il maschio in fuga" />
      {drops.map(([t, label], i) => {
        const a = at(DOC2, t);
        if (f < a || f > a + 70) return null;
        const k = (f - a) / 70;
        return <div key={i} style={{position: 'absolute', left: 80 + (i % 2) * 420, top: 900 - k * 420, opacity: 1 - k * k, fontFamily: F.black, fontSize: 44, color: '#000', background: GOLD, padding: '4px 18px', transform: `rotate(${(i % 2 ? 4 : -4) + k * 10}deg)`}}>✕ {label}</div>;
      })}
    </Talk>
  );
};

/* ═════════ FINALE ═════════ */
const SPIEGA: Seg[] = [[210, 0, 1], [81, 7.6, 1], [300, 11.0, 1]];
const Spiega: React.FC<{dur: number}> = () => (
  <Talk src="565" list={SPIEGA} lines={[
    [0.0, 2.3, 'Visto che Aurora non mi dà questa soddisfazione…', 'MEME'], [2.4, 6.9, '…è il momento, per me, di fare un intervento naturalistico.', 'MEME'], [7.8, 10.2, 'Quindi: Emanuele spiega cose.', 'MEME'],
    [11.1, 13.2, 'Ma più che spiegare cose…', 'MEME'], [13.3, 18.3, '…voglio farvi vedere lo spettacolo incredibile che ho davanti a me, in questo momento.', 'MEME'],
    [18.4, 20.9, 'Non me lo dimenticherò mai. Per tutta la vita.', 'MEME'],
  ]} />
);
const Pan: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Clip src={X('567')} t={segs([[dur, 0.5, 1]])} />
      <AbsoluteFill style={{background: '#000', opacity: lerp(f, 0, 12, 0.5, 0)}} />
    </AbsoluteFill>
  );
};
const Lei: React.FC<{dur: number}> = ({dur}) => (
  <AbsoluteFill>
    <Zoom sc={1.25} ox={50} oy={70}><Clip src={X('570')} t={segs([[dur, 4.5, 1]])} /></Zoom>
    <Vignette amt={0.4} />
  </AbsoluteFill>
);
const BURST = ['0581', '0582', '0590', '0596', '0597', '0599', '0604', '0605', '0607', '0608', '0609', '0610', '0611', '0612', '0618', '0619', '0620', '0621', '0622', '0626', '0627', '0628', '0629', '0631'];
const Raffica: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const i = Math.min(BURST.length - 1, Math.floor(f / (dur / BURST.length)));
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {BURST.map((n, k) => <Img key={n} src={staticFile(`xp/${n}.jpg`)} style={{position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', opacity: k === i ? 1 : 0, transform: `scale(${1.08 + f * 0.0006})`}} />)}
      <Vignette amt={0.45} />
    </AbsoluteFill>
  );
};
const Corsa: React.FC<{dur: number}> = ({dur}) => (
  <AbsoluteFill>
    <Zoom sc={1.3} ox={55} oy={62}><Clip src={X('634b')} t={segs([[dur, 1.2, 1]])} /></Zoom>
    <Vignette amt={0.45} />
  </AbsoluteFill>
);
const H5 = 284; // frame del cinque
const CINQUE: Seg[] = [[224, 1.2, 1], [60, 8.667, 0.5], [170, 9.667, 0]];
const Cinque: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const z = lerp(f, 0, H5, 1.5, 2.15) + (f >= H5 ? lerp(f, H5, H5 + 8, 0.12, 0, ease) + (f - H5) * 0.0006 : 0);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Zoom sc={z} ox={lerp(f, 0, H5, 50, 55)} oy={49.5}><Clip src={X('640b')} t={segs(CINQUE)} /></Zoom>
      <Vignette amt={0.5} />
      <Flash at={H5} len={10} max={0.85} col="#fff4d6" />
      <div style={{position: 'absolute', left: 0, right: 0, top: 1240, textAlign: 'center', opacity: lerp(f, H5 + 18, H5 + 40), fontFamily: F.hand, fontSize: 120, color: '#fff', textShadow: '0 4px 30px rgba(0,0,0,.8)'}}>Buon Natale.</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1420, textAlign: 'center', opacity: lerp(f, H5 + 50, H5 + 70), fontFamily: F.black, fontSize: 34, color: GOLD, letterSpacing: 8}}>MEME & AURORA · FUERTEVENTURA · 25.12.2026</div>
      <AbsoluteFill style={{background: '#000', opacity: lerp(f, dur - 36, dur - 6)}} />
    </AbsoluteFill>
  );
};

/* ═════════ SCALETTA ═════════ */
const CH = (id: string, Cmp: React.FC<{dur: number}>): ShotDef => ({id, dur: 54, tin: 'flash', C: Cmp, sfx: [[0, 'impact', 0.8], [3, 'whoosh', 0.6]]});
export const NATALE_SHOTS: ShotDef[] = [
  {id: 'cold', dur: total(COLD_A), C: Cold, mus: 0, audio: [{src: 'x/385.mp4', from: 0, start: 3.4, len: 186, vol: 0.5}], sfx: [[20, 'pop', 0.6], [112, 'pop', 0.6], [170, 'sad', 0.7]]},
  {id: 'cold2', dur: total(COLD_B), tin: 'cut', C: Cold2, mus: 0, audio: voice('386', COLD_B), sfx: [[87, 'scratch', 0.9], [92, 'boom', 1]]},
  {id: 'title', dur: 168, tin: 'flash', C: Title, sfx: [[0, 'impact', 0.9], [24, 'boom', 1], [118, 'whoosh2', 0.7], [134, 'boing', 0.9]]},
  CH('ch1', Ch1),
  {id: 'maldive', dur: total(MALD), tin: 'whipL', C: Maldive, mus: 0.25, audio: voice('526', MALD), sfx: [[0, 'whoosh', 0.6], [30, 'pop', 0.7]]},
  {id: 'blown', dur: 96, tin: 'cut', C: Blown, audio: [{src: 'x/525.mp4', from: 0, start: 2.4, len: 96, vol: 0.5}], sfx: [[50, 'riser', 0.4]]},
  {id: 'tempesta', dur: total(TEMP), tin: 'whipR', C: Tempesta, mus: 0.25, audio: voice('529', TEMP), sfx: [[0, 'whoosh', 0.6], [132, 'pop', 0.7]]},
  {id: 'walk2', dur: 150, tin: 'cut', C: Walk2, audio: [{src: 'x/530.mp4', from: 0, start: 0.3, len: 150, vol: 0.35}], sfx: [[80, 'pop', 0.6]]},
  {id: 'arma', dur: 180, tin: 'whipL', C: Arma, mus: 0.4, audio: [{src: 'a/xv_531.m4a', from: 0, start: 0.2, len: 105, vol: 0.5}], sfx: [[0, 'whoosh', 0.6], [30, 'pop', 0.7], [105, 'boom', 1], [108, 'shutter', 0.8]]},
  {id: 'cotillo', dur: total(COT), tin: 'zoom', C: Cotillo, mus: 0.25, audio: voice('532', COT), sfx: [[0, 'whoosh2', 0.5], [54, 'bell', 0.6]]},
  {id: 'rocks', dur: 96, tin: 'whipU', C: Rocks, audio: [{src: 'x/533.mp4', from: 0, start: 0.2, len: 96, vol: 0.3}], sfx: [[0, 'whoosh', 0.6]]},
  CH('ch2', Ch2),
  {id: 'try1', dur: 168, tin: 'cut', C: Try1, audio: [{src: 'x/384.mp4', from: 0, start: 0.4, len: 168, vol: 0.4}], sfx: [[110, 'boom', 0.9], [114, 'sad', 0.6]]},
  {id: 'unico', dur: total(UNICO), tin: 'whipL', C: Unico, mus: 0.25, audio: voice('387', UNICO), sfx: [[0, 'whoosh', 0.5]]},
  {id: 'replay', dur: 150, tin: 'glitch', C: Replay, sfx: [[0, 'rewind', 0.7], [90, 'pop', 0.7], [120, 'boing', 0.8]]},
  {id: 'gonio', dur: total(GONIO), tin: 'whipR', C: Gonio, mus: 0.25, audio: voice('413', GONIO), sfx: [[0, 'whoosh', 0.5], [at(GONIO, 3.1), 'tick'], [at(GONIO, 4.5), 'tick'], [at(GONIO, 6.1), 'tick'], [at(GONIO, 8.3), 'ding', 0.7], [at(GONIO, 12.1), 'sad', 0.7]]},
  {id: 'dueore', dur: total(DUE), tin: 'dip', C: DueOre, mus: 0.3, audio: voice('421', DUE), sfx: [[10, 'boom', 0.9]]},
  {id: 'giusto', dur: total(GIUSTO), tin: 'cut', C: Giusto, mus: 0.25, audio: voice('423', GIUSTO), sfx: [[150, 'boom', 0.9]]},
  {id: 'bilancio', dur: 132, tin: 'push', C: Bilancio, sfx: [[30, 'whoosh2', 0.6], [46, 'boing', 0.9], [30, 'tick'], [44, 'tick'], [58, 'tick'], [72, 'tick']]},
  {id: 'pool', dur: 156, tin: 'fade', C: Pool, audio: [{src: 'x/542.mp4', from: 0, start: 0.2, len: 156, vol: 0.3}], sfx: [[110, 'pop', 0.6]]},
  {id: 'banana', dur: total(BAN), tin: 'whipL', C: Banana, mus: 0.3, audio: voice('553', BAN), sfx: [[0, 'whoosh', 0.6]]},
  CH('ch3', Ch3),
  {id: 'car', dur: 126, tin: 'cut', C: Car, audio: [{src: 'x/554.mp4', from: 0, start: 3.6, len: 126, vol: 0.25}], sfx: []},
  {id: 'novara', dur: 165, tin: 'whipR', C: Novara, audio: [{src: 'x/555.mp4', from: 0, start: 15.6, len: 165, vol: 0.25}], sfx: [[0, 'whoosh', 0.6], [24, 'boom', 0.9]]},
  {id: 'dimenticato', dur: total(DIM), tin: 'whipL', C: Dimenticato, mus: 0.2, audio: voice('438', DIM), sfx: [[0, 'whoosh', 0.5], [8, 'pop', 0.6], [16, 'pop', 0.6], [96, 'boom', 1], [100, 'sad', 0.7]]},
  CH('ch4', Ch4),
  {id: 'rinforzi', dur: total(RINF), tin: 'cut', C: Rinforzi, mus: 0.3, audio: voice('456', RINF), sfx: [[at(RINF, 13.3), 'ding', 0.8]]},
  {id: 'supporter', dur: total(SUPP), tin: 'whipL', C: Supporter, mus: 0.3, audio: voice('457', SUPP), sfx: [[0, 'whoosh', 0.5], [20, 'pop', 0.7]]},
  {id: 'cristo', dur: total(CRISTO), tin: 'whipR', C: Cristo, mus: 0.35, audio: voice('646', CRISTO), sfx: [[0, 'whoosh', 0.5], [126, 'choir', 0.5], [140, 'pop', 0.7]]},
  {id: 'delega', dur: total(DELEGA), tin: 'whipL', C: Delega, mus: 0.3, audio: voice('459', DELEGA), sfx: [[0, 'whoosh', 0.5], [30, 'boom', 0.9], [at(DELEGA, 18.7), 'pop', 0.8], [at(DELEGA, 64.2), 'boom', 0.9], [at(DELEGA, 64.4), 'sad', 0.7]]},
  {id: 'verdetto', dur: 156, tin: 'push', C: Verdetto, sfx: [[12, 'tick'], [28, 'tick'], [44, 'tick'], [60, 'tick'], [96, 'boom', 1], [98, 'ding', 0.8]]},
  CH('ch5', Ch5),
  {id: 'perle', dur: total(PERLE), tin: 'cut', C: Perle, mus: 0.3, audio: voice('560', PERLE), sfx: [[10, 'pop', 0.6], [96, 'sad', 0.5]]},
  {id: 'doc1', dur: total(DOC1), tin: 'fade', C: Doc1, mus: 0.42, audio: voice('571', DOC1), sfx: []},
  {id: 'doc2', dur: total(DOC2), tin: 'fade', C: Doc2, mus: 0.42, audio: voice('572', DOC2), sfx: [[at(DOC2, 9.6), 'pop', 0.5], [at(DOC2, 10.4), 'pop', 0.5], [at(DOC2, 11.5), 'pop', 0.5]]},
  {id: 'spiega', dur: total(SPIEGA), tin: 'dip', C: Spiega, mus: 0.6, audio: voice('565', SPIEGA), sfx: []},
  {id: 'pan', dur: 114, tin: 'fade', C: Pan, sfx: []},
  {id: 'lei', dur: 132, tin: 'fade', C: Lei, sfx: []},
  {id: 'raffica', dur: 144, tin: 'fade', C: Raffica, sfx: BURST.filter((_, i) => i % 3 === 0).map((_, i) => [i * 18, 'shutter', 0.25] as [number, string, number])},
  {id: 'corsa', dur: 174, tin: 'fade', C: Corsa, sfx: []},
  {id: 'cinque', dur: total(CINQUE), tin: 'fade', C: Cinque, sfx: [[H5, 'impact', 1], [H5, 'boom', 1], [H5 + 1, 'pop', 1], [H5 + 20, 'bell', 0.7]]},
];
export const NATALE_MUSIC: MusicCue[] = [
  {src: 'a/funk.mp3', fromShot: 'title', toShot: 'rocks', start: 0, vol: 0.55, fin: 1, fout: 18},
  {src: 'a/saga.mp3', fromShot: 'ch2', toShot: 'bilancio', start: 0, vol: 0.75, fin: 6, fout: 24},
  {src: 'a/latin.mp3', fromShot: 'pool', toShot: 'dimenticato', start: 57.45, vol: 0.55, fin: 14, fout: 18},
  {src: 'a/saga.mp3', fromShot: 'ch4', toShot: 'verdetto', start: 14, vol: 0.75, fin: 8, fout: 20},
  {src: 'a/epic.mp3', fromShot: 'ch5', toShot: 'doc2', start: 0, vol: 0.7, fin: 10, fout: 40},
  {src: 'a/chill.mp3', fromShot: 'spiega', toShot: 'cinque', start: 4, vol: 0.8, fin: 30, fout: 3, cutEnd: total(CINQUE) - H5},
];
export const Natale = makeMovie(NATALE_SHOTS, NATALE_MUSIC);
