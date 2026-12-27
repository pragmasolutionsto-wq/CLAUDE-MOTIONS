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
import '@fontsource/cinzel/700.css';
import '@fontsource/cinzel/900.css';
import '@fontsource/playfair-display/500.css';
import '@fontsource/playfair-display/500-italic.css';
import '@fontsource/playfair-display/700-italic.css';
import '@fontsource/unifrakturcook/700.css';
import {Movie, TOTAL} from './Movie';
import {Santa} from './Santa';
import {Lanza} from './Lanza';
import {Spiega} from './Spiega';
import {Natale} from './Natale';
import {Morro} from './Morro';
import {Capp} from './Capp';
import {Corr} from './Corr';

export const Root: React.FC = () => (
  <>
    <Composition id="Fuerte" component={Movie} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="Santa" component={Santa.Movie} durationInFrames={Santa.TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="Lanza" component={Lanza.Movie} durationInFrames={Lanza.TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="Natale" component={Natale.Movie} durationInFrames={Natale.TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="Corr" component={Corr.Movie} durationInFrames={Corr.TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="Capp" component={Capp.Movie} durationInFrames={Capp.TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="Morro" component={Morro.Movie} durationInFrames={Morro.TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="Spiega" component={Spiega.Movie} durationInFrames={Spiega.TOTAL} fps={30} width={1080} height={1920} />
  </>
);
