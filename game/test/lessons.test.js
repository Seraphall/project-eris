import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GROUPS, LESSONS, evidence, lessonOf, makeLessons, pageOf } from '../src/lessons.js';
import { MOST, makeNotes } from '../src/notes.js';
import { UPGRADES, makeKit, makeStation } from '../src/station/rules.js';
import { nextPart, toolFor } from '../src/station/parts.js';

const PLANETS = ['meadow', 'forest', 'coast', 'ice', 'sky', 'city'], spots = { greenhouse: { x: 1 }, bay: { x: 2 }, pod: { x: 3 }, workshop: { x: 4 } };
function world(more = {}) {
  const kit = makeKit(), station = makeStation(kit, () => 0, null, ['threadgrass', 'thirstbulb']);
  return { hub: false, up: true, panel: '', kit, station, bay: { partner: '', studies: {}, stage: 'wild' }, log: new Set(), spots, friends: [], make: undefined, low: false, charged: false, taught: () => false, helpers: () => [], carrying: () => false, shy: () => null, canPlant: () => station.canPlant('threadgrass'), unhappy: () => false, loose: () => null, ancient: () => false, near: () => null, ...more };
}
const run = (c, save = { notes: {} }, on = () => true) => { const notes = makeNotes(save), learned = []; return { notes, learned, lessons: makeLessons({ notes, on, onLearn: l => learned.push(l.id), facts: evidence(save, PLANETS) }), c }; };

