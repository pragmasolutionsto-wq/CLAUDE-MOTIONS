#!/bin/bash
# fotogrammi di controllo -> provino unico. Uso: stills.sh t1 t2 ... (secondi)
set -e
cd "$(dirname "$0")/.."
B=${CHROME:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
O=out/stills_ev; mkdir -p $O; rm -f $O/*.png
npx remotion bundle pquattro_evento/index.ts --public-dir=pquattro_evento/public --out-dir=out/bundle_ev --log=error >/dev/null
for s in "$@"; do
  f=$(python3 -c "print(round($s*60))")
  timeout 180 npx remotion still out/bundle_ev Evento $O/s_$(printf %07.2f $s).png --frame=$f --browser-executable=$B --log=error >/dev/null &
  while [ $(jobs -r | wc -l) -ge 3 ]; do sleep 0.3; done
done
wait
ffmpeg -v error -y -pattern_type glob -i "$O/s_*.png" -vf "scale=270:480,tile=6x${ROWS:-3}:padding=6:color=black" -frames:v 1 $O/sheet.jpg
