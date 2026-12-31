# Fonti condivise

Valgono per tutti i progetti di questo repo (`src`, `film`, `pragma`, `stonesofa`, `farmacia`) e per quelli nuovi.

## Barre di caricamento e loader: LDRS

Fonte: https://uiball.com/ldrs/ (npm `ldrs`, licenza MIT, 44 loader).
Quando serve una barra di caricamento, uno spinner o un loader, parti da qui prima di inventarne uno.

- **Barre vere e proprie:** `lineWobble` (avanti e indietro), `zoomies` (scorre in una direzione).
- **Anelli e tracciati:** `ring`, `ring2`, `tailspin`, `square`, `squircle`, `infinity`, `trefoil`.
- Gli altri si vedono sul sito. L'HTML/CSS di ognuno è sotto `Source` → `HTML & CSS`.

### Nei video Remotion

Non importare `ldrs` nelle composizioni: i loader girano con `@keyframes` CSS, che non seguono il frame, quindi nel render sfarfallano o saltano. Usa il loader come riferimento e rifai il movimento con `useCurrentFrame()`. Esempio, `zoomies`:

```tsx
const frame = useCurrentFrame();
const { fps } = useVideoConfig();
const speed = 1.4; // secondi per ciclo
const t = ((frame / fps) % speed) / speed;
const x = interpolate(t, [0, 1], [-100, 100], { easing: Easing.bezier(0.42, 0, 0.58, 1) });
// traccia: overflow hidden, sfondo a opacità 0.1; barra interna: width 100%, transform: `translateX(${x}%)`
```

Sono loader indeterminati, non hanno una percentuale. Per una barra 0→100% prendi lo stile (spessore, raggio, traccia) e anima la larghezza con `interpolate`.
Colori sempre dalla palette del cliente.

### Su siti e landing

```html
<script type="module">import 'https://cdn.jsdelivr.net/npm/ldrs/dist/auto/zoomies.js'</script>
<l-zoomies size="80" stroke="5" speed="1.4" bg-opacity="0.1" color="#112250"></l-zoomies>
```

React: `import { Zoomies } from 'ldrs/react'` più `import 'ldrs/react/Zoomies.css'`. I web component vanno esclusi dall'SSR.
