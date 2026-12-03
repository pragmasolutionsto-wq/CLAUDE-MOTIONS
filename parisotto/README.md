# Dott. Riccardo Parisotto — centro montaggio video

Neurochirurgo e chirurgo vertebrale, Torino. IG: @neurochirurgo_parisotto · sito: parisottoriccardo.it

## Brand kit (dal sito, ripulito)
- Blu primario `#2751A3` · navy `#0D1B36` · ciano logo `#00A3FD` · bianco `#FCFDFF`
- Font: **Roboto Bold/Black** (titoli, hook) + **Lato Regular** (sottotitoli/testo). Niente Light, niente terzi font.
- Logo: monogramma "PR" con tracciato ECG (ciano/blu).
- Tono: medico autorevole ma vicino. Zero stock da template, zero foto AI.

## Cosa funziona su IG (dati nov 2026)
- Reel/caroselli educativi "sintomo → domanda → risposta": 100–520 like, fino a 43k view.
- Post statici / casi clinici / "Case of the week": 7–16 like. Da tagliare.

## Formato standard reel
- 1080×1920, 30fps, 30–60s, audio voce normalizzato −14 LUFS.
- 0–2s: hook a schermo (domanda-sintomo, max 7 parole, Roboto Black).
- Sottotitoli parola-per-parola, Lato Bold, keyword in ciano.
- Tagli: via silenzi >0.4s, errori, "ehm". Zoom punch-in ogni 3–5s.
- Inserti: grafica anatomia / RX quando cita una vertebra (C4–C5, L5–S1…).
- Chiusura 2s: logo + "Prenota una visita · link in bio".

## Regola d'oro: MAI grafiche sul volto
- `scripts/faces.py` (YuNet) scrive in `data.json` la posizione del mento frame per frame.
- In `Reel.tsx` ogni card/statement/chip usa `safeTop(a, b)`: parte sempre sotto il mento a schermo (zoom incluso).
- Zoom/punch-in ancorati in basso (`transformOrigin 50% 100%`): il volto sale, lo spazio grafico resta sotto.

## Pipeline tecnica (reel 01)
1. `tr.py` (faster-whisper medium) → `edl.py` (tagli a minimi di energia, pause >0.4s compresse, durate a frame)
2. `cutaudio.py` / `cutvideo.py` → `doc.mp4` + `cut.wav` → ri-trascrizione → `build_data.py` → `faces.py`
3. `mix.py` (voce pulita, musica in ducking, SFX sintetizzati, −14 LUFS) → render Remotion `--scale=2` (4K) → mux.

## Workflow
1. Meme carica il girato grezzo in chat (o link Drive).
2. Claude: trascrizione → proposta hook + struttura → taglio → sottotitoli → grafiche → render.
3. Output in `parisotto/out/` → push su branch → revisione → versione finale.

## Naming
`AAAAMMGG_tema-breve_v01.mp4` (es. `20261203_ernia-cervicale_v01.mp4`)
