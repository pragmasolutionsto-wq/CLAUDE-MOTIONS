import { fetchPosts } from "/js/wix/posts.js";
import { PLANETS, applyTheme, typeWidth, dayText, yearText, weightOn, nf } from "./planets.js";
import { Globe } from "./globe.js";
import { mountOrrery } from "./orrery.js";
import { allTags, card, planetOf, postUrl } from "./ui.js";

const $ = (s) => document.querySelector(s), stage = $(".stage"), rail = $(".rail"), kg = $("#kg"), read = $("#read");
let cur = PLANETS.findIndex((p) => "#" + p.id === location.hash);
if (cur < 0) cur = 5;
let posts = [], tags = [];

const lo = Math.log(40), hi = Math.log(5200);
rail.innerHTML = PLANETS.map((p, i) => `<button type="button" data-i="${i}" aria-label="${p.name}" style="--dot:${p.c[1]};--s:${(6 + 3.4 * Math.log(p.d / 3500)).toFixed(1)}px"><i></i><span>${p.name}</span></button>`).join("");
function placeRail() {
  const narrow = innerWidth <= 900;
  rail.querySelectorAll("button").forEach((b, i) => b.style.setProperty("--x", narrow ? `${8 + i * 12.6}%` : `${(((Math.log(PLANETS[i].dist) - lo) / (hi - lo)) * 97 + 1).toFixed(1)}%`));
}
placeRail(); addEventListener("resize", placeRail);

applyTheme(PLANETS[cur]);
const globe = new Globe(stage.querySelector("canvas"), {
  planet: PLANETS[cur], axis: true,
  layout: (w, h) => (w > 900 ? { x: w * 0.68, y: h * 0.41, r: Math.min(h * 0.385, w * 0.28) } : { x: w * 0.56, y: h * 0.43, r: Math.min(w * 0.33, h * 0.17) })
});

function weight() { $("#w").textContent = `${nf(weightOn(PLANETS[cur], Math.max(0, +kg.value || 0)))} kg`; }
// Il nome non esce mai dallo schermo: se la larghezza "giusta" non ci sta, si riduce il corpo.
function fit() {
  const name = $(".planet-name"), copy = name.cloneNode(true); // copia ferma: l'originale è in animazione
  name.style.fontSize = "";
  copy.style.cssText = `--w:${typeWidth(PLANETS[cur])}%;position:absolute;visibility:hidden;transition:none`;
  copy.removeAttribute("aria-live"); copy.setAttribute("aria-hidden", "true");
  name.after(copy);
  const w = copy.getBoundingClientRect().width, max = innerWidth - 2 * name.getBoundingClientRect().left;
  if (w > max) name.style.fontSize = `${(parseFloat(getComputedStyle(copy).fontSize) * max) / w}px`;
  copy.remove();
}
addEventListener("resize", fit); document.fonts.ready.then(fit);
function show() {
  const p = PLANETS[cur], name = $(".planet-name"), post = posts.find((x) => planetOf(x, tags) === p);
  applyTheme(p);
  name.textContent = p.name; name.style.setProperty("--w", typeWidth(p) + "%"); fit();
  $("#day").textContent = dayText(p); $("#year").textContent = yearText(p); $("#temp").textContent = `${nf(p.temp)} °C`;
  weight();
  read.hidden = !post;
  if (post) { read.href = postUrl(post.slug); read.textContent = `Leggi: ${post.title}`; }
  rail.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-pressed", String(i === cur)));
}
function go(i) {
  i = (i + PLANETS.length) % PLANETS.length;
  if (i === cur) return;
  const dir = i > cur ? 1 : -1;
  cur = i; globe.setPlanet(PLANETS[i], dir); show();
  history.replaceState(null, "", "#" + PLANETS[i].id);
}
rail.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) go(+b.dataset.i); });
addEventListener("keydown", (e) => {
  if (e.target.closest("input, select") || stage.getBoundingClientRect().bottom < innerHeight / 2) return;
  if (e.key === "ArrowRight") go(cur + 1); else if (e.key === "ArrowLeft") go(cur - 1);
});
kg.addEventListener("input", weight);
show();
mountOrrery($("#orbite"));

try {
  const [page, t] = await Promise.all([fetchPosts({ limit: 20 }), allTags()]);
  posts = page.posts; tags = t;
  $("#latest").innerHTML = posts.slice(0, 6).map((p) => card(p, tags)).join("");
  $("#latest-status").textContent = posts.length ? "" : "Ancora nessun articolo.";
  show();
} catch {
  $("#latest-status").textContent = "Non riesco a caricare gli articoli. Ricarica la pagina.";
}
