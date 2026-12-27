#!/bin/bash
# Taglia i pezzi usati dal film "Morro" (morro_cuts.json) in public/m/c_<id>.mp4, con la voce ripulita (a/mv_<n>.m4a).
cd "$(dirname "$0")/.." && P=public
jq -r 'to_entries[]|[.key,.value[0],.value[1],.value[2]]|@tsv' morro_cuts.json | while IFS=$'\t' read id n a b; do
  [ -f $P/m/c_$id.mp4 ] && continue
  d=$(python3 -c "print(round($b-$a,3))")
  ffmpeg -v error -y -ss $a -t $d -i $P/m/$n.mp4 -ss $a -t $d -i $P/a/mv_$n.m4a -map 0:v -map 1:a -c:v libx264 -preset fast -crf 17 -g 15 -c:a aac -b:a 192k $P/m/c_$id.mp4 </dev/null
done
