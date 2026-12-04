import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from 'remotion';
import LOGO from './public/logo/meta.json';
import {Abs, Kicker, Line} from './kit';
import {
  CAP_Y, END, FPS, MAG, MAG_D, MAG_L, NAVY, PHOTOS, PLUM, QUOTES, SANS, SERIF, SHOTS, T_LOGO, TEAL, TEAL_D, TEXTS, WHITE, clamp, eBack, eIO, eO3, eO5, inout, lerp, prog,
  type Shot, type Txt,
} from './util';

const useT = () => useCurrentFrame() / FPS;

// ───────────────────────── foto: ritaglio verticale centrato sui volti, Ken Burns
const faceCenter = (key: string, cx?: number): [number, number] => {
  const p = PHOTOS[key];
  if (cx !== undefined) return [cx * p.w, p.h * 0.45];
  if (!p.faces.length) return [p.w / 2, p.h * 0.45];
  // volto principale (il più grande); se altri volti grandi gli stanno vicino, il centro del gruppo
  const fs = [...p.faces].sort((a, b) => b[2] - a[2]);
  const [x0, y0, w0, h0] = fs[0];
  const near = fs.filter(([x, , w]) => w > w0 * 0.6 && Math.abs(x + w / 2 - (x0 + w0 / 2)) < p.h * 0.28);
  const gx = near.reduce((a, [x, , w]) => a + x + w / 2, 0) / near.length;
  return [gx, y0 + h0 / 2];
};

const Photo: React.FC<{s: Shot}> = ({s}) => {
  const f = useCurrentFrame();
  const dur = (s.t1 - s.t0) * FPS;
  const u = clamp(f / dur);
  const key = s.key!;
  const p = PHOTOS[key];
  const [z0, z1] = s.kb ?? [1.04, 1.1];
  const z = lerp(z0, z1, u);
  const src = staticFile(`ph/${key}.jpg`);
  if (s.mode === 'fit') {
    // foto intera (gruppi, sale): incorniciata sopra la stessa foto sfocata
    const fw = 980, fh = (fw * p.h) / p.w;
    return (
      <AbsoluteFill style={{background: PLUM}}>
        <Img src={src} style={{position: 'absolute', left: -540, top: 0, width: 2160, height: 1920, objectFit: 'cover', filter: 'blur(38px) brightness(0.55) saturate(1.2)', transform: `scale(${1.1 + 0.05 * u})`}} />
        <Abs x={540 - fw / 2} y={900 - fh / 2} w={fw} h={fh} style={{borderRadius: 22, overflow: 'hidden', boxShadow: '0 30px 80px rgba(0,0,0,0.5)', border: '5px solid rgba(255,255,255,0.92)', transform: `scale(${z})`}}>
          <Img src={src} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
        </Abs>
      </AbsoluteFill>
    );
  }
  // riempimento: altezza = 1920*z, centro sui volti, piccola deriva orizzontale
  const sc = (1920 * z) / p.h;
  const iw = p.w * sc, ih = 1920 * z;
  const [fx, fy] = faceCenter(key, s.cx);
  const drift = lerp(-18, 18, u) * (s.kb && s.kb[1] < s.kb[0] ? -1 : 1);
  let left = 540 - fx * sc + drift;
  left = Math.min(0, Math.max(1080 - iw, left));
  let top = 1920 * 0.42 - fy * sc;
  top = Math.min(0, Math.max(1920 - ih, top));
  return (
    <AbsoluteFill style={{background: PLUM, overflow: 'hidden'}}>
      <Img src={src} style={{position: 'absolute', left, top, width: iw, height: ih}} />
    </AbsoluteFill>
  );
};

