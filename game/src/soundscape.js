// What the valley sounds like: wind, water, the ancient machines and the animals. It follows the puzzle, so stopping the
// pumps makes them fall silent, and the meadow fills with small voices as the water comes back.
import { CHANNELS, CLIFF, PIPE, PONDS, SPRING, TURBINE, clamp, lerp } from './level.js';
import { wetness } from './living.js';
import { sound } from './sound.js';

const TALK = { dewback: [7, 16, 18], skitter: [3, 9, 9], hopper: [4, 12, 14], petalwing: [6, 15, 8] };       // seconds between calls (least, most), and how far they carry
const rnd = (a, b) => a + Math.random() * (b - a);

export function makeSoundscape({ water, works, life }) {
  const wait = new Map(life.all.map(a => [a, rnd(1, 12)])), hopping = new Set(), startled = new Set(); let look = 0, near = null, spring = null, inflow = null, tiny = 3, bubble = 0, strokes = 0, paddles = 0, spun = false, was = water.power;
  // The closest running water, and the closest channel that is filling a pond
  function findWater(body) {
    let best = 99; near = inflow = null; let low = 99;
    for (const c of CHANNELS) {
      const r = water.run[c.id], a = r.tail * c.length, b = r.head * c.length; let from = 0; if (b <= a) continue;
      for (const { p, q, len } of c.legs) {
        const lo = clamp((a - from) / len), hi = clamp((b - from) / len); from += len; if (hi <= lo) continue;
        const t = clamp(((body.x - p[0]) * (q[0] - p[0]) + (body.z - p[1]) * (q[1] - p[1])) / (len * len), lo, hi), x = lerp(p[0], q[0], t), z = lerp(p[1], q[1], t), d = Math.hypot(body.x - x, body.z - z); if (d < best) { best = d; near = { x, z }; }
      }
      if (water.ponds[c.to] < 1 && water.arrives(c.id)) { const [x, z] = c.path.at(-1), d = Math.hypot(body.x - x, body.z - z); if (d < low) { low = d; inflow = { x, z }; } }
    }
    for (const [on, id, x, z] of [[water.spring, 'west', CLIFF.x + 5, CLIFF.z], [water.pipe >= 1, 'south', ...PIPE.path.at(-1)]]) if (on && water.ponds[id] < 1) { const d = Math.hypot(body.x - x, body.z - z); if (d < low) { low = d; inflow = { x, z }; } }
  }
  return {
    // film: during the landing only the wind and water are heard, not the animals. night: 0 by day to 1 after dark
    update(dt, body, yaw, film, night = 0) {
      sound.listen(body.x, body.z, yaw); if ((look -= dt) < 0) { look = .2; findWater(body); }
      const wet = wetness(body.x, body.z);
      sound.loop('wind', .8 - wet * .35); const cliff = water.spring && Math.hypot(body.x - CLIFF.x, body.z - CLIFF.z) < Math.hypot(body.x - SPRING.x, body.z - SPRING.z); sound.loop('fall', cliff ? .7 : 1, { at: cliff ? CLIFF : SPRING, reach: cliff ? 22 : 34 }); sound.loop('stream', near ? .9 : 0, { at: near || undefined, reach: 11 });

      // Machines run on the turbine's power
      const p = water.power, pump = PONDS.map(q => ({ x: q.pump[0], z: q.pump[1] })).sort((a, b) => Math.hypot(a.x - body.x, a.z - body.z) - Math.hypot(b.x - body.x, b.z - body.z))[0];
      sound.loop('turbine', p, { at: TURBINE, reach: 26 }); sound.loop('hum', p * .8, { at: pump, reach: 15 });
      const stroke = Math.floor(works.spin() * 2.4 / Math.PI), paddle = Math.floor(works.spin() / (Math.PI / 4));
      if (spun) { if (stroke !== strokes) sound.play('pump', { at: pump, reach: 24, gain: .4 + p * .6, pitch: stroke % 2 ? 1 : .84 }); if (paddle !== paddles) sound.play('paddle', { at: TURBINE, reach: 18 }); }
      strokes = stroke; paddles = paddle; spun = true;
      if (was >= 1 && p < 1) sound.play('winddown', { gain: .8 }); else if (was <= 0 && p > 0) sound.play('windup', { gain: .8 }); was = p;
      if (inflow && (bubble -= dt) < 0) { bubble = rnd(.3, .8); sound.play('bubbles', { at: inflow, reach: 16 }); }
      if (film) return;

      // Small voices in the grass where it is green, dry stalks where it is not. After dark the crickets take over and the hoppers sing.
      if ((tiny -= dt) < 0) { tiny = (wet > .5 ? rnd(1.2, 4) : rnd(4, 10)) * (1 - night * .5); const a = rnd(0, 6.3), at = { x: body.x + Math.sin(a) * 6, z: body.z + Math.cos(a) * 6 }; sound.play(Math.random() < night * (wet > .5 ? 1 : .6) ? 'cricket' : wet > .5 ? Math.random() < .55 ? 'cricket' : 'peep' : 'rattle', { at, reach: 20, gain: rnd(.7, 1.5) }); }
      for (const a of life.all) {
        if (!a.on) continue;
        if (a.id === 'hopper') { if (a.hop > 0 && !hopping.has(a)) { hopping.add(a); sound.play('hop', { at: a, reach: 10 }); } else if (!a.hop) hopping.delete(a); }
        const [least, most, reach] = TALK[a.id], size = a.size || 1; let w = wait.get(a) - dt;
        if (!a.scare) startled.delete(a); else if (!startled.has(a)) { startled.add(a); w = Math.min(w, .1); }
        if (w < 0) { w = rnd(least, most) * (a.id === 'hopper' ? 1 - night * .55 : a.sleep > .5 ? 3 : 1); if (!a.treat) sound.play(a.id, { at: a, reach, pitch: (1 / size) ** .8 * (a.scare ? 1.25 : 1) }); } wait.set(a, w);
      }
    },
  };
}
