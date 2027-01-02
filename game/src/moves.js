// What ERIS's body does while it works, plays and waits. No rendering, so the tests can use it.
// Every move is a pose for a moment in time, in robot space: x to ERIS's left, y up from the floor, z ahead, in metres. eris.update() takes it as `pose` and eases into it.
// Pairs are [right, left]. hand: wrist, elbow and knee: which way they bend, dir and back: where the hand points and where its back faces, curl: [index, other finger, thumb].
import { clamp, lerp, smooth } from './level.js';

const { sin, cos, PI, max, min, abs } = Math;
const pair = (x, y, z) => [[-x, y, z], [x, y, z]];
const STAND = {
  hip: [0, .62, 0], tilt: [0, 0, 0], bend: [0, 0, 0], look: [.04, 0, 0], ear: [0, .06], rock: [0],
  hand: pair(.3, .665, .05), elbow: pair(.6, 0, -1), dir: pair(.22, -1, .12), back: pair(1, 0, .1), curl: [[.18, .3, .1], [.18, .3, .1]], foot: [[-.1, 0, -.035], [.105, 0, .04]], knee: pair(.12, 0, 1),
};
const mix = (a, b, k) => Array.isArray(a) ? a.map((v, i) => mix(v, b[i], k)) : typeof a === 'object' ? Object.fromEntries(Object.keys(a).map(n => [n, mix(a[n], b[n], k)])) : a + (b - a) * k;
const blend = (a, b, k) => Object.fromEntries(Object.keys(STAND).map(n => [n, mix(a[n] ?? STAND[n], b[n] ?? STAND[n], k)]));
const at = (t, ...stops) => {       // a value or a list that passes through [time, value] stops, resting at each
  if (t <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) if (t < stops[i][0]) return mix(stops[i - 1][1], stops[i][1], smooth(stops[i - 1][0], stops[i][0], t)); return stops.at(-1)[1];
};
const through = (t, ...stops) => { let a = stops[0]; if (t <= a[0]) return blend(a[1], a[1], 0); for (const b of stops.slice(1)) { if (t < b[0]) return blend(a[1], b[1], smooth(a[0], b[0], t)); a = b; } return blend(a[1], a[1], 0); };
const beat = (t, from, to) => sin(PI * clamp((t - from) / (to - from)));       // up and down once

// Hands
const flat = { dir: pair(.05, 1, .4), back: pair(0, .4, -1), curl: [[.05, .05, .1], [.05, .05, .1]] };       // palms against something ahead
const fists = [[1, 1.1, .6], [1, 1.1, .6]], cup = [[.35, .4, .2], [.35, .4, .2]], IDLE = STAND.curl[1];
const wide = { elbow: pair(.8, -.5, -.5) }, hung = i => ({ hand: STAND.hand[i], elbow: STAND.elbow[i], dir: STAND.dir[i], back: STAND.back[i], curl: STAND.curl[i] });
// One arm does something and the other hangs or rests. i: 0 right, 1 left
const arms = (right, left = hung(1)) => Object.fromEntries(['hand', 'elbow', 'dir', 'back', 'curl'].map(k => [k, [right[k] ?? hung(0)[k], left[k] ?? hung(1)[k]]]));
// Down on the haunches by a share k
const DOWN = { hip: [0, .3, -.1], tilt: [.12, -.06, 0], bend: [.3, -.06, 0], look: [.12, 0, 0], foot: [[-.12, 0, .08], [.14, 0, -.02]], knee: [[-.35, .6, 1], [.4, .3, 1]] };
const low = (k, more = {}) => ({ ...blend({ bend: [.06, 0, 0], look: [.12, 0, 0], foot: [[-.11, 0, -.04], [.12, 0, .06]] }, { ...DOWN, hand: STAND.hand }, k), ...more });
const REST_KNEE = { hand: [.2, .36, .2], elbow: [1, .1, -.4], dir: [-.3, -.5, .8], back: [.3, .8, .5], curl: [.4, .5, .2] };
const free = k => k > .5 ? REST_KNEE : hung(1);

