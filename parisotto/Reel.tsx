import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  OffthreadVideo,
  Sequence,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import data from './data.json';
import {LOGO} from './logo_paths';
import {C, F, FPS, H, HOOK, OUTRO, Q_OFFSET, W} from './theme';

type Word = {w: string; s: number; e: number};
const WORDS = data.words as Word[];
const A = data.anchors as Record<string, number>;
const DOC = data.duration as number;
const OUT0 = HOOK + DOC;
export const TOTAL = OUT0 + OUTRO;

// ---------- helpers ----------
const ez = Easing.bezier(0.22, 1, 0.36, 1);
const ezIn = Easing.bezier(0.55, 0, 0.75, 0.2);
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const lin = (t: number, a: number, b: number, from = 0, to = 1, e = ez) =>
  interpolate(t, [a, b], [from, to], {...clamp, easing: e});
// finestra con ingresso/uscita
const win = (t: number, a: number, b: number, fi = 0.35, fo = 0.3) =>
  Math.min(lin(t, a, a + fi), 1 - lin(t, b - fo, b, 0, 1, ezIn));
const useSec = () => useCurrentFrame() / FPS;

// ---------- elementi base ----------
const Chip: React.FC<{children: React.ReactNode; color?: string; size?: number; style?: React.CSSProperties}> = ({
  children,
  color = C.blue,
  size = 30,
  style,
}) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 14,
      padding: `${size * 0.42}px ${size * 0.9}px`,
      borderRadius: 999,
      background: 'rgba(6,14,30,0.62)',
      border: `2px solid ${color}`,
      boxShadow: `0 0 28px ${color}55, inset 0 0 18px ${color}22`,
      backdropFilter: 'blur(14px)',
      color: C.white,
      fontFamily: F.body,
      fontWeight: 900,
      fontSize: size,
      letterSpacing: size * 0.16,
      textTransform: 'uppercase',
      ...style,
    }}
  >
    <span style={{width: size * 0.42, height: size * 0.42, borderRadius: 99, background: color, boxShadow: `0 0 14px ${color}`}} />
    {children}
  </div>
);

const Glass: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <div
    style={{
      position: 'relative',
      padding: '44px 52px',
      borderRadius: 34,
      background: 'linear-gradient(160deg, rgba(13,27,54,0.86), rgba(6,14,30,0.78))',
      border: '1.5px solid rgba(255,255,255,0.14)',
      boxShadow: '0 30px 80px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.12)',
      backdropFilter: 'blur(22px)',
      overflow: 'hidden',
      ...style,
    }}
  >
    <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: 8, background: `linear-gradient(${C.blue}, ${C.teal})`}} />
    {children}
  </div>
);

// carta che entra in 3D (leggero tilt prospettico)
const Card3D: React.FC<{t: number; a: number; b: number; y?: number; children: React.ReactNode}> = ({t, a, b, y, children}) => {
  const o = win(t, a, b, 0.45, 0.32);
  if (o <= 0) return null;
  const k = lin(t, a, a + 0.6);
  const out = lin(t, b - 0.32, b, 0, 1, ezIn);
  return (
    <div
      style={{
        position: 'absolute',
        left: 70,
        right: 70,
        top: y ?? safeTop(a, b),
        perspective: 1400,
        opacity: o,
      }}
    >
      <div
        style={{
          transform: `rotateX(${(1 - k) * 28 - out * 12}deg) rotateY(${(1 - k) * -14}deg) translateY(${(1 - k) * 60 + out * -30}px) scale(${0.92 + k * 0.08})`,
          transformOrigin: '50% 100%',
          filter: `blur(${(1 - k) * 8 + out * 6}px)`,
        }}
      >
        {children}
      </div>
    </div>
  );
};

const Reveal: React.FC<{t: number; at: number; children: React.ReactNode; style?: React.CSSProperties; dy?: number}> = ({
  t,
  at,
  children,
  style,
  dy = 26,
}) => {
  const k = lin(t, at, at + 0.38);
  return (
    <div style={{opacity: k, transform: `translateY(${(1 - k) * dy}px)`, filter: `blur(${(1 - k) * 6}px)`, ...style}}>{children}</div>
  );
};

