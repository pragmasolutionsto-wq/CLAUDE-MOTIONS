import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from 'remotion';
import S from './shots.json';
type Mode = 'green' | 'pink';
import {
  CREAM, CREAM_2, DURATION, FPS, GOLD, GRAD, GRAD_G, GREEN, GREEN_D, GREEN_DD, H, HOT, MAUVE, MINT, MONT, PINK, PINK_HI, ROSE, SAGE, SENTS, SERIF, W, WHITE, WS,
  clamp, eBack, eIO, eO3, eO5, lerp, prog, rnd, spring,
} from './util';

type Shot = {name: string; kind: string; a: number; b: number; tr: string};
const SHOTS = S.shots as Shot[];
const K = S.k as Record<string, number>;
const sh = (name: string) => SHOTS.find((x) => x.name === name)!;
const PAD = 0.5; // margine delle clip (prep_ai.py)
const TR: Record<string, number> = {cube: 0.6, whip: 0.36, none: 0};
const SUB_Y = 1540;

/* ------------------------------------------------------------------ sfondi */

// capelli che cadono lenti: curve morbide che scendono e ruotano
const Strands: React.FC<{t: number; n?: number; seed?: number; c?: string; o?: number; speed?: number}> = ({t, n = 14, seed = 3, c = '#8a5a3c', o = 0.5, speed = 1}) => {
  const r = rnd(seed);
  const it = Array.from({length: n}, () => ({x: r() * W, y: r() * H, v: (40 + r() * 70) * speed, rot: r() * 360, vr: (r() - 0.5) * 40, s: 0.6 + r() * 0.9, ph: r() * 6}));
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      {it.map((p, i) => {
        const y = ((p.y + t * p.v) % (H + 300)) - 150;
        return (
          <g key={i} transform={`translate(${p.x + Math.sin(t * 0.8 + p.ph) * 40} ${y}) rotate(${p.rot + t * p.vr}) scale(${p.s})`} opacity={o}>
            <path d="M0 -90 C 30 -50, -30 -10, 0 30 S 30 80, 8 110" fill="none" stroke={c} strokeWidth={3.2} strokeLinecap="round" />
          </g>
        );
      })}
    </svg>
  );
};

// crema caldo con bolle rosa e salvia che respirano
const Cream: React.FC<{t: number; strands?: number}> = ({t, strands = 10}) => (
  <AbsoluteFill style={{background: `linear-gradient(170deg, #FFF9F3 0%, ${CREAM} 45%, ${CREAM_2} 100%)`, overflow: 'hidden'}}>
    {[[PINK, -220, 140, 900], [MINT, 520, 820, 800], [PINK_HI, -120, 1300, 1000]].map(([c, x, y, s], i) => (
      <div key={i} style={{position: 'absolute', width: s as number, height: s as number, borderRadius: 999, left: (x as number) + Math.sin(t * 0.5 + i * 2) * 80, top: (y as number) + Math.cos(t * 0.4 + i) * 70,
        background: `radial-gradient(circle, ${c}cc 0%, ${c}00 65%)`}} />
    ))}
    <Strands t={t} n={strands} o={0.28} />
  </AbsoluteFill>
);

