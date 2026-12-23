// NB: Freeze blocca al massimo all'ultimo frame della composizione: per pezzi di sorgente "tardi" in scene a fine film usare un file tagliato (410b).
// Spin-off: "Santa Aurora e fratello piccione" — finta agiografia, solo girato della tortora.
import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, Cap, CastCard, Clip, F, FPS, Flash, Sub, Vignette, W, Zoom, ease, lerp} from './kit';
import {makeMovie} from './Movie';
import type {AudioCue, MusicCue, ShotDef} from './shots';

const GOLD = '#F5C542', WINE = '#5a0f1c', PARCH = '#f1e2bd', INK = '#3a2412';
const CZ = 'Cinzel, serif', FRAK = 'UnifrakturCook, serif';
const vo = (n: string, start: number, len: number, vol = 1, from = 0): AudioCue => ({src: `a/vo_${n}.m4a`, from, start, len, vol});

/** tempo a pezzi: [durata in frame, secondo sorgente iniziale, velocità (0 = fermo immagine)] */
type Seg = [number, number, number];
const segs = (list: Seg[]) => (f: number) => {
  let a = 0;
  for (const [len, t0, sp] of list) { if (f < a + len) return t0 + ((f - a) / FPS) * sp; a += len; }
  const l = list[list.length - 1]; return l[1] + (l[0] / FPS) * l[2];
};

/** fascetta capitolo in alto */
const Chap: React.FC<{n: string; title: string}> = ({n, title}) => {
  const f = useCurrentFrame();
  const a = lerp(f, 0, 12, 0, 1, ease);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 150, display: 'flex', justifyContent: 'center', transform: `translateY(${(1 - a) * -300}px)`}}>
      <div style={{background: `linear-gradient(180deg, #7a1626, ${WINE})`, border: `5px solid ${GOLD}`, padding: '10px 44px 12px', textAlign: 'center', boxShadow: '0 12px 30px rgba(0,0,0,.5)'}}>
        <div style={{fontFamily: FRAK, fontSize: 46, color: GOLD, lineHeight: 1}}>Capitolo {n}</div>
        <div style={{fontFamily: CZ, fontWeight: 900, fontSize: 50, color: '#fff', letterSpacing: 3, lineHeight: 1.15}}>{title}</div>
      </div>
    </div>
  );
};

/** aureola (anello) */
const Halo: React.FC<{x: number; y: number; w?: number; rot?: number}> = ({x, y, w = 300, rot = -8}) => (
  <div style={{position: 'absolute', left: x - w / 2, top: y - w * 0.16, width: w, height: w * 0.32, border: `${w * 0.05}px solid ${GOLD}`, borderRadius: '50%', boxShadow: `0 0 40px 10px rgba(245,197,66,.75), inset 0 0 20px rgba(255,240,170,.8)`, transform: `rotate(${rot}deg)`}} />
);

const Rays: React.FC<{x: number; y: number; r: number; op?: number}> = ({x, y, r, op = 1}) => {
  const f = useCurrentFrame();
  return <div style={{position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: '50%', opacity: op, background: `repeating-conic-gradient(from ${f * 0.6}deg, rgba(245,197,66,.95) 0 7deg, rgba(245,197,66,0) 7deg 15deg)`, WebkitMaskImage: 'radial-gradient(circle, #000 20%, transparent 70%)', maskImage: 'radial-gradient(circle, #000 20%, transparent 70%)'}} />;
};

