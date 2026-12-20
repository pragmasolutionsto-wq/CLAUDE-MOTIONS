// Reel farmacista "Antibiotici": stessa pipeline dei reel precedenti (base tagliata, sottotitoli Whisper, schede sotto il viso).
import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {BODY, HEAD, LOGO, MARK, MINT, PAYOFF, SAGE, TEAL, TEAL_DEEP, W, WHITE} from '../brand';
import {Backdrop, Line, TitleLine} from '../kit';
import {clamp, eBack, eElastic, eIO, eO3, eO5, lerp, prog} from '../util';
import E from './edit.json';

export const FPS = E.fps;
export const DURATION = E.total;
const SEG = E.segments;
const A = E.a;
const fr = (x: number) => Math.round(x * FPS); // confronti sempre a fotogrammi interi
const END_AT = A.endIn;

/* ------------------------------------------------------------------ girato */

// video base unico già tagliato a fotogramma (build_edit.py): qui solo l'inquadratura per segmento,
// che cambia di netto sul taglio per mascherare il jump cut
const FRAMING: [number, number, number][] = Array.from({length: 40}, (_, i) =>
  (i % 3 === 0 ? [1.0, 1.03, 0] : i % 3 === 1 ? [1.08, 1.11, 30] : [1.04, 1.07, 15]) as [number, number, number]);

