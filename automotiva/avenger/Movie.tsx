import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from 'remotion';
import T from './timeline.json';
import {BIANCO, DISPLAY, MONO, NERO, ORO, ORO_ACCESO, eBack, eI3, eO3, eO5, lerp, prog} from '../a1/lib';

// Reel dal girato reale: video a tutto schermo, punch-in sui jump cut, parole chiave giganti in alto a tempo con la voce,
// sottotitoli parola per parola in basso, chiusura col logo.
const FPS = T.fps;
const fr = (s: number) => Math.round(s * FPS);
type Any = Record<string, any>;
const STROKE = '0 5px 0 #000, 4px 0 0 #000, -4px 0 0 #000, 0 -4px 0 #000, 3px 3px 0 #000, -3px 3px 0 #000, 0 10px 30px rgba(0,0,0,.55)';

const Base: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const p = (T.pieces as Any[]).find((x) => t >= x.t && t < x.t + x.d) ?? T.pieces[T.pieces.length - 1];
  const lt = t - p.t;
  // ogni cambio inquadratura entra con una spinta di zoom; sui jump cut alterna 1.0 / 1.14
  const punch = lerp(p.k === 'b' ? 1.12 : 1.05, 1, eO5(prog(lt, 0, 0.22)));
  const drift = p.k === 'b' ? lerp(1, 1.06, lt / p.d) : 1;
  const flash = (T.cuts as number[]).some((c) => t >= c && t < c + 2 / FPS && c > 0) && p.k === 'b' ? 0.35 : 0;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{transform: `scale(${p.z * punch * drift})`}}>
        <OffthreadVideo src={staticFile('avenger/cut.mp4')} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(10,10,10,.55) 0%, rgba(10,10,10,0) 32%, rgba(10,10,10,0) 62%, rgba(10,10,10,.6) 100%)'}} />
      {flash > 0 && <AbsoluteFill style={{background: BIANCO, opacity: flash}} />}
    </AbsoluteFill>
  );
};

const fit = (s: string, max: number) => Math.min(max, 940 / (s.length * 0.9));

// parola chiave: righe che sbattono dentro alternando i lati, con scia (scaleX) e inclinazione che si raddrizza
const Kw: React.FC<{k: Any}> = ({k}) => {
  const lt = useCurrentFrame() / FPS;
  const d = k.e - k.t;
  const out = eI3(prog(lt, d - 0.12, d));
  const lines: string[] = k.lines;
  const top = k.k === 'price' ? 210 : 230;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: 1 - out, transform: `translateY(${-out * 40}px)`}}>
      {lines.map((ln, i) => {
        const at = i * 0.12;
        const p = prog(lt, at, at + 0.2);
        const side = i % 2 === 0 ? -1 : 1;
        const gold = (k.gold ?? (k.k === 'price' ? [0] : [])).includes(i);
        let txt = ln;
        if (k.k === 'count' && i === 0) txt = Math.round(lerp(0, k.n, eO3(prog(lt, 0, Math.min(0.8, d - 0.2))))).toLocaleString('it-IT');
        const small = k.k === 'price' && i === 1;
        const size = small ? 74 : fit(ln, k.k === 'big' || k.k === 'price' || k.k === 'count' ? 210 : 165);
        const slam = k.k === 'big' || k.k === 'price' ? `scale(${lerp(1.7, 1, eBack(p, 2.2))}) rotate(${lerp(-6, -2, p)}deg)` : `translateX(${(1 - eO5(p)) * side * 700}px) skewX(${(1 - eO3(p)) * side * -18}deg) scaleX(${lerp(1.5, 1, eO3(p))})`;
        return (
          <div key={i} style={{fontFamily: DISPLAY, fontStretch: '125%', fontWeight: 900, fontSize: size, lineHeight: 0.92, letterSpacing: small ? 6 : -1, color: gold ? ORO_ACCESO : BIANCO, textShadow: STROKE, opacity: p > 0 ? 1 : 0, transform: slam, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', marginTop: small ? 14 : 0}}>
            {txt}
          </div>
        );
      })}
      {(k.k === 'price' || k.k === 'big') && <div style={{height: 10, marginTop: 14, width: lerp(0, 520, eO5(prog(lt, 0.1, 0.4))), background: ORO_ACCESO, transform: 'rotate(-2deg)', boxShadow: '0 4px 0 #000'}} />}
    </div>
  );
};

