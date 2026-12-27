// "Aurora spiega cose" — finto programma TV. Puntata 1: il parrucchiere.
// I clip sono già tagliati per scena (s/p0…p4): Freeze non regge frame sorgente oltre la fine della composizione.
import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, Cap, Clip, F, FPS, Flash, H, Sub, Vignette, W, ease, lerp} from './kit';
import {makeMovie} from './Movie';
import {Tools3D} from './spiega3d';
import type {AudioCue, MusicCue, ShotDef} from './shots';

const PINK = '#ff3d8b', YEL = '#ffd23f', TEAL = '#19c3c9', NAVY = '#1b1464', CREAM = '#fff6e3';
const fr = (sec: number) => Math.round(sec * FPS);
const vo = (srcSec: number, len: number, from = 0): AudioCue => ({src: 'a/sv_522.m4a', from, start: srcSec, len, vol: 1});

/* ───────── grafica di rete ───────── */
export const Burst: React.FC<{a?: string; b?: string; speed?: number}> = ({a = PINK, b = '#ff6aa6', speed = 1}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: a, overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: W / 2 - 1600, top: H / 2 - 1600, width: 3200, height: 3200, background: `repeating-conic-gradient(${a} 0deg 10deg, ${b} 10deg 20deg)`, transform: `rotate(${f * 0.5 * speed}deg)`}} />
      <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, rgba(255,255,255,.28) 0%, rgba(255,255,255,0) 45%, rgba(27,20,100,.45) 100%)'}} />
    </AbsoluteFill>
  );
};
export const Logo: React.FC<{size?: number}> = ({size = 120}) => (
  <div style={{width: size, height: size, borderRadius: size, background: PINK, border: `${size * 0.07}px solid #fff`, boxShadow: '0 6px 18px rgba(0,0,0,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', lineHeight: 0.85}}>
    <span style={{fontFamily: F.meme, fontSize: size * 0.55, color: '#fff'}}>A</span>
    <span style={{fontFamily: F.black, fontSize: size * 0.17, color: YEL, letterSpacing: size * 0.03}}>SPIEGA</span>
  </div>
);
/** marchio di rete + "in diretta" */
export const Bug: React.FC<{live?: string}> = ({live = 'IN DIRETTA DAL BUFFET'}) => {
  const f = useCurrentFrame();
  return (
    <>
      <div style={{position: 'absolute', right: 44, top: 150, opacity: 0.92}}><Logo size={120} /></div>
      <div style={{position: 'absolute', left: 44, top: 168, display: 'flex', alignItems: 'center', background: 'rgba(0,0,0,.72)', padding: '8px 18px 8px 14px', borderRadius: 8}}>
        <div style={{width: 20, height: 20, borderRadius: 20, background: C.red, marginRight: 12, opacity: f % 30 < 18 ? 1 : 0.25}} />
        <span style={{fontFamily: F.black, fontSize: 28, color: '#fff', letterSpacing: 3}}>{live}</span>
      </div>
    </>
  );
};
export const Chip: React.FC<{n: number; title: string; col: string}> = ({n, title, col}) => {
  const f = useCurrentFrame();
  const a = lerp(f, 4, 16, 0, 1, ease);
  return (
    <div style={{position: 'absolute', left: 0, top: 250, transform: `translateX(${(1 - a) * -700}px)`, display: 'flex', alignItems: 'stretch'}}>
      <div style={{background: col, color: '#000', fontFamily: F.black, fontSize: 32, padding: '10px 18px 10px 44px', letterSpacing: 3}}>LEZIONE {n}</div>
      <div style={{background: NAVY, color: '#fff', fontFamily: F.meme, fontSize: 46, padding: '4px 26px 0 18px', lineHeight: 1.25}}>{title}</div>
    </div>
  );
};
export const Lower: React.FC<{from: number; to: number; name: string; role: string}> = ({from, to, name, role}) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  const a = lerp(f, from, from + 12, 0, 1, ease) * lerp(f, to - 10, to, 1, 0);
  return (
    <div style={{position: 'absolute', left: 0, top: 1130, transform: `translateX(${(1 - a) * -900}px)`}}>
      <div style={{background: PINK, color: '#fff', fontFamily: F.meme, fontSize: 110, lineHeight: 1, padding: '12px 50px 2px 60px', display: 'inline-block', boxShadow: '0 8px 0 rgba(0,0,0,.35)'}}>{name}</div>
      <div><span style={{background: '#fff', color: NAVY, fontFamily: F.body, fontWeight: 800, fontSize: 40, padding: '8px 30px 8px 60px', display: 'inline-block'}}>{role}</span></div>
    </div>
  );
};
/** sottotitoli a tempi sorgente (secondi) */
const says = (t0: number, who = 'AURORA') => (a: number, b: number, txt: string, k?: number) => <Sub key={k ?? a} from={fr(a - t0)} to={fr(b - t0)} who={who} col={PINK} y={1500}>{txt}</Sub>;

