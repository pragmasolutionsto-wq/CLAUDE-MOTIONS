// "Aurora spiega cose" — puntata 3: la storia di Corralejo (sera del 27 dicembre, in centro).
// Stessa formula delle altre puntate: sigla, lezioni, timbri, e solo battute vere.
// Pezzi: CUTS=corr_cuts.json DIR=c scripts/prep_cuts.sh → public/c/c_<id>.mp4 (fuori da git).
import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, Cap, Clip, F, FPS, Sub, Vignette, W, ease, lerp} from './kit';
import {makeMovie} from './Movie';
import {Bug, Burst, Chip, Logo, Lower, Sigla, mkBumper} from './Spiega';
import {Timbro} from './Capp';
import cutsJson from './corr_cuts.json';
import type {MusicCue, ShotDef} from './shots';

const PINK = '#ff3d8b', YEL = '#ffd23f', TEAL = '#19c3c9', NAVY = '#1b1464', CREAM = '#fff6e3';
const LIVE = 'IN DIRETTA DA «LOS ANGELES»';

const CUTS = cutsJson as unknown as Record<string, [string, number, number, number]>;
const cutA = (c: string) => CUTS[c][1];
const cutLen = (c: string) => Math.floor((CUTS[c][2] - CUTS[c][1]) * FPS);
const at = (c: string, sec: number) => Math.round((sec - cutA(c)) * FPS);

/** battuta: [inizio, fine (secondi del file originale), testo, chi ('' = nessuna etichetta)] */
type Line = [number, number, string, string?];
const Subs: React.FC<{c: string; lines: Line[]}> = ({c, lines}) => (
  <>
    {lines.map(([a, b, txt, who], i) => {
      const next = lines[i + 1] ? at(c, lines[i + 1][0]) : cutLen(c);
      return <Sub key={i} from={at(c, a)} to={Math.min(next, Math.max(at(c, b), at(c, a) + 30))} who={who ?? 'AURORA'} col={who === 'MEME' ? TEAL : PINK} y={1500}>{txt}</Sub>;
    })}
  </>
);
const Scene: React.FC<{c: string; lines?: Line[]; bug?: boolean; children?: React.ReactNode}> = ({c, lines = [], bug = true, children}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{transform: `scale(${lerp(f, 0, cutLen(c), 1, 1.05)})`, transformOrigin: '50% 45%', filter: 'saturate(1.12) contrast(1.04)'}}>
        <Clip src={`c/c_${c}.mp4`} t={(x) => Math.min(x, cutLen(c) - 1) / FPS} />
      </AbsoluteFill>
      <Vignette amt={0.35} />
      {bug ? <Bug live={LIVE} /> : null}
      {children}
      <Subs c={c} lines={lines} />
    </AbsoluteFill>
  );
};
/** nota a pennarello */
const Nota: React.FC<{from: number; to: number; children: string; y?: number}> = ({from, to, children, y = 1240}) => (
  <Cap from={from} to={to} y={y} size={58} font={F.hand} color={YEL} bg={NAVY} rot={-3}>{children}</Cap>
);
/** elenco che si allunga: "Corralejo è…" */
const Elenco: React.FC<{title: string; items: [number, string][]; col?: string; y?: number}> = ({title, items, col = YEL, y = 380}) => {
  const f = useCurrentFrame();
  return (
    <div style={{position: 'absolute', left: 44, top: y}}>
      <div style={{marginBottom: 12}}><span style={{display: 'inline-block', fontFamily: F.black, fontSize: 34, letterSpacing: 3, padding: '8px 18px', color: '#fff', background: NAVY}}>{title}</span></div>
      {items.map(([k, txt], i) => {
        if (f < k) return null;
        const a = lerp(f, k, k + 8, 0, 1, ease);
        return (
          <div key={i} style={{marginBottom: 10, transform: `translateX(${(1 - a) * -500}px)`}}>
            <span style={{display: 'inline-block', fontFamily: F.meme, fontSize: 50, lineHeight: 1.15, padding: '2px 20px 0', color: '#000', background: col, boxShadow: '0 5px 0 rgba(0,0,0,.35)'}}>✓ {txt}</span>
          </div>
        );
      })}
    </div>
  );
};
/** cartellino con riquadro video (l'insegna della benzina) */
const Riquadro: React.FC<{from: number; to: number; label: string}> = ({from, to, label}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < from || f >= to) return null;
  const sp = spring({frame: f - from, fps, config: {damping: 12, stiffness: 180}}) * lerp(f, to - 6, to, 1, 0);
  return (
    <div style={{position: 'absolute', right: 50, top: 330, width: 400, transform: `scale(${sp}) rotate(4deg)`, transformOrigin: '100% 0%'}}>
      <div style={{width: 400, height: 600, overflow: 'hidden', border: '12px solid #fff', boxShadow: '0 14px 0 rgba(0,0,0,.35)', position: 'relative', background: '#000'}}>
        <AbsoluteFill style={{transform: 'scale(1.9)', transformOrigin: '62% 30%'}}>
          <Clip src="c/c_insegna.mp4" t={(x) => 3.2 + (((x - from) / FPS) % 3) * 0.6} />
        </AbsoluteFill>
      </div>
      <div style={{textAlign: 'center', marginTop: -30, position: 'relative'}}><span style={{background: YEL, color: '#000', fontFamily: F.meme, fontSize: 44, padding: '2px 20px 0', display: 'inline-block'}}>{label}</span></div>
    </div>
  );
};

