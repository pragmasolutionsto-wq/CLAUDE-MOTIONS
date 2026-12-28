import React from 'react';
import {FF, Fonti, Geo, Pin, Svg, Title, Txt, camera, proj, useCue, useT} from './kit';
import {Stars} from './scene1';
import {GROUND, H, INK, PAPER, RED, W, YEL, clamp, eIO, eO, inn, it, lerp, pop, prog, rnd} from './theme';

const Full: React.FC<{bg: string; children?: React.ReactNode; style?: React.CSSProperties}> = ({bg, children, style}) => <div style={{position: 'absolute', inset: 0, background: bg, overflow: 'hidden', ...style}}>{children}</div>;

/* ================= MARZO ================= */
const blob = (seed: number, r: number) => Array.from({length: 40}, (_, i) => { const a = (i / 40) * Math.PI * 2; const q = r * (1 + 0.16 * Math.sin(a * (2 + Math.floor(rnd(seed) * 3)) + seed) + 0.1 * Math.sin(a * (4 + Math.floor(rnd(seed + 3) * 4)) + seed * 2)); return `${i ? 'L' : 'M'}${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}`; }).join('') + 'Z';
export const Marzo: React.FC = () => {
  const t = useT(); const c = useCue(); const [bg] = GROUND.marzo;
  const s2 = eIO(prog(t, c('ma2') - 0.4, c('ma2') + 0.2)), s3 = eIO(prog(t, c('ma3') - 0.35, c('ma3') + 0.25));
  const fix = eIO(prog(t, c('ma1', 'corregge'), c('ma1', 'corregge', 1.1)));
  const N = 34;
  const G = '#0E6B45';
  return <Full bg={bg}>
    <div style={{position: 'absolute', inset: 0, transform: `translateX(${-s2 * W}px)`}}>
      <Svg style={{clipPath: 'inset(108px 0 74px 0)'}}>{Array.from({length: N}, (_, i) => {
        const y = -40 + i * 34, ph = i * 0.36 + t * 0.9, x = 1360, A = 270; const xa = x + Math.sin(ph) * A, xb = x - Math.sin(ph) * A, z = Math.cos(ph); const bad = i === 15; const col = bad ? (fix < 0.5 ? RED : G) : INK; const br = bad ? Math.abs(1 - fix * 2) * 0.35 : 0;
        return <g key={i}>
          <line x1={xa} y1={y} x2={lerp(xa, xb, 0.5 - br)} y2={y} stroke={col} strokeWidth={bad ? 16 : 7} /><line x1={xb} y1={y} x2={lerp(xa, xb, 0.5 + br)} y2={y} stroke={col} strokeWidth={bad ? 16 : 7} opacity={bad ? 1 : 0.55} />
          <circle cx={xa} cy={y} r={14 + z * 6} fill={col} /><circle cx={xb} cy={y} r={14 - z * 6} fill={col} /></g>; })}
        <g opacity={inn(t, c('ma1', 'DNA')) }><path d={`M1040 ${-40 + 15 * 34} H880`} stroke={fix < 0.5 ? RED : G} strokeWidth={6} /></g>
      </Svg>
      <Title x={80} y={130} s={170} at={0.25} lines={['IL DNA', 'SI CORREGGE', 'DA DENTRO']} st={76} />
      <Txt x={80} y={690} s={150} w={880} st={90} o={inn(t, c('ma1', 'dieci'))}>10 MAR</Txt>
      <Txt x={620} y={712} s={40} w={620} lh={1.2} o={inn(t, c('ma1', 'infusione') - 0.3)}>Una sola<br />infusione</Txt>
    </div>
    <div style={{position: 'absolute', inset: 0, transform: `translateX(${(1 - s2) * W - s3 * W}px)`}}>
      <Title x={80} y={130} s={170} at={c('ma2') - 0.1} lines={['UNA CURA', 'PER OGNI', 'PAZIENTE']} st={76} />
      <Txt x={80} y={690} s={150} w={880} st={90} o={inn(t, c('ma2', 'ventotto'))}>28 GIU</Txt>
      <Svg>{Array.from({length: 12}, (_, i) => { const x = 1010 + (i % 4) * 235, y = 230 + Math.floor(i / 4) * 235; const o = pop(t, c('ma2') + 0.2 + i * 0.05); const m = eIO(prog(t, c('ma2', 'tumore') + i * 0.07, c('ma2', 'tumore') + 0.6 + i * 0.07)); return <g key={i} transform={`translate(${x},${y})`}>
        <path d={blob(i + 1, 84 * clamp(o))} fill={RED} /><path d={blob(i + 1, 84)} fill="none" stroke={G} strokeWidth={12} strokeLinejoin="round" transform={`translate(${(1 - m) * 60},${(1 - m) * -60}) scale(${lerp(1.5, 1.14, m)}) rotate(${(1 - m) * 40})`} opacity={m} /></g>; })}</Svg>
    </div>
    <div style={{position: 'absolute', inset: 0, transform: `translateX(${(1 - s3) * W}px)`}}>
      {[['10 MAR', 'terapia genica in vivo', 'arrivano'], ['28 GIU', 'cura su misura, melanoma', 'due']].map(([d, l, w], i) => { const at = c('ma3', w) + i * 0.1; const p = prog(t, at, at + 0.22); return <div key={d} style={{position: 'absolute', left: 110 + i * 920, top: 160}}>
        <Txt s={76} w={860} st={88}>{d}</Txt><Txt s={38} w={540} style={{marginTop: 6}}>{l}</Txt>
        {t >= at && <div style={{marginTop: 30, width: 740, border: `22px solid ${G}`, color: G, fontFamily: FF, fontWeight: 900, fontSize: 380, lineHeight: 1.0, textAlign: 'center', fontStretch: '110%', paddingBottom: 10, transform: `rotate(${i ? 4 : -5}deg) scale(${lerp(1.7, 1, eO(p))})`, opacity: clamp(p * 2)}}>SÌ</div>}
      </div>; })}
    </div>
    <Fonti items={[[0.6, 'agenda', 'Decisione FDA su lonvo-z (angioedema ereditario): 10 marzo'], [c('ma2'), 'agenda', 'Decisione FDA su intismeran autogene: 28 giugno'], [c('ma3'), 'scenario', 'Entrambe le decisioni sono positive']]} />
  </Full>;
};

