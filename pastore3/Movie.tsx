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

// apertura: tavola delle feste, i tre "eccessi" si accumulano
const ShFeast: React.FC<{t: number}> = ({t}) => (
  <Clip name="feast" t={t} z0={1.0} dz={0.035} shade={0.55}>
    <T3 t={t} a={0.05} text="FESTE A TAVOLA" y={150} h={300} size={1.1} mode="green" />
    <Stack y={1100} gap={14}>
      <Chip t={t} a={K.pranzi - 0.2} text="pranzi lunghi" icon="clock" size={46} />
      <Chip t={t} a={K.dolci - 0.2} text="dolci a ogni ora" icon="candy" size={46} tone="pink" from="right" />
      <Chip t={t} a={K.tavole - 0.2} text="tavole sempre piene" icon="plate" size={46} />
    </Stack>
  </Clip>
);

const ShBelly: React.FC<{t: number}> = ({t}) => {
  const sp = prog(t, K.accorge - 0.1, K.accorge + 0.4);
  const shake = sp > 0 && sp < 1 ? Math.sin(t * 80) * 10 * (1 - sp) : 0;
  return (
    <Clip name="belly" t={t} z0={1.04} dz={0.04} shade={0.55}>
      <div style={{position: 'absolute', inset: 0, transform: `translateX(${shake}px)`}}>
        <Stack y={170} gap={4}>
          <Line t={t} a={K.intestino0 - 0.3} text="il tuo intestino" size={70} box="white" />
          <Line t={t} a={K.accorge - 0.25} text="se ne accorge" size={84} box="pink" />
        </Stack>
      </div>
    </Clip>
  );
};

const ShShield: React.FC<{t: number}> = ({t}) => (
  <Clip name="shield" t={t} dz={0.02} shade={0.35}>
    <Stack y={180} gap={4}>
      <Line t={t} a={K.prendendoti - 0.25} text="prenditi cura di lui" size={64} serif box="white" />
      <Line t={t} a={K.prendendoti + 0.9} text="e ti prendi cura" size={60} color={GREEN_D} />
    </Stack>
    <Stack y={1080}><Line t={t} a={K.difese0 - 0.6} text="anche delle tue" size={56} box="white" /></Stack>
    <T3 t={t} a={K.difese0 - 0.3} text="DIFESE" y={1150} h={260} size={1.9} mode="pink" />
  </Clip>
);

const ShMicro: React.FC<{t: number}> = ({t}) => {
  const a = sh('micro').a;
  return (
    <Clip name="micro" t={t} dz={0.02} shade={0.6}>
      <Stack y={170} gap={4}>
        <Line t={t} a={a + 0.05} text="nell'intestino vive" size={58} box="white" />
        <Line t={t} a={K.microbiota1 - 0.25} text="il microbiota" size={96} box="green" />
      </Stack>
      <Stack y={1130} gap={14}>
        <Chip t={t} a={K.batteri1 - 0.2} text="batteri buoni" icon="heart" size={50} tone="pink" />
        <Chip t={t} a={K.lavorano1 - 0.2} text="lavorano per noi" icon="check" size={50} from="right" />
      </Stack>
    </Clip>
  );
};

const ShGut: React.FC<{t: number}> = ({t}) => (
  <Clip name="gut" t={t} dz={0.02} shade={0.5}>
    <Stack y={170} gap={4}>
      <Line t={t} a={K.solo - 0.3} text="non serve solo" size={76} serif box="white" />
      <Line t={t} a={K.digerire - 0.3} text="a digerire" size={84} box="green" />
    </Stack>
    <Stack y={960}><Chip t={t} a={K.ospita - 0.2} text="ospita gran parte" icon="shield" size={46} tone="green" /></Stack>
    <Stack y={1070}><Chip t={t} a={K.difese1 - 0.25} text="delle nostre difese" icon="shield" size={46} tone="pink" from="right" /></Stack>
  </Clip>
);

const ShShield2: React.FC<{t: number}> = ({t}) => (
  <Clip name="shield2" t={t} z0={1.12} dz={0.03} shade={0.4} flip>
    <Stack y={180} gap={4}>
      <Line t={t} a={K.dialoga - 0.25} text="e dialoga" size={84} serif box="white" />
      <Line t={t} a={K.dialoga + 0.5} text="continuamente" size={60} color={GREEN_D} />
    </Stack>
    <Stack y={1150} gap={6}>
      <Line t={t} a={K.sistema - 0.35} text="con il sistema" size={60} box="white" />
      <Line t={t} a={K.sistema - 0.05} text="immunitario" size={96} box="green" />
    </Stack>
  </Clip>
);

