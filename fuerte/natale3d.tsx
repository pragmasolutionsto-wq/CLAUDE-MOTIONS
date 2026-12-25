// @ts-nocheck — i tipi JSX di react-three-fiber non si agganciano con @types/react 19
// Aquilone low-poly per il film di Natale: vola a otto, oppure si schianta al frame `crash`.
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {W, H, lerp, ease} from './kit';

const COLS = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa'];

const Kite: React.FC = () => {
  const geos = useMemo(() => COLS.map((_, i) => {
    // delta a spicchi: punta in alto, ali larghe
    const a0 = -1 + (i / COLS.length) * 2, a1 = -1 + ((i + 1) / COLS.length) * 2;
    const g = new THREE.BufferGeometry();
    const y = (x: number) => -0.55 - Math.abs(x) * 0.25 + (Math.abs(x) < 0.34 ? 0.3 : 0);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 1, 0, a0 * 1.5, y(a0), -Math.abs(a0) * 0.35, a1 * 1.5, y(a1), -Math.abs(a1) * 0.35]), 3));
    g.computeVertexNormals();
    return g;
  }), []);
  return (
    <group>
      {geos.map((g, i) => <mesh key={i} geometry={g}><meshStandardMaterial color={COLS[i]} side={THREE.DoubleSide} roughness={0.6} /></mesh>)}
      <mesh position={[0, 0.2, 0.01]}><boxGeometry args={[0.04, 1.6, 0.04]} /><meshStandardMaterial color="#222" /></mesh>
    </group>
  );
};

export const Kite3D: React.FC<{dur: number; crash?: number; size?: number; cy?: number}> = ({crash, size = 1, cy = 1.2}) => {
  const f = useCurrentFrame();
  const t = f / 30;
  let x = Math.sin(t * 1.5) * 1.25, y = cy + Math.sin(t * 3) * 0.55, rz = Math.cos(t * 1.5) * 0.7, rx = -0.35 + Math.sin(t * 2.2) * 0.2, ry = Math.sin(t * 1.1) * 0.5;
  if (crash !== undefined && f >= crash) {
    const k = lerp(f, crash, crash + 16, 0, 1, (n) => n * n);
    const x0 = Math.sin((crash / 30) * 1.5) * 1.25, y0 = cy + Math.sin((crash / 30) * 3) * 0.55;
    x = x0 + k * 0.6; y = y0 + (-3.1 - y0) * k; rz = lerp(k, 0, 1, 0.3, Math.PI * 1.15); rx = -0.2; ry = k * 3;
    if (k >= 1) { const b = Math.max(0, 1 - (f - crash - 16) / 10); y += Math.abs(Math.sin((f - crash - 16) / 2.2)) * 0.35 * b; rz = Math.PI * 1.15 + 0.3; rx = -1.1; }
  }
  const tail = Array.from({length: 9}, (_, i) => i);
  return (
    <AbsoluteFill>
      <ThreeCanvas width={W} height={H} camera={{position: [0, 0, 10], fov: 40}} gl={{antialias: true, alpha: true}} style={{background: 'transparent'}}>
        <ambientLight intensity={1.7} />
        <directionalLight position={[3, 6, 8]} intensity={2.2} />
        <group position={[x, y, 0]} rotation={[rx, ry, rz]} scale={size * lerp(f, 0, 14, 0, 1, ease)}>
          <Kite />
          {tail.map((i) => (
            <mesh key={i} position={[Math.sin(t * 6 - i * 0.7) * 0.12 * i * 0.4, -0.75 - i * 0.26, -0.05]} rotation={[0, 0, Math.sin(t * 6 - i * 0.7) * 0.6]}>
              <boxGeometry args={[0.22, 0.1, 0.02]} /><meshStandardMaterial color={COLS[i % COLS.length]} />
            </mesh>
          ))}
        </group>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
