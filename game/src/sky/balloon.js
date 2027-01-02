// The balloon over the harbour. It lifts the one ballast stone that is too heavy to push. Hot air takes it up, cooling air lets it down, and
// the wind blows a different way at every height, so height is what steers it. Let down over its socket, the stone slips in. Pure logic, no rendering.
export const TOP = 9.2, HEAT = .22, REACH = 1.2;                  // metres it can rise, how much air one go warms or lets out, and how close to the socket the stone has to come down
const COOL = .034, UP = 1.5, DOWN = 1.15;                        // how much warmth goes every second, and metres a second
// from, to: heights of a layer of wind, in metres. v: where it blows, in metres a second
export const LAYERS = [{ from: .8, to: 3.4, v: [.75, 0] }, { from: 3.4, to: 6.2, v: [0, -.85] }, { from: 6.2, to: 99, v: [-.8, .42] }];
export function windAt(h) { let x = 0, z = 0; for (const l of LAYERS) { const k = Math.max(0, Math.min(1, (h - l.from) / .5 + .5)) * Math.max(0, Math.min(1, (l.to - h) / .5 + .5)); x += l.v[0] * k; z += l.v[1] * k; } return [x, z]; }

export const layerAt = h => LAYERS.findIndex(l => h <= l.to);     // which wind a height belongs to. Below the lowest there is none, which counts as the lowest

// area: { x0, x1, z0, z1 }, as far as its rope lets it go. start, goal: { x, z }
export function makeBalloon(area, start, goal) {
  const b = {
    x: start.x, z: start.z, h: 0, warm: 0, set: false, dx: 0, dz: 0, dh: 0,       // h: how high the stone hangs over the floor. dx, dz, dh: how far it went in the last step
    heat() { if (b.set) return false; b.warm = Math.min(1, b.warm + HEAT); return true; },
    vent() { if (b.set || !b.warm) return false; b.warm = Math.max(0, b.warm - HEAT); return true; },
    get over() { return Math.hypot(b.x - goal.x, b.z - goal.z) < REACH; },
    step(dt) {
      b.dx = b.dz = b.dh = 0; if (b.set) return ''; const was = b.h, x = b.x, z = b.z; b.warm = Math.max(0, b.warm - COOL * dt);
      const want = b.warm < .06 ? 0 : b.warm * TOP; b.h = Math.max(0, b.h + Math.max(-DOWN, Math.min(UP, (want - b.h) * .9 - (want ? 0 : .15))) * dt); const [vx, vz] = windAt(b.h);
      b.x = Math.max(area.x0, Math.min(area.x1, b.x + vx * dt)); b.z = Math.max(area.z0, Math.min(area.z1, b.z + vz * dt)); b.dx = b.x - x; b.dz = b.z - z; b.dh = b.h - was;
      if (was > 0 && !b.h) { if (!b.over) return 'down'; b.dx += goal.x - b.x; b.dz += goal.z - b.z; b.land(); return 'set'; } return !was && b.h ? 'up' : '';
    },
    // Where it goes if nobody warms or cools it from here on: path, a list of [x, z, h], the place where it comes down, and whether that is the socket. null while it stays on the ground
    forecast(dt = .1) {
      if (b.set || !b.h && b.warm < .07) return null; const f = makeBalloon(area, start, goal), path = [[b.x, b.z, b.h]]; Object.assign(f, { x: b.x, z: b.z, h: b.h, warm: b.warm });
      for (let i = 0; i < 900; i++) { if (['down', 'set'].includes(f.step(dt))) break; path.push([f.x, f.z, f.h]); } return { path, x: f.x, z: f.z, set: f.set };
    },
    land() { b.set = true; b.x = goal.x; b.z = goal.z; b.h = b.warm = 0; },
    save: () => ({ x: b.x, z: b.z }),
    load(s) { const ok = v => typeof v === 'number' && isFinite(v); b.set = false; b.h = b.warm = 0; [b.x, b.z] = ok(s?.x) && ok(s?.z) ? [Math.max(area.x0, Math.min(area.x1, s.x)), Math.max(area.z0, Math.min(area.z1, s.z))] : [start.x, start.z]; },
  };
  return b;
}
