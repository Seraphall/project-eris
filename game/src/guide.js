// Points a new player at the next objective: which one it is, and where its marker goes on the screen. No rendering, so the tests can use it.
import { clamp } from './level.js';

// The guide stays until ERIS has a base on some planet and has made its first find there. here: the planet, or 'ship'.
export const learning = (save, here, planets) => planets.every(id => id === here || !save?.[id]?.deployed);

// The closest of the things with this id. It sticks with the last one until another is clearly closer.
export function closest(targets, id, from, last) {
  const far = t => Math.hypot(t.x - from.x, t.z - from.z) - (t === last ? 6 : 0); return targets.filter(t => t.id === id && t.on !== false).sort((a, b) => far(a) - far(b))[0] || null;
}

// Does everything that is left on a planet need a tool that ERIS doesn't have yet? needs: { part: the tool it takes, or '' }. done: { part: is it finished }
export const stuck = (needs, done, kit) => { const left = Object.keys(needs).filter(id => !done[id]); return left.length > 0 && left.every(id => needs[id] && !kit.has(needs[id])); };
export const WAITS = 'What is left here has to wait. It takes something that can only be made on another world.';

// The closest of several places, or null
export const nearest = (places, from) => places.reduce((best, p) => { const d = Math.hypot(p.x - from.x, p.z - from.z); return best && best.d <= d ? best : { p, d }; }, null)?.p || null;

// On a phone the goal box folds down to its goal a few seconds after anything in it last changed. says: all that is in the box, and goal: only its goal. hold: keep it open for now.
// The player can fold and unfold it too, and that counts for more: unfolded it stays open, and folded it stays shut until there is a new goal.
export function makeFold(stay = 8) {
  let was = null, last = null, until = 0, mine = '', shut = false;
  return {
    turn() { mine = shut ? 'open' : 'shut'; },
    step(says, clock, hold, goal = '') { if (hold || says !== was) until = clock + stay; if (goal !== last && mine === 'shut') mine = ''; was = says; last = goal; return shut = mine ? mine === 'shut' : clock >= until; },
  };
}

// Where the marker goes. v: the objective as the camera sees it, looking along -z. half: pixels per unit at distance 1.
// room: the part of the screen that is free of buttons, { x0, x1, y0, y1 }. The marker floats `up` pixels over the objective,
// or waits at the edge of that part and points the way: turn is the angle of its arrow, clockwise from straight down.
export function place(v, half, W, H, room, up = 62) {
  const ahead = v.z < -.1, x = ahead ? W / 2 + v.x / -v.z * half : 0, y = ahead ? H / 2 - v.y / -v.z * half - up : 0;
  if (ahead && x >= room.x0 && x <= room.x1 && y >= room.y0 && y <= room.y1) return { x, y, edge: false, turn: 0 };
  const cx = (room.x0 + room.x1) / 2, cy = (room.y0 + room.y1) / 2; let dx = ahead ? x - cx : v.x, dy = ahead ? y - cy : Math.max(Math.abs(v.x) * .35, .3);       // behind the camera is down and to the side
  const k = Math.min((room.x1 - room.x0) / 2 / Math.abs(dx || 1e-6), (room.y1 - room.y0) / 2 / Math.abs(dy || 1e-6)); dx *= k; dy *= k;
  return { x: clamp(cx + dx, room.x0, room.x1), y: clamp(cy + dy, room.y0, room.y1), edge: true, turn: Math.atan2(-dx, dy) };
}
