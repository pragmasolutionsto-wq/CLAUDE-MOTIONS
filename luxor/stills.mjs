// uso: node luxor/stills.mjs 3,10,20.5  (secondi) -> out/luxor_still_<t>.jpg
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';

const list = (process.argv[2] || '0').split(',').map(Number);
const B = process.env.CHROME || '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const serveUrl = await bundle({entryPoint: path.resolve('luxor/index.ts'), publicDir: path.resolve('luxor/public')});
const opts = {browserExecutable: B, chromeMode: 'headless-shell', logLevel: 'error'};
const composition = await selectComposition({serveUrl, id: 'Luxor', ...opts});
for (const t of list) {
  await renderStill({composition, serveUrl, frame: Math.round(t * composition.fps), output: `out/luxor_still_${t}.jpg`, imageFormat: 'jpeg', jpegQuality: 85, scale: Number(process.env.SCALE || 0.5), ...opts});
  console.log('ok', t);
}
