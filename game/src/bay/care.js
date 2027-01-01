// Treating a hurt animal by hand. Four moves: hold something at the right distance, stroke the right places in the right order, wait for the right moment, and place a thing where it belongs.
// If it goes wrong the animal flinches, and only the step ERIS is at starts again. Nothing ever gets worse. No rendering, so the tests can play it. Everything works with one button, or with left, right and that button.
//   hold    the button brings it closer, letting go takes it away. Inside the band, the step fills up.
//   beat    wait: press while the animal is calm        echo: listen to a few knocks, and repeat them
//   cover   wait: be there for the boom, and let go in the quiet        creep: hold only while it is the right time, such as while its eyes are shut
//   stroke  touch the spots of a row, one after another        place: pick one of three that fits
import { clamp } from '../level.js';

const between = (rnd, a, b) => a + rnd() * (b - a), shuffled = (n, rnd) => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n; i-- > 1;) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const HALF = .15, HURTS = .035;          // hold: half the width of the band, and how far past it is too far
export const BEATS = [[.55, .55], [.4, .4, .85], [.85, .4, .4]];        // echo: seconds between the knocks of each round
const LATE = .16, SLACK = .24, SORE = 1.1;       // seconds of grace after the calm has ended, how far off a knock may be, and how long a flinch lasts
const FLOWERS = 2;       // among the weed of one row
export const WARN = 1.2; const FIRST = 4.5, LOUD = .7;       // cover: seconds of warning before a boom, the wait before the first one, and how long one is heard

