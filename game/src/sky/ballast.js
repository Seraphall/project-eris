// The islands' puzzle. Nothing on an island has any weight until its gravity engine has its ballast back. A ballast stone hovers over a
// loading floor, and once pushed it glides on until a post or another stone stops it. A socket catches a stone that passes over it.
// A stone that leaves the floor comes back to where it was pushed from. The basin and the harbour get their ballast in other ways: water, and a stone
// that only a balloon can lift. Here they are just held or not. Pure logic, no rendering.
export const CELL = 1.5, GLIDE = 5, FADE = 3.2;       // metres between two places on a floor, metres a second, and seconds for the weight to come back
export const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const OVER = 1.6;                                     // how many cells a stone drifts past the edge before it turns back

// How many islands a save has held. Before the basin and the harbour worked in their own ways, they had stones on a floor too.
const full = l => Array.isArray(l) && l.length > 0 && l.every(q => q?.[2] >= 0);
export const heldIn = b => b?.healed ? 3 : ['orchard', 'basin', 'harbour'].filter(id => full(b?.stones?.[id]) || b?.set?.[id] === true).length;

// boards: { id: { cols, rows, posts, sockets, stones: [[col, row]] } }. others: the islands that are held without a board
export function makeBallast(boards, others = []) {
  const onBoards = Object.keys(boards), ids = [...onBoards, ...others], whole = n => Number.isInteger(n);
  const w = {
    stones: {}, set: {}, hold: {}, healed: false,       // hold: how firmly an island sits, 0 to 1
    filled: id => w.stones[id].filter(s => s.set >= 0).length,
    moved: id => w.stones[id].some((s, i) => s.set >= 0 || s.c !== boards[id].stones[i][0] || s.r !== boards[id].stones[i][1]),       // is there anything to call back?
    done: id => w.healed || (boards[id] ? w.filled(id) === boards[id].sockets.length : w.set[id]),
    // For an island without a board: its ballast is in place
    finish(id) { if (w.done(id)) return false; w.set[id] = true; return true; },
    get ready() { return !w.healed && ids.every(w.done); },
    busy: id => w.stones[id].some(s => s.go),
    // Where a push would take a stone: { c, r, n: cells, socket, out }, or null when it can't move
    plan(id, i, [dc, dr]) {
      const b = boards[id], s = w.stones[id][i]; if (s.set >= 0 || s.go) return null; let { c, r } = s, n = 0;
      for (;;) {
        const x = c + dc, z = r + dr; if (x < 0 || z < 0 || x >= b.cols || z >= b.rows) return { c, r, n: n + OVER, socket: -1, out: true };
        if (b.posts.some(p => p[0] === x && p[1] === z) || w.stones[id].some((q, k) => k !== i && q.set < 0 && q.c === x && q.r === z)) return n ? { c, r, n, socket: -1, out: false } : null;
        c = x; r = z; n++; const socket = b.sockets.findIndex(p => p[0] === c && p[1] === r); if (socket >= 0 && !w.stones[id].some(q => q.set === socket)) return { c, r, n, socket, out: false };
      }
    },
    push(id, i, dir) { if (w.busy(id)) return null; const p = w.plan(id, i, dir); if (p) w.stones[id][i].go = { ...p, dir, at: 0 }; return p; },
    // The call post brings every stone back to where it began, also out of a socket: a stone that went in too early can leave the other one without its stop
    call(id) { if (w.done(id) || w.busy(id)) return false; w.stones[id].forEach((s, i) => { [s.c, s.r] = boards[id].stones[i]; s.set = -1; }); for (const s of w.stones[id]) s.lift = 1; return true; },
    heal() { if (!w.ready) return false; w.healed = true; return true; },
    // Where a stone is now, in cells
    spot(id, i) { const s = w.stones[id][i]; if (!s.go) return [s.c, s.r]; const { dir, n, out, at } = s.go, d = out && at > n ? Math.max(0, 2 * n - at) : at; return [s.c + dir[0] * d, s.r + dir[1] * d]; },
    step(dt) {
      const events = [];
      for (const id of ids) {
        (w.stones[id] || []).forEach((s, i) => {
          s.lift = Math.max(0, (s.lift || 0) - dt); const g = s.go; if (!g) return; g.at += dt * GLIDE / CELL; if (g.at < g.n * (g.out ? 2 : 1)) return;
          s.go = null; if (g.out) { events.push({ back: id, i }); return; } s.c = g.c; s.r = g.r; s.set = g.socket; events.push(g.socket >= 0 ? { set: id, i } : { stop: id, i }); if (w.done(id)) events.push({ held: id });
        });
        const want = w.done(id) ? 1 : 0; w.hold[id] += Math.sign(want - w.hold[id]) * Math.min(Math.abs(want - w.hold[id]), dt / FADE);
      }
      return events;
    },
    save: () => ({ stones: Object.fromEntries(onBoards.map(id => [id, w.stones[id].map(s => [s.c, s.r, s.set])])), set: { ...w.set }, healed: w.healed }),
    load(s) {
      w.healed = !!s?.healed;
      for (const id of others) { w.set[id] = w.healed || s?.set?.[id] === true || full(s?.stones?.[id]); w.hold[id] = w.set[id] ? 1 : 0; }
      for (const id of onBoards) {
        const b = boards[id], old = s?.stones?.[id], ok = Array.isArray(old) && old.length === b.stones.length && old.every(q => Array.isArray(q) && q.every(whole) && q[0] >= 0 && q[0] < b.cols && q[1] >= 0 && q[1] < b.rows && q[2] < b.sockets.length && !b.posts.some(p => p[0] === q[0] && p[1] === q[1]))
          && new Set(old.map(q => q[0] * 99 + q[1])).size === old.length && old.every(q => q[2] < 0 || b.sockets[q[2]][0] === q[0] && b.sockets[q[2]][1] === q[1]);
        w.stones[id] = (ok ? old : b.stones.map(p => [...p, -1])).map(([c, r, set]) => ({ c, r, set: Math.max(-1, set), go: null, lift: 0 }));
        const held = !ok && !!b.was && full(old) && old.length === b.was.length && old.every(q => b.was.some(p => p[0] === q[0] && p[1] === q[1]));       // filled before the floor was made harder
        if ((w.healed || held) && !ok) w.stones[id].forEach((q, i) => { [q.c, q.r] = b.sockets[i]; q.set = i; });
        w.hold[id] = w.done(id) ? 1 : 0;
      }
    },
  };
  w.load(); return w;
}
// The side of a stone that a push from `from` would send it: a cardinal direction on the floor, in the floor's own axes
export const away = (dx, dz) => Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dz) || 1];
