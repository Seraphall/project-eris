// How a scene is written down. No rendering, so the tests can play every scene.
// A scene is { sec, key: [from, to], play(t, s, a, b, c, d), ... }: a pure function of the seconds since it began. Every frame the actors a, b, c, d are set back
// to where they stand at the start, and play() says where they are and what they do now:
//   f, s, up     metres ahead, to its left, and off the ground, seen from where the first actor began
//   turn, pitch, roll, hp, hy, hr     which way it faces and leans, and its head
//   st           what its own model understands: down, treat, hide, sleep, rest, hop ...
// set: { parts: [[prop, f, s, up, options], ...], wall or side, mid, solid: [[f, s, r, height], ...] }: lasting things that the scene needs. They always stand there, see sets.js, and the animal goes to them.
//   wall: how far ahead a house's wall is, or side: how far to the left (less than 0: right). mid: what stands in the middle of that wall.
//   roof: on a flat roof instead, close to its edge above the street: 'along' it, with the street to the right, or looking 'out' over it. edge: how far from the edge. fix(i, options) moves part i for now, and it goes back by itself.
//   put() is for what is small, or what the animal makes or brings along.
// key: the part that has to be seen for the note. Scenes without one count from a quarter in to near the end.
import { clamp, lerp, smooth } from '../level.js';

const PI = Math.PI, near = a => Math.atan2(Math.sin(a), Math.cos(a));
export const SIDEWAYS = ['skitter'], STRIDE = { hopper: .6, gutterfrog: .8, tuftling: .5, dunepip: .55, mosshare: .6, flurrykin: 1, puffkit: .45 };       // who walks sideways, and how far one jump goes
// How far down the ones with legs go when they lie down, in metres at size 1
const LEGS = { skitter: .05, moonhart: .62, glintmole: .05, mufflox: .34, pipfox: .15, anchorback: .22, rootboar: .3, rimehorn: .5, thunderhare: .17, galewarden: .3, gateclaw: .24, ridgeclaw: .24, rillotter: .1, sillmarten: .07, rootpup: .08, mosshare: .08, sailback: .06, lullseal: 0, puffkit: .05, tidestilt: .5, foamgull: .13, rooftern: .05, thawgoose: .2, tipplover: .1, tuftling: .05, dunepip: .08, slumberback: .2, gardenback: .2, bellyskid: .02 };
export const rest = p => Object.assign(p, { f: 0, s: 0, up: 0, turn: 0, pitch: 0, roll: 0, hp: 0, hy: 0, hr: 0, sx: 1, sy: 1, sz: 1, dim: 0, still: false, gone: false, st: {} }, p.mark);

