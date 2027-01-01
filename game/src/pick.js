// Picking targets one after another with a button, for a controller or the keyboard. No renderer needed.
// The closest thing comes first, then the next one further out. Each comes up once before any comes up again, also when things and ERIS move about in between.
const PAUSE = 5;       // seconds without a press until it starts over with what is closest

export function makePicker() {
  let went = [], at = 0, last = -99;       // what came up in this round, in order, and where in it the player is
  // list: what can be picked now, [{ t, d }], where a smaller d comes first. now: what is targeted already. by: 1 for the next one, -1 for the one before. Returns a target, or null when there is none.
  return (list, now, by, clock) => {
    if (!list.length) return null; const near = [...list].sort((a, b) => a.d - b.d).map(q => q.t);
    if (clock - last > PAUSE || went[at] !== now) { went = now ? [now] : []; at = went.length - 1; } last = clock;
    if (by < 0) { while (at > 0) if (near.includes(went[--at])) return went[at]; }       // back the way it came, as far as things are still there. At the start of a round, one step back is the furthest
    else while (at < went.length - 1) if (near.includes(went[++at])) return went[at];
    const left = near.filter(t => !went.includes(t)); if (!left.length) { went = []; left.push(...near.filter(t => t !== now)); if (!left.length) left.push(near[0]); }
    const pick = by < 0 ? left.at(-1) : left[0]; if (by < 0) { went.unshift(pick); at = 0; } else { went.push(pick); at = went.length - 1; } return pick;
  };
}

// The ring in the middle of the screen, for a controller. What it is on is the soft target, for as long as it stays there.
const DWELL = .08, STAY = .2;       // DWELL: seconds on something before it counts, so that sweeping past doesn't. STAY: how long it still counts after slipping off, so that it doesn't flicker

export function makeRing() {
  let on = null, next = null, since = 0, last = -99;
  // t: what is under the ring, or null. Returns the soft target, or null.
  return { over(t, clock) {
    if (t !== next) { next = t; since = clock; } if (t && clock - since >= DWELL) on = t; if (t && t === on) last = clock;
    if (on && (on.on === false || clock - last > STAY)) on = null; return on;
  } };
}
