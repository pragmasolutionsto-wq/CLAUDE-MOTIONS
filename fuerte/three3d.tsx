// @ts-nocheck — i tipi JSX di react-three-fiber non si agganciano con @types/react 19
import React, {useMemo, useState, useEffect} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, Easing, interpolate} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import geo from './geo.json';
import {C, F, W, H, lerp, ease, clamp} from './kit';

const D2R = Math.PI / 180;
const ll = (lat: number, lon: number, r = 1) =>
  new THREE.Vector3(r * Math.cos(lat * D2R) * Math.cos(lon * D2R), r * Math.sin(lat * D2R), -r * Math.cos(lat * D2R) * Math.sin(lon * D2R));

export const MXP = {lat: 45.63, lon: 8.72};
export const FUE = {lat: 28.45, lon: -13.86};

/* ───────── Aereo low-poly (livrea bianca, coda azzurra) ───────── */
const Plane: React.FC<{flap?: number}> = () => {
  const wing = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(0.25, 0); sh.lineTo(-0.35, 1.45); sh.lineTo(-0.62, 1.45); sh.lineTo(-0.3, 0); sh.closePath();
    return new THREE.ExtrudeGeometry(sh, {depth: 0.05, bevelEnabled: false});
  }, []);
  const tailW = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(0.1, 0); sh.lineTo(-0.2, 0.55); sh.lineTo(-0.38, 0.55); sh.lineTo(-0.2, 0); sh.closePath();
    return new THREE.ExtrudeGeometry(sh, {depth: 0.04, bevelEnabled: false});
  }, []);
  const fin = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(0.2, 0); sh.lineTo(-0.3, 0.65); sh.lineTo(-0.52, 0.65); sh.lineTo(-0.3, 0); sh.closePath();
    return new THREE.ExtrudeGeometry(sh, {depth: 0.05, bevelEnabled: false});
  }, []);
  const white = <meshStandardMaterial color="#ffffff" roughness={0.35} metalness={0.1} />;
  const blue = <meshStandardMaterial color="#6CC5F0" roughness={0.4} />;
  // asse X = avanti, Y = su
  return (
    <group>
      <mesh rotation={[0, 0, -Math.PI / 2]}><capsuleGeometry args={[0.2, 1.9, 8, 20]} />{white}</mesh>
      <mesh position={[0.92, 0.05, 0]} rotation={[0, 0, -Math.PI / 2]}><capsuleGeometry args={[0.13, 0.1, 4, 12]} /><meshStandardMaterial color="#1c2733" roughness={0.2} /></mesh>
      {/* ali */}
      <mesh geometry={wing} rotation={[Math.PI / 2, 0, 0]} position={[0.15, -0.06, 0.1]}>{white}</mesh>
      <mesh geometry={wing} rotation={[-Math.PI / 2, 0, 0]} position={[0.15, -0.01, -0.1]}>{white}</mesh>
      {/* winglet */}
      <mesh position={[-0.36, 0.08, 1.53]} rotation={[0.25, 0, 0]}><boxGeometry args={[0.26, 0.26, 0.04]} />{blue}</mesh>
      <mesh position={[-0.36, 0.08, -1.53]} rotation={[-0.25, 0, 0]}><boxGeometry args={[0.26, 0.26, 0.04]} />{blue}</mesh>
      {/* motori */}
      {[0.55, -0.55].map((z) => (
        <mesh key={z} position={[0.18, -0.2, z]} rotation={[0, 0, -Math.PI / 2]}><cylinderGeometry args={[0.1, 0.085, 0.42, 14]} /><meshStandardMaterial color="#dfe6ee" roughness={0.3} metalness={0.4} /></mesh>
      ))}
      {/* coda */}
      <mesh geometry={tailW} rotation={[Math.PI / 2, 0, 0]} position={[-0.95, 0.07, 0.05]}>{white}</mesh>
      <mesh geometry={tailW} rotation={[-Math.PI / 2, 0, 0]} position={[-0.95, 0.11, -0.05]}>{white}</mesh>
      <mesh geometry={fin} position={[-0.88, 0.12, -0.025]}>{blue}</mesh>
    </group>
  );
};

