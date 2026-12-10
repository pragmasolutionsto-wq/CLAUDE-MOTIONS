import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import T from './timeline.json';
import {BIANCO, DISPLAY, MONO, NERO, ORO, ORO_ACCESO, ORO_CHIARO, eBack, eI3, eO3, eO5, extrude, lerp, prog, rnd} from '../a1/lib';

// Stile "virale" AutoMotiva: gancio a tempo, tagli con colpo di zoom, parole enormi oro/bianco,
// numeri che sbattono a schermo, tag a parallelogramma. Tutto in oro e nero.
const FPS = T.fps;
const fr = (s: number) => Math.round(s * FPS);
type Any = Record<string, any>;
const OUT = '0 5px 0 #000, 5px 0 0 #000, -5px 0 0 #000, 0 -5px 0 #000, 4px 4px 0 #000, -4px 4px 0 #000, 4px -4px 0 #000, -4px -4px 0 #000, 0 10px 26px rgba(0,0,0,.75)';

const useLT = () => {
  const f = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  return {lt: f / FPS, d: durationInFrames / FPS};
};

const Clip: React.FC<{src: string; from: number; rate?: number; z0: number; z1: number; o?: string; children?: React.ReactNode}> = ({src, from, rate = 1, z0, z1, o = '50% 50%', children}) => {
  const {lt, d} = useLT();
  return (
    <AbsoluteFill style={{transform: `scale(${lerp(z0, z1, lt / d)})`, transformOrigin: o}}>
      <OffthreadVideo src={staticFile(`n7/${src}.mp4`)} startFrom={fr(from)} playbackRate={rate} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      {children}
    </AbsoluteFill>
  );
};

// foto 4:3 a tutta altezza con carrellata orizzontale (x0→x1 = punto della foto al centro dello schermo)
const Photo: React.FC<{src: string; x0: number; x1: number; z0: number; z1: number}> = ({src, x0, x1, z0, z1}) => {
  const {lt, d} = useLT();
  const p = lt / d;
  const z = lerp(z0, z1, p);
  const w = 2560 * z, h = 1920 * z;
  const x = 540 - lerp(x0, x1, p) * w;
  return (
    <AbsoluteFill style={{background: NERO, overflow: 'hidden'}}>
      <Img src={staticFile(`n7/${src}.jpg`)} style={{position: 'absolute', width: w, height: h, left: Math.min(0, Math.max(1080 - w, x)), top: (1920 - h) / 2, maxWidth: 'none'}} />
    </AbsoluteFill>
  );
};

