// "Aurora spiega cose" — puntata speciale: il parrucchiere, parte 2.
// Parte come il solito finto programma TV e si trasforma in uno spot (oro su marrone) per il parrucchiere.
// I pezzi sono tagliati da scripts/prep_capp.sh secondo capp_cuts.json → public/k/c_<id>.mp4 (fuori da git).
import React from 'react';
import {AbsoluteFill, Img, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, Cap, Clip, F, FPS, Flash, H, Sub, Vignette, W, ease, lerp} from './kit';
import {makeMovie} from './Movie';
import {Bug, Burst, Chip, Logo, Lower, Sigla, mkBumper} from './Spiega';
import {GoldScissors} from './capp3d';
import cutsJson from './capp_cuts.json';
import type {AudioCue, MusicCue, ShotDef} from './shots';

const PINK = '#ff3d8b', YEL = '#ffd23f', TEAL = '#19c3c9', NAVY = '#1b1464';
const GOLD = '#e2b872', GOLD2 = '#b8894f', BROWN = '#3c2a1e', CREAM = '#f6e7cf';
const SERIF = '"Playfair Display", Georgia, serif';
const LIVE = 'IN DIRETTA DALLA CENA';

const CUTS = cutsJson as unknown as Record<string, [string, number, number, number]>;
const cutA = (c: string) => CUTS[c][1];
const cutLen = (c: string) => Math.floor((CUTS[c][2] - CUTS[c][1]) * FPS);
/** frame locale di un istante espresso in secondi del file originale */
const at = (c: string, sec: number) => Math.round((sec - cutA(c)) * FPS);

/** battuta: [inizio, fine (secondi del file originale), testo, chi] */
type Line = [number, number, string, string?];
const Subs: React.FC<{c: string; lines: Line[]}> = ({c, lines}) => (
  <>
    {lines.map(([a, b, txt, who], i) => (
      <Sub key={i} from={at(c, a)} to={Math.max(at(c, b), at(c, a) + 28)} who={who ?? 'AURORA'} col={who === 'MEME' ? TEAL : PINK} y={1500}>{txt}</Sub>
    ))}
  </>
);

/** una scena "in studio": il pezzo girato + marchio di rete + sottotitoli */
const Scene: React.FC<{c: string; lines?: Line[]; zoom?: [number, number, number]; bug?: boolean; children?: React.ReactNode}> = ({c, lines = [], zoom, bug = true, children}) => {
  const f = useCurrentFrame();
  const z = zoom ? lerp(f, 0, cutLen(c), zoom[0], zoom[0] + 0.06) : lerp(f, 0, cutLen(c), 1, 1.05);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{transform: `scale(${z})`, transformOrigin: zoom ? `${zoom[1]}% ${zoom[2]}%` : '50% 45%', filter: 'saturate(1.1) contrast(1.04)'}}>
        <Clip src={`k/c_${c}.mp4`} t={(x) => Math.min(x, cutLen(c) - 1) / FPS} />
      </AbsoluteFill>
      <Vignette amt={0.35} />
      {bug ? <Bug live={LIVE} /> : null}
      {children}
      <Subs c={c} lines={lines} />
    </AbsoluteFill>
  );
};
/** timbro storto, entra a schiaffo */
export const Timbro: React.FC<{from: number; to: number; y: number; children: string; col?: string; rot?: number; size?: number}> = ({from, to, y, children, col = C.red, rot = -7, size = 120}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < from || f >= to) return null;
  const sp = spring({frame: f - from, fps, config: {damping: 12, stiffness: 240, mass: 0.6}});
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: y, textAlign: 'center', transform: `scale(${3 - 2 * sp}) rotate(${rot}deg)`, opacity: Math.min(1, sp * 2) * lerp(f, to - 6, to, 1, 0)}}>
      <span style={{display: 'inline-block', fontFamily: F.meme, fontSize: size, lineHeight: 1.05, color: col, border: `10px solid ${col}`, padding: '6px 34px 0', background: 'rgba(255,255,255,.92)', textTransform: 'uppercase', whiteSpace: 'pre-line'}}>{children}</span>
    </div>
  );
};

