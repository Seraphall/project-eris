// What the wildlife bay is for, besides sending friends out: a partner that comes along, behaviour studies, and one hurt animal on each planet. No rendering.
// Everything here belongs to one planet and is kept in its part of the save as `bay`. Names and texts are first drafts for Koji to change.
import { CROPS, HELPERS, ITEMS } from '../station/rules.js';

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
// How a patient can rest, in the order of the lamps on the care table
export const RESTS = { water: 'In water', warm: 'Kept warm', dark: 'In the dark', quiet: 'Kept quiet' };
// found: when ERIS finds it. clue: what the scan on the table says. hint: added after a wrong pick. better: once the rest is right. free: when it is let go
export const PATIENTS = {
  meadow: { id: 'hopper', name: 'Pond hopper', size: 1.1, rest: 'water', found: 'A pond hopper, a long way from any pond. It is as dry as the ground it is sitting on.', clue: 'Its skin is dry and cracked, and it keeps turning toward the smallest sound of dripping.', hint: 'It looks past ERIS, at the pool.', better: 'It slid in up to its eyes and let out a very long breath.', free: 'Three hops, a look back, and then a fourth.' },
  forest: { id: 'hushowl', name: 'Hushowl', size: .85, rest: 'dark', found: 'A hushowl on the ground, blinking. It has been staring into a lamp for too long to see anything else.', clue: 'Its eyes are wide open and do not follow anything. It hides its face under a wing whenever the ring lights up.', hint: 'It settles a little each time ERIS\'s shadow falls on it.', better: 'The wing came down slowly. One eye opened, and then the other.', free: 'It left without a sound, which is how it should be.' },
  coast: { id: 'foamgull', name: 'Foamgull', size: .95, rest: 'quiet', found: 'A foamgull, sitting alone in the sand. It does not notice ERIS until ERIS is right in front of it.', clue: 'Nothing is broken. It shakes its head again and again, and flinches at every wave.', hint: 'It presses its head against the soft side of the table and holds it there.', better: 'It stopped shaking its head. After a while it answered a gull that was very far away.', free: 'It called once before it flew, and waited to hear it come back.' },
  ice: { id: 'thawgoose', name: 'Thaw goose', size: .62, rest: 'warm', found: 'A thaw goose with ice between its feathers. It came down to wait for a spring that did not come.', clue: 'Both wings are frozen to its sides. It leans toward ERIS\'s chest, where the lights are.', hint: 'A drop of water runs down the one feather that is close to a lamp.', better: 'The ice let go one feather at a time. The table is very wet now.', free: 'It ran, flapped, and remembered how the rest of it goes.' },
  sky: { id: 'kitefinch', name: 'Kitefinch', size: 1.1, rest: 'quiet', found: 'A kitefinch, lying where it came down. It has not had anything steady to land on for days.', clue: 'It is not hurt, only worn out. It wakes at every small movement and tries to take off again.', hint: 'Its eyes close whenever nothing around it moves or makes a noise.', better: 'It put its head under its wing. It is the first time that it has slept sitting down.', free: 'It flew one round over the base and landed again, just because it could.' },
  city: { id: 'rooftern', name: 'Rooftern', size: 1, rest: 'water', found: 'A rooftern under a wall, trying to clean its wings. Whatever the sea carried up has dried in its feathers.', clue: 'Its feathers are stuck together with old silt and salt. It keeps picking at them, and gets nowhere.', hint: 'It drinks from its own wing, and makes a face.', better: 'The water went brown, then grey, then clear.', free: 'It took the highest roof there is, and has not stopped calling from it.' },
};
export const HEAL = 60, AGAIN = 240;        // seconds of play until a patient is well, and until something new turns up in a mound or a bundle
const STAGES = ['wild', 'table', 'resting', 'healing', 'free'], plain = o => !!o && typeof o === 'object' && !Array.isArray(o);

// What can turn up on a planet: the materials that its own greenhouse and animals give. crops, helpers: the ids of this planet
export const finds = (crops, helpers) => [...new Set([...crops.map(c => CROPS[c].gives), ...helpers.map(k => HELPERS[k].gives)])].filter(k => ITEMS[k] && !k.startsWith('start_'));

// here: the planet's id. helpers: the animals of this planet that have a skill. now() is the time played in seconds
export function makeBay({ here, kit, now, helpers, saved }) {
  const old = plain(saved) ? saved : {}, p = PATIENTS[here], since = t => Number.isFinite(t) ? Math.min(t, now()) : now();
  const studies = Object.fromEntries(Object.entries(plain(old.studies) ? old.studies : {}).filter(([, a]) => Array.isArray(a)).map(([k, a]) => [k, [0, 1, 2].map(i => !!a[i])])), used = Object.fromEntries(Object.entries(plain(old.used) ? old.used : {}).map(([k, t]) => [k, since(t)]));
  const spot = q => plain(q) && ['x', 'y', 'z'].every(k => Number.isFinite(q[k])), kept = plain(old.places) && spot(old.places.patient) && ['mounds', 'bundles'].every(k => Array.isArray(old.places[k]) && old.places[k].every(spot)) ? old.places : null, short = q => q && Object.fromEntries(['x', 'y', 'z'].map(k => [k, Math.round(q[k] * 100) / 100]));
  let partner = helpers.includes(old.partner) ? old.partner : '', stage = STAGES.includes(old.stage) ? old.stage : 'wild', at = since(old.at), wrong = false;
  const b = {
    places: kept, here, helpers, patient: p, studies, skillOf: k => SKILL[k], get partner() { return partner; }, get skill() { return SKILL[partner] || ''; }, get stage() { return stage; }, get wrong() { return wrong; }, remedy: `remedy_${here}`,
    save: () => ({ partner, studies: { ...studies }, used: { ...used }, stage, at, places: b.places && { patient: short(b.places.patient), mounds: b.places.mounds.map(short), bundles: b.places.bundles.map(short) } }),
    take(id) { if (id && !helpers.includes(id)) return false; partner = id; return true; },
    // Studies: three lines for each animal. Returns what is new: 'line', 'page' when that was the last one, or ''
    seen: (id, i) => !!studies[id]?.[i], studied: id => !!studies[id]?.every(Boolean), lines: id => (studies[id] || []).filter(Boolean).length,
    study(id, i) { const s = studies[id] ||= [false, false, false]; if (s[i]) return ''; s[i] = true; return s.every(Boolean) ? 'page' : 'line'; },
    // Mounds and bundles fill up again after a while
    full: key => used[key] === undefined || now() - used[key] >= AGAIN, empty(key) { used[key] = now(); },
    // The patient, from being found to being let go
    lay() { if (stage !== 'wild') return false; stage = 'table'; return true; },
    rest(how) { if (stage !== 'table') return false; wrong = how !== p.rest; if (wrong) return false; stage = 'resting'; return true; },
    canGive: () => stage === 'resting' && kit.bag[b.remedy] > 0,
    give() { if (!b.canGive()) return false; kit.bag[b.remedy]--; stage = 'healing'; at = now(); return true; },
    mending: () => stage === 'healing' ? Math.min(1, (now() - at) / HEAL) : stage === 'free' ? 1 : 0, well: () => b.mending() >= 1 && stage === 'healing',
    release() { if (!b.well()) return false; stage = 'free'; return true; }, get aboard() { return ['table', 'resting', 'healing'].includes(stage); },
  };
  return b;
}