// foto intera (tutta l'auto) come scheda 3D che galleggia sopra la stessa foto sfocata
const Card: React.FC<{b: Any}> = ({b}) => {
  const {lt, d} = useLT();
  const p = lt / d;
  const ry = lerp(b.ry0 ?? -14, b.ry1 ?? 10, p), rx = lerp(5, -3, p);
  const sweep = lerp(-40, 140, eO3(prog(lt, 0.15, 0.95)));
  return (
    <AbsoluteFill style={{background: NERO, overflow: 'hidden'}}>
      <Img src={staticFile(`n7/${b.src}.jpg`)} style={{position: 'absolute', width: 2560, height: 1920, left: 540 - (b.bx ?? 0.5) * 2560 - p * 60, top: 0, maxWidth: 'none', filter: 'blur(26px) brightness(.42) saturate(1.2)', transform: 'scale(1.12)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: b.y ?? 500, height: 1600, perspective: 1400}}>
        <div style={{position: 'absolute', left: 30, top: 0, width: 1020, height: 765, transform: `rotateY(${ry}deg) rotateX(${rx}deg) scale(${lerp(1.0, 1.07, p)})`, border: `6px solid ${ORO}`, boxShadow: '0 50px 90px rgba(0,0,0,.75), 18px 18px 0 rgba(0,0,0,.5)', overflow: 'hidden'}}>
          <Img src={staticFile(`n7/${b.src}.jpg`)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${lerp(1.08, 1.0, p)})`}} />
          <div style={{position: 'absolute', top: -40, bottom: -40, left: `${sweep}%`, width: 130, background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,.38), rgba(255,255,255,0))', transform: 'skewX(-18deg)'}} />
        </div>
        <div style={{position: 'absolute', left: 30, top: 790, width: 1020, height: 765, transform: `rotateY(${ry}deg) rotateX(${-rx}deg) scale(${lerp(1.0, 1.07, p)})`, overflow: 'hidden', opacity: 0.38, WebkitMaskImage: 'linear-gradient(180deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 55%)', maskImage: 'linear-gradient(180deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 55%)', filter: 'blur(5px)'}}>
          <Img src={staticFile(`n7/${b.src}.jpg`)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scaleY(-1) scale(${lerp(1.08, 1.0, p)})`}} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

// tre fasce orizzontali che entrano a tempo da lati alterni, ognuna con la sua etichetta
const Strips: React.FC<{b: Any}> = ({b}) => {
  const {lt, d} = useLT();
  return (
    <AbsoluteFill style={{background: NERO, overflow: 'hidden'}}>
      {(b.items as Any[]).map((it, i) => {
        const p = eO5(prog(lt, it.at, it.at + 0.26));
        const pl = eBack(prog(lt, it.at + 0.12, it.at + 0.36), 1.7);
        const z = lerp(1.04, 1.14, lt / d);
        return (
          <div key={i} style={{position: 'absolute', left: 0, top: i * 640, width: 1080, height: 640, overflow: 'hidden', opacity: lt >= it.at ? 1 : 0, transform: `translateX(${(1 - p) * (i % 2 ? 1080 : -1080)}px)`, borderTop: i ? `6px solid ${ORO}` : 'none', filter: p < 0.97 ? `blur(${(1 - p) * 18}px)` : 'none'}}>
            <Img src={staticFile(`n7/${it.src}.jpg`)} style={{position: 'absolute', width: 1080, height: 810, left: 0, top: -85 + (it.dy ?? 0), maxWidth: 'none', transform: `scale(${z})`}} />
            <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 220, background: 'linear-gradient(180deg, rgba(0,0,0,0), rgba(0,0,0,.7))'}} />
            <div style={{position: 'absolute', left: i % 2 ? undefined : 40, right: i % 2 ? 40 : undefined, bottom: 44, opacity: pl > 0 ? 1 : 0, transform: `translateX(${(1 - Math.min(pl, 1.05)) * (i % 2 ? 500 : -500)}px) skewX(-12deg)`, background: i % 2 ? NERO : ORO, border: `4px solid ${ORO}`, padding: '8px 30px 10px 26px', boxShadow: '10px 10px 0 rgba(0,0,0,.55)'}}>
              <div style={{transform: 'skewX(12deg)', fontFamily: DISPLAY, fontStretch: '110%', fontWeight: 900, fontSize: it.label.length > 16 ? 50 : 62, color: i % 2 ? ORO_CHIARO : NERO, whiteSpace: 'nowrap'}}>{it.label}</div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// foto verticale 9:16 a tutto schermo con spinta lenta
const Tall: React.FC<{b: Any}> = ({b}) => {
  const {lt, d} = useLT();
  const p = lt / d;
  return (
    <AbsoluteFill style={{background: NERO, overflow: 'hidden'}}>
      <Img src={staticFile(`n7/${b.src}.jpg`)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${lerp(b.z0, b.z1, p)})`, transformOrigin: `50% ${lerp(b.y0, b.y1, p) * 100}%`}} />
    </AbsoluteFill>
  );
};
const Shot: React.FC<{b: Any}> = ({b}) => (b.kind === 'tall' ? <Tall b={b} /> : b.kind === 'card' ? <Card b={b} /> : b.kind === 'strips' ? <Strips b={b} /> : b.kind === 'p' ? <Photo src={b.src} x0={b.x0} x1={b.x1} z0={b.z0} z1={b.z1} /> : <Clip src={b.src} from={b.frm} rate={b.rate} z0={b.z0 ?? 1.0} z1={b.z1 ?? 1.07} o={b.o} />);

// entrata dell'inserto: frustata orizzontale, colpo di zoom o scorrimento verticale
const In: React.FC<{tr: string; children: React.ReactNode}> = ({tr, children}) => {
  const {lt} = useLT();
  const p = eO5(prog(lt, 0, tr === 'zoom' ? 0.24 : 0.2));
  let transform = 'none', blur = 0, flash = 0;
  if (tr === 'whip' || tr === 'whipL') {
    transform = `translateX(${(1 - p) * (tr === 'whip' ? 1080 : -1080)}px) skewX(${(1 - p) * (tr === 'whip' ? -8 : 8)}deg)`;
    blur = (1 - p) * 34;
  } else if (tr === 'zoom') {
    transform = `scale(${lerp(1.5, 1, p)}) rotate(${(1 - p) * 3}deg)`;
    blur = (1 - p) * 22;
    flash = 1 - prog(lt, 0, 0.1);
  } else if (tr === 'slide') {
    transform = `translateY(${(1 - p) * 1920}px)`;
    blur = (1 - p) * 26;
  }
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <AbsoluteFill style={{transform, filter: blur > 0.3 ? `blur(${blur}px)` : 'none'}}>{children}</AbsoluteFill>
      {flash > 0 ? <AbsoluteFill style={{background: '#FFF6DE', opacity: flash * 0.5}} /> : null}
    </AbsoluteFill>
  );
};

// ---------- gancio: tre inquadrature a tempo, frase su due righe ----------
const HookShot: React.FC<{h: Any; i: number}> = ({h, i}) => {
  const {lt, d} = useLT();
  const punch = 1 - eO5(prog(lt, 0, 0.28));
  const a = eBack(prog(lt, 0.02, 0.26), 2.2), b = eBack(prog(lt, 0.14, 0.4), 2.2);
  const out = i === 2 ? eI3(prog(lt, d - 0.14, d)) : 0;
  const line = (txt: string, p: number, gold: boolean, size: number) => (
    <div style={{fontFamily: DISPLAY, fontStretch: '118%', fontWeight: 900, fontSize: size, lineHeight: 0.98, letterSpacing: -2, color: gold ? ORO_ACCESO : BIANCO, textShadow: OUT, opacity: p > 0 ? 1 : 0, transform: `translateY(${(1 - Math.min(1, p)) * 70}px) scale(${lerp(1.5, 1, p)})`, whiteSpace: 'nowrap'}}>{txt}</div>
  );
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: NERO}}>
      <AbsoluteFill style={{transform: `scale(${1.04 + punch * 0.22})`, filter: `brightness(.78) contrast(1.12)${punch > 0.05 ? ` blur(${punch * 10}px)` : ''}`}}>
        <Shot b={h} />
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,.25) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,.55) 100%)'}} />
      <AbsoluteFill style={{background: '#FFF6DE', opacity: (1 - prog(lt, 0, 0.09)) * 0.6}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 760, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, transform: `rotate(-3deg) skewX(-6deg) scale(${1 - out * 0.2})`, opacity: 1 - out}}>
        {line(h.text[0], a, false, 128)}
        {line(h.text[1], b, true, h.text[1].length > 10 ? 124 : h.text[1].length > 7 ? 134 : 170)}
      </div>
    </AbsoluteFill>
  );
};

// ---------- sottotitoli: 1-3 parole enormi, la parola detta diventa oro e cresce ----------
const Subs: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const k = (T.subs as Any[]).findIndex((x) => t >= x.t && t < x.e);
  if (k < 0 || t >= T.total) return null;
  const c = (T.subs as Any[])[k];
  const active = c.words.reduce((q: number, w: Any, i: number) => (t >= w.t - 0.03 ? i : q), 0);
  const pin = eBack(prog(t, c.t - 0.03, c.t + 0.15), 2.6);
  const len = c.words.reduce((n: number, w: Any) => n + w.w.length + 1, 0);
  const size = len > 17 ? 78 : len > 14 ? 86 : len > 11 ? 96 : 112;
  return (
    <div style={{position: 'absolute', left: 40, right: 40, top: c.top ?? 1215, height: c.top ? 120 : 250, display: 'flex', flexWrap: 'wrap', alignContent: 'center', justifyContent: 'center', fontFamily: DISPLAY, fontStretch: '108%', fontWeight: 900, fontSize: size, lineHeight: 1.06, letterSpacing: -1, textTransform: 'uppercase', transform: `rotate(${k % 2 ? 1.6 : -1.6}deg) skewX(-5deg) scale(${lerp(0.72, 1, pin)})`}}>
      {c.words.map((w: Any, i: number) => {
        const hot = i === active;
        const p = eBack(prog(t, w.t - 0.03, w.t + 0.13), 2.8);
        const seen = t >= w.t - 0.03;
        return (
          <span key={i} style={{display: 'inline-block', whiteSpace: 'nowrap', margin: '0 24px', color: hot ? ORO_ACCESO : seen ? BIANCO : 'rgba(246,244,238,.55)', textShadow: OUT, transform: `scale(${hot ? lerp(1.0, 1.12, p) : 1}) translateY(${hot ? -4 : 0}px)`}}>
            {w.w}
          </span>
        );
      })}
    </div>
  );
};

// ---------- numero che sbatte a schermo, con contatore ----------
const fmt = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const Num: React.FC<{f: Any}> = ({f}) => {
  const {lt, d} = useLT();
  const p = eO5(prog(lt, 0, 0.22));
  const out = eI3(prog(lt, d - 0.16, d));
  const n = lerp(f.frm, f.n, eO3(prog(lt, 0.02, f.big ? 0.75 : 0.42)));
  const size = f.big ? (fmt(f.n).length > 5 ? 205 : 250) : 330;
  const echo = (o: number, dy: number) => (
    <div style={{position: 'absolute', left: 0, top: dy, color: 'transparent', WebkitTextStroke: `3px rgba(215,182,72,${o})`}}>{fmt(n)}</div>
  );
  return (
    <div style={{position: 'absolute', left: 56, right: 40, top: 250, opacity: (p > 0 ? 1 : 0) * (1 - out), transform: `rotate(-4deg) skewX(-6deg) scale(${lerp(2.4, 1, p) * (1 - out * 0.15)})`, transformOrigin: '30% 50%', filter: p < 0.95 ? `blur(${(1 - p) * 16}px)` : 'none'}}>
      <div style={{display: 'inline-block', background: ORO, color: NERO, fontFamily: MONO, fontWeight: 600, fontSize: 30, letterSpacing: 5, padding: '6px 16px 6px 18px'}}>{f.label}</div>
      <div style={{position: 'relative', display: 'flex', alignItems: 'flex-end', gap: 18, marginTop: 4, fontFamily: DISPLAY, fontStretch: f.big ? '100%' : '112%', fontWeight: 900, fontSize: size, lineHeight: 0.92, letterSpacing: -6}}>
        <div style={{position: 'relative'}}>
          {echo(0.5, 16)}
          {echo(0.22, 32)}
          <div style={{position: 'relative', color: ORO_ACCESO, textShadow: extrude(14), transform: `perspective(800px) rotateY(${Math.sin(lt * 3.2) * 16}deg) rotateX(${8 - p * 8}deg)`}}>{fmt(n)}</div>
        </div>
        <div style={{fontSize: f.unit.length > 2 ? 92 : 130, letterSpacing: -1, color: BIANCO, textShadow: OUT, paddingBottom: f.unit.length > 2 ? 26 : 30}}>{f.unit}</div>
      </div>
    </div>
  );
};

const DateFx: React.FC<{f: Any}> = ({f}) => {
  const {lt, d} = useLT();
  const p = eO5(prog(lt, 0, 0.22)), p2 = eBack(prog(lt, 0.5, 0.74), 2.2);
  const out = eI3(prog(lt, d - 0.16, d));
  return (
    <div style={{position: 'absolute', left: 56, right: 40, top: 250, opacity: (p > 0 ? 1 : 0) * (1 - out), transform: `rotate(-4deg) skewX(-6deg) scale(${lerp(2.2, 1, p)})`, transformOrigin: '30% 50%', filter: p < 0.95 ? `blur(${(1 - p) * 16}px)` : 'none'}}>
      <div style={{display: 'inline-block', background: ORO, color: NERO, fontFamily: MONO, fontWeight: 600, fontSize: 30, letterSpacing: 5, padding: '6px 16px 6px 18px'}}>{f.label}</div>
      <div style={{display: 'flex', alignItems: 'baseline', gap: 14, marginTop: 4, fontFamily: DISPLAY, fontStretch: '108%', fontWeight: 900, fontSize: 250, lineHeight: 0.95, letterSpacing: -6}}>
        <span style={{color: BIANCO, textShadow: OUT}}>{f.a}</span>
        <span style={{color: ORO, textShadow: OUT, fontSize: 200}}>/</span>
        <span style={{color: ORO_ACCESO, textShadow: OUT, display: 'inline-block', opacity: p2 > 0 ? 1 : 0, transform: `scale(${lerp(1.5, 1, p2)})`, transformOrigin: '0 80%'}}>{f.b}</span>
      </div>
    </div>
  );
};

// ---------- tag a parallelogramma (oro pieno / nero bordato), con eventuale titolo sopra ----------
const Tag: React.FC<{txt: string; at: number; i: number; check?: boolean; size?: number}> = ({txt, at, i, check, size = 56}) => {
  const {lt, d} = useLT();
  const p = eBack(prog(lt, at, at + 0.24), 1.7);
  const out = eI3(prog(lt, d - 0.16 + i * 0.02, d));
  const gold = i % 2 === 0;
  return (
    <div style={{alignSelf: 'flex-start', opacity: lt >= at ? 1 - out : 0, transform: `translateX(${(1 - Math.min(p, 1.06)) * -700 - out * 300}px) skewX(-12deg)`, background: gold ? ORO : NERO, border: `4px solid ${ORO}`, padding: '8px 30px 10px 26px', boxShadow: '10px 10px 0 rgba(0,0,0,.55)'}}>
      <div style={{transform: 'skewX(12deg)', display: 'flex', alignItems: 'center', gap: 16, fontFamily: DISPLAY, fontStretch: '110%', fontWeight: 900, fontSize: size, letterSpacing: 0.5, color: gold ? NERO : ORO_CHIARO, whiteSpace: 'nowrap'}}>
        {check ? (
          <svg width={size * 0.8} height={size * 0.8} viewBox="0 0 24 24">
            <path d="M3 13 L9.5 19.5 L21 5" fill="none" stroke={gold ? NERO : ORO_ACCESO} strokeWidth={4.4} strokeLinecap="square" strokeDasharray={30} strokeDashoffset={30 * (1 - prog(lt, at + 0.1, at + 0.3))} />
          </svg>
        ) : null}
        {txt}
      </div>
    </div>
  );
};

const Head: React.FC<{a: string; b?: string; label?: string}> = ({a, b, label}) => {
  const {lt, d} = useLT();
  const p = eO5(prog(lt, 0, 0.24)), p2 = eO5(prog(lt, 0.12, 0.36));
  const out = eI3(prog(lt, d - 0.18, d));
  return (
    <div style={{opacity: 1 - out, marginBottom: 8}}>
      {label ? <div style={{display: 'inline-block', background: ORO, color: NERO, fontFamily: MONO, fontWeight: 600, fontSize: 30, letterSpacing: 5, padding: '6px 16px 6px 18px', opacity: p}}>{label}</div> : null}
      {a ? <div style={{fontFamily: DISPLAY, fontStretch: '120%', fontWeight: 900, fontSize: a.length > 9 ? 112 : 150, lineHeight: 0.95, letterSpacing: -3, color: BIANCO, textShadow: OUT, opacity: p > 0 ? 1 : 0, transform: `perspective(900px) translateX(${(1 - p) * -500}px) rotateY(${(1 - p) * 70 + Math.sin(lt * 2.6) * 7}deg)`, transformOrigin: '0 50%', whiteSpace: 'nowrap'}}>{a}</div> : null}
      {b ? <div style={{fontFamily: DISPLAY, fontStretch: '120%', fontWeight: 900, fontSize: (b || '').length > 14 ? 60 : (b || '').length > 10 ? 82 : 104, lineHeight: 1, letterSpacing: -2, color: ORO_ACCESO, textShadow: OUT, opacity: p2 > 0 ? 1 : 0, transform: `translateX(${(1 - p2) * 500}px)`, whiteSpace: 'nowrap'}}>{b}</div> : null}
    </div>
  );
};

const Block: React.FC<{children: React.ReactNode}> = ({children}) => (
  <div style={{position: 'absolute', left: 56, top: 250, display: 'flex', flexDirection: 'column', gap: 18, transform: 'rotate(-3deg)', transformOrigin: '0 0'}}>{children}</div>
);

// archi "sonar" dei sensori di parcheggio
const Sonar: React.FC = () => {
  const {lt, d} = useLT();
  const out = eI3(prog(lt, d - 0.18, d));
  return (
    <svg width={520} height={190} viewBox="0 0 520 190" style={{opacity: (1 - out) * prog(lt, 0, 0.15), marginBottom: -6, filter: 'drop-shadow(0 4px 10px rgba(0,0,0,.8))'}}>
      {[0, 1, 2, 3].map((i) => {
        const ph = (lt * 1.6 + i * 0.25) % 1;
        const r = 40 + ph * 210;
        return <path key={i} d={`M ${40} ${180 - r * 0.0} m 0 0 M ${30 + r * 0.5} ${185 - r * 0.86} A ${r} ${r} 0 0 1 ${30 + r} 185`} fill="none" stroke={ORO_ACCESO} strokeWidth={lerp(12, 4, ph)} strokeLinecap="round" opacity={(1 - ph) * 0.95} />;
      })}
      <circle cx={30} cy={185} r={12} fill={ORO_ACCESO} />
    </svg>
  );
};

// marchio scontornato su un gettone che entra girando in 3D, con nome e allestimento del modello
const DARK: Record<string, boolean> = {mercedes: true, peugeot: true};
const Logo: React.FC<{f: Any}> = ({f}) => {
  const {lt, d} = useLT();
  const p = eO5(prog(lt, 0, 0.55)), pn = eO5(prog(lt, 0.12, 0.4)), ps = eBack(prog(lt, 0.26, 0.52), 1.7);
  const out = eI3(prog(lt, d - 0.16, d));
  const spin = (1 - p) * -540 + Math.sin(lt * 2.4) * 10 * p;
  const dark = f.brand ? DARK[f.brand] : false;
  const sheen = ((lt * 0.55) % 1) * 160 - 30;
  return (
    <div style={{position: 'absolute', left: 50, top: 250, display: 'flex', alignItems: 'center', gap: 26, opacity: 1 - out, transform: `rotate(-3deg) translateX(${out * -200}px)`, transformOrigin: '0 0'}}>
      {f.brand ? (
        <div style={{perspective: 900, flex: 'none'}}>
          <div style={{width: 216, height: 216, borderRadius: '50%', position: 'relative', overflow: 'hidden', transform: `rotateY(${spin}deg) scale(${lerp(0.2, 1, p)})`, background: dark ? `radial-gradient(circle at 35% 30%, #2a2927, ${NERO} 70%)` : 'radial-gradient(circle at 35% 30%, #ffffff, #e9e5da 75%)', border: `9px solid ${ORO}`, boxShadow: `0 0 0 3px #6E5512, 12px 14px 0 rgba(0,0,0,.55), inset 0 -10px 22px rgba(0,0,0,${dark ? 0.5 : 0.12})`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <Img src={staticFile(`s1/logo/${f.brand}.png`)} style={{maxWidth: f.brand === 'audi' ? 164 : 146, maxHeight: 146}} />
            <div style={{position: 'absolute', top: -20, bottom: -20, left: `${sheen}%`, width: 46, background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,.55), rgba(255,255,255,0))', transform: 'skewX(-18deg)'}} />
          </div>
        </div>
      ) : (
        <div style={{width: 14, height: 150, background: ORO_ACCESO, transform: `skewX(-12deg) scaleY(${p})`, flex: 'none', boxShadow: '8px 8px 0 rgba(0,0,0,.5)'}} />
      )}
      <div style={{display: 'flex', flexDirection: 'column', gap: 10}}>
        <div style={{fontFamily: DISPLAY, fontStretch: '114%', fontWeight: 900, fontSize: f.name.length > 12 ? 62 : 76, lineHeight: 1, letterSpacing: -1.5, color: BIANCO, textShadow: OUT, whiteSpace: 'nowrap', opacity: pn > 0 ? 1 : 0, transform: `translateX(${(1 - pn) * -260}px) skewX(-6deg)`}}>{f.name}</div>
        {f.sub ? (
          <div style={{alignSelf: 'flex-start', background: ORO, padding: '6px 20px 8px 18px', boxShadow: '8px 8px 0 rgba(0,0,0,.55)', opacity: ps > 0 ? 1 : 0, transform: `translateX(${(1 - Math.min(ps, 1.05)) * -300}px) skewX(-12deg)`}}>
            <div style={{transform: 'skewX(12deg)', fontFamily: DISPLAY, fontStretch: '110%', fontWeight: 900, fontSize: 44, color: NERO, whiteSpace: 'nowrap'}}>{f.sub}</div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

const Punch: React.FC<{f: Any}> = ({f}) => {
  const {lt, d} = useLT();
  const out = eI3(prog(lt, d - 0.14, d));
  const L = (txt: string, at: number, gold: boolean, size: number) => {
    const p = eBack(prog(lt, at, at + 0.22), 1.8);
    return (
      <div style={{opacity: lt >= at ? 1 : 0, transform: `scale(${lerp(2.2, 1, p)})`, fontFamily: DISPLAY, fontStretch: '112%', fontWeight: 900, fontSize: size, lineHeight: 0.98, letterSpacing: -3, whiteSpace: 'nowrap', color: gold ? ORO_ACCESO : BIANCO, textShadow: gold ? extrude(12) : OUT}}>{txt}</div>
    );
  };
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: f.top ?? 720, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, opacity: 1 - out, transform: `rotate(-4deg) skewX(-5deg)`}}>
      {L(f.a, f.at ? f.at[0] : 0, false, 150)}
      {L(f.b, f.at ? f.at[1] : 0.22, false, 104)}
      {L(f.c, f.at ? f.at[2] : 0.44, true, 150)}
    </div>
  );
};

const Fx: React.FC<{f: Any}> = ({f}) => {
  const rel = (it: Any[]) => it[1] - f.s;
  if (f.k === 'logo') return <Logo f={f} />;
  if (f.k === 'num') return <Num f={f} />;
  if (f.k === 'punch') return <Punch f={f} />;
  if (f.k === 'date') return <DateFx f={f} />;
  if (f.k === 'title')
    return (
      <Block>
        <Head a={f.a} b={f.b} />
        {f.tags.map((it: Any[], i: number) => <Tag key={i} txt={it[0]} at={rel(it)} i={i} />)}
      </Block>
    );
  if (f.k === 'sline')
    return (
      <Block>
        <Head a="S LINE" />
        {f.items.map((it: Any[], i: number) => <Tag key={i} txt={it[0]} at={rel(it)} i={i} check />)}
      </Block>
    );
  if (f.k === 'sonar')
    return (
      <Block>
        <Sonar />
        <Head a="" label="SENSORI DI PARCHEGGIO" />
        {f.items.map((it: Any[], i: number) => <Tag key={i} txt={it[0]} at={rel(it)} i={i} check />)}
      </Block>
    );
  return (
    <Block>
      {f.items.map((it: Any[], i: number) => <Tag key={i} txt={it[0]} at={rel(it)} i={i} check={f.k === 'stack'} size={it[0].length > 16 ? 46 : 56} />)}
    </Block>
  );
};

const End: React.FC = () => {
  const {lt} = useLT();
  const a = eO3(prog(lt, 0.05, 0.5)), b = eBack(prog(lt, 0.3, 0.62), 1.8), c = eO3(prog(lt, 0.75, 1.2));
  return (
    <AbsoluteFill style={{background: NERO}}>
      <AbsoluteFill style={{opacity: 0.55}}>
        <Shot b={T.end as Any} />
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 42%, rgba(10,10,10,.35) 0%, rgba(10,10,10,.93) 72%)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 560, display: 'flex', justifyContent: 'center', opacity: a, transform: `translateY(${(1 - a) * 30}px)`}}>
        <Img src={staticFile('logo_neg_4x.png')} style={{width: 740}} />
      </div>
      <div style={{position: 'absolute', left: 30, right: 30, top: 850, textAlign: 'center', opacity: b > 0 ? 1 : 0, transform: `rotate(-2deg) skewX(-5deg) scale(${lerp(1.5, 1, b)})`, fontFamily: DISPLAY, fontStretch: '112%', fontWeight: 900, fontSize: 66, color: BIANCO, lineHeight: 1.08, letterSpacing: -1, textTransform: 'uppercase', textShadow: OUT, whiteSpace: 'nowrap'}}>
        Questa non la trovi
        <br />
        <span style={{color: ORO_ACCESO, fontSize: 124}}>due volte.</span>
      </div>
      <div style={{position: 'absolute', left: 60, right: 60, top: 1130, textAlign: 'center', opacity: c, display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center'}}>
        <div style={{transform: 'skewX(-12deg)', background: ORO, padding: '10px 30px 12px'}}>
          <div style={{transform: 'skewX(12deg)', fontFamily: DISPLAY, fontStretch: '110%', fontWeight: 900, fontSize: 52, color: NERO}}>WhatsApp 388 355 7181</div>
        </div>
        <div style={{fontFamily: MONO, fontWeight: 600, fontSize: 26, letterSpacing: 3, color: '#cfc9bd'}}>STRADA TORINO 100 · CASELLE TORINESE</div>
      </div>
    </AbsoluteFill>
  );
};

// colpo di zoom a ogni taglio del parlato e al rientro dagli inserti; scossa quando sbatte un numero
const CUTS: number[] = [...(T.segs as Any[]).map((s) => s.at), ...(T.rets as number[])];
const SLAMS: number[] = (T.fx as Any[]).filter((f) => f.k === 'num' || f.k === 'date').map((f) => f.s);
const punchAt = (t: number) => {
  let k = 0;
  for (const c of CUTS) {
    const q = prog(t, c, c + 0.22);
    if (q > 0 && q < 1) k = Math.max(k, 1 - eO5(q));
  }
  return k;
};
const shakeAt = (t: number) => {
  for (const s of SLAMS) {
    const q = prog(t, s + 0.12, s + 0.42);
    if (q > 0 && q < 1) {
      const r = rnd(Math.round(t * FPS) * 7919);
      return {x: (r() - 0.5) * 34 * (1 - q), y: (r() - 0.5) * 34 * (1 - q)};
    }
  }
  return {x: 0, y: 0};
};

export const Movie: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const k = punchAt(t);
  const sh = shakeAt(t);
  // tuffo nel finestrino: la camera si lancia verso l'auto insieme a lui, entra nel buio dell'abitacolo
  // e dal buio si apre l'interno mentre lui atterra sul sedile (un solo gesto, senza effetti grafici)
  const J = T.jump as Any;
  let jx = 0, jy = 0, js = 0, jb = 0, jdark = 0;
  if (t >= J.t - J.pre && t < J.t) {
    const p = eI3(prog(t, J.t - J.pre, J.t));
    js = p * 9;                                     // zoom fin dentro la portiera (punto: lui + vano porta)
    jx = (540 - 713) * js; jy = (960 - 1094) * js;
    jb = p * 12;
    jdark = prog(t, J.t - 0.13, J.t);
  } else if (t >= J.t && t < J.t + J.post) {
    const u = t - J.t;
    const q = eO5(prog(u, 0, 0.32));
    js = (1 - q) * 2.4;                             // dal buio si allarga l'interno, centrato su di lui
    jx = (540 - 594) * js; jy = (960 - 883) * js + (u > 0.24 ? Math.sin((u - 0.24) * 24) * Math.exp(-(u - 0.24) * 10) * 26 : 0);
    jb = (1 - q) * 8;
    jdark = 1 - prog(u, 0, 0.12);
  }
  const bwr = (T.bw as number[][]).find((r) => t >= r[0] && t < r[1]);
  const bwIn = bwr ? eO5(prog(t, bwr[0], bwr[0] + 0.18)) * (1 - eI3(prog(t, bwr[1] - 0.12, bwr[1]))) : 0;
  return (
    <AbsoluteFill style={{background: NERO}}>
      <AbsoluteFill style={{filter: `${bwr ? 'grayscale(1) contrast(1.22) brightness(0.96)' : 'contrast(1.08) saturate(1.04) brightness(1.02)'}${k > 0.04 || jb > 0.5 ? ` blur(${k * 9 + jb}px)` : ''}`, transform: `translate(${sh.x + jx}px, ${sh.y + jy}px) scale(${1.02 + k * 0.12 + bwIn * 0.06 + js})`}}>
        {(T.segs as Any[]).map((s, i) => (
          <Sequence key={`s${i}`} from={fr(s.at)} durationInFrames={fr(s.at + s.d) - fr(s.at)}>
            <Clip src={s.clip} from={s.i} rate={s.rate} z0={s.z} z1={s.z + (s.mute ? 0.1 : 0.04)} />
          </Sequence>
        ))}
        {(T.broll as Any[]).map((b, i) => (
          <Sequence key={`b${i}`} from={fr(b.s)} durationInFrames={Math.max(1, fr(b.e) - fr(b.s))}>
            <In tr={b.tr}>
              <Shot b={b} />
            </In>
          </Sequence>
        ))}
      </AbsoluteFill>
      {jdark > 0 ? <AbsoluteFill style={{background: '#000', opacity: jdark}} /> : null}
      {/* bande cinema nei momenti comici */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 170 * bwIn, background: '#000'}} />
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 170 * bwIn, background: '#000'}} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,.34) 0%, rgba(0,0,0,0) 26%, rgba(0,0,0,0) 52%, rgba(0,0,0,.42) 100%)'}} />
      {(T.hook as Any[]).map((h, i) => (
        <Sequence key={`h${i}`} from={fr(h.s)} durationInFrames={fr(h.e) - fr(h.s)}>
          <HookShot h={h} i={i} />
        </Sequence>
      ))}
      {(T.fx as Any[]).map((f, i) => (
        <Sequence key={`f${i}`} from={fr(f.s)} durationInFrames={Math.max(1, fr(f.e) - fr(f.s))}>
          <Fx f={f} />
        </Sequence>
      ))}
      <Subs />
      <Sequence from={fr(T.total)} durationInFrames={fr(T.dur) - fr(T.total)}>
        <In tr="zoom">
          <End />
        </In>
      </Sequence>
      {/* barra di avanzamento oro */}
      <div style={{position: 'absolute', left: 0, top: 0, height: 8, width: `${(t / T.dur) * 100}%`, background: ORO_ACCESO}} />
    </AbsoluteFill>
  );
};