/* ═════════ APERTURA ═════════ */
const L_CAPELLI: Line[] = [[0.1, 1.6, 'Che capelli ho?']];
const Cold1: React.FC<{dur: number}> = () => (
  <Scene c="capelli" lines={L_CAPELLI} bug={false}>
    <Cap from={50} y={330} size={54} font={F.black} bg="rgba(0,0,0,.75)">Corralejo · 27 dicembre · sera</Cap>
  </Scene>
);
const Cold2: React.FC<{dur: number}> = () => (
  <Scene c="cappuccio" bug={false}>
    <Sub from={at('cappuccio', 14.2)} to={cutLen('cappuccio')} y={1500}>Te l’ho detto: solo col cappuccio.</Sub>
  </Scene>
);
const Puntata: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Burst a={NAVY} b="#2a1f8f" speed={0.6} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 500, textAlign: 'center', opacity: lerp(f, 0, 8)}}><span style={{background: YEL, color: '#000', fontFamily: F.black, fontSize: 46, padding: '8px 30px', letterSpacing: 8}}>PUNTATA SPECIALE</span></div>
      <Cap from={8} y={630} size={76} color="#fff">AURORA RISPIEGA:</Cap>
      <Cap from={22} y={770} size={190} color={PINK} anim="slam" outline={8}>IL PARRUC-{'\n'}CHIERE</Cap>
      <Cap from={44} y={1250} size={110} color={YEL} outline={7} rot={-3}>PARTE 2</Cap>
      <Cap from={62} y={1420} size={58} font={F.hand} color="#fff" rot={-2}>(sì. ancora lui.)</Cap>
    </AbsoluteFill>
  );
};
/** dalla puntata 1 */
const Recap: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{filter: 'saturate(.75) contrast(1.05)', transform: `scale(${lerp(f, 0, 172, 1, 1.06)})`}}>
        <Clip src="s/p0.mp4" t={(x) => Math.min(x, 180) / FPS} />
      </AbsoluteFill>
      <Vignette amt={0.5} />
      <div style={{position: 'absolute', left: 0, top: 250, transform: `translateX(${(1 - lerp(f, 2, 14, 0, 1, ease)) * -700}px)`}}>
        <span style={{background: '#fff', color: NAVY, fontFamily: F.black, fontSize: 40, padding: '12px 30px 12px 50px', letterSpacing: 4, display: 'inline-block'}}>NELLA PUNTATA 1…</span>
      </div>
      <Sub from={6} to={105} who="AURORA" col={PINK} y={1500}>Anche se sei una brutta vecchia di tanti anni…</Sub>
      <Sub from={132} to={172} who="AURORA" col={PINK} y={1500}>…esci bellissima.</Sub>
    </AbsoluteFill>
  );
};

/* ═════════ LEZIONE 1 — il percorso psicologico ═════════ */
const B1 = mkBumper(1, 'LA PSICHE', 'il percorso psicologico di Aurora', YEL);
const L_PSICO: Line[] = [
  [5.7, 8.7, 'Spiega qual è il tuo percorso psicologico.', 'MEME'],
  [9.5, 13.8, 'Il mio percorso l’ho già detto: lui fa delle cose bellissime…'],
  [13.9, 16.4, '…però io a un certo punto ho paura.'],
  [16.5, 19.4, 'Però poi lo guardo. Guardo tutto.'],
  [19.5, 21.0, 'Cerco l’errore. Non lo trovo.'],
  [21.1, 23.1, 'Dico: l’errore, poi, sarò io.'],
];
const Psico: React.FC<{dur: number}> = ({dur}) => (
  <Scene c="psico" lines={L_PSICO}>
    <Chip n={1} title="LA PSICHE" col={YEL} />
    <Lower from={at('psico', 9.5)} to={at('psico', 13.6)} name="AURORA" role="paziente · e conduttrice" />
    <Timbro from={at('psico', 15.0)} to={at('psico', 18.4)} y={640}>ha paura</Timbro>
    <Timbro from={at('psico', 21.3)} to={dur} y={620} col={NAVY} rot={5} size={104}>{'diagnosi:\nl’errore è lei'}</Timbro>
  </Scene>
);