const Studio: React.FC<{src: string; off: number; children?: React.ReactNode; live?: string; zoom?: [number, number, number, number]}> = ({src, off, children, live, zoom}) => {
  const f = useCurrentFrame();
  const z = zoom ? lerp(f, zoom[0], zoom[0] + 8, 1, zoom[1], ease) : 1;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{transform: `scale(${z})`, transformOrigin: zoom ? `${zoom[2]}% ${zoom[3]}%` : '50% 50%', filter: 'saturate(1.12) contrast(1.04)'}}>
        <Clip src={`s/${src}.mp4`} t={(x) => off + x / FPS} />
      </AbsoluteFill>
      <Vignette amt={0.35} />
      <Bug live={live} />
      {children}
    </AbsoluteFill>
  );
};

/* ═════════ SIGLA ═════════ */
const Ident: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const bars = ['#fff', '#ff0', '#0ff', '#0f0', '#f0f', '#f00', '#00f'];
  if (f < 9) return <AbsoluteFill style={{flexDirection: 'row'}}>{bars.map((c) => <div key={c} style={{flex: 1, background: c}} />)}</AbsoluteFill>;
  const sp = spring({frame: f - 9, fps, config: {damping: 9, stiffness: 140}});
  return (
    <AbsoluteFill>
      <Burst a={NAVY} b="#2a1f8f" />
      <div style={{position: 'absolute', left: W / 2 - 230, top: 560, transform: `scale(${sp}) rotate(${(1 - sp) * -200}deg)`}}><Logo size={460} /></div>
      <Cap from={30} y={1120} size={110} color="#fff">AURORA TV</Cap>
      <Cap from={52} to={dur} y={1270} size={64} font={F.hand} color={YEL} rot={-2}>presenta</Cap>
      <AbsoluteFill style={{background: '#000', opacity: lerp(f, dur - 14, dur - 4)}} />
    </AbsoluteFill>
  );
};
const Bubble: React.FC<{img: string; x: number; y: number; from: number; size: number; pos: string; zoom: number; label: string; sub: string; col: string}> = ({img, x, y, from, size, pos, zoom, label, sub, col}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < from) return null;
  const sp = spring({frame: f - from, fps, config: {damping: 10, stiffness: 170}});
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `scale(${sp}) rotate(${Math.sin((f + from) / 14) * 3}deg)`, width: size}}>
      <div style={{width: size, height: size, borderRadius: size, overflow: 'hidden', border: `14px solid ${col}`, boxShadow: '0 14px 0 rgba(0,0,0,.3)', background: '#000'}}>
        <Img src={staticFile(img)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, transform: `scale(${zoom})`, transformOrigin: pos}} />
      </div>
      <div style={{textAlign: 'center', marginTop: -46, position: 'relative'}}>
        <div style={{display: 'inline-block', background: col, color: '#000', fontFamily: F.meme, fontSize: 64, padding: '2px 26px 0', transform: 'rotate(-3deg)', whiteSpace: 'nowrap'}}>{label}</div>
        <div><span style={{background: '#000', color: '#fff', fontFamily: F.body, fontWeight: 800, fontSize: 30, padding: '4px 14px', whiteSpace: 'nowrap'}}>{sub}</span></div>
      </div>
    </div>
  );
};
export const Sigla: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const T = 84; // il tema si apre: entra il titolo
  const words: [string, number, string][] = [['AURORA', T, '#fff'], ['SPIEGA', T + 14, YEL], ['COSE', T + 28, '#fff']];
  return (
    <AbsoluteFill>
      <Burst a={f < T ? TEAL : PINK} b={f < T ? '#4fd6da' : '#ff6aa6'} speed={1.6} />
      <Tools3D dur={dur} ring={lerp(f, T - 10, T + 10, 1, 0, ease)} speed={1.4} />
      {f < T + 4 ? (
        <AbsoluteFill style={{opacity: lerp(f, T - 4, T + 4, 1, 0)}}>
          <Bubble img="s/f_52.8.jpg" x={250} y={330} from={4} size={580} pos="64% 29%" zoom={2.1} label="con AURORA" sub="spiega cose dal 1900 e rotti" col={YEL} />
          <Bubble img="s/f_21.5.jpg" x={90} y={1080} from={34} size={400} pos="52% 32%" zoom={1.9} label="un CAFFÈ" sub="ospite fisso" col="#fff" />
          <Bubble img="s/f_44.jpg" x={580} y={1180} from={56} size={400} pos="45% 28%" zoom={1.9} label="il DUBBIO" sub="co-conduttore" col={PINK} />
        </AbsoluteFill>
      ) : null}
      <Flash at={T} len={6} />
      {words.map(([w, at, col], i) => {
        if (f < at) return null;
        const sp = spring({frame: f - at, fps, config: {damping: 9, stiffness: 190}});
        return (
          <div key={w} style={{position: 'absolute', left: 0, right: 0, top: 500 + i * 250, textAlign: 'center', fontFamily: F.meme, fontSize: i === 1 ? 250 : 270, lineHeight: 1, color: col, WebkitTextStroke: `10px ${NAVY}`, paintOrder: 'stroke fill', textShadow: `0 16px 0 ${NAVY}`, transform: `scale(${interpolate(sp, [0, 1], [2.6, 1])}) rotate(${[-4, 3, -2][i]}deg)`, opacity: Math.min(1, sp * 2)}}>{w}</div>
        );
      })}
      <Cap from={T + 50} y={1330} size={56} bg={NAVY} font={F.black}>il programma che nessuno ha chiesto</Cap>
      <Cap from={T + 84} y={1480} size={60} font={F.hand} color={YEL} bg={NAVY} rot={-2}>ma che vi meritate</Cap>
    </AbsoluteFill>
  );
};
const Puntata: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Burst a={NAVY} b="#2a1f8f" speed={0.6} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 520, textAlign: 'center', opacity: lerp(f, 0, 8)}}><span style={{background: YEL, color: '#000', fontFamily: F.black, fontSize: 46, padding: '8px 30px', letterSpacing: 8}}>PUNTATA 1</span></div>
      <Cap from={8} y={650} size={76} color="#fff">OGGI AURORA SPIEGA:</Cap>
      <Cap from={24} y={790} size={190} color={PINK} anim="slam" outline={8}>IL PARRUC-{'\n'}CHIERE</Cap>
      <Cap from={50} y={1280} size={58} font={F.hand} color={YEL} rot={-2}>(quello bravissimo,{'\n'}da cui non va)</Cap>
    </AbsoluteFill>
  );
};

