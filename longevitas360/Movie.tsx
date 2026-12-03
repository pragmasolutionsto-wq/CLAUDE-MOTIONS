import React from 'react';
import {AbsoluteFill, Easing, interpolate, random, useCurrentFrame} from 'remotion';
import {HB_PATHS, HB_VB, LV_PATHS, LV_VB} from './logoData';
import {FPS, S, TM} from './timing';

/* ---------- palette (dall'immagine LongeVitas 360) ---------- */
const COL = {
  deep: '#04221F',
  teal: '#0A3A3B',
  tealHi: '#135357',
  gold: '#CDAA62',
  goldHi: '#F6E6B4',
  goldLo: '#9A773A',
  cream: '#F4EEDF',
  white: '#FBF8F0',
};
const MONT = "'Montserrat', 'Helvetica Neue', sans-serif";
const CORM = "'Cormorant Garamond', 'Georgia', serif";

/* ---------- helpers ---------- */
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const eio = Easing.bezier(0.65, 0, 0.35, 1);
const eout = Easing.bezier(0.16, 1, 0.3, 1);
const ein = Easing.bezier(0.55, 0, 1, 0.45);
const prog = (f: number, start: number, len: number, e: (t: number) => number = eio) =>
  interpolate(f, [start, start + len], [0, 1], {...clamp, easing: e});
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/* ---------- layout ---------- */
type L = ReturnType<typeof layout>;
const layout = (v: boolean) => {
  const W = v ? 1080 : 1920;
  const H = v ? 1920 : 1080;
  const s = v ? 0.73 : 0.82; // scala del logo 360 (unità di riferimento -> px)
  const logoW = 1305 * s;
  const logoCY = v ? 900 : 472;
  const logoLeft = W / 2 - logoW / 2;
  const toX = (x: number) => logoLeft + (x - 60) * s;
  const toY = (y: number) => logoCY + (y - 175) * s;
  return {
    v,
    W,
    H,
    C: {x: W / 2, y: H / 2},
    lv: {x: v ? 540 : 540, y: v ? 680 : 530, w: v ? 420 : 370},
    hb: {x: v ? 540 : 1340, y: v ? 1260 : 540, w: v ? 740 : 600},
    R0: v ? 280 : 400,
    k: v ? 0.8 : 0.26,
    Rr: v ? 300 : 290,
    s,
    toX,
    toY,
    ring: {x: toX(1215), y: toY(175), r: 155 * s},
    claimY: v ? 1080 : 650,
    claimSize: v ? 62 : 66,
  };
};

/* ---------- gold gradient + sheen defs ---------- */
const GoldDefs: React.FC<{id: string; x1: number; y1: number; x2: number; y2: number; sheen?: number}> = ({id, x1, y1, x2, y2, sheen = -1}) => (
  <defs>
    <linearGradient id={`${id}-g`} gradientUnits="userSpaceOnUse" x1={x1} y1={y1} x2={x2} y2={y2}>
      <stop offset="0" stopColor={COL.goldLo} />
      <stop offset="0.28" stopColor="#E3C682" />
      <stop offset="0.5" stopColor={COL.gold} />
      <stop offset="0.72" stopColor={COL.goldHi} />
      <stop offset="1" stopColor="#A9863F" />
    </linearGradient>
    <linearGradient
      id={`${id}-s`}
      gradientUnits="userSpaceOnUse"
      x1={mix(x1, x2, sheen - 0.18)}
      y1={y1}
      x2={mix(x1, x2, sheen + 0.18)}
      y2={y1 + (x2 - x1) * 0.12}
    >
      <stop offset="0" stopColor="#FFF8E2" stopOpacity="0" />
      <stop offset="0.5" stopColor="#FFFBEE" stopOpacity="0.95" />
      <stop offset="1" stopColor="#FFF8E2" stopOpacity="0" />
    </linearGradient>
  </defs>
);

/* ---------- logos ---------- */
const parseVB = (vb: string) => vb.split(/\s+/).map(Number);

