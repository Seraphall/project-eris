// Grass that grows thickly where the player is looking. One patch of it travels with the camera: whatever falls off one side is planted again on the
// other, always in the same places, so it seems to cover the whole planet. It costs the same as a thin spread over all of it.
import * as T from 'three';
import ERIS from './eris.js';
import { clamp, hash, noise, smooth } from './level.js';

const area = ERIS.uniforms.uCarpet;       // x, z and how far it reaches. The material shrinks what is close to the edge.
// five: a tuft of five blades. bloom: a small flower with five petals on a stem.
export const five = (() => { const v = []; for (let i = 0; i < 5; i++) { const a = i * 2.4, c = Math.cos(a), s = Math.sin(a), w = .026, h = .2 + (i % 3) * .075, o = i ? .07 : 0, x = c * o, z = s * o, b = h * (.3 + (i % 2) * .2); v.push(x - s * w, 0, z + c * w, x + s * w, 0, z - c * w, x + c * b, h, z + s * b); } return flat(v); })();
export const bloom = (() => { const v = [-.008, 0, 0, .008, 0, 0, 0, .27, 0]; for (let i = 0; i < 5; i++) { const a = i * 1.2566, b = a + .45, d = a - .45, r = .062; v.push(0, .262, 0, Math.sin(d) * r, .275, Math.cos(d) * r, Math.sin(a) * r * 1.25, .29, Math.cos(a) * r * 1.25, 0, .262, 0, Math.sin(a) * r * 1.25, .29, Math.cos(a) * r * 1.25, Math.sin(b) * r, .275, Math.cos(b) * r); } return flat(v); })();
function flat(v) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; }

// The colour of the ground at a place, from the coloured triangles that the planets with a grid of ground draw
export function tintOf({ lines, depths = lines }, colours) {
  const rows = depths.length - 1, cell = (at, v) => { let a = 0, b = at.length - 1; while (b - a > 1) { const m = a + b >> 1; if (at[m] <= v) a = m; else b = m; } return a; };
  return (x, z, out) => { const i = cell(lines, x), j = cell(depths, z), u = (x - lines[i]) / (lines[i + 1] - lines[i]), v = (z - depths[j]) / (depths[j + 1] - depths[j]), second = (i + j) % 2 ? u + v > 1 : v > u; return out.fromArray(colours, (i * rows + j) * 18 + (second ? 9 : 0)); };
}

// Layers of the patch, each one draw call. grow(x, z, n, out) says what stands at a place, or returns false for nothing: it sets out.y, size, turn and colour. n is random, 0 to 1.
export function buildCarpet(scene, layers, reach = 13) {
  const made = layers.map(({ geo, material, step, grow, far = reach }, k) => {
    const N = Math.ceil(far * 2 / step), m = new T.InstancedMesh(geo, material, N * N), at = new Int32Array(N * N * 2).fill(1e6); m.frustumCulled = m.castShadow = false; m.receiveShadow = true; m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.setColorAt(0, new T.Color()); m.instanceColor.setUsage(T.DynamicDrawUsage); scene.add(m); return { m, N, step, grow, at, seed: k * 57 + 11, ci: NaN, cj: NaN, late: true };
  });
  const M = new T.Matrix4(), out = { y: 0, size: 1, turn: 0, colour: new T.Color() }, dir = new T.Vector3(); let first = true;
  return {
    set visible(v) { for (const l of made) l.m.visible = v; },
    update(body, camera) {
      camera.getWorldDirection(dir); const d = Math.hypot(dir.x, dir.z) || 1, x = body.x + dir.x / d * reach * .5, z = body.z + dir.z / d * reach * .5; area.value.set(x, z, reach);
      for (const l of made) {
        const { N, step, at, m } = l, ci = Math.floor(x / step - N / 2), cj = Math.floor(z / step - N / 2); if (ci === l.ci && cj === l.cj && !l.late) continue; l.ci = ci; l.cj = cj; l.late = false; let left = first ? 1e9 : 420, lo = 1e9, hi = -1;
        for (let a = 0; a < N && left; a++) for (let b = 0; b < N; b++) {
          const i = ci + ((a - ci) % N + N) % N, j = cj + ((b - cj) % N + N) % N, s = a * N + b; if (at[s * 2] === i && at[s * 2 + 1] === j) continue; if (!left) { l.late = true; break; } left--; at[s * 2] = i; at[s * 2 + 1] = j;
          const n = hash(i * .731 + l.seed, j * .917), px = (i + .5 + (hash(i * 1.3 + 7, j * .7 + l.seed) - .5) * .95) * step, pz = (j + .5 + (n - .5) * .95) * step; out.turn = n * 40; out.size = 1;
          if (l.grow(px, pz, hash(j * .39, i * .57 + l.seed), out)) { const c = Math.cos(out.turn) * out.size, q = Math.sin(out.turn) * out.size; M.set(c, 0, q, px, 0, out.size, 0, out.y, -q, 0, c, pz, 0, 0, 0, 1); m.setColorAt(s, out.colour); } else M.makeScale(0, 0, 0).setPosition(px, -99, pz);
          m.setMatrixAt(s, M); lo = Math.min(lo, s); hi = Math.max(hi, s);
        }
        if (!left) l.late = true;
        if (hi >= 0) for (const [t, k] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) { if (!first) t.addUpdateRange(lo * k, (hi - lo + 1) * k); t.needsUpdate = true; }
      }
      first = false;
    },
  };
}
// Grass for a grid of ground: thicker in drifts, thin between them. ok(x, z) says where it may grow, and lush(x, z) how well, 0 to 1.
export function meadowGrass({ heightAt, tint, ok, lush = () => 1, tip = '#ffffff', much = .24, tall = 1 }) {
  const leaf = new T.Color(tip);
  return (x, z, n, out) => { const drift = smooth(.28, .66, noise(x * .14 + 20, z * .14 + 5)), k = lush(x, z) * (.55 + .45 * drift); if (k < .05 || n > .2 + k * .85 || !ok(x, z)) return false; out.y = heightAt(x, z) - .02; out.size = tall * (.8 + n * .55) * (.75 + .7 * drift) * clamp(.35 + k); tint(x, z, out.colour).lerp(leaf, much * (.4 + n)); return true; };
}
// Small flowers in loose drifts, each drift in one of the colours
export function drifts({ heightAt, ok, colours, share = .5 }) {
  const list = colours.map(c => new T.Color(c));
  return (x, z, n, out) => { const w = noise(x * .11 + 71, z * .11 + 33); if (w < 1 - share || n > smooth(1 - share, 1 - share + .22, w) * .8 || !ok(x, z)) return false; out.y = heightAt(x, z) - .02; out.size = .6 + n * .5; out.colour.copy(list[Math.floor(noise(x * .06 + 9, z * .06 + 50) * 2.2 * list.length) % list.length]); return true; };
}
