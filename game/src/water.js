// The meadow's water: a spring feeds stone channels, gates choose where it goes, and pumps empty the ponds for as long as
// water turns the turbine that powers them. The east pond has a channel. The south pond gets its water through a buried pipe with
// four valves, and the west pond has a spring of its own that rocks have closed. Pure logic, no rendering.
const FLOW = 5.5;                       // metres of channel the water front covers per second
const FILL = 1 / 14, PUMP = 1 / 6;      // share of a pond gained or lost per second

// The valves along the pipe, 0 shut and 1 open: how they are found, and how they have to be. The two in the middle stand on side pipes that leak away.
export const FOUND = [0, 1, 0, 0], RIGHT = [1, 0, 0, 1];
// channels: { id, from, side, to, length }. `from` is 'spring' or a gate, `side` the gate position that feeds it.
// pipe: { length, stops: how far along it each valve is, from 0 to 1 }
export function makeWater(channels, pipe) {
  const run = Object.fromEntries(channels.map(c => [c.id, { head: 0, tail: 0 }]));
  const w = {
    gates: { a: 0, b: 0 }, ponds: { east: 0, west: 0, south: 0 }, full: { east: false, west: false, south: false }, power: 1, healed: false, run,
    spring: false, valves: [...FOUND], pipe: 0, leak: -1,       // spring: is the west pond's spring open? pipe: how far the water has come, 0 to 1. leak: the valve that lets it run off
    arrives: id => run[id].head >= 1 && run[id].tail <= 0,
    // Does water reach this gate?
    fed: gate => channels.some(c => c.to === gate && w.arrives(c.id)),
    turn(gate) { w.gates[gate] = 1 - w.gates[gate]; },
    valve(i) { w.valves[i] = 1 - w.valves[i]; },
    // Does water run into this pond?
    fills: p => p === 'west' ? w.spring : p === 'south' ? w.pipe >= 1 : channels.some(c => c.to === p && w.arrives(c.id)),
    step(dt) {
      for (const c of channels) {
        const r = run[c.id], on = c.from === 'spring' || w.fed(c.from) && w.gates[c.from] === c.side, d = FLOW * dt / c.length;
        if (on) { r.tail = 0; r.head = Math.min(1, r.head + d); }
        else if (r.head > 0) { r.tail += d; if (r.tail >= r.head) r.head = r.tail = 0; }
      }
      // Water in the pipe gets as far as the first valve that stands wrong
      const wrong = w.valves.findIndex((v, i) => v !== RIGHT[i]), to = !w.fed('tank') ? 0 : wrong < 0 ? 1 : pipe.stops[wrong], d = FLOW * dt / pipe.length; w.pipe += Math.max(-d * 3, Math.min(d, to - w.pipe)); w.leak = wrong >= 0 && RIGHT[wrong] === 0 && to > 0 && w.pipe >= to ? wrong : -1;
      const spin = channels.some(c => c.to === 'turbine' && w.arrives(c.id)) ? 1 : 0;
      w.power += Math.sign(spin - w.power) * Math.min(Math.abs(spin - w.power), dt / 2.5);
      const events = [];
      for (const p in w.ponds) {
        const gain = w.fills(p) ? FILL : 0;
        w.ponds[p] = Math.min(1, Math.max(0, w.ponds[p] + (gain - PUMP * w.power) * dt));
        const f = w.full[p] ? w.ponds[p] > .7 : w.ponds[p] >= 1; if (f !== w.full[p]) { w.full[p] = f; events.push({ pond: p, full: f }); }
      }
      if (!w.healed && Object.values(w.full).every(Boolean)) { w.healed = true; events.push({ healed: true }); }
      return events;
    },
    save: () => ({ gates: { ...w.gates }, ponds: { ...w.ponds }, spring: w.spring, valves: [...w.valves], healed: w.healed, full: { ...w.full } }),
    load(s) {
      for (const g in w.gates) w.gates[g] = s?.gates?.[g] ? 1 : 0;
      for (const p in w.ponds) { w.ponds[p] = Math.min(1, Math.max(0, +s?.ponds?.[p] || 0)); w.full[p] = w.ponds[p] >= 1 || w.ponds[p] > .7 && s?.full?.[p] !== false; }       // a full pond that has lost a little is still full. Older saves don't say, so there it counts from the same level.
      w.healed = !!s?.healed;
      // In a save from before the spring and the valves, a pond that was full, or a healed meadow, has them solved
      w.spring = w.healed || !!(s?.spring ?? w.full.west); w.valves = w.healed || !Array.isArray(s?.valves) && w.full.south ? [...RIGHT] : FOUND.map((v, i) => s?.valves?.[i] === 0 || s?.valves?.[i] === 1 ? s.valves[i] : v); w.pipe = 0; w.power = w.gates.a ? 0 : 1;
      const levels = { ...w.ponds }, full = { ...w.full }, healed = w.healed;       // run the channels until they settle, without touching the ponds
      for (let i = 0; i < 400; i++) w.step(.1);
      Object.assign(w.ponds, levels); Object.assign(w.full, full); w.healed = healed;
    },
  };
  return w;
}