// Monogramma LV + LONGEVITAS + nuovo claim "PIÙ VITA ALLA VITA"
const LV_BLOCK_VB = [54, 54, 1484, 1470];
const LvLogo: React.FC<{sheen: number}> = ({sheen}) => {
  const [x, y, w, h] = LV_BLOCK_VB;
  return (
    <svg viewBox={`${x} ${y} ${w} ${h}`} style={{width: '100%', height: '100%', overflow: 'visible'}}>
      <GoldDefs id="lv" x1={64} y1={62} x2={1526} y2={1500} sheen={sheen} />
      {(['g', 's'] as const).map((k) =>
        k === 's' && (sheen < -0.3 || sheen > 1.3) ? null : (
          <g key={k} fill={`url(#lv-${k})`}>
            {LV_PATHS.map((d, i) => (
              <path key={i} d={d} fillRule="evenodd" />
            ))}
            <text x={64} y={1396} fontFamily={MONT} fontWeight={400} fontSize={204} textLength={1462} lengthAdjust="spacingAndGlyphs">
              LONGEVITAS
            </text>
            <text x={66} y={1500} fontFamily={MONT} fontWeight={500} fontSize={70} textLength={1458} lengthAdjust="spacing">
              PIÙ VITA ALLA VITA
            </text>
          </g>
        ),
      )}
    </svg>
  );
};
const LV_ASPECT = LV_BLOCK_VB[3] / LV_BLOCK_VB[2];

const HbLogo: React.FC<{sheen: number}> = ({sheen}) => {
  const [x, y, w, h] = parseVB(HB_VB);
  return (
    <svg viewBox={`${x} ${y} ${w} ${h}`} style={{width: '100%', height: '100%', overflow: 'visible'}}>
      <GoldDefs id="hb" x1={0} y1={0} x2={w} y2={h * 1.6} sheen={sheen} />
      <path d={HB_PATHS[0]} fillRule="evenodd" fill="url(#hb-g)" />
      {sheen > -0.3 && sheen < 1.3 ? <path d={HB_PATHS[0]} fillRule="evenodd" fill="url(#hb-s)" /> : null}
    </svg>
  );
};
const HB_ASPECT = (() => {
  const [, , w, h] = parseVB(HB_VB);
  return h / w;
})();

/* ---------- orbit ---------- */
type P = {x: number; y: number; depth: number; u: number; theta: number};
const TURNS = 2.25;
const orbitPos = (L: L, which: 'lv' | 'hb', f: number): P => {
  const start = L[which];
  const o0 = S(TM.orbit);
  const o1 = S(TM.collapse);
  const mid = {x: (L.lv.x + L.hb.x) / 2, y: (L.lv.y + L.hb.y) / 2};
  if (f <= o0) return {x: start.x, y: start.y, depth: 0, u: 0, theta: which === 'lv' ? Math.PI : 0};
  const u = Math.min(1, (f - o0) / (o1 - o0));
  const a = Math.pow(u, 2.15); // accelera
  const theta = (which === 'lv' ? Math.PI : 0) + TURNS * 2 * Math.PI * a;
  const R = L.R0 * (1 - ein(u));
  const c = {x: mix(mid.x, L.C.x, eio(u)), y: mix(mid.y, L.C.y, eio(u))};
  const ca = Math.cos(theta);
  const sb = Math.sin(theta);
  return L.v
    ? {x: c.x + R * L.k * sb, y: c.y + R * ca, depth: sb, u, theta}
    : {x: c.x + R * ca, y: c.y + R * L.k * sb, depth: sb, u, theta};
};

