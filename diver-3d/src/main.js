import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Scritta sul quadrante (nessun marchio reale)
const BRAND = 'MEME';
const TAU = Math.PI * 2;
const $ = (s) => document.querySelector(s);

/* ───────────── Renderer / scena ───────────── */
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;

renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();

// Studio fotografico procedurale: softbox HDR riflessi nell'acciaio
function studioEnv() {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(900, 900, 900),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.1, 0.105, 0.1), side: THREE.BackSide })));
  const panel = (w, h, x, y, z, k, tint = [1, 1, 1]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(tint[0] * k, tint[1] * k, tint[2] * k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(300, 150, 0, 260, 150, 3.2);
  panel(90, 500, 400, 100, 0, 0.02); panel(90, 500, -420, 0, -40, 0.02); // bandiere nere              // softbox alto
  panel(70, 380, -300, 30, 200, 4.5);            // strip sinistra
  panel(45, 380, 320, -20, 160, 3, [1, 0.97, 0.92]); // strip destra calda
  panel(200, 120, 80, -160, 330, 0.7);           // fill frontale
  panel(300, 120, 0, 240, -260, 2.2);             // controluce
  panel(60, 380, -280, -40, -220, 3, [0.92, 0.97, 1]);
  panel(60, 380, 300, 40, -240, 2.5);
  panel(500, 500, 0, -380, 0, 0.45);             // rimbalzo dal basso
  const pm = new THREE.PMREMGenerator(renderer);
  const t = pm.fromScene(s, 0.015, 1, 3000).texture;
  pm.dispose();
  return t;
}
scene.environment = studioEnv();

const bgCanvas = document.createElement('canvas');
bgCanvas.width = bgCanvas.height = 512;
{
  const g = bgCanvas.getContext('2d');
  const gr = g.createRadialGradient(256, 200, 20, 256, 256, 400);
  gr.addColorStop(0, '#2c4a3a'); gr.addColorStop(0.55, '#0f1d15'); gr.addColorStop(1, '#030604');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
}
const bgTex = new THREE.CanvasTexture(bgCanvas);
bgTex.colorSpace = THREE.SRGBColorSpace;
scene.background = bgTex;

const camera = new THREE.PerspectiveCamera(28, 1, 5, 3000);
const CAM_DIR = new THREE.Vector3(0.24, -0.2, 1).normalize();
const camDist = () => (window.innerWidth < window.innerHeight ? 265 : 330);
camera.position.copy(CAM_DIR).multiplyScalar(camDist());
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 50;
controls.maxDistance = 700;
controls.enablePan = false;

const key = new THREE.DirectionalLight(0xffffff, 0.6);
key.position.set(-45, 75, 140);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 40, far: 340 });
key.shadow.bias = -0.0004; key.shadow.normalBias = 0.04; key.shadow.radius = 5;
scene.add(key);

const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.07, 0.4, 2.2);
composer.addPass(bloom);
composer.addPass(new OutputPass());

const watch = new THREE.Group();
scene.add(watch);

/* ───────────── Materiali ───────────── */
function streakTex(vertical) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#7c7c7c'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5200; i++) {
    const v = Math.floor(70 + Math.random() * 130), p = Math.random() * 512, w = 0.5 + Math.random() * 1.6;
    g.fillStyle = `rgba(${v},${v},${v},${0.06 + Math.random() * 0.16})`;
    if (vertical) g.fillRect(p, 0, w, 512); else g.fillRect(0, p, 512, w);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.11, 0.11); t.anisotropy = 8;
  return t;
}
const streakV = streakTex(true), streakH = streakTex(false);
const std = (o) => new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, ...o });
const phys = (o) => new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, ...o });
const M = {
  steelP: std({ color: 0xe4e7ea, metalness: 1, roughness: 0.055 }),
  // satinato: grana lungo Y (cassa) / lungo la maglia (bracciale)
  steelB: phys({ color: 0xd2d6da, metalness: 1, roughness: 0.7, roughnessMap: streakV, bumpMap: streakV, bumpScale: 0.1, anisotropy: 0.55 }),
  steelBH: phys({ color: 0xd2d6da, metalness: 1, roughness: 0.7, roughnessMap: streakH, bumpMap: streakH, bumpScale: 0.1, anisotropy: 0.55, anisotropyRotation: Math.PI / 2 }),
  steelC: std({ color: 0xcdd1d5, metalness: 1, roughness: 0.3 }),
  whiteGold: std({ color: 0xf4f3ee, metalness: 1, roughness: 0.06 }),
  gold: std({ color: 0xdcb055, metalness: 1, roughness: 0.2 }),
  brass: std({ color: 0xc9a25a, metalness: 1, roughness: 0.32 }),
  red: std({ color: 0xb3262b, metalness: 1, roughness: 0.28 }),
  ruby: phys({ color: 0xd01a55, metalness: 0, roughness: 0.03, clearcoat: 1, sheen: 0 }),
  rubber: std({ color: 0x0c0c0c, metalness: 0, roughness: 0.85 }),
  blue: std({ color: 0x2247d8, metalness: 1, roughness: 0.22 }),
  lume: std({ color: 0xf3f8ec, metalness: 0, roughness: 0.6 }),
  white: std({ color: 0xffffff, metalness: 0, roughness: 0.5 }),
};
M.lume.userData.lume = true;

/* ───────────── Helper geometrie ───────────── */
function lathe(pts, seg = 128) {
  const v = [];
  pts.forEach((p, i) => {
    v.push(new THREE.Vector2(p[0], p[1]));
    if (i > 0 && i < pts.length - 1) v.push(new THREE.Vector2(p[0], p[1])); // spigoli vivi
  });
  const g = new THREE.LatheGeometry(v, seg);
  g.rotateX(Math.PI / 2);
  return g;
}
function ext(shape, depth, bevel = 0, curveSegments = 24) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth, curveSegments,
    bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 3,
  });
  return toCreasedNormals(g, 0.75);
}
const SIDE = new THREE.Matrix4().makeBasis(
  new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0));
// profilo disegnato in (y,z), estruso lungo X e centrato
function sideExt(shape, width, bevel = 0) {
  const g = ext(shape, width, bevel, 10);
  g.translate(0, 0, -width / 2);
  g.applyMatrix4(SIDE);
  return g;
}
function rrect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function toothShape(r, amp, n) {
  const s = new THREE.Shape(), steps = n * 8;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * TAU, rr = r + amp * Math.cos(a * n);
    (i ? s.lineTo : s.moveTo).call(s, rr * Math.cos(a), rr * Math.sin(a));
  }
  return s;
}
function hole(shape, x, y, r) {
  const h = new THREE.Path();
  h.absarc(x, y, r, 0, TAU, true);
  shape.holes.push(h);
}
function poly(pts) {
  const s = new THREE.Shape();
  pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])));
  s.closePath();
  return s;
}
function planarUV(geo, R) {
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * R) + 0.5, p.getY(i) / (2 * R) + 0.5);
  uv.needsUpdate = true;
  return geo;
}
function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}
function cyl(r, h, mat, x = 0, y = 0, z = 0, seg = 32) {
  const g = new THREE.CylinderGeometry(r, r, h, seg);
  g.rotateX(Math.PI / 2);
  return mesh(g, mat, x, y, z);
}
function canvasTex(size, draw, linear = false) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  if (!linear) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ───────────── Texture ───────────── */
const DIAL_R = 15.2, BEZ_R = 19.8, DATE_R = 13.5;

