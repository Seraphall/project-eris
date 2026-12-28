// The cove no horn can reach: the scale and its bells, kelp, and birds that fall over. Where things stand and how the bells are weighed is in cove.js.
import { buildNiche } from '../listening.js';
import { heightAt } from '../coast/level.js';
import { PLANTS, sendRing } from '../coast/flora.js';
import { blade } from '../living.js';
import { ink, line, lit, stele, words } from '../hollow/view.js';
import { ARCH, BELLS, COVE, NOTE, SCALE, coveSolids, makeBells } from './cove.js';
import { T, add, bake, block, clamp, critter, cyl, group, loft, mat, merge, PI, random, rock, slab, smooth, sound, sower, spread } from './view.js';

const M = () => ({ stone: mat('#6d767f', { rough: .9, rim: .2 }), cap: mat('#a5adb0', { rough: .9, rim: .2 }), dark: mat('#30363d', { rough: 1, rim: 0 }), rock: mat('#8b8f96', { rough: .95, rim: .15 }), bronze: mat('#b98a4e', { rough: .4, metal: .4, rim: .35 }), rope: mat('#6b5a44', { rough: 1 }), glyph: mat('#ffd08a', { glow: 1.1 }) });
const ball = (r, d = 1) => new T.IcosahedronGeometry(r, d), fan = (n, f) => [...Array(n)].map((_, i) => f(i, i / n * PI * 2));
const BELLKELP = [
  [merge([[cyl(.03, .06, 2.9, 5), [0, 1.45, 0]], ...[...Array(9)].map((_, i) => [blade(.75, .13), [Math.sin(i * 2.4) * .04, .3 + i * .28, Math.cos(i * 2.4) * .04], [.9 * Math.cos(i * 2.4), 0, -.9 * Math.sin(i * 2.4)]])]), '#4f9a5c', { double: true, sway: .05, rim: .3 }],
  [merge([[ball(.2), [0, 2.95, 0], [0, 0, 0], [1, 1.35, 1]], [ball(.12), [.16, 2.45, .05]], [ball(.1), [-.14, 2.1, .08]]]), '#ffc46b', { sway: .05, glow: .3, rim: .4 }],
];
// size: how heavy it is
function bell(g, m, n = 3) { const r = .3 + n * .035, h = .5 + n * .05; add(g, new T.LatheGeometry([[.05, 0], [r * .55, -.06], [r * .66, -h * .5], [r, -h], [r * .9, -h - .03]].map(p => new T.Vector2(...p)), 9), m.bronze, [0, -.3, 0]); add(g, new T.TorusGeometry(.09, .025, 4, 8), m.bronze, [0, -.24, 0]); add(g, cyl(.02, .02, .3, 4), m.rope, [0, -.1, 0]); add(g, ball(.08, 0), m.dark, [0, -.34 - h, 0]); }
const HOOK = { out: .62, up: 2.55 };        // where a bell hangs on its post
function post(g, m) { add(g, loft([[-.6, .72, .72, .1], [.2, .6, .6, .08], [2.4, .42, .42, .08]]), m.stone, [0, 0, 0], [-PI / 2, 0, 0]); add(g, slab(.2, .16, 1, .03), m.cap, [0, 2.62, .3]); add(g, slab(.5, .8, .07, .03), m.cap, [0, 1.35, .27], [-.04, 0, 0]); add(g, slab(.09, .09, .5, .02), m.bronze, [.3, .95, .15]); add(g, ball(.09, 0), m.bronze, [.3, .95, .42]); }
const tally = n => merge([...[...Array(n)].flatMap((_, i) => { const x = (i % 4 - Math.min(3, (n > 4 && i < 4 ? 4 : n > 4 ? n - 4 : n) - 1) / 2) * .11, y = n > 4 ? (i < 4 ? .13 : -.13) : 0; return line([[x, y - .09], [x, y + .09]], .035); })]);
function tipplover(g) {
  const back = mat('#d9c3a0', { rough: .8, rim: .35 }), pale = mat('#fff6e6', { rough: .85, rim: .3 }), dark = mat('#4a3a34', { rough: .6 }), leg = mat('#ff8f5a', { rough: .6 }), tip = group(g, [0, .17, 0]);
  add(tip, ball(.12), back, [0, .06, 0]).scale.set(.95, .95, 1.2); add(tip, ball(.1), pale, [0, .035, .05]).scale.set(.9, .9, 1.05); const head = group(tip, [0, .2, .1], 'head'); add(head, ball(.075), back); add(head, slab(.13, .02, .13, .01), dark, [0, .05, -.01]); add(head, new T.ConeGeometry(.02, .13, 5), leg, [0, -.01, .12], [PI / 2, 0, 0]); for (const s of [-1, 1]) add(head, ball(.013, 0), dark, [s * .045, .015, .055]);
  for (const s of [-1, 1]) add(tip, blade(.2, .07), back, [s * .1, .1, .02], [-1.6, 0, s * -.25]); const legs = [-1, 1].map(s => { const l = group(g, [s * .045, .18, 0]); add(l, cyl(.009, .009, .18, 4), leg, [0, -.09, 0]); add(l, slab(.045, .012, .07, .004), leg, [0, -.175, .015]); return l; });
  return (t, v, s) => { const u = (t % 5.5) / 5.5, f = s?.tip ?? (v ? 0 : smooth(.45, .62, u) * smooth(.95, .86, u)); tip.rotation.x = f * 1.45; tip.position.y = .17 - f * .06; head.rotation.y = f > .1 ? 0 : Math.sin(t * 1.1) * .5; legs.forEach((l, i) => { l.rotation.x = v ? Math.sin(t * 17 + i * PI) * .7 : -f * .3; }); };
}
const MODELS = {
  bellkelp(g) { for (const [geo, c, o] of BELLKELP) add(g, geo, mat(c, o)); }, tipplover,
  quietscale(g) { const m = M(), s = group(g); s.scale.setScalar(.62); frame(s, m); for (const x of [-1, 1]) { const p = group(s, [x * SCALE.arm, SCALE.high - .15, 0]); bell(p, m, 5); } add(s, slab(SCALE.arm * 2 + .5, .22, .26, .05), m.bronze, [0, SCALE.high, 0]); },
  weighbell(g) { const m = M(); post(g, m); bell(group(g, [0, HOOK.up, HOOK.out]), m, 4); },
  covenote(g) { stele(g, 'cove'); add(g, merge(words(377, 5, .82)), mat('#c98a3a', { glow: .7, double: true }), [0, 1.2, .245], [-.03, 0, 0]); },
};
function frame(g, m) { add(g, cyl(.75, 1.1, .7, 8), m.stone, [0, .1, 0]); add(g, cyl(.85, .85, .12, 8), m.cap, [0, .5, 0]); add(g, loft([[.4, .9, .9, .16], [5.2, .5, .5, .1], [6.3, .3, .3, .06]]), m.stone, [0, 0, 0], [-PI / 2, 0, 0]); for (const y of [1.6, 3, 4.4]) add(g, slab(.9 - y * .07, .1, .9 - y * .07, .02), m.cap, [0, y, 0]); }

