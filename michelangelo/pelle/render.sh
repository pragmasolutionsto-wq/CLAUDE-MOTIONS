#!/bin/bash
# reel Michelangelo — Pelle inverno: base girata (frasi chiave) -> clip Runway -> grafiche Remotion (pannello alto farmacista, basso 3D) -> voce + sfx + musica
set -e
B=${CHROME:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
mkdir -p out
[ -f michelangelo/pelle/public/base.mp4 ] || RAW=${RAW:-michelangelo/pelle/public/raw} python3 michelangelo/pelle/prep.py
npx remotion render michelangelo/pelle/index.ts Pelle out/pelle_raw.mp4 --public-dir=michelangelo/pelle/public --gl=swangle --browser-executable=$B --concurrency=3 --crf=14 --muted --log=error
${PY:-python3} michelangelo/pelle/sfx.py out/pelle_sfx.wav
bash michelangelo/pelle/mix.sh