const dialTex = canvasTex(2048, (g, N) => {
  const c = N / 2, S = c / DIAL_R;
  const gr = g.createRadialGradient(c, c * 0.8, 0, c, c, c);
  gr.addColorStop(0, '#0a0a0b'); gr.addColorStop(1, '#010101');
  g.fillStyle = gr; g.fillRect(0, 0, N, N);
  g.strokeStyle = '#f4f4f0'; g.lineCap = 'butt';
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * TAU;
    g.lineWidth = (i % 5 ? 0.11 : 0.24) * S;
    g.beginPath();
    g.moveTo(c + Math.sin(a) * 13.35 * S, c - Math.cos(a) * 13.35 * S);
    g.lineTo(c + Math.sin(a) * 14.2 * S, c - Math.cos(a) * 14.2 * S);
    g.stroke();
  }
  g.fillStyle = '#f4f4f0'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const text = (t, y, mm, font = 'Arial, Helvetica, sans-serif', w = 'bold', sp = 0) => {
    g.font = `${w} ${mm * S}px ${font}`;
    if (sp && 'letterSpacing' in g) g.letterSpacing = `${sp * S}px`;
    g.fillText(t, c + (sp * S) / 2, c - y * S);
    if ('letterSpacing' in g) g.letterSpacing = '0px';
  };
  // emblema generico
  g.save(); g.translate(c, c - 8.1 * S); g.rotate(Math.PI / 4);
  g.fillRect(-0.45 * S, -0.45 * S, 0.9 * S, 0.9 * S); g.restore();
  text(BRAND, 6.3, 1.9, 'Georgia, "Times New Roman", serif', 'bold', 0.35);
  text('AUTOMATIC  DATE', 4.75, 0.72, undefined, 'normal', 0.08);
  text('DIVER', -4.4, 1.2, undefined, 'bold', 0.08);
  text('1000ft = 300m', -5.7, 0.85, undefined, 'italic');
  text('PRECISION CHRONOMETER', -6.75, 0.6, undefined, 'normal', 0.04);
  text('WORKSHOP CERTIFIED', -7.6, 0.6, undefined, 'normal', 0.04);
  g.strokeStyle = '#d9dcdf'; g.lineWidth = 0.22 * S;
  g.strokeRect(c + 8.95 * S, c - 1.35 * S, 3.6 * S, 2.7 * S);
});
dialTex.repeat.set(1 / (2 * DIAL_R), 1 / (2 * DIAL_R));
dialTex.offset.set(0.5, 0.5);