const Check: React.FC<{t: number; at: number; label: string}> = ({t, at, label}) => {
  const k = lin(t, at, at + 0.4);
  const d = lin(t, at + 0.1, at + 0.55);
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 26, opacity: k, transform: `translateX(${(1 - k) * -30}px)`, marginTop: 22}}>
      <svg width="62" height="62" viewBox="0 0 62 62">
        <circle cx="31" cy="31" r="28" fill="none" stroke={C.teal} strokeWidth="4" opacity={0.9} />
        <path d="M18 32 L27 41 L45 22" fill="none" stroke={C.white} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"
          strokeDasharray="44" strokeDashoffset={44 * (1 - d)} />
      </svg>
      <span style={{fontFamily: F.head, fontWeight: 700, fontSize: 52, color: C.white}}>{label}</span>
    </div>
  );
};

// ---------- HOOK: domanda AI su spina 3D ----------
const QWORDS = data.q as {w: string; s: number}[];
const QEnv = data.qEnv as number[];

const QWord: React.FC<{t: number; i: number; style?: React.CSSProperties}> = ({t, i, style}) => {
  const at = QWORDS[i].s + Q_OFFSET - 0.06;
  const k = lin(t, at, at + 0.32);
  return (
    <span style={{display: 'inline-block', opacity: k, transform: `translateY(${(1 - k) * 34}px) scale(${0.94 + 0.06 * k})`, filter: `blur(${(1 - k) * 10}px)`, marginRight: '0.26em', ...style}}>
      {QWORDS[i].w}
    </span>
  );
};

const Wave: React.FC<{t: number}> = ({t}) => {
  const fi = Math.floor((t - Q_OFFSET) * FPS);
  const v = fi >= 0 && fi < QEnv.length ? QEnv[fi] : 0;
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 6, height: 44}}>
      {Array.from({length: 13}).map((_, i) => {
        const m = 0.35 + 0.65 * Math.abs(Math.sin(i * 1.7 + t * 9));
        const h = 6 + 38 * v * m * (1 - Math.abs(i - 6) / 9);
        return <div key={i} style={{width: 6, height: h, borderRadius: 3, background: i % 3 === 0 ? C.teal : C.blue}} />;
      })}
    </div>
  );
};

