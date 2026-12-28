#!/bin/bash
# Rigenera il telegiornale da zero. Uso: bash dopodomani/render.sh <cartella_voci_pulite>
# Le voci si generano con build/voci.py + build/post_voci.py (vedi README).
set -e
V=$1
B=${CHROME:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
mkdir -p out
python3 dopodomani/build/tempi.py "$V"
python3 dopodomani/build/musica.py "$V" out/dopodomani_mix.wav
npx remotion render dopodomani/index.ts Dopodomani out/dopodomani_muto.mp4 --public-dir=dopodomani/public --muted --crf=17 --browser-executable=$B --log=error --concurrency=4
# livello da YouTube: -15 LUFS, picco reale sotto -1,5 dB
ffmpeg -loglevel error -y -i out/dopodomani_muto.mp4 -i out/dopodomani_mix.wav -map 0:v -map 1:a -c:v copy -af "$(python3 dopodomani/build/livello.py out/dopodomani_mix.wav)" -ar 48000 -c:a aac -b:a 224k -movflags +faststart -shortest out/dopodomani_tg2027.mp4
ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,r_frame_rate -of compact out/dopodomani_tg2027.mp4
