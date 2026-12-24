// The movement test area: ground shape and everything solid in it. Pure data, so the physics tests can use it without a renderer.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export function random(seed) { return () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, z) {
  const i = Math.floor(x), k = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, z - k);
  return lerp(lerp(hash(i, k), hash(i + 1, k), u), lerp(hash(i, k + 1), hash(i + 1, k + 1), u), v);
}

export const POND = { x: -13, z: 10, r: 8.5, level: -.32 };
export const COURT = { x: 13, z: 15, r: 9, yaw: .45, y: .3 };   // the ruin that tests stairs, ramps and jumps
export const EDGE = 60;                                         // nobody gets further out than this

function shape(x, z) {
  let h = (noise(x * .085 + 40, z * .085 + 9) - .42) * 3 + (noise(x * .33, z * .33) - .5) * .4;
  h = lerp(h, 0, smooth(9, 2, Math.hypot(x, z)));
  h = lerp(h, COURT.y, smooth(COURT.r + 6, COURT.r, Math.hypot(x - COURT.x, z - COURT.z)));
  const p = Math.hypot(x - POND.x, z - POND.z) + (noise(x * .4, z * .4) - .5) * 2;
  h = lerp(h, .1, smooth(POND.r + 5, POND.r, p)) - .95 * smooth(POND.r, POND.r - 4.5, p);
  const r = Math.hypot(x, z);
  return h + smooth(46, 56, r) * (8.5 + 8 * noise(x * .07 + 7, z * .07)) + smooth(66, 110, r) * 26 * noise(x * .05 + 3, z * .05);
}

// Ground mesh lines sit close together near the middle and spread out toward the hills.
const N = 128, LINES = [...Array(N + 1)].map((_, i) => { const u = i / N * 2 - 1; return u * 46 + Math.sign(u) * Math.abs(u) ** 5 * 74; });
const GRID = LINES.map(x => LINES.map(z => shape(x, z)));
export const terrain = { lines: LINES, grid: GRID };
function cell(v) { let a = 0, b = N; while (b - a > 1) { const m = a + b >> 1; if (LINES[m] <= v) a = m; else b = m; } return a; }
// Height of the drawn triangles, not of the smooth shape behind them, so feet meet the surface exactly.
export function heightAt(x, z) {
  const i = cell(x), j = cell(z), u = clamp((x - LINES[i]) / (LINES[i + 1] - LINES[i])), v = clamp((z - LINES[j]) / (LINES[j + 1] - LINES[j]));
  const a = GRID[i][j], b = GRID[i + 1][j], c = GRID[i][j + 1], d = GRID[i + 1][j + 1];
  if ((i + j) % 2) return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  return u > v ? a + (b - a) * u + (d - b) * v : a + (c - a) * v + (d - c) * u;
}

// Solids. box: half sizes hx, hz, turned by yaw, from y0 up to y1. A ramp is a box whose top runs from `low` at local -x up to y1 at +x.
const solids = [];
const place = (lx, lz) => { const c = Math.cos(COURT.yaw), s = Math.sin(COURT.yaw); return [COURT.x + lx * c + lz * s, COURT.z - lx * s + lz * c]; };
function block(lx, lz, w, d, top, o = {}) { const [x, z] = place(lx, lz); solids.push({ type: 'box', kind: 'block', x, z, yaw: COURT.yaw, hx: w / 2, hz: d / 2, y0: COURT.y - .6, y1: COURT.y + top, ...o }); }
block(0, 0, 5, 4.4, 2.4);                                    // main terrace
block(-5, 0, 5, 2, 2.4, { low: COURT.y });                   // ramp up
[[0, -4.4, .27], [0, -3.85, .54], [0, -3.3, .81], [0, -2.75, 1.08]].forEach(([x, z, h]) => block(x - 1.4, z + .3, 2, .56, h));   // stairs
block(1.5, -3.1, 1.6, 1.6, 1.7);                             // hop from the stairs, then onto the terrace
block(5.9, 0, 2.6, 3, 2.4);                                  // gap jump
block(5.9, 4.1, 1.7, 1.7, 3.2);
block(2.6, 5.4, 1.5, 1.5, 3.9);
block(-1.2, 5.6, 2.4, 2.4, 4.6);                             // lookout
const pillar = (x, z, r, h, lean) => solids.push({ type: 'cyl', kind: 'pylon', x, z, r, y0: heightAt(x, z) - .6, y1: heightAt(x, z) + h, lean });
pillar(...place(-4.2, -4.6), .75, 8.5, .07); pillar(...place(8.6, -3.4), .7, 5, -.1); pillar(-22, -16, 1, 11, .05); pillar(-27, -9, .8, 6, -.09); pillar(24, -22, 1, 9, .08);

const clear = (x, z, gap) => Math.hypot(x, z) > 5 && Math.hypot(x - COURT.x, z - COURT.z) > COURT.r + 2 && Math.hypot(x - POND.x, z - POND.z) > POND.r + 1.5 && solids.every(s => s.kind === 'block' || Math.hypot(x - s.x, z - s.z) > s.r + gap);
const rnd = random(11);
function scatter(n, gap, max, make) { let tries = 0; for (let got = 0; got < n && tries++ < n * 40;) { const a = rnd() * Math.PI * 2, r = 6 + (max - 6) * Math.sqrt(rnd()), x = Math.cos(a) * r, z = Math.sin(a) * r; if (clear(x, z, gap)) { solids.push(make(x, z, heightAt(x, z))); got++; } } }
scatter(26, 5, 44, (x, z, y) => { const size = .8 + rnd() * .55; return { type: 'cyl', kind: 'tree', x, z, r: .24 * size, y0: y - .5, y1: y + 5 * size, ground: y, size, turn: rnd() * 6.3 }; });
scatter(30, 2.5, 42, (x, z, y) => { const size = .45 + rnd() ** 2 * 1.1; return { type: 'cyl', kind: 'rock', x, z, r: size * .86, y0: y - size, y1: y + size * .62, ground: y, size, turn: rnd() * 6.3 }; });
export { solids };