// --- Things ERIS does to what is in front of it. h: how high that is, in metres above ERIS's feet.
// sec: how long it takes. hit: when it has its effect. close: ERIS steps up to it first.
export const MOVES = {
  push: { sec: 1.5, hit: .75, close: true, pose(t, h) {
    const y = clamp(h, .6, 1), set = { ...flat, ...wide, hip: [0, .57, -.05], tilt: [.1, 0, 0], bend: [.12, 0, 0], look: [.02, 0, 0], hand: pair(.14, y, .3), foot: [[-.1, 0, -.2], [.11, 0, .1]] };
    const heave = { ...set, hip: [0, .52, .03], tilt: [.32, 0, 0], bend: [.18, 0, 0], look: [-.2, 0, 0], ear: [0, .5], hand: pair(.14, y - .03, .4), foot: [[-.12, 0, -.32], [.11, 0, .06]] }, give = { ...heave, hip: [0, .55, .1], hand: pair(.14, y, .46), foot: [[-.12, 0, .16], [.11, 0, -.16]] };
    const p = through(t, [0, STAND], [.22, set], [.45, heave], [.72, heave], [1.02, give], [1.18, give], [1.5, STAND]); p.hand = p.hand.map(v => [v[0], v[1], v[2] + sin(t * 46) * .004 * beat(t, .4, .8)]); return p;
  } },
  turn: { sec: 1.6, hit: .5, close: true, pose(t, h) {
    const y = clamp(h, .6, 1), a = at(t, [.2, -.75], [.68, .75], [.86, -.75], [1.3, .75]), off = beat(t, .66, .88), r = .13, k = at(t, [0, 0], [.2, 1], [1.34, 1], [1.6, 0]);
    const hands = [PI, 0].map(b => [cos(b + a) * r, y + sin(b + a) * r, .36 - off * .07]);
    return blend(STAND, { ...wide, hip: [a * .03, .57, -.02], tilt: [.08, 0, a * .05], bend: [.12, a * -.12, a * .22], look: [.1, 0, -a * .12], ear: [0, .3], hand: hands, dir: pair(-.25, .1, 1), back: pair(.8, .7, 0), curl: mix(fists, cup, off), foot: [[-.16, 0, -.08], [.17, 0, .06]] }, k);
  } },
  pull: { sec: 1.6, hit: .85, close: true, pose(t, h) {
    const y = clamp(h, .5, 1), grab = { ...wide, hip: [0, .56, 0], tilt: [.14, 0, 0], bend: [.16, 0, 0], look: [.12, 0, 0], hand: pair(.06, y, .4), dir: pair(-.1, 0, 1), back: pair(.7, .8, 0), curl: fists, foot: [[-.13, 0, .1], [.14, 0, .02]] };
    const strain = { ...grab, hip: [0, .5, -.17], tilt: [-.16, 0, 0], bend: [.12, 0, 0], look: [-.05, 0, 0], ear: [0, .6], hand: pair(.06, y - .02, .24) }, pop = { ...grab, hip: [0, .6, -.09], tilt: [-.16, 0, 0], bend: [-.05, 0, 0], look: [.1, 0, 0], hand: pair(.06, .95, .16), foot: [[-.12, 0, -.2], [.13, 0, .06]] }, see = { ...pop, hip: [0, .61, -.03], tilt: [0, 0, 0], bend: [.08, 0, 0], look: [.42, 0, .1], ear: [0, 0], hand: pair(.06, .92, .25), back: pair(.5, -.8, 0), curl: cup };
    const p = through(t, [0, STAND], [.2, grab], [.42, strain], [.78, strain], [.92, pop], [1.1, see], [1.35, see], [1.6, STAND]), shake = beat(t, .4, .82); p.hip = [p.hip[0] + sin(t * 40) * .006 * shake, p.hip[1], p.hip[2]]; return p;
  } },
  pick: { sec: 1.15, hit: .45, close: true, pose(t, h) {
    const k = smooth(.85, .35, h), y = clamp(h, .12, 1), left = free(k), grab = low(k, arms({ hand: [-.07, y, .36], elbow: [-.7, -.5, -.3], dir: [.1, -.35, 1], back: [-.4, 1, .2], curl: [.25, .4, .1] }, left)), nip = { ...grab, curl: [[.85, .95, .5], left.curl] }, up = low(k * .6, { ...arms({ hand: [-.08, y + .12, .27], elbow: [-.7, -.5, -.3], dir: [.2, .1, 1], back: [-.7, -.6, 0], curl: [.8, .9, .5] }, left), look: [.32, -.06, .08] });
    return through(t, [0, STAND], [.28, grab], [.42, nip], [.64, up], [.78, up], [.98, { ...arms({ hand: [-.17, .72, .1], elbow: [-1, .1, -.7], dir: [.6, -.7, .1], back: [-.6, .3, .6], curl: [.7, .8, .4] }), look: [.2, -.2, 0], bend: [.05, 0, .05] }], [1.15, STAND]);
  } },
  plant: { sec: 1.7, hit: .6, close: true, pose(t) {
    const y = at(t, [.35, .16], [.55, .07], [.72, .15], [.84, .08], [.96, .15], [1.08, .08], [1.2, .16]), dig = low(1, { hip: [0, .27, -.06], bend: [.5, 0, 0], look: [.24, 0, 0], ear: [0, 0], hand: pair(.07, y, .33), elbow: pair(1, .1, -.3), dir: pair(-.1, -.7, .8), back: pair(.1, .8, .5), curl: t < .6 ? [[.5, .5, .4], [.5, .5, .4]] : [[.05, .05, .1], [.05, .05, .1]] });
    return through(t, [0, STAND], [.32, dig], [1.25, dig], [1.7, STAND]);
  } },
  press: { sec: .95, hit: .42, close: true, pose(t, h) {
    const y = clamp(h, .7, 1.22), z = at(t, [.26, .27], [.4, .37], [.56, .28]), one = { ...arms({ hand: [-.08, y, z], elbow: [-.6, -.9, -.2], dir: [.05, .1, 1], back: [-.3, 1, 0], curl: [0, 1.45, .75] }), hip: [0, .61, 0], bend: [.08, .08, 0], look: [(.95 - y) * .5, 0, .05], ear: [0, 0], foot: [[-.1, 0, .03], [.11, 0, -.05]] };
    return through(t, [0, STAND], [.24, one], [.62, one], [.95, STAND]);
  } },
  knock: { sec: 1.15, hit: .4, close: true, pose(t, h) {
    const y = clamp(h, .75, 1.1), z = .2 + .17 * max(beat(t, .28, .46), beat(t, .5, .68)), one = { ...arms({ hand: [-.13, y + .06, z], elbow: [-.8, -.9, -.1], dir: [.1, 1, .25], back: [0, .25, -1], curl: fists[0] }), bend: [.06, .06, 0], look: [.02, .1, .1], ear: [0, -.1], foot: [[-.1, 0, .03], [.11, 0, -.05]] };
    return through(t, [0, STAND], [.24, one], [.85, one], [1.15, STAND]);
  } },
  // Something that should give, and doesn't
  attempt: { sec: 1.7, hit: .8, close: true, pose(t, h) {
    const y = clamp(h, .65, 1), lean = { ...flat, ...wide, hip: [0, .55, 0], tilt: [.2, 0, 0], bend: [.14, 0, 0], look: [-.08, 0, 0], ear: [0, .4], hand: pair(.13, y, .38), foot: [[-.11, 0, -.22], [.11, 0, .08]] }, back = { hip: [0, .62, -.05], tilt: [-.05, 0, 0], look: [-.05, .06, .26], ear: [0, -.1], ...arms({ hand: [-.27, .74, .12], elbow: [-1, 0, -.6], dir: [-.2, -.5, .9], back: [-.2, -.6, -.4], curl: IDLE }), foot: [[-.11, 0, -.1], [.11, 0, .03]] };
    const p = through(t, [0, STAND], [.24, lean], [.8, lean], [1.08, back], [1.4, back], [1.7, STAND]), jolt = max(beat(t, .3, .48), beat(t, .54, .74)); p.hip = [p.hip[0], p.hip[1] - jolt * .02, p.hip[2] + jolt * .04]; p.tilt = [p.tilt[0] + jolt * .07, 0, 0]; return p;
  } },
  // Up from where it lies, with both hands under it
  lift: { sec: 1.4, hit: .55, close: true, pose(t, h) {
    const y = clamp(h, .14, 1), k = smooth(.8, .3, y), under = low(k, { ...HELD, ...wide, hand: pair(.1, y - .04, .33), look: [.2, 0, 0] }), up = { ...HELD, hip: [0, .6, -.03], bend: [-.05, 0, 0], look: [.16, 0, 0], ear: [0, 0], hand: pair(.1, .9, .24) };
    return through(t, [0, STAND], [.34, under], [.56, under], [.95, up], [1.2, up], [1.4, { ...HELD, look: [.12, 0, 0] }]);
  } },
  place: { sec: 1.5, hit: .75, close: true, pose(t, h) {
    const y = clamp(h, .3, 1.12), k = smooth(.75, .3, y), high = { ...HELD, hip: [0, .62, -.02], bend: [-.05, 0, 0], look: [.05, 0, 0], hand: pair(.1, min(1.18, y + .14), .26) }, set = low(k, { ...HELD, tilt: [.16, 0, 0], bend: [.2, 0, 0], look: [.12, 0, 0], hand: pair(.11, y, .4) }), off = { ...set, ...flat, tilt: [.02, 0, 0], bend: [.02, 0, 0], hand: pair(.2, y + .02, .28), look: [.1, 0, .08] };
    return through(t, [0, HELD], [.36, high], [.66, set], [.82, set], [1.02, off], [1.2, off], [1.5, STAND]);
  } },
  // Opens both hands and lets go, looking down after it
  drop: { sec: 1.1, hit: .3, pose(t) {
    const open = { ...HELD, hand: pair(.2, .82, .24), back: pair(.9, -.45, 0), look: [.3, 0, 0], curl: flat.curl }; return through(t, [0, HELD], [.34, open], [.7, open], [1.1, STAND]);
  } },
  // The heat core sits on ERIS's back, and the warmth comes out of its palms
  heat: { sec: 2, hit: 1, close: true, pose(t, h) {
    const y = clamp(h, .35, 1), k = smooth(.7, .3, y), s = sin(t * 38) * .004 * beat(t, .4, 1.4), hold = low(k, { ...flat, ...wide, look: [.04, 0, 0], ear: [0, .4], hand: pair(.1, y, .34).map(([a, b, c]) => [a + s, b, c]), foot: [[-.13, 0, -.12], [.13, 0, .08]] });
    return through(t, [0, STAND], [.32, hold], [1.05, { ...hold, tilt: [.14, 0, 0] }], [1.4, hold], [1.65, { ...flat, hand: pair(.12, .95, .2), look: [.3, 0, 0], curl: cup }], [2, STAND]);
  } },
  // Listens closely, with a hand beside its ear: to the call of an animal, or the tune of a door
  hear: { sec: 2.4, hit: .4, pose(t) {
    const ear = { ...arms({ hand: [-.27, 1.15, .02], elbow: [-1, -.5, 0], dir: [.1, 1, .35], back: [-.8, .1, -.6], curl: [.15, .25, .3] }), bend: [.1, -.08, .05], look: [-.04, -.24, .2], ear: [0, -.25] };
    return through(t, [0, STAND], [.4, ear], [1.2, { ...ear, look: [-.02, -.2, .26] }], [2, ear], [2.4, STAND]);
  } },
  // The sound emitter is the collar of horns on ERIS's chest: a breath in, then the note
  note: { sec: 1.6, hit: .5, pose(t) {
    const breath = { hip: [0, .58, -.03], bend: [.12, 0, 0], look: [.2, 0, 0], ear: [0, .5], hand: pair(.2, .78, .16), elbow: pair(1, -.2, -.6), dir: pair(-.3, .2, .9), back: pair(.8, .3, 0), curl: fists }, sing = { hip: [0, .635, .01], bend: [-.2, 0, 0], look: [-.26, 0, 0], ear: [0, -.2], hand: pair(.36, .74, -.12), elbow: pair(.6, 0, -1), dir: pair(.7, -.6, -.2), back: pair(.3, .5, -.8), curl: flat.curl, foot: [[-.15, 0, -.03], [.15, 0, .03]] };
    const p = through(t, [0, STAND], [.34, breath], [.56, sing], [1.2, sing], [1.6, STAND]); p.bend = [p.bend[0] + sin(t * 30) * .012 * beat(t, .5, 1.25), 0, 0]; return p;
  } },
  // Presses the pod, then steps back with its arms spread to watch it unfold
  setup: { sec: 2.6, hit: .5, close: true, pose(t, h) { return t < .7 ? MOVES.press.pose(min(t, .6), min(h, 1)) : through(t, [.7, MOVES.press.pose(.6, min(h, 1))], [1.05, SPREAD], [2.1, SPREAD], [2.6, STAND]); } },
  // A wave for an animal that stays wild
  greet: { sec: 2.2, hit: .4, pose: t => blend(STAND, wave(t), at(t, [0, 0], [.45, 1], [1.7, 1], [2.2, 0])) },
  look: { sec: 1.6, hit: .5, pose(t, h) {
    const k = smooth(1, .3, h), see = low(k * .75, { bend: [.3, 0, 0], look: [.2, sin(t * 3.2) * .22, .14], ear: [0, -.1], ...arms({}, k > .5 ? REST_KNEE : { hand: [.12, .8, .2], elbow: [1, -.4, -.4], dir: [-.4, .9, .3], back: [.3, .1, 1], curl: [.2, .8, .4] }) }); return through(t, [0, STAND], [.4, see], [1.2, see], [1.6, STAND]);
  } },
  shake: { sec: 1.9, hit: .5, close: true, pose(t, h) {
    const y = clamp(h, .7, 1.05), give = { ...arms({ hand: [-.1, y + sin(t * 11) * .05 * beat(t, .5, 1.5), .37], elbow: [-.6, -.9, -.2], dir: [.15, .05, 1], back: [-1, .2, 0], curl: [.5, .5, .1] }), bend: [.08, .1, 0], look: [-.12, 0, .12], ear: [0, 0], foot: [[-.1, 0, .05], [.11, 0, -.06]] }; return through(t, [0, STAND], [.35, give], [1.5, give], [1.9, STAND]);
  } },
};
// Something in both hands, held in front of the chest. The palms face up.
export const HELD = { hand: pair(.1, .84, .2), elbow: pair(1, -.6, -.5), dir: pair(-.45, .05, .9), back: pair(.25, -1, 0), curl: cup };
const SPREAD = { hip: [0, .62, -.04], tilt: [-.06, 0, 0], bend: [-.12, 0, 0], look: [-.14, 0, 0], ear: [0, -.1], hand: pair(.4, 1.04, .14), elbow: pair(.5, -1, -.3), dir: pair(.8, .5, .3), back: pair(0, -.5, -1), curl: flat.curl, foot: [[-.16, 0, -.08], [.16, 0, 0]] };

