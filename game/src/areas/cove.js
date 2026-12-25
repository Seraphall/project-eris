// The cove no horn can reach, east of Stillsound's beaches: cliffs on every side, and a tunnel under the sea as the only way in. Where everything stands, and how its bells are weighed. No rendering.
// The tunnel takes a dive seal. The light scanner shows how heavy each bell is, though somebody patient could find out with the scale itself.
import { nicheSolid } from '../station/places.js';
import { box, carve, cyl, gap, plain } from './area.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const COVE = {
  id: 'cove', x: 84, z: -6, y: 1.4, r: 14, wall: 17, edge: 41, half: 2.1, skirt: [13, 8.5], pass: [[77, -40, -6], [80, -31, -5.4], [83, -22, -5], [84, -14, -4.6]],
  floor: (x, z, y) => y - 6 * smooth(2.5, -8, z - COVE.z),       // a beach in the south that runs down into deep water, gently enough to walk out of it
};
export const LINES = { x: [60, 110, 46] };                          // extra lines for the ground mesh, see makeGround
export const ARCH = { x: 82.4, z: -23.4, y: 0, yaw: -.3, under: -1.9 };       // rock over the tunnel, down to below the waves
const spot = (lx, lz, y) => ({ x: COVE.x + lx, z: COVE.z + lz, y });
export const SCALE = { ...spot(0, 6.4, COVE.y), arm: 4.1, high: 5.6 };
export const LEDGES = [[3.6, 11.2, 2.6, 1.7], [7, 10.6, 3.6, 3.4]];  // two steps up to the last bell: x, z, how wide, how high
// Every bell has a post of its own, and a weight that is written on it
export const BELLS = [{ ...spot(-8.6, 6, 0), n: 5 }, { ...spot(9.4, 4.6, 0), n: 2 }, { ...spot(-6.4, -6.6, 0), n: 7 }, { ...spot(7.4, -7.4, 0), n: 1 }, { ...spot(7.3, 10.8, COVE.y + 3.4), n: 3 }];
for (const b of BELLS.slice(0, 4)) b.y = COVE.floor(b.x, b.z, COVE.y);
export const NOTE = { ...spot(-3.6, 12.4, COVE.y), yaw: Math.PI };

export const coveSolids = [
  box('covearch', ARCH, 0, 0, 14, 7, ARCH.under, 26), cyl('quietscale', SCALE, 0, 0, .7, -1, 6.4),
  ...LEDGES.map(([x, z, w, h]) => box('coveledge', { ...spot(x, z, COVE.y), yaw: 0 }, 0, 0, w, 2.6, -1, h, { grab: true })),
  ...BELLS.map(b => cyl('bellpost', b, 0, 0, .34, -.6, 2.5)), nicheSolid(NOTE),
  ...[[-11.5, 1, 1.3], [11.8, -1.5, 1.2], [-10, -9.5, 1.5], [2.5, -9.5, 1]].map(([x, z, r]) => { const p = spot(x, z, 0); p.y = COVE.floor(p.x, p.z, COVE.y); return cyl('coverock', p, 0, 0, r, -1, r * 1.1); }),
];
export const shapeCove = (h, x, z) => {
  const [a] = COVE.pass, far = Math.hypot(x - a[0], z - a[1]); h = carve(h, x, z, COVE);
  return z < -27 && far < 9 ? Math.min(h, h + (a[2] - h) * smooth(9, 4, far)) : h;       // open water in front of the tunnel
};
export const offCove = (x, z) => gap(COVE, x, z) > COVE.r + 8;

// Where a bell can hang: 0 on its own post, 1 on the left arm, 2 on the right one
export function makeBells(saved) {
  const o = plain(saved), at = Array.isArray(o.at) ? o.at : [], s = {
    at: BELLS.map((_, i) => at[i] === 1 || at[i] === 2 ? at[i] : 0), done: !!o.done,
    save: () => ({ at: [...s.at], done: s.done }),
    side: k => BELLS.reduce((n, b, i) => n + (s.at[i] === k ? b.n : 0), 0), get lean() { return s.side(2) - s.side(1); },
    move(i) { if (s.done) return false; s.at[i] = (s.at[i] + 1) % 3; return s.done = !s.at.includes(0) && !s.lean; },
  };
  if (!s.at.includes(0) && !s.lean) s.done = true; else if (s.done) s.at = [1, 2, 2, 1, 1]; return s;
}
