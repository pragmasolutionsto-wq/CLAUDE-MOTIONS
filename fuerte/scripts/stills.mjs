// uso: node fuerte/scripts/stills.mjs "cold:10,cold:100,globe:200"  -> out/f_<scena>_<frame>.jpg (frame locali alla scena)
//      node fuerte/scripts/stills.mjs starts                        -> tabella inizi scena
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import {execSync} from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';

fs.mkdirSync('out', {recursive: true});
execSync('npx esbuild fuerte/Movie.tsx --bundle --platform=node --format=esm --outfile=out/_movie.mjs --log-level=error --loader:.json=json --external:react --external:react-dom --external:remotion --external:three --external:@remotion/three --external:@react-three/fiber');
const COMP = process.env.COMP || 'Fuerte';
let {STARTS, TOTAL} = await import(path.resolve('out/_movie.mjs'));
let {SHOTS} = await (async () => { execSync('npx esbuild fuerte/shots.tsx --bundle --platform=node --format=esm --outfile=out/_shots.mjs --log-level=error --loader:.json=json --external:react --external:react-dom --external:remotion --external:three --external:@remotion/three --external:@react-three/fiber'); return import(path.resolve('out/_shots.mjs')); })();
if (COMP === 'Santa') {
  execSync('npx esbuild fuerte/Santa.tsx --bundle --platform=node --format=esm --outfile=out/_santa.mjs --log-level=error --loader:.json=json --external:react --external:react-dom --external:remotion --external:three --external:@remotion/three --external:@react-three/fiber');
  const m = await import(path.resolve('out/_santa.mjs'));
  SHOTS = m.SANTA_SHOTS; STARTS = m.Santa.STARTS; TOTAL = m.Santa.TOTAL;
}
if (COMP === 'Lanza') {
  execSync('npx esbuild fuerte/Lanza.tsx --bundle --platform=node --format=esm --outfile=out/_lanza.mjs --log-level=error --loader:.json=json --external:react --external:react-dom --external:remotion --external:three --external:@remotion/three --external:@react-three/fiber');
  const m = await import(path.resolve('out/_lanza.mjs'));
  SHOTS = m.LANZA_SHOTS; STARTS = m.Lanza.STARTS; TOTAL = m.Lanza.TOTAL;
}
if (COMP === 'Spiega') {
  execSync('npx esbuild fuerte/Spiega.tsx --bundle --platform=node --format=esm --outfile=out/_spiega.mjs --log-level=error --loader:.json=json --external:react --external:react-dom --external:remotion --external:three --external:@remotion/three --external:@react-three/fiber');
  const m = await import(path.resolve('out/_spiega.mjs'));
  SHOTS = m.SPIEGA_SHOTS; STARTS = m.Spiega.STARTS; TOTAL = m.Spiega.TOTAL;
}
if (COMP === 'Natale') {
  execSync('npx esbuild fuerte/Natale.tsx --bundle --platform=node --format=esm --outfile=out/_natale.mjs --log-level=error --loader:.json=json --external:react --external:react-dom --external:remotion --external:three --external:@remotion/three --external:@react-three/fiber');
  const m = await import(path.resolve('out/_natale.mjs'));
  SHOTS = m.NATALE_SHOTS; STARTS = m.Natale.STARTS; TOTAL = m.Natale.TOTAL;
}
if (COMP === 'Morro') {
  execSync('npx esbuild fuerte/Morro.tsx --bundle --platform=node --format=esm --outfile=out/_morro.mjs --log-level=error --loader:.json=json --external:react --external:react-dom --external:remotion --external:three --external:@remotion/three --external:@react-three/fiber');
  const m = await import(path.resolve('out/_morro.mjs'));
  SHOTS = m.MORRO_SHOTS; STARTS = m.Morro.STARTS; TOTAL = m.Morro.TOTAL;
}
if (COMP === 'Capp') {
  execSync('npx esbuild fuerte/Capp.tsx --bundle --platform=node --format=esm --outfile=out/_capp.mjs --log-level=error --loader:.json=json --external:react --external:react-dom --external:remotion --external:three --external:@remotion/three --external:@react-three/fiber');
  const m = await import(path.resolve('out/_capp.mjs'));
  SHOTS = m.CAPP_SHOTS; STARTS = m.Capp.STARTS; TOTAL = m.Capp.TOTAL;
}
if (COMP === 'Corr') {
  execSync('npx esbuild fuerte/Corr.tsx --bundle --platform=node --format=esm --outfile=out/_corr.mjs --log-level=error --loader:.json=json --external:react --external:react-dom --external:remotion --external:three --external:@remotion/three --external:@react-three/fiber');
  const m = await import(path.resolve('out/_corr.mjs'));
  SHOTS = m.CORR_SHOTS; STARTS = m.Corr.STARTS; TOTAL = m.Corr.TOTAL;
}
const arg = process.argv[2] || 'starts';
if (arg === 'starts') {
  SHOTS.forEach((s, i) => console.log(String(STARTS[i]).padStart(5), (STARTS[i] / 30).toFixed(1).padStart(6) + 's', s.id, s.dur));
  console.log('TOTAL', TOTAL, (TOTAL / 30).toFixed(1) + 's');
  process.exit(0);
}
const B = process.env.CHROME || '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const serveUrl = await bundle({entryPoint: path.resolve('fuerte/index.ts'), publicDir: path.resolve('fuerte/public')});
const opts = {browserExecutable: B, chromeMode: 'headless-shell', logLevel: 'error', chromiumOptions: {gl: 'swangle'}};
const composition = await selectComposition({serveUrl, id: COMP, ...opts});
for (const spec of arg.split(',')) {
  const [id, off] = spec.split(':');
  const i = SHOTS.findIndex((s) => s.id === id);
  const frame = STARTS[i] + Number(off || 0);
  const t0 = Date.now();
  await renderStill({composition, serveUrl, frame, output: `out/${COMP === 'Fuerte' ? 'f' : COMP === 'Lanza' ? 'z' : COMP === 'Spiega' ? 'z' : COMP === 'Natale' ? 'n' : COMP === 'Morro' ? 'm' : COMP === 'Capp' ? 'k' : COMP === 'Corr' ? 'c' : 's'}_${id}_${off || 0}.jpg`, imageFormat: 'jpeg', jpegQuality: 80, scale: 0.4, ...opts});
  console.log('ok', spec, frame, Date.now() - t0, 'ms');
}
process.exit(0);
