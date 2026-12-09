#!/bin/bash
# Render del film Luxor (1920x1080, 30 fps) + colonna sonora. Da lanciare dalla radice del repo: bash luxor/render.sh
set -e
B=${CHROME:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
mkdir -p out
python3 luxor/score.py out/luxor_score.wav
npx remotion render luxor/index.ts Luxor out/luxor_raw.mp4 --public-dir=luxor/public --crf=14 --browser-executable=$B --chrome-mode=headless-shell --log=error --concurrency=${CONC:-4}
ffmpeg -loglevel error -y -i out/luxor_raw.mp4 -i out/luxor_score.wav -map 0:v -map 1:a -c:v libx264 -crf 19 -preset slow -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart out/hotel_luxor_sprinkler.mp4
ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,r_frame_rate -of compact out/hotel_luxor_sprinkler.mp4