/* ═════════ APERTURA ═════════ */
const Loano: React.FC<{dur: number}> = () => (
  <Scene c="loano" bug={false} lines={[[0.0, 4.6, 'E non solo a Loano… ma anche a Corralejo!', '']]}>
    <Cap from={8} y={330} size={54} font={F.black} bg="rgba(0,0,0,.75)">Corralejo · 27 dicembre · sera</Cap>
  </Scene>
);
const La: React.FC<{dur: number}> = () => <Scene c="la" bug={false} lines={[[17.4, 21.2, 'Come Los Angeles. Uguale.', '']]} />;
const Nuova: React.FC<{dur: number}> = () => (
  <Scene c="nuova" bug={false} lines={[[0.1, 2.3, 'Nuova puntata di «Aurora spiega cose».', 'MEME'], [2.5, 5.3, 'Spiegaci la storia di Corralejo.', 'MEME']]} />
);
const Puntata: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Burst a={NAVY} b="#2a1f8f" speed={0.6} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 520, textAlign: 'center', opacity: lerp(f, 0, 8)}}><span style={{background: YEL, color: '#000', fontFamily: F.black, fontSize: 46, padding: '8px 30px', letterSpacing: 8}}>PUNTATA 3</span></div>
      <Cap from={8} y={650} size={76} color="#fff">OGGI AURORA SPIEGA:</Cap>
      <Cap from={22} y={790} size={170} color={PINK} anim="slam" outline={8}>{'LA STORIA DI\nCORRALEJO'}</Cap>
      <Cap from={50} y={1250} size={58} font={F.hand} color={YEL} rot={-2}>{'(fonti: nessuna)'}</Cap>
    </AbsoluteFill>
  );
};

