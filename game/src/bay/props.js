// What can be seen of a trouble on the animal itself, such as resin on its wings or a splint beside its leg, and what ERIS holds while it treats it.
// Everything sits on the animal's own model and is placed by how big that model is, so that it fits all of them.
import * as T from 'three';
import ERIS from '../eris.js';
import { lerp, smooth } from '../level.js';
import { HALF } from './care.js';

const { mat, add, group, box, cyl } = ERIS, PI = Math.PI, ball = (r, d = 1) => new T.IcosahedronGeometry(r, d), ring = (r, w, n = 12) => new T.TorusGeometry(r, w, 5, n);
const AMBER = () => mat('#f0a040', { rough: .15, glow: .35, rim: .6 }), BRONZE = () => mat('#b98a4e', { rough: .45, metal: .35, rim: .3 }), ICE = () => mat('#cfeaff', { rough: .15, glow: .3, rim: .7 }), SALT = () => mat('#f4f0e8', { rough: .9, rim: .4 }), WOOD = () => mat('#c9b07a', { rough: .8 });
export const STICKS = [.55, 1, 1.45], TILES = ['round', 'pointed', 'flat'];       // for the splint: how long the three are, next to the leg. For the crab: the shapes of the three tiles

// P(x, y, z): a place on the animal, from -1 to 1 along each side of the box around it. s: half of its smallest side
// on(o, x, y, z): puts o on the animal's skin where it is seen from that side, and on the part of it that moves there. sink: metres into it. Returns the way the skin faces there
// Each returns { move(c, dt, t): what it looks like. c.share, c.at: how far all of it is, and in steps, both eased, work(c, w): what ERIS's hands do }
//   work returns one or two places for the hands: { o: what they go to, up: the way that faces, in robot space, to: how far off its middle, in robot space, gap: metres over it, curl, pace, tool: always the right hand }.
//   A hand that has nothing to do rests on the animal. w: { p: how far the button has taken it, kick: 1 when it was just pressed, and back to 0, turn: how the animal has turned, t }
const OVER = [0, .85, -.5], DOWN = [0, .95, -.2], GRIP = [.6, .7, .35], FIST = [1, 1.1, .6], LAID = [.1, .14, .1], edge = c => (c.p - c.zone) / HALF, beat = k => Math.sin(Math.min(1, 1 - k) * PI);       // from above and from ERIS's side. How fingers close around something, or lie flat on it, where the marker of a gauge is: -1 to 1 inside the band, and a push there and back again
const grow = (m, on, dt, speed = 7) => { m.userData.k = lerp(m.userData.k ?? +on, +on, 1 - Math.exp(-(dt || 9) * speed)); m.scale.setScalar(Math.max(.001, m.userData.k * (m.userData.size || 1))); m.visible = m.userData.k > .01; };       // comes and goes without a jump
const point = (g, p) => group(g, p, 'work'), pair = (a, b, more) => [{ o: a, ...more }, { o: b, ...more }];
// A roll of something that goes round and round a leg. at: the middle of it, r: how wide
const wrapped = ({ g, s, limb }) => {
  const r = Math.max(s * .2, .028), q = group(g, limb(.72), 'wrap'); q.quaternion.copy(limb.turn); const cloth = add(q, cyl(r, r * .92, r * 2.4, 9), mat('#e8d3a0', { rough: .95, rim: .3 })), mark = add(q, ball(r * .5, 0), mat('#c4574a', { rough: .8 }), [-r * .8, 0, 0]), roll = point(q, [0, 0, 0]), holds = point(g, limb(.15));
  return { move(c) { const k = c ? c.share : 0; cloth.scale.set(k > .01 ? 1 : .001, Math.max(.001, k), k > .01 ? 1 : .001); cloth.position.y = r * 1.2 * (1 - k); mark.scale.setScalar(Math.max(.001, 1 - k * 2.2)); const a = k * PI * 9; roll.position.set(Math.cos(a) * r * 1.5, r * (1.2 - 2.4 * k), Math.sin(a) * r * 1.5); }, work: (c, { p }) => [{ o: roll, up: [0, 1, -.2], gap: .012 + (1 - p) * .05, tool: true, pace: 14, curl: GRIP }, { o: holds, up: OVER, gap: .004 }] };
};
// A splint beside a leg: the stick first, then two bands around it. The pieces are put there by ERIS, see `pieces` in care-view.js
const splint = ({ g, s, limb, long }) => { const q = group(g, limb(.5), 'splint'), r = Math.max(s * .07, .011); q.quaternion.copy(limb.turn); const stick = add(q, cyl(r, r, long * 1.05, 5), WOOD(), [-r * 3.4, 0, 0]), bands = [.24, -.24].map(y => add(q, ring(r * 3.6, r * .8, 9), mat('#e8674f', { rough: .9 }), [-r * .8, long * y, 0], [PI / 2, 0, 0])); return { pieces: [stick, ...bands], move() {}, work: () => [] }; };
const BUILD = {
  // Lumps of ice along both wings, which let go one after another
  thawgoose({ g, on, s, P }) {
    const lumps = [[-.75, .2], [-.4, .5], [.1, .4], [-.55, .1], [-.1, .1]].flatMap(([z, y], i) => [-1, 1].map(q => { const m = box(s * .16, s * .19, s * .26, s * .03), o = add(g, m, ICE(), [0, 0, 0], [.4 * i, .3 * q, .5 * q]); on(o, q * .9, y, z, s * .03); return { i, m: o }; })), at = point(g, [0, 0, 0]); on(at, 0, .3, -.35);
    return { move(c, dt) { const k = c ? c.share * 5.4 : 0; for (const { i, m } of lumps) grow(m, i + .5 > k, dt); }, work: (c, { p }) => [{ o: at, up: DOWN, to: [-.07, 0, 0], gap: .18 - p * .13, tool: true }] };
  },
  // Lumps of resin on each wing. A press pulls a little of it off
  resin({ g, on }) {
    const lumps = [-1, 1].map(q => { const b = group(g, [0, 0, 0]); for (const [x, y, z, r] of [[0, 0, 0, .026], [q * .026, -.004, .018, .018], [-q * .018, .004, -.02, .02], [q * .01, -.008, -.036, .014]]) add(b, ball(r, 0), AMBER(), [x, y, z]).scale.y = .7; on(b, q * .62, .4, .1); return b; }), k = [1, 1];
    return { move(c) { const at = c ? c.at : 0; lumps.forEach((b, i) => { k[i] = Math.min(1, Math.max(.001, 1 - (at - i))); b.scale.setScalar(k[i]); }); }, work: (c, { kick }) => { const i = Math.min(1, c.step); return [{ o: lumps[i], up: OVER, gap: (c.calm ? .008 : .07) + beat(kick) * .09, curl: c.calm ? [.7, .8, .5] : undefined }]; } };
  },
  // A drain grate around one foot. It comes up with the foot while nobody holds it down. Once the foot is out the grate goes aside, and the foot down again
  grate({ g, L, lying }) {
    const leg = lying.legs.filter(l => l.at.x < 0).sort((a, b) => b.at.z - a.at.z)[0], q = group(g, [leg.at.x, .02, leg.at.z]), w = L * .1, tall = .18; add(q, ring(w, w * .16, 8), BRONZE(), [0, tall, 0], [PI / 2, 0, PI / 8]); add(q, new T.CylinderGeometry(w, w * 1.06, tall, 8, 1, true, PI / 8), mat('#8a6a3c', { rough: .7, double: true })); q.children.at(-1).position.y = tall / 2 - .02; for (const i of [-2, -1, 1, 2]) add(q, box(w * .12, w * .12, w * 1.9 * Math.cos(i * .45), .005), BRONZE(), [i * w * .44, tall, 0]); const ends = [-1, 1].map(i => point(q, [Math.cos(2.29 + i * .95) * w, tall + w * .12, Math.sin(2.29 + i * .95) * w]));       // on the side where ERIS is. It has a deep rim, and the foot stands inside
    let up = 0, pull = 0, away = 0;
    return { focus: q, move(c, dt, t = 0) {
      const k = 1 - Math.exp(-(dt || 9) * 9), tug = c ? +(c.calm && !c.done && !(c.sore > 0)) : Math.max(0, Math.sin(t * 1.7)) ** 2; pull += (tug - pull) * k; up += ((c?.calm && c.down ? 0 : 1) * pull * .07 - up) * k; away = c?.done ? Math.min(1, away + (dt || 0) * 1.1) : 0; const off = smooth(.25, .8, away);
      q.position.y = .02 + up + Math.sin(off * PI) * .03; q.position.x = leg.at.x - off * w * 1.7; q.rotation.x = up * .6; leg.raise = (up + (c ? c.share : 0) * .2 + pull * (.012 + Math.sin(t * 23) * .006)) * (1 - smooth(.8, 1, away));
    }, work: c => pair(...ends, { up: OVER, gap: c.down || c.done ? 0 : .055, curl: LAID, pace: c.down ? 16 : 10 }) };
  },
  cut: wrapped, paw: wrapped,
  // A lamp's ring that is stuck on a nose. It is turned with both hands, which let go and take hold again. It works its way forward, and only comes off at the very end
  ring({ g, P, s }) {
    const [x, y] = P(0, -.12, 0), z = P(0, 0, 1)[2] - s * .42, r = s * .36, q = group(g, [x, y, z]); add(q, ring(r, s * .1, 10), BRONZE()); for (const a of [0, 2.1, 4.2]) add(q, box(s * .1, s * .22, s * .1, .005), BRONZE(), [Math.cos(a) * s * .45, Math.sin(a) * s * .45, 0], [0, 0, a - PI / 2]); const hub = group(g, [x, y, z]), ends = [0, 1].map(() => point(hub, [0, 0, 0])); let off = 0;
    return { focus: q, move(c, dt) { const k = c ? c.share : 0, turn = k * 12; off = c?.done ? Math.min(1, off + (dt || 0) * 2.2) : 0; q.rotation.z = turn; hub.position.z = q.position.z = z + k * s * .2 + smooth(0, 1, off) * s * .9; const back = (turn / 1.2) % 1, a = (back < .75 ? back / .75 : (1 - back) / .25) * 1.2 - .6; ends.forEach((o, i) => o.position.set(Math.cos(a + i * PI) * r * 1.1, Math.sin(a + i * PI) * r * 1.1, 0)); }, work: (c, { p }) => pair(...ends, { up: [0, .6, -.6], gap: .035 - p * .03, curl: GRIP, pace: 15 }) };
  },
  dazzle: shaded(-.06),
  // A tear in the cap, which it holds together from below. ERIS's hands come from both sides: they only touch it while the marker is in the band, stay away from it before that, and squeeze it after
  tear({ model, size, stuck }) {
    const hat = model.getObjectByName('cap'), top = [0, 1, 2, 3].map(i => [Math.cos(i * PI / 8) * .24, Math.sin(i * PI / 8) * .24 * .78]), wide = [.34, .24, .13, 0], dots = [];       // it lies on the cap's own faces, from the rim up, and gets narrower
    const at = (i, k) => { const [r, y] = top[i], w = wide[i] * k, q = r * Math.cos(PI / 8) / Math.cos(PI / 8 - Math.abs(w)) + .003; return [Math.sin(w) * q, y + .002, Math.cos(w) * q]; }; for (let i = 0; i < 3; i++) for (const k of [-1, 1]) dots.push(...at(i, 0), ...at(i, k), ...at(i + 1, k), ...at(i, 0), ...at(i + 1, k), ...at(i + 1, 0));
    const split = new T.BufferGeometry(); split.setAttribute('position', new T.Float32BufferAttribute(dots, 3)); split.computeVertexNormals(); const gap = add(point(hat, [0, 0, 0]), split, mat('#1f2a3a', { rough: 1, double: true })), mid = point(hat, [0, .04, 0]); stuck.push(gap); let tight = 0;
    return { focus: mid, move(c, dt) { const e = c ? edge(c) : 0; tight += (Math.max(0, e - 1) - tight) * (1 - Math.exp(-(dt || 9) * 12)); gap.scale.x = Math.max(.02, (1 - (c ? c.share : 0)) * (c && e > -1 ? .6 : 1)); hat.scale.set(1 - Math.min(.14, tight * .07), 1 + Math.min(.08, tight * .04), 1); }, work: c => { const e = edge(c); return [0, 1].map(() => ({ o: mid, out: true, apart: .24 * size + .004 + Math.max(0, -1 - e) * .05 - Math.min(.035, Math.max(0, e - 1) * .018), gap: 0, curl: LAID, pace: 13 })); } };
  },
  // Salt over the opening of a shell. Every round that is answered loosens two pieces, and they drop off
  salt({ g, on, s }) {
    const bits = [[0, -.35], [.42, -.1], [-.42, 0], [.15, .25], [-.28, -.65], [.3, -.6]].map(([x, y], i) => { const o = add(g, ball(s * (.2 + (i % 3) * .05), 0), SALT(), [0, 0, 0], [i, i * 2, 0]); on(o, x, y, 1, s * .05, true); return { o, y: o.position.y, z: o.position.z, k: 0 }; }), shell = point(g, [0, 0, 0]); on(shell, 0, .8, -.15);
    return { move(c, dt) { const at = c ? c.step * 2 : 0; bits.forEach((b, i) => { if (i < at) b.k = Math.min(1, b.k + (dt || 0) * 1.7); b.o.position.set(b.o.position.x, b.y - b.k * b.k * s * 1.2, b.z + b.k * s * .5); b.o.scale.setScalar(Math.max(.001, 1 - b.k ** 3)); }); }, work: (c, { kick }) => [{ o: shell, up: OVER, gap: c.mine ? .075 - Math.min(1, beat(kick) * 1.4) * .072 : .12, curl: FIST, pace: kick ? 34 : 11, tool: true }] };
  },
  // Salt over both eyes. Every press wipes one of them a bit further
  crust({ g, on, s, head }) {
    const bits = [-1, 1].map(k => { const o = add(g, ball(s * .13, 0), SALT(), [0, 0, 0], [1, k, 0]); o.position.set(head[0] + k * s * .24, head[1] + s * .16, head[2] + s * .28); on.part(o, 'head'); return o; }); void on;
    return { focus: bits[0], move(c) { const at = c ? c.at : 0; bits.forEach((b, i) => b.scale.setScalar(Math.max(.001, 1 - Math.max(0, Math.min(1, at - i))))); }, work: (c, { kick }) => [{ o: bits[Math.min(1, c.step)], up: OVER, to: [Math.sin((1 - kick) * PI * 4) * .04 * kick, 0, 0], gap: c.calm || kick > 0 ? 0 : .08, pace: kick ? 20 : 11 }] };
  },
  hum: ears(.62),
  leg: splint, fall: splint,
  // Both hands around something that is nearly out
  cold({ g, P, W }) { const glow = add(g, ball(W * .1, 1), mat('#ffb04a', { glow: 2.2 }), P(0, .1, .1)), mid = point(g, P(0, .05, .2)); glow.castShadow = false; return { focus: mid, move(c, dt, t) { glow.scale.setScalar(.15 + (c ? c.share : 0) * 1.1 + Math.sin((t || 0) * 5) * .04); }, work: (c, { p }) => [0, 1].map(() => ({ o: mid, up: [0, .5, 0], out: true, apart: .23 - p * .13, gap: 0, curl: [.35, .4, .2] })) }; },
  paws({ g, s, feet, P }) { const cubes = feet.map((p, i) => { const o = add(g, box(s * .34, s * .3, s * .4, .01), ICE(), p, [0, i, 0]); o.userData.size = 1; return o; }), spots = cubes.map((_, i) => point(g, P([-.5, .5][i % 2], .2, i < 2 ? .35 : -.3))); return { move(c, dt) { const k = c ? c.share * 4 : 0; cubes.forEach((b, i) => { const left = 1 - Math.max(0, Math.min(1, k - i)); b.scale.setScalar(Math.max(.001, left)); }); }, work: (c, { p }) => [{ o: spots[Math.min(3, Math.floor(c.share * 4))], up: DOWN, gap: .17 - p * .14, tool: true }] }; },
  singe({ g, on, s, P }) {
    const spot = add(g, ball(s * .42, 1), mat('#2c2320', { rough: 1, rim: .1 })); on(spot, -.1, .9, -.35, s * .12); const at = spot.position.toArray(), puffs = [0, 1, 2].map(() => { const m = add(g, ball(s * .1, 0), mat('#cfc8c4', { rough: 1 })); m.castShadow = false; return m; }); void P;
    return { focus: spot, move(c, dt, t = 0) { const k = c ? c.share : 0; spot.scale.set(1 - k * .75, .35 - k * .2, 1.2 - k * .9); puffs.forEach((p, i) => { const u = (t * .5 + i / 3) % 1; p.position.set(at[0] + Math.sin(u * 5 + i) * s * .15, at[1] + u * s * 1.2, at[2]); p.scale.setScalar(Math.max(.001, Math.sin(u * PI) * (1 - k))); }); }, work: (c, { p }) => [{ o: spot, up: DOWN, gap: .17 - p * .13, tool: true }] };
  },
  // It floats: `lift` is how high, and the tether hangs from it to a peg in the ground. ERIS takes it in hand over hand
  tether({ g, P, size }, prop) {
    prop.lift = .85; const at = P(0, -.7, -.5), line = add(g, cyl(.008, .008, 1, 4), mat('#e9dca0', { rough: .8, glow: .2 }), at), peg = add(g, cyl(.03, .05, .14, 6), BRONZE()), ends = [0, 1].map(() => point(g, at)); let run = 0;
    return { focus: line, move(c, dt, t = 0) {
      const k = c ? c.share : 0; prop.lift = lerp(.85, 0, k) + (1 - k) * Math.sin(t * 1.6) * .05; const n = Math.max(.02, prop.lift / size); line.scale.y = n; line.position.y = at[1] - n / 2; peg.position.set(at[0], at[1] - n, at[2]); run += (k * 7 - run) * Math.min(1, (dt || 9) * 8);
      ends.forEach((o, i) => { const u = (run + i / 2) % 1, y = u < .5 ? lerp(.42, .2, u * 2) : lerp(.2, .42, u * 2 - 1), high = Math.max(.12, prop.lift * y * 1.6); o.position.y = at[1] - n + Math.min(high, prop.lift) / size; o.userData.off = u < .5 ? 0 : Math.sin((u - .5) * 2 * PI) * .05; });
    }, work: (c, { p }) => ends.map(o => ({ o, up: [0, .25, -1], gap: o.userData.off || 0, to: [0, -p * .05, 0], curl: FIST, pace: 14 })) };
  },
  // One for the side that ERIS stands at, one near the head and one near the tail
  stones({ g, on, s }) { const pieces = [[.5, .7, -.05], [0, .8, .34], [0, .8, -.5]].map(([x, y, z], i) => { const o = add(g, new T.DodecahedronGeometry(s * .3, 0), mat('#7f74a8', { rough: .7, rim: .4 }), [0, 0, 0], [i, i, 0]); on(o, x, y, z, -s * .08); return o; }); return { pieces, pick: c => c.was, move() {}, work: () => [] }; },
  tile({ g, P, W, L }) {
    const roof = []; g.traverse(o => { if (o.isMesh && o.material?.uniforms === undefined && /c4704e|e2a07a/i.test(o.material?.color?.getHexString?.() || '')) roof.push(o); }); const pieces = [-.6, 0, .6].map(z => { const m = add(g, new T.CylinderGeometry(W * .38, W * .42, L * .3, 7, 1, false, -PI / 2, PI), mat('#c4704e', { rough: .85, rim: .25 }), P(0, .1, z), [-PI / 2, 0, 0]); m.userData.flat = .72; return m; });
    return { pieces, move() { roof.forEach(m => { m.visible = false; }); }, work: () => [], free() { roof.forEach(m => { m.visible = true; }); } };
  },
};
// Both hands over its ears, or where they would be. wide: how far to the side those are
function ears(wide) { return ({ g, head, P, s }) => { const mid = point(g, head || P(0, .3, .55)), near = s * wide; return { focus: mid, move() {}, work: (c, { down }) => [0, 1].map(() => ({ o: mid, up: [0, .5, 0], out: true, apart: near + (down ? 0 : .13), gap: 0, curl: [.25, .3, .2], pace: 16 })) }; }; }
// One hand holds a little shade over its eyes by a stick at the side, so that the hand and ERIS's face stay out of the way. The lower it is, the darker it gets. The other hand hangs at ERIS's side. low: how far over its head the shade is at the lowest
function shaded(low) { return ({ g, head, P }) => { const o = point(g, head || P(0, .5, .8)); return { focus: o, move() {}, work: (c, { p }) => c.done ? [] : [{ o, tool: true, to: [-SHADE[0], low + (1 - p) * .2 - SHADE[1], -SHADE[2]], up: [0, 1, 0], gap: 0, curl: FIST, pace: 14 }] }; }; }
const SHADE = [.29, .03, .06];       // from the hand to the middle of the shade, as ERIS sees it

