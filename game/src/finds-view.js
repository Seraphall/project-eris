// Draws the small finds of finds.js and adds them to their planets: what lies at the bottom of three pools, and Sedgemere's ring of seeds.
import * as T from 'three';
import ERIS from './eris.js';
import { POOLS, RING, inPool } from './finds.js';
import { random } from './level.js';
import { bake, blade, merge } from './living.js';
import { buildSleepers, warmUp } from './sleepers.js';
import { pondShader } from './waterworks.js';

const { mat, add, group, box, cyl, loft } = ERIS, PI = Math.PI, ball = (r, d = 1) => new T.IcosahedronGeometry(r, d), out = (k, a) => [k * Math.cos(a), 0, -k * Math.sin(a)], fan = (n, f) => [...Array(n)].map((_, i) => f(i, i / n * PI * 2));
const LATEBLOOM = [
  [merge([[cyl(.018, .028, .62, 5), [0, .31, 0]], ...fan(5, (i, a) => [blade(.3, .1), [Math.sin(a) * .03, .02, Math.cos(a) * .03], out(1.05, a)])]), '#6d9a4e', { double: true, rim: .3 }],
  [merge(fan(11, (i, a) => [blade(.27, .07), [Math.sin(a) * .04, .62, Math.cos(a) * .04], out(1.2 - i % 2 * .4, a)])), '#ff7a59', { double: true, glow: .4, rim: .3 }],
  [merge([[ball(.075), [0, .64, 0], [0, 0, 0], [1, .7, 1]], ...fan(6, (i, a) => [ball(.018, 0), [Math.sin(a) * .06, .7, Math.cos(a) * .06]])]), '#ffd66e', { glow: .8 }],
];
const MODELS = {
  latebloom(g) { for (const [geo, c, o] of LATEBLOOM) add(g, geo, mat(c, o)); },
  // A long row of slots with a round stone in each, except for the last few
  yearstones(g) {
    const slab = mat('#7f8d86', { rough: .9, rim: .2 }), dark = mat('#26302f', { rough: 1, rim: 0 }), rnd = random(12); add(g, box(2.1, .3, 1.3, .06), slab, [0, .12, 0]); add(g, box(1.9, .95, .28, .05), slab, [0, .72, -.42], [-.14, 0, 0]);
    const slots = [], stones = []; for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) { const low = k < 2, p = low ? [-.84 + i * .21, .28, .12 + k * .3] : [-.84 + i * .21, .52 + (k - 2) * .34, -.3 - (k - 2) * .05]; slots.push([ball(.085, 0), p]); if (k * 9 + i < 30) stones.push([ball(.075 + rnd() * .012), low ? [p[0], p[1] + .05, p[2]] : [p[0], p[1], p[2] + .05], [rnd() * 3, rnd() * 3, 0]]); }
    add(g, merge(slots), dark); add(g, merge(stones), mat('#e9e2c8', { rough: .5, glow: .18, rim: .3 })); add(g, new T.TorusGeometry(.13, .02, 5, 20, PI * 1.6), mat('#35d9b0', { glow: 1.1 }), [.84, 1.34, -.42], [-.14, 0, .95]);
  },
  // The end of a root, thick as a trunk, that divides and glows where it drinks
  drinkroot(g) {
    const bark = mat('#5b4f74', { rough: .95, rim: .3 }), tip = mat('#8dfff0', { glow: .9 }); add(g, loft([[0, .8, .7, .3], [1.1, .62, .55, .26], [2, .4, .36, .17]]), bark, [0, 2.5, -.55], [PI / 2 + .35, 0, 0]);
    add(g, merge(fan(6, (i, a) => [cyl(.05, .15, 1.25, 6), [Math.sin(a) * .34, .72, Math.cos(a) * .34], [-Math.cos(a) * .5, 0, Math.sin(a) * .5]])), bark); add(g, merge(fan(6, (i, a) => [ball(.1), [Math.sin(a) * .66, .14, Math.cos(a) * .66], [0, 0, 0], [1, 1.5, 1]])), tip); add(g, merge(fan(14, (i, a) => [cyl(.008, .014, .36, 4), [Math.sin(a) * (.5 + i % 3 * .18), .16, Math.cos(a) * (.5 + i % 3 * .18)], [Math.cos(a) * .7, 0, -Math.sin(a) * .7]])), tip);
  },
  // Wide leaves in the mud, and one closed cup on a coiled stem
  bottomlily(g) {
    add(g, merge(fan(7, (i, a) => [blade(.62, .22), [Math.sin(a) * .08, .04, Math.cos(a) * .08], out(1.2, a)])), mat('#3f8a86', { double: true, rim: .35 })); add(g, new T.TubeGeometry(new T.CatmullRomCurve3([...Array(15)].map((_, i) => new T.Vector3(Math.sin(i * .9) * .08, i * .079, Math.cos(i * .9) * .08))), 60, .022, 5), mat('#6fb89a', { rim: .3 }));
    add(g, merge(fan(8, (i, a) => [blade(.36, .12), [Math.sin(a) * .07, 1.1, Math.cos(a) * .07], out(.2 + i % 2 * .3, a)])), mat('#f3d7ec', { double: true, glow: .35, rim: .4 })); add(g, ball(.075), mat('#ffe9b0', { glow: 1 }), [0, 1.2, 0]);
  },
};
const FOG = { meadow: ['#2f7f86', 8], forest: ['#0f3b4a', 8], ice: ['#3d8da3', 8.5] }, PLACE = { yearstones: [.95, 1.86, .3], latebloom: [1.72, 1.12, .7], drinkroot: [3.05, 1.72, .3], bottomlily: [4.45, 1.2, .6] };
const idsOf = id => [...(POOLS[id] ? [POOLS[id].id] : []), ...(id === 'meadow' ? ['latebloom'] : [])];

