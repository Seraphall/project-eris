// What the forest sounds like. The lamps buzz and little else dares to; every grove that goes dark gets its voices back.
import { clamp } from '../level.js';
import { sound } from '../sound.js';
import { GROVES, LAMPS, MIRRORS, WELL } from './level.js';
import { lampAt } from './flora.js';

const TALK = { moonhart: [9, 20, 24], glintmole: [3, 8, 9], duskwing: [2, 7, 6], hushowl: [7, 15, 34], emberfly: [3, 9, 7] };       // seconds between calls (least, most), and how far they carry
const rnd = (a, b) => a + Math.random() * (b - a), nearest = (list, body) => list.reduce((a, b) => !a || Math.hypot(b.x - body.x, b.z - body.z) < Math.hypot(a.x - body.x, a.z - body.z) ? b : a, null);

export function makeVoices({ light, life }) {
  const wait = new Map(life.all.map(a => [a, rnd(1, 9)])); let tiny = 3;
  return {
    update(dt, body, yaw, film) {
      sound.listen(body.x, body.z, yaw); const lit = lampAt(body.x, body.z), wild = GROVES.reduce((k, g) => k + 1 - light.lit[g.id], 0) / 3;
      sound.loop('wind', .42 - wild * .1); const lamp = nearest(LAMPS.filter(l => light.lit[l.grove] > .05), body); sound.loop('lamp', lamp ? light.lit[lamp.grove] : 0, { at: lamp || undefined, reach: 13 });
      const lens = light.open ? nearest([WELL, ...Object.keys(light.reached).map(k => MIRRORS[k])], body) : null; sound.loop('beam', lens ? .9 : 0, { at: lens || undefined, reach: 10 });
      if (film) return;
      if (lit < .4 && (tiny -= dt) < 0) { tiny = rnd(1.2, 5) * (1.7 - wild); const a = rnd(0, 6.3), at = { x: body.x + Math.sin(a) * 7, z: body.z + Math.cos(a) * 7 }; sound.play(Math.random() < .7 ? 'cricket' : 'drip', { at, reach: 20, gain: rnd(.5, 1.2) * clamp(.5 + wild), pitch: rnd(.72, .9) }); }
      for (const a of life.all) { if (!a.on) continue; const [least, most, reach] = TALK[a.id]; let w = wait.get(a) - dt; if (a.scare > 1.5) w = Math.min(w, .1); if (w < 0) { w = rnd(least, most); if (!a.treat) sound.play(a.id, { at: a, reach, pitch: (1 / (a.size || 1)) ** .8 * (a.scare ? 1.25 : 1) }); } wait.set(a, w); }
    },
  };
}
