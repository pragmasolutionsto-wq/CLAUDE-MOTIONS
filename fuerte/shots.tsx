import React from 'react';
import {AbsoluteFill, Easing, Freeze, Img, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Achievement, Bars, C, Cap, CastCard, Clip, F, FPS, Flash, H, NewsBar, Photo, Stamp, Sub, TIn, VHS, Vignette, W, Zoom, at, atFreeze, clamp, ease, lerp, s} from './kit';
import {GlobeFlight, Island} from './three3d';

export type AudioCue = {src: string; from: number; start: number; len: number; vol?: number; rate?: number};
export type Sfx = [number, string, number?];
export type ShotDef = {
  id: string; dur: number; tin?: TIn; C: React.FC<{dur: number}>;
  audio?: AudioCue[]; sfx?: Sfx[]; mus?: number; // mus = moltiplicatore volume musica durante la scena
};

// clip parlati: voce normalizzata a parte (gli originali in spiaggia sono registrati bassissimi)
const VO = new Set(['403', '419', '421', '426', '435', '444']);
const clipAudio = (n: string, start: number, len: number, vol = 1, from = 0): AudioCue => ({src: VO.has(n) ? `a/vo_${n}.m4a` : `v/${n}.mp4`, from, start, len, vol});

/* ═════════ 1 · COLD OPEN ═════════ */
const Cold: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const FZ = 75, RW = 262;
  if (f >= RW) {
    const l = f - RW;
    const reels: [string, number, number][] = [['444', 12, 14], ['423', 5.5, 14], ['418', 14, 14], ['399', 7, 14], ['386', 9, 30]];
    let acc = 0, cur = reels[0], loc = 0;
    for (const r of reels) { if (l >= acc && l < acc + r[2]) { cur = r; loc = l - acc; } acc += r[2]; }
    return (
      <AbsoluteFill style={{background: '#000'}}>
        <AbsoluteFill style={{filter: 'saturate(1.5) contrast(1.15)', transform: `translateX(${Math.sin(f * 2.3) * 8}px)`}}>
          <Clip src={`v/${cur[0]}.mp4`} t={() => Math.max(0, cur[1] - (loc / FPS) * 9)} />
        </AbsoluteFill>
        <VHS />
        <div style={{position: 'absolute', left: 70, top: 200, fontFamily: F.bebas, fontSize: 110, color: '#fff', textShadow: '5px 0 #f0f, -5px 0 #0ff', opacity: Math.floor(f / 5) % 2 ? 1 : 0.6}}>◀◀ REW</div>
        <div style={{position: 'absolute', right: 70, top: 215, fontFamily: F.bebas, fontSize: 70, color: '#fff', textShadow: '4px 0 #f0f, -4px 0 #0ff'}}>−{Math.max(0, 34 - Math.floor(l / 1.8))}:00 H</div>
      </AbsoluteFill>
    );
  }
  const fz = f >= FZ;
  const z = fz ? lerp(f, FZ, FZ + 8, 1, 1.5, ease) + (f - FZ) * 0.0012 : 1;
  return (
    <AbsoluteFill>
      <Zoom sc={z} ox={47} oy={30} filter={fz ? 'grayscale(.85) contrast(1.15)' : undefined}>
        <Clip src="v/330.mp4" t={atFreeze(1.75, 4.25)} />
      </Zoom>
      {!fz ? <Stamp time="13:10" place="23 DIC · DUNE DI CORRALEJO" /> : null}
      <Flash at={FZ} len={6} />
      {fz ? <Vignette amt={0.6} /> : null}
      <Cap from={FZ + 8} to={150} y={1180} size={120} color={C.sun} anim="slam">Sì.{'\n'}Quello sono io.</Cap>
      <Cap from={150} to={232} y={1160} size={84}>Vi starete chiedendo{'\n'}come ci sono finito.</Cap>
      <Cap from={234} to={RW} y={1200} size={130} color={C.pink} anim="slam">Riavvolgiamo.</Cap>
      {fz && f > FZ + 10 && f < 232 ? (
        <svg style={{position: 'absolute', left: 560, top: 300}} width={420} height={300} viewBox="0 0 420 300">
          <path d="M400 20 C 300 10, 180 60, 110 190" fill="none" stroke={C.sun} strokeWidth={12} strokeLinecap="round" strokeDasharray={520} strokeDashoffset={520 * (1 - lerp(f, FZ + 10, FZ + 24))} />
          {f > FZ + 22 ? <path d="M70 150 L104 204 L160 170" fill="none" stroke={C.sun} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" /> : null}
        </svg>
      ) : null}
    </AbsoluteFill>
  );
};

/* ═════════ 2 · TITOLO ═════════ */
const Title: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = (d: number) => spring({frame: f - d, fps, config: {damping: 12, stiffness: 170, mass: 0.7}});
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Zoom sc={1.08 + f * 0.0012}>
        <Clip src="v/398.mp4" t={at(0.5, 0.9)} style={{filter: 'saturate(1.4) brightness(.8)'}} />
      </Zoom>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(255,120,60,.55) 0%, rgba(255,61,127,.35) 45%, rgba(11,16,38,.85) 100%)'}} />
      {/* sole con raggi */}
      <div style={{position: 'absolute', left: W / 2 - 330, top: 330, width: 660, height: 660, transform: `scale(${sp(0)}) rotate(${f * 0.6}deg)`}}>
        <svg viewBox="-100 -100 200 200" width={660} height={660}>
          {Array.from({length: 16}).map((_, i) => (
            <rect key={i} x={-5} y={-98} width={10} height={30} rx={5} fill={C.sun} transform={`rotate(${i * 22.5})`} />
          ))}
          <circle r={58} fill={C.sun} />
        </svg>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 560, textAlign: 'center', transform: `scale(${interpolate(sp(6), [0, 1], [3, 1])}) rotate(-5deg)`, opacity: Math.min(1, Math.max(0, (f - 6) / 3))}}>
        <div style={{fontFamily: F.meme, fontSize: 250, lineHeight: 0.92, color: '#fff', textShadow: `10px 10px 0 ${C.pink}, 20px 20px 0 #000`}}>FUERTE</div>
        <div style={{fontFamily: F.meme, fontSize: 250, lineHeight: 0.92, color: '#fff', textShadow: `10px 10px 0 ${C.sea}, 20px 20px 0 #000`}}>VENTURA</div>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1130, textAlign: 'center', transform: `translateY(${(1 - sp(22)) * 200}px) rotate(-5deg)`, opacity: sp(22)}}>
        <span style={{fontFamily: F.black, fontSize: 84, color: '#000', background: C.sun, padding: '6px 36px'}}>GIORNI 1 &amp; 2</span>
      </div>
      <Cap from={48} y={1340} size={58} font={F.body} anim="slide">un film di e con</Cap>
      <Cap from={58} y={1420} size={130} color={C.sun} anim="slam">Meme &amp; Aurora</Cap>
      <Cap from={96} y={1610} size={40} font={F.body} anim="slide">tratto da una storia (purtroppo) vera</Cap>
      <Vignette />
    </AbsoluteFill>
  );
};