/** due momenti impilati: ogni pannello 1080x952, ritaglio leggero centrato sui volti */
const Panel: React.FC<{k: string; y: number; h: number; u: number; z: number; delay: number; f: number}> = ({k, y, h, u, z, delay, f}) => {
  const p = PHOTOS[k];
  const sc = Math.max(1080 / p.w, h / p.h) * z;
  const iw = p.w * sc, ih = p.h * sc;
  const [fx, fy] = faceCenter(k);
  let left = 540 - fx * sc + lerp(-12, 12, u);
  left = Math.min(0, Math.max(1080 - iw, left));
  let top = h * 0.45 - fy * sc;
  top = Math.min(0, Math.max(h - ih, top));
  const k2 = eO5(clamp((f / FPS - delay) / 0.35));
  return (
    <Abs x={0} y={y} w={1080} h={h} style={{overflow: 'hidden', clipPath: `inset(0 0 0 ${(1 - k2) * 100}%)`}}>
      <Img src={staticFile(`ph/${k}.jpg`)} style={{position: 'absolute', left, top, width: iw, height: ih}} />
    </Abs>
  );
};
const Duo: React.FC<{s: Shot}> = ({s}) => {
  const f = useCurrentFrame();
  const u = clamp(f / ((s.t1 - s.t0) * FPS));
  const [a, b] = s.keys!;
  const H2 = (1920 - 16) / 2;
  return (
    <AbsoluteFill style={{background: PLUM}}>
      <Panel k={a} y={0} h={H2} u={u} z={lerp(1.0, 1.06, u)} delay={0} f={f} />
      <Panel k={b} y={H2 + 16} h={H2} u={1 - u} z={lerp(1.06, 1.0, u)} delay={0.12} f={f} />
    </AbsoluteFill>
  );
};

const Testimonial: React.FC<{s: Shot}> = ({s}) => {
  const f = useCurrentFrame();
  const z = 1.0 + 0.04 * (f / ((s.t1 - s.t0) * FPS));
  return (
    <AbsoluteFill style={{transform: `scale(${z})`}}>
      <OffthreadVideo src={staticFile(`v/t${String(s.clip).padStart(2, '0')}.mp4`)} startFrom={Math.round((s.src ?? 0) * FPS)} muted style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'contrast(1.05) saturate(1.06)'}} />
    </AbsoluteFill>
  );
};

/** cartello di sezione: "1° WEEKEND" sul battere */
const Slam: React.FC<{s: Shot}> = ({s}) => {
  const f = useCurrentFrame();
  const lt = f / FPS;
  const k = eO5(clamp(lt / 0.35));
  return (
    <AbsoluteFill style={{background: `radial-gradient(circle at 50% 45%, ${MAG} 0%, ${MAG_D} 45%, ${PLUM} 100%)`, alignItems: 'center', justifyContent: 'center'}}>
      <div style={{fontFamily: SERIF, fontWeight: 900, fontSize: 380, lineHeight: 1, color: WHITE, transform: `scale(${lerp(1.6, 1, k)})`, opacity: clamp(lt / 0.08)}}>{s.n}</div>
      <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 64, letterSpacing: '0.45em', marginRight: '-0.45em', color: WHITE, marginTop: 10, opacity: clamp((lt - 0.12) / 0.15), transform: `translateY(${(1 - eO3(clamp((lt - 0.1) / 0.3))) * 40}px)`}}>WEEKEND</div>
      <div style={{width: 260 * eO5(clamp((lt - 0.2) / 0.4)), height: 6, background: TEAL, borderRadius: 6, marginTop: 34}} />
    </AbsoluteFill>
  );
};

// ───────────────────────── copertina e logo
const Waves: React.FC<{t: number}> = ({t}) => {
  const w = (ph: number, amp: number) => Math.sin(t * 0.9 + ph) * amp;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
      <defs>
        <linearGradient id="wt" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7CC7CB" />
          <stop offset="1" stopColor={TEAL_D} />
        </linearGradient>
        <linearGradient id="wm" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor={MAG_D} />
          <stop offset="1" stopColor="#D23C98" />
        </linearGradient>
      </defs>
      <path d={`M0 ${1620 + w(0, 18)} C 260 ${1560 + w(1, 30)}, 420 ${1780 + w(2, 26)}, 700 ${1830 + w(3, 20)} S 1000 1900, 1080 1920 L 0 1920 Z`} fill="url(#wt)" opacity={0.95} />
      <path d={`M1080 ${1560 + w(2, 20)} C 900 ${1680 + w(3, 26)}, 760 ${1800 + w(1, 24)}, 420 ${1870 + w(0, 16)} S 120 1920, 60 1920 L 1080 1920 Z`} fill="url(#wm)" opacity={0.95} />
    </svg>
  );
};
const BG = 'linear-gradient(180deg, #FFFFFF 0%, #F6FAFB 60%, #EEF6F7 100%)';

