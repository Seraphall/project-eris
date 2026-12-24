// Interacting with living things: gathering seeds and juice from plants, and feeding, petting and befriending animals.
import * as T from 'three';
import ERIS from './eris.js';
import { byId } from './entries.js';
import { sound } from './sound.js';

const { mat, add, group } = ERIS, MEET = 13;                        // seconds before an animal that can't get here gives up
const PICK = {
  threadgrass: { item: 'seeds', n: 2, text: 'Collect seeds', title: 'Threadgrass seeds', note: 'Dewbacks love these. Stand near one and offer some.' },
  thirstbulb: { item: 'juice', n: 2, text: 'Collect juice', title: 'Thirstbulb juice', note: 'Mud skitters can smell it. Offer a drop to coax one over.' },
};
// eats: what wins it over. far: how close ERIS has to be. gap: where it stops, in metres from ERIS. hold: seconds it stays.
const PET = {
  dewback: { eats: 'seeds', offer: 'Offer seeds', again: 'Pet the dewback', likes: 'Likes threadgrass seeds', far: 6, gap: 1.72, hold: 2.8, won: 'It ate from ERIS\'s hand. This dewback won\'t run from ERIS any more, and it likes to be petted.' },
  skitter: { eats: 'juice', offer: 'Offer juice', again: 'Wave hello', likes: 'Likes thirstbulb juice', far: 4.5, gap: .66, hold: 2.6, won: 'It came right up for a drink. Wave to this skitter and it will wave back.' },
  petalwing: { offer: 'Hold out a hand', again: 'Hold out a hand', far: 5, gap: 0, hold: 4.5, won: 'It landed on ERIS\'s hand. ERIS is holding very still.' },
};
export const BAG = { seeds: ['Seeds', '#f0a45c'], juice: ['Juice', '#c98ae0'] };

