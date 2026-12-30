// Riconosci il mondo da un dettaglio ravvicinato, poi il globo si allontana e si svela.
import { PLANETS, MOON, SUN } from "./planets.js";
import { Globe } from "./globe.js";

const POOL = [...PLANETS, MOON, SUN], ROUNDS = 6;
const mix = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

export function mountQuiz(root) {
  root.classList.add("quiz");
  root.innerHTML = `<div class="quiz-view"><canvas></canvas></div>
    <div class="quiz-side"><p class="quiz-n"></p><p class="quiz-q" aria-live="polite"></p><div class="quiz-a"></div><button class="btn" type="button" data-next hidden></button></div>`;
  const $ = (s) => root.querySelector(s), next = $("[data-next]");
  let deck = [], n = 0, score = 0, cur = null, globe = null;
  let best = 0; try { best = +localStorage.getItem("perielio-quiz") || 0; } catch {}

  function round() {
    cur = deck[n];
    $(".quiz-n").textContent = `${n + 1} di ${ROUNDS}, punti ${score}`;
    $(".quiz-q").textContent = "Che mondo è questo?";
    const wrong = mix(POOL.filter((p) => p !== cur)).slice(0, 3);
    $(".quiz-a").innerHTML = mix([cur, ...wrong]).map((p) => `<button type="button" data-id="${p.id}">${p.name}</button>`).join("");
    next.hidden = true;
    if (!globe) { globe = new Globe($("canvas"), { planet: cur, tex: 2048, zoom: 4.2, layout: (w, h) => ({ x: w / 2, y: h / 2, r: Math.min(w, h) * 0.4 }) }); globe.fixed = true; }
    globe.planet = cur; globe.gl ? globe.load(cur) : globe.fallback();
    globe.zoom = globe.zoomTo = 4.2; globe.still = true;
    globe.yaw = Math.random() * 6; globe.pitch = (Math.random() - 0.5) * 0.7; globe.vx = globe.vy = 0; globe.wake();
  }
  function start() { deck = mix(POOL).slice(0, ROUNDS); n = 0; score = 0; round(); }
  $(".quiz-a").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b || !next.hidden) return;
    const ok = b.dataset.id === cur.id; if (ok) score++;
    $(".quiz-a").querySelectorAll("button").forEach((x) => { x.disabled = true; if (x.dataset.id === cur.id) x.classList.add("ok"); else if (x === b) x.classList.add("no"); });
    globe.zoomTo = cur.ring ? 0.52 : 1; globe.still = false; globe.wake();
    $(".quiz-q").textContent = ok ? `Giusto, è ${cur.name}.` : `No, è ${cur.name}.`;
    $(".quiz-n").textContent = `${n + 1} di ${ROUNDS}, punti ${score}`;
    next.hidden = false; next.textContent = n + 1 < ROUNDS ? "Prossimo" : "Vedi il risultato";
    next.focus({ preventScroll: true });
  });
  next.addEventListener("click", () => {
    if (next.dataset.again) { delete next.dataset.again; start(); return; }
    if (++n < ROUNDS) return round();
    if (score > best) { best = score; try { localStorage.setItem("perielio-quiz", String(best)); } catch {} }
    $(".quiz-n").textContent = `Il tuo record è ${best}`;
    $(".quiz-q").textContent = `${score} su ${ROUNDS}. ` + (score === ROUNDS ? "Nessun errore." : score > 3 ? "Ci sei quasi." : "Leggi qualche articolo e riprova.");
    $(".quiz-a").innerHTML = ""; next.textContent = "Gioca ancora"; next.dataset.again = "1";
  });
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); start(); } }, { rootMargin: "300px" }).observe(root);
}
