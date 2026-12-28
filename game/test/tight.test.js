// Every model holds together: nothing hangs loose beside what it belongs to, and no two faces lie in one plane and flicker. See shells.js for how that is measured.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { flickers, islands, shells } from './shells.js';

const ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'measureText' ? () => ({ width: 10 }) : /create.*Gradient/.test(k) ? () => ({ addColorStop() {} }) : /ImageData$/.test(k) ? (w, h) => ({ data: new Uint8ClampedArray(4 * w * (h || 1)) }) : () => {}, set: (o, k, v) => (o[k] = v, true) });
globalThis.document ??= { createElement: () => ({ style: {}, getContext: () => ctx, setAttribute() {}, addEventListener() {}, append() {} }), addEventListener() {} }; globalThis.matchMedia ??= () => ({ matches: false });
const names = ['entries', 'meadow', 'night/forest', 'coast/coast', 'sky/sky', 'ice/ice', 'city/city', 'nature/nature', 'areas/areas', 'pod', 'station/greenhouse', 'station/bay', 'station/models', 'ship/parts', 'ship/toys', 'mend/machines'];
const [{ PLANETS }, { meadow }, { forest }, { coast }, { sky }, { ice }, { city }, { enliven }, { extend }, { podModel }, { buildGreenhouse }, { buildBay }, { buildWorkshop }, { THINGS, buildRooms }, { toyModel }, { BROKEN }] = await Promise.all(names.map(f => import(`../src/${f}.js`)));
const GROUND = Object.fromEntries(Object.entries({ meadow, forest, coast, sky, ice, city }).map(([id, p]) => [id, extend(enliven(p))]));

// What is meant to hang in the air or swim apart, and how many loose groups that makes at most
const LOOSE = { threadfin: 20, silverskip: 5, emberfly: 9, beacon: 1, lifter: 2, liftbloom: 9 };       // the two schools, the swarm, the small sun, the light and ring of the lifter, and the bubbles
function loose(name, g, { ground = true, may = 0, flicker = true } = {}) {
  const list = shells(g); assert.ok(list.length, `${name} can't be seen`); const apart = islands(list, ground, .012).slice(1), where = s => [0, 1, 2].map(k => ((s.lo[k] + s.hi[k]) / 2).toFixed(2)).join(' ');
  const out = apart.length > may ? [`${name}: loose at ${apart.slice(0, 4).map(q => `${where(q[0])} (${q[0].colour})`).join(', ')}`] : []; if (flicker) for (const { s, t, area, at } of flickers(list, .0015)) out.push(`${name}: ${s.colour} and ${t.colour} flicker at ${at.map(v => v.toFixed(2)).join(' ')}, ${area.toFixed(4)} m²`); return out;
}
for (const w of PLANETS.filter(q => q.open)) test(`the models of ${w.name} hold together`, () => {
  const wrong = []; for (const e of w.entries) { const m = GROUND[w.id].modelOf(e.id); m.pose?.(1.2, 0, { walked: 0 }); wrong.push(...loose(e.id, m.g, { ground: e.kind !== 'Animal', may: LOOSE[e.id] })); } assert.deepEqual(wrong, []);
});
const made = f => { const g = new T.Group(); f(g); return g; };
test('the base, the ship and what stands in it hold together', () => {
  const wrong = [...loose('pod', made(g => podModel(g)(1, 0))), ...loose('greenhouse', made(buildGreenhouse)), ...loose('workbench', made(g => buildWorkshop(g, [0, 0, 0], 0)))]; for (const w in GROUND) wrong.push(...loose(`bay on ${w}`, made(g => buildBay(g, w)), { may: 1 }));       // the ring over the care table floats
  for (const id of ['listenhorn', 'glasstank', 'planter']) wrong.push(...loose(id, toyModel(id).g)); for (const id in THINGS) if (id !== 'starmap' && id !== 'droppod') wrong.push(...loose(id, made(g => THINGS[id](g))));       // the map is a hologram, and the shut pod has its equipment pressed flat behind the panels
  wrong.push(...loose('ship', made(g => buildRooms(g, g)), { ground: false, flicker: false }));       // its trims meet in the corners, inside the walls
  for (const id in BROKEN) wrong.push(...loose(`${id}, broken`, made(g => BROKEN[id](g)(1.2, 0, .016)), { may: LOOSE[id] })); assert.deepEqual(wrong, []);
});