const Hook: React.FC = () => {
  const t = useSec();
  const ph = (a: number, b: number) => win(t, a, b, 0.01, 0.22);
  const P2 = QWORDS[5].s + Q_OFFSET - 0.2; // "Ma tutti mi dicono"
  const P3 = QWORDS[14].s + Q_OFFSET - 0.2; // "È davvero così"
  const hit = QWORDS[17].s + Q_OFFSET; // "PERICOLOSO?"
  const shake = t > hit && t < hit + 0.44 ? Math.sin(t * 90) * (hit + 0.44 - t) * 14 : 0;
  const pericolo = lin(t, QWORDS[17].s + Q_OFFSET - 0.05, QWORDS[17].s + Q_OFFSET + 0.35);
  return (
    <AbsoluteFill style={{background: C.night}}>
      <AbsoluteFill style={{transform: `scale(${1.08 + t * 0.012}) translateY(${-t * 4}px)`}}>
        <OffthreadVideo src={staticFile('spine.mp4')} muted style={{width: W, height: H, objectFit: 'cover', opacity: 0.92}} />
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 70% 55% at 50% 52%, rgba(6,14,30,0.15), rgba(6,14,30,0.88))'}} />
      <AbsoluteFill style={{background: 'linear-gradient(rgba(6,14,30,0.55), rgba(6,14,30,0) 30%, rgba(6,14,30,0) 60%, rgba(6,14,30,0.7))'}} />
      {/* pill */}
      <div style={{position: 'absolute', top: 300, width: W, display: 'flex', justifyContent: 'center', opacity: lin(t, 0.05, 0.5)}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 22, padding: '16px 34px', borderRadius: 99, background: 'rgba(6,14,30,0.55)', border: `2px solid ${C.blue}88`, backdropFilter: 'blur(12px)'}}>
          <Wave t={t} />
          <span style={{fontFamily: F.body, fontWeight: 900, fontSize: 28, letterSpacing: 6, color: C.white}}>LA DOMANDA</span>
        </div>
      </div>
      <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', padding: '0 80px', textAlign: 'center', transform: `translateX(${shake}px)`}}>
        {ph(0, P2) > 0 && (
          <div style={{opacity: ph(0, P2), position: 'absolute'}}>
            <div style={{fontFamily: F.body, fontStyle: 'italic', fontWeight: 400, fontSize: 64, color: C.ice}}><QWord t={t} i={0} /></div>
            <div style={{fontFamily: F.head, fontWeight: 900, fontSize: 104, lineHeight: 1.05, color: C.white, marginTop: 18}}>
              <QWord t={t} i={1} />
              <QWord t={t} i={2} />
              <br />
              <QWord t={t} i={3} />
              <QWord t={t} i={4} style={{color: C.blue}} />
            </div>
          </div>
        )}
        {ph(P2, P3) > 0 && (
          <div style={{opacity: ph(P2, P3), position: 'absolute'}}>
            <div style={{fontFamily: F.body, fontWeight: 400, fontSize: 60, color: C.ice}}>
              <QWord t={t} i={5} />
              <QWord t={t} i={6} />
              <QWord t={t} i={7} />
              <QWord t={t} i={8} />
            </div>
            <div style={{fontFamily: F.head, fontStyle: 'italic', fontWeight: 900, fontSize: 112, lineHeight: 1.04, color: C.white, marginTop: 26}}>
              <QWord t={t} i={9} style={{color: C.blue}} />
              <QWord t={t} i={10} />
              <br />
              <QWord t={t} i={11} />
              <QWord t={t} i={12} />
              <br />
              <QWord t={t} i={13} style={{color: C.blue}} />
            </div>
          </div>
        )}
        {ph(P3, HOOK + 0.2) > 0 && (
          <div style={{opacity: ph(P3, HOOK + 0.2), position: 'absolute'}}>
            <div style={{fontFamily: F.head, fontWeight: 700, fontSize: 84, color: C.white}}>
              <QWord t={t} i={14} />
              <QWord t={t} i={15} />
              <QWord t={t} i={16} />
            </div>
            <div
              style={{
                fontFamily: F.head,
                fontWeight: 900,
                fontSize: 148,
                letterSpacing: -2,
                color: C.blue,
                marginTop: 10,
                opacity: pericolo,
                transform: `scale(${1.35 - 0.35 * pericolo})`,
                filter: `blur(${(1 - pericolo) * 12}px)`,
                textShadow: `0 0 ${40 * pericolo}px ${C.blue}aa`,
              }}
            >
              PERICOLOSO?
            </div>
          </div>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- GIRATO DOTTORE ----------
const CUTS = data.cuts as number[];
// zoom ancorato in basso: il punch-in fa SALIRE il volto, lasciando spazio alle grafiche sotto il mento
const ZOOM = [1.08, 1.16, 1.1, 1.19];
const pieceAt = (d: number) => {
  let i = 0;
  while (i + 1 < CUTS.length && CUTS[i + 1] <= d) i++;
  return i;
};
const zoomAt = (d: number) => {
  const i = pieceAt(d);
  const p0 = CUTS[i];
  let z = ZOOM[i % ZOOM.length];
  if (p0 <= A.quote_a + 0.2 && A.quote_a + 0.2 < (CUTS[i + 1] ?? 1e9)) z = 1.22; // "non ti far toccare la schiena"
  z += (d - p0) * 0.004;
  return z * (1.22 - 0.22 * lin(d, 0, 0.45));
};
// FACE-SAFE: mento a schermo (da face detection su doc.mp4) -> le grafiche partono sempre sotto
const CHIN = data.chin as number[];
const chinAt = (d: number) => {
  const raw = CHIN[Math.min(CHIN.length - 1, Math.max(0, Math.floor((d * FPS) / 2)))];
  return H - (H - raw) * zoomAt(d);
};
const safeTop = (a: number, b: number, gap = 44) => {
  let m = 0;
  for (let d = a - 0.4; d <= b + 0.4; d += 1 / 15) m = Math.max(m, chinAt(d));
  return Math.round(m + gap);
};

const BROLL: {src: string; a: number; b: number; origin: string; z: number}[] = [
  {src: 'micro.mp4', a: A.micro_a - 0.08, b: A.robot_a - 0.08, origin: '50% 55%', z: 1.08},
  {src: 'robot.mp4', a: A.robot_a - 0.08, b: A.mri_a - 0.08, origin: '50% 18%', z: 1.3},
  {src: 'mri.mp4', a: A.mri_a - 0.08, b: A.mri_b, origin: '50% 70%', z: 1.22},
];

const Doctor: React.FC = () => {
  const d = useSec(); // tempo nel girato tagliato
  const z = zoomAt(d);
  const inK = lin(d, 0, 0.45);
  const past = win(d, A.past_a - 0.15, A.past_b, 0.5, 0.5); // "trent'anni fa" in bianco e nero
  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          transform: `scale(${z})`,
          transformOrigin: '50% 100%',
          filter: `blur(${(1 - inK) * 14}px) grayscale(${past * 0.9}) sepia(${past * 0.18}) contrast(${1 + past * 0.08})`,
        }}
      >
        <OffthreadVideo src={staticFile('doc.mp4')} muted style={{width: W, height: H}} />
      </AbsoluteFill>
      {/* vignetta brand */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 40%, rgba(0,0,0,0) 55%, rgba(6,14,30,0.55))'}} />
      <AbsoluteFill style={{background: 'linear-gradient(rgba(6,14,30,0) 55%, rgba(6,14,30,0.55))'}} />
      {BROLL.map((b) => {
        const o = win(d, b.a, b.b, 0.22, 0.2);
        if (o <= 0) return null;
        const k = lin(d, b.a, b.a + 0.5);
        const u = (d - b.a) / (b.b - b.a);
        return (
          <AbsoluteFill key={b.src} style={{opacity: o}}>
            <Sequence from={Math.round(b.a * FPS)} layout="none">
              <AbsoluteFill style={{transform: `scale(${b.z * (1.12 - 0.12 * k) + u * 0.04})`, transformOrigin: b.origin, filter: `blur(${(1 - k) * 10}px)`}}>
                <OffthreadVideo src={staticFile(b.src)} muted style={{width: W, height: H, objectFit: 'cover'}} />
              </AbsoluteFill>
            </Sequence>
            <AbsoluteFill style={{background: 'linear-gradient(rgba(6,14,30,0.35), rgba(6,14,30,0) 30%, rgba(6,14,30,0) 55%, rgba(6,14,30,0.6))'}} />
          </AbsoluteFill>
        );
      })}
      {/* flash di ingresso */}
      <AbsoluteFill style={{background: C.ice, opacity: 0.85 * (1 - lin(d, 0, 0.28))}} />
    </AbsoluteFill>
  );
};

