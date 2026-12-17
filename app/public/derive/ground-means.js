// What the ground of a surface looks like on the orthophoto of the cut.
import { inside } from "./geometry.js";

const LOOK_ALONG = 8;
// null (no image, too narrow) or the means of a piece on the orthophoto (rows along the
// street within ±LOOK_ALONG m, its stretch of the cut less 0.25 m at each edge).
export function groundMeans(st, rings, center, normal) {
  if (!st?.G || !st.Y) return null;
  let lo = Infinity, hi = -Infinity;
  for (let t = st.t0; t <= st.t0 + st.nt * st.res; t += 0.1) {
    if (inside(rings, center[0] + normal[0] * t, center[1] + normal[1] * t)) { lo = Math.min(lo, t); hi = Math.max(hi, t); }
  }
  lo += 0.25; hi -= 0.25;
  if (!(hi - lo >= 0.3)) return null;
  const half = st.nu / 2, rows = Math.round(LOOK_ALONG / st.res), m = { G: 0, Y: 0, D: 0, L: 0, LL: 0 };
  let n = 0;
  for (let i = Math.ceil((lo - st.t0) / st.res); i <= Math.floor((hi - st.t0) / st.res); i++) {
    for (let j = Math.max(0, Math.floor(half - rows)); j < Math.min(st.nu, half + rows); j++) {
      const k = j * st.nt + i;
      if (Number.isNaN(st.G[k])) continue;
      m.G += st.G[k]; m.Y += st.Y[k]; m.D += st.D[k]; m.L += st.L[k]; m.LL += st.L[k] * st.L[k]; n++;
    }
  }
  if (!n) return null;
  for (const c of "GYDL") m[c] /= n;
  m.SD = Math.sqrt(Math.max(0, m.LL / n - m.L * m.L)); // how even its brightness is: paving even, dappled shade not
  return m;
}
