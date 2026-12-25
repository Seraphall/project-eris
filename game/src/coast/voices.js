// What the coast sounds like. The horns drown out everything near them; each cove that goes quiet gets its own voices back.
import { clamp } from '../level.js';
import { sound } from '../sound.js';
import { BEACON, BLOWHOLES, COVES, shore } from './level.js';
import { quietAt } from './flora.js';

const TALK = { lullseal: [10, 22, 26], knockshell: [4, 9, 9], thrumble: [2, 6, 7], tidestilt: [9, 18, 30], silverskip: [2, 4, 14] };       // seconds between calls (least, most), and how far they carry
const rnd = (a, b) => a + Math.random() * (b - a);

export function makeVoices({ calls, life, works }) {
  const wait = new Map(life.all.map(a => [a, rnd(1, 9)])); let tiny = 3, surf = 2; works.onBoom = () => sound.play('boom', { at: BEACON, reach: 95 });
  return {
    update(dt, body, yaw, film, night) {
      sound.listen(body.x, body.z, yaw); const quiet = quietAt(body.x, body.z), sea = clamp(1 - Math.max(0, shore(body.x, body.z)) / 34);
      sound.loop('wind', .55); const hole = BLOWHOLES.map(b => [Math.hypot(b.x - body.x, b.z - body.z), b]).sort((a, b) => a[0] - b[0])[0]; sound.loop('gust', hole[0] < 16 ? 1 : 0, { at: hole[1], reach: 9 }); sound.loop('waves', .25 + sea * .75);
      const loud = Object.keys(COVES).filter(id => calls.loud[id] > .05).sort((a, b) => Math.hypot(COVES[a].horn.x - body.x, COVES[a].horn.z - body.z) - Math.hypot(COVES[b].horn.x - body.x, COVES[b].horn.z - body.z))[0]; sound.loop('drone', loud ? calls.loud[loud] : 0, { at: loud ? COVES[loud].horn : undefined, reach: 17 });
      if (film) return;
      if ((surf -= dt) < 0) { surf = rnd(4, 8); sound.play('surf', { gain: .3 + sea * .7 }); }
      if (quiet > .5 && (tiny -= dt) < 0) { tiny = rnd(1.4, 5); const a = rnd(0, 6.3), at = { x: body.x + Math.sin(a) * 7, z: body.z + Math.cos(a) * 7 }; sound.play(night > .5 ? 'cricket' : 'peep', { at, reach: 20, gain: rnd(.5, 1.1), pitch: rnd(.8, 1.1) }); }
      for (const a of life.all) { if (!a.on || quietAt(a.x, a.z) < .5 && a.id !== 'knockshell' && a.id !== 'silverskip') continue; const [least, most, reach] = TALK[a.id]; let w = wait.get(a) - dt; if (a.scare > 1.4) w = Math.min(w, .1); if (w < 0) { w = rnd(least, most) * (night > .6 && a.id === 'thrumble' ? 3 : 1); if (!a.treat) sound.play(a.id, { at: a, reach, pitch: (1 / (a.size || 1)) ** .8 * (a.scare ? 1.2 : 1) }); } wait.set(a, w); }
    },
  };
}
