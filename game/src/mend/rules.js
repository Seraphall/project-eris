// The six broken machines, one on each planet: where they stand, and which ancient part from another world mends them. None of them is needed to
// heal a planet, but all of them count toward 100%. No rendering, so levels and tests can use it; machines.js has the models, and view.js puts them in the game.
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const PLANET_IDS = ['meadow', 'forest', 'coast', 'ice', 'sky', 'city'];

// part: what is missing. x, z, y: where it stands, on ground that is made level. r: how wide it is. wide: how far plants keep away. tall: for the solid. yaw: which way it faces.
export const MENDS = {
  meadow: { id: 'waterwheel', part: 'gasket', x: 0, z: 0, y: 1.84, yaw: .5, r: 2.08, wide: 2.2, tall: 2.6 },
  forest: { id: 'mothclock', part: 'spring', x: -11, z: 5, y: 2.62, yaw: .65, r: 1.05, wide: 1.4, tall: 2.1 },
  coast: { id: 'fogcatcher', part: 'coil', x: 11, z: -11, y: .88, yaw: -.4, r: 1.82, wide: 2.1, tall: 3.4 },
  ice: { id: 'snowbell', part: 'tongue', x: 8, z: 34, y: 1.18, yaw: -2.7, r: 1.45, wide: 1.6, tall: 3.2 },
  sky: { id: 'kitewinch', part: 'spring', x: 2, z: 3, y: 2, yaw: .1, r: 1.14, wide: 1.5, tall: 1.5 },
  city: { id: 'boatbasin', part: 'lodestone', x: -9, z: 42, y: 3.08, yaw: 0, r: 2, wide: 2.6, tall: 2 },
};
export const mendSolid = p => ({ type: 'cyl', kind: 'mend', x: p.x, z: p.z, r: p.r, y0: p.y - 1, y1: p.y + p.tall });
export const even = (h, x, z, p) => { const k = smooth(p.wide + 2.2, p.wide + .5, Math.hypot(x - p.x, z - p.z)); return h + (p.y - h) * k; };
export const offMend = (id, x, z) => Math.hypot(x - MENDS[id].x, z - MENDS[id].z) > MENDS[id].wide;

// Which of them run, on the planet or in the save that is open now. Pictures and ecodomes look here too.
export const mended = new Set();
export const isMended = (save, id) => save?.[id]?.mend?.done === true;
export const setMended = save => { for (const p of PLANET_IDS) if (isMended(save, p)) mended.add(MENDS[p].id); else mended.delete(MENDS[p].id); };

// Four tools used to take two ancient parts and now take one. Whoever made one before that gets the second part back, once.
const OLD = [['emitter', 'tongue', 'coast', 'tongues'], ['heat', 'coil', 'ice', 'coils'], ['glider', 'lodestone', 'sky', 'lodes'], ['dive', 'gasket', 'city', 'gaskets']];
export function owed(save) {
  const kit = save?.kit; if (!kit || kit.even === true) return {}; const has = u => Array.isArray(kit.upgrades) && kit.upgrades.includes(u), n = v => Array.isArray(v) ? new Set(v).size : 0;
  return Object.fromEntries(OLD.filter(([tool, part, planet, key]) => has(tool) && n(save[planet]?.[key]) > 1 + (+kit.bag?.[part] || 0)).map(o => [o[1], 1]));
}
