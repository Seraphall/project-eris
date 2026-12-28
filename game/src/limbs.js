// Where ERIS's hands and feet are while it climbs. No rendering, so the tests can use it.
// Each of them holds one spot on the wall while the body moves on, then lets go and reaches ahead. The right hand and left foot go together,
// then the left hand and right foot, so two of the four always hold. That works the same way up, down, sideways, round a trunk and round a corner.
import { clamp, lerp, smooth } from './level.js';
const STRIDE = .33, ASIDE = .22, QUICK = .14, SLOW = .32;                    // metres the body moves during one step, less when going sideways so that the feet don't cross, and the shortest and longest time that takes
const STRAY = .025, SETTLE = .1, LOST = .5;                      // how far a limb may be from where it belongs: moving, at rest, and at all
// q: -1 is ERIS's right. y: height on the wall when hanging still. off: how far from the wall. arc: how far it comes off between two holds
const LIMBS = [
  { hand: true, q: -1, wide: .21, y: 1.07, off: .03, arc: .05, team: 0 }, { hand: true, q: 1, wide: .21, y: 1.07, off: .03, arc: .05, team: 1 },
  { hand: false, q: -1, wide: .15, y: .18, off: .02, arc: .09, team: 1 }, { hand: false, q: 1, wide: .15, y: .18, off: .02, arc: .09, team: 0 },
];
// A point on the held side of a solid, `along` metres from the grip, or on past the end of a side that is narrower than ERIS
function onWall(g, along, y, off) {
  if (g.s.type === 'cyl') { const a = Math.atan2(g.nz, g.nx) + along / g.s.r, r = g.s.r + off; return { x: g.s.x + Math.cos(a) * r, y, z: g.s.z + Math.sin(a) * r }; }
  return { x: g.x + g.nx * off - g.nz * along, y, z: g.z + g.nz * off + g.nx * along };
}
// Is there wall for the feet below an edge? A thin slab or the rim of an island has none, and the legs hang free.
export const footing = (g, y) => !!g.wall || g.s.y0 < y + .05 && !!(g.s.climb || g.s.grab);

export function makeLimbs() {
  let grip = null, limbs = [], last = null, up = 0, side = 0, turn = 1, sway = 0, kick = 0, leapt = false;
  return {
    // body: with a grip. y: the height ERIS is drawn at. Returns { spots: [right hand, left hand, right foot, left foot] on the wall, feet: whether the feet have a
    // wall, sway: -1 to 1 for which side the weight is on, up, side: speed on the wall, landed: whether a hand has just taken hold }
    step(body, y, dt) {
      const g = body.grip, from = grip; let landed = false;
      const belongs = (l, ahead = 0) => l.hand && (!g.wall || g.mount) ? onWall(g, l.q * .23 + side * ahead, g.top + .045, l.off) : onWall(g, l.q * l.wide + side * ahead, y + l.y + up * ahead, l.off);
      if (g !== from) { grip = g; up = side = sway = kick = 0; last = null; leapt = false; limbs = LIMBS.map(l => ({ ...l, at: belongs(l), out: 0, go: null })); }
      if (last && dt > 0) { const k = 1 - Math.exp(-dt * 45), dx = body.x - last.x, dz = body.z - last.z; up += (clamp((y - last.y) / dt, -2, 2) - up) * k; side += (clamp((dz * g.nx - dx * g.nz) / dt, -2, 2) - side) * k; }
      last = { x: body.x, y, z: body.z };
      const v = Math.hypot(up, side), time = clamp(lerp(STRIDE, ASIDE, Math.min(1, Math.abs(side) / Math.max(v, .01))) / Math.max(v, .01), QUICK, SLOW), start = l => { l.go = { from: { ...l.at }, t: 0, leap: false, share: 1 }; }, away = l => { const p = belongs(l); return Math.hypot(p.x - l.at.x, p.y - l.at.y, p.z - l.at.z); };
      const leap = !!g.lunge && g.lunge.t < .3; if (leap && !leapt) for (const l of limbs) { start(l); l.go.leap = true; } leapt = leap;
      if (!g.climb) {
        for (const l of limbs) if (!l.go && away(l) > LOST) start(l);
        if (!limbs.some(l => l.go)) {
          const need = t => Math.max(...limbs.filter(l => l.team === t).map(away)); if (Math.abs(side) > .15 && Math.max(need(0), need(1)) < .06) turn = side > 0 ? 0 : 1;       // sideways, the foot on that side goes first
          const pick = need(turn) > (v > .15 ? STRAY : SETTLE) ? turn : need(1 - turn) > (v > .15 ? STRAY : SETTLE) ? 1 - turn : -1;
          if (pick >= 0) { const first = need(1 - pick) < .06; turn = 1 - pick; for (const l of limbs) if (l.team === pick) { start(l); if (first && v > .15) l.go.share = .5; } }       // the first step from rest is half a step
        }
      }
      else for (const l of limbs) if (l.hand) { if (!l.go && away(l) > .04) start(l); if (l.go) l.go.share = .5; }       // climbing over: both hands to the edge at once
      for (const l of limbs) {
        if (!l.go) { l.out = 0; continue; }
        const sec = l.go.leap ? .3 : time * l.go.share; l.go.t = Math.min(1, l.go.t + dt / sec); const k = smooth(0, 1, l.go.t), to = belongs(l, l.go.leap ? 0 : sec * (1 - l.go.t) + time / 2), h = Math.sin(l.go.t * Math.PI);
        l.at = { x: lerp(l.go.from.x, to.x, k), y: lerp(l.go.from.y, to.y, k), z: lerp(l.go.from.z, to.z, k) }; l.out = h * (l.arc + (l.go.leap && !l.hand ? .06 : 0));
        if (l.go.t === 1) { l.go = null; landed ||= l.hand; }
      }
      // The weight goes over the foot that holds
      const free = limbs.find(l => l.go && !l.hand); sway += ((free && !leap ? -free.q : 0) - sway) * (1 - Math.exp(-dt * 11)); kick += v * dt;
      const swing = Math.sin(kick * 6.2) * clamp(v * 1.4, 0, 1), feet = footing(g, y);
      // Legs with nothing to stand on swing a little behind the hands
      const hang = l => onWall(g, l.q * .1 - side * .09, y + .08 + Math.max(0, l.q * swing) * .13, .22);
      return { spots: limbs.map(l => { const p = !l.hand && !feet ? hang(l) : l.at; return { x: p.x + g.nx * l.out, y: p.y, z: p.z + g.nz * l.out, held: !l.go }; }), feet, sway, up, side, leap: leap ? Math.sin(Math.PI * Math.min(1, g.lunge.t / .3)) : 0, landed };
    },
  };
}
