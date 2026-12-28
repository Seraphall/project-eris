// Nothing in an ecodome may touch anything else in there, or the glass. This measures the models themselves, where domes.js puts them, while the animals walk and fly.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';

globalThis.matchMedia ??= () => ({ matches: false });       // asked for as soon as these files load
const every = globalThis.setInterval; globalThis.setInterval = (...a) => every(...a).unref();       // the sound's timer would keep the test from ending
const [{ PLANETS }, { meadow }, { forest }, { coast }, { sky }, { city }, { ice }, { enliven }, { extend }, { FLOOR, makeGarden }, { DOMES }, { VALLEY }] = await Promise.all(['entries', 'meadow', 'night/forest', 'coast/coast', 'sky/sky', 'city/city', 'ice/ice', 'nature/nature', 'areas/areas', 'dome', 'domes', 'level'].map(f => import(`../src/${f}.js`)));
const GROUND = Object.fromEntries(Object.entries({ meadow, forest, coast, sky, ice, city }).map(([id, p]) => [id, extend(enliven(p))])), R = VALLEY.dome.r, CELL = .05;
const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), p = new T.Vector3(), M = new T.Matrix4();
// Every small cell of the dome that a thing's surface goes through, and how close it comes to the glass
function cells(spot) {
  const out = new Set(); let far = 0; spot.updateWorldMatrix(true, true); spot.traverseVisible(m => {
    const v = m.isMesh && m.geometry.attributes.position; if (!v) return; const ix = m.geometry.index, n = ix ? ix.count : v.count, get = (o, i) => o.fromBufferAttribute(v, ix ? ix.getX(i) : i).applyMatrix4(M);
    for (let q = 0; q < (m.isInstancedMesh ? m.count : 1); q++) { if (m.isInstancedMesh) { m.getMatrixAt(q, M); M.premultiply(m.matrixWorld); } else M.copy(m.matrixWorld);
      for (let i = 0; i + 2 < n; i += 3) { get(a, i); get(b, i + 1); get(c, i + 2); const k = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / CELL));
        for (let u = 0; u <= k; u++) for (let w = 0; w <= k - u; w++) { p.set(0, 0, 0).addScaledVector(a, u / k).addScaledVector(b, w / k).addScaledVector(c, 1 - (u + w) / k); assert.ok(Number.isFinite(p.x + p.y + p.z), `${spot.name} has a pose that isn't a number`); if (p.y < .04) continue; far = Math.max(far, Math.hypot(p.x, p.z, p.y + FLOOR - .32)); out.add(`${Math.floor(p.x / CELL)},${Math.floor(p.y / CELL)},${Math.floor(p.z / CELL)}`); } } }
  }); return { out, far };
}
for (const w of PLANETS.filter(q => q.open)) test(`nothing overlaps in ${w.name}'s ecodome`, () => {
  assert.deepEqual(Object.keys(DOMES[w.id]).sort(), w.entries.map(e => e.id).sort(), 'every entry has a place'); const { dome, modelOf } = GROUND[w.id], garden = makeGarden(new T.Group(), R, { ...dome, modelOf }); garden.settle(w.entries.map(e => e.id));
  const taken = new Map(), clash = new Set(), glass = R - .13, look = (id, map) => { const { out, far } = cells(garden.items[id].spot); assert.ok(out.size, `${id} can't be seen`); if (far > glass) clash.add(`${id} and the glass`); for (const k of out) { const other = map.get(k) || taken.get(k); if (other && other !== id) clash.add(`${other} and ${id}`); map.set(k, id); } };
  garden.update(.05, 0); const moves = garden.here.filter(id => garden.items[id].move.walk || garden.items[id].move.fly); for (const id of garden.here) if (!moves.includes(id)) look(id, taken);
  for (let i = 1; i <= 60; i++) { for (let k = 0; k < 9; k++) garden.update(.1, i * .9 - .8 + k * .1); const now = new Map(); for (const id of moves) look(id, now); }
  assert.deepEqual([...clash], []);
});
