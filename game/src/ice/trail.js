// The snow that ERIS has melted on Hoarfell. It stays melted until it snows again. A small map of the ground holds how bare every spot is,
// and the snow shader in flora.js reads it with a single lookup. Pure logic, no rendering.
export const MAP = { x: -114, z: -64, w: 264, h: 192, cell: 2 / 3 };       // from its corner, in metres. It covers the valleys and the glacier
export const FILL = 80;                                                   // seconds of full snowfall that cover bare ground again
const { w: W, h: H, cell } = MAP, smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const HALF = W / 2, DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

// cells: 0 for snow, 255 for bare ground. fresh: they have changed since they were last drawn
export function makeTrail() {
  const cells = new Uint8Array(W * H); let any = false, owed = 0, last = null;
  const trail = {
    cells, fresh: true, get empty() { return !any; },
    // A warm thing at x, z melts what is around it, as far as r. Standing still costs nothing.
    melt(x, z, r) {
      if (r < .3) return; if (last && Math.hypot(last[0] - x, last[1] - z) < .12 && r < last[2] + .05) return; last = [x, z, r];
      const cx = (x - MAP.x) / cell - .5, cz = (z - MAP.z) / cell - .5, out = r * 1.12 / cell;
      for (let j = Math.max(1, Math.ceil(cz - out)); j <= Math.min(H - 2, cz + out); j++) for (let i = Math.max(1, Math.ceil(cx - out)); i <= Math.min(W - 2, cx + out); i++) {
        const v = 255 * smooth(r * 1.12, r * .72, Math.hypot(i - cx, j - cz) * cell) | 0, n = j * W + i; if (v > cells[n]) { cells[n] = v; any = trail.fresh = true; }
      }
    },
    // Fresh snow, a little at a time. fall: how hard it snows, 0 to 1
    snow(dt, fall) {
      if (!any || !fall) return; owed += dt * fall * 255 / FILL; if (owed < 2) return; const off = Math.floor(owed); owed -= off; any = false; last = null;
      for (let n = 0; n < cells.length; n++) if (cells[n]) { cells[n] = Math.max(0, cells[n] - off); if (cells[n]) any = true; } trail.fresh = true;
    },
    // How bare a spot is, 0 to 1, in between the cells as the shader sees it
    at(x, z) {
      const u = (x - MAP.x) / cell - .5, v = (z - MAP.z) / cell - .5, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i > W - 2 || j > H - 2) return 0;
      const n = j * W + i, a = u - i, b = v - j; return ((cells[n] * (1 - a) + cells[n + 1] * a) * (1 - b) + (cells[n + W] * (1 - a) + cells[n + W + 1] * a) * b) / 255;
    },
    // For the save: bare or not, for every two by two cells, as the lengths of the runs. Two digits for a run, more for a long one.
    save() {
      if (!any) return ''; let out = '', on = 0, run = 0; const put = () => { for (; run > 4095; run -= 4095) out += '__AA'; out += DIGITS[run >> 6] + DIGITS[run & 63]; };
      for (let j = 0; j < H; j += 2) for (let i = 0; i < W; i += 2) { const n = j * W + i, bare = cells[n] + cells[n + 1] + cells[n + W] + cells[n + W + 1] > 510 ? 1 : 0; if (bare !== on) { put(); on = bare; run = 0; } run++; } put(); return out;
    },
    load(text) {
      cells.fill(0); any = false; last = null; trail.fresh = true; if (typeof text !== 'string') return; let n = 0, on = 0;
      for (let k = 0; k + 1 < text.length; k += 2, on = 1 - on) {
        const a = DIGITS.indexOf(text[k]), b = DIGITS.indexOf(text[k + 1]); if (a < 0 || b < 0) return;
        for (let run = a * 64 + b; run-- > 0 && n < HALF * H / 2; n++) if (on) { const i = n % HALF * 2, q = Math.floor(n / HALF) * 2 * W + i; cells[q] = cells[q + 1] = cells[q + W] = cells[q + W + 1] = 255; any = true; }
      }
    },
  };
  return trail;
}
