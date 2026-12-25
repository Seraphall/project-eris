// Doors that listen: a stone niche whose slab only sinks when it hears its own note, which ERIS can play once it has the sound emitter.
// Any planet can have one. Its level needs a solid from nicheSolid() in station/places.js, its machines call buildNiche() and its uses listen().
import * as T from 'three';
import ERIS from './eris.js';
import { smooth } from './level.js';
import { bake } from './living.js';
import { sound } from './sound.js';

const { mat, add, group, box } = ERIS;
// at: { x, z, y, yaw }, facing +z before the turn. inside(g) puts something in the niche. colours: [stone, cap, glyph]
export function buildNiche(scene, at, [stone, cap, glyph], inside) {
  const g = group(scene, [at.x, at.y, at.z], 'niche'), still = group(g); g.rotation.y = at.yaw;
  for (const s of [-1, 1]) add(still, box(.95, 3, 2, .08), stone, [s * 1.22, 1.3, 0]); add(still, box(1.6, 3, .5, .05), stone, [0, 1.3, -.72]); add(still, box(3.7, .42, 2.2, .06), cap, [0, 2.88, 0]); add(still, box(2.2, .26, 1.5, .05), stone, [0, 3.2, -.1]); add(still, box(1.7, .3, 1.5, .03), cap, [0, .02, .2]); bake(still);
  const lit = mat(glyph, { glow: .7, id: 'listen' + at.x }), slab = group(g, [0, 0, .62], 'slab'); add(slab, box(1.52, 2.6, .22, .03), cap, [0, 1.42, 0]); for (const r of [.18, .36, .54]) add(slab, new T.TorusGeometry(r, .03, 4, 20), lit, [0, 1.45, .115]); add(slab, new T.OctahedronGeometry(.07, 0), lit, [0, 1.45, .13]);
  const niche = group(g, [0, .17, -.05], 'inside'); inside(niche); let open = 0;
  return {
    settle(on) { open = on ? 1 : 0; },
    update(dt, t, on) { open = Math.min(1, Math.max(0, open + (on ? dt / 2.2 : -dt))); slab.position.y = -smooth(.15, 1, open) * 2.72; slab.visible = open < .995; niche.visible = open > .1; lit.emissiveIntensity = on ? 2 : .55 + .25 * Math.sin(t * 1.7); },
  };
}
// What ERIS can do at the door: play the note, or find out that it can't yet. The spot to tap is the point its rings are cut around:
// out is how far that is from the middle of the door, and up how high.
export function listen(id, at, { isOpen, onOpen, out = .75, up = 1.45 }, { kit, ui, feel, store }) {
  const spot = { x: at.x + Math.sin(at.yaw) * out, y: at.y + up, z: at.z + Math.cos(at.yaw) * out };
  return [
    { text: 'Sound the note', only: id, at: spot, r: 3, on: () => kit.has('emitter') && !isOpen(), run() { sound.play('emit'); sound.play('listen', { at, wait: .7 }); feel('happy', 3, 1.6); onOpen(); store(); } },
    { text: 'Try the door', only: `${id}-shut`, at: { ...spot }, r: 3, on: () => !kit.has('emitter') && !isOpen(), run() { sound.play('knock', { at }); feel('confused', 2.6, .5); ui.tell('A door that listens', 'There is no handle, only rings cut around a small point. They hum when ERIS taps them. It seems to be waiting for one exact note.', { sec: 9 }); } },
  ];
}
