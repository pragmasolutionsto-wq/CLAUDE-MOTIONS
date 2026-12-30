// Posizioni reali dei pianeti: elementi orbitali approssimati JPL (Standish), validi 1800-2050.
import { PLANETS, nf } from "./planets.js";
import { calm } from "./globe.js";

// a, e, I, L, perielio, nodo + variazioni per secolo di L e perielio
const EL = [
  [0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, 149472.67411175, 0.16047689],
  [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 58517.81538729, 0.00268329],
  [1.00000261, 0.01671123, 0, 100.46457166, 102.93768193, 0, 35999.37244981, 0.32327364],
  [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 19140.30268499, 0.44441088],
  [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, 3034.74612775, 0.21252668],
  [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, 1222.49362201, -0.41897216],
  [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503, 428.48202785, 0.40805281],
  [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 218.45945325, -0.32241464]
];
const RAD = Math.PI / 180, DAY = 864e5, AU = 149.5978707;
const MIN = Date.UTC(1800, 0, 1), MAX = Date.UTC(2050, 11, 31);

export function position(i, ms) {
  const [a, e, I, L0, w0, O, dL, dw] = EL[i];
  const T = (ms / DAY + 2440587.5 - 2451545) / 36525;
  const w = w0 + dw * T, M = ((((L0 + dL * T - w) % 360) + 540) % 360) - 180;
  let E = M * RAD;
  for (let n = 0; n < 8; n++) E -= (E - e * Math.sin(E) - M * RAD) / (1 - e * Math.cos(E));
  return toEcliptic(a * (Math.cos(E) - e), a * Math.sqrt(1 - e * e) * Math.sin(E), (w - O) * RAD, O * RAD, I * RAD);
}
function toEcliptic(x, y, o, O, I) {
  const co = Math.cos(o), so = Math.sin(o), cO = Math.cos(O), sO = Math.sin(O), cI = Math.cos(I);
  return [(co * cO - so * sO * cI) * x + (-so * cO - co * sO * cI) * y, (co * sO + so * cO * cI) * x + (-so * sO + co * cO * cI) * y, so * Math.sin(I) * x + co * Math.sin(I) * y];
}
const ORBITS = EL.map(([a, e, I, , w, O]) => Array.from({ length: 145 }, (_, k) => {
  const E = (k / 144) * 2 * Math.PI;
  return toEcliptic(a * (Math.cos(E) - e), a * Math.sqrt(1 - e * e) * Math.sin(E), (w - O) * RAD, O * RAD, I * RAD);
}));

const lightText = (mkm) => {
  const s = mkm / 0.299792458, h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60);
  return h ? `${h} h ${m} min` : `${m} min`;
};

