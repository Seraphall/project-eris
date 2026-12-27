// The coast's sound puzzle. Every cove has a horn that calls a few notes over and over, and goes on until something answers.
// Around it stand answering stones, each tuned to one note. When the horn stops, its call rolls outward and the stones sound
// one by one, closest first. If they give the same notes back, the horn has its answer and falls quiet.
// Pure logic, no rendering. Notes count up from the lowest: 0 low, 1 middle, 2 high. DEEP is lower than any stone can go.
export const DEEP = 3, NOTES = 3, BEAT = .8;
// A cold stone can't be pushed on. Its note follows its warmth, from 0 to 1: low while it is cold, middle in the band, high once it is too hot. It cools by itself.
export const BAND = [.42, .72], BURST = .15, COOL = .032;                // how warm the middle note is, what one burst of the heat core adds, and what is lost every second
const LEAD = .5, GAP = .7, REST = 1.6, FADE = 2.4;       // seconds before the call, between call and answer, after the answer, and for a cove to go quiet

// coves: { id: { code: [notes], start: [notes] } }. A cove whose code has one more note than it has stones needs a singer for the last one. cold: which stone is the cold one, if there is one.
export function makeCalls(coves) {
  const ids = Object.keys(coves), clock = {};
  const w = {
    notes: {}, quiet: {}, loud: {}, singer: '', here: false, healed: false,       // singer: the animal that gives the deep note. here: is it in its place?
    // Where a cove is in its round: { call: which note the horn is on, answer: which stone is sounding, k: share of that beat, front: how many stones the call has reached }
    now: {}, right: {}, heat: {},       // heat: how warm the cold stone of a cove is
    get ready() { return !w.healed && ids.every(id => w.quiet[id]); },
    round: id => LEAD + coves[id].code.length * BEAT * 2 + GAP + REST,
    noteOf: (id, i) => w.notes[id][i] ?? (w.singer && w.here ? DEEP : null),
    isCold: (id, i) => coves[id].cold === i,
    warm(id) { if (w.quiet[id] || !(id in w.heat)) return null; w.heat[id] = Math.min(1, w.heat[id] + BURST); return temper(id); },
    tune(id, i) { if (w.quiet[id] || w.isCold(id, i)) return null; return w.notes[id][i] = (w.notes[id][i] + 1) % NOTES; },
    // The beacon has heard from every cove and waits for one more voice
    answer() { if (!w.ready) return false; w.healed = true; return true; },
    step(dt) {
      const events = [];
      for (const id of ids) {
        const { code } = coves[id], n = code.length, c = clock[id], was = c.t, end = LEAD + n * BEAT, back = end + GAP;
        const want = w.quiet[id] ? 0 : 1; w.loud[id] += Math.sign(want - w.loud[id]) * Math.min(Math.abs(want - w.loud[id]), dt / FADE);
        if (w.quiet[id]) { w.now[id] = { call: -1, answer: -1, k: 0, front: -1 }; continue; }
        c.t += dt; if (id in w.heat) { const { cold } = coves[id], old = w.notes[id][cold]; w.heat[id] = Math.max(0, w.heat[id] - COOL * dt); if (temper(id) !== old) events.push({ cooled: id, i: cold, note: w.notes[id][cold] }); }
        for (let i = 0; i < n; i++) {
          if (was < LEAD + i * BEAT && c.t >= LEAD + i * BEAT) { if (!i) w.right[id] = []; events.push({ call: id, i, note: code[i] }); }
          if (was < back + i * BEAT && c.t >= back + i * BEAT) { const note = w.noteOf(id, i); w.right[id][i] = note === code[i]; events.push({ answer: id, i, note, right: note === code[i] }); }
        }
        const at = (from) => { const b = Math.floor((c.t - from) / BEAT); return c.t >= from && b < n ? b : -1; }, call = at(LEAD), answer = at(back);
        w.now[id] = { call, answer, k: call >= 0 ? (c.t - LEAD) / BEAT - call : answer >= 0 ? (c.t - back) / BEAT - answer : 0, front: c.t < end ? -1 : (c.t - back) / BEAT };
        if (was < back + n * BEAT && c.t >= back + n * BEAT && w.right[id].length === n && w.right[id].every(Boolean)) { w.quiet[id] = true; events.push({ quiet: id }); if (w.ready) events.push({ ready: true }); }
        if (c.t >= w.round(id)) c.t -= w.round(id);
      }
      return events;
    },
    save: () => ({ notes: Object.fromEntries(ids.map(id => [id, [...w.notes[id]]])), quiet: { ...w.quiet }, singer: w.singer, healed: w.healed }),
    load(s) {
      ids.forEach((id, n) => {
        const { start } = coves[id], old = s?.notes?.[id]; w.notes[id] = start.map((v, i) => Number.isInteger(old?.[i]) && old[i] >= 0 && old[i] < NOTES ? old[i] : v);
        w.quiet[id] = !!s?.healed || !!s?.quiet?.[id]; if (coves[id].cold !== undefined) { w.heat[id] = w.quiet[id] ? (BAND[0] + BAND[1]) / 2 : 0; temper(id); } w.loud[id] = w.quiet[id] ? 0 : 1; w.right[id] = []; w.now[id] = { call: -1, answer: -1, k: 0, front: -1 }; clock[id] = { t: n * 1.7 };
      });
      w.singer = typeof s?.singer === 'string' ? s.singer : ''; w.healed = !!s?.healed;
    },
  };
  const temper = id => { const k = w.heat[id]; return w.notes[id][coves[id].cold] = k < BAND[0] ? 0 : k < BAND[1] ? 1 : 2; };
  w.load(); return w;
}
