import React from 'react';
import {geoCircle} from 'd3-geo';
import eclissi from './eclissi.json';
import {FF, Fonti, Geo, Mark, Pin, Svg, TagMark, Title, Txt, camera, proj, useCue, useScene, useT} from './kit';
import {Stars} from './scene1';
import {GROUND, H, INK, PAPER, RED, W, YEL, clamp, eIO, eO, inn, it, lerp, pop, prog, rnd} from './theme';

const Full: React.FC<{bg: string; children?: React.ReactNode; style?: React.CSSProperties}> = ({bg, children, style}) => <div style={{position: 'absolute', inset: 0, background: bg, overflow: 'hidden', ...style}}>{children}</div>;
const mix = (a: number[], b: number[], p: number) => `rgb(${a.map((x, i) => Math.round(lerp(x, b[i], p))).join(',')})`;

/* ================= ECLISSI ================= */
export const Eclissi: React.FC = () => {
  const t = useT(); const c = useCue();
  const tMap = c('ec1', 'ombra') - 0.35, tLux = c('ec2') - 0.45;
  const map = eIO(prog(t, tMap, tMap + 0.8)), lux = eIO(prog(t, tLux, tLux + 0.8));
  // 1. cielo di Lampedusa
  const k0 = prog(t, 0, tMap + 0.3); const k = 1 - Math.pow(1 - k0, 1.7); const dark = Math.pow(prog(k, 0.35, 1), 2.2);
  const mins = lerp(-52, 0, k); const mm = 11 * 60 + 14 + mins; const clock = `${Math.floor(mm / 60)}:${String(Math.floor(mm % 60)).padStart(2, '0')}`;
  const sky = mix([126, 186, 226], [22, 28, 52], dark), hor = mix([214, 232, 236], [232, 132, 70], dark);
  const R = 170, sx = 1330, sy = 330, d = lerp(2.2, 0.075, k);
  // 2. mappa con ombra vera
  const u = eIO(prog(t, tMap + 0.2, tLux + 0.5)); const i0 = lerp(8, 50, u); const E = eclissi as {t: string; lon: number; lat: number; r: number}[];
  const a = E[Math.floor(i0)], b = E[Math.min(E.length - 1, Math.floor(i0) + 1)], f = i0 % 1; const pos: [number, number] = [lerp(a.lon, b.lon, f), lerp(a.lat, b.lat, f)];
  const v = {lon: lerp(4, 17, u), lat: lerp(36, 33, u), k: 2150}; const p = proj(v, W / 2, 500);
  const utc = a.t.split(':').map(Number); const loc = `${utc[0] + 2}:${String(utc[1]).padStart(2, '0')}`;
  // 3. Luxor
  const s = Math.max(0, t - tLux); const secs = Math.min(382, Math.floor(eIO(prog(t, c('ec2', 'Dura') - 0.8, c('ec2', 'minuti') + 1.6)) * 382));
  return <Full bg="#0B0C12">
    {map < 1 && <Full bg={`linear-gradient(180deg, ${sky} 0%, ${sky} 38%, ${hor} 76%)`}>
      <Svg>
        <defs><mask id="moon"><rect width={W} height={H} fill="#fff" /><circle cx={sx + d * R * 0.93} cy={sy - d * R * 0.36} r={R * 1.055} fill="#000" /></mask><radialGradient id="glow"><stop offset="0" stopColor="#FFF3C4" stopOpacity={0.9 - dark * 0.55} /><stop offset="1" stopColor="#FFF3C4" stopOpacity={0} /></radialGradient></defs>
        <circle cx={sx} cy={sy} r={R * 2.6} fill="url(#glow)" /><circle cx={sx} cy={sy} r={R} fill="#FFF1B0" mask="url(#moon)" />
        <rect x={0} y={800} width={W} height={300} fill={mix([33, 105, 150], [12, 16, 32], dark)} />
        {Array.from({length: 46}, (_, i) => { const y = 812 + rnd(i) * 180; const w = 30 + rnd(i + 7) * 120; return <rect key={i} x={sx - 210 + rnd(i + 3) * 420 - w / 2 + Math.sin(t * 1.5 + i) * 14} y={y} width={w} height={3} fill="#FFE9A8" opacity={(0.7 - dark * 0.45) * (0.4 + rnd(i + 2) * 0.6)} />; })}
        <path d="M0 800 V742 C90 735 160 722 260 728 C380 716 470 744 600 748 C700 752 770 776 860 800 Z" fill={mix([92, 78, 58], [9, 10, 18], dark)} /><path d="M296 728 V640 H290 V618 H322 V640 H316 V728 Z" fill={mix([240, 236, 226], [9, 10, 18], dark)} />
        <circle cx={306} cy={628} r={5 + dark * 4} fill={YEL} opacity={dark} />
      </Svg>
      <Txt x={76} y={120} s={330} w={900} st={84} c={PAPER} lh={0.9} ls={-0.02}>{clock}</Txt>
      <Txt x={90} y={440} s={52} w={760} st={92} c={PAPER} o={inn(t, c('ec1', 'Lampedusa') - 0.2)}>Lampedusa, 2 agosto</Txt>
    </Full>}
    {map > 0 && lux < 1 && <Full bg="#1B3550" style={{opacity: map}}>
      <Geo v={v} cx={W / 2} cy={500} sea="#1B3550" land="#B9A98A" line="#1B3550" lw={2} hi={{Italy: PAPER}} draw={(ctx, _p, path) => {
        ctx.beginPath(); E.forEach((e, i) => { const n = E[i + 1] ?? e; for (let q = 0; q < 1; q += 0.2) path(geoCircle().center([lerp(e.lon, n.lon, q), lerp(e.lat, n.lat, q)]).radius(e.r / 111)()); }); ctx.globalAlpha = 0.34; ctx.fillStyle = YEL; ctx.fill('nonzero'); ctx.globalAlpha = 1;
        const xy = p(pos); if (xy) { const rr = (E[Math.floor(i0)].r / 6371) * v.k; const g = ctx.createRadialGradient(xy[0], xy[1], rr * 0.8, xy[0], xy[1], rr * 13); g.addColorStop(0, 'rgba(6,7,14,.93)'); g.addColorStop(0.12, 'rgba(6,7,14,.72)'); g.addColorStop(0.5, 'rgba(6,7,14,.34)'); g.addColorStop(1, 'rgba(6,7,14,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.beginPath(); path(geoCircle().center(pos).radius(E[Math.floor(i0)].r / 111)()); ctx.fillStyle = '#05060C'; ctx.fill(); ctx.strokeStyle = YEL; ctx.lineWidth = 4; ctx.stroke(); } }} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 420, background: 'linear-gradient(180deg, rgba(10,20,34,.94) 30%, rgba(10,20,34,.72) 62%, rgba(10,20,34,0))'}} />
      <Pin xy={p([12.6, 35.5]) as [number, number]} l="Lampedusa 99,8%" p={inn(t, c('ec1', 'copre') - 0.2)} bg={YEL} c={INK} s={44} dx={28} dy={-56} />
      <Pin xy={p([12.5, 41.9]) as [number, number]} l="Roma 74%" p={inn(t, c('ec1', 'copre') + 0.4)} bg={PAPER} c={INK} s={32} dx={26} dy={-24} />
      <Txt x={80} y={120} s={150} w={880} st={84} c={PAPER} lh={0.9}>{loc}</Txt><Txt x={86} y={272} s={36} w={560} c={PAPER}>ora italiana, posizione calcolata dell'ombra</Txt>
    </Full>}
    {lux > 0 && <Full bg="linear-gradient(180deg,#070914 0%,#10152B 52%,#6B3A35 80%,#D9793E 92%)" style={{opacity: lux}}>
      <Stars n={70} />
      <Svg><defs><radialGradient id="cor"><stop offset="0.3" stopColor="#FFFFFF" stopOpacity={0.95} /><stop offset="0.42" stopColor="#DCE6FF" stopOpacity={0.45} /><stop offset="1" stopColor="#BFD0FF" stopOpacity={0} /></radialGradient></defs>
        <g transform={`translate(1330 370) scale(${1 + s * 0.008})`}>
          {Array.from({length: 40}, (_, i) => { const an = (i / 40) * Math.PI * 2 + rnd(i) * 0.12; const L = 260 + rnd(i + 3) * 230 + (Math.abs(Math.cos(an - 0.5)) ** 3) * 180 + Math.sin(t * 0.7 + i) * 12; const w = 0.09; return <path key={i} d={`M${Math.cos(an - w) * 176} ${Math.sin(an - w) * 176} L${Math.cos(an) * L} ${Math.sin(an) * L} L${Math.cos(an + w) * 176} ${Math.sin(an + w) * 176} Z`} fill="#E6ECFF" opacity={0.13} />; })}
          <circle r={500} fill="url(#cor)" /><circle r={181} fill="#fff" /><circle r={178} fill="#06070E" />
        </g>
        {/* colonne di Luxor e persone che guardano in su */}
        <g fill="#080912">{Array.from({length: 7}, (_, i) => <path key={i} d={`M${90 + i * 118} 1000 V${640 + i * 12} l-16 -34 h72 l-16 34 V1000 Z`} />)}<rect x={60} y={584} width={840} height={26} transform="rotate(1.2 60 584)" /></g>
        <g fill="#080912"><rect x={0} y={935} width={W} height={160} />{Array.from({length: 26}, (_, i) => { const x = 930 + i * 39 + rnd(i) * 16, h = 92 + rnd(i + 4) * 44; return <g key={i}><path d={`M${x - 17} 940 V${940 - h + 30} q17 -20 34 0 V940 Z`} /><circle cx={x - 2} cy={940 - h + 4} r={13} /></g>; })}</g></Svg>
      <Txt x={76} y={120} s={330} w={900} st={84} c={PAPER} lh={0.9} ls={-0.02}>{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}</Txt>
      <Txt x={90} y={440} s={52} w={760} st={92} c={PAPER}>Luxor, buio totale</Txt>
    </Full>}
    <Fonti items={[[0.8, 'agenda', 'Orario e copertura calcolati per Lampedusa: 11:14, 99,8%'], [tLux + 0.3, 'agenda', 'Durata massima della totalità: circa 6 minuti e 22 secondi']]} />
  </Full>;
};

/* ================= CALDO ================= */
export const Caldo: React.FC = () => {
  const t = useT(); const c = useCue(); const [bg] = GROUND.caldo;
  const s2 = eIO(prog(t, c('ca2') - 0.4, c('ca2') + 0.2)), s3 = eIO(prog(t, c('ca3') - 0.4, c('ca3') + 0.2));
  const val = lerp(0, 1.7, eO(prog(t, 0.6, c('ca1', 'grado') + 0.6)));
  const Y = (x: number) => 860 - (x / 1.9) * 700;
  const slices = 16;
  const V2 = {lon: 14.02, lat: 37.35, k: 24000};
  const V3 = {lon: 30, lat: 15.6, k: 2500};
  return <Full bg={bg}>
    <div style={{position: 'absolute', inset: 0, transform: `translateX(${-s2 * W}px)`}}>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: (val / 1.9) * 700 + H - 860, background: 'linear-gradient(0deg,#C4210F,#EE3A1F 60%,#FF5A1F)'}} />
      <Svg>{[0.5, 1, 1.5].map((x) => <g key={x}><line x1={1500} x2={1840} y1={Y(x)} y2={Y(x)} stroke={INK} strokeWidth={5} /></g>)}<rect x={1500} width={340} y={Y(1.82)} height={Y(1.58) - Y(1.82)} fill={YEL} opacity={inn(t, c('ca1', 'grado')) * 0.95} /><line x1={1440} x2={1840} y1={Y(1.55)} y2={Y(1.55)} stroke={PAPER} strokeWidth={7} opacity={inn(t, c('ca1', 'registrato') - 0.3)} /></Svg>
      {[0.5, 1, 1.5].map((x) => <Txt key={x} x={1840} al="right" y={Y(x) + 8} s={34} w={700}>+{it(x, 1)}</Txt>)}
      <Txt x={1425} al="right" y={Y(1.55) - 20} s={34} w={760} c={PAPER} o={inn(t, c('ca1', 'registrato') - 0.3)}>record 2024: 1,55</Txt>
      <Txt x={1670} y={Y(1.74)} al="center" mw={330} s={34} w={820} o={inn(t, c('ca1', 'grado') + 0.3)}>1,58–1,82</Txt>
      <Title x={80} y={126} s={120} at={0.25} lines={["L'ANNO PIÙ CALDO"]} st={84} />
      {Array.from({length: slices}, (_, i) => <div key={i} style={{position: 'absolute', left: 60, top: 330, width: 1400, height: 460, clipPath: `inset(${(i / slices) * 100}% 0 ${100 - ((i + 1) / slices) * 100 - 0.3}% 0)`, transform: `translateX(${Math.sin(t * 5 + i * 0.75) * (2 + i * 0.35)}px)`}}><Txt x={0} y={20} s={430} w={900} st={74} lh={0.95} ls={-0.03}>+{it(val, 2)}°</Txt></div>)}
      <Txt x={84} y={780} s={42} w={680} c={PAPER} o={inn(t, c('ca1', 'sopra'))}>rispetto all'era preindustriale</Txt>
    </div>
    <Full bg={RED} style={{transform: `translateX(${(1 - s2) * W}px) translateY(${-s3 * H}px)`}}>
      {s2 > 0 && s3 < 1 && <Geo v={V2} cx={1180} cy={560} sea={RED} land="#FFB03A" line={INK} lw={6} fine />}
      {s2 > 0 && s3 < 1 && <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 190, background: `linear-gradient(180deg, ${RED} 52%, rgba(238,58,31,0))`}} />}
      <Svg>{Array.from({length: 5}, (_, i) => { const q = ((t * 0.35 + i / 5) % 1); const P = proj(V2, 1180, 560)([15.0, 37.18]) as [number, number]; return <circle key={i} cx={P[0]} cy={P[1]} r={q * 420} fill="none" stroke={PAPER} strokeWidth={7} opacity={(1 - q) * 0.9} />; })}</Svg>
      <Txt x={76} y={120} s={400} w={900} st={84} c={PAPER} lh={0.9} ls={-0.03}>{Math.round(lerp(31, 49, eO(prog(t, c('ca2'), c('ca2', 'quarantanove') + 0.3))))}°</Txt>
      <Txt x={90} y={490} s={52} w={760} st={90} c={PAPER} o={inn(t, c('ca2', 'Sicilia'))}>Sicilia, agosto</Txt>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 480, background: '#D8BF93', transform: `translateY(${(1 - eO(prog(t, c('ca2', 'Po') - 0.45, c('ca2', 'Po') + 0.1))) * 480}px)`}}>
        <svg width={W} height={480} viewBox="0 0 1920 480" style={{position: 'absolute', left: 0, top: 0}}><path d="M-20 170 C300 90 520 250 820 170 S1400 90 1940 190 V330 C1500 250 1240 330 860 300 S300 260 -20 320 Z" fill="#B99A66" /><path d="M-20 240 C300 170 520 290 820 236 S1400 170 1940 262" stroke="#2A6FA8" strokeWidth={lerp(90, 16, eO(prog(t, c('ca2', 'Po') - 0.3, c('ca2', 'piedi') + 0.3)))} fill="none" />
          <g stroke={INK} strokeWidth={11} fill="none" strokeLinecap="square" transform={`translate(${1280 + (t - c('ca2', 'Po')) * 60},150)`}><circle cx={0} cy={-62} r={15} fill={INK} /><path d={`M0 -40 V6 M0 6 L${Math.sin(t * 7) * 22} 56 M0 6 L${-Math.sin(t * 7) * 22} 56 M0 -26 L${Math.cos(t * 7) * 18} 2`} /></g></svg>
        <Txt x={90} y={34} s={84} w={860} st={84} c={INK}>Il Po, a piedi</Txt></div>
    </Full>
    <Full bg="#2A1D12" style={{transform: `translateY(${(1 - s3) * H}px)`}}>
      {s3 > 0 && <Geo v={V3} cx={1330} cy={540} sea="#2A1D12" land="#3B2A1B" line="#2A1D12" lw={3} hi={{Sudan: '#B7702F'}} />}
      <Title x={80} y={130} s={170} at={c('ca3') - 0.1} lines={['SUDAN,', 'LA FAME']} st={78} c={PAPER} />
      <Txt x={80} y={500} s={170} w={900} st={74} c={YEL} lh={0.9} o={inn(t, c('ca3', 'diciannove'))}>19,5 milioni</Txt>
      <Txt x={84} y={670} s={42} w={560} lh={1.2} c={PAPER} o={inn(t, c('ca3', 'persone'))}>di persone in crisi alimentare<br />o peggio. Un punto, centomila.</Txt>
      <Svg>{Array.from({length: 195}, (_, i) => { const col = i % 15, row = Math.floor(i / 15); return <circle key={i} cx={1110 + col * 31 + (row % 2) * 15} cy={345 + row * 31} r={9 * clamp(pop(t, c('ca3', 'diciannove') + i * 0.006, 0.3))} fill={PAPER} />; })}</Svg>
    </Full>
    <Fonti items={[[0.6, 'previsione', 'Fonte: Met Office, 10 dicembre 2026. Record 2024: OMM'], [c('ca2') + 0.1, 'scenario', 'Record europeo attuale: 48,8 °C, Siracusa 2021'], [c('ca3') + 0.1, 'fatto', 'Fonte: International Rescue Committee, dato 2026']]} />
  </Full>;
};