/* ═════════ LEZIONE 1 — il sogno ═════════ */
const B1 = mkBumper(1, 'IL SOGNO', 'da Loano a Los Angeles', YEL);
const Sogno: React.FC<{dur: number}> = ({dur}) => (
  <Scene c="sogno" lines={[
    [6.2, 9.9, 'La storia di Corralejo era che c’era un grande sogno:'],
    [10.1, 12.0, 'Corralejo voleva diventare Los Angeles.'],
    [12.1, 14.7, 'E ci ha provato. E ce l’ha fatta.'],
    [14.8, 16.2, 'È partita da Loano…'],
    [18.5, 22.5, '…ci ha creduto molto, e in qualche modo ce l’ha fatta.'],
  ]}>
    <Chip n={1} title="IL SOGNO" col={YEL} />
    <Lower from={at('sogno', 6.4)} to={at('sogno', 9.9)} name="AURORA" role="storica · autodidatta" />
    <Timbro from={at('sogno', 12.6)} to={at('sogno', 15.6)} y={1090} size={104}>{'ce l’ha\nfatta'}</Timbro>
    <Elenco title="CORRALEJO, CARRIERA:" y={380} items={[[at('sogno', 15.6), 'LOANO'], [at('sogno', 19.0), 'LOS ANGELES']]} />
    <Nota from={at('sogno', 22.6)} to={dur} y={1240}>quindi: è un sogno</Nota>
  </Scene>
);
const Vegas: React.FC<{dur: number}> = () => (
  <Scene c="vegas" lines={[[8.3, 10.9, 'Los Angeles. Guarda che roba.', ''], [11.4, 12.7, 'Las Vegas.', ''], [12.8, 15.7, 'Bello, bello. Guarda che vita.', '']]}>
    <Chip n={1} title="IL SOGNO" col={YEL} />
    <Elenco title="CORRALEJO È:" items={[[at('vegas', 8.6), 'LOS ANGELES'], [at('vegas', 11.6), 'LAS VEGAS']]} />
  </Scene>
);
const Bershka: React.FC<{dur: number}> = () => (
  <Scene c="bershka" lines={[[16.3, 18.8, 'C’è anche Bershka, da qualche parte.', ''], [18.9, 20.6, 'C’è tutto.', '']]}>
    <Chip n={1} title="IL SOGNO" col={YEL} />
    <Elenco title="CORRALEJO È:" items={[[0, 'LOS ANGELES'], [0, 'LAS VEGAS'], [at('bershka', 17.2), 'BERSHKA (DA QUALCHE PARTE)']]} />
  </Scene>
);

/* ═════════ LEZIONE 2 — il fondatore ═════════ */
const B2 = mkBumper(2, 'IL FONDATORE', 'un uomo, una tosse', PINK);
const Fond: React.FC<{dur: number}> = ({dur}) => (
  <Scene c="fond" lines={[
    [24.5, 26.7, 'Chi è il fondatore di questa città?', 'MEME'],
    [26.8, 30.0, 'È uno che aveva parecchio catarro da espellere.'],
    [30.1, 34.0, 'Perché prova a dire: «Corralè…»'],
    [39.0, 41.8, 'È arrivato qua che c’era niente, immagino.'],
    [41.9, 44.0, 'C’erano le luci e i sassi.'],
    [44.1, 46.9, 'Partiva da Padova. Vicino all’Islanda.'],
    [47.9, 50.5, 'E ha detto: «Io qua ci fondo una città…'],
    [50.6, 54.6, '…che mi passa magari ’sto catarro.»'],
    [55.0, 57.7, 'Gli sarà passato? È l’unica cosa che non sappiamo.'],
  ]}>
    <Chip n={2} title="IL FONDATORE" col={PINK} />
    <Elenco title="SCHEDA DEL FONDATORE" col={CREAM} items={[[at('fond', 29.0), 'CATARRO: PARECCHIO'], [at('fond', 43.0), 'TROVA: LUCI E SASSI'], [at('fond', 45.4), 'DA: PADOVA (ISLANDA)'], [at('fond', 53.4), 'MOTIVO: LA TOSSE']]} />
    <Timbro from={at('fond', 34.4)} to={at('fond', 38.6)} y={980} col={NAVY} rot={4} size={92}>{'etimologia\n(sua)'}</Timbro>
    <Timbro from={at('fond', 55.6)} to={dur} y={1000} size={104}>{'fonte:\naurora'}</Timbro>
  </Scene>
);

/* ═════════ LEZIONE 3 — la geografia ═════════ */
const B3 = mkBumper(3, 'LA GEOGRAFIA', 'tutta la Liguria, alle Canarie', TEAL);
const Alassio: React.FC<{dur: number}> = () => (
  <Scene c="alassio" lines={[
    [0.1, 2.4, 'Là invece c’è Alassio. Lungomare.'],
    [2.5, 5.4, 'Infatti abbiamo anche il muretto…'],
    [5.5, 9.2, '…ma lo documenteremo con foto, perché avevamo voglia di fare video.'],
    [9.3, 11.6, 'È un’eccezione.'],
  ]}>
    <Chip n={3} title="LA GEOGRAFIA" col={TEAL} />
    <Elenco title="CORRALEJO È:" items={[[0, 'LOANO'], [0, 'LOS ANGELES'], [0, 'LAS VEGAS'], [at('alassio', 1.4), 'ALASSIO']]} />
  </Scene>
);
const Jack: React.FC<{dur: number}> = () => (
  <Scene c="jack" lines={[[6.1, 8.6, '…è Jake La Furia.', 'MEME'], [11.4, 13.8, 'Ho anche la stazza di Jake La Furia. Perfetto.', 'MEME']]}>
    <Lower from={at('jack', 8.8)} to={at('jack', 13.6)} name="MEME" role="ospite musicale · più o meno" />
  </Scene>
);

