// Puts each planet's broken machine in its place: the model, mending it, what ERIS can do with it afterward, and the animals that come to see it.
import ERIS from '../eris.js';
import { heightAt } from '../land.js';
import { UPGRADES, ITEMS } from '../station/rules.js';
import { sound } from '../sound.js';
import { MACHINES, WORDS } from './entries.js';
import { buildBroken } from './machines.js';
import { MENDS, mended } from './rules.js';

const { group } = ERIS, SEC = 4.2, FAR = 58;       // seconds until a machine runs, and how close the camera has to be for it to be drawn
const VIEW = { waterwheel: [2.1, 1.3, 1.1], mothclock: [1.1, 1.5, 1.5], fogcatcher: [1.8, 1.9, 1.5], snowbell: [1.5, 1.6, 1.3], kitewinch: [1.2, .7, .8], boatbasin: [2, .3, .6] };       // half its width, the height of its middle, and half its height
const DOME = { waterwheel: [1.7, 1.95, .13], mothclock: [4.15, 1.95, .19], fogcatcher: [2.35, 1.95, .15], snowbell: [3.83, 2.02, .14], kitewinch: [.95, 1.95, .2], boatbasin: [.72, 1.95, .15] };
// Which animals come to a machine that runs, and where they stand, seen from the machine. fly: they circle at that height
const GUESTS = { waterwheel: { id: 'dewback', at: [[-3.1, .6], [1.9, -2.9]] }, snowbell: { id: 'pipfox', at: [[-1.2, 2], [.1, 2.5], [1.5, 2]] }, kitewinch: { id: 'ribbonray', at: [[0, 0], [0, 0]], fly: 3.4 }, boatbasin: { id: 'sillmarten', at: [[-1.7, 1.75], [.3, 2.45], [2.1, 1.3]] } };
// What it sounds like when it runs: the sound, how many seconds in between, how loud and how high
const HUM = { waterwheel: ['paddle', 2.2, .5, 1.1], mothclock: ['tap', 1, .35, .7], fogcatcher: ['bubbles', 3.6, .4, 1.5], boatbasin: ['bubbles', 5, .3, 1.2] };