/* ================= OTTOBRE ================= */
const CH = Array.from({length: 60}, (_, i) => { const x = i / 59; let y = x < 0.42 ? 100 + x * 38 : x < 0.68 ? lerp(116, 92.8, Math.pow((x - 0.42) / 0.26, 0.8)) : lerp(92.8, 110, eO((x - 0.68) / 0.32)); return y + (rnd(i + 2) - 0.5) * 2.6; });
export const Ottobre: React.FC = () => {
  const t = useT(); const c = useCue(); const [bg] = GROUND.ottobre;
  const s2 = eIO(prog(t, c('ot2') - 0.4, c('ot2') + 0.2)), sL = eIO(prog(t, c('ot2', 'primo') - 0.7, c('ot2', 'primo') - 0.1)), s3 = eIO(prog(t, c('ot3') - 0.4, c('ot3') + 0.2));
  const X = (i: number) => 80 + (i / 59) * 1160, Y = (v: number) => 850 - ((v - 86) / 34) * 520;
  const n = lerp(0, 59, prog(t, c('ot2', 'nostro') - 0.2, c('ot2', 'rimbalza') + 0.6)); const pts = CH.slice(0, Math.floor(n) + 1).map((v, i) => `${X(i)},${Y(v)}`).join(' ');
  const cur = CH[Math.floor(n)]; const fall = n > 25;
  const jump = prog(t, c('ot2', 'ventenni') - 0.3, c('ot2', 'ventenni') + 1.2);
  return <Full bg={bg}>
    <div style={{position: 'absolute', inset: 0, transform: `translateX(${-s2 * W}px)`}}>
      <Title x={80} y={130} s={170} at={0.25} lines={["L'IA PRESENTA", 'IL CONTO']} st={76} />
      <Txt x={76} y={560} s={250} w={900} st={72} lh={0.9} ls={-0.03} o={inn(t, c('ot1', 'investimenti') - 0.2)}>{it(Math.round(lerp(0, 1400, eO(prog(t, c('ot1', 'investimenti') - 0.2, c('ot1', 'miliardi')))) / 10) * 10)}</Txt>
      <Txt x={84} y={800} s={42} w={680} o={inn(t, c('ot1', 'miliardi') - 0.3)}>miliardi di dollari l'anno</Txt>
      <Svg>{Array.from({length: 14}, (_, i) => { const at = c('ot1', 'investimenti') - 0.1 + i * 0.16; const q = prog(t, at, at + 0.28); if (q <= 0) return null; const col = i % 2, row = Math.floor(i / 2); const x = 1240 + col * 300, y = 880 - (row + 1) * 104 - (1 - q * q) * 500; return <g key={i} opacity={clamp(q * 3)}><rect x={x} y={y} width={286} height={92} fill={INK} />{Array.from({length: 6}, (_, j) => <rect key={j} x={x + 24 + j * 30} y={y + 26} width={14} height={40} fill={bg} opacity={rnd(i * 9 + j + Math.floor(t * 6)) > 0.35 ? 1 : 0.25} />)}<circle cx={x + 250} cy={y + 46} r={9} fill={RED} /></g>; })}</Svg>
    </div>
    <div style={{position: 'absolute', inset: 0, transform: `translateX(${(1 - s2) * W - sL * W}px)`}}>
      <Title x={80} y={126} s={150} at={c('ot2') - 0.1} lines={['LA BORSA SI SPAVENTA']} st={74} />
      <Svg><line x1={80} x2={1840} y1={850} y2={850} stroke={INK} strokeWidth={5} /><polyline points={`80,850 ${pts} ${X(Math.floor(n))},850`} fill={fall ? RED : INK} opacity={0.16} /><polyline points={pts} fill="none" stroke={fall ? RED : INK} strokeWidth={13} strokeLinejoin="round" /><rect x={X(Math.floor(n)) - 17} y={Y(cur) - 17} width={34} height={34} fill={fall ? RED : INK} /></Svg>
      <Txt x={1840} al="right" y={420} s={240} w={900} st={78} c={RED} lh={0.9} o={inn(t, c('ot2', 'venti') - 0.2)}>−20%</Txt><Txt x={1840} al="right" y={650} s={42} w={680} o={inn(t, c('ot2', 'settimane') - 0.4)}>in sei settimane</Txt>
    </div>
    <div style={{position: 'absolute', inset: 0, transform: `translateX(${(1 - sL) * W}px) translateY(${-s3 * H}px)`}}>
      <Title x={80} y={130} s={170} at={c('ot2', 'primo') - 0.5} lines={['MANCA', 'IL PRIMO', 'GRADINO']} st={78} />
      <Svg><g transform="translate(1440 900) scale(.9) translate(-1440 -900)"><g stroke={INK} strokeWidth={26} fill="none"><path d="M1240 900 L1330 90 M1640 900 L1550 90" /></g>{Array.from({length: 6}, (_, i) => { const y = 780 - i * 122; const k = (900 - y) / 810 * 90; return <line key={i} x1={1240 + k} x2={1640 - k} y1={y} y2={y} stroke={i < 2 ? RED : INK} strokeWidth={i < 2 ? 7 : 24} strokeDasharray={i < 2 ? '20 14' : undefined} />; })}
        <g transform={`translate(1130,${900 - Math.sin(jump * Math.PI) * 170})`} stroke={INK} strokeWidth={17} fill="none" strokeLinecap="square"><circle cx={0} cy={-190} r={27} fill={INK} stroke="none" /><path d={`M0 -150 V-70 L-26 0 M0 -70 L26 0 M0 -138 L${lerp(-40, 70, Math.sin(jump * Math.PI))} ${lerp(-84, -215, Math.sin(jump * Math.PI))} M0 -138 L${lerp(38, 90, Math.sin(jump * Math.PI))} ${lerp(-84, -190, Math.sin(jump * Math.PI))}`} /></g></g></Svg>
      <Txt x={84} y={690} s={44} w={620} lh={1.2} o={inn(t, c('ot2', 'primo') + 0.3)}>Meno assunzioni di chi inizia,<br />più che licenziamenti di massa</Txt>
    </div>
    <Full bg={INK} style={{transform: `translateY(${(1 - s3) * H}px)`}}>
      <Title x={80} y={130} s={170} at={c('ot3') - 0.1} lines={['ROBOT IN', 'FABBRICA']} st={78} c={PAPER} />
      <Svg><g transform={`translate(1090,${470 + Math.sin(t * 2.4) * 5})`} fill={PAPER}>
        <rect x={-62} y={-262} width={124} height={104} /><rect x={-42} y={-226} width={84} height={24} fill={INK} /><rect x={-30 + Math.sin(t * 1.7) * 22} y={-223} width={18} height={18} fill={RED} /><rect x={-16} y={-154} width={32} height={22} /><rect x={-104} y={-128} width={208} height={210} /><rect x={-60} y={-88} width={120} height={16} fill={bg} />
        <g transform={`rotate(${16 + Math.sin(t * 2.4) * 14} -122 -110)`}><rect x={-150} y={-124} width={38} height={170} /><rect x={-158} y={52} width={54} height={44} fill={bg} /></g><g transform={`rotate(${-34 + Math.sin(t * 2.4 + 1) * 24} 122 -110)`}><rect x={112} y={-124} width={38} height={170} /><rect x={104} y={52} width={54} height={44} fill={bg} /></g>
        <rect x={-84} y={90} width={62} height={210} /><rect x={22} y={90} width={62} height={210} /><rect x={-100} y={306} width={92} height={32} /><rect x={8} y={306} width={92} height={32} /></g>
        <g opacity={inn(t, c('ot3', 'casa') - 0.2)} transform={`translate(1410,${lerp(120, 0, inn(t, c('ot3', 'casa') - 0.2))})`}><rect x={0} y={380} width={360} height={430} fill={bg} /><rect x={28} y={408} width={120} height={34} fill={INK} /><circle cx={300} cy={425} r={17} fill={INK} /><circle cx={180} cy={630} r={132} fill={INK} /><circle cx={180} cy={630} r={102} fill="#3E7FC2" /><g transform={`rotate(${t * 200} 180 630)`}><path d="M110 600 q40 -50 90 -10 t60 40 q-20 60 -80 50 t-70 -80" fill={PAPER} /><rect x={150} y={640} width={56} height={34} fill={RED} /></g></g>
        <rect x={860} y={810} width={980} height={8} fill={PAPER} /></Svg>
      <Txt x={84} y={600} s={48} w={620} lh={1.2} c={PAPER} o={inn(t, c('ot3', 'lavatrice') - 0.3)}>La lavatrice?<br />Ancora noi.</Txt>
    </Full>
    <Fonti items={[[0.6, 'previsione', 'Fonte: Goldman Sachs, ritmo annualizzato a fine 2027'], [c('ot2') + 0.1, 'scenario', 'Andamento illustrativo, indice 100 a gennaio'], [c('ot2', 'primo') - 0.3, 'scenario', 'Ipotesi sul lavoro dei ventenni, non una statistica'], [c('ot3') + 0.1, 'previsione', 'Piani annunciati dai produttori per il 2027']]} />
  </Full>;
};

