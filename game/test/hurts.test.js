// The hurt animals: treating them by hand, and the ones that keep turning up
import test from 'node:test';
import assert from 'node:assert/strict';
import { PLANETS, byId } from '../src/entries.js';
import { HERDS } from '../src/herds.js';
import { BEATS, makeCare } from '../src/bay/care.js';
import { PATIENTS, SOON, TROUBLES, WAIT, makeTurns, nursedIn } from '../src/bay/hurts.js';
import { makeBay } from '../src/bay/rules.js';
import { ITEMS, cropsOf, makeKit } from '../src/station/rules.js';

const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647, ALL = Object.entries(TROUBLES).flatMap(([here, list]) => [PATIENTS[here], ...list].map(t => [here, t])), DT = 1 / 30;
// Plays one treatment the way somebody does who has understood it. late: seconds behind what they see. Returns { sec, sore }
function play(c, late = .2) {
  let sec = 0, sore = 0, wait = 0, down = false; const seen = [];
  while (!c.done && sec < 120) {
    seen.push({ calm: c.calm, near: c.near, p: c.p, zone: c.zone, mine: c.mine, boom: c.boom }); const s = seen[Math.max(0, seen.length - 1 - Math.round(late / DT))]; wait += DT; let want = false;
    if (c.sore > 0) wait = 0; else if (c.kind === 'hold') want = s.p < s.zone - .02; else if (c.kind === 'beat') want = !!s.calm && !!c.calm && wait > .3; else if (c.kind === 'cover') want = s.near < 1.2 && s.near > 0; else if (c.kind === 'creep') want = !!s.calm;
    else if (c.kind === 'echo') { if (!c.mine) wait = 0; else want = !down && wait >= (c.lit ? BEATS[c.step][c.lit - 1] : .4) + .05; } else if (wait > .4) { wait = 0; c.touch(c.kind === 'place' ? c.options.indexOf(c.want) : c.order.find(i => !c.gone[i])); }
    if (want && !down && (c.kind === 'beat' || c.kind === 'echo')) wait = 0; down = want; c.update(DT, want); if (c.take().includes('ouch')) sore++; sec += DT;
  }
  return { sec, sore };
}

test('every trouble belongs to an animal of its planet, and has everything it needs', () => {
  for (const { id: here, entries } of PLANETS) {
    const list = TROUBLES[here], crops = cropsOf(entries); assert.equal(list.length, 4, here); assert.equal(list.filter(t => t.bay).length, 2, here); assert.ok(!list[0].bay, 'the first one is treated on the spot'); assert.equal(new Set(list.map(t => t.id)).size, 4);
    assert.deepEqual(list.filter(t => t.bay).map(t => t.plant).sort(), [...crops].sort(), `${here}: both plants are good for something`);
    for (const t of [...list, PATIENTS[here]]) {
      const name = `${here} ${t.id}`; assert.ok(entries.some(e => e.id === t.animal && e.kind === 'Animal'), name); assert.ok(t.look && t.better && t.button, name); if (t.bay) { assert.ok(t.found && t.free, name); assert.ok(crops.includes(t.plant) && ITEMS[`remedy_${t.plant}`], name); }
      for (const k of ['look', 'better', 'found', 'free', 'calm', 'stir', 'low', 'high']) if (t[k]) assert.ok(!/[\u2013\u2014]/.test(t[k]), name); if (t.care.kind === 'stroke') assert.ok(t.spots.length > 1 && t.style, name); if (t.care.kind === 'hold') assert.ok(t.low && t.high, name); if (['beat', 'creep'].includes(t.care.kind)) assert.ok(t.calm && t.stir, name);
    }
    for (const t of list) assert.ok(HERDS[here][t.animal] > 0, `${t.id}: a wild one of its kind can become a friend`);
  }
});
test('every hurt animal can be treated without hurting it, in a short time', () => {
  for (const [here, t] of ALL) for (let i = 1; i < 25; i++) { const r = play(makeCare(t, seeded(i * 97))); assert.ok(r.sec < 60, `${here} ${t.id} took ${r.sec}`); assert.equal(r.sore, 0, `${here} ${t.id}, try ${i}`); }
});
test('doing it wrong makes it flinch and starts that step again, and nothing gets worse', () => {
  for (const [here, t] of ALL) {
    const c = makeCare(t, seeded(5)), name = `${here} ${t.id}`; let sore = 0; for (let k = 0; k < 40 / DT && !sore; k++) { if (c.touch) c.touch(c.kind === 'place' ? c.options.findIndex(o => o !== c.want) : c.kind === 'stroke' && c.keep.includes(true) ? c.keep.indexOf(true) : c.order.at(-1)); c.update(DT, c.kind === 'echo' ? !!c.mine && k % 4 < 2 : c.kind === 'beat' ? k % 20 < 10 : true); sore = c.take().filter(e => e === 'ouch').length; }
    assert.ok(sore, `${name} never minds`); assert.equal(c.fill, 0, name); assert.ok(!c.done); const { step } = c; for (let k = 0; k < 60; k++) c.update(DT, true); assert.ok(c.step >= step, name); assert.ok(c.kind === 'hold' || c.kind === 'stroke' || !c.down, `${name}: a button that was never let go counts again`); c.update(DT, false); assert.ok(play(c).sec < 80, `${name} can still be treated`);
  }
});
test('a finger that slides over the wrong place does no harm', () => { const c = makeCare(TROUBLES.city.find(t => t.id === 'weed'), seeded(3)); c.touch(c.keep.indexOf(true), true); assert.ok(!c.take().includes('ouch')); c.touch(c.keep.indexOf(true)); assert.ok(c.take().includes('ouch')); });

