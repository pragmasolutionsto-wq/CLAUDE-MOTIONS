# DOPODOMANI: il telegiornale del 31 dicembre 2027

Video 16:9, 1920x1080, 30 fps. Edizione inventata di un TG inventato che ripercorre il 2027 mese per mese.
Tutto in codice: grafica Remotion, voci sintetiche italiane (open source), musica ed effetti generati con numpy.

## Le quattro etichette a schermo
- **In agenda**: data già in calendario
- **Fatto**: successo entro il 28 dicembre 2026
- **Previsione**: numero con una fonte
- **Scenario**: ipotesi nostra

Regola editoriale: nessuna dichiarazione inventata in bocca a persone vere, nessun vincitore di elezioni inventato.

## File
- `copione.py`: tutto il testo. Si modifica solo qui.
- `scene1.tsx`, `scene2.tsx`, `scene3.tsx`: le rubriche. `Movie.tsx`: montaggio, testata, ticker. `kit.tsx`, `theme.ts`: componenti e colori.
- `build/voci.py` → `build/post_voci.py` → `build/tempi.py` → `build/musica.py`: voci, pulizia e controllo, tempi, mix.
- `timeline.json`: generato. La grafica si aggancia alle parole con `cue('riga', 'parola')`.
- `sottotitoli.srt`: generato, da caricare su YouTube.

## Rifarlo
1. Voci (Python con `qwen-tts`, `faster-whisper`, `librosa`, `scipy`; modello Qwen3-TTS 1.7B Base e due voci di riferimento sintetiche):
   `python dopodomani/build/voci.py <modello> <rif_a.wav> A grezze` e lo stesso con `B`
2. `python dopodomani/build/post_voci.py grezze pulite <whisper>`: segnala con `<<<` le righe lette male
3. `bash dopodomani/render.sh pulite`

Controllo rapido: `node dopodomani/build/stills.mjs out/prove giugno:gi1+6`