/* ═════════ 1 · PROLOGO ═════════ */
const Line: React.FC<{from: number; to: number; y: number; size: number; children: React.ReactNode; font?: string; col?: string; it?: boolean}> = ({from, to, y, size, children, font = CZ, col = GOLD, it}) => {
  const f = useCurrentFrame();
  const a = lerp(f, from, from + 14) * lerp(f, to - 10, to, 1, 0);
  return <div style={{position: 'absolute', left: 70, right: 70, top: y, textAlign: 'center', fontFamily: font, fontWeight: 700, fontStyle: it ? 'italic' : 'normal', fontSize: size, color: col, opacity: a, lineHeight: 1.2, transform: `translateY(${(1 - lerp(f, from, from + 14, 0, 1, ease)) * 24}px)`, textShadow: '0 0 30px rgba(245,197,66,.35)'}}>{children}</div>;
};
const Intro: React.FC<{dur: number}> = () => (
  <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 40%, #2a1608 0%, #090503 70%)'}}>
    <Line from={6} to={88} y={560} size={54} font={FRAK}>Assisi, anno 1210</Line>
    <Line from={18} to={88} y={680} size={78} col="#fff">San Francesco{'\n'}parla agli uccelli.</Line>
    <Line from={48} to={88} y={930} size={66} col="#fff">Gli uccelli ascoltano.</Line>
    <Line from={94} to={180} y={560} size={54} font={FRAK}>Corralejo, anno 2026</Line>
    <Line from={106} to={180} y={680} size={90} col="#fff">Aurora ci riprova.</Line>
    <Line from={138} to={180} y={860} size={56} col={GOLD} it font={F.body}>Il piccione ha altri programmi.</Line>
    <Vignette amt={0.7} />
  </AbsoluteFill>
);

/* ═════════ 2 · SANTINO ═════════ */
const Santino: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = spring({frame: f - 4, fps, config: {damping: 13, stiffness: 120}});
  const st = spring({frame: f - 112, fps, config: {damping: 11, stiffness: 220}});
  return (
    <AbsoluteFill style={{background: `radial-gradient(circle at 50% 40%, #8c1c2f 0%, ${WINE} 55%, #1d0408 100%)`}}>
      <div style={{position: 'absolute', left: 110, top: 250, width: 860, height: 1420, background: PARCH, border: `14px solid ${GOLD}`, outline: `6px solid ${INK}`, outlineOffset: -34, borderRadius: 40, boxShadow: '0 40px 90px rgba(0,0,0,.6)', transform: `scale(${0.6 + 0.4 * sp}) rotate(${Math.sin(f / 26) * 1.6}deg)`, opacity: Math.min(1, sp * 1.5), overflow: 'hidden'}}>
        <div style={{position: 'absolute', left: 60, top: 60, width: 712, height: 800, borderRadius: '356px 356px 20px 20px', overflow: 'hidden', background: 'linear-gradient(180deg,#27408b,#6c8fd6)'}}>
          <Rays x={300} y={300} r={620} />
          <div style={{position: 'absolute', left: 300 - 215, top: 300 - 215, width: 430, height: 430, borderRadius: '50%', background: `radial-gradient(circle, #fff3b0, ${GOLD} 70%)`, boxShadow: `0 0 60px 20px rgba(245,197,66,.8)`, border: '6px solid #b8860b'}} />
          <Img src={staticFile('p/aurora_bust.png')} style={{position: 'absolute', left: 20, top: 70, width: 760}} />
        </div>
        <div style={{position: 'absolute', left: 0, right: 0, top: 900, textAlign: 'center'}}>
          <div style={{fontFamily: CZ, fontWeight: 900, fontSize: 92, color: WINE, lineHeight: 1}}>SANTA AURORA</div>
          <div style={{fontFamily: FRAK, fontSize: 64, color: INK, lineHeight: 1.2}}>da Corralejo</div>
          <div style={{fontFamily: F.body, fontStyle: 'italic', fontWeight: 800, fontSize: 40, color: INK, marginTop: 22, lineHeight: 1.25, whiteSpace: 'pre-line', opacity: lerp(f, 40, 52)}}>Patrona degli animali{'\n'}che non l’hanno chiesto</div>
          <div style={{fontFamily: CZ, fontWeight: 700, fontSize: 30, color: '#7a5a2a', marginTop: 26, letterSpacing: 2, opacity: lerp(f, 70, 82)}}>✠ PROTEGGE: PICCIONI DIFFIDENTI ✠</div>
        </div>
      </div>
      <div style={{position: 'absolute', left: 330, top: 1470, whiteSpace: 'pre-line', transform: `rotate(-8deg) scale(${interpolate(st, [0, 1], [3, 1])})`, opacity: Math.min(1, st * 2), border: `10px solid ${C.red}`, color: C.red, fontFamily: F.black, fontSize: 62, padding: '8px 28px', background: 'rgba(241,226,189,.85)', letterSpacing: 2, textAlign: 'center', lineHeight: 1.1}}>IN ATTESA{'\n'}DI MIRACOLO</div>
    </AbsoluteFill>
  );
};