// Which move goes with what the interact button says: the whole text, or else its first word. A use can also name its own as `move`.
const DO = {
  Ask: 'look', Greet: 'greet', Say: 'look', Let: 'look', Pick: 'lift', Lay: 'place', Drop: 'drop', Push: 'push', Tune: 'push', Send: 'push', Stand: 'push', Turn: 'turn', Close: 'turn', Take: 'pull', Pull: 'pull', Collect: 'pick', Gather: 'pick', Plant: 'plant', Fit: 'place', Tie: 'place', Place: 'place', Light: 'place', Lift: 'lift', Melt: 'heat', Warm: 'heat',
  Sound: 'note', Play: 'note', Call: 'note', Answer: 'note', Ring: 'knock', Try: 'attempt', Look: 'look', Listen: 'hear', Set: 'setup', Use: 'press', Read: 'press', Return: 'press', Recharge: 'press', Visit: 'press', Tend: 'press', Touch: 'press', Slow: 'press', Wake: 'press', Open: 'press', Climb: 'press', Lean: 'look',
  'Call it back': 'push', 'Open the sluice': 'turn', 'Open the headgate': 'turn', 'Take an ember': 'lift', 'Take the lens': 'lift', 'Take its hand': 'shake', 'Look at the mirror': 'attempt', 'Listen to the horn': 'look', 'Listen to the machine': 'look',
};
export const moveOf = (text, own) => own || DO[text] || DO[text.split(' ')[0]] || 'press';

