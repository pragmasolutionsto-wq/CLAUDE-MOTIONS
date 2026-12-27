// @ts-nocheck — i tipi JSX di react-three-fiber non si agganciano con @types/react 19
// Scene 3D della traversata Corralejo → Morro Jable: mappa con la macchina + oggetti low-poly in sovraimpressione.
import React, {useMemo} from 'react';
import {AbsoluteFill, Easing, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import geo from './geo.json';
import {C, W, H, lerp, ease} from './kit';
import {Label, project} from './three3d';

const D2R = Math.PI / 180;
const LAT0 = 28.4, LON0 = -14.1, KX = Math.cos(28.4 * D2R), SC = 15;
const xz = (lat: number, lon: number): [number, number] => [(lon - LON0) * KX * SC, -(lat - LAT0) * SC];
const v3 = (lat: number, lon: number, y = 0) => { const [x, z] = xz(lat, lon); return new THREE.Vector3(x, y, z); };

// FV-1 lungo le dune, aeroporto, poi FV-2 fino a Morro Jable
const ROAD: [number, number][] = [
  [28.73, -13.867], [28.68, -13.838], [28.6, -13.84], [28.5, -13.862], [28.452, -13.868], [28.395, -13.875],
  [28.33, -13.92], [28.26, -14.0], [28.2, -14.1], [28.165, -14.215], [28.12, -14.262], [28.075, -14.31], [28.055, -14.348],
];
export const STOPS = {corralejo: 0, dune: 1 / 12, aeroporto: 4 / 12, sosta: 6.3 / 12, sotavento: 10 / 12, morro: 1};
const PLACES: Record<string, {lat: number; lon: number; name: string}> = {
  corralejo: {lat: 28.73, lon: -13.867, name: 'CORRALEJO'},
  aeroporto: {lat: 28.452, lon: -13.868, name: 'AEROPORTO'},
  sosta: {lat: 28.31, lon: -13.94, name: 'SOSTA TECNICA'},
  sotavento: {lat: 28.12, lon: -14.262, name: 'SOTAVENTO'},
  morro: {lat: 28.055, lon: -14.348, name: 'MORRO JABLE'},
};
export type Pin = {k: keyof typeof PLACES; at: number; col?: string; sub?: string};

export const Car: React.FC<{spin?: number}> = ({spin = 0}) => (
  <group>
    <mesh position={[0, 0.16, 0]}><boxGeometry args={[1, 0.22, 0.46]} /><meshStandardMaterial color="#d32f2f" roughness={0.35} metalness={0.2} /></mesh>
    <mesh position={[-0.04, 0.34, 0]}><boxGeometry args={[0.56, 0.18, 0.42]} /><meshStandardMaterial color="#b71c1c" roughness={0.35} /></mesh>
    <mesh position={[-0.04, 0.345, 0]}><boxGeometry args={[0.5, 0.13, 0.43]} /><meshStandardMaterial color="#10263d" roughness={0.1} metalness={0.4} /></mesh>
    <mesh position={[0.5, 0.17, 0.15]}><boxGeometry args={[0.02, 0.06, 0.1]} /><meshBasicMaterial color="#fff6c7" /></mesh>
    <mesh position={[0.5, 0.17, -0.15]}><boxGeometry args={[0.02, 0.06, 0.1]} /><meshBasicMaterial color="#fff6c7" /></mesh>
    {[[0.3, 0.24], [0.3, -0.24], [-0.32, 0.24], [-0.32, -0.24]].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.08, z]} rotation={[Math.PI / 2, spin, 0]}><cylinderGeometry args={[0.1, 0.1, 0.08, 12]} /><meshStandardMaterial color="#151515" /></mesh>
    ))}
  </group>
);

