// Lays a hurt animal down. The animals are built to stand, so this finds their legs and folds them under the body: every narrow part beside the middle that is near the ground and ends below the back.
// The owl, which stands upright, is laid on its back instead, and a few stay on their feet.
import * as T from 'three';
import { lerp, smooth } from '../level.js';

const FOLD = .28, BACK = { hushowl: -1.5 }, SINK = { hushowl: .03 }, SOFT = 10, RISE = .8;       // how much of a leg is left to be seen, how far the upright ones lean back, how deep the owl's long feathers may sink in, how fast one pose turns into the next, and the seconds it takes to get up
const SITS = ['hopper'], STANDS = ['capling', 'dewback'];       // is as low as it gets, and those that stay on their feet: the one holds its cap together, and the other pulls at its foot
const OUT = { front: [-1.2, -.5], back: [1, -.45] };       // a leg that hurts is held out, to the front or back and a little to its own side: [how far up, how far aside]
const box = o => new T.Box3().setFromObject(o, true);       // exact, also for what is tilted

// Which way an animal lies on the bay's table, as seen from the front of the bay: a long one along the table, and a wide one facing out. ERIS carries it the same way round, so it doesn't turn when it is laid down. Worked out once for each animal
const ways = new Map();
export function tableYaw(id, modelOf) {
  if (!ways.has(id)) { const { g, pose } = modelOf(id), l = makeLying(g, id, pose); l.lie(true); l.pose(1.2, { laid: 1 }); g.updateMatrixWorld(true); const s = new T.Box3().setFromObject(g).getSize(new T.Vector3()); ways.set(id, s.z > s.x ? Math.PI / 2 : 0); } return ways.get(id);
}

// g: a model fresh from modelOf. id: which animal. pose: its own pose. Everything in it moves into one group, `root`, and whatever is stuck to the animal goes in there too. sore: 'front' or 'back', if it holds out a leg of its right side
// Returns { root, lie(on, slowly), rise(dt): goes on getting up, laid over whatever pose it has by then, and returns whether it is still at it,
//   pose(t, more, dt): its own pose, for while it is lying, eased when dt is given, lean(on): does an upright one lean back?, leg: the one it holds out }
export function makeLying(g, id, pose, sore = '') {
  const root = new T.Group(), size = new T.Vector3(), legs = [], back = BACK[id] || 0; root.name = 'lying'; root.add(...g.children); g.add(root);
  const say = sleep => ({ walked: 0, treat: '', rest: 1, sleep }), be = (sleep, laid) => { pose?.(.4, 0, { ...say(sleep), laid }); g.updateMatrixWorld(true); return box(g); }, high = b => b.max.y - b.min.y, stands = STANDS.includes(id), own = !stands && high(be(1)) < high(be(0)) * .85, all = be(+own); all.getSize(size);       // some lie down by themselves when they sleep
  const look = (o, deep) => {
    for (const c of o.children) {
      const b = box(c); if (b.isEmpty()) continue; const s = b.getSize(new T.Vector3()), side = Math.abs(b.min.x + b.max.x) / 2;
      if (b.min.y < all.min.y + size.y * .3 && b.max.y < all.min.y + size.y * .62 && s.x < size.x * .45 && s.z < size.z * .4 && side > size.x * .07) legs.push({ o: c, y: c.position.y, z: c.rotation.z, k: c.scale.y, top: b.max.y, at: c.getWorldPosition(new T.Vector3()) }); else if (deep < 3) look(c, deep + 1);
    }
  };
  if (!own && !back && !SITS.includes(id)) look(root, 0); const pair = l => legs.some(o => o !== l && Math.abs(o.at.x + l.at.x) < .04 && Math.abs(o.at.z - l.at.z) < .04 && Math.abs(l.at.x) > .02); legs.splice(0, 9, ...legs.filter(pair));       // legs come in pairs, claws and wings that are near the ground may not
  const top = Math.max(...legs.map(l => l.top)), hurt = sore && legs.filter(l => l.at.x < 0).sort((a, b) => sore === 'front' ? b.at.z - a.at.z : a.at.z - b.at.z)[0];
  // f: how far it is down, 0 to 1
  // raise: for one that stands, metres that its legs are lifted. up: how much higher a folded leg goes so that the belly lies on the ground
  const fold = f => { if (stands) { for (const l of legs) { l.o.scale.y = l.k; l.o.position.y = l.y + (l.raise || 0); } return; } for (const l of legs) { const { o, y, k, at, up = 0 } = l; if (l === hurt) { const [x0, z] = OUT[sore], x = l.x ?? x0; o.position.y = y; o.scale.y = k; o.rotation.z = lerp(l.z, z, f); if (f) o.rotation.x = lerp(o.rotation.x, x, f); continue; } o.scale.y = k * lerp(1, FOLD, f); o.position.y = y + (at.y < top ? (top - at.y) * (1 - FOLD) * f : 0) + up * f; } };
  // How far it comes down onto the ground, straight and leaning back
  const belly = () => { const b = new T.Box3(), inside = new Set(legs.flatMap(l => { const all = []; l.o.traverse(m => all.push(m)); return all; })); g.traverse(m => { if (m.isMesh && !inside.has(m)) b.expandByObject(m, true); }); return b.min.y; };
  if (legs.length && !stands) { be(+own, 1); fold(1); g.updateMatrixWorld(true); const under = belly(); for (const l of legs) { if (l !== hurt) { l.up = Math.max(0, under - box(l.o).min.y); continue; } for (l.x = OUT[sore][0]; Math.abs(l.x) < 1.75 && box(l.o).min.y < under; l.x += Math.sign(l.x) * .05) { l.o.rotation.x = l.x; l.o.updateWorldMatrix(true, true); } } }
  const low = () => { be(+own, 1); if (legs.length) fold(1); g.updateMatrixWorld(true); return -box(g).min.y; }, flat = low() - (back ? 0 : SINK[id] || 0); root.rotation.x = back; const leant = back ? low() - (SINK[id] || 0) : flat; root.rotation.x = 0; fold(0); be(0); let down = 0, straight = false;
  const settle = () => { const f = smooth(0, 1, down); root.rotation.x = straight ? 0 : back * f; root.position.y = (straight ? flat : leant) * f; };
  // What is seen follows the pose a little behind, so that nothing about an animal jumps when its mood changes
  const parts = []; root.traverse(o => { if (o !== root) parts.push([o, null]); }); const each = o => [o.position, o.rotation, o.scale];
  function soften(dt) { const k = 1 - Math.exp(-dt * SOFT); for (const p of parts) { const now = each(p[0]), was = p[1]; if (was) now.forEach((v, i) => v.set(...['x', 'y', 'z'].map((n, j) => lerp(was[i * 3 + j], v[n], k)))); p[1] = now.flatMap(v => [v.x, v.y, v.z]); } }
  return {
    root, legs, leg: hurt?.o, lean(on) { straight = !on; settle(); }, lie(on, slowly) { if (slowly) return; down = +on; fold(down); settle(); },
    rise(dt) { if (!down) return false; down = Math.max(0, down - dt / RISE); fold(smooth(0, 1, down)); settle(); soften(dt); return down > 0; },
    pose(t, more, dt) { pose?.(t, 0, { ...say(+own), ...more }); if (down) fold(1); if (dt) soften(dt); else for (const p of parts) p[1] = null; },       // many poses set the legs themselves, so they are folded after it
  };
}
