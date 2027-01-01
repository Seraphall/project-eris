// What the sound emitter can play. It repeats what ERIS has listened to: the call of an animal, or the tune of a door that listens. No rendering, so the tests can use it.
// An animal that is called comes over: one that can be a friend waits to be offered something, and the others play a moment of their own, see acts/moments.js.
// What ERIS knows is in the kit and goes to every world: the id of an animal, or doorKey() of a door.
export const LISTEN = 12, CALL = 20;       // in metres: how close ERIS has to be to learn a call, and how far one that it plays carries
// The cloudwhale only comes to the edge of an island, and only when it is called (see sky/whale.js), but its song goes all the way around them, and it hears just as well
const LOUD = { cloudwhale: 60 };
export const reachOf = (id, r) => LOUD[id] || r;
// Animals without a call. Fish and snails only splash, and emberflies talk in light.
export const SILENT = new Set(['silverskip', 'threadfin', 'glassfin', 'cupsnail', 'emberfly']);
// How much louder or softer than in the wild ERIS plays a call, so that all of them come out about as loud. Set by measuring them, see MIX in sfx.js. Anything not listed is played at 1.4.
const GAIN = { cloudwhale: .3, gardenback: .5, lullseal: .5, dewback: .6, anchorback: .6, mufflox: .7, moonhart: .7, slumberback: .7, pipfox: .8, hushowl: .8, tidestilt: .8, ribbonray: .8, thawgoose: .9, galewarden: 1, skitter: 1.6, foamgull: 1.4, hopper: 2, heron: 2, tuftling: 2.4, wellnewt: 3, duskwing: 2.4, petalwing: 2.2, mistback: 2.4, capling: 2.8, rootboar: 3.4, barkling: 4, knockshell: 2.2, sailback: 2.8, tipplover: 2.4, flurrykin: 2.8, puffkit: 2.4, dripnewt: 2.2, rooftern: 2.8, sillmarten: 2.4, drifteel: 2.2, tilecrab: 4, ridgeclaw: 4.5, wren: 4.5, veilswift: 5, dunepip: 4.5, mosshare: 4, kitefinch: 4.5, rootpup: 5, thunderhare: 4.5 };
export const gainOf = id => GAIN[id] ?? 1.4;
export const calls = e => e?.kind === 'Animal' && !SILENT.has(e.id);

// Every door has three notes, one for each ring around its middle. rings: their pitches in Hz, from the outer ring inward, which goes from low to high.
// order: its tune, as which ring sounds when. The first three are the start of it, and ERIS plays that back before the door hums all of it. The same ring never comes twice in a row, because its light would hardly blink.
export const DOORS = {
  'gorge-door': { rings: [294, 392, 587], order: [1, 0, 2, 0, 1] },
  'niche-door': { rings: [330, 440, 659], order: [0, 2, 1, 2] },
  'tally-door': { rings: [392, 587, 784], order: [2, 1, 0, 1] },
  ear: { rings: [262, 349, 523], order: [1, 2, 0, 1, 2] },
};
export const START = 3, HUM = .52, BEAT = .34, doorKey = id => `door:${id}`, tuneOf = id => DOORS[id].order.map(i => DOORS[id].rings[i]), lasts = notes => notes.length * BEAT;       // BEAT: seconds from one note to the next, and HUM the same for a door, which takes its time
// The ring posts on Driftholm play the rings that they turn. hoops: from the inside out, so from high to low
const HOOPS = [784, 587, 392];
export const postTune = turns => turns.map(i => HOOPS[i]);

// What is sounding right now, so that its rings can light up. at: the place of the door, the same object for whoever draws it and whoever plays it
const now = new WeakMap();
export const sing = (at, order, wait = 0, beat = BEAT) => { now.set(at, { order, t: -wait, beat }); };
// Once a frame. Returns which ring is lit, -1 between notes, or null when nothing sounds here
export function ringing(at, dt) {
  const s = now.get(at); if (!s) return null; s.t += dt; if (s.t < 0) return -1; const i = Math.floor(s.t / s.beat); if (i >= s.order.length) { now.delete(at); return null; } return s.t % s.beat < s.beat * .85 ? s.order[i] : -1;
}

// Playing a door's tune back to it: it hums the start, ERIS answers note by note, then it hums all of it, and ERIS answers again. ERIS has all the time in the world.
// A wrong note only makes the door hum that part again, a little slower. again() asks for that too.
// take() gives what happened since: 'hum' (the door starts), 'turn' (ERIS may play), 'note', 'wrong', 'more' (the first part was right), 'done', and 'open' once the last note has faded.
export function makeAnswer(id) {
  const { order } = DOORS[id], parts = [START, order.length], c = {
    part: 0, parts: parts.length, got: 0, mine: false, done: false, wrong: false, last: -1, beat: HUM, events: [],
    get notes() { return order.slice(0, parts[Math.min(c.part, parts.length - 1)]); },
    take() { const e = c.events; c.events = []; return e; },
    update(dt) { if (c.mine || (left -= dt) > 0) return; const f = then; then = () => { left = Infinity; }; f(); },
    // i: which ring. Returns false while it is not ERIS's turn
    play(i) {
      if (!c.mine) return false; const right = c.notes[c.got] === i; c.last = i; c.events.push('note');
      if (!right) { c.beat = Math.min(HUM * 1.4, c.beat * 1.2); c.events.push('wrong'); c.got = 0; hum(1.3); c.wrong = true; return true; }
      if (++c.got < c.notes.length) return true; c.part++;
      if (c.part < parts.length) { c.events.push('more'); hum(1.2); } else { c.mine = false; c.done = true; c.events.push('done'); left = .7; then = () => { left = Infinity; c.events.push('open'); }; }
      return true;
    },
    again() { if (!c.mine) return false; c.got = 0; hum(.15); return true; },
  };
  let left = 0, then = () => {}; const hum = wait => { c.mine = c.wrong = false; c.waits = true; left = wait; then = () => { c.wrong = c.waits = false; c.got = 0; c.events.push('hum'); left = c.notes.length * c.beat + .1; then = () => { c.mine = true; c.events.push('turn'); }; }; };
  hum(.9); return c;
}