/* ================= NOVEMBRE ================= */
const FRONT: [number, number][] = [[36.9, 50.32], [37.55, 49.75], [37.75, 49.1], [38.05, 48.85], [37.75, 48.5], [37.15, 48.25], [36.65, 47.9], [36.2, 47.65], [35.7, 47.42], [35.2, 47.5], [34.4, 47.45], [33.5, 46.85], [32.6, 46.62], [31.7, 46.5]];
export const Novembre: React.FC = () => {
  const t = useT(); const c = useCue(); const [bg] = GROUND.novembre;
  const v = camera(t, [[0, {lon: 27, lat: 49, k: 2300}], [0.1, {lon: 33.6, lat: 48.4, k: 5600}, 2.6]]); const cx = 1130, cy = 520; const p = proj(v, cx, cy);
  const pts = FRONT.map((x) => p(x) as [number, number]); const q = c('no1', 'tacciono'); const s = eIO(prog(t, c('no2') - 0.45, c('no2') + 0.2)); const calm = prog(t, q - 0.2, q + 1.6);
  return <Full bg={bg}>
    <div style={{position: 'absolute', inset: 0, transform: `translateY(${-s * H}px)`}}>
      <Geo v={v} cx={cx} cy={cy} sea="#A9B6BC" land="#DDE1E2" line="#A9B6BC" lw={3} hi={{Ukraine: PAPER}} />
      <Svg><polyline points={pts.map((x) => x.join(',')).join(' ')} fill="none" stroke={calm > 0.5 ? INK : RED} strokeWidth={14} strokeLinejoin="round" strokeDasharray={calm > 0.5 ? '26 16' : undefined} opacity={inn(t, 1.4)} />
        {Array.from({length: 40}, (_, i) => { const u = rnd(i) * (pts.length - 1), k = Math.floor(u); const x = lerp(pts[k][0], pts[k + 1][0], u - k) + (rnd(i + 5) - 0.5) * 40, y = lerp(pts[k][1], pts[k + 1][1], u - k) + (rnd(i + 8) - 0.5) * 40; const off = q - 0.4 + (i / 40) * 1.8; const ph = (t * 1.3 + rnd(i + 3)) % 1; return t > 1.6 && t < off ? <circle key={i} cx={x} cy={y} r={8 + ph * 34} fill="none" stroke={RED} strokeWidth={7} opacity={1 - ph} /> : null; })}
        {[...Array(70)].map((_, i) => <circle key={'s' + i} cx={(rnd(i) * W + Math.sin(t * 0.6 + i) * 24)} cy={((rnd(i + 40) * H + t * (34 + rnd(i) * 40)) % H)} r={3 + rnd(i + 9) * 4} fill="#fff" opacity={calm * 0.9} />)}</Svg>
      <div style={{position: 'absolute', left: 0, top: 0, width: 900, height: H, background: `linear-gradient(90deg, ${bg} 45%, rgba(201,207,210,0))`}} />
      <Title x={80} y={130} s={190} at={0.25} lines={['LE ARMI', 'TACCIONO']} st={74} />
      <Txt x={84} y={690} s={54} w={760} st={90} lh={1.15} o={inn(t, c('no1', 'firma') - 0.3)} style={{background: bg, padding: '10px 18px', marginLeft: -18}}>Nessuno firma la pace.<br />Si firma una linea.</Txt>
    </div>
    <Full bg={INK} style={{transform: `translateY(${(1 - s) * H}px)`}}>
      <Title x={80} y={130} s={120} at={c('no2')} lines={['LA REALTÀ DI PARTENZA']} st={86} c={PAPER} />
      {[['28.12.2026', 'Mosca', 'esclude una tregua permanente', c('no2', 'Mosca') - 0.2], ['Dicembre 2026', 'Londra', 'si aspetta più sabotaggi in Europa', c('no2', 'Londra') - 0.2]].map(([d, a, b, at], i) => { const o = inn(t, at as number); return <div key={i} style={{position: 'absolute', left: 80, top: 340 + i * 270, opacity: o, transform: `translateY(${(1 - o) * 40}px)`}}><div style={{height: 5, width: 1760, background: PAPER, marginBottom: 26}} /><div style={{display: 'flex', alignItems: 'baseline', gap: 50}}><Txt s={36} w={560} c={PAPER} style={{width: 280}}>{d}</Txt><Txt s={128} w={880} st={82} c={i ? PAPER : RED}>{a}</Txt><Txt s={56} w={600} c={PAPER}>{b}</Txt></div></div>; })}
    </Full>
    <Fonti items={[[0.6, 'scenario', 'Linea indicativa, non è una mappa militare'], [c('no2') + 0.1, 'fatto', 'Dichiarazioni di Lavrov alla TASS e del capo della Difesa britannica']]} />
  </Full>;
};

