import TL from './public/timeline.json';
import PH from './public/photos.json';

export const FPS = 60;
export const W = 1080;
export const H = 1920;
export const END = TL.end;
export const T_LOGO = 114.2;

// palette dal logo e dalla copertina
export const MAG = '#B42583';
export const MAG_D = '#8E1A67';
export const MAG_L = '#F27BC2';
export const TEAL = '#60AEB4';
export const TEAL_D = '#2F8A91';
export const NAVY = '#0F2B48';
export const PLUM = '#1B0A17';
export const WHITE = '#FFFFFF';

export const SERIF = "'Playfair Display', serif";
export const SANS = "'Montserrat', sans-serif";

export type Shot = {t0: number; t1: number; kind: 'ph' | 'duo' | 'vid' | 'slam' | 'cover' | 'logo'; key?: string; keys?: string[]; mode?: 'fill' | 'fit'; kb?: [number, number]; clip?: number; src?: number; n?: string; cx?: number};
export type Quote = {t0: number; t1: number; clip: number; src: number; name: string};
export type Txt = {t0: number; t1: number; kind: 'title' | 'kicker' | 'words' | 'quote' | 'big'; text?: string; words?: string[]};
export const SHOTS = TL.shots as Shot[];
export const QUOTES = TL.quotes as Quote[];
export const TEXTS = TL.texts as Txt[];
export const PHOTOS = PH as Record<string, {w: number; h: number; faces: number[][]}>;

export const CAP_Y = 1395;

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const lerp = (a: number, b: number, x: number) => a + (b - a) * x;
export const eIO = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const eO3 = (x: number) => 1 - Math.pow(1 - x, 3);
export const eO5 = (x: number) => 1 - Math.pow(1 - x, 5);
export const eI3 = (x: number) => x * x * x;
export const eBack = (x: number, s = 1.70158) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2);
export const inout = (t: number, a: number, b: number, d = 0.45, d2 = 0.35) => eO3(prog(t, a, a + d)) * (1 - eIO(prog(t, b - d2, b)));