/* ═════════ CARTELLI DI LEZIONE ═════════ */
export const mkBumper = (n: number, title: string, sub: string, col: string): React.FC<{dur: number}> => () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = spring({frame: f - 3, fps, config: {damping: 11, stiffness: 200}});
  return (
    <AbsoluteFill>
      <Burst a={col} b={col === YEL ? '#ffe17a' : col === TEAL ? '#4fd6da' : '#ff6aa6'} speed={2} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 560, textAlign: 'center', fontFamily: F.black, fontSize: 60, color: NAVY, letterSpacing: 10}}>LEZIONE</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 600, textAlign: 'center', fontFamily: F.meme, fontSize: 520, lineHeight: 1, color: '#fff', WebkitTextStroke: `14px ${NAVY}`, paintOrder: 'stroke fill', transform: `scale(${sp})`}}>{n}</div>
      <div style={{position: 'absolute', left: 40, right: 40, top: 1130, textAlign: 'center'}}><span style={{background: NAVY, color: '#fff', fontFamily: F.meme, fontSize: 104, padding: '8px 34px 0', display: 'inline-block', transform: 'rotate(-2deg)'}}>{title}</span></div>
      <Cap from={12} y={1320} size={46} font={F.black} bg={NAVY} color="#fff">{sub}</Cap>
    </AbsoluteFill>
  );
};
const B1 = mkBumper(1, 'IL GENIO', 'chi è, cosa fa, perché è un mito', YEL);
const B2 = mkBumper(2, 'LA PAURA', 'ovvero: il caschetto', PINK);
const B3 = mkBumper(3, 'LA PRENOTAZIONE', 'teoria e (poca) pratica', TEAL);
const B4 = mkBumper(4, 'LA SCIENZA', 'la conclusione logica', YEL);

