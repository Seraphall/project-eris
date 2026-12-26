// The film before a new game: a world as it was, what the ancients left running on it, the other worlds as they are now, and the ship.
// It ends inside the charging bay, on the exact picture that ERIS's waking up starts from (wake() in ship/ship.js), so there is no cut between the two.
// This file has the times, the words and the camera's way. space.js draws it, main.js puts it before the first moments aboard. No rendering here, so the tests can read it.
import { clamp, lerp, smooth } from './level.js';
import { FLOOR, SPOTS } from './ship/rooms.js';

// In seconds. The music for it, `intro` in music/scores.js, has bars of 3 1/3 seconds: the machines come on after one, the cuts are after four and six.
export const WORLDS = 13.3, SHIP = 20, BAY = 25.2, END = 31.2;
const LIT = [3.7, 7], DRY = [7.6, 12.6], DIP = .35;

// Like all text about the ship, these never say who is aboard, or whether anyone is
export const LINES = [
  [1.1, 4.9, 'Six worlds share one star.'],
  [5.5, 8.7, 'An ancient civilization settled all of them.'],
  [9.2, 12.9, 'The people are gone. Their machines are still running.'],
  [14.1, 19.4, 'Every world is damaged, each in its own way.'],
  [20.8, 24.6, 'One ship is in orbit.'],
  [26, 29.8, 'On board, ERIS is charged and ready.'],
];
export const lineAt = t => LINES.find(([from, to]) => t >= from && t < to)?.[2] || '';
export const CUES = [[LIT[0], 'windup', { gain: .7, pitch: .7 }], [LIT[0] + 1.6, 'windup', { gain: .5, pitch: .55 }], [DRY[0] + .3, 'winddown', { gain: .6, pitch: .6 }], [WORLDS + .1, 'swoosh', { pitch: .5, gain: .8 }], [BAY + 2.6, 'swoosh', { pitch: .7, gain: .5 }]];

// The first world: how much of what the ancients built is switched on, and how healthy it is. Both 0 to 1.
export const lit = t => clamp((t - LIT[0]) / (LIT[1] - LIT[0])), health = t => 1 - clamp((t - DRY[0]) / (DRY[1] - DRY[0]));
// How black the screen is: it opens from black and dips at each cut
export const dark = t => Math.max(1 - smooth(.1, 1.8, t), ...[WORLDS, SHIP, BAY].map(c => 1 - smooth(0, DIP, Math.abs(t - c))));
// How close the ship sounds
export const hum = t => smooth(SHIP, SHIP + 2, t) * lerp(.35, .8, smooth(BAY, END, t));

const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
// Through four points, slowly at both ends if k is eased
const curve = ([a, b, c, d], k) => mix(mix(mix(a, b, k), mix(b, c, k), k), mix(mix(b, c, k), mix(c, d, k), k), k);
export const FACE = [SPOTS.cradle.x, FLOOR + .72, SPOTS.cradle.z];       // where ERIS sits and charges

// Where the camera is, what it looks at and how wide it sees. world: { at, r } of the first world. tall: an upright screen. to: the picture to end on, { eye, look, fov }.
export function shot(t, { world, tall, to }) {
  if (t < WORLDS) {       // round the first world, coming closer
    const k = t / WORLDS, a = lerp(.35, -.35, k), far = world.r * lerp(3.5, 2.75, smooth(0, 1, k)); const [x, y, z] = world.at;
    return { eye: [x + Math.sin(a) * far + far * .25, y + far * lerp(.3, .12, k), z - Math.cos(a) * far], look: [x, y - (tall ? 34 : 8), z], fov: tall ? 64 : 40 };
  }
  if (t < SHIP) {       // along the row of the others
    const k = (t - WORLDS) / (SHIP - WORLDS); return { eye: mix([-330, 120, 210], [-1130, 40, 250], k), look: mix([-1500, -10, 560], [-2600, 10, 540], k), fov: tall ? 56 : 42 };
  }
  if (t < BAY) {       // the ship, in front of the first world
    const k = (t - SHIP) / (BAY - SHIP); return { eye: mix([52, 25, -132], [40, 19, -104], k), look: mix([-3, tall ? -5 : 1, -26], [-1, tall ? -3 : 2, -30], k), fov: tall ? 50 : 34 };
  }
  // In through the window of the charging bay, and round to ERIS
  const u = (t - BAY) / (END - BAY), k = smooth(0, 1, u); return { eye: curve([[-19, 9.5, -39], [-10, 6, -33.4], [-3.4, 5.3, -33.6], to.eye], k), look: mix(FACE, to.look, smooth(.5, 1, u)), fov: lerp(tall ? 54 : 40, to.fov, k) };
}