// tools: what the stage lends to a scene. world(f, s, up) and on(p, f, s, up) give places in the world, mouth(p, out) the tip of somebody's head.
export function makeCue({ world, on, mouth, prop, fix = () => {}, head = on, trunk = on, ride = world, dust = () => {}, play = () => {}, wind = 0, spots = [] }) {
  let t = 0, was = 0; const cue = (at, fn) => { if (was < at && t >= at) fn(); };
  const s = {
    wind, spots, start: 0, radius: 0, lead: {}, e: { f: 1.5, s: 0, up: .9 }, set(now, before) { t = now; was = before; }, cue, lerp, smooth, clamp, near,
    // 0 to 1 over a while; there and back; one swing up and down; and a wave with so many beats a second
    at: (from, to) => smooth(from, to, t), on: (from, to, ease = .35) => smooth(from, from + ease, t) * (1 - smooth(to - ease, to, t)), pulse: (from, len) => t > from && t < from + len ? Math.sin((t - from) / len * PI) : 0, wave: (beats, late = 0) => Math.sin((t * beats + late) * 2 * PI),
    // Places
    G: (f, l = 0, up = 0) => world(f, l, up), O: (p, f, l = 0, up = 0) => on(p, f, l, up), M: (p, out = .12) => mouth(p, out), H: head, T: trunk, R: (u, up = 0) => ride(u, up),       // H: seen from its head. T: on the trunk it climbs, ahead and away from the bark. R: on the round it flies, so many seconds on
    mix(p, q, k, arc = 0) { return { x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k) + Math.sin(k * PI) * arc, z: lerp(p.z, q.z, k) }; },
    // Along a line of [second, ahead, left], facing the way it goes. Jumpers jump.
    path(p, keys) {
      let i = 1; while (i < keys.length - 1 && t > keys[i][0]) i++; const side = SIDEWAYS.includes(p.id) ? PI / 2 : 0, way = (m, n) => Math.hypot(n[1] - m[1], n[2] - m[2]) > .02 ? Math.atan2(n[2] - m[2], n[1] - m[1]) + side : null;
      let from = p.turn, to = p.turn; for (let k = 1; k <= i; k++) { if (t < keys[k - 1][0]) break; const w = way(keys[k - 1], keys[k]); if (w === null) continue; from = to; to = from + near(w - from); if (k < i) from = to; else p.turn = from + (to - from) * smooth(keys[k - 1][0] - .1, keys[k - 1][0] + .4, t); } if (way(keys[i - 1], keys[i]) === null || t < keys[i - 1][0]) p.turn = to;
      const m = keys[i - 1], n = keys[i], k = clamp((t - m[0]) / (n[0] - m[0] || 1)), stride = STRIDE[p.id], far = Math.hypot(n[1] - m[1], n[2] - m[2]); let q = smooth(0, 1, k);
      if (stride && far > .02) { const jumps = Math.max(1, Math.round(far / stride)), j = Math.min(jumps - 1e-6, k * jumps), part = clamp((j % 1) / .8); q = (Math.floor(j) + part) / jumps; p.still = true; if (k > 0 && k < 1) hop(p, part); }
      p.f = lerp(m[1], n[1], q); p.s = lerp(m[2], n[2], q); return k;
    },
    hop, lie(p, k = 1) { p.up -= (LEGS[p.id] ?? .08) * p.size * k; if (k > .5) p.still = true; }, legs: p => (LEGS[p.id] ?? .08) * p.size,
    // Turns a body or a head toward somebody or some place { f, s }
    face(p, q, k = 1) { p.turn += near(Math.atan2(q.s - p.s, q.f - p.f) + (SIDEWAYS.includes(p.id) ? PI / 2 : 0) - p.turn) * k; }, look(p, q, k = 1) { p.hy += clamp(near(Math.atan2(q.s - p.s, q.f - p.f) - p.turn), -1.2, 1.2) * k; },
    // Things and sounds. puff and beep are for inside a cue
    put: (name, i, place, o = {}) => prop(name, i, place, o), fix, dust: (at, f, l = 0, n = 4, power = .8) => cue(at, () => dust(world(f, l, .04), n, power)), say: (at, p, pitch = 1, o = {}) => cue(at, () => play(p.id, { at: p, pitch, treat: false, ...o })), snd: (at, name, o = {}) => cue(at, () => play(name, o)), puff: (place, n = 3, power = .6) => dust(place, n, power), beep: (name, p) => play(name, { at: p, gain: .4 }),
    // A ring that spreads: on the ground or on water, or upright around somebody who calls
    ring(at, place, size = .5, name = 'ring', o = {}) { const k = (t - at) / (o.sec || .9); if (k > 0 && k < 1) prop(name, `${at}${name}`, place, { size: size * (.15 + .85 * k), sy: 1 - k * .7, thin: 1 - k, ...o }); },
    // Streaks of wind over the scene
    blow(k, n = 7, wide = 2.4) { if (k <= 0) return; for (let i = 0; i < n; i++) { const u = (t * .8 + i * .37) % 1, q = (u - .5) * 5, l = ((i * .618) % 1 - .5) * wide, c = Math.cos(wind), w = Math.sin(wind); prop('wisp', i, world(q * c - l * w, q * w + l * c, .3 + (i * .29 % 1) * 1), { turn: wind, size: k * Math.sin(u * PI) }); } },
    // Drops of rain or spray around a place
    rain(k, n, f, l, wide, high, name = 'drop') { if (k <= 0) return; for (let i = 0; i < n; i++) { const u = (t * 1.5 + i * .381) % 1; prop(name, `rain${i}`, world(f + ((i * .618) % 1 - .5) * wide, l + ((i * .414 + .2) % 1 - .5) * wide, high * (1 - u)), { size: k * .8 }); } },
  };
  function hop(p, k) { p.still = true; if (p.id === 'puffkit') { p.st.up = Math.sin(k * PI) * .3; p.up += p.st.up; } else p.st.hop = clamp(k, 0, .999); }
  return s;
}

// The planets' animals and what they have: which scene can be seen for which line of the study
import { FOREST } from './forest.js';
import { MEADOW } from './meadow.js';
import { COAST } from './coast.js';
import { ICE } from './ice.js';
import { SKY } from './sky.js';
import { CITY } from './city.js';
export const ACTS = { ...MEADOW, ...FOREST, ...COAST, ...ICE, ...SKY, ...CITY };
export const keyOf = act => act.key || [act.sec * .22, act.sec * .85];