Object.assign(BUILD, { foamgull: ears(.4), hushowl: shaded(.09) });
// What is on each spot that ERIS strokes. s: half the animal's height, in metres. shade: how much it stands out, 0 to 1
const SPOTS = {
  dry: (g, s, shade) => { const c = new T.Color('#8a5a3c').lerp(new T.Color('#f6ead2'), shade); add(g, ball(s * .3, 0), mat('#' + c.getHexString(), { rough: 1, rim: .1 })).scale.set(1, .8, .35); },
  cable: (g, s) => { const m = mat('#e0a24a', { rough: .4, metal: .3, glow: .25 }); add(g, ring(s * .1, s * .02, 10), m, [0, 0, 0], [.5, .4, 0]); add(g, ring(s * .085, s * .02, 10), m, [.01, s * .02, 0], [1, -.3, .5]); },
  ice: (g, s) => { for (const [x, l] of [[-.08, .3], [0, .42], [.09, .26]]) add(g, new T.ConeGeometry(s * .05, s * l, 5), ICE(), [s * x, -s * l * .4, 0], [PI, 0, 0]); },
  silt: (g, s) => { add(g, ball(s * .26, 0), mat('#5a5140', { rough: 1, rim: .1 })).scale.set(1.2, .8, .4); add(g, ball(s * .13, 0), mat('#8a8470', { rough: 1, rim: .1 }), [s * .16, -s * .1, 0]).scale.z = .5; },
  weed: (g, s) => { for (let i = 0; i < 6; i++) { const l = s * (.22 + (i % 3) * .06); add(g, new T.ConeGeometry(s * .03, l, 4), mat('#2f4a30', { rough: .9, rim: .15 }), [(i - 2.5) * s * .05, l * .4, 0], [0, 0, (2.5 - i) * .22]); } },
  flower: (g, s) => { add(g, cyl(s * .012, s * .016, s * .2, 4), mat('#4f9150', { rough: .8 }), [0, s * .1, 0]); for (let i = 0; i < 5; i++) add(g, ball(s * .055, 0), mat('#ff9fc0', { rough: .5, glow: .4 }), [Math.cos(i * 1.257) * s * .07, s * .22 + Math.sin(i * 1.257) * s * .07, 0]); add(g, ball(s * .045, 0), mat('#ffe39a', { glow: .7 }), [0, s * .22, s * .02]); },
};
export function buildSpot(scene, style, at, s, shade) { const g = group(scene, at.toArray(), 'spot'); SPOTS[style](g, s, shade); g.traverse(o => { o.castShadow = false; }); return g; }
// What ERIS holds
const TOOLS = {
  ember: g => { add(g, ball(.055, 0), mat('#ff7a3a', { glow: 2 })); add(g, ball(.035, 0), mat('#ffd27a', { glow: 2.4 }), [.02, .025, .02]); }, ice: g => { add(g, box(.1, .09, .1, .015), ICE(), [0, 0, 0], [.4, .5, .2]); },
  shade: g => { const [x, y, z] = SHADE, top = group(g, SHADE), stick = group(g, [x / 2, y / 2, z / 2]); add(top, cyl(.035, .17, .05, 8), mat('#3d5078', { rough: .9, rim: .5, double: true })); add(top, ball(.02, 0), WOOD(), [0, .03, 0]); stick.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(x, y, z).normalize()); add(stick, cyl(.01, .01, Math.hypot(x, y, z) + .09, 5), WOOD()); }, fibre: g => { add(g, cyl(.045, .045, .07, 9), mat('#e8d3a0', { rough: .95, rim: .3 }), [0, 0, 0], [0, 0, PI / 2]); }, kelp: g => { add(g, cyl(.045, .045, .07, 9), mat('#8fa83f', { rough: .6, rim: .3 }), [0, 0, 0], [0, 0, PI / 2]); },
};
export function buildTool(scene, id) { const g = group(scene, [0, 0, 0], 'tool'); TOOLS[id]?.(g); g.traverse(o => { o.castShadow = false; }); return g; }

