// What the wildlife bay is for, besides sending friends out: a partner that comes along, behaviour studies, and the hurt animals of a planet. No rendering.
// Everything here belongs to one planet and is kept in its part of the save as `bay`. Names and texts are first drafts for Koji to change.
import { CROPS, HELPERS, ITEMS } from '../station/rules.js';
import { PATIENTS, firstOf, makeTurns } from './hurts.js';

export { PATIENTS };

// The four skills. Every planet has one animal for each.
export const SKILLS = {
  track: { name: 'Tracker', text: 'Leads ERIS to the nearest thing that is missing from the log, or else to an animal that is still wild.', how: 'Target it and ask it to search.' },
  dig: { name: 'Digger', text: 'Smells what is buried, and digs it up.', how: 'Look for small mounds of loose earth.' },
  fetch: { name: 'Fetcher', text: 'Brings back what ERIS can see but not reach.', how: 'Look for bundles with a light over them, on top of high things.' },
  calm: { name: 'Calmer', text: 'Shy animals stay put while it is around.', how: 'It works by itself, as long as it is close to ERIS.' },
};
export const SKILL = {
  dewback: 'track', skitter: 'dig', petalwing: 'fetch', tuftling: 'calm', moonhart: 'track', glintmole: 'dig', duskwing: 'fetch', capling: 'calm', knockshell: 'track', dunepip: 'dig', lullseal: 'fetch', thrumble: 'calm',
  pipfox: 'track', mosshare: 'dig', cinderwing: 'fetch', mufflox: 'calm', rootpup: 'track', anchorback: 'dig', ribbonray: 'fetch', puffkit: 'calm', sillmarten: 'track', tilecrab: 'dig', rillotter: 'fetch', lamplet: 'calm',
};
export const HEAL = 60, AGAIN = 240;        // seconds of play until a patient is well, and until something new turns up in a mound or a bundle
const STAGES = ['wild', 'table', 'resting', 'healing', 'free'], plain = o => !!o && typeof o === 'object' && !Array.isArray(o);

// What can turn up on a planet: the materials that its own greenhouse and animals give. crops, helpers: the ids of this planet
export const finds = (crops, helpers) => [...new Set([...crops.map(c => CROPS[c].gives), ...helpers.map(k => HELPERS[k].gives)])].filter(k => ITEMS[k] && !k.startsWith('start_'));

