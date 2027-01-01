// Gear for partners: one piece for each animal that can come along, made at the workbench on the ship. It makes a partner better at its skill, and the animal wears it.
// None of it is needed for anything, and it doesn't count toward 100%. No rendering; wear.js has the models. Names and texts are first drafts for Koji to change.
import { HELPERS, ITEMS } from '../station/rules.js';
import { SKILL } from './rules.js';
import { firstOf } from './hurts.js';

export const GEAR = {
  track: { name: 'Bell collar', part: 'spring', text: 'Finds things from further away.' },
  dig: { name: 'Claw caps', part: 'spring', text: 'Digs up rare seeds more often.' },
  fetch: { name: 'Light harness', part: 'lodestone', text: 'Brings back twice as much from one trip.' },
  calm: { name: 'Weighted blanket', part: 'lodestone', text: 'Keeps shy animals calm in a wider circle.' },
};
// Where each partner lives, and something that grows there, which its gear is made of as well
export const HOMES = {
  meadow: { gives: 'fibre', of: ['dewback', 'skitter', 'petalwing', 'tuftling'] }, forest: { gives: 'powder', of: ['moonhart', 'glintmole', 'duskwing', 'capling'] }, coast: { gives: 'cane', of: ['knockshell', 'dunepip', 'lullseal', 'thrumble'] },
  ice: { gives: 'wax', of: ['pipfox', 'mosshare', 'cinderwing', 'mufflox'] }, sky: { gives: 'silk', of: ['rootpup', 'anchorback', 'ribbonray', 'puffkit'] }, city: { gives: 'rubber', of: ['sillmarten', 'tilecrab', 'rillotter', 'lamplet'] },
};
const SOME = 2, homeOf = id => Object.keys(HOMES).find(p => HOMES[p].of.includes(id));
export const PARTNERS = Object.values(HOMES).flatMap(h => h.of);
export const gearOf = id => GEAR[SKILL[id]];
export const needsOf = id => ({ [gearOf(id).part]: 1, [HOMES[homeOf(id)].gives]: SOME });
export const titleOf = id => `${gearOf(id).name} for the ${HELPERS[id].name.toLowerCase()}`;
// How much better a skill gets. Each adds to what a finished study gives.
export const BETTER = { seek: 35, rare: .5, calm: 5 };       // metres a tracker smells further, the share of mounds with a rare seed, and metres a calmer reaches further

// Only what no tool needs any more can go into gear, so it never holds up an upgrade
export const canMake = (kit, id) => !kit.gear.has(id) && Object.entries(needsOf(id)).every(([k, n]) => kit.spare(k) >= n);
export function makeGear(kit, id) { if (!PARTNERS.includes(id) || !canMake(kit, id)) return false; for (const [k, n] of Object.entries(needsOf(id))) kit.bag[k] -= n; kit.gear.add(id); return true; }
// Shows or hides gear that has been made. That only changes how the animal looks: what the gear does stays on.
export const showGear = (kit, id, on) => { if (kit.gear.has(id)) kit.plain[on ? 'delete' : 'add'](id); };
// Who has been befriended, on any planet. save: the whole save
export const met = save => PARTNERS.filter(id => { const home = homeOf(id), list = save?.[home]?.friends; return firstOf(home).animal === id && save?.[home]?.bay?.spot === 'free' || Array.isArray(list) && list.some(k => typeof k === 'string' && k.replace(/\d+$/, '') === id); });
// What to say about a thing that is short: where it comes from, or that a tool comes first
export const short = (kit, k, n) => kit.spare(k) >= n ? '' : kit.bag[k] >= n ? 'The one in the satchel is for an upgrade that is still to be made.' : ITEMS[k].where || '';