export function repair(planet) {
  const m = MENDS[planet.id], { id } = m, word = WORDS[id], name = MACHINES[planet.id][0].name.toLowerCase(), [wide, mid, tall] = VIEW[id];
  return {
    ...planet, reach: { ...planet.reach, [id]: m.r + 3.4 }, size: { ...planet.size, [id]: [wide, tall, wide * .6] }, dome: { ...planet.dome, places: { ...planet.dome.places, [id]: DOME[id] } },
    modelOf: k => { if (k !== id) return planet.modelOf(k); const { g, pose } = buildBroken(id); let last = null; return { g, pose(t) { pose(t, mended.has(id) ? 1 : 0, last === null ? 0 : Math.min(.05, Math.max(0, t - last)), { low: true }); last = t; } }; },
    async build(env) {
      const at = await planet.build(env); await env.breathe(); const was = { uses: at.uses, save: at.save, scenery: at.scenery }; let done = env.saved.mend?.done === true, k = done ? 1 : 0, push = 0, loop = 0, ring = 0, hum = 0, told = false; if (done) mended.add(id); else mended.delete(id);
      const { g, pose } = buildBroken(id), root = group(env.scene, [m.x, m.y, m.z], id), target = { id, x: m.x, y: m.y + mid, z: m.z }; root.rotation.y = m.yaw; root.add(g); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = !o.material.transparent && !o.isInstancedMesh; }); at.targets.push(target); pose(0, k, 0, { ring: 0, flakes: 0 });
      const spot = ([x, z]) => { const c = Math.cos(m.yaw), s = Math.sin(m.yaw), X = m.x + x * c + z * s, Z = m.z - x * s + z * c; return { x: X, z: Z, y: heightAt(X, Z), yaw: Math.atan2(m.x - X, m.z - Z), drop: 0 }; };
      const guests = (GUESTS[id]?.at || []).map((p, i) => ({ p, i, a: null, spot: null, t: 0, wait: 3 + i * 6 })), extras = company(id, planet, env.scene, spot, at.targets);

      // Animals that already live here walk over, stay for a while, and leave again. ERIS can still call them or make friends with them.
      function visit(dt, { body, clock }) {
        const { id: kind, fly } = GUESTS[id], here = k >= 1 && Math.hypot(body.x - m.x, body.z - m.z) < 26 && (id !== 'snowbell' || ring > .05 || guests.some(q => q.a));
        for (const q of guests) {
          if (q.a && (q.a.call !== q.spot || !q.a.on)) { q.a = null; q.wait = 20; }       // ERIS has called it over
          if (q.a) { q.t += dt; if (fly) { const w = clock * .5 + q.i * 2.6; Object.assign(q.spot, { x: m.x + Math.cos(w) * 2.4, y: m.y + fly + q.i * .6, z: m.z + Math.sin(w) * 2.4, yaw: -w + Math.PI }); } if (q.t > 34 + q.i * 7 || !here && q.t > 6) { q.a.call = null; q.a.wait = 1; q.a = null; q.wait = 24 + q.i * 9; } continue; }
          if (!here || (q.wait -= dt) > 0) continue; q.wait = 4;
          const list = [...at.life.all, ...(at.nature?.animals || [])].filter(a => a.id === kind && a.on && !a.call && !a.treat && !a.busy && !(a.sleep > .2) && Math.hypot(a.x - m.x, a.z - m.z) < 42).sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z)); if (!list.length) continue;
          q.a = list[0]; q.t = 0; q.spot = { ...spot(q.p), haste: 1.2 }; q.a.call = q.spot;
        }
      }
      return Object.assign(at, {
        mend: { name, target, get done() { return done; } },
        save: () => ({ ...was.save.call(at), mend: { done } }),
        uses(game) {
          const { me, kit, ui, feel, emote, store } = game, part = ITEMS[m.part], r = m.r + 1.7, up = () => !!me.deployed, stuck = () => Object.keys(UPGRADES).find(u => !kit.has(u) && UPGRADES[u].needs[m.part]);
          return [...was.uses.call(at, game),
            { text: word.fit, at: target, r, tall: 5, on: () => up() && !done && kit.spare(m.part) > 0, run() {
              kit.bag[m.part]--; done = true; mended.add(id); sound.play('locked', { at: m }); sound.play('windup', { at: m, wait: .5 }); sound.play('healed', { wait: 2.6, gain: .5, pitch: 1.12 }); feel('love', 6, 1.1); emote('cheer', 2.8); ui.tell(word.title, word.mended, { sec: 12 }); store();
            } },
            { text: word.look, at: target, r, tall: 5, quiet: true, on: () => up() && !done && kit.spare(m.part) <= 0, run() {
              const tool = kit.bag[m.part] > 0 && stuck(); feel('confused', 2.6, .4); ui.tell(`A ${name}, broken`, `${word.broken} ${tool ? `ERIS has the right part, but the ${UPGRADES[tool].name.toLowerCase()} still needs it.` : `It takes ${/^[aeiou]/i.test(part.name) ? 'an' : 'a'} ${part.name.toLowerCase()}. ${part.where}`}`, { learn: 'mend', sec: 12 });
            } },
            ...(word.play ? [{ text: word.play, at: target, r, tall: 5, quiet: true, on: () => up() && k >= 1 && !push && !loop && ring < .05, run() {
              feel('happy', 3, .4); if (id === 'kitewinch') { loop = .001; sound.play('swoosh', { at: m, pitch: 1.3 }); return; }
              if (id !== 'snowbell') { push = 6; sound.play({ waterwheel: 'paddle', mothclock: 'servo', boatbasin: 'splash' }[id], { at: m, gain: .7 }); return; }
              ring = 1; hum = 0; const w = at.nature?.weather; if (w && !w.kind) w.start('snow'); if (!told) { told = true; ui.tell('It carries a long way', 'The note goes out over the hills. A moment later the first flakes come down, as if they had only been waiting to be asked.', { sec: 8 }); }
            } }] : []),
          ];
        },
        scenery(dt, game) {
          was.scenery.call(at, dt, game); const c = game.view.cam.position, near = Math.hypot(c.x - m.x, c.z - m.z) < FAR, t = game.clock, w = at.nature?.weather; if (done && k < 1) k = Math.min(1, k + dt / SEC); push = Math.max(0, push - dt); if (loop) loop = loop + dt / 2.6 >= 1 ? 0 : loop + dt / 2.6;
          if (id === 'snowbell') { const due = k >= 1 && w && (w.kind === 'snow' || w.kind === 'shower') && w.k < .95 && w.left > 15; ring = due ? Math.min(1, ring + dt) : Math.max(0, ring - dt * .22); if (ring > .25 && !game.film && (hum -= dt) < 0) { hum = 1.21; sound.play('callbell', { at: m, reach: 46, pitch: .42, gain: .5 + ring * .5 }); } }
          else if (k >= 1 && HUM[id] && !game.film && (hum -= dt * (push ? 1.8 : 1)) < 0) { const [what, sec, gain, pitch] = HUM[id]; hum = sec; sound.play(what, { at: m, reach: 11, gain, pitch }); }
          if (GUESTS[id] && !game.film) visit(dt, game); root.visible = near; extras?.(dt, t, k, near, env.saved); if (near) pose(t, k, Math.min(dt, .05), { push: push ? 1.9 : 1, loop, ring, flakes: 0 });
        },
      });
    },
  };
}