/* ================= DICEMBRE ================= */
export const Dicembre: React.FC = () => {
  const t = useT(); const c = useCue(); const [bg] = GROUND.dicembre;
  const s2 = eIO(prog(t, c('di2') - 0.4, c('di2') + 0.2)), s3 = eIO(prog(t, c('di3') - 0.4, c('di3') + 0.2));
  const deb = eO(prog(t, c('di1', 'debito') - 0.1, c('di1', 'debito') + 1.6)) * 138.6; const X = (v: number) => (v / 145) * 1760;
  return <Full bg={bg}>
    <div style={{position: 'absolute', inset: 0, transform: `translateY(${-s2 * H}px)`}}>
      <Title x={80} y={130} s={190} at={0.25} lines={["L'ITALIA", 'HA VOTATO']} st={78} c={PAPER} />
      <div style={{position: 'absolute', left: 1240, top: 126, opacity: inn(t, c('di1', 'pensione') - 0.3)}}><Txt s={42} w={560} c={PAPER}>Pensione di vecchiaia</Txt><Txt s={120} w={880} st={78} c={PAPER} style={{marginTop: 4}}>67 anni</Txt><div style={{display: 'inline-block', background: YEL, padding: '4px 20px 10px', marginTop: 10, transform: `translateX(${(1 - inn(t, c('di1', 'mese') - 0.3)) * 300}px)`, opacity: inn(t, c('di1', 'mese') - 0.3)}}><Txt s={76} w={880} st={80} c={INK}>+ 1 mese</Txt></div></div>
      <div style={{position: 'absolute', left: 80, top: 600, width: X(deb), height: 180, background: PAPER}} /><div style={{position: 'absolute', left: 80 + X(100), top: 600, width: Math.max(0, X(deb) - X(100)), height: 180, background: RED}} />
      <div style={{position: 'absolute', left: 80 + X(100) - 3, top: 570, width: 6, height: 240, background: PAPER, opacity: inn(t, c('di1', 'debito'))}} />
      <Txt x={80 + X(100)} y={816} al="center" mw={400} s={34} w={640} c={PAPER} o={inn(t, c('di1', 'debito'))}>100% del Pil</Txt>
      <Txt x={110} y={632} s={120} w={900} st={80} c={INK} o={inn(t, c('di1', 'debito') + 0.1)}>{it(deb, 1)}%</Txt><Txt x={80} y={816} s={38} w={640} c={PAPER} o={inn(t, c('di1', 'debito'))}>Debito pubblico</Txt>
    </div>
    <div style={{position: 'absolute', inset: 0, transform: `translateY(${(1 - s2) * H}px) translateX(${-s3 * W}px)`}}>
      <Title x={80} y={130} s={190} at={c('di2') - 0.1} lines={['PIÙ DI UNO', 'SU TRE', 'A CASA']} st={74} c={PAPER} />
      <Svg>{Array.from({length: 100}, (_, i) => { const x = 1010 + (i % 10) * 88, y = 140 + Math.floor(i / 10) * 76; const off = [...Array(100).keys()].sort((a, b) => rnd(a + 1) - rnd(b + 1)).indexOf(i) < 36; const g = off ? prog(t, c('di2', 'tre') - 0.5 + rnd(i) * 0.6, c('di2', 'tre') + rnd(i) * 0.6) : 0; return <g key={i} transform={`translate(${x},${y})`} fill={g > 0.5 ? 'none' : PAPER} stroke={g > 0.5 ? YEL : 'none'} strokeWidth={4} strokeDasharray="7 5"><circle cx={0} cy={0} r={12} /><path d="M-19 48 V30 Q-19 18 0 18 Q19 18 19 30 V48 Z" /></g>; })}</Svg>
    </div>
    <Full bg={PAPER} style={{transform: `translateX(${(1 - s3) * W}px)`}}>
      <Txt x={84} y={150} s={46} w={600} c={INK} o={inn(t, c('di3'))}>Il nuovo governo italiano sarà guidato da</Txt>
      <div style={{position: 'absolute', left: 80, top: 640, width: 1760 * eO(prog(t, c('di3'), c('di3') + 1)), height: 14, background: INK}} />
      {Math.floor(t * 1.9) % 2 === 0 && <div style={{position: 'absolute', left: 90, top: 300, width: 26, height: 310, background: RED}} />}
      <Txt x={84} y={700} s={84} w={860} st={86} c={INK} o={inn(t, c('di3', 'Quello') - 0.1)}>Lo scrivete voi.</Txt>
    </Full>
    <Fonti items={[[0.6, 'agenda', 'Si vota al più tardi il 22 dicembre 2027. La data non è ancora fissata'], [c('di1', 'debito') - 0.2, 'previsione', 'Debito: stima OCSE per il 2027. Pensione: requisiti in vigore dal 1° gennaio'], [c('di2') + 0.1, 'scenario', 'Astensione al 36%. Nel 2022 votò il 63,9% degli elettori'], [c('di3') + 0.1, 'agenda', 'Il voto. Non il risultato']]} />
  </Full>;
};

