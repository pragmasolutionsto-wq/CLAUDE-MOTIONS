import React from 'react';
import {Chip, Fonti, Geo, Mark, Pin, Svg, Title, Txt, camera, proj, useCue, useScene, useT, FF} from './kit';
import {GROUND, H, INK, MESI, PAPER, RED, W, YEL, clamp, eIO, eO, inn, it, lerp, pop, prog, rnd} from './theme';

const Full: React.FC<{bg: string; children?: React.ReactNode; clip?: string}> = ({bg, children, clip}) => (
  <div style={{position: 'absolute', inset: 0, background: bg, clipPath: clip, overflow: 'hidden'}}>{children}</div>
);
const wipe = (p: number) => `inset(0 0 0 ${(1 - p) * 100}%)`;

/* ================= TITOLI ================= */
export const Titoli: React.FC = () => {
  const t = useT(); const c = useCue();
  const a = [c('t1'), c('t2'), c('t3'), c('t4'), c('t5')].map((x) => x - 0.12);
  const w = a.map((x) => eIO(prog(t, x - 0.18, x + 0.32)));
  const sec = Math.floor(t);
  const big = {s: 250, st: 84, lh: 0.88};
  return <>
    <Full bg={INK}>
      <Txt x={70} y={230} s={345} w={900} st={lerp(62, 104, inn(t, 0.1, 2.4))} c={PAPER} ls={-0.03} lh={0.9}>20:00<span style={{color: RED}}>:{String(sec % 60).padStart(2, '0')}</span></Txt>
      <Title x={84} y={600} s={130} at={c('t0', 'trentuno')} lines={['31 DICEMBRE 2027']} c={PAPER} st={110} />
    </Full>
    {w[0] > 0 && <Full bg="#FF7D1F" clip={wipe(w[0])}>
      <Svg>{Array.from({length: 48}, (_, i) => { const h = (0.18 + 0.82 * (i / 47) ** 1.5 + (rnd(i) - 0.5) * 0.12) * 900 * eO(prog(t, a[0] + i * 0.008, a[0] + 0.7 + i * 0.008)); return <rect key={i} x={i * 40} y={H - h} width={40.5} height={h} fill={`rgb(${lerp(255, 214, i / 47)},${lerp(140, 28, i / 47)},${lerp(48, 14, i / 47)})`} />; })}</Svg>
      <Title x={80} y={190} {...big} at={a[0] + 0.12} lines={["L'ANNO", 'PIÙ CALDO']} c={INK} />
    </Full>}
    {w[1] > 0 && <Full bg="#C9CFD2" clip={wipe(w[1])}>
      <Svg><path d="M-20 820 L240 760 L420 800 L610 690 L820 730 L1010 620 L1240 660 L1430 520 L1660 560 L1940 420" fill="none" stroke={RED} strokeWidth={16} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - eIO(prog(t, a[1] + 0.1, a[1] + 1.5))} /></Svg>
      <Title x={80} y={190} {...big} at={a[1] + 0.12} lines={['UNA TREGUA,', 'NON UNA PACE']} c={INK} st={76} />
    </Full>}
    {w[2] > 0 && <Full bg="#0B0C12" clip={wipe(w[2])}>
      <Stars n={150} />
      <Svg><circle cx={1500} cy={1500} r={900} fill="#2B6FD8" /><circle cx={1500} cy={1500} r={1020} fill="none" stroke={PAPER} strokeWidth={3} strokeDasharray="4 14" />
        {(() => { const an = lerp(-1.95, -0.95, prog(t, a[2], a[2] + 2.6)); return <rect x={1500 + Math.cos(an) * 1020 - 22} y={1500 + Math.sin(an) * 1020 - 22} width={44} height={44} fill={RED} transform={`rotate(${an * 57 + 90} ${1500 + Math.cos(an) * 1020} ${1500 + Math.sin(an) * 1020})`} />; })()}</Svg>
      <Title x={80} y={150} {...big} at={a[2] + 0.12} lines={['UN ITALIANO', 'AI COMANDI']} c={PAPER} />
    </Full>}
    {w[3] > 0 && <Full bg={`rgb(${lerp(150, 14, prog(t, a[3], a[3] + 1.8))},${lerp(196, 16, prog(t, a[3], a[3] + 1.8))},${lerp(230, 26, prog(t, a[3], a[3] + 1.8))})`} clip={wipe(w[3])}>
      <Svg>
        <circle cx={1430} cy={560} r={300} fill={YEL} />
        <circle cx={1430 + lerp(560, 6, eO(prog(t, a[3], a[3] + 2.1)))} cy={560 - lerp(130, 2, eO(prog(t, a[3], a[3] + 2.1)))} r={302} fill={`rgb(${lerp(150, 14, prog(t, a[3], a[3] + 1.8))},${lerp(196, 16, prog(t, a[3], a[3] + 1.8))},${lerp(230, 26, prog(t, a[3], a[3] + 1.8))})`} />
      </Svg>
      <Title x={80} y={190} {...big} at={a[3] + 0.12} lines={['6 MINUTI', 'DI BUIO']} c={PAPER} />
    </Full>}
    {w[4] > 0 && <Full bg={INK} clip={wipe(w[4])}>
      <div style={{position: 'absolute', left: 84, top: 300}}><Mark s={88} c={PAPER} jump={eIO(prog(t, a[4] + 0.5, a[4] + 1.2))} /></div>
      <Title x={76} y={420} s={236} at={a[4] + 0.2} lines={['DOPODOMANI']} c={PAPER} st={100} />
      <Txt x={84} y={730} s={54} w={520} st={96} c={PAPER} o={inn(t, c('t5', 'telegiornale'), 0.5)}>Il telegiornale di un anno che non è ancora successo</Txt>
    </Full>}
  </>;
};
export const Stars: React.FC<{n: number; dx?: number}> = ({n, dx = 0}) => <Svg>{Array.from({length: n}, (_, i) => <rect key={i} x={((rnd(i) * W + dx * (0.3 + rnd(i + 99))) % W + W) % W} y={rnd(i + 500) * H} width={1.5 + rnd(i + 50) * 2.5} height={1.5 + rnd(i + 50) * 2.5} fill={PAPER} opacity={0.25 + rnd(i + 9) * 0.65} />)}</Svg>;