/** Mappa 3D: la macchina va da p0 a p1 (0 = Corralejo, 1 = Morro Jable). */
export const Route3D: React.FC<{dur: number; p0: number; p1: number; pins?: Pin[]; dusk?: boolean; wide?: boolean}> = ({dur, p0, p1, pins = [], dusk, wide}) => {
  const f = useCurrentFrame();
  const shapes = useMemo(() =>
    ((geo as any).islands as {ring: number[][]}[]).map((isl) => {
      const sh = new THREE.Shape();
      isl.ring.forEach((p, i) => { const [x, z] = xz(p[1], p[0]); i ? sh.lineTo(x, -z) : sh.moveTo(x, -z); });
      return new THREE.ExtrudeGeometry(sh, {depth: 0.18, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 4});
    }), []);
  const road = useMemo(() => new THREE.CatmullRomCurve3(ROAD.map(([a, b]) => v3(a, b, 0.27))), []);
  const full = useMemo(() => new THREE.TubeGeometry(road, 160, 0.022, 6, false), []);
  const prog = lerp(f, 24, dur - 36, p0, p1, Easing.inOut(Easing.quad));
  const lo = Math.min(p0, prog), hi = Math.max(p0, prog);
  const trail = useMemo(() => {
    const a = Math.round(lo * 120), b = Math.max(a + 2, Math.round(hi * 120));
    const pts = Array.from({length: b - a + 1}, (_, i) => road.getPoint(Math.min(1, (a + i) / 120)));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), (b - a) * 2, 0.05, 8, false);
  }, [Math.round(lo * 120), Math.round(hi * 120)]);
  const pos = road.getPoint(Math.min(1, Math.max(0, prog)));
  const tan = road.getTangent(Math.min(0.999, Math.max(0.001, prog))).multiplyScalar(p1 < p0 ? -1 : 1);
  const head = Math.atan2(-tan.z, tan.x);

  const cam = useMemo(() => new THREE.PerspectiveCamera(36, W / H, 0.1, 200), []);
  const center = v3(28.4, -14.1);
  const k = wide ? 0 : lerp(f, 0, 50, 0, 1, Easing.inOut(Easing.cubic));
  const target = center.clone().lerp(pos, 0.75 * k);
  const dist = lerp(k, 0, 1, 23, 7), elev = lerp(k, 0, 1, 20, 5.4), ang = -0.71 + (f / dur - 0.5) * (wide ? 0.25 : 0.45);
  cam.position.set(target.x + Math.sin(ang) * dist, elev, target.z + Math.cos(ang) * dist);
  cam.up.set(0, 1, 0); cam.lookAt(target); cam.updateMatrixWorld(); cam.updateProjectionMatrix();

  const pop = (a: number) => lerp(f, a, a + 14, 0, 1, Easing.out(Easing.back(2.2)));
  const waves = useMemo(() => Array.from({length: 90}, (_, i) => ({x: -10 + ((i * 53) % 90) / 90 * 20, z: -9 + ((i * 31) % 90) / 90 * 18, ph: i * 1.7})), []);
  const cones: [number, number, number][] = [[28.68, -13.93, 0.2], [28.6, -13.98, 0.24], [28.52, -14.0, 0.2], [28.42, -14.05, 0.26], [28.36, -14.1, 0.22], [28.3, -14.12, 0.2], [28.25, -14.16, 0.18], [28.1, -14.36, 0.3], [28.09, -14.43, 0.24], [28.63, -13.89, 0.18], [28.47, -13.95, 0.18]];
  const palms: [number, number][] = [[28.19, -14.14], [28.16, -14.2], [28.065, -14.33], [28.4, -13.9], [28.72, -13.88]];
  const sky = dusk ? 'linear-gradient(180deg,#2b1b4a 0%,#c2553c 38%,#f0a04b 52%,#123a5e 100%)' : 'linear-gradient(180deg,#8fdcf0 0%,#1ea7c8 45%,#0a6e98 100%)';

  return (
    <AbsoluteFill style={{background: sky}}>
      <ThreeCanvas width={W} height={H} camera={cam as any} gl={{antialias: true}}>
        <ambientLight intensity={dusk ? 0.75 : 1.3} color={dusk ? '#ffb27a' : '#ffffff'} />
        <directionalLight position={dusk ? [-8, 2.5, 2] : [4, 8, 3]} intensity={dusk ? 2.6 : 2.4} color={dusk ? '#ff9a55' : '#ffffff'} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[200, 200]} /><meshStandardMaterial color={dusk ? '#2f6f9f' : '#17a6c9'} roughness={0.35} metalness={0.15} /></mesh>
        {waves.map((w, i) => (
          <mesh key={i} position={[w.x + Math.sin(f / 30 + w.ph) * 0.1, 0.012, w.z]} rotation={[-Math.PI / 2, 0, 0.3]}><planeGeometry args={[0.36, 0.035]} /><meshBasicMaterial color="#ffffff" transparent opacity={((Math.sin(f / 7 + w.ph) + 1) / 2) * 0.4} /></mesh>
        ))}
        {shapes.map((g, i) => <mesh key={i} geometry={g} rotation={[-Math.PI / 2, 0, 0]}><meshStandardMaterial color={i === 0 ? '#EBC27A' : '#8a6a55'} roughness={0.95} /></mesh>)}
        {cones.map(([la, lo2, h], i) => <mesh key={i} position={v3(la, lo2, 0.22 + h / 2)}><coneGeometry args={[h * 1.5, h, 7]} /><meshStandardMaterial color="#B07A4A" roughness={1} flatShading /></mesh>)}
        {palms.map(([la, lo2], i) => (
          <group key={i} position={v3(la, lo2, 0.24)} rotation={[0, i, Math.sin(f / 20 + i) * 0.06]}>
            <mesh position={[0, 0.12, 0]}><cylinderGeometry args={[0.012, 0.02, 0.24, 6]} /><meshStandardMaterial color="#6d4c2f" /></mesh>
            {[0, 1, 2, 3, 4].map((j) => <mesh key={j} position={[Math.cos(j * 1.26) * 0.07, 0.25, Math.sin(j * 1.26) * 0.07]} rotation={[Math.sin(j * 1.26) * 0.5, 0, -Math.cos(j * 1.26) * 0.5]}><boxGeometry args={[0.16, 0.012, 0.045]} /><meshStandardMaterial color="#2e9a4f" /></mesh>)}
          </group>
        ))}
        {/* faro di Morro Jable */}
        <group position={v3(28.046, -14.333, 0.24)}>
          <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.025, 0.04, 0.4, 10]} /><meshStandardMaterial color="#f4f4f4" /></mesh>
          <mesh position={[0, 0.42, 0]}><sphereGeometry args={[0.035, 10, 8]} /><meshBasicMaterial color="#ffe27a" /></mesh>
        </group>
        <mesh geometry={full}><meshBasicMaterial color="#ffffff" transparent opacity={0.45} /></mesh>
        <mesh geometry={trail}><meshBasicMaterial color={C.pink} /></mesh>
        <group position={[pos.x, pos.y + 0.03 + Math.abs(Math.sin(f / 3)) * 0.012, pos.z]} rotation={[0, head, 0]} scale={0.42}><Car spin={f * 0.6} /></group>
        {pins.map((p) => {
          const s = pop(p.at); const pl = PLACES[p.k];
          return s > 0 ? (
            <group key={p.k} position={v3(pl.lat, pl.lon, 0.3 + (1 - s) * 3 + Math.abs(Math.sin(f / 9)) * 0.05)} scale={Math.max(0.001, s)}>
              <mesh position={[0, 0.26, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.08, 0.36, 14]} /><meshStandardMaterial color={p.col ?? C.sun} roughness={0.4} /></mesh>
              <mesh position={[0, 0.5, 0]}><sphereGeometry args={[0.13, 20, 16]} /><meshStandardMaterial color={p.col ?? C.sun} roughness={0.3} /></mesh>
            </group>
          ) : null;
        })}
      </ThreeCanvas>
      {pins.map((p) => {
        const pl = PLACES[p.k]; const pr = project(v3(pl.lat, pl.lon, 1.0), cam);
        return <Label key={p.k} x={pr.x} y={pr.y} text={pl.name} sub={p.sub} a={Math.min(1, Math.max(0, pop(p.at)))} col={p.col ?? C.sun} dy={-120} />;
      })}
    </AbsoluteFill>
  );
};