/* ═════════ 3 · AUTO 03:40 ═════════ */
const Car: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const P = 78;
  const z = f >= P ? lerp(f, P, P + 6, 1, 2.7, ease) + (f - P) * 0.002 : 1 + f * 0.0006;
  return (
    <AbsoluteFill>
      <Zoom sc={z} ox={22} oy={66}>
        <Clip src="v/386.mp4" t={atFreeze(0.4, 0.4 + P / FPS + 0.2)} />
      </Zoom>
      <Stamp time="03:40" place="22 DIC · AUTOSTRADA A4" to={P} />
      <Cap from={16} to={P} y={1300} size={84}>Sveglia alle 02:30.{'\n'}Volontariamente.</Cap>
      <Flash at={P} len={5} max={0.7} />
      <Cap from={P + 6} y={330} size={110} anim="slam">Limite: 130</Cap>
      <Cap from={P + 28} y={470} size={150} color={C.red} anim="slam">Meme: 136</Cap>
      <Cap from={P + 62} y={1420} size={64} font={F.hand} rot={-3} color={C.sun}>«È il tachimetro che sbaglia»</Cap>
      <Vignette />
    </AbsoluteFill>
  );
};

/* ═════════ 4 · SELFIE MALPENSA ═════════ */
const Selfie: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const P = 40;
  const fz = f >= P;
  return (
    <AbsoluteFill>
      <Zoom sc={fz ? lerp(f, P, P + 6, 1, 1.22, ease) + (f - P) * 0.0008 : 1} oy={38} filter={fz ? 'contrast(1.12) saturate(.75)' : undefined}>
        <Clip src="v/wa.mp4" t={atFreeze(0, 1.25)} />
      </Zoom>
      <Stamp time="05:06" place="MILANO MALPENSA" to={P + 4} />
      <Cap from={6} to={P} y={1250} size={84}>La faccia di chi{'\n'}parte per le vacanze</Cap>
      <Flash at={P} len={6} />
      <CastCard from={P + 2} to={999} name="MEME" role="REGISTA · AUTISTA · VITTIMA" col={C.sea} lines={['Sveglio dalle 02:30', 'Entusiasmo: non pervenuto', 'Caffè: 4. Effetto: 0.']} />
    </AbsoluteFill>
  );
};

/* ═════════ 5 · GLOBO ═════════ */
const Globe: React.FC<{dur: number}> = ({dur}) => <GlobeFlight dur={dur} />;

/* ═════════ 6 · AURORA IN CABINA ═════════ */
const AuroraIntro: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const P = 165;
  const fz = f >= P;
  return (
    <AbsoluteFill>
      <Zoom sc={fz ? lerp(f, P, P + 6, 1, 1.18, ease) : 1} ox={55} oy={30} filter={fz ? 'contrast(1.1) saturate(1.2)' : undefined}>
        <Clip src="v/395.mp4" t={atFreeze(0.8, 0.8 + P / FPS)} />
      </Zoom>
      <Cap from={8} to={80} y={1280} size={84}>Intanto, al posto 23B…</Cap>
      <Cap from={92} to={P} y={1300} size={70} font={F.hand} color={C.sun} rot={-2}>(sì, occhiali da sole. In aereo.)</Cap>
      <Flash at={P} len={6} />
      <CastCard from={P + 2} to={999} name="AURORA" role="PROTAGONISTA · DIVA · GATTARA" col={C.pink} lines={['Occhiali da sole anche al chiuso', 'Ha dormito sopra 3 nazioni', 'Ride di Meme dal decollo']} />
    </AbsoluteFill>
  );
};

/* ═════════ 7-9 · FINESTRINO ═════════ */
const Wing1: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Clip src="v/397.mp4" t={at(2)} />
    <Stamp time="11:00" place="QUOTA: IN DISCESA" />
    <Cap from={20} y={1300} size={100}>Dal finestrino:</Cap>
  </AbsoluteFill>
);
const Wing2: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Zoom sc={1 + f * 0.0015}><Clip src="v/398.mp4" t={at(1)} /></Zoom>
      <Cap from={10} y={1180} size={260} color={C.sun} anim="slam">Marte.</Cap>
      <Cap from={48} y={1470} size={60} font={F.hand} rot={-2}>(versione con il mare)</Cap>
    </AbsoluteFill>
  );
};
const Landing: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Clip src="v/399.mp4" t={at(1.6)} />
      <Cap from={8} y={300} size={110}>Atterraggio</Cap>
      {f > 30 ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: 440, textAlign: 'center'}}>
          {[0, 1, 2, 3, 4].map((i) => {
            const a = lerp(f, 30 + i * 5, 34 + i * 5, 0, 1, Easing.out(Easing.back(3)));
            return <span key={i} style={{display: 'inline-block', fontSize: 110, color: i < 4 ? C.sun : 'rgba(255,255,255,.35)', transform: `scale(${a})`, textShadow: '0 6px 0 #000', margin: '0 6px'}}>★</span>;
          })}
        </div>
      ) : null}
      <Cap from={66} y={1330} size={70} font={F.hand} color={C.sun} rot={-2}>−1 stella: hanno applaudito.</Cap>
    </AbsoluteFill>
  );
};

/* ═════════ 10 · PIAZZALE ═════════ */
const Apron: React.FC<{dur: number}> = ({dur}) => (
  <AbsoluteFill>
    <Photo src="p/400.jpg" dur={dur} from={[1.25, 4, 2]} to={[1.1, -2, 0]} />
    <Stamp time="11:18" place="AEROPORTO DI FUERTEVENTURA" />
    <Cap from={14} y={1320} size={90}>4 ore e 15 dopo:{'\n'}maniche corte.</Cap>
  </AbsoluteFill>
);

/* ═════════ 11 · BAGAGLI ═════════ */
const Bags: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Clip src="v/403.mp4" t={atFreeze(0, 8.5)} />
      <Sub from={2} to={58} who="MEME">Aurora ha rotto il c***o.</Sub>
      <Sub from={64} to={128} who="MEME">Guarda, guarda… LA PRIMA!</Sub>
      <Achievement from={100} to={236} title="OBIETTIVO SBLOCCATO" text="Valigia uscita PER PRIMA dal nastro" />
      <Cap from={136} to={205} y={1300} size={56} font={F.hand} color={C.sun} rot={-2}>probabilità statistica: 0,3%</Cap>
      <Sub from={208} to={258} who="AURORA" col={C.pink}>Stai qua, vado io.</Sub>
      {f > 100 && f < 130 ? <Flash at={100} len={10} col={C.sun} max={0.5} /> : null}
    </AbsoluteFill>
  );
};

