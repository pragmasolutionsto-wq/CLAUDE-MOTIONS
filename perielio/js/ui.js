// Pezzi comuni: schede degli articoli, date in italiano, legame tag > pianeta.
import { fetchBlogTags } from "/js/wix/taxonomy.js";
import { byName } from "./planets.js";

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const postUrl = (slug) => `/post.html?slug=${encodeURIComponent(slug)}`;
export const dateIt = (iso) => (iso ? new Date(iso).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" }) : "");

let tagsP;
export const allTags = () => (tagsP ||= fetchBlogTags().catch(() => []));
export const planetOf = (post, tags) => {
  for (const id of post.tagIds || []) { const p = byName(tags.find((t) => t.id === id)?.label); if (p) return p; }
  return null;
};
export function card(post, tags) {
  const p = planetOf(post, tags);
  const meta = [p && p.name, post.minutesToRead > 0 && `${post.minutesToRead} min di lettura`].filter(Boolean).join(", ");
  return `<a class="card" href="${esc(postUrl(post.slug))}">
    ${post.coverUrl ? `<figure><img src="${esc(post.coverUrl)}" alt="${esc(post.coverAlt)}" loading="lazy"></figure>` : ""}
    <h3>${esc(post.title)}</h3>${post.excerpt ? `<p>${esc(post.excerpt)}</p>` : ""}${meta ? `<p class="meta">${esc(meta)}</p>` : ""}</a>`;
}