/* ───────── oggetti in sovraimpressione (canvas trasparente) ───────── */
const Plane: React.FC = () => (
  <group>
    <mesh rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.16, 1.5, 6, 12]} /><meshStandardMaterial color="#f5f5f5" roughness={0.4} /></mesh>
    <mesh position={[0.05, -0.03, 0]}><boxGeometry args={[0.42, 0.04, 2.1]} /><meshStandardMaterial color="#e0e0e0" /></mesh>
    <mesh position={[-0.8, 0.05, 0]}><boxGeometry args={[0.24, 0.03, 0.75]} /><meshStandardMaterial color="#e0e0e0" /></mesh>
    <mesh position={[-0.82, 0.25, 0]} rotation={[0, 0, -0.35]}><boxGeometry args={[0.3, 0.42, 0.03]} /><meshStandardMaterial color="#e53935" /></mesh>
    {[0.5, -0.5].map((z) => <mesh key={z} position={[0.12, -0.12, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.07, 0.3, 10]} /><meshStandardMaterial color="#607d8b" /></mesh>)}
  </group>
);
const Lighthouse: React.FC<{f: number}> = ({f}) => (
  <group position={[0, -1.3, 0]}>
    <mesh position={[0, 0.1, 0]}><cylinderGeometry args={[0.62, 0.7, 0.2, 20]} /><meshStandardMaterial color="#9e9e9e" /></mesh>
    <mesh position={[0, 1.35, 0]}><cylinderGeometry args={[0.26, 0.46, 2.3, 20]} /><meshStandardMaterial color="#fafafa" roughness={0.6} /></mesh>
    <mesh position={[0, 1.35, 0]}><cylinderGeometry args={[0.345, 0.375, 0.3, 20]} /><meshStandardMaterial color="#d32f2f" /></mesh>
    <mesh position={[0, 2.55, 0]}><cylinderGeometry args={[0.36, 0.36, 0.08, 20]} /><meshStandardMaterial color="#424242" /></mesh>
    <mesh position={[0, 2.75, 0]}><cylinderGeometry args={[0.2, 0.2, 0.34, 12]} /><meshBasicMaterial color="#ffe27a" /></mesh>
    <mesh position={[0, 3.02, 0]}><coneGeometry args={[0.28, 0.26, 12]} /><meshStandardMaterial color="#d32f2f" /></mesh>
    <group position={[0, 2.75, 0]} rotation={[0, f / 14, 0]}>
      <mesh position={[1.6, 0, 0]} rotation={[0, 0, Math.PI / 2]}><coneGeometry args={[0.55, 3.2, 16, 1, true]} /><meshBasicMaterial color="#fff3b0" transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      <mesh position={[-1.6, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.55, 3.2, 16, 1, true]} /><meshBasicMaterial color="#fff3b0" transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} /></mesh>
    </group>
  </group>
);
const BONE = '#efe6cf';
const Ptero: React.FC<{f: number}> = ({f}) => {
  const flap = Math.sin(f / 7) * 0.55;
  const B = ({p, s, r = [0, 0, 0]}: any) => <mesh position={p} rotation={r}><boxGeometry args={s} /><meshStandardMaterial color={BONE} roughness={0.8} /></mesh>;
  return (
    <group>
      {Array.from({length: 11}, (_, i) => <B key={i} p={[-1.1 + i * 0.22, Math.sin(i * 0.5) * 0.06, 0]} s={[0.16, 0.1, 0.12]} />)}
      {Array.from({length: 6}, (_, i) => <group key={'r' + i}><B p={[-0.5 + i * 0.2, -0.16, 0.14]} s={[0.04, 0.3, 0.04]} r={[0.5, 0, 0]} /><B p={[-0.5 + i * 0.2, -0.16, -0.14]} s={[0.04, 0.3, 0.04]} r={[-0.5, 0, 0]} /></group>)}
      {/* cranio lungo */}
      <B p={[1.55, 0.05, 0]} s={[0.75, 0.16, 0.2]} /><B p={[1.5, -0.1, 0]} s={[0.62, 0.05, 0.14]} r={[0, 0, -0.12 - Math.abs(Math.sin(f / 9)) * 0.25]} />
      <mesh position={[1.3, 0.1, 0.11]}><sphereGeometry args={[0.045, 8, 8]} /><meshBasicMaterial color="#222" /></mesh>
      {/* ali */}
      {[1, -1].map((sd) => (
        <group key={sd} position={[0, 0.02, sd * 0.1]} rotation={[sd * flap, 0, 0]}>
          <B p={[0, 0, sd * 0.55]} s={[0.07, 0.07, 1.1]} /><B p={[-0.25, 0, sd * 1.35]} s={[0.05, 0.05, 0.75]} r={[0, sd * 0.6, 0]} />
          {[0.3, 0.6, 0.9].map((d) => <B key={d} p={[-0.3, 0, sd * d]} s={[0.55, 0.025, 0.03]} />)}
        </group>
      ))}
      {Array.from({length: 5}, (_, i) => <B key={'t' + i} p={[-1.3 - i * 0.16, Math.sin(f / 8 + i) * 0.04, 0]} s={[0.12, 0.06 - i * 0.008, 0.07 - i * 0.008]} />)}
    </group>
  );
};
const Apricot: React.FC = () => (
  <group>
    <mesh scale={[1, 0.96, 0.95]}><sphereGeometry args={[1, 40, 32]} /><meshStandardMaterial color="#ff9d2e" roughness={0.55} /></mesh>
    <mesh position={[0.3, 0.1, 0.55]} scale={[0.7, 0.75, 0.5]}><sphereGeometry args={[1, 24, 20]} /><meshStandardMaterial color="#ff7a3d" roughness={0.6} transparent opacity={0.55} /></mesh>
    <mesh rotation={[0, 0, 0]} scale={[1.005, 0.97, 0.03]}><torusGeometry args={[1, 0.035, 8, 48]} /><meshStandardMaterial color="#d9741a" /></mesh>
    <mesh position={[0, 1.02, 0]}><cylinderGeometry args={[0.035, 0.05, 0.22, 8]} /><meshStandardMaterial color="#5d4037" /></mesh>
    <mesh position={[0.24, 1.1, 0]} rotation={[0, 0, -0.5]} scale={[1, 0.12, 0.5]}><sphereGeometry args={[0.3, 12, 10]} /><meshStandardMaterial color="#43a047" /></mesh>
  </group>
);
const Glass: React.FC<{f: number}> = ({f}) => (
  <group>
    <mesh><cylinderGeometry args={[0.55, 0.42, 1.6, 28, 1, true]} /><meshStandardMaterial color="#cfefff" transparent opacity={0.35} side={THREE.DoubleSide} roughness={0.05} /></mesh>
    <mesh position={[0, -0.15, 0]}><cylinderGeometry args={[0.5, 0.41, 1.25, 28]} /><meshStandardMaterial color="#ff9d2e" roughness={0.3} /></mesh>
    <mesh position={[0, -0.82, 0]}><cylinderGeometry args={[0.43, 0.43, 0.06, 28]} /><meshStandardMaterial color="#bfe6fa" /></mesh>
    <mesh position={[0.22, 0.6, 0]} rotation={[0, 0, -0.28]}><cylinderGeometry args={[0.035, 0.035, 1.5, 10]} /><meshStandardMaterial color="#e53935" /></mesh>
    {[0, 1, 2].map((i) => <mesh key={i} position={[Math.sin(i * 2.1) * 0.2, 0.25 + Math.sin(f / 10 + i) * 0.03, Math.cos(i * 2.1) * 0.2]} rotation={[i, i * 2, 0]}><boxGeometry args={[0.24, 0.24, 0.24]} /><meshStandardMaterial color="#ffffff" transparent opacity={0.7} /></mesh>)}
  </group>
);
const Cat: React.FC<{f: number}> = ({f}) => (
  <group>
    <mesh position={[0, -0.25, 0]} scale={[1, 0.8, 0.8]}><sphereGeometry args={[0.7, 20, 16]} /><meshStandardMaterial color="#555" roughness={0.9} /></mesh>
    <mesh position={[0.55, 0.35, 0]}><sphereGeometry args={[0.42, 20, 16]} /><meshStandardMaterial color="#5e5e5e" roughness={0.9} /></mesh>
    {[0.2, -0.2].map((z) => <mesh key={z} position={[0.6, 0.76, z]} rotation={[z * 1.5, 0, 0]}><coneGeometry args={[0.13, 0.26, 4]} /><meshStandardMaterial color="#555" /></mesh>)}
    {[0.15, -0.15].map((z) => <mesh key={z} position={[0.93, 0.4, z]}><sphereGeometry args={[0.055, 8, 8]} /><meshBasicMaterial color="#c6ff3d" /></mesh>)}
    <mesh position={[-0.75, 0.05, 0]} rotation={[0, 0, 0.9 + Math.sin(f / 8) * 0.35]}><capsuleGeometry args={[0.07, 0.8, 4, 8]} /><meshStandardMaterial color="#4a4a4a" /></mesh>
  </group>
);