// Animals that nobody can make friends with come as models of their own: tidestilts for the fog catcher, emberflies for the clock
function company(id, planet, scene, spot, targets) {
  if (id === 'mothclock') { const all = [0, 1, 2, 3].map(i => { const { g, pose } = planet.modelOf('emberfly'); scene.add(g); return { g, pose, i }; }); return (dt, t, k, near) => { for (const { g, pose, i } of all) { g.visible = near && k > .5; if (!g.visible) continue; const w = t * .3 + i * 1.6, r = 1.8 + (1 - k) * 12, p = MENDS.forest; g.position.set(p.x + Math.cos(w) * r, p.y + 1.5 + i % 3 * .6 + Math.sin(t * .9 + i) * .15, p.z + Math.sin(w) * r); g.rotation.y = -w; pose?.(t + i, 1, { walked: 0, seed: i }); } }; }
  if (id !== 'fogcatcher') return null;
  const all = [[[-9, 4], [-2.6, .9]], [[-9, -5], [-2.5, -1.5]]].map(([from, to], i) => { const { g, pose } = planet.modelOf('tidestilt'), a = { g, pose, from: spot(from), to: spot(to), k: -1, walked: 0, target: { id: 'tidestilt', x: 0, y: 0, z: 0, on: false, live: true } }; g.scale.setScalar(.95 - i * .12); scene.add(g); targets.push(a.target); return a; });
  return (dt, t, k, near) => { for (const [i, a] of all.entries()) {
    if (a.k < 0) a.k = k >= 1 ? 1 : 0; const far = Math.hypot(a.to.x - a.from.x, a.to.z - a.from.z), go = k >= 1 && a.k < 1; if (go) { a.k = Math.min(1, a.k + dt * .7 / far); a.walked += dt * .7; }
    const x = a.from.x + (a.to.x - a.from.x) * a.k, z = a.from.z + (a.to.z - a.from.z) * a.k, y = heightAt(x, z), way = Math.atan2(a.to.x - a.from.x, a.to.z - a.from.z); a.target.on = a.g.visible = near && a.k > .01; Object.assign(a.target, { x, y: y + 1.1, z }); a.g.position.set(x, y, z); a.g.rotation.y = a.k < 1 ? way : a.to.yaw + Math.sin(t * .2 + i) * .4; a.pose?.(t + i * 5, go ? .7 : 0, { walked: a.walked });
  } };
}