/* ───────── Texture del globo: blue marble + coste/confini vettoriali nitidi ───────── */
const useEarth = () => {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  const [h] = useState(() => delayRender('earth'));
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      const TW = 8192, TH = 4096;
      const cv = document.createElement('canvas');
      cv.width = TW; cv.height = TH;
      const g = cv.getContext('2d')!;
      g.filter = 'saturate(1.35) contrast(1.08) brightness(1.08)';
      g.drawImage(img, 0, 0, TW, TH);
      g.filter = 'none';
      g.lineJoin = 'round';
      const px = (lon: number, lat: number): [number, number] => [((lon + 180) / 360) * TW, ((90 - lat) / 180) * TH];
      for (const pass of [0, 1]) {
        g.strokeStyle = pass ? 'rgba(255,255,255,.75)' : 'rgba(0,20,50,.35)';
        g.lineWidth = pass ? 2.2 : 6;
        for (const l of (geo as any).lines as number[][][]) {
          g.beginPath();
          l.forEach((p, i) => { const [x, y] = px(p[0], p[1]); i ? g.lineTo(x, y) : g.moveTo(x, y); });
          g.stroke();
        }
      }
      // Canarie orientali in evidenza
      for (const isl of (geo as any).islands) {
        g.beginPath();
        isl.ring.forEach((p: number[], i: number) => { const [x, y] = px(p[0], p[1]); i ? g.lineTo(x, y) : g.moveTo(x, y); });
        g.closePath();
        g.fillStyle = '#F2C879'; g.fill();
        g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke();
      }
      const t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.generateMipmaps = true;
      setTex(t);
      continueRender(h);
    };
    img.src = staticFile('earth.jpg');
  }, [h]);
  return tex;
};

const slerp = (a: THREE.Vector3, b: THREE.Vector3, t: number) => {
  const om = Math.acos(Math.min(1, a.dot(b)));
  const so = Math.sin(om);
  return a.clone().multiplyScalar(Math.sin((1 - t) * om) / so).add(b.clone().multiplyScalar(Math.sin(t * om) / so));
};

const A = ll(MXP.lat, MXP.lon), B = ll(FUE.lat, FUE.lon);
const ALT = 0.075;
const pathAt = (t: number) => slerp(A, B, t).multiplyScalar(1 + 0.004 + ALT * Math.sin(Math.PI * Math.min(1, Math.max(0, t))));

export const project = (v: THREE.Vector3, cam: THREE.PerspectiveCamera) => {
  const p = v.clone().project(cam);
  return {x: (p.x * 0.5 + 0.5) * W, y: (-p.y * 0.5 + 0.5) * H, behind: p.z > 1};
};

export const Label: React.FC<{x: number; y: number; text: string; sub?: string; a: number; col?: string; dy?: number}> = ({x, y, text, sub, a, col = C.sun, dy = -150}) => (
  <div style={{position: 'absolute', left: x, top: y, opacity: a, transform: `translate(-50%, ${dy}px) scale(${0.7 + 0.3 * a})`, textAlign: 'center', whiteSpace: 'nowrap'}}>
    <div style={{fontFamily: F.meme, fontSize: 64, color: '#000', background: col, padding: '4px 22px 0', display: 'inline-block', letterSpacing: 1}}>{text}</div>
    {sub ? <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 30, color: '#fff', background: '#000', padding: '4px 14px', display: 'table', margin: '0 auto'}}>{sub}</div> : null}
    <div style={{width: 4, height: Math.abs(dy) - 80, background: col, margin: '0 auto'}} />
  </div>
);

/**
 * Volo 3D Malpensa → Fuerteventura. `dur` in frame.
 */
