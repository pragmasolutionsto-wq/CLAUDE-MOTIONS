import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {stateAt} from './chor';
import {Draw, PAPER} from './Draw';
import {Hud} from './Hud';

export const Movie: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const st = stateAt(frame / fps);
  return (
    <AbsoluteFill style={{background: PAPER}}>
      <Draw st={st} />
      <Hud st={st} />
      <AbsoluteFill style={{background: PAPER, opacity: 1 - st.fade}} />
    </AbsoluteFill>
  );
};