/* ================= SIGLA ================= */
export const Sigla: React.FC = () => {
  const t = useT();
  const p = eIO(prog(t, 0, 1.6)), out = eIO(prog(t, 3.5, 4.3));
  const day = Math.floor(365 * eIO(prog(t, 0.1, 3.7)));
  const m = Math.min(11, Math.floor(day / 30.5));
  const R = lerp(860, 400, p) + out * 900;
  const v = {lon: lerp(-160, 12, eIO(prog(t, 0, 3.9))), lat: lerp(-10, 38, eIO(prog(t, 0, 3.9))), k: lerp(200, 330, p) + out * 1500};
  return <Full bg={INK}>
    <Geo v={v} cx={W / 2} cy={H / 2} sea="#24211B" land={PAPER} hi={{Italy: RED}} grat="#38342B" o={1 - prog(t, 3.9, 4.3)} />
    <Svg><g opacity={1 - prog(t, 3.9, 4.3)}>{Array.from({length: 365}, (_, i) => { const a = (i / 365) * Math.PI * 2 - Math.PI / 2 + p * 0.4 - 0.4; const on = i < day; const f = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334].includes(i); const r2 = R + (f ? 70 : on ? 46 : 20); return <line key={i} x1={W / 2 + Math.cos(a) * R} y1={H / 2 + Math.sin(a) * R} x2={W / 2 + Math.cos(a) * r2} y2={H / 2 + Math.sin(a) * r2} stroke={on ? RED : PAPER} strokeWidth={f ? 6 : 3} opacity={on ? 1 : 0.4} />; })}</g></Svg>
    {t < 3.9 && <><Txt x={80} y={770} s={230} w={900} st={lerp(62, 100, (t * 2) % 1)} c={PAPER} lh={0.9}>{MESI[m]}</Txt>
      <Txt x={W - 80} y={770} al="right" s={230} w={900} st={70} c={PAPER} lh={0.9}>2027</Txt></>}
    {t > 3.8 && <>
      <div style={{position: 'absolute', left: 150, top: 300}}><Mark s={110} c={PAPER} jump={eIO(prog(t, 4.2, 4.75))} /></div>
      <Title x={140} y={440} s={226} at={3.95} lines={['DOPODOMANI']} c={PAPER} st={100} from={112} />
      <Txt x={150} y={740} s={58} w={520} st={96} c={PAPER} o={inn(t, 4.6)}>Edizione del 31 dicembre 2027</Txt>
    </>}
  </Full>;
};

