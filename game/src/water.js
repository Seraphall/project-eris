// The meadow's water: a spring feeds stone channels, gates choose where it goes, and pumps empty the ponds for as long as
// water turns the turbine that powers them. Pure logic, no rendering.
const FLOW = 5.5;                       // metres of channel the water front covers per second
const FILL = 1 / 14, PUMP = 1 / 6;      // share of a pond gained or lost per second

// channels: { id, from, side, to, length, block? }. `from` is 'spring' or a gate, `side` the gate position that feeds it.
// `cleared` is 0 while the slab blocks the south channel, then 1 or -1 for the side it was pushed to.
export function makeWater(channels) {
  const run = Object.fromEntries(channels.map(c => [c.id, { head: 0, tail: 0 }]));
  const w = {
    gates: { a: 0, b: 0, c: 0 }, ponds: { east: 0, west: 0, south: 0 }, full: { east: false, west: false, south: false }, cleared: 0, power: 1, healed: false, run,
    arrives: id => run[id].head >= 1 && run[id].tail <= 0,
    // Does water reach this gate?
    fed: gate => channels.some(c => c.to === gate && w.arrives(c.id)),
    turn(gate) { w.gates[gate] = 1 - w.gates[gate]; },
    step(dt) {
      for (const c of channels) {
        const r = run[c.id], on = c.from === 'spring' || w.fed(c.from) && w.gates[c.from] === c.side, d = FLOW * dt / c.length, end = c.block && !w.cleared ? c.block : 1;
        if (on) { r.tail = 0; r.head = Math.min(end, r.head + d); }
        else if (r.head > 0) { r.tail += d; if (r.tail >= r.head) r.head = r.tail = 0; }
      }
      const spin = channels.some(c => c.to === 'turbine' && w.arrives(c.id)) ? 1 : 0;
      w.power += Math.sign(spin - w.power) * Math.min(Math.abs(spin - w.power), dt / 2.5);
      const events = [];
      for (const p in w.ponds) {
        const gain = channels.some(c => c.to === p && w.arrives(c.id)) ? FILL : 0;
        w.ponds[p] = Math.min(1, Math.max(0, w.ponds[p] + (gain - PUMP * w.power) * dt));
        const f = w.full[p] ? w.ponds[p] > .7 : w.ponds[p] >= 1; if (f !== w.full[p]) { w.full[p] = f; events.push({ pond: p, full: f }); }
      }
      if (!w.healed && Object.values(w.full).every(Boolean)) { w.healed = true; events.push({ healed: true }); }
      return events;
    },
    save: () => ({ gates: { ...w.gates }, ponds: { ...w.ponds }, cleared: w.cleared, healed: w.healed }),
    load(s) {
      for (const g in w.gates) w.gates[g] = s?.gates?.[g] ? 1 : 0;
      for (const p in w.ponds) { w.ponds[p] = Math.min(1, Math.max(0, +s?.ponds?.[p] || 0)); w.full[p] = w.ponds[p] >= 1; }
      w.cleared = s?.cleared === -1 ? -1 : s?.cleared ? 1 : 0; w.healed = !!s?.healed; w.power = w.gates.a ? 0 : 1;
      const levels = { ...w.ponds }, full = { ...w.full }, healed = w.healed;       // run the channels until they settle, without touching the ponds
      for (let i = 0; i < 400; i++) w.step(.1);
      Object.assign(w.ponds, levels); Object.assign(w.full, full); w.healed = healed;
    },
  };
  return w;
}
