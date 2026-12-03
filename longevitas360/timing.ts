// 60 fps, 8 s. Tutti i tempi in secondi: la colonna sonora (score.py) legge timing.json con gli stessi valori.
import T from './timing.json';
export const FPS = 60;
export const DUR = T.duration;
export const S = (sec: number) => Math.round(sec * FPS);
export const TM = T;