/* ================= APRILE ================= */
export const Aprile: React.FC = () => {
  const t = useT(); const c = useCue();
  const v = camera(t, [[0, {lon: 8, lat: 47, k: 1500}], [0.1, {lon: 1.5, lat: 47, k: 2700}, 1.8], [c('ap2') - 0.2, {lon: 3, lat: 46.5, k: 2050}, 1.6]]);
  const cx = 1230, cy = 520; const p = proj(v, cx, cy); const P = (ll: [number, number]) => p(ll) as [number, number];
  const T = [0.6, c('ap2', 'Spagna'), c('ap2', 'Polonia'), c('ap2', 'Italia')]; const N = ['France', 'Spain', 'Poland', 'Italy']; const C = ['#1C4FC4', '#F2B21B', '#EE3A1F', '#0E7A4F'];
  const hi: Record<string, string> = {}; N.forEach((n, i) => { if (t > T[i]) hi[n] = C[i]; });
  const s = eIO(prog(t, c('ap3') - 0.4, c('ap3') + 0.2));
  const qm = inn(t, c('ap2', 'metà') - 0.2);
  return <Full bg={PAPER}>
    <div style={{position: 'absolute', inset: 0, transform: `translateY(${-s * H}px)`}}>
      <Geo v={v} cx={cx} cy={cy} sea={PAPER} land="#DAD2C2" line={PAPER} lw={3} hi={hi} />
      <div style={{position: 'absolute', left: 0, top: 0, width: 780, height: H, background: `linear-gradient(90deg, ${PAPER} 78%, transparent)`}} />
      <Title x={80} y={130} s={170} at={0.25} lines={['LA CATENA', 'DEL VOTO']} st={76} />
      <Pin xy={P([2.4, 47])} l="Francia" sub="11 e 25 aprile" p={inn(t, c('ap1', 'undici') - 0.2)} bg={C[0]} dx={-40} dy={-30} />
      <Pin xy={P([-4, 40])} l="Spagna" sub="entro agosto" p={inn(t, T[1])} bg={INK} dx={-90} dy={-20} />
      <Pin xy={P([19.3, 52])} l="Polonia" sub="autunno" p={inn(t, T[2])} bg={INK} dx={-60} dy={-30} />
      <Pin xy={P([12.4, 42.6])} l="Italia" sub="entro il 22 dicembre" p={inn(t, T[3])} bg={INK} dx={20} dy={10} />
      {qm > 0 && <div style={{position: 'absolute', left: 80, top: 540, opacity: qm}}><Txt s={250} w={900} st={lerp(62, 84, qm)} c={RED} lh={0.9}>47%</Txt><Txt s={40} w={600} lh={1.2} style={{marginTop: 6}}>degli abitanti dell'Unione<br />vive in questi quattro paesi</Txt></div>}
    </div>
    <Full bg={RED} style={{transform: `translateY(${(1 - s) * H}px)`}}>
      <Title x={80} y={150} s={190} at={c('ap3') - 0.05} lines={['CHI HA', 'VINTO?']} st={82} c={PAPER} />
      <div style={{position: 'absolute', left: 900, top: 150, width: 800, height: 700, background: PAPER, transform: `rotate(${lerp(7, 2.5, inn(t, c('ap3'), 1.2))}deg)`, boxShadow: '18px 22px 0 rgba(21,19,15,.9)'}}>
        <Txt x={60} y={46} s={40} w={800} st={96} c={INK}>SCHEDA</Txt>
        {[0, 1, 2, 3].map((i) => <div key={i} style={{position: 'absolute', left: 60, top: 140 + i * 130, display: 'flex', gap: 34, alignItems: 'center'}}><div style={{width: 74, height: 74, border: `7px solid ${INK}`, boxSizing: 'border-box'}} /><div style={{height: 54, width: [470, 390, 520, 350][i] * inn(t, c('ap3', 'diciamo') - 0.3 + i * 0.12, 0.4), background: INK}} /></div>)}
      </div>
      <Txt x={84} y={620} s={54} w={600} lh={1.18} c={PAPER} o={inn(t, c('ap3', 'voti'))}>I voti li conta chi scrutina,<br />non chi immagina.</Txt>
    </Full>
    <Fonti items={[[0.6, 'agenda', 'Date annunciate dall\'Eliseo il 23 dicembre 2026, decreto atteso a gennaio'], [c('ap2'), 'agenda', 'Scadenze di legge. Popolazione: stime su dati Eurostat'], [c('ap3') + 0.1, 'agenda', 'Il voto. Non il risultato']]} />
  </Full>;
};

/* ================= MAGGIO ================= */
export const Maggio: React.FC = () => {
  const t = useT(); const c = useCue(); const [bg] = GROUND.maggio;
  const v = camera(t, [[0, {lon: 45, lat: 28, k: 1100}], [0.1, {lon: 56.0, lat: 26.3, k: 14500}, 2.6]]);
  const cx = 1180, cy = 520; const p = proj(v, cx, cy); const P = (ll: [number, number]) => p(ll) as [number, number];
  const s2 = eIO(prog(t, c('mg2') - 0.4, c('mg2') + 0.2)), s3 = eIO(prog(t, c('mg3') - 0.4, c('mg3') + 0.2));
  const route: [number, number][] = [[54.2, 26.0], [55.2, 26.25], [56.0, 26.55], [56.5, 26.62], [56.85, 26.3], [57.1, 25.7], [57.9, 25.1]];
  const at = (u: number) => { const q = clamp(u) * (route.length - 1), i = Math.min(route.length - 2, Math.floor(q)); return P([lerp(route[i][0], route[i + 1][0], q - i), lerp(route[i][1], route[i + 1][1], q - i)]); };
  // grafico: stime sul Brent 2027
  const X = (d: number) => 640 + ((d - 60) / 90) * 1160;
  const rows: [string, number, number, string][] = [['ING', 77, 77, '77'], ['Barclays', 88, 88, '88'], ['Vanda Insights', 80, 90, '80–90'], ['Goldman Sachs', 88, 88, '88']];
  const sc = c('mg2', 'corridoio');
  const cart = c('mg4');
  return <Full bg={bg}>
    <div style={{position: 'absolute', inset: 0, transform: `translateX(${-s2 * W}px)`}}>
      <Geo v={v} cx={cx} cy={cy} sea="#9FC3CC" land={bg} line="#B98059" lw={2} fine={t > 0.9} hi={{Iran: '#E5A583'}} />
      <Svg><polyline points={route.map((r) => P(r).join(',')).join(' ')} fill="none" stroke={INK} strokeWidth={4} strokeDasharray="4 12" opacity={inn(t, 2)} />
        {Array.from({length: 9}, (_, i) => { const slow = prog(t, c('mg1', 'guerra') + 0.4, c('mg1', 'guerra') + 1.2); const u = ((t * 0.09 + i / 9) % 1); const q = at(u), q2 = at(u + 0.02); const a = Math.atan2(q2[1] - q[1], q2[0] - q[0]) * 57.3; return <g key={i} transform={`translate(${q[0]},${q[1]}) rotate(${a})`} opacity={inn(t, 2.2) * (i % 5 === 0 ? 1 : 1 - slow * 0)}><path d="M-30 -11 H20 L36 0 L20 11 H-30 Z" fill={i % 5 ? INK : RED} /></g>; })}
      </Svg>
      <div style={{position: 'absolute', left: 0, top: 0, width: 900, height: H, background: `linear-gradient(90deg, ${bg} 50%, rgba(246,198,168,0))`}} />
      <Title x={80} y={130} s={170} at={0.25} lines={['HORMUZ,', 'IL RUBINETTO']} st={72} />
      <Txt x={80} y={520} s={250} w={900} st={84} c={RED} o={inn(t, c('mg1', 'quinto'))} style={{WebkitTextStroke: `14px ${bg}`, paintOrder: 'stroke'}}>1/5</Txt>
      <Txt x={80} y={770} s={40} w={680} lh={1.15} o={inn(t, c('mg1', 'quinto') + 0.2)} style={{background: bg, padding: '6px 12px', marginLeft: -12}}>del petrolio mondiale passava da qui</Txt>
      <Pin xy={P([55.6, 27.6])} l="Iran" p={inn(t, 2.4)} s={44} dx={0} dy={-20} /><Pin xy={P([56.4, 24.6])} l="Oman" p={inn(t, 2.6)} s={44} dx={-140} dy={0} />
    </div>
    <div style={{position: 'absolute', inset: 0, transform: `translateX(${(1 - s2) * W}px) translateY(${-s3 * H}px)`}}>
      <Title x={80} y={122} s={130} at={c('mg2') - 0.1} lines={['QUANTO COSTA UN BARILE']} st={84} />
      <Txt x={84} y={262} s={38} w={560}>Brent, media 2027, dollari</Txt>
      <Svg>
        {[60, 80, 100, 120, 140].map((d) => <line key={d} x1={X(d)} y1={350} x2={X(d)} y2={840} stroke={INK} strokeWidth={2} opacity={0.22} />)}
        {rows.map(([n, a, b], i) => { const q = inn(t, c('mg2') + 0.3 + i * 0.16, 0.7); const y = 410 + i * 92; const g = i === 3; return <g key={n}><line x1={X(60)} x2={lerp(X(60), X(a), q)} y1={y} y2={y} stroke={INK} strokeWidth={g ? 6 : 3} opacity={g ? 1 : 0.5} />{q > 0.5 && <rect x={X(a) - (a === b ? 20 : 0)} y={y - 20} width={Math.max(40, X(b) - X(a))} height={40} fill={g ? RED : INK} />}</g>; })}
        <g opacity={inn(t, sc)}><rect x={lerp(X(92), X(75), eIO(prog(t, c('mg2', 'scende') - 0.2, c('mg2', 'scende') + 0.9)))} y={778} width={44} height={44} fill={YEL} stroke={INK} strokeWidth={6} strokeDasharray="13 8" /></g>
      </Svg>
      {rows.map(([n, , b, l], i) => <React.Fragment key={n}><Txt x={80} y={386 + i * 92} s={44} w={i === 3 ? 850 : 640} st={88} o={inn(t, c('mg2') + 0.3 + i * 0.16)}>{n}</Txt><Txt x={X(b) + 40} y={384 + i * 92} s={48} w={850} st={86} c={i === 3 ? RED : INK} o={inn(t, c('mg2') + 0.7 + i * 0.16)}>{l}</Txt></React.Fragment>)}
      <Txt x={80} y={776} s={44} w={760} st={88} o={inn(t, sc)}>Corridoio aperto</Txt><Txt x={X(92) + 90} y={778} s={42} w={760} st={86} o={inn(t, c('mg2', 'scende'))}>scende, ma non torna quello di prima</Txt>
      {[60, 80, 100, 120, 140].map((d) => <Txt key={d} x={X(d)} y={850} al="center" mw={120} s={28} w={600}>{d}</Txt>)}
    </div>
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', transform: `translateY(${(1 - s3) * H}px)`}}>
      <Title x={80} y={130} s={170} at={c('mg3') - 0.1} lines={['IL CONTO', 'ALLA CASSA']} st={76} />
      {/* scontrino */}
      <div style={{position: 'absolute', left: 1060, top: lerp(-820, 84, eO(prog(t, c('mg3') + 0.1, c('mg3', 'zero') + 0.4))), width: 700, height: 830, background: '#FFFDF8', color: INK, clipPath: 'polygon(0 0,100% 0,100% 97%,95% 100%,90% 97%,85% 100%,80% 97%,75% 100%,70% 97%,65% 100%,60% 97%,55% 100%,50% 97%,45% 100%,40% 97%,35% 100%,30% 97%,25% 100%,20% 97%,15% 100%,10% 97%,5% 100%,0 97%)'}}>
        <Txt x={50} y={54} s={48} w={860} st={100}>ITALIA 2027</Txt><Txt x={50} y={116} s={29} w={500}>Previsioni OCSE, 4 dicembre 2026</Txt>
        <div style={{position: 'absolute', left: 50, right: 50, top: 178, borderTop: `4px dashed ${INK}`}} />
        {[['Prezzi', '+4,2%', RED], ['Crescita', '+0,6%', INK], ['Deficit/Pil', '3,4%', INK], ['Debito/Pil', '138,6%', INK]].map(([a, b, k], i) => <React.Fragment key={a}><Txt x={50} y={222 + i * 124} s={54} w={580} st={92}>{a}</Txt><div style={{position: 'absolute', right: 50, top: 204 + i * 124}}><Txt s={86} w={880} st={82} c={k}>{b}</Txt></div></React.Fragment>)}
        <div style={{position: 'absolute', left: 50, right: 50, top: 724, borderTop: `4px dashed ${INK}`}} />
      </div>
      {/* carrello che si svuota */}
      <Svg><g transform="translate(110,520)" stroke={INK} strokeWidth={13} fill="none" strokeLinejoin="round" strokeLinecap="square"><path d="M0 0 H70 L130 240 H470 L530 60 H86" /><circle cx={180} cy={305} r={26} /><circle cx={420} cy={305} r={26} /></g>
        {[[150, 90, 96], [262, 90, 84], [362, 90, 100], [200, -14, 90], [306, -20, 104], [246, -112, 88]].map(([x, y, s], i) => { const lose = i > 2; const q = lose ? prog(t, cart + 0.9 + (i - 3) * 0.28, cart + 1.7 + (i - 3) * 0.28) : 0; const a = pop(t, c('mg3') + 0.2 + i * 0.07); return a > 0 && q < 1 ? <rect key={i} x={110 + x} y={560 + y - q * q * 760 + (1 - clamp(a)) * -60} width={s} height={s} fill={[RED, INK, YEL, '#0E7A4F', '#1C4FC4', PAPER][i]} stroke={INK} strokeWidth={5} opacity={clamp(a)} transform={`rotate(${q * (i % 2 ? 40 : -35)} ${160 + x} ${600 + y - q * q * 760})`} /> : null; })}</Svg>
    </div>
    <Fonti items={[[0.6, 'fatto', 'Quota di petrolio mondiale in transito prima della guerra: circa 20%'], [c('mg2') + 0.1, 'previsione', 'Stime pubblicate a dicembre 2026'], [c('mg2', 'nostro') - 0.1, 'scenario', 'Il corridoio apre in primavera'], [c('mg3') + 0.1, 'previsione', 'Fonte: OCSE, Economic Outlook 2026/2']]} />
  </Full>;
};

/* ================= GIUGNO ================= */
export const Giugno: React.FC = () => {
  const t = useT(); const c = useCue();
  const dock = eIO(prog(t, c('gi2', 'aggancio') - 1.6, c('gi2', 'aggancio') + 0.5));
  const v = {lon: -10 + t * 2.2, lat: 34, k: 1500};
  const a = lerp(-0.025, 0.012, prog(t, 0, 21));
  const gap = lerp(300, 0, dock);
  const moon = eO(prog(t, c('gi2', 'prossimo') - 0.2, c('gi2', 'prossimo') + 1.6));
  return <Full bg="#0B0C12">
    <Stars n={260} dx={-t * 6} />
    <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}><circle cx={1700} cy={212} r={62 + moon * 52} fill="#D9D4C8" /><g fill="#B9B3A4"><circle cx={1676 - moon * 18} cy={197 - moon * 10} r={14 + moon * 13} /><circle cx={1724 + moon * 18} cy={235 + moon * 18} r={10 + moon * 9} /><circle cx={1712 + moon * 10} cy={183 - moon * 26} r={7 + moon * 7} /></g></svg>
    <Geo v={v} cx={900} cy={2060} sea="#1E5FCB" land="#E9E3D4" line="#1E5FCB" lw={2} hi={{Italy: RED}} />
    <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}><circle cx={900} cy={2060} r={1506} fill="none" stroke="#8DB8FF" strokeWidth={14} opacity={0.55} />
      <g transform={`rotate(${a * 57.3} 900 2060) translate(1312,${440 + Math.sin(t * 0.8) * 5})`}>
        {/* Orion: modulo di servizio, pannelli, capsula */}
        <g transform={`translate(${-gap / 2},0)`}>
          <g fill="#2A4FA8" stroke={PAPER} strokeWidth={4}>{[-1, 1].map((s) => <g key={s}><rect x={-215} y={s > 0 ? 62 : -232} width={34} height={170} /><rect x={-262} y={s > 0 ? 62 : -232} width={34} height={170} /></g>)}</g>
          <path d="M-290 -30 L-262 -20 V20 L-290 30 Z" fill="#8E887B" /><rect x={-262} y={-62} width={150} height={124} fill="#CFC8B8" /><rect x={-150} y={-62} width={12} height={124} fill={RED} />
          <path d="M-112 -76 L-22 -34 V34 L-112 76 Z" fill={PAPER} /><rect x={-72} y={-12} width={22} height={22} fill={INK} /><rect x={-22} y={-20} width={22} height={40} fill="#8E887B" /></g>
        {/* veicolo lunare */}
        <g transform={`translate(${gap / 2},0)`}><rect x={0} y={-20} width={22} height={40} fill="#8E887B" /><path d="M22 -58 H300 C360 -58 400 -26 420 0 C400 26 360 58 300 58 H22 Z" fill={PAPER} /><rect x={22} y={-58} width={278} height={24} fill="#CFC8B8" /><rect x={70} y={-10} width={24} height={24} fill={INK} /><rect x={120} y={-10} width={24} height={24} fill={INK} /><path d="M300 -58 L330 -92 H360 L350 -48 Z M300 58 L330 92 H360 L350 48 Z" fill="#8E887B" /></g>
        {dock >= 1 && <circle cx={0} cy={0} r={40 + prog(t, c('gi2', 'aggancio') + 0.5, c('gi2', 'aggancio') + 1.4) * 340} fill="none" stroke={YEL} strokeWidth={8} opacity={1 - prog(t, c('gi2', 'aggancio') + 0.5, c('gi2', 'aggancio') + 1.4)} />}
      </g></svg>
    <div style={{position: 'absolute', left: 0, right: 0, top: 830, height: 180, background: 'linear-gradient(0deg, rgba(11,12,18,.95) 40%, rgba(11,12,18,0))'}} />
    <Title x={80} y={126} s={140} at={0.25} lines={['PARMITANO', 'AI COMANDI']} st={78} c={PAPER} />
    <div style={{position: 'absolute', left: 84, top: 660, opacity: inn(t, c('gi1', 'pilota') - 0.2)}}><div style={{display: 'inline-block', background: PAPER, color: INK, padding: '14px 24px 16px'}}><Txt s={52} w={840} st={86}>Luca Parmitano</Txt><Txt s={34} w={540} style={{marginTop: 6}}>pilota di Artemis III, Agenzia spaziale europea</Txt></div></div>
    <Txt x={1700} y={556} al="center" mw={420} s={40} w={700} c={PAPER} o={moon}>Artemis IV: 2028</Txt>
    <Fonti items={[[0.6, 'agenda', 'Fonte: NASA ed ESA. Obiettivo metà 2027, data non fissata'], [c('gi2'), 'scenario', "Lancio in estate, aggancio riuscito. L'allunaggio resta previsto nel 2028"]]} />
  </Full>;
};

