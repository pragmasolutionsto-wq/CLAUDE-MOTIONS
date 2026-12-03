// anteprima: bundle una volta, renderizza i fotogrammi richiesti. uso: node longevitas360/stills.mjs L360V 100,200 outdir
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'path';
const [, , id, frames, out] = process.argv;
const B = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const serveUrl = await bundle({entryPoint: path.resolve('longevitas360/index.ts'), publicDir: path.resolve('longevitas360/public')});
const composition = await selectComposition({serveUrl, id, browserExecutable: B, chromeMode: 'headless-shell'});
for (const f of frames.split(',').map(Number)) {
  await renderStill({serveUrl, composition, frame: f, output: `${out}/${id}_${f}.jpg`, scale: 0.5, browserExecutable: B, chromeMode: 'headless-shell', imageFormat: 'jpeg'});
}
console.log('done');
