// The weather's rules: what the sky does next, and for how long. No rendering, so the tests can use it.
// kinds: { id: { when(now) } }, where when() says how likely a kind is right now, 0 for never. now is { health, night, gold }, plus whatever else a planet's kinds ask for.
export const FADE = 9, CLEAR = [80, 150], SPELL = [75, 125];       // seconds: to come and go, of clear sky in between, and of weather
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);

export function makeWeather(kinds, saved, random = Math.random) {
  const from = ([a, b]) => a + (b - a) * random(), s = plain(saved) ? saved : {}, known = Object.hasOwn(kinds, s.kind) ? s.kind : '', most = SPELL[1] + FADE;
  const w = {
    kind: known, last: Object.hasOwn(kinds, s.last) ? s.last : '', left: Number.isFinite(s.left) ? Math.min(CLEAR[1], Math.max(0, s.left)) : CLEAR[0], k: known ? 1 : 0,       // k: how strong it is, 0 to 1
    save: () => ({ kind: w.kind, last: w.last, left: Math.round(w.left) }),
    // Something else than last time, if there is a choice. eager: kinds that still have something new to show come more often.
    choose(now, eager = () => false) {
      const all = Object.keys(kinds).map(id => [id, Math.max(0, kinds[id].when(now)) * (eager(id) ? 2.5 : 1)]).filter(e => e[1] > 0), list = all.length > 1 ? all.filter(e => e[0] !== w.last) : all; let n = random() * list.reduce((a, e) => a + e[1], 0);
      for (const [id, share] of list) if ((n -= share) <= 0) return id; return list[0]?.[0] || '';
    },
    start(id, sec = from(SPELL)) { w.kind = w.last = id; w.left = Math.min(sec, most); },
    // Returns { start } or { end } when the weather turns
    step(dt, now, eager) {
      w.left -= dt; let turned = null;
      if (w.kind && kinds[w.kind].when(now) <= 0) w.left = Math.min(w.left, FADE);       // the world has changed under it
      if (w.kind) { w.k = w.left < FADE ? Math.max(0, Math.min(w.k, w.left / FADE)) : Math.min(1, w.k + dt / FADE); if (w.left <= 0) { turned = { end: w.kind }; w.kind = ''; w.k = 0; w.left = from(CLEAR); } }
      else if (w.left <= 0) { const id = w.choose(now, eager); if (id) { w.start(id); turned = { start: id }; } else w.left = CLEAR[0] / 2; }
      return turned;
    },
  };
  return w;
}
