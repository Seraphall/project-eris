// Animals that stand their ground where others would run. They warn first, then shove, and never chase. A treat wins them over, and a calming partner
// gives ERIS more room. No rendering; how one moves is `fierce` in nature/wild.js, and which animals do it is set in nature/worlds.js.
export const KINDS = {
  // near: how close ERIS may come at any pace, and loud: how close at a run (noise is ERIS's speed in m/s, and over `run` counts as running).
  // warn: seconds of warning before it strikes. lunge: how far it goes to strike. hits: how close ERIS has to be at the end of that. costs: battery
  ridgeclaw: { near: 3.8, loud: 8, run: 3.6, warn: 1.7, lunge: 3.2, hits: 1.7, costs: 22, shove: 6.5 },
  rootboar: { near: 1.7, loud: 9.5, run: 2.6, warn: 1.5, lunge: 4.6, hits: 1.8, costs: 24, shove: 7.5 },          // it hardly sees, and hears everything
  galewarden: { near: 5.2, loud: 5.2, run: 9, warn: 2.1, lunge: 3.4, hits: 1.6, costs: 18, shove: 6 },             // any step toward the nest, at any pace
  rimehorn: { near: 3.2, loud: 7.5, run: 3.6, warn: 1.9, lunge: 5, hits: 1.8, costs: 25, shove: 8.5 },
  thunderhare: { near: 2.4, loud: 6.5, run: 3.2, warn: 1.1, lunge: 3.4, hits: 1.4, costs: 16, shove: 5 },
  gateclaw: { near: 3.4, loud: 6, run: 3.6, warn: 2.4, lunge: 2.6, hits: 2, costs: 28, shove: 7 },                 // slow, and it hits the hardest
};
export const STRIKE = .42, REST = 2.4, CALMED = { near: .6, warn: 2 };       // seconds a strike takes and how long it catches its breath after; what a calming partner does: `near` times the distance, `warn` times the wait
// kind: one of KINDS. rage goes from 0 to 1, and a strike follows at 1.
export function makeRage(kind) {
  const s = {
    mode: 'calm', rage: 0, t: 0,
    // d: metres to ERIS. noise: its speed. hush: a calming partner is with it. fed: it has been offered something, or is a friend. can: false while there is nobody to strike, as when ERIS is shut down.
    // Returns 'warn' when it starts to threaten, 'strike' when it lunges, 'land' at the end of the lunge, 'calm' when it lets it go, or ''.
    step(dt, { d, noise = 0, hush = false, fed = false, can = true }) {
      if (fed || !can) { const was = s.mode; s.mode = 'calm'; s.rage = Math.max(0, s.rage - dt * 2.5); return was === 'calm' ? '' : 'calm'; }
      if (s.mode === 'strike') { if ((s.t += dt) < STRIKE) return ''; s.mode = 'rest'; s.t = 0; return 'land'; }
      if (s.mode === 'rest') { s.rage = Math.max(.3, s.rage - dt * .5); if ((s.t += dt) < REST) return ''; s.mode = 'warn'; return ''; }
      const near = kind.near * (hush ? CALMED.near : 1), upset = d < near || !hush && noise > kind.run && d < kind.loud, held = s.mode === 'warn' && d < near + 1.2;
      if (s.mode === 'calm') { s.rage = Math.max(0, s.rage - dt); if (!upset) return ''; s.mode = 'warn'; return 'warn'; }
      if (!upset && !held) { s.rage = Math.max(0, s.rage - dt * .6); if (s.rage > 0) return ''; s.mode = 'calm'; return 'calm'; }
      if (upset) s.rage = Math.min(1, s.rage + dt / kind.warn / (hush ? CALMED.warn : 1));
      if (s.rage < 1 || d > kind.lunge + kind.hits * .6) return '';       // out of reach: it goes on threatening, and stays where it is
      s.mode = 'strike'; s.t = 0; return 'strike';
    },
  };
  return s;
}