/* ================= LUGLIO ================= */
export const Luglio: React.FC = () => {
  const t = useT(); const c = useCue(); const [bg] = GROUND.luglio;
  const s1 = eIO(prog(t, c('lu1', 'dieci') - 0.75, c('lu1', 'dieci') - 0.1)), s2 = eIO(prog(t, c('lu2') - 0.4, c('lu2') + 0.2));
  const boat = (x: number, y: number, s: number, col: string) => <g transform={`translate(${x},${y + Math.sin(t * 2 + x) * 6}) scale(${s})`}><path d="M10 -430 C120 -300 130 -120 100 -40 H-10 Z" fill={col} /><path d="M-6 -400 C-60 -260 -110 -120 -150 -44 H-16 Z" fill={PAPER} opacity={0.85} /><path d="M-190 -36 H150 L120 0 H-150 Z" fill={INK} /><path d="M-10 0 L-60 84 H-120 M-10 0 L50 84 M110 0 V92 H70 M110 92 H150" stroke={INK} strokeWidth={9} fill="none" /></g>;
  const wave = (y: number, a: number, sp: number) => { let d = `M-20 ${H}`; for (let x = -20; x <= W + 40; x += 40) d += ` L${x} ${y + Math.sin(x * 0.009 + t * sp) * a + Math.sin(x * 0.021 - t * sp * 0.7) * a * 0.5}`; return d + ` L${W + 40} ${H} Z`; };
  const ball = prog(t, 0.4, c('lu1', 'Mondiale') + 1.2);
  return <Full bg={bg}>
    <div style={{position: 'absolute', inset: 0, transform: `translateX(${-s1 * W}px)`}}>
      <Svg><g stroke={PAPER} fill="none"><g strokeWidth={3} opacity={0.45 * inn(t, 0.7, 1)}>
          {Array.from({length: 17}, (_, i) => { const x = 980 + i * 50; const bump = ball > 0.96 ? Math.sin((t - 1) * 9 + i) * 5 : 0; return <path key={i} d={`M${x} 300 Q${lerp(x, 1380, 0.14) + bump} 520 ${lerp(x, 1380, 0.12)} 800`} />; })}
          {Array.from({length: 10}, (_, i) => <path key={'h' + i} d={`M${980 + i * 5.5} ${300 + i * 55} H${1780 - i * 5.5}`} />)}</g>
          <path pathLength={1} strokeDasharray="1" strokeDashoffset={1 - eIO(prog(t, 0.2, 1.4))} strokeWidth={22} d="M980 812 V300 H1780 V812" /><path pathLength={1} strokeDasharray="1" strokeDashoffset={1 - eIO(prog(t, 0.2, 1.8))} strokeWidth={8} d="M560 812 H1960" /></g>
        {(() => { const x = lerp(700, 1660, eO(ball)), y = lerp(900, 410, eO(ball)) - Math.sin(ball * Math.PI) * 170; return <g transform={`translate(${x},${y}) scale(${lerp(1.5, 0.5, ball)}) rotate(${t * 260})`}><circle r={62} fill={PAPER} stroke={INK} strokeWidth={7} /><path d="M0 -26 L25 -8 L15 21 H-15 L-25 -8 Z" fill={INK} /><path d="M0 -26 V-58 M25 -8 L56 -18 M15 21 L34 50 M-15 21 L-34 50 M-25 -8 L-56 -18" stroke={INK} strokeWidth={7} /></g>; })()}</Svg>
      <Title x={80} y={130} s={180} at={0.25} lines={['LUGLIO', 'È AZZURRO']} st={78} c={PAPER} />
      <div style={{position: 'absolute', left: 84, top: 520, opacity: inn(t, c('lu1', 'Brasile'))}}><Txt s={56} w={800} st={86} c={PAPER}>Mondiali in Brasile</Txt><Txt s={38} w={540} c={PAPER} style={{marginTop: 8}}>24 giugno – 25 luglio</Txt></div>
    </div>
    <div style={{position: 'absolute', inset: 0, transform: `translateX(${(1 - s1) * W}px) translateY(${-s2 * H}px)`}}>
      <Svg><path d="M0 700 L420 700 C560 690 640 540 760 420 C800 384 840 392 866 430 C890 410 930 400 960 440 C1060 570 1160 690 1340 700 H1920 V760 H0 Z" fill="#164FA8" />
        <path d={wave(716, 12, 1.4)} fill="#124493" />{boat(1480 - t * 22, 720, 0.86, RED)}{boat(1010 - t * 34 + 160, 800, 1.0, YEL)}<path d={wave(850, 16, 1.9)} fill="#0C3272" /></Svg>
      <Title x={80} y={130} s={170} at={c('lu1', 'dieci') - 0.4} lines={["NAPOLI, L'AMERICA'S CUP"]} st={68} c={PAPER} />
      <Txt x={84} y={312} s={44} w={600} c={PAPER} o={inn(t, c('lu1', 'assegnata') - 0.3)}>Mai assegnata prima in Italia</Txt>
    </div>
    <Full bg={PAPER} style={{transform: `translateY(${(1 - s2) * H}px)`}}>
      <div style={{position: 'absolute', left: 80, top: 130, width: 620, height: 740, border: `10px solid ${INK}`, boxSizing: 'border-box'}}><div style={{background: RED, height: 150}}><Txt x={34} y={24} s={92} w={880} st={104} c={PAPER}>LUGLIO</Txt></div><Txt x={300} y={170} al="center" mw={620} s={520} w={900} st={82} c={INK} lh={1} ls={-0.03}>10</Txt></div>
      {[["America's Cup", 'prima regata a Bagnoli', c('lu2') - 0.1], ['Contanti', 'massimo 10.000 euro in tutta la UE', c('lu2', 'contanti') - 0.5], ['Dazi USA–Cina', 'scade la tregua', c('lu3') + 0.2]].map(([a, b, at], i) => { const p = inn(t, at as number, 0.55); return <div key={i} style={{position: 'absolute', left: 780, top: 130 + i * 254, width: 1060, height: 232, background: i === 0 ? bg : i === 1 ? INK : YEL, color: i === 2 ? INK : PAPER, clipPath: `inset(0 ${(1 - p) * 100}% 0 0)`}}><Txt x={40} y={34} s={104} w={860} st={82}>{a}</Txt><Txt x={44} y={152} s={40} w={560}>{b}</Txt></div>; })}
    </Full>
    <Fonti items={[[0.6, 'fatto', 'Le azzurre si sono qualificate il 5 dicembre 2026'], [c('lu1', 'dieci') - 0.2, 'agenda', 'Prima regata del match: 10 luglio 2027'], [c('lu2') + 0.1, 'agenda', 'Regolamento UE antiriciclaggio'], [c('lu3') + 0.1, 'agenda', 'Tregua prorogata fino al 10 luglio 2027']]} />
  </Full>;
};