/* ═════════ 12 · STRADA / BENVENUTI ═════════ */
const Road: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = spring({frame: f - 3, fps, config: {damping: 11, stiffness: 190, mass: 0.7}});
  const row = (i: number) => lerp(f, 62 + i * 12, 72 + i * 12, 0, 1, ease);
  return (
    <AbsoluteFill>
      <Clip src="v/404.mp4" t={at(1.2)} style={{filter: 'saturate(1.25)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 290, textAlign: 'center', transform: `scale(${interpolate(sp, [0, 1], [2.6, 1])}) rotate(-4deg)`}}>
        <div style={{fontFamily: F.black, fontSize: 64, color: '#000', background: '#fff', display: 'inline-block', padding: '4px 30px'}}>BENVENUTI A</div>
        <div style={{fontFamily: F.meme, fontSize: 168, lineHeight: 1, color: C.sun, textShadow: `8px 8px 0 ${C.pink}, 16px 16px 0 #000`, marginTop: 10}}>FUERTEVENTURA</div>
      </div>
      {[['QUI', '22°C · sole', C.sun], ['MILANO', '3°C · nebbia', '#9fb3c8']].map(([a, b, col], i) => (
        <div key={i} style={{position: 'absolute', left: 90, right: 90, top: 1270 + i * 130, display: 'flex', opacity: row(i), transform: `translateX(${(1 - row(i)) * (i ? 200 : -200)}px)`}}>
          <div style={{width: 300, background: col as string, color: '#000', fontFamily: F.meme, fontSize: 76, padding: '10px 24px 4px'}}>{a}</div>
          <div style={{flex: 1, background: 'rgba(0,0,0,.82)', color: '#fff', fontFamily: F.body, fontWeight: 800, fontSize: 62, padding: '16px 28px'}}>{b}</div>
        </div>
      ))}
    </AbsoluteFill>
  );
};

/* ═════════ 13 · MAPPA ISOLA ═════════ */
const IslandRoute: React.FC<{dur: number}> = ({dur}) => (
  <AbsoluteFill>
    <Island dur={dur} mode="route" />
    <Cap from={30} to={dur - 50} y={250} size={110} color="#fff">35 km verso nord</Cap>
    <Cap from={70} to={dur - 50} y={1540} size={54} font={F.hand} color="#fff" bg="rgba(0,0,0,.75)" rot={-2}>paesaggio: sassi, capre, sassi.</Cap>
  </AbsoluteFill>
);
const IslandDunes: React.FC<{dur: number}> = ({dur}) => <Island dur={dur} mode="dunes" />;
const IslandTown: React.FC<{dur: number}> = ({dur}) => <Island dur={dur} mode="town" />;

/* ═════════ 14-16 · HOTEL + TORTORA ═════════ */
const Hotel: React.FC<{dur: number}> = ({dur}) => (
  <AbsoluteFill>
    <Photo src="p/407.jpg" dur={dur} from={[1.3, -4, 0]} to={[1.12, 2, 0]} e={ease} />
    <Stamp time="16:12" place="HOTEL · CORRALEJO" />
    <Cap from={12} y={1330} size={100}>Camera con vista.</Cap>
  </AbsoluteFill>
);
const Dove1: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const z = lerp(f, 40, 62, 1, 2.1, Easing.inOut(Easing.cubic));
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Img src={staticFile('p/411.jpg')} style={{position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(40px) brightness(.6)', transform: 'scale(1.2)'}} />
      <Zoom sc={z} ox={20} oy={49}>
        <Img src={staticFile('p/411.jpg')} style={{position: 'absolute', left: 0, top: 240, width: W, height: 1440}} />
        {f > 24 ? <div style={{position: 'absolute', left: 70, top: 830, width: 250, height: 210, border: `9px solid ${C.red}`, borderRadius: '50%', transform: `scale(${lerp(f, 24, 32, 1.8, 1, ease)})`, opacity: lerp(f, 24, 28)}} /> : null}
      </Zoom>
      <Cap from={8} y={1500} size={90}>…e con vicino di casa.</Cap>
    </AbsoluteFill>
  );
};
const Dove2: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const st = f < 34 ? 0 : f < 68 ? 1 : 2;
  const z = [1.15, 1.9, 3.1][st] + (f % 34) * 0.003;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Zoom sc={z} ox={50} oy={57}>
        <Img src={staticFile('p/413.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </Zoom>
      <Flash at={0} len={4} max={0.6} /><Flash at={34} len={4} max={0.6} /><Flash at={68} len={4} max={0.6} />
      <Cap from={4} to={34} y={320} size={130} anim="slam">Ci fissa.</Cap>
      <Cap from={36} to={68} y={320} size={130} anim="slam">Da 20 minuti.</Cap>
      <Cap from={70} y={300} size={110} color={C.red} anim="slam">Non sbatte{'\n'}le palpebre.</Cap>
      <Cap from={96} y={1400} size={60} bg="#fff" color="#000" font={F.black}>LA TORTORA · antagonista</Cap>
      <Vignette amt={0.4 + st * 0.2} />
    </AbsoluteFill>
  );
};

/* ═════════ 17 · CARTELLO "QUELLA SERA" ═════════ */
const NightCard: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: 'radial-gradient(circle at 70% 25%, #23306b 0%, #0B1026 60%)'}}>
      <div style={{position: 'absolute', right: 150, top: 330, width: 240, height: 240, borderRadius: '50%', background: '#FFF4CC', boxShadow: '0 0 120px 40px rgba(255,244,204,.35)'}} />
      {Array.from({length: 40}).map((_, i) => (
        <div key={i} style={{position: 'absolute', left: (i * 397) % W, top: (i * 733) % 1300, width: 6, height: 6, borderRadius: 3, background: '#fff', opacity: 0.3 + 0.7 * Math.abs(Math.sin(f / 9 + i))}} />
      ))}
      <Cap y={900} size={150} font={F.hand} color="#fff" anim="type" outline={0.01}>Quella sera…</Cap>
    </AbsoluteFill>
  );
};

