import React, {useEffect, useState} from 'react';
import {Composition, continueRender, delayRender} from 'remotion';
import '@fontsource/montserrat/400.css';
import '@fontsource/montserrat/500.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/500-italic.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import {Movie} from './Movie';
import {DUR, FPS} from './timing';

const FontGate: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [h] = useState(() => delayRender('fonts'));
  const [ok, setOk] = useState(false);
  useEffect(() => {
    Promise.all([
      document.fonts.load("400 100px 'Montserrat'"),
      document.fonts.load("500 100px 'Montserrat'"),
      document.fonts.load("500 100px 'Cormorant Garamond'"),
      document.fonts.load("italic 500 100px 'Cormorant Garamond'"),
      document.fonts.load("italic 400 100px 'Cormorant Garamond'"),
    ]).then(() => {
      setOk(true);
      continueRender(h);
    });
  }, [h]);
  return ok ? <>{children}</> : null;
};

const H: React.FC = () => (
  <FontGate>
    <Movie vertical={false} />
  </FontGate>
);
const V: React.FC = () => (
  <FontGate>
    <Movie vertical />
  </FontGate>
);

export const Root: React.FC = () => (
  <>
    <Composition id="L360H" component={H} durationInFrames={DUR * FPS} fps={FPS} width={1920} height={1080} />
    <Composition id="L360V" component={V} durationInFrames={DUR * FPS} fps={FPS} width={1080} height={1920} />
  </>
);
