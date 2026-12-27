// The flooded city's puzzle: three sluices and a sea that drops one step for each one that is open. What the water uncovers, and what it lifts,
// decides where ERIS can go next. No rendering, so the tests can use it.
// Each sluice opens in its own way: the market has a wheel, the foundry's gate hangs from a weight that has to come down, and the belfry's is pulled
// open by a cable that is tied to the barge, when the sea drops and takes the barge with it.
export const SLUICES = ['market', 'foundry', 'belfry'];
export const LEVELS = [-3.2, -1.4, .4, 2.2];                    // where the sea stands with three, two, one and no sluices open
export const PULL = 1.2, FALL = 5;                              // how far the barge has to sink to open the belfry's sluice, and how many seconds the foundry's weight takes to come down
export const CALM = 1, PACE = .42;                              // the level it keeps in the end, and how fast it moves in metres a second

export function makeTide() {
  const open = { market: false, foundry: false, belfry: false };
  const t = {
    open, moved: false, healed: false, sea: LEVELS[3],        // moved: the gardenback has got up from the barge's chain
    tied: false, high: 0, sinking: false, weight: 0,          // tied: the belfry's cable is on the barge. high: how high the barge has been since. weight: how far down the foundry's weight is, 0 to 1
    get step() { return t.healed ? CALM : 3 - SLUICES.filter(id => open[id]).length; },
    get want() { return LEVELS[t.step]; }, get still() { return Math.abs(t.sea - t.want) < .02; },
    turn() { if (t.healed) return false; open.market = !open.market; return true; },
    tie() { if (t.healed || t.tied || open.belfry) return false; t.tied = true; t.high = t.sea; return true; },
    // Something has stepped onto the weight. Once it moves, it goes all the way.
    jolt() { if (t.sinking || open.foundry) return false; t.sinking = true; return true; },
    // The mouth at the bottom of the city can only be shut once the water is all the way down
    get ready() { return !t.healed && SLUICES.every(id => open[id]) && t.still; },
    heal() { if (!t.ready) return false; t.healed = true; return true; },
    // Returns the sluice that this step has opened, or ''
    update(dt) {
      const d = t.want - t.sea; t.sea += Math.sign(d) * Math.min(Math.abs(d), dt * PACE);
      if (t.sinking) { t.weight = Math.min(1, t.weight + dt / FALL); if (t.weight === 1) { t.sinking = false; open.foundry = true; return 'foundry'; } }
      if (t.tied && !open.belfry) { t.high = Math.max(t.high, t.sea); if (t.high - t.sea >= PULL) { open.belfry = true; return 'belfry'; } } return '';
    },
    save: () => ({ open: { ...open, foundry: open.foundry || t.sinking }, tied: t.tied, high: t.tied ? t.high : 0, moved: t.moved, healed: t.healed }),
    load(o) { for (const id of SLUICES) open[id] = o?.open?.[id] === true; t.healed = o?.healed === true; t.moved = o?.moved === true || o?.afloat === true; t.sea = t.want; t.sinking = false; t.weight = open.foundry || t.healed ? 1 : 0;
      t.tied = o?.tied === true || open.belfry || t.healed; t.high = t.tied && typeof o?.high === 'number' && isFinite(o.high) ? Math.max(t.sea, Math.min(LEVELS[3], o.high)) : t.sea; },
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
