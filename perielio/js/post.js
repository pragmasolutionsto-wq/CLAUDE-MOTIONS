import { createPostStore } from "/js/wix/post-store.js";
import { PLANETS, byName, applyTheme, typeWidth, dayText, yearText, nf } from "./planets.js";
import { Globe } from "./globe.js";
import { mountOrrery } from "./orrery.js";
import { mountJump } from "./jump.js";
import { mountTrip } from "./trip.js";
import { allTags, card, dateIt } from "./ui.js";

// Il tag dell'articolo decide che esperimento compare in fondo.
const WIDGETS = { "gravità": ["Prova a saltare", mountJump], luce: ["Quanto ci metti", mountTrip], orbite: ["Il Sistema solare in moto", mountOrrery] };
const $ = (s) => document.querySelector(s);
const store = createPostStore({ slug: new URLSearchParams(location.search).get("slug") || "" });
let drawn = false, dressed = false, relDone = false;

function meta(name, value, attr = "name") {
  let m = document.head.querySelector(`meta[${attr}="${name}"]`);
  if (!m) { m = document.createElement("meta"); m.setAttribute(attr, name); document.head.append(m); }
  m.content = value;
}
function dress(tags) {
  dressed = true;
  const p = tags.map((t) => byName(t.label)).find(Boolean) || PLANETS[2];
  applyTheme(p);
  new Globe($(".post-hero canvas"), { planet: p, axis: true, layout: (w, h) => (w > 900 ? { x: w * 0.76, y: h * 0.47, r: Math.min(h * 0.42, w * 0.3) } : { x: w * 0.5, y: h * 0.27, r: Math.min(w * 0.4, h * 0.2) }) });
  if (p.day) {
    $(".side").insertAdjacentHTML("afterbegin", `<h2 style="--w:${typeWidth(p)}%">${p.name}</h2><dl>
      <div><dt>Diametro</dt><dd>${nf(p.d)} km</dd></div><div><dt>Dal Sole</dt><dd>${nf(p.dist)} mln km</dd></div>
      <div><dt>Un giorno</dt><dd>${dayText(p)}</dd></div><div><dt>Un anno</dt><dd>${yearText(p)}</dd></div>
      <div><dt>Temperatura</dt><dd>${nf(p.temp)} °C</dd></div><div><dt>Gravità</dt><dd>${nf(p.g, 1)} m/s²</dd></div></dl>`);
  }
  const w = tags.map((t) => WIDGETS[t.label.toLowerCase()]).find(Boolean);
  if (w) { const box = $(".widget"); box.hidden = false; box.querySelector("h2").textContent = w[0]; w[1](box.querySelector("div")); }
}
function render(s) {
  if (s.notFound || (!s.post && s.error)) {
    $("#title").textContent = s.notFound ? "Questo articolo non esiste" : "Non riesco a caricare l’articolo";
    $("#intro").textContent = s.notFound ? "Forse è stato spostato, oppure il link è sbagliato." : "Ricarica la pagina.";
    document.title = "Articolo non trovato | Perielio";
    return;
  }
  if (!s.post) return;
  const p = s.post;
  if (!drawn) {
    drawn = true;
    document.title = `${p.seoTitle} | Perielio`;
    meta("description", p.seoDescription);
    const url = `${location.origin}/post.html?slug=${encodeURIComponent(p.slug)}`;
    let link = document.head.querySelector('link[rel="canonical"]');
    if (!link) { link = document.createElement("link"); link.rel = "canonical"; document.head.append(link); }
    link.href = url; meta("og:url", url, "property");
    meta("og:title", p.seoTitle, "property"); meta("og:description", p.seoDescription, "property");
    if (p.coverUrl) meta("og:image", p.coverUrl, "property");
    $("#title").textContent = p.title; $("#intro").textContent = p.excerpt;
    $("#meta").textContent = [dateIt(p.dateISO), p.minutesToRead > 0 && `${p.minutesToRead} min di lettura`].filter(Boolean).join(", ");
    if (p.bodyHtml) $("#body").innerHTML = p.bodyHtml;
    else $("#body").replaceChildren(...p.paragraphs.map((t) => Object.assign(document.createElement("p"), { textContent: t })));
    if (p.coverUrl) { const im = new Image(); im.src = p.coverUrl; im.alt = p.coverAlt; $(".cover").append(im); $(".cover").hidden = false; }
    $("#article").hidden = false; lightbar();
    if (!p.tagIds.length) dress([]);
  }
  if (!dressed && s.tags.length) dress(s.tags);
  const like = $("#like");
  like.hidden = false; like.disabled = s.liking; like.setAttribute("aria-pressed", String(s.isLiked));
  like.textContent = (s.isLiked ? "Ti è piaciuto" : "Mi piace") + (s.likeCountLoaded && s.likeCount ? ` (${s.likeCount})` : "");
  if (s.related && !relDone) {
    relDone = true;
    if (s.related.length) allTags().then((t) => { $("#related").innerHTML = s.related.slice(0, 3).map((r) => card(r, t)).join(""); $(".related").hidden = false; });
  }
}
// La barra non misura quanto hai letto, ma dove è arrivata la luce partita dal Sole quando hai aperto la pagina.
function lightbar() {
  const END = 760, stops = PLANETS.slice(0, 4).map((p) => ({ p, s: p.dist / 0.299792458 }));
  const bar = document.createElement("aside");
  bar.className = "lightbar"; bar.setAttribute("aria-label", "Viaggio della luce durante la lettura");
  bar.innerHTML = `<div class="trk"><b></b>${stops.map(({ p, s }) => `<i style="left:${Math.min(99, (s / END) * 100)}%;--dot:${p.c[1]}"></i>`).join("")}</div><p><span></span><span class="far"></span></p>`;
  document.body.append(bar); document.body.classList.add("has-bar");
  const t0 = performance.now(), [a, b] = bar.querySelectorAll("span"), fill = bar.querySelector("b");
  setInterval(() => {
    const t = (performance.now() - t0) / 1000, next = stops.find((x) => x.s > t), past = stops.filter((x) => x.s <= t).pop();
    fill.style.width = Math.min(100, (t / END) * 100) + "%";
    a.textContent = `Da quando leggi la luce ha fatto ${nf((t * 0.299792458), 1)} milioni di km`;
    b.textContent = next ? `${past ? `Superato ${past.p.name}, ora` : "Direzione"} ${next.p.name}: mancano ${Math.floor((next.s - t) / 60)}:${String(Math.floor((next.s - t) % 60)).padStart(2, "0")}` : "Superato Marte";
  }, 250);
}
$("#like").addEventListener("click", () => store.toggleLike().catch(() => {}));
store.subscribe(render); render(store.getState()); store.start();
