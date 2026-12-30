import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {BIANCO, BODY, DISPLAY, ORO, ORO_ACCESO, ORO_CHIARO, eBack, eO3, extrude, lerp, prog, rnd} from '../a1/lib';

export const FPS = 24;
// montaggio in frame: A passaggio, B ricostruzione, C verso l'orizzonte, fermo finale
const A_FROM = 30;
const A_LEN = 68;
const B_FROM = 46;
const B_LEN = 230;
const C_LEN = 144;
const HOLD = 28;
export const DUR = A_LEN + B_LEN + C_LEN + HOLD;
const B0 = A_LEN;
const C0 = B0 + B_LEN;
const H0 = C0 + C_LEN;
const T_TIT = C0 / FPS + 2.3; // ingresso auguri

const Clip: React.FC<{src: string; from?: number}> = ({src, from = 0}) => (
  <OffthreadVideo src={staticFile(`r1/${src}.mp4`)} startFrom={from} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
);

const BURSTS = [
  {at: 0.35, x: 210, y: 430, n: 46, seed: 11, r: 330},
  {at: 0.75, x: 880, y: 560, n: 46, seed: 23, r: 300},
  {at: 1.25, x: 540, y: 330, n: 60, seed: 37, r: 420},
  {at: 2.0, x: 170, y: 250, n: 40, seed: 41, r: 240},
  {at: 2.5, x: 900, y: 270, n: 40, seed: 53, r: 240},
];
const COLS = [ORO_ACCESO, ORO_CHIARO, '#FFFFFF', '#FF9A2E'];

const Fireworks: React.FC<{lt: number}> = ({lt}) => (
  <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
    {BURSTS.map((b, k) => {
      const u = lt - b.at;
      if (u < 0 || u > 1.5) return null;
      const r = rnd(b.seed);
      const e = eO3(prog(u, 0, 0.9));
      const fade = 1 - prog(u, 0.7, 1.5);
      return (
        <g key={k}>
          {Array.from({length: b.n}).map((_, i) => {
            const ang = (i / b.n) * Math.PI * 2 + r() * 0.3;
            const len = b.r * (0.45 + r() * 0.55);
            const x = b.x + Math.cos(ang) * len * e;
            const y = b.y + Math.sin(ang) * len * e + 150 * u * u;
            const x0 = b.x + Math.cos(ang) * len * e * 0.82;
            const y0 = b.y + Math.sin(ang) * len * e * 0.82 + 150 * u * u * 0.8;
            const c = COLS[Math.floor(r() * COLS.length)];
            return <line key={i} x1={x0} y1={y0} x2={x} y2={y} stroke={c} strokeWidth={5} strokeLinecap="round" opacity={fade * (0.6 + r() * 0.4)} />;
          })}
        </g>
      );
    })}
  </svg>
);

const Auguri: React.FC<{t: number}> = ({t}) => {
  const lt = t - T_TIT;
  if (lt < 0) return null;
  const p1 = prog(lt, 0, 0.3);
  const p2 = prog(lt, 0.35, 0.7);
  const p3 = prog(lt, 1.5, 1.85);
  const p4 = prog(lt, 1.75, 2.2);
  const OUT = '0 6px 0 rgba(0,0,0,.55), 0 10px 30px rgba(0,0,0,.8)';
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,.62) 0%, rgba(0,0,0,.45) 45%, rgba(0,0,0,0) 62%)', opacity: prog(lt, 0, 0.5)}} />
      <div style={{position: 'absolute', left: -100, right: -100, top: 1090, height: 560, background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,.78) 0%, rgba(0,0,0,.55) 45%, rgba(0,0,0,0) 72%)', opacity: prog(lt, 1.3, 1.9)}} />
      <Fireworks lt={lt} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 285, textAlign: 'center', fontFamily: DISPLAY, fontStretch: '118%', fontWeight: 900, fontSize: 190, lineHeight: 1, letterSpacing: 6, color: BIANCO, textShadow: OUT, opacity: p1 > 0 ? 1 : 0, transform: `scale(${lerp(1.9, 1, eBack(p1, 1.4))})`}}>BUON</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 440, textAlign: 'center', fontFamily: DISPLAY, fontStretch: '112%', fontWeight: 900, fontSize: 345, lineHeight: 1, letterSpacing: -6, color: ORO_ACCESO, textShadow: extrude(16), opacity: p2 > 0 ? 1 : 0, transform: `scale(${lerp(2.2, 1, eBack(p2, 1.6))}) rotate(${lerp(-5, 0, p2)}deg)`}}>2027</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1205, textAlign: 'center', fontFamily: BODY, fontStyle: 'italic', fontWeight: 400, fontSize: 62, color: BIANCO, textShadow: OUT, opacity: p3, transform: `translateY(${(1 - eO3(p3)) * 30}px)`}}>da</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1285, display: 'flex', justifyContent: 'center', opacity: p4, transform: `translateY(${(1 - eO3(p4)) * 40}px) scale(${lerp(0.9, 1, eO3(p4))})`}}>
        <Img src={staticFile('logo_neg_4x.png')} style={{width: 720, filter: 'drop-shadow(0 8px 22px rgba(0,0,0,.85))'}} />
      </div>
      <div style={{position: 'absolute', left: 250, right: 250, top: 1500, height: 6, background: ORO, transform: `scaleX(${eO3(prog(lt, 2.0, 2.5))})`, boxShadow: '0 4px 12px rgba(0,0,0,.7)'}} />
    </AbsoluteFill>
  );
};

export const Movie: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const flashA = f >= B0 ? (1 - prog(f, B0, B0 + 6)) * 0.75 : prog(f, B0 - 4, B0) * 0.75;
  const flashC = f >= C0 ? (1 - prog(f, C0, C0 + 5)) * 0.5 : 0;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Sequence from={0} durationInFrames={A_LEN}>
        <Clip src="A" from={A_FROM} />
      </Sequence>
      <Sequence from={B0} durationInFrames={B_LEN}>
        <Clip src="B" from={B_FROM} />
      </Sequence>
      <Sequence from={C0} durationInFrames={C_LEN}>
        <Clip src="C" />
      </Sequence>
      {f >= H0 ? <Img src={staticFile('r1/Clast.png')} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} /> : null}
      <Auguri t={t} />
      <AbsoluteFill style={{background: '#FFF4D6', opacity: Math.max(flashA, flashC)}} />
    </AbsoluteFill>
  );
};