const ShBalance: React.FC<{t: number}> = ({t}) => {
  const a = sh('balance').a;
  return (
    <Clip name="balance" t={t} dz={0.02} shade={0.3}>
      <Stack y={180}><Line t={t} a={a + 0.05} text="microbiota in" size={66} box="white" /></Stack>
      <T3 t={t} a={K.equilibrio2 - 0.3} text="EQUILIBRIO" y={270} h={240} size={1.3} mode="green" />
      <Stack y={1260}><Chip t={t} a={K.meglio - 0.5} text="difese più efficienti" icon="shield" size={46} tone="green" /></Stack>
    </Clip>
  );
};

const ShStruggle: React.FC<{t: number}> = ({t}) => {
  const sp = prog(t, K.difficolta - 0.2, K.difficolta + 0.5);
  const shake = sp > 0 && sp < 1 ? Math.sin(t * 90) * 12 * (1 - sp) : 0;
  return (
    <Clip name="struggle" t={t} dz={0.03} shade={0.55}>
      <div style={{position: 'absolute', inset: 0, transform: `translateX(${shake}px)`}}>
        <Stack y={170} gap={4}>
          <Line t={t} a={K.pasti - 0.25} text="i pasti abbondanti" size={64} box="white" />
          <Line t={t} a={K.pasti + 0.7} text="delle feste" size={70} serif box="white" />
        </Stack>
        <T3 t={t} a={K.difficolta - 0.35} text="IN DIFFICOLTÀ" y={1000} h={240} size={1.2} mode="pink" />
      </div>
    </Clip>
  );
};

const ShIndoor: React.FC<{t: number}> = ({t}) => (
  <Clip name="indoor" t={t} dz={0.015} shade={0.55}>
    <Stack y={170} gap={4}>
      <Line t={t} a={K.insieme2 - 0.3} text="tanto insieme" size={74} serif box="white" />
      <Line t={t} a={K.chiuso - 0.3} text="al chiuso" size={92} box="green" />
    </Stack>
    <Stack y={1120} gap={14}>
      <Chip t={t} a={K.influenza - 0.2} text="influenza" icon="drop" size={50} tone="pink" />
      <Chip t={t} a={K.malanni - 0.2} text="malanni di stagione" icon="moon" size={46} from="right" />
      <Chip t={t} a={K.persona - 0.3} text="passano più facilmente" icon="bolt" size={42} tone="green" />
    </Stack>
  </Clip>
);

const ShTable: React.FC<{t: number}> = ({t}) => {
  const a = sh('table').a;
  return (
    <Clip name="table" t={t} dz={0.025} shade={0.5}>
      <Stack y={170} gap={4}>
        <Line t={t} a={a + 0.05} text="come aiutarlo?" size={90} serif box="white" />
        <Line t={t} a={K.senza - 0.25} text="senza rinunciare" size={60} box="green" />
        <Line t={t} a={K.festa - 0.25} text="alla festa" size={60} box="green" />
      </Stack>
      <Stack y={1260}><Chip t={t} a={K.tavola - 0.3} text="si parte dalla tavola" icon="plate" size={44} tone="pink" /></Stack>
    </Clip>
  );
};

const ShFiber: React.FC<{t: number}> = ({t}) => (
  <Clip name="fiber" t={t} dz={0.02} shade={0.3}>
    <Stack y={560} gap={16}>
      <Chip t={t} a={K.frutta - 0.2} text="frutta" icon="leaf" size={54} tone="pink" />
      <Chip t={t} a={K.verdura - 0.2} text="verdura" icon="leaf" size={54} tone="green" from="right" />
      <Chip t={t} a={K.cereali - 0.2} text="cereali integrali" icon="spark" size={50} />
    </Stack>
    <T3 t={t} a={K.fibre - 0.3} text="FIBRE" y={920} h={260} size={2} mode="green" />
    <Stack y={1190}><Line t={t} a={K.cibo - 0.3} text="il cibo dei batteri buoni" size={50} box="white" /></Stack>
  </Clip>
);