const Footage: React.FC<{T: number}> = ({T}) => {
  const f = Math.round(T * FPS);
  let i = SEG.findIndex((s) => f >= fr(s.start) && f < fr(s.end));
  if (i < 0) i = SEG.length - 1;
  const s = SEG[i];
  const [z0, z1, dy] = FRAMING[i];
  const z = lerp(z0, z1, eIO(prog(T, s.start, s.end)));
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <OffthreadVideo src={staticFile('antibiotici/base.mp4')} muted
        style={{width: '100%', height: '100%', objectFit: 'cover', transform: `translateY(${dy}px) scale(${z})`, transformOrigin: '50% 38%'}} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ sottotitoli */

const Captions: React.FC<{T: number; hide: boolean}> = ({T, hide}) => {
  const ph = E.phrases.find((p) => T >= p.s && T < p.e);
  if (!ph || hide) return null;
  const pin = eO5(prog(T, ph.s, ph.s + 0.18));
  return (
    <div style={{position: 'absolute', left: 60, right: 60, top: 1530, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '6px 14px',
      transform: `translateY(${(1 - pin) * 24}px) scale(${lerp(0.94, 1, pin)})`, opacity: pin}}>
      {ph.words.map((k) => {
        const w = E.words[k];
        const next = E.words[k + 1];
        const end = next && next.seg === w.seg ? next.s : w.e + 0.3;
        const now = T >= w.s - 0.03 && T < end - 0.03;
        const pop = eBack(prog(T, w.s - 0.04, w.s + 0.1), 2.4);
        const o = '#013F41';
        return (
          <span key={k} style={{
            fontFamily: HEAD, fontSize: 86, lineHeight: 1.2, textTransform: 'uppercase', letterSpacing: 1, display: 'inline-block',
            color: now ? TEAL_DEEP : WHITE, background: now ? MINT : 'transparent', borderRadius: 16, padding: '0 14px',
            transform: `scale(${now ? lerp(0.92, 1.06, clamp(pop)) : 1})`,
            textShadow: now ? 'none' : `0 0 2px ${o}, 3px 3px 0 ${o}, -3px 3px 0 ${o}, 3px -3px 0 ${o}, -3px -3px 0 ${o}, 0 4px 0 ${o}, 0 10px 24px rgba(0,0,0,0.45)`,
            boxShadow: now ? '0 10px 24px rgba(1,40,40,0.35)' : 'none',
          }}>{w.w}</span>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------ pezzi grafici */

const Title: React.FC<{T: number; at: number; until: number; lines: Line[]; top?: number; stagger?: number}> = ({T, at, until, lines, top = 1150, stagger = 0.14}) => {
  if (T < at || T > until + 0.3) return null;
  const out = eO3(prog(T, until, until + 0.3));
  return (
    <div style={{position: 'absolute', left: 0, top, width: W, display: 'flex', flexDirection: 'column', alignItems: 'center',
      opacity: 1 - out, transform: `translateY(${-30 * out}px)`}}>
      {lines.map((l, i) => <TitleLine key={i} line={l} p={prog(T, at + i * stagger, at + i * stagger + 0.55)} />)}
    </div>
  );
};

const Chip: React.FC<{T: number; at: number; until: number; text: string; x?: number; y: number; wobble?: boolean}> = ({T, at, until, text, x, y, wobble}) => {
  if (T < at || T > until + 0.3) return null;
  const t = T - at;
  const out = prog(T, until, until + 0.3);
  const rot = wobble ? Math.sin(t * 7) * 5 * Math.exp(-t * 0.6) : 0;
  return (
    <div style={{position: 'absolute', left: x ?? 0, width: x === undefined ? W : undefined, top: y, display: 'flex', justifyContent: 'center',
      opacity: 1 - out}}>
      <div style={{transform: `scale(${eBack(prog(t, 0, 0.45), 2.4) * (1 - out * 0.2)}) rotate(${rot}deg)`, fontFamily: HEAD, fontSize: 56,
        color: TEAL, background: WHITE, border: `4px solid ${MINT}`, borderRadius: 26, padding: '6px 30px 2px', boxShadow: '0 12px 30px rgba(1,40,40,0.28)',
        opacity: clamp(prog(t, 0, 0.12) * 1.5)}}>
        {text}
      </div>
    </div>
  );
};

// cartello a schermo pieno sopra il girato (entra e esce a tendina dal basso)
const Panel: React.FC<{T: number; at: number; until: number; children: (t: number) => React.ReactNode}> = ({T, at, until, children}) => {
  const f = Math.round(T * FPS);
  if (f < fr(at) || f >= fr(until)) return null;
  const pin = eO5(prog(T, at, at + 0.4));
  const pout = 0; // uscita netta sul taglio
  const y = (1 - pin) * 1920 - pout * 1920;
  return (
    <AbsoluteFill style={{transform: `translateY(${y}px)`, borderRadius: pin < 1 || pout > 0 ? 60 : 0, overflow: 'hidden'}}>
      <Backdrop t={T} />
      {children(T - at)}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ schede sopra il girato (lei resta sempre visibile) */

// scheda bianca nella metà bassa: entra dal basso, esce sfumando; il viso sopra resta libero
const CARD_BOTTOM = 1490;
const Card: React.FC<{T: number; at: number; until: number; h: number; children: (t: number) => React.ReactNode}> = ({T, at, until, h, children}) => {
  const f = Math.round(T * FPS);
  if (f < fr(at) || f >= fr(until)) return null;
  const t = T - at;
  const pin = eO5(prog(T, at, at + 0.45));
  const pout = eO3(prog(T, until - 0.3, until));
  return (
    <div style={{position: 'absolute', left: 50, width: W - 100, top: CARD_BOTTOM - h, height: h, borderRadius: 40, overflow: 'hidden',
      background: 'rgba(255,255,255,0.95)', boxShadow: '0 24px 60px rgba(1,40,40,0.35)', border: `4px solid ${MINT}`,
      opacity: 1 - pout, transform: `translateY(${(1 - pin) * 520 + pout * 30}px) scale(${lerp(0.94, 1, pin)})`}}>
      {children(t)}
    </div>
  );
};

const CardTitle: React.FC<{text: string; p: number}> = ({text, p}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top: 18, display: 'flex', justifyContent: 'center'}}>
    <div style={{fontFamily: HEAD, fontSize: 52, color: WHITE, background: TEAL, borderRadius: 20, padding: '3px 26px 0',
      transform: `scale(${lerp(0.7, 1, eBack(clamp(p), 2))})`, opacity: clamp(p * 3)}}>{text}</div>
  </div>
);

/* icone semplici (tratto bianco) per le righe delle schede */
const Icon: React.FC<{k: string}> = ({k}) => (
  <svg width={32} height={32} viewBox="0 0 32 32" fill="none" stroke={WHITE} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
    {k === 'casa' && <path d="M4 15 L16 5 L28 15 M8 12 V27 H24 V12 M13 27 V19 H19 V27" />}
    {k === 'tazza' && <><path d="M6 13 H22 V20 A7 7 0 0 1 15 27 H13 A7 7 0 0 1 6 20 Z" /><path d="M22 15 H25 A3 3 0 0 1 25 21 H22" /><path d="M11 9 C11 7 13 7 13 5 M16 9 C16 7 18 7 18 5" /></>}
    {k === 'orologio' && <><circle cx={16} cy={16} r={12} /><path d="M16 9 V16 L21 19" /></>}
    {k === 'pillole' && <><rect x={5} y={11} width={22} height={10} rx={5} /><path d="M16 11 V21" /></>}
    {k === 'cuore' && <path d="M16 27 C6 20 4 14 7 10 C10 6 14 7 16 11 C18 7 22 6 25 10 C28 14 26 20 16 27 Z" />}
    {k === 'chat' && <path d="M5 8 H27 V22 H14 L8 27 V22 H5 Z" />}
    {k === 'tel' && <path d="M9 4 L13 4 L15 10 L12 12 C13.5 15.5 16.5 18.5 20 20 L22 17 L28 19 L28 23 C28 26 26 28 23 28 C13 27 5 19 4 9 C4 6 6 4 9 4 Z" />}
    {k === 'check' && <path d="M7 16 L13 22 L25 9" />}
  </svg>
);

/* righe numerate dentro le schede */
const Rows: React.FC<{t: number; title: string; items: string[]; at: number[]; accent?: number; size?: number; icons?: string[]}> = ({t, title, items, at, accent = -1, size = 44, icons}) => (
  <>
    <CardTitle text={title} p={prog(t, 0.15, 0.6)} />
    {items.map((l, i) => {
      const p = prog(t, at[i], at[i] + 0.45);
      const hi = i === accent;
      return (
        <div key={l} style={{position: 'absolute', left: 36, right: 36, top: 92 + i * 80, height: 70, borderRadius: 22,
          background: hi ? TEAL : 'rgba(92,192,168,0.16)', display: 'flex', alignItems: 'center', gap: 22, padding: '0 24px',
          opacity: clamp(p * 3), transform: `translateX(${(1 - eO5(p)) * -120}px)`}}>
          <div style={{flex: '0 0 50px', height: 50, borderRadius: 25, background: hi ? MINT : TEAL, color: WHITE, fontFamily: HEAD, fontSize: 32,
            display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{icons ? <Icon k={icons[i]} /> : i + 1}</div>
          <div style={{fontFamily: HEAD, fontSize: size, color: hi ? WHITE : TEAL, whiteSpace: 'nowrap'}}>{l}</div>
        </div>
      );
    })}
  </>
);

/* parole chiave a pillole dentro le schede */
const Pills: React.FC<{t: number; title: string; items: string[]; at: number[]; size?: number}> = ({t, title, items, at, size = 46}) => (
  <>
    <CardTitle text={title} p={prog(t, 0.15, 0.6)} />
    <div style={{position: 'absolute', left: 24, right: 24, top: 96, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 14}}>
      {items.map((l, i) => {
        const p = eBack(prog(t, at[i], at[i] + 0.45), 2.4);
        return (
          <div key={l} style={{transform: `scale(${clamp(p, 0, 1.2)})`, opacity: clamp(p * 2), fontFamily: HEAD, fontSize: size,
            color: i % 2 ? WHITE : TEAL, background: i % 2 ? TEAL : WHITE, border: `3px solid ${MINT}`, borderRadius: 22, padding: '4px 24px 0'}}>{l}</div>
        );
      })}
    </div>
  </>
);

/* ------------------------------------------------------------------ cartello finale */

const EndCard: React.FC<{T: number}> = ({T}) => {
  const t = T - END_AT;
  if (t < 0) return null;
  const r = eIO(prog(t, 0, 0.55)) * 1300;
  const pm = eElastic(prog(t, 0.15, 1.2));
  const pl = eO3(prog(t, 0.45, 0.95));
  const pp = eO3(prog(t, 0.8, 1.25));
  const pa = eO3(prog(t, 1.1, 1.55));
  const mh = 290, mw = (mh * MARK.w) / MARK.h, lw = 620;
  return (
    <AbsoluteFill style={{clipPath: `circle(${r}px at 50% 50%)`}}>
      <Backdrop t={T} />
      <div style={{position: 'absolute', left: W / 2 - 230, top: 300, width: 460, height: 460, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(92,192,168,0.32) 0%, rgba(92,192,168,0) 70%)', opacity: clamp(pm)}} />
      <Img src={staticFile(MARK.file)} style={{position: 'absolute', left: (W - mw) / 2, top: 380, width: mw, height: mh, transform: `scale(${pm})`}} />
      <Img src={staticFile(LOGO.file)} style={{position: 'absolute', left: (W - lw) / 2, top: 730, width: lw, height: (lw * LOGO.h) / LOGO.w,
        opacity: pl, transform: `translateY(${(1 - pl) * 30}px)`}} />
      <div style={{position: 'absolute', left: 0, top: 1020, width: W, display: 'flex', justifyContent: 'center', opacity: pp,
        transform: `scale(${lerp(0.85, 1, eBack(pp))})`}}>
        <div style={{fontFamily: BODY, fontWeight: 800, fontSize: 42, color: WHITE, background: TEAL, borderRadius: 44, padding: '18px 44px',
          boxShadow: '0 14px 30px rgba(1,63,65,0.25)'}}>{PAYOFF}</div>
      </div>
      <div style={{position: 'absolute', left: 0, top: 1150, width: W, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14,
        opacity: pa, transform: `translateY(${(1 - pa) * 20}px)`, fontFamily: BODY, color: TEAL_DEEP}}>
        <div style={{fontWeight: 700, fontSize: 38}}>Corso Garibaldi 49 · Brindisi</div>
        <div style={{fontWeight: 800, fontSize: 38, color: TEAL, background: WHITE, border: `3px solid ${MINT}`, borderRadius: 34, padding: '10px 32px'}}>
          WhatsApp 328 837 3357
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ montaggio */

// clip Runway della signora a tutto schermo, tagli netti a fotogramma; sottotitoli e schede restano sopra
const Clip: React.FC<{src: string; a: number; b: number; len?: number; skip?: number}> = ({src, a, b, len = 5.0, skip = 0}) => (
  <Sequence from={fr(a)} durationInFrames={fr(b) - fr(a)}>
    <AbsoluteFill>
      <OffthreadVideo src={staticFile(src)} muted startFrom={Math.round(skip * FPS)} playbackRate={Math.min(1, (len - skip) / (b - a))} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(1,40,40,0) 50%, rgba(1,40,40,0.5) 100%)'}} />
    </AbsoluteFill>
  </Sequence>
);


// fotogramma chiave Runway a tutto schermo con movimento di camera lento (push-in + leggera deriva); tagli netti a fotogramma
const Still: React.FC<{src: string; a: number; b: number; dir?: number}> = ({src, a, b, dir = 1}) => {
  const f = useCurrentFrame();
  if (f < fr(a) || f >= fr(b)) return null;
  const p = eIO(prog(f / FPS, a, b));
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: '#000'}}>
      <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover',
        transform: `scale(${lerp(1.04, 1.13, p)}) translate(${dir * lerp(-12, 12, p)}px, ${lerp(10, -14, p)}px)`}} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(1,40,40,0) 50%, rgba(1,40,40,0.5) 100%)'}} />
    </AbsoluteFill>
  );
};


// foto incorniciata su fondo brand: il fotogramma chiave resta vicino alla risoluzione nativa (nitido) e lo stacco è voluto
const PhotoCard: React.FC<{src: string; a: number; b: number; iw: number; ih: number}> = ({src, a, b, iw, ih}) => {
  const f = useCurrentFrame();
  if (f < fr(a) || f >= fr(b)) return null;
  const T = f / FPS;
  const pin = eO5(prog(T, a, a + 0.45));
  const p = eIO(prog(T, a, b));
  const maxW = 960, maxH = 1120;
  const k = Math.min(maxW / iw, maxH / ih);
  const w = iw * k, h = ih * k;
  return (
    <AbsoluteFill>
      <Backdrop t={T} />
      <div style={{position: 'absolute', left: (W - w) / 2, top: 360, width: w, height: h, borderRadius: 44, overflow: 'hidden', background: WHITE,
        border: `6px solid ${MINT}`, boxShadow: '0 30px 70px rgba(1,63,65,0.28)',
        transform: `translateY(${(1 - pin) * 140}px) scale(${lerp(0.94, 1, pin)})`, opacity: clamp(pin * 1.5)}}>
        <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${lerp(1.02, 1.1, p)})`}} />
      </div>
    </AbsoluteFill>
  );
};

/* cartello "virus ≠ batteri" a tutto schermo (lascia libera la fascia sottotitoli) */
const VirusBatteri: React.FC<{t: number; tb: number}> = ({t, tb}) => {
  const pv = eBack(prog(t, 0.25, 0.75), 2);
  const pn = eO5(prog(t, 0.6, 1.0));
  const pb = eBack(prog(t, tb, tb + 0.5), 2);
  const ball = (x: number, p: number, fill: string, ink: string, big: string, small: string) => (
    <div style={{position: 'absolute', left: x, top: 640, width: 400, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26,
      transform: `scale(${clamp(p, 0, 1.2)})`, opacity: clamp(p * 2)}}>
      <div style={{width: 360, height: 360, borderRadius: 180, background: fill, border: `8px solid ${MINT}`, boxShadow: '0 24px 60px rgba(1,63,65,0.28)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: HEAD, fontSize: 84, color: ink}}>{big}</div>
      <div style={{fontFamily: HEAD, fontSize: 44, color: TEAL_DEEP, textAlign: 'center', lineHeight: 1.15, whiteSpace: 'pre-line'}}>{small}</div>
    </div>
  );
  return (
    <>
      <div style={{position: 'absolute', left: 0, top: 330, width: W, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
        <TitleLine line={{text: 'TE LO SPIEGHIAMO NOI', box: 'teal', size: 76}} p={prog(t, 0.05, 0.55)} />
      </div>
      {ball(60, pv, WHITE, TEAL, 'VIRUS', 'RAFFREDDORE\nE INFLUENZA')}
      <div style={{position: 'absolute', left: 0, width: W, top: 740, textAlign: 'center', fontFamily: HEAD, fontSize: 150, color: TEAL,
        opacity: pn, transform: `scale(${lerp(0.6, 1, pn)})`}}>≠</div>
      {ball(620, pb, TEAL, WHITE, 'BATTERI', 'L’ANTIBIOTICO\nAGISCE SOLO QUI')}
      <div style={{position: 'absolute', left: 0, width: W, top: 1330, textAlign: 'center', fontFamily: BODY, fontWeight: 700, fontSize: 32, color: TEAL_DEEP,
        opacity: eO3(prog(t, 1.0, 1.5))}}>Fonte: AIFA, ISS</div>
    </>
  );
};

export const Movie: React.FC = () => {
  const f = useCurrentFrame();
  const T = f / FPS;
  const logoO = 1 - prog(T, END_AT, END_AT + 0.3);
  const t112 = (x: string, size = 112) => ({text: x, box: 'mint' as const, size});
  const T112 = (x: string, size = 112) => ({text: x, box: 'teal' as const, size});
  const rel = (at: number, xs: number[]) => xs.map((x) => x - at);
  const steps = [A.circolo, A.resistenti, A.microbiota, A.pronte];
  const acc = steps.filter((x) => T >= x).length - 1;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Footage T={T} />

      {/* clip Runway: raffreddore sul divano (gancio iniziale) */}
      <Clip src="antibiotici/c_raffreddore.mp4" a={0} b={A.meglio - 0.05} len={5.04} skip={0.8} />

      <Panel T={T} at={A.raffreddore2} until={A.se1}>{(t) => <VirusBatteri t={t} tb={A.virus + 1.1 - A.raffreddore2} />}</Panel>

      <Card T={T} at={A.circolo - 0.3} until={A.medico} h={430}>
        {(t) => <Rows t={t} title="IL CIRCOLO VIZIOSO" items={['ANTIBIOTICO SENZA BISOGNO', 'BATTERI RESISTENTI', 'MICROBIOTA ALTERATO', 'DIFESE MENO PRONTE']}
          at={rel(A.circolo - 0.3, steps)} accent={acc} size={42} />}
      </Card>
      <Card T={T} at={A.quindi} until={A.approf - 0.1} h={350}>
        {(t) => <Rows t={t} title="SE È PRESCRITTO" items={['DOSI E ORARI', 'FINO ALLA FINE', 'NIENTE AVANZI IN CASA']}
          at={rel(A.quindi, [A.dosi, A.finito, A.compresse])} icons={['orologio', 'check', 'casa']} size={46} />}
      </Card>

      <Title T={T} at={0.1} until={A.meglio - 0.1} lines={[t112('ANTIBIOTICO PER', 100), T112('IL RAFFREDDORE?', 104)]} />
      <Chip T={T} at={A.meglio} until={A.raffreddore2 - 0.1} text="MEGLIO DI NO" y={1250} />
      <Chip T={T} at={A.meglio} until={A.raffreddore2 - 0.1} text="DOTT.SSA FRANCESCA · FARMACISTA" y={260} />
      <Chip T={T} at={A.circolo} until={A.medico - 0.2} text="FONTE: AIFA · ISS" y={260} />
      <Title T={T} at={A.medico} until={A.qual - 0.25} lines={[t112('SOLO IL MEDICO', 104), T112('DECIDE', 120)]} />
      <Chip T={T} at={A.qual} until={A.quindi - 0.2} text="SE SERVE · QUALE · PER QUANTO" y={1250} />
      <Title T={T} at={A.approf} until={A.farmacia - 0.3} lines={[t112("LEGGI L'ARTICOLO", 100), T112('LINK IN DIDASCALIA', 88)]} />
      <Title T={T} at={A.farmacia} until={A.soluzione - 0.3} lines={[t112('VIENI IN', 112), T112('FARMACIA', 120)]} />
      <Chip T={T} at={A.soluzione} until={END_AT - 0.1} text="LA SOLUZIONE GIUSTA PER TE" y={1250} />

      <Captions T={T} hide={T >= END_AT} />

      <div style={{position: 'absolute', left: 40, top: 70, width: 270, height: 120, borderRadius: 26, background: 'rgba(255,255,255,0.92)',
        boxShadow: '0 10px 30px rgba(1,40,40,0.18)', opacity: logoO, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <Img src={staticFile(LOGO.file)} style={{width: 230, height: (230 * LOGO.h) / LOGO.w}} />
      </div>

      <EndCard T={T} />
    </AbsoluteFill>
  );
};
