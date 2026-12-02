// Steps before an American house leave 1.5 m of the sidewalk free (houses-america.js stoopFit; Bára 2. 12. 2026).
import test from "node:test";
import assert from "node:assert/strict";
import { drawAmerican } from "../app/public/houses-america.js";

// How far before the facade the drawing reaches (cm), for a house with `front` cm of sidewalk before it.
function reach(kind, front) {
  let min = 0;
  const note = (d) => { if (d < min) min = d; };
  const el = () => ({ setAttribute() {}, appendChild() {} });
  drawAmerican(kind, {
    g: el(), el, X: (d) => d, surface: 0, EDGE: 400, seed: 1, wall: "#7d5140", tint: (c) => c, outline: {}, colAxes: () => [60, 160, 260],
    f: { body: 1400, n: 4, storey: 330, base: 165, ground: 495, roofH: 0 }, det: { front: "flat", stoop: true },
    info: { front, atWalk: 1, built: 1960 }, box: (a, b) => note(Math.min(a, b)), poly: (p) => p.forEach(([d]) => note(d)), dot: (d, z, r) => note(d - r), arch: () => {},
  });
  return -min;
}

test("a stoop leaves 1.5 m of a narrow sidewalk free, a wide one keeps its full flight", () => {
  for (const kind of ["brownstone", "porchrow", "framehouse"]) {
    for (const front of [300, 350, 400, 450]) assert.ok(reach(kind, front) <= Math.max(front - 150, 190) + 5, `${kind} at ${front} cm reaches ${reach(kind, front)}`);
    assert.ok(reach(kind, 900) > 290, `${kind}: a wide sidewalk keeps the full flight`);
  }
});
