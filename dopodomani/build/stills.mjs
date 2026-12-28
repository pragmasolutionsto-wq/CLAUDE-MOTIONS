// fotogrammi di controllo: node dopodomani/build/stills.mjs <cartella> <scena:sec|sec> ...
import {bundle} from '@remotion/bundler'; import {selectComposition, renderStill, openBrowser} from '@remotion/renderer'; import path from 'path'; import fs from 'fs';
const [dir, ...xs] = process.argv.slice(2); const B = process.env.CHROME || '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const tl = JSON.parse(fs.readFileSync('dopodomani/timeline.json')); fs.mkdirSync(dir, {recursive: true});
const serveUrl = await bundle({entryPoint: path.resolve('dopodomani/index.ts'), publicDir: path.resolve('dopodomani/public')});
const br = await openBrowser('chrome', {browserExecutable: B}); const composition = await selectComposition({serveUrl, id: 'Dopodomani', puppeteerInstance: br, browserExecutable: B});
for (const x of xs) { let t, n = x.replace(':', '_'); if (x.includes(':')) { const [s, d] = x.split(':'); const sc = tl.scenes.find((q) => q.id === s); const L = sc.lines[d.split('+')[0]]; t = sc.start + (L ? L.s + Number(d.split('+')[1] || 0) : Number(d)); } else t = Number(x);
  try { await renderStill({composition, serveUrl, frame: Math.min(composition.durationInFrames - 1, Math.round(t * 30)), output: `${dir}/${n}.jpeg`, imageFormat: 'jpeg', jpegQuality: 80, scale: 0.5, puppeteerInstance: br, browserExecutable: B, onBrowserLog: (l) => l.type === 'error' && console.log(n, l.text.slice(0, 200))}); } catch (e) { console.log('ERR', x, String(e.message).slice(0, 300)); } }
await br.close({silent: true}); process.exit(0);
