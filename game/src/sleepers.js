// Seeds that wait for one warm day: a ring in the ground that ERIS can wake once it carries the heat core.
// Any planet can have one. Its world calls buildSleepers() and its uses warmUp().
import * as T from 'three';
import ERIS from './eris.js';
import { random, smooth } from './level.js';
import { blade, merge } from './living.js';
import { sound } from './sound.js';

const { mat, add, group, cyl } = ERIS, PI = Math.PI;
// Firstlight, as [geometry, colour, options] like every other plant: a stem that leans toward an open cup
export const FIRSTLIGHT = [
  [merge([[cyl(.014, .02, .5, 5), [0, .25, 0]], ...[0, 1, 2, 3].map(i => [blade(.34, .06), [Math.sin(i * 1.6) * .03, 0, Math.cos(i * 1.6) * .03], [.75, i * 1.6, 0]])]), '#4fa88a', { double: true, rim: .3 }],
  [merge([...Array(7)].map((_, i) => [blade(.24, .085), [Math.sin(i / 7 * PI * 2) * .025, .5, Math.cos(i / 7 * PI * 2) * .025], [.85, i / 7 * PI * 2, 0]])), '#ffb765', { double: true, glow: .75, rim: .3 }],
  [merge([[new T.IcosahedronGeometry(.055, 1), [0, .53, 0]], ...[...Array(5)].map((_, i) => [blade(.17, .05), [0, .52, 0], [.35, i / 5 * PI * 2 + .3, 0]])]), '#ffe9b0', { double: true, glow: 1.1 }],
];
export const firstlight = () => { const g = new T.Group(); for (const [geo, c, o] of FIRSTLIGHT) add(g, geo, mat(c, o)); return g; };

// at: { x, z, r }. height(x, z): the ground. Flowers open one after another, out from the middle.
// look: another flower, as { id, parts, colour }.
export function buildSleepers(scene, at, height, { id = 'firstlight', parts, colour = '#ffb765' } = {}) {
  const rnd = random(77), g = group(scene, [0, 0, 0], 'sleepers'), husks = [], mounds = [], flowers = []; let grown = 0; const glow = mat(colour, { glow: .35, id: 'sleeping' });
  const spots = [...[...Array(9)].map((_, i) => [i / 9 * PI * 2, at.r]), ...[...Array(5)].map((_, i) => [i / 5 * PI * 2 + .4, at.r * .5]), [0, 0]];
  for (const [a, r] of spots) { const x = at.x + Math.sin(a) * r, z = at.z + Math.cos(a) * r, y = height(x, z); mounds.push([cyl(.13, .22, .1, 7), [x, y + .02, z]]); husks.push([new T.OctahedronGeometry(.065, 0), [x, y + .12, z], [0, a, .3], [1, 1.5, 1]]); const f = parts ? new T.Group() : firstlight(); for (const [geo, c, o] of parts || []) add(f, geo, mat(c, o)); f.position.set(x, y + .04, z); f.rotation.y = rnd() * 6.3; f.size = 1 + rnd() * .45; f.late = r / at.r * .45 + rnd() * .1; f.visible = false; g.add(f); flowers.push(f); }
  add(g, merge(mounds), mat('#4a3f45', { rough: 1, rim: .3 })); const seeds = add(g, merge(husks), glow), lamp = new T.PointLight(colour, 0, at.r * 5, 1.6); lamp.position.set(at.x, height(at.x, at.z) + 1, at.z); scene.add(lamp);
  return {
    // The log entry. It can only be scanned as a flower.
    target: { id, x: at.x, y: height(at.x, at.z) + .5, z: at.z, on: false }, settle(on) { grown = on ? 1 : 0; },
    update(dt, t, on) {
      grown = Math.min(1, Math.max(0, grown + (on ? dt / 4.5 : -dt))); this.target.on = grown > .7; seeds.visible = grown < .6; glow.emissiveIntensity = .22 + .12 * Math.sin(t * .8); lamp.intensity = grown * 5;
      for (const f of flowers) { const k = smooth(f.late, f.late + .42, grown); f.visible = k > 0; if (k) { f.scale.setScalar(f.size * k * (1 + .12 * Math.sin(k * PI))); f.rotation.z = Math.sin(t * .9 + f.position.x * 2) * .05; } }
    },
  };
}
// What ERIS can do at the ring: warm it, or find out that it is too cold
export function warmUp(at, y, { isAwake, onWake }, { kit, ui, feel, store }) {
  const spot = { x: at.x, y: y + .4, z: at.z };
  return [
    { text: 'Warm the seeds', only: 'seed-ring', at: spot, r: at.r + 1.6, on: () => kit.has('heat') && !isAwake(), run() { sound.play('ember'); sound.play('sprout', { wait: .7 }); feel('love', 5, 1.2); onWake(); store(); } },
    { text: 'Warm the seeds', move: 'look', only: 'seed-ring-cold', at: { ...spot }, r: at.r + 1.6, on: () => !kit.has('heat') && !isAwake(), run() { sound.play('fizzle', { gain: .4 }); feel('confused', 2.6, .5); ui.tell('Seeds in a ring', 'ERIS cups a seed in both hands. It stirs, and goes still again. It wants a whole day of warmth, and a robot\'s palms are only a little above room temperature.', { sec: 9 }); } },
  ];
}
