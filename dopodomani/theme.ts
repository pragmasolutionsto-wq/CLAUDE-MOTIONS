export const FPS = 30;
export const W = 1920;
export const H = 1080;
// Una famiglia sola, Archivo variabile: la larghezza (62-125) è il gesto grafico del TG.
export const INK = '#15130F';
export const PAPER = '#F3EEE4';
export const RED = '#EE3A1F';
export const YEL = '#FFD426';
export type Tag = 'agenda' | 'fatto' | 'previsione' | 'scenario';
/** Fondo e inchiostro di ogni rubrica. */
export const GROUND: Record<string, [string, string]> = {
  titoli: [INK, PAPER], sigla: [INK, PAPER], regole: [PAPER, INK],
  gennaio: ['#B9D2E8', INK], febbraio: ['#D8BF93', INK], marzo: ['#B4E0C2', INK],
  aprile: [PAPER, INK], maggio: ['#F6C6A8', INK], giugno: ['#0B0C12', PAPER],
  luglio: ['#1C6BE0', PAPER], taiwan: ['#C92A18', PAPER], eclissi: ['#0B0C12', PAPER],
  caldo: ['#FF7D1F', INK], ottobre: ['#D3EE4E', INK], novembre: ['#C9CFD2', INK],
  dicembre: ['#0E5A45', PAPER], belle: ['#FFD426', INK], chiusura: [INK, PAPER],
};
export const MESI = ['GEN', 'FEB', 'MAR', 'APR', 'MAG', 'GIU', 'LUG', 'AGO', 'SET', 'OTT', 'NOV', 'DIC'];
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const lerp = (a: number, b: number, x: number) => a + (b - a) * x;
export const eO = (x: number) => 1 - Math.pow(1 - x, 4);
export const eIO = (x: number) => (x < 0.5 ? 8 * x ** 4 : 1 - Math.pow(-2 * x + 2, 4) / 2);
export const eBack = (x: number) => 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2);
/** Entrata: 0→1 a partire da `at`, in `d` secondi. */
export const inn = (t: number, at: number, d = 0.5) => eO(prog(t, at, at + d));
export const pop = (t: number, at: number, d = 0.45) => (t < at ? 0 : eBack(prog(t, at, at + d)));
export const rnd = (s: number) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const it = (n: number, d = 0) => n.toLocaleString('it-IT', {minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always'} as any);
