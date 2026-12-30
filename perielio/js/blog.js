import { createBlogFeedStore } from "/js/wix/blog-feed-store.js";
import { byName, applyTheme, PLANETS } from "./planets.js";
import { card, esc } from "./ui.js";

const $ = (s) => document.querySelector(s), feed = createBlogFeedStore({ pageSize: 12 });
applyTheme(PLANETS[3]);
const order = (t) => { const i = PLANETS.findIndex((p) => p.name === t.label); return i < 0 ? 99 : i; };

function render(s) {
  $("#more").hidden = !s.hasMore; $("#more").disabled = s.loadingMore;
  $("#status").textContent = s.error ? "Non riesco a caricare gli articoli. Ricarica la pagina." : !s.posts ? "Carico gli articoli…" : s.posts.length ? "" : "Nessun articolo qui, per ora.";
  $("#list").innerHTML = (s.posts || []).map((p) => card(p, s.tags)).join("");
  const none = !s.activeCategoryId && !s.activeTagId;
  $("#cats").innerHTML = s.categories.length ? `<button type="button" data-cat="" aria-pressed="${none}">Tutti</button>` + s.categories.filter((c) => c.postCount > 0).map((c) => `<button type="button" data-cat="${esc(c.id)}" aria-pressed="${s.activeCategoryId === c.id}">${esc(c.label)}</button>`).join("") : "";
  $("#tags").innerHTML = s.tags.filter((t) => t.postCount > 0 && byName(t.label)).sort((a, b) => order(a) - order(b)).map((t) => `<button type="button" data-tag="${esc(t.id)}" aria-pressed="${s.activeTagId === t.id}">${esc(t.label)}</button>`).join("");
}
document.querySelector(".filters").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  if ("cat" in b.dataset) feed.setActiveCategoryId(b.dataset.cat || null);
  else {
    const id = b.dataset.tag, on = feed.getState().activeTagId === id;
    feed.setActiveTagId(on ? null : id);
    if (!on) applyTheme(byName(b.textContent));
  }
});
$("#more").addEventListener("click", () => feed.loadMore().catch(() => {}));
feed.subscribe(render); render(feed.getState()); feed.start();
