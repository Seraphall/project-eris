// ERIS's battery: a plain health bar. It never runs down by itself. Hard landings, deep water without the dive seal, and getting far too cold
// or too hot take from it, and the pod at the base fills it up again. When it is empty, ERIS shuts down and wakes up on the ship.
// No rendering; hurt.js shows the damage, charge.js is the visit to the pod, and play.js puts it all together.
export const CELL = 25, FIRST = 4;                       // one bar on the screen, and how many ERIS starts with
// More bars, made in the ship's workbench, one after the other. Ancient parts that no tool needs any more go into them, and two things that grow back.
export const CELLS = [
  { spring: 1, resin: 2, fibre: 2 },
  { lodestone: 1, silk: 2, cane: 2 },
  { spring: 2, wax: 3, lace: 2 },
  { lodestone: 2, rubber: 3, lacquer: 2 },
];
// A fall counts from the height at which ERIS lands hard. drop: metres. pull: how strong gravity is there
export const HARD = 2.8, fallHarm = (drop, pull = 1) => drop > HARD ? Math.min(90, 10 + (drop - HARD) * 7) * pull : 0;
// Each second in deep water, once the first moment is over. deep: metres of water over the height at which swimming begins
export const GRACE = .6, soak = deep => 10 + 3 * Math.max(0, deep);
// How warm ERIS is, on a world where that matters: -1 is frozen through and 1 far too hot, and only at the ends does it hurt. A cold draft chills it, an ember in its hand
// warms it, so heat that has built up lasts for a while in a draft. Without either it comes back to 0. The heat core keeps it there.
export const BITES = 6, WARM = { draft: 3, ember: 9, fire: 3.5, ease: 7 };       // BITES: battery a second at either end. WARM: seconds from the middle to the end in full wind, with a fresh ember, and right beside a fire, and back to the middle
export function makeTemper() {
  const w = {
    at: 0, get cold() { return w.at <= -1; }, get hot() { return w.at >= 1; },
    // vent: beside a steam vent, which warms but never too much. wind and ember: 0 to 1. Returns how much battery it costs.
    step(dt, { wind = 0, ember = 0, fire = false, vent = false, core = false } = {}) {
      const push = core ? 0 : (fire || vent && w.at < .4 ? 1 / WARM.fire : 0) + ember / WARM.ember - wind / WARM.draft, ease = dt / WARM.ease * (core ? 6 : 1);
      if (Math.abs(push) > .02) w.at = Math.min(1, Math.max(-1, w.at + push * dt)); else w.at = Math.abs(w.at) < ease ? 0 : w.at - Math.sign(w.at) * ease;
      return Math.abs(w.at) >= 1 ? BITES * dt : 0;
    },
  };
  return w;
}

export function makeBattery(saved) {
  let cells = Number.isInteger(saved?.cells) ? Math.min(CELLS.length, Math.max(0, saved.cells)) : 0, left = 0;
  const b = {
    get cells() { return cells; }, get bars() { return FIRST + cells; }, get most() { return b.bars * CELL; }, get left() { return left; }, get share() { return left / b.most; }, get empty() { return left <= 0; }, get full() { return left >= b.most; },
    // How battered ERIS looks: 0 is fine, then scuffs, then sparks, then a limp
    get stage() { return b.share > .75 ? 0 : b.share > .5 ? 1 : b.share > .25 ? 2 : 3; },
    drain(n) { left = Math.max(0, left - Math.max(0, n)); return left; }, fill(n = b.most) { left = Math.min(b.most, left + n); return left; },
    next: () => CELLS[cells] || null, add() { if (!CELLS[cells]) return false; cells++; left += CELL; return true; },
    save: () => ({ cells, left: Math.round(left * 10) / 10 }),
  };
  left = Number.isFinite(saved?.left) ? Math.min(b.most, Math.max(1, saved.left)) : b.most; return b;
}
// kit: see station/rules.js. What a tool still needs is never used up.
export const canAdd = kit => !!kit.battery.next() && Object.entries(kit.battery.next()).every(([k, n]) => kit.spare(k) >= n);
export function addCell(kit) { if (!canAdd(kit)) return false; for (const [k, n] of Object.entries(kit.battery.next())) kit.bag[k] -= n; return kit.battery.add(); }
