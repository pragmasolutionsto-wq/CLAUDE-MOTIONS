import React from 'react';
import {DEMO, FIRE_FLOOR, FLOORS, INFO, MARGIN, NF, OK, OPEN, PUMP_POS, RES, TANK, WORST} from './data';
import {along, EXTENT, FIRE, H, OPEN_T, PATH_LEN, pressAlong, projector, P_STATIC, State, T1, T2, T3, T4, T5, T6, T7, T8, TEND, T_BULB, T_FIRE, T_OUT, T_PUMP, W, WATER_A, WATER_B} from './chor';
import {BLUE, INK, PAPER, RED} from './Draw';
import {clamp, eO3, eO5, it, lerp, prog, win} from './util';

const MONO = "'IBM Plex Mono', monospace";
const SANS = "'IBM Plex Sans Condensed', 'Arial Narrow', sans-serif";
const GREEN = '#1B7F4B';
const abs = (x: number, y: number, extra: React.CSSProperties = {}): React.CSSProperties => ({position: 'absolute', left: x, top: y, ...extra});
const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const fl = FLOORS[FIRE_FLOOR];

// ---- titoli di scena ----
const CAPS: {a: number; b: number; k: string; h: string; s: string}[] = [
  {a: 0.9, b: T2 - 0.3, k: '01 — L’EDIFICIO', h: 'Hotel Luxor.', s: `${NF} livelli, dall’interrato all’ultimo piano.`},
  {a: T2 + 0.2, b: T3 - 0.3, k: '02 — L’IMPIANTO', h: 'Dentro, una rete nascosta.', s: 'L’impianto sprinkler esistente, ricostruito tratto per tratto.'},
  {a: T3 + 0.2, b: T4 - 0.3, k: '03 — L’INNESCO', h: `Ore 03:12. ${fl.name}.`, s: 'Un principio d’incendio. Nessuno se n’è ancora accorto.'},
  {a: T4 + 0.1, b: T4 + 3.6, k: '04 — L’INTERVENTO', h: '68 °C. Il bulbo si rompe.', s: 'Il primo erogatore si apre da solo, senza comando.'},
  {a: T4 + 3.9, b: T5 - 0.3, k: '04 — L’INTERVENTO', h: 'La pressione cala. Parte la pompa.', s: `${RES.nOpen} erogatori in scarica sull’area dell’incendio.`},
  {a: T5 + 0.2, b: T6 - 0.3, k: '05 — IL PERCORSO DELL’ACQUA', h: 'Ce la fa ad arrivare fin lassù?', s: 'Dalla vasca all’erogatore più lontano: è qui che si verifica l’impianto.'},
  {a: T6 + 0.2, b: T7 - 0.3, k: '06 — SESSANTA MINUTI', h: 'E deve reggere un’ora.', s: 'La riserva idrica deve alimentare la scarica per tutta la durata richiesta.'},
  {a: T7 + 0.2, b: T8 - 0.3, k: '07 — L’ESITO', h: 'L’impianto regge?', s: 'Richiesto contro disponibile, sui tre parametri che contano.'},
];
const TAV = ['L’EDIFICIO', 'L’IMPIANTO', 'L’INNESCO', 'L’INTERVENTO', 'IL PERCORSO DELL’ACQUA', 'SESSANTA MINUTI', 'L’ESITO', 'SINTESI'];

