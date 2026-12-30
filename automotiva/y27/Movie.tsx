import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {BIANCO, BODY, DISPLAY, ORO, eBack, eO3, lerp, prog} from '../a1/lib';

export const FPS = 24;
// S1 i due salgono in auto, S2 sgommata e 2026 sfondato, S3 verso il 2027, fermo finale
const S1_FROM = 4;
const S1_LEN = 136;
const S2_FROM = 12;
const S2_LEN = 157;
const S3_LEN = 168;
const HOLD = 30;
export const DUR = S1_LEN + S2_LEN + S3_LEN + HOLD;
const T2 = S1_LEN;
const T3 = T2 + S2_LEN;
const H0 = T3 + S3_LEN;
const T_TIT = T3 / FPS + 3.6;

const Clip: React.FC<{src: string; from?: number}> = ({src, from = 0}) => (
  <OffthreadVideo src={staticFile(`y27/${src}.mp4`)} startFrom={from} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
);

const Auguri: React.FC<{t: number}> = ({t}) => {
  const lt = t - T_TIT;
  if (lt < 0) return null;
  const p1 = prog(lt, 0, 0.3);
  const p3 = prog(lt, 0.7, 1.05);
  const p4 = prog(lt, 0.95, 1.4);
  const OUT = '0 6px 0 rgba(0,0,0,.55), 0 10px 30px rgba(0,0,0,.8)';
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,.6) 0%, rgba(0,0,0,.3) 22%, rgba(0,0,0,0) 34%)', opacity: prog(lt, 0, 0.5)}} />
      <div style={{position: 'absolute', left: -100, right: -100, top: 1230, height: 560, background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,.8) 0%, rgba(0,0,0,.55) 45%, rgba(0,0,0,0) 72%)', opacity: prog(lt, 0.6, 1.2)}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 330, textAlign: 'center', fontFamily: DISPLAY, fontStretch: '118%', fontWeight: 900, fontSize: 210, lineHeight: 1, letterSpacing: 8, color: BIANCO, textShadow: OUT, opacity: p1 > 0 ? 1 : 0, transform: `scale(${lerp(1.9, 1, eBack(p1, 1.4))})`}}>BUON</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1345, textAlign: 'center', fontFamily: BODY, fontStyle: 'italic', fontWeight: 400, fontSize: 62, color: BIANCO, textShadow: OUT, opacity: p3, transform: `translateY(${(1 - eO3(p3)) * 30}px)`}}>da</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1425, display: 'flex', justifyContent: 'center', opacity: p4, transform: `translateY(${(1 - eO3(p4)) * 40}px) scale(${lerp(0.9, 1, eO3(p4))})`}}>
        <Img src={staticFile('logo_neg_4x.png')} style={{width: 720, filter: 'drop-shadow(0 8px 22px rgba(0,0,0,.85))'}} />
      </div>
      <div style={{position: 'absolute', left: 250, right: 250, top: 1640, height: 6, background: ORO, transform: `scaleX(${eO3(prog(lt, 1.2, 1.7))})`, boxShadow: '0 4px 12px rgba(0,0,0,.7)'}} />
    </AbsoluteFill>
  );
};

export const Movie: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const flash = f >= T3 ? (1 - prog(f, T3, T3 + 7)) * 0.85 : prog(f, T3 - 5, T3) * 0.85;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Sequence from={0} durationInFrames={S1_LEN}>
        <Clip src="S1" from={S1_FROM} />
      </Sequence>
      <Sequence from={T2} durationInFrames={S2_LEN}>
        <Clip src="S2" from={S2_FROM} />
      </Sequence>
      <Sequence from={T3} durationInFrames={S3_LEN}>
        <Clip src="S3" />
      </Sequence>
      {f >= H0 ? <Img src={staticFile('y27/last.png')} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} /> : null}
      <Auguri t={t} />
      <AbsoluteFill style={{background: '#FFF8E6', opacity: flash}} />
    </AbsoluteFill>
  );
};
