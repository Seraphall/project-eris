// The dangers of the land on five worlds (Sedgemere's thin ground is in thin.js): where they are and when they hurt. Each gives a sign first, and all of them can be
// waited out or walked around. No rendering; hazards-view.js draws them and nature.js runs them.
// step(dt, now) returns what happened: { sign: i, at } a warning, { go: i, at } it lets loose, { hit: { costs, x, z, shove, up }, at } and ERIS was in the way.
// now: { x, y, z, vx, vz: ERIS. safe: nothing may hurt it, as in a film. height(x, z), sea(x, z): the ground and the water }
const far = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), away = (p, now) => { const x = now.x - p.x, z = now.z - p.z, d = Math.hypot(x, z); return d < .05 ? { x: 0, z: 1 } : { x: x / d, z: z / d }; };
const strike = (p, now, costs, shove, up) => ({ hit: { costs, ...away(p, now), shove, up }, at: p });

// --- Gloamwold: stingbells. They hear anything that runs, and lash out at it. Whoever walks is left alone.
export const BEDS = [{ x: -8, z: -19 }, { x: 16.3, z: 5.8 }, { x: 5.5, z: -27.5 }], STING = { run: 3, reach: 1.7, snap: .38, rest: 4, costs: 8 };
export const BELLS = BEDS.flatMap((b, i) => [...Array(9)].map((_, j) => { const a = j * 2.4 + i, r = .5 + Math.sqrt(j / 9) * 3; return { x: b.x + Math.cos(a) * r, z: b.z + Math.sin(a) * r, size: .85 + (j * 37 % 10) * .04, turn: a * 3 }; }));
export function makeStings() {
  const s = { list: BELLS, t: BELLS.map(() => 0), sore: 0,       // t: 0 waiting, up to 1 drawing back, over 1 spent
    step(dt, now) {
      const out = [], noise = Math.hypot(now.vx, now.vz); s.sore -= dt;
      BELLS.forEach((b, i) => {
        const d = far(b, now), level = Math.abs(now.y - now.height(b.x, b.z)) < 1.2; if (!s.t[i]) { if (!now.safe && level && d < STING.reach && noise > STING.run) { s.t[i] = 1e-6; out.push({ sign: i, at: b }); } return; }
        if (s.t[i] < 1) { if ((s.t[i] += dt / STING.snap) < 1) return; s.t[i] = 1; out.push({ go: i, at: b }); if (!now.safe && level && d < STING.reach + .15 && s.sore <= 0) { s.sore = .7; out.push(strike(b, now, STING.costs, 2.5, 1.5)); } }
        else if ((s.t[i] += dt / STING.rest) >= 2) s.t[i] = 0;
      }); return out;
    } };
  return s;
}

// --- Stillsound: big waves that roll over the way out to the beacon. A tall rock breaks them, and it is dry on the far side of one.
// It stays where there is sea on both sides, and ends before the beach. skirt: how much further it runs out at each end, too low to hurt
export const REEF = { z0: -34.5, z1: -24, skirt: 3, from: -10, to: 9 }, WAVE = { calm: 5.5, sign: 2.4, roll: 1.7, costs: 18, tall: 2.6 };
const line = z => z > -22 ? 8 + (z + 13) / -9 * 2.5 : z > -31 ? 10.5 - (z + 22) / -9 * 2 : 8.5 + (z + 31) / -9 * .5;       // the middle of the spit, see SPIT in coast/level.js
export const BREAKERS = [-26.2, -31.2].map(z => ({ x: line(z) - 1.35, z, r: .72, tall: 2.3 }));
export const lee = (x, z) => BREAKERS.some(b => x > b.x && x < b.x + 2.7 && Math.abs(z - b.z) < 1.05);
export const reefLine = line;
export function makeWaves() {
  const s = { t: 0, at: null, sign: 0, k: 0,       // at: how far the wave has come, from the middle of the spit, or null. sign: 0 to 1 while the sea draws back
    step(dt, now) {
      const mid = { x: 9, z: (REEF.z0 + REEF.z1) / 2 }, out = []; if (far(mid, now) > 30 && s.at === null) { s.t = 0; s.sign = 0; return out; }
      const was = s.t, { calm, sign, roll } = WAVE; s.t += dt; if (was < calm && s.t >= calm) out.push({ sign: 0, at: mid }); s.sign = Math.min(1, Math.max(0, (s.t - calm) / sign)); if (s.t < calm + sign) return out;
      if (s.at === null) { s.at = REEF.from; s.wet = false; out.push({ go: 0, at: mid }); }
      const k = s.k = (s.t - calm - sign) / roll, before = s.at; s.at = REEF.from + (REEF.to - REEF.from) * k; const u = now.x - line(now.z);
      if (!now.safe && !s.wet && now.z > REEF.z0 && now.z < REEF.z1 && u >= before - .3 && u < s.at + .3 && now.y < WAVE.tall && !lee(now.x, now.z)) { s.wet = true; out.push({ hit: { costs: WAVE.costs, x: 1, z: 0, shove: 4.5, up: 2.6 }, at: now }); }
      if (k >= 1) { s.t = 0; s.at = null; s.sign = 0; s.k = 0; } return out;
    } };
  return s;
}

