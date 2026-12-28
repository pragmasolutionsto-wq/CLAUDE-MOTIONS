import React from 'react';
import {Composition} from 'remotion';
import {Movie, TOTAL} from './Movie';
import {FPS, H, W} from './theme';

export const Root: React.FC = () => <Composition id="Dopodomani" component={Movie} durationInFrames={TOTAL} fps={FPS} width={W} height={H} defaultProps={{audio: false}} />;
