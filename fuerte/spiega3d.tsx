// @ts-nocheck — i tipi JSX di react-three-fiber non si agganciano con @types/react 19
// Sigla di "Aurora spiega cose": attrezzi da parrucchiere low-poly che orbitano attorno al titolo.
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {W, H, lerp, ease} from './kit';

const M: React.FC<{c: string; m?: number; r?: number}> = ({c, m = 0.1, r = 0.45}) => <meshStandardMaterial color={c} metalness={m} roughness={r} />;

const Scissors: React.FC<{open: number}> = ({open}) => (
  <group>
    {[1, -1].map((s) => (
      <group key={s} rotation={[0, 0, s * open]}>
        <mesh position={[0, 0.75, 0]}><boxGeometry args={[0.16, 1.5, 0.05]} /><M c="#dfe6ee" m={0.7} r={0.25} /></mesh>
        <mesh position={[0, 1.55, 0]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.11, 0.11, 0.05]} /><M c="#dfe6ee" m={0.7} r={0.25} /></mesh>
        <mesh position={[s * -0.3, -0.5, 0]}><torusGeometry args={[0.3, 0.085, 10, 22]} /><M c="#ff3d8b" /></mesh>
        <mesh position={[s * -0.12, -0.15, 0]} rotation={[0, 0, s * 0.5]}><boxGeometry args={[0.12, 0.4, 0.07]} /><M c="#ff3d8b" /></mesh>
      </group>
    ))}
    <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.08, 0.08, 0.14, 12]} /><M c="#1b1464" /></mesh>
  </group>
);
const Comb: React.FC = () => (
  <group>
    <mesh position={[0, 0.32, 0]}><boxGeometry args={[2, 0.26, 0.1]} /><M c="#19c3c9" /></mesh>
    {Array.from({length: 15}, (_, i) => <mesh key={i} position={[-0.92 + i * 0.131, -0.1, 0]}><boxGeometry args={[0.06, 0.62, 0.08]} /><M c="#19c3c9" /></mesh>)}
  </group>
);
const Dryer: React.FC = () => (
  <group>
    <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.42, 0.42, 1.1, 20]} /><M c="#ffd23f" /></mesh>
    <mesh position={[0.85, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><cylinderGeometry args={[0.28, 0.4, 0.6, 20]} /><M c="#1b1464" /></mesh>
    <mesh position={[-0.6, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.36, 0.42, 0.14, 20]} /><M c="#1b1464" /></mesh>
    <mesh position={[-0.15, -0.8, 0]} rotation={[0, 0, 0.18]}><boxGeometry args={[0.34, 1.1, 0.3]} /><M c="#ffd23f" /></mesh>
    <mesh position={[0.06, -0.55, 0]}><boxGeometry args={[0.1, 0.2, 0.32]} /><M c="#ff3d8b" /></mesh>
  </group>
);
const Spray: React.FC = () => (
  <group>
    <mesh><cylinderGeometry args={[0.36, 0.36, 1.3, 20]} /><M c="#ff3d8b" /></mesh>
    <mesh position={[0, 0.1, 0]}><cylinderGeometry args={[0.365, 0.365, 0.4, 20]} /><M c="#ffffff" /></mesh>
    <mesh position={[0, 0.75, 0]}><cylinderGeometry args={[0.2, 0.34, 0.2, 20]} /><M c="#dfe6ee" m={0.7} r={0.25} /></mesh>
    <mesh position={[0, 0.93, 0]}><cylinderGeometry args={[0.13, 0.13, 0.18, 14]} /><M c="#1b1464" /></mesh>
  </group>
);
const Cup: React.FC = () => (
  <group>
    <mesh><cylinderGeometry args={[0.5, 0.36, 0.7, 22]} /><M c="#ffffff" /></mesh>
    <mesh position={[0, 0.33, 0]}><cylinderGeometry args={[0.44, 0.44, 0.05, 22]} /><M c="#5a3418" /></mesh>
    <mesh position={[0.52, 0, 0]}><torusGeometry args={[0.2, 0.06, 8, 18]} /><M c="#ffffff" /></mesh>
    <mesh position={[0, -0.42, 0]}><cylinderGeometry args={[0.75, 0.75, 0.06, 24]} /><M c="#ffffff" /></mesh>
  </group>
);

/** `ring`: 0 = attrezzi larghi ai bordi, 1 = stretti verso il centro */
export const Tools3D: React.FC<{dur: number; ring?: number; speed?: number}> = ({ring = 0, speed = 1}) => {
  const f = useCurrentFrame();
  const items = [Scissors, Comb, Dryer, Spray, Cup, Scissors, Comb, Spray];
  const rx = lerp(ring, 0, 1, 1.75, 1.2), ry = lerp(ring, 0, 1, 3.25, 2.6);
  return (
    <AbsoluteFill>
      <ThreeCanvas width={W} height={H} camera={{position: [0, 0, 10], fov: 40}} gl={{antialias: true, alpha: true}} style={{background: 'transparent'}}>
        <ambientLight intensity={1.5} />
        <directionalLight position={[3, 5, 8]} intensity={2.6} />
        <directionalLight position={[-4, -2, 5]} intensity={0.8} color="#ff9ecb" />
        {items.map((It, i) => {
          const a = (i / items.length) * Math.PI * 2 + (f / 30) * 0.55 * speed;
          const sc = lerp(f, i * 3, i * 3 + 12, 0, 1, ease) * 0.42;
          return (
            <group key={i} position={[Math.cos(a) * rx, Math.sin(a) * ry, Math.sin(a * 2 + i) * 0.6]} rotation={[Math.sin(f / 19 + i) * 0.7, f / 14 + i * 1.3, f / 23 + i]} scale={sc}>
              {It === Scissors ? <Scissors open={0.12 + Math.abs(Math.sin(f / 4 + i)) * 0.3} /> : <It />}
            </group>
          );
        })}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