// --- Hands on an animal. at: the place where it is touched, in robot space, and up: the way its surface faces there. Both come from touch.js.
const unit = ([x, y, z]) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], within = ([x, y, z]) => [clamp(x, -.36, .36), clamp(y, .06, 1.24), clamp(z, .1, .5)];
const PALM = .055, THICK = .036;       // metres from the wrist to the middle of the palm, and from there to its skin
// A hand laid flat on something. gap: how far over it. ahead: which way the fingers point, as far as the surface lets them
function laid({ at, up }, { gap = 0, ahead = [0, 0, 1], curl = [.1, .14, .1], side = -1 } = {}) {
  const n = unit(up), k = dot(ahead, n), dir = unit(ahead.map((v, i) => v - n[i] * k)); return { hand: within(at.map((v, i) => v - dir[i] * PALM + n[i] * (THICK + gap))), elbow: [side * .7, -.5, -.3], dir, back: n, curl };
}
// The body that goes with a hand at a height h: standing, down on the haunches, or bent right down to the ground
const NEAR = { hip: [0, .58, -.02], tilt: [.06, -.1, 0], bend: [.12, -.08, 0], look: [.12, -.04, .06], ear: [0, .1], foot: [[-.12, 0, .06], [.12, 0, -.08]], knee: [[-.2, .2, 1], [.2, .1, 1]] };
const stoop = (h, both = false) => blend({ ...NEAR, ...(both && { tilt: [.1, 0, 0], bend: [.16, 0, 0] }) }, mix({ ...DOWN, hip: [0, .27, -.08], tilt: [.14, 0, 0], bend: [.32, 0, 0], look: [.1, 0, .04], ear: [0, 0] }, { ...DOWN, hip: [0, .24, -.12], tilt: [both ? .36 : .46, 0, 0], bend: [both ? .5 : .72, 0, 0], look: [-.35, 0, .04], ear: [0, .1] }, smooth(.52, .2, h)), smooth(.86, .5, h));
const body = (h, both) => { const { hand, elbow, dir, back, curl, ...rest } = stoop(h, both); return { ...rest, look: [clamp(rest.look[0] + (.8 - h) * .25, -.4, .4), rest.look[1], rest.look[2]] }; }, spare = h => { const k = smooth(.86, .5, h), a = hung(1); return mix(a, REST_KNEE, k); };
const FRONT = { at: [-.15, .95, .4], up: [0, 1, 0] };

