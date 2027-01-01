// The field station's rules: what ERIS carries, what grows, what animals bring back, and what the workbench makes. No rendering.
// The climates and hybrids are in climate.js.
// The satchel and upgrades belong to ERIS and go to every planet. Each planet's station has its own beds and its own helpers.
import { makeBattery } from '../battery.js';
import { DIALS, HYBRIDS, RARES, cleanDials, growth, hybridOf, rareOf, thrives } from './climate.js';

export const ITEMS = {
  // Treats, gathered from plants
  seeds: { name: 'Seeds', colour: '#f0a45c' }, juice: { name: 'Juice', colour: '#c98ae0' }, spores: { name: 'Spores', colour: '#5ff0e0', where: 'Collect them from hushcaps in Gloamwold.' }, nectar: { name: 'Nectar', colour: '#b79bff' }, berries: { name: 'Berries', colour: '#e8574f' }, syrup: { name: 'Syrup', colour: '#f0c25a' }, fluff: { name: 'Fluff', colour: '#fff3da' }, plums: { name: 'Skyplums', colour: '#a566d6' }, kernels: { name: 'Warm kernels', colour: '#ff8a4e' }, sugar: { name: 'Frost sugar', colour: '#e4f1ff' }, brine: { name: 'Brineberries', colour: '#5f7ff0' }, pearls: { name: 'Kelp pearls', colour: '#ffd27a' },
  // Materials. where: how to get one, shown while the workbench is short of it
  fibre: { name: 'Threadgrass fibre', colour: '#e0c27a', where: 'Grow threadgrass in the greenhouse in Sedgemere.' },
  resin: { name: 'Bulb resin', colour: '#e58a5a', where: 'Grow thirstbulbs in the greenhouse in Sedgemere.' },
  spring: { name: 'Bronze spring', colour: '#b98a4e', where: 'Take one from a drain pump in Sedgemere once the pumps are still.' },
  claw: { name: 'Shed claw', colour: '#f1cf9f', where: 'Befriend a mud skitter in Sedgemere, then send it out from the wildlife bay.' },
  cane: { name: 'Hollow cane', colour: '#d8c98a', where: 'Grow whisper reeds in the greenhouse in Stillsound.' },
  salt: { name: 'Salt crystal', colour: '#d9f0f2', where: 'Grow saltpillows in the greenhouse in Stillsound.' },
  shell: { name: 'Echo shell', colour: '#f0b8a0', where: 'Befriend a knockshell in Stillsound, then send it out from the wildlife bay.' },
  tongue: { name: 'Bronze tongue', colour: '#5f9f93', where: 'Take one from a call horn in Stillsound once it has its answer.' },
  silk: { name: 'Tether silk', colour: '#dfe9c8', where: 'Grow tetherblooms in the greenhouse in Driftholm.' },
  strut: { name: 'Plumwood', colour: '#a8785a', where: 'Grow skyplums in the greenhouse in Driftholm.' },
  down: { name: 'Puffkit down', colour: '#f3dcc8', where: 'Befriend a puffkit in Driftholm, then send it out from the wildlife bay.' },
  lodestone: { name: 'Lodestone', colour: '#7f74a8', where: 'Take one from a gravity engine in Driftholm once it has its ballast back.' },
  wax: { name: 'Ember wax', colour: '#f2a35e', where: 'Grow emberbuds in the greenhouse in Hoarfell.' },
  lace: { name: 'Ice lace', colour: '#bfe0f5', where: 'Grow frostlace in the greenhouse in Hoarfell.' },
  coil: { name: 'Cold coil', colour: '#7fb2d8', where: 'Take one from a chill stack in Hoarfell once its valley has thawed.' },
  cinder: { name: 'Live cinder', colour: '#ff6a3c', where: 'Befriend a pipfox in Hoarfell, then send it out from the wildlife bay.' },
  rubber: { name: 'Kelp rubber', colour: '#7d8f3f', where: 'Grow lantern kelp in the greenhouse in Fathomstead.' },
  lacquer: { name: 'Bloom lacquer', colour: '#f2b8cc', where: 'Grow sillblooms in the greenhouse in Fathomstead.' },
  glass: { name: 'Bell glass', colour: '#9fe0d8', where: 'Befriend a rillotter in Fathomstead, then send it out from the wildlife bay.' },
  gasket: { name: 'Old gasket', colour: '#c08a5a', where: 'Take one from a sluice in Fathomstead once it is open.' },
  powder: { name: 'Glow powder', colour: '#8df5dc', where: 'Grow hushcaps in the greenhouse in Gloamwold.' },
  gum: { name: 'Night gum', colour: '#a58cf0', where: 'Grow nightbells in the greenhouse in Gloamwold.' },
  iris: { name: 'Dawn iris', colour: '#cfe4ff', where: 'Take one from a dawn eye in Gloamwold once its grove is dark.' },
  // For the ponds of Sedgemere, see ../hollow/rules.js. The planet's own save says how many are left, and play.js copies that here.
  sedge: { name: 'Sedge seeds', colour: '#7f9cf0', where: 'Plant them beside full ponds on Sedgemere, one at each pond.' },
  // Seedlings, for planting cut ground. The key is start_ and the crop, see nature/plots.js
  start_threadgrass: { name: 'Threadgrass seedlings', colour: '#a9c96a' }, start_thirstbulb: { name: 'Thirstbulb seedlings', colour: '#a35d78' }, start_hushcap: { name: 'Hushcap seedlings', colour: '#38c8d8' }, start_nightbell: { name: 'Nightbell seedlings', colour: '#7d63c9' }, start_whisperreed: { name: 'Whisper reed seedlings', colour: '#9fc27a' }, start_saltpillow: { name: 'Saltpillow seedlings', colour: '#e6a9b8' }, start_tetherbloom: { name: 'Tetherbloom seedlings', colour: '#e9dca0' }, start_skyplum: { name: 'Skyplum seedlings', colour: '#8f6fc4' }, start_emberbud: { name: 'Emberbud seedlings', colour: '#ef8a58' }, start_frostlace: { name: 'Frostlace seedlings', colour: '#a9cfe8' },
  start_lanternkelp: { name: 'Lantern kelp seedlings', colour: '#8fa83f' }, start_sillbloom: { name: 'Sillbloom seedlings', colour: '#e8c3d2' },
  start_springbulb: { name: 'Springbulb seedlings', colour: '#c0587a' }, start_moonbell: { name: 'Moonbell seedlings', colour: '#8a7be8' }, start_humpillow: { name: 'Humpillow seedlings', colour: '#86c0a4' }, start_thawlace: { name: 'Thawlace seedlings', colour: '#ff9044' }, start_liftbloom: { name: 'Liftbloom seedlings', colour: '#fff1d6' }, start_tidelamp: { name: 'Tidelamp seedlings', colour: '#ffd27a' },
  // Remedies for the wildlife bay. Every crop gives its own when it thrives, and each helps against other troubles, see ../bay/hurts.js. The key ends in the crop.
  remedy_threadgrass: { name: 'Threadgrass remedy', colour: '#b8c86a' }, remedy_thirstbulb: { name: 'Thirstbulb remedy', colour: '#d98ab0' }, remedy_hushcap: { name: 'Hushcap remedy', colour: '#4fd0dc' }, remedy_nightbell: { name: 'Nightbell remedy', colour: '#9a86e6' }, remedy_whisperreed: { name: 'Whisper reed remedy', colour: '#a8d08a' }, remedy_saltpillow: { name: 'Saltpillow remedy', colour: '#f0a8b0' }, remedy_tetherbloom: { name: 'Tetherbloom remedy', colour: '#f0dc9a' }, remedy_skyplum: { name: 'Skyplum remedy', colour: '#a08ae0' }, remedy_emberbud: { name: 'Emberbud remedy', colour: '#ff9a68' }, remedy_frostlace: { name: 'Frostlace remedy', colour: '#b8dcf5' }, remedy_lanternkelp: { name: 'Lantern kelp remedy', colour: '#a8c060' }, remedy_sillbloom: { name: 'Sillbloom remedy', colour: '#f0bcd0' },
  // One of each for every planet: a remedy from its rare plant, which helps any animal there, and a rare seed. The key ends in the planet's id.
  remedy_meadow: { name: 'Sedgemere remedy', colour: '#8fd07a' }, remedy_forest: { name: 'Gloamwold remedy', colour: '#6fd6c8' }, remedy_coast: { name: 'Stillsound remedy', colour: '#f0a08a' }, remedy_ice: { name: 'Hoarfell remedy', colour: '#a8d4f5' }, remedy_sky: { name: 'Driftholm remedy', colour: '#d0a4f0' }, remedy_city: { name: 'Fathomstead remedy', colour: '#7fd0b0' },
  rare_meadow: { name: 'Rare Sedgemere seed', colour: '#ffd65a' }, rare_forest: { name: 'Rare Gloamwold seed', colour: '#e4dcff' }, rare_coast: { name: 'Rare Stillsound seed', colour: '#f4ead8' }, rare_ice: { name: 'Rare Hoarfell seed', colour: '#ffb48a' }, rare_sky: { name: 'Rare Driftholm seed', colour: '#7fa4f0' }, rare_city: { name: 'Rare Fathomstead seed', colour: '#f0c04a' },
  lens: { name: 'Clear lens', colour: '#a9d8ff', where: 'Gloamwold has a tall tower with ledges and broken columns around it. Something on top of it still shines.' },
};
export const TREATS = ['seeds', 'juice', 'spores', 'nectar', 'berries', 'syrup', 'fluff', 'plums', 'kernels', 'sugar', 'brine', 'pearls'], SEEDLINGS = Object.keys(ITEMS).filter(k => k.startsWith('start_')), FINDS = Object.keys(ITEMS).filter(k => /^(remedy|rare)_/.test(k)), PLANTING = ['sedge'], MATERIALS = Object.keys(ITEMS).filter(k => ![TREATS, SEEDLINGS, FINDS, PLANTING].some(l => l.includes(k)));
// What the greenhouse grows: how much of a treat it takes, what comes out, and how many seconds that takes
export const BEDS = 3, CROPS = {
  threadgrass: { name: 'Threadgrass', uses: 'seeds', n: 2, gives: 'fibre', yields: 2, sec: 60 },
  thirstbulb: { name: 'Thirstbulb', uses: 'juice', n: 2, gives: 'resin', yields: 2, sec: 60 },
  hushcap: { name: 'Hushcap', uses: 'spores', n: 2, gives: 'powder', yields: 2, sec: 60 },
  nightbell: { name: 'Nightbell', uses: 'nectar', n: 2, gives: 'gum', yields: 2, sec: 60 },
  whisperreed: { name: 'Whisper reed', uses: 'syrup', n: 2, gives: 'cane', yields: 2, sec: 60 },
  saltpillow: { name: 'Saltpillow', uses: 'berries', n: 2, gives: 'salt', yields: 2, sec: 60 },
  tetherbloom: { name: 'Tetherbloom', uses: 'fluff', n: 2, gives: 'silk', yields: 2, sec: 60 },
  skyplum: { name: 'Skyplum', uses: 'plums', n: 2, gives: 'strut', yields: 2, sec: 60 },
  emberbud: { name: 'Emberbud', uses: 'kernels', n: 2, gives: 'wax', yields: 2, sec: 60 },
  frostlace: { name: 'Frostlace', uses: 'sugar', n: 2, gives: 'lace', yields: 2, sec: 60 },
  lanternkelp: { name: 'Lantern kelp', uses: 'pearls', n: 2, gives: 'rubber', yields: 2, sec: 60 },
  sillbloom: { name: 'Sillbloom', uses: 'brine', n: 2, gives: 'lacquer', yields: 2, sec: 60 },
};
// Anything that can stand in a bed. A hybrid is only ever lifted, and a rare plant is only ever harvested.
const GROWS = { ...CROPS, ...Object.fromEntries(Object.entries(HYBRIDS).map(([k, h]) => [k, { name: h.name, sec: 60, hybrid: true }])), ...Object.fromEntries(Object.entries(RARES).map(([k, r]) => [k, { name: r.name, uses: `rare_${r.planet}`, n: 1, gives: `remedy_${r.planet}`, yields: 2, sec: 90, rare: true }])) };
export const grows = plant => GROWS[plant];
// What a friend finds when it is sent out: which treat it takes along, if any, and what it comes back with
export const HELPERS = {
  dewback: { name: 'Dewback', uses: 'seeds', gives: 'juice', yields: 3, sec: 45, text: 'Knows where thirstbulbs hide.' },
  skitter: { name: 'Mud skitter', uses: 'juice', gives: 'claw', yields: 1, sec: 45, text: 'Digs up old claws from deep in the mud.' },
  petalwing: { name: 'Petalwing', gives: 'seeds', yields: 3, sec: 45, text: 'Carries seeds from the far side of the valley.' },
  moonhart: { name: 'Moonhart', uses: 'nectar', gives: 'spores', yields: 4, sec: 45, text: 'Finds hushcaps along the herd\'s old trails.' },
  glintmole: { name: 'Glintmole', uses: 'spores', gives: 'spring', yields: 1, sec: 60, text: 'Hoards anything that shines, bronze included.' },
  duskwing: { name: 'Duskwing', gives: 'nectar', yields: 3, sec: 45, text: 'Visits every flower in the forest.' },
  lullseal: { name: 'Lullseal', uses: 'berries', gives: 'syrup', yields: 3, sec: 45, text: 'Swims to the reeds that grow where ERIS can\'t wade.' },
  knockshell: { name: 'Knockshell', uses: 'syrup', gives: 'shell', yields: 1, sec: 45, text: 'Knows every empty shell on the beach, and which ones ring.' },
  thrumble: { name: 'Thrumble', gives: 'berries', yields: 3, sec: 45, text: 'Remembers where every saltpillow grows.' },
  anchorback: { name: 'Anchorback', uses: 'plums', gives: 'lodestone', yields: 1, sec: 60, text: 'Digs for the heaviest stones, and always finds one.' },
  puffkit: { name: 'Puffkit', uses: 'fluff', gives: 'down', yields: 1, sec: 45, text: 'Trades fluff for down from its own burrow.' },
  ribbonray: { name: 'Ribbonray', gives: 'fluff', yields: 3, sec: 45, text: 'Comes home with its back full of seeds.' },
  mufflox: { name: 'Mufflox', uses: 'kernels', gives: 'sugar', yields: 3, sec: 45, text: 'Walks into any wind, and comes back with frostlace in its wool.' },
  pipfox: { name: 'Pipfox', uses: 'sugar', gives: 'cinder', yields: 1, sec: 45, text: 'Digs cinders out of old ash. It likes the warm ones.' },
  cinderwing: { name: 'Cinderwing', gives: 'kernels', yields: 3, sec: 45, text: 'Knows every emberbud that is still warm.' },
  tuftling: { name: 'Tuftling', uses: 'seeds', gives: 'start_threadgrass', yields: 2, sec: 45, text: 'Always has something growing on its back.' },
  capling: { name: 'Capling', uses: 'spores', gives: 'start_hushcap', yields: 2, sec: 45, text: 'Knows which mushrooms would not mind moving.' },
  dunepip: { name: 'Dunepip', uses: 'berries', gives: 'start_saltpillow', yields: 2, sec: 45, text: 'Digs up saltpillows with the roots still on.' },
  mosshare: { name: 'Mosshare', uses: 'kernels', gives: 'start_emberbud', yields: 2, sec: 45, text: 'Remembers a few of the kernels it buried. They have sprouted.' },
  rootpup: { name: 'Rootpup', uses: 'fluff', gives: 'start_tetherbloom', yields: 2, sec: 45, text: 'Comes home with seedlings between its toes.' },
  sillmarten: { name: 'Sillmarten', uses: 'brine', gives: 'start_sillbloom', yields: 2, sec: 45, text: 'Knows which window boxes still have something in them.' },
  rillotter: { name: 'Rillotter', uses: 'pearls', gives: 'glass', yields: 1, sec: 45, text: 'Has a whole collection of glass, and will trade.' },
  tilecrab: { name: 'Tilecrab', uses: 'brine', gives: 'pearls', yields: 3, sec: 45, text: 'Walks along the bottom, where the kelp drops its pearls.' },
  lamplet: { name: 'Lamplet', gives: 'brine', yields: 3, sec: 45, text: 'Drifts from sill to sill and comes back sticky.' },
};
// How many seedlings a grown bed gives when it is lifted instead of harvested
export const LIFTED = 3;
export const UPGRADES = {
  grips: { name: 'Climbing grips', needs: { fibre: 4, resin: 2, spring: 2, claw: 2 }, text: 'Hooked bands for ERIS\'s hands. They hold on walls with rows of notches cut into them.', made: 'Push against a notched wall to climb it. Jump to leap off.' },
  emitter: { name: 'Sound emitter', needs: { cane: 4, salt: 2, tongue: 1, shell: 2 }, text: 'A ring of small horns that plays back what ERIS has listened to. Animals come to their own call, and some doors open to their own tune.', made: 'Target an animal close by and listen to its call. From then on ERIS can play it, and call others of that kind over. Doors that listen hum a tune and wait to hear it back, note by note. More than one world has those.' },
  glider: { name: 'Glider', needs: { silk: 4, strut: 2, down: 2, lodestone: 1 }, text: 'Two folding wings for ERIS\'s back. They carry it across gaps no jump can cross, and up on rising air.', made: 'Jump, then jump again in the air to open the wings. Once more folds them. Rising air lifts ERIS, and Stillsound has some of that too.' },
  light: { name: 'Light scanner', needs: { powder: 4, gum: 2, lens: 1, iris: 1 }, text: 'A second lens for ERIS\'s scanner, lit by glow powder. It brings out writing that has faded from sight.', made: 'Faded writing shows up when ERIS comes close, and can be scanned. Sedgemere has a few stones that look blank.' },
  heat: { name: 'Heat core', needs: { wax: 4, lace: 2, coil: 1, cinder: 2 }, text: 'A cinder that never goes out, held in wax and cold coil so that ERIS stays comfortable. It melts old ice and warms the ground.', made: 'Snow melts around ERIS, and an ember in its hand never goes cold. It also opens old ice, and wakes seeds that are waiting for a warm day. One such ring lies in Gloamwold.' },
  dive: { name: 'Dive seal', needs: { rubber: 4, lacquer: 2, glass: 2, gasket: 1 }, text: 'Rubber and lacquer in every joint, and a glass bell of air. Deep water stops being the edge of the map.', made: 'Walk into deep water to dive. Hold jump to rise, and let go to sink. Fathomstead goes down a long way, and something lies on the bottom off Stillsound.' },
};

