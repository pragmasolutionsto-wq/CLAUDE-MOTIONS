import React from 'react';
import {AbsoluteFill, Freeze, Img, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing} from 'remotion';

export const FPS = 30;
export const W = 1080;
export const H = 1920;
export const s = (sec: number) => Math.round(sec * FPS);

export const C = {
  sun: '#FFC53D',
  sand: '#F2C879',
  pink: '#FF3D7F',
  sea: '#12B5CB',
  night: '#0B1026',
  white: '#FFFFFF',
  ink: '#101014',
  red: '#E5202E',
};
export const F = {
  meme: 'Anton, Impact, sans-serif',
  bebas: '"Bebas Neue", Anton, sans-serif',
  black: '"Archivo Black", Anton, sans-serif',
  body: 'Montserrat, sans-serif',
  hand: '"Permanent Marker", cursive',
};

export const clamp = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const};
export const ease = Easing.bezier(0.22, 1, 0.36, 1);
export const lerp = (f: number, a: number, b: number, from = 0, to = 1, e: (n: number) => number = (n) => n) =>
  interpolate(f, [a, b], [from, to], {...clamp, easing: e});

/** Video con tempo rimappato: `t(f)` restituisce i secondi della sorgente da mostrare al frame f. */
export const Clip: React.FC<{src: string; t: (f: number) => number; style?: React.CSSProperties}> = ({src, t, style}) => {
  const f = useCurrentFrame();
  const fr = Math.max(0, Math.round(t(f) * FPS));
  return (
    <Freeze frame={fr}>
      <OffthreadVideo muted src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', ...style}} />
    </Freeze>
  );
};
/** velocità costante */
export const at = (start: number, speed = 1) => (f: number) => start + (f / FPS) * speed;
/** velocità costante poi fermo immagine a `stop` secondi di sorgente */
export const atFreeze = (start: number, stop: number, speed = 1) => (f: number) => Math.min(stop, start + (f / FPS) * speed);

