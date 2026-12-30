import { PLANETS, MOON, applyTheme } from "./planets.js";
import { mountOrrery } from "./orrery.js";
import { mountJump } from "./jump.js";
import { mountTrip } from "./trip.js";
import { mountQuiz } from "./quiz.js";

applyTheme(PLANETS[7]);
for (const [id, planet, mount] of [["salto", PLANETS[3], mountJump], ["orbite", PLANETS[7], mountOrrery], ["viaggio", PLANETS[1], mountTrip], ["quiz", MOON, mountQuiz]]) {
  const el = document.getElementById(id);
  applyTheme(planet, el); mount(el.querySelector(".mount"));
}
if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