const places = Array.from({ length: 6 }, (_, i) => ({ x: i, y: 0, z: i * 2 })), turns = (more = {}) => makeTurns({ here: 'meadow', now: () => 0, ready: () => true, places: () => places, random: seeded(11), ...more });
test('hurt animals keep turning up, one at a time, never the same trouble or place twice in a row', () => {
  const t = turns(), seen = new Set(); let last = null, first = 0; while (!t.update(1)) first++; assert.ok(first <= SOON);
  for (let n = 0; n < 40; n++) { const c = t.case; assert.ok(c); assert.equal(t.update(9999), null, 'one at a time, and it waits'); assert.equal(t.case, c); if (last) { assert.notEqual(c.trouble.id, last.trouble.id); assert.notDeepEqual(c.place, last.place); } last = c; seen.add(c.trouble.id); t.done(); assert.equal(t.update(WAIT - 5), null, 'a while of peace'); assert.ok(t.update(10)); }
  assert.equal(seen.size, 4); assert.equal(t.count, 40);
});
test('none turns up before the first two are well, and fewer do on a healed planet', () => {
  assert.equal(turns({ ready: () => false }).update(99999), null); const t = turns({ healed: () => true }); while (!t.update(10)); t.done(); assert.equal(t.update(WAIT + 10), null); assert.ok(t.update(WAIT));
  assert.equal(turns({ living: () => false }).update(9999), null); assert.equal(turns({ places: () => [] }).update(9999), null);
});
test('a hurt animal is still there after loading, and a damaged save does no harm', () => {
  const a = turns(); a.update(99); const b = turns({ saved: JSON.parse(JSON.stringify(a.save())) }); assert.equal(b.case.trouble, a.case.trouble); assert.deepEqual(b.case.place, a.case.place); for (const saved of [null, 5, [], { case: { trouble: 'no', place: places[0], stage: 'wild' } }, { case: { trouble: 'grate', place: { x: 'a' }, stage: 'wild' } }, { left: 'x', n: -3, at: {} }]) { const c = turns({ saved }); assert.equal(c.case, null); assert.equal(c.count, 0); assert.ok(c.update(WAIT)); }
});
const bayOf = (saved, kit = makeKit(), now = () => 0) => makeBay({ here: 'meadow', kit, now, helpers: [], saved, places: () => places, random: seeded(4) });
test('the first two count, the others don\'t', () => {
  const bay = bayOf(); assert.equal(nursedIn({ bay: bay.save() }), 0); assert.equal(bay.nurse('first').key, 'first'); assert.equal(bay.nurse('first'), null); assert.equal(nursedIn({ bay: bay.save() }), 1); assert.ok(bay.tended);
  const old = bayOf({ stage: 'free' }); assert.equal(nursedIn({ bay: old.save() }), 1, 'a bay animal from an older save is a friend'); old.nurse('first'); assert.ok(old.turns.update(999)); assert.equal(nursedIn({ bay: old.save() }), 2);
});
test('a later patient uses the same table, and either its own remedy or the rare one', () => {
  for (let i = 1; i < 30; i++) {
    let t = 0; const kit = makeKit(), bay = makeBay({ here: 'meadow', kit, now: () => t, helpers: [], saved: { stage: 'free', spot: 'free' }, places: () => places, random: seeded(i * 31) }); bay.turns.update(999); const { trouble } = bay.turns.case;
    if (!trouble.bay) { assert.equal(bay.case.key, 'patient'); assert.equal(bay.nurse('turn').trouble, trouble); } else { assert.equal(bay.patient.id, trouble.animal); assert.equal(bay.nurse('turn'), null); assert.ok(bay.lay() && bay.tend() && !bay.give()); kit.gain(i % 2 ? 'remedy_meadow' : `remedy_${trouble.plant}`, 1); assert.ok(bay.give()); t = 999; assert.equal(bay.release().trouble, trouble); }
    assert.equal(bay.turns.case, null); assert.equal(bay.nursed, 3); assert.equal(byId[trouble.animal].kind, 'Animal');
  }
});