const Cover: React.FC<{s: Shot}> = ({s}) => {
  const t = useCurrentFrame() / FPS;
  const k = eO5(prog(t, 0.05, 0.8));
  const leave = eIO(prog(t, s.t1 - s.t0 - 0.45, s.t1 - s.t0));
  const W0 = 700, H0 = (W0 * 1402) / 1122;
  return (
    <AbsoluteFill style={{background: BG}}>
      <Waves t={t + s.t0} />
      <div style={{opacity: 1 - leave, transform: `scale(${1 - leave * 0.06})`, transformOrigin: '540px 760px'}}>
        <Kicker text="IL PERCORSO DI FORMAZIONE" y={226} k={prog(t, 0.2, 0.8)} color={MAG} />
        <Abs x={540 - W0 / 2} y={300} w={W0} h={H0} style={{borderRadius: 28, overflow: 'hidden', border: '6px solid #fff', boxShadow: '0 40px 90px rgba(15,43,72,0.28)', opacity: clamp(k * 3), transform: `translateY(${(1 - k) * 140}px) scale(${lerp(0.86, 1, k)}) rotate(${(1 - k) * -3}deg)`}}>
          <Img src={staticFile('copertina.webp')} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1 + 0.035 * clamp(t / 3)})`}} />
          <Abs x={-400 + 1600 * eIO(prog(t, 0.5, 1.5))} y={-200} w={220} h={1400} style={{background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.45), rgba(255,255,255,0))', transform: 'rotate(18deg)'}} />
        </Abs>
        <Abs x={0} y={1300} w={1080} style={{textAlign: 'center', fontFamily: SERIF, fontWeight: 700, fontStyle: 'italic', fontSize: 50, color: NAVY, opacity: clamp((t - 0.7) * 3), transform: `translateY(${(1 - eO3(prog(t, 0.7, 1.2))) * 24}px)`}}>
          Grazie a chi ha scelto di <span style={{color: MAG}}>guidare</span>.
        </Abs>
      </div>
    </AbsoluteFill>
  );
};

const LOGO_W = 880;
const LS = LOGO_W / LOGO.W;
const LX = 540 - ((LOGO.P.x0 + LOGO.O.x1) / 2) * LS;
const LY = 860 - ((LOGO.P.y0 + LOGO.tag.y1) / 2) * LS;
const Layer: React.FC<{name: string; style?: React.CSSProperties}> = ({name, style}) => (
  <Img src={staticFile(`logo/${name}.png`)} style={{position: 'absolute', left: 0, top: 0, width: LOGO.W * LS, height: LOGO.H * LS, ...style}} />
);
const EndCard: React.FC<{s: Shot}> = ({s}) => {
  const t = useCurrentFrame() / FPS + s.t0;
  const L = T_LOGO;
  const iris = eO5(prog(t, L - 0.32, L + 0.35));
  const [qx, qy] = LOGO.Qc;
  const monoS = lerp(1.25, 1, eO5(prog(t, L - 0.32, L + 0.6)));
  const letters = ['U', 'A', 'T1', 'T2', 'R', 'O'] as const;
  const tag = eIO(prog(t, L + 0.55, L + 1.25));
  const url = prog(t, L + 1.1, L + 1.7);
  const drift = 1 + 0.025 * prog(t, L, L + 4.5);
  const glint = prog(t, L + 1.0, L + 1.7);
  const fade = prog(t, END - 0.5, END);
  return (
    <AbsoluteFill style={{background: BG}}>
      <Waves t={t} />
      <Abs x={0} y={0} w={1080} h={1920} style={{transform: `scale(${drift})`, transformOrigin: '540px 900px'}}>
        <Abs x={LX} y={LY} w={LOGO.W * LS} h={LOGO.H * LS}>
          <div style={{position: 'absolute', inset: 0, clipPath: `circle(${iris * 900}px at ${qx * LS}px ${qy * LS}px)`, transform: `scale(${monoS})`, transformOrigin: `${qx * LS}px ${qy * LS}px`}}>
            <Layer name="P" />
            <Layer name="Q" />
            <div style={{position: 'absolute', inset: 0, WebkitMaskImage: `url(${staticFile('logo/Q.png')})`, WebkitMaskSize: '100% 100%'}}>
              <div style={{position: 'absolute', left: lerp(40, 300, glint) * LS * 1.7, top: 0, width: 70, height: LOGO.H * LS, background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.75), rgba(255,255,255,0))', transform: 'skewX(-20deg)', opacity: glint > 0 && glint < 1 ? 1 : 0}} />
            </div>
          </div>
          {letters.map((n, i) => {
            const p = prog(t, L + 0.02 + i * 0.06, L + 0.5 + i * 0.06);
            return <Layer key={n} name={n} style={{opacity: clamp(p * 2.5), transform: `translateY(${(1 - eO5(p)) * 46}px)`, filter: `blur(${(1 - eO3(p)) * 6}px)`}} />;
          })}
          <Layer name="tag" style={{clipPath: `inset(0 ${(1 - tag) * 100}% 0 0)`}} />
        </Abs>
        <Abs x={0} y={1080} w={1080} style={{display: 'flex', justifyContent: 'center', opacity: clamp(url * 2)}}>
          <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 40, letterSpacing: '0.16em', color: NAVY, display: 'flex', alignItems: 'center', gap: 18}}>
            <div style={{width: 48 * eO5(url), height: 3, background: TEAL}} />
            PQUATTRO.IT
            <div style={{width: 48 * eO5(url), height: 3, background: TEAL}} />
          </div>
        </Abs>
      </Abs>
      <AbsoluteFill style={{background: WHITE, opacity: fade}} />
    </AbsoluteFill>
  );
};

const ShotView: React.FC<{s: Shot}> = ({s}) => {
  if (s.kind === 'ph') return <Photo s={s} />;
  if (s.kind === 'duo') return <Duo s={s} />;
  if (s.kind === 'vid') return <Testimonial s={s} />;
  if (s.kind === 'slam') return <Slam s={s} />;
  if (s.kind === 'cover') return <Cover s={s} />;
  return <EndCard s={s} />;
};

const Shots: React.FC = () => (
  <>
    {SHOTS.map((s, i) => {
      const from = Math.round(s.t0 * FPS);
      const to = Math.round(s.t1 * FPS);
      return (
        <Sequence key={i} from={from} durationInFrames={to - from} layout="none">
          <ShotView s={s} />
        </Sequence>
      );
    })}
  </>
);

// ───────────────────────── testi
const Texts: React.FC<{t: number}> = ({t}) => (
  <>
    {TEXTS.filter((x) => t >= x.t0 - 0.05 && t < x.t1 + 0.05).map((x, i) => (
      <TextItem key={i} x={x} t={t} />
    ))}
  </>
);

const TextItem: React.FC<{x: Txt; t: number}> = ({x, t}) => {
  const out = eIO(prog(t, x.t1 - 0.3, x.t1));
  if (x.kind === 'title') {
    const a = x.t0;
    const dim = inout(t, a - 0.6, x.t1 + 0.4, 0.8, 0.8);
    return (
      <>
        <AbsoluteFill style={{background: `rgba(20,8,18,${0.42 * dim})`}} />
        <div style={{opacity: 1 - out, transform: `translateY(${-out * 30}px)`}}>
          <Kicker text="PQUATTRO · IL PERCORSO" y={700} k={prog(t, a, a + 0.6)} color={WHITE} />
          <Line toks={['Da', 'Titolare', 'di', 'farmacia', 'a'].map((w, i) => ({w, t: a + 0.5 + i * 0.12}))} t={t} y={760} size={66} weight={700} color={WHITE} />
          <Line toks={['LEADER'].map((w) => ({w, t: a + 1.4}))} t={t} y={850} size={150} color={MAG_L} />
          <Line toks={['CHE', 'ISPIRA'].map((w, i) => ({w, t: a + 1.7 + i * 0.15}))} t={t} y={1010} size={150} color={MAG_L} />
        </div>
      </>
    );
  }
  if (x.kind === 'kicker') {
    const k = eBack(prog(t, x.t0, x.t0 + 0.4), 2);
    return (
      <Abs x={0} y={250} w={1080} style={{display: 'flex', justifyContent: 'center', opacity: clamp(prog(t, x.t0, x.t0 + 0.15)) * (1 - out)}}>
        <div style={{padding: '16px 40px', borderRadius: 60, background: 'rgba(255,255,255,0.95)', boxShadow: '0 14px 34px rgba(0,0,0,0.25)', fontFamily: SANS, fontWeight: 800, fontSize: 36, letterSpacing: '0.14em', color: NAVY, transform: `scale(${lerp(0.6, 1, k)})`, borderBottom: `5px solid ${MAG}`}}>{x.text}</div>
      </Abs>
    );
  }
  if (x.kind === 'words') {
    const ws = x.words ?? [];
    return (
      <Abs x={0} y={1180} w={1080} style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, opacity: 1 - out}}>
        {ws.map((w, i) => {
          const k = prog(t, x.t0 + i * 0.5, x.t0 + i * 0.5 + 0.25);
          return (
            <div key={i} style={{fontFamily: SERIF, fontWeight: 900, fontSize: 118, lineHeight: 1.05, color: i === ws.length - 1 ? MAG_L : WHITE, opacity: clamp(k * 3), transform: `scale(${lerp(1.5, 1, eO5(k))})`, textShadow: '0 8px 30px rgba(0,0,0,0.55)'}}>{w}</div>
          );
        })}
      </Abs>
    );
  }
  if (x.kind === 'quote') {
    const k = eO5(prog(t, x.t0, x.t0 + 0.5));
    return (
      <Abs x={70} y={1270} w={940} style={{padding: '34px 40px', borderRadius: 30, background: 'rgba(20,8,18,0.72)', borderLeft: `8px solid ${MAG}`, opacity: k * (1 - out), transform: `translateY(${(1 - k) * 40}px)`}}>
        <div style={{fontFamily: SERIF, fontWeight: 700, fontStyle: 'italic', fontSize: 56, lineHeight: 1.22, color: WHITE}}>“{x.text}”</div>
      </Abs>
    );
  }
  // big
  const k = eO5(prog(t, x.t0, x.t0 + 0.6));
  return (
    <Abs x={0} y={230} w={1080} style={{textAlign: 'center', opacity: k * (1 - out), transform: `scale(${lerp(1.3, 1, k)})`}}>
      <div style={{fontFamily: SERIF, fontWeight: 900, fontStyle: 'italic', fontSize: 132, color: WHITE, textShadow: '0 10px 40px rgba(0,0,0,0.6)'}}>{x.text}</div>
    </Abs>
  );
};

// ───────────────────────── sottotitoli delle testimonianze
const KEY = new Set(['spirito', 'scavare', 'casa', 'rete', 'soli', 'sola', 'coach', 'viaggio', 'grazie', 'passi', 'strada', 'facciamo', 'amici', 'compagni', 'importante']);
const FUNC = new Set(['a', 'e', 'di', 'da', 'la', 'le', 'il', 'i', 'un', 'una', 'che', 'in', 'per', 'ma', 'mi', 'non', 'ai', 'del', 'mio', 'miei', 'ce']);
const bare = (w: string) => w.toLowerCase().replace(/[^a-zàèéìòù0-9’]/g, '');
type W = {w: string; t: number; te: number};
const CHUNKS: {ws: W[]; t0: number; t1: number}[] = QUOTES.flatMap((q) => {
  const ws = (q as unknown as {words: W[]}).words;
  const out: W[][] = [];
  let cur: W[] = [];
  ws.forEach((w, i) => {
    cur.push(w);
    const next = ws[i + 1];
    const len = cur.map((x) => x.w).join(' ').length;
    const punct = /[.,?!]$/.test(w.w);
    if (!next || punct || len >= 16 || cur.length >= 4) {
      if (next && !punct && cur.length > 1 && FUNC.has(bare(w.w))) {
        cur.pop();
        out.push(cur);
        cur = [w];
      } else {
        out.push(cur);
        cur = [];
      }
    }
  });
  if (cur.length) out.push(cur);
  return out.map((c, i) => ({ws: c, t0: c[0].t - 0.05, t1: Math.min(out[i + 1] ? out[i + 1][0].t - 0.03 : q.t1, q.t1)}));
});

const Captions: React.FC<{t: number}> = ({t}) => {
  const c = CHUNKS.find((x) => t >= x.t0 && t < x.t1);
  if (!c) return null;
  const fade = clamp((c.t1 - t) / 0.08);
  return (
    <Abs x={60} y={CAP_Y} w={960} style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 16, rowGap: 6, opacity: fade}}>
      {c.ws.map((w, i) => {
        const p = prog(t, w.t - 0.06, w.t + 0.16);
        const key = KEY.has(bare(w.w));
        const hk = eO5(prog(t, w.t - 0.02, w.t + 0.2));
        return (
          <div key={i} style={{position: 'relative', opacity: clamp(p * 3), transform: `translateY(${(1 - eO3(p)) * 22}px) scale(${lerp(0.86, 1, eBack(clamp(p), 2.4))})`}}>
            {key && <div style={{position: 'absolute', left: -10, right: -10, top: 2, bottom: 0, borderRadius: 12, background: MAG, transform: `scaleX(${hk})`, transformOrigin: '0 50%'}} />}
            <div style={{position: 'relative', fontFamily: SANS, fontWeight: 800, fontSize: 60, lineHeight: '76px', color: WHITE, textShadow: key ? 'none' : '0 3px 14px rgba(0,0,0,0.6), 0 1px 3px rgba(0,0,0,0.5)'}}>{w.w.replace(/[.,]$/, '').replace(/\.\.\.$/, '…')}</div>
          </div>
        );
      })}
    </Abs>
  );
};

/** velo scuro in basso quando parla qualcuno (leggibilità) */
const Wash: React.FC<{t: number}> = ({t}) => {
  const k = Math.max(0, ...QUOTES.map((q) => inout(t, q.t0 - 0.2, q.t1 + 0.2, 0.3, 0.3)));
  return <Abs x={0} y={1100} w={1080} h={820} style={{background: 'linear-gradient(180deg, rgba(14,8,16,0) 0%, rgba(14,8,16,0.62) 55%, rgba(14,8,16,0.75) 100%)', opacity: k}} />;
};

/** lampo bianco sui cambi di sezione */
const Flash: React.FC<{t: number}> = ({t}) => {
  const hits = [18, 82, 111];
  const k = Math.max(0, ...hits.map((h) => 1 - Math.abs(t - h) / 0.12));
  return <AbsoluteFill style={{background: WHITE, opacity: 0.55 * k, pointerEvents: 'none'}} />;
};

export const Movie: React.FC<{debug?: boolean}> = () => {
  const t = useT();
  return (
    <AbsoluteFill style={{background: PLUM}}>
      <Shots />
      {t < 111 && <Wash t={t} />}
      {t < 111 && <Texts t={t} />}
      {t < 111 && <Captions t={t} />}
      <Flash t={t} />
    </AbsoluteFill>
  );
};