/* ═════════ 18-21 · GATTI ═════════ */
const Cat1: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Clip src="v/418.mp4" t={at(0.3)} />
    <Stamp time="20:45" place="GIARDINO DELL'HOTEL" to={70} />
    <Cap from={14} to={86} y={1280} size={90}>Aurora ha trovato{'\n'}un gatto.</Cap>
    <Cap from={92} y={1280} size={90} color={C.sun}>Fine del viaggio{'\n'}per Meme.</Cap>
  </AbsoluteFill>
);
const Cat2: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Clip src="v/419.mp4" t={at(2.5)} />
    <Sub from={24} to={84} who="AURORA" col={C.pink}>Il gatto con gli stivali!</Sub>
  </AbsoluteFill>
);
const Cat3: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const n = 1 + Math.floor(lerp(f, 10, 100, 0, 46));
  return (
    <AbsoluteFill>
      <Clip src="v/420.mp4" t={at(0.3)} />
      <div style={{position: 'absolute', left: 60, top: 220, background: 'rgba(0,0,0,.8)', borderLeft: `12px solid ${C.pink}`, padding: '14px 26px'}}>
        <div style={{fontFamily: F.black, fontSize: 34, color: '#fff', letterSpacing: 2}}>CAREZZE AL GATTO</div>
        <div style={{fontFamily: F.meme, fontSize: 130, color: C.pink, lineHeight: 1}}>{n}</div>
      </div>
      <div style={{position: 'absolute', right: 60, top: 220, background: 'rgba(0,0,0,.8)', borderRight: `12px solid ${C.sea}`, padding: '14px 26px', textAlign: 'right', opacity: lerp(f, 40, 48)}}>
        <div style={{fontFamily: F.black, fontSize: 34, color: '#fff', letterSpacing: 2}}>CAREZZE A MEME</div>
        <div style={{fontFamily: F.meme, fontSize: 130, color: C.sea, lineHeight: 1}}>0</div>
      </div>
    </AbsoluteFill>
  );
};
const Cat4: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const P = 118;
  const fz = f >= P;
  const sp = spring({frame: f - P - 26, fps, config: {damping: 12, stiffness: 200}});
  return (
    <AbsoluteFill>
      <Zoom sc={fz ? lerp(f, P, P + 7, 1, 2.1, ease) + (f - P) * 0.001 : 1 + f * 0.001} ox={34} oy={64}>
        <Clip src="v/421.mp4" t={atFreeze(0.1, 0.1 + P / FPS)} />
      </Zoom>
      <Sub from={10} to={86} who="MEME">C’è scritto: NO PISAR.</Sub>
      <Flash at={P} len={6} />
      <Cap from={P + 4} y={270} size={84} bg="#fff" color="#0a7a4a" font={F.black}>«NO PISAR EL CÉSPED»</Cap>
      {f > P + 26 ? (
        <div style={{position: 'absolute', left: 60, right: 60, top: 1250, display: 'flex', justifyContent: 'center', alignItems: 'stretch', transform: `scale(${interpolate(sp, [0, 1], [2.5, 1])})`, opacity: Math.min(1, sp * 2)}}>
          <div style={{background: '#fff', color: '#000', fontFamily: F.meme, fontSize: 70, padding: '18px 22px 8px'}}>REGOLAMENTO</div>
          <div style={{background: '#000', color: '#fff', fontFamily: F.meme, fontSize: 100, padding: '4px 22px 0'}}>0</div>
          <div style={{background: C.sun, color: '#000', fontFamily: F.meme, fontSize: 100, padding: '4px 22px 0'}}>1</div>
          <div style={{background: '#fff', color: '#000', fontFamily: F.meme, fontSize: 70, padding: '18px 22px 8px'}}>GATTO</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/* ═════════ 22 · GIORNO 2 ═════════ */
const Day2: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = spring({frame: f - 4, fps, config: {damping: 10, stiffness: 200, mass: 0.7}});
  return (
    <AbsoluteFill style={{background: C.sun, overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: W / 2 - 1500, top: H / 2 - 1500, width: 3000, height: 3000, background: `repeating-conic-gradient(${C.sun} 0 10deg, #FFB020 10deg 20deg)`, transform: `rotate(${f * 0.8}deg)`}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 640, textAlign: 'center', transform: `scale(${interpolate(sp, [0, 1], [4, 1])}) rotate(-6deg)`}}>
        <div style={{fontFamily: F.meme, fontSize: 300, lineHeight: 0.9, color: '#fff', textShadow: `12px 12px 0 ${C.pink}, 24px 24px 0 #000`}}>GIORNO</div>
        <div style={{fontFamily: F.meme, fontSize: 520, lineHeight: 0.9, color: '#fff', textShadow: `12px 12px 0 ${C.pink}, 24px 24px 0 #000`}}>2</div>
      </div>
      <Cap from={30} y={1500} size={60} bg="#000" font={F.black}>23 DICEMBRE · MISSIONE: SPIAGGIA</Cap>
    </AbsoluteFill>
  );
};

/* ═════════ 24-27 · DUNE ═════════ */
const Dunes1: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Clip src="v/423.mp4" t={at(0.2)} style={{filter: 'saturate(1.15)'}} />
    <Stamp time="11:08" place="DUNE DI CORRALEJO" />
    <Cap from={60} y={1330} size={110}>Vento: sì.</Cap>
  </AbsoluteFill>
);
const Dunes2: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Clip src="v/424.mp4" t={at(0.8)} style={{filter: 'saturate(1.15)'}} />
    <Cap from={8} y={500} size={250} anim="slam">Sahara?</Cap>
  </AbsoluteFill>
);
const Dunes3: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Clip src="v/425.mp4" t={at(0.4)} style={{filter: 'saturate(1.15)'}} />
    <Cap from={6} y={480} size={170} color={C.pink} anim="slam">No.{'\n'}Corralejo.</Cap>
    <Cap from={40} y={1400} size={54} font={F.hand} rot={-2}>(il Sahara è 100 km più in là, giuro)</Cap>
  </AbsoluteFill>
);
const DunePhotos: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const second = f >= 48;
  const l = second ? f - 48 : f;
  const tilt = second ? 3 : -3;
  return (
    <AbsoluteFill style={{background: `linear-gradient(160deg, ${C.sand}, #e8a94f)`}}>
      <div style={{position: 'absolute', left: 90, top: 250, width: 900, height: 1330, background: '#fff', padding: '34px 34px 150px', boxShadow: '0 30px 80px rgba(0,0,0,.45)', transform: `rotate(${tilt}deg) scale(${lerp(l, 0, 6, 1.25, 1, ease) + l * 0.0008})`}}>
        <div style={{width: '100%', height: '100%', overflow: 'hidden'}}>
          <Img src={staticFile(second ? 'p/431.jpg' : 'p/430.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.05 + l * 0.002})`}} />
        </div>
        <div style={{fontFamily: F.hand, fontSize: 62, color: '#222', textAlign: 'center', marginTop: 26}}>{second ? 'la diva delle dune' : 'Corralejo, 23.12'}</div>
      </div>
      <Flash at={0} len={6} /><Flash at={48} len={6} />
    </AbsoluteFill>
  );
};

/* ═════════ 28 · LA CAMMINATA (pubblicità profumo) ═════════ */
const Walk: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const SL = 240; // fine slow-mo
  const slow = f < SL;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {slow ? (
        <Zoom sc={lerp(f, 0, SL, 1.9, 1.25, Easing.out(Easing.quad))} ox={50} oy={62} filter="saturate(1.25) contrast(1.05) brightness(1.06)">
          <Clip src="v/426s.mp4" t={at(21)} />
        </Zoom>
      ) : (
        <Clip src="v/426.mp4" t={at(14.5)} />
      )}
      {slow ? <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 55%, rgba(255,200,150,.0) 30%, rgba(255,150,120,.28) 100%)', mixBlendMode: 'screen'}} /> : null}
      <Bars amt={slow ? lerp(f, 0, 14, 0, 1, ease) : lerp(f, SL, SL + 5, 1, 0)} />
      {slow ? (
        <>
          <Cap from={16} to={84} y={330} size={84} font={F.hand} color="#fff" anim="type" outline={0.01}>E poi, dal nulla…</Cap>
          <div style={{position: 'absolute', left: 0, right: 0, top: 300, textAlign: 'center', opacity: lerp(f, 100, 130) * lerp(f, SL - 6, SL, 1, 0)}}>
            <div style={{fontFamily: F.bebas, fontSize: 190, color: '#fff', letterSpacing: lerp(f, 100, SL, 20, 46), textShadow: '0 4px 30px rgba(0,0,0,.5)', marginLeft: 40}}>AURORA</div>
            <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 46, color: '#fff', letterSpacing: 16, opacity: lerp(f, 135, 155), textShadow: '0 2px 16px rgba(0,0,0,.8)'}}>EAU DE DUNE</div>
          </div>
          <div style={{position: 'absolute', left: 0, right: 0, top: 1540, textAlign: 'center', fontFamily: F.body, fontStyle: 'italic', fontSize: 46, color: '#fff', opacity: lerp(f, 165, 185) * lerp(f, SL - 6, SL, 1, 0), textShadow: '0 2px 14px #000'}}>Il nuovo profumo. Sa di sabbia.</div>
        </>
      ) : null}
      <Flash at={SL} len={4} max={0.5} />
      <Sub from={SL + 40} to={SL + 76} who="AURORA" col={C.pink}>Allora.</Sub>
      <Cap from={SL + 48} y={300} size={84}>400 metri a piedi{'\n'}per dire «allora».</Cap>
    </AbsoluteFill>
  );
};

