// The hidden corner of Sedgemere: where everything stands, and the rules that open it. No rendering, so levels and tests can use it.
// Three blank stones carry writing that only the light scanner brings out. Each one gives a symbol and a place in a row.
// Three turning stones in the north-west, past the broken ring, take those symbols. Then the wall behind them opens.

// The hollow, a round garden sunk into the hills. Local +z looks out through the door, toward the middle of the valley.
export const HOLLOW = { x: -35.8, z: -35.8, y: 2.2, r: 6.3, yaw: Math.PI / 4, door: 8.6, wide: 1.25, tall: 3.1 };
const C = Math.cos(HOLLOW.yaw), S = Math.sin(HOLLOW.yaw);
export const out = (lx, lz) => ({ x: HOLLOW.x + lx * C + lz * S, z: HOLLOW.z - lx * S + lz * C });
export const into = (x, z) => ({ lx: (x - HOLLOW.x) * C - (z - HOLLOW.z) * S, lz: (x - HOLLOW.x) * S + (z - HOLLOW.z) * C });
export const inside = (x, z) => Math.hypot(x - HOLLOW.x, z - HOLLOW.z) < HOLLOW.r + .3;

export const SYMBOLS = ['sun', 'drop', 'wave', 'eye'];
// Stones with writing. face: the way the written side looks. n: which turning stone its symbol belongs to, also cut as that many lines.
export const STONES = [
  { id: 'asked', x: 4.6, z: -40.5, face: .5, n: 1, symbol: 'drop' },
  { id: 'given', x: 18.5, z: -30.4, face: .1, n: 2, symbol: 'eye' },
  { id: 'quiet', x: 18, z: 24, face: -.9, n: 3, symbol: 'wave' },
];
export const ANSWER = STONES.map(s => SYMBOLS.indexOf(s.symbol));
export const KEPT = { id: 'kept', ...out(0, -5.1), face: HOLLOW.yaw };               // the writing inside
export const KEEPER = { id: 'keeper', ...out(0, 0) };                                // the machine that waters the hollow
export const BASIN = 1.9;                                                            // radius of the water around it
export const TURNERS = [-2.5, 0, 2.5].map(lx => ({ ...out(lx, 11.6), face: HOLLOW.yaw }));

// What stands there, in the form level.js uses. The rock around the hollow is solid far above what is drawn, so the hills behind are no way in.
export const ROCKS = [...Array(15)].map((_, i) => { const a = .62 + i / 14 * (Math.PI * 2 - 1.24), k = (i * 7 % 5) / 5; return { a, ...out(Math.sin(a) * 7.3, Math.cos(a) * 7.3), yaw: HOLLOW.yaw + a, hx: 1.75, hz: .8, tall: 5.4 + k * 1.8, lean: (k - .4) * .12 }; });
export const SIDES = [-1, 1].flatMap(s => [{ s, lx: s * 1.95, lz: 7.5, hx: .7, hz: 1.45, tall: 4.6 }, { s, lx: s * 3.9, lz: 8.5, hx: 1.5, hz: .75, tall: 4.1 }]);
const box = (kind, p, o) => ({ type: 'box', kind, x: p.x, z: p.z, yaw: HOLLOW.yaw, y0: HOLLOW.y - 1.5, ...o });
export const door = box('blank', out(0, HOLLOW.door), { hx: HOLLOW.wide, hz: .22, y1: HOLLOW.y + 20 });
export const hollowSolids = heightAt => [
  ...ROCKS.map(r => box('hollow', r, { yaw: r.yaw, hx: r.hx, hz: r.hz, y1: HOLLOW.y + 20 })),
  ...SIDES.map(q => box('hollow', out(q.lx, q.lz), { hx: q.hx, hz: q.hz, y1: HOLLOW.y + 20 })),
  box('hollow', out(0, HOLLOW.door - .4), { hx: HOLLOW.wide, hz: .75, y0: HOLLOW.y + HOLLOW.tall, y1: HOLLOW.y + 20 }), door,
  ...[...STONES, { ...KEPT, tall: 1.9 }].map(s => { const y = heightAt(s.x, s.z); return { type: 'box', kind: 'stele', x: s.x, z: s.z, yaw: s.face, hx: .55, hz: .2, y0: y - .6, y1: y + (s.tall || 1.75) }; }),
  ...TURNERS.map(t => { const y = heightAt(t.x, t.z); return { type: 'cyl', kind: 'turner', x: t.x, z: t.z, r: .42, y0: y - .5, y1: y + 1.55 }; }),
  { type: 'cyl', kind: 'keeper', x: KEEPER.x, z: KEEPER.z, r: .5, y0: HOLLOW.y - .5, y1: HOLLOW.y + 1.7 },
];
// Is a spot free of all this? For keeping trees, rocks and plants out.
export const offHollow = (x, z) => { const { lx, lz } = into(x, z); return Math.hypot(lx, lz) > 9.6 && !(Math.abs(lx) < 4 && lz > 0 && lz < 14) && STONES.every(s => Math.hypot(x - s.x, z - s.z) > 1.7); };
// The hills close around the hollow: h is the height without it
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
export function shapeHollow(h, x, z) {
  const { lx, lz } = into(x, z), d = Math.hypot(lx, lz); if (d > 19) return h; const { y } = HOLLOW;
  h = Math.max(h, mix(h, y + 5, smooth(16, 10.5, d) * smooth(9.6, 7.4, lz)));                                // a rise that hides it, cut off on the side of the door
  h = mix(h, y, smooth(8.6, 7, d));                                                                          // the floor
  return mix(h, y, smooth(5.2, 3.2, Math.abs(lx)) * smooth(4, 6, lz) * smooth(17, 13, lz));                  // the way in
}

