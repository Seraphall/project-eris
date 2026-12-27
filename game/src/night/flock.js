// The veilswifts that sleep on the western dawn eye. A note from the sound emitter wakes them, and they follow it for a while. Another note
// at the bare tree makes them land there for good. Left alone, they go back to the eye. Pure logic, no rendering.
export const PATIENCE = 12, NEAR = 4.5;        // seconds they follow one note, and how close to the tree ERIS has to be to call them down
const PACE = 6.5, OVER = 3.4;                 // metres a second, and how high over ERIS they circle

// Has the flock already moved, in this save? In one from before there was a flock, it has if the western grove was ever dark.
export const roosted = saved => { const l = saved?.light; return saved?.flock ?? !!(l && (l.healed || l.prism || l.have || l.lit?.west <= .02)); };

export function makeFlock(home, roost, settled) {
  const start = settled ? roost : home;
  const w = {
    mode: settled ? 'settled' : 'asleep', x: start.x, y: start.y, z: start.z, left: 0, close: false,       // close: is ERIS near enough to the tree?
    // Can light get into the eye?
    get gone() { return w.mode !== 'asleep'; }, get settled() { return w.mode === 'settled' || w.mode === 'landing'; },
    note() { if (w.settled) return ''; if (w.mode === 'aloft' && w.close) { w.mode = 'landing'; return 'landing'; } const was = w.mode; w.mode = 'aloft'; w.left = PATIENCE; return was === 'asleep' ? 'woken' : 'again'; },
    land() { if (!w.settled) w.mode = 'landing'; },
    // Returns true when the flock has gone back to the eye
    step(dt, body) {
      w.close = Math.hypot(body.x - roost.x, body.z - roost.z) < NEAR; if (w.mode === 'asleep' || w.mode === 'settled') return false;
      if (w.mode === 'aloft' && (w.left -= dt) <= 0) w.mode = 'back';
      const to = w.mode === 'aloft' ? { x: body.x, y: body.y + OVER, z: body.z } : w.mode === 'back' ? home : roost, d = Math.hypot(to.x - w.x, to.y - w.y, to.z - w.z), k = d ? Math.min(1, dt * Math.min(PACE, 1 + d * 2) / d) : 1;
      w.x += (to.x - w.x) * k; w.y += (to.y - w.y) * k; w.z += (to.z - w.z) * k; if (d > .3 || w.mode === 'aloft') return false;
      const back = w.mode === 'back'; w.mode = back ? 'asleep' : 'settled'; return back;
    },
  };
  return w;
}
