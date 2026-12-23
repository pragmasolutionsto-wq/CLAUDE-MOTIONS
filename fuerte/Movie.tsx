import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import {MUSIC as MUSIC0, MusicCue, SHOTS as SHOTS0, ShotDef} from './shots';
import {Shot, T_OVERLAP, TIn} from './kit';

/** Costruisce un film da una scaletta di scene + musiche. */
export const makeMovie = (SHOTS: ShotDef[], MUSIC: MusicCue[]) => {
  // inizio di ogni scena (le transizioni con sovrapposizione anticipano l'ingresso)
  const STARTS: number[] = [];
  SHOTS.forEach((sh, i) => {
    STARTS.push(i === 0 ? 0 : STARTS[i - 1] + SHOTS[i - 1].dur - T_OVERLAP[(sh.tin ?? 'cut') as TIn]);
  });
  const TOTAL = STARTS[STARTS.length - 1] + SHOTS[SHOTS.length - 1].dur;
  const idx = (id: string) => {
    const i = SHOTS.findIndex((x) => x.id === id);
    if (i < 0) throw new Error('scena sconosciuta: ' + id);
    return i;
  };

  // moltiplicatore del volume musica per frame (ducking sotto il parlato), ammorbidito
  const raw = new Float32Array(TOTAL).fill(1);
  SHOTS.forEach((sh, i) => { for (let f = STARTS[i]; f < Math.min(TOTAL, STARTS[i] + sh.dur); f++) raw[f] = sh.mus ?? 1; });
  const MUS = new Float32Array(TOTAL);
  for (let f = 0; f < TOTAL; f++) {
    let a = 0, n = 0;
    for (let k = -8; k <= 8; k++) { const j = Math.min(TOTAL - 1, Math.max(0, f + k)); a += raw[j]; n++; }
    MUS[f] = a / n;
  }

  const Movie: React.FC = () => (
    <AbsoluteFill style={{background: '#000'}}>
      {SHOTS.map((sh, i) => {
        const tin = (sh.tin ?? 'cut') as TIn;
        const tout = (SHOTS[i + 1]?.tin ?? 'cut') as TIn;
        return (
          <Sequence key={sh.id} from={STARTS[i]} durationInFrames={sh.dur} name={sh.id}>
            <Shot dur={sh.dur} tin={tin} tout={tout}>
              <sh.C dur={sh.dur} />
            </Shot>
          </Sequence>
        );
      })}
      {/* audio originale dei clip */}
      {SHOTS.flatMap((sh, i) =>
        (sh.audio ?? []).map((a, k) => (
          <Sequence key={`${sh.id}-a${k}`} from={STARTS[i] + a.from} durationInFrames={a.len} name={`audio ${sh.id}`}>
            <Audio src={staticFile(a.src)} startFrom={Math.round(a.start * 30)} volume={(f) => (a.vol ?? 1) * Math.min(1, f / 3, (a.len - f) / 3)} />
          </Sequence>
        )),
      )}
      {/* effetti */}
      {SHOTS.flatMap((sh, i) =>
        (sh.sfx ?? []).filter((x) => (x[2] ?? 1) > 0).map((x, k) => (
          <Sequence key={`${sh.id}-s${k}`} from={STARTS[i] + x[0]} durationInFrames={90} name={`sfx ${x[1]}`}>
            <Audio src={staticFile(`a/sfx_${x[1]}.wav`)} volume={(x[2] ?? 1) * 0.8} />
          </Sequence>
        )),
      )}
      {/* musiche */}
      {MUSIC.map((m, k) => {
        const from = STARTS[idx(m.fromShot)] + (m.off ?? 0);
        const end = STARTS[idx(m.toShot)] + SHOTS[idx(m.toShot)].dur - (m.cutEnd ?? 0);
        const len = end - from;
        const fin = m.fin ?? 10, fout = m.fout ?? 15;
        return (
          <Sequence key={`m${k}`} from={from} durationInFrames={len} name={`musica ${m.src}`}>
            <Audio src={staticFile(m.src)} startFrom={Math.round(m.start * 30)} volume={(f) => m.vol * MUS[Math.min(TOTAL - 1, from + f)] * Math.min(1, (f + 1) / fin, (len - f) / fout)} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
  return {Movie, STARTS, TOTAL};
};

export const {Movie, STARTS, TOTAL} = makeMovie(SHOTS0, MUSIC0);
