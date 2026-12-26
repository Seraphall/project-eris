// What Hoarfell sounds like. The stacks howl over everything; a valley with a fire in it gets its own small voices back.
import { sound } from '../sound.js';
import { EMBERS, ENGINE, LAKE, VALLEYS } from './level.js';
import { warmAt } from './flora.js';
import { gust } from './heat.js';

const TALK = { mufflox: [8, 18, 22], pipfox: [5, 13, 15], cinderwing: [3, 8, 6], bellyskid: [5, 12, 20], slumberback: [11, 20, 24] }, IDS = Object.keys(VALLEYS);       // seconds between calls (least, most), and how far they carry
const rnd = (a, b) => a + Math.random() * (b - a);

export function makeVoices({ heat, life }) {
  const wait = new Map(life.all.map(a => [a, rnd(1, 9)])); let tiny = 3, crack = 5, blew = 1; life.onDive = a => sound.play('dig', { at: a, reach: 16 });
  return {
    // blast: how much wind reaches ERIS
    update(dt, body, yaw, film, night, blast) {
      sound.listen(body.x, body.z, yaw); const warm = warmAt(body.x, body.z, true); sound.loop('wind', .5 + blast * .5); sound.loop('gale', heat.healed ? 0 : blast);
      const stack = IDS.filter(id => heat.warm[id] < .95).map(id => VALLEYS[id].stack).sort((a, b) => Math.hypot(a.x - body.x, a.z - body.z) - Math.hypot(b.x - body.x, b.z - body.z))[0]; sound.loop('stack', stack && !heat.healed ? .9 : 0, { at: stack, reach: 16 });
      const fire = [EMBERS, ...IDS.filter(id => heat.lit[id]).map(id => VALLEYS[id])].sort((a, b) => Math.hypot(a.x - body.x, a.z - body.z) - Math.hypot(b.x - body.x, b.z - body.z))[0]; sound.loop('fire', .8, { at: fire, reach: 11 }); sound.loop('freezer', heat.sun === 'in' ? .8 : 0, { at: ENGINE, reach: 24 });
      const g = heat.warm.east < 1 && !heat.healed ? gust(heat.time) : 1; if (g > 0 && blew === 0) sound.play('gust', { at: VALLEYS.east.stack, reach: 46 }); blew = g > 0 ? 1 : 0;
      if (film) return;
      if ((warm < .5 || heat.healed) && (crack -= dt) < 0) { crack = heat.healed ? rnd(18, 40) : rnd(7, 16); sound.play('icecrack', { at: { x: LAKE.x + rnd(-8, 8), z: LAKE.z + rnd(-8, 8) }, reach: 44 }); }
      if (warm > .5 && (tiny -= dt) < 0) { tiny = rnd(1.4, 5); const a = rnd(0, 6.3), at = { x: body.x + Math.sin(a) * 7, z: body.z + Math.cos(a) * 7 }; sound.play(night > .5 ? 'cricket' : Math.random() < .4 ? 'drip' : 'peep', { at, reach: 20, gain: rnd(.4, 1), pitch: rnd(.85, 1.15) }); }
      for (const a of life.all) { if (!a.on || a.id === 'slumberback' && a.wake < .9) continue; const [least, most, reach] = TALK[a.id]; let w = wait.get(a) - dt; if (a.scare > 1.1) w = Math.min(w, .1); if (w < 0) { w = rnd(least, most); if (!a.treat) sound.play(a.id, { at: a, reach, pitch: (1 / (a.size || 1)) ** .8 * (a.scare ? 1.2 : 1) }); } wait.set(a, w); }
    },
  };
}