/* ═════════ LEZIONE 2 — le prove ═════════ */
const B2 = mkBumper(2, 'LE PROVE', 'ovvero: i video di lui, a tavola', PINK);
const Look: React.FC<{dur: number}> = () => (
  <Scene c="look" lines={[[27.4, 29.5, 'Qua: questo è un cambio look, eh.']]}>
    <Chip n={2} title="LE PROVE" col={PINK} />
  </Scene>
);
const Voglio: React.FC<{dur: number}> = () => (
  <Scene c="voglio" lines={[[162.6, 164.0, 'Voglio farti vedere questa qua.'], [164.2, 168.2, 'Io voglio i capelli così.']]}>
    <Chip n={2} title="LE PROVE" col={PINK} />
    <Cap from={at('voglio', 165.0)} to={at('voglio', 169.6)} y={420} size={60} font={F.hand} color={YEL} bg={NAVY} rot={-3}>reperto n. 2</Cap>
  </Scene>
);
/** un minuto di tavolo in cinque secondi */
const Rapido: React.FC<{dur: number}> = ({dur}) => (
  <AbsoluteFill style={{background: '#000'}}>
    <Clip src="k/c_tl.mp4" t={(x) => Math.min(x, 148) / FPS} />
    <Vignette amt={0.45} />
    <Bug live={LIVE} />
    <div style={{position: 'absolute', left: 44, top: 250, fontFamily: F.black, fontSize: 40, color: '#fff', background: C.red, padding: '6px 18px', letterSpacing: 3}}>▶▶ x12</div>
    <Cap from={6} to={78} y={1210} size={96} outline={7}>{'Quindici minuti\ndi riprese a cena.'}</Cap>
    <Cap from={78} to={dur} y={1250} size={120} color={YEL} anim="slam" outline={8}>{'Argomento:\nuno.'}</Cap>
  </AbsoluteFill>
);
const Mant: React.FC<{dur: number}> = () => (
  <Scene c="mant" lines={[[131.7, 134.3, 'Lui li fa apposta, che tu li possa mantenere.']]}>
    <Chip n={2} title="LE PROVE" col={PINK} />
  </Scene>
);
const Asciuga: React.FC<{dur: number}> = () => (
  <Scene c="asciuga" lines={[[5.3, 8.6, 'Guarda, vedi? È solo il taglio.'], [8.7, 10.0, 'Perché poi lui lo asciuga così…'], [10.1, 12.4, '…e se li asciughi così a casa…']]}>
    <Chip n={2} title="LE PROVE" col={PINK} />
    <Cap from={at('asciuga', 8.9)} to={at('asciuga', 12.3)} y={420} size={60} font={F.hand} color={YEL} bg={NAVY} rot={-3}>ormai è un tutorial</Cap>
  </Scene>
);
const Poco: React.FC<{dur: number}> = ({dur}) => (
  <Scene c="poco" lines={[[147.2, 150.5, 'Io so che posso andare da lui e dire:'], [150.6, 152.3, '«Guarda, taglia proprio poco.»']]}>
    <Chip n={2} title="LE PROVE" col={PINK} />
    <Timbro from={at('poco', 150.9)} to={dur} y={640} rot={-5} size={100}>{'il piano'}</Timbro>
  </Scene>
);

