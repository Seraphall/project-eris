// The rings of pale stones that wait for a hybrid, and what each hybrid does once it is grown: see JOBS. The rules are in spots.js.
import * as T from 'three';
import ERIS from '../eris.js';
import { rising } from '../gusts.js';
import { drawGust } from '../gustview.js';
import { clamp, smooth } from '../level.js';
import { bake, merge } from '../living.js';
import { land } from '../land.js';
import { sound } from '../sound.js';
import { HYBRIDS } from '../station/climate.js';
import { hybrid } from '../station/greenhouse.js';
import { crop } from '../station/models.js';
import { ITEMS } from '../station/rules.js';
import { BOUNCE, HIGH, RADIUS, SHY, SPOUT, makeSpots, podAt, solidsOf } from './spots.js';

const { mat, add, group, cyl, shader } = ERIS, PI = Math.PI, ball = (r, d = 1) => new T.IcosahedronGeometry(r, d);
const STONE = { meadow: ['#a9a694', '#d8d2bb'], forest: ['#4b566c', '#8794ad'], coast: ['#7c848a', '#b9bfc0'], ice: ['#5f6978', '#aab4c2'], sky: ['#8d7f92', '#b9b2c2'], city: ['#5f7378', '#93a5a4'] };
// What an empty ring says about itself, and what has happened once its hybrid is grown
const WORDS = {
  meadow: ['Something sits on top of the pillar beside it, a good deal higher than ERIS can jump.', 'The springbulb has coiled up. Step on it to reach the top of the pillar.'],
  forest: ['Small tracks circle it at a distance and turn back. Whatever made them is too shy for anything but the softest light.', 'Something small and shy has seen the moonbell, and is on its way over.'],
  coast: ['The buds around it are shut tight. They are waiting for a hum, a little lower than anything else on this shore.', 'The humpillow has found its note, and the buds around it are opening.'],
  ice: ['The drift beside it is older than the thaw, and too thick to melt by itself. Something is frozen into it.', 'The thawlace is glowing, and the old drift beside it is gone.'],
  sky: ['A stone hangs in the air right above it, with something on top. There is no wind here to carry a glider that high.', 'The air over the liftbloom has started to rise. Jump into it and open the glider.'],
  city: ['An old post stands beside it and ends well above the water. Something has washed up on top.', 'The tidelamp is lit. Its bubbles rise fast enough to throw ERIS out of the water, as high as the post.'],
};

// A husk with a bright seam. It opens like a book.
function buildPod(parent) {
  const g = group(parent, [0, 0, 0], 'pod'), husk = mat('#b98a5a', { rough: .7, rim: .5 }), halves = [-1, 1].map(s => { const h = group(g, [0, .04, 0]), half = new T.SphereGeometry(.2, 7, 5, 0, PI); half.scale(1, .8, .75); half.rotateY(s > 0 ? 0 : PI); add(h, half, husk, [0, .13, 0]); return h; }), heart = add(g, ball(.115), mat('#ffe08a', { glow: 1.4 }), [0, .17, 0]); heart.scale.set(1.35, .85, .5); heart.castShadow = false;
  let open = 0; return { g, update(dt, t, got) { open = clamp(open + (got ? dt * 1.6 : -9)); halves.forEach((h, i) => { h.rotation.x = (i ? 1 : -1) * (.16 + open * 1.2); }); heart.visible = open < .5; heart.scale.setScalar(1 + Math.sin(t * 2.2) * .06).multiply(SHAPE); } };
}
const SHAPE = new T.Vector3(1.35, .85, .5);

