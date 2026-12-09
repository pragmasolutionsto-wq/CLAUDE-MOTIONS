import React, {useEffect, useState} from 'react';
import {Composition, continueRender, delayRender} from 'remotion';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/ibm-plex-mono/600.css';
import '@fontsource/ibm-plex-sans-condensed/500.css';
import '@fontsource/ibm-plex-sans-condensed/600.css';
import '@fontsource/ibm-plex-sans-condensed/700.css';
import {Movie} from './Movie';
import {DURATION, FPS} from './util';

const FontGate: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [h] = useState(() => delayRender('fonts'));
  const [ok, setOk] = useState(false);
  useEffect(() => {
    Promise.all(
      ["400 20px 'IBM Plex Mono'", "500 20px 'IBM Plex Mono'", "600 20px 'IBM Plex Mono'", "500 40px 'IBM Plex Sans Condensed'", "600 40px 'IBM Plex Sans Condensed'", "700 40px 'IBM Plex Sans Condensed'"].map((f) => document.fonts.load(f)),
    ).then(() => { setOk(true); continueRender(h); });
  }, [h]);
  return ok ? <>{children}</> : null;
};
const Main: React.FC = () => <FontGate><Movie /></FontGate>;

export const Root: React.FC = () => <Composition id="Luxor" component={Main} durationInFrames={DURATION * FPS} fps={FPS} width={1920} height={1080} />;