// a: the animal, see nursed.js. Returns { set(care or null, dt, t), lift: metres it floats, focus: what ERIS looks at, or null, work and pieces: see BUILD, free(): takes it off, fade(dt): the same a little at a time, returns whether it is gone }
export function buildProp(a) {
  const { g, size, trouble } = a, at = g.position.clone(), turn = g.rotation.clone(); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(1); a.lying.lean(false); for (let i = 0; i < 90; i++) a.lying.pose(.4, { laid: 1 }); g.updateMatrixWorld(true); const { root, leg } = a.lying, down = root.position.y;       // built while it lies there straight
  const b = new T.Box3().setFromObject(g).translate(new T.Vector3(0, -down, 0)), c = b.getCenter(new T.Vector3()), h = b.getSize(new T.Vector3()).multiplyScalar(.5), P = (x, y, z) => [c.x + h.x * x, c.y + h.y * y, c.z + h.z * z], q = g.getObjectByName('head')?.getWorldPosition(new T.Vector3()), skin = []; if (q) q.y -= down; g.traverse(o => { if (o.isMesh) skin.push(o); });
  const holder = group(root, [0, 0, 0], 'trouble'), stuck = [holder], ray = new T.Raycaster(), out = new T.Vector3(), mid = new T.Vector3(); ray.layers.enableAll();
  const cling = (o, part) => { if (!part) return; let k = part; for (; k !== root; k = k.parent) if (Math.abs(k.scale.x - k.scale.y) + Math.abs(k.scale.y - k.scale.z) > .01) return; part.attach(o); stuck.push(o); };       // what is stretched would stretch it too
  const on = (o, x, y, z, sink = 0, loose = false) => {
    // toward its middle, or lower down, because a long neck puts the middle of the box over the animal's back
    let hit; holder.updateMatrixWorld(true); for (const drop of [0, .3, .5, .7, .85]) { mid.set(...P(0, y * .25 - drop, z * .7)); out.set(...P(x, y - drop, z)).sub(mid).normalize(); mid.y += down; ray.set(mid.clone().addScaledVector(out, 9), out.clone().negate()); hit = ray.intersectObjects(skin, false)[0]; if (hit) break; }
    const up = hit?.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : out.clone(); if (up.dot(out) < 0) up.negate();
    if (hit) o.position.copy(holder.worldToLocal(hit.point.clone())).addScaledVector(up, -sink); else o.position.set(...P(x * .6, y * .6, z * .6)); o.updateMatrixWorld(true); if (hit && !loose) cling(o, hit.object.parent); return up;
  };
  on.part = (o, name) => { holder.updateMatrixWorld(true); cling(o, g.getObjectByName(name)); };
  // A leg that is held out: a place along it, from 0 at the body to 1 at the foot, and how it is turned
  let limb = null, long = h.y; if (leg) { const own = new T.Box3(), inv = leg.matrixWorld.clone().invert(); leg.traverse(m => { if (m.isMesh) { m.geometry.computeBoundingBox(); own.union(m.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld))); } }); const { x, z } = own.getCenter(new T.Vector3()); long = own.max.y - own.min.y; limb = k => holder.worldToLocal(leg.localToWorld(new T.Vector3(x, lerp(own.max.y, own.min.y, k), z))).toArray(); limb.turn = leg.getWorldQuaternion(new T.Quaternion()); }
  const feet = [[-.4, .55], [.4, .55], [-.4, -.5], [.4, -.5]].map(([x, z], i) => { const l = a.lying.legs?.[i]; if (!l) return P(x, -.85, z); const p = new T.Box3().setFromObject(l.o).getCenter(new T.Vector3()); return [p.x, p.y - down, p.z]; });
  a.lying.lean(true); g.updateMatrixWorld(true); const real = new T.Box3().setFromObject(g); a.half = real.getSize(new T.Vector3()).multiplyScalar(size / 2); a.mid = real.getCenter(new T.Vector3()).multiplyScalar(size); a.lying.lean(false); g.updateMatrixWorld(true);
  const prop = { lift: 0, focus: null, work: null, pieces: null }, make = BUILD[trouble.id || trouble.animal], it = make?.({ g: holder, P, on, limb, long, feet, W: h.x * 2, H: h.y * 2, L: h.z * 2, s: Math.min(h.x, h.y, h.z), size, head: q && [q.x, q.y, q.z], model: g, lying: a.lying, stuck }, prop); if (it) for (const k of ['focus', 'work', 'pieces', 'pick']) if (it[k]) prop[k] = it[k];
  a.lying.lean(true); g.position.copy(at); g.rotation.copy(turn); g.scale.setScalar(size); for (const o of stuck) o.traverse(m => { if (m.isMesh) m.castShadow = false; }); for (const m of prop.pieces || []) m.visible = false;
  // What the hands have done is seen a little after it, also when a step starts again
  let share = 0, step = 0, left = 1; const sizes = stuck.map(o => o.scale.x);
  prop.set = (care, dt, t) => { const k = dt ? 1 - Math.exp(-dt * 7) : 1; if (care) { share += (care.share - share) * k; step += (care.step + (care.done ? 0 : care.fill) - step) * k; } else share = step = 0; it?.move(care && Object.assign(Object.create(care, { share: { value: share }, at: { value: step } })), dt, t); };
  prop.free = () => { it?.free?.(); for (const o of stuck) o.removeFromParent(); }; prop.fade = dt => { left = Math.max(0, left - dt * 2); stuck.forEach((o, i) => { if (o !== holder) o.scale.setScalar(Math.max(.001, sizes[i] * left)); else for (const m of holder.children) { m.userData.full ??= m.scale.clone(); m.scale.copy(m.userData.full).multiplyScalar(Math.max(.001, left)); } }); if (!left) prop.free(); return !left; }; prop.set(null, 0, 0); return prop;
}