/* ═════════ LEZIONE 4 — l'economia ═════════ */
const B4 = mkBumper(4, 'L’ECONOMIA', 'il caso dei cinque euro', YEL);
const Comm: React.FC<{dur: number}> = () => (
  <Scene c="comm" lines={[[1.5, 4.9, 'No, parlavo della commozione che ho provato…']]}>
    <Chip n={4} title="L’ECONOMIA" col={YEL} />
  </Scene>
);
/** lo scontrino, con le voci che dice lei */
const Scontrino: React.FC<{rows: [number, string, string][]; tot: number}> = ({rows, tot}) => {
  const f = useCurrentFrame();
  if (f < rows[0][0] - 8) return null;
  const a = lerp(f, rows[0][0] - 8, rows[0][0] + 4, 0, 1, ease);
  return (
    <div style={{position: 'absolute', left: 44, top: 350, width: 470, background: '#fdfbf3', padding: '26px 28px 30px', transform: `translateY(${(1 - a) * -700}px) rotate(-3deg)`, boxShadow: '0 14px 0 rgba(0,0,0,.3)', fontFamily: '"Courier New", monospace', color: '#222'}}>
      <div style={{textAlign: 'center', fontSize: 34, fontWeight: 700, letterSpacing: 2}}>PSEUDO APERITIVO</div>
      <div style={{borderTop: '3px dashed #999', margin: '14px 0'}} />
      {rows.map(([k, n, p], i) => (f >= k ? <div key={i} style={{display: 'flex', justifyContent: 'space-between', fontSize: 34, fontWeight: 700, lineHeight: 1.5}}><span>{n}</span><span>{p}</span></div> : null))}
      {f >= tot ? (
        <>
          <div style={{borderTop: '3px dashed #999', margin: '14px 0'}} />
          <div style={{display: 'flex', justifyContent: 'space-between', fontSize: 50, fontWeight: 700, color: C.red, transform: `scale(${1 + lerp(f, tot, tot + 8, 0.25, 0)})`}}><span>TOTALE</span><span>5,00 €</span></div>
        </>
      ) : null}
    </div>
  );
};
const Aper: React.FC<{dur: number}> = () => (
  <Scene c="aper" lines={[
    [21.4, 23.9, 'Parlo di quando abbiamo fatto lo pseudo-aperitivo…'],
    [24.0, 27.9, '…dove io ho preso un succo e tu una Coca-Cola e le patatine.'],
    [28.6, 31.8, 'Cinque euro. Cinque euro!'],
  ]}>
    <Chip n={4} title="L’ECONOMIA" col={YEL} />
    <Scontrino rows={[[at('aper', 24.9), '1 SUCCO', ''], [at('aper', 26.1), '1 COCA-COLA', ''], [at('aper', 27.2), 'PATATINE', '']]} tot={at('aper', 28.6)} />
  </Scene>
);
const Pat: React.FC<{dur: number}> = ({dur}) => (
  <Scene c="pat" lines={[
    [37.7, 40.4, 'Io non mi ricordo esattamente gli anni…'],
    [40.5, 44.1, '…forse non avevo ancora la patente, quando pagavo due euro e cinquanta qualcosa.'],
    [46.1, 50.9, 'E quindi: questo è fare business.'],
  ]}>
    <Chip n={4} title="L’ECONOMIA" col={YEL} />
    <Timbro from={at('pat', 48.2)} to={dur} y={1090} size={110}>{'business'}</Timbro>
  </Scene>
);
const Canaria: React.FC<{dur: number}> = ({dur}) => (
  <Scene c="canaria" lines={[[54.3, 57.4, 'Quindi… sto adocchiando…'], [57.5, 60.9, 'Gran Canaria, mi è stato detto.'], [61.6, 62.8, 'Vediamo. Vediamo.']]}>
    <Chip n={4} title="L’ECONOMIA" col={YEL} />
    <Nota from={at('canaria', 58.2)} to={dur}>già espande l’impero</Nota>
  </Scene>
);

