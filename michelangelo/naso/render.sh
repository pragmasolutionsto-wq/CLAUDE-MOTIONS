#!/bin/bash
# reel Michelangelo — Naso chiuso: base girata (frasi chiave) -> clip Runway -> grafiche Remotion (pannello alto farmacista, basso 3D) -> voce + sfx + musica
set -e
B=${CHROME:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
mkdir -p out
[ -f michelangelo/naso/public/base.mp4 ] || RAW=${RAW:-michelangelo/naso/public/raw} python3 michelangelo/naso/prep.py
npx remotion render michelangelo/naso/index.ts Naso out/naso_raw.mp4 --public-dir=michelangelo/naso/public --gl=swangle --browser-executable=$B --concurrency=3 --crf=14 --muted --log=error
${PY:-python3} michelangelo/naso/sfx.py out/naso_sfx.wav
bash michelangelo/naso/mix.sh