/* ═════════ 3 · IL SALUTO (410) ═════════ */
const Saluto: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const FZ = 159; // fermo immagine: mano alzata
  const fz = f >= FZ && f < FZ + 48;
  return (
    <AbsoluteFill>
      <Zoom sc={fz ? lerp(f, FZ, FZ + 8, 1, 1.25, ease) : 1} ox={90} oy={20}>
        <Clip src="v/410.mp4" t={segs([[FZ, 0, 1], [48, 5.3, 0], [87, 5.7, 1]])} />
      </Zoom>
      {f < 60 ? <Chap n="I" title="IL SALUTO" /> : null}
      <Sub from={4} to={40} who="MEME">Poco, poco…</Sub>
      <Sub from={44} to={140} who="AURORA" col={C.pink}>Però mi sono avvicinata di più!</Sub>
      <Sub from={144} to={176} who="MEME">Eh vabbè… poco.</Sub>
      <Flash at={FZ} len={6} max={0.8} />
      {fz ? <Cap from={FZ + 3} y={520} size={104} color={GOLD} anim="slam" font={CZ}>La benedizione</Cap> : null}
      {fz ? <Cap from={FZ + 16} y={690} size={52} bg="#000" font={F.black}>(a distanza di sicurezza)</Cap> : null}
      <Cap from={214} y={1300} size={84}>Fratello piccione:</Cap>
      <Cap from={236} y={1420} size={110} color={C.sun} anim="slam">impassibile.</Cap>
    </AbsoluteFill>
  );
};

/* ═════════ 4 · L'OFFERTA (406) ═════════ */
const Offerta: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Clip src="v/406.mp4" t={segs([[102, 7.4, 1], [60, 13.6, 1], [80, 15.6, 0], [90, 19.6, 1]])} />
      {f < 60 ? <Chap n="II" title="L’OFFERTA" /> : null}
      <Cap from={60} to={102} y={300} size={72}>Briciole benedette.</Cap>
      <Sub from={44} to={100} who="MEME">Come lo chiami?</Sub>
      <Sub from={140} to={172} who="AURORA" col={C.pink}>È un… Birillo.</Sub>
      <CastCard from={172} to={242} name="BIRILLO" role="piccione · tecnicamente tortora" lines={['Accetta: briciole', 'Rifiuta: carezze, foto, prediche', 'Stato: non convertito']} col={C.sea} />
      <Cap from={250} to={292} y={300} size={90} color={C.sun}>Accetta l’offerta.</Cap>
      <Cap from={294} y={300} size={90}>Solo quella.</Cap>
    </AbsoluteFill>
  );
};