function drawBezel(g, N, bg, fg) {
  const c = N / 2, S = c / BEZ_R;
  g.fillStyle = bg; g.fillRect(0, 0, N, N);
  g.fillStyle = fg;
  for (let m = 1; m < 60; m++) {
    g.save(); g.translate(c, c); g.rotate((m / 60) * TAU);
    if (m % 10 === 0) {
      g.font = `bold ${2.75 * S}px "Arial Narrow", Arial, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      if (m === 10 || m === 50) g.fillText(String(m), 0, -17.5 * S);
      else { g.rotate(Math.PI); g.fillText(String(m), 0, 17.5 * S); }
    } else if (m % 5 === 0) {
      g.fillRect(-0.4 * S, -19.0 * S, 0.8 * S, 2.9 * S);
    } else if (m < 15) {
      g.fillRect(-0.17 * S, -19.0 * S, 0.34 * S, 1.5 * S);
    }
    g.restore();
  }
  g.beginPath();
  g.moveTo(c - 1.9 * S, c - 19.1 * S); g.lineTo(c + 1.9 * S, c - 19.1 * S); g.lineTo(c, c - 16.0 * S);
  g.closePath(); g.fill();
}
const bezelTex = canvasTex(2048, (g, N) => drawBezel(g, N, '#0a7434', '#f1f2ee'));
const bezelBump = canvasTex(2048, (g, N) => { g.filter = 'blur(1.5px)'; drawBezel(g, N, '#ffffff', '#555555'); }, true);
// G = rugosità, B = metallo (numeri platinati opachi su ceramica lucida)
const bezelORM = canvasTex(2048, (g, N) => drawBezel(g, N, 'rgb(0,34,0)', 'rgb(0,150,0)'), true);

const perlageTex = canvasTex(1024, (g, N) => {
  g.fillStyle = '#b9bdc2'; g.fillRect(0, 0, N, N);
  const r = 26;
  for (let y = -r; y < N + r; y += r * 1.1) for (let x = -r; x < N + r; x += r * 1.1) {
    const gr = g.createRadialGradient(x - 6, y - 6, 1, x, y, r);
    gr.addColorStop(0, '#f2f4f6'); gr.addColorStop(0.6, '#b4b8bd'); gr.addColorStop(1, '#8d9197');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
});

const dateTex = canvasTex(1024, (g, N) => {
  const c = N / 2, S = c / DATE_R;
  g.fillStyle = '#f7f7f2'; g.fillRect(0, 0, N, N);
  g.fillStyle = '#0a0a0a'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `bold ${2.05 * S}px Arial, Helvetica, sans-serif`;
  for (let k = 1; k <= 31; k++) {
    g.save(); g.translate(c, c); g.rotate(((k - 1) / 31) * TAU);
    g.fillText(String(k), 10.75 * S, 0.05 * S);
    g.restore();
  }
});

const stripeTex = canvasTex(256, (g, N) => {
  for (let i = 0; i < 8; i++) {
    const gr = g.createLinearGradient(i * 32, 0, i * 32 + 32, 0);
    gr.addColorStop(0, '#9da2a8'); gr.addColorStop(0.5, '#f1f3f5'); gr.addColorStop(1, '#a9aeb4');
    g.fillStyle = gr; g.fillRect(i * 32, 0, 32, N);
  }
});
stripeTex.wrapS = stripeTex.wrapT = THREE.RepeatWrapping;
stripeTex.repeat.set(0.09, 0.09);
stripeTex.rotation = 0.5;

M.dial = phys({ map: dialTex, metalness: 0, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.02 });
M.ceramic = phys({
  map: bezelTex, bumpMap: bezelBump, bumpScale: 0.5, roughnessMap: bezelORM,
  metalness: 0, roughness: 1, clearcoat: 0.8, clearcoatRoughness: 0.03,
});
M.date = std({ map: dateTex, metalness: 0, roughness: 0.6 });
M.bridge = std({ map: stripeTex, color: 0xffffff, metalness: 1, roughness: 0.2 });
M.plate = std({ map: perlageTex, color: 0xffffff, metalness: 1, roughness: 0.3 });
M.glass = new THREE.MeshPhysicalMaterial({
  color: 0xffffff, metalness: 0, roughness: 0, transmission: 1, thickness: 0.4, ior: 1.6,
  transparent: true, opacity: 1, side: THREE.FrontSide, envMapIntensity: 0.35, specularIntensity: 0.5,
});

/* ───────────── Costruzione pezzi ───────────── */
const TOOLS = {
  mani: { ico: '✋', name: 'Mani' },
  cacciavite: { ico: '🪛', name: 'Cacciavite' },
  apricassa: { ico: '🔧', name: 'Apricassa' },
  leva: { ico: '🔪', name: 'Leva / Pressa' },
  levalancette: { ico: '📍', name: 'Leva-lancette' },
  pinzette: { ico: '🥢', name: 'Pinzette' },
};

function screw(x, y, z, r = 0.75) {
  const g = new THREE.Group();
  g.add(cyl(r, 0.35, M.steelP, 0, 0, 0, 20));
  const slot = mesh(new THREE.BoxGeometry(r * 1.7, 0.16, 0.1), M.rubber, 0, 0, -0.18);
  slot.rotation.z = Math.random() * 3;
  g.add(slot);
  g.position.set(x, y, z);
  return g;
}
function jewel(x, y, z, r = 0.55) {
  const g = new THREE.Group();
  g.add(cyl(r * 1.6, 0.2, M.gold, 0, 0, 0, 24));
  g.add(cyl(r, 0.3, M.ruby, 0, 0, -0.05, 20));
  g.position.set(x, y, z);
  return g;
}
function gear(r, teeth, mat, holes = 5) {
  const s = toothShape(r, 0.22, teeth);
  for (let i = 0; i < holes; i++) {
    const a = (i / holes) * TAU;
    hole(s, Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.22);
  }
  const g = new THREE.Group();
  g.add(mesh(ext(s, 0.25, 0, 6), mat, 0, 0, -0.125));
  g.add(cyl(0.35, 0.9, M.steelP, 0, 0, 0, 12));
  return g;
}

const anim = {}; // riferimenti per animazioni

function caseOutline() {
  const R = 20.5;
  const q = (guard) => {
    const p = [];
    if (guard) p.push([20.4, 0], [20.4, 3.55], [22.8, 3.75], [23.0, 4.2], [23.0, 4.9]);
    const a0 = guard ? 0.4 : 0;
    for (let i = 0; i <= 6; i++) { const a = a0 + ((0.45 - a0) * i) / 6; p.push([R * Math.cos(a), R * Math.sin(a)]); }
    const s0 = [R * Math.cos(0.45), R * Math.sin(0.45)], c = [18.5, 17], e = [15.7, 24.0];
    for (let i = 1; i <= 14; i++) {
      const t = i / 14, u = 1 - t;
      p.push([u * u * s0[0] + 2 * u * t * c[0] + t * t * e[0], u * u * s0[1] + 2 * u * t * c[1] + t * t * e[1]]);
    }
    p.push([15.5, 24.45], [15.1, 24.65], [11.0, 24.65], [10.6, 24.45], [10.4, 24.0]);
    for (let y = 23; y > 17.8; y -= 1.3) p.push([10.4, y]);
    const a1 = Math.atan2(17.67, 10.4);
    for (let i = 0; i <= 8; i++) { const a = a1 + ((Math.PI / 2 - a1) * i) / 8; p.push([R * Math.cos(a), R * Math.sin(a)]); }
    return p;
  };
  const all = [
    ...q(true),
    ...q(false).map(([x, y]) => [-x, y]).reverse(),
    ...q(false).map(([x, y]) => [-x, -y]),
    ...q(true).map(([x, y]) => [x, -y]).reverse(),
  ];
  const out = [];
  for (const p of all) {
    const l = out[out.length - 1];
    if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > 0.02) out.push(p);
  }
  const f = out[0], l = out[out.length - 1];
  if (Math.hypot(f[0] - l[0], f[1] - l[1]) < 0.02) out.pop();
  return out;
}

function buildCase() {
  const g = new THREE.Group();
  const sh = poly(caseOutline());
  hole(sh, 0, 0, 15.4);
  const bv = 0.45;
  let geo = new THREE.ExtrudeGeometry(sh, {
    depth: 7.5 - 2 * bv, curveSegments: 96, bevelEnabled: true, bevelSize: bv, bevelThickness: bv, bevelOffset: -bv, bevelSegments: 4,
  });
  geo.translate(0, 0, -4 + bv);
  // anse che scendono verso il polso
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ay = Math.abs(pos.getY(i));
    if (ay > 12.5) {
      const t = (ay - 12.5) / (24.65 - 12.5), w = (pos.getZ(i) + 4) / 7.5;
      pos.setZ(i, pos.getZ(i) - t * t * (0.7 + 2.7 * w));
    }
  }
  geo = toCreasedNormals(geo, 0.7);
  g.add(mesh(geo, [M.steelB, M.steelP]));
  g.add(mesh(lathe([[15.45, 1.9], [14.4, 1.9], [15.0, 3.5], [15.45, 3.5]]), M.steelP)); // réhaut
  return g;
}

function buildCaseback() {
  const g = new THREE.Group();
  g.add(mesh(lathe([[0, -5.9], [13.2, -5.9], [16.6, -5.2], [19.0, -5.2], [19.4, -4.7], [19.4, -4.0], [0, -4.0]]), M.steelC));
  const fl = toothShape(15.6, 0.35, 36);
  hole(fl, 0, 0, 13.6);
  g.add(mesh(ext(fl, 0.5, 0, 4), M.steelP, 0, 0, -5.75));
  return g;
}

function buildGasket() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.TorusGeometry(16.6, 0.4, 10, 96), M.rubber, 0, 0, -3.85));
  return g;
}

function buildRotor() {
  const g = new THREE.Group(), sp = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(-13.7, 0); s.absarc(0, 0, 13.7, Math.PI, TAU, false);
  s.lineTo(3, 0); s.absarc(0, 0, 3, 0, Math.PI, false); s.closePath();
  for (const [a0, a1] of [[3.5, 4.45], [4.97, 5.92]]) {
    const h = new THREE.Path();
    h.absarc(0, 0, 10.2, a0, a1, false); h.absarc(0, 0, 5, a1, a0, true); h.closePath();
    s.holes.push(h);
  }
  sp.add(mesh(ext(s, 0.4, 0, 48), M.bridge, 0, 0, -3.3));
  const rimS = new THREE.Shape();
  rimS.absarc(0, 0, 13.7, Math.PI, TAU, false); rimS.absarc(0, 0, 11.3, TAU, Math.PI, true); rimS.closePath();
  sp.add(mesh(ext(rimS, 0.95, 0.08, 48), M.steelC, 0, 0, -3.7));
  sp.add(cyl(1.5, 0.5, M.gold, 0, 0, -3.4, 24));
  sp.add(screw(0, 0, -3.65, 0.8));
  g.add(sp); anim.rotor = sp;
  return g;
}

const GEARS = [
  { x: 0, y: 0, r: 3.2, t: 40, m: M.gold, z: -1.3, sp: 0.15 },
  { x: -3.5, y: -7.5, r: 3.0, t: 36, m: M.red, z: -1.55, sp: -0.5 },
  { x: 4.5, y: 8.5, r: 2.6, t: 32, m: M.gold, z: -1.55, sp: -0.8 },
  { x: 3, y: -10.6, r: 1.6, t: 15, m: M.steelP, z: -1.35, sp: 4 },
];
const BARREL = { x: -7, y: 5, r: 5 };
const BAL = { x: 7.6, y: -6.4 };

function buildTrainBridge() {
  const g = new THREE.Group();
  const a0 = 0.35, a1 = 4.75;
  const s = new THREE.Shape();
  s.moveTo(14.3 * Math.cos(a0), 14.3 * Math.sin(a0));
  s.absarc(0, 0, 14.3, a0, a1, false); s.absarc(0, 0, 2.4, a1, a0, true); s.closePath();
  g.add(mesh(ext(s, 0.55, 0.05, 48), M.bridge, 0, 0, -2.5));
  for (const p of [...GEARS.slice(1, 3), BARREL]) g.add(jewel(p.x, p.y, -2.55, p === BARREL ? 0.8 : 0.5));
  for (const a of [0.6, 1.6, 2.6, 3.5, 4.5]) g.add(screw(12.6 * Math.cos(a), 12.6 * Math.sin(a), -2.6));
  return g;
}

function buildGears() {
  const g = new THREE.Group();
  anim.gears = [];
  for (const d of GEARS) {
    const w = gear(d.r, d.t, d.m, d.r > 2 ? 5 : 3);
    w.position.set(d.x, d.y, d.z); w.userData.sp = d.sp;
    g.add(w); anim.gears.push(w);
  }
  return g;
}

function buildBarrel() {
  const g = new THREE.Group();
  const w = new THREE.Group();
  w.add(mesh(ext(toothShape(BARREL.r, 0.22, 60), 0.3, 0, 6), M.brass, 0, 0, -0.15));
  w.add(cyl(BARREL.r - 0.6, 0.75, M.brass, 0, 0, 0, 48));
  w.add(cyl(1, 0.9, M.steelP, 0, 0, 0, 16));
  w.position.set(BARREL.x, BARREL.y, -1.45);
  g.add(w); anim.barrel = w;
  return g;
}

function buildBalBridge() {
  const g = new THREE.Group(), b = new THREE.Group();
  b.add(mesh(ext(rrect(12.6, 2.3, 1.1), 0.55, 0.05, 8), M.bridge, 0, 0, -2.5));
  b.add(jewel(0, 0, -2.55, 0.55));
  for (const s of [1, -1]) {
    b.add(cyl(0.9, 1.0, M.steelC, s * 5.2, 0, -1.5, 16));
    b.add(screw(s * 5.2, 0, -2.6, 0.7));
  }
  b.position.set(BAL.x, BAL.y, 0); b.rotation.z = 0.95;
  g.add(b);
  return g;
}

function buildBalance() {
  const g = new THREE.Group(), w = new THREE.Group();
  w.add(mesh(new THREE.TorusGeometry(3.6, 0.3, 10, 56), M.gold));
  w.add(mesh(new THREE.BoxGeometry(7.2, 0.45, 0.22), M.gold));
  w.add(mesh(new THREE.BoxGeometry(0.45, 7.2, 0.22), M.gold));
  w.add(cyl(0.3, 1.0, M.steelP, 0, 0, 0, 12));
  const pts = [];
  for (let i = 0; i <= 260; i++) {
    const a = (i / 260) * TAU * 6.5, r = 0.45 + (i / 260) * 2.3;
    pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, -0.3));
  }
  w.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.045, 4), M.blue));
  w.position.set(BAL.x, BAL.y, -1.5);
  g.add(w); anim.balance = w;
  return g;
}

function buildPlate() {
  const g = new THREE.Group();
  g.add(mesh(planarUV(lathe([[0, -1], [15.2, -1], [15.2, 1], [0, 1]]), 15.2), M.plate));
  g.add(cyl(0.45, 2.4, M.steelP, 0, 0, 2.1, 16)); // perno lancette
  for (const [x, y, r] of [[-9, -6, 2.2], [9, 6, 2.6], [-2, 10, 1.8], [10, -4, 1.4]])
    g.add(cyl(r, 0.1, M.steelC, x, y, 1.02, 32));
  g.add(jewel(BAL.x, BAL.y, -1.02, 0.5));
  for (const d of GEARS) g.add(jewel(d.x, d.y, -1.02, 0.42));
  return g;
}

function buildDate() {
  const g = new THREE.Group(), d = new THREE.Group();
  const s = new THREE.Shape(); s.absarc(0, 0, DATE_R, 0, TAU, false); hole(s, 0, 0, 8.4);
  d.add(mesh(planarUV(ext(s, 0.2, 0, 64), DATE_R), M.date, 0, 0, 1.05));
  g.add(d); anim.date = d;
  return g;
}

function buildDial() {
  const g = new THREE.Group();
  const s = new THREE.Shape(); s.absarc(0, 0, DIAL_R, 0, TAU, false);
  const w = new THREE.Path();
  w.moveTo(9.1, -1.2); w.lineTo(9.1, 1.2); w.lineTo(12.4, 1.2); w.lineTo(12.4, -1.2); w.closePath();
  s.holes.push(w); hole(s, 0, 0, 0.6);
  g.add(mesh(ext(s, 0.35, 0, 96), M.dial, 0, 0, 1.45));
  const z = 1.8;
  for (let h = 1; h <= 12; h++) {
    if (h === 3) continue;
    const a = (h / 12) * TAU, x = Math.sin(a) * 11.5, y = Math.cos(a) * 11.5;
    if (h === 12) {
      g.add(mesh(ext(poly([[-1.75, 13.2], [1.75, 13.2], [0, 9.7]]), 0.3), M.whiteGold, 0, 0, z));
      g.add(mesh(ext(poly([[-1.25, 12.9], [1.25, 12.9], [0, 10.4]]), 0.36), M.lume, 0, 0, z));
    } else if (h === 6 || h === 9) {
      const wd = h === 6 ? 1.5 : 3.8, ht = h === 6 ? 3.8 : 1.5;
      g.add(mesh(new THREE.BoxGeometry(wd, ht, 0.3), M.whiteGold, x, y, z + 0.15));
      g.add(mesh(new THREE.BoxGeometry(wd - 0.45, ht - 0.45, 0.36), M.lume, x, y, z + 0.18));
    } else {
      g.add(mesh(lathe([[0.86, 0], [1.2, 0], [1.2, 0.2], [1.04, 0.36], [0.86, 0.36]], 40), M.whiteGold, x, y, z));
      g.add(cyl(0.88, 0.3, M.lume, x, y, z + 0.15));
    }
  }
  return g;
}

function handBase(z, hubR) {
  const g = new THREE.Group(), r = new THREE.Group();
  r.position.z = z;
  r.add(cyl(hubR, 0.3, M.whiteGold, 0, 0, 0.05, 24));
  g.add(r);
  return [g, r];
}
function buildHourHand() {
  const [g, r] = handBase(2.35, 1.15);
  r.add(mesh(new THREE.BoxGeometry(0.95, 4.6, 0.14), M.whiteGold, 0, 2.3, 0));
  const ring = new THREE.Shape(); ring.absarc(0, 0, 1.6, 0, TAU, false); hole(ring, 0, 0, 1.25);
  r.add(mesh(ext(ring, 0.14, 0, 32), M.whiteGold, 0, 6.0, -0.07));
  r.add(cyl(1.25, 0.1, M.lume, 0, 6.0, 0, 28));
  for (let i = 0; i < 3; i++) {
    const sp = mesh(new THREE.BoxGeometry(0.16, 1.3, 0.14), M.whiteGold);
    const a = (i / 3) * TAU + Math.PI;
    sp.position.set(-Math.sin(a) * 0.65, 6.0 + Math.cos(a) * 0.65, 0.01); sp.rotation.z = a;
    r.add(sp);
  }
  r.add(mesh(ext(poly([[-0.6, 7.5], [0.6, 7.5], [0, 8.9]]), 0.14), M.whiteGold, 0, 0, -0.07));
  anim.hour = r;
  return g;
}
function buildMinHand() {
  const [g, r] = handBase(2.7, 0.9);
  r.add(mesh(ext(poly([[-0.5, 0], [-0.78, 9.6], [0, 12.9], [0.78, 9.6], [0.5, 0]]), 0.14), M.whiteGold, 0, 0, -0.07));
  r.add(mesh(ext(poly([[-0.33, 3.6], [-0.5, 9.5], [0, 11.8], [0.5, 9.5], [0.33, 3.6]]), 0.17), M.lume, 0, 0, -0.07));
  anim.min = r;
  return g;
}
function buildSecHand() {
  const [g, r] = handBase(3.02, 0.6);
  r.add(mesh(new THREE.BoxGeometry(0.2, 17.6, 0.1), M.whiteGold, 0, 4.7, 0));
  r.add(mesh(new THREE.BoxGeometry(0.55, 2.6, 0.1), M.whiteGold, 0, -3.2, 0));
  r.add(cyl(0.85, 0.1, M.whiteGold, 0, 8.7, 0, 24));
  r.add(cyl(0.62, 0.13, M.lume, 0, 8.7, 0, 24));
  anim.sec = r;
  return g;
}

function buildCrystal() {
  const g = new THREE.Group();
  g.add(mesh(lathe([[0, 3.5], [15.0, 3.5], [15.0, 6.0], [14.6, 6.4], [0, 6.4]], 96), M.glass));
  const cy = mesh(new THREE.SphereGeometry(1, 32, 16), M.glass, 10.75, 0, 6.35);
  cy.scale.set(2.3, 1.9, 0.75);
  g.add(cy);
  return g;
}

function buildBezel() {
  const g = new THREE.Group(), r = new THREE.Group();
  const s = toothShape(20.45, 0.33, 40); hole(s, 0, 0, 15.15);
  r.add(mesh(ext(s, 1.9, 0.22, 8), M.steelP, 0, 0, 3.5));
  g.add(r); anim.bezelRing = r;
  return g;
}
function buildInsert() {
  const g = new THREE.Group(), r = new THREE.Group();
  r.add(mesh(planarUV(lathe([[15.3, 5.4], [19.75, 5.4], [19.75, 5.6], [15.3, 6.25], [15.3, 5.4]]), BEZ_R), M.ceramic));
  r.add(cyl(0.95, 0.3, M.whiteGold, 0, 17.9, 5.85, 24));
  const pip = mesh(new THREE.SphereGeometry(0.72, 20, 12), M.lume, 0, 17.9, 5.95);
  pip.scale.z = 0.6; r.add(pip);
  g.add(r); anim.bezelInsert = r;
  return g;
}

function buildCrown() {
  const g = new THREE.Group(), c = new THREE.Group();
  const stem = cyl(0.45, 9, M.steelP, 0, 0, 0, 12); stem.rotation.y = Math.PI / 2; stem.position.x = 17;
  const tube = cyl(2.2, 1.2, M.steelP, 0, 0, 0, 32); tube.rotation.y = Math.PI / 2; tube.position.x = 21.1;
  const kn = mesh(ext(toothShape(3.35, 0.22, 26), 2.6, 0.25, 6), M.steelP);
  kn.rotation.y = Math.PI / 2; kn.position.x = 21.9;
  c.add(stem, tube, kn);
  g.add(c); anim.crown = c;
  return g;
}

function buildBar(sign) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 21.4, 16), M.steelP);
  b.rotation.z = Math.PI / 2; b.position.set(0, sign * 22, -2.9);
  g.add(b);
  for (const s of [1, -1]) {
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1.6, 12), M.steelP);
    tip.rotation.z = Math.PI / 2; tip.position.set(s * 11.2, sign * 22, -2.9); g.add(tip);
  }
  return g;
}

function buildBracelet(sign, clasp) {
  const g = new THREE.Group(), h = new THREE.Group();
  if (sign < 0) h.rotation.z = Math.PI;
  g.add(h);
  const P = 6.6, LM = [M.steelP, M.steelBH]; // fianchi lucidi, sopra satinato
  const outer = sideExt(rrect(6.35, 3.2, 1.45), 4.72, 0.22);
  const center = sideExt(rrect(6.35, 3.35, 1.45), 9.6, 0.22);
  const add = (geo, mat, x, y, z, a) => { const m = mesh(geo, mat, x, y, z); m.rotation.x = -a; h.add(m); };
  add(sideExt(rrect(7, 3.5, 1.4), 20.2, 0.25), LM, 0, 21.6, -2.6, 0.12);
  let y = 25.3, z = -3.1, a = 0.1;
  const n = clasp ? 6 : 9;
  for (let i = 0; i < n; i++) {
    add(center, LM, 0, y, z, a + 0.035);
    a += 0.07;
    const cy = y + (Math.cos(a) * P) / 2, cz = z - (Math.sin(a) * P) / 2;
    add(outer, LM, 7.47, cy, cz, a); add(outer, LM, -7.47, cy, cz, a);
    y += Math.cos(a) * P; z -= Math.sin(a) * P;
  }
  if (clasp) {
    const L = 21, cy = y + (Math.cos(a) * (L - 5)) / 2, cz = z - (Math.sin(a) * (L - 5)) / 2;
    add(sideExt(rrect(L, 3.9, 1.5), 19.9, 0.3), LM, 0, cy, cz, a);
    const fy = cy + Math.cos(a) * 6, fz = cz - Math.sin(a) * 6 + 1.95;
    add(sideExt(rrect(7, 1.2, 0.5), 8, 0.15), M.steelP, 0, fy, fz, a);
  } else {
    add(center, LM, 0, y, z, a + 0.035);
  }
  return g;
}

/* ───────────── Registro pezzi ───────────── */
const parts = {}, order = [];
function part(id, name, tool, deps, ex, build, desc, extra = {}) {
  const group = build();
  const mats = new Map();
  group.traverse((o) => {
    if (!o.isMesh) return;
    const cl = (m) => { if (!mats.has(m)) mats.set(m, m.clone()); return mats.get(m); };
    const glass = o.material === M.glass;
    o.material = Array.isArray(o.material) ? o.material.map(cl) : cl(o.material);
    o.castShadow = !glass; o.receiveShadow = !glass;
    o.userData.part = id;
  });
  watch.add(group);
  parts[id] = {
    id, name, tool, deps, desc, group, mats: [...mats.values()],
    ex: new THREE.Vector3(...ex), t: 0, tt: 0, on: true, iso: false, shake: 0, flash: 0, flashCol: 0, ...extra,
  };
  order.push(id);
}

part('brac_top', 'Bracciale — lato ore 12', 'cacciavite', [], [0, 34, 0], () => buildBracelet(1, false),
  'Maglie a tre file in acciaio satinato. Si sgancia comprimendo le anse a molla tra le anse della cassa.');
part('brac_bot', 'Bracciale — lato ore 6 + chiusura', 'cacciavite', [], [0, -34, 0], () => buildBracelet(-1, true),
  'Metà inferiore con chiusura pieghevole di sicurezza. Stessa logica: prima comprimi l\'ansa.');
part('bar_top', 'Ansa a molla (ore 12)', 'pinzette', ['brac_top'], [0, 9, 17], () => buildBar(1),
  'Barretta telescopica con molla interna: tiene il bracciale agganciato ai fori delle anse.');
part('bar_bot', 'Ansa a molla (ore 6)', 'pinzette', ['brac_bot'], [0, -9, 17], () => buildBar(-1),
  'Gemella dell\'altra. Piccola, vola via facile: sul banco vero ne perdi una a settimana.');
part('insert', 'Inserto ghiera in ceramica', 'leva', [], [0, 0, 47], buildInsert,
  'Disco graduato 60 minuti in ceramica verde, praticamente inscalfibile. Punto luminoso a ore 12 per i tempi di immersione.');
part('bezel', 'Ghiera girevole', 'leva', ['insert'], [0, 0, 39], buildBezel,
  'Anello zigrinato unidirezionale a 120 scatti: gira solo in senso antiorario, così un urto può solo accorciare il tempo residuo.');
part('crystal', 'Vetro zaffiro + lente', 'leva', ['bezel'], [0, 0, 31], buildCrystal,
  'Zaffiro sintetico antigraffio con lente d\'ingrandimento sul datario. Montato a pressione su guarnizione.');
part('hand_s', 'Lancetta dei secondi', 'levalancette', ['crystal'], [0, 0, 25.5], buildSecHand,
  'Sottile, con pallino luminoso: sott\'acqua serve a vedere che l\'orologio sta girando.');
part('hand_m', 'Lancetta dei minuti', 'levalancette', ['hand_s'], [0, 0, 22.5], buildMinHand,
  'A spada, la più leggibile: è lei che si legge contro la ghiera in immersione.');
part('hand_h', 'Lancetta delle ore', 'levalancette', ['hand_m'], [0, 0, 19.5], buildHourHand,
  'Con il cerchio a tre razze: forma diversa dalla minuti per non confonderle al buio.');
part('dial', 'Quadrante', 'cacciavite', ['hand_h'], [0, 0, 14.5], buildDial,
  'Laccato nero lucido con indici applicati riempiti di materiale luminescente. Fissato da due piedini.');
part('date', 'Disco datario', 'pinzette', ['dial'], [0, 0, 9], buildDate,
  'Anello con i numeri da 1 a 31: scatta a mezzanotte e mostra la data nella finestrella a ore 3.');
part('caseback', 'Fondello a vite', 'apricassa', [], [0, 0, -50], buildCaseback,
  'Fondo avvitato con bordo scanalato: serve la chiave apposita. È lui a garantire i 300 metri.', { spin: ['z', 1.5] });
part('gasket', 'Guarnizione del fondello', 'pinzette', ['caseback'], [0, 0, -43.5], buildGasket,
  'O-ring che sigilla il fondello. Si cambia a ogni revisione.');
part('rotor', 'Massa oscillante (rotore)', 'cacciavite', ['gasket'], [0, 0, -37], buildRotor,
  'Mezzaluna che gira coi movimenti del polso e ricarica la molla. Niente batteria, mai.');
part('crown', 'Corona a vite + albero', 'mani', ['rotor'], [22, 0, 0], buildCrown,
  'Si svita, si estrae e regola ora e data. Per toglierla va premuto il pulsantino di sgancio sul movimento.', { spin: ['x', 2] });
part('train_bridge', 'Ponte del ruotismo', 'cacciavite', ['rotor'], [-4, 3, -30], buildTrainBridge,
  'Piastra decorata a righe che tiene in asse gli ingranaggi. I rubini riducono l\'attrito dei perni.');
part('bal_bridge', 'Ponte del bilanciere', 'cacciavite', ['rotor'], [8, -7, -30], buildBalBridge,
  'Ponte passante avvitato su due lati: più stabile agli urti di un ponte a sbalzo.');
part('balance', 'Bilanciere + spirale', 'pinzette', ['bal_bridge'], [8, -7, -23.5], buildBalance,
  'Il cuore: oscilla 8 volte al secondo. La spirale blu è amagnetica. Il pezzo più delicato di tutti.');
part('gears', 'Treno del tempo + scappamento', 'pinzette', ['train_bridge'], [0, 0, -23], buildGears,
  'Ruote che demoltiplicano la forza del bariletto fino alla ruota di scappamento.');
part('barrel', 'Bariletto', 'pinzette', ['train_bridge'], [-6, 4, -19], buildBarrel,
  'Contiene la molla di carica: circa 70 ore di autonomia a piena carica.');
part('plate', 'Platina principale', 'pinzette', ['date', 'gears', 'barrel', 'balance', 'crown'], [0, 0, -12], buildPlate,
  'La base del movimento: tutto è avvitato qui sopra. Esce dal retro della cassa.');
part('case', 'Carrure (cassa)', 'mani', [], [0, 0, 0], buildCase,
  'Monoblocco in acciaio con anse e spallette proteggi-corona. È il telaio: resta sul banco.', { fixed: true });

const playable = order.filter((id) => !parts[id].fixed);
const RUN_PARTS = ['plate', 'gears', 'barrel', 'balance', 'bal_bridge', 'train_bridge', 'crown'];

/* ───────────── Audio ───────────── */
let actx = null, soundOn = true;
function beep(freq, dur, type = 'sine', vol = 0.12, slide = 0, delay = 0) {
  if (!soundOn) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const t = actx.currentTime + delay, o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
  } catch (e) { /* audio non disponibile */ }
}
const sfx = {
  ok: () => { beep(520, 0.09, 'triangle', 0.14); beep(880, 0.12, 'triangle', 0.12, 0, 0.07); },
  bad: () => beep(160, 0.25, 'sawtooth', 0.12, 0.6),
  click: () => beep(1800, 0.03, 'square', 0.06),
  tick: () => beep(3400, 0.012, 'square', 0.012),
  win: () => [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.3, 'triangle', 0.14, 0, i * 0.13)),
  phase: () => { beep(392, 0.2, 'triangle', 0.13); beep(587, 0.3, 'triangle', 0.13, 0, 0.15); },
};

/* ───────────── Stato di gioco ───────────── */
const G = {
  mode: 'menu', // menu | explore | game
  hard: false, phase: 'smonta', tool: 'mani',
  t0: 0, time: 0, running: false, score: 0, combo: 0, errors: 0, hints: 0,
  selected: null, hover: null, hint: null, hintUntil: 0,
  explode: 0, lume: false, autoRotate: false, bezelSteps: 0, bezelAngle: 0,
};
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('diver3d_' + k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem('diver3d_' + k, JSON.stringify(v)); } catch (e) { /* no storage */ } },
};

const isOff = (id) => !parts[id].on;
const blockersOf = (id) => parts[id].deps.filter((d) => parts[d].on); // da togliere prima
const neededBy = (id) => playable.filter((q) => parts[q].deps.includes(id) && !parts[q].on); // da rimontare prima
function canAct(id) {
  const p = parts[id];
  if (p.fixed) return false;
  if (G.phase === 'smonta') return p.on && blockersOf(id).length === 0;
  return !p.on && neededBy(id).length === 0;
}
const doneCount = () => playable.filter((id) => (G.phase === 'smonta' ? isOff(id) : parts[id].on)).length;

function setOn(id, on) {
  const p = parts[id];
  p.on = on; p.tt = on ? 0 : 1;
}
function flash(id, col, dur = 0.5) { const p = parts[id]; p.flash = dur; p.flashCol = col; }

function toast(msg, kind = '') {
  const el = $('#toast');
  el.textContent = msg; el.className = 'show ' + kind;
  clearTimeout(toast.t); toast.t = setTimeout(() => (el.className = ''), 2200);
}

function startGame(hard) {
  G.mode = 'game'; G.hard = hard; G.phase = 'smonta'; G.tool = 'mani';
  G.score = 0; G.combo = 0; G.errors = 0; G.hints = 0; G.time = 0; G.running = false;
  G.selected = null; G.explode = 0;
  playable.forEach((id) => { parts[id].iso = false; setOn(id, true); });
  setLume(false);
  $('#menu').classList.add('hidden'); $('#end').classList.add('hidden');
  document.body.dataset.mode = hard ? 'hard' : 'easy';
  toast('Fase 1 — Smonta tutto. Tocca un pezzo per rimuoverlo.');
  refreshUI();
}
function startExplore() {
  G.mode = 'explore'; G.selected = null; G.running = false;
  playable.forEach((id) => { parts[id].iso = false; setOn(id, true); });
  $('#menu').classList.add('hidden'); $('#end').classList.add('hidden');
  document.body.dataset.mode = 'explore';
  $('#explode').value = 0; G.explode = 0;
  toast('Trascina per ruotare · tocca un pezzo per i dettagli');
  refreshUI();
}
function openMenu() {
  G.mode = 'menu'; G.running = false;
  document.body.dataset.mode = 'menu';
  const best = store.get('best');
  $('#best').textContent = best
    ? `Record: ${best.score} pt · ${fmt(best.time)} · ${best.hard ? 'Orologiaio' : 'Apprendista'}`
    : 'Nessun record: il banco è tuo.';
  $('#menu').classList.remove('hidden');
}

function attempt(id) {
  const p = parts[id];
  G.selected = id;
  if (p.fixed) { toast('La carrure è il telaio: resta sul banco.'); refreshUI(); return; }
  const already = G.phase === 'smonta' ? !p.on : p.on;
  if (already) { refreshUI(); return; }
  if (!G.running) { G.running = true; G.t0 = performance.now() - G.time * 1000; }
  let err = null;
  if (!canAct(id)) {
    const list = (G.phase === 'smonta' ? blockersOf(id) : neededBy(id)).map((d) => parts[d].name);
    err = (G.phase === 'smonta' ? 'Bloccato da: ' : 'Prima rimonta: ') + list.slice(0, 2).join(', ');
  } else if (G.hard && G.tool !== p.tool) {
    err = `Attrezzo sbagliato per: ${p.name}`;
  }
  if (err) {
    G.errors++; G.combo = 0; G.score = Math.max(0, G.score - 50);
    p.shake = 0.45; flash(id, 0xff2a2a, 0.5); sfx.bad(); toast(err + '  (−50)', 'bad');
    refreshUI(); return;
  }
  G.combo++;
  const gain = 100 + Math.min(G.combo - 1, 10) * 10 + (G.hard ? 50 : 0);
  G.score += gain;
  setOn(id, G.phase !== 'smonta');
  flash(id, 0x38e07b, 0.45); sfx.ok();
  toast(`${G.phase === 'smonta' ? 'Rimosso' : 'Montato'}: ${p.name}  +${gain}${G.combo > 2 ? ' · combo x' + G.combo : ''}`, 'ok');
  if (doneCount() === playable.length) {
    if (G.phase === 'smonta') {
      G.phase = 'rimonta'; G.combo = 0; sfx.phase();
      setTimeout(() => toast('Fase 2 — Ora rimontalo. Ordine inverso, niente pezzi avanzati.'), 900);
    } else finish();
  }
  refreshUI();
}

function finish() {
  G.running = false;
  const bonus = Math.max(0, 4000 - Math.round(G.time) * 8);
  const total = G.score + bonus;
  const rank = G.errors === 0 && G.hints === 0 ? 'Maestro Orologiaio' : G.errors <= 3 ? 'Tecnico di laboratorio' : G.errors <= 8 ? 'Apprendista' : 'Smontatore della domenica';
  const stars = G.errors === 0 && G.hints === 0 ? 3 : G.errors <= 4 ? 2 : 1;
  const best = store.get('best');
  const isBest = !best || total > best.score;
  if (isBest) store.set('best', { score: total, time: G.time, hard: G.hard });
  $('#end-stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
  $('#end-rank').textContent = rank;
  $('#end-stats').innerHTML =
    `<div><b>${fmt(G.time)}</b><span>tempo</span></div><div><b>${G.errors}</b><span>errori</span></div>` +
    `<div><b>${G.hints}</b><span>aiuti</span></div><div><b>${total}</b><span>punti (+${bonus} bonus)</span></div>`;
  $('#end-best').textContent = isBest ? 'Nuovo record.' : `Record da battere: ${best.score} pt`;
  setTimeout(() => { sfx.win(); $('#end').classList.remove('hidden'); }, 1100);
}

function hint() {
  if (G.mode !== 'game') return;
  const opts = playable.filter(canAct);
  if (!opts.length) return;
  const id = opts[0];
  G.hint = id; G.hintUntil = performance.now() + 2600;
  G.hints++; G.score = Math.max(0, G.score - 30); G.selected = id;
  if (G.hard) { G.tool = parts[id].tool; }
  toast(`Prossimo: ${parts[id].name}${G.hard ? ' · ' + TOOLS[parts[id].tool].name : ''}  (−30)`);
  sfx.click(); refreshUI();
}

function setLume(on) {
  G.lume = on;
  document.body.classList.toggle('night', on);
  renderer.toneMappingExposure = on ? 0.06 : 1;
  scene.backgroundIntensity = on ? 0.15 : 1;
  key.intensity = on ? 0.2 : 0.6;
  $('#btn-lume').classList.toggle('active', on);
}

/* ───────────── UI ───────────── */
const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function buildStaticUI() {
  $('#tools').innerHTML = Object.entries(TOOLS)
    .map(([k, t]) => `<button data-tool="${k}"><i>${t.ico}</i><span>${t.name}</span></button>`).join('');
  $('#tools').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    G.tool = b.dataset.tool; sfx.click(); refreshUI();
  });
  $('#list').addEventListener('click', (e) => {
    const b = e.target.closest('li'); if (!b) return;
    onPick(b.dataset.id);
  });
}

function refreshUI() {
  const game = G.mode === 'game';
  $('#stat-phase').textContent = game ? (G.phase === 'smonta' ? 'SMONTA' : 'RIMONTA') : 'ESPLORA';
  $('#stat-prog').textContent = game ? `${doneCount()}/${playable.length}` : `${order.length} pezzi`;
  $('#stat-score').textContent = game ? `${G.score} pt` : '';
  $('#stat-err').textContent = game ? `${G.errors} err` : '';
  $('#bar > i').style.width = game ? `${(doneCount() / playable.length) * 100}%` : '0%';
  document.querySelectorAll('#tools button').forEach((b) => b.classList.toggle('active', b.dataset.tool === G.tool));
  $('#list').innerHTML = order.map((id) => {
    const p = parts[id];
    const st = p.fixed ? 'base' : game ? ((G.phase === 'smonta' ? !p.on : p.on) ? 'done' : canAct(id) && !G.hard ? 'ready' : '') : p.iso ? 'done' : '';
    return `<li data-id="${id}" class="${st} ${G.selected === id ? 'sel' : ''}"><b></b>${p.name}</li>`;
  }).join('');
  const card = $('#card');
  if (!G.selected) { card.classList.add('empty'); card.innerHTML = '<p class="muted">Tocca un pezzo dell\'orologio.</p>'; return; }
  const p = parts[G.selected];
  card.classList.remove('empty');
  const showTool = !(game && G.hard);
  let extra = '';
  if (!p.fixed) {
    if (showTool) extra += `<span class="tag">${TOOLS[p.tool].ico} ${TOOLS[p.tool].name}</span>`;
    if (!game && p.deps.length) extra += `<span class="tag dim">dopo: ${p.deps.map((d) => parts[d].name).join(', ')}</span>`;
  }
  const btn = G.mode === 'explore' && !p.fixed
    ? `<button id="iso" class="pill">${p.iso ? 'Rimetti a posto' : 'Estrai pezzo'}</button>` : '';
  card.innerHTML = `<h3>${p.name}</h3><p>${p.desc}</p><div class="tags">${extra}</div>${btn}`;
  const iso = $('#iso');
  if (iso) iso.onclick = () => { p.iso = !p.iso; sfx.click(); refreshUI(); };
}

function onPick(id) {
  if (G.mode === 'game') attempt(id);
  else if (G.mode === 'explore') { G.selected = id; sfx.click(); refreshUI(); }
}

/* ───────────── Input ───────────── */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
function pick(ev) {
  const r = canvas.getBoundingClientRect();
  ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hit = ray.intersectObjects(watch.children, true)[0];
  return hit ? hit.object.userData.part : null;
}
let down = null;
canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
canvas.addEventListener('pointerup', (e) => {
  if (!down) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t;
  down = null;
  if (moved > 7 || dt > 500) return;
  const id = pick(e);
  if (id) onPick(id);
  else if (G.mode !== 'menu') { G.selected = null; refreshUI(); }
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || e.buttons) return;
  G.hover = G.mode === 'menu' ? null : pick(e);
  canvas.style.cursor = G.hover ? 'pointer' : 'grab';
});

$('#btn-explore').onclick = () => { sfx.click(); startExplore(); };
$('#btn-easy').onclick = () => { sfx.click(); startGame(false); };
$('#btn-hard').onclick = () => { sfx.click(); startGame(true); };
$('#btn-menu').onclick = () => { sfx.click(); openMenu(); };
$('#btn-again').onclick = () => startGame(G.hard);
$('#btn-end-menu').onclick = () => { $('#end').classList.add('hidden'); openMenu(); };
$('#btn-hint').onclick = hint;
$('#btn-list').onclick = () => document.body.classList.toggle('drawer');
$('#btn-sound').onclick = (e) => { soundOn = !soundOn; e.currentTarget.textContent = soundOn ? '🔊' : '🔇'; };
$('#btn-lume').onclick = () => { setLume(!G.lume); sfx.click(); };
$('#btn-rot').onclick = (e) => { G.autoRotate = !G.autoRotate; e.currentTarget.classList.toggle('active', G.autoRotate); };
$('#btn-bezel').onclick = () => { G.bezelSteps++; beep(2400, 0.02, 'square', 0.08); };
$('#btn-view').onclick = () => {
  viewBack = !viewBack; camGoal = CAM_DIR.clone().multiplyScalar(camDist()); if (viewBack) { camGoal.x *= -1; camGoal.z *= -1; }
};
$('#explode').oninput = (e) => { G.explode = +e.target.value / 100; };
let viewBack = false, camGoal = null;
controls.addEventListener('start', () => { camGoal = null; });

let pr = Math.min(window.devicePixelRatio || 1, 2);
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
  composer.setPixelRatio(pr); composer.setSize(w, h);
  camera.aspect = w / h;
  camera.fov = w < h ? 38 : 28;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

/* ───────────── Loop ───────────── */
const smooth = (x) => x * x * (3 - 2 * x);
let last = performance.now(), watchTime = Date.now(), tickAcc = 0, slow = 0, frames = 0;
const tmpCol = new THREE.Color();

function frame(now) {
  const raw = now - last;
  const dt = Math.min(0.05, raw / 1000);
  last = now;
  // qualità adattiva: se il telefono arranca, abbasso la risoluzione
  if (++frames > 40) { slow = raw > 42 ? slow + 1 : Math.max(0, slow - 1); if (slow > 45 && pr > 1) { pr = Math.max(1, pr - 0.5); slow = 0; resize(); } }

  if (G.mode === 'game' && G.running) G.time = (now - G.t0) / 1000;
  $('#stat-time').textContent = G.mode === 'game' ? fmt(G.time) : '';

  // posizioni pezzi
  const k = 1 - Math.exp(-dt * 6.5);
  for (const id of order) {
    const p = parts[id];
    if (G.mode === 'explore' || G.mode === 'menu') p.tt = p.fixed ? 0 : p.iso ? 1 : G.mode === 'menu' ? 0 : G.explode;
    p.t += (p.tt - p.t) * k;
    const e = smooth(Math.min(1, Math.max(0, p.t)));
    p.group.position.copy(p.ex).multiplyScalar(e);
    if (p.shake > 0) { p.shake -= dt; p.group.position.x += Math.sin(now * 0.07) * 0.7 * (p.shake / 0.45); }
    if (p.spin) p.group.rotation[p.spin[0]] = e * p.spin[1] * TAU;
    // evidenziazione
    let col = 0, inten = 0;
    if (G.hover === id) { col = 0x4bd68a; inten = 0.22; }
    if (G.selected === id) { col = 0x38e07b; inten = 0.3; }
    if (G.hint === id && now < G.hintUntil) { col = 0xffc533; inten = 0.45 + 0.4 * Math.sin(now * 0.012); }
    if (p.flash > 0) { p.flash -= dt; col = p.flashCol; inten = 0.9 * Math.min(1, p.flash / 0.25); }
    const boost = G.lume ? 10 : 1;
    for (const m of p.mats) {
      if (inten > 0) { m.emissive.setHex(col); m.emissiveIntensity = inten * boost * (m.transmission ? 0.06 : 1); }
      else if (m.userData.lume) { m.emissive.setHex(0x59ffa6); m.emissiveIntensity = G.lume ? 22 : 0; }
      else { m.emissive.setHex(0); m.emissiveIntensity = 1; }
    }
  }

  // il movimento gira solo se è tutto montato
  const alive = RUN_PARTS.every((id) => parts[id].t < 0.03);
  if (alive) {
    watchTime += dt * 1000;
    tickAcc += dt;
    if (tickAcc > 0.25) { tickAcc = 0; if (G.mode !== 'menu' && parts.caseback.t > 0.5) sfx.tick(); }
  }
  const d = new Date(watchTime);
  const secs = d.getSeconds() + Math.floor(d.getMilliseconds() / 125) / 8;
  const mins = d.getMinutes() + secs / 60, hrs = (d.getHours() % 12) + mins / 60;
  anim.sec.rotation.z = -(secs / 60) * TAU;
  anim.min.rotation.z = -(mins / 60) * TAU;
  anim.hour.rotation.z = -(hrs / 12) * TAU;
  anim.date.rotation.z = ((d.getDate() - 1) / 31) * TAU;
  if (alive) {
    const ph = (watchTime / 1000) * TAU;
    anim.balance.rotation.z = Math.sin(ph * 4) * 2.2;
    for (const w of anim.gears) w.rotation.z = ph * 0.05 * w.userData.sp;
    anim.barrel.rotation.z = -ph * 0.004;
  }
  anim.rotor.rotation.z = Math.sin(now * 0.0011) * 1.1 + Math.sin(now * 0.00047) * 0.8;

  // ghiera: scatti antiorari
  const target = G.bezelSteps * (TAU / 120);
  G.bezelAngle += (target - G.bezelAngle) * Math.min(1, dt * 18);
  anim.bezelRing.rotation.z = anim.bezelInsert.rotation.z = G.bezelAngle;

  if (camGoal) {
    camera.position.lerp(camGoal, 1 - Math.exp(-dt * 4));
    if (camera.position.distanceTo(camGoal) < 1) camGoal = null;
  }
  controls.autoRotate = G.autoRotate || G.mode === 'menu';
  controls.autoRotateSpeed = G.mode === 'menu' ? 1.2 : 2;
  controls.update();
  composer.render();
  requestAnimationFrame(frame);
}

buildStaticUI();
openMenu();
refreshUI();
requestAnimationFrame(frame);

// hook per test automatici
window.__diver = { G, parts, playable, attempt, canAct, startGame, startExplore, setLume };