// Where a plant comes from
const from = Object.fromEntries(Object.values(HYBRIDS).flatMap(h => h.from.map(k => [k, h.planet])));
export const homeOf = plant => (RARES[plant] || HYBRIDS[plant])?.planet || from[plant];

const MOST = 99, whole = n => Number.isInteger(n) && n > 0 ? Math.min(MOST, n) : 0, plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
export const cleanBag = bag => Object.fromEntries(Object.keys(ITEMS).map(k => [k, whole(bag?.[k])]));
// What ERIS carries everywhere
export function makeKit(saved) {
  const bag = cleanBag(saved?.bag), upgrades = new Set((Array.isArray(saved?.upgrades) ? saved.upgrades : []).filter(u => Object.hasOwn(UPGRADES, u)));
  const gear = new Set((Array.isArray(saved?.gear) ? saved.gear : []).filter(k => Object.hasOwn(HELPERS, k)));       // partners that have their gear, see ../bay/gear.js
  const plain = new Set((Array.isArray(saved?.plain) ? saved.plain : []).filter(k => gear.has(k)));       // those whose gear is out of sight. It works all the same.
  const heard = new Set((Array.isArray(saved?.heard) ? saved.heard : []).filter(k => typeof k === 'string'));       // the calls and tunes that the sound emitter can play, see ../hearing.js
  const battery = makeBattery(saved?.power);
  const ready = u => !upgrades.has(u) && Object.entries(UPGRADES[u].needs).every(([k, n]) => bag[k] >= n);
  return {
    bag, upgrades, gear, plain, heard, battery, wears: id => gear.has(id) && !plain.has(id), has: u => upgrades.has(u), save: () => ({ bag: { ...bag }, upgrades: [...upgrades], gear: [...gear], plain: [...plain], heard: [...heard], power: battery.save(), even: true }),
    gain(item, n) { bag[item] = Math.min(MOST, bag[item] + n); },
    // How many of an item are left once every tool that is still to be made has had its share. Only these can go into something that isn't a tool.
    spare: item => Math.max(0, bag[item] - Object.keys(UPGRADES).reduce((n, u) => n + (upgrades.has(u) ? 0 : UPGRADES[u].needs[item] || 0), 0)),
    knows: k => heard.has(k), learn(k) { const fresh = !heard.has(k); heard.add(k); return fresh; },       // learn: returns whether it is new
    ready, able: () => Object.keys(UPGRADES).filter(ready),       // able: everything the workbench can make now
    craft(u) { if (!ready(u)) return false; for (const [k, n] of Object.entries(UPGRADES[u].needs)) bag[k] -= n; upgrades.add(u); return true; },
  };
}
// What a planet's greenhouse can grow: the crops that are in that planet's own log. entries: the list from entries.js
export const cropsOf = entries => Object.keys(CROPS).filter(k => entries.some(e => e.id === k));
// One planet's station. crops: what can be planted there. Anything else that an older save has in a bed still grows and can be harvested. now() is the time played in seconds, so beds and helpers carry on while ERIS is on another planet.
// Each bed has a climate that can be changed at any time, and the climate decides how fast a plant grows, if at all. Where all three dials are right a grown plant thrives: it gives twice as much, and can be crossed with a thriving neighbour.
// The planter on the ship is a station too: `size` beds, on the planet 'ship', where the rare plants of every world grow as well.
export function makeStation(kit, now, saved, crops = Object.keys(CROPS), planet = 'meadow', size = BEDS) {
  const since = t => Number.isFinite(t) ? Math.min(t, now()) : now(), list = Array.isArray(saved?.beds) ? saved.beds : [];
  const beds = Array.from({ length: size }, (_, i) => { const b = list[i]; return plain(b) && Object.hasOwn(GROWS, b.crop) ? { crop: b.crop, k: Number.isFinite(b.k) ? Math.min(1, Math.max(0, b.k)) : Math.min(1, (now() - since(b.at)) / GROWS[b.crop].sec), at: Number.isFinite(b.k) ? since(b.at) : now() } : null; });       // k: how far it had grown at `at`. A save from before the climates has no k, and what grew by then counts in full.
  const dials = beds.map((_, i) => cleanDials(Array.isArray(saved?.dials) ? saved.dials[i] : null, planet)), rares = planet === 'ship' ? Object.keys(RARES) : [rareOf(planet)].filter(Boolean);
  const out = Object.fromEntries(Object.entries(plain(saved?.out) ? saved.out : {}).filter(([k]) => Object.hasOwn(HELPERS, k)).map(([k, t]) => [k, since(t)]));
  const share = (t, sec) => Math.min(1, (now() - t) / sec), pay = r => { if (r.uses) kit.bag[r.uses] -= r.n ?? 1; }, afford = r => !r.uses || kit.bag[r.uses] >= (r.n ?? 1);
  const s = {
    did: { set: false, empty: false },       // since landing: was a climate changed, was a grown bed emptied? For the lessons
    beds, dials, out, crops, rares, planet, save: () => ({ beds: beds.map(b => b && { ...b }), dials: dials.map(d => ({ ...d })), out: { ...out } }),
    set(i, dial, v) { if (Object.hasOwn(DIALS, dial) && DIALS[dial][v]) { const b = beds[i]; if (b) { b.k = s.grown(i); b.at = now(); s.did.set = true; } dials[i][dial] = v; } },       // what has grown so far stays
    grown: i => beds[i] ? Math.min(1, beds[i].k + (now() - beds[i].at) / GROWS[beds[i].crop].sec * s.growth(i).rate) : 0,
    growth: i => beds[i] ? growth(beds[i].crop, dials[i]) : null,
    thriving: i => s.grown(i) >= 1 && thrives(beds[i].crop, dials[i]),
    canPlant: plant => (crops.includes(plant) || rares.includes(plant)) && afford(GROWS[plant]),
    plant(i, plant) { if (beds[i] || !s.canPlant(plant)) return false; pay(GROWS[plant]); beds[i] = { crop: plant, k: 0, at: now() }; return true; },
    // What a bed would give right now: { gives, yields, remedy: the item, or '', home: the world it is from }
    worth(i) { const c = beds[i] && GROWS[beds[i].crop]; if (!c || c.hybrid) return null; const well = s.thriving(i); return { gives: c.gives, yields: c.yields * (well ? 2 : 1), remedy: well && !c.rare ? `remedy_${beds[i].crop}` : '', home: homeOf(beds[i].crop) }; },
    pick(i) { if (s.grown(i) < 1) return null; const w = s.worth(i); if (!w) return null; s.did.empty = true; beds[i] = null; kit.gain(w.gives, w.yields); if (w.remedy) kit.gain(w.remedy, 1); return w; },
    lift(i) { if (s.grown(i) < 1 || GROWS[beds[i].crop].rare) return null; const { crop } = beds[i]; s.did.empty = true; beds[i] = null; kit.gain(`start_${crop}`, LIFTED); return crop; },       // the same bed, dug up young for planting somewhere else
    // Two different crops that thrive next to each other, and the third bed: { a, b, room, makes, free: is that bed empty }
    get pair() { for (const [a, b, room] of [[0, 1, 2], [1, 2, 0]]) { const makes = hybridOf(planet), from = HYBRIDS[makes]?.from; if (from && s.thriving(a) && s.thriving(b) && beds[a].crop !== beds[b].crop && from.includes(beds[a].crop) && from.includes(beds[b].crop)) return { a, b, room, makes, free: !beds[room] }; } return null; },
    cross() { const p = s.pair; if (!p?.free) return null; beds[p.a] = beds[p.b] = null; beds[p.room] = { crop: p.makes, k: 0, at: now() }; return p; },       // uses up both parents
    away: k => Object.hasOwn(out, k) ? share(out[k], HELPERS[k].sec) : null,        // null: at home. 1: back, with something to hand over
    canSend: k => s.away(k) === null && afford(HELPERS[k]),
    send(k) { if (!s.canSend(k)) return false; pay(HELPERS[k]); out[k] = now(); return true; },
    welcome(k) { if (s.away(k) !== 1) return null; delete out[k]; const h = HELPERS[k]; kit.gain(h.gives, h.yields); return h; },
    // Is something waiting for ERIS there?
    waiting: kind => kind === 'greenhouse' ? beds.some((_, i) => s.grown(i) >= 1) : kind === 'bay' ? Object.keys(out).some(k => s.away(k) >= 1) : false,
  };
  return s;
}
