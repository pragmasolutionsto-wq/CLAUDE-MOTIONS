import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {BIANCO, BODY, DISPLAY, ORO, eBack, eO3, lerp, prog} from '../a1/lib';

export const FPS = 24;
// Piano sequenza: salgono in auto, sgommata, 2026 sfondato, strada verso il 2027,
// poi sfrecciano all'orizzonte e sopra il 2027 partono i fuochi d'artificio
export const ONE_LEN = 368;
export const END_LEN = 209;
const HOLD = 0;
export const DUR = ONE_LEN + END_LEN + HOLD;
const T_TIT = (ONE_LEN + 65 + 54) / FPS;

const Clip: React.FC<{src: string; from?: number}> = ({src, from = 0}) => (
  <OffthreadVideo src={staticFile(`y27/${src}.mp4`)} startFrom={from} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
);

const Auguri: React.FC<{t: number}> = ({t}) => {
  const lt = t - T_TIT;
  if (lt < 0) return null;
  const p1 = prog(lt, 0, 0.3);
  const p3 = prog(lt, 0.45, 0.8);
  const p4 = prog(lt, 0.6, 1.05);
  const p5 = prog(lt, 1.1, 1.5);
  const OUT = '0 6px 0 rgba(0,0,0,.6), 0 10px 30px rgba(0,0,0,.9)';
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 0, right: 0, top: 900, bottom: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,.62) 16%, rgba(0,0,0,.72) 70%, rgba(0,0,0,.55) 100%)', opacity: prog(lt, 0, 0.5)}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 1030, textAlign: 'center', whiteSpace: 'nowrap', fontFamily: DISPLAY, fontStretch: '115%', fontWeight: 900, fontSize: 116, lineHeight: 1, letterSpacing: 3, color: BIANCO, textShadow: OUT, opacity: p1 > 0 ? 1 : 0, transform: `scale(${lerp(1.8, 1, eBack(p1, 1.4))})`}}>BUON ANNO</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1180, textAlign: 'center', fontFamily: BODY, fontStyle: 'italic', fontWeight: 400, fontSize: 58, color: BIANCO, textShadow: OUT, opacity: p3, transform: `translateY(${(1 - eO3(p3)) * 30}px)`}}>da</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1280, display: 'flex', justifyContent: 'center', opacity: p4, transform: `translateY(${(1 - eO3(p4)) * 40}px) scale(${lerp(0.9, 1, eO3(p4))})`}}>
        <Img src={staticFile('logo_neg_4x.png')} style={{width: 700, filter: 'drop-shadow(0 8px 22px rgba(0,0,0,.85))'}} />
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1490, textAlign: 'center', fontFamily: BODY, fontWeight: 500, fontSize: 64, color: BIANCO, textShadow: OUT, opacity: p5, transform: `translateY(${(1 - eO3(p5)) * 30}px)`}}>
        <span style={{fontStyle: 'italic', fontWeight: 400}}>e da </span>
        <span style={{color: ORO, fontWeight: 700}}>Davide</span>
        <span style={{fontStyle: 'italic', fontWeight: 400}}> e </span>
        <span style={{color: ORO, fontWeight: 700}}>Nico</span>
      </div>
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
