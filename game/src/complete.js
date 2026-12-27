// When is a planet at 100%? It is healed, everything in its log is scanned, its broken machine is mended, and every animal that can be befriended is a friend.
// Works from a save alone, with no rendering. Healing a planet and the ending of the game never ask for this.
// The ship has a 100% of its own: everything aboard is scanned, and the three old fixtures are mended.
// The first two hurt animals of a planet become friends once they are well, and count as such. The ones that keep turning up after them, behaviour studies and partners' gear don't count.
import { PLANETS, SHIP } from './entries.js';
import { NURSED, nursedIn } from './bay/hurts.js';
import { HERDS } from './herds.js';
import { health } from './save.js';
import { isMended } from './mend/rules.js';
import { FIXTURES, fixedIn } from './ship/fixtures.js';

const list = a => Array.isArray(a) ? a : [], sum = o => Object.values(o).reduce((a, b) => a + b, 0);
// How far one planet is: { healed, scanned: [n, all], mended, friends: [n, all], share, done }. share goes from 0 to 1, a third for each part (the machine counts as one
// more thing in the log), and is only 1 when done.
export function progressOf(save, id) {
  const p = PLANETS.find(p => p.id === id), part = save?.[id], log = new Set(list(part?.log)), met = new Set(list(part?.friends)), herds = HERDS[id];
  const healed = !!p.healed(part), scanned = [p.entries.filter(e => log.has(e.id)).length, p.entries.length], friends = [Object.entries(herds).reduce((n, [k, all]) => n + Array.from({ length: all }, (_, i) => k + i).filter(key => met.has(key)).length, 0) + nursedIn(part), sum(herds) + NURSED];
  const mended = isMended(save, id), done = healed && mended && scanned[0] === scanned[1] && friends[0] === friends[1];
  return { healed, scanned, mended, friends, done, share: done ? 1 : Math.min(.99, ((healed ? 1 : health(save, id)) + (scanned[0] + mended) / (scanned[1] + 1) + friends[0] / friends[1]) / 3) };
}
export const complete = (save, id) => progressOf(save, id).done;
// How far the ship is: { scanned: [n, all], mended: [n, all], share, done }. Every scan and every fixture counts the same.
export function shipOf(save) {
  const log = new Set(list(save?.ship?.log)), scanned = [SHIP.filter(e => log.has(e.id)).length, SHIP.length], mended = [fixedIn(save), Object.keys(FIXTURES).length], n = scanned[0] + mended[0], all = scanned[1] + mended[1];
  return { scanned, mended, done: n === all, share: n / all };
}
// All six worlds and the ship, for the extra ending
export const allComplete = save => PLANETS.every(p => complete(save, p.id)) && shipOf(save).done;
export const percent = share => `${Math.floor(share * 100 + 1e-9)}%`;
