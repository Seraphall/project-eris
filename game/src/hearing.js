// What the sound emitter can play. It repeats what ERIS has listened to: the call of an animal, or the tune of a door that listens. No rendering, so the tests can use it.
// What ERIS knows is in the kit and goes to every world: the id of an animal, or doorKey() of a door.
export const LISTEN = 12, CALL = 20;       // in metres: how close ERIS has to be to learn a call, and how far one that it plays carries
// The cloudwhale never comes near an island, but its song goes all the way around them, and it hears just as well
const LOUD = { cloudwhale: 60 };
export const reachOf = (id, r) => LOUD[id] || r;
// Animals without a call. Fish and snails only splash, and emberflies talk in light.
export const SILENT = new Set(['silverskip', 'threadfin', 'glassfin', 'cupsnail', 'emberfly']);
// How much louder or softer than in the wild ERIS plays a call, so that all of them come out about as loud. Set by measuring them, see MIX in sfx.js. Anything not listed is played at 1.4.
const GAIN = { cloudwhale: .3, gardenback: .5, lullseal: .5, dewback: .6, anchorback: .6, mufflox: .7, moonhart: .7, slumberback: .7, pipfox: .8, hushowl: .8, tidestilt: .8, ribbonray: .8, thawgoose: .9, galewarden: 1, skitter: 1.6, foamgull: 1.4, hopper: 2, heron: 2, tuftling: 2.4, wellnewt: 3, duskwing: 2.4, petalwing: 2.2, mistback: 2.4, capling: 2.8, rootboar: 3.4, barkling: 4, knockshell: 2.2, sailback: 2.8, tipplover: 2.4, flurrykin: 2.8, puffkit: 2.4, dripnewt: 2.2, rooftern: 2.8, sillmarten: 2.4, drifteel: 2.2, tilecrab: 4, ridgeclaw: 4.5, wren: 4.5, veilswift: 5, dunepip: 4.5, mosshare: 4, kitefinch: 4.5, rootpup: 5, thunderhare: 4.5 };
export const gainOf = id => GAIN[id] ?? 1.4;
export const calls = e => e?.kind === 'Animal' && !SILENT.has(e.id);

// Every door has three notes, one for each ring around its middle. rings: their pitches in Hz, from the outer ring inward, which goes from low to high. order: which ring sounds when.
export const DOORS = {
  'gorge-door': { rings: [294, 392, 587], order: [1, 0, 2] },
  'niche-door': { rings: [330, 440, 659], order: [0, 2, 1] },
  'tally-door': { rings: [392, 587, 784], order: [2, 1, 0] },
  ear: { rings: [262, 349, 523], order: [1, 2, 0] },
};
export const BEAT = .34, doorKey = id => `door:${id}`, tuneOf = id => DOORS[id].order.map(i => DOORS[id].rings[i]), lasts = notes => notes.length * BEAT;       // BEAT: seconds from one note to the next
// The ring posts on Driftholm play the rings that they turn. hoops: from the inside out, so from high to low
const HOOPS = [784, 587, 392];
export const postTune = turns => turns.map(i => HOOPS[i]);

// What is sounding right now, so that its rings can light up. at: the place of the door, the same object for whoever draws it and whoever plays it
const now = new WeakMap();
export const sing = (at, order, wait = 0) => { now.set(at, { order, t: -wait }); };
// Once a frame. Returns which ring is lit, -1 between notes, or null when nothing sounds here
export function ringing(at, dt) {
  const s = now.get(at); if (!s) return null; s.t += dt; if (s.t < 0) return -1; const i = Math.floor(s.t / BEAT); if (i >= s.order.length) { now.delete(at); return null; } return s.t % BEAT < BEAT * .85 ? s.order[i] : -1;
}