/* ═════════ LEZIONE 5 — lo shopping ═════════ */
const B5 = mkBumper(5, 'LO SHOPPING', 'shampoo, shock e bagagli', PINK);
const Shock: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const k = at('shock', 6.6);
  const sp = spring({frame: f - k, fps, config: {damping: 9, stiffness: 200}});
  return (
    <Scene c="shock" lines={[[2.0, 5.9, 'La prima reazione è uno shock: ma com’è possibile?'], [6.6, 8.3, 'Diciassette e novanta.'], [8.4, 11.2, 'Questa roba è… terra degli dèi.']]}>
      <Chip n={5} title="LO SHOPPING" col={PINK} />
      {f >= k ? (
        <div style={{position: 'absolute', right: 60, top: 1060, transform: `scale(${sp}) rotate(8deg)`, background: YEL, border: '10px solid #000', borderRadius: 24, padding: '6px 34px 0', fontFamily: F.meme, fontSize: 150, color: '#000', boxShadow: '0 14px 0 rgba(0,0,0,.35)', opacity: lerp(f, dur - 6, dur, 1, 0)}}>17,90 €</div>
      ) : null}
    </Scene>
  );
};
const Pesano: React.FC<{dur: number}> = () => (
  <Scene c="pesano" lines={[[17.0, 18.6, 'Questi shampoo pesano.'], [20.0, 21.6, 'Come faccio?'], [22.4, 23.9, '«Puoi imbarcarli.»', '']]}>
    <Chip n={5} title="LO SHOPPING" col={PINK} />
    <Nota from={at('pesano', 18.2)} to={at('pesano', 22.2)}>problema: il bagaglio</Nota>
  </Scene>
);
const Casa: React.FC<{dur: number}> = ({dur}) => (
  <Scene c="casa" lines={[[25.4, 29.8, 'Questa…'], [30.3, 32.9, '…è la casa del capello che io vorrei.'], [33.2, 35.6, 'Tutto. Tutto insieme.']]}>
    <Chip n={5} title="LO SHOPPING" col={PINK} />
    <Timbro from={at('casa', 31.4)} to={dur} y={1090} size={100}>{'la casa\ndel capello'}</Timbro>
  </Scene>
);

/* ═════════ LEZIONE 6 — le lingue ═════════ */
const B6 = mkBumper(6, 'LE LINGUE', 'spagnolo per stuzzicadenti', TEAL);
const Voce: React.FC<{from: number; to: number; it: string; es: string; y: number}> = ({from, to, it, es, y}) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  const a = lerp(f, from, from + 10, 0, 1, ease) * lerp(f, to - 6, to, 1, 0);
  return (
    <div style={{position: 'absolute', left: 60, right: 60, top: y, opacity: a, transform: `translateY(${(1 - a) * 40}px)`, background: CREAM, borderLeft: `16px solid ${TEAL}`, padding: '20px 30px 22px', boxShadow: '0 10px 0 rgba(0,0,0,.3)'}}>
      <div style={{fontFamily: F.black, fontSize: 30, letterSpacing: 4, color: NAVY}}>DIZIONARIO AURORA · ITA → ESP</div>
      <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 46, color: '#333', marginTop: 6}}>{it} <span style={{color: TEAL}}>→</span></div>
      <div style={{fontFamily: F.meme, fontSize: 92, lineHeight: 1.05, color: PINK}}>{es}</div>
    </div>
  );
};
const Stuzz: React.FC<{dur: number}> = ({dur}) => (
  <Scene c="stuzz" lines={[
    [0.0, 2.2, 'No no no, non so come si dice.'],
    [2.3, 5.0, 'Cercalo su Google: «stuzzicadenti».'],
    [5.1, 7.4, 'Vai, arriva, arriva. È tuo.', ''],
    [8.6, 10.0, 'Neanch’io lo so.'],
    [10.1, 11.8, '«Stuzzicadentos?»'],
    [11.9, 14.6, 'Italiano: stuzzicadenti.'],
    [17.1, 18.7, 'Ma come si dice? Non lo so.'],
    [18.8, 21.6, '«Troncos de… legnos. De legnos.»'],
    [23.4, 26.2, 'Ti è andata bene. — Mi è andata bene.', ''],
  ]}>
    <Chip n={6} title="LE LINGUE" col={TEAL} />
    <Voce from={at('stuzz', 10.3)} to={at('stuzz', 16.6)} y={360} it="stuzzicadenti" es="STUZZICADENTOS" />
    <Voce from={at('stuzz', 19.2)} to={at('stuzz', 23.2)} y={360} it="stuzzicadenti" es="TRONCOS DE LEGNOS" />
    <Timbro from={at('stuzz', 23.6)} to={dur} y={1090} size={100}>{'è andata\nbene'}</Timbro>
  </Scene>
);

