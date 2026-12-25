// Replanting: pieces of ground that somebody cut out and carried off, and how they grow back. No rendering.
export const NEED = 3, GROW = 100;                    // seedlings for one patch, and seconds until it has grown over. Rain halves that.
// Is a spot clear of a planet's patches? For keeping other plants off the bare ground.
export const offPlots = ({ plots, wide }, x, z, pad = .35) => plots.every(([px, pz]) => Math.hypot(x - px, z - pz) > wide + pad);

// The seedlings of a crop, as the satchel knows them
export const seedling = crop => `start_${crop}`;
// list: [x, z, plant]. now(): seconds played. A patch is -1 while it is bare, and grows from 0 to 1 once it is planted, also while ERIS is on another planet.
export function makePlots(list, now, saved) {
  const old = Array.isArray(saved?.k) ? saved.k : [], away = Number.isFinite(saved?.t) ? Math.max(0, now() - saved.t) / GROW : 0;
  const p = {
    k: list.map((_, i) => Number.isFinite(old[i]) && old[i] >= 0 ? Math.min(1, old[i] + away) : -1),
    save: () => ({ k: p.k.map(k => +k.toFixed(3)), t: now() }),
    get grown() { return p.k.filter(k => k >= 1).length; }, get planted() { return p.k.filter(k => k >= 0).length; }, get whole() { return p.grown === list.length; },
    ready: (i, kit) => p.k[i] < 0 && kit.bag[seedling(list[i][2])] >= NEED,
    plant(i, kit) { if (!p.ready(i, kit)) return false; kit.bag[seedling(list[i][2])] -= NEED; p.k[i] = 0; return true; },
    // Returns the patches that have just finished
    step(dt, rain = 0) { const done = []; p.k.forEach((k, i) => { if (k < 0 || k >= 1) return; p.k[i] = Math.min(1, k + dt / GROW * (1 + rain)); if (p.k[i] >= 1) done.push(i); }); return done; },
  };
  return p;
}
