import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {BIANCO, BODY, DISPLAY, ORO, eBack, eO3, lerp, prog} from '../a1/lib';

export const FPS = 24;
// Piano sequenza: salgono in auto, sgommata, 2026 sfondato, strada verso il 2027,
// poi sfrecciano all'orizzonte, la camera arretra e sparisce dietro le nuvole
export const ONE_LEN = 368;
export const END_LEN = 325;
const HOLD = 0;
export const DUR = ONE_LEN + END_LEN + HOLD;
const T_TIT = (ONE_LEN + 144 + 84) / FPS;

const Clip: React.FC<{src: string; from?: number}> = ({src, from = 0}) => (
  <OffthreadVideo src={staticFile(`y27/${src}.mp4`)} startFrom={from} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
);

const Auguri: React.FC<{t: number}> = ({t}) => {
  const lt = t - T_TIT;
  if (lt < 0) return null;
  const p1 = prog(lt, 0, 0.3);
  const p2 = prog(lt, 0.25, 0.6);
  const p3 = prog(lt, 0.8, 1.15);
  const p4 = prog(lt, 1.0, 1.45);
  const OUT = '0 6px 0 rgba(0,0,0,.55), 0 10px 30px rgba(0,0,0,.8)';
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,.55) 0%, rgba(0,0,0,.35) 50%, rgba(0,0,0,.2) 100%)', opacity: prog(lt, 0, 0.6)}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 470, textAlign: 'center', fontFamily: DISPLAY, fontStretch: '118%', fontWeight: 900, fontSize: 200, lineHeight: 1, letterSpacing: 8, color: BIANCO, textShadow: OUT, opacity: p1 > 0 ? 1 : 0, transform: `scale(${lerp(1.9, 1, eBack(p1, 1.4))})`}}>BUON</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 660, textAlign: 'center', fontFamily: DISPLAY, fontStretch: '110%', fontWeight: 900, fontSize: 350, lineHeight: 1, letterSpacing: 4, color: ORO, textShadow: '0 4px 0 #8a6a1c, 0 8px 0 #6e5416, 0 12px 0 #4f3c10, 0 20px 40px rgba(0,0,0,.85)', opacity: p2 > 0 ? 1 : 0, transform: `scale(${lerp(2.2, 1, eBack(p2, 1.6))})`}}>2027</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1075, textAlign: 'center', fontFamily: BODY, fontStyle: 'italic', fontWeight: 400, fontSize: 62, color: BIANCO, textShadow: OUT, opacity: p3, transform: `translateY(${(1 - eO3(p3)) * 30}px)`}}>da</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1165, display: 'flex', justifyContent: 'center', opacity: p4, transform: `translateY(${(1 - eO3(p4)) * 40}px) scale(${lerp(0.9, 1, eO3(p4))})`}}>
        <Img src={staticFile('logo_neg_4x.png')} style={{width: 720, filter: 'drop-shadow(0 8px 22px rgba(0,0,0,.85))'}} />
      </div>
      <div style={{position: 'absolute', left: 250, right: 250, top: 1385, height: 6, background: ORO, transform: `scaleX(${eO3(prog(lt, 1.25, 1.75))})`, boxShadow: '0 4px 12px rgba(0,0,0,.7)'}} />
    </AbsoluteFill>
  );
};

export const Movie: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Sequence from={0} durationInFrames={ONE_LEN}>
        <Clip src="ONE" />
      </Sequence>
      <Sequence from={ONE_LEN} durationInFrames={END_LEN}>
        <Clip src="END" />
      </Sequence>
      {f >= ONE_LEN + END_LEN ? <Img src={staticFile('y27/last.png')} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} /> : null}
      <Auguri t={f / FPS} />
    </AbsoluteFill>
  );
};
