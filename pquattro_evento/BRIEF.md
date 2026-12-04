# Pquattro — Racconto dell'evento "Da Titolare di farmacia a Leader che ispira"

Reel verticale 1080×1920, 30fps, 119s → `pquattro_evento_leader_che_ispira.mp4`.
Materiale: cartella Drive dell'evento (FOTO 1° / 2° WEEK END): 228 foto (Nikon D5000 + iPhone) e 15 video selfie
(14 testimonianze; il quindicesimo, un'auto in un parcheggio, è escluso perché fuori tema). Elenco in `src/manifest.tsv`.

## Racconto (sulla musica, 120 BPM, tagli sui battiti)
1. 0-18 intro al piano: la sala vuota che aspetta, il kit con la copertina, titolo "Da Titolare di farmacia a LEADER CHE ISPIRA".
2. 18-66 **1° weekend**: la formatrice in stop-motion, ESSERE · FARE · AVERE, le emozioni, il cerchio, la rete del filo rosso.
   Testimonianze: "non avrei mai pensato di scavare così tanto…", "ieri mi sono sentito a casa", "la rete è importante…",
   "il fatto di sapere che non sono sola".
3. 66-82 pausa emotiva: il team, i sorrisi, le candele. Voci: i coach e gli "amici di viaggio", "compagni di viaggio appena conosciuti".
4. 82-111 **2° weekend**: cerchi, lavagna, la frase dei Beatles, i lavori a coppie. "Grazie, grazie, grazie…", "a piccoli passi ce la facciamo".
5. finale: foto di gruppo, "La strada c'è.", copertina del corso, logo animato.

## Pipeline
```bash
python3 pquattro_evento/scripts/photos.py      # foto -> public/ph (bilanciamento colore, volti per i ritagli)
python3 pquattro_evento/scripts/transcribe.py <modello faster-whisper>   # testimonianze -> trascrizioni/
pquattro_evento/render.sh                       # timeline -> audio -> Remotion 60fps -> motion blur -> 30fps
pquattro_evento/stills.sh 2 30 70 100           # provini
```
Musica: brano strumentale generato su Runway per questo video (`src/music.mp3`, non in git), 120 BPM;
sezioni a 18 / 66 / 82 / 114 s. Ducking adattivo: sotto le voci la musica sta ~11 dB più bassa. Master -14 LUFS.