/* ═════════ LEZIONE 3 — il reclutamento ═════════ */
const B3 = mkBumper(3, 'LA MISSIONE', 'chilometri e proselitismo', TEAL);
/** Torino → Milano: il salone è a Milano (Borghetto è solo il suo termine di paragone) */
const Tratta: React.FC<{from: number; to: number}> = ({from, to}) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  const a = lerp(f, from, from + 10, 0, 1, ease) * lerp(f, to - 8, to, 1, 0);
  const p = lerp(f, from + 12, from + 70, 0, 1, ease);
  return (
    <div style={{position: 'absolute', left: 60, right: 60, top: 400, opacity: a, background: 'rgba(27,20,100,.92)', borderRadius: 18, padding: '34px 44px 30px', boxShadow: '0 10px 0 rgba(0,0,0,.35)'}}>
      <div style={{position: 'relative', height: 70}}>
        <div style={{position: 'absolute', left: 14, right: 14, top: 30, borderTop: '8px dotted rgba(255,255,255,.5)'}} />
        <div style={{position: 'absolute', left: 0, top: 14, width: 40, height: 40, borderRadius: 40, background: '#fff'}} />
        <div style={{position: 'absolute', right: 0, top: 14, width: 40, height: 40, borderRadius: 40, background: PINK, border: '6px solid #fff', boxSizing: 'border-box'}} />
        <div style={{position: 'absolute', left: `calc(${p * 100}% - ${p * 70}px)`, top: -12, fontSize: 64}}>🚗</div>
      </div>
      <div style={{display: 'flex', justifyContent: 'space-between', marginTop: 12, fontFamily: F.meme, fontSize: 52, color: '#fff'}}>
        <span>TORINO</span>
        <span style={{color: YEL, textAlign: 'right'}}>MILANO · DA CAPPUCCI</span>
      </div>
    </div>
  );
};
const Torino: React.FC<{dur: number}> = ({dur}) => (
  <Scene c="torino" lines={[[65.8, 68.0, '«Da Torino vai a Milano?»', ''], [68.2, 70.6, 'Ma io vado a Borghetto Santo Spirito!'], [71.0, 73.4, 'Da Torino a Borghetto Santo Spirito.'], [73.6, 75.3, 'Quindi figurati.']]} zoom={[1.12, 62, 32]}>
    <Chip n={3} title="LA MISSIONE" col={TEAL} />
    <Tratta from={at('torino', 66.0)} to={dur} />
  </Scene>
);
const Insieme: React.FC<{dur: number}> = ({dur}) => (
  <Scene c="insieme" lines={[[5.6, 9.2, 'Io spiego sempre cose.'], [10.3, 13.5, 'Sapete cosa dovete fare?'], [13.9, 15.8, 'Vi mettete d’accordo e ci andate insieme.']]}>
    <Chip n={3} title="LA MISSIONE" col={TEAL} />
    <Cap from={at('insieme', 6.6)} to={at('insieme', 10.0)} y={420} size={60} font={F.hand} color={YEL} bg={NAVY} rot={-3}>lo ammette anche lei</Cap>
    <Timbro from={at('insieme', 14.3)} to={dur} y={640} rot={-5} size={104}>{'adesso\nrecluta'}</Timbro>
  </Scene>
);

