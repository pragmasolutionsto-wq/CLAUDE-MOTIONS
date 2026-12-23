// Render a blocchi con ripresa: video muto per blocchi + audio unico, poi concat e mux.
// uso: node fuerte/scripts/render.mjs [out/fuerteventura_giorni_1-2.mp4]
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import {execSync} from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';

const OUT = process.argv[2] || 'out/fuerteventura_giorni_1-2.mp4';
const COMP = process.env.COMP || 'Fuerte';
const CD = COMP === 'Fuerte' ? 'out/chunks' : `out/chunks_${COMP}`;
const CH = 400;
const B = process.env.CHROME || '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
fs.mkdirSync(CD, {recursive: true});
const serveUrl = await bundle({entryPoint: path.resolve('fuerte/index.ts'), publicDir: path.resolve('fuerte/public')});
const opts = {browserExecutable: B, chromeMode: 'headless-shell', logLevel: 'error', chromiumOptions: {gl: 'swangle'}};
const composition = await selectComposition({serveUrl, id: COMP, ...opts});
const N = composition.durationInFrames;
const parts = [];
for (let a = 0; a < N; a += CH) {
  const b = Math.min(N, a + CH) - 1;
  const file = `${CD}/v_${String(a).padStart(5, '0')}.mp4`;
  parts.push(file);
  if (fs.existsSync(file)) continue;
  for (let tryN = 1; ; tryN++) {
    try {
      const t0 = Date.now();
      await renderMedia({composition, serveUrl, codec: 'h264', crf: 17, muted: true, frameRange: [a, b], outputLocation: file + '.tmp.mp4', concurrency: 4, imageFormat: 'jpeg', jpegQuality: 92, x264Preset: 'medium', ...opts});
      fs.renameSync(file + '.tmp.mp4', file);
      console.log('blocco', a, b, ((Date.now() - t0) / 1000).toFixed(0) + 's');
      break;
    } catch (e) {
      console.log('ERRORE blocco', a, 'tentativo', tryN, String(e.message).slice(0, 200));
      if (tryN >= 4) throw e;
    }
  }
}
if (!fs.existsSync(`${CD}/audio.wav`)) {
  await renderMedia({composition, serveUrl, codec: 'wav', outputLocation: `${CD}/audio.wav`, concurrency: 4, ...opts});
  console.log('audio ok');
}
fs.writeFileSync(`${CD}/list.txt`, parts.map((p) => `file '${path.resolve(p)}'`).join('\n'));
execSync(`ffmpeg -v error -y -f concat -safe 0 -i ${CD}/list.txt -i ${CD}/audio.wav -map 0:v -map 1:a -c:v copy -af "loudnorm=I=-15:TP=-1.2:LRA=11" -c:a aac -b:a 256k -ar 48000 -movflags +faststart -shortest "${OUT}"`, {stdio: 'inherit'});
console.log(execSync(`ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,r_frame_rate -of compact "${OUT}"`).toString());
process.exit(0);
