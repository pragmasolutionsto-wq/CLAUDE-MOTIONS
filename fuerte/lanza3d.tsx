// @ts-nocheck — i tipi JSX di react-three-fiber non si agganciano con @types/react 19
// Scene 3D della gita a Lanzarote: traversata in traghetto, giro dell'isola, arrivo della calima.
import React, {useMemo} from 'react';
import {AbsoluteFill, Easing, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import geo from './geo.json';
import {C, F, W, H, lerp} from './kit';
import {Label, project} from './three3d';

const D2R = Math.PI / 180;
const LAT0 = 28.9, LON0 = -13.8, KX = Math.cos(28.9 * D2R), SC = 14;
const xz = (lat: number, lon: number): [number, number] => [(lon - LON0) * KX * SC, -(lat - LAT0) * SC];
const v3 = (lat: number, lon: number, y = 0) => { const [x, z] = xz(lat, lon); return new THREE.Vector3(x, y, z); };

export const LZ = {
  corralejo: {lat: 28.741, lon: -13.863, name: 'CORRALEJO'},
  blanca: {lat: 28.858, lon: -13.832, name: 'PLAYA BLANCA'},
  aloe: {lat: 28.952, lon: -13.766, name: 'ALOE'},
  timanfaya: {lat: 29.006, lon: -13.752, name: 'TIMANFAYA'},
  geria: {lat: 28.968, lon: -13.7, name: 'LA GERIA'},
  golfo: {lat: 28.979, lon: -13.828, name: 'EL GOLFO'},
};
// giro: Playa Blanca → aloe (Yaiza) → Timanfaya → La Geria → El Golfo
const TOUR: [number, number][] = [
  [28.858, -13.832], [28.9, -13.8], [28.952, -13.766], [28.985, -13.76], [29.006, -13.752],
  [28.99, -13.725], [28.968, -13.7], [28.955, -13.74], [28.958, -13.79], [28.979, -13.828],
];
const STOPS = [2 / 9, 4 / 9, 6 / 9, 1]; // posizione delle tappe lungo la curva

const Boat: React.FC = () => (
  <group>
    <mesh position={[0, 0.05, 0]}><boxGeometry args={[0.5, 0.1, 0.2]} /><meshStandardMaterial color="#ffffff" roughness={0.4} /></mesh>
    <mesh position={[0.27, 0.05, 0]} rotation={[0, Math.PI / 4, 0]}><boxGeometry args={[0.14, 0.1, 0.14]} /><meshStandardMaterial color="#ffffff" roughness={0.4} /></mesh>
    <mesh position={[0, 0.005, 0]}><boxGeometry args={[0.52, 0.03, 0.21]} /><meshStandardMaterial color="#1565c0" /></mesh>
    <mesh position={[-0.03, 0.15, 0]}><boxGeometry args={[0.3, 0.1, 0.16]} /><meshStandardMaterial color="#e8f1f8" /></mesh>
    <mesh position={[-0.03, 0.15, 0]}><boxGeometry args={[0.31, 0.04, 0.165]} /><meshStandardMaterial color="#0d2a4a" /></mesh>
    <mesh position={[-0.08, 0.24, 0]}><boxGeometry args={[0.07, 0.09, 0.07]} /><meshStandardMaterial color={C.red} /></mesh>
  </group>
);

export type LanzaMode = 'ferry' | 'route' | 'calima';

/** `pins`: frame in cui cade ogni puntina del giro (solo mode route). `back`: traversata di ritorno. */
export const Lanza3D: React.FC<{dur: number; mode: LanzaMode; pins?: number[]; back?: boolean}> = ({dur, mode, pins = [30, 90, 150, 210], back}) => {
  const f = useCurrentFrame();
  const shapes = useMemo(() =>
    ((geo as any).islands as {ring: number[][]}[]).map((isl) => {
      const sh = new THREE.Shape();
      isl.ring.forEach((p, i) => { const [x, z] = xz(p[1], p[0]); i ? sh.lineTo(x, -z) : sh.moveTo(x, -z); });
      return new THREE.ExtrudeGeometry(sh, {depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 4});
    }), []);
  const sea = useMemo(() => new THREE.CatmullRomCurve3([v3(28.764, -13.868, 0.03), v3(28.785, -13.872, 0.03), v3(28.815, -13.858, 0.03), v3(28.838, -13.84, 0.03)]), []);
  const tour = useMemo(() => new THREE.CatmullRomCurve3(TOUR.map(([a, b]) => v3(a, b, 0.24))), []);

  // avanzamento
  let prog = 0;
  if (mode === 'ferry') prog = lerp(f, 20, dur - 30, 0, 1, Easing.inOut(Easing.quad));
  if (mode === 'route') {
    const ks = [0, ...pins, dur], vs = [0, ...STOPS, 1];
    for (let i = 0; i < ks.length - 1; i++) if (f >= ks[i]) prog = lerp(f, ks[i], Math.min(ks[i + 1], ks[i] + 70), vs[i], vs[i + 1], Easing.inOut(Easing.quad));
  }
  const p01 = back ? 1 - prog : prog;
  const curve = mode === 'ferry' ? sea : tour;
  const pos = curve.getPoint(Math.min(1, Math.max(0, p01)));
  const tan = curve.getTangent(Math.min(0.999, Math.max(0.001, p01))).multiplyScalar(back ? -1 : 1);
  const head = Math.atan2(-tan.z, tan.x);
  const trail = useMemo(() => {
    const n = Math.max(2, Math.round(prog * 90));
    const all = curve.getPoints(90);
    const pts = back ? all.slice(90 - n) : all.slice(0, n + 1);
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, mode === 'ferry' ? 0.03 : 0.035, 8, false);
  }, [Math.round(prog * 90), mode, back]);

  const cam = useMemo(() => new THREE.PerspectiveCamera(36, W / H, 0.1, 200), []);
  let target = new THREE.Vector3(), ang = 0, dist = 8, elev = 6;
  if (mode === 'ferry') {
    target = pos.clone().lerp(v3(28.8, -13.85), 0.55);
    ang = -0.9 + (f / dur) * 0.9; dist = lerp(f, 0, dur, 6.2, 3.6, Easing.inOut(Easing.quad)); elev = lerp(f, 0, dur, 4.6, 2.3, Easing.inOut(Easing.quad));
  } else if (mode === 'route') {
    target = v3(28.95, -13.735).lerp(pos, 0.3);
    ang = -0.5 + (f / dur) * 0.8; dist = lerp(f, 0, 60, 9, 5.8, Easing.out(Easing.cubic)); elev = lerp(f, 0, 60, 7.5, 4.4, Easing.out(Easing.cubic));
  } else {
    target = v3(28.9, -13.72);
    ang = 0.15 - (f / dur) * 0.35; dist = lerp(f, 0, dur, 13, 10.5); elev = lerp(f, 0, dur, 8, 5.5);
  }
  cam.position.set(target.x + Math.sin(ang) * dist, elev, target.z + Math.cos(ang) * dist);
  cam.up.set(0, 1, 0); cam.lookAt(target); cam.updateMatrixWorld(); cam.updateProjectionMatrix();

  const pop = (a: number) => lerp(f, a, a + 12, 0, 1, Easing.out(Easing.back(2.5)));
  const pinList: {k: keyof typeof LZ; show: number; col: string; sub?: string}[] =
    mode === 'ferry'
      ? [{k: 'corralejo', show: pop(back ? dur - 60 : 6), col: C.pink, sub: back ? 'salvezza' : 'ore 10:20'}, {k: 'blanca', show: pop(back ? 6 : dur - 60), col: C.sun, sub: back ? 'ore 16:15' : 'terraferma (più o meno)'}]
      : mode === 'route'
        ? [{k: 'aloe', show: pop(pins[0]), col: '#7ed957', sub: 'tappa 1'}, {k: 'timanfaya', show: pop(pins[1]), col: C.red, sub: 'tappa 2 · vulcani'}, {k: 'geria', show: pop(pins[2]), col: '#b06cff', sub: 'tappa 3 · vino'}, {k: 'golfo', show: pop(pins[3]), col: C.sea, sub: 'tappa 4'}]
        : [];

  const cones: [number, number, number][] = [[29.006, -13.752, 0.22], [29.02, -13.78, 0.17], [28.995, -13.79, 0.19], [29.03, -13.74, 0.15], [28.985, -13.735, 0.14], [29.04, -13.7, 0.16], [28.93, -13.81, 0.13], [29.08, -13.6, 0.16], [29.12, -13.52, 0.14], [28.705, -13.905, 0.16], [28.68, -13.93, 0.13], [28.6, -13.98, 0.17]];
  // calima: muro di polvere che arriva da est
  const cal = mode === 'calima' ? lerp(f, 30, dur - 20, 0, 1) : 0;
  const dust = useMemo(() => Array.from({length: 46}, (_, i) => ({z: -7 + ((i * 37) % 46) / 46 * 14, y: 0.3 + ((i * 13) % 7) * 0.22, s: 1.1 + ((i * 7) % 5) * 0.35, d: ((i * 29) % 46) / 46})), []);
  const waves = useMemo(() => Array.from({length: 70}, (_, i) => ({x: -8 + ((i * 53) % 70) / 70 * 16, z: -7 + ((i * 31) % 70) / 70 * 14, ph: i * 1.7})), []);
  const fogCol = '#d9b98a';

  return (
    <AbsoluteFill style={{background: mode === 'calima' ? `linear-gradient(180deg,#bfe3ee 0%,#3fb2cf 45%,#0a6e98 100%)` : 'linear-gradient(180deg,#7fd6ee 0%,#1ea7c8 45%,#0a6e98 100%)'}}>
      <ThreeCanvas width={W} height={H} camera={cam as any} gl={{antialias: true}}>
        <ambientLight intensity={1.3} />
        <directionalLight position={[4, 8, 3]} intensity={2.4} />
        {mode === 'calima' ? <fog attach="fog" args={[fogCol, lerp(cal, 0, 1, 40, 2), lerp(cal, 0, 1, 90, 17)]} /> : null}
        <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[160, 160]} /><meshStandardMaterial color="#17a6c9" roughness={0.35} metalness={0.15} /></mesh>
        {waves.map((w, i) => {
          const a = (Math.sin(f / 7 + w.ph) + 1) / 2;
          return <mesh key={i} position={[w.x + Math.sin(f / 30 + w.ph) * 0.1, 0.012, w.z]} rotation={[-Math.PI / 2, 0, 0.3]}><planeGeometry args={[0.32, 0.035]} /><meshBasicMaterial color="#ffffff" transparent opacity={a * (mode === 'ferry' ? 0.75 : 0.3)} /></mesh>;
        })}
        {shapes.map((g, i) => (
          <mesh key={i} geometry={g} rotation={[-Math.PI / 2, 0, 0]}><meshStandardMaterial color={i === 0 ? '#EBC27A' : '#8a6a55'} roughness={0.95} /></mesh>
        ))}
        <mesh position={v3(28.752, -13.82, 0.09)}><cylinderGeometry args={[0.16, 0.2, 0.18, 14]} /><meshStandardMaterial color="#D9B26C" roughness={0.9} /></mesh>
        {cones.map(([la, lo, h], i) => (
          <group key={i} position={v3(la, lo, 0.2 + h / 2)}>
            <mesh><coneGeometry args={[h * 1.5, h, 7]} /><meshStandardMaterial color={la > 28.8 ? '#7a2e22' : '#B07A4A'} roughness={1} flatShading /></mesh>
            {la > 28.97 && i < 5 ? <mesh position={[0, h / 2, 0]}><sphereGeometry args={[h * 0.22, 8, 6]} /><meshBasicMaterial color="#ff7a1a" /></mesh> : null}
          </group>
        ))}
        {/* scia / strada */}
        {mode !== 'calima' && prog > 0.01 ? <mesh geometry={trail}><meshBasicMaterial color={mode === 'ferry' ? '#ffffff' : C.pink} /></mesh> : null}
        {mode === 'ferry' ? (
          <group position={[pos.x, 0.03 + Math.sin(f / 5) * 0.035, pos.z]} rotation={[0, head, 0]}>
            <group rotation={[Math.sin(f / 6) * 0.42, 0, Math.sin(f / 4.3) * 0.2]} scale={1.15}><Boat /></group>
          </group>
        ) : null}
        {mode === 'route' ? (
          <group position={[pos.x, pos.y + 0.06, pos.z]} rotation={[0, head, 0]}>
            <mesh><boxGeometry args={[0.3, 0.13, 0.13]} /><meshStandardMaterial color="#ffffff" /></mesh>
            <mesh position={[0.02, 0.03, 0]}><boxGeometry args={[0.24, 0.05, 0.135]} /><meshStandardMaterial color="#0d2a4a" /></mesh>
          </group>
        ) : null}
        {pinList.map((p) => {
          const b = Math.abs(Math.sin(f / 9)) * 0.06;
          return p.show > 0 ? (
            <group key={p.k} position={v3(LZ[p.k].lat, LZ[p.k].lon, 0.24 + (1 - p.show) * 3 + b)} scale={Math.max(0.001, p.show) * 0.9}>
              <mesh position={[0, 0.22, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.07, 0.3, 14]} /><meshStandardMaterial color={p.col} roughness={0.4} /></mesh>
              <mesh position={[0, 0.42, 0]}><sphereGeometry args={[0.11, 20, 16]} /><meshStandardMaterial color={p.col} roughness={0.3} /></mesh>
            </group>
          ) : null;
        })}
        {mode === 'calima' ? dust.map((d, i) => {
          const x = 22 - (cal * 34 + d.d * 9);
          return <mesh key={i} position={[x + Math.sin(f / 20 + i) * 0.4, d.y + Math.sin(f / 14 + i * 2) * 0.12, d.z]} scale={[d.s * 1.8, d.s * 0.8, d.s * 1.4]}><sphereGeometry args={[1, 12, 10]} /><meshBasicMaterial color={fogCol} transparent opacity={0.34} depthWrite={false} fog={false} /></mesh>;
        }) : null}
      </ThreeCanvas>
      {pinList.map((p) => {
        const pr = project(v3(LZ[p.k].lat, LZ[p.k].lon, 0.85), cam);
        return <Label key={p.k} x={pr.x} y={pr.y} text={LZ[p.k].name} sub={p.sub} a={Math.min(1, Math.max(0, p.show))} col={p.col} dy={-120} />;
      })}
      {mode === 'calima' ? <AbsoluteFill style={{background: fogCol, opacity: lerp(cal, 0.55, 1, 0, 0.5)}} /> : null}
      {mode === 'calima' ? (() => {
        const a = lerp(f, 12, 26) * lerp(f, dur - 70, dur - 50, 1, 0);
        const pr = project(new THREE.Vector3(9.5 - cal * 6, 1.6, -1), cam);
        return <div style={{position: 'absolute', left: pr.x, top: pr.y, transform: 'translate(-50%,-50%)', opacity: a, fontFamily: F.meme, fontSize: 70, color: '#000', background: C.sand, padding: '4px 24px 0', whiteSpace: 'nowrap'}}>◀ SAHARA · 100 KM</div>;
      })() : null}
    </AbsoluteFill>
  );
};