const Panel: React.FC<{x: number; y: number; w: number; a: number; tab: string; children: React.ReactNode; from?: 'r' | 'l'}> = ({x, y, w, a, tab, children, from = 'r'}) => (
  <div style={abs(x + (1 - eO3(a)) * (from === 'r' ? 50 : -50), y, {width: w, opacity: clamp(a * 1.4), background: 'rgba(255,253,246,0.94)', border: `1.5px solid ${INK}`, boxShadow: '5px 5px 0 rgba(28,39,51,0.12)'})}>
    <div style={{fontFamily: MONO, fontSize: 13, fontWeight: 600, letterSpacing: 1.6, color: PAPER, background: INK, padding: '6px 14px'}}>{tab}</div>
    <div style={{padding: '16px 18px 18px'}}>{children}</div>
  </div>
);
const Row: React.FC<{a: number; label: string; value: string; unit?: string; color?: string; small?: boolean}> = ({a, label, value, unit, color = INK, small}) => (
  <div style={{opacity: clamp(a * 1.5), transform: `translateY(${(1 - eO3(a)) * 10}px)`, display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', borderBottom: '1px dashed rgba(28,39,51,0.3)', padding: '7px 0'}}>
    <span style={{fontFamily: MONO, fontSize: 17, color: 'rgba(28,39,51,0.8)'}}>{label}</span>
    <span style={{fontFamily: SANS, fontWeight: 700, fontSize: small ? 24 : 30, color, whiteSpace: 'nowrap'}}>{value}<span style={{fontFamily: MONO, fontWeight: 500, fontSize: 15, marginLeft: 6}}>{unit}</span></span>
  </div>
);
// nota con linea di richiamo, ancorata a un punto del disegno
const Note: React.FC<{p: number[]; dx: number; dy: number; a: number; title: string; sub?: string; color?: string}> = ({p, dx, dy, a, title, sub, color = INK}) => {
  if (a <= 0.01) return null;
  const k = eO3(a), ex = p[0] + dx * k, ey = p[1] + dy * k, right = dx >= 0;
  return (
    <>
      <svg width={W} height={H} style={abs(0, 0)}>
        <circle cx={p[0]} cy={p[1]} r={4} fill={color} opacity={a} />
        <polyline points={`${p[0]},${p[1]} ${ex},${ey} ${ex + (right ? 26 : -26)},${ey}`} fill="none" stroke={color} strokeWidth={1.5} opacity={a} />
      </svg>
      <div style={abs(right ? ex + 32 : ex - 32, ey - 13, {transform: right ? undefined : 'translateX(-100%)', opacity: clamp(a * 2 - 0.6), whiteSpace: 'nowrap', textAlign: right ? 'left' : 'right', background: 'rgba(244,240,230,0.9)', padding: '3px 8px', marginLeft: right ? -6 : 6})}>
        <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 23, color, letterSpacing: 0.3, lineHeight: 1.1}}>{title}</div>
        {sub && <div style={{fontFamily: MONO, fontSize: 16, color: 'rgba(28,39,51,0.85)', marginTop: 3}}>{sub}</div>}
      </div>
    </>
  );
};
const Bar: React.FC<{v: number; max: number; color: string; mark?: number; h?: number}> = ({v, max, color, mark, h = 14}) => (
  <div style={{position: 'relative', height: h, border: `1.5px solid ${INK}`, background: PAPER}}>
    <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: `${clamp(v / max) * 100}%`, background: color}} />
    {mark !== undefined && <div style={{position: 'absolute', left: `${clamp(mark / max) * 100}%`, top: -6, bottom: -6, width: 2, background: INK}} />}
  </div>
);