// verde bosco profondo, bokeh rosa, foglioline
const Forest: React.FC<{t: number; glow?: string}> = ({t, glow = PINK}) => {
  const r = rnd(9);
  const pts = Array.from({length: 34}, () => ({x: r() * W, y: r() * H, s: 6 + r() * 22, v: 10 + r() * 30, ph: r() * 6, c: [PINK, PINK_HI, SAGE, GOLD][Math.floor(r() * 4)]}));
  return (
    <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 40%, ${GREEN} 0%, ${GREEN_D} 45%, ${GREEN_DD} 100%)`, overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: -200, right: -200, top: 380, height: 900, background: `radial-gradient(ellipse, ${glow}55 0%, transparent 60%)`, filter: 'blur(30px)'}} />
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        {pts.map((p, i) => {
          const y = (((p.y - t * p.v) % H) + H) % H;
          return <circle key={i} cx={p.x + Math.sin(t + p.ph) * 18} cy={y} r={p.s / 2} fill={p.c} opacity={0.12 + 0.18 * Math.sin(t * 1.5 + p.ph) ** 2} style={{filter: 'blur(2px)'}} />;
        })}
      </svg>
      <Strands t={t} n={8} c={PINK_HI} o={0.16} seed={5} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ tipografia */

type Box = 'pink' | 'white' | 'green' | 'none';
const Line: React.FC<{t: number; a: number; text: string; size?: number; box?: Box; color?: string; out?: number; delay?: number; serif?: boolean}> = ({t, a, text, size = 96, box = 'none', color = GREEN_D, out = 99, delay = 0, serif}) => {
  const p = prog(t, a + delay, a + delay + 0.55);
  if (p <= 0) return null;
  const s = spring(p * 1.8);
  const o = eO3(prog(t, out - 0.2, out));
  const bg = box === 'pink' ? GRAD : box === 'white' ? WHITE : box === 'green' ? GRAD_G : 'transparent';
  const fg = box === 'pink' ? GREEN_DD : box === 'white' ? GREEN : box === 'green' ? CREAM : color;
  return (
    <div style={{overflow: 'hidden', padding: '6px 12px'}}>
      <div style={{fontFamily: serif ? SERIF : MONT, fontWeight: serif ? 700 : 900, fontStyle: serif ? 'italic' : 'normal', fontSize: serif ? size * 1.15 : size, lineHeight: 1.04,
        textTransform: serif ? 'none' : 'uppercase', letterSpacing: serif ? '0' : '-0.01em', color: fg, background: bg,
        padding: box === 'none' ? 0 : '10px 30px 14px', borderRadius: 22, boxShadow: box === 'none' ? 'none' : '0 16px 40px rgba(38,86,42,0.28)',
        textShadow: box === 'none' && (color === WHITE || color === CREAM || color === PINK_HI) ? '0 6px 24px rgba(10,30,12,0.5)' : 'none',
        transform: `translateY(${(1 - s) * 120 + o * -60}%) rotate(${(1 - s) * 4}deg)`, opacity: clamp(p * 4) * (1 - o)}}>
        {text}
      </div>
    </div>
  );
};

const Stack: React.FC<{y: number; children: React.ReactNode; align?: 'center' | 'flex-start' | 'flex-end'; x?: number; right?: number; gap?: number}> = ({y, children, align = 'center', x = 40, right = 40, gap = 0}) => (
  <div style={{position: 'absolute', left: x, right, top: y, display: 'flex', flexDirection: 'column', alignItems: align, gap}}>{children}</div>
);

const Icon: React.FC<{name: string; c: string; s?: number}> = ({name, c, s = 40}) => {
  const st = {fill: 'none', stroke: c, strokeWidth: 2.3, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};
  const P: Record<string, React.ReactNode> = {
    brush: <><rect {...st} x="8" y="2" width="8" height="10" rx="3" /><path {...st} d="M10 5v4M14 5v4M12 12v9" /></>,
    shoulder: <><circle {...st} cx="12" cy="6" r="3.5" /><path {...st} d="M3 21c0-5 4-8 9-8s9 3 9 8" /></>,
    sink: <><path {...st} d="M3 11h18a9 9 0 0 1-18 0z" /><path {...st} d="M12 11V5a2 2 0 0 1 4 0" /></>,
    sun: <><circle {...st} cx="12" cy="12" r="4.5" /><path {...st} d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" /></>,
    flame: <path {...st} d="M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-3 2-5 5-5 8 0 4 3 7 7 7z" />,
    leaf: <><path {...st} d="M5 19C5 9 11 4 20 4c0 9-5 15-15 15z" /><path {...st} d="M5 19l8-8" /></>,
    moon: <path {...st} d="M20 14A8 8 0 1 1 10 4a6.5 6.5 0 0 0 10 10z" />,
    drop: <path {...st} d="M12 3s7 7 7 12a7 7 0 0 1-14 0c0-5 7-12 7-12z" />,
    check: <path {...st} d="M5 12l5 5 9-10" />,
    plus: <path {...st} d="M12 5v14M5 12h14" />,
    shield: <path {...st} d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />,
    dryer: <><circle {...st} cx="9" cy="9" r="6" /><circle {...st} cx="9" cy="9" r="2" /><path {...st} d="M15 7h6v4h-6M8 15l-1 7h4l1-6" /></>,
    iron: <><rect {...st} x="4" y="2" width="5" height="20" rx="2" /><rect {...st} x="12" y="2" width="5" height="20" rx="2" /><path {...st} d="M9 6h3" /></>,
    palette: <><path {...st} d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 0 0 4-4c0-4.5-4-8-9-8z" /><circle {...st} cx="7.5" cy="11" r="1" /><circle {...st} cx="10" cy="7" r="1" /><circle {...st} cx="15" cy="7" r="1" /></>,
    spark: <path {...st} d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z" />,
    capsule: <><rect {...st} x="2.5" y="8" width="19" height="8" rx="4" transform="rotate(-35 12 12)" /><path {...st} d="M10.2 7.4l3.6 9.2" /></>,
    calendar: <><rect {...st} x="3" y="5" width="18" height="16" rx="3" /><path {...st} d="M3 10h18M8 3v4M16 3v4" /></>,
    pin: <><path {...st} d="M12 22s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z" /><circle {...st} cx="12" cy="10" r="2.5" /></>,
    phone: <path {...st} d="M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A18 18 0 0 1 3 5a2 2 0 0 1 2-2z" />,
    heart: <path {...st} d="M12 20s-7-4.5-9-9a4.5 4.5 0 0 1 9-3 4.5 4.5 0 0 1 9 3c-2 4.5-9 9-9 9z" />,
    chat: <path {...st} d="M4 5h16v11H9l-5 4z" />,
    bolt: <path {...st} d="M13 2L4 14h7l-1 8 9-12h-7z" />,
    up: <path {...st} d="M12 20V5M6 11l6-6 6 6" />,
    clock: <><circle {...st} cx="12" cy="12" r="9" /><path {...st} d="M12 7v5l3 2" /></>,
    candy: <><circle {...st} cx="12" cy="12" r="4.5" /><path {...st} d="M7.8 10.2L3 8l1 4-1 4 4.8-2.2M16.2 10.2L21 8l-1 4 1 4-4.8-2.2" /></>,
    wind: <path {...st} d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8" />,
    heater: <><rect {...st} x="3" y="6" width="18" height="12" rx="2" /><path {...st} d="M7 6v12M11 6v12M15 6v12M5 18v3M19 18v3" /></>,
    hand: <path {...st} d="M7 12V5a1.5 1.5 0 0 1 3 0v6M10 11V3.5a1.5 1.5 0 0 1 3 0V11M13 11V4.5a1.5 1.5 0 0 1 3 0V12M16 12V7.5a1.5 1.5 0 0 1 3 0V14c0 4-3 7-7 7-3 0-5-2-6.5-4L3 13a1.5 1.5 0 0 1 2.5-1.5L7 13" />,
    lips: <><path {...st} d="M2 12c3-4 6-6 8-4 1 .8 1.5.8 2 0 2-2 5 0 8 4-3 3-6 5-10 5S5 15 2 12z" /><path {...st} d="M2 12h20" /></>,
    plate: <><circle {...st} cx="12" cy="13" r="8" /><circle {...st} cx="12" cy="13" r="4" /><path {...st} d="M3 3v5M21 3v6" /></>,
  };
  return <svg width={s} height={s} viewBox="0 0 24 24">{P[name]}</svg>;
};

const Chip: React.FC<{t: number; a: number; text: string; icon: string; size?: number; tone?: 'white' | 'pink' | 'green' | 'hot'; out?: number; from?: 'left' | 'right'}> = ({t, a, text, icon, size = 40, tone = 'white', out = 99, from = 'left'}) => {
  const p = prog(t, a, a + 0.5);
  if (p <= 0) return null;
  const s = spring(p * 1.8);
  const o = eO3(prog(t, out - 0.2, out));
  const bg = tone === 'hot' ? HOT : tone === 'pink' ? GRAD : tone === 'green' ? GRAD_G : 'rgba(255,255,255,0.97)';
  const fg = tone === 'hot' || tone === 'green' ? CREAM : GREEN_DD;
  const ib = tone === 'hot' ? 'rgba(255,255,255,0.25)' : tone === 'pink' ? GREEN : tone === 'green' ? 'rgba(255,255,255,0.2)' : PINK;
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 14, padding: '10px 30px 10px 10px', borderRadius: 999, background: bg, boxShadow: '0 14px 34px rgba(22,58,28,0.3)',
      fontFamily: MONT, fontWeight: 900, fontSize: size, color: fg, textTransform: 'uppercase', whiteSpace: 'nowrap',
      transform: `translateX(${(1 - s) * (from === 'left' ? -260 : 260)}px) scale(${lerp(0.6, 1, s)})`, opacity: clamp(p * 4) * (1 - o)}}>
      <div style={{width: size * 1.55, height: size * 1.55, borderRadius: 99, background: ib, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <Icon name={icon} c={tone === 'white' ? GREEN_DD : WHITE} s={size * 0.95} />
      </div>
      {text}
    </div>
  );
};

// scritta "cartoon": lettere piene con contorno spesso e ombra piena, entrano con pop elastico e oscillano
const T3: React.FC<{t: number; a: number; text: string; y: number; h?: number; size?: number; mode?: Mode; out?: number; spin?: number; x?: number; w?: number}> = ({t, a, text, y, h = 520, size = 1.4, mode = 'green', out = 99, x = 0, w = W}) => {
  const p = prog(t, a, a + 0.5);
  if (p <= 0 || t > out + 0.05) return null;
  const s = eBack(p, 2.2);
  const o = prog(t, out - 0.2, out);
  const fs = Math.min(230, (w - 120) / (text.length * 0.72), 120 * size);
  const fill = mode === 'pink' ? PINK_HI : CREAM;
  const ink = mode === 'pink' ? GREEN_DD : GREEN;
  const wob = Math.sin((t - a) * 3.2) * 2.2;
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: clamp(p * 4) * (1 - o)}}>
      <div style={{fontFamily: MONT, fontWeight: 900, fontSize: fs, lineHeight: 1, letterSpacing: '0.01em', color: fill, WebkitTextStroke: `${fs * 0.075}px ${ink}`, paintOrder: 'stroke fill',
        textShadow: `0 ${fs * 0.07}px 0 ${GREEN_DD}, 0 ${fs * 0.14}px ${fs * 0.2}px rgba(22,58,28,0.35)`, whiteSpace: 'nowrap',
        transform: `scale(${lerp(0.2, 1, s)}) rotate(${(1 - s) * -12 + wob}deg)`}}>
        {text}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ sottotitoli parola per parola */

type Chunk = {a: number; b: number; words: [number, string][]};
const CHUNKS: Chunk[] = (() => {
  const out: Chunk[] = [];
  SENTS.forEach((st, k) => {
    const ws = WS.filter((x) => x[2] === k);
    let cur: [number, string][] = [];
    const flush = () => {
      if (cur.length) out.push({a: cur[0][0], b: 0, words: cur});
      cur = [];
    };
    ws.forEach(([t, word]) => {
      const len = cur.reduce((n, x) => n + x[1].length + 1, 0);
      if (cur.length && len + word.length > 18) flush();
      cur.push([t, word]);
      if (/[,.:?!…]$/.test(word)) flush();
    });
    flush();
    for (let i = out.length - 1; i >= 0 && out[i].b === 0; i--) out[i].b = i + 1 < out.length && out[i + 1].b !== 0 ? out[i + 1].a : st.end + 0.12;
  });
  for (let i = 0; i + 1 < out.length; i++) if (out[i].b > out[i + 1].a || out[i + 1].a - out[i].b < 0.25) out[i].b = Math.min(out[i].b, out[i + 1].a) || out[i + 1].a;
  return out;
})();

const Subs: React.FC<{t: number}> = ({t}) => {
  const c = CHUNKS.find((x) => t >= x.a - 0.04 && t < x.b);
  if (!c) return null;
  const p = prog(t, c.a - 0.04, c.a + 0.14);
  return (
    <div style={{position: 'absolute', left: 40, right: 40, top: SUB_Y, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '6px 22px', transform: `scale(${lerp(0.86, 1, eBack(p))})`, opacity: clamp(p * 3)}}>
      {c.words.map(([wt, word], i) => {
        const on = t >= wt - 0.03;
        const next = c.words[i + 1]?.[0] ?? c.b;
        const act = on && t < next;
        const pp = prog(t, wt - 0.03, wt + 0.12);
        return (
          <span key={i} style={{fontFamily: MONT, fontWeight: 900, fontSize: 64, lineHeight: 1.12, textTransform: 'uppercase', color: act ? GREEN_DD : WHITE, opacity: on ? 1 : 0.6,
            background: act ? PINK_HI : 'transparent', borderRadius: 14, padding: act ? '0 12px' : '0 0', margin: act ? '0 -12px' : 0,
            WebkitTextStroke: act ? '0px transparent' : '10px rgba(22,58,28,0.94)', paintOrder: 'stroke fill', textShadow: act ? 'none' : '0 8px 22px rgba(0,0,0,0.35)',
            boxShadow: act ? '0 10px 26px rgba(22,58,28,0.4)' : 'none',
            display: 'inline-block', transform: `scale(${act ? lerp(1.16, 1.05, pp) : 1}) rotate(${act ? -2 : 0}deg)`}}>
            {word.replace(/[,.:…]$/, '')}
          </span>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------ elementi ricorrenti */

// logo sempre nello stesso punto (richiesta del cliente)
const Corner: React.FC = () => (
  <div style={{position: 'absolute', right: 36, top: 60, display: 'flex', alignItems: 'center', gap: 10, padding: '10px 22px 10px 14px', borderRadius: 999, background: 'rgba(255,255,255,0.94)', boxShadow: '0 8px 24px rgba(22,58,28,0.22)'}}>
    <Img src={staticFile('logo/mark.png')} style={{height: 56}} />
    <Img src={staticFile('logo/wordmark.png')} style={{height: 44}} />
  </div>
);

// clip 3D (già sulla durata giusta in prep_ai.py): leggera spinta in avanti continua
const Clip: React.FC<{name: string; t: number; z0?: number; dz?: number; y?: number; children?: React.ReactNode; shade?: number; flip?: boolean}> = ({name, t, z0 = 1.04, dz = 0.014, y = 0, children, shade = 1, flip}) => {
  const s = sh(name);
  const lt = t - s.a;
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: CREAM}}>
      <Sequence from={Math.round((s.a - PAD) * FPS)} layout="none">
        <OffthreadVideo src={staticFile(`ai/${name}.mp4`)} muted style={{width: W, height: H, objectFit: 'cover', transform: `translateY(${y}px) scale(${(flip ? -1 : 1) * (z0 + lt * dz)}, ${z0 + lt * dz})`}} />
      </Sequence>
      <AbsoluteFill style={{opacity: shade, background: 'linear-gradient(180deg, rgba(22,58,28,0.42) 0%, rgba(22,58,28,0) 20%, rgba(22,58,28,0) 66%, rgba(22,58,28,0.55) 100%)'}} />
      {children}
    </AbsoluteFill>
  );
};

// mirino morbido che aggancia un punto
const Target: React.FC<{t: number; a: number; x: number; y: number; r?: number; c?: string; label?: string}> = ({t, a, x, y, r = 110, c = WHITE, label}) => {
  const p = prog(t, a, a + 0.6);
  if (p <= 0) return null;
  const s = eBack(p, 1.2);
  const rot = (t - a) * 40;
  return (
    <div style={{position: 'absolute', left: x - r, top: y - r, width: 2 * r, height: 2 * r, transform: `scale(${lerp(2.2, 1, s)})`, opacity: clamp(p * 3)}}>
      <svg width={2 * r} height={2 * r} style={{overflow: 'visible', transform: `rotate(${rot}deg)`}}>
        <circle cx={r} cy={r} r={r - 4} fill="none" stroke={c} strokeWidth={5} strokeDasharray="34 20" />
        <circle cx={r} cy={r} r={r * 0.58} fill="none" stroke={c} strokeWidth={2.5} opacity={0.7} />
      </svg>
      {label && (
        <div style={{position: 'absolute', left: 2 * r + 16, top: r - 30, whiteSpace: 'nowrap', fontFamily: MONT, fontWeight: 900, fontSize: 36, color: GREEN_DD, background: c, padding: '6px 18px', borderRadius: 12,
          transform: `translateX(${(1 - eO3(prog(t, a + 0.3, a + 0.7))) * -30}px)`, opacity: prog(t, a + 0.3, a + 0.5)}}>
          {label}
        </div>
      )}
    </div>
  );
};

// card consiglio numerata che entra in profondità
const Tip: React.FC<{t: number; a: number; n: number; text: string; sub?: string; subA?: number; icon: string; y?: number}> = ({t, a, n, text, sub, subA = 99, icon, y = 1150}) => {
  const p = prog(t, a, a + 0.6);
  if (p <= 0) return null;
  const s = spring(p * 1.8);
  const q = eBack(prog(t, subA, subA + 0.5), 1.4);
  return (
    <div style={{position: 'absolute', left: 60, right: 60, top: y, perspective: 1200}}>
      <div style={{borderRadius: 36, background: 'rgba(255,255,255,0.97)', boxShadow: '0 26px 60px rgba(22,58,28,0.35)', display: 'flex', alignItems: 'center', gap: 28, padding: '26px 34px',
        transform: `rotateX(${(1 - s) * 70}deg) translateZ(${(1 - s) * -300}px)`, transformOrigin: '50% 0%', opacity: clamp(p * 3)}}>
        <div style={{width: 130, height: 130, flex: '0 0 130px', borderRadius: 32, background: GRAD_G, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative'}}>
          <Icon name={icon} c={CREAM} s={76} />
          <div style={{position: 'absolute', top: -18, left: -18, width: 58, height: 58, borderRadius: 99, background: PINK, color: GREEN_DD, fontFamily: MONT, fontWeight: 900, fontSize: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', border: `4px solid ${WHITE}`}}>{n}</div>
        </div>
        <div style={{display: 'flex', flexDirection: 'column', gap: 6}}>
          <div style={{fontFamily: MONT, fontWeight: 900, fontSize: 50, lineHeight: 1.04, color: GREEN_D, textTransform: 'uppercase'}}>{text}</div>
          {sub && <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 46, color: ROSE, opacity: clamp(q * 2), transform: `translateY(${(1 - q) * 20}px)`}}>{sub}</div>}
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ inquadrature */

// banner campagna: solo in grafica, in basso sul primo fotogramma
const Banner: React.FC<{t: number; out: number}> = ({t, out}) => {
  const o = 1 - prog(t, out - 0.3, out);
  if (o <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 50, right: 50, top: 1700, display: 'flex', justifyContent: 'center', opacity: o}}>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '16px 36px 18px', borderRadius: 30, background: GRAD_G, boxShadow: '0 16px 40px rgba(22,58,28,0.35)'}}>
        <div style={{fontFamily: MONT, fontWeight: 900, fontSize: 40, color: CREAM, textTransform: 'uppercase', letterSpacing: '0.02em'}}>Salute e Benessere 2027</div>
        <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 40, color: PINK_HI}}>parti con il piede giusto insieme a noi</div>
      </div>
    </div>
  );
};

// apertura: crema al mattino
const ShMorning: React.FC<{t: number}> = ({t}) => (
  <Clip name="morning" t={t} z0={1.0} dz={0.03} shade={0.5}>
    <Stack y={170} gap={4}>
      <Line t={t} a={0.05} text="metti la crema" size={74} serif box="white" />
      <Line t={t} a={K.mattino - 0.25} text="al mattino" size={78} box="green" />
    </Stack>
    <Banner t={t} out={sh('morning').b + 0.1} />
  </Clip>
);

const ShMidday: React.FC<{t: number}> = ({t}) => {
  const sp = prog(t, K.tirare0 - 0.1, K.tirare0 + 0.5);
  const shake = sp > 0 && sp < 1 ? Math.sin(t * 80) * 12 * (1 - sp) : 0;
  return (
    <Clip name="midday" t={t} z0={1.04} dz={0.03} shade={0.5}>
      <Stack y={170}><Line t={t} a={K.meta - 0.3} text="a metà giornata" size={70} box="white" /></Stack>
      <div style={{position: 'absolute', inset: 0, transform: `translateX(${shake}px)`}}>
        <T3 t={t} a={K.tirare0 - 0.35} text="PELLE CHE TIRA?" y={1080} h={260} size={1.2} mode="pink" />
      </div>
    </Clip>
  );
};

const ShWind: React.FC<{t: number}> = ({t}) => (
  <Clip name="wind" t={t} dz={0.02} shade={0.5}>
    <Stack y={170}><Line t={t} a={K.inverno - 0.3} text="in inverno" size={80} serif box="white" /></Stack>
    <Stack y={1130} gap={14}>
      <Chip t={t} a={K.vento - 0.2} text="vento freddo" icon="wind" size={48} tone="white" />
      <Chip t={t} a={K.secca - 0.3} text="aria secca dei termosifoni" icon="heater" size={40} tone="pink" from="right" />
    </Stack>
  </Clip>
);

const ShWater: React.FC<{t: number}> = ({t}) => (
  <Clip name="water" t={t} z0={1.06} dz={0.03} shade={0.3}>
    <Stack y={170}><Line t={t} a={K.perde - 0.35} text="la pelle perde" size={70} box="white" /></Stack>
    <T3 t={t} a={K.acqua - 0.3} text="ACQUA" y={270} h={260} size={2.1} mode="green" />
    <Stack y={1320}><Chip t={t} a={K.acqua + 0.3} text="più facilmente" icon="drop" size={46} tone="green" /></Stack>
  </Clip>
);

// stacco grafico: la domanda
const ShKnow: React.FC<{t: number}> = ({t}) => {
  const a = sh('know').a;
  const q = eBack(prog(t, a + 0.1, a + 0.6), 2);
  return (
    <AbsoluteFill>
      <Forest t={t} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 230, display: 'flex', justifyContent: 'center', transform: `scale(${q}) rotate(${Math.sin((t - a) * 3) * 6}deg)`, opacity: clamp(q * 2)}}>
        <div style={{fontFamily: MONT, fontWeight: 900, fontSize: 420, lineHeight: 1, color: PINK_HI, WebkitTextStroke: `22px ${GREEN_DD}`, paintOrder: 'stroke fill', textShadow: `0 26px 0 ${GREEN_DD}`}}>?</div>
      </div>
      <T3 t={t} a={K.cosa - 0.15} text="COSA DEVI" y={760} h={230} size={1.4} mode="pink" />
      <T3 t={t} a={K.sapere - 0.3} text="SAPERE" y={970} h={260} size={1.65} mode="green" />
    </AbsoluteFill>
  );
};

const ShCream: React.FC<{t: number}> = ({t}) => (
  <Clip name="cream" t={t} z0={1.02} dz={0.025} shade={0.3}>
    <Stack y={170}><Line t={t} a={K.crema3 - 0.3} text="una crema che" size={74} serif box="white" /></Stack>
    <Stack y={1130} gap={14}>
      <Chip t={t} a={K.idratino - 0.25} text="idrata la pelle" icon="drop" size={48} tone="pink" />
      <Chip t={t} a={K.proteggano - 0.25} text="protegge la barriera" icon="shield" size={48} tone="green" from="right" />
    </Stack>
  </Clip>
);

const ShComfort: React.FC<{t: number}> = ({t}) => (
  <Clip name="comfort" t={t} z0={1.02} dz={0.025} shade={0.5}>
    <Stack y={170}><Line t={t} a={K.comfort4 - 0.3} text="un comfort" size={78} serif box="white" /></Stack>
    <T3 t={t} a={K.duraturo - 0.3} text="DURATURO" y={280} h={240} size={1.25} mode="pink" />
    <Stack y={1260}><Chip t={t} a={K.non4 - 0.25} text="non solo per poco" icon="clock" size={46} tone="white" /></Stack>
  </Clip>
);

const ShTowel: React.FC<{t: number}> = ({t}) => (
  <Clip name="towel" t={t} dz={0.015} shade={0.45}>
    <Stack y={170}><Line t={t} a={sh('towel').a + 0.05} text="dopo la detersione" size={64} box="white" /></Stack>
    <Tip t={t} a={K.tampona - 0.25} n={1} text="tampona il viso" sub="senza strofinare" subA={K.senza - 0.2} icon="hand" y={960} />
    <Tip t={t} a={K.applica5 - 0.25} n={2} text="crema su pelle" sub="ancora un po' umida" subA={K.umida - 0.8} icon="drop" y={1190} />
  </Clip>
);

const ShHands: React.FC<{t: number}> = ({t}) => (
  <Clip name="hands" t={t} z0={1.02} dz={0.035} shade={0.35}>
    <Tip t={t} a={K.mani - 0.3} n={3} text="sulle mani" sub="dopo ogni lavaggio" subA={K.lavaggio - 0.6} icon="hand" y={180} />
  </Clip>
);

const ShLips: React.FC<{t: number}> = ({t}) => (
  <Clip name="lips" t={t} z0={1.02} dz={0.03} shade={0.45}>
    <Stack y={170}><Line t={t} a={K.uscire - 0.4} text="prima di uscire" size={70} serif box="white" /></Stack>
    <Tip t={t} a={K.labbra - 0.3} n={4} text="balsamo labbra" sub="sempre" subA={K.balsamo - 0.3} icon="lips" y={1180} />
  </Clip>
);

const ShTalk: React.FC<{t: number}> = ({t}) => (
  <Clip name="talk" t={t} z0={1.02} dz={0.03} shade={0.55}>
    <Stack y={180}><Line t={t} a={K.vieni - 0.25} text="pelle che tira ancora?" size={60} box="white" /></Stack>
    <T3 t={t} a={K.vieni - 0.1} text="VIENI A TROVARCI" y={300} h={220} size={1.1} />
    <Stack y={1200}><Chip t={t} a={K.farmacia8 - 0.3} text="nella nostra farmacia" icon="heart" size={46} tone="pink" /></Stack>
  </Clip>
);

// chiusura: logo vero che "atterra" sul piedistallo cartoon, poi recapiti
const ShEnd: React.FC<{t: number}> = ({t}) => {
  const a = sh('end').a;
  const lt = t - a;
  const drop = prog(lt, 0.25, 0.85);
  const land = eBack(drop, 1.8);
  const squash = Math.exp(-Math.pow((lt - 0.85) / 0.1, 2));
  const bob = Math.sin(lt * 2.2) * 6 * prog(lt, 1, 1.6);
  const subsEnd = SENTS[SENTS.length - 1].end + 0.2;
  const wv = eO5(prog(t, subsEnd, subsEnd + 0.5)), inf = eO5(prog(t, subsEnd + 0.35, subsEnd + 0.85));
  return (
    <Clip name="end" t={t} z0={1.0} dz={0.0} shade={0}>
      <Stack y={150} gap={4}>
        <Line t={t} a={a + 0.15} text="ti aspettiamo" size={76} serif box="white" />
        <Line t={t} a={a + 0.55} text="nella nostra farmacia" size={62} box="green" />
      </Stack>
      <div style={{position: 'absolute', left: W / 2 - 260, top: 760, width: 520, height: 580, display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
        opacity: clamp(drop * 5), transform: `translateY(${lerp(-900, 0, land) + bob}px) scale(${1 + squash * 0.08}, ${1 - squash * 0.08})`, transformOrigin: '50% 100%',
        filter: 'drop-shadow(0 24px 26px rgba(38,60,30,0.3))'}}>
        <Img src={staticFile('logo/mark.png')} style={{height: 560}} />
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1410, display: 'flex', justifyContent: 'center', opacity: wv, transform: `translateY(${(1 - wv) * 40}px)`}}>
        <Img src={staticFile('logo/wordmark.png')} style={{width: 620}} />
      </div>
      <div style={{position: 'absolute', left: 90, right: 90, top: 1580, display: 'flex', flexDirection: 'column', gap: 16, opacity: inf, transform: `translateY(${(1 - inf) * 40}px)`}}>
        {[['pin', 'Via Aceronia 1 · Brienza (PZ)'], ['phone', 'Tel. 0975 381021']].map(([ic, tx]) => (
          <div key={tx} style={{display: 'flex', alignItems: 'center', gap: 16, padding: '10px 26px 10px 10px', borderRadius: 999, background: WHITE, boxShadow: '0 12px 30px rgba(22,58,28,0.18)', fontFamily: MONT, fontWeight: 800, fontSize: 40, color: GREEN_D}}>
            <div style={{width: 62, height: 62, borderRadius: 99, background: GRAD, display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Icon name={ic} c={GREEN_DD} s={36} /></div>
            {tx}
          </div>
        ))}
      </div>
    </Clip>
  );
};

const RENDER: Record<string, React.FC<{t: number}>> = {
  morning: ShMorning, midday: ShMidday, wind: ShWind, water: ShWater, know: ShKnow, cream: ShCream, comfort: ShComfort, towel: ShTowel, hands: ShHands, lips: ShLips, talk: ShTalk, end: ShEnd,
};

/* ------------------------------------------------------------------ transizioni */

const Cube: React.FC<{p: number; a: React.ReactNode; b: React.ReactNode}> = ({p, a, b}) => {
  const e = eIO(p);
  const face = (rot: number, child: React.ReactNode, shade: number) => (
    <div style={{position: 'absolute', width: W, height: H, overflow: 'hidden', backfaceVisibility: 'hidden', transform: `rotateY(${rot}deg) translateZ(${W / 2}px)`}}>
      {child}
      <AbsoluteFill style={{background: GREEN_DD, opacity: shade * 0.5}} />
    </div>
  );
  const pull = Math.sin(e * Math.PI) * 300;
  return (
    <AbsoluteFill style={{perspective: 1700, background: GREEN_DD}}>
      <div style={{position: 'absolute', width: W, height: H, transformStyle: 'preserve-3d', transform: `translateZ(${-W / 2 - pull}px) rotateY(${-90 * e}deg)`}}>
        {face(0, a, e)}
        {face(90, b, 1 - e)}
      </div>
    </AbsoluteFill>
  );
};

// whip: zoom + motion blur in uscita, rientro da zoom inverso con lampo rosa
const Whip: React.FC<{p: number; a: React.ReactNode; b: React.ReactNode}> = ({p, a, b}) => {
  const out = p < 0.5;
  const q = out ? p / 0.5 : (p - 0.5) / 0.5;
  const sc = out ? lerp(1, 1.35, eO3(q) * q) : lerp(0.78, 1, eO3(q));
  const bl = out ? q * 18 : (1 - q) * 18;
  const fl = 1 - Math.abs(p - 0.5) * 2;
  return (
    <AbsoluteFill style={{background: CREAM, overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `scale(${sc}) rotate(${out ? q * 3 : (1 - q) * -3}deg)`, filter: `blur(${bl}px) brightness(${1 + fl * 0.4})`}}>{out ? a : b}</AbsoluteFill>
      <AbsoluteFill style={{background: `radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(246,207,198,0.6) 45%, transparent 75%)`, opacity: fl * fl * 0.8}} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ montaggio */

export const Movie: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const i = Math.max(0, SHOTS.findIndex((s) => t >= s.a && t < s.b));
  const cur = SHOTS[i];
  let view: React.ReactNode = null;
  // transizione a cavallo del taglio con l'inquadratura precedente o la successiva
  const nx = SHOTS[i + 1];
  const D1 = TR[cur.tr] ?? 0, D2 = nx ? TR[nx.tr] ?? 0 : 0;
  const C = RENDER[cur.name];
  if (D1 && i > 0 && t < cur.a + D1 / 2) {
    const P = RENDER[SHOTS[i - 1].name];
    const p = prog(t, cur.a - D1 / 2, cur.a + D1 / 2);
    view = cur.tr === 'cube' ? <Cube p={p} a={<P t={t} />} b={<C t={t} />} /> : <Whip p={p} a={<P t={t} />} b={<C t={t} />} />;
  } else if (nx && D2 && t >= nx.a - D2 / 2) {
    const N = RENDER[nx.name];
    const p = prog(t, nx.a - D2 / 2, nx.a + D2 / 2);
    view = nx.tr === 'cube' ? <Cube p={p} a={<C t={t} />} b={<N t={t} />} /> : <Whip p={p} a={<C t={t} />} b={<N t={t} />} />;
  } else view = <C t={t} />;
  // punch-in d'apertura
  const hook = 1;  // primo fotogramma pulito: banner campagna leggibile
  const endA = sh('end').a;
  return (
    <AbsoluteFill style={{background: CREAM}}>
      <AbsoluteFill style={{transform: `scale(${hook})`}}>{view}</AbsoluteFill>
      {t < endA + 0.1 && <Corner />}
      {t < SENTS[SENTS.length - 1].end + 0.2 && !(t > sh('know').a + 0.2 && t < sh('know').b - 0.1) && <Subs t={t} />}
    </AbsoluteFill>
  );
};

export {DURATION};