/* ═════════ STUDIO ═════════ */
const St0: React.FC<{dur: number}> = () => {
  const s = says(0);
  return (
    <Studio src="p0" off={0}>
      <Lower from={10} to={110} name="AURORA" role="esperta di cose · tutte" />
      {s(0.2, 3.5, 'Anche se sei una brutta vecchia di tanti anni…')}
      {s(4.4, 5.7, '…esci bellissima.')}
    </Studio>
  );
};
const St1: React.FC<{dur: number}> = () => {
  const s = says(7.6);
  return (
    <Studio src="p1" off={0.6}>
      <Chip n={1} title="IL GENIO" col={YEL} />
      {s(7.7, 9.6, 'Lui ti fa i tagli scalati, belli.')}
      {s(9.8, 12.0, 'Poi ho visto che fa dei cambi look pazzeschi.')}
    </Studio>
  );
};
/** lavagna */
const Board: React.FC<{title: string; children: React.ReactNode}> = ({title, children}) => (
  <AbsoluteFill style={{background: '#7a4a25'}}>
    <div style={{position: 'absolute', left: 40, right: 40, top: 230, bottom: 250, background: 'radial-gradient(circle at 40% 30%, #2f5a45 0%, #1d3d2f 100%)', border: '22px solid #b07a45', borderRadius: 18, boxShadow: 'inset 0 0 90px rgba(0,0,0,.5), 0 20px 40px rgba(0,0,0,.5)'}} />
    <div style={{position: 'absolute', left: 100, right: 100, top: 300, fontFamily: F.hand, fontSize: 84, color: YEL, textAlign: 'center', transform: 'rotate(-1.5deg)'}}>{title}</div>
    <div style={{position: 'absolute', left: 250, right: 250, top: 420, height: 6, background: 'rgba(255,255,255,.55)', borderRadius: 6}} />
    {children}
    <div style={{position: 'absolute', right: 60, bottom: 110}}><Logo size={120} /></div>
    <div style={{position: 'absolute', left: 60, bottom: 140, fontFamily: F.black, fontSize: 26, color: CREAM, letterSpacing: 2, background: 'rgba(0,0,0,.45)', padding: '8px 18px', whiteSpace: 'nowrap'}}>SCHEDA TECNICA · per chi non ne capisce niente</div>
  </AbsoluteFill>
);
const Chalk: React.FC<{from: number; y: number; size?: number; col?: string; children: React.ReactNode; x?: number}> = ({from, y, size = 58, col = CREAM, children, x = 110}) => {
  const f = useCurrentFrame();
  if (f < from) return null;
  const a = lerp(f, from, from + 8, 0, 1, ease);
  return <div style={{position: 'absolute', left: x, right: 110, top: y, fontFamily: F.hand, fontSize: size, color: col, lineHeight: 1.2, opacity: a, transform: `translateY(${(1 - a) * 20}px) rotate(-1deg)`}}>{children}</div>;
};
const Scalato: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const n = Math.floor(lerp(f, 20, 62, 0, 6));
  return (
    <Board title="Il taglio scalato">
      <svg style={{position: 'absolute', left: 130, top: 470}} width={820} height={600} viewBox="0 0 820 600">
        <circle cx={410} cy={200} r={120} fill="none" stroke={CREAM} strokeWidth={8} />
        <path d="M370 190 q10 -10 20 0 M430 190 q10 -10 20 0 M380 250 q30 26 60 0" fill="none" stroke={CREAM} strokeWidth={7} strokeLinecap="round" />
        {Array.from({length: n}, (_, i) => (
          <g key={i}>
            <path d={`M${290 - i * 34} ${150 + i * 66} h${-34} v66`} fill="none" stroke={YEL} strokeWidth={9} strokeLinecap="round" />
            <path d={`M${530 + i * 34} ${150 + i * 66} h34 v66`} fill="none" stroke={YEL} strokeWidth={9} strokeLinecap="round" />
          </g>
        ))}
        <path d="M290 150 q120 -150 240 0" fill="none" stroke={YEL} strokeWidth={9} strokeLinecap="round" />
      </svg>
      <Chalk from={10} y={1090}>Capelli a più livelli.</Chalk>
      <Chalk from={66} y={1175} col={YEL} size={60}>Come una scala. Ma in testa.</Chalk>
      <Chalk from={100} y={1300}>Cambio look: entri tu,</Chalk>
      <Chalk from={118} y={1390} col={PINK} size={70}>esce un’altra.</Chalk>
    </Board>
  );
};
const St2: React.FC<{dur: number}> = () => {
  const s = says(12.0);
  return (
    <Studio src="p1" off={5.0} zoom={[104, 1.25, 52, 30]}>
      <Chip n={2} title="LA PAURA" col={PINK} />
      {s(12.1, 13.8, 'E io non ci vado. Perché ho paura.')}
      {s(15.4, 16.9, '…esco con il caschetto…')}
      {s(16.9, 17.9, '…e non ce la farei.')}
    </Studio>
  );
};
/** simulazione al computer */
const Sim: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const DROP = 62;
  const pct = Math.round(lerp(f, 12, 56, 0, 100));
  const sp = spring({frame: f - DROP, fps, config: {damping: 7, stiffness: 160}});
  const st = spring({frame: f - 104, fps, config: {damping: 10, stiffness: 220}});
  return (
    <AbsoluteFill style={{background: '#0a1030'}}>
      <AbsoluteFill style={{backgroundImage: 'linear-gradient(rgba(25,195,201,.18) 2px, transparent 2px), linear-gradient(90deg, rgba(25,195,201,.18) 2px, transparent 2px)', backgroundSize: '90px 90px'}} />
      <div style={{position: 'absolute', left: 70, top: 300, width: 940, height: 1180, background: '#c9ccd6', border: '6px solid #fff', boxShadow: '14px 14px 0 rgba(0,0,0,.6)'}}>
        <div style={{height: 70, background: 'linear-gradient(90deg,#1b1464,#3d54c9)', color: '#fff', fontFamily: F.black, fontSize: 34, padding: '14px 22px', letterSpacing: 2, display: 'flex', justifyContent: 'space-between'}}><span>CASCHETTO-SIM 3000.exe</span><span>_ ▢ ✕</span></div>
        <div style={{position: 'absolute', left: 20, top: 90, width: 888, height: 940, overflow: 'hidden', background: '#000', border: '4px solid #666'}}>
          <Img src={staticFile('s/f_52.8.jpg')} style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transform: 'translate(-246px,-84px) scale(2.15)', transformOrigin: '691px 557px'}} />
          <svg style={{position: 'absolute', left: 0, top: 0, transform: `translateY(${interpolate(sp, [0, 1], [-900, 0])}px)`}} width={888} height={940} viewBox="0 0 888 940">
            <g transform="translate(425,570) scale(1.45,1.25) translate(-444,-520)"><path d="M444 110 C190 110 150 330 162 520 C170 640 176 720 210 770 L330 770 C300 690 290 600 292 520 L292 400 L596 400 L596 520 C598 600 588 690 558 770 L678 770 C712 720 718 640 726 520 C738 330 698 110 444 110 Z" fill="#2a160c" stroke="#120904" strokeWidth={8} />
            <path d="M292 400 C300 300 380 250 444 250 C508 250 588 300 596 400 Z" fill="#2a160c" />
            <path d="M250 300 C300 190 400 160 470 170" fill="none" stroke="#7a5236" strokeWidth={16} strokeLinecap="round" opacity={0.8} /></g>
          </svg>
          {f >= 12 && f < DROP ? <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 6, background: TEAL, boxShadow: `0 0 30px 10px ${TEAL}`, transform: `translateY(${((f - 12) * 22) % 940}px)`}} /> : null}
        </div>
        <div style={{position: 'absolute', left: 20, right: 20, bottom: 26}}>
          <div style={{fontFamily: F.black, fontSize: 32, color: '#111', letterSpacing: 2}}>{pct < 100 ? `CALCOLO CASCHETTO IN CORSO… ${pct}%` : 'RENDER COMPLETATO'}</div>
          <div style={{height: 34, background: '#fff', border: '4px solid #111', marginTop: 6}}><div style={{width: `${pct}%`, height: '100%', background: PINK}} /></div>
        </div>
      </div>
      <Cap from={0} y={170} size={64} color={TEAL} font={F.black}>SIMULAZIONE AL COMPUTER</Cap>
      <Flash at={DROP + 6} len={5} max={0.6} />
      <div style={{position: 'absolute', left: 90, right: 90, top: 1520, textAlign: 'center', transform: `rotate(-5deg) scale(${interpolate(st, [0, 1], [3, 1])})`, opacity: Math.min(1, st * 2)}}>
        <span style={{display: 'inline-block', border: `12px solid ${C.red}`, color: C.red, background: 'rgba(10,16,48,.9)', fontFamily: F.black, fontSize: 78, padding: '6px 30px', letterSpacing: 2}}>NON CE LA FAREBBE</span>
      </div>
    </AbsoluteFill>
  );
};
const St3: React.FC<{dur: number}> = () => {
  const s = says(20.4);
  return (
    <Studio src="p1" off={13.4}>
      <Chip n={2} title="LA PAURA" col={PINK} />
      {s(20.7, 22.0, 'Eh… non mi ci vedo.')}
      <Cap from={54} y={1180} size={60} bg={PINK} font={F.black}>CONFERMATO DALLA SIMULAZIONE</Cap>
    </Studio>
  );
};

