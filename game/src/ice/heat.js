// The frozen world's heat puzzle. ERIS picks a hot ember out of the ember well, or out of a burning hearth, and carries it by hand.
// It cools on the way, and far faster in the wind that the chill stacks blow. A hearth that catches fire warms its whole valley and
// stops the stack there. With every hearth burning, the winter engine's door thaws, and what is inside has to go somewhere warm.
// Pure logic, no rendering. Heat runs from 1, fresh from the fire, to 0.
export const LIFE = 28, BITE = .8;                      // seconds an ember lasts out of the wind, and how much heat full wind takes every second
const CATCH = 2.4;                                      // seconds for a valley to warm up
// The eastern stack blows in gusts: a pause that is long enough for a run, a breath in, then the wind
export const GUST = { calm: 3.9, rise: .5, blow: 3.4, fall: .5 }, ROUND = GUST.calm + GUST.rise + GUST.blow + GUST.fall;
export function gust(t) { const u = ((t % ROUND) + ROUND) % ROUND, { calm, rise, blow, fall } = GUST; return u < calm ? 0 : u < calm + rise ? (u - calm) / rise : u < calm + rise + blow ? 1 : 1 - (u - calm - rise - blow) / fall; }

// ids: the valleys. gusty: the ones whose wind comes and goes. deep: the ones whose hearth lies under snow until something sweeps it clear
export function makeHeat(ids, gusty = [], deep = []) {
  const w = {
    lit: {}, warm: {}, buried: {}, ember: 0, sun: 'in', time: 0,       // warm: how far a valley has thawed, 0 to 1. ember: heat of the one in ERIS's hand, 0 for none. sun: 'in' the engine, 'held' or 'set' in the bowl
    get count() { return ids.filter(id => w.lit[id]).length; }, get open() { return w.count === ids.length; }, get healed() { return w.sun === 'set'; },
    // How hard a valley's stack is blowing right now, 0 to 1
    wind: id => w.healed ? 0 : (1 - w.warm[id]) * (gusty.includes(id) ? gust(w.time) : 1),
    take() { if (w.ember || w.sun === 'held') return false; w.ember = 1; return true; },
    drop() { w.ember = 0; },
    sweep(id) { if (!w.buried[id]) return false; w.buried[id] = false; return true; },
    light(id) { if (!w.ember || w.lit[id] || w.buried[id]) return false; w.lit[id] = true; w.ember = 0; return true; },
    lift() { if (!w.open || w.sun !== 'in') return false; w.ember = 0; w.sun = 'held'; return true; },
    place() { if (w.sun !== 'held') return false; w.sun = 'set'; return true; },
    // wind: how much of it reaches ERIS. fire: is ERIS standing at one? keep: a heat core never lets an ember go cold
    step(dt, { wind = 0, fire = false, keep = false } = {}) {
      w.time += dt; for (const id of ids) if (w.lit[id]) w.warm[id] = Math.min(1, w.warm[id] + dt / CATCH);
      if (!w.ember) return []; if (fire || keep) { w.ember = Math.min(1, w.ember + dt * 1.5); return []; }
      w.ember = Math.max(0, w.ember - dt * (1 / LIFE + wind * BITE)); return w.ember ? [] : [{ cold: true, wind: wind > .3 }];
    },
    save: () => ({ lit: { ...w.lit }, sun: w.sun, ...(deep.length ? { swept: deep.filter(id => !w.buried[id]) } : {}) }),
    load(s) { const done = s?.sun === 'set' || s?.sun === 'held'; for (const id of ids) { w.lit[id] = done || s?.lit?.[id] === true; w.warm[id] = w.lit[id] ? 1 : 0; w.buried[id] = deep.includes(id) && !w.lit[id] && !(Array.isArray(s?.swept) && s.swept.includes(id)); } w.sun = done ? s.sun : 'in'; w.ember = 0; },
  };
  w.load(); return w;
}