/* ═════════ LEZIONE 7 — l'inchiesta ═════════ */
const B7 = mkBumper(7, 'L’INCHIESTA', 'dal parcheggio, sulla benzina', YEL);
const Parch: React.FC<{dur: number}> = ({dur}) => (
  <Scene c="parch" lines={[
    [10.9, 13.2, 'Allora: siamo in un fantastico parcheggio.', ''],
    [13.3, 14.4, '«È la regina dell’intervista.»', ''],
    [14.5, 17.5, 'Siamo in un parcheggio bello, con il monumento…', ''],
    [18.4, 21.1, '…secondo me, alla grazia. 1,485.', ''],
    [21.2, 23.8, 'Non so se siete d’accordo.', ''],
  ]}>
    <Chip n={7} title="L’INCHIESTA" col={YEL} />
    <Riquadro from={at('parch', 16.6)} to={dur} label="IL MONUMENTO" />
  </Scene>
);
const Benz: React.FC<{dur: number}> = () => (
  <Scene c="benz" lines={[[25.6, 28.8, 'E la benzina…', ''], [29.1, 31.4, 'Mamma mia, quanti ricordi.', '']]}>
    <Chip n={7} title="L’INCHIESTA" col={YEL} />
  </Scene>
);
const Prezzi: React.FC<{dur: number}> = () => (
  <Scene c="prezzi" lines={[
    [37.1, 38.6, 'Era 1,6.', ''],
    [38.7, 41.6, 'Quando ho preso la patente era 1,3.', ''],
    [43.9, 45.6, 'Era bassa. Era bassissima.', ''],
    [45.7, 48.0, 'Anche 1,2, io mi ricordo.', ''],
  ]}>
    <Chip n={7} title="L’INCHIESTA" col={YEL} />
    <Elenco title="LA BENZINA, UNA VOLTA:" col={CREAM} items={[[at('prezzi', 37.8), '1,6'], [at('prezzi', 41.1), '1,3'], [at('prezzi', 46.7), '1,2']]} />
  </Scene>
);
const Piaciuta: React.FC<{dur: number}> = () => (
  <Scene c="piaciuta" lines={[[56.2, 58.9, 'E quindi: questa Los Angeles vi è piaciuta?', ''], [59.0, 60.0, 'O cosa vi ricorda?', '']]}>
    <Chip n={7} title="L’INCHIESTA" col={YEL} />
  </Scene>
);
const Aquilone: React.FC<{dur: number}> = ({dur}) => (
  <Scene c="aquilone" lines={[[69.3, 72.2, 'Era meglio l’aquilone, forse.', '']]}>
    <Timbro from={at('aquilone', 70.6)} to={dur} y={1090} size={96}>{'era meglio\nl’aquilone'}</Timbro>
  </Scene>
);
const Divano: React.FC<{dur: number}> = () => (
  <Scene c="divano" lines={[[83.2, 85.4, 'Quindi stasera cosa faremo?', ''], [85.9, 87.4, 'Quale divano?', ''], [88.3, 91.9, 'Il divano della sala. Ecco.', '']]} />
);
const Tarocchi: React.FC<{dur: number}> = ({dur}) => (
  <Scene c="tarocchi" lines={[[94.4, 95.9, 'Abbiamo preso le carte, però.', ''], [96.0, 98.2, 'No, però sono i tarocchi napoletani.', '']]}>
    <Nota from={at('tarocchi', 96.6)} to={dur}>programma della serata</Nota>
  </Scene>
);

