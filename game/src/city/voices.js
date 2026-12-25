// What the flooded city sounds like: waves against walls, water that runs through the sluices, bells that nobody rings, and a hum in the great well.
import { sound } from '../sound.js';
import { MOUTH, TOWER, WELL, WHEELS, inWell } from './level.js';
import { SLUICES } from './tide.js';

const TALK = { rillotter: [5, 13, 18], tilecrab: [6, 14, 10], gardenback: [10, 20, 26], lamplet: [4, 10, 8], threadfin: [5, 12, 8] };       // seconds between calls (least, most), and how far they carry
const rnd = (a, b) => a + Math.random() * (b - a), gap = (p, b) => Math.hypot(p.x - b.x, p.z - b.z);

export function makeVoices({ tide, well, life }) {
  const wait = new Map(life.all.map(a => [a, rnd(1, 9)])); let wave = 1, bell = 12, tiny = 4, deep = 6;
  return {
    update(dt, body, yaw, film, night, under) {
      sound.listen(body.x, body.z, yaw); const inside = inWell(body.x, body.z); sound.loop('wind', inside ? .1 : under ? 0 : .4);
      const run = SLUICES.filter(id => tide.open[id] && !tide.healed).sort((a, b) => gap(WHEELS[a], body) - gap(WHEELS[b], body))[0]; sound.loop('outflow', run ? .8 : 0, { at: WHEELS[run], reach: 22 }); sound.loop('spring', tide.healed ? 0 : .9, { at: MOUTH, reach: 26 }); sound.loop('wellhum', well.open || inside ? .9 : .6, { at: WELL, reach: 30 });
      if (film) return;
      if (!under && !inside && (wave -= dt) < 0) { wave = rnd(2.5, 5); const a = rnd(0, 6.3); sound.play('surf', { at: { x: body.x + Math.sin(a) * 11, z: body.z + Math.cos(a) * 11 }, reach: 24, gain: .55, pitch: rnd(1.1, 1.4) }); }
      if (!inside && (bell -= dt) < 0) { bell = rnd(16, 34); sound.play('towerbell', { at: TOWER, reach: 60, gain: under ? .5 : .8 }); }
      if ((under || inside) && (deep -= dt) < 0) { deep = rnd(3, 8); const a = rnd(0, 6.3), at = { x: body.x + Math.sin(a) * 6, z: body.z + Math.cos(a) * 6 }; sound.play(inside ? 'drip' : 'bubbles', { at, reach: 18 }); }
      if (!under && !inside && (tiny -= dt) < 0) { tiny = rnd(2, 6); const a = rnd(0, 6.3); sound.play(night > .5 ? 'cricket' : 'peep', { at: { x: body.x + Math.sin(a) * 8, z: body.z + Math.cos(a) * 8 }, reach: 20, gain: rnd(.3, .8), pitch: rnd(.8, 1.05) }); }
      for (const a of life.all) { if (!a.on) continue; const [least, most, reach] = TALK[a.id]; let w = wait.get(a) - dt; if (a.scare > 1.1) w = Math.min(w, .1); if (w < 0) { w = rnd(least, most); if (!a.treat) sound.play(a.id, { at: a, reach, pitch: (1 / (a.size || 1)) ** .8 * (a.scare ? 1.2 : 1) }); } wait.set(a, w); }
    },
  };
}