// --- Meeting animals. These go on for as long as the meeting does; t: seconds into it. spot: where the hand goes, { at, up }.
const wave = (t, k = 1) => ({ ...arms({ hand: [-.42 + sin(t * 9) * .06 * k, 1.18, .1], elbow: [-1, -.7, 0], dir: [-.2 + sin(t * 9) * .55 * k, 1, .1], back: [0, .1, -1], curl: [.02, .02, .05] }), bend: [0, 0, -.05], look: [.04, 0, .1], ear: [0, -.1] });
export const MEET = {
  wave: t => wave(t),
  // Knuckles on a shell
  knock: (t, { at } = FRONT) => { const h = at[1], up = .06 - .06 * max(beat(t % 1.5, .1, .3), beat(t % 1.5, .36, .56)); return { ...body(h), ...arms({ hand: within([at[0], h + .035 + up, at[2] - .075]), elbow: [-.8, -.1, -.3], dir: [.05, -.35 + up * 4, 1], back: [0, 1, .3], curl: fists[0] }, spare(h)) }; },
  // The palm up, and the food on it, right under the animal's mouth
  offer: (t, { at } = FRONT) => ({ ...body(at[1]), ...arms({ hand: within([at[0], at[1] - FOOD - .02, at[2] - .065]), elbow: [-.7, -.6, -.2], dir: [.05, -.12, 1], back: [-.05, -1, -.12], curl: [.05, .08, .1] }, spare(at[1])) }),
  // A perch for something with wings: the arm up, the rest dead still
  perch: () => ({ ...arms({ hand: [-.17, 1, .37], elbow: [-.6, -.9, -.2], dir: [.05, .06, 1], back: [-.1, -1, .08], curl: [0, .12, .1] }), bend: [.04, -.06, 0], look: [-.02, -.12, .05], ear: [0, 0], foot: [[-.12, 0, .03], [.12, 0, -.05]] }),
  pet: (t, { at, up } = FRONT) => ({ ...body(at[1]), ...arms(laid({ at, up: [up[0], max(.5, up[1]), up[2]] }), spare(at[1])) }),
};
// Where things sit in a hand that is held palm up, seen from the wrist: the food, and the feet of something that has landed
export const FOOD = .045, PERCH = [0, -.034, .08];

// --- On the way. Laid over the pose for walking, falling and so on.
// A breaststroke. p: 0 to 1, and the pull starts at 0, together with its sound. v: metres per second
export function swim(p, v = 0) {
  const k = clamp(v / 2.2), x = at(p, [0, .1], [.34, .37], [.6, .1], [1, .1]), y = at(p, [0, 1.02], [.34, .84], [.6, .76], [1, 1.02]), z = at(p, [0, .36], [.34, .1], [.6, .16], [1, .36]), fold = at(p, [0, 0], [.4, .1], [.68, 1], [.84, 0], [1, 0]), kick = beat(p, .68, .98);
  return { hip: [0, .62 + sin(p * 2 * PI) * .02, -.02], tilt: [lerp(.2, .62, k), 0, 0], bend: [.08 + fold * .08, 0, 0], look: [lerp(-.2, -.6, k), 0, 0], ear: [0, .4], hand: pair(x, y, z), elbow: pair(1, -.3, -.5), dir: [[-at(p, [0, -.1], [.3, 1], [.6, -.2], [1, -.1]), -.1, .8], [at(p, [0, -.1], [.3, 1], [.6, -.2], [1, -.1]), -.1, .8]], back: pair(.3, 1, .1), curl: flat.curl,
    foot: pair(.08 + fold * .06 + kick * .11, .1 + fold * .2, lerp(-.12, -.34, k) + fold * .14), knee: pair(.2 + fold * .9, 0, 1) };
}
// Under the wings. bank: how far it leans into a turn. flare: 0 to 1 just before it lands
export const glide = (t, bank = 0, flare = 0) => blend({
  hip: [0, .62, -.04], tilt: [.36, 0, 0], bend: [.12, 0, bank * -.35], look: [-.5, -bank * .5, 0], ear: [0, .5], hand: [[-.42, .98 - bank * .12, .06], [.42, .98 + bank * .12, .06]], elbow: pair(.3, -1, -.4), dir: pair(.95, .1, .3), back: pair(0, 1, .1), curl: [[.4, .5, .25], [.4, .5, .25]],
  foot: [[-.1 + bank * .16, .15 + sin(t * 2.3) * .035, -.31 + sin(t * 1.7) * .03], [.1 + bank * .16, .11 + sin(t * 2.3 + 2) * .035, -.34 + sin(t * 1.7 + 2) * .03]], knee: pair(.25, 0, 1),
}, { hip: [0, .62, .02], tilt: [-.2, 0, 0], bend: [-.05, 0, 0], look: [.2, 0, 0], ear: [0, -.1], hand: pair(.38, 1.1, .04), elbow: pair(.3, -1, -.4), dir: pair(.8, .5, .3), back: pair(0, .6, -.6), curl: flat.curl, foot: [[-.11, .1, .2], [.11, .05, .14]], knee: pair(.2, .2, 1) }, flare);
// Carried through the air by something that has hold of its back
export const dangle = t => ({ hip: [0, .64, -.05], tilt: [.16, sin(t * 1.9) * .14, sin(t * 2.4) * .06], bend: [.14, 0, 0], look: [.24, sin(t * 2.6) * .3, 0], ear: [0, -.2], hand: [[-.33, .86 + sin(t * 7) * .06, .16], [.33, .86 + sin(t * 7 + 2.4) * .06, .16]], elbow: pair(1, -.3, -.4), dir: pair(.5, -.3, .8), back: pair(.2, 1, 0), curl: IDLE && [IDLE, IDLE], foot: [[-.1, .12 + sin(t * 8) * .06, sin(t * 8) * .2], [.1, .12 - sin(t * 8) * .06, -sin(t * 8) * .2]] });
// Arms out of the water. sway: -1 to 1 with the steps
export const wade = sway => ({ hand: [[-.36, .99 + sway * .04, .1 + sway * .05], [.36, .99 - sway * .04, .1 - sway * .05]], elbow: pair(.5, -1, -.4), dir: pair(.8, .1, .6), back: pair(0, 1, 0), curl: [[.2, .3, .1], [.2, .3, .1]], bend: [.02, sway * .1, 0] });
// Leaning into the wind, one arm in front of the visor when it is strong. k: 0 to 1
export const against = k => ({ tilt: [.24 * k, 0, 0], bend: [.12 * k, 0, 0], look: [.12 * k, 0, 0], ear: [0, .06 + .8 * k] });