const Subs: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  if (t >= T.end) return null;
  const c = (T.subs as Any[]).find((x) => t >= x.t && t < x.e);
  if (!c) return null;
  const active = c.words.reduce((k: number, w: Any, i: number) => (t >= w.t - 0.02 ? i : k), -1);
  return (
    <div style={{position: 'absolute', left: 30, right: 30, top: 1360, textAlign: 'center', fontFamily: DISPLAY, fontStretch: '115%', fontWeight: 900, fontSize: 70, lineHeight: 1.12, textTransform: 'uppercase'}}>
      {c.words.map((w: Any, i: number) => {
        const p = prog(t, w.t - 0.03, w.t + 0.12);
        const hot = i === active;
        return (
          <span key={i} style={{display: 'inline-block', margin: '0 12px', color: hot || w.g ? ORO_ACCESO : BIANCO, opacity: p > 0 ? 1 : 0, transform: `translateY(${(1 - eO3(p)) * 30}px) scale(${hot ? lerp(1.25, 1.08, eO3(p)) : 1})`, textShadow: STROKE}}>
            {w.w}
          </span>
        );
      })}
    </div>
  );
};

const End: React.FC = () => {
  const lt = useCurrentFrame() / FPS;
  const a = eO3(prog(lt, 0, 0.45)), b = eO3(prog(lt, 0.35, 0.8)), c = eO3(prog(lt, 0.6, 1.05));
  return (
    <AbsoluteFill style={{background: `rgba(10,10,10,${0.82 * a})`}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: 620, display: 'flex', justifyContent: 'center', opacity: a, transform: `scale(${lerp(1.15, 1, a)})`}}>
        <Img src={staticFile('logo_neg_4x.png')} style={{width: 780}} />
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 880, display: 'flex', justifyContent: 'center'}}>
        <div style={{height: 6, width: lerp(0, 560, b), background: ORO}} />
      </div>
      <div style={{position: 'absolute', left: 40, right: 40, top: 930, textAlign: 'center', opacity: b, transform: `translateY(${(1 - b) * 30}px)`}}>
        <div style={{fontFamily: MONO, fontWeight: 600, fontSize: 30, letterSpacing: 6, color: ORO}}>SCRIVICI SU WHATSAPP</div>
        <div style={{fontFamily: DISPLAY, fontStretch: '120%', fontWeight: 900, fontSize: 104, color: BIANCO, lineHeight: 1.05, textShadow: '0 8px 30px rgba(0,0,0,.6)'}}>388 355 7181</div>
      </div>
      <div style={{position: 'absolute', left: 40, right: 40, top: 1120, textAlign: 'center', opacity: c, fontFamily: MONO, fontWeight: 500, fontSize: 30, letterSpacing: 3, color: '#cfc9bc'}}>
        STRADA TORINO 100 · CASELLE TORINESE
      </div>
    </AbsoluteFill>
  );
};

export const Movie: React.FC = () => (
  <AbsoluteFill style={{background: NERO}}>
    <Base />
    {(T.kw as Any[]).map((k, i) => (
      <Sequence key={i} from={fr(k.t)} durationInFrames={Math.max(1, fr(k.e) - fr(k.t))}>
        <Kw k={k} />
      </Sequence>
    ))}
    <Subs />
    <Sequence from={fr(T.end)} durationInFrames={fr(T.dur - T.end)}>
      <End />
    </Sequence>
  </AbsoluteFill>
);