/* ═════════ LEZIONE 4 — l'artista: qui il programma diventa uno spot ═════════ */
const B4 = mkBumper(4, 'L’ARTISTA', 'attenzione: qui le sfugge di mano', YEL);
const L_ART: Line[] = [
  [25.2, 27.9, 'Perché lui fa un po’ cosa vuole, in sostanza.', 'MEME'],
  [28.2, 29.9, 'Eh sì. Lui è un artista.'],
  [30.2, 32.3, 'Oltre a essere un parrucchiere della Madonna…'],
  [32.4, 35.7, '…fa anche l’olio: ha questo podere in Toscana, bellissimo…'],
  [35.8, 37.5, '…dove ha tremila olivi.'],
  [37.6, 39.2, 'Me lo chiedi come se lo sapessi.'],
  [39.4, 43.4, 'È bravo anche a cucinare.'],
  [45.9, 49.7, 'Aveva questa pagina che si chiamava «Scalogno Mood»…'],
  [49.8, 51.9, '…che probabilmente seguivo solo io.'],
  [52.3, 54.9, 'Ma veramente bravo. Giampio Cappucci.'],
];
const DOTI: [number, string][] = [[28.6, 'ARTISTA'], [31.0, 'PARRUCCHIERE'], [33.0, 'OLIO'], [36.4, '3.000 OLIVI (FORSE)'], [40.2, 'CUCINA'], [48.6, 'SCALOGNO MOOD']];
const Artista: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const g = lerp(f, at('artista', 44), at('artista', 53), 0, 1);
  return (
    <Scene c="artista" lines={L_ART}>
      <AbsoluteFill style={{background: BROWN, mixBlendMode: 'color', opacity: g * 0.7}} />
      <Chip n={4} title="L’ARTISTA" col={YEL} />
      <div style={{position: 'absolute', left: 44, top: 380}}>
        {DOTI.map(([t, txt], i) => {
          const k = at('artista', t);
          if (f < k) return null;
          const a = lerp(f, k, k + 8, 0, 1, ease);
          return (
            <div key={i} style={{marginBottom: 12, transform: `translateX(${(1 - a) * -500}px)`}}>
              <span style={{display: 'inline-block', fontFamily: F.black, fontSize: 36, letterSpacing: 2, padding: '8px 18px', color: BROWN, background: `linear-gradient(100deg, ${GOLD}, #f6dba6 55%, ${GOLD2})`, boxShadow: '0 5px 0 rgba(0,0,0,.35)'}}>✓ {txt}</span>
            </div>
          );
        })}
      </div>
      <AbsoluteFill style={{border: `${14 * g}px solid ${GOLD}`, boxSizing: 'border-box', opacity: g}} />
      <AbsoluteFill style={{background: '#000', opacity: lerp(f, dur - 3, dur, 0, 1)}} />
    </Scene>
  );
};
const Pubbl: React.FC<{dur: number}> = () => (
  <Scene c="pubbl" lines={[[55.6, 58.4, 'Sto a pensare a tutta la pubblicità che gli faccio.']]} zoom={[1.1, 60, 35]} bug={false}>
    <AbsoluteFill style={{border: `14px solid ${GOLD}`, boxSizing: 'border-box'}} />
  </Scene>
);