/* ================= BELLE ================= */
export const Belle: React.FC = () => {
  const t = useT(); const c = useCue(); const [bg] = GROUND.belle;
  const T = [0, c('be1', 'Pordenone') - 0.25, c('be1', 'ragazzi') - 0.4, c('be1', 'telescopio') - 0.4, c('be2') - 0.4]; const s = (i: number) => eIO(prog(t, T[i], T[i] + 0.55));
  const n = Math.floor(eIO(prog(t, c('be2') - 0.1, c('be2', 'nati') + 0.8)) * 1300);
  const one = eIO(prog(t, c('be2', 'loro') - 0.2, c('be2', 'loro') + 0.7));
  return <Full bg={bg}>
    <Title x={80} y={300} s={250} at={0.15} lines={['QUELLO CHE', 'SI TAGLIA']} st={78} />
    {s(1) > 0 && <Full bg="#1C6BE0" style={{clipPath: `inset(0 0 0 ${(1 - s(1)) * 100}%)`}}>
      <Svg><g transform="translate(1180,0)" fill={PAPER}><rect x={60} y={300} width={130} height={640} /><path d="M50 300 L125 90 L200 300 Z" /><rect x={96} y={350} width={58} height={90} fill="#1C6BE0" /></g><g fill={YEL}>{Array.from({length: 4}, (_, i) => <path key={i} d={`M${1390 + i * 124} 940 V640 a50 50 0 0 1 100 0 V940 Z`} />)}<rect x={1376} y={450} width={490} height={110} /></g><g fill="#1C6BE0">{Array.from({length: 7}, (_, i) => <rect key={i} x={1404 + i * 66} y={476} width={30} height={58} />)}</g>
        {Array.from({length: 30}, (_, i) => <rect key={i} x={rnd(i) * W} y={((rnd(i + 5) * H + t * (120 + rnd(i) * 130)) % H)} width={16} height={26} fill={[RED, YEL, PAPER][i % 3]} transform={`rotate(${t * 90 + i * 40} ${rnd(i) * W} ${((rnd(i + 5) * H + t * (120 + rnd(i) * 130)) % H)})`} />)}</Svg>
      <Title x={80} y={150} s={200} at={T[1] + 0.2} lines={['PORDENONE']} st={76} c={PAPER} /><Txt x={88} y={370} s={50} w={680} c={PAPER} o={inn(t, T[1] + 0.5)}>capitale italiana della cultura</Txt></Full>}
    {s(2) > 0 && <Full bg={RED} style={{clipPath: `inset(${(1 - s(2)) * 100}% 0 0 0)`}}>
      <Svg>{Array.from({length: 150}, (_, i) => { const row = Math.floor(i / 25); const x = (i % 25) * 82 + (row % 2) * 41 - 20, y = 560 + row * 74 + Math.sin(t * 5 + i * 1.7) * 11; return <g key={i} fill={[PAPER, INK, YEL, '#1C6BE0'][Math.floor(rnd(i) * 4)]}><circle cx={x} cy={y} r={21} /><path d={`M${x - 32} ${y + 84} V${y + 50} Q${x - 32} ${y + 28} ${x} ${y + 28} Q${x + 32} ${y + 28} ${x + 32} ${y + 50} V${y + 84} Z`} />{rnd(i + 3) > 0.7 && <path d={`M${x + 24} ${y + 40} L${x + 40} ${y - 34}`} stroke={PAPER} strokeWidth={11} />}</g>; })}</Svg>
      <Title x={80} y={150} s={200} at={T[2] + 0.2} lines={['SEUL']} st={90} c={PAPER} /><Txt x={88} y={370} s={50} w={680} c={PAPER} o={inn(t, T[2] + 0.5)}>Giornata mondiale della gioventù, 3–8 agosto</Txt></Full>}
    {s(3) > 0 && <Full bg="#0B0C12" style={{clipPath: `inset(0 ${(1 - s(3)) * 100}% 0 0)`}}>
      <Stars n={300} dx={-t * 14} /><Svg><circle cx={1420} cy={520} r={330} fill={YEL} /><circle cx={lerp(900, 1960, prog(t, T[3] + 0.2, T[4] + 0.5))} cy={560} r={46} fill="#2B6FD8" stroke="#0B0C12" strokeWidth={8} /></Svg>
      <Title x={80} y={150} s={200} at={T[3] + 0.2} lines={['PLATO']} st={90} c={PAPER} /><Txt x={88} y={370} s={50} w={680} lh={1.2} c={PAPER} o={inn(t, T[3] + 0.5)}>cerca altre Terre.<br />Lancio previsto in aprile</Txt></Full>}
    {s(4) > 0 && <Full bg={bg} style={{clipPath: `circle(${s(4) * 1200}px at 50% 50%)`}}>
      <Svg style={{clipPath: 'inset(104px 0 180px 0)'}}>{Array.from({length: n}, (_, i) => { const a = i * 2.39996, r = Math.sqrt(i) * 31; const x = W / 2 + Math.cos(a) * r * 1.28, y = 520 + Math.sin(a) * r * 0.78; return <circle key={i} cx={x} cy={y} r={9} fill={INK} opacity={1 - one * 0.86} />; })}</Svg>
      <Txt x={W / 2} y={330} al="center" mw={1700} s={300} w={900} st={78} lh={1} c={RED} o={1 - one} style={{WebkitTextStroke: `34px ${bg}`, paintOrder: 'stroke'}}>{it(Math.round(n / 10))} milioni</Txt>
      <Txt x={W / 2} y={150} al="center" mw={1700} s={620} w={900} st={lerp(62, 100, one)} lh={1} c={RED} o={one} ls={-0.03}>1</Txt>
      <Txt x={W / 2} y={770} al="center" mw={1700} s={64} w={760} st={90} c={INK} o={inn(t, c('be2', 'anno') - 0.2)}>l'anno uno</Txt>
    </Full>}
    <Fonti items={[[T[1] + 0.3, 'agenda', 'Ministero della Cultura'], [T[2] + 0.3, 'agenda', 'Vaticano, date annunciate da papa Leone XIV'], [T[3] + 0.3, 'agenda', 'Agenzia spaziale europea, Ariane 6'], [T[4] + 0.5, 'previsione', 'Nascite nel mondo in un anno, stima ONU. Un punto, centomila']]} />
  </Full>;
};

