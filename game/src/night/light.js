// The forest's light puzzle. The moonwell makes a beam, mirrors pass it on, and a dawn eye that sees it takes it for
// morning and puts its lamps to sleep. Lamplight drowns the beam, so it only crosses a grove that is already dark.
// One beam goes one way, until a prism in the middle mirror splits it. Pure logic, no rendering.
const SPEED = 26, FADE = 1.6, DIM = .3, FOLD = 3.6;       // metres a beam grows each second, seconds for lamps to change, how dark a grove has to be to let a beam through, and seconds for the tower to fold

export function makeLight({ mirrors, eyes, behind, well }) {
  let grown = {};        // how far each beam has got, 0 to 1
  const w = {
    open: false, turn: { m1: 0, m2: 0, m3: 0, m4: 0 }, raised: false, have: false, prism: false, healed: false,       // raised: the tower under the eastern mirror is folding, or has folded. have: ERIS carries the prism
    fold: 0, flown: false,       // how far the tower has folded, and whether the flock that sleeps on the western eye is off it (see flock.js)
    lit: Object.fromEntries(Object.keys(eyes).map(k => [k, 1])), sees: {}, beams: [], reached: {},
    dark: k => w.lit[k] <= .02,
    // Is there any reason not to turn this mirror? The middle one is held by glarevine while its grove is lit.
    stuck: m => m === 'm2' ? w.prism || w.lit.near > DIM : m === 'm4' ? w.fold < 1 : false,
    click(m) { if (!w.stuck(m)) w.turn[m] = (w.turn[m] + 1) % mirrors[m].stops.length; },
    step(dt) {
      const next = {}, sees = {}, reached = {}; w.beams = []; if (w.raised) w.fold = Math.min(1, w.fold + dt / FOLD);
      const cast = (key, a, b, through) => {      // returns true once the beam arrives
        const held = through && w.lit[through] > DIM, len = Math.hypot(b.x - a.x, b.z - a.z), k = next[key] = held ? Math.min(.3, (grown[key] || 0) + dt * .5) : Math.min(1, (grown[key] || 0) + dt * SPEED / len);
        w.beams.push({ key, a, b, k, held: !!held }); return k >= 1;
      };
      const arrive = b => { if (b.eye) { if (b.eye === 'west' && !w.flown) return; sees[b.eye] = true; if (cast(`through-${b.eye}`, eyes[b.eye], behind[b.eye], b.eye)) arrive(behind[b.eye]); } else if (b.mirror) shine(b.mirror); };
      const shine = m => {
        if (reached[m]) return; reached[m] = true; if (m === 'm4' && w.fold < 1) return; const d = mirrors[m];
        for (const i of m === 'm2' && w.prism ? d.split : [w.turn[m]]) if (cast(`${m}-${i}`, d, d.stops[i])) arrive(d.stops[i]);
      };
      if (w.open && cast('well', well, mirrors.m1)) shine('m1');
      grown = next; w.reached = reached;
      const events = []; for (const k in w.lit) {
        if (!!sees[k] !== !!w.sees[k] && !w.healed) events.push({ eye: k, sees: !!sees[k] });
        const was = w.dark(k), want = w.healed || sees[k] ? 0 : 1; w.lit[k] += Math.sign(want - w.lit[k]) * Math.min(Math.abs(want - w.lit[k]), dt / FADE); if (w.dark(k) && !was) { w.lit[k] = 0; events.push({ grove: k }); }
      }
      w.sees = sees;
      if (!w.healed && Object.keys(w.lit).every(w.dark)) { w.healed = true; events.push({ healed: true }); }
      return events;
    },
    save: () => ({ open: w.open, turn: { ...w.turn }, raised: w.raised, have: w.have, prism: w.prism, healed: w.healed, lit: { ...w.lit } }),
    load(s) {
      for (const k of ['open', 'raised', 'have', 'prism', 'healed']) w[k] = !!s?.[k]; if (w.prism) w.have = false; w.fold = w.raised ? 1 : 0;
      for (const m in w.turn) { const n = s?.turn?.[m]; w.turn[m] = Number.isInteger(n) && n >= 0 && n < mirrors[m].stops.length ? n : 0; }
      const healed = w.healed; for (let i = 0; i < 300; i++) w.step(.1); if (!healed) w.healed = Object.keys(w.lit).every(w.dark);
    },
  };
  return w;
}