/* ================= TAIWAN ================= */
export const Taiwan: React.FC = () => {
  const t = useT(); const c = useCue(); const [bg] = GROUND.taiwan;
  const v = camera(t, [[0, {lon: 108, lat: 28, k: 1500}], [c('ta1', 'compie') - 0.2, {lon: 119.6, lat: 24.1, k: 9500}, 2.6]]);
  const cx = 1220, cy = 520; const p = proj(v, cx, cy); const P = (ll: [number, number]) => p(ll) as [number, number];
  const ctr = P([120.95, 23.7]); const sc = c('ta2', 'nostro'); const no = c('ta2', 'sbarco', -0.35);
  return <Full bg="#7E1409">
    <Geo v={v} cx={cx} cy={cy} sea="#7E1409" land={bg} line="#7E1409" lw={2} fine={t > 3} hi={{Taiwan: PAPER}} />
    <Svg>
      {t > c('ta1', 'cerchiata') - 0.3 && <ellipse cx={ctr[0]} cy={ctr[1]} rx={250} ry={330} fill="none" stroke={YEL} strokeWidth={12} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - eIO(prog(t, c('ta1', 'cerchiata') - 0.2, c('ta1', 'cerchiata') + 0.9))} transform={`rotate(18 ${ctr[0]} ${ctr[1]})`} />}
      {t > sc && Array.from({length: 14}, (_, i) => { const a = (i / 14) * Math.PI * 2 + (t - sc) * 0.09; const q = inn(t, sc + 0.2 + i * 0.09, 0.9); const R = lerp(700, 330 + (i % 3) * 26, q); const x = ctr[0] + Math.cos(a) * R * 0.82, y = ctr[1] + Math.sin(a) * R; return <g key={i} transform={`translate(${x},${y}) rotate(${a * 57.3 + 90})`} opacity={q}><path d="M-34 -11 H22 L38 0 L22 11 H-34 Z" fill={INK} stroke={PAPER} strokeWidth={3} /></g>; })}
      {t > no && [0, 1, 2].map((i) => { const a = P([119.3 - i * 0.12, 25.35 - i * 0.62]); const b = P([120.75 - i * 0.1, 24.65 - i * 0.62]); const q = eO(prog(t, no - 0.4 + i * 0.08, no + 0.2 + i * 0.08)); return <g key={i} opacity={0.95}><line x1={a[0]} y1={a[1]} x2={lerp(a[0], b[0], q * 0.6)} y2={lerp(a[1], b[1], q * 0.6)} stroke={PAPER} strokeWidth={14} strokeDasharray="22 12" /></g>; })}
      {t > no + 0.35 && (() => { const m = P([119.75, 24.45]); const s = lerp(2, 1, eO(prog(t, no + 0.35, no + 0.6))); return <g transform={`translate(${m[0]},${m[1]}) scale(${s})`} stroke={YEL} strokeWidth={26}><path d="M-58 -58 L58 58 M58 -58 L-58 58" /></g>; })()}
    </Svg>
    <div style={{position: 'absolute', left: 0, top: 0, width: 860, height: H, background: 'linear-gradient(90deg, #7E1409 66%, transparent)'}} />
    <Txt x={64} y={118} s={400} w={900} st={lerp(62, 92, inn(t, 0.3, 1))} c={PAPER} lh={0.9} ls={-0.03} o={inn(t, 0.2, 0.3)}>100</Txt>
    <Txt x={84} y={488} s={56} w={760} st={88} lh={1.08} c={PAPER} o={inn(t, c('ta1', 'compie') - 0.4)}>anni dell'Esercito popolare<br />di liberazione</Txt>
    <Txt x={84} y={668} s={44} w={560} lh={1.2} c={PAPER} o={inn(t, c('ta2'))}>Invasione nel 2027:<br /><b style={{fontWeight: 880}}>improbabile</b> per gli Stati Uniti</Txt>
    <Fonti items={[[0.6, 'agenda', "1° agosto 1927 – 1° agosto 2027"], [c('ta2'), 'previsione', 'Valutazione di funzionari USA riportata da Reuters, ottobre 2026'], [sc, 'scenario', 'Pressione navale crescente, nessuno sbarco']]} />
  </Full>;
};