// --- Hoarfell: steam vents. Beside one it is warm enough to stand in a draft. On top of one, when it blows, it isn't.
export const VENTS = [{ x: -24.5, z: -19.5 }, { x: -17.5, z: -22.5 }, { x: -3.5, z: -21.5 }, { x: 35.5, z: -17 }], VENT = { quiet: 3.8, sign: 1.3, blast: 1.7, r: 1.15, warm: 3.2, costs: 16 };
export const warmAt = (x, z) => VENTS.some(v => Math.hypot(x - v.x, z - v.z) < VENT.warm);
export function makeVents() {
  const all = VENT.quiet + VENT.sign + VENT.blast, s = { list: VENTS, t: VENTS.map((_, i) => i * 1.7 % VENT.quiet), done: VENTS.map(() => false),
    // How hard one is blowing: under 1 it only steams
    power: i => { const t = s.t[i]; return t < VENT.quiet ? .15 : t < VENT.quiet + VENT.sign ? .15 + .35 * (t - VENT.quiet) / VENT.sign : 1; },
    step(dt, now) {
      const out = []; VENTS.forEach((v, i) => {
        const was = s.t[i], { quiet, sign } = VENT; s.t[i] = (was + dt) % all; if (was < quiet && s.t[i] >= quiet) out.push({ sign: i, at: v }); if (was < quiet + sign && s.t[i] >= quiet + sign) { s.done[i] = false; out.push({ go: i, at: v }); }
        if (s.t[i] >= quiet + sign && !s.done[i] && !now.safe && far(v, now) < VENT.r && now.y - now.height(v.x, v.z) < 3) { s.done[i] = true; out.push(strike(v, now, VENT.costs, 4.5, 6)); }
      }); return out;
    } };
  return s;
}

// --- Driftholm: lightning. In a charged spot the ground glows under ERIS before it strikes there. An old rod takes every bolt that comes down near it.
export const STORMS = [{ x: 28, z: -4, r: 5, rod: [25, -7] }, { x: -8.6, z: -25.4, r: 4, rod: [-10.4, -23] }, { x: -26.2, z: -8.6, r: 3.6, rod: [-24.2, -10] }].map(s => ({ ...s, rod: { x: s.rod[0], z: s.rod[1] } })), BOLT = { wait: 2.6, sign: 1.5, r: 1.35, draws: 2.3, costs: 22 };
export function makeBolts() {
  const s = { t: 0, spot: null, rod: -1, flash: 0, last: null,       // spot: where the ground glows. rod: the one that takes it. last: where it struck
    step(dt, now) {
      const out = [], i = STORMS.findIndex(q => far(q, now) < q.r); s.flash = Math.max(0, s.flash - dt * 3.5);
      if (!s.spot) { if (i < 0 || now.safe) { s.t = Math.max(0, s.t - dt); return out; } if ((s.t += dt) < BOLT.wait) return out; const { rod } = STORMS[i], near = far(rod, now) < BOLT.draws; s.t = 0; s.rod = near ? i : -1; s.spot = near ? { ...rod } : { x: now.x, z: now.z }; s.spot.y = now.height(s.spot.x, s.spot.z); out.push({ sign: i, at: s.spot }); return out; }
      if ((s.t += dt) < BOLT.sign) return out; const { spot } = s; s.t = 0; s.spot = null; s.last = { ...spot, rod: s.rod }; s.flash = 1; out.push({ go: s.rod, at: spot });
      if (s.rod < 0 && !now.safe && far(spot, now) < BOLT.r && Math.abs(now.y - spot.y) < 3) out.push(strike(spot, now, BOLT.costs, 5, 3)); return out;
    } };
  return s;
}

