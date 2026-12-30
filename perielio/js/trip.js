// Quanto ci metti: destinazione, mezzo, durata.
import { PLANETS, nf } from "./planets.js";

const EARTH = 149.6;
const PLACES = [["la Luna", 384400], ["il Sole", 149.6e6], ...PLANETS.filter((p) => p.id !== "terra").map((p) => [p.name, Math.abs(p.dist - EARTH) * 1e6]), ["Proxima Centauri", 4.0175e13]];
const RIDES = [["a piedi", 5], ["in auto, a 130 all’ora", 130], ["in aereo di linea", 900], ["con la sonda Voyager 1", 61200], ["alla velocità della luce", 299792.458 * 3600]];

function duration(h) {
  const y = h / 8766;
  if (y >= 1e6) return `${nf(y / 1e6, 1)} milioni di anni`;
  if (y >= 2) return `${nf(y, y < 10 ? 1 : 0)} anni`;
  if (h >= 48) return `${nf(h / 24)} giorni`;
  if (h >= 1) { const H = Math.floor(h), m = Math.round((h - H) * 60); return `${H} ${H === 1 ? "ora" : "ore"}${m ? ` e ${m} min` : ""}`; }
  const s = h * 3600;
  return s >= 60 ? `${Math.floor(s / 60)} min e ${Math.round(s % 60)} s` : `${nf(s, 1)} secondi`;
}
function when(h) {
  const y = h / 8766, start = new Date().getFullYear() - y;
  if (y < 2) return "";
  if (start > 0) return `Per arrivare oggi saresti dovuto partire nel ${Math.round(start)}.`;
  if (y < 12000) return `Per arrivare oggi saresti dovuto partire nel ${Math.round(-start) + 1} avanti Cristo.`;
  if (y < 3e5) return "Per arrivare oggi saresti dovuto partire nella preistoria.";
  if (y < 6.6e7) return "Per arrivare oggi saresti dovuto partire prima che esistesse la nostra specie.";
  if (y < 2.3e8) return "Per arrivare oggi saresti dovuto partire al tempo dei dinosauri.";
  return "Per arrivare oggi saresti dovuto partire quando sulla Terra la vita era quasi tutta microscopica.";
}

export function mountTrip(root) {
  const opts = (l, sel) => l.map(([n], i) => `<option value="${i}"${i === sel ? " selected" : ""}>${n}</option>`).join("");
  root.classList.add("trip");
  root.innerHTML = `
    <p class="trip-ask"><label>Voglio andare verso <select data-p>${opts(PLACES, 1)}</select></label> <label>viaggiando <select data-r>${opts(RIDES, 1)}</select></label></p>
    <div aria-live="polite"><p class="trip-out"></p><p class="trip-when"></p></div>
    <p class="small">Per i pianeti la distanza è quella tra le due orbite, nel punto più favorevole. Senza soste.</p>`;
  const p = root.querySelector("[data-p]"), r = root.querySelector("[data-r]");
  const go = () => {
    const h = PLACES[p.value][1] / RIDES[r.value][1];
    root.querySelector(".trip-out").textContent = duration(h);
    root.querySelector(".trip-when").textContent = when(h);
  };
  root.addEventListener("change", go); go();
}
