# Fuerteventura — giorni 1 & 2

Film di viaggio verticale (1080×1920, 30 fps, ~4:28) montato in Remotion: clip iPhone, foto, grafiche, volo 3D Malpensa → Fuerteventura (three.js) e mappa 3D dell'isola.

- `shots.tsx` — scaletta: ogni scena con durata, transizione d'ingresso, audio originale, effetti; in fondo le musiche (`MUSIC`).
- `kit.tsx` — clip con tempo rimappato (freeze, slow-mo), scritte, sottotitoli, schede cast, transizioni.
- `three3d.tsx` — globo con aereo e isola in rilievo.
- `scripts/prep.sh` — converte gli originali (HDR → SDR, HEIC → JPG) in `public/`; `scripts/sfx.py` sintetizza gli effetti.
- `scripts/stills.mjs` — fotogrammi di controllo (`node fuerte/scripts/stills.mjs "hero:400,globe:200"`), `starts` per la tabella dei tempi.

I media (`public/v`, `public/p`, `public/a`) non sono nel repo: filmati personali + musiche generate.

```bash
fuerte/scripts/prep.sh /cartella/originali
fuerte/render.sh            # -> out/fuerteventura_giorni_1-2.mp4
```

## Spin-off: Santa Aurora e il piccione

Seconda composizione (`Santa`, `fuerte/Santa.tsx`), ~78 s, solo girato della tortora (IMG_0406/0408/0409/0410).

```
COMP=Santa node fuerte/scripts/stills.mjs starts
COMP=Santa node fuerte/scripts/render.mjs out/santa_aurora_e_il_piccione.mp4
```

## Spedizione Lanzarote (24 dicembre)

Terza composizione (`Lanza`, `fuerte/Lanza.tsx` + scene 3D in `fuerte/lanza3d.tsx`), ~4 min: traghetto, Timanfaya, calima.
I clip convertiti stanno in `fuerte/public/l/` (fuori da git), le voci normalizzate in `a/lv_<n>.m4a`.

```
COMP=Lanza node fuerte/scripts/stills.mjs starts
COMP=Lanza node fuerte/scripts/render.mjs out/spedizione_lanzarote.mp4
```

## Aurora spiega cose

Finto programma TV (`Spiega`, `fuerte/Spiega.tsx` + sigla 3D in `fuerte/spiega3d.tsx`), ~1:36.
Clip tagliati per scena in `fuerte/public/s/` (fuori da git), voce in `a/sv_522.m4a`, sigla in `a/sigla.mp3`.

```
COMP=Spiega node fuerte/scripts/render.mjs out/aurora_spiega_cose.mp4
```

## Natale (`COMP=Natale`)

"Natale a Fuerteventura": vento a El Cotillo, saga dell'aquilone in due atti, i due documentari sulle dune, finale sul cinque contro il sole.
Codice in `Natale.tsx` + `natale3d.tsx` (aquilone 3D). Girato in `public/x/`, foto in `public/xp/`, voci `public/a/xv_<n>.m4a` (fuori da git).
Musiche: `funk`, `saga`, `latin`, `epic`, `chill`. Render: `COMP=Natale node fuerte/scripts/render.mjs out/natale_fuerteventura.mp4`.

## Morro Jable (`COMP=Morro`)

"Benvenuti al Sud" (diario di viaggio): Corralejo → Morro Jable e ritorno, con le anteprime di "Aurora ordina cose" e una puntata lampo di "Aurora spiega cose".
Codice in `Morro.tsx` + `morro3d.tsx` (mappa 3D con la macchina, oggetti low-poly in sovraimpressione). Tagli in `morro_cuts.json`, generati da `scripts/prep_morro.sh` in `public/m/c_<id>.mp4` (fuori da git, come foto `public/mp/` e voci `public/a/mv_<n>.m4a`).
Musiche: `sneaky`, `traversata`, `spiaggia`, `rumba`, `epic`, `indagine`, `tramonto`, `sigla`. Regola: nessuna scritta sotto i 2,5 s, schede riassunto una riga alla volta.
Render: `COMP=Morro node fuerte/scripts/render.mjs out/benvenuti_al_sud.mp4`.

## Aurora spiega cose 2 — il parrucchiere (`Capp`)

Puntata speciale: parte come il solito programma (sigla, lezioni, timbri) e a metà diventa uno spot oro su marrone per il parrucchiere.
- `capp_cuts.json` + `scripts/prep_capp.sh <cartella MOV>` → `public/k/c_<id>.mp4` (fuori da git, come logo e musiche).
- `Capp.tsx` (scaletta, grafica, spot), `capp3d.tsx` (forbici d'oro). Riusa sigla e cartelli di `Spiega.tsx`.
- Render: `COMP=Capp node fuerte/scripts/render.mjs out/aurora_spiega_cose_2_cappucci.mp4`

## Aurora spiega cose 3 — la storia di Corralejo (`Corr`)

Sera in centro a Corralejo, in sette lezioni (il sogno, il fondatore, la geografia, l'economia, lo shopping, le lingue, l'inchiesta).
- `CUTS=corr_cuts.json DIR=c scripts/prep_cuts.sh <cartella MOV>` → `public/c/c_<id>.mp4` (fuori da git).
- `Corr.tsx`; riusa sigla e cartelli di `Spiega.tsx` e il timbro di `Capp.tsx`.
- Render: `COMP=Corr node fuerte/scripts/render.mjs out/aurora_spiega_cose_3_corralejo.mp4`