export const cove = {
  land: COVE, name: 'The cove no horn can reach', hello: 'It is quiet here. Not empty, just quiet. The flowers are wide open, and it looks as if they always were.', models: MODELS, far: 48,
  places: { bellkelp: [2.85, 1.3, .4], tipplover: [1.7, .85, .9, { walk: .16 }], quietscale: [4.55, 1.35, .13], weighbell: [1.75, 1.45, .28], covenote: [3.1, 1.88, .28] },
  reach: { quietscale: 11, bellkelp: 6, tipplover: 6.5, weighbell: 4.5 }, size: { quietscale: [3, 4, 4], bellkelp: [.8, 2.2, 1.4], tipplover: [.35, .3, .4], weighbell: [.6, 1, 1.1], covenote: [.6, .7, .9] },

  build({ scene, saved }) {
    const state = makeBells(saved), m = M(), still = group(scene), rnd = random(55), { x: CX, z: CZ } = COVE;
    // --- Rock over the tunnel, steps, posts and the scale
    { const g = group(still, [ARCH.x, 0, ARCH.z]); g.rotation.y = ARCH.yaw; for (let i = 0; i < 9; i++) { const w = 3.4 + rnd() * 2, h = 13 + rnd() * 9, q = add(g, loft([[0, w * .75, 5, 1], [1.2, w, 7.2, 1.2], [h * .6, w * .95, 6.4, 1.2], [h, w * .5, 3.4, .8]]), m.rock, [(i / 8 - .5) * 13, ARCH.under - .15 + rnd() * .3, (rnd() - .5) * .8], [-PI / 2, 0, 0]); q.rotation.z = (rnd() - .5) * .2; } }
    for (const s of coveSolids) if (s.kind === 'coverock') rock(still, s, m.rock, s.x); else if (s.kind === 'coveledge') block(still, s, m);
    for (const b of BELLS) { b.yaw = Math.atan2(SCALE.x - b.x, SCALE.z - b.z); const g = group(still, [b.x, b.y, b.z]); g.rotation.y = b.yaw; post(g, m); }
    { const g = group(still, [SCALE.x, SCALE.y, SCALE.z]); frame(g, m); }
    // Lanterns on the sea floor, all the way through the tunnel
    for (const [x, z] of [[62, -31], [69.5, -36.5], [75.6, -37.2], [79.4, -35.6], [79.7, -28.6], [85.4, -26.6], [81.3, -19.6], [86.6, -17]]) { const y = heightAt(x, z); add(still, loft([[-.5, .5, .5, .08], [1.1, .34, .34, .06]]), m.stone, [x, y, z], [-PI / 2, 0, 0]); add(still, new T.OctahedronGeometry(.24, 0), m.glyph, [x, y + 1.4, z]); }
    bake(still);
    // Left and right are as seen from the water, where ERIS comes in
    const beam = group(scene, [SCALE.x, SCALE.y + SCALE.high, SCALE.z]); add(beam, slab(SCALE.arm * 2 + .5, .22, .26, .05), m.bronze); add(beam, new T.TorusGeometry(.42, .08, 5, 14), m.bronze); const arms = [1, -1].map(s => { const g = group(beam, [s * SCALE.arm, 0, 0]); add(g, cyl(.75, .75, .07, 10), m.bronze, [0, -.5, 0]); add(g, cyl(.05, .05, .5, 5), m.rope, [0, -.25, 0]); return g; }), needle = add(beam, new T.ConeGeometry(.09, 1.1, 4), m.glyph, [0, .75, 0]); bake(arms[0]); bake(arms[1]); let lean = clamp(state.lean * .05, -.42, .42);
    // --- Bells. home, left and right are where the rope of each one ends.
    const keep = { value: state.done ? 1 : 0 }, V = new T.Vector3(), bells = BELLS.map((b, i) => {
      const g = group(scene), c = Math.cos(b.yaw), s = Math.sin(b.yaw); bell(g, m, b.n); bake(g); const mark = add(group(scene, [b.x, b.y + 1.35, b.z]), tally(b.n), ink(keep), [0, 0, .312], [-.04, 0, 0]); mark.parent.rotation.y = b.yaw; mark.castShadow = false; mark.renderOrder = 2;
      return { b, g, i, home: new T.Vector3(b.x + s * HOOK.out, b.y + HOOK.up, b.z + c * HOOK.out), from: new T.Vector3(), k: 1, swing: 0, at: { id: 'weighbell', x: b.x + s * .3, y: b.y + 1.35, z: b.z + c * .3 } };
    });
    const hang = (q, out) => { const side = state.at[q.i]; if (!side) return out.copy(q.home); const a = arms[side - 1], turn = q.i * 1.257; return out.set(SCALE.x + Math.cos(lean) * (side === 1 ? SCALE.arm : -SCALE.arm) + Math.sin(turn) * .62, beam.position.y + Math.sin(lean) * (side === 1 ? SCALE.arm : -SCALE.arm) - .5, SCALE.z + Math.cos(turn) * .62); };
    // --- The slab that moves for a level scale
    const niche = buildNiche(scene, NOTE, [m.stone, m.cap, '#ffd08a'], g => { const s = group(g, [0, 0, -.1]); s.scale.setScalar(.92); MODELS.covenote(s); }), writing = { id: 'covenote', x: NOTE.x, y: NOTE.y + 1.15, z: NOTE.z - .5, on: state.done }; niche.settle(state.done);
    // --- Plants: flowers that never had to shut, and kelp in the deep half
    const clear = (x, z, pad = .5) => coveSolids.every(s => s.type === 'cyl' ? Math.hypot(x - s.x, z - s.z) > s.r + pad : Math.hypot(x - s.x, z - s.z) > 1.9), bed = (n, seed, z0, z1, k) => spread(n, seed, r => { const x = CX + (r() - .5) * 26, z = CZ + z0 + r() * (z1 - z0); return Math.hypot(x - CX, z - CZ) < 13 && clear(x, z) ? [x, heightAt(x, z) - .03, z, k * (.75 + r() * .5), r() * 6] : null; });
    const sow = sower(scene, PLANTS); sow('bellkelp', bed(24, 61, -12.5, -4.5, 1.05), BELLKELP); sow('tidebloom', bed(38, 62, 2.6, 13, 1.1)); sow('saltpillow', bed(20, 63, 3.5, 13, 1)); sow('whisperreed', bed(18, 64, 1.6, 4.5, .9)); const late = [sow('seasilk', bed(22, 65, 3, 13, 1)), sow('tidebloom', bed(40, 66, 2.8, 13, 1.35))]; late.forEach(g => g.grow(state.done ? 1 : 0));
    // --- Tipplovers walk about on the beach
    const folk = [...Array(5)].map((_, i) => { const g = group(scene, [0, 0, 0], 'tipplover'), pose = tipplover(g), [x, , z] = bed(1, 90 + i, 3.5, 11, 1)[0]; g.scale.setScalar(1.35); return { g, pose, a: { id: 'tipplover', x, y: 0, z, on: true }, to: null, wait: i * 1.7, yaw: i * 2 }; });
    function stroll(f, dt, t, body) {
      if (f.play) return;
      const a = f.a, dx = a.x - body.x, dz = a.z - body.z, near = Math.hypot(dx, dz) < 1.7 && Math.hypot(body.vx, body.vz) > 2; f.wait -= dt; let v = 0;
      if (!f.to && (f.wait < 0 || near)) { for (let i = 0; i < 6 && !f.to; i++) { const q = near ? Math.atan2(dx, dz) + (Math.random() - .5) * 1.6 : Math.random() * 6.3, d = 1.5 + Math.random() * 3, x = a.x + Math.sin(q) * d, z = a.z + Math.cos(q) * d; if (z > CZ + 2.8 && Math.hypot(x - CX, z - CZ) < 12.6 && clear(x, z, .4)) f.to = [x, z]; } f.wait = 4 + Math.random() * 7; if (Math.random() < .3) sound.play('tipplover', { at: a, reach: 13 }); }
      if (f.to) { const x = f.to[0] - a.x, z = f.to[1] - a.z, d = Math.hypot(x, z); if (d < .1) f.to = null; else { v = 1.1; const s = Math.min(d, v * dt); a.x += x / d * s; a.z += z / d * s; f.yaw = Math.atan2(x, z); } }
      a.y = heightAt(a.x, a.z); f.g.position.set(a.x, a.y, a.z); f.g.rotation.y += Math.atan2(Math.sin(f.yaw - f.g.rotation.y), Math.cos(f.yaw - f.g.rotation.y)) * Math.min(1, dt * 7); f.pose(t + f.yaw, v);
    }
    const place = (q, dt) => { hang(q, V); if (q.k < 1) { q.k = Math.min(1, q.k + dt / 1.3); const e = smooth(0, 1, q.k); q.g.position.lerpVectors(q.from, V, e); q.g.position.y += Math.sin(e * PI) * 1.6; q.swing = 1; } else { q.g.position.copy(V); q.swing *= Math.exp(-dt * .9); } }; bells.forEach(q => place(q, 1));
    let k = state.done ? 1 : 0, met = false;
    return {
      critters: folk.map(f => critter(f, f.a, f, { released(p) { Object.assign(f, { to: null, wait: 2, yaw: f.g.rotation.y }); f.a.x = p.x; f.a.z = p.z; } })),
      state, save: () => state.save(), targets: [...bells.map(q => q.at), { id: 'quietscale', x: SCALE.x, y: SCALE.y + 2.6, z: SCALE.z }, ...sow.targets, ...folk.map(f => f.a), writing],
      uses: ({ me, ui, feel, store, kit }) => bells.map(q => ({ get text() { return ['Send it left', 'Send it right', 'Call it back'][state.at[q.i]]; }, only: 'weighbell', at: q.at, r: 2, on: () => !!me.deployed && !state.done && q.k === 1, run() {
        q.from.copy(q.g.position); q.k = 0; const done = state.move(q.i); sound.play('stone', { note: q.b.n > 4 ? 0 : q.b.n > 2 ? 1 : 2, at: q.at }); if (!met) { met = true; ui.tell('The bell goes to the scale', kit.has('light') ? 'Its weight is written on the post, and only shows in the scanner\'s light.' : 'The post is smooth. The scanner gets a faint echo from it, as if something was written there. The scale itself still shows which side is heavier.', { sec: 9 }); }
        if (done) { sound.play('complete', { wait: 1.6 }); feel('love', 6, 2); ui.tell('The scale is level', 'The bells ring once, all together, and nothing is left of the sound. Behind the beach, a slab begins to sink.', { sec: 11 }); store(); }
      } })),
      goal: ({ ui }) => state.done ? ui.log.has('covenote') ? '' : ['The scale is level. See what is behind the slab on the beach.', () => [writing]] : [`Hang all five bells on the scale, so that it is level: ${state.at.filter(Boolean).length} of 5 hung.`, () => bells.filter(q => state.at.every(Boolean) || !state.at[q.i]).map(q => q.at)],
      update(dt, { clock: t, body, kit }) {
        lit.value += ((kit.has('light') ? 1 : 0) - lit.value) * (1 - Math.exp(-dt * 2)); k = clamp(k + (state.done ? dt / 4 : -1)); keep.value = k; writing.on = k > .6; niche.update(dt, t, state.done);
        lean += (clamp(state.lean * .05, -.42, .42) - lean) * (1 - Math.exp(-dt * 1.8)); beam.rotation.z = lean; arms[0].rotation.z = arms[1].rotation.z = -lean; m.glyph.emissiveIntensity = 1.1;
        for (const q of bells) { place(q, dt); q.g.rotation.x = Math.sin(t * 2.6 + q.i) * (.03 + .22 * q.swing); q.g.rotation.z = Math.cos(t * 2.1 + q.i * 2) * (.02 + .12 * q.swing); }
        late.forEach((g, i) => g.grow(smooth(.2 + i * .2, .8 + i * .2, k))); for (const f of folk) stroll(f, dt, t, body);
      },
    };
  },
};
