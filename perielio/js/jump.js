// Salto: stessa velocità di stacco ovunque, gravità diversa. Tempi di volo reali.
import { PLANETS, MOON, nf, weightOn } from "./planets.js";

const BODIES = [...PLANETS.slice(0, 3), MOON, ...PLANETS.slice(3)];

export function mountJump(root) {
  root.classList.add("jump");
  root.innerHTML = `
    <div class="jump-ctl">
      <label class="field">Il tuo salto sulla Terra <output data-h></output>
        <input type="range" min="15" max="70" value="45" data-jump></label>
      <label class="field">Il tuo peso <output data-w></output>
        <input type="range" min="30" max="130" value="70" data-kg></label>
      <button class="btn big" type="button" data-go>Salta</button>
    </div>
    <canvas role="img" aria-label="Nove astronauti in fila, uno per ogni mondo, saltano insieme"></canvas>
    <p class="jump-out" aria-live="polite"></p>`;
  const $ = (s) => root.querySelector(s), cv = $("canvas"), ctx = cv.getContext("2d"), out = $(".jump-out");
  let W = 0, H = 0, t0 = 0, t = -1, raf = 0, done = false;
  let kg = 70, cm = 45;
  const v0 = () => Math.sqrt(2 * 9.8 * (cm / 100)), top = (p) => v0() ** 2 / (2 * p.g), fly = (p) => (2 * v0()) / p.g;

  function man(x, y, s, color, squat, air) {
    const u = s * 1.75, q = squat * 0.12 * u; // u: altezza dell'astronauta in px
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.lineWidth = u * 0.1;
    const hip = -u * 0.4 + q, neck = -u * 0.72 + q, k = air ? 0.05 : 0;
    ctx.beginPath();
    ctx.moveTo(-u * 0.06, hip); ctx.lineTo(-u * (0.1 + squat * 0.07), -u * 0.2 + q * 0.4); ctx.lineTo(-u * (0.07 + k), -u * 0.05);
    ctx.moveTo(u * 0.06, hip); ctx.lineTo(u * (0.1 + squat * 0.07), -u * 0.2 + q * 0.4); ctx.lineTo(u * (0.07 + k), -u * 0.05);
    ctx.stroke();
    ctx.lineWidth = u * 0.08;
    const arm = air ? -0.12 : 0.24; // braccia su in volo
    ctx.beginPath(); ctx.moveTo(-u * 0.12, neck + u * 0.05); ctx.lineTo(-u * 0.21, neck + u * arm); ctx.moveTo(u * 0.12, neck + u * 0.05); ctx.lineTo(u * 0.21, neck + u * arm); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(-u * 0.13, neck, u * 0.26, hip - neck + u * 0.05, u * 0.07); ctx.fill();
    ctx.beginPath(); ctx.arc(0, neck - u * 0.12, u * 0.135, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,.62)"; ctx.beginPath(); ctx.roundRect(-u * 0.085, neck - u * 0.18, u * 0.17, u * 0.12, u * 0.05); ctx.fill();
    ctx.restore();
  }
  function draw() {
    const d = Math.min(devicePixelRatio || 1, 2), narrow = W < 720, foot = narrow ? 104 : 66, col = W / BODIES.length, ground = H - foot;
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, W, H);
    const s = Math.min((ground - 34) / (1.75 + (0.7 * 9.8) / 1.6), (col * 0.92) / 0.86);
    ctx.font = "500 12px 'Instrument Sans', sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "bottom";
    for (let m = 1; m * s < ground - 10; m++) {
      ctx.strokeStyle = "rgba(255,255,255,.13)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, ground - m * s); ctx.lineTo(W, ground - m * s); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.7)"; if (!narrow || m > 3) ctx.fillText(`${m} m`, 2, ground - m * s - 2);
    }
    BODIES.forEach((p, i) => {
      const x = col * (i + 0.5), T = fly(p), tt = t - 0.28;
      let y = 0, squat = 0, air = false;
      if (t >= 0) {
        if (tt < 0) squat = Math.sin((Math.min(1, t / 0.28) * Math.PI) / 1.6);
        else if (tt < T) { y = v0() * tt - (p.g * tt * tt) / 2; air = true; }
        else squat = Math.max(0, 1 - (tt - T) / 0.22) * 0.8;
      }
      ctx.fillStyle = p.c[1]; ctx.fillRect(x - col * 0.42, ground, col * 0.84, 4);
      if (t >= 0 && tt > T / 2) {
        const py = ground - (top(p) + 1.75) * s;
        ctx.strokeStyle = p.c[1]; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - col * 0.36, py); ctx.lineTo(x + col * 0.36, py); ctx.stroke();
        ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = `600 ${narrow ? 11 : 14}px 'Instrument Sans', sans-serif`;
        const h = top(p); ctx.fillText(h >= 1 ? `${nf(h, 1)} m` : `${nf(h * 100)} cm`, x, py - 5);
      }
      man(x, ground - y * s, s, p.c[1], squat, air);
      const w = `${nf(weightOn(p, kg))} kg`;
      ctx.fillStyle = "#fff";
      if (narrow) {
        ctx.save(); ctx.translate(x, ground + 14); ctx.rotate(Math.PI / 2); ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.font = "600 12.5px 'Instrument Sans', sans-serif";
        ctx.fillText(p.name, 0, -5); ctx.fillStyle = "rgba(255,255,255,.78)"; ctx.fillText(w, 0, 9); ctx.restore();
      } else {
        ctx.textAlign = "center"; ctx.textBaseline = "top"; ctx.font = "600 15px 'Instrument Sans', sans-serif"; ctx.fillText(p.name, x, ground + 14);
        ctx.fillStyle = "rgba(255,255,255,.78)"; ctx.font = "500 14px 'Instrument Sans', sans-serif"; ctx.fillText(w, x, ground + 35);
      }
      ctx.textBaseline = "bottom"; ctx.textAlign = "left";
    });
  }
  function tick(ts) {
    raf = 0; t = (ts - t0) / 1000;
    draw();
    if (t < fly(MOON) + 0.8) raf = requestAnimationFrame(tick);
    else if (!done) { done = true; out.textContent = `Su Giove sei atterrato dopo ${nf(fly(PLANETS[4]), 2)} secondi. Sulla Luna dopo ${nf(fly(MOON), 1)}, da ${nf(top(MOON), 1)} metri di altezza.`; }
  }
  const labels = () => { $("[data-h]").textContent = `${cm} cm`; $("[data-w]").textContent = `${kg} kg`; };
  $("[data-jump]").addEventListener("input", (e) => { cm = +e.target.value; if (!raf) t = -1; out.textContent = ""; labels(); draw(); });
  $("[data-kg]").addEventListener("input", (e) => { kg = +e.target.value; labels(); draw(); });
  $("[data-go]").addEventListener("click", () => { cancelAnimationFrame(raf); done = false; out.textContent = ""; cv.scrollIntoView({ block: "nearest" }); t0 = performance.now(); raf = requestAnimationFrame(tick); });
  new ResizeObserver(() => { W = cv.clientWidth; H = cv.clientHeight; const d = Math.min(devicePixelRatio || 1, 2); cv.width = W * d; cv.height = H * d; draw(); }).observe(cv);
  labels();
}
