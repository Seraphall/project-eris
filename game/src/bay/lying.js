// Lays a hurt animal down. The animals are built to stand, so this finds their legs and folds them under the body: every narrow part beside the middle that is near the ground and ends below the back.
// A few that stand upright are laid on their backs instead.
import * as T from 'three';

const FOLD = .28, BACK = { hushowl: -1.42, capling: -.95 }, SINK = { hushowl: .22 };       // how much of a leg is left to be seen, how far the upright ones lean back, and how deep the owl's long feathers may sink in
const box = o => new T.Box3().setFromObject(o);

// g: a model fresh from modelOf. id: which animal. pose: its own pose. Everything in it moves into one group, `root`, and whatever is stuck to the animal goes in there too.
// Returns { root, lie(on), pose(t, more): its own pose, for while it is lying, lean(on): does an upright one lean back? }
export function makeLying(g, id, pose) {
  const root = new T.Group(), size = new T.Vector3(), legs = [], back = BACK[id] || 0; root.name = 'lying'; root.add(...g.children); g.add(root);
  const say = sleep => ({ walked: 0, treat: '', rest: 1, sleep }), be = sleep => { pose?.(.4, 0, say(sleep)); g.updateMatrixWorld(true); return box(g); }, high = b => b.max.y - b.min.y, own = high(be(1)) < high(be(0)) * .85, all = be(+own); all.getSize(size);       // some lie down by themselves when they sleep
  const look = (o, deep) => {
    for (const c of o.children) {
      const b = box(c); if (b.isEmpty()) continue; const s = b.getSize(new T.Vector3()), side = Math.abs(b.min.x + b.max.x) / 2;
      if (b.min.y < all.min.y + size.y * .3 && b.max.y < all.min.y + size.y * .62 && s.x < size.x * .45 && s.z < size.z * .4 && side > size.x * .07) legs.push({ o: c, y: c.position.y, k: c.scale.y, top: b.max.y, at: c.getWorldPosition(new T.Vector3()).y }); else if (deep < 3) look(c, deep + 1);
    }
  };
  if (!own && !back) look(root, 0); const top = Math.max(...legs.map(l => l.top)), fold = on => { for (const { o, y, k, at } of legs) { o.scale.y = on ? k * FOLD : k; o.position.y = on && at < top ? y + (top - at) * (1 - FOLD) : y; } };
  // How far it comes down onto the ground, straight and leaning back
  const low = () => { be(+own); if (legs.length) fold(true); g.updateMatrixWorld(true); return -box(g).min.y; }, flat = Math.min(0, low()); root.rotation.x = back; const leant = back ? low() - (SINK[id] || 0) : flat; root.rotation.x = 0; fold(false); be(0); let down = false;
  const lean = on => { root.rotation.x = on ? back : 0; root.position.y = !down ? 0 : on ? leant : flat; };
  return { root, lean, lie(on) { down = on; fold(on); lean(on); }, pose(t, more) { pose?.(t, 0, { ...say(+own), ...more }); if (down) fold(true); } };       // many poses set the legs themselves, so they are folded after it
}