/* ═════════ 5 · LA CAREZZA (406 + 410) ═════════ */
const Var: React.FC<{from: number; to: number}> = ({from, to}) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  return (
    <>
      <AbsoluteFill style={{border: '14px solid #19e37a', boxSizing: 'border-box'}} />
      <div style={{position: 'absolute', left: 50, top: 170, display: 'flex', alignItems: 'center', gap: 16}}>
        <div style={{background: '#19e37a', color: '#000', fontFamily: F.black, fontSize: 64, padding: '4px 22px'}}>VAR</div>
        <div style={{background: '#000', color: '#fff', fontFamily: F.black, fontSize: 36, padding: '14px 20px'}}>CHECK: CAREZZA · REPLAY 0.5x</div>
      </div>
    </>
  );
};
const Carezza: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const A = 132, B = 264; // A: fine tentativo 1 · B: fine replay
  return (
    <AbsoluteFill>
      {f < B ? (
        <Zoom sc={f >= A ? 1.35 : 1} ox={25} oy={52}>
          <Clip src="v/406.mp4" t={segs([[A, 2.4, 1], [B - A, 4.2, 0.5]])} />
        </Zoom>
      ) : (
        <Clip src="v/410.mp4" t={(x) => segs([[111, 12.2, 1], [30, 15.9, 0]])(x - B)} />
      )}
      {f < 60 ? <Chap n="III" title="LA CAREZZA" /> : null}
      <Cap from={62} to={A} y={300} size={76} bg={C.sun} color="#000" font={F.black}>TENTATIVO N° 1</Cap>
      <Flash at={A} len={6} />
      <Var from={A} to={B} />
      <Cap from={A + 80} to={B} y={1330} size={150} color={C.red} anim="slam">Si scansa.</Cap>
      <Flash at={B} len={6} />
      <Cap from={B + 4} to={B + 84} y={300} size={76} bg={C.sun} color="#000" font={F.black}>TENTATIVO N° 2 · frontale</Cap>
      <Cap from={B + 40} to={B + 84} y={1420} size={70}>Lui ci pensa…</Cap>
      <Cap from={B + 99} y={1330} size={140} color={C.red} anim="slam">Si riscansa.</Cap>
    </AbsoluteFill>
  );
};

/* ═════════ 6 · IL RITRATTO (409) ═════════ */
const Ritratto: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Clip src="v/409.mp4" t={segs([[180, 0.4, 1], [63, 10.3, 1]])} />
      {f < 60 ? <Chap n="IV" title="IL RITRATTO" /> : null}
      <Cap from={62} to={104} y={300} size={72}>Piano B: paparazzarlo.</Cap>
      <Sub from={105} to={152} who="MEME">Ma questo è un primissimo piano.</Sub>
      <Cap from={152} to={180} y={300} size={74} color={C.sun}>Birillo non ha firmato{'\n'}la liberatoria.</Cap>
      <Cap from={188} y={1380} size={84}>La fotografa{'\n'}è soddisfatta lo stesso.</Cap>
    </AbsoluteFill>
  );
};

/* ═════════ 7 · LA VEGLIA (408, time-lapse) ═════════ */
const Veglia: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const min = Math.floor(lerp(f, 0, dur, 0, 47));
  return (
    <AbsoluteFill>
      <Clip src="v/408.mp4" t={(x) => Math.min(15.2, 0.2 + (x / FPS) * 5.6)} />
      <div style={{position: 'absolute', right: 50, top: 190, background: 'rgba(0,0,0,.8)', borderRight: `12px solid ${GOLD}`, padding: '12px 26px', textAlign: 'right'}}>
        <div style={{fontFamily: F.black, fontSize: 32, color: '#fff', letterSpacing: 2}}>DURATA DELLA PREDICA</div>
        <div style={{fontFamily: F.meme, fontSize: 120, color: GOLD, lineHeight: 1}}>{min} min</div>
      </div>
      <Cap from={8} y={1380} size={84}>La Santa non molla.</Cap>
      <Cap from={44} y={1500} size={64} color={C.sun}>Il piccione nemmeno.</Cap>
    </AbsoluteFill>
  );
};

/* ═════════ 8 · LA PROFEZIA (410) ═════════ */
const Profezia: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const P = 75;
  const fz = f >= P;
  return (
    <AbsoluteFill>
      <Zoom sc={fz ? lerp(f, P, P + 8, 1, 1.7, ease) + (f - P) * 0.001 : 1} ox={86} oy={56}>
        <Clip src="v/410.mp4" t={segs([[P, 8.9, 1], [90, 11.35, 0]])} />
        {fz ? <Rays x={900} y={1060} r={520} op={0.25} /> : null}
      </Zoom>
      {f < 34 ? <Chap n="V" title="LA PROFEZIA" /> : null}
      <Sub from={34} to={P} who="MEME">Adesso ti caga sulle mutande.</Sub>
      <Flash at={P} len={7} />
      <Cap from={P + 3} y={300} size={150} color={GOLD} anim="slam" font={CZ}>Miracolo!</Cap>
      <Cap from={P + 26} y={500} size={64} bg="#fff" color="#000" font={F.black}>MUTANDE SALVATE: 1</Cap>
    </AbsoluteFill>
  );
};

