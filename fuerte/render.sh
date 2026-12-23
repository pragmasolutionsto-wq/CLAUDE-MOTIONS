#!/bin/bash
# Render del film (1080x1920, 30fps). I media stanno in fuerte/public (non versionati).
set -e
B=${CHROME:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
OUT=${1:-out/fuerteventura_giorni_1-2.mp4}
mkdir -p out
npx remotion render fuerte/index.ts Fuerte "$OUT" --public-dir=fuerte/public --browser-executable=$B --chrome-mode=headless-shell --gl=swangle --concurrency=4 --crf=18 --audio-bitrate=256k --log=error ${@:2}
ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,r_frame_rate -of compact "$OUT"