/* ═════════ 29-32 · L'ONDA ═════════ */
const Feet: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Clip src="v/434.mp4" t={at(0)} />
    <Stamp time="11:28" place="SPIAGGIA · OCEANO ATLANTICO" />
    <Cap from={20} y={560} size={130}>Relax totale.</Cap>
  </AbsoluteFill>
);
const Sea: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Clip src="v/433.mp4" t={at(0.8)} />
    <Cap from={8} y={1250} size={130}>Mare: «calmo».</Cap>
  </AbsoluteFill>
);
const Wave: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Zoom sc={1 + Math.max(0, f - 14) * 0.004} rot={f > 16 ? Math.sin(f * 1.7) * 1.5 : 0}>
        <Clip src="v/434.mp4" t={at(2.3)} />
      </Zoom>
      <Cap from={4} to={22} y={560} size={110} font={F.hand} color={C.sun}>Nessun pericolo.</Cap>
      <Flash at={22} len={8} max={0.8} />
      <Cap from={24} y={700} size={280} color={C.red} anim="slam" rot={-6}>Ah.</Cap>
    </AbsoluteFill>
  );
};
const Later: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: `linear-gradient(180deg, ${C.sea}, #0a7f96)`, overflow: 'hidden'}}>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} style={{position: 'absolute', left: -200 + ((f * (3 + i) + i * 300) % 400) - 200, top: 200 + i * 300, width: W + 800, height: 120, background: 'repeating-radial-gradient(ellipse at 50% 100%, rgba(255,255,255,.14) 0 30px, transparent 30px 90px)', opacity: 0.7}} />
      ))}
      <Cap y={800} size={150} font={F.hand} color="#fff" outline={8} rot={-4} anim="pop">Poco dopo…</Cap>
    </AbsoluteFill>
  );
};

/* ═════════ 33 · INTERVISTA ═════════ */
export const IV_SEGS: [number, number][] = [[0, 6.0], [8.1, 13.2], [13.25, 15.6], [23.7, 26.6], [30.7, 33.6]];
const ivStarts = IV_SEGS.reduce<number[]>((a, [s0, s1], i) => [...a, i ? a[i - 1] + Math.round((IV_SEGS[i - 1][1] - IV_SEGS[i - 1][0]) * FPS) : 0], []);
export const IV_DUR = ivStarts[ivStarts.length - 1] + Math.round((IV_SEGS[4][1] - IV_SEGS[4][0]) * FPS);
export const ivAudio = (): AudioCue[] => IV_SEGS.map(([a, b], i) => ({src: 'a/vo_435.m4a', from: ivStarts[i], start: a, len: Math.round((b - a) * FPS), vol: 1.15}));
const Interview: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  let seg = 0;
  ivStarts.forEach((st, i) => { if (f >= st) seg = i; });
  const loc = f - ivStarts[seg];
  const t = IV_SEGS[seg][0] + loc / FPS;
  const zooms = [1, 1.14, 1.0, 1.18, 1.08];
  const S = ivStarts;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Zoom sc={zooms[seg] + loc * 0.0004} oy={35}>
        <Clip src="v/435.mp4" t={() => t} />
      </Zoom>
      {ivStarts.slice(1).map((st) => <Flash key={st} at={st} len={3} max={0.35} />)}
      <div style={{position: 'absolute', right: 50, top: 190, display: 'flex', alignItems: 'center', gap: 14, background: 'rgba(0,0,0,.7)', padding: '10px 20px'}}>
        <div style={{width: 26, height: 26, borderRadius: 13, background: C.red, opacity: Math.floor(f / 15) % 2 ? 1 : 0.3}} />
        <div style={{fontFamily: F.black, fontSize: 36, color: '#fff'}}>IN DIRETTA</div>
      </div>
      <NewsBar from={14} to={S[1] - 2} head="Onda anomala travolge due turisti italiani" ticker="FUERTEVENTURA — Coppia sorpresa da un’onda mentre «prendeva il sole» ··· Pareo in gravi condizioni ··· Il Gatto con gli Stivali: «Io l’avevo detto» ··· La tortora continua a fissare ···" />
      <Sub from={4} to={108} who="MEME · INVIATO SPECIALE" y={1230}>Aurora, raccontaci cos’è appena successo.</Sub>
      <Sub from={110} to={S[1] - 2} who="MEME · INVIATO SPECIALE" y={1230}>Perché siamo in questa situazione?</Sub>
      {f >= S[1] ? (
        <div style={{position: 'absolute', left: 50, top: 190, opacity: lerp(f, S[1], S[1] + 8)}}>
          <div style={{background: C.pink, color: '#fff', fontFamily: F.meme, fontSize: 60, padding: '6px 22px 0', display: 'inline-block'}}>AURORA</div><br />
          <div style={{background: '#fff', color: '#000', fontFamily: F.black, fontSize: 30, padding: '6px 16px', display: 'inline-block'}}>SOPRAVVISSUTA</div>
        </div>
      ) : null}
      <Sub from={S[1] + 4} to={S[1] + 72} who="AURORA" col={C.pink}>Eravamo… in una fratta.</Sub>
      <Sub from={S[1] + 76} to={S[1] + 108} who="MEME">Cosa infrattavamo?</Sub>
      <Sub from={S[1] + 110} to={S[2]} who="AURORA" col={C.pink}>Niente. Prendevamo il sole.</Sub>
      <Cap from={S[1] + 126} to={S[2]} y={560} size={170} color={C.red} rot={-12} anim="slam">Certo.</Cap>
      <Sub from={S[2] + 2} to={S[3]} who="AURORA" col={C.pink}>Era tutto troppo bello, troppo tranquillo…</Sub>
      <Sub from={S[3] + 4} to={S[4]} who="AURORA" col={C.pink}>…e un’onda ha deciso di…</Sub>
      <Cap from={S[4] + 8} to={S[4] + 60} y={1250} size={130} color={C.sea} anim="slam">Completamente{'\n'}lavati.</Cap>
      <Sub from={S[4] + 52} to={IV_DUR} who="AURORA" col={C.pink}>È freddo.</Sub>
    </AbsoluteFill>
  );
};

/* ═════════ 34 · ASCIUGATURA ═════════ */
const Drying: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const A = 90, B = 165;
  const burst = ['436', '437', '438', '440', '441'];
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {f < A ? <Clip src="v/442.mp4" t={at(0.3)} /> : f < B ? (
        <Zoom sc={1.5 + (f - A) * 0.004} ox={50} oy={60}>
          <Img src={staticFile(`p/${burst[Math.floor((f - A) / 5) % 5]}.jpg`)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
        </Zoom>
      ) : <Clip src="v/442.mp4" t={(ff) => 12 + (ff - B) / FPS} />}
      <Cap from={8} to={A} y={300} size={100}>Fase 1:{'\n'}asciugatura.</Cap>
      <Cap from={A + 4} to={B} y={300} size={90} color={C.sun}>Metodo:{'\n'}vento + speranza.</Cap>
      <Cap from={B + 6} y={1300} size={78}>Tempo stimato:{'\n'}3-5 giorni lavorativi.</Cap>
      <Flash at={A} len={4} max={0.6} /><Flash at={B} len={4} max={0.6} />
    </AbsoluteFill>
  );
};

