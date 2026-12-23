// Estrae confini (per il globo) e isole Canarie orientali (per la mappa 3D) da world-atlas
import fs from 'fs';
import {feature, mesh} from 'topojson-client';
const w50 = JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-50m.json'));
const w10 = JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-10m.json'));
const r = (n, d = 2) => +n.toFixed(d);
const inBox = ([lo, la]) => la > 8 && la < 64 && lo > -40 && lo < 40;
const lines = [];
const m = mesh(w50, w50.objects.countries);
for (const l of m.coordinates) {
  let cur = [];
  for (const p of l) {
    if (inBox(p)) cur.push([r(p[0]), r(p[1])]);
    else { if (cur.length > 1) lines.push(cur); cur = []; }
  }
  if (cur.length > 1) lines.push(cur);
}
const spain = feature(w10, w10.objects.countries).features.find((f) => f.properties.name === 'Spain');
const islands = [];
for (const poly of spain.geometry.coordinates) {
  const ring = poly[0];
  const cx = ring.reduce((a, p) => a + p[0], 0) / ring.length, cy = ring.reduce((a, p) => a + p[1], 0) / ring.length;
  if (cx > -14.7 && cx < -13.2 && cy > 27.9 && cy < 29.5) islands.push({c: [r(cx, 3), r(cy, 3)], ring: ring.map((p) => [r(p[0], 4), r(p[1], 4)])});
}
fs.writeFileSync('fuerte/geo.json', JSON.stringify({lines, islands}));
console.log('lines', lines.length, 'pts', lines.reduce((a, l) => a + l.length, 0), 'islands', islands.map((i) => i.c + ' n=' + i.ring.length));