const Ufo: React.FC<{f: number}> = ({f}) => (
  <group>
    <mesh scale={[1, 0.22, 1]}><sphereGeometry args={[1, 36, 20]} /><meshStandardMaterial color="#b9c4cf" metalness={0.75} roughness={0.25} /></mesh>
    <mesh position={[0, 0.16, 0]} scale={[1, 0.8, 1]}><sphereGeometry args={[0.45, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#7fe9ff" transparent opacity={0.75} roughness={0.05} /></mesh>
    {Array.from({length: 10}, (_, i) => <mesh key={i} position={[Math.cos(i * 0.628) * 0.8, -0.06, Math.sin(i * 0.628) * 0.8]}><sphereGeometry args={[0.07, 10, 8]} /><meshBasicMaterial color={(Math.floor(f / 5) + i) % 3 === 0 ? '#fff27a' : '#ff5fa2'} /></mesh>)}
    <mesh position={[0, -1.5, 0]}><coneGeometry args={[0.95, 2.8, 24, 1, true]} /><meshBasicMaterial color="#c8ffe9" transparent opacity={0.22 + Math.sin(f / 6) * 0.06} side={THREE.DoubleSide} depthWrite={false} /></mesh>
  </group>
);

export type PropKind = 'ufo' | 'car' | 'plane' | 'lighthouse' | 'ptero' | 'apricot' | 'glass' | 'cat';
/** Oggetto 3D su sfondo trasparente. x,y in unità scena (0,0 = centro; visibile circa ±2.4 × ±4.3). */
export const Prop3D: React.FC<{kind: PropKind; x?: number; y?: number; size?: number; from?: number; to?: number; fly?: boolean}> = ({kind, x = 0, y = 0, size = 1, from = 0, to = 99999, fly}) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  const l = f - from;
  const inn = lerp(l, 0, 16, 0, 1, Easing.out(Easing.back(1.8))) * lerp(f, to - 10, to, 1, 0);
  let px = x, py = y, rot: [number, number, number] = [0.15, l / 28, 0];
  if (kind === 'plane') { rot = [0.25, -0.5, 0.12]; if (fly) { px = lerp(l, 0, to - from, -4.2, 4.2); py = y + lerp(l, 0, to - from, 0.9, -0.6); } }
  if (kind === 'car') rot = [0.12, -0.6 + Math.sin(l / 40) * 0.25, 0];
  if (kind === 'ptero') { rot = [0.25, l / 40 + 0.6, Math.sin(l / 20) * 0.1]; py = y + Math.sin(l / 12) * 0.12; }
  if (kind === 'lighthouse') rot = [0.05, 0, 0];
  if (kind === 'apricot') rot = [0.2, l / 22, 0.15];
  if (kind === 'glass') rot = [0.18, l / 30, Math.sin(l / 16) * 0.08];
  if (kind === 'ufo') { rot = [0.3, l / 9, Math.sin(l / 16) * 0.1]; py = y + lerp(l, 0, 55, 6.5, 0, Easing.out(Easing.cubic)) + Math.sin(l / 10) * 0.1; px = x + Math.sin(l / 22) * 0.18; }
  if (kind === 'cat') rot = [0.1, -0.5 + Math.sin(l / 30) * 0.3, 0];
  const s = size * (fly || kind === 'ufo' ? 1 : Math.max(0.001, inn));
  return (
    <AbsoluteFill>
      <ThreeCanvas width={W} height={H} camera={{position: [0, 0, 12], fov: 40}} gl={{antialias: true, alpha: true}} style={{background: 'transparent'}}>
        <ambientLight intensity={1.5} />
        <directionalLight position={[3, 6, 8]} intensity={2.4} />
        <directionalLight position={[-5, -2, 3]} intensity={0.6} color="#9fd4ff" />
        <group position={[px, py, 0]} rotation={rot} scale={s}>
          {kind === 'car' ? <group scale={2.6}><Car spin={l * 0.5} /></group> : null}
          {kind === 'plane' ? <Plane /> : null}
          {kind === 'lighthouse' ? <Lighthouse f={l} /> : null}
          {kind === 'ptero' ? <Ptero f={l} /> : null}
          {kind === 'apricot' ? <Apricot /> : null}
          {kind === 'glass' ? <Glass f={l} /> : null}
          {kind === 'cat' ? <Cat f={l} /> : null}
          {kind === 'ufo' ? <Ufo f={l} /> : null}
        </group>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