/* ═════════ LO SPOT ═════════ */
/** testimonianze: [taglio, secondi dentro il taglio, durata voce (frame), testo] */
const Q: [string, number, number, string][] = [
  ['artista', 3.1, 54, 'Lui è\nun artista.'],
  ['psico', 13.8, 56, 'Cerco l’errore.\nNon lo trovo.'],
  ['mant', 2.6, 80, 'Li fa apposta,\nche tu li possa\nmantenere.'],
  ['artista', 5.9, 46, 'Un parrucchiere\ndella Madonna.'],
  ['insieme', 8.4, 62, 'Vi mettete d’accordo\ne ci andate insieme.'],
  ['artista', 27.1, 84, 'Veramente bravo.\nGiampio Cappucci.'],
];
const S_IN = 112, S_CARD = 104, S_LOGO = S_IN + Q.length * S_CARD, S_DUR = S_LOGO + 250;
const Filetto: React.FC<{y: number; from: number; w?: number}> = ({y, from, w = 360}) => {
  const f = useCurrentFrame();
  return <div style={{position: 'absolute', left: W / 2 - (w / 2) * lerp(f, from, from + 22, 0, 1, ease), width: w * lerp(f, from, from + 22, 0, 1, ease), top: y, height: 3, background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)`}} />;
};
const Oro: React.FC<{children: React.ReactNode; size: number; y: number; from: number; to?: number; italic?: boolean; font?: string; ls?: number; col?: string; weight?: number}> = ({children, size, y, from, to = 99999, italic, font = SERIF, ls = 0, col, weight = 500}) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  const a = lerp(f, from, from + 16, 0, 1, ease) * lerp(f, to - 10, to, 1, 0);
  return (
    <div style={{position: 'absolute', left: 70, right: 70, top: y, textAlign: 'center', opacity: a, transform: `translateY(${(1 - lerp(f, from, from + 22, 0, 1, ease)) * 34}px)`, fontFamily: font, fontStyle: italic ? 'italic' : 'normal', fontWeight: weight, fontSize: size, lineHeight: 1.14, letterSpacing: ls, whiteSpace: 'pre-line', ...(col ? {color: col} : {background: `linear-gradient(100deg, ${GOLD2} 0%, ${GOLD} 30%, #fbe6b8 50%, ${GOLD} 70%, ${GOLD2} 100%)`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent'})}}>{children}</div>
  );
};
const Carta: React.FC<{i: number}> = ({i}) => {
  const f = useCurrentFrame();
  const [c, a, , txt] = Q[i];
  const s0 = S_IN + i * S_CARD, l = f - s0;
  const ox = [62, 58, 62, 62, 60, 62][i], oy = [30, 30, 30, 30, 32, 30][i];
  return (
    <AbsoluteFill style={{background: BROWN}}>
      <AbsoluteFill style={{transform: `scale(${1.22 + l * 0.0011})`, transformOrigin: `${ox}% ${oy}%`, filter: 'grayscale(1) sepia(.62) contrast(1.12) brightness(.82)'}}>
        <Clip src={`k/c_${c}.mp4`} t={(x) => Math.min(a + ((x - s0) / FPS) * 0.55, (cutLen(c) - 2) / FPS)} />
      </AbsoluteFill>
      <AbsoluteFill style={{background: `linear-gradient(180deg, rgba(60,42,30,.55) 0%, rgba(60,42,30,0) 22%, rgba(60,42,30,0) 42%, rgba(38,26,18,.93) 72%, rgba(38,26,18,1) 100%)`}} />
      <AbsoluteFill style={{border: `2px solid ${GOLD}`, boxSizing: 'border-box', margin: 36, width: W - 72, height: H - 72, opacity: 0.8}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 150, textAlign: 'center', fontFamily: F.body, fontSize: 30, fontWeight: 800, letterSpacing: 12, color: GOLD}}>CAPPUCCI · HAIRSTYLE &amp; BEAUTY</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1050, textAlign: 'center', fontFamily: SERIF, fontSize: 220, lineHeight: 1, color: GOLD, opacity: 0.55 * lerp(l, 0, 10)}}>“</div>
      <Oro size={txt.split('\n').length > 2 ? 92 : 106} y={1200} from={s0 + 4} to={s0 + S_CARD} italic>{txt}</Oro>
      <Filetto y={1590} from={s0 + 16} />
      <Oro size={27} y={1622} from={s0 + 18} to={s0 + S_CARD} font={F.body} ls={6} col={CREAM} weight={400}>AURORA · TESTIMONIAL NON RICHIESTA</Oro>
      <AbsoluteFill style={{background: '#000', opacity: lerp(l, 0, 5, 0.9, 0) + lerp(l, S_CARD - 5, S_CARD, 0, 0.9)}} />
    </AbsoluteFill>
  );
};
const Spot: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  if (f < S_IN) {
    return (
      <AbsoluteFill style={{background: BROWN}}>
        <AbsoluteFill style={{opacity: 0.34 * lerp(f, 0, 30), filter: 'grayscale(1) sepia(.7) contrast(1.2) brightness(.8)', transform: 'scale(1.25)'}}>
          <Clip src="k/c_capelli.mp4" t={(x) => 0.2 + (x / FPS) * 0.3} />
        </AbsoluteFill>
        <AbsoluteFill style={{background: `radial-gradient(circle at 50% 46%, rgba(60,42,30,0) 0%, rgba(38,26,18,.95) 78%)`}} />
        <Filetto y={830} from={4} w={520} />
        <Oro size={66} y={870} from={6} to={60} italic>{'Aurora doveva spiegare\nun parrucchiere.'}</Oro>
        <Oro size={104} y={860} from={60} to={S_IN} italic weight={700}>{'Le è uscito\nuno spot.'}</Oro>
        <Filetto y={1130} from={62} w={520} />
        <AbsoluteFill style={{background: '#000', opacity: lerp(f, 0, 10, 1, 0)}} />
      </AbsoluteFill>
    );
  }
  if (f < S_LOGO) return <Carta i={Math.floor((f - S_IN) / S_CARD)} />;
  const l = f - S_LOGO;
  const wipe = lerp(l, 6, 62, 0, 1, ease);
  const shine = lerp(l, 70, 120, -30, 130);
  const LW = 920, LH = Math.round((920 * 638) / 992);
  return (
    <AbsoluteFill style={{background: `radial-gradient(circle at 50% 44%, #4a3526 0%, ${BROWN} 45%, #241811 100%)`}}>
      <GoldScissors from={S_LOGO + 4} y={2.15} size={0.72} />
      <div style={{position: 'absolute', left: (W - LW) / 2, top: 640, width: LW, height: LH, clipPath: `inset(0 ${(1 - wipe) * 100}% 0 0)`}}>
        <Img src={staticFile('k/logo_t.png')} style={{width: LW, height: LH}} />
        <div style={{position: 'absolute', inset: 0, background: `linear-gradient(105deg, transparent ${shine - 12}%, rgba(255,255,255,.85) ${shine}%, transparent ${shine + 12}%)`, WebkitMaskImage: `url(${staticFile('k/logo_t.png')})`, maskImage: `url(${staticFile('k/logo_t.png')})`, WebkitMaskSize: '100% 100%', maskSize: '100% 100%', mixBlendMode: 'screen'}} />
      </div>
      <Oro size={34} y={1232} from={S_LOGO + 64} font={F.body} ls={22} weight={400}>MILANO</Oro>
      <Filetto y={1310} from={S_LOGO + 70} w={460} />
      <Oro size={84} y={1345} from={S_LOGO + 78} italic>Parola di Aurora.</Oro>
      <Oro size={25} y={1505} from={S_LOGO + 112} font={F.body} ls={5} col={CREAM} weight={400}>{'TESTIMONIAL NON RICHIESTA · NON RETRIBUITA'}</Oro>
      <Oro size={46} y={1590} from={S_LOGO + 150} italic col={CREAM}>{'Appena trova il coraggio, prenota.'}</Oro>
      <AbsoluteFill style={{background: '#000', opacity: lerp(l, 0, 8, 1, 0) + lerp(f, dur - 10, dur, 0, 1)}} />
    </AbsoluteFill>
  );
};
const spotAudio: AudioCue[] = Q.map(([c, a, len], i) => ({src: `k/c_${c}.mp4`, from: S_IN + i * S_CARD + 8, start: a, len, vol: 1.15}));

