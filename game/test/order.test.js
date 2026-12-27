// The six planets need each other's tools. This walks through every order of landings, objectives and crafting.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { UPGRADES } from '../src/station/rules.js';

const FILES = { meadow: 'meadow.js', forest: 'night/forest.js', coast: 'coast/coast.js', ice: 'ice/ice.js', sky: 'sky/sky.js', city: 'city/city.js' }, IDS = Object.keys(FILES), TOOLS = Object.keys(UPGRADES);
// What each planet's file says its three objectives take
const NEEDS = Object.fromEntries(IDS.map(id => { const m = readFileSync(new URL(`../src/${FILES[id]}`, import.meta.url), 'utf8').match(/\bNEEDS = \{([^}]*)\}/); assert.ok(m, id); return [id, [...m[1].matchAll(/(\w+): '(\w*)'/g)].map(q => q[2])]; }));
// Where a tool's parts come from: { on a planet, after its free objective }. The light scanner's lens is on a notched tower in Gloamwold, and the rest of it comes from Sedgemere.
const MAKE = { grips: { at: ['meadow'] }, light: { at: ['meadow', 'forest'], tools: ['grips'] }, emitter: { at: ['coast'] }, heat: { at: ['ice'] }, glider: { at: ['sky'] }, dive: { at: ['city'] } }, FREE = id => NEEDS[id].indexOf('');

test('every planet has one free objective and two that take different tools from other worlds', () => {
  const own = { meadow: 'grips', forest: 'light', coast: 'emitter', ice: 'heat', sky: 'glider', city: 'dive' }, used = {};
  for (const id of IDS) { const n = NEEDS[id]; assert.equal(n.length, 3, id); assert.equal(n.filter(t => !t).length, 1, id); const two = n.filter(Boolean); assert.ok(two[0] !== two[1] && two.every(t => TOOLS.includes(t) && t !== own[id]), id); for (const t of two) used[t] = (used[t] || 0) + 1; }
  for (const t of TOOLS) assert.equal(used[t], 2, t);
});
test('a first visit gives enough ancient parts for the tool of that world', () => {
  for (const [t, part] of [['emitter', 'tongue'], ['heat', 'coil'], ['glider', 'lodestone'], ['dive', 'gasket']]) assert.equal(UPGRADES[t].needs[part], 1, t); assert.equal(UPGRADES.grips.needs.spring + UPGRADES.light.needs.spring, 3, 'the three pumps of Sedgemere');
});
// done: three flags for each planet. been: planets landed on so far. kit: tools
const bit = (id, i) => 1 << IDS.indexOf(id) * 3 + i, healed = (done, id) => (done >> IDS.indexOf(id) * 3 & 7) === 7;
// Everything ERIS can do on a planet without leaving it
function visit(id, done, kit) {
  for (let more = true; more;) { more = false; NEEDS[id].forEach((t, i) => { if (!(done & bit(id, i)) && (!t || kit.has(t))) { done |= bit(id, i); more = true; } }); for (const t of TOOLS) { const m = MAKE[t]; if (!kit.has(t) && m.at.at(-1) === id && m.at.slice(0, -1).every(p => done & bit(p, FREE(p))) && (m.tools || []).every(q => kit.has(q))) { kit = new Set([...kit, t]); more = true; } } }
  return [done, kit];
}
test('in any order: nothing heals before the third landing, the ending takes nine, and nobody gets stuck', () => {
  let now = new Map([['0|', [0, new Set()]]]), first = 0, ending = 0; const seen = new Set(now.keys()), all = [...now.values()];
  for (let n = 1; now.size && n < 40; n++) { const next = new Map(); for (const [done, kit] of now.values()) for (const id of IDS) { const [d, k] = visit(id, done, kit), key = `${d}|${[...k].sort()}`; if (seen.has(key)) continue; seen.add(key); next.set(key, [d, k]); all.push([d, k]); if (!first && IDS.some(p => healed(d, p))) first = n; if (!ending && IDS.every(p => healed(d, p))) ending = n; } now = next; }
  assert.equal(first, 3); assert.equal(ending, 9);
  for (const [done, kit] of all) { let d = done, k = kit; for (let round = 0; round < 6; round++) for (const id of IDS) [d, k] = visit(id, d, k); assert.ok(IDS.every(p => healed(d, p)), `stuck with ${[...kit]}`); }
});
test('objectives left half done, or tools never made, are no dead end either', () => {
  // Any set of finished objectives that an older save can hold, with no tools at all
  for (let done = 0; done < 1 << 18; done += 37) { let d = done, k = new Set(); for (let round = 0; round < 6; round++) for (const id of IDS) [d, k] = visit(id, d, k); assert.equal(d, (1 << 18) - 1, `stuck from ${done}`); }
});