/* ═════════ 35 · L'ASCIUGATORE (trailer) ═════════ */
const Hero: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const card = (a: number, b: number, txt: string, size = 120) =>
    f >= a && f < b ? (
      <AbsoluteFill style={{background: '#000', justifyContent: 'center', alignItems: 'center'}}>
        <div style={{fontFamily: F.bebas, fontSize: size, color: '#E9D8A6', letterSpacing: lerp(f, a, b, 10, 26), opacity: lerp(f, a, a + 10) * lerp(f, b - 8, b, 1, 0), textAlign: 'center', whiteSpace: 'pre-line', lineHeight: 1.1, transform: `scale(${lerp(f, a, b, 0.94, 1.06)})`}}>{txt}</div>
      </AbsoluteFill>
    ) : null;
  const BL = 360; // esplosione finale
  const sp = spring({frame: f - BL - 4, fps, config: {damping: 11, stiffness: 190, mass: 0.8}});
  const dip = f >= 300 && f < BL;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Zoom sc={f >= BL ? lerp(f, BL, dur, 1.35, 1.05, Easing.out(Easing.quad)) : dip ? 1.9 : 1.12 + f * 0.0006} ox={48} oy={dip ? 30 : 42} filter={`contrast(1.18) saturate(${dip ? 0.5 : 1.25}) brightness(${f >= BL ? 1.05 : 0.95})`}>
        <Clip src="v/330s.mp4" t={(ff) => (ff >= BL ? 1.6 + ((ff - BL) / FPS) * 0.75 : dip ? 7.6 + ((ff - 300) / FPS) * 0.35 : 2.2 + (ff / FPS) * 0.85)} />
      </Zoom>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(255,170,60,.22), rgba(0,40,90,.25))', mixBlendMode: 'overlay'}} />
      <Bars amt={1} h={250} />
      {card(0, 64, 'QUEST’INVERNO')}
      {card(150, 200, 'UN UOMO.')}
      {card(255, 300, 'UN PAREO.')}
      {dip ? <Cap from={308} to={BL} y={1380} size={100} font={F.bebas} color="#fff" anim="type" outline={4} ls={10}>NESSUNA DIGNITÀ.</Cap> : null}
      <Flash at={64} len={8} /><Flash at={200} len={8} /><Flash at={BL} len={14} />
      {f >= BL + 4 ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: 1130, textAlign: 'center', transform: `scale(${interpolate(sp, [0, 1], [3.4, 1])})`, opacity: Math.min(1, sp * 3)}}>
          <div style={{fontFamily: F.bebas, fontSize: 50, color: '#fff', letterSpacing: 16}}>MEME È</div>
          <div style={{fontFamily: F.meme, fontSize: 176, lineHeight: 1, color: '#E9D8A6', textShadow: '0 0 40px rgba(255,180,60,.8), 8px 8px 0 #000', letterSpacing: 2}}>L’ASCIUGATORE</div>
        </div>
      ) : null}
      <Cap from={BL + 60} y={1420} size={50} font={F.bebas} color="#fff" ls={10} anim="slide" outline={3}>PROSSIMAMENTE IN NESSUN CINEMA</Cap>
      {f >= BL + 96 ? (
        <div style={{position: 'absolute', left: 80, right: 80, top: 300, textAlign: 'center', opacity: lerp(f, BL + 96, BL + 108)}}>
          <div style={{fontSize: 70, color: C.sun, letterSpacing: 10}}>★★★★★</div>
          <div style={{fontFamily: F.body, fontStyle: 'italic', fontWeight: 800, fontSize: 52, color: '#fff', textShadow: '0 3px 12px #000', lineHeight: 1.25}}>«L’ho visto dal vivo.{'\n'}Purtroppo.»</div>
          <div style={{fontFamily: F.bebas, fontSize: 44, color: '#E9D8A6', letterSpacing: 8, marginTop: 6}}>— AURORA</div>
        </div>
      ) : null}
      <Vignette amt={0.6} />
    </AbsoluteFill>
  );
};

/* ═════════ 37-38 · CORRALEJO ═════════ */
const Town: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Clip src="v/443.mp4" t={at(0.4)} />
    <Stamp time="17:26" place="CORRALEJO · LUNGOMARE" />
    <Cap from={50} to={104} y={1320} size={90}>Arte: sculture di sabbia.</Cap>
    <Cap from={108} y={1320} size={100} color={C.sun}>Cane: perplesso.</Cap>
  </AbsoluteFill>
);
const Guide: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Clip src="v/444.mp4" t={atFreeze(0, 13.9)} />
      <div style={{position: 'absolute', left: 50, top: 190, transform: `translateX(${lerp(f, 0, 10, -700, 0, ease)}px)`}}>
        <div style={{background: C.pink, color: '#fff', fontFamily: F.meme, fontSize: 60, padding: '6px 22px 0', display: 'inline-block'}}>AURORA</div><br />
        <div style={{background: '#fff', color: '#000', fontFamily: F.black, fontSize: 30, padding: '6px 16px', display: 'inline-block'}}>GUIDA TURISTICA (non autorizzata)</div>
      </div>
      <Sub from={16} to={62} who="AURORA" col={C.pink}>Non lo so.</Sub>
      <Sub from={106} to={128} who="AURORA" col={C.pink}>Non lo so.</Sub>
      <Sub from={130} to={168} who="AURORA" col={C.pink}>Non è professionale.</Sub>
      <Sub from={170} to={208} who="AURORA" col={C.pink}>Non me lo ricordo.</Sub>
      <Sub from={212} to={250} who="AURORA" col={C.pink}>Siamo a fare un giro.</Sub>
      <Sub from={252} to={312} who="AURORA" col={C.pink}>Guarda, c’è un gabbiano lì!</Sub>
      <Sub from={322} to={372} who="AURORA" col={C.pink}>Che carino!</Sub>
      <Sub from={386} to={dur} who="AURORA" col={C.pink}>Che piccolo!</Sub>
      {f > 176 ? (
        <div style={{position: 'absolute', left: 60, right: 60, top: 420, background: 'rgba(0,0,0,.82)', borderLeft: `12px solid ${C.sun}`, padding: '16px 26px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', transform: `scale(${lerp(f, 176, 184, 0.6, 1, Easing.out(Easing.back(2)))})`, opacity: lerp(f, 176, 180)}}>
          <div style={{fontFamily: F.black, fontSize: 36, color: '#fff', lineHeight: 1.15}}>INFORMAZIONI<br />TURISTICHE FORNITE</div>
          <div style={{fontFamily: F.meme, fontSize: 130, color: C.sun, lineHeight: 1}}>0</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/* ═════════ 39 · ALASSIO ═════════ */
const Alassio: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const P = 78;
  const z = f < P ? 1.06 + f * 0.0012 : lerp(f, P, P + 7, 1.15, 2.2, ease) + (f - P) * 0.0015;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Zoom sc={z} ox={36} oy={32}>
        <Img src={staticFile('p/445.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </Zoom>
      <Stamp time="17:40" place="CORRALEJO" to={P} />
      <Cap from={10} to={P} y={1300} size={110}>2.830 km di volo…</Cap>
      <Flash at={P} len={5} max={0.6} />
      <Cap from={P + 8} y={1250} size={120} color={C.sun} anim="slam">…per finire{'\n'}ad Alassio.</Cap>
    </AbsoluteFill>
  );
};

/* ═════════ 40 · STESSA FACCIA ═════════ */
const Faces: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const a = lerp(f, 0, 10, 0, 1, ease);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: H / 2 - 6, overflow: 'hidden', transform: `translateX(${(1 - a) * -W}px)`}}>
        <div style={{position: 'absolute', left: 0, top: -360, width: W, height: H, transform: 'scale(1.15)'}}>
          <Clip src="v/wa.mp4" t={() => 1.25} />
        </div>
        <div style={{position: 'absolute', left: 40, top: 190, background: C.sea, color: '#fff', fontFamily: F.meme, fontSize: 60, padding: '6px 22px 0'}}>GIORNO 1 · 05:06</div>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: H / 2 - 6, overflow: 'hidden', transform: `translateX(${(1 - a) * W}px)`}}>
        <Img src={staticFile('p/447.jpg')} style={{position: 'absolute', left: 0, top: -330, width: W, height: 1440, objectFit: 'cover', transform: 'scale(1.1)'}} />
        <div style={{position: 'absolute', right: 40, bottom: 330, background: C.pink, color: '#fff', fontFamily: F.meme, fontSize: 60, padding: '6px 22px 0'}}>GIORNO 2 · 18:21</div>
      </div>
      <Cap from={36} y={860} size={138} color={C.sun} anim="slam" rot={-5}>Stessa faccia.</Cap>
      <Cap from={84} y={1050} size={64} font={F.hand} rot={-5}>(ma abbronzata)</Cap>
    </AbsoluteFill>
  );
};

