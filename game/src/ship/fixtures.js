// The three old fixtures aboard that no longer work, and the planter. Each fixture takes the last spare ancient part of one kind. They are only there for
// enjoyment, and nothing else on the ship needs them, but scanning and mending all of them is part of the ship's own 100%, see ../complete.js. No rendering, so rooms.js and the tests can use it.
// Names and texts are first drafts for Koji to change. None of them may say who used these things before.
import { ITEMS, UPGRADES } from '../station/rules.js';

// entry: its place in the ship's log, in ../entries.js. The planter has one as well, called 'planter'.
export const FIXTURES = {
  horn: { entry: 'listenhorn', part: 'tongue', name: 'Listening horn', x: -13.6, z: -23.4, yaw: 1.05, y: 1.2, r: 2.1,
    broken: 'It is shaped like one of Stillsound\'s call horns, but the bowl is turned inward, for listening. The bronze tongue behind it is gone.',
    fixed: 'The new tongue swings once and settles. Something faint comes out of the horn: wind, and a call from far away. It knows every world that ERIS has been to.' },
  window: { entry: 'frostwindow', part: 'coil', name: 'Frost window', x: 9.2, z: -17.25, y: 1.2, r: 2.2,
    broken: 'There is an old cooling unit under this pane, and scratches of frost flowers in its casing. The coil is gone. Hoarfell\'s chill stacks have the same kind.',
    fixed: 'The coil ticks as it cools. White needles start to creep across the pane, from the bottom up.' },
  tank: { entry: 'glasstank', part: 'gasket', name: 'Glass tank', x: -2.24, z: -13.66, y: 1.1, r: 2,
    broken: 'A tall glass tank with a dry bottom. Water would run straight out again, because the seal round its foot is gone. Fathomstead\'s sluices have gaskets of this size.',
    fixed: 'The gasket fits. The pump under the tank coughs twice, and then the water starts to rise.' },
};
export const PLANTER = { name: 'Planter', x: 2.24, z: -13.66, y: 1.1, r: 2 }, WIDE = .62;       // WIDE: half the width of the tank and of the planter
// The pane that frosts over. It fills the gap between two bars of the pod bay's long window. wall: where the wall under it is
export const PANE = { x: 9.2, z: -16.75, wall: -17, w: 2.33, y0: 1, y1: 2.75 };
// The fish that turn up in the tank once they are in the log: which world each lives on, how many, how long they are in there, in metres,
// and whether the model is a whole school, of which each one here is a single fish
export const FISH = { silverskip: ['coast', 4, .2, true], glassfin: ['ice', 3, .2], threadfin: ['city', 8, .1, true], drifteel: ['city', 1, .46], dripnewt: ['sky', 1, .22] };

// How many of them work, going by a save
export const fixedIn = save => { const a = save?.ship?.fixed; return Object.keys(FIXTURES).filter(id => Array.isArray(a) && a.includes(id)).length; };

// saved: what the ship's part of the save has as `fixed`
export function makeFixtures(saved, kit) {
  const done = new Set((Array.isArray(saved) ? saved : []).filter(id => Object.hasOwn(FIXTURES, id)));
  const f = {
    done: id => done.has(id), save: () => [...done], can: id => !done.has(id) && kit.spare(FIXTURES[id].part) > 0,
    mend(id) { if (!f.can(id)) return false; kit.bag[FIXTURES[id].part]--; done.add(id); return true; },
    // What a look at a broken one says. A part that a tool still needs stays in the satchel.
    look(id) { const { part, broken } = FIXTURES[id], tool = Object.values(UPGRADES).find(u => u.needs[part]); return kit.bag[part] > 0 && !f.can(id) ? `${broken} ERIS carries a ${ITEMS[part].name.toLowerCase()}, but the ${tool.name.toLowerCase()} still needs it.` : broken; },
  };
  return f;
}