/* ================= REGOLE ================= */
export const Regole: React.FC = () => {
  const t = useT(); const c = useCue();
  const rows: [number, 'agenda' | 'previsione' | 'scenario', string, string][] = [
    [c('r1', 'agenda', -0.1), 'agenda', 'La data è già nel calendario', 'voti, leggi, gare, eclissi'],
    [c('r2'), 'previsione', 'Il numero ha una fonte', 'OCSE, BCE, Met Office, ONU'],
    [c('r3'), 'scenario', "È un'ipotesi nostra", 'plausibile, non promessa'],
  ];
  return <Full bg={PAPER}>
    <Title x={80} y={128} s={112} at={0.2} lines={['PRIMA, LE REGOLE']} st={92} />
    {rows.map(([at, k, a, b], i) => { const p = inn(t, at, 0.55); const y = 310 + i * 205; return <div key={k}>
      <div style={{position: 'absolute', left: 80, top: y, height: 4, width: (W - 160) * inn(t, 0.3 + i * 0.1, 0.8), background: INK}} />
      <div style={{position: 'absolute', left: 80, top: y + 40, transform: `translateX(${(1 - p) * -120}px)`, opacity: clamp(p * 3)}}><Chip k={k} s={84} /></div>
      <div style={{position: 'absolute', left: 850, top: y + 36, opacity: p, transform: `translateX(${(1 - p) * 60}px)`}}>
        <Txt s={68} w={800} st={82}>{a}</Txt><Txt s={38} w={480} st={96} style={{marginTop: 10}}>{b}</Txt></div>
    </div>; })}
  </Full>;
};

