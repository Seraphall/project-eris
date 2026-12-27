// The gap around the high shelf. Old stepping stones lie sunk in it, and rise only while the light of the light scanner is on them.
// Where the stones are is in level.js. This file moves them, and shows them. The moving part has no rendering in it, so the tests can use it.
import { RISERS, risers } from './level.js';

export const LIGHT = 4.6, RISE = 1.5, LINGER = .5;                // how far the light reaches, seconds for a stone to come all the way up, and how long it stays after the light has left
export function makeRisers() {
  const s = RISERS.map(() => ({ k: 0, late: 0 }));
  return { s, step(dt, body, light) {
    RISERS.forEach((p, i) => {
      const q = s[i], on = light && Math.hypot(p.x - body.x, p.z - body.z) < LIGHT; q.on = on; q.late = on ? LINGER : q.late - dt; q.k = Math.min(1, Math.max(0, q.k + (q.late > 0 ? dt / RISE : -dt / RISE)));
      const e = q.k * q.k * (3 - 2 * q.k); risers[i].y1 = p.low + (p.y - p.low) * e;
    });
  } };
}