export function mountOrrery(root) {
  root.classList.add("orrery");
  root.innerHTML = `
    <div class="orr-view"><canvas role="img" aria-label="Mappa del Sistema solare visto dall'alto, con i pianeti nella posizione della data scelta"></canvas></div>
    <div class="orr-side">
      <p class="orr-date" aria-live="off"></p>
      <div class="orr-row">
        <button class="btn" data-play type="button">Avvia</button>
        <button class="btn ghost" data-today type="button">Oggi</button>
      </div>
      <fieldset class="seg"><legend>Velocità, per ogni secondo</legend>
        <label><input type="radio" name="spd" value="7"><span>1 settimana</span></label>
        <label><input type="radio" name="spd" value="30.4" checked><span>1 mese</span></label>
        <label><input type="radio" name="spd" value="365.25"><span>1 anno</span></label>
      </fieldset>
      <label class="field">Vai a una data, per esempio quella in cui sei nato
        <input type="date" min="1800-01-01" max="2050-12-31"></label>
      <label class="check"><input type="checkbox" data-real><span>Distanze in scala reale</span></label>
      <div class="orr-pick" role="group" aria-label="Scegli un pianeta">${PLANETS.map((p, i) => (i === 2 ? "" : `<button type="button" data-i="${i}" style="--dot:${p.c[1]}">${p.name}</button>`)).join("")}</div>
      <p class="orr-info" aria-live="polite"></p>
      <p class="orr-since"></p>
    </div>`;
  const $ = (s) => root.querySelector(s), cv = $("canvas"), ctx = cv.getContext("2d");
  const dateEl = $(".orr-date"), input = $("input[type=date]"), playBtn = $("[data-play]");
  let now = Date.now(), playing = false, speed = 30.4, real = 0, realTo = 0, sel = 3, R = 0, W = 0, H = 0, raf = 0, last = 0, seen = false, pts = [], note = "";
  const map = (r) => { const n = r / 30.4; return R * (Math.pow(n, 0.44) * (1 - real) + n * real); };
  const put = ([x, y]) => { const r = Math.hypot(x, y), k = r ? map(r) / r : 0; return [W / 2 + x * k, H / 2 - y * k]; };

  function draw() {
    const d = Math.min(devicePixelRatio || 1, 2);
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, W, H);
    ORBITS.forEach((o, i) => {
      ctx.beginPath();
      o.forEach((p, k) => { const [x, y] = put(p); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.strokeStyle = PLANETS[i].c[1]; ctx.globalAlpha = i === sel ? 0.85 : 0.26; ctx.lineWidth = i === sel ? 1.6 : 1; ctx.stroke();
    });
    ctx.globalAlpha = 1;
    pts = EL.map((_, i) => put(position(i, now)));
    if (sel !== 2) {
      ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.moveTo(...pts[2]); ctx.lineTo(...pts[sel]);
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.2; ctx.stroke(); ctx.setLineDash([]);
    }
    const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 26);
    g.addColorStop(0, "#fff3d6"); g.addColorStop(0.25, "#ffc45c"); g.addColorStop(1, "rgba(255,150,40,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(W / 2, H / 2, real > 0.5 ? 9 : 26, 0, 7); ctx.fill();
    ctx.font = "600 13px 'Instrument Sans', sans-serif"; ctx.textBaseline = "middle";
    pts.forEach(([x, y], i) => {
      const p = PLANETS[i], s = 3.2 + 2.2 * Math.log(p.d / 4000);
      ctx.fillStyle = p.c[1]; ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.fill();
      if (p.ring) { ctx.strokeStyle = p.c[1]; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(x, y, s * 1.9, s * 0.6, -0.4, 0, 7); ctx.stroke(); }
      if (i === sel || (i === 2 && Math.hypot(x - pts[sel][0], y - pts[sel][1]) > 44) || (real < 0.5 && i > 3)) {
        const w = ctx.measureText(p.name).width, near = i === sel && i !== 2 && Math.hypot(x - pts[2][0], y - pts[2][1]) < 70 && pts[2][0] > x, left = near || x + s + 8 + w > W;
        ctx.fillStyle = i === sel ? "#fff" : "rgba(255,255,255,.78)"; ctx.fillText(p.name, left ? x - s - 8 - w : x + s + 8, y);
      }
    });
  }
  function text() {
    dateEl.textContent = new Date(now).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    const p = PLANETS[sel], A = position(sel, now), E = position(2, now), km = Math.hypot(A[0] - E[0], A[1] - E[1], A[2] - E[2]) * AU;
    $(".orr-info").innerHTML = `<strong>${p.name}</strong> è a ${nf(km)} milioni di km dalla Terra. La sua luce ci mette ${lightText(km)} ad arrivare.`;
    const days = (Date.now() - now) / DAY;
    $(".orr-since").textContent = note || (days > 365 ? `Da allora la Terra ha fatto ${nf(days / 365.256, 1)} giri intorno al Sole, Giove ${nf(days / 4331, 1)}, Nettuno ${nf(days / 59800, 2)}.` : "");
  }
  function sync() { input.value = new Date(now).toISOString().slice(0, 10); text(); draw(); }
  let lastText = 0;
  function tick(t) {
    raf = 0;
    const dt = Math.min(60, t - (last || t)); last = t;
    if (playing) {
      now += (dt / 1000) * speed * DAY;
      if (now > MAX) { now = MAX; note = "Fine corsa: dopo il 2050 queste formule perdono precisione."; toggle(false); }
      if (t - lastText > 120) { lastText = t; text(); }
    }
    real += (realTo - real) * (calm ? 1 : 1 - Math.exp(-dt / 260));
    draw();
    if (seen && (playing || Math.abs(realTo - real) > 0.001)) raf = requestAnimationFrame(tick); else last = 0;
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
  function toggle(on) { playing = on; playBtn.textContent = on ? "Ferma" : "Avvia"; if (on) wake(); else sync(); }
  function pick(i) { sel = i; root.querySelectorAll("[data-i]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.i === i))); text(); draw(); }

  playBtn.addEventListener("click", () => { if (!playing) { note = ""; if (now >= MAX) now = Date.now(); } toggle(!playing); });
  $("[data-today]").addEventListener("click", () => { now = Date.now(); note = ""; sync(); });
  root.addEventListener("change", (e) => {
    if (e.target.name === "spd") speed = +e.target.value;
    else if ("real" in e.target.dataset) { realTo = e.target.checked ? 1 : 0; wake(); }
    else if (e.target === input && input.value) { const v = Date.parse(input.value + "T12:00:00Z"); if (v >= MIN && v <= MAX) { now = v; note = ""; playing = false; playBtn.textContent = "Avvia"; text(); draw(); } }
  });
  $(".orr-pick").addEventListener("click", (e) => { const b = e.target.closest("[data-i]"); if (b) pick(+b.dataset.i); });
  cv.addEventListener("click", (e) => {
    const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    const best = pts.map((p, i) => [Math.hypot(p[0] - x, p[1] - y), i]).filter((q) => q[1] !== 2).sort((m, n) => m[0] - n[0])[0];
    if (best && best[0] < 34) pick(best[1]);
  });
  new ResizeObserver(() => {
    W = cv.clientWidth; H = cv.clientHeight; const d = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * d; cv.height = H * d; R = Math.min(W, H) / 2 - 18; draw();
  }).observe(cv);
  let first = true;
  new IntersectionObserver((e) => { seen = e[0].isIntersecting; if (seen && first && !calm) { first = false; toggle(true); } else if (seen) wake(); }, { threshold: 0.35 }).observe(cv);
  pick(3); sync();
}
