#!/bin/bash
# reel scrigno delle sorprese Farmacia Plebiscito: taglio (ultima presa del modulo finale) → base + voce → viso → scrigno dal volantino → voce + sfx (+ sottotitoli / musica)
set -e
B=${CHROME:-$(ls -d /opt/pw-browsers/chromium_headless_shell-*/*/ | head -1)chrome-headless-shell}
mkdir -p out
python3 scrigno/cut.py
python3 scrigno/prep.py
python3 scrigno/facetrack.py
python3 scrigno/shots.py
npx remotion render scrigno/index.ts Scrigno out/scrigno_raw.mp4 --public-dir=scrigno/public --gl=swangle --browser-executable=$B --concurrency=4 --crf=14 --muted --log=error
python3 scrigno/sfx.py out/scrigno_sfx.wav
python3 scrigno/subs.py out/scrigno_subs.ass
AUD="[2:a]volume=0.4[fx];[1:a][fx]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1:LRA=9[a]"
ffmpeg -loglevel error -y -i out/scrigno_raw.mp4 -i out/scrigno_voice.wav -i out/scrigno_sfx.wav -filter_complex "$AUD" \
  -map 0:v -map "[a]" -c:v libx264 -crf 17 -preset slow -pix_fmt yuv420p -c:a aac -b:a 256k -ar 48000 -movflags +faststart -shortest out/plebiscito_scrigno_reel.mp4
ffmpeg -loglevel error -y -i out/scrigno_raw.mp4 -i out/scrigno_voice.wav -i out/scrigno_sfx.wav -filter_complex "[0:v]ass=out/scrigno_subs.ass:fontsdir=scrigno/fonts[v];$AUD" \
  -map "[v]" -map "[a]" -c:v libx264 -crf 17 -preset slow -pix_fmt yuv420p -c:a aac -b:a 256k -ar 48000 -movflags +faststart -shortest out/plebiscito_scrigno_reel_sottotitoli.mp4
# con musica natalizia di sottofondo (se presente scrigno/public/music/natale.mp3), si abbassa sotto la voce
if [ -f scrigno/public/music/natale.mp3 ]; then
  D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 out/scrigno_raw.mp4)
  MIX="[1:a]asplit=2[v1][vkey];[3:a]aresample=48000,volume=0.18,afade=t=in:d=1,afade=t=out:st=$(echo "$D-3"|bc):d=3[m];[m][vkey]sidechaincompress=threshold=0.03:ratio=4:attack=30:release=400[md];[2:a]volume=0.4[fx];[v1][fx][md]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-1:LRA=9[a]"
  for v in reel reel_sottotitoli; do
    ffmpeg -loglevel error -y -i out/plebiscito_scrigno_$v.mp4 -i out/scrigno_voice.wav -i out/scrigno_sfx.wav -i scrigno/public/music/natale.mp3 -filter_complex "$MIX" \
      -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 256k -ar 48000 -movflags +faststart -shortest out/plebiscito_scrigno_${v}_musica.mp4
  done
fi