test('every lesson has a page in a group that exists, for every kind of controls', () => {
  assert.equal(new Set(LESSONS.map(l => l.id)).size, LESSONS.length); for (const u of Object.keys(UPGRADES)) assert.ok(lessonOf[u], u);
  for (const l of LESSONS) { assert.ok(GROUPS.includes(l.group), l.id); for (const k of ['touch', 'keys', 'pad']) { const p = pageOf(l.id, k); assert.ok(p.length && p.every(t => typeof t === 'string' && t.length > 10), l.id); } }
});
test('the guide never says who reads or wrote it', () => {
  const words = LESSONS.flatMap(l => [l.title, ...['touch', 'keys', 'pad'].flatMap(k => pageOf(l.id, k)), ...(l.steps || []).map(s => s.text.toString())]).join(' '); assert.doesNotMatch(words, /\b(operators?|pilots?|crew|captain|human|you|your|we|I|nobody|no one|someone)\b/);
});
test('every message that brings a page names one that exists', () => {
  for (const f of ['play.js', 'nature/nature.js', 'garden/view.js', 'mend/view.js']) { const found = [...readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8').matchAll(/learn: '(\w+)'/g)]; assert.ok(found.length, f); for (const [, id] of found) assert.ok(lessonOf[id], id); }
});
test('growing a plant is taught from the first seeds to the bed', () => {
  const c = world(), { lessons, learned } = run(c); assert.equal(lessons.update(.2, c, false), null); c.kit.gain('seeds', 2); let l = lessons.update(.2, c, false); assert.equal(l.id, 'grow'); assert.equal(l.at, spots.greenhouse);
  assert.equal(lessons.update(.2, c, true), null, 'it waits while ERIS is busy'); c.panel = 'greenhouse'; l = lessons.update(.2, c, false); assert.equal(l.in, 'greenhouse'); c.station.plant(0, 'threadgrass'); assert.equal(lessons.update(.2, c, false), null); assert.ok(learned.includes('grow'));
});
test('doing something without help counts, and nothing is taught twice', () => {
  const c = world(), { lessons, notes } = run(c); c.kit.gain('seeds', 9); c.station.plant(0, 'threadgrass'); assert.equal(lessons.update(.2, c, false), null); assert.ok(notes.has('grow'));
  const other = world(); other.kit.gain('seeds', 9); assert.equal(makeLessons({ notes, on: () => true }).update(.2, other, false), null);
});
test('a line that nobody follows goes away for a while, and one that is waved away for good', () => {
  const c = world(), { lessons, notes } = run(c); c.kit.gain('seeds', 2); let t = 0; while (lessons.update(.5, c, false) && t < 100) t += .5; assert.ok(t > 20 && t < 40, String(t)); for (let i = 0; i < 100; i++) lessons.update(1, c, true); assert.equal(lessons.update(.2, c, false).id, 'grow');
  lessons.dismiss(); assert.equal(lessons.update(.2, c, false), null); assert.ok(notes.has('grow'));
});
test('switched off, lessons stay away and the guide still fills', () => {
  const c = world(), { lessons, notes } = run(c, { notes: {} }, () => false); c.kit.gain('seeds', 4); assert.equal(lessons.update(.2, c, false), null); c.station.plant(0, 'threadgrass'); lessons.update(.2, c, false); assert.ok(notes.has('grow'));
});
test('the workbench is taught on the ship only', () => {
  const c = world({ make: 'grips' }); assert.equal(run(c).lessons.update(.2, c, false), null); const ship = world({ hub: true, station: null, bay: null, make: 'grips' }), l = run(ship).lessons.update(.2, ship, false); assert.equal(l.at, spots.workshop); assert.match(l.text, /climbing grips/);
});
test('an older save knows what it has done, and a new one starts from nothing', () => {
  const old = { kit: { upgrades: ['grips'] }, meadow: { deployed: 1, log: ['pump'], friends: ['a'] } }, a = run(world(), old); for (const id of ['move', 'scan', 'base', 'friend', 'grow', 'bay', 'bench', 'grips']) assert.ok(a.notes.has(id), id); assert.ok(!a.notes.has('dive')); assert.equal(a.notes.fresh, 0); assert.deepEqual(a.learned, []);
  assert.deepEqual(run(world()).notes.pages, []);
});
test('messages are kept by place, once each, and survive a save', () => {
  const n = makeNotes({ notes: {} }); n.keep('meadow', 'One friend', 'It ate.'); n.keep('meadow', 'A pump', 'It hums.'); n.keep('meadow', 'Two friends', 'It ate.'); n.keep('ship', 'Locked', '');
  assert.deepEqual(n.said('meadow').map(m => m.t), ['Two friends', 'A pump']); const m = makeNotes({ notes: JSON.parse(JSON.stringify(n.save())) }); assert.deepEqual(m.said('meadow'), n.said('meadow')); m.forget('meadow'); assert.deepEqual(m.said('meadow'), []); assert.equal(m.said('ship').length, 1);
  for (let i = 0; i < MOST + 9; i++) m.keep('ice', 't', 'x' + i); assert.equal(m.said('ice').length, MOST); assert.deepEqual(makeNotes({ notes: { pages: 'no', said: { meadow: [3, null, {}] }, once: {} } }).said('meadow'), []);
});
test('a tip shows once in each game', () => {
  const n = makeNotes({ notes: {} }, () => true); assert.ok(n.tip('hang')); assert.ok(!n.tip('hang')); assert.ok(!makeNotes({}, () => true).tip('hang'), 'an older save goes by the device');
});
test('the tool line names a part that can be had now', () => {
  const kit = makeKit(), station = makeStation(kit, () => 0, null, ['threadgrass', 'thirstbulb']), bed = {}, pump = {}, plant = {}, pod = {}; let pumps = [], can = false;
  const where = { grow: (crop, k) => k >= 0 || can ? [bed] : [plant], friend: () => [], picked: () => [], loose: k => k === 'spring' ? pumps : [], pod: () => [pod] }, next = () => nextPart('meadow', kit, station, where);
  assert.equal(next(), null, 'nothing before the first part'); kit.gain('claw', 2); assert.match(next().text, /Climbing grips: threadgrass fibre, 0 of 4/); assert.deepEqual(next().places(), [plant]); can = true; assert.deepEqual(next().places(), [bed]);
  pumps = [pump]; assert.match(next().text, /bronze spring, 0 of 2/); assert.deepEqual(next().places(), [pump]); for (const [k, n] of Object.entries(UPGRADES.grips.needs)) kit.gain(k, n); assert.match(next().text, /workbench/); assert.deepEqual(next().places(), [pod]);
  kit.craft('grips'); assert.equal(toolFor('meadow', kit), 'light'); assert.equal(toolFor('forest', makeKit()), 'light'); assert.equal(toolFor('forest', { has: () => true }), ''); assert.equal(toolFor('coast', kit), 'emitter');
});
test('a hurt animal or a low battery comes before a lesson that can wait', () => {
  const c = world({ carrying: () => c.arms }), { lessons } = run(c); c.kit.gain('seeds', 2); assert.equal(lessons.update(.2, c, false).id, 'grow'); c.arms = true; assert.equal(lessons.update(.2, c, false).id, 'hurt'); c.arms = false; c.low = true; c.taught = () => true; assert.equal(lessons.update(.2, c, false).id, 'battery'); c.charged = true; assert.equal(lessons.update(.2, c, false).id, 'grow');
});
