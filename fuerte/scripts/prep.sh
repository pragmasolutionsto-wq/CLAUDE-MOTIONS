#!/bin/bash
# Prepara i media in fuerte/public a partire dalla cartella con gli originali (MOV HDR + HEIC + mp4 WhatsApp).
# uso: fuerte/scripts/prep.sh /percorso/originali
# richiede: ffmpeg (zscale), python3 con pillow + pillow-heif
set -e
SRC=${1:?cartella originali}
P=$(cd "$(dirname "$0")/.." && pwd)/public
mkdir -p $P/v $P/p $P/a
TM="zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p"
for f in $SRC/IMG_*.MOV; do n=$(basename ${f%.MOV}); n=${n#IMG_0}
  ffmpeg -v error -y -i "$f" -map 0:v:0 -map 0:a:0 -vf "$TM,fps=30,scale=1080:1920" -c:v libx264 -preset fast -crf 17 -g 15 -c:a aac -b:a 192k -ar 48000 -ac 2 -movflags +faststart $P/v/$n.mp4
done
ffmpeg -v error -y -i $SRC/*.mp4 -vf "fps=30,scale=1080:1920,format=yuv420p" -c:v libx264 -preset fast -crf 17 -g 15 -c:a aac -b:a 192k -ar 48000 -ac 2 $P/v/wa.mp4
# slow-motion interpolato (metà velocità) per le due scene "epiche"
for n in 330 426; do ffmpeg -v error -y -i $P/v/$n.mp4 -an -vf "minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:vsbmc=1,setpts=2*PTS,fps=30" -c:v libx264 -preset fast -crf 17 -g 15 $P/v/${n}s.mp4; done
python3 - "$SRC" "$P/p" <<'PY'
import sys, glob, os
from PIL import Image, ImageOps
import pillow_heif
pillow_heif.register_heif_opener()
for p in glob.glob(sys.argv[1] + '/*.HEIC'):
    im = ImageOps.exif_transpose(Image.open(p)).convert('RGB'); im.thumbnail((1620, 2160))
    im.save(os.path.join(sys.argv[2], os.path.basename(p)[5:-5] + '.jpg'), quality=90)
PY
cp "$(dirname "$0")/../../node_modules/three-globe/example/img/earth-blue-marble.jpg" $P/earth.jpg
for n in 403 419 421 426 435 444 406 408 409 410; do [ -f $P/v/$n.mp4 ] || continue; ffmpeg -v error -y -i $P/v/$n.mp4 -vn -af "highpass=f=110,loudnorm=I=-15:TP=-1.5:LRA=6" -ar 48000 -ac 2 -c:a aac -b:a 192k $P/a/vo_$n.m4a; done
# spin-off "Santa": coda del 410 a parte (vedi nota in Santa.tsx); i ritagli p/aurora_bust.png e p/dove_side.png si rifanno con rembg dalla foto 411
[ -f $P/v/410.mp4 ] && ffmpeg -v error -y -ss 16 -i $P/v/410.mp4 -c:v libx264 -preset fast -crf 17 -g 15 -an $P/v/410b.mp4
python3 "$(dirname "$0")/sfx.py"
echo "Mancano solo le musiche in $P/a: funk.mp3 latin.mp3 epic.mp3 chill.mp3 sneaky.mp3 sax.mp3 sacro.mp3"