/* ═════════ 9 · PROCESSO DI CANONIZZAZIONE ═════════ */
const ROWS: [string, string][] = [
  ['Carezze tentate', '2'],
  ['Carezze riuscite', '0'],
  ['Briciole offerte', 'accettate'],
  ['Primi piani', '1 (non autorizzato)'],
  ['Mutande salvate', '1'],
];
const Processo: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const st = spring({frame: f - 176, fps, config: {damping: 11, stiffness: 230}});
  return (
    <AbsoluteFill style={{background: `radial-gradient(circle at 50% 35%, #f8edcf 0%, ${PARCH} 55%, #cdb27a 100%)`}}>
      <AbsoluteFill style={{border: `18px double #8a6a2a`, margin: 40, boxSizing: 'border-box'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 230, textAlign: 'center', fontFamily: FRAK, fontSize: 64, color: WINE}}>Processo di</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 310, textAlign: 'center', fontFamily: CZ, fontWeight: 900, fontSize: 96, color: INK, letterSpacing: 2}}>CANONIZZAZIONE</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 440, textAlign: 'center', fontFamily: F.body, fontStyle: 'italic', fontWeight: 800, fontSize: 36, color: '#7a5a2a'}}>Verbale n. 1 — balcone, Corralejo</div>
      {ROWS.map(([k, v], i) => {
        const a = lerp(f, 26 + i * 28, 36 + i * 28, 0, 1, ease);
        return (
          <div key={k} style={{position: 'absolute', left: 110, right: 110, top: 590 + i * 150, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: `4px dotted ${INK}`, paddingBottom: 14, opacity: a, transform: `translateX(${(1 - a) * -60}px)`}}>
            <div style={{fontFamily: CZ, fontWeight: 700, fontSize: 50, color: INK}}>{k}</div>
            <div style={{fontFamily: F.meme, fontSize: v.length > 4 ? 50 : 86, color: i === 1 ? C.red : i === 4 ? '#1c7a3a' : WINE}}>{v}</div>
          </div>
        );
      })}
      <div style={{position: 'absolute', left: 0, right: 0, top: 1360, display: 'flex', justifyContent: 'center', transform: `rotate(-9deg) scale(${interpolate(st, [0, 1], [3.4, 1])})`, opacity: Math.min(1, st * 2)}}>
        <div style={{border: `14px solid ${C.red}`, color: C.red, fontFamily: F.meme, fontSize: 150, padding: '0 40px', lineHeight: 1.15, background: 'rgba(241,226,189,.7)', textAlign: 'center'}}>BEATA<div style={{fontFamily: F.black, fontSize: 52, marginTop: -10, paddingBottom: 14}}>CON RISERVA</div></div>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1700, textAlign: 'center', fontFamily: F.hand, fontSize: 46, color: INK, opacity: lerp(f, 204, 214)}}>(per la santità serve almeno una carezza)</div>
    </AbsoluteFill>
  );
};

/* ═════════ 10 · FINALE ═════════ */
const Finale: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Clip src="v/410b.mp4" t={segs([[84, 0.3, 1], [20, 3.05, 0]])} />
    <Cap from={10} y={1300} size={84}>Lei è contenta</Cap>
    <Cap from={22} y={1410} size={110} color={C.sun}>lo stesso.</Cap>
  </AbsoluteFill>
);
const Post: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Zoom sc={1.25 + f * 0.004} ox={50} oy={57}>
        <Img src={staticFile('p/413.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </Zoom>
      <Vignette amt={0.75} />
      <Cap from={8} to={62} y={300} size={96} anim="slam">Birillo, intanto:</Cap>
      <Cap from={30} to={62} y={1420} size={120} color={C.red} anim="slam">vi fissa.</Cap>
      {f >= 62 ? <AbsoluteFill style={{background: 'rgba(0,0,0,.72)', opacity: lerp(f, 62, 72)}} /> : null}
      <Line from={66} to={999} y={640} size={84} font={FRAK}>Fine</Line>
      <Line from={78} to={999} y={800} size={44} col="#fff" font={F.body}>Nessun piccione è stato accarezzato{'\n'}durante le riprese.</Line>
      <Line from={98} to={999} y={960} size={44} col={GOLD} font={F.body} it>Non per mancanza di impegno.</Line>
    </AbsoluteFill>
  );
};