// --- Moments and idles. They start by themselves and end as soon as the player does something. face: goes with it unless ERIS already has a mood.
// on: 'sit' for what it does sitting down. shut(t): are the eyes closed?
const hop = (t, from, to, high) => beat(t, from, to) * high, lifted = (p, y) => ({ ...p, hip: [p.hip[0], p.hip[1] + y, p.hip[2]], foot: p.foot.map(f => [f[0], f[1] + y, f[2]]) });
const UP = { hip: [0, .63, 0], bend: [-.14, 0, 0], look: [-.24, 0, 0], ear: [0, -.2], hand: pair(.37, 1.25, .04), elbow: pair(1, -.3, -.3), dir: pair(.3, 1, .1), back: pair(.5, 0, -1), curl: fists }, CROUCH = { hip: [0, .47, -.05], tilt: [.16, 0, 0], bend: [.16, 0, 0], look: [-.1, 0, 0], hand: pair(.27, .66, -.08), elbow: pair(.5, 0, -1), curl: fists, foot: pair(.12, 0, 0) };
const PROUD = { hip: [0, .612, 0], bend: [-.1, 0, 0], look: [-.1, .12, 0], ear: [0, .1], hand: pair(.196, .715, 0), elbow: pair(1, -.05, -.45), dir: pair(-.3, -.5, .8), back: pair(.9, .3, .3), curl: [[.7, .8, .3], [.7, .8, .3]], foot: pair(.18, 0, 0), knee: pair(.4, 0, 1) };
export const EMOTES = {
  found: { sec: 1.2, face: 'happy', pose: t => lifted(through(t, [0, STAND], [.18, { ...CROUCH, hip: [0, .54, -.03] }], [.42, { ...arms({ hand: [-.22, 1.24, .12], elbow: [-1, -.4, 0], dir: [.1, 1, .1], back: [-1, 0, .3], curl: fists[0] }, { ...hung(1), curl: fists[1] }), bend: [-.06, .1, .06], look: [-.14, 0, 0], ear: [0, -.1] }], [.62, { ...arms({ hand: [-.2, .98, .22], elbow: [-1, -.8, -.3], dir: [.1, 1, .2], back: [-1, 0, .3], curl: fists[0] }), bend: [.05, 0, 0] }], [.85, { ...arms({ hand: [-.2, 1.02, .22], elbow: [-1, -.8, -.3], dir: [.1, 1, .2], back: [-1, 0, .3], curl: fists[0] }) }], [1.2, STAND]), hop(t, .24, .54, .1)) },
  cheer: { sec: 4.6, face: 'happy', pose: t => { const p = through(t, [0, STAND], [.24, CROUCH], [.42, UP], [.7, CROUCH], [.88, UP], [1.16, CROUCH], [1.34, UP], [1.66, UP], [2, { ...SPREAD }], [2.9, { ...SPREAD, look: [-.2, .3, 0], bend: [-.12, .14, 0] }], [3.3, PROUD], [4.2, PROUD], [4.6, STAND]); return lifted(p, hop(t, .3, .66, .2) + hop(t, .76, 1.12, .2) + hop(t, 1.22, 1.58, .3)); } },
  fitted: { sec: 3.4, face: 'happy', pose: t => { const side = s => ({ bend: [.02, s * .3, 0], look: [.3, s * .55, 0], hand: pair(.33, .9, .16), elbow: pair(1, -.5, -.5), dir: pair(.4, .3, .9), back: pair(.2, -1, 0), curl: cup }), flex = { hand: pair(.3, 1.17, .04), elbow: pair(1, -.35, 0), dir: pair(-.4, 1, .1), back: pair(.5, .2, -1), curl: fists, bend: [-.1, 0, 0], look: [-.05, 0, 0] }; return through(t, [0, STAND], [.35, side(-1)], [.8, side(-1)], [1.15, side(1)], [1.5, side(1)], [1.8, flex], [2.3, flex], [2.6, PROUD], [3.1, PROUD], [3.4, STAND]); } },
  proud: { sec: 2.6, face: 'happy', pose: t => through(t, [0, STAND], [.35, PROUD], [2.2, PROUD], [2.6, STAND]) },
  slam: { sec: .85, pose: t => through(t, [0, SLAM], [.36, SLAM], [.85, STAND]) },
  start: { sec: .9, face: 'surprised', pose: t => lifted(through(t, [0, STAND], [.14, { bend: [-.18, 0, 0], look: [-.2, 0, 0], ear: [0, -.3], hand: pair(.36, 1, .14), elbow: pair(1, -.3, -.4), dir: pair(.5, .8, .3), back: pair(0, .2, -1), curl: flat.curl }], [.45, { look: [.05, .4, 0] }], [.7, { look: [.05, -.4, 0] }], [.9, STAND]), hop(t, .02, .26, .07)) },
  // The two answers at the end
  spoke: { sec: 3, pose: t => { const h = { ...arms({ hand: [-.02, .9, .17], elbow: [-1, -.5, -.1], dir: [.9, .25, .1], back: [0, .1, 1], curl: [.05, .1, .1] }), bend: [-.08, 0, 0], look: [-.12, 0, 0], ear: [0, 0] }; return through(t, [0, STAND], [.6, h], [2.4, h], [3, STAND]); } },
  silent: { sec: 3, pose: t => { const h = { hip: [0, .6, -.02], bend: [.12, 0, 0], look: [.5, 0, 0], ear: [0, .7], hand: pair(.1, .67, .17), elbow: pair(1, 0, -.4), dir: pair(-.7, -.5, .3), back: pair(.3, .4, .9), curl: cup }; return through(t, [0, STAND], [.8, h], [2.4, h], [3, STAND]); } },
  // Idles
  stretch: { sec: 3.2, shut: t => t > .8 && t < 1.9, pose: t => { const up = { hip: [0, .635, 0], bend: [-.2, 0, 0], look: [-.3, 0, 0], ear: [0, .5], hand: pair(.4, 1.22, -.05), elbow: pair(1, -.3, -.4), dir: pair(.45, 1, -.1), back: pair(.5, 0, -1), curl: fists, foot: pair(.12, 0, 0) }; return through(t, [0, STAND], [.7, up], [1.25, { ...up, bend: [-.12, 0, .2] }], [1.8, { ...up, bend: [-.12, 0, -.2] }], [2.5, { hand: pair(.4, .82, .02), dir: pair(.8, -.6, 0) }], [3.2, STAND]); } },
  visor: { sec: 2.6, face: 'confused', pose: t => { const z = .27 - .035 * max(beat(t, .6, .78), beat(t, .84, 1.02), beat(t, 1.5, 1.68)), tap = { ...arms({ hand: [-.17, 1.16, z], elbow: [-1, -.6, .1], dir: [.45, .55, -.5], back: [-.6, .2, 1], curl: [.1, 1.45, .75] }), look: [.1, 0, t > 1.1 ? -.16 : .1], ear: [0, 0] }; return through(t, [0, STAND], [.5, tap], [2.05, tap], [2.6, STAND]); } },
  arm: { sec: 3.8, tool: t => t > .3 && t < 2.8, pose: t => { const see = r => ({ ...arms(hung(0), { hand: [.17, .93, .27], elbow: [1, -.7, -.2], dir: [-.25, .75, .6], back: [cos(r), 0, sin(r)], curl: [.1, .1, .1] }), bend: [.04, .1, 0], look: [.32, .24, .1], ear: [0, 0] }); return through(t, [0, STAND], [.45, see(.2)], [1.4, see(.2)], [2.1, see(1.5)], [2.7, see(1.5)], [3.4, STAND]); } },
  flower: { sec: 4.2, face: 'happy', pose: t => { const see = low(1, { ...arms({ hand: [-.08, .36, .36], elbow: [-.8, -.4, -.2], dir: [.1, .1, 1], back: [-.5, -.8, 0], curl: [.2, .5, .2] }, REST_KNEE), look: [.24, -.05, sin(t * 2.2) * .12], ear: [0, -.1] }); return through(t, [0, STAND], [.7, see], [3.5, see], [4.2, STAND]); } },
  // yaw: which way the animal is, seen from ERIS
  watch: { sec: 4, face: 'happy', pose: (t, yaw = 0) => { const y = clamp(yaw, -1.1, 1.1), see = { look: [.12, y * .85, .1], bend: [.05, y * .3, 0], ear: [0, -.15] }; return through(t, [0, STAND], [.45, see], [3.4, see], [4, STAND]); } },
  drops: { sec: 4.4, face: 'happy', pose: t => { const out = { ...arms({ hand: [-.13, .98, .33], elbow: [-.7, -.8, -.2], dir: [.05, .05, 1], back: [0, -1, .1], curl: [.15, .2, .1] }), look: [t > 1.9 ? .24 : -.42, -.08, .06], bend: [t > 1.9 ? .06 : -.06, 0, 0], ear: [0, 0] }; return through(t, [0, STAND], [.6, out], [3.8, out], [4.4, STAND]); } },
  shiver: { sec: 3, face: 'speechless', pose: t => { const s = sin(t * 52) * .007 * beat(t, .1, 2.9), hug = { hip: [s, .585, 0], tilt: [.05, 0, 0], bend: [.16, 0, s * 2], look: [.16, s * 3, 0], ear: [0, .8], hand: [[.1 + s, .86, .19], [-.1 + s, .8, .21]], elbow: pair(1, -.7, 0), dir: [[1, .35, -.1], [-1, .35, -.1]], back: pair(0, .1, 1), curl: cup, foot: pair(.06, 0, 0) }; return through(t, [0, STAND], [.35, hug], [2.6, hug], [3, STAND]); } },
  doze: { sec: 1e9, on: 'sit', face: 'neutral', shut: t => t > 1.4 || t > .5 && t < .9, pose: t => { const k = smooth(0, 2.6, t), nod = beat(t % 9, 7.6, 9) * .14; return { bend: [.42 + k * .1 + sin(t * 1.1) * .02, 0, k * .05], look: [.42 + k * .34 - nod, .1, .06 + k * .14], ear: [0, .75 + k * .3] }; } },
};
const SLAM = { hip: [0, .3, -.02], tilt: [.3, 0, 0], bend: [.32, -.1, 0], look: [-.25, 0, 0], ear: [0, .5], ...arms({ hand: [-.14, .1, .32], elbow: [-1, .2, -.3], dir: [0, -1, .35], back: [0, .35, 1], curl: [.3, .3, .3] }, { hand: [.4, .62, -.12], elbow: [.6, .2, -1], dir: [.7, -.4, -.4], back: [.3, 1, 0], curl: IDLE }), foot: [[-.15, 0, -.18], [.15, 0, .12]], knee: [[-.4, .2, 1], [.4, .5, 1]] };
// Which idle comes next. now: { rain, cold, near: an animal, plants, ship }. Never the same one twice in a row.
export function idle(now, last, random = Math.random) {
  const list = ['stretch', 'visor', 'arm', ...(now.near ? ['watch', 'watch'] : []), ...(now.plants ? ['flower'] : []), ...(now.rain ? ['drops', 'drops', 'drops'] : []), ...(now.cold ? ['shiver', 'shiver', 'shiver'] : [])].filter(n => n !== last);
  return list[Math.floor(random() * list.length) % list.length];
}

