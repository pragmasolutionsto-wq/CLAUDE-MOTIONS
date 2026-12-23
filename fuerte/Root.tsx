import React from 'react';
import {Composition} from 'remotion';
import '@fontsource/anton/400.css';
import '@fontsource/bebas-neue/400.css';
import '@fontsource/archivo-black/400.css';
import '@fontsource/montserrat/400.css';
import '@fontsource/montserrat/400-italic.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/800-italic.css';
import '@fontsource/permanent-marker/400.css';
import {Movie, TOTAL} from './Movie';

export const Root: React.FC = () => <Composition id="Fuerte" component={Movie} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />;
