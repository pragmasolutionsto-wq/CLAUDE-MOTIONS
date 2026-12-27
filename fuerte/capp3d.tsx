// @ts-nocheck — i tipi JSX di react-three-fiber non si agganciano con @types/react 19
// Forbici d'oro per lo spot finale della puntata sul parrucchiere.
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {W, H, lerp, ease} from './kit';

const G: React.FC<{c?: string}> = ({c = '#e2b872'}) => <meshStandardMaterial color={c} metalness={0.95} roughness={0.22} />;

const Scissors: React.FC<{open: number}> = ({open}) => (
  <group>
    {[1, -1].map((s) => (
      <group key={s} rotation={[0, 0, s * open]}>
        <mesh position={[0, 0.85, 0]}><boxGeometry args={[0.15, 1.7, 0.045]} /><G c="#f3d9a4" /></mesh>
        <mesh position={[0, 1.74, 0]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.105, 0.105, 0.045]} /><G c="#f3d9a4" /></mesh>
        <mesh position={[s * -0.3, -0.52, 0]}><torusGeometry args={[0.3, 0.07, 14, 40]} /><G /></mesh>
        <mesh position={[s * -0.12, -0.16, 0]} rotation={[0, 0, s * 0.5]}><boxGeometry args={[0.11, 0.42, 0.06]} /><G /></mesh>
      </group>
    ))}
    <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.075, 0.075, 0.13, 20]} /><G c="#8a6234" /></mesh>
  </group>
);

/** forbici d'oro che entrano girando e poi "tagliano" piano. y in unità scena (visibile ≈ ±3.6). */
export const GoldScissors: React.FC<{from?: number; y?: number; size?: number}> = ({from = 0, y = 1.5, size = 0.9}) => {
  const f = useCurrentFrame() - from;
  if (f < 0) return null;
  const a = lerp(f, 0, 40, 0, 1, ease);
  return (
    <AbsoluteFill>
      <ThreeCanvas width={W} height={H} camera={{position: [0, 0, 10], fov: 40}} gl={{antialias: true, alpha: true}} style={{background: 'transparent'}}>
        <ambientLight intensity={0.9} />
        <directionalLight position={[3, 5, 8]} intensity={3.2} color="#fff1d6" />
        <directionalLight position={[-5, -1, 6]} intensity={1.6} color="#ffcf8a" />
        <pointLight position={[Math.sin(f / 22) * 4, 2, 5]} intensity={40} color="#ffffff" />
        <group position={[0, y + (1 - a) * 3, 0]} rotation={[0.15, (1 - a) * 7 + Math.sin(f / 40) * 0.5, Math.PI / 2 + 0.5]} scale={size * a}>
          <Scissors open={0.14 + Math.abs(Math.sin(f / 9)) * 0.22} />
        </group>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