export const GlobeFlight: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const tex = useEarth();
  const T0 = 40, T1 = dur - 70; // decollo / atterraggio
  const t = lerp(f, T0, T1, 0, 1, Easing.inOut(Easing.quad));
  const pos = pathAt(t);
  const up = pos.clone().normalize();
  // direzione orizzontale lungo il cerchio massimo (il beccheggio lo aggiunge `climb`)
  const tt = Math.min(0.985, t);
  const fwd = slerp(A, B, tt + 0.01).sub(slerp(A, B, tt)).normalize();
  fwd.sub(up.clone().multiplyScalar(fwd.dot(up))).normalize();

  const cam = useMemo(() => new THREE.PerspectiveCamera(38, W / H, 0.01, 50), []);
  // camera: parte larga sull'Europa, si aggancia all'aereo, chiude su Fuerteventura
  const side = new THREE.Vector3().crossVectors(fwd, up).normalize();
  const k = lerp(f, 0, T0 + 30, 0, 1, Easing.inOut(Easing.cubic));
  const kEnd = lerp(f, T1 - 25, dur - 10, 0, 1, Easing.inOut(Easing.cubic));
  const orbit = Math.sin((f / dur) * Math.PI) * 0.35;
  const chase = pos.clone().add(up.clone().multiplyScalar(0.62 - 0.1 * Math.sin(t * Math.PI))).add(fwd.clone().multiplyScalar(-0.55)).add(side.clone().multiplyScalar(0.3 + orbit));
  const startCam = A.clone().multiplyScalar(2.1).add(new THREE.Vector3(0.1, 0.5, 0.3));
  const endCam = B.clone().multiplyScalar(1.34).add(side.clone().multiplyScalar(0.05)).add(fwd.clone().multiplyScalar(-0.16));
  const cp = startCam.clone().lerp(chase, k).lerp(endCam, kEnd);
  const look = A.clone().lerp(pos.clone().add(fwd.clone().multiplyScalar(0.12)), k).lerp(B, kEnd);
  cam.position.copy(cp);
  // nord in alto all'inizio e alla fine, "rotta in alto" durante l'inseguimento
  const north = new THREE.Vector3(0, 1, 0);
  const kUp = k * (1 - kEnd);
  cam.up.copy(north.clone().lerp(up.clone().lerp(fwd, 0.35), kUp).normalize());
  cam.lookAt(look);
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();

  // scia
  const trail = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 200; i++) pts.push(pathAt(i / 200));
    return pts;
  }, []);
  const trailGeo = useMemo(() => {
    const n = Math.max(2, Math.round(t * 200));
    const curve = new THREE.CatmullRomCurve3(trail.slice(0, n + 1));
    return new THREE.TubeGeometry(curve, Math.max(2, n), 0.0035, 6, false);
  }, [Math.round(t * 200), trail]);
  const ghostGeo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trail), 200, 0.0012, 5, false), [trail]);

  // orientamento aereo
  const m = new THREE.Matrix4().makeBasis(fwd, up.clone().sub(fwd.clone().multiplyScalar(up.dot(fwd))).normalize(), new THREE.Vector3().crossVectors(fwd, up).normalize());
  const q = new THREE.Quaternion().setFromRotationMatrix(m);
  const climb = Math.cos(Math.PI * t) * 0.35 * (t > 0 && t < 1 ? 1 : 0);
  const bank = Math.sin(f / 23) * 0.12;
  const pScale = 0.052 * lerp(f, T0 - 10, T0 + 10, 0.001, 1) * lerp(f, T1, T1 + 20, 1, 0.3);

  const stars = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const arr = new Float32Array(900 * 3);
    let seed = 3;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 900; i++) {
      const v = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(20);
      arr.set([v.x, v.y, v.z], i * 3);
    }
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    return g;
  }, []);

  const pa = project(A, cam), pb = project(B, cam);
  const km = Math.round(t * 2830);
  const hh = Math.floor((t * 255) / 60), mm = Math.floor((t * 255) % 60);
  const gags: [number, number, string][] = [
    [0.12, 0.3, 'Francia: Aurora dorme.'],
    [0.36, 0.56, 'Spagna: Aurora dorme.'],
    [0.62, 0.84, 'Marocco: Meme guarda\nAurora che dorme.'],
  ];
  const pinDrop = lerp(f, T1 + 6, T1 + 22, 0, 1, Easing.out(Easing.back(2)));

  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, #16224a 0%, #050814 70%)'}}>
      <ThreeCanvas width={W} height={H} camera={cam as any} gl={{antialias: true}}>
        <ambientLight intensity={1.15} />
        <directionalLight position={[cp.x + 2, cp.y + 3, cp.z + 1]} intensity={2.2} />
        <points geometry={stars}><pointsMaterial color="#ffffff" size={0.06} sizeAttenuation /></points>
        {tex ? (
          <mesh>
            <sphereGeometry args={[1, 128, 96]} />
            <meshStandardMaterial map={tex} roughness={0.85} metalness={0} />
          </mesh>
        ) : null}
        <mesh scale={1.035}>
          <sphereGeometry args={[1, 64, 48]} />
          <meshBasicMaterial color="#4aa8ff" transparent opacity={0.16} side={THREE.BackSide} />
        </mesh>
        <mesh geometry={ghostGeo}><meshBasicMaterial color="#ffffff" transparent opacity={0.28} /></mesh>
        {t > 0.005 ? <mesh geometry={trailGeo}><meshBasicMaterial color={C.sun} /></mesh> : null}
        {/* aeroporti */}
        {[A, B].map((p, i) => (
          <mesh key={i} position={p.clone().multiplyScalar(1.003)}>
            <sphereGeometry args={[0.009, 16, 12]} />
            <meshBasicMaterial color={i ? C.pink : '#ffffff'} />
          </mesh>
        ))}
        {/* onda radar a destinazione */}
        {[0, 1].map((i) => {
          const ph = ((f + i * 20) % 40) / 40;
          const qq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), B.clone().normalize());
          return (
            <mesh key={i} position={B.clone().multiplyScalar(1.004)} quaternion={qq} scale={0.01 + ph * 0.05}>
              <ringGeometry args={[0.85, 1, 40]} />
              <meshBasicMaterial color={C.pink} transparent opacity={(1 - ph) * 0.9} side={THREE.DoubleSide} />
            </mesh>
          );
        })}
        <group position={pos} quaternion={q} scale={pScale}>
          <group rotation={[bank, 0, climb]}>
            <Plane />
          </group>
        </group>
      </ThreeCanvas>

      {/* etichette */}
      <Label x={pa.x} y={pa.y} text="MILANO MALPENSA" sub="05:55 · 3°C · nebbia" a={lerp(f, 6, 16) * lerp(f, T0 + 20, T0 + 40, 1, 0)} col="#fff" />
      <Label x={pb.x} y={pb.y} text="FUERTEVENTURA" sub="22°C · sole · vento a caso" a={pinDrop} col={C.pink} dy={-190} />

      {/* HUD volo */}
      <div style={{position: 'absolute', left: 56, top: 190, opacity: lerp(f, T0 - 5, T0 + 10) * lerp(f, T1 + 10, T1 + 25, 1, 0)}}>
        <div style={{fontFamily: F.bebas, fontSize: 52, color: '#fff', letterSpacing: 4, opacity: 0.8}}>MXP → FUE</div>
        <div style={{fontFamily: F.meme, fontSize: 150, color: C.sun, lineHeight: 0.95}}>{km.toLocaleString('it-IT')} <span style={{fontSize: 60}}>KM</span></div>
        <div style={{fontFamily: F.bebas, fontSize: 56, color: '#fff'}}>IN VOLO DA {hh}H {String(mm).padStart(2, '0')}M</div>
      </div>
      {gags.map(([a, b, txt], i) => {
        const o = lerp(t, a, a + 0.03) * lerp(t, b - 0.03, b, 1, 0);
        return o > 0 ? (
          <div key={i} style={{position: 'absolute', left: 60, right: 60, top: 1380, textAlign: 'center', opacity: o, transform: `translateY(${(1 - o) * 30}px)`}}>
            <span style={{fontFamily: F.body, fontWeight: 800, fontSize: 56, color: '#fff', background: 'rgba(0,0,0,.72)', padding: '8px 24px', boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone', whiteSpace: 'pre-line', lineHeight: 1.4}}>{txt}</span>
          </div>
        ) : null;
      })}
    </AbsoluteFill>
  );
};

