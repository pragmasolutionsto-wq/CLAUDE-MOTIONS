import React, {useEffect, useState} from 'react';
import {Composition, continueRender, delayRender} from 'remotion';
import '@fontsource/roboto/700.css';
import '@fontsource/roboto/800.css';
import '@fontsource/roboto/900.css';
import '@fontsource/roboto/900-italic.css';
import '@fontsource/lato/400.css';
import '@fontsource/lato/400-italic.css';
import '@fontsource/lato/700.css';
import '@fontsource/lato/900.css';
import {Reel, TOTAL} from './Reel';
import {FPS, H, W} from './theme';

const FontGate: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [h] = useState(() => delayRender('fonts'));
  const [ok, setOk] = useState(false);
  useEffect(() => {
    Promise.all(
      ["700 40px 'Roboto'", "800 40px 'Roboto'", "900 40px 'Roboto'", "italic 900 40px 'Roboto'", "400 40px 'Lato'", "italic 400 40px 'Lato'", "700 40px 'Lato'", "900 40px 'Lato'"].map((f) =>
        document.fonts.load(f)
      )
    ).then(() => {
      setOk(true);
      continueRender(h);
    });
  }, [h]);
  return ok ? <>{children}</> : null;
};

const R: React.FC = () => (
  <FontGate>
    <Reel />
  </FontGate>
);

export const Root: React.FC = () => (
  <Composition id="ParisottoReel01" component={R} durationInFrames={Math.round(TOTAL * FPS)} fps={FPS} width={W} height={H} />
);
