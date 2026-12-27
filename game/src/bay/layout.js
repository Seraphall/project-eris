import { lerp, random } from '../level.js';
import { covers } from '../physics.js';

const PI = Math.PI;

// Where the mounds and the hurt animal are. Worked out from the land, the same way every time, so nothing has to be placed by hand and a save only needs the numbers. The bundles are in bundles.js.
// water(x, z): how high the water stands there.
export function layOut(place, water = () => -99) {
  const { base, dome, heightAt: height, solids, edge = 43 } = place, dry = (x, z) => water(x, z) < height(x, z), rnd = random(1207), out = { mounds: [], patient: null }, far = Math.min(edge, 42);
  // Nothing lies at the bottom of a well or a gorge
  const inWay = (x, z, pad) => solids.some(s => (!s.off || s.kind === 'station') && covers({ ...s, off: false }, x, z, pad)), flat = (x, z) => { const y = height(x, z); return y > -40 && [[.8, 0], [-.8, 0], [0, .8], [0, -.8]].every(([p, q]) => Math.abs(height(x + p, z + q) - y) < .4); };
  const ok = (x, z, pad = .6) => flat(x, z) && height(x, z) > base.y - 8 && dry(x, z) && !inWay(x, z, pad) && Math.hypot(x - base.x, z - base.z) > 8 && (!dome || Math.hypot(x - dome.x, z - dome.z) > dome.r + 2);
  // Can ERIS simply walk there from the base? It sets out from the open side, away from the buildings
  const walks = (x, z) => { const x0 = base.x, z0 = base.z + 3.4, d = Math.hypot(x - x0, z - z0); for (let k = .4, y = height(x0, z0); k < d; k += .4) { const X = lerp(x0, x, k / d), Z = lerp(z0, z, k / d), Y = height(X, Z); if (Math.abs(Y - y) > .3 || !dry(X, Z) || inWay(X, Z, .3)) return false; y = Y; } return true; };
  for (let i = 0; i < 1500 && !out.patient; i++) { const a = rnd() * 2 * PI, r = 9 + rnd() * (6 + i * .01), x = base.x + Math.cos(a) * r, z = base.z + Math.sin(a) * r; if (ok(x, z, 1) && height(x, z) > base.y - 1 && walks(x, z)) out.patient = { x, y: height(x, z), z }; }
  for (let i = 0; i < 1500 && out.mounds.length < 6; i++) { const near = out.mounds.length < 2, a = rnd() * 2 * PI, r = near ? 9 + rnd() * 9 : Math.sqrt(rnd()) * far, x = (near ? base.x : 0) + Math.cos(a) * r, z = (near ? base.z : 0) + Math.sin(a) * r; if (ok(x, z) && (!near || walks(x, z)) && [out.patient, ...out.mounds].every(p => !p || Math.hypot(p.x - x, p.z - z) > 7)) out.mounds.push({ x, y: height(x, z), z }); }
  return out;
}