// What each planet's hybrid does. o: { root, p: the ring, q: the pod, way, pod, solid, stone, cap, modelOf, height, sea }. Returns { update(dt, t, k, body), done(): can the pod be reached, plus what else there is }
const pillar = (o, r, h) => { const g = group(o.root, [o.q.x, o.q.y, o.q.z]); add(g, cyl(r * .86, r * 1.02, h - .2, 8), o.stone, [0, (h - .2) / 2 - .1, 0]); add(g, cyl(r, r * .9, .24, 8), o.cap, [0, h - .12, 0]); for (const y of [.3, .62]) add(g, cyl(r * .97, r * .97, .09, 8), o.cap, [0, h * y, 0]); bake(g); };
const throws = body => !body.grip && !body.carry && !body.laden;
const JOBS = {
  meadow(o) {
    pillar(o, .8, HIGH.meadow); o.pod.g.position.y += HIGH.meadow; let coil = 0;
    return { done: () => true, squash: () => 1 - .55 * Math.sin(Math.min(1, coil) * PI) * coil, update(dt, t, k, body, act) {
      coil = Math.max(0, coil - dt * 2.2); const h = body.y - o.p.y; if (k < 1 || act || !throws(body) || body.vy > .5 || h > .5 || h < -.3 || Math.hypot(body.x - o.p.x, body.z - o.p.z) > RADIUS) return;
      body.vy = BOUNCE; body.grounded = body.jumped = body.gliding = false; body.coyote = body.buffer = 0; body.y += .05; coil = 1; sound.play('jump', { pitch: .7 }); sound.play('hop', { at: o.p, gain: 1 });
    } };
  },
  city(o) {
    pillar(o, .8, HIGH.city); o.pod.g.position.y += HIGH.city; const n = 46, v = [], s = { value: 700 }; for (let i = 0; i < n; i++) v.push(((i * .618) % 1 - .5) * .9, i / n, ((i * .414) % 1 - .5) * .9);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); const top = { value: 1 }, on = { value: 0 };
    const m = new T.Points(g, shader('uniform float uTime,top,size;varying float a;void main(){float f=fract(position.y+uTime*.42);vec4 m=modelViewMatrix*vec4(position.x*(.4+f)+sin(uTime*3.+position.y*30.)*.06,f*top,position.z*(.4+f),1.);a=smoothstep(0.,.1,f);gl_PointSize=min(40.,size*(.05+.07*fract(position.y*7.3))/-m.z);gl_Position=projectionMatrix*m;}', 'uniform float on;varying float a;void main(){float r=length(gl_PointCoord-.5);if(r>.5||on<.01)discard;gl_FragColor=vec4(.86,1.,1.,a*on*(.25+smoothstep(.3,.48,r)*.6));}', { top, on, size: s })); m.position.set(o.p.x, o.p.y + .4, o.p.z); m.frustumCulled = false; o.root.add(m);
    const halo = add(o.root, ball(2.3, 2), shader('varying vec3 n,v;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', 'varying vec3 n,v;uniform float on;void main(){float f=max(0.,dot(normalize(n),v));gl_FragColor=vec4(1.,.82,.5,f*f*f*.4*on);}', { on }, { blending: T.AdditiveBlending }), [o.p.x, o.p.y + .9, o.p.z]); halo.castShadow = false; let wait = 0;
    return { done: () => true, update(dt, t, k, body) {
      const sea = o.sea(o.p.x, o.p.z), deep = sea - o.p.y; on.value = k >= 1 ? Math.min(1, on.value + dt * .5) : 0; m.visible = halo.visible = on.value > 0; top.value = Math.max(.1, deep - .4); wait -= dt;
      if (k < 1 || deep < 1.6 || !body.swimming || !throws(body) || Math.hypot(body.x - o.p.x, body.z - o.p.z) > RADIUS + .25) return;
      if (sea - body.y > 1.35) { body.vy = Math.max(body.vy, 4.2); body.grounded = false; } else if (wait < 0) { body.vy = SPOUT; body.grounded = body.jumped = false; wait = .5; sound.play('splash', { hard: 1.2 }); sound.play('bubbles', { at: o.p }); }
    } };
  },
  forest(o) {
    const { g, pose } = o.modelOf('mistback'), from = { x: o.p.x + Math.sin(o.way) * SHY, z: o.p.z + Math.cos(o.way) * SHY }, len = SHY - 2, target = { id: 'mistback', x: 0, y: 0, z: 0, on: false }; o.root.add(g); let gone = -1, walked = 0;
    return { target, done: () => gone >= len, update(dt, t, k, body, act, start) {
      if (k < 1) { g.visible = target.on = false; o.pod.g.visible = false; gone = -1; return; } if (gone < 0) gone = start ? len : 0;
      const near = Math.hypot(body.x - g.position.x, body.z - g.position.z) < 2.2 && Math.hypot(body.vx, body.vz) > 1.8, v = gone >= len || near ? 0 : .62; gone = Math.min(len, gone + v * dt); walked += v * dt;       // it waits while something runs past
      const x = from.x + (o.p.x - from.x) * gone / SHY, z = from.z + (o.p.z - from.z) * gone / SHY, y = o.height(x, z); g.visible = target.on = true; g.position.set(x, y, z); g.rotation.y = o.way + PI; Object.assign(target, { x, y: y + .2, z }); pose(t, v, { walked, hide: near ? .8 : 0 });
      const there = smooth(len - .3, len, gone); o.pod.g.visible = true; o.pod.g.position.set(x + (o.q.x - x) * there, y + .3 + (o.q.y - y - .3) * there, z + (o.q.z - z) * there);
    } };
  },
  coast(o) {
    // Buds: a stem and a cup of petals each. The cup opens by growing wider and lower.
    const spots = [[o.q.x, o.q.z, 1.7], ...[1.2, 2.3, 3.3, 4.3, 5.2].map((a, i) => [o.p.x + Math.sin(o.way + a) * (1.15 + (i % 2) * .4), o.p.z + Math.cos(o.way + a) * (1.15 + (i % 2) * .4), .8 + (i % 3) * .15])].map(([x, z, s]) => [x, o.height(x, z), z, s]);
    add(o.root, merge(spots.map(([x, y, z, s]) => [cyl(.03, .045, .34, 5), [x, y + .15 * s, z], [0, 0, 0], [s, s, s]])), mat('#6f9a72', { rim: .3 })); add(o.root, merge(spots.flatMap(([x, y, z, s]) => [0, 1, 2, 3].map(i => [new T.ConeGeometry(.07, .3, 4), [x + Math.cos(i * 1.57 + .4) * .13 * s, y + .06 * s, z + Math.sin(i * 1.57 + .4) * .13 * s], [Math.sin(i * 1.57 + .4) * 1.1, 0, -Math.cos(i * 1.57 + .4) * 1.1], [s, s, s]]))), mat('#86b089', { rim: .3 }));
    const cup = merge([0, 1, 2, 3, 4, 5].map(i => { const a = i * PI / 3, p = new T.ConeGeometry(.13, .42, 4); p.scale(1, 1, .3); p.rotateX(.62); p.translate(0, .19, .15); p.rotateY(a); return [p]; })), petals = new T.InstancedMesh(cup, mat('#f2a08c', { rough: .6, rim: .5, glow: .15, double: true }), spots.length), hearts = new T.InstancedMesh(ball(.07), mat('#fff0c0', { glow: .8 }), spots.length), M = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), S = new T.Vector3(); petals.castShadow = true; petals.frustumCulled = hearts.frustumCulled = false; o.root.add(petals, hearts); let open = 0, drawn = -1;
    return { done: () => open >= 1, update(dt, t, k, body, act, start) {
      if (k >= 1) open = start ? 1 : Math.min(1, open + dt / 4); o.pod.g.visible = open > .3; o.pod.g.position.y = o.q.y + .5; if (open === drawn) return; drawn = open;
      spots.forEach(([x, y, z, s], i) => { const e = smooth(i * .08, .5 + i * .08, open), w = s * (.42 + .68 * e); petals.setMatrixAt(i, M.compose(V.set(x, y + .3 * s, z), Q, S.set(w, s * (1.35 - .75 * e), w))); hearts.setMatrixAt(i, M.compose(V.set(x, y + .36 * s, z), Q, S.setScalar(Math.max(.001, i ? s * e : 0)))); }); petals.instanceMatrix.needsUpdate = hearts.instanceMatrix.needsUpdate = true;
    } };
  },
  ice(o) {
    const g = group(o.root, [o.q.x, o.q.y - .05, o.q.z], 'drift'), snow = mat('#f1f7fd', { rough: .9, rim: .5 }), lump = (r, x, z, h) => { const b = new T.SphereGeometry(r, 9, 5, 0, PI * 2, 0, PI / 2); b.scale(1, h / r, 1); return [b, [x, 0, z], [0, r * 7, 0]]; }; add(g, merge([lump(1.4, 0, 0, 1.05), lump(.85, .85, .5, .6), lump(.7, -.9, .55, .5)]), snow);
    const green = group(o.root, [o.q.x, o.q.y, o.q.z]); for (const [x, z, s] of [[-.8, .3, .8], [.65, -.6, .7], [.5, .85, .85], [-.4, -.9, .65]]) { const c = crop(x < 0 ? 'emberbud' : 'frostlace'); c.position.set(x, 0, z); c.rotation.y = x * 9; c.scale.setScalar(s); green.add(c); } bake(green);
    return { done: () => o.solid.off, update(dt, t, k) { const left = 1 - smooth(.35, 1, k); g.visible = left > 0; g.scale.set(.55 + .45 * left, Math.max(.01, left), .55 + .45 * left); o.solid.off = left < .35; green.visible = left < .6; green.scale.setScalar(Math.max(.01, smooth(.6, 0, left))); o.pod.g.visible = left < .7; } };
  },
  sky(o) {
    const r = 1.5, top = HIGH.sky, g = group(o.root, [o.q.x, o.q.y + top, o.q.z], 'perch'); const under = new T.ConeGeometry(r * .92, 1.5, 7); add(g, under, o.stone, [0, -1.05, 0], [PI, .4, 0]); add(g, cyl(r, r * .93, .32, 7), mat('#86b583', { rough: 1 }), [0, -.16, 0]); bake(g); o.pod.g.position.y += top;
    const air = { x: o.p.x, y: o.p.y, z: o.p.z, r: 1.3, up: top + 2.6 }, lines = drawGust(o.root, air), lift = rising([air]); let on = false;
    return { done: () => true, rise: b => on ? lift(b) : 0, update(dt, t, k) { on = lines.visible = k >= 1; } };
  },
};

