#!/bin/bash
# 60fps -> motion blur (tmix) -> 30fps, grana leggera, mux sound design. Esce 16:9 e 9:16.
set -e
B=${CHROME:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
mkdir -p out
python3 longevitas360/score.py out/l360_score.wav
for C in ${@:-L360H L360V}; do
  npx remotion render longevitas360/index.ts $C out/raw_$C.mp4 --public-dir=longevitas360/public --crf=10 --browser-executable=$B --chrome-mode=headless-shell --log=error --concurrency=4
  O=out/longevitas360_$([ $C = L360H ] && echo 16x9 || echo 9x16).mp4
  ffmpeg -loglevel error -y -i out/raw_$C.mp4 -i out/l360_score.wav -filter_complex "[0:v]tmix=frames=2:weights='1 1',select='not(mod(n\,2))',setpts=N/(30*TB),noise=alls=3:allf=t+u,format=yuv420p[v]" -map "[v]" -map 1:a -r 30 -c:v libx264 -crf 14 -preset slow -tune film -c:a aac -b:a 256k -movflags +faststart -shortest $O
  ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,r_frame_rate -of compact $O
done