export function makePals({ life, eris, ui, scene, saved }) {
  const bag = Object.fromEntries(Object.keys(BAG).map(k => [k, Number.isInteger(saved.bag?.[k]) && saved.bag[k] > 0 ? Math.min(99, saved.bag[k]) : 0])), told = new Set(), bare = [];
  const friends = new Set(Array.isArray(saved.friends) ? saved.friends : []); for (const a of life.all) a.friend = friends.has(a.key);
  const tally = id => [life.all.filter(a => a.id === id && a.friend).length, life.all.filter(a => a.id === id).length]; ui.setFriends(id => PET[id] ? tally(id) : null);

  // What ERIS holds out, sitting in the palm
  const hand = eris.root.getObjectByName('hand'), held = { seeds: group(hand, [0, -.035, .05], 'seeds'), juice: group(hand, [0, -.045, .05], 'juice') }, at = new T.Vector3();
  for (const [x, z, r] of [[0, 0, 0], [.022, .02, 1], [-.02, .018, 2], [.004, -.024, 3]]) add(held.seeds, new T.OctahedronGeometry(.016, 0), mat(BAG.seeds[1], { glow: .25 }), [x, 0, z], [1.2, r, 0]).scale.set(1, 1.8, 1);
  add(held.juice, new T.IcosahedronGeometry(.032, 1), mat(BAG.juice[1], { rough: .15, glow: .3 })); for (const g of Object.values(held)) g.visible = false;

  // Little hearts that float up from a happy animal
  const shape = new T.Shape(); shape.moveTo(0, -.5); shape.bezierCurveTo(-.9, .1, -.5, .75, 0, .3); shape.bezierCurveTo(.5, .75, .9, .1, 0, -.5);
  const N = 12, puffs = [...Array(N)].map(() => ({ life: 0 })), hearts = new T.InstancedMesh(new T.ShapeGeometry(shape, 5), new T.MeshBasicMaterial({ color: '#ff7f9f', side: T.DoubleSide }), N), M = new T.Matrix4(), S = new T.Vector3(); let next = 0;
  hearts.frustumCulled = false; hearts.visible = false; scene.add(hearts);
  const love = (a, n) => { for (let i = 0; i < n; i++) puffs[next++ % N] = { life: 1 + i * .22, x: a.x + (Math.random() - .5) * .5, y: a.target.y + .2, z: a.z + (Math.random() - .5) * .5, k: .1 + Math.random() * .06 }; };

  // What the animal says when it gets here
  function greet({ a, food }) {
    const size = a.size || 1; sound.play(a.id, { at: a, pitch: size < .8 ? 1.4 : 1, treat: true, wait: food ? 1.1 : .1 }); if (food) sound.play(a.id === 'skitter' ? 'slurp' : 'munch', { at: a, wait: .2 });
  }

  return {
    bag, friends, save: () => ({ bag, friends: [...friends] }),
    // What can be done with a target, if anything
    useOf(t) {
      const p = PICK[t?.id], c = PET[t?.id];
      if (p) return { text: p.text, at: t, r: 2.3, on: () => !t.bare, run() {
        t.bare = 100; t.pick(false); sound.play(p.item); bare.push(t); bag[p.item] = Math.min(99, bag[p.item] + p.n); if (!told.has(p.item)) { told.add(p.item); ui.tell(p.title, p.note, { sec: 6 }); }
      } };
      if (c) return { text: t.a.friend ? c.again : c.offer, at: t, r: c.far, on: () => t.on && (t.a.friend || !c.eats || bag[c.eats] > 0), likes: !t.a.friend && c.eats && !bag[c.eats] ? c.likes : '', meet: true };
      return null;
    },
    // Meeting an animal: ERIS holds out a hand, it comes over, and the two spend a moment together
    meet(thing, body) {
      const a = thing.at.a, c = PET[a.id], food = !a.friend && c.eats, small = a.id === 'skitter' || a.size < .8;
      return { kind: 'meet', t: 0, stay: 0, thing, a, c, food, yaw: Math.atan2(a.x - body.x, a.z - body.z), gap: a.id === 'dewback' ? (small ? 1.22 : food ? c.gap : c.gap - .12) : c.gap, pose: small ? 'reach' : food || a.id === 'petalwing' ? 'offer' : 'pet' };
    },
    // Returns true while the meeting goes on
    step(m, dt, body, stop) {
      const { a, c } = m, end = () => { a.call = null; a.treat = ''; a.wait = 2.5; for (const g of Object.values(held)) g.visible = false; return false; };
      if (stop || !a.on || m.t > MEET && !m.stay) return end();
      if (a.id === 'petalwing') { hand.getWorldPosition(at); a.call = { x: at.x + Math.sin(m.yaw) * .11, y: at.y + .035, z: at.z + Math.cos(m.yaw) * .11, yaw: m.yaw + 2.4 }; }
      else { const s = Math.sin(m.yaw), k = Math.cos(m.yaw), x = body.x - k * .15, z = body.z + s * .15; a.call = { x: x + s * m.gap, z: z + k * m.gap, yaw: m.yaw + Math.PI, drop: a.y - body.y }; }
      if (a.near && m.t > .7) { if (!m.stay) greet(m); m.stay += dt; a.treat = m.food ? 'eat' : a.id === 'skitter' ? 'wave' : 'pet'; }
      for (const n in held) held[n].visible = m.food === n && m.stay < c.hold * .7;
      if (m.stay > c.hold * .7 && !m.done) {
        m.done = true; love(a, 4); sound.play(a.friend ? 'heart' : 'friend'); if (m.food) bag[m.food]--;
        if (!a.friend) { a.friend = true; friends.add(a.key); const [n, all] = tally(a.id); ui.tell(n === 1 ? 'A new friend' : `Another friend, ${n} of ${all}`, c.won, { kind: ui.log.has(a.id) ? byId[a.id].name : '', sec: 7 }); }
      }
      return m.stay > c.hold ? end() : true;
    },
    update(dt, camera, body) {
      // Picked plants grow back once ERIS has moved on
      for (let i = bare.length; i--;) { const t = bare[i]; if ((t.bare -= dt) < 1) { t.bare = 1; if (Math.hypot(t.x - body.x, t.z - body.z) > 9) { t.bare = 0; t.pick(true); bare.splice(i, 1); } } }
      hearts.visible = false; puffs.forEach((p, i) => { let s = 0; if (p.life > 0) { hearts.visible = true; p.life -= dt * .75; p.y += dt * .45; s = p.life < 1 ? p.k * Math.sin(Math.max(0, p.life) ** .7 * Math.PI) ** .5 : 0; } M.compose(at.set(p.x || 0, p.y || 0, p.z || 0), camera.quaternion, S.setScalar(s || .0001)); hearts.setMatrixAt(i, M); }); hearts.instanceMatrix.needsUpdate = true;
    },
  };
}