// ---------- GRAFICHE SUL PARLATO ----------
const BigStatement: React.FC<{d: number; a: number; b: number; l1: string; l2: string; at2: number}> = ({d, a, b, l1, l2, at2}) => {
  const o = win(d, a, b, 0.3, 0.3);
  if (o <= 0) return null;
  return (
    <AbsoluteFill style={{opacity: o}}>
      <AbsoluteFill style={{background: 'linear-gradient(rgba(6,14,30,0) 35%, rgba(6,14,30,0.78) 62%, rgba(6,14,30,0.9))'}} />
      <div style={{position: 'absolute', top: Math.max(1060, safeTop(a, b)), left: 70, right: 70, textAlign: 'center'}}>
        <Reveal t={d} at={a + 0.05}>
          <div style={{fontFamily: F.head, fontWeight: 700, fontSize: 76, color: C.white, lineHeight: 1.1, whiteSpace: 'pre-line'}}>{l1}</div>
        </Reveal>
        <Reveal t={d} at={at2}>
          <div style={{fontFamily: F.head, fontWeight: 900, fontSize: 104, color: C.blue, lineHeight: 1.08, marginTop: 10, textShadow: `0 0 40px ${C.blue}66`}}>{l2}</div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

const Overlays: React.FC = () => {
  const d = useSec();
  // contatore 500
  const n = Math.round(lin(d, A.cnt_a + 0.35, A.n500 + 0.2, 0, 500, Easing.out(Easing.cubic)));
  const strike = lin(d, A.strike, A.strike + 0.45);
  const stamp = lin(d, A.stamp, A.stamp + 0.28, 0, 1, Easing.out(Easing.back(2)));
  const thirty = Math.round(lin(d, A.thirty - 0.05, A.thirty + 0.55, 0, 30, Easing.out(Easing.cubic)));
  return (
    <AbsoluteFill>
      {/* lower third */}
      {win(d, 0.55, 5.6, 0.5, 0.4) > 0 && (
        <div style={{position: 'absolute', left: 60, top: Math.max(980, safeTop(0.55, 5.6)), opacity: win(d, 0.55, 5.6, 0.5, 0.4)}}>
          <div style={{display: 'flex', alignItems: 'stretch', gap: 0, transform: `translateX(${(1 - lin(d, 0.55, 1.2)) * -60}px)`}}>
            <div style={{width: 10, background: C.blue, borderRadius: 4, transform: `scaleY(${lin(d, 0.55, 0.95)})`}} />
            <div style={{padding: '20px 34px', background: 'rgba(6,14,30,0.72)', backdropFilter: 'blur(16px)', borderRadius: '0 22px 22px 0', clipPath: `inset(0 ${(1 - lin(d, 0.7, 1.3)) * 100}% 0 0)`}}>
              <div style={{fontFamily: F.head, fontWeight: 700, fontSize: 52, color: C.white}}>Dott. Riccardo Parisotto</div>
              <div style={{fontFamily: F.body, fontWeight: 700, fontSize: 30, letterSpacing: 5, color: C.blue, marginTop: 6}}>NEUROCHIRURGO · CHIRURGO VERTEBRALE</div>
            </div>
          </div>
        </div>
      )}

      {/* 30 anni fa */}
      <Card3D t={d} a={A.past_a} b={A.past_b}>
        <Glass>
          <div style={{display: 'flex', alignItems: 'center', gap: 34}}>
            <div style={{fontFamily: F.head, fontWeight: 900, fontSize: 170, lineHeight: 0.9, color: C.white}}>{thirty}</div>
            <div>
              <div style={{fontFamily: F.body, fontWeight: 900, fontSize: 40, letterSpacing: 8, color: C.blue}}>ANNI FA</div>
              <div style={{fontFamily: F.body, fontSize: 30, color: '#B9C6DA', marginTop: 8}}>la chirurgia vertebrale era…</div>
            </div>
          </div>
          <Reveal t={d} at={A.limitati - 0.1}>
            <div style={{fontFamily: F.head, fontWeight: 700, fontSize: 50, color: C.white, marginTop: 26}}>— Interventi limitati</div>
          </Reveal>
          <Reveal t={d} at={A.complicanze - 0.12}>
            <div style={{fontFamily: F.head, fontWeight: 700, fontSize: 50, color: C.white, marginTop: 10}}>— Non poche complicanze</div>
          </Reveal>
        </Glass>
      </Card3D>

      {/* luogo comune + barrato */}
      <Card3D t={d} a={A.quote_a} b={A.quote_b}>
        <Glass style={{textAlign: 'center'}}>
          <div style={{fontFamily: F.body, fontWeight: 900, fontSize: 30, letterSpacing: 8, color: '#9FB0C8'}}>IL LUOGO COMUNE</div>
          <div style={{position: 'relative', display: 'inline-block', marginTop: 18}}>
            <div style={{fontFamily: F.head, fontStyle: 'italic', fontWeight: 900, fontSize: 84, lineHeight: 1.08, color: C.white, opacity: 1 - strike * 0.45}}>
              «Non farti toccare
              <br />
              la schiena»
            </div>
            <div style={{position: 'absolute', left: -12, right: -12, top: '52%', height: 10, borderRadius: 6, background: C.red, transformOrigin: 'left', transform: `scaleX(${strike}) rotate(-4deg)`, boxShadow: `0 0 18px ${C.red}`}} />
          </div>
          {stamp > 0 && (
            <div style={{marginTop: 26, display: 'flex', justifyContent: 'center', opacity: Math.min(1, stamp), transform: `scale(${0.6 + 0.4 * stamp}) rotate(${-3 * stamp}deg)`}}>
              <Chip color={C.teal} size={34}>Oggi non è più vero</Chip>
            </div>
          )}
        </Glass>
      </Card3D>

      {/* ultimi 15 anni */}
      {win(d, A.anni_a - 0.05, A.micro_a - 0.1, 0.35, 0.25) > 0 && (
        <div style={{position: 'absolute', top: Math.max(1080, safeTop(A.anni_a, A.micro_a)), width: W, display: 'flex', justifyContent: 'center', opacity: win(d, A.anni_a - 0.05, A.micro_a - 0.1, 0.35, 0.25), transform: `scale(${0.9 + 0.1 * lin(d, A.anni_a - 0.05, A.anni_a + 0.35)})`}}>
          <Chip size={38}>Ultimi 15 anni: passi avanti</Chip>
        </div>
      )}

      {/* label b-roll */}
      {[
        {a: A.micro_a, b: A.robot_a - 0.12, t1: 'Microchirurgia', t2: 'Tecniche mini-invasive'},
        {a: A.robot_a, b: A.mri_a - 0.12, t1: 'Supporto robotico', t2: 'Navigazione e tecnologia'},
        {a: A.mri_a, b: A.mri_b - 0.05, t1: 'Imaging avanzato', t2: 'Diagnosi più precise'},
      ].map((l) =>
        win(d, l.a, l.b, 0.3, 0.2) > 0 ? (
          <div key={l.t1} style={{position: 'absolute', top: 250, left: 70, opacity: win(d, l.a, l.b, 0.3, 0.2)}}>
            <Chip size={36}>{l.t1}</Chip>
            <Reveal t={d} at={l.a + 0.25}>
              <div style={{fontFamily: F.head, fontWeight: 700, fontSize: 46, color: C.white, marginTop: 18, marginLeft: 8, textShadow: '0 4px 20px rgba(0,0,0,0.6)'}}>{l.t2}</div>
            </Reveal>
          </div>
        ) : null
      )}

      <BigStatement d={d} a={A.risk_a} b={A.risk_b} l1={"Oggi non è più\ncome una volta"} l2="così rischiosa." at2={A.risk2 - 0.08} />

      {/* obiettivo */}
      <Card3D t={d} a={A.obj_a} b={A.obj_b}>
        <Glass>
          <div style={{fontFamily: F.body, fontWeight: 900, fontSize: 32, letterSpacing: 8, color: C.blue}}>L'OBIETTIVO</div>
          <Reveal t={d} at={A.sistemare - 0.12}>
            <div style={{fontFamily: F.head, fontWeight: 900, fontSize: 70, color: C.white, marginTop: 10, lineHeight: 1.05}}>Sistemare la colonna</div>
          </Reveal>
          <Check t={d} at={A.dolore - 0.08} label="Meno dolore" />
          <Check t={d} at={A.vita - 0.1} label="Qualità di vita migliore" />
        </Glass>
      </Card3D>

      {win(d, A.alta - 0.1, A.alta_b, 0.25, 0.25) > 0 && (
        <div style={{position: 'absolute', top: Math.max(1080, safeTop(A.alta, A.alta_b)), width: W, display: 'flex', justifyContent: 'center', opacity: win(d, A.alta - 0.1, A.alta_b, 0.25, 0.25), transform: `scale(${1.15 - 0.15 * lin(d, A.alta - 0.1, A.alta + 0.25)})`}}>
          <Chip size={40} color={C.teal}>Alta complessità</Chip>
        </div>
      )}

      {/* 500 interventi */}
      <Card3D t={d} a={A.cnt_a} b={A.cnt_b}>
        <Glass style={{textAlign: 'center'}}>
          <div style={{fontFamily: F.body, fontWeight: 900, fontSize: 32, letterSpacing: 8, color: '#9FB0C8'}}>ALMENO</div>
          <div style={{fontFamily: F.head, fontWeight: 900, fontSize: 230, lineHeight: 1, color: C.white, textShadow: `0 0 50px ${C.blue}77`}}>
            {n}
            <span style={{color: C.blue}}>{n >= 500 ? '+' : ''}</span>
          </div>
          <Reveal t={d} at={A.n500 + 1.2}>
            <div style={{fontFamily: F.head, fontWeight: 700, fontSize: 50, color: C.white}}>interventi sulla colonna</div>
          </Reveal>
        </Glass>
      </Card3D>

      <BigStatement d={d} a={A.buone - 0.1} b={DOC + 0.4} l1="In buone mani," l2="risultati più che buoni." at2={A.risultati - 0.12} />
    </AbsoluteFill>
  );
};

// ---------- SOTTOTITOLI ----------
type Chunk = {words: Word[]; s: number; e: number};
const CHUNKS: Chunk[] = (() => {
  const out: Chunk[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (cur.length) out.push({words: cur, s: cur[0].s, e: cur[cur.length - 1].e});
    cur = [];
  };
  WORDS.forEach((w, i) => {
    const prev = WORDS[i - 1];
    const len = cur.map((x) => x.w).join(' ').length + w.w.length;
    if (cur.length && (len > 20 || cur.length >= 4 || (prev && w.s - prev.e > 0.45))) flush();
    cur.push(w);
    if (/[.,?!:;]$/.test(w.w)) flush();
  });
  flush();
  for (let i = 0; i < out.length; i++) {
    const nx = out[i + 1];
    out[i].e = nx ? Math.min(nx.s, out[i].e + 0.6) : out[i].e + 0.5;
  }
  return out;
})();
// finestre senza sottotitoli (frasi già a schermo come grafica)
const NO_SUBS: [number, number][] = [
  [A.risk_a, A.risk_b],
  [A.buone - 0.1, 999],
];

const Subtitles: React.FC = () => {
  const d = useSec();
  if (NO_SUBS.some(([a, b]) => d >= a && d < b)) return null;
  const c = CHUNKS.find((x) => d >= x.s - 0.05 && d < x.e);
  if (!c) return null;
  const k = lin(d, c.s - 0.05, c.s + 0.12);
  return (
    <div style={{position: 'absolute', top: 1430, left: 60, right: 60, textAlign: 'center', transform: `translateY(${(1 - k) * 14}px) scale(${0.96 + 0.04 * k})`, opacity: k}}>
      <span style={{fontFamily: F.head, fontWeight: 800, fontSize: 70, lineHeight: 1.18, color: C.white, textShadow: '0 4px 18px rgba(0,0,0,0.75), 0 0 2px rgba(0,0,0,0.9)'}}>
        {c.words.map((w, i) => {
          const on = d >= w.s - 0.04;
          const cur = on && d < w.e + 0.05;
          return (
            <span key={i} style={{color: cur ? C.blue : C.white, opacity: on ? 1 : 0.55, marginRight: '0.24em', display: 'inline-block', transform: `scale(${cur ? 1.06 : 1})`}}>
              {w.w}
            </span>
          );
        })}
      </span>
    </div>
  );
};

// ---------- OUTRO: logo animato ----------
const Outro: React.FC = () => {
  const t = useSec();
  const ecg = lin(t, 0.1, 1.0, 0, 1, Easing.inOut(Easing.cubic));
  const qK = lin(t, 0.75, 1.5);
  const rK = lin(t, 0.95, 1.7);
  const rot = lin(t, 0.6, 2.2);
  const txt = lin(t, 1.5, 2.2);
  const name = lin(t, 2.05, 2.6);
  const cta = lin(t, 2.45, 3.05);
  const end = lin(t, OUTRO - 0.28, OUTRO, 0, 1, ezIn);
  const glow = Math.max(0, Math.sin(Math.min(1, ecg) * Math.PI)) * 0.8;
  return (
    <AbsoluteFill style={{background: `radial-gradient(ellipse 75% 55% at 50% 42%, #10264d, ${C.night} 70%)`, opacity: 1 - end}}>
      {/* griglia sottile */}
      <AbsoluteFill style={{backgroundImage: `linear-gradient(${C.blue}12 1px, transparent 1px), linear-gradient(90deg, ${C.blue}12 1px, transparent 1px)`, backgroundSize: '60px 60px', maskImage: 'radial-gradient(ellipse 60% 45% at 50% 42%, black, transparent)', opacity: lin(t, 0, 0.8)}} />
      <AbsoluteFill style={{alignItems: 'center', paddingTop: 430, perspective: 1600}}>
        <div style={{transform: `rotateY(${(1 - rot) * 38}deg) rotateX(${(1 - rot) * 10}deg) scale(${0.9 + 0.1 * rot})`, transformStyle: 'preserve-3d'}}>
          <svg width={620} height={620 * (720 / 870)} viewBox="40 160 870 720" style={{overflow: 'visible', filter: `drop-shadow(0 0 ${30 * rot}px ${C.blue}66)`}}>
            <defs>
              <clipPath id="qc">
                <rect x={40} y={160} width={430 * qK} height={640} />
              </clipPath>
              <clipPath id="rc">
                <rect x={910 - 440 * rK} y={160} width={440} height={640} />
              </clipPath>
            </defs>
            <path d={LOGO.q} fill={C.blue} fillRule="evenodd" clipPath="url(#qc)" />
            <path d={LOGO.r} fill={C.blue} fillRule="evenodd" clipPath="url(#rc)" />
            <path d={LOGO.ecg} fill="none" stroke={LOGO.red} strokeWidth={13} strokeLinejoin="round" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ecg}
              style={{filter: `drop-shadow(0 0 ${8 + 16 * glow}px ${LOGO.red})`}} />
          </svg>
        </div>
        <div style={{marginTop: 34, fontFamily: F.head, fontWeight: 700, fontSize: 62, letterSpacing: 4 + (1 - txt) * 30, color: C.teal, opacity: txt, filter: `blur(${(1 - txt) * 8}px)`}}>
          NEUROCHIRURGO
        </div>
        <div style={{width: 520 * name, height: 2, background: `linear-gradient(90deg, transparent, ${C.blue}, transparent)`, marginTop: 50}} />
        <div style={{marginTop: 38, fontFamily: F.head, fontWeight: 700, fontSize: 66, color: C.white, opacity: name, transform: `translateY(${(1 - name) * 20}px)`}}>
          Dott. Riccardo Parisotto
        </div>
        <div style={{marginTop: 34, opacity: cta, transform: `translateY(${(1 - cta) * 20}px)`}}>
          <Chip size={34}>Prenota una visita · link in bio</Chip>
        </div>
        <div style={{marginTop: 28, fontFamily: F.body, fontWeight: 700, fontSize: 32, letterSpacing: 3, color: '#9FB0C8', opacity: cta}}>
          parisottoriccardo.it
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- MONTAGGIO ----------
export const Reel: React.FC = () => {
  const f = (s: number) => Math.round(s * FPS);
  return (
    <AbsoluteFill style={{background: C.night}}>
      <Sequence durationInFrames={f(HOOK) + 9}>
        <Hook />
      </Sequence>
      <Sequence from={f(HOOK)} durationInFrames={f(DOC) + 12}>
        <Doctor />
        <Overlays />
        <Subtitles />
      </Sequence>
      <Sequence from={f(OUT0)}>
        <Outro />
      </Sequence>
    </AbsoluteFill>
  );
};