/* ═════════ PUBBLICITÀ ═════════ */
const AdIn: React.FC<{dur: number}> = () => (
  <AbsoluteFill>
    <Burst a={YEL} b="#ffe17a" speed={2.5} />
    <Cap from={2} y={760} size={170} color={NAVY} anim="slam">PUBBLI-{'\n'}CITÀ</Cap>
    <Cap from={14} y={1200} size={46} font={F.black} bg={NAVY} color="#fff">non cambiate canale</Cap>
  </AbsoluteFill>
);
const Ad: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{filter: 'sepia(.55) saturate(1.5) contrast(1.1) brightness(1.05)', transform: `scale(${1.25 + f * 0.0012})`, transformOrigin: '55% 28%'}}>
        <Clip src="s/p2.mp4" t={(x) => 0.3 + (x / FPS) * 0.75} />
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,.55) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 55%, rgba(30,12,0,.9) 100%)'}} />
      <div style={{position: 'absolute', left: 44, top: 168, fontFamily: F.black, fontSize: 26, color: '#fff', background: 'rgba(0,0,0,.6)', padding: '6px 14px', letterSpacing: 3}}>MESSAGGIO PUBBLICITARIO</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1150, textAlign: 'center', opacity: lerp(f, 14, 30)}}>
        <div style={{fontFamily: 'Georgia, serif', fontStyle: 'italic', fontSize: 64, color: '#f3d9a4', letterSpacing: 4}}>Caffè</div>
        <div style={{fontFamily: 'Georgia, serif', fontWeight: 700, fontSize: 132, color: '#f3d9a4', letterSpacing: 6, lineHeight: 1, textShadow: '0 6px 30px #000'}}>AMERICANO</div>
        <div style={{width: 560, height: 3, background: '#f3d9a4', margin: '18px auto'}} />
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1480, textAlign: 'center', fontFamily: 'Georgia, serif', fontStyle: 'italic', fontSize: 58, color: '#fff', textShadow: '0 4px 20px #000'}}>
        <div style={{opacity: lerp(f, 46, 58)}}>Tanta acqua.</div>
        <div style={{opacity: lerp(f, 70, 82)}}>Poco caffè.</div>
        <div style={{opacity: lerp(f, 94, 106), color: '#f3d9a4'}}>Zero senso.</div>
      </div>
      <AbsoluteFill style={{background: '#000', opacity: lerp(f, dur - 10, dur - 1)}} />
    </AbsoluteFill>
  );
};