export const Hud: React.FC<{st: State}> = ({st}) => {
  const {t} = st;
  const pr = projector(st.cam);
  const scene = [T2, T3, T4, T5, T6, T7, T8, TEND].findIndex((x) => t < x);
  const sIdx = clamp(scene < 0 ? 7 : scene, 0, 7);
  const cart = eO3(prog(t, 2.6, 4));
  const wide = 1 - prog(st.cam.s, 24, 32);

  // ---- 02 impianto ----
  const a2 = win(t, T2 + 1.2, T3 - 0.4, 0.5, 0.4), cnt = prog(t, T2 + 1.2, T3 - 2.6);
  // ---- 03 innesco / 04 intervento ----
  const a3 = win(t, T_FIRE - 0.2, T5 - 0.4, 0.5, 0.4);
  const nOpen = st.open.filter((o) => o > 0.3).length;
  const LOG: [number, number, string, string][] = [
    [T_FIRE, 0, 'Innesco', RED],
    [T_BULB, 78, 'Rottura bulbo termosensibile', RED],
    [OPEN_T[0], 78, '1° erogatore in scarica', BLUE],
    [OPEN_T[OPEN.length - 1], 86, `${RES.nOpen} erogatori aperti · ${RES.area} m²`, BLUE],
    [T_PUMP - 0.9, 89, 'Pressostato: calo di pressione', INK],
    [T_PUMP, 90, 'Avvio gruppo di pompaggio', BLUE],
  ];
  // ---- 05 percorso ----
  const a5 = win(t, WATER_A - 0.5, T6 - 0.4, 0.5, 0.4);
  const wd = clamp(st.water, 0, PATH_LEN), head = along(wd), hp = pr(head[0], head[1], head[2]);
  const aHead = win(t, WATER_A + 0.2, WATER_B + 0.3, 0.4, 0.4), wk = wd / PATH_LEN;
  // ---- 06 sessanta minuti ----
  const a6 = win(t, T6 + 1.4, T7 - 0.4, 0.5, 0.4);
  const vol = RES.tankAvail - RES.tankReq * clamp(st.sim / 3600), done60 = prog(t, T6 + 7.5, T6 + 8.2);
  // ---- 07 esito ----
  const a7 = win(t, T7 + 1.5, T8 - 0.4, 0.6, 0.4);
  const ROWS = [
    {l: 'PORTATA', u: 'L/min', r: RES.qReq, d: RES.qAvail, dec: 0},
    {l: 'PRESSIONE', u: 'bar', r: RES.pReq, d: RES.pAvail, dec: 1},
    {l: 'RISERVA IDRICA', u: 'm³', r: RES.tankReq, d: RES.tankAvail, dec: 0},
  ];
  const stamp = prog(t, T7 + 7.6, T7 + 8.1);
  // ---- 08 chiusura ----
  const a8 = win(t, T8 + 1.2, TEND + 1, 0.7, 0.4);
  const pumpP = pr(PUMP_POS[0], PUMP_POS[1], PUMP_POS[2]);
  const tankP = pr((TANK.x0 + TANK.x1) / 2, TANK.y1, (TANK.z0 + TANK.z1) / 2);
  const fireP = pr(FIRE[0], FIRE[1], FIRE[2]);
  const worstP = pr(WORST.x, WORST.y, WORST.z);

  return (
    <div style={{position: 'absolute', inset: 0, color: INK}}>
      {/* quote di piano */}
      {wide > 0.01 && FLOORS.map((f, i) => {
        const e = EXTENT[i], p = pr(e.x0, f.y, e.z1);
        return (
          <div key={f.id} style={abs(p[0] - 12, p[1] - 9, {transform: 'translateX(-100%)', fontFamily: MONO, fontSize: 13, whiteSpace: 'nowrap', opacity: wide * clamp(st.build[i] * 2 - 1) * (i === FIRE_FLOOR && st.fire > 0 ? 1 : 0.62), color: i === FIRE_FLOOR && st.fire > 0.05 ? RED : INK, fontWeight: i === FIRE_FLOOR && st.fire > 0.05 ? 600 : 400})}>
            {f.id} <span style={{opacity: 0.7}}>{f.y >= 0 ? '+' : '−'}{it(Math.abs(f.y), 2)}</span>
          </div>
        );
      })}

      {/* 02: richiami e conteggi */}
      <Note p={tankP} dx={70} dy={-70} a={win(t, T2 + 1.6, T3 - 0.6, 0.5, 0.4)} title="Vasca di accumulo" sub={`riserva ${it(RES.tankAvail)} m³`} />
      <Note p={pumpP} dx={-80} dy={34} a={win(t, T2 + 2.4, T3 - 0.6, 0.5, 0.4)} title="Gruppo di pompaggio" sub="alimentazione dell’impianto" />
      <Panel x={1400} y={250} w={450} a={a2} tab="CONSISTENZA DELL’IMPIANTO">
        <Row a={prog(t, T2 + 1.4, T2 + 1.9)} label="Erogatori" value={it(Math.round(RES.nSpr * eO3(cnt)))} />
        <Row a={prog(t, T2 + 1.9, T2 + 2.4)} label="Tubazioni" value={it(Math.round((RES.pipeM * eO3(cnt)) / 10) * 10)} unit="m" />
        <Row a={prog(t, T2 + 2.4, T2 + 2.9)} label="Livelli serviti" value={it(RES.nFloors)} />
        <Row a={prog(t, T2 + 2.9, T2 + 3.4)} label="Dislivello massimo" value={it(RES.geoM, 1)} unit="m" />
      </Panel>

      {/* 03-04: incendio */}
      <Note p={fireP} dx={-110} dy={90} a={win(t, T_FIRE + 0.5, T4 - 0.2, 0.5, 0.3)} title="Principio d’incendio" sub={`${fl.name} · quota +${it(fl.y, 2)} m`} color={RED} />
      <Panel x={1400} y={250} w={450} a={a3} tab="RILEVAMENTO">
        <div style={{fontFamily: MONO, fontSize: 17, color: 'rgba(28,39,51,0.8)'}}>Temperatura al soffitto</div>
        <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 60, lineHeight: 1.05, color: st.temp > 60 ? RED : INK}}>{it(st.temp)}<span style={{fontSize: 30, marginLeft: 6}}>°C</span></div>
        <div style={{margin: '6px 0 4px'}}><Bar v={st.temp - 20} max={60} color={RED} mark={48} /></div>
        <div style={{fontFamily: MONO, fontSize: 12.5, textAlign: 'right', paddingRight: 44}}>soglia bulbo 68 °C ▲</div>
        <div style={{opacity: prog(t, T_BULB + 0.2, T_BULB + 0.8), marginTop: 12}}>
          <div style={{fontFamily: MONO, fontSize: 17, color: 'rgba(28,39,51,0.8)', display: 'flex', justifyContent: 'space-between'}}><span>Pressione in rete</span><span style={{fontFamily: SANS, fontWeight: 700, fontSize: 26, color: t < T_PUMP ? RED : BLUE}}>{it(st.press, 1)} bar</span></div>
          <div style={{margin: '6px 0 12px'}}><Bar v={st.press} max={P_STATIC * 1.05} color={t < T_PUMP ? RED : BLUE} /></div>
          {LOG.filter((l) => l[0] >= T_BULB).map((l, i) => {
            const a = prog(t, l[0], l[0] + 0.4);
            return a > 0 ? (
              <div key={i} style={{opacity: a, display: 'flex', gap: 12, fontFamily: MONO, fontSize: 16, padding: '3.5px 0', color: l[3] as string}}>
                <span style={{fontWeight: 600}}>T+{clock(l[1] as number)}</span><span>{l[2]}</span>
              </div>
            ) : null;
          })}
        </div>
      </Panel>
      {st.open.map((o, i) => {
        if (o < 0.05 || t > T5 - 0.3) return null;
        const n = OPEN[i], p = pr(n.x, n.y, n.z);
        return <div key={i} style={abs(p[0] + 14, p[1] - 30, {fontFamily: MONO, fontSize: 14, fontWeight: 600, color: BLUE, background: 'rgba(255,253,246,0.9)', border: `1px solid ${BLUE}`, padding: '1px 7px', opacity: o * (1 - prog(t, T5 - 0.8, T5 - 0.3)), whiteSpace: 'nowrap'})}>{it(RES.K * Math.sqrt(n.p))} L/min</div>;
      })}

      {/* 05: percorso dell'acqua */}
      <Panel x={70} y={330} w={470} a={a5} tab="BILANCIO DI PRESSIONE" from="l">
        <Row a={prog(wk, 0.0, 0.04)} label="Alla pompa" value={it(RES.pAvail, 1)} unit="bar" color={BLUE} small />
        <Row a={prog(wk, 0.3, 0.38)} label={`Dislivello ${it(RES.geoM, 1)} m`} value={`− ${it(RES.pGeo, 2)}`} unit="bar" small />
        <Row a={prog(wk, 0.62, 0.7)} label="Perdite nelle tubazioni" value={`− ${it(RES.pFric, 2)}`} unit="bar" small />
        <Row a={prog(wk, 0.96, 1)} label="Richiesto all’erogatore" value={it(RES.pMin, 2)} unit="bar" small />
        <div style={{opacity: prog(t, WATER_B + 0.2, WATER_B + 0.8), marginTop: 12, fontFamily: SANS, fontWeight: 700, fontSize: 25, color: OK ? GREEN : RED}}>
          {OK ? '✓' : '✕'} Disponibile all’erogatore: {it(RES.pAvail - RES.pGeo - RES.pFric, 2)} bar
        </div>
      </Panel>
      {aHead > 0.01 && (
        <div style={abs(hp[0] + 26, hp[1] - 62, {opacity: aHead, background: BLUE, color: '#fff', padding: '6px 12px', fontFamily: MONO, fontSize: 15, whiteSpace: 'nowrap', boxShadow: '4px 4px 0 rgba(22,103,217,0.25)'})}>
          <div>quota <b>{head[1] >= 0 ? '+' : '−'}{it(Math.abs(head[1]), 1)} m</b></div>
          <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 28, lineHeight: 1.1}}>{it(pressAlong(wd) + (RES.pAvail - RES.pReq), 2)} bar</div>
        </div>
      )}
      <Note p={worstP} dx={90} dy={-80} a={win(t, WATER_B + 0.3, T6 - 0.3, 0.5, 0.3)} title="Erogatore più sfavorito" sub={`${it(RES.qMinSpr)} L/min garantiti`} color={BLUE} />

      {/* 06: sessanta minuti */}
      <Note p={fireP} dx={150} dy={-46} a={win(t, T_OUT, T7 - 0.4, 0.5, 0.4)} title="Incendio sotto controllo" sub={`${RES.nOpen} erogatori · ${it(RES.density)} mm/min`} color={BLUE} />
      <Panel x={1400} y={250} w={450} a={a6} tab="AUTONOMIA">
        <Row a={1} label="Portata erogata" value={it(RES.qReq)} unit="L/min" small />
        <Row a={1} label="Durata richiesta" value={it(RES.minutes)} unit="min" small />
        <div style={{fontFamily: MONO, fontSize: 17, color: 'rgba(28,39,51,0.8)', margin: '14px 0 4px', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
          <span>Acqua in vasca</span><span style={{fontFamily: SANS, fontWeight: 700, fontSize: 34, color: BLUE}}>{it(vol)} m³</span>
        </div>
        <Bar v={vol} max={RES.tankAvail} color={BLUE} h={22} />
        <div style={{opacity: done60, marginTop: 14, fontFamily: SANS, fontWeight: 700, fontSize: 25, color: RES.tankAvail >= RES.tankReq ? GREEN : RED}}>
          {RES.tankAvail >= RES.tankReq ? '✓' : '✕'} Dopo 60 minuti restano {it(RES.tankAvail - RES.tankReq)} m³
        </div>
      </Panel>

      {/* 07: esito */}
      <Panel x={1010} y={230} w={840} a={a7} tab={`VERIFICA IDRAULICA · AREA OPERATIVA PIÙ SFAVORITA · ${RES.hazard}`}>
        {ROWS.map((r, i) => {
          const a = prog(t, T7 + 2 + i * 1.5, T7 + 2.6 + i * 1.5), g = eO5(prog(t, T7 + 2.2 + i * 1.5, T7 + 3.4 + i * 1.5)), mx = Math.max(r.r, r.d) * 1.08, ok = r.d >= r.r;
          return (
            <div key={r.l} style={{opacity: a, padding: '10px 0 16px', borderBottom: i < 2 ? '1px dashed rgba(28,39,51,0.3)' : undefined}}>
              <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
                <span style={{fontFamily: SANS, fontWeight: 700, fontSize: 28, letterSpacing: 0.6}}>{r.l}</span>
                <span style={{fontFamily: SANS, fontWeight: 700, fontSize: 24, color: ok ? GREEN : RED, opacity: prog(g, 0.9, 1)}}>{ok ? '✓' : '✕'} {ok ? '+' : '−'}{it(Math.abs(r.d / r.r - 1) * 100)}%</span>
              </div>
              {[['richiesto', r.r, INK], ['disponibile', r.d, BLUE]].map(([lab, v, col]) => (
                <div key={lab as string} style={{display: 'flex', alignItems: 'center', gap: 14, marginTop: 7}}>
                  <span style={{fontFamily: MONO, fontSize: 17, width: 130}}>{lab}</span>
                  <div style={{flex: 1}}><Bar v={(v as number) * g} max={mx} color={col as string} h={18} /></div>
                  <span style={{fontFamily: SANS, fontWeight: 700, fontSize: 26, width: 150, textAlign: 'right', color: col as string}}>{it((v as number) * g, r.dec)} <span style={{fontFamily: MONO, fontSize: 16, fontWeight: 500}}>{r.u}</span></span>
                </div>
              ))}
            </div>
          );
        })}
      </Panel>
      {stamp > 0 && a7 > 0.01 && (
        <div style={abs(1150, 790, {opacity: Math.min(stamp * 3, a7), transform: `rotate(-7deg) scale(${lerp(1.9, 1, eO5(stamp))})`, border: `6px solid ${OK ? GREEN : RED}`, color: OK ? GREEN : RED, padding: '6px 34px 8px', fontFamily: SANS, fontWeight: 700, fontSize: 84, letterSpacing: 5, background: 'rgba(255,253,246,0.82)', textAlign: 'center', lineHeight: 1})}>
          {OK ? 'VERIFICATO' : 'NON VERIFICATO'}
          <div style={{fontFamily: MONO, fontWeight: 600, fontSize: 19, letterSpacing: 1.5, marginTop: 8}}>{OK ? `margine di pressione +${it(MARGIN * 100)}%` : 'interventi necessari'}</div>
        </div>
      )}

      {/* 08: chiusura */}
      {a8 > 0.01 && (
        <div style={abs(1020, 300, {width: 820, opacity: clamp(a8 * 1.3), transform: `translateY(${(1 - eO3(a8)) * 20}px)`})}>
          <div style={{fontFamily: MONO, fontSize: 17, letterSpacing: 2, fontWeight: 600}}>VERIFICA DELL’IMPIANTO SPRINKLER ESISTENTE</div>
          <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 100, lineHeight: 1, margin: '14px 0 6px'}}>Hotel Luxor</div>
          <div style={{height: 3, background: INK, width: 150, margin: '26px 0'}} />
          <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 46}}>{INFO.studio}</div>
          <div style={{fontFamily: MONO, fontSize: 18, marginTop: 16, lineHeight: 1.6, color: 'rgba(28,39,51,0.82)'}}>
            Analisi idraulica: {INFO.tool}<br />Riferimento normativo: {INFO.norm}{INFO.contacts ? <><br />{INFO.contacts}</> : null}
          </div>
        </div>
      )}

      {/* velo di carta dietro al titolo, per leggerlo sopra al disegno */}
      <div style={abs(0, 0, {width: 1500, height: 330, opacity: prog(t, 0.6, 1.4) * (1 - prog(t, T8 - 0.4, T8 + 0.4)), background: 'radial-gradient(ellipse 1250px 300px at 8% 12%, rgba(244,240,230,0.97) 50%, rgba(244,240,230,0) 100%)'})} />
      {/* titolo di scena */}
      {CAPS.map((c) => {
        const a = win(t, c.a, c.b, 0.55, 0.35);
        return a > 0.01 ? (
          <div key={c.a} style={abs(70, 62, {opacity: a, transform: `translateX(${(1 - eO3(prog(t, c.a, c.a + 0.6))) * -24}px)`})}>
            <div style={{fontFamily: MONO, fontSize: 16, fontWeight: 600, letterSpacing: 2.2, color: c.k.startsWith('03') || c.k.startsWith('04') ? RED : INK}}>{c.k}</div>
            <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 74, lineHeight: 1.05, marginTop: 6, letterSpacing: -0.5}}>{c.h}</div>
            <div style={{fontFamily: SANS, fontWeight: 500, fontSize: 29, marginTop: 8, color: 'rgba(28,39,51,0.85)'}}>{c.s}</div>
          </div>
        ) : null;
      })}

      {/* cronometro della simulazione */}
      {st.sim >= 0 && t < T8 && (
        <div style={abs(1560, 58, {width: 290, opacity: Math.min(prog(t, T_FIRE, T_FIRE + 0.4), 1 - prog(t, T8 - 0.6, T8 - 0.2)), border: `1.5px solid ${INK}`, background: 'rgba(255,253,246,0.94)'})}>
          <div style={{fontFamily: MONO, fontSize: 12, fontWeight: 600, letterSpacing: 1.4, color: PAPER, background: st.fire > 0.05 ? RED : INK, padding: '5px 12px', display: 'flex', justifyContent: 'space-between'}}>
            <span>TEMPO DALL’INNESCO</span><span>{t > T6 && st.sim < 3599 ? '▶▶' : ''}</span>
          </div>
          <div style={{fontFamily: MONO, fontWeight: 600, fontSize: 62, lineHeight: 1.15, textAlign: 'center', color: st.fire > 0.05 ? RED : INK, letterSpacing: 2}}>{clock(st.sim)}</div>
        </div>
      )}

      {/* squadratura e cartiglio */}
      <div style={{position: 'absolute', inset: 0, border: `22px solid ${PAPER}`, boxSizing: 'border-box'}} />
      <div style={{position: 'absolute', inset: 22, border: `2.5px solid ${INK}`, opacity: prog(t, 0.2, 1.2)}} />
      <div style={abs(22, H - 22 - 72, {width: W - 44, height: 72, borderTop: `2.5px solid ${INK}`, background: 'rgba(244,240,230,0.96)', display: 'flex', opacity: cart, boxSizing: 'border-box'})}>
        {[
          ['COMMITTENTE', `${INFO.building} · ${INFO.owner}`, 2.4],
          ['OGGETTO', 'Impianto sprinkler esistente — verifica di portate e pressioni', 3.6],
          ['PROGETTISTA', INFO.studio, 1.6],
          ['TAVOLA', `0${sIdx + 1} · ${TAV[sIdx]}`, 1.65],
          ['NOTE', DEMO ? 'Simulazione illustrativa · dati dimostrativi' : `Rif. ${INFO.norm} · tempi illustrativi`, 2.5],
        ].map(([k, v, f], i) => (
          <div key={k as string} style={{flex: f as number, borderLeft: i ? `1.5px solid ${INK}` : undefined, padding: '10px 16px', overflow: 'hidden'}}>
            <div style={{fontFamily: MONO, fontSize: 11.5, letterSpacing: 1.6, opacity: 0.7}}>{k}</div>
            <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 20, marginTop: 3, whiteSpace: 'nowrap', color: k === 'NOTE' && DEMO ? RED : INK}}>{v}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
