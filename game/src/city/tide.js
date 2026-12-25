// The flooded city's puzzle: three sluices and a sea that drops one step for each one that is open. What the water uncovers, and what it lifts,
// decides where ERIS can go next. No rendering, so the tests can use it.
export const SLUICES = ['market', 'foundry', 'belfry'];
export const LEVELS = [-3.2, -1.4, .4, 2.2];                    // where the sea stands with three, two, one and no sluices open
export const CALM = 1, PACE = .42;                              // the level it keeps in the end, and how fast it moves in metres a second

export function makeTide() {
  const open = { market: false, foundry: false, belfry: false };
  const t = {
    open, afloat: false, moved: false, healed: false, sea: LEVELS[3],        // moved: the gardenback has left the barge's chain. afloat: the barge is off its chain
    get step() { return t.healed ? CALM : 3 - SLUICES.filter(id => open[id]).length; },
    get want() { return LEVELS[t.step]; }, get still() { return Math.abs(t.sea - t.want) < .02; },
    turn(id) { if (t.healed) return false; open[id] = !open[id]; return true; },
    free() { if (!t.moved || t.afloat) return false; t.afloat = true; return true; },
    // The mouth at the bottom of the city can only be shut once the water is all the way down
    get ready() { return !t.healed && SLUICES.every(id => open[id]) && t.still; },
    heal() { if (!t.ready) return false; t.healed = true; return true; },
    update(dt) { const d = t.want - t.sea; t.sea += Math.sign(d) * Math.min(Math.abs(d), dt * PACE); },
    save: () => ({ open: { ...open }, afloat: t.afloat, moved: t.moved, healed: t.healed }),
    load(o) { for (const id of SLUICES) open[id] = o?.open?.[id] === true; t.afloat = o?.afloat === true; t.moved = t.afloat || o?.moved === true; t.healed = o?.healed === true; t.sea = t.want; },
  };
  return t;
}

// The great well at the bottom of the drop: three locks on its door, each made for a different tool, and what lies inside.
export const LOCKS = ['light', 'sound', 'heat'];
export function makeWell() {
  const shut = new Set(LOCKS); let answer = '', air = false;
  return {
    get open() { return !shut.size; }, has: id => !shut.has(id), unlock: id => shut.delete(id),
    // air: the vents in the floor have been opened from the ledge, so that ERIS can ride up again after a fall
    get air() { return air; }, vent() { air = true; },
    // answer: what was said to the last machine. Which one it was is kept, and nothing in the game treats one as the right one.
    get answer() { return answer; }, reply(a) { if (!answer && (a === 'spoke' || a === 'silent')) answer = a; return answer; },
    save: () => ({ locks: LOCKS.filter(id => !shut.has(id)), air, answer }),
    load(o) { for (const id of Array.isArray(o?.locks) ? o.locks : []) shut.delete(id); air = o?.air === true; if (o?.answer === 'spoke' || o?.answer === 'silent') answer = o.answer; },
  };
}