/* ═════════ LEZIONI 3 E 4 ═════════ */
const Counter: React.FC<{x: number; from: number; label: string; val: string; col: string}> = ({x, from, label, val, col}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < from) return null;
  const sp = spring({frame: f - from, fps, config: {damping: 10, stiffness: 200}});
  return (
    <div style={{position: 'absolute', left: x, top: 1140, width: 300, transform: `scale(${sp})`, textAlign: 'center', background: 'rgba(0,0,0,.78)', border: `6px solid ${col}`, borderRadius: 18, padding: '8px 0 12px'}}>
      <div style={{fontFamily: F.meme, fontSize: 130, color: col, lineHeight: 1}}>{val}</div>
      <div style={{fontFamily: F.black, fontSize: 30, color: '#fff', letterSpacing: 3}}>{label}</div>
    </div>
  );
};
const St4: React.FC<{dur: number}> = () => {
  const s = says(37.6);
  return (
    <Studio src="p3" off={0.6}>
      <Chip n={3} title="LA PRENOTAZIONE" col={TEAL} />
      {s(37.8, 40.0, 'Io ho già chiamato un paio di volte…')}
      {s(40.1, 41.4, '…poi ho disdetto.')}
      {s(43.1, 44.8, 'È molto pieno.')}
      {s(45.0, 46.5, 'Però poi ho sempre paura.')}
      <Counter x={40} from={fr(1.9)} label="CHIAMATE" val="2" col={TEAL} />
      <Counter x={390} from={fr(3.3)} label="DISDETTE" val="2" col={PINK} />
      <Counter x={740} from={fr(4.4)} label="TAGLI" val="0" col={YEL} />
    </Studio>
  );
};
const St5: React.FC<{dur: number}> = () => {
  const s = says(47.6);
  return (
    <Studio src="p3" off={10.6} zoom={[fr(3.9), 1.3, 62, 30]}>
      <Chip n={4} title="LA SCIENZA" col={YEL} />
      {s(47.7, 48.8, 'Però è bello…')}
      {s(49.0, 51.4, '…tutto quello che fa riesce bene.')}
      {s(51.5, 53.3, 'Dico: magari io sono l’unica eccezione.')}
    </Studio>
  );
};
/** il ciclo di Aurora */
const Ciclo: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const nodes: [string, string][] = [['«È UN GENIO»', YEL], ['CHIAMA', TEAL], ['HA PAURA', PINK], ['DISDICE', '#fff']];
  const cx = 540, cy = 930, R = 330;
  const step = Math.floor(Math.max(0, f - 20) / 14);
  const active = step % 4, giri = Math.floor(step / 4);
  return (
    <AbsoluteFill>
      <Burst a={NAVY} b="#2a1f8f" speed={0.5} />
      <Cap from={0} y={250} size={92} color="#fff">IL CICLO DI AURORA</Cap>
      <Cap from={10} y={370} size={46} font={F.hand} color={YEL}>(spiegato con un disegnino)</Cap>
      <svg style={{position: 'absolute', left: 0, top: 0}} width={W} height={H}>
        <ellipse cx={cx} cy={cy} rx={262} ry={R} fill="none" stroke="rgba(255,255,255,.3)" strokeWidth={14} strokeDasharray="30 22" strokeDashoffset={-f * 6} />
      </svg>
      {nodes.map(([t, col], i) => {
        const a = -Math.PI / 2 + (i * Math.PI) / 2;
        const on = f >= 20 && active === i;
        return (
          <div key={i} style={{position: 'absolute', left: cx + Math.cos(a) * 262 - 200, top: cy + Math.sin(a) * R - 70, width: 400, height: 140, display: 'flex', alignItems: 'center', justifyContent: 'center', background: on ? col : NAVY, color: on ? '#000' : col, border: `8px solid ${col}`, borderRadius: 26, fontFamily: F.meme, fontSize: 60, transform: `scale(${on ? 1.1 : 1}) rotate(${[-2, 2, -2, 2][i]}deg)`, boxShadow: '0 10px 0 rgba(0,0,0,.4)', opacity: lerp(f, 6 + i * 4, 12 + i * 4)}}>{t}</div>
        );
      })}
      <div style={{position: 'absolute', left: cx - 130, top: cy - 130, width: 260, height: 260, borderRadius: 260, overflow: 'hidden', border: '10px solid #fff'}}>
        <Img src={staticFile('s/f_44.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: '45% 28%', transform: `scale(2) rotate(${f * 4}deg)`, transformOrigin: '45% 28%'}} />
      </div>
      <div style={{position: 'absolute', left: 80, right: 80, top: 1480, display: 'flex', justifyContent: 'space-between', fontFamily: F.black, fontSize: 44, color: '#fff'}}>
        <span>GIRI COMPLETATI: <span style={{color: YEL, fontFamily: F.meme, fontSize: 80}}>{giri}</span></span>
        <span>TAGLI: <span style={{color: PINK, fontFamily: F.meme, fontSize: 80}}>0</span></span>
      </div>
      <Cap from={104} y={1640} size={54} bg={PINK} font={F.black}>USCITA DAL CICLO: NON PREVISTA</Cap>
    </AbsoluteFill>
  );
};
const Recap: React.FC<{dur: number}> = () => (
  <Board title="Riassunto">
    <Chalk from={14} y={480} size={56}>1. Lui è un genio. ✓</Chalk>
    <Chalk from={38} y={600} size={56}>2. È sempre pieno. ✓</Chalk>
    <Chalk from={62} y={720} size={56}>3. Tutte escono benissimo. ✓</Chalk>
    <Chalk from={90} y={860} size={62} col={PINK}>4. Aurora non ci andrà mai.</Chalk>
    <Chalk from={118} y={1080} size={54} col={YEL}>Chiarezza della spiegazione: 10</Chalk>
    <Chalk from={130} y={1160} size={54} col={YEL}>Capelli tagliati: 0</Chalk>
    <Chalk from={142} y={1240} size={54} col={YEL}>Caffè americani: 1 (inutile)</Chalk>
  </Board>
);
const Think: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{filter: 'grayscale(1) contrast(1.2)', transform: `scale(${1.05 + f * 0.0012})`}}><Clip src="s/p4.mp4" t={(x) => 2 + (x / FPS) * 0.8} /></AbsoluteFill>
      <Vignette amt={0.8} />
      <Cap from={8} to={dur} y={230} size={54} font={F.black} bg="#000" ls={6}>MOMENTO DI RIFLESSIONE</Cap>
      <Cap from={40} to={96} y={1380} size={62} font={F.hand} color="#fff">Sta visualizzando{'\n'}il caschetto.</Cap>
      <Cap from={100} to={dur} y={1380} size={72} font={F.hand} color={YEL}>Non ce la fa.</Cap>
    </AbsoluteFill>
  );
};
const Prossima: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const cards: [string, string, string][] = [['n474', 'il mal di mare', '«Fatemi scendere»'], ['n512', 'le bombe di Lanzarote', 'vietato ai minori'], ['n491', 'il vento', 'con dimostrazione pratica']];
  const i = Math.min(2, Math.floor(f / 40)), l = f - i * 40;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{transform: `scale(${1.05 + l * 0.003})`}}><Clip src={`s/${cards[i][0]}.mp4`} t={() => 0.2 + l / FPS} /></AbsoluteFill>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(27,20,100,.85) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 55%, rgba(27,20,100,.92) 100%)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 190, textAlign: 'center'}}><span style={{background: YEL, color: '#000', fontFamily: F.black, fontSize: 44, padding: '8px 26px', letterSpacing: 5}}>NELLE PROSSIME PUNTATE</span></div>
      <div style={{position: 'absolute', left: 40, right: 40, top: 1240, textAlign: 'center', transform: `scale(${lerp(l, 0, 7, 1.5, 1, ease)})`, opacity: lerp(l, 0, 4)}}>
        <div style={{fontFamily: F.black, fontSize: 48, color: '#fff', letterSpacing: 4}}>AURORA SPIEGA:</div>
        <div style={{fontFamily: F.meme, fontSize: 118, color: PINK, lineHeight: 1.05, textTransform: 'uppercase', WebkitTextStroke: '5px #fff', paintOrder: 'stroke fill'}}>{cards[i][1]}</div>
        <div style={{fontFamily: F.hand, fontSize: 52, color: YEL, marginTop: 10}}>{cards[i][2]}</div>
      </div>
      <Flash at={40} len={4} max={0.7} /><Flash at={80} len={4} max={0.7} />
    </AbsoluteFill>
  );
};
const Credits: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const rows: [string, string][] = [['CONDUCE', 'Aurora'], ['INVIATO SPECIALE', 'Capitán Jack Sparrow'], ['PARRUCCHIERE', 'non pervenuto'], ['TRUCCO E PARRUCCO', 'nessuno (appunto)'], ['CAFFÈ', 'americano, purtroppo'], ['PUBBLICO IN STUDIO', 'tutto il buffet']];
  const y = lerp(f, 0, 120, 1500, -330);
  const sp = spring({frame: f - 124, fps, config: {damping: 9, stiffness: 170}});
  return (
    <AbsoluteFill>
      <Burst a={PINK} b="#ff6aa6" speed={1.4} />
      <Tools3D dur={dur} ring={0} speed={1.2} />
      {f < 126 ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: y}}>
          {rows.map(([k, v], i) => (
            <div key={i} style={{textAlign: 'center', marginBottom: 54}}>
              <div style={{fontFamily: F.black, fontSize: 34, color: NAVY, letterSpacing: 6}}>{k}</div>
              <div style={{fontFamily: F.meme, fontSize: 84, color: '#fff', textTransform: 'uppercase', WebkitTextStroke: `6px ${NAVY}`, paintOrder: 'stroke fill', lineHeight: 1.1}}>{v}</div>
            </div>
          ))}
        </div>
      ) : null}
      {f >= 124 ? (
        <>
          <div style={{position: 'absolute', left: W / 2 - 170, top: 470, transform: `scale(${sp})`}}><Logo size={340} /></div>
          <Cap from={130} y={880} size={150} color="#fff" outline={8}>AURORA{'\n'}SPIEGA COSE</Cap>
          <Cap from={146} y={1270} size={58} font={F.hand} color={YEL} bg={NAVY} rot={-2}>torna quando le pare</Cap>
        </>
      ) : null}
      <AbsoluteFill style={{background: '#000', opacity: lerp(f, dur - 12, dur - 1)}} />
    </AbsoluteFill>
  );
};

