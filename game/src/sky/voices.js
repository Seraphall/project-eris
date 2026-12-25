// What the islands sound like. Loose engines hum and throb; an island with its weight back gets its small sounds again.
import { clamp } from '../level.js';
import { sound } from '../sound.js';
import { ENGINES, GUSTS, LOOSE, looseAt } from './level.js';

const TALK = { anchorback: [12, 26, 14], puffkit: [4, 11, 9], ribbonray: [6, 14, 14], dripnewt: [5, 12, 8] };       // seconds between calls (least, most), and how far they carry
const rnd = (a, b) => a + Math.random() * (b - a), closest = (list, p) => [...list].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];

export function makeVoices({ ballast, life }) {
  const wait = new Map(life.all.map(a => [a, rnd(1, 9)])); let tiny = 3; life.onSong = a => sound.play('cloudwhale', { at: a, reach: 120 });
  return {
    update(dt, body, yaw, film, night) {
      sound.listen(body.x, body.z, yaw); const free = looseAt(body.x, body.z); sound.loop('wind', .75 + clamp((body.y - 6) / 12) * .25);
      const e = closest(LOOSE.filter(id => ballast.hold[id] < .95).map(id => ({ ...ENGINES[id], k: 1 - ballast.hold[id] })), body); sound.loop('lift', e ? e.k : 0, { at: e, reach: 20 }); const g = closest(GUSTS, body); sound.loop('gust', Math.hypot(g.x - body.x, g.z - body.z) < 16 ? 1 : 0, { at: g, reach: 9 });
      if (film) return;
      if (free < .3 && (tiny -= dt) < 0) { tiny = rnd(1.4, 5); const a = rnd(0, 6.3), at = { x: body.x + Math.sin(a) * 7, z: body.z + Math.cos(a) * 7 }; sound.play(night > .5 ? 'cricket' : 'peep', { at, reach: 20, gain: rnd(.4, 1), pitch: rnd(1, 1.35) }); }
      for (const a of life.all) { if (!a.on || !TALK[a.id]) continue; const [least, most, reach] = TALK[a.id]; let w = wait.get(a) - dt; if (a.scare > 1.1) w = Math.min(w, .1); if (w < 0) { w = rnd(least, most); if (!a.treat) sound.play(a.id, { at: a, reach, pitch: (1 / (a.size || 1)) ** .8 * (a.scare ? 1.2 : 1) }); } wait.set(a, w); }
    },
  };
}