/* ═════════ 41-42 · LUNA + TITOLI DI CODA ═════════ */
const Moon: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Clip src="v/455.mp4" t={atFreeze(0.3, 12.6)} style={{filter: 'brightness(1.7) contrast(1.05)'}} />
    <Stamp time="19:48" place="DUNE · LUNA PIENA" to={150} col="#FFF4CC" />
    <Cap from={170} y={1250} size={96} font={F.hand} color="#FFF4CC" anim="type" outline={0.01}>Fine dei primi{'\n'}due giorni.</Cap>
    <Vignette amt={0.5} />
  </AbsoluteFill>
);
const CREDITS: [string, string][] = [
  ['REGIA', 'Meme'],
  ['PROTAGONISTA', 'Aurora'],
  ['ASCIUGATURA PAREO', 'Meme'],
  ['ADDETTA AI GATTI', 'Aurora'],
  ['NEL RUOLO DEL GATTO', 'Il Gatto con gli Stivali'],
  ['ANTAGONISTA', 'La Tortora'],
  ['EFFETTI SPECIALI', 'Oceano Atlantico'],
  ['GUIDA TURISTICA', '«Non lo so»'],
  ['CATERING', 'Muretto di Alassio'],
  ['VALIGIA', 'uscita per prima'],
];
const Credits: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const END = dur - 150;
  const y = lerp(f, 0, END, H - 250, -CREDITS.length * 200 - 500);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{filter: 'blur(14px) brightness(.55)', transform: 'scale(1.1)'}}>
        <Clip src="v/455.mp4" t={() => 12.6} />
      </AbsoluteFill>
      {f < END + 10 ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: y, textAlign: 'center'}}>
          {CREDITS.map(([a, b], i) => (
            <div key={i} style={{height: 200}}>
              <div style={{fontFamily: F.bebas, fontSize: 44, color: C.sun, letterSpacing: 10}}>{a}</div>
              <div style={{fontFamily: F.meme, fontSize: 84, color: '#fff', textTransform: 'uppercase'}}>{b}</div>
            </div>
          ))}
          <div style={{fontFamily: F.body, fontStyle: 'italic', fontSize: 40, color: '#fff', opacity: 0.85, padding: '60px 120px 0', lineHeight: 1.4}}>Nessun pareo è stato maltrattato durante le riprese.<br />La dignità di Meme, sì.</div>
        </div>
      ) : null}
      {f >= END ? (
        <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', opacity: lerp(f, END, END + 12)}}>
          <div style={{fontFamily: F.meme, fontSize: 200, color: '#fff', textShadow: `10px 10px 0 ${C.pink}`, transform: `rotate(-5deg) scale(${lerp(f, END, dur, 0.95, 1.08)})`}}>CONTINUA…</div>
          <div style={{fontFamily: F.black, fontSize: 54, color: '#000', background: C.sun, padding: '6px 30px', marginTop: 50, transform: 'rotate(-5deg)', opacity: lerp(f, END + 24, END + 34)}}>GIORNO 3: PROSSIMAMENTE</div>
          <div style={{fontFamily: F.hand, fontSize: 46, color: '#fff', marginTop: 90, opacity: lerp(f, END + 60, END + 72)}}>(la tortora vi sta ancora fissando)</div>
        </AbsoluteFill>
      ) : null}
      <Vignette amt={0.6} />
    </AbsoluteFill>
  );
};