/* ================= GENNAIO ================= */
const hemi = (n: number, rows: number, r0: number, r1: number) => {
  const rs = Array.from({length: rows}, (_, i) => lerp(r0, r1, rows === 1 ? 0 : i / (rows - 1))); const tot = rs.reduce((a, b) => a + b, 0);
  const pts: {x: number; y: number; a: number}[] = []; let left = n;
  rs.forEach((r, i) => { const k = i === rows - 1 ? left : Math.round((n * r) / tot); left -= k; for (let j = 0; j < k; j++) { const a = Math.PI - (Math.PI * j) / Math.max(1, k - 1); pts.push({x: Math.cos(a) * r, y: -Math.sin(a) * r, a}); } });
  return pts.sort((p, q) => q.a - p.a);
};
const UN = hemi(193, 7, 220, 500), HOUSE = hemi(435, 9, 190, 410), SEN = hemi(100, 4, 170, 350);
export const Gennaio: React.FC = () => {
  const t = useT(); const c = useCue(); const [bg] = GROUND.gennaio;
  const s3 = eIO(prog(t, c('ge3') - 0.45, c('ge3') + 0.15)), s4 = eIO(prog(t, c('ge4') - 0.45, c('ge4') + 0.15));
  const DEM = '#1A49B8', REP = '#C92A18';
  const hem = (pts: typeof HOUSE, k: number, x: number, y: number, r: number, at: number) => pts.map((p, i) => <circle key={i} cx={x + p.x} cy={y + p.y} r={r * clamp(pop(t, at + i * (0.9 / pts.length), 0.3))} fill={i < k ? DEM : REP} />);
  const gas = (y: number, at: number) => { const cl = eIO(prog(t, at, at + 0.35)); return <g>
    <rect x={620} y={y} width={1220} height={120} fill={INK} />
    {Array.from({length: 26}, (_, i) => { const x = 1840 - ((i * 52 + t * 260) % 1352); const stop = x < 1210 && cl > 0.5; return x > 620 && x < 1800 && !stop ? <rect key={i} x={x} y={y + 48} width={28} height={24} fill={YEL} /> : null; })}
    <rect x={1190} y={y - 40 - (1 - cl) * 150} width={40} height={200} fill={RED} /></g>; };
  return <Full bg={bg}>
    <div style={{position: 'absolute', inset: 0, transform: `translateY(${-s3 * H}px)`}}>
      <Title x={80} y={130} s={170} at={0.25} lines={['UNA', 'POLTRONA', 'VUOTA']} st={80} />
      <Svg>
        {UN.map((p, i) => <rect key={i} x={1320 + p.x - 9.5} y={880 + p.y - 9.5} width={19} height={19} fill={INK} opacity={clamp(pop(t, 0.4 + i * 0.006, 0.3))} />)}
        <rect x={1270} y={750} width={100} height={120} fill={bg} stroke={RED} strokeWidth={9} strokeDasharray="22 13" strokeDashoffset={-t * 26} opacity={inn(t, c('ge1', 'poltrona'))} />
      </Svg>
      <div style={{position: 'absolute', left: 80, top: 650, opacity: inn(t, c('ge2', 'reggente') - 0.2)}}>
        <Txt s={58} w={820} st={84}>Catherine Pollard</Txt><Txt s={38} w={520} style={{marginTop: 8}}>reggente, 1 gennaio – 28 febbraio</Txt></div>
      <Txt x={80} y={790} s={38} w={700} c={INK} o={inn(t, c('ge2', 'succedeva'))}>Ultima volta: 1961</Txt>
    </div>
    <div style={{position: 'absolute', inset: 0, transform: `translateY(${(1 - s3) * H - s4 * H}px)`}}>
      <Title x={80} y={130} s={150} at={c('ge3') - 0.1} lines={['WASHINGTON', 'CAMBIA LATO']} st={82} />
      <Svg>{hem(HOUSE, 260, 560, 850, 11, c('ge3') + 0.1)}{hem(SEN, 56, 1420, 850, 17, c('ge3') + 0.5)}</Svg>
      <Txt x={560} y={762} al="center" mw={400} s={68} w={850} st={80}>260–175</Txt><Txt x={560} y={850} al="center" mw={400} s={34} w={600}>Camera</Txt>
      <Txt x={1420} y={762} al="center" mw={400} s={68} w={850} st={80}>56–44</Txt><Txt x={1420} y={850} al="center" mw={400} s={34} w={600}>Senato</Txt>
      <div style={{position: 'absolute', right: 80, top: 150, textAlign: 'right'}}><Txt s={40} w={760} c={DEM}>Democratici</Txt><Txt s={40} w={760} c={REP} style={{marginTop: 8}}>Repubblicani</Txt></div>
    </div>
    <div style={{position: 'absolute', inset: 0, transform: `translateY(${(1 - s4) * H}px)`}}>
      <Title x={80} y={130} s={150} at={c('ge4') - 0.1} lines={['GAS RUSSO,', 'SI CHIUDE']} st={82} />
      <Svg>{gas(520, c('ge4', 'chiudere'))}{gas(720, c('ge4', 'russo') + 0.35)}</Svg>
      <Txt x={80} y={530} s={50} w={800} st={86}>GNL</Txt><Txt x={80} y={586} s={34} w={540}>dal 1° gennaio</Txt>
      <Txt x={80} y={730} s={50} w={800} st={86}>Gasdotti</Txt><Txt x={80} y={786} s={34} w={540}>dall'autunno</Txt>
    </div>
    <Fonti items={[[0.6, 'agenda', "Fonte: Assemblea generale ONU, dicembre 2026"], [c('ge3'), 'agenda', 'Il nuovo Congresso si insedia il 3 gennaio. Risultati midterm 2026'], [c('ge4'), 'agenda', "Fonte: Consiglio dell'Unione europea, 26 gennaio 2026"]]} />
  </Full>;
};

