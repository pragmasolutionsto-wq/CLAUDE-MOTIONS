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
