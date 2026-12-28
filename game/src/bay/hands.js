// ERIS's two hands while it treats an animal. Each of them has a place to go to, and gets there like something with weight: it speeds up, slows down, and never jumps. No rendering, so the tests can use it.
// Places are in robot space, see ../moves.js. [right, left]
import { clamp, lerp } from '../level.js';

const REST = [[-.29, .7, .12], [.29, .7, .12]], FLAT = [.1, .14, .1], PACE = 11, HOP = .5, TURN = 12;       // where they hang at first, how a flat hand is curled, how fast they are, how much they lift off on a longer way, and how fast they turn
// The way from a to `to` with speed v, for dt seconds. pace: about 2 / pace seconds until it is there
export function glide(a, v, to, pace, dt) { const d = a - to, q = (v + pace * d) * dt, e = Math.exp(-pace * dt); return [to + (d + q) * e, (v - pace * q) * e]; }

export function makeHands() {
  const one = i => ({ at: [...REST[i]], v: [0, 0, 0], up: [0, 1, 0], curl: [...FLAT], off: 9 }), hands = [one(0), one(1)];
  return {
    hands, reset() { hands.forEach((h, i) => Object.assign(h, one(i))); },
    // goals: { at, up: the way the surface faces there, gap: how far over it, curl, pace }. `off` is how far a hand still is from where it should be
    step(dt, goals) {
      hands.forEach((h, i) => {
        const { at, up, gap = 0, curl = FLAT, pace = PACE } = goals[i], to = at.map((v, k) => v + up[k] * gap), far = Math.hypot(to[0] - h.at[0], to[2] - h.at[2]); h.off = Math.hypot(far, to[1] - h.at[1]); to[1] += clamp(far - .06, 0, .2) * HOP;
        for (const k of [0, 1, 2]) [h.at[k], h.v[k]] = glide(h.at[k], h.v[k], to[k], pace, dt); const q = 1 - Math.exp(-dt * TURN); h.up = h.up.map((v, k) => lerp(v, up[k], q)); h.curl = h.curl.map((v, k) => lerp(v, curl[k], q));
      });
    },
  };
}