/* ================= CHIUSURA ================= */
export const Chiusura: React.FC = () => {
  const t = useT(); const c = useCue(); const sc = useScene();
  const back = eIO(prog(t, c('ch1', 'Niente') - 0.3, c('ch1', 'accaduto') + 0.5));
  const D1 = Date.UTC(2027, 11, 31), D0 = Date.UTC(2026, 11, 28); const d = new Date(lerp(D1, D0, back)); const ds = [d.getUTCDate(), d.getUTCMonth() + 1, d.getUTCFullYear()].map((x) => String(x).padStart(2, '0')).join('.');
  const s2 = eIO(prog(t, c('ch2') - 0.4, c('ch2') + 0.2)), s3 = eIO(prog(t, c('ch3') - 0.4, c('ch3') + 0.2));
  const gone = c('ch2', 'resto'); const end = sc.dur; const cr = inn(t, c('ch3', 'dopodomani') + 0.9, 0.7);
  return <Full bg={INK}>
    <div style={{opacity: 1 - s2}}><Txt x={60} y={330} s={330} w={900} st={78} c={back > 0.99 ? RED : PAPER} lh={1} ls={-0.03}>{ds}</Txt>
      <Txt x={84} y={690} s={54} w={620} c={PAPER} o={inn(t, c('ch1', 'accaduto'))}>Oggi. Non è ancora successo niente.</Txt></div>
    <div style={{opacity: s2 * (1 - s3)}}>
      <Svg>{Array.from({length: 84}, (_, i) => { const x = 100 + (i % 14) * 126, y = 140 + Math.floor(i / 14) * 126; const ag = rnd(i + 21) < 0.3; const o = clamp(pop(t, c('ch2') - 0.2 + i * 0.012, 0.3)); const g = ag ? 0 : prog(t, gone + rnd(i) * 1.8, gone + 0.6 + rnd(i) * 1.8); return <g key={i} transform={`translate(${x},${y + g * g * 90})`} opacity={o * (1 - g)}>{ag ? <rect width={78} height={78} fill={PAPER} /> : <rect x={3} y={3} width={72} height={72} fill="none" stroke={YEL} strokeWidth={7} strokeDasharray="17 11" />}</g>; })}</Svg></div>
    {s3 > 0 && <div style={{opacity: s3}}>
      <Title x={74} y={220} s={352} at={c('ch3') - 0.1} lines={['BUON 2027']} st={78} c={PAPER} />
      <div style={{position: 'absolute', left: 84, top: 690, opacity: inn(t, c('ch3', 'vediamo'))}}><Mark s={64} c={PAPER} jump={eIO(prog(t, c('ch3', 'dopodomani') - 0.1, c('ch3', 'dopodomani') + 0.6))} /></div>
      <Txt x={340} y={682} s={82} w={860} st={100} c={PAPER} o={inn(t, c('ch3', 'vediamo'))}>DOPODOMANI</Txt>
      <Txt x={84} y={810} s={27} w={460} c={PAPER} lh={1.4} o={cr * 0.9}>Simulazione giornalistica realizzata il 28 dicembre 2026. Voci sintetiche. Fonti: ONU, Consiglio UE, Eliseo, OCSE, BCE, Goldman Sachs, NASA, ESA,<br />Met Office, OMM, FDA, IRC, Reuters, TASS. Gli scenari sono ipotesi della redazione, non previsioni.</Txt>
    </div>}
    <div style={{position: 'absolute', inset: 0, background: '#000', opacity: prog(t, end - 0.8, end - 0.1)}} />
  </Full>;
};
