// The time of day on a planet. No rendering, so the tests can use it.
// Time runs from 0 to 1 and starts at sunrise. The sun is up for the first DAY of it, and the rest is night.
import { smooth } from './level.js';

export const LENGTH = 720, DAY = .64, MORNING = .16;          // seconds in a full day, share of it with the sun up, and when a first landing happens
const wrap = t => t - Math.floor(t);

// time: where to start. length: seconds in a day. fixed: a time to stay at, for a planet where it never changes.
export function makeClock({ time, length = LENGTH, fixed = null } = {}) {
  return {
    time: wrap(fixed ?? (Number.isFinite(time) ? time : MORNING)),
    step(dt) { if (fixed === null) this.time = wrap(this.time + dt / length); return this.time; },
  };
}
// What the sky is doing at a time of day. day, gold, dusk and night always add up to 1.
// Gold is the low sun, dusk is the violet light once it has set, and both happen again in reverse at sunrise.
// sun and moon are how strongly each one shines, and they are never both on, so one light can play both.
export function skyAt(time) {
  const t = wrap(time), a = Math.PI * (t < DAY ? t / DAY : 1 + (t - DAY) / (1 - DAY)), up = Math.sin(a), day = smooth(.12, .45, up), set = smooth(.12, -.06, up), night = smooth(-.08, -.32, up);
  return { dir: [Math.cos(a), up * .975, up * -.22], up, day, gold: 1 - day - set, dusk: set - night, night, sun: smooth(-.05, .22, up), moon: smooth(-.09, -.3, up) };
}
