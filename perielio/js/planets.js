// Dati: NASA Planetary Fact Sheet. Mappe: Solar System Scope (CC BY 4.0), nel Media Manager del sito.
const img = (h, ext) => `https://static.wixstatic.com/media/f6db55_${h}~mv2.${ext || "jpg"}`;

export const RING = img("bfa1167826e348fab574021489c49274", "png");

// d: diametro km, dist: milioni di km dal Sole, day: ore da un mezzogiorno all'altro,
// year: giorni, temp: °C medi, g: m/s², tilt: gradi, spin: verso di rotazione
export const PLANETS = [
  { id: "mercurio", name: "Mercurio", d: 4879, dist: 57.9, day: 4222.6, year: 88, temp: 167, g: 3.7, tilt: 0.03, spin: 1, tex: img("4f6e312a3379434ab03fd2b32fc2c38a"), glow: [0.5, 0.48, 0.45], c: ["#1b1917", "#ddd6cb", "#e9e6e1", "#211f1d", "#5a5148"] },
  { id: "venere", name: "Venere", d: 12104, dist: 108.2, day: 2802, year: 224.7, temp: 464, g: 8.9, tilt: 2.6, spin: -1, tex: img("a20a6d115bc14168ba3d3fea958ca97b"), glow: [1, 0.72, 0.32], c: ["#2b1603", "#f7bd52", "#fbecca", "#2b1a08", "#854900"] },
  { id: "terra", name: "Terra", d: 12756, dist: 149.6, day: 24, year: 365.2, temp: 15, g: 9.8, tilt: 23.4, spin: 1, tex: img("86bb3af72f144e47adbef5743e09ff59"), glow: [0.35, 0.65, 1], c: ["#04162a", "#83c8ff", "#e1eef8", "#0a1c2e", "#0a4d84"] },
  { id: "marte", name: "Marte", d: 6792, dist: 228, day: 24.7, year: 687, temp: -65, g: 3.7, tilt: 25.2, spin: 1, tex: img("0cd169d9cd99481e8feb13d46d6c0b2b"), glow: [1, 0.55, 0.35], c: ["#2c0f07", "#ff9a72", "#f9e2d6", "#2b130b", "#963010"] },
  { id: "giove", name: "Giove", d: 142984, dist: 778.5, day: 9.9, year: 4331, temp: -110, g: 23.1, tilt: 3.1, spin: 1, tex: img("21e5cc25214f4254b0330c206e4559de"), glow: [0.95, 0.75, 0.55], c: ["#24160c", "#f0c69e", "#f5e8da", "#26180e", "#7a4720"] },
  { id: "saturno", name: "Saturno", d: 120536, dist: 1432, day: 10.7, year: 10747, temp: -140, g: 9, tilt: 26.7, spin: 1, tex: img("81e731d989fe477a8863c03d14b20fdc"), glow: [0.95, 0.85, 0.6], ring: true, c: ["#211b0b", "#eed78c", "#f6efd6", "#241e0d", "#66510f"] },
  { id: "urano", name: "Urano", d: 51118, dist: 2867, day: 17.2, year: 30589, temp: -195, g: 8.7, tilt: 97.8, spin: -1, tex: img("5e16e12bc41544af838d876ac55a1585"), glow: [0.6, 0.95, 0.95], c: ["#04222a", "#a6eeee", "#def3f2", "#08262c", "#0a5a62"] },
  { id: "nettuno", name: "Nettuno", d: 49528, dist: 4515, day: 16.1, year: 59800, temp: -200, g: 11, tilt: 28.3, spin: 1, tex: img("7618642183b042f69983b11a7a019770"), glow: [0.4, 0.55, 1], c: ["#080f3a", "#9db2ff", "#e2e7fd", "#0d1436", "#2438a4"] }
];

export const MOON = { id: "luna", name: "Luna", d: 3475, g: 1.6, tilt: 6.7, spin: 1, tex: img("efc0058ccb654ea899b1d551c2446b30"), glow: [0.4, 0.4, 0.42], c: ["#17181b", "#d9dce2", "#e8e9ec", "#1b1c20", "#4c515c"] };
export const SUN = { id: "sole", name: "Sole", d: 1392700, g: 274, tilt: 7.25, spin: 1, tex: img("4c3eb332066448e6be75b557accccc9c"), glow: [1, 0.6, 0.2], lit: true, c: ["#2b1503", "#ffb347", "#fdeccd", "#2b1a08", "#8a4500"] };

export const byName = (label) => [...PLANETS, MOON].find((p) => p.name.toLowerCase() === String(label || "").toLowerCase());

const nf = (n, dec = 0) => n.toLocaleString("it-IT", { maximumFractionDigits: dec });
export { nf };

export const dayText = (p) => (p.day < 48 ? `${nf(p.day, 1)} ore` : `${nf(p.day / 24)} giorni`);
export const yearText = (p) => (p.year < 1000 ? `${nf(p.year)} giorni` : `${nf(p.year / 365.25)} anni`);
export const weightOn = (p, kg) => (kg * p.g) / 9.8;

// Larghezza del carattere proporzionale (in scala logaritmica) al diametro: da 50 a 150.
export const sizeNorm = (p) => Math.max(0, Math.min(1, Math.log(p.d / 4879) / Math.log(142984 / 4879)));
export const typeWidth = (p) => Math.round(50 + 100 * sizeNorm(p));

export function applyTheme(p, el = document.documentElement) {
  ["--bg", "--ac", "--paper", "--ink", "--strong"].forEach((k, i) => el.style.setProperty(k, p.c[i]));
}