// --- For the scenes with a camera of their own
export const looking = (t, k = 1) => ({ look: [-.06, sin(t * 2.6) * .75 * k, 0], bend: [0, sin(t * 2.6 - .35) * .26 * k, 0], ear: [0, -.1] });
export const goodbye = t => wave(t, 1);
// Out of the charging cradle: hands on the seat, up, and a shake of the head
export const rising = t => { const push = { hip: [0, .4, -.1], tilt: [.34, 0, 0], bend: [.3, 0, 0], look: [.1, 0, 0], ear: [0, .5], hand: pair(.24, .3, -.08), elbow: pair(1, .2, -.6), dir: pair(.1, -1, .1), curl: cup, foot: pair(.11, 0, .06) }, p = through(t, [0, push], [.3, push], [.62, STAND], [1.1, STAND]); p.look = [p.look[0], p.look[1] + sin(t * 24) * .3 * beat(t, .55, 1.05), 0]; return p; };
// Bent over an ecodome with its hands on its knees, by a share k
export const leaning = k => blend(STAND, { hip: [0, .56, -.13], tilt: [.4, 0, 0], bend: [.34, 0, 0], look: [-.38, 0, 0], ear: [0, 0], hand: pair(.17, .43, .14), elbow: pair(1, .3, -.3), dir: pair(-.1, -.7, .6), back: pair(.3, .5, .8), curl: cup, foot: pair(.13, 0, 0), knee: pair(.25, 0, 1) }, k);
// Looking after a hurt animal, with both hands at it. h: how high it is. spots: where the hands go, [right, left]. gaps: how far each of them is from it. holds: the right hand has hold of something from above
// one: only the right hand is at it, and the left one hangs at ERIS's side. curls: how the fingers of each are bent. lean: metres that ERIS bends further over it. turn: how far to its left the hands are at work
export const tending = (t, { h, spots, gaps, holds, curls, one, lean = 0, turn = 0 }) => {
  const [r, l] = spots.map((s, i) => laid(s, { gap: gaps[i] + sin(t * 1.7 + i) * .004, side: i ? 1 : -1, ahead: [i ? -.3 : .3, 0, 1], curl: curls?.[i] || (holds && !i ? [.9, 1, .5] : undefined) })), p = body(h, true), { hip, tilt, bend } = p;
  return { ...p, hip: [hip[0] + clamp(turn, -.3, .3) * .15, hip[1], hip[2] + lean * .5], tilt: [tilt[0] + lean * .9, tilt[1], tilt[2]], bend: [bend[0] + lean * .7, bend[1] + clamp(turn, -.4, .4) * .3, bend[2]], look: [lerp(-.3, .24, smooth(.15, .5, h)), sin(t * .8) * .05 + clamp(turn, -.4, .4) * .8, sin(t * .6) * .04], ear: [0, .1], ...arms(r, one ? hung(1) : l) };
};
// An animal lying across both arms. c: how it lies, from cradle() in touch.js
export const carrying = c => { const z = clamp(.15 + min(c.deep, .22) - PALM, .19, .31), y = .85 - clamp(c.tall - .22, 0, .3) * .5; return { ...HELD, hand: [[-c.wide - .03, y + c.up[0], z], [c.wide + .03, y + c.up[1], z]], dir: pair(-.5, 0, .85), back: pair(0, -cos(c.lean), -sin(c.lean)), curl: [[.1, .12, .1], [.1, .12, .1]], bend: [-.05, 0, 0], look: [.16, 0, 0] }; };