// --- Fathomstead: torn cables. They spark in turns. Under water the whole pool around one is live while it does, and on dry stone only the end is.
export const CABLES = [{ x: 29.5, z: 30, r: 2.6, turn: 2.4 }, { x: -27.5, z: 32, r: 2.6, turn: .7 }, { x: -18.5, z: 17.5, r: 2.3, turn: 4 }, { x: -24.5, z: -2, r: 2.3, turn: 5.2 }], SPARK = { dark: 2.8, sign: .8, on: 1.5, dry: .85, costs: 14 };
export function makeCables() {
  const all = SPARK.dark + SPARK.sign + SPARK.on, s = { list: CABLES, t: CABLES.map((_, i) => i * 1.3 % SPARK.dark), sore: 0,
    // 0 dark, below 1 flickering, 1 live
    power: i => { const t = s.t[i]; return t < SPARK.dark ? 0 : t < SPARK.dark + SPARK.sign ? .1 + .4 * (t - SPARK.dark) / SPARK.sign : 1; },
    step(dt, now) {
      const out = []; s.sore -= dt; CABLES.forEach((c, i) => {
        const was = s.t[i], { dark, sign } = SPARK; s.t[i] = (was + dt) % all; if (was < dark && s.t[i] >= dark) out.push({ sign: i, at: c }); if (was < dark + sign && s.t[i] >= dark + sign) out.push({ go: i, at: c }); if (s.power(i) < 1 || now.safe || s.sore > 0) return;
        const y = now.height(c.x, c.z), sea = now.sea(c.x, c.z), wet = sea > y + .1; if (far(c, now) < (wet ? c.r : SPARK.dry) && now.y < (wet ? sea + .05 : y + 1)) { s.sore = 1; out.push(strike(c, now, SPARK.costs, 4, 2)); }
      }); return out;
    } };
  return s;
}

export const HAZARDS = { forest: makeStings, coast: makeWaves, ice: makeVents, sky: makeBolts, city: makeCables };
// What stands there and can be bumped into
const post = (kind, p, r, y, tall, o) => ({ type: 'cyl', kind, x: p.x, z: p.z, r, y0: y - .6, y1: y + tall, ...o }), stump = c => ({ x: c.x + Math.sin(c.turn) * 1.1, z: c.z + Math.cos(c.turn) * 1.1 });
export const stumpOf = stump;
export const hazardSolids = (id, height) => id === 'coast' ? BREAKERS.map(b => post('breaker', b, b.r, height(b.x, b.z), b.tall)) : id === 'sky' ? STORMS.map(s => post('rod', s.rod, .2, height(s.rod.x, s.rod.z), 4.4)) : id === 'city' ? CABLES.map(c => { const p = stump(c); return post('cablepost', p, .22, height(p.x, p.z), 1.9); }) : [];
// Is a spot clear of them? For keeping trees, rocks and plants out.
const ROOM = { forest: BEDS.map(b => ({ ...b, r: 3.9 })), coast: BREAKERS.map(b => ({ ...b, r: 1.2 })), ice: VENTS.map(v => ({ ...v, r: 1.9 })), sky: STORMS.flatMap(s => [{ ...s.rod, r: .7 }]), city: CABLES.map(c => ({ ...c, r: 1.8 })) };
export const offHazard = (id, x, z) => !ROOM[id] || ROOM[id].every(p => Math.hypot(x - p.x, z - p.z) > p.r);