/* ═════════ CHIUSURA ═════════ */
const Fine: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = spring({frame: f - 4, fps, config: {damping: 9, stiffness: 170}});
  const rows: [number, string][] = [[40, 'Corralejo voleva diventare Los Angeles.'], [78, 'Fondata da un padovano con la tosse.'], [116, 'Aperitivo: cinque euro.']];
  return (
    <AbsoluteFill>
      <Burst a={PINK} b="#ff6aa6" speed={1.4} />
      <div style={{position: 'absolute', left: W / 2 - 130, top: 300, transform: `scale(${sp})`}}><Logo size={260} /></div>
      <Cap from={10} y={620} size={130} color="#fff" outline={8}>{'AURORA\nSPIEGA COSE'}</Cap>
      <div style={{position: 'absolute', left: 80, right: 80, top: 980}}>
        <div style={{fontFamily: F.black, fontSize: 36, letterSpacing: 6, color: NAVY, opacity: lerp(f, 30, 40), marginBottom: 14}}>OGGI ABBIAMO IMPARATO CHE:</div>
        {rows.map(([k, t], i) => (
          <div key={i} style={{opacity: lerp(f, k, k + 8), transform: `translateX(${(1 - lerp(f, k, k + 10, 0, 1, ease)) * -200}px)`, marginBottom: 14}}>
            <span style={{background: NAVY, color: '#fff', fontFamily: F.body, fontWeight: 800, fontSize: 44, lineHeight: 1.5, padding: '6px 20px', boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone'}}>{t}</span>
          </div>
        ))}
      </div>
      <Cap from={156} y={1500} size={60} font={F.hand} color={YEL} bg={NAVY} rot={-2}>(lo dice lei)</Cap>
      <AbsoluteFill style={{background: '#000', opacity: lerp(f, dur - 14, dur - 2)}} />
    </AbsoluteFill>
  );
};

/* ═════════ SCALETTA ═════════ */
const S = (id: string, Cmp: React.FC<{dur: number}>, x: Partial<ShotDef> = {}): ShotDef => ({id, dur: cutLen(id), C: Cmp, audio: [{src: `c/c_${id}.mp4`, from: 0, start: 0, len: cutLen(id), vol: 1}], sfx: [], mus: 0.2, ...x});
const BUMP = (id: string, Cmp: React.FC<{dur: number}>): ShotDef => ({id, dur: 44, tin: 'flash', C: Cmp, sfx: [[0, 'impact', 0.8], [3, 'boing', 0.7]]});
const W_ = (x: Partial<ShotDef> = {}): Partial<ShotDef> => ({tin: 'whipL', sfx: [[0, 'whoosh', 0.5]], ...x});

export const CORR_SHOTS: ShotDef[] = [
  S('loano', Loano),
  S('la', La, {tin: 'glitch'}),
  S('nuova', Nuova, W_()),
  {id: 'sigla', dur: 172, tin: 'flash', C: Sigla, sfx: [[4, 'pop', 0.7], [34, 'pop', 0.7], [56, 'pop', 0.7], [84, 'boom', 0.8], [98, 'boom', 0.7], [112, 'boom', 0.8]]},
  {id: 'puntata', dur: 96, tin: 'spin', C: Puntata, sfx: [[0, 'whoosh2', 0.6], [22, 'impact', 0.9]]},
  BUMP('b1', B1),
  S('sogno', Sogno, {tin: 'zoom', sfx: [[at('sogno', 12.6), 'impact', 0.7], [at('sogno', 15.6), 'ding', 0.5], [at('sogno', 19.0), 'ding', 0.5]]}),
  S('vegas', Vegas, W_({sfx: [[0, 'whoosh', 0.5], [at('vegas', 8.6), 'ding', 0.5], [at('vegas', 11.6), 'ding', 0.5]]})),
  S('bershka', Bershka, {tin: 'cut', sfx: [[at('bershka', 17.2), 'ding', 0.5]]}),
  BUMP('b2', B2),
  S('fond', Fond, {tin: 'zoom', sfx: [[at('fond', 29.0), 'ding', 0.45], [at('fond', 34.4), 'bell', 0.5], [at('fond', 43.0), 'ding', 0.45], [at('fond', 45.4), 'ding', 0.45], [at('fond', 53.4), 'ding', 0.45], [at('fond', 55.6), 'impact', 0.7]]}),
  BUMP('b3', B3),
  S('alassio', Alassio, {tin: 'zoom', sfx: [[at('alassio', 1.4), 'ding', 0.5]]}),
  S('jack', Jack, W_()),
  BUMP('b4', B4),
  S('comm', Comm, {tin: 'zoom'}),
  S('aper', Aper, {tin: 'glitch', sfx: [[at('aper', 24.9), 'tick', 0.6], [at('aper', 26.1), 'tick', 0.6], [at('aper', 27.2), 'tick', 0.6], [at('aper', 28.6), 'bell', 0.7]]}),
  S('pat', Pat, {tin: 'glitch', sfx: [[at('pat', 48.2), 'impact', 0.7]]}),
  S('canaria', Canaria, {tin: 'glitch'}),
  BUMP('b5', B5),
  S('shock', Shock, {tin: 'zoom', sfx: [[at('shock', 6.6), 'boom', 0.7]]}),
  S('pesano', Pesano, {tin: 'glitch'}),
  S('casa', Casa, {tin: 'glitch', sfx: [[at('casa', 31.4), 'impact', 0.7]]}),
  BUMP('b6', B6),
  S('stuzz', Stuzz, {tin: 'zoom', sfx: [[at('stuzz', 10.3), 'pop', 0.6], [at('stuzz', 19.2), 'pop', 0.6], [at('stuzz', 23.6), 'impact', 0.7]]}),
  BUMP('b7', B7),
  S('parch', Parch, {tin: 'zoom', sfx: [[at('parch', 16.6), 'pop', 0.6]]}),
  S('benz', Benz, {tin: 'cut'}),
  S('prezzi', Prezzi, {tin: 'glitch', sfx: [[at('prezzi', 37.8), 'ding', 0.45], [at('prezzi', 41.1), 'ding', 0.45], [at('prezzi', 46.7), 'ding', 0.45]]}),
  S('piaciuta', Piaciuta, {tin: 'glitch'}),
  S('aquilone', Aquilone, {tin: 'glitch', mus: 0.1, sfx: [[at('aquilone', 70.6), 'impact', 0.8]]}),
  S('divano', Divano, W_()),
  S('tarocchi', Tarocchi, {tin: 'cut'}),
  {id: 'fine', dur: 230, tin: 'flash', C: Fine, sfx: [[0, 'impact', 0.7], [4, 'boing', 0.6], [40, 'pop', 0.5], [78, 'pop', 0.5], [116, 'pop', 0.5]]},
];
const TRK = 'a/osserva.mp3';
export const CORR_MUSIC: MusicCue[] = [
  {src: 'a/chill.mp3', fromShot: 'loano', toShot: 'nuova', start: 4, vol: 0.5, fin: 10, fout: 8},
  {src: 'a/sigla.mp3', fromShot: 'sigla', toShot: 'puntata', start: 3.73, vol: 0.75, fin: 1, fout: 20},
  {src: TRK, fromShot: 'b1', toShot: 'fond', start: 0, vol: 0.7, fin: 4, fout: 14},
  {src: TRK, fromShot: 'b3', toShot: 'canaria', start: 2, vol: 0.7, fin: 4, fout: 14},
  {src: TRK, fromShot: 'b5', toShot: 'stuzz', start: 0, vol: 0.7, fin: 4, fout: 14},
  {src: TRK, fromShot: 'b7', toShot: 'tarocchi', start: 2, vol: 0.7, fin: 4, fout: 10},
  {src: 'a/sigla.mp3', fromShot: 'fine', toShot: 'fine', start: 3.75, vol: 0.7, fin: 2, fout: 30},
];
export const Corr = makeMovie(CORR_SHOTS, CORR_MUSIC);