// here: the planet's id. helpers: the animals of this planet that have a skill. now() is the time played in seconds. living(), healed(), places() and random() are for the hurt animals that keep turning up, see hurts.js
// Hurt animals are cases: { key, trouble, stage, at }. Two are always the same and count toward 100%: `first`, which is treated on the spot, and `patient`, which has to come to the bay. The third one, `turn`, changes.
//   on the spot: wild, then free. In the bay: wild, table (it needs care), resting (it needs a remedy), healing, and free
export function makeBay({ here, kit, now, helpers, saved, living, healed, places, random }) {
  const old = plain(saved) ? saved : {}, since = t => Number.isFinite(t) ? Math.min(t, now()) : now();
  const studies = Object.fromEntries(Object.entries(plain(old.studies) ? old.studies : {}).filter(([, a]) => Array.isArray(a)).map(([k, a]) => [k, [0, 1, 2].map(i => !!a[i])])), used = Object.fromEntries(Object.entries(plain(old.used) ? old.used : {}).map(([k, t]) => [k, since(t)]));
  const spot = q => plain(q) && ['x', 'y', 'z'].every(k => Number.isFinite(q[k])), kept = plain(old.places) && spot(old.places.patient) && Array.isArray(old.places.mounds) && old.places.mounds.every(spot) ? { patient: old.places.patient, mounds: old.places.mounds, ...(spot(old.places.first) && { first: old.places.first }) } : null, short = q => q && Object.fromEntries(['x', 'y', 'z'].map(k => [k, Math.round(q[k] * 100) / 100]));
  let partner = helpers.includes(old.partner) ? old.partner : '', had = false;
  const patient = { key: 'patient', trouble: PATIENTS[here], stage: STAGES.includes(old.stage) ? old.stage : 'wild', at: since(old.at) }, first = { key: 'first', trouble: firstOf(here), stage: old.spot === 'free' ? 'free' : 'wild' };
  const turns = makeTurns({ here, now, saved: old.turns, ready: () => patient.stage === 'free' && first.stage === 'free', living, healed, places, random });
  // The one the table is for: the patient until it is well, and then whoever else has to be carried there
  const ill = () => patient.stage === 'free' && turns.case?.trouble.bay ? turns.case : patient, tell = t => ({ ...t, id: t.animal, name: HELPERS[t.animal]?.name || t.name });
  const remedies = () => [`remedy_${ill().trouble.plant}`, `remedy_${here}`];       // the one from its own plant, and the one from the rare plant, which helps against anything here
  const b = {
    places: kept, here, helpers, first, turns, get patient() { return tell(ill().trouble); }, get case() { return ill(); }, studies, skillOf: k => SKILL[k], get partner() { return partner; }, get skill() { return SKILL[partner] || ''; }, get stage() { return ill().stage; }, get remedy() { return remedies()[0]; }, get cure() { return remedies().find(k => kit.bag[k] > 0) || ''; },
    save: () => ({ partner, studies: { ...studies }, used: { ...used }, stage: patient.stage, at: patient.at, spot: first.stage, turns: turns.save(), places: b.places && { patient: short(b.places.patient), mounds: b.places.mounds.map(short), ...(b.places.first && { first: short(b.places.first) }) } }),
    take(id) { if (id && !helpers.includes(id)) return false; partner = id; return true; },
    // Studies: three lines for each animal. Returns what is new: 'line', 'page' when that was the last one, or ''
    seen: (id, i) => !!studies[id]?.[i], studied: id => !!studies[id]?.every(Boolean), lines: id => (studies[id] || []).filter(Boolean).length,
    study(id, i) { const s = studies[id] ||= [false, false, false]; if (s[i]) return ''; s[i] = true; return s.every(Boolean) ? 'page' : 'line'; },
    // Mounds and bundles fill up again after a while
    full: key => used[key] === undefined || now() - used[key] >= AGAIN, empty(key) { used[key] = now(); },
    // How many have been nursed on this planet, and has ERIS treated any by hand yet? For the log and the lessons
    get nursed() { return turns.count + (first.stage === 'free') + (patient.stage === 'free'); }, get tended() { return had || b.nursed > 0 || ['resting', 'healing'].includes(ill().stage); },
    // Everyone who is hurt or was, except for those that have come and gone
    get cases() { return [first, patient, ...(turns.case ? [Object.assign(turns.case, { key: 'turn' })] : [])]; },
    // Treated on the spot, and well right away. Returns the case.
    nurse(key) { had = true; if (key === 'first') { if (first.stage === 'free') return null; first.stage = 'free'; return first; } return key === 'turn' && turns.case && !turns.case.trouble.bay ? turns.done() : null; },
    // In the bay, from being found to being let go
    lay() { if (ill().stage !== 'wild') return false; ill().stage = 'table'; return true; },
    tend() { if (ill().stage !== 'table') return false; had = true; ill().stage = 'resting'; return true; },
    canGive: () => ill().stage === 'resting' && !!b.cure,
    give() { if (!b.canGive()) return false; kit.bag[b.cure]--; Object.assign(ill(), { stage: 'healing', at: now() }); return true; },
    mending: () => ill().stage === 'healing' ? Math.min(1, (now() - ill().at) / HEAL) : ill().stage === 'free' ? 1 : 0, well: () => b.mending() >= 1 && ill().stage === 'healing',
    // Returns the case that was let go
    release() { if (!b.well()) return null; const c = ill(); if (c === turns.case) return turns.done(); c.stage = 'free'; return c; }, get aboard() { return ['table', 'resting', 'healing'].includes(ill().stage); },
  };
  return b;
}
