#!/bin/bash
# foglio contatti: foglio.sh cartella uscita colonne
montage "$1"/*.jpeg -tile "${3:-3}x" -geometry 960x540+6+6 -background '#777' -label '%f' "$2" 2>/dev/null || python3 - "$@" <<'P'
import sys,glob,os
from PIL import Image
f=sorted(glob.glob(sys.argv[1]+'/*.jpeg'),key=os.path.getmtime); n=int(sys.argv[3]) if len(sys.argv)>3 else 3; r=-(-len(f)//n); w,h=800,450; I=Image.new('RGB',(n*(w+8),r*(h+8)),'#777')
for i,x in enumerate(f): I.paste(Image.open(x).resize((w,h)),((i%n)*(w+8),(i//n)*(h+8)))
I.save(sys.argv[2],quality=85)
P