/* ═════════ CHIUSURA ═════════ */
const Fine: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = spring({frame: f - 4, fps, config: {damping: 9, stiffness: 170}});
  return (
    <AbsoluteFill>
      <Burst a={PINK} b="#ff6aa6" speed={1.4} />
      <div style={{position: 'absolute', left: W / 2 - 150, top: 420, transform: `scale(${sp})`}}><Logo size={300} /></div>
      <Cap from={10} y={790} size={150} color="#fff" outline={8}>AURORA{'\n'}SPIEGA COSE</Cap>
      <Cap from={30} y={1180} size={58} font={F.hand} color={YEL} bg={NAVY} rot={-2}>torna quando le pare</Cap>
      <Cap from={52} y={1390} size={50} font={F.black} bg={NAVY}>{'Giampio, quando vuoi:\nlei è pronta. Più o meno.'}</Cap>
      <AbsoluteFill style={{background: '#000', opacity: lerp(f, dur - 14, dur - 2)}} />
    </AbsoluteFill>
  );
};

/* ═════════ SCALETTA ═════════ */
const S = (id: string, c: string, Cmp: React.FC<{dur: number}>, x: Partial<ShotDef> = {}): ShotDef => ({id, dur: cutLen(c), C: Cmp, audio: [{src: `k/c_${c}.mp4`, from: 0, start: 0, len: cutLen(c), vol: 1}], sfx: [], mus: 0.2, ...x});
const BUMP = (id: string, Cmp: React.FC<{dur: number}>): ShotDef => ({id, dur: 44, tin: 'flash', C: Cmp, sfx: [[0, 'impact', 0.8], [3, 'boing', 0.7]]});