/* ───────── Isola 3D ───────── */
const LAT0 = 28.42, LON0 = -14.02, KX = Math.cos(28.4 * D2R);
const SC = 6; // unità per grado
const xz = (lat: number, lon: number): [number, number] => [(lon - LON0) * KX * SC, -(lat - LAT0) * SC];

export const PLACES = {
  airport: {lat: 28.4527, lon: -13.8638, name: 'AEROPORTO'},
  corralejo: {lat: 28.735, lon: -13.867, name: 'CORRALEJO'},
  dunes: {lat: 28.69, lon: -13.835, name: 'DUNE DI CORRALEJO'},
};
const ROAD: [number, number][] = [
  [28.4527, -13.8638], [28.475, -13.862], [28.5, -13.858], [28.53, -13.845], [28.565, -13.838], [28.6, -13.83], [28.64, -13.832], [28.67, -13.834], [28.7, -13.84], [28.72, -13.852], [28.735, -13.867],
];

export type IslandMode = 'route' | 'dunes' | 'town';

export const Island: React.FC<{dur: number; mode: IslandMode}> = ({dur, mode}) => {
  const f = useCurrentFrame();
  const shapes = useMemo(() =>
    ((geo as any).islands as {ring: number[][]}[]).map((isl) => {
      const sh = new THREE.Shape();
      isl.ring.forEach((p, i) => { const [x, z] = xz(p[1], p[0]); i ? sh.lineTo(x, -z) : sh.moveTo(x, -z); });
      return new THREE.ExtrudeGeometry(sh, {depth: 0.09, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 4});
    }), []);
  const road = useMemo(() => new THREE.CatmullRomCurve3(ROAD.map(([la, lo]) => { const [x, z] = xz(la, lo); return new THREE.Vector3(x, 0.135, z); })), []);
  const prog = mode === 'route' ? lerp(f, 25, dur - 45, 0, 1, Easing.inOut(Easing.quad)) : 1;
  const roadGeo = useMemo(() => {
    const n = Math.max(2, Math.round(prog * 80));
    const pts = road.getPoints(80).slice(0, n + 1);
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, 0.022, 8, false);
  }, [Math.round(prog * 80)]);
  const car = road.getPoint(prog);

  const cam = useMemo(() => new THREE.PerspectiveCamera(36, W / H, 0.1, 100), []);
  const target = mode === 'route' ? new THREE.Vector3(xz(28.5, -13.9)[0], 0, xz(28.5 + 0.12 * prog, -13.9)[1]) : new THREE.Vector3(xz(PLACES[mode === 'dunes' ? 'dunes' : 'corralejo'].lat, 0)[0] * 0 + xz(28.7, -13.86)[0], 0, xz(mode === 'dunes' ? 28.67 : 28.72, -13.86)[1]);
  const ang = mode === 'route' ? -0.45 + (f / dur) * 0.6 : -0.3 + (f / dur) * 0.5;
  const dist = mode === 'route' ? lerp(f, 0, dur, 7.2, 4.6, Easing.inOut(Easing.quad)) : lerp(f, 0, dur, 4.6, 2.6, Easing.out(Easing.cubic));
  const elev = mode === 'route' ? lerp(f, 0, dur, 6.5, 4.2, Easing.inOut(Easing.quad)) : lerp(f, 0, dur, 3.6, 2.0, Easing.out(Easing.cubic));
  cam.position.set(target.x + Math.sin(ang) * dist, elev, target.z + Math.cos(ang) * dist);
  cam.up.set(0, 1, 0);
  cam.lookAt(target);
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();

  const pins: {k: keyof typeof PLACES; show: number; col: string; sub?: string}[] =
    mode === 'route'
      ? [{k: 'airport', show: lerp(f, 8, 20, 0, 1, Easing.out(Easing.back(2.5))), col: '#fff', sub: 'ore 11:42'}, {k: 'corralejo', show: lerp(f, dur - 50, dur - 36, 0, 1, Easing.out(Easing.back(2.5))), col: C.pink, sub: 'campo base'}]
      : mode === 'dunes'
        ? [{k: 'dunes', show: lerp(f, 10, 24, 0, 1, Easing.out(Easing.back(2.5))), col: C.sun, sub: 'Parque Natural'}]
        : [{k: 'corralejo', show: lerp(f, 10, 24, 0, 1, Easing.out(Easing.back(2.5))), col: C.pink, sub: 'il paese'}];

  const volcanoes: [number, number, number][] = [[28.705, -13.905, 0.11], [28.68, -13.93, 0.09], [28.585, -13.98, 0.12], [28.36, -14.03, 0.13], [28.25, -14.12, 0.1], [28.1, -14.28, 0.14], [28.31, -13.95, 0.08], [29.02, -13.68, 0.1]];
  const dunes: [number, number][] = [[28.7, -13.838], [28.685, -13.843], [28.672, -13.836], [28.66, -13.845], [28.71, -13.85]];

  return (
    <AbsoluteFill style={{background: 'linear-gradient(180deg,#7fd6ee 0%,#1ea7c8 45%,#0a6e98 100%)'}}>
      <ThreeCanvas width={W} height={H} camera={cam as any} gl={{antialias: true}}>
        <ambientLight intensity={1.3} />
        <directionalLight position={[4, 8, 3]} intensity={2.4} />
        {/* mare */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[80, 80]} />
          <meshStandardMaterial color="#17a6c9" roughness={0.35} metalness={0.15} />
        </mesh>
        {[0, 1, 2].map((i) => {
          const ph = ((f / 50 + i / 3) % 1);
          return shapes.slice(0, 2).map((_, j) => null) && (
            <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[xz(28.4, -14.02)[0], 0.01, xz(28.4, -14.02)[1]]} scale={3 + ph * 4}>
              <ringGeometry args={[0.97, 1, 80]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={(1 - ph) * 0.18} />
            </mesh>
          );
        })}
        {/* isole */}
        {shapes.map((g, i) => (
          <mesh key={i} geometry={g} rotation={[-Math.PI / 2, 0, 0]}>
            <meshStandardMaterial color={i === 0 ? '#EBC27A' : '#D9B26C'} roughness={0.9} />
          </mesh>
        ))}
        {/* Isla de Lobos */}
        <mesh position={[xz(28.752, -13.82)[0], 0.06, xz(28.752, -13.82)[1]]}><cylinderGeometry args={[0.07, 0.085, 0.12, 14]} /><meshStandardMaterial color="#D9B26C" roughness={0.9} /></mesh>
        {volcanoes.map(([la, lo, h], i) => {
          const [x, z] = xz(la, lo);
          return <mesh key={i} position={[x, 0.12 + h / 2, z]}><coneGeometry args={[h * 1.5, h, 7]} /><meshStandardMaterial color="#B07A4A" roughness={1} flatShading /></mesh>;
        })}
        {dunes.map(([la, lo], i) => {
          const [x, z] = xz(la, lo);
          return <mesh key={i} position={[x, 0.12, z]} scale={[1.6, 0.45, 1]}><sphereGeometry args={[0.07, 14, 10]} /><meshStandardMaterial color="#FFE4A6" roughness={1} /></mesh>;
        })}
        {/* strada */}
        {mode === 'route' && prog > 0.01 ? <mesh geometry={roadGeo}><meshBasicMaterial color={C.pink} /></mesh> : null}
        {mode === 'route' ? (
          <group position={[car.x, car.y + 0.05, car.z]}>
            <mesh><boxGeometry args={[0.13, 0.07, 0.09]} /><meshStandardMaterial color="#ffffff" /></mesh>
            <mesh position={[0, 0.055, 0]}><boxGeometry args={[0.08, 0.05, 0.085]} /><meshStandardMaterial color="#6CC5F0" /></mesh>
          </group>
        ) : null}
        {/* puntine */}
        {pins.map((p) => {
          const [x, z] = xz(PLACES[p.k].lat, PLACES[p.k].lon);
          const b = Math.abs(Math.sin(f / 9)) * 0.05;
          return p.show > 0 ? (
            <group key={p.k} position={[x, 0.12 + (1 - p.show) * 2 + b, z]} scale={Math.max(0.001, p.show) * (mode === 'route' ? 1 : 0.55)}>
              <mesh position={[0, 0.22, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.07, 0.3, 14]} /><meshStandardMaterial color={p.col} roughness={0.4} /></mesh>
              <mesh position={[0, 0.42, 0]}><sphereGeometry args={[0.11, 20, 16]} /><meshStandardMaterial color={p.col} roughness={0.3} /></mesh>
            </group>
          ) : null;
        })}
      </ThreeCanvas>
      {pins.map((p) => {
        const [x, z] = xz(PLACES[p.k].lat, PLACES[p.k].lon);
        const pr = project(new THREE.Vector3(x, mode === 'route' ? 0.75 : 0.45, z), cam);
        return <Label key={p.k} x={pr.x} y={pr.y} text={PLACES[p.k].name} sub={p.sub} a={Math.min(1, Math.max(0, p.show))} col={p.col} dy={-120} />;
      })}
    </AbsoluteFill>
  );
};