// How many sedge seeds ERIS still carries: one for each pond, once they are gathered
export const seedsLeft = (hollow, ponds) => { const h = makeHollow(hollow, ponds); return h.seed ? ponds.length - h.sown.size : 0; };

// Planted sedge comes up over GROW seconds of play. It starts where ERIS stood and goes both ways around the pond.
export const GROW = 100;
const SPREAD = .7, clamp = k => Math.min(1, Math.max(0, k));
// How big one plant is, 0 to 1. k: how far the whole bank is, way: the angle ERIS planted at, a: the angle of this plant
export function sprung(k, way, a) {
  if (k >= 1) return 1; const d = Math.abs(Math.atan2(Math.sin(a - way), Math.cos(a - way))) / Math.PI, x = (k - d * SPREAD) / (1 - SPREAD);
  return x <= 0 ? 0 : .16 * smooth(0, .12, x) + .84 * smooth(0, 1, x);
}

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
// ponds: ids of the ponds where sedge can be planted
export function makeHollow(saved, ponds) {
  const o = plain(saved) ? saved : {}, t = Array.isArray(o.turns) ? o.turns : [], fits = () => s.turns.every((v, i) => v === ANSWER[i]);
  const sown = new Set((Array.isArray(o.sown) ? o.sown : []).filter(p => ponds.includes(p))), num = (v, or) => Number.isFinite(v) ? v : or;
  const s = {
    // For each planted pond, how far it has grown and where it began. A save from before sedge took its time has it fully grown.
    grown: Object.fromEntries([...sown].map(p => [p, clamp(num(o.grown?.[p], 1))])), way: Object.fromEntries([...sown].map(p => [p, num(o.way?.[p], 0)])),
    turns: ANSWER.map((_, i) => Number.isInteger(t[i]) && t[i] >= 0 ? t[i] % SYMBOLS.length : 0), open: false, seed: !!o.seed, hinted: !!o.hinted, sown,
    save: () => ({ turns: [...s.turns], open: s.open, seed: s.seed, hinted: s.hinted, sown: [...s.sown], grown: { ...s.grown }, way: { ...s.way } }),
    // Turns one stone by a quarter. Returns true when that opens the door, which stays open.
    turn(i) { if (s.open) return false; s.turns[i] = (s.turns[i] + 1) % SYMBOLS.length; return s.open = fits(); },
    // way: the angle ERIS stands at, seen from the middle of the pond
    sow(p, way = 0) { if (!s.seed || !ponds.includes(p) || s.sown.has(p)) return false; s.sown.add(p); s.grown[p] = 0; s.way[p] = way; return true; },
    grow(dt) { for (const p of s.sown) s.grown[p] = clamp(s.grown[p] + dt / GROW); },
  };
  s.open = !!o.open || fits(); return s;
}