// trouble: from hurts.js
export function makeCare(trouble, rnd = Math.random) {
  const { kind } = trouble.care, rows = trouble.spots, c = {
    kind, trouble, step: 0, steps: kind === 'stroke' ? rows.length : kind === 'echo' || kind === 'place' || kind === 'creep' ? 3 : trouble.care.steps, fill: 0, done: false, sore: 0, down: false, events: [],
    // How far all of it is, 0 to 1
    get share() { return c.done ? 1 : clamp((c.step + c.fill) / c.steps); },
    take() { const e = c.events; c.events = []; return e; },
  };
  const say = e => c.events.push(e), ouch = () => { if (c.sore > 0) return; c.sore = SORE; c.fill = 0; c.lock = true; say('ouch'); fresh(true); }, next = () => { c.step++; c.fill = 0; if (c.step >= c.steps) { c.step = c.steps; c.done = true; say('done'); } else { say('step'); fresh(); } };
  let t = 0, fresh = () => {}, tick = () => {}, press = () => {};

  if (kind === 'hold') {
    let sharp = 0, v = 0; const turn = rnd() * 6; Object.assign(c, { p: 0, zone: .5 }); fresh = again => { sharp = 0; if (again) { c.p = 0; v = 0; } };
    tick = dt => {
      c.zone = .56 + Math.sin(t * .55 + turn) * .13 + Math.sin(t * .23 + turn * 2) * .07; v += ((c.down ? .62 : -.5) - v) * (1 - Math.exp(-dt * 6)); c.p = clamp(c.p + v * dt); if (c.p === 0 || c.p === 1) v = 0;
      c.inside = Math.abs(c.p - c.zone) <= HALF; if (c.inside) { c.fill += dt / 3.6; if (c.fill >= 1) return next(); } sharp = c.p > c.zone + HALF + HURTS ? sharp + dt : 0; if (sharp > .4) ouch();
    };
  } else if (kind === 'beat') {
    const { each } = trouble.care; let left = 1.3, got = 0; Object.assign(c, { calm: false }); fresh = () => { got = 0; c.calm = false; left = between(rnd, 1, 1.7); };
    tick = dt => { if ((left -= dt) <= 0) { c.calm = !c.calm; left = c.calm ? between(rnd, 1.3, 2.1) : between(rnd, 1, 1.9); say(c.calm ? 'calm' : 'stir'); } c.since = c.calm ? 0 : (c.since || 0) + dt; c.near = left; };
    press = () => { if (!c.calm && !(c.since < LATE)) return ouch(); got++; c.fill = got / each; if (got >= each) return next(); say('good'); c.calm = false; c.since = LATE; left = between(rnd, .9, 1.6); };
  } else if (kind === 'echo') {
    // Its turn first, then ERIS's. lit: how many knocks of the round have been heard, or answered
    let at = 0, mine = 0, last = 0; const start = () => { c.mine = false; c.lit = 0; at = -.9; }; fresh = start; start();
    tick = dt => {
      const gaps = BEATS[c.step]; c.beats = gaps.length + 1; if (c.mine) { last += dt; if (c.lit && last > Math.max(...gaps) + 1.2) ouch(); return; }
      at += dt; const due = gaps.slice(0, c.lit).reduce((a, b) => a + b, 0); if (c.lit < c.beats && at >= due) { c.lit++; say('knock'); } if (c.lit === c.beats && at > due + .75) { c.mine = true; c.lit = 0; last = 0; mine = 0; say('turn'); }
    };
    press = () => { const gaps = BEATS[c.step]; if (!c.mine) return; if (c.lit && Math.abs(last - gaps[c.lit - 1]) > SLACK) return ouch(); c.lit++; last = 0; mine++; say('tap'); if (mine > gaps.length) next(); };
  } else if (kind === 'cover') {
    const { each } = trouble.care; let left = FIRST, whole = FIRST, held = 0, got = 0, after = 0; const wait = (a, b) => { left = whole = between(rnd, a, b); held = 0; }; Object.assign(c, { near: left, way: 0, soon: 1 - WARN / whole, boom: 0, missed: false }); fresh = () => { got = 0; wait(2.8, 3.6); };       // way: how close the boom is, 0 to 1. soon: from where on there is a warning. missed: ERIS wasn't there for it
    tick = dt => {
      if (c.missed) { c.missed = false; c.boom = 0; } after -= dt; if (c.boom > 0) { c.boom = Math.max(0, c.boom - dt / LOUD); c.way = 1; c.near = left; return; }       // the next wait starts once it is quiet again
      left -= dt; c.near = left; c.way = clamp(1 - left / whole); c.soon = 1 - WARN / whole; held = c.down ? held + dt : 0;
      if (left <= 0) { c.boom = 1; c.way = 1; say('boom'); wait(2.8, 3.8); after = 1; if (!c.down) { c.missed = true; return ouch(); } got++; c.fill = got / each; if (got >= each) next(); else say('good'); return; }
      if (held > 1.7 && after < 0) ouch();
    };
  } else if (kind === 'creep') {
    let left = 1.5, moved = 0; c.calm = false; fresh = () => { moved = 0; };
    tick = dt => {
      if ((left -= dt) <= 0) { c.calm = !c.calm; left = c.calm ? between(rnd, 1.5, 2.9) : between(rnd, 1, 1.8); moved = 0; say(c.calm ? 'calm' : 'stir'); } c.near = left;
      if (c.calm && c.down) { c.fill += dt / 2.3; if (c.fill >= 1) next(); } else if (!c.calm) { moved = c.down ? moved + dt : 0; if (moved > .3) ouch(); }
    };
  } else if (kind === 'stroke') {
    // order: which spot of the row comes next. shade: how much each one stands out, 1 the most
    const by = trouble.care.by; fresh = again => {
      if (again) { c.gone.fill(false); return; } const n = rows[c.step].length, keep = by === 'weed' ? new Set(shuffled(n, rnd).slice(0, FLOWERS)) : new Set(); c.gone = Array(n).fill(false); c.keep = Array.from({ length: n }, (_, i) => keep.has(i));
      c.order = by === 'shade' ? shuffled(n, rnd) : Array.from({ length: n }, (_, i) => i).filter(i => !keep.has(i)); c.shade = Array.from({ length: n }, (_, i) => by === 'shade' ? 1 - c.order.indexOf(i) / (n - 1) * .82 : 1);
    }; fresh();
    // slide: the finger was already down, so a place in passing doesn't count against it
    c.touch = (i, slide) => {
      if (c.done || c.sore > 0 || !(i in c.gone) || c.gone[i]) return; const row = c.order, right = by === 'weed' ? !c.keep[i] : row.find(k => !c.gone[k]) === i; if (!right) return slide ? undefined : ouch();
      c.gone[i] = true; const n = row.filter(k => c.gone[k]).length; c.fill = n / row.length; if (n === row.length) next(); else say('good');
    };
  } else if (kind === 'place') {
    // want: what fits, 0 to 2. options: what the three on offer are, in the order they lie there
    let was = -1; fresh = again => { if (!again) { do c.want = Math.floor(rnd() * 3); while (c.want === was); was = c.want; } c.options = trouble.care.what === 'stone' ? [0, 1, 2] : shuffled(3, rnd); }; fresh();
    c.touch = (i, slide) => { if (c.done || c.sore > 0 || slide || !(i in c.options)) return; if (c.options[i] !== c.want) return ouch(); next(); };
  }
  // down: is the button held? A press counts in the moment it goes down, and after a flinch it has to be let go first.
  c.update = (dt, down = false) => {
    if (c.done) return; if (!down) c.lock = false; if (c.sore > 0) { c.sore = Math.max(0, c.sore - dt); c.down = false; return; }
    const was = c.down; c.down = !!down && !c.lock; t += dt; tick(dt); if (c.down && !was && !c.done && !(c.sore > 0)) press();
  };
  // The line under the controls says when to act, or in what order. Where that is different for each animal it is `how` in hurts.js
  c.how = trouble.how || { hold: 'Hold and let go to stay in the blue.', echo: 'Listen, repeat.', cover: 'Cover its ears when a boom is coming. Let go when it is quiet.', creep: 'Move while its eyes are shut. Stop when they open.', place: 'Pick the one that fits the outline.' }[kind];
  return c;
}