/* ═════════ SCALETTA ═════════ */
export const SANTA_SHOTS: ShotDef[] = [
  {id: 'intro', dur: 180, C: Intro, sfx: [[4, 'bell', 0.7], [94, 'bell', 0.7]]},
  {id: 'santino', dur: 180, tin: 'fade', C: Santino, sfx: [[8, 'choir', 0.5], [112, 'impact', 0.9]]},
  {id: 'saluto', dur: 294, tin: 'iris', C: Saluto, mus: 0.4, audio: [vo('410', 0, 168, 1), vo('410', 5.7, 87, 0.35, 207)], sfx: [[159, 'choir', 0.8], [236, 'boom', 0.9]]},
  {id: 'offerta', dur: 332, tin: 'whipL', C: Offerta, mus: 0.45, audio: [vo('406', 7.4, 102, 1), vo('406', 13.6, 62, 1, 102), vo('406', 19.6, 90, 0.4, 242)], sfx: [[0, 'whoosh', 0.6], [172, 'impact', 0.8], [250, 'ding', 0.7]]},
  {id: 'carezza', dur: 405, tin: 'whipR', C: Carezza, mus: 0.8, audio: [vo('406', 2.4, 132, 0.3)], sfx: [[0, 'whoosh', 0.6], [132, 'rewind', 0.6], [212, 'boing', 1], [216, 'boom', 0.8], [264, 'whoosh2', 0.6], [360, 'boing', 1], [363, 'boom', 0.9], [378, 'sad', 0.8]]},
  {id: 'ritratto', dur: 243, tin: 'flash', C: Ritratto, mus: 0.4, audio: [vo('409', 0.4, 180, 1), vo('409', 10.3, 63, 0.8, 180)], sfx: [[0, 'shutter', 1], [20, 'shutter', 0.8], [36, 'shutter', 0.8], [152, 'pop', 0.8]]},
  {id: 'veglia', dur: 80, tin: 'glitch', C: Veglia, sfx: [...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => [i * 8, 'tick', 0.6] as [number, string, number])]},
  {id: 'profezia', dur: 165, tin: 'whipL', C: Profezia, mus: 0.3, audio: [vo('410', 8.9, 75, 1.1)], sfx: [[0, 'whoosh', 0.6], [75, 'choir', 1], [78, 'ding', 0.8], [101, 'pop', 0.8]]},
  {id: 'processo', dur: 240, tin: 'dip', C: Processo, sfx: [...[0, 1, 2, 3, 4].map((i) => [26 + i * 28, 'pop', 0.6] as [number, string, number]), [176, 'impact', 1], [178, 'boom', 0.9]]},
  {id: 'finale', dur: 104, tin: 'whipU', C: Finale, audio: [vo('410', 16.3, 84, 0.4)], sfx: [[0, 'whoosh', 0.6]]},
  {id: 'post', dur: 150, tin: 'cut', C: Post, sfx: [[0, 'boom', 0.9], [30, 'boom', 1]]},
];
const TAIL = (240 + 104 + 150) / 30;
export const SANTA_MUSIC: MusicCue[] = [
  {src: 'a/sacro.mp3', fromShot: 'intro', off: 27, toShot: 'profezia', start: 0, vol: 0.7, fin: 10, fout: 20},
  {src: 'a/sacro.mp3', fromShot: 'processo', toShot: 'post', start: 121.7 - TAIL, vol: 0.7, fin: 8, fout: 20},
];
export const Santa = makeMovie(SANTA_SHOTS, SANTA_MUSIC);