/* ================= FEBBRAIO ================= */
export const Febbraio: React.FC = () => {
  const t = useT(); const c = useCue(); const sc = useScene(); const [bg] = GROUND.febbraio;
  const v = camera(t, [[0, {lon: 28, lat: 30, k: 1300}], [0.2, {lon: 34.38, lat: 31.4, k: 60000}, 3.2], [c('fe2') - 0.3, {lon: 34.36, lat: 31.38, k: 74000}, 2]]);
  const p = proj(v, 1260, 500); const P = (ll: [number, number]) => p(ll) as [number, number];
  const fe2 = inn(t, c('fe2') + 0.2, 0.8);
  const raf = P([34.25, 31.29]);
  return <Full bg="#A9C6CF">
    <Geo v={v} cx={1260} cy={500} sea="#A9C6CF" land={bg} line="#8E7448" lw={2} fine={t > 0.8} hi={{Israel: '#E6D3AF', Egypt: '#CDB07D'}} draw={(ctx, _p, path) => {
      // Striscia di Gaza: contorno schematico
      const g = {type: 'Polygon', coordinates: [[[34.22, 31.32], [34.27, 31.22], [34.37, 31.29], [34.37, 31.37], [34.48, 31.45], [34.53, 31.53], [34.565, 31.54], [34.49, 31.595], [34.38, 31.49], [34.22, 31.32]].reverse()]};
      const q = prog(t, 1.6, 3); if (q <= 0) return; ctx.globalAlpha = q; ctx.beginPath(); path(g); ctx.fillStyle = RED; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.stroke(); ctx.globalAlpha = 1; }} />
    <div style={{position: 'absolute', left: 0, top: 0, width: 900, height: H, background: `linear-gradient(90deg, #A9C6CF 76%, rgba(169,198,207,0))`}} />
    <Title x={80} y={130} s={170} at={0.25} lines={['GAZA,', 'ARRIVA', 'LA FORZA']} st={80} />
    <Txt x={80} y={660} s={46} w={620} mw={640} lh={1.2} o={inn(t, c('fe1', 'disarmare')) * (1 - fe2)}>Compito: disarmare Hamas.<br />Il mandato ONU scade a fine 2027.</Txt>
    <Pin xy={P([34.44, 31.5])} l="Striscia di Gaza" p={inn(t, 2.8)} dx={70} dy={-70} />
    {t > c('fe2', 'Rafah') - 0.2 && <><Svg>{[0, 1, 2].map((i) => { const u = (t * 0.7 + i / 3) % 1; return <rect key={i} x={raf[0] - 190 + u * 190} y={raf[1] + 120 - u * 105} width={26} height={26} fill={INK} opacity={Math.sin(u * Math.PI)} />; })}</Svg>
      <Pin xy={raf} l="Rafah" p={inn(t, c('fe2', 'Rafah'))} dx={-190} dy={34} bg={INK} /></>}
    {fe2 > 0 && <div style={{position: 'absolute', left: 80, top: 640}}>
      <Svg>{Array.from({length: 12}, (_, i) => { const on = i < 3; const o = clamp(pop(t, c('fe2', 'gru') - 0.3 + i * 0.05, 0.3)); const x = (i % 6) * 104, y = Math.floor(i / 6) * 118; return <g key={i} transform={`translate(${x},${y})`} opacity={o} stroke={INK} strokeWidth={on ? 9 : 3} fill="none" strokeDasharray={on ? undefined : '7 7'}><path d="M24 104 V14 M4 26 H86 M24 14 L70 26 M76 26 V58 M8 104 H42" /></g>; })}</Svg>
    </div>}
    <Fonti items={[[0.6, 'agenda', 'Dispiegamento atteso entro febbraio (Board of Peace, dicembre 2026)'], [c('fe2'), 'scenario', 'Ricostruzione lenta: 3 cantieri aperti ogni 12 previsti']]} />
  </Full>;
};