/** Foto con Ken Burns */
export const Photo: React.FC<{
  src: string; dur: number; from?: [number, number, number]; to?: [number, number, number]; style?: React.CSSProperties; e?: (n: number) => number;
}> = ({src, dur, from = [1.05, 0, 0], to = [1.18, 0, 0], style, e = (n) => n}) => {
  const f = useCurrentFrame();
  const p = e(Math.min(1, f / Math.max(1, dur)));
  const sc = from[0] + (to[0] - from[0]) * p, x = from[1] + (to[1] - from[1]) * p, y = from[2] + (to[2] - from[2]) * p;
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: '#000'}}>
      <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${sc}) translate(${x}%, ${y}%)`, ...style}} />
    </AbsoluteFill>
  );
};

/** zoom/pan su un contenitore: usato per i punch-in comici */
export const Zoom: React.FC<{sc: number; ox?: number; oy?: number; rot?: number; children: React.ReactNode; filter?: string}> = ({sc, ox = 50, oy = 50, rot = 0, children, filter}) => (
  <AbsoluteFill style={{transform: `scale(${sc}) rotate(${rot}deg)`, transformOrigin: `${ox}% ${oy}%`, filter}}>{children}</AbsoluteFill>
);

const stroke = (w: number, col = '#000') => {
  const out: string[] = [];
  for (let a = 0; a < 16; a++) out.push(`${(Math.cos((a / 16) * Math.PI * 2) * w).toFixed(1)}px ${(Math.sin((a / 16) * Math.PI * 2) * w).toFixed(1)}px 0 ${col}`);
  out.push(`0 ${w * 2}px ${w * 3}px rgba(0,0,0,.55)`);
  return out.join(',');
};

/** Scritta meme: bianca, bordo nero, entra a molla. `from`/`to` in frame locali. */
export const Cap: React.FC<{
  children: React.ReactNode; from?: number; to?: number; y?: number; size?: number; color?: string; rot?: number; font?: string;
  align?: 'center' | 'left'; x?: number; width?: number; bg?: string; anim?: 'pop' | 'slam' | 'type' | 'slide'; ls?: number; outline?: number;
}> = ({children, from = 0, to = 9999, y = 300, size = 92, color = '#fff', rot = 0, font = F.meme, align = 'center', x = 60, width = W - 120, bg, anim = 'pop', ls = 0, outline}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < from || f >= to) return null;
  const l = f - from;
  const sp = spring({frame: l, fps, config: {damping: anim === 'slam' ? 13 : 11, stiffness: anim === 'slam' ? 220 : 170, mass: 0.6}});
  const out = lerp(f, to - 5, to, 1, 0);
  let tr = `scale(${0.4 + 0.6 * sp})`;
  if (anim === 'slam') tr = `scale(${interpolate(sp, [0, 1], [3.2, 1])})`;
  if (anim === 'slide') tr = `translateY(${(1 - sp) * 80}px)`;
  const text = typeof children === 'string' && anim === 'type' ? children.slice(0, Math.floor(l * 1.6)) : children;
  if (anim === 'type') tr = 'none';
  return (
    <div style={{position: 'absolute', left: x, top: y, width, textAlign: align, transform: `${tr} rotate(${rot}deg)`, opacity: Math.min(1, anim === 'type' ? 1 : l / 2) * out, transformOrigin: align === 'center' ? '50% 50%' : '0% 50%'}}>
      <span style={{fontFamily: font, fontSize: size, lineHeight: 1.08, color, letterSpacing: ls, textTransform: font === F.body || font === F.hand ? 'none' : 'uppercase', textShadow: bg ? 'none' : stroke(outline ?? Math.max(4, size / 14)), background: bg, padding: bg ? '10px 26px' : 0, boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone', whiteSpace: 'pre-line', display: 'inline'}}>
        {text}
      </span>
    </div>
  );
};

/** Sottotitolo parlato */
export const Sub: React.FC<{children: string; from: number; to: number; who?: string; col?: string; y?: number}> = ({children, from, to, who, col = C.sun, y = 1440}) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  const l = f - from;
  return (
    <div style={{position: 'absolute', left: 70, width: W - 140, top: y, textAlign: 'center', transform: `translateY(${lerp(l, 0, 4, 18, 0)}px)`, opacity: lerp(l, 0, 3)}}>
      {who ? <div style={{fontFamily: F.black, fontSize: 30, color: '#000', background: col, display: 'inline-block', padding: '4px 16px', marginBottom: 8, letterSpacing: 2}}>{who}</div> : null}
      <div>
        <span style={{fontFamily: F.body, fontWeight: 800, fontSize: 58, lineHeight: 1.25, color: '#fff', background: 'rgba(0,0,0,.78)', padding: '6px 22px', boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone'}}>{children}</span>
      </div>
    </div>
  );
};

/** Timbro ora/luogo in alto a sinistra */
export const Stamp: React.FC<{time: string; place: string; from?: number; to?: number; col?: string}> = ({time, place, from = 4, to = 9999, col = C.sun}) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  const l = f - from;
  const w = lerp(l, 0, 12, 0, 1, ease);
  return (
    <div style={{position: 'absolute', left: 56, top: 190, opacity: lerp(f, to - 6, to, 1, 0)}}>
      <div style={{overflow: 'hidden', width: `${w * 100}%`, whiteSpace: 'nowrap'}}>
        <div style={{display: 'inline-block', background: col, color: '#000', fontFamily: F.bebas, fontSize: 84, lineHeight: 1, padding: '10px 22px 4px'}}>{time}</div>
        <br />
        <div style={{display: 'inline-block', background: '#000', color: '#fff', fontFamily: F.body, fontWeight: 800, fontSize: 36, padding: '8px 22px', letterSpacing: 1}}>{place}</div>
      </div>
    </div>
  );
};

/** Bande cinematografiche */
export const Bars: React.FC<{amt: number; h?: number}> = ({amt, h = 230}) => (
  <>
    <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: h * amt, background: '#000'}} />
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: h * amt, background: '#000'}} />
  </>
);

/** Flash bianco */
export const Flash: React.FC<{at: number; len?: number; col?: string; max?: number}> = ({at: a, len = 8, col = '#fff', max = 1}) => {
  const f = useCurrentFrame();
  if (f < a || f > a + len) return null;
  return <AbsoluteFill style={{background: col, opacity: lerp(f, a, a + len, max, 0)}} />;
};

/** Scheda personaggio stile "cast": barra colorata + nome + ruolo */
export const CastCard: React.FC<{from: number; to: number; name: string; role: string; lines: string[]; col: string}> = ({from, to, name, role, lines, col}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < from || f >= to) return null;
  const l = f - from;
  const sp = spring({frame: l, fps, config: {damping: 14, stiffness: 160}});
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 300, height: 640, background: `linear-gradient(180deg, transparent, rgba(0,0,0,.82) 35%)`}} />
      <div style={{position: 'absolute', left: -40, bottom: 640, transform: `translateX(${(1 - sp) * -900}px) rotate(-4deg)`, background: col, padding: '10px 70px 0 100px'}}>
        <div style={{fontFamily: F.meme, fontSize: 190, color: '#fff', lineHeight: 1.05, textShadow: '8px 8px 0 #000'}}>{name}</div>
      </div>
      <div style={{position: 'absolute', left: 60, bottom: 560, transform: `translateX(${(1 - spring({frame: l - 4, fps, config: {damping: 14}})) * 900}px) rotate(-4deg)`, background: '#fff', color: '#000', fontFamily: F.black, fontSize: 44, padding: '8px 26px'}}>{role}</div>
      {lines.map((t, i) => {
        const a = lerp(l, 10 + i * 9, 16 + i * 9);
        return (
          <div key={i} style={{position: 'absolute', left: 70, bottom: 470 - i * 68, opacity: a, transform: `translateX(${(1 - a) * 40}px)`, fontFamily: F.body, fontWeight: 800, fontSize: 42, color: '#fff', textShadow: '0 3px 8px #000'}}>
            <span style={{color: col}}>▸ </span>{t}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** Popup "obiettivo sbloccato" */
export const Achievement: React.FC<{from: number; to: number; title: string; text: string; y?: number}> = ({from, to, title, text, y = 330}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < from || f >= to) return null;
  const l = f - from;
  const sp = spring({frame: l, fps, config: {damping: 12, stiffness: 150}});
  const out = lerp(f, to - 8, to, 0, 1);
  return (
    <div style={{position: 'absolute', left: 70, right: 70, top: y, transform: `translateY(${(1 - sp) * -420 - out * 420}px)`, background: 'linear-gradient(135deg,#1b1f2e,#2c3350)', border: `5px solid ${C.sun}`, borderRadius: 34, padding: '26px 30px', display: 'flex', alignItems: 'center', gap: 26, boxShadow: '0 20px 60px rgba(0,0,0,.6)'}}>
      <svg width={120} height={120} viewBox="0 0 100 100" style={{flexShrink: 0, transform: `rotate(${Math.sin(l / 4) * 8}deg)`}}>
        <circle cx={50} cy={50} r={48} fill={C.sun} />
        <path d="M30 26h40v14c0 14-8 24-20 26-12-2-20-12-20-26z M22 30h8v12c-6 0-8-5-8-12z M78 30h-8v12c6 0 8-5 8-12z M44 66h12v10h10v6H34v-6h10z" fill="#1b1f2e" />
      </svg>
      <div>
        <div style={{fontFamily: F.black, fontSize: 34, color: C.sun, letterSpacing: 3}}>{title}</div>
        <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 46, color: '#fff', lineHeight: 1.15, marginTop: 4}}>{text}</div>
      </div>
    </div>
  );
};

/** Barra TG con ticker */
export const NewsBar: React.FC<{from: number; to: number; head: string; ticker: string; tag?: string}> = ({from, to, head, ticker, tag = 'ULTIM’ORA'}) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  const l = f - from;
  const a = lerp(l, 0, 10, 0, 1, ease) * lerp(f, to - 6, to, 1, 0);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 1500, transform: `translateY(${(1 - a) * 400}px)`}}>
      <div style={{display: 'flex', alignItems: 'stretch', marginLeft: 40}}>
        <div style={{background: C.red, color: '#fff', fontFamily: F.black, fontSize: 40, padding: '10px 22px', opacity: 0.55 + 0.45 * Math.round((Math.sin(l / 5) + 1) / 2)}}>{tag}</div>
        <div style={{background: '#fff', color: '#000', fontFamily: F.black, fontSize: 30, padding: '16px 18px'}}>FUERTE NEWS 24</div>
      </div>
      <div style={{background: 'linear-gradient(90deg,#0b2a6b,#1746a8)', color: '#fff', fontFamily: F.meme, fontSize: 66, lineHeight: 1.1, padding: '16px 44px 12px', textTransform: 'uppercase'}}>{head}</div>
      <div style={{background: C.sun, color: '#000', fontFamily: F.body, fontWeight: 800, fontSize: 36, padding: '10px 0', whiteSpace: 'nowrap', overflow: 'hidden'}}>
        <div style={{transform: `translateX(${W - l * 9}px)`}}>{ticker}</div>
      </div>
    </div>
  );
};

/** Contatore numerico animato */
export const useCount = (from: number, to: number, a: number, b: number) => {
  const f = useCurrentFrame();
  return Math.round(lerp(f, a, b, from, to, Easing.out(Easing.cubic)));
};

/** Grana + vignetta leggera sopra a tutto */
export const Vignette: React.FC<{amt?: number}> = ({amt = 0.45}) => (
  <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,${amt}) 100%)`, pointerEvents: 'none'}} />
);