export const CAPP_SHOTS: ShotDef[] = [
  S('cold1', 'capelli', Cold1, {mus: 1}),
  S('cold2', 'cappuccio', Cold2, {tin: 'whipL', mus: 1, sfx: [[0, 'whoosh', 0.5]]}),
  {id: 'sigla', dur: 172, tin: 'flash', C: Sigla, sfx: [[4, 'pop', 0.7], [34, 'pop', 0.7], [56, 'pop', 0.7], [84, 'boom', 0.8], [98, 'boom', 0.7], [112, 'boom', 0.8]]},
  {id: 'puntata', dur: 100, tin: 'spin', C: Puntata, sfx: [[0, 'whoosh2', 0.6], [22, 'impact', 0.9], [44, 'boing', 0.7]]},
  {id: 'recap', dur: 172, tin: 'glitch', C: Recap, mus: 0.2, audio: [{src: 'a/sv_522.m4a', from: 0, start: 0, len: 172, vol: 1}], sfx: [[0, 'rewind', 0.6]]},
  BUMP('b1', B1),
  S('psico', 'psico', Psico, {tin: 'zoom', sfx: [[at('psico', 15.0), 'impact', 0.7], [at('psico', 21.3), 'bell', 0.6]]}),
  BUMP('b2', B2),
  S('look', 'look', Look, {tin: 'zoom'}),
  S('voglio', 'voglio', Voglio, {tin: 'whipL', sfx: [[0, 'whoosh', 0.5]]}),
  {id: 'rapido', dur: 150, tin: 'glitch', C: Rapido, mus: 1, sfx: [[0, 'rewind', 0.5], [78, 'impact', 0.9]]},
  S('mant', 'mant', Mant, {tin: 'glitch'}),
  S('asciuga', 'asciuga', Asciuga, {tin: 'whipR', sfx: [[0, 'whoosh', 0.5]]}),
  S('poco', 'poco', Poco, {tin: 'whipL', sfx: [[0, 'whoosh', 0.5], [at('poco', 150.9), 'impact', 0.7]]}),
  BUMP('b3', B3),
  S('torino', 'torino', Torino, {tin: 'zoom', sfx: [[at('torino', 66.0), 'pop', 0.6]]}),
  S('insieme', 'insieme', Insieme, {tin: 'whipR', sfx: [[0, 'whoosh', 0.5], [at('insieme', 14.3), 'impact', 0.7]]}),
  BUMP('b4', B4),
  S('artista', 'artista', Artista, {tin: 'zoom', sfx: DOTI.map(([t]) => [at('artista', t), 'ding', 0.45] as [number, string, number])}),
  S('pubbl', 'pubbl', Pubbl, {tin: 'cut', mus: 1}),
  {id: 'spot', dur: S_DUR, tin: 'dip', C: Spot, audio: spotAudio, sfx: [[S_LOGO + 6, 'riser', 0.35], [S_LOGO + 62, 'ding', 0.5]]},
  {id: 'fine', dur: 170, tin: 'flash', C: Fine, sfx: [[0, 'impact', 0.7], [4, 'boing', 0.6]]},
];
const TRK = 'a/osserva.mp3';
export const CAPP_MUSIC: MusicCue[] = [
  {src: TRK, fromShot: 'cold1', toShot: 'cold2', start: 30, vol: 0.14, fin: 10, fout: 8},
  {src: 'a/sigla.mp3', fromShot: 'sigla', toShot: 'puntata', start: 3.73, vol: 0.75, fin: 1, fout: 20},
  {src: TRK, fromShot: 'recap', toShot: 'poco', start: 0, vol: 0.7, fin: 10, fout: 12},
  {src: TRK, fromShot: 'b3', toShot: 'artista', start: 3, vol: 0.7, fin: 4, fout: 40},
  {src: 'a/spot.mp3', fromShot: 'spot', toShot: 'fine', start: 0, vol: 0.9, fin: 1, fout: 30},
];
export const Capp = makeMovie(CAPP_SHOTS, CAPP_MUSIC);
