// What the compass marks: the base, the places a planet is healed at, hurt animals, and for a while what the goal takes. Nothing shows before ERIS has been near it. No rendering; compass.js draws it.
import { nearest } from './guide.js';
import { bearing } from './compass.js';

export const NEAR = 14, FOUND = 9, HERE = 4, ASKED = 45;       // metres: from how close ERIS finds a place, and a hurt animal, and when it is there already, so that a mark would only spin. Seconds the goal stays marked after a tap.
const EVERY = .25, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// places: { id: { name, x, z } }, with the ids of the planet's meters. saved: the ids that were found before.
// base(): where the base stands, or null. hurt(): the animals that wait for help, [{ id, name, at }].
export function makeWaymarks({ places = {}, saved, base, hurt }) {
  const seen = new Set(Array.isArray(saved) ? saved.filter(id => typeof id === 'string') : []); let list = [], wait = 0, goal = null;
  function look(body, meters, clock) {
    for (const id in places) if (far(places[id], body) < NEAR || meters?.[id] >= .999) seen.add(id);       // one that is done was found, also in a save from before there were marks
    const ill = hurt(); for (const a of ill) if (far(a.at, body) < FOUND) seen.add(a.id); for (const id of seen) if (!Object.hasOwn(places, id) && !ill.some(a => a.id === id)) seen.delete(id);
    if (goal && clock > goal.until) goal = null; const home = base(), to = goal && nearest(goal.places() || [], body);
    return [...Object.keys(places).filter(id => seen.has(id)).map(id => ({ id, kind: 'place', name: places[id].name, at: places[id], done: meters?.[id] >= .999 })), ...(home ? [{ id: 'base', kind: 'base', name: 'Base', at: home }] : []),
      ...ill.filter(a => seen.has(a.id)).map(a => ({ ...a, kind: 'hurt' })), ...(to ? [{ id: 'goal', kind: 'goal', name: 'Goal', at: to }] : [])];
  }
  return {
    // The player asks for the way. places(): whatever is still left to do, asked again as that changes.
    ask(places, clock) { goal = { places, until: clock + ASKED }; wait = 0; },
    // The marks right now, each with its bearing and how far it is. The last ones are drawn on top.
    update(dt, clock, body, meters) { if ((wait -= dt) <= 0) { wait = EVERY; list = look(body, meters, clock); } return list.map(m => ({ ...m, deg: bearing(body, m.at), far: far(m.at, body) })).filter(m => m.far > HERE); },
    save: () => [...seen],
  };
}