/** Linee VHS per il rewind */
export const VHS: React.FC<{amt?: number}> = ({amt = 1}) => {
  const f = useCurrentFrame();
  const bars = [0, 1, 2].map((i) => ((f * (37 + i * 23) + i * 611) % (H + 300)) - 150);
  return (
    <AbsoluteFill style={{opacity: amt}}>
      <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(0,0,0,.22) 0 3px, transparent 3px 7px)'}} />
      {bars.map((y, i) => (
        <div key={i} style={{position: 'absolute', left: 0, right: 0, top: y, height: 46 + i * 30, background: 'linear-gradient(180deg,transparent,rgba(255,255,255,.55),transparent)', filter: 'blur(2px)'}} />
      ))}
    </AbsoluteFill>
  );
};

/* ───────── Transizioni ───────── */
export type TIn = 'cut' | 'whipL' | 'whipR' | 'whipU' | 'whipD' | 'zoom' | 'zoomOut' | 'spin' | 'flash' | 'fade' | 'iris' | 'push' | 'glitch' | 'dip';
export const T_LEN: Record<TIn, number> = {cut: 0, whipL: 6, whipR: 6, whipU: 6, whipD: 6, zoom: 7, zoomOut: 7, spin: 8, flash: 0, fade: 12, iris: 16, push: 12, glitch: 6, dip: 8};
export const T_OVERLAP: Record<TIn, number> = {cut: 0, whipL: 0, whipR: 0, whipU: 0, whipD: 0, zoom: 0, zoomOut: 0, spin: 0, flash: 0, fade: 12, iris: 16, push: 12, glitch: 0, dip: 0};