// at: what the planet's build() returned. Everything stands in the scene from the start, and is only drawn close by.
export function buildSpots(planet, at, { scene, saved, kit, played, modelOf }) {
  const id = planet.id, spots = makeSpots(id, kit, played, saved), h = HYBRIDS[spots.hybrid], height = land.heightAt, solids = solidsOf(id, height), alive = i => at.nature.alive(spots.list[i][0], spots.list[i][1]) > .5, [low, high] = STONE[id]; land.solids.push(...solids);
  const all = spots.list.map((s, i) => {
    const root = group(scene, [0, 0, 0], 'ring' + i), p = { x: s[0], y: height(s[0], s[1]), z: s[1] }, u = podAt(id, s), q = { ...u, y: height(u.x, u.z) }, stone = mat(low, { rough: .9, rim: .25 }), cap = mat(high, { rough: .85, rim: .3 });
    // Seven pale stones round a patch of soft soil
    const ring = group(root); add(ring, cyl(.42, .46, .1, 9), mat('#5b4535', { rough: 1 }), [p.x, p.y + .02, p.z]); add(ring, merge([...Array(7)].map((_, j) => { const a = j * .8976 + s[2], x = p.x + Math.sin(a) * .56, z = p.z + Math.cos(a) * .56; return [new T.DodecahedronGeometry(.105 + (j % 3) * .018, 0), [x, height(x, z) + .05, z], [j, j * 2, 0], [1.1, .85, 1]]; })), mat(high, { rough: .7, rim: .5, glow: .12 })); bake(ring);
    const plant = group(root, [p.x, p.y + .05, p.z], spots.hybrid); plant.add(...hybrid(spots.hybrid).children); const pod = buildPod(root); pod.g.position.set(q.x, q.y, q.z); pod.g.rotation.y = s[2]; const job = JOBS[id]({ root, p, q, way: s[2], pod, solid: solids[i], stone, cap, modelOf, height, sea: at.waterAt });
    return { root, p, q, plant, pod, job, target: { id: spots.hybrid, x: p.x, y: p.y + .4, z: p.z, on: false }, lid: { x: q.x, y: q.y + (HIGH[id] || .3) + (HIGH[id] ? .2 : 0), z: q.z } };
  });
  if (id === 'sky') { const was = land.rise; land.rise = planet.land.rise = b => was?.(b) || all.reduce((k, a) => k || a.job.rise(b), 0); }
  // A pod high up can be reached without the hybrid too, such as by gliding over from the wind on the basin's rim. Whoever stands next to it can open it.
  const onTop = (a, b) => !!HIGH[id] && b.grounded && b.y > a.q.y + HIGH[id] - .2 && Math.hypot(b.x - a.q.x, b.z - a.q.z) < 1.8;
  let start = true;
  return {
    spots, targets: all.flatMap(a => [a.target, ...(a.job.target ? [a.job.target] : [])]), save: spots.save,
    // While ERIS carries a hybrid that could go in a ring, that is what is next once the planet is well
    goal: () => { const left = all.filter((_, i) => spots.ready(i) && alive(i)); return left.length ? [`Plant a ${h.name.toLowerCase()} in a ring of pale stones: ${spots.planted} of ${all.length} planted.`, () => left.map(a => a.p)] : ''; },
    uses: ({ me, body, ui, feel, store }) => all.flatMap((a, i) => [
      { get text() { return spots.ready(i) && alive(i) ? `Plant a ${h.name.toLowerCase()}` : 'Look at the ring'; }, only: 'ring' + i, at: { x: a.p.x, y: a.p.y + .2, z: a.p.z }, r: 1.7, on: () => !!me.deployed && spots.k[i] < 0, run() {
        if (spots.ready(i) && alive(i)) { spots.plant(i); sound.play('dig'); sound.play('sprout', { wait: .35 }); feel('happy', 3, .5); ui.tell('Planted', `A ${h.name.toLowerCase()}, in the middle of the ring. It will be grown in less than a minute.`, { keep: false, sec: 6 }); return store(); }
        ui.tell('A ring of pale stones', `The soil in the middle is soft and dark, with room for one plant. ${WORDS[id][0]} ${alive(i) ? 'Neither of the plants from the greenhouse would do. Something that is a bit of both might.' : 'Nothing takes root here until the land around it has recovered.'}`, { learn: 'rings', sec: 11 }); feel(alive(i) ? 'neutral' : 'speechless', 2.2, .3);
      } },
      { text: 'Open the seed pod', only: 'seedpod' + i, at: a.lid, r: 1.5, on: () => !spots.got[i] && a.job.done() && (spots.k[i] >= 1 || onTop(a, body)), run() {
        const g = spots.open(i, onTop(a, body)); if (!g) return; const { name } = ITEMS[g.item], rare = g.item.startsWith('rare_'); sound.play('pop'); sound.play('found', { wait: .25 }); feel('love', 3, .4); ui.tell(g.n > 1 ? `${g.n} times ${name}` : name, rare ? 'A seed that looks like no other. The greenhouse has a bed for it.' : 'Dried leaves and resin, packed by something with small paws. The wildlife bay can use these.', { kind: 'Seed pod', sec: 9 }); store();
      } },
    ]),
    update(dt, { ui, me, body, clock, view, feel, store }) {
      for (const i of spots.step(dt)) { sound.play('goal'); ui.tell(`The ${h.name.toLowerCase()} is grown`, WORDS[id][1], { sec: 9 }); feel('happy', 3, .5); store(); }
      const c = view.cam.position; all.forEach((a, i) => {
        const k = spots.k[i]; a.root.visible = Math.hypot(c.x - a.p.x, c.z - a.p.z) < 50; a.target.on = k >= 1; a.job.update(dt, clock, k, body, me.act, start); a.pod.update(dt, clock, spots.got[i]); a.plant.visible = k >= 0;
        if (k >= 0) { const s = .85 * (.2 + .8 * smooth(0, 1, k)), y = a.job.squash?.() ?? 1; a.plant.scale.set(s * (2 - y) ** .5, s * y, s * (2 - y) ** .5); a.plant.rotation.z = Math.sin(clock * 1.3 + i * 2) * .03; }
      }); start = false;
    },
  };
}
