#!/bin/bash
# Taglia i pezzi della puntata sul parrucchiere (capp_cuts.json) in public/k/c_<id>.mp4: HDR→SDR, 1080x1920, voce ripulita.
# Uso: prep_capp.sh <cartella con IMG_<n>.MOV>
SRC="$1"; cd "$(dirname "$0")/.." && mkdir -p public/k
TM="zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p"
jq -r 'to_entries[]|[.key,.value[0],.value[1],.value[2],.value[3]]|@tsv' capp_cuts.json | while IFS=$'\t' read id n a b rot; do
  [ -f public/k/c_$id.mp4 ] && continue
  d=$(python3 -c "print(round($b-$a,3))"); R=""; [ "$rot" = "1" ] && R="transpose=1,"
  ffmpeg -v error -y -ss $a -t $d -i "$SRC/IMG_$n.MOV" -vf "${R}$TM,fps=30,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920" \
    -af "highpass=f=120,afftdn=nf=-25,loudnorm=I=-15:TP=-1.5:LRA=7" -c:v libx264 -preset fast -crf 17 -g 15 -c:a aac -b:a 192k -ar 48000 public/k/c_$id.mp4 </dev/null
done
# accelerato della serata: 60 s di tavolo in 5 s, muto
[ -f public/k/c_tl.mp4 ] || ffmpeg -v error -y -ss 100 -t 60 -i "$SRC/IMG_0784.MOV" -f lavfi -t 5 -i anullsrc=r=48000:cl=stereo -vf "setpts=PTS/12,$TM,fps=30,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920" -map 0:v -map 1:a -c:v libx264 -preset fast -crf 17 -g 15 -c:a aac -shortest public/k/c_tl.mp4 </dev/null