/** Applica la transizione d'ingresso (tin) e quella d'uscita (decisa dall'ingresso della scena dopo). */
export const Shot: React.FC<{dur: number; tin: TIn; tout: TIn; children: React.ReactNode}> = ({dur, tin, tout, children}) => {
  const f = useCurrentFrame();
  let tr = '', filter = '', opacity = 1, clip: string | undefined;
  const n = T_LEN[tin];
  if (n && f < n) {
    const p = 1 - Easing.out(Easing.cubic)(f / n); // 1 → 0
    if (tin === 'whipL') { tr = `translateX(${p * 100}%)`; filter = `blur(${p * 34}px)`; }
    if (tin === 'whipR') { tr = `translateX(${-p * 100}%)`; filter = `blur(${p * 34}px)`; }
    if (tin === 'whipU') { tr = `translateY(${p * 100}%)`; filter = `blur(${p * 34}px)`; }
    if (tin === 'whipD') { tr = `translateY(${-p * 100}%)`; filter = `blur(${p * 34}px)`; }
    if (tin === 'zoom') { tr = `scale(${1 + p * 1.6})`; filter = `blur(${p * 22}px)`; }
    if (tin === 'zoomOut') { tr = `scale(${1 - p * 0.55})`; filter = `blur(${p * 16}px)`; opacity = 1 - p * 0.6; }
    if (tin === 'spin') { tr = `scale(${1 + p * 1.8}) rotate(${p * 70}deg)`; filter = `blur(${p * 20}px)`; }
    if (tin === 'fade') opacity = 1 - p;
    if (tin === 'iris') clip = `circle(${(1 - p) * 125}% at 50% 46%)`;
    if (tin === 'push') tr = `translateY(${p * 100}%)`;
    if (tin === 'glitch') { tr = `translateX(${Math.sin(f * 9) * 40 * p}px) skewX(${Math.sin(f * 5) * 14 * p}deg)`; filter = `hue-rotate(${p * 90}deg) saturate(${1 + p * 3})`; }
    if (tin === 'dip') opacity = 1 - p;
  }
  const m = T_LEN[tout];
  const ov = T_OVERLAP[tout];
  // uscita: solo per le transizioni senza sovrapposizione (le altre le fa la scena che entra sopra)
  if (m && !ov && f >= dur - m) {
    const p = Easing.in(Easing.cubic)((f - (dur - m)) / m); // 0 → 1
    if (tout === 'whipL') { tr = `translateX(${-p * 100}%)`; filter = `blur(${p * 34}px)`; }
    if (tout === 'whipR') { tr = `translateX(${p * 100}%)`; filter = `blur(${p * 34}px)`; }
    if (tout === 'whipU') { tr = `translateY(${-p * 100}%)`; filter = `blur(${p * 34}px)`; }
    if (tout === 'whipD') { tr = `translateY(${p * 100}%)`; filter = `blur(${p * 34}px)`; }
    if (tout === 'zoom') { tr = `scale(${1 + p * 2.2})`; filter = `blur(${p * 22}px)`; }
    if (tout === 'zoomOut') { tr = `scale(${1 + p * 0.5})`; filter = `blur(${p * 16}px)`; }
    if (tout === 'spin') { tr = `scale(${1 + p * 1.6}) rotate(${-p * 70}deg)`; filter = `blur(${p * 20}px)`; }
    if (tout === 'glitch') { tr = `translateX(${Math.sin(f * 9) * 40 * p}px) skewX(${Math.sin(f * 5) * 14 * p}deg)`; filter = `hue-rotate(${-p * 90}deg) saturate(${1 + p * 3})`; }
    if (tout === 'dip') opacity = 1 - p;
  }
  if (tout === 'push' && f >= dur - T_LEN.push) {
    const p = Easing.out(Easing.cubic)((f - (dur - T_LEN.push)) / T_LEN.push);
    tr = `translateY(${-p * 100}%)`;
  }
  return (
    <AbsoluteFill style={{transform: tr || undefined, filter: filter || undefined, opacity, clipPath: clip, background: '#000', overflow: 'hidden'}}>
      {children}
      {tin === 'flash' ? <Flash at={0} len={9} /> : null}
    </AbsoluteFill>
  );
};