/* ═════════ SCALETTA ═════════ */
const BUMP = (id: string, Cmp: React.FC<{dur: number}>): ShotDef => ({id, dur: 42, tin: 'flash', C: Cmp, sfx: [[0, 'impact', 0.8], [3, 'boing', 0.7]]});
export const SPIEGA_SHOTS: ShotDef[] = [
  {id: 'ident', dur: 112, C: Ident, sfx: [[0, 'scratch', 0.5], [9, 'whoosh', 0.6]]},
  {id: 'sigla', dur: 240, tin: 'cut', C: Sigla, sfx: [[4, 'pop', 0.7], [34, 'pop', 0.7], [56, 'pop', 0.7], [84, 'boom', 0.8], [98, 'boom', 0.7], [112, 'boom', 0.8]]},
  {id: 'puntata', dur: 96, tin: 'spin', C: Puntata, sfx: [[0, 'whoosh2', 0.6], [24, 'impact', 0.9]]},
  {id: 'st0', dur: 172, tin: 'zoom', C: St0, mus: 0.22, audio: [vo(0, 172)], sfx: [[0, 'whoosh', 0.6], [10, 'ding', 0.5]]},
  BUMP('b1', B1),
  {id: 'st1', dur: 134, tin: 'whipL', C: St1, mus: 0.22, audio: [vo(7.6, 134)], sfx: [[0, 'whoosh', 0.5]]},
  {id: 'scalato', dur: 156, tin: 'push', C: Scalato, sfx: [[0, 'whoosh2', 0.5], [66, 'ding', 0.7], [118, 'boing', 0.7]]},
  BUMP('b2', B2),
  {id: 'st2', dur: 178, tin: 'whipL', C: St2, mus: 0.22, audio: [vo(12.0, 178)], sfx: [[0, 'whoosh', 0.5], [104, 'whoosh2', 0.6]]},
  {id: 'sim', dur: 156, tin: 'glitch', C: Sim, sfx: [[0, 'riser', 0.5], [12, 'tick'], [24, 'tick'], [36, 'tick'], [48, 'tick'], [62, 'boing', 1], [68, 'pop', 0.8], [104, 'boom', 1], [108, 'sad', 0.7]]},
  {id: 'st3', dur: 102, tin: 'cut', C: St3, mus: 0.22, audio: [vo(20.4, 102)], sfx: [[54, 'ding', 0.7]]},
  {id: 'adin', dur: 34, tin: 'flash', C: AdIn, sfx: [[0, 'impact', 0.8], [2, 'news', 0.5]]},
  {id: 'ad', dur: 132, tin: 'fade', C: Ad, sfx: [[124, 'ding', 0.6]]},
  BUMP('b3', B3),
  {id: 'st4', dur: 270, tin: 'whipL', C: St4, mus: 0.22, audio: [vo(37.6, 270)], sfx: [[0, 'whoosh', 0.5], [fr(1.9), 'pop', 0.8], [fr(3.3), 'pop', 0.8], [fr(4.4), 'sad', 0.6]]},
  BUMP('b4', B4),
  {id: 'st5', dur: 176, tin: 'whipL', C: St5, mus: 0.22, audio: [vo(47.6, 176)], sfx: [[0, 'whoosh', 0.5], [fr(3.9), 'whoosh2', 0.6]]},
  {id: 'ciclo', dur: 168, tin: 'spin', C: Ciclo, sfx: [[0, 'whoosh2', 0.6], ...Array.from({length: 9}, (_, i) => [20 + i * 14, 'tick', 0.9] as [number, string, number]), [104, 'boom', 0.9]]},
  {id: 'recap', dur: 176, tin: 'push', C: Recap, sfx: [[14, 'ding', 0.6], [38, 'ding', 0.6], [62, 'ding', 0.6], [90, 'boom', 0.9], [92, 'sad', 0.6]]},
  {id: 'think', dur: 150, tin: 'dip', C: Think, sfx: [[2, 'choir', 0.5]]},
  {id: 'prossima', dur: 120, tin: 'flash', C: Prossima, sfx: [[0, 'impact', 0.8], [40, 'whoosh', 0.7], [80, 'whoosh', 0.7]]},
  {id: 'credits', dur: 186, tin: 'spin', C: Credits, sfx: [[124, 'boom', 0.8]]},
];
export const SPIEGA_MUSIC: MusicCue[] = [
  {src: 'a/sigla.mp3', fromShot: 'ident', toShot: 'puntata', start: 0, vol: 0.75, fin: 1, fout: 24},
  {src: 'a/chill.mp3', fromShot: 'st0', toShot: 'st3', start: 2, vol: 0.5, fin: 12, fout: 12},
  {src: 'a/sax.mp3', fromShot: 'adin', toShot: 'ad', start: 3, vol: 0.6, fin: 6, fout: 14},
  {src: 'a/sneaky.mp3', fromShot: 'b3', toShot: 'st5', start: 1, vol: 0.5, fin: 8, fout: 12},
  {src: 'a/funk.mp3', fromShot: 'ciclo', toShot: 'recap', start: 0, vol: 0.55, fin: 4, fout: 16},
  {src: 'a/sacro.mp3', fromShot: 'think', toShot: 'think', start: 2, vol: 0.6, fin: 10, fout: 10},
  {src: 'a/sigla.mp3', fromShot: 'prossima', toShot: 'credits', start: 55.6 - (120 + 186) / FPS + 0.5, vol: 0.75, fin: 6, fout: 6},
];
export const Spiega = makeMovie(SPIEGA_SHOTS, SPIEGA_MUSIC);