const ShScale: React.FC<{t: number}> = ({t}) => {
  const a = sh('scale').a;
  return (
    <Clip name="scale" t={t} dz={0.015} shade={0.25}>
      <Stack y={180} gap={4}>
        <Line t={t} a={a + 0.05} text="l'OMS consiglia" size={66} box="white" />
        <Line t={t} a={K.g25 - 0.7} text="almeno" size={78} serif color={GREEN_D} />
      </Stack>
      <T3 t={t} a={K.g25 - 0.25} text="25 g" y={430} h={300} size={2.4} mode="pink" />
      <Stack y={740}><Line t={t} a={K.giorno3 - 0.35} text="di fibre al giorno" size={60} box="green" /></Stack>
      <Stack y={1340}><Chip t={t} a={K.acqua - 0.9} text="+ la giusta acqua" icon="drop" size={48} tone="white" /></Stack>
    </Clip>
  );
};

const ShAntib: React.FC<{t: number}> = ({t}) => {
  const a = sh('antib').a;
  return (
    <Clip name="antib" t={t} dz={0.02} shade={0.25}>
      <Stack y={180}><Line t={t} a={a + 0.05} text="in alcuni momenti" size={70} serif box="white" /></Stack>
      <Stack y={330} gap={14}>
        <Chip t={t} a={K.terapia - 0.3} text="dopo gli antibiotici" icon="capsule" size={44} tone="pink" />
        <Chip t={t} a={K.alimentazione - 0.3} text="dopo giorni di eccessi" icon="calendar" size={44} tone="green" from="right" />
      </Stack>
    </Clip>
  );
};

const ShProbio: React.FC<{t: number}> = ({t}) => (
  <Clip name="probio" t={t} dz={0.02} shade={0.4}>
    <Stack y={180}><Line t={t} a={sh('probio').a + 0.05} text="possono aiutare" size={62} box="white" /></Stack>
    <T3 t={t} a={K.probiotici - 0.35} text="PROBIOTICI" y={270} h={220} size={1.3} mode="green" />
    <Stack y={1330} gap={12}>
      <Chip t={t} a={K.lattobacilli - 0.2} text="lattobacilli" icon="capsule" size={40} tone="pink" />
      <Chip t={t} a={K.bifido - 0.2} text="bifidobatteri" icon="capsule" size={40} tone="green" from="right" />
    </Stack>
  </Clip>
);

const ShShelf: React.FC<{t: number}> = ({t}) => {
  const a = sh('shelf').a;
  return (
    <Clip name="shelf" t={t} z0={1.06} dz={0.04} shade={0.3}>
      <Stack y={170}><Line t={t} a={a + 0.02} text="ma non sono" size={64} box="white" /></Stack>
      <T3 t={t} a={K.tutti - 0.3} text="TUTTI UGUALI" y={260} h={200} size={1.1} mode="pink" />
    </Clip>
  );
};

const ShTalk: React.FC<{t: number}> = ({t}) => (
  <Clip name="talk" t={t} z0={1.02} dz={0.03} shade={0.55}>
    <Stack y={180} gap={4}>
      <Line t={t} a={K.vieni - 0.25} text="vieni a parlarne" size={76} box="white" />
    </Stack>
    <T3 t={t} a={K.noi5 - 0.3} text="CON NOI" y={300} h={240} size={1.8} />
    <Stack y={1180} gap={14}>
      <Chip t={t} a={K.scegliere - 0.3} text="ti aiutiamo a scegliere" icon="check" size={44} tone="green" />
      <Chip t={t} a={K.davvero - 0.3} text="quello giusto per te" icon="heart" size={44} tone="pink" from="right" />
    </Stack>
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
  feast: ShFeast, belly: ShBelly, shield: ShShield, micro: ShMicro, gut: ShGut, shield2: ShShield2, balance: ShBalance, struggle: ShStruggle, indoor: ShIndoor,
  table: ShTable, fiber: ShFiber, scale: ShScale, antib: ShAntib, probio: ShProbio, shelf: ShShelf, talk: ShTalk, end: ShEnd,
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
  const hook = 1 + 0.12 * (1 - eO3(prog(t, 0, 0.5)));
  const endA = sh('end').a;
  return (
    <AbsoluteFill style={{background: CREAM}}>
      <AbsoluteFill style={{transform: `scale(${hook})`}}>{view}</AbsoluteFill>
      {t < endA + 0.1 && <Corner />}
      {t < SENTS[SENTS.length - 1].end + 0.2 && <Subs t={t} />}
      {t < 0.25 && <AbsoluteFill style={{background: WHITE, opacity: 1 - prog(t, 0, 0.25)}} />}
    </AbsoluteFill>
  );
};

export {DURATION};