/* ═════════ SCALETTA ═════════ */
export const SHOTS: ShotDef[] = [
  {id: 'cold', dur: 348, C: Cold, mus: 0, audio: [clipAudio('330', 1.75, 75, 0.9)], sfx: [[75, 'scratch', 1], [83, 'boom', 0.9], [150, 'pop', 0.8], [234, 'boom', 0.8], [258, 'rewind', 0.9], [300, 'rewind', 0.8]]},
  {id: 'title', dur: s(5.5), tin: 'flash', C: Title, sfx: [[0, 'impact', 0.9], [6, 'whoosh', 0.7], [58, 'boom', 0.7]]},
  {id: 'car', dur: s(6.6), tin: 'whipL', C: Car, audio: [clipAudio('386', 0.4, 78, 0.5)], sfx: [[0, 'whoosh', 0.6], [78, 'boom', 0.9], [106, 'boom', 1], [140, 'pop', 0.8]]},
  {id: 'selfie', dur: s(6.4), tin: 'zoom', C: Selfie, audio: [clipAudio('wa', 0, 38, 0.6)], sfx: [[0, 'whoosh2', 0.6], [40, 'boom', 1], [44, 'shutter', 0.8]]},
  {id: 'globe', dur: s(15), tin: 'iris', C: Globe, sfx: [[0, 'whoosh2', 0.6], [36, 'riser', 0.6], [398, 'pop', 0.9], [400, 'ding', 0.5]]},
  {id: 'aurora', dur: 240, tin: 'whipL', C: AuroraIntro, audio: [clipAudio('395', 0.8, 165, 0.7)], sfx: [[0, 'whoosh', 0.7], [165, 'boom', 1], [169, 'shutter', 0.8]]},
  {id: 'wing1', dur: s(3), tin: 'whipU', C: Wing1, audio: [clipAudio('397', 2, 90, 0.35)], sfx: [[0, 'whoosh', 0.6]]},
  {id: 'wing2', dur: s(3.5), tin: 'cut', C: Wing2, audio: [clipAudio('398', 1, 105, 0.35)], sfx: [[10, 'boom', 0.9]]},
  {id: 'landing', dur: s(4), tin: 'whipR', C: Landing, audio: [clipAudio('399', 1.6, 120, 0.6)], sfx: [[0, 'whoosh', 0.6], [30, 'tick'], [35, 'tick'], [40, 'tick'], [45, 'tick'], [66, 'pop', 0.8]]},
  {id: 'apron', dur: s(2.4), tin: 'flash', C: Apron, sfx: [[0, 'shutter', 1]]},
  {id: 'bags', dur: s(9), tin: 'whipL', C: Bags, mus: 0.3, audio: [clipAudio('403', 0, 255, 1)], sfx: [[0, 'whoosh', 0.6], [100, 'ding', 0.9]]},
  {id: 'road', dur: s(5.5), tin: 'zoom', C: Road, audio: [clipAudio('404', 1.2, 165, 0.25)], sfx: [[0, 'impact', 0.7], [62, 'pop', 0.7], [74, 'pop', 0.7]]},
  {id: 'island', dur: s(7.5), tin: 'iris', C: IslandRoute, sfx: [[0, 'whoosh2', 0.6], [10, 'pop', 0.8], [176, 'pop', 0.9]]},
  {id: 'hotel', dur: s(2.8), tin: 'whipU', C: Hotel, sfx: [[0, 'whoosh', 0.6]]},
  {id: 'dove1', dur: s(3), tin: 'whipL', C: Dove1, sfx: [[0, 'whoosh', 0.6], [24, 'pop', 0.9], [42, 'whoosh2', 0.5]]},
  {id: 'dove2', dur: s(4.6), tin: 'cut', C: Dove2, mus: 0.35, sfx: [[0, 'boom', 0.8], [34, 'boom', 0.9], [68, 'boom', 1], [96, 'pop', 0.7]]},
  {id: 'nightcard', dur: s(2.2), tin: 'dip', C: NightCard},
  {id: 'cat1', dur: s(5.6), tin: 'fade', C: Cat1, audio: [clipAudio('418', 0.3, 168, 0.5)]},
  {id: 'cat2', dur: s(3.6), tin: 'whipL', C: Cat2, mus: 0.45, audio: [clipAudio('419', 2.5, 108, 1)], sfx: [[0, 'whoosh', 0.5]]},
  {id: 'cat3', dur: s(4), tin: 'whipR', C: Cat3, audio: [clipAudio('420', 0.3, 120, 0.5)], sfx: [[0, 'whoosh', 0.5], [40, 'pop', 0.8]]},
  {id: 'cat4', dur: s(7.4), tin: 'cut', C: Cat4, mus: 0.5, audio: [clipAudio('421', 0.1, 118, 1)], sfx: [[118, 'shutter', 0.9], [144, 'boom', 1]]},
  {id: 'day2', dur: s(3.2), tin: 'push', C: Day2, sfx: [[4, 'impact', 0.8], [30, 'pop', 0.7]]},
  {id: 'islandD', dur: s(3.6), tin: 'iris', C: IslandDunes, sfx: [[0, 'whoosh2', 0.6], [12, 'pop', 0.9]]},
  {id: 'dunes1', dur: s(5), tin: 'whipL', C: Dunes1, audio: [clipAudio('423', 0.2, 150, 0.5)], sfx: [[0, 'whoosh', 0.6], [60, 'pop', 0.7]]},
  {id: 'dunes2', dur: s(3), tin: 'whipL', C: Dunes2, audio: [clipAudio('424', 0.8, 90, 0.4)], sfx: [[0, 'whoosh', 0.6], [8, 'boom', 0.9]]},
  {id: 'dunes3', dur: s(3), tin: 'cut', C: Dunes3, audio: [clipAudio('425', 0.4, 90, 0.4)], sfx: [[6, 'boom', 1]]},
  {id: 'dphotos', dur: 96, tin: 'spin', C: DunePhotos, sfx: [[0, 'shutter', 1], [48, 'shutter', 1]]},
  {id: 'walk', dur: 345, tin: 'fade', C: Walk, audio: [clipAudio('426', 14.5, 105, 1, 240)], sfx: [[240, 'scratch', 1], [288, 'boom', 0.8]]},
  {id: 'feet', dur: s(3.2), tin: 'whipU', C: Feet, mus: 0, audio: [clipAudio('434', 0, 96, 1)], sfx: [[0, 'whoosh', 0.5], [20, 'pop', 0.6]]},
  {id: 'sea', dur: s(3), tin: 'cut', C: Sea, mus: 0, audio: [clipAudio('433', 0.8, 90, 1)], sfx: [[8, 'pop', 0.6]]},
  {id: 'wave', dur: s(2.7), tin: 'cut', C: Wave, mus: 0, audio: [clipAudio('434', 2.3, 81, 1.3)], sfx: [[0, 'riser', 0.5], [20, 'splash', 1], [24, 'boom', 1]]},
  {id: 'later', dur: s(2.4), tin: 'push', C: Later, mus: 0, sfx: [[2, 'pop', 0.9], [10, 'sad', 0.0]]},
  {id: 'interview', dur: IV_DUR, tin: 'glitch', C: Interview, mus: 0.16, audio: ivAudio(), sfx: [[0, 'news', 0.8]]},
  {id: 'drying', dur: 250, tin: 'whipL', C: Drying, mus: 0.75, audio: [clipAudio('442', 0.3, 90, 0.5), clipAudio('442', 12, 85, 0.5, 165)], sfx: [[0, 'whoosh', 0.6], ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map((i) => [90 + i * 5, 'shutter', 0.5] as Sfx)]},
  {id: 'hero', dur: s(18.5), tin: 'dip', C: Hero, sfx: [[64, 'whoosh2', 0.5], [200, 'whoosh2', 0.5]]},
  {id: 'islandT', dur: s(3.4), tin: 'iris', C: IslandTown, sfx: [[0, 'whoosh2', 0.6], [12, 'pop', 0.9]]},
  {id: 'town', dur: s(6), tin: 'whipL', C: Town, audio: [clipAudio('443', 0.4, 180, 0.4)], sfx: [[0, 'whoosh', 0.6], [108, 'pop', 0.7]]},
  {id: 'guide', dur: 414, tin: 'whipR', C: Guide, mus: 0.2, audio: [clipAudio('444', 0, 414, 1)], sfx: [[0, 'whoosh', 0.6], [176, 'ding', 0.6]]},
  {id: 'alassio', dur: s(5.6), tin: 'flash', C: Alassio, mus: 0.45, sfx: [[0, 'shutter', 1], [78, 'sad', 1]]},
  {id: 'faces', dur: s(5), tin: 'whipL', C: Faces, sfx: [[0, 'whoosh', 0.7], [36, 'boom', 1], [84, 'pop', 0.7]]},
  {id: 'moon', dur: s(11), tin: 'fade', C: Moon, audio: [clipAudio('455', 0.3, 330, 0.5)]},
  {id: 'credits', dur: s(17), tin: 'fade', C: Credits},
];

/** Musiche: ancorate all'inizio di una scena (+offset in frame), fino alla fine di un'altra. */
export type MusicCue = {src: string; fromShot: string; off?: number; toShot: string; start: number; vol: number; fin?: number; fout?: number; cutEnd?: number};
export const MUSIC: MusicCue[] = [
  {src: 'a/funk.mp3', fromShot: 'title', toShot: 'selfie', start: 0, vol: 0.55, fin: 1, fout: 18},
  {src: 'a/epic.mp3', fromShot: 'globe', toShot: 'globe', start: 9.2, vol: 0.62, fin: 20, fout: 20},
  {src: 'a/funk.mp3', fromShot: 'aurora', toShot: 'wing1', start: 19, vol: 0.5, fin: 10, fout: 40},
  {src: 'a/latin.mp3', fromShot: 'wing2', off: 21, toShot: 'dove2', start: 1.0, vol: 0.62, fin: 15, fout: 20},
  {src: 'a/sneaky.mp3', fromShot: 'nightcard', toShot: 'cat4', start: 0, vol: 0.7, fin: 5, fout: 30},
  {src: 'a/latin.mp3', fromShot: 'day2', toShot: 'dphotos', start: 57.45, vol: 0.62, fin: 4, fout: 20},
  {src: 'a/sax.mp3', fromShot: 'walk', toShot: 'walk', start: 0, vol: 0.75, fin: 12, fout: 2, cutEnd: 345 - 240},
  {src: 'a/funk.mp3', fromShot: 'interview', toShot: 'drying', start: 24, vol: 0.55, fin: 20, fout: 15},
  {src: 'a/epic.mp3', fromShot: 'hero', toShot: 'hero', start: 70.6, vol: 0.72, fin: 12, fout: 30},
  {src: 'a/latin.mp3', fromShot: 'islandT', toShot: 'faces', start: 120.5, vol: 0.6, fin: 12, fout: 6},
  {src: 'a/chill.mp3', fromShot: 'moon', toShot: 'credits', start: 20, vol: 0.7, fin: 40, fout: 60},
];