export function hide(planet) {
  const { id } = planet, pool = POOLS[id], ids = idsOf(id); if (!pool) return planet; const size = { 'seed-ring': [2.1, .5, 1.2], 'seed-ring-cold': [2.1, .5, 1.2] };
  return {
    ...planet, reach: { ...planet.reach, [pool.id]: 6 }, size: { ...(id === 'meadow' ? size : {}), ...planet.size, yearstones: [1.1, .8, .9], drinkroot: [.8, .9, 1.2], bottomlily: [.5, .7, .7], latebloom: [.4, .4, .5] }, dome: { ...planet.dome, places: { ...planet.dome.places, ...Object.fromEntries(ids.map(k => [k, PLACE[k]])) } },
    modelOf: k => { if (!ids.includes(k)) return planet.modelOf(k); const g = new T.Group(); MODELS[k](g); return { g }; },
    async build(env) {
      const at = await planet.build(env), { heightAt } = planet.land, was = { uses: at.uses, save: at.save, step: at.step, scenery: at.scenery, waterAt: at.waterAt }, floor = pool.top - pool.deep, saved = env.saved.finds && typeof env.saved.finds === 'object' ? env.saved.finds : {};
      const root = group(env.scene, [0, 0, 0], 'finds'), g = group(root, [pool.x, floor, pool.z], pool.id); MODELS[pool.id](g); bake(g); if (pool.id !== 'drinkroot') g.scale.setScalar(1.25); g.rotation.y = id === 'forest' ? PI / 2 : .4; const target = { id: pool.id, x: pool.x, y: floor + 1, z: pool.z }; at.targets.push(target);
      const lamp = new T.PointLight({ meadow: '#bfeee0', forest: '#8dfff0', ice: '#ffe3f4' }[id], 7, 9, 1.4); lamp.position.set(pool.x + .8, floor + 2.4, pool.z + .8); root.add(lamp);
      let water = null; if (id === 'forest') {       // its own surface, and the roots that reach over it
        water = add(root, new T.CircleGeometry(pool.r + .1, 30).rotateX(-PI / 2), pondShader(), [pool.x, pool.top, pool.z]); const bark = mat('#5b4f74', { rough: .95, rim: .3 }), arch = [[-3, .2, -2.3], [-3, .5, 0], [-3, .2, 2.4]].map(([, up, z], i) => { const c = new T.CatmullRomCurve3([[5.8, 1.6 + up, z * .3], [3, 2.3 + up, z * .7], [-.6, 1.7 + up, z], [-3.4, .5, z * 1.35], [-4.2, -.5, z * 1.45]].map(p => new T.Vector3(...p))); return [new T.TubeGeometry(c, 18, .3 - i % 2 * .07, 7)]; }); add(root, merge(arch), bark, [pool.x, 3, pool.z]);
        add(root, merge([new T.CatmullRomCurve3([[4.6, .4, -.2], [2.6, .3, 0], [1.3, -1.2, 0], [.7, -2.6, 0]].map(p => new T.Vector3(...p)))].map(c => [new T.TubeGeometry(c, 14, .36, 7)])), bark, [pool.x, 3, pool.z]);
      }
      const bubbles = add(root, merge([...Array(9)].map((_, i) => [ball(.03 + i % 3 * .012, 0), [Math.sin(i * 2.4) * .35, i * .5, Math.cos(i * 2.4) * .35]])), mat('#d8f6ff', { glow: .5, rim: .5 }), [pool.x, floor + 1.2, pool.z]); bubbles.castShadow = false;
      let awake = saved.awake === true, told = false; const sleepers = id === 'meadow' ? buildSleepers(root, RING, heightAt, { id: 'latebloom', parts: LATEBLOOM, colour: '#ff8a5e' }) : null; if (sleepers) { at.targets.push(sleepers.target); sleepers.settle(awake); }
      return Object.assign(at, {
        waterAt: (x, z) => Math.max(was.waterAt.call(at, x, z), id === 'forest' && inPool(pool, x, z) ? pool.top : -99),
        save: () => ({ ...was.save.call(at), finds: { awake } }),
        uses: game => [...was.uses.call(at, game), ...(sleepers ? warmUp(RING, heightAt(RING.x, RING.z), { isAwake: () => awake, onWake: () => { awake = true; game.ui.tell('The hottest day of the year', 'It took one morning with the heat core. The ring opens from the middle outward, a little out of breath.', { sec: 10 }); } }, game) : [])],
        step(dt, game) { was.step.call(at, dt, game); if (pool.held) { pool.held = false; if (!told) { told = true; game.feel('speechless', 2.2, .4); game.ui.tell('A deep hole', 'The bottom drops away here, and there is something down there. ERIS bobs back up like a cork. It takes something to seal the joints, and to sink with.', { sec: 9 }); } } },
        scenery(dt, game) {
          was.scenery.call(at, dt, game); const { cam } = game.view, t = game.clock, c = cam.position; root.visible = true; bubbles.position.y = floor + 1.2 + t * .35 % .5; if (water) water.material.uniforms.wake.value = game.wake; sleepers?.update(dt, t, awake);
          if (c.y < was.waterAt.call(at, pool.x, pool.z) - .02 || id === 'forest' && c.y < pool.top - .02) if (inPool({ ...pool, r: pool.r + .4 }, c.x, c.z)) { const f = env.scene.fog, [colour, end] = FOG[id]; f.near = 0; f.far = end; f.color.lerp(new T.Color(colour), .8); }       // the camera is under water
        },
      });
    },
  };
}