const Trails: React.FC<{L: L; f: number}> = ({L, f}) => {
  const o0 = S(TM.orbit);
  const o1 = S(TM.collapse);
  if (f < o0 + 4 || f > o1 + 40) return null;
  const K = 46;
  const els: React.ReactNode[] = [];
  (['lv', 'hb'] as const).forEach((w) => {
    for (let k = 0; k < K; k++) {
      const fa = f - k;
      const fb = f - k - 1;
      if (fb < o0 || fa > o1) continue;
      const a = orbitPos(L, w, fa);
      const b = orbitPos(L, w, fb);
      const life = 1 - k / K;
      const inten = smooth(0.08, 0.45, a.u) * (1 - smooth(o1 - 4, o1 + 36, f));
      const front = 0.6 + 0.4 * (a.depth + 1) / 2;
      const width = (L.v ? 5 : 4.5) * life * inten * front + 0.3;
      els.push(
        <line key={`${w}${k}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={k < 3 ? COL.goldHi : COL.gold} strokeWidth={width} strokeLinecap="round" opacity={life * life * inten} />,
      );
    }
  });
  return (
    <svg width={L.W} height={L.H} style={{position: 'absolute', inset: 0}}>
      <g style={{filter: 'blur(6px)'}} opacity={0.9}>
        {els}
      </g>
      <g>{els}</g>
    </svg>
  );
};

/* Logo in orbita (o fermo, in ingresso) */
const OrbitingLogo: React.FC<{L: L; f: number; which: 'lv' | 'hb'}> = ({L, f, which}) => {
  const p = orbitPos(L, which, f);
  const inT = S(which === 'lv' ? TM.lvIn : TM.hbIn);
  const reveal = prog(f, inT, 66, eout);
  const sheenT = S(which === 'lv' ? TM.lvSheen : TM.hbSheen);
  const sheen = interpolate(f, [sheenT, sheenT + 48], [-0.4, 1.4], {...clamp, easing: eio});
  const o1 = S(TM.collapse);
  const u = p.u;
  const shrink = mix(1, 0.22, ein(u));
  const lift = mix(1, 0.94, prog(f, S(TM.orbit) - 10, 30));
  const scale = shrink * lift * (1 + 0.16 * p.depth * smooth(0, 0.15, u)) * mix(1.06, 1, reveal);
  const spin = 32 * Math.sin(p.theta) * smooth(0.05, 0.3, u);
  const fade = 1 - prog(f, o1 - 8, 12, ein);
  const glow = smooth(0.35, 1, u);
  const blur = (1 - reveal) * 14 + (1 - (p.depth + 1) / 2) * 3 * smooth(0.05, 0.3, u) + glow * 2;
  const wipe = reveal * 130 - 15; // maschera morbida dall'alto
  const w = L[which].w;
  const aspect = which === 'lv' ? LV_ASPECT : HB_ASPECT;
  const ent = which === 'lv' ? -1 : 1;
  const dx = (1 - reveal) * 40 * ent * (L.v ? 0 : 1);
  const dy = (1 - reveal) * 40 * ent * (L.v ? 1 : 0);
  if (fade <= 0 || reveal <= 0) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: p.x - w / 2 + dx,
        top: p.y - (w * aspect) / 2 + dy,
        width: w,
        height: w * aspect,
        transform: `perspective(1400px) rotateY(${spin}deg) scale(${scale})`,
        opacity: fade * mix(0.86, 1, (p.depth + 1) / 2 + (1 - smooth(0.02, 0.2, u))),
        filter: `blur(${blur.toFixed(2)}px) brightness(${1 + glow * 0.9}) drop-shadow(0 0 ${8 + glow * 30}px rgba(240,205,130,${0.25 + glow * 0.5}))`,
        WebkitMaskImage: `linear-gradient(180deg, #000 ${wipe - 20}%, transparent ${wipe + 10}%)`,
        maskImage: `linear-gradient(180deg, #000 ${wipe - 20}%, transparent ${wipe + 10}%)`,
        zIndex: p.depth > 0 ? 3 : 2,
      }}
    >
      {which === 'lv' ? <LvLogo sheen={sheen} /> : <HbLogo sheen={sheen} />}
    </div>
  );
};

/* Filo d'oro che unisce i due loghi prima dell'orbita */
const Link: React.FC<{L: L; f: number}> = ({L, f}) => {
  const t0 = S(TM.link);
  const p = prog(f, t0, 30, eio);
  const out = prog(f, S(TM.orbit), 14, eio);
  if (p <= 0 || out >= 1) return null;
  const a = L.v ? {x: L.lv.x, y: L.lv.y + (L.lv.w * LV_ASPECT) / 2 + 30} : {x: L.lv.x + L.lv.w / 2 + 40, y: L.lv.y};
  const b = L.v ? {x: L.hb.x, y: L.hb.y - (L.hb.w * HB_ASPECT) / 2 - 30} : {x: L.hb.x - L.hb.w / 2 - 40, y: L.hb.y};
  const m = {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2};
  const ax = mix(a.x, m.x, 1 - p);
  const ay = mix(a.y, m.y, 1 - p);
  const bx = mix(b.x, m.x, 1 - p);
  const by = mix(b.y, m.y, 1 - p);
  // le due linee partono dai loghi e si incontrano al centro
  const x1 = a.x, y1 = a.y, x2 = b.x, y2 = b.y;
  const hx = mix(x1, m.x, p), hy = mix(y1, m.y, p);
  const kx = mix(x2, m.x, p), ky = mix(y2, m.y, p);
  const meet = prog(f, t0 + 26, 18, eout);
  void ax; void ay; void bx; void by;
  return (
    <svg width={L.W} height={L.H} style={{position: 'absolute', inset: 0}} opacity={1 - out}>
      <line x1={x1} y1={y1} x2={hx} y2={hy} stroke={COL.gold} strokeWidth={1.6} />
      <line x1={x2} y1={y2} x2={kx} y2={ky} stroke={COL.gold} strokeWidth={1.6} />
      <circle cx={m.x} cy={m.y} r={2 + meet * 5} fill={COL.goldHi} opacity={meet * (1 - out)} style={{filter: 'blur(1px)'}} />
      <circle cx={m.x} cy={m.y} r={10 + meet * 40} fill="url(#spark)" opacity={meet * (1 - out) * 0.8} />
      <defs>
        <radialGradient id="spark">
          <stop offset="0" stopColor="#FFF4D2" stopOpacity="0.9" />
          <stop offset="1" stopColor="#FFF4D2" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
};

/* ---------- anello del 360 ---------- */
const Ring: React.FC<{L: L; f: number}> = ({L, f}) => {
  const d0 = S(TM.draw);
  const fl = S(TM.flash);
  const st = S(TM.settle);
  if (f < d0) return null;
  const draw = prog(f, d0, fl - d0, Easing.bezier(0.45, 0, 0.25, 1));
  const grow = prog(f, d0 - 6, 16, eout);
  const settle = prog(f, st, 46, Easing.bezier(0.7, 0, 0.2, 1));
  const cx = mix(L.C.x, L.ring.x, settle);
  const cy = mix(L.C.y, L.ring.y, settle);
  const R = mix(L.Rr * grow, L.ring.r, settle);
  const startA = -Math.PI / 2;
  const sweep = draw * 2 * Math.PI;
  // forma finale: falce aperta a sinistra (da -120° a +120°, piena a destra)
  const N = 120;
  const segs: React.ReactNode[] = [];
  const baseW = L.v ? 3.2 : 3;
  const crescW = (L.v ? 9 : 10) * L.s * 1.05;
  for (let i = 0; i < N; i++) {
    const t0 = i / N;
    const t1 = (i + 1.25) / N;
    if (t0 * 2 * Math.PI > sweep) break;
    const a0 = startA + t0 * 2 * Math.PI;
    const a1 = startA + Math.min(t1 * 2 * Math.PI, sweep);
    // angolo rispetto all'asse destro per la falce
    const am = (a0 + a1) / 2;
    const rel = Math.atan2(Math.sin(am), Math.cos(am)); // -π..π, 0 = destra
    const cres = Math.max(0, Math.cos((rel / (2.15)) * (Math.PI / 2)));
    const taper = Math.pow(Math.max(0, 1 - Math.abs(rel) / 2.12), 0.9);
    const wFinal = 0.4 + crescW * Math.pow(cres, 1.3);
    const oFinal = Math.min(1, taper * 1.4);
    const w = mix(baseW, wFinal, settle);
    const o = mix(1, oFinal, settle);
    if (o <= 0.01) continue;
    segs.push(
      <path
        key={i}
        d={`M${cx + R * Math.cos(a0)} ${cy + R * Math.sin(a0)} A${R} ${R} 0 0 1 ${cx + R * Math.cos(a1)} ${cy + R * Math.sin(a1)}`}
        stroke="url(#ring-g)"
        strokeWidth={w}
        fill="none"
        opacity={o}
        strokeLinecap="butt"
      />,
    );
  }
  const head = {x: cx + R * Math.cos(startA + sweep), y: cy + R * Math.sin(startA + sweep)};
  const headOn = draw > 0 && draw < 1 ? 1 : 1 - prog(f, fl, 10);
  const final = prog(f, st + 34, 30);
  return (
    <svg width={L.W} height={L.H} style={{position: 'absolute', inset: 0, zIndex: 4}}>
      <defs>
        <linearGradient id="ring-g" gradientUnits="userSpaceOnUse" x1={cx - R} y1={cy - R} x2={cx + R} y2={cy + R}>
          <stop offset="0" stopColor={COL.goldHi} />
          <stop offset="0.45" stopColor={COL.gold} />
          <stop offset="0.75" stopColor="#E9CD8A" />
          <stop offset="1" stopColor={COL.goldLo} />
        </linearGradient>
        <radialGradient id="head">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="0.25" stopColor="#FFF1C8" stopOpacity="0.8" />
          <stop offset="1" stopColor="#FFE9B0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g style={{filter: `blur(${mix(7, 4, final)}px)`}} opacity={mix(0.9, 0.45, final)}>
        {segs}
      </g>
      <g>{segs}</g>
      {headOn > 0 ? (
        <g opacity={headOn}>
          <circle cx={head.x} cy={head.y} r={46} fill="url(#head)" />
          <circle cx={head.x} cy={head.y} r={4} fill="#FFFFFF" />
          <line x1={head.x - 60} y1={head.y} x2={head.x + 60} y2={head.y} stroke="#FFF6DC" strokeWidth={1.2} opacity={0.7} />
          <line x1={head.x} y1={head.y - 60} x2={head.x} y2={head.y + 60} stroke="#FFF6DC" strokeWidth={1.2} opacity={0.7} />
        </g>
      ) : null}
    </svg>
  );
};

/* Punto di luce in cui si fondono i loghi + flash alla chiusura dell'anello */
const Bloom: React.FC<{L: L; f: number}> = ({L, f}) => {
  const o1 = S(TM.collapse);
  const fl = S(TM.flash);
  const st = S(TM.settle);
  const core = smooth(o1 - 14, o1 + 2, f) * (1 - smooth(S(TM.draw) + 4, S(TM.draw) + 18, f));
  const flash = smooth(fl - 3, fl + 3, f) * (1 - smooth(fl + 4, fl + 46, f));
  const ringC = {x: mix(L.C.x, L.ring.x, prog(f, st, 46)), y: mix(L.C.y, L.ring.y, prog(f, st, 46))};
  const shock = prog(f, fl, 50, eout);
  return (
    <AbsoluteFill style={{pointerEvents: 'none', zIndex: 5}}>
      {core > 0 ? (
        <div
          style={{
            position: 'absolute',
            left: L.C.x - 160,
            top: L.C.y - 160,
            width: 320,
            height: 320,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(255,240,200,0.75) 12%, rgba(240,205,130,0.25) 38%, rgba(240,205,130,0) 70%)',
            opacity: core,
            transform: `scale(${0.6 + core * 0.6})`,
          }}
        />
      ) : null}
      {flash > 0 ? (
        <>
          <div
            style={{
              position: 'absolute',
              left: L.C.x - 900,
              top: L.C.y - 900,
              width: 1800,
              height: 1800,
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(255,250,235,0.95) 0%, rgba(255,232,180,0.55) 14%, rgba(230,195,120,0.18) 34%, rgba(230,195,120,0) 60%)',
              opacity: flash,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: L.C.x - L.W,
              top: L.C.y - 1.5,
              width: L.W * 2,
              height: 3,
              background: 'linear-gradient(90deg, rgba(255,240,200,0) 0%, rgba(255,246,220,0.9) 50%, rgba(255,240,200,0) 100%)',
              opacity: flash * 0.8,
              filter: 'blur(1px)',
            }}
          />
        </>
      ) : null}
      {shock > 0 && shock < 1 ? (
        <div
          style={{
            position: 'absolute',
            left: ringC.x - (L.Rr + shock * 700),
            top: ringC.y - (L.Rr + shock * 700),
            width: (L.Rr + shock * 700) * 2,
            height: (L.Rr + shock * 700) * 2,
            borderRadius: '50%',
            border: `1.5px solid rgba(246,230,180,${0.6 * (1 - shock)})`,
            boxShadow: `0 0 30px rgba(246,230,180,${0.25 * (1 - shock)})`,
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};

/* ---------- logo finale LongeVitas 360 + claim ---------- */
const Final: React.FC<{L: L; f: number}> = ({L, f}) => {
  const w0 = S(TM.word);
  const n0 = S(TM.num);
  const word = prog(f, w0, 60, Easing.bezier(0.33, 0, 0.15, 1));
  const num = prog(f, n0, 52, eout);
  const sheenP = interpolate(f, [S(TM.sheen), S(TM.sheen) + 60], [-0.35, 1.35], {...clamp, easing: eio});
  if (word <= 0 && num <= 0) return null;
  const {s} = L;
  const left = L.toX(60);
  const top = L.toY(20);
  const vbW = 1320;
  const vbH = 330;
  const wipe = word * 125 - 12;
  const track = mix(80, 0, Easing.bezier(0.2, 0, 0, 1)(word));
  return (
    <div style={{position: 'absolute', left, top, width: vbW * s, height: vbH * s, zIndex: 6}}>
      {/* LONGEVITAS: si svela da sinistra stringendo la spaziatura */}
      <svg
        viewBox={`60 20 ${vbW} ${vbH}`}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          overflow: 'visible',
          filter: `blur(${(1 - word) * 10}px)`,
          WebkitMaskImage: `linear-gradient(90deg, #000 ${wipe - 14}%, transparent ${wipe + 6}%)`,
          maskImage: `linear-gradient(90deg, #000 ${wipe - 14}%, transparent ${wipe + 6}%)`,
        }}
      >
        <text
          x={60 - track / 2}
          y={200}
          fontFamily={MONT}
          fontWeight={400}
          fontSize={134}
          textLength={860 + track}
          lengthAdjust="spacingAndGlyphs"
          fill={COL.white}
          style={{filter: 'drop-shadow(0 0 18px rgba(255,255,255,0.12))'}}
        >
          LONGEVITAS
        </text>
      </svg>
      {/* 360 in oro, dentro l'anello */}
      <svg
        viewBox={`60 20 ${vbW} ${vbH}`}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          overflow: 'visible',
          opacity: num,
          filter: `blur(${(1 - num) * 12}px) drop-shadow(0 0 ${10 + 14 * (1 - num)}px rgba(240,205,130,0.35))`,
          transform: `scale(${mix(0.9, 1, num)})`,
          transformOrigin: `${((1140 - 60) / vbW) * 100}% ${((168 - 20) / vbH) * 100}%`,
        }}
      >
        <GoldDefs id="n" x1={1000} y1={100} x2={1290} y2={240} sheen={sheenP} />
        {(['g', 's'] as const).map((k) =>
          k === 's' && (sheenP < -0.3 || sheenP > 1.3) ? null : (
            <text key={k} x={1000} y={226} fontFamily={CORM} fontWeight={500} fontSize={176} textLength={282} lengthAdjust="spacingAndGlyphs" fill={`url(#n-${k})`} style={{fontVariantNumeric: 'lining-nums'}}>
              360
            </text>
          ),
        )}
      </svg>
    </div>
  );
};

const Claim: React.FC<{L: L; f: number}> = ({L, f}) => {
  const c0 = S(TM.claim);
  if (f < c0) return null;
  const words: {t: string; gold?: boolean}[] = [{t: 'Più'}, {t: 'libertà'}, {t: 'al'}, {t: 'tuo'}, {t: 'futuro.', gold: true}];
  const line = prog(f, c0 + 30, 50, eio);
  return (
    <div style={{position: 'absolute', left: 0, width: L.W, top: L.claimY, textAlign: 'center', zIndex: 6}}>
      <div style={{fontFamily: CORM, fontStyle: 'italic', fontWeight: 500, fontSize: L.claimSize, color: COL.white, letterSpacing: '0.01em', lineHeight: 1.1}}>
        {words.map((w, i) => {
          const p = prog(f, c0 + i * 5, 40, eout);
          return (
            <span
              key={i}
              style={{
                display: 'inline-block',
                marginRight: i < words.length - 1 ? '0.26em' : 0,
                opacity: p,
                transform: `translateY(${(1 - p) * 22}px)`,
                filter: `blur(${(1 - p) * 6}px)`,
                ...(w.gold
                  ? {
                      backgroundImage: `linear-gradient(100deg, ${COL.goldLo} 0%, #E6C985 35%, ${COL.goldHi} 60%, ${COL.gold} 100%)`,
                      WebkitBackgroundClip: 'text',
                      backgroundClip: 'text',
                      color: 'transparent',
                    }
                  : {}),
              }}
            >
              {w.t}
            </span>
          );
        })}
      </div>
      <div
        style={{
          margin: `${L.v ? 26 : 22}px auto 0`,
          width: 150 * line,
          height: 1.5,
          background: `linear-gradient(90deg, rgba(205,170,98,0), ${COL.gold} 50%, rgba(205,170,98,0))`,
        }}
      />
    </div>
  );
};

/* ---------- fondo: petrolio profondo, alba dorata, pulviscolo, nastro di seta ---------- */
const Background: React.FC<{L: L; f: number}> = ({L, f}) => {
  const t = f / FPS;
  const open = prog(f, 0, 40, eout);
  const fl = S(TM.flash);
  const lift = smooth(fl - 10, fl + 30, f);
  const dust = new Array(L.v ? 80 : 90).fill(0).map((_, i) => {
    const x0 = random(`x${i}`) * L.W;
    const y0 = random(`y${i}`) * L.H;
    const sp = 6 + random(`s${i}`) * 16;
    const r = 0.6 + Math.pow(random(`r${i}`), 3) * 3.2;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.6 + random(`t${i}`) * 1.4) + i));
    // spinta radiale al flash
    const dxC = x0 - L.C.x;
    const dyC = y0 - L.C.y;
    const dist = Math.max(60, Math.hypot(dxC, dyC));
    const push = prog(f, fl, 90, eout) * 140 * (600 / (dist + 300));
    const x = x0 + Math.sin(t * 0.4 + i) * 12 + (dxC / dist) * push;
    const y = ((y0 - t * sp + L.H * 2) % (L.H + 40)) - 20 + (dyC / dist) * push;
    const bok = r > 2.4;
    return (
      <div
        key={i}
        style={{
          position: 'absolute',
          left: x - r,
          top: y - r,
          width: r * 2,
          height: r * 2,
          borderRadius: '50%',
          background: bok ? 'radial-gradient(circle, rgba(246,226,170,0.5), rgba(246,226,170,0) 70%)' : 'rgba(246,226,170,0.85)',
          opacity: tw * open * (bok ? 0.7 : 0.55),
          filter: bok ? 'blur(1.5px)' : undefined,
        }}
      />
    );
  });
  const silk = prog(f, S(TM.settle) + 10, 110, Easing.bezier(0.4, 0, 0.2, 1));
  const W = L.W;
  const H = L.H;
  const yb = L.v ? H - 330 : H - 150;
  return (
    <AbsoluteFill style={{background: COL.deep}}>
      <AbsoluteFill
        style={{
          opacity: open,
          background: `radial-gradient(ellipse ${L.v ? '90% 55%' : '70% 80%'} at 50% ${L.v ? 46 : 44}%, ${COL.tealHi} 0%, ${COL.teal} 42%, ${COL.deep} 100%)`,
        }}
      />
      {/* luce d'alba calda dall'alto a sinistra, come nella key visual */}
      <AbsoluteFill
        style={{
          opacity: open * (0.55 + 0.12 * Math.sin(t * 0.9) + 0.35 * lift),
          background: `radial-gradient(ellipse ${L.v ? '80% 40%' : '55% 70%'} at ${L.v ? '18% 8%' : '12% 6%'}, rgba(255,204,130,0.22) 0%, rgba(255,204,130,0.06) 45%, rgba(255,204,130,0) 75%)`,
        }}
      />
      <AbsoluteFill
        style={{
          opacity: 0.5 * open,
          background: `radial-gradient(ellipse 40% 40% at 50% 50%, rgba(80,160,150,0.12), rgba(0,0,0,0) 70%)`,
          transform: `scale(${1 + 0.05 * Math.sin(t * 0.7)})`,
        }}
      />
      {dust}
      {/* nastro di seta dorato in basso */}
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}} opacity={0.85}>
        <defs>
          <linearGradient id="silk" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={COL.gold} stopOpacity="0" />
            <stop offset="0.35" stopColor={COL.goldHi} stopOpacity="0.7" />
            <stop offset="0.7" stopColor={COL.cream} stopOpacity="0.55" />
            <stop offset="1" stopColor={COL.gold} stopOpacity="0.1" />
          </linearGradient>
        </defs>
        {[0, 1, 2].map((k) => (
          <path
            key={k}
            d={`M ${-60} ${yb + 90 + k * 14} C ${W * 0.3} ${yb + 150 + k * 10}, ${W * 0.62} ${yb + 10 - k * 8}, ${W + 60} ${yb - 120 + k * 18}`}
            fill="none"
            stroke="url(#silk)"
            strokeWidth={k === 0 ? 2 : 1}
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1 - silk}
            opacity={k === 0 ? 0.9 : 0.5}
          />
        ))}
      </svg>
      {/* vignettatura */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 80% 75% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,10,10,0.55) 100%)'}} />
    </AbsoluteFill>
  );
};

export const Movie: React.FC<{vertical: boolean}> = ({vertical}) => {
  const f = useCurrentFrame();
  const L = layout(vertical);
  // camera: lieve push-in continuo
  const cam = 1 + 0.025 * prog(f, 0, S(TM.collapse), Easing.linear) - 0.0 + 0.02 * prog(f, S(TM.settle), S(TM.end) - S(TM.settle), Easing.bezier(0.3, 0, 0.3, 1));
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <Background L={L} f={f} />
      <AbsoluteFill style={{transform: `scale(${cam})`, transformOrigin: `${L.C.x}px ${L.C.y}px`}}>
        <Link L={L} f={f} />
        <Trails L={L} f={f} />
        <OrbitingLogo L={L} f={f} which="lv" />
        <OrbitingLogo L={L} f={f} which="hb" />
        <Bloom L={L} f={f} />
        <Ring L={L} f={f} />
        <Final L={L} f={f} />
        <Claim L={L} f={f} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
