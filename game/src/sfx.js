// Every sound in the game, made from oscillators and noise, so there are no audio files to load.
// Each effect gets a small kit: tone() for pitched sounds, hiss() for noise, grains() for crackles and rnd() for variation.
// Times are seconds, frequencies Hz. A frequency can be a list, which is glided through over the length of the sound.
import { BEAT } from './hearing.js';

export function makeKit(ctx, noise) {
  const glide = (param, f, t, len) => { const list = Array.isArray(f) ? f : [f]; param.setValueAtTime(list[0], t); for (let i = 1; i < list.length; i++) param.exponentialRampToValueAtTime(list[i], t + len * i / (list.length - 1)); };
  const filter = (type, f, q, t, len) => { const n = ctx.createBiquadFilter(); n.type = type; n.Q.value = q; glide(n.frequency, f, t, len); return n; };
  // One kit per effect played. t0 is when it starts, pitch shifts every frequency, out is where it goes, send is the way to the echo.
  return (t0, pitch, out, send) => {
    const up = f => Array.isArray(f) ? f.map(x => x * pitch) : f * pitch; let last = null, until = 0; const ends = (n, t) => { n.stop(t); if (t > until) { until = t; last = n; } };
    function shape(src, { at = 0, len = .2, gain = .2, attack = .004, hold = 0, echo = 0 }) {
      const g = ctx.createGain(), t = t0 + at, end = t + Math.max(len, attack + hold + .01); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); if (hold) g.gain.setValueAtTime(gain, t + attack + hold); g.gain.exponentialRampToValueAtTime(.0001, end);
      src.connect(g).connect(out); if (echo) { const e = ctx.createGain(); e.gain.value = echo; g.connect(e).connect(send); } return end;
    }
    const kit = {
      done(f) { if (last) last.onended = f; else f(); },       // calls f once everything played so far has ended
      rnd: (a, b) => a + Math.random() * (b - a),
      // fm: [ratio, depth] adds a metallic or buzzy edge. vib: [rate, depth in cents]. cut: low-pass, for softer edges
      tone(f, o = {}) {
        const { at = 0, len = .2, type = 'sine', cut, fm, vib } = o, t = t0 + at, osc = ctx.createOscillator(), extra = []; osc.type = type; glide(osc.frequency, up(f), t, len); let src = osc;
        if (fm) { const m = ctx.createOscillator(), k = ctx.createGain(), f0 = up(Array.isArray(f) ? f[0] : f); m.frequency.value = f0 * fm[0]; k.gain.value = f0 * fm[1]; m.connect(k).connect(osc.frequency); extra.push(m); }
        if (vib) { const m = ctx.createOscillator(), k = ctx.createGain(); m.frequency.value = vib[0]; k.gain.value = vib[1]; m.connect(k).connect(osc.detune); extra.push(m); }
        if (cut) src = osc.connect(filter('lowpass', cut, .7, t, len));
        const end = shape(src, o); for (const n of [osc, ...extra]) { n.start(t); ends(n, end + .02); }
      },
      hiss(f, o = {}) {
        const { at = 0, len = .2, type = 'bandpass', q = 1 } = o, t = t0 + at, src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
        const end = shape(src.connect(filter(type, up(f), q, t, len)), o); src.start(t, Math.random() * 1.9); ends(src, end + .02);
      },
      // n short crackles scattered over a stretch of time
      grains(n, span, f, o = {}) { for (let i = 0; i < n; i++) kit.hiss(Array.isArray(f) ? kit.rnd(f[0], f[1]) : f, { len: .03, q: 3, ...o, at: (o.at || 0) + (i + Math.random()) / n * span, gain: (o.gain ?? .1) * kit.rnd(.5, 1) }); },
      // A run of notes: a soft bell with a little sparkle on top
      bells(notes, gap, o = {}) { notes.forEach((f, i) => { const at = (o.at || 0) + i * gap, len = o.len || .7, gain = o.gain ?? .12; kit.tone(f, { ...o, at, len, gain }); kit.tone(f * 2.01, { ...o, at, len: len * .45, gain: gain * .35 }); }); },
    };
    return kit;
  };
}

// How ERIS talks: short chirps, one tune for each mood
const CHIRPS = {
  neutral: [[[760, 820], .07], [[700, 660], .08]],
  happy: [[[820, 1250], .09], [[1050, 1650], .13]],
  love: [[[900, 1080], .13], [[1200, 1130], .12], [[1350, 1620], .26]],
  surprised: [[[620, 1900], .15], [[1900, 1750], .09]],
  alert: [[[1300, 1330], .06], [[1300, 1330], .06], [[1650, 1700], .09]],
  angry: [[[430, 310], .13], [[400, 260], .2]],
  speechless: [[[820, 760], .13], [[660, 600], .15], [[520, 430], .28]],
};
const NOTES = [196, 293.7, 392, 98];       // what the horns and stones of the coast play
const metal = (s, f, o) => { for (const [k, g] of [[1, 1], [2.76, .5], [5.4, .22]]) s.tone(f * k, { ...o, len: (o.len || .4) / Math.sqrt(k), gain: (o.gain || .1) * g }); };       // struck metal rings at uneven multiples
const bubble = (s, f, at, gain = .08) => s.tone([f, f * 1.9], { at, len: .075, gain, attack: .012 });

export const EFFECTS = {
  // --- Menus
  tap(s) { s.tone([1500, 1150], { len: .05, gain: .07, type: 'triangle' }); },
  reveal(s) { s.bells([1319, 1976, 2637], .11, { len: 1.1, gain: .035, echo: .6 }); s.hiss([1800, 5200], { len: .9, gain: .018, attack: .35, echo: .4 }); },        // faded writing comes to light
  trickle(s) { s.hiss([900, 1500, 700], { len: .9, gain: .05, attack: .15, q: 1.2, echo: .2 }); for (let i = 0; i < 7; i++) bubble(s, s.rnd(420, 900), i * .11 + s.rnd(0, .05), .035); s.tone([240, 180], { at: 1.35, len: .16, gain: .09, type: 'triangle', echo: .3 }); },
  goal(s) { s.bells([784, 1175], .1, { len: .5, gain: .08, echo: .3 }); },
  confirm(s) { s.bells([659, 988], .08, { len: .35, gain: .09, echo: .25 }); },
  open(s) { s.hiss([600, 2600], { len: .17, gain: .07, attack: .05 }); s.tone([520, 800], { len: .12, gain: .05, type: 'triangle' }); },
  close(s) { s.hiss([2200, 550], { len: .15, gain: .06, attack: .03 }); s.tone([760, 500], { len: .11, gain: .045, type: 'triangle' }); },
  swoosh(s) { s.hiss([260, 1300, 380], { len: .55, gain: .16, attack: .2, q: 1.4, echo: .3 }); s.tone([440, 660], { at: .16, len: .3, gain: .035, echo: .5 }); },
  lock(s) { s.tone(1760, { len: .045, gain: .06, type: 'triangle' }); s.tone(2350, { at: .055, len: .07, gain: .06, type: 'triangle' }); },
  saved(s) { s.bells([784, 1047, 1568], .09, { len: .45, gain: .08, echo: .25 }); },

  // --- ERIS
  chirp(s, { mood = 'neutral' }) {
    let at = 0; const k = s.rnd(.95, 1.06), rough = mood === 'angry';
    for (const [[a, b], len] of CHIRPS[mood] || CHIRPS.neutral) { s.tone([a * k, b * k], { at, len: len + .05, hold: len * .5, attack: .012, gain: rough ? .07 : .085, type: rough ? 'square' : 'triangle', cut: rough ? 1500 : 5200, fm: [2, rough ? .5 : .22], vib: mood === 'love' ? [9, 45] : null, echo: .12 }); at += len + .035; }
  },
  // ground: 'grass', 'dry', 'sand', 'stone', 'snow', 'ice' or 'water'
  step(s, { ground = 'grass', hard = 1 }) {
    const g = hard;
    if (ground === 'water') { s.hiss([600, 1500], { len: .2, gain: .13 * g, attack: .02, q: .8 }); bubble(s, s.rnd(330, 520), .05, .05 * g); return; }
    s.tone([s.rnd(150, 180), 75], { len: .07, gain: .13 * g });
    if (ground === 'stone') { s.hiss(s.rnd(1700, 2300), { len: .035, gain: .16 * g, q: .9 }); s.tone(s.rnd(1150, 1350), { len: .04, gain: .02 * g, type: 'triangle' }); }
    else if (ground === 'sand') { s.hiss([s.rnd(1100, 1400), 600], { len: .13, gain: .13 * g, attack: .02, q: .6 }); s.grains(3, .09, [2200, 3800], { gain: .035 * g, len: .02 }); }
    else if (ground === 'snow') { s.hiss([s.rnd(700, 850), 420], { len: .15, gain: .15 * g, attack: .025, q: .8 }); s.grains(5, .12, [1500, 2900], { gain: .07 * g, len: .025 }); }
    else if (ground === 'ice') { s.hiss(s.rnd(2600, 3400), { len: .04, gain: .11 * g, q: 1.2 }); s.tone(s.rnd(1500, 1900), { len: .09, gain: .018 * g, type: 'triangle', echo: .3 }); }
    else if (ground === 'dry') { s.hiss(s.rnd(1500, 2000), { len: .08, gain: .08 * g, q: .7 }); s.grains(4, .07, [2600, 5200], { gain: .09 * g, len: .018 }); }
    else s.hiss([s.rnd(800, 1100), 500], { len: .11, gain: .14 * g, attack: .014, q: .7 });
  },
  jump(s) { s.tone([230, 640], { len: .17, gain: .05, type: 'sawtooth', cut: 1600 }); s.hiss([500, 1500], { len: .16, gain: .07, attack: .02 }); },
  land(s, { ground = 'grass', hard = 1 }) { s.tone([170, 58], { len: .16, gain: .3 * hard }); s.tone([320, 210], { at: .03, len: .13, gain: .03, type: 'sawtooth', cut: 1200 }); EFFECTS.step(s, { ground, hard: 1.5 * hard }); },
  grab(s) { s.hiss(s.rnd(1500, 1900), { len: .05, gain: .2, q: .9 }); s.hiss(s.rnd(1900, 2300), { at: .035, len: .04, gain: .13, q: .9 }); s.tone([210, 95], { len: .1, gain: .2 }); s.grains(4, .16, [1800, 4200], { at: .05, gain: .06, len: .02 }); },
  climb(s) { s.tone([170, 300, 420], { len: .42, hold: .26, attack: .05, gain: .045, type: 'sawtooth', cut: 1500, fm: [.5, .1] }); s.hiss([500, 900], { at: .06, len: .3, gain: .05, attack: .1, q: 1.2 }); },
  splash(s, { hard = 1 }) { s.hiss([500, 2200, 900], { len: .5, gain: .2 * hard, attack: .02, q: .6, echo: .15 }); for (let i = 0; i < 5; i++) bubble(s, s.rnd(280, 760), .08 + i * .06, .05 * hard); },
  servo(s) { s.tone([210, 330, 290], { len: .24, hold: .12, attack: .03, gain: .035, type: 'sawtooth', cut: 1500, fm: [.5, .1] }); },

  // --- Scanning
  aim(s) { s.tone([260, 420], { len: .3, hold: .16, attack: .04, gain: .035, type: 'sawtooth', cut: 1700 }); s.hiss(2600, { at: .3, len: .03, gain: .1, q: 2 }); s.tone([900, 1400], { at: .34, len: .16, gain: .05 }); },
  known(s) { s.bells([880, 1175], .09, { len: .4, gain: .09, echo: .2 }); },
  found(s) { s.bells([587, 880, 1175, 1480], .085, { len: .9, gain: .12, echo: .4 }); s.hiss([3000, 7000], { at: .2, len: .6, gain: .025, attack: .15, echo: .4 }); },
  cancel(s) { s.tone([620, 330], { len: .16, gain: .06, type: 'triangle' }); },
  complete(s) { s.bells([523, 659, 784, 1047, 1319, 1568], .13, { len: 1.4, gain: .11, echo: .5 }); },

  // --- Base and machines
  unfold(s) {      // the pod opens into a base over 3.2 seconds
    s.hiss([1800, 600], { len: .5, gain: .1, attack: .02, q: .6 });
    for (let i = 0; i < 5; i++) { s.tone([190, 90], { at: 1.05 + i * .13, len: .13, gain: .2 }); s.hiss(1500, { at: 1.05 + i * .13, len: .05, gain: .1 }); }
    s.tone([120, 230, 200], { len: 1.25, hold: .9, attack: .1, gain: .06, type: 'sawtooth', cut: 900 }); s.tone([300, 760], { at: .85, len: 1.1, hold: .7, attack: .1, gain: .035, type: 'sawtooth', cut: 1800 });
    s.hiss([300, 1100], { at: 1.3, len: 1.4, gain: .09, attack: .5, q: .8 }); s.bells([392, 587, 784, 1175], .1, { at: 2.75, len: 1, gain: .1, echo: .4 });
  },
  gate(s) { stoneGrind(s, .85, .3); s.tone([150, 62], { at: .82, len: .25, gain: .34 }); s.hiss(900, { at: .82, len: .07, gain: .2 }); metal(s, 196, { at: .84, len: 1.3, gain: .07, echo: .4 }); },
  slab(s) { stoneGrind(s, 1.2, .36); s.tone([120, 48], { at: 1.15, len: .4, gain: .42 }); s.hiss([700, 300], { at: 1.15, len: .3, gain: .24, q: .6 }); s.grains(8, .5, [900, 2600], { at: 1.2, gain: .09 }); },
  pump(s) { s.hiss([420, 190], { len: .32, gain: .2, attack: .05, q: 1.2 }); s.tone([112, 66], { len: .2, gain: .2 }); s.hiss(1300, { at: .02, len: .04, gain: .07 }); metal(s, 330, { len: .18, gain: .025 }); },
  paddle(s) { s.hiss([900, 500], { len: .2, gain: .09, attack: .03, q: .8 }); s.tone([s.rnd(170, 200), 140], { len: .16, gain: .05, type: 'triangle' }); },
  winddown(s) { s.tone([190, 120, 38], { len: 2.5, hold: 1.1, attack: .05, gain: .11, type: 'sawtooth', cut: [1100, 200] }); s.tone([760, 400, 95], { len: 2.3, hold: .8, attack: .05, gain: .04, type: 'triangle', echo: .3 }); s.tone([90, 45], { at: 2.3, len: .5, gain: .2 }); },
  windup(s) { s.tone([40, 120, 190], { len: 2.5, hold: 1.7, attack: .3, gain: .1, type: 'sawtooth', cut: [200, 1100] }); s.tone([95, 400, 760], { len: 2.4, hold: 1.7, attack: .4, gain: .035, type: 'triangle', echo: .3 }); },

  // --- Water coming back
  bubbles(s) { for (let i = 0; i < 3; i++) bubble(s, s.rnd(300, 800), i * .09 + s.rnd(0, .05), s.rnd(.03, .06)); },
  pondfull(s) { s.bells([523, 659, 784, 988, 1175], .12, { len: 1.3, gain: .11, attack: .01, echo: .5 }); for (let i = 0; i < 7; i++) bubble(s, s.rnd(350, 900), .1 + i * .09, .035); },
  healed(s) {
    for (const [f, at] of [[262, 0], [392, 0], [349, 1.3], [523, 1.3], [392, 2.6], [587, 2.6], [523, 3.9], [784, 3.9]]) s.tone(f, { at, len: 2.6, hold: .8, attack: .4, gain: .05, type: 'triangle', cut: 1400, echo: .4 });
    s.bells([523, 659, 784, 1047, 880, 1047, 1319, 1175, 988, 1175, 1568, 1319, 1568, 2093], .33, { len: 1.5, gain: .085, echo: .55 });
  },

  // --- Plants, friends and the ecodome
  seeds(s) { s.grains(9, .28, [2200, 5200], { gain: .13, len: .025 }); s.bells([988, 1319], .09, { at: .2, len: .25, gain: .07 }); },
  juice(s) { s.hiss([350, 900, 400], { len: .22, gain: .14, attack: .04, q: 3 }); for (let i = 0; i < 4; i++) bubble(s, 380 + i * 130, .12 + i * .07, .08); },
  spores(s) { s.hiss([900, 2600], { len: .3, gain: .07, attack: .08, q: .9 }); s.bells([1175, 1568, 1397], .07, { at: .08, len: .5, gain: .06, attack: .01, echo: .45 }); },
  nectar(s) { for (let i = 0; i < 3; i++) bubble(s, 520 + i * 160, i * .08, .07); s.bells([1319, 1760], .1, { at: .22, len: .5, gain: .06, echo: .45 }); },
  friend(s) { s.bells([784, 988, 1175, 1568], .11, { len: .9, gain: .1, attack: .01, echo: .4 }); },
  heart(s) { s.bells([988, 1319], .12, { len: .6, gain: .08, attack: .01, echo: .35 }); },
  pop(s) { s.tone([280, 950], { len: .1, gain: .14 }); s.bells([1319], .1, { at: .08, len: .4, gain: .05, echo: .3 }); },

  // --- Animals
  dewback(s, { treat }) { const k = s.rnd(.94, 1.08); s.tone([205 * k, 262 * k, 178 * k], { len: .62, hold: .3, attack: .09, gain: .2, type: 'sawtooth', cut: 820, vib: [5.5, 28], echo: .12 }); if (treat) s.tone([250 * k, 330 * k, 300 * k], { at: .55, len: .4, hold: .18, attack: .06, gain: .16, type: 'sawtooth', cut: 1000, vib: [8, 40] }); },
  munch(s) { for (let i = 0; i < 4; i++) { s.hiss(s.rnd(800, 1200), { at: i * .19, len: .09, gain: .13, q: 1.5 }); s.grains(3, .06, [2000, 3800], { at: i * .19, gain: .07, len: .02 }); } },
  skitter(s) { const n = 3 + Math.floor(s.rnd(0, 4)), f = s.rnd(2300, 3300); for (let i = 0; i < n; i++) { s.hiss(f, { at: i * .055, len: .025, gain: .24, q: 7 }); s.tone(f * .5, { at: i * .055, len: .02, gain: .035, type: 'triangle' }); } },
  slurp(s) { s.hiss([500, 1600], { len: .35, gain: .12, attack: .12, q: 5 }); bubble(s, 620, .3, .07); bubble(s, 820, .4, .07); },
  hopper(s) { const f = s.rnd(230, 330); for (let i = 0; i < 7; i++) s.tone([f, f * 1.12], { at: i * .038, len: .045, gain: .1 * Math.sin((i + 1) / 8 * Math.PI), type: 'sawtooth', cut: 1500 }); },
  hop(s) { s.tone([240, 520], { len: .1, gain: .05 }); s.hiss(1100, { len: .05, gain: .035 }); },
  petalwing(s) { let f = s.rnd(1900, 2400); for (let i = 0; i < 4; i++) { s.tone(f, { at: i * .08, len: .3, gain: .028, attack: .02, echo: .5 }); f *= [1.125, 1.25, .89, 1.12][i]; } },
  cricket(s) { const f = s.rnd(3500, 4300); for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) s.tone(f, { at: j * .3 + i * .034, len: .03, attack: .008, gain: .03, type: 'triangle' }); },
  peep(s) { const f = s.rnd(1500, 2100); s.tone([f, f * 1.35, f * 1.1], { len: .13, attack: .02, gain: .045, echo: .5 }); if (s.rnd(0, 1) > .4) s.tone([f * 1.2, f * 1.5], { at: .17, len: .12, attack: .02, gain: .045, echo: .5 }); },
  rattle(s) { s.grains(8, .6, [2400, 5600], { gain: .045, len: .025 }); },       // dry stalks in the wind

  // --- Aboard
  locked(s) { s.tone([150, 70], { len: .12, gain: .26 }); s.hiss(900, { len: .05, gain: .14 }); metal(s, 210, { at: .02, len: .35, gain: .035 }); s.tone([150, 75], { at: .24, len: .1, gain: .16 }); },

  // --- The night forest
  mirror(s) { s.tone([130, 170, 150], { len: .4, hold: .25, attack: .04, gain: .1, type: 'sawtooth', cut: 700 }); s.hiss([700, 1100], { len: .4, hold: .22, attack: .05, gain: .07, q: 2 }); metal(s, 620, { at: .38, len: .8, gain: .07, echo: .4 }); s.hiss(2400, { at: .38, len: .03, gain: .14 }); },
  raise(s) { stoneGrind(s, .8, .26); s.tone([140, 60], { at: .8, len: .25, gain: .3 }); metal(s, 520, { at: .82, len: 1.3, gain: .09, echo: .45 }); },
  shutter(s) { for (let i = 0; i < 6; i++) { s.hiss([1500, 700], { at: i * .11, len: .12, gain: .13, q: 1.4 }); metal(s, 300 + i * 45, { at: i * .11 + .05, len: .3, gain: .035 }); } s.tone([220, 440, 660], { at: .5, len: 1.9, attack: .5, gain: .07, echo: .5 }); s.bells([880, 1319, 1760], .14, { at: 1, len: 1.4, gain: .06, echo: .6 }); },
  dawn(s) { s.tone([330, 660], { len: .9, attack: .2, gain: .08, echo: .5 }); s.bells([784, 988, 1319], .12, { at: .2, len: 1.2, gain: .08, echo: .55 }); },
  lampout(s) { s.tone([240, 118, 40], { len: 1.5, hold: .3, attack: .02, gain: .12, type: 'sawtooth', cut: [1400, 200], echo: .3 }); s.grains(6, .5, [1800, 4200], { gain: .1, len: .03 }); s.tone([95, 45], { at: 1.15, len: .5, gain: .26 }); },
  lampon(s) { s.hiss(2600, { len: .05, gain: .18, q: 2 }); s.tone([60, 118, 120], { len: .9, hold: .5, attack: .05, gain: .1, type: 'sawtooth', cut: [300, 1500] }); s.grains(5, .3, [2200, 5200], { gain: .1, len: .02 }); },
  prism(s) { s.bells([1047, 1319, 1568, 1976, 2349], .07, { len: 1.6, gain: .07, echo: .6 }); s.hiss([5000, 9000], { len: .8, gain: .02, attack: .1, echo: .5 }); },
  drip(s) { const f = s.rnd(700, 1100); s.tone([f, f * 1.8], { len: .09, attack: .008, gain: .06, echo: .7 }); s.tone([f * .8, f * 1.5], { at: .14, len: .08, attack: .008, gain: .03, echo: .7 }); },
  moonhart(s, { treat }) { const k = s.rnd(.95, 1.06); s.tone([392 * k, 523 * k, 494 * k], { len: 1.2, hold: .5, attack: .2, gain: .085, type: 'triangle', cut: 1700, vib: [5, 18], echo: .55 }); if (treat) s.tone([494 * k, 659 * k, 587 * k], { at: .7, len: .9, hold: .4, attack: .15, gain: .07, type: 'triangle', cut: 1900, vib: [6, 24], echo: .5 }); },
  glintmole(s, { treat }) { const n = treat ? 5 : 2 + Math.floor(s.rnd(0, 3)); for (let i = 0; i < n; i++) { const f = s.rnd(900, 1400); s.tone([f, f * 1.5, f * 1.2], { at: i * .11, len: .08, attack: .01, gain: .06, type: 'triangle' }); } s.hiss([500, 900], { at: n * .11, len: .14, gain: .07, attack: .03, q: 2 }); },
  duskwing(s) { for (let i = 0; i < 7; i++) s.hiss(s.rnd(500, 800), { at: i * .055, len: .05, gain: .09, attack: .012, q: 1.2 }); },
  hushowl(s) { for (const [at, len, f] of [[0, .32, 392], [.5, .16, 370], [.72, .6, 370]]) s.tone([f, f * 1.04, f * .94], { at, len, hold: len * .5, attack: .06, gain: .12, cut: 900, vib: [6, 14], echo: .6 }); },
  emberfly(s) { for (let i = 0; i < 4; i++) s.tone(s.rnd(2600, 3600), { at: i * .13 + s.rnd(0, .04), len: .12, attack: .004, gain: .022, echo: .6 }); },

  // --- The silent coast. note: 0 low, 1 middle, 2 high, 3 the deep one
  horn(s, { note = 0 }) { const f = NOTES[note]; s.tone([f * .97, f, f], { len: .78, hold: .5, attack: .05, gain: .13, type: 'sawtooth', cut: [500, 1500, 900], echo: .4 }); s.tone(f * 1.004, { len: .78, hold: .5, attack: .07, gain: .1, type: 'sawtooth', cut: 900 }); s.tone(f / 2, { len: .7, hold: .45, attack: .06, gain: .1, type: 'triangle' }); s.hiss(f * 4, { len: .5, gain: .025, attack: .08, q: 2 }); },
  stone(s, { note = 0 }) { const f = NOTES[note] * 2; s.tone(f, { len: 1.3, gain: .15, attack: .004, echo: .45 }); s.tone(f * 2.76, { len: .5, gain: .04, echo: .3 }); s.tone(f * 5.4, { len: .18, gain: .018 }); s.hiss(1800, { len: .025, gain: .1, q: 1.5 }); },
  answered(s) { NOTES.slice(0, 3).forEach((f, i) => s.tone([f * 2, f * 2], { at: i * .16, len: 1.6, hold: .4, attack: .05, gain: .08, type: 'triangle', cut: 2200, echo: .55 })); s.tone([196, 98, 49], { at: .3, len: 1.5, hold: .3, gain: .11, type: 'sawtooth', cut: [900, 160], echo: .3 }); s.bells([784, 1175, 1568], .13, { at: .7, len: 1.3, gain: .08, echo: .55 }); },
  boom(s) { s.tone([73, 78, 73], { len: 2.4, hold: 1.4, attack: .25, gain: .2, type: 'sawtooth', cut: [240, 620, 260], echo: .6 }); s.tone([110, 116, 110], { at: .1, len: 2.2, hold: 1.2, attack: .3, gain: .1, type: 'sawtooth', cut: 420, echo: .6 }); s.tone(36.7, { len: 2.2, hold: 1.2, attack: .3, gain: .16 }); },
  reply(s) { [[760, 820], [700, 660], [980, 1040]].forEach((f, i) => s.tone(f.map(x => x / 4), { at: i * .42, len: .5, hold: .24, attack: .05, gain: .17, type: 'sawtooth', cut: 1100, echo: .7 })); s.tone([73, 60, 36], { at: 1.5, len: 2.2, hold: .5, attack: .2, gain: .16, type: 'sawtooth', cut: [400, 120], echo: .6 }); },
  emit(s) { s.tone([1175, 1175], { len: 1.1, hold: .5, attack: .03, gain: .1, vib: [6, 10], echo: .6 }); s.tone(2350, { len: .8, hold: .3, attack: .04, gain: .035, echo: .6 }); s.tone(587, { len: .9, hold: .4, attack: .04, gain: .05, type: 'triangle', echo: .4 }); },
  faraway(s) { s.tone([587, 587], { len: 1.6, hold: .6, attack: .4, gain: .05, cut: 900, echo: .9 }); s.tone([494, 440], { at: 1.7, len: 2, hold: .6, attack: .4, gain: .045, cut: 800, echo: .9 }); },
  // A door that listens hums its tune, and the sound emitter plays it back. notes: in Hz, one for each ring that lights up. BEAT is in hearing.js
  tune(s, { notes = [392], played = false, beat = BEAT }) { notes.forEach((f, i) => { const at = i * beat; if (played) { s.tone(f * 2, { at, len: .5, hold: .16, attack: .03, gain: .09, vib: [6, 10], echo: .6 }); s.tone(f * 4, { at, len: .36, hold: .1, attack: .04, gain: .025, echo: .6 }); s.tone(f, { at, len: .42, hold: .14, attack: .04, gain: .05, type: 'triangle', echo: .4 }); } else { s.tone(f, { at, len: .7, hold: .16, attack: .05, gain: .13, type: 'triangle', cut: 1800, echo: .55 }); s.tone(f * 2.76, { at, len: .25, gain: .02, echo: .4 }); } }); },
  ledge(s) { stoneGrind(s, .6, .14); s.tone([130, 60], { at: .6, len: .25, gain: .18 }); },       // a ledge slides in or out of a wall
  sink(s) { stoneGrind(s, 1.5, .26); s.tone([120, 50], { at: 1.5, len: .4, gain: .36 }); },       // a slab goes down into the ground
  knock(s) { for (const at of [0, .2]) { s.tone([190, 90], { at, len: .1, gain: .22 }); s.hiss(1300, { at, len: .03, gain: .12 }); } s.tone(1175, { at: .32, len: 1.2, attack: .12, gain: .035, echo: .6 }); },
  berries(s) { for (let i = 0; i < 3; i++) s.tone([420 + i * 90, 760 + i * 120], { at: i * .09, len: .07, gain: .1 }); s.bells([1047, 1397], .09, { at: .24, len: .3, gain: .07 }); },
  surf(s) { s.hiss([300, 1100, 500], { len: 3.4, hold: .5, attack: 1.2, gain: .11, q: .5 }); s.hiss([1800, 4200, 2600], { at: 1, len: 2.4, attack: .7, gain: .035, q: .6 }); },
  lullseal(s, { treat }) { const k = s.rnd(.97, 1.03); s.tone([92 * k, 98 * k, 98 * k, 88 * k], { len: 1.1, hold: .65, attack: .12, gain: .24, type: 'triangle', cut: 700, vib: [5, 16], echo: .35 }); s.tone([184 * k, 196 * k, 176 * k], { len: 1, hold: .55, attack: .15, gain: .09, type: 'sawtooth', cut: 620, echo: .3 }); if (treat) s.tone([294 * k, 392 * k, 330 * k], { at: .15, len: .7, hold: .3, attack: .12, gain: .04, type: 'triangle', cut: 1400, echo: .4 }); },
  knockshell(s, { treat }) { for (const at of treat ? [0, .13, .36, .49] : [0, .13, .32]) { s.tone([720, 540], { at, len: .05, gain: .13, type: 'triangle' }); s.hiss(1900, { at, len: .02, gain: .16, q: 5 }); } },
  thrumble(s, { treat }) { const f = s.rnd(165, 195); s.tone([f, f * 1.12, f * .97], { len: treat ? 1.4 : .8, hold: treat ? .9 : .4, attack: .1, gain: .08, type: 'sawtooth', cut: 900, vib: [22, 30] }); s.tone([f * 2, f * 2.24, f * 1.94], { len: .7, hold: .3, attack: .12, gain: .025, type: 'triangle', vib: [22, 30] }); },
  tidestilt(s) { const k = s.rnd(.95, 1.06); for (const [at, f] of [[0, 988], [.16, 1319], [.34, 1175]]) s.tone([f * k * .94, f * k, f * k * .97], { at, len: .24, hold: .08, attack: .03, gain: .055, type: 'triangle', echo: .6 }); },
  silverskip(s) { for (let i = 0; i < 3; i++) { s.hiss([900, 2600], { at: i * .24, len: .16, gain: .06, attack: .015, q: .8 }); bubble(s, s.rnd(500, 800), i * .24 + .05, .03); } },

  // --- The sky islands
  glide(s) { s.hiss([420, 900, 500], { len: 1.1, hold: .5, attack: .1, gain: .09, q: 2.4 }); s.tone([110, 147, 123], { len: 1.2, hold: .6, attack: .12, gain: .11, type: 'triangle', cut: 700, vib: [6, 6] }); s.tone([220, 294, 247], { len: 1, hold: .4, attack: .14, gain: .04, echo: .4 }); },
  clack(s) { s.tone([160, 78], { len: .16, gain: .3 }); s.hiss(1100, { len: .04, gain: .16 }); s.tone([392, 370], { at: .02, len: .5, gain: .05, type: 'triangle', echo: .4 }); },
  socket(s) { s.tone([130, 52], { len: .5, gain: .36 }); stoneGrind(s, .5, .2); s.bells([392, 587, 784], .1, { at: .24, len: 1.2, gain: .08, echo: .5 }); metal(s, 260, { at: .2, len: 1, gain: .06, echo: .4 }); },
  weigh(s) { s.tone([330, 165, 55, 41], { len: 3, hold: 1.2, attack: .3, gain: .18, type: 'triangle', cut: 900 }); s.tone([660, 220, 110], { len: 2.4, attack: .2, gain: .05, type: 'sawtooth', cut: [1800, 220], echo: .5 }); s.tone([70, 34], { at: 2.6, len: .9, gain: .4 }); s.grains(18, 1.6, [300, 1400], { at: 2.4, gain: .1, len: .05 }); s.bells([523, 659, 784, 1047], .16, { at: 3, len: 1.5, gain: .07, echo: .6 }); },
  callbell(s) { metal(s, 660, { len: 1.8, gain: .12, echo: .5 }); s.tone(1320, { len: 1.2, gain: .05, echo: .5 }); metal(s, 660, { at: .32, len: 1.4, gain: .07, echo: .5 }); },
  sling(s) { stoneGrind(s, 2.2, .24); for (let i = 0; i < 7; i++) metal(s, 210 + i * 24, { at: i * .28, len: .4, gain: .05 }); s.tone([440, 220, 110, 55], { at: .4, len: 3.2, hold: 1, attack: .4, gain: .13, type: 'sawtooth', cut: [1600, 160], echo: .6 }); s.tone([110, 40], { at: 2.4, len: 1.2, gain: .32 }); },
  syrup(s) { bubble(s, 300, 0, .09); bubble(s, 420, .13, .08); s.tone([240, 520], { at: .22, len: .26, attack: .05, gain: .08 }); s.bells([1175, 1568], .1, { at: .4, len: .4, gain: .05, echo: .3 }); },
  plums(s) { s.tone([210, 640], { len: .14, gain: .12 }); s.tone([330, 880], { at: .12, len: .12, gain: .08 }); s.bells([988, 1480], .1, { at: .24, len: .4, gain: .06, echo: .3 }); },
  fluff(s) { s.hiss([2400, 5200], { len: .22, attack: .04, gain: .06, q: .8 }); s.bells([1175, 1480], .1, { at: .1, len: .5, gain: .045, echo: .4 }); },
  wings(s, { shut }) { s.hiss(shut ? [1500, 500] : [500, 1900], { len: .24, attack: .02, gain: .26, q: .8 }); s.tone(shut ? [240, 150] : [150, 260], { len: .16, gain: .1, type: 'triangle' }); s.hiss(2600, { at: shut ? .16 : .12, len: .04, gain: .14 }); },
  carried(s) { s.tone([196, 392, 587], { len: 1.5, hold: .7, attack: .15, gain: .08, type: 'triangle', vib: [6, 14], echo: .5 }); s.hiss([400, 1600, 700], { len: 1.7, hold: .6, attack: .2, gain: .12, q: .8 }); s.bells([784, 988, 1175, 1568], .16, { at: .25, len: 1, gain: .045, echo: .6 }); },
  anchorback(s, { treat }) { const k = s.rnd(.95, 1.05); s.tone([110 * k, 130 * k, 104 * k], { len: 1.1, hold: .5, attack: .14, gain: .22, type: 'sawtooth', cut: 520, vib: [4.5, 14] }); s.hiss([300, 600], { len: .7, attack: .2, gain: .05, q: 1.4 }); if (treat) s.tone([146 * k, 196 * k, 165 * k], { at: .8, len: .8, hold: .35, attack: .1, gain: .18, type: 'sawtooth', cut: 700, vib: [5, 20] }); },
  puffkit(s, { treat }) { const n = treat ? 4 : 2; for (let i = 0; i < n; i++) { const f = s.rnd(1250, 1650); s.tone([f, f * 1.28, f * 1.1], { at: i * .13, len: .09, attack: .012, gain: .06, type: 'triangle', echo: .2 }); } if (treat) s.tone([420, 470, 440], { at: .5, len: .7, hold: .4, attack: .1, gain: .05, vib: [24, 30] }); },
  ribbonray(s) { const f = s.rnd(720, 880); s.tone([f, f * 1.5, f * 1.33], { len: .7, hold: .2, attack: .12, gain: .045, echo: .7 }); s.hiss([700, 1300, 600], { len: .5, attack: .14, gain: .035, q: 1.2 }); },
  cloudwhale(s) { s.tone([82, 110, 98, 73], { len: 4.2, hold: 2, attack: .8, gain: .24, type: 'triangle', cut: 600, vib: [3, 12], echo: .9 }); s.tone([164, 247, 196, 147], { at: .3, len: 3.6, hold: 1.4, attack: .9, gain: .07, vib: [3.4, 14], echo: .9 }); },
  wellnewt(s) { for (let i = 0; i < 2; i++) bubble(s, s.rnd(900, 1500), i * .13, .04); s.tone([1900, 1500], { at: .28, len: .09, gain: .025, echo: .7 }); },
  dripnewt(s) { for (let i = 0; i < 3; i++) bubble(s, s.rnd(600, 1100), i * .1, .05); s.tone([1400, 1900], { at: .3, len: .07, gain: .03, echo: .5 }); },
  // --- The frozen world
  ember(s) { s.hiss([500, 1700, 700], { len: .4, gain: .14, attack: .03, q: .8 }); s.grains(9, .5, [1600, 4800], { gain: .1, len: .02 }); s.bells([587, 880], .09, { at: .12, len: .6, gain: .06, echo: .35 }); },
  catch(s) { s.hiss([200, 1300, 500], { len: 1.1, gain: .24, attack: .08, q: .6 }); s.grains(16, 1.2, [1400, 4800], { at: .1, gain: .11, len: .025 }); s.tone([80, 140, 110], { len: .9, attack: .1, gain: .16 }); s.bells([523, 659, 784, 1047], .12, { at: .35, len: 1.2, gain: .09, echo: .45 }); },
  // --- The battery
  hurt(s) { s.tone([210, 90], { len: .18, gain: .12, type: 'square', cut: 900 }); s.hiss([2600, 700], { len: .16, gain: .09, q: .8 }); },
  spark(s) { s.grains(6, .16, [2600, 7000], { gain: .06, len: .018 }); s.tone([1900, 320], { len: .07, gain: .025, type: 'sawtooth', cut: 4000 }); },
  lowpower(s) { s.tone([660, 640], { len: .12, gain: .06, type: 'triangle' }); s.tone([495, 480], { at: .17, len: .2, gain: .06, type: 'triangle', echo: .3 }); },
  shutdown(s) { s.grains(5, .3, [2400, 6000], { gain: .06, len: .02 }); s.tone([420, 210, 48], { at: .15, len: 1.9, hold: .7, gain: .09, type: 'sawtooth', cut: [1500, 160] }); s.tone([760, 380, 95], { at: .15, len: 1.7, hold: .4, gain: .04, type: 'triangle', echo: .4 }); },
  recharge(s) { s.tone([80, 190, 300], { len: 1.6, hold: 1, attack: .2, gain: .07, type: 'sawtooth', cut: [300, 1300] }); s.bells([392, 494, 587, 784], .33, { at: .15, len: .5, gain: .045, echo: .4 }); },
  fizzle(s) { s.hiss([3800, 1200], { len: .55, gain: .11, attack: .01, q: .7 }); s.tone([520, 180], { len: .4, gain: .06, type: 'triangle' }); s.grains(4, .4, [1800, 3800], { at: .1, gain: .05, len: .02 }); },
  thaw(s) { s.tone([190, 110, 36], { len: 2.2, hold: .7, attack: .05, gain: .1, type: 'sawtooth', cut: [900, 160] }); for (let i = 0; i < 9; i++) bubble(s, s.rnd(480, 1100), .5 + i * .16 + s.rnd(0, .08), .04); s.hiss([600, 1600, 900], { at: .5, len: 1.8, gain: .05, attack: .5, q: 1 }); },
  shatter(s) { s.hiss([3200, 700], { len: .6, gain: .26, attack: .003, q: .5, echo: .5 }); for (let i = 0; i < 12; i++) s.tone(s.rnd(1500, 4200), { at: s.rnd(0, .7), len: s.rnd(.08, .3), gain: .035, type: 'triangle', echo: .5 }); s.tone([140, 45], { len: .5, gain: .32 }); },
  icecrack(s) { const f = s.rnd(900, 1500); s.tone([f, f * .35, f * .22], { len: .5, gain: .07, attack: .002, echo: .8 }); s.hiss([2600, 700], { len: .07, gain: .08, echo: .6 }); s.tone([f * .8, f * .28], { at: .16, len: .4, gain: .035, attack: .002, echo: .8 }); },
  gust(s) { s.hiss([260, 900, 1300, 420], { len: 3.6, hold: 1.6, attack: .7, gain: .15, q: .9 }); s.tone([310, 420, 350], { len: 3.2, hold: 1.4, attack: .8, gain: .012, vib: [4, 40] }); },
  sunlift(s) { [131, 196, 262, 330].forEach((f, i) => s.tone([f, f * 1.01], { at: i * .14, len: 2.8, hold: 1, attack: .35, gain: .055, type: 'triangle', cut: 1500, echo: .5 })); s.bells([1047, 1319, 1568, 2093], .16, { at: .5, len: 1.6, gain: .06, echo: .6 }); },
  melt(s) { s.hiss([2200, 4200, 2600], { len: 2.2, hold: 1, attack: .3, gain: .06, q: .7 }); s.grains(10, 1.8, [1500, 3600], { at: .3, gain: .07, len: .03 }); for (let i = 0; i < 8; i++) bubble(s, s.rnd(420, 1000), .7 + i * .2, .045); s.bells([784, 1175], .14, { at: 2, len: 1, gain: .07, echo: .5 }); },
  sprout(s) { [523, 587, 659, 784, 880, 1047].forEach((f, i) => { s.tone([f * .75, f], { at: i * .17, len: .5, attack: .03, gain: .08, type: 'triangle', echo: .5 }); s.tone(f * 2, { at: i * .17 + .06, len: .5, gain: .025, echo: .6 }); }); },
  kernels(s) { s.grains(5, .22, [900, 2200], { gain: .15, len: .03 }); s.tone([330, 440], { at: .08, len: .16, gain: .08, type: 'triangle' }); s.bells([784, 1047], .1, { at: .22, len: .35, gain: .07 }); },
  sugar(s) { for (let i = 0; i < 6; i++) s.tone(s.rnd(2300, 4200), { at: i * .045, len: .16, gain: .035, type: 'triangle', echo: .3 }); s.bells([1568, 2093], .09, { at: .26, len: .4, gain: .05, echo: .3 }); },
  dig(s) { s.hiss([900, 420], { len: .16, gain: .16, attack: .01, q: .7 }); s.grains(5, .25, [1300, 3000], { at: .05, gain: .06, len: .03 }); },
  // --- Weather, and the animals that come with it
  thunder(s) { s.hiss([420, 90, 60], { len: 3.2, hold: .5, attack: .12, gain: .3, q: .5, type: 'lowpass', echo: .5 }); s.tone([62, 38], { at: .1, len: 2.4, attack: .2, gain: .16 }); s.grains(9, 1.6, [120, 420], { at: .2, gain: .12, len: .16, q: .8 }); },
  treebell(s) { s.tone(1568, { len: 1.1, gain: .035, echo: .6 }); s.tone(1568 * 2.76, { len: .35, gain: .01, echo: .5 }); },       // a bellcap tree in the rain
  // The animals of the areas past the hills
  wren(s) { let f = s.rnd(2600, 3000); for (let i = 0; i < 7; i++) { s.tone([f, f * 1.18], { at: i * .055, len: .05, gain: .035, attack: .006 }); f *= i % 3 === 2 ? 1.22 : .93; } },
  barkling(s) { const f = s.rnd(900, 1150); for (let i = 0; i < 5; i++) s.hiss(f * (1 + i * .12), { at: i * .07, len: .03, gain: .2, q: 9 }); s.tone([f * .5, f * .8], { at: .36, len: .12, gain: .05, type: 'triangle' }); },
  tipplover(s) { const f = s.rnd(1500, 1700); for (const [at, k] of [[0, 1], [.14, 1.33], [.28, 1]]) s.tone([f * k, f * k * 1.06], { at, len: .11, gain: .05, attack: .01, echo: .4 }); },
  glassfin(s) { const f = s.rnd(2100, 2600); for (let i = 0; i < 4; i++) s.tone(f * [1, 1.5, 1.25, 2][i], { at: i * .09, len: .35, gain: .024, attack: .004, echo: .6 }); },
  hoopray(s) { const f = s.rnd(420, 480); s.tone([f, f * 1.5, f], { len: .7, attack: .12, gain: .06, vib: [5, 14], echo: .7 }); },
  drifteel(s) { const f = s.rnd(210, 250); s.tone([f, f * 1.8], { len: .55, attack: .1, gain: .08, vib: [7, 22], echo: .6 }); s.tone([f * 2, f * 3], { at: .3, len: .3, attack: .08, gain: .03, echo: .6 }); },
  heron(s) { const k = s.rnd(.94, 1.06); s.tone([330 * k, 262 * k], { len: .34, attack: .03, gain: .1, type: 'sawtooth', cut: 900, vib: [26, 60], echo: .5 }); s.tone([311 * k, 233 * k], { at: .42, len: .42, attack: .04, gain: .08, type: 'sawtooth', cut: 800, vib: [24, 60], echo: .5 }); },
  cupsnail(s) { bubble(s, s.rnd(360, 460), 0, .06); bubble(s, s.rnd(480, 620), .16, .05); s.hiss([900, 500], { at: .05, len: .3, attack: .1, gain: .02, q: 2 }); },
  tuftling(s, { treat }) { for (let i = 0; i < (treat ? 5 : 3); i++) { const f = s.rnd(1050, 1350); s.tone([f, f * 1.22], { at: i * .09, len: .06, attack: .01, gain: .06, type: 'triangle' }); } s.grains(4, .25, [2600, 5200], { gain: .03, len: .02 }); },
  ridgeclaw(s, { treat }) { const f = treat ? 210 : 150; for (let i = 0; i < (treat ? 4 : 2); i++) { s.hiss(900, { at: i * .13, len: .05, gain: .2, q: 5 }); s.tone([f, f * .8], { at: i * .13, len: .08, gain: .1, type: 'triangle' }); } },
  rootboar(s, { treat }) { const f = treat ? 130 : 95; for (let i = 0; i < 3; i++) { s.tone([f, f * 1.25, f * .8], { at: i * .17, len: .14, gain: .13, type: 'sawtooth', cut: 420 }); s.hiss(480, { at: i * .17, len: .1, gain: .07, q: 2 }); } },
  galewarden(s, { treat }) { const f = treat ? 620 : 880; for (const at of treat ? [0, .22, .44] : [0, .3]) s.tone([f, f * 1.35, f * .75], { at, len: .28, attack: .03, gain: .09, type: 'triangle', echo: .4 }); s.hiss([600, 1500], { len: .5, attack: .2, gain: .05, q: .8 }); },
  rimehorn(s, { treat }) { s.tone([190, 240, 200], { len: treat ? .5 : .8, attack: .08, gain: .13, type: 'sawtooth', cut: 700, vib: [7, 9], echo: .3 }); s.tone([2100, 1900], { at: .3, len: .5, gain: .015, echo: .5 }); },
  thunderhare(s, { treat }) { for (let i = 0; i < (treat ? 3 : 7); i++) s.hiss(s.rnd(2600, 5200), { at: i * .05 + s.rnd(0, .03), len: .018, gain: .11, q: 5 }); s.tone([520, 760], { at: .1, len: .1, gain: .05, type: 'triangle' }); },
  gateclaw(s, { treat }) { for (const at of treat ? [0, .18, .36] : [0, .4]) { s.tone([180, 95], { at, len: .16, gain: .22 }); s.hiss(700, { at, len: .06, gain: .16, q: 3 }); s.tone(640, { at: at + .02, len: .4, gain: .02, echo: .4 }); } },
  stingsign(s) { for (let i = 0; i < 5; i++) s.tone([1500 + i * 160, 1900 + i * 160], { at: i * .05, len: .05, gain: .035, type: 'triangle' }); },
  stinglash(s) { s.hiss([700, 3600], { len: .14, attack: .02, gain: .2, q: 1.2 }); s.tone([900, 240], { at: .05, len: .14, gain: .09, type: 'triangle' }); },
  waveback(s) { s.hiss([900, 260], { len: 2.2, attack: .5, gain: .16, q: .6 }); s.tone([70, 48], { len: 2.3, attack: .9, gain: .2 }); },
  waveroll(s) { s.hiss([240, 1300, 420], { len: 2.4, hold: .5, attack: .4, gain: .34, q: .5, echo: .3 }); s.tone([58, 40], { len: 1.8, attack: .3, gain: .28 }); s.grains(14, 1.6, [900, 3200], { at: .7, gain: .05 }); },
  venthiss(s) { s.hiss([1600, 3400], { len: 1.3, attack: .9, gain: .12, q: .9 }); s.grains(6, 1, [200, 500], { gain: .06 }); },
  ventblow(s) { s.hiss([2600, 1500], { len: 1.7, hold: .8, attack: .04, gain: .26, q: .6 }); s.tone([90, 60], { len: .9, gain: .2 }); },
  boltsign(s) { for (let i = 0; i < 12; i++) s.hiss(s.rnd(2400, 6000), { at: i * .11, len: .02, gain: .04 + i * .01, q: 6 }); s.tone([320, 900], { len: 1.4, attack: .9, gain: .035, type: 'sawtooth', cut: 1600 }); },
  boltfall(s) { s.hiss([6000, 500], { len: .5, attack: .002, gain: .42, q: .4, echo: .5 }); s.tone([95, 34], { len: 1.6, gain: .4 }); s.hiss([400, 80], { at: .15, len: 2.2, gain: .22, q: .5, type: 'lowpass' }); },
  cablesign(s) { for (let i = 0; i < 7; i++) s.hiss(s.rnd(2200, 4800), { at: i * .1 + s.rnd(0, .05), len: .025, gain: .09, q: 5 }); },
  cablelive(s) { s.tone([100, 104], { len: 1.4, attack: .02, gain: .12, type: 'sawtooth', cut: 900, vib: [30, 14] }); for (let i = 0; i < 14; i++) s.hiss(s.rnd(2600, 5600), { at: s.rnd(0, 1.35), len: .02, gain: .12, q: 5 }); },
  threat(s) { for (let i = 0; i < 9; i++) s.hiss(s.rnd(900, 1500), { at: i * .075, len: .045, gain: .12 + i * .02, q: 5 }); s.tone([85, 130], { len: .8, attack: .3, gain: .16, type: 'sawtooth', cut: 500 }); },
  lash(s) { s.hiss([500, 1800], { len: .22, attack: .08, gain: .2, q: 1 }); s.tone([260, 110], { at: .3, len: .16, gain: .24 }); s.hiss(1400, { at: .32, len: .06, gain: .3, q: 3 }); },
  mudcrack(s) { for (let i = 0; i < 6; i++) s.hiss(s.rnd(1300, 2600), { at: s.rnd(0, .4), len: .03, gain: .2, q: 4 }); s.tone([150, 95], { len: .3, gain: .12 }); },
  mudfall(s) { s.tone([110, 38], { len: .7, gain: .36 }); s.hiss([1500, 300], { len: .7, gain: .26, q: .6 }); s.grains(14, .9, [500, 1900], { at: .15, gain: .1 }); },
  mistback(s) { for (let i = 0; i < 5; i++) s.hiss(s.rnd(2600, 3400), { at: i * .05, len: .022, gain: .09, q: 7 }); s.tone([523, 494], { at: .3, len: .7, attack: .15, gain: .03, echo: .6 }); },
  capling(s, { treat }) { const n = treat ? 4 : 2; for (let i = 0; i < n; i++) { const f = 520 * [1, 1.25, 1.5, 1.25][i]; s.tone([f * .9, f], { at: i * .14, len: .12, attack: .015, gain: .07, type: 'triangle', cut: 2200, echo: .25 }); } },
  veilswift(s) { const f = s.rnd(2500, 3100); for (let i = 0; i < 3; i++) s.tone([f * 1.2, f * .85], { at: i * .07, len: .09, attack: .01, gain: .03, echo: .6 }); },
  sailback(s) { s.hiss([500, 1700, 700], { len: .5, attack: .08, gain: .08, q: 1.2 }); s.tone([360, 430, 340], { at: .1, len: .24, attack: .03, gain: .05, type: 'sawtooth', cut: 1200 }); },
  dunepip(s, { treat }) { for (let i = 0; i < (treat ? 4 : 2); i++) { const f = s.rnd(1700, 2100); s.tone([f, f * 1.4], { at: i * .11, len: .05, attack: .008, gain: .05, type: 'triangle' }); } s.hiss([1600, 3200], { at: .2, len: .18, attack: .05, gain: .03 }); },
  foamgull(s) { const k = s.rnd(.92, 1.1); for (let i = 0; i < 3; i++) s.tone([880 * k, 1180 * k, 760 * k], { at: i * .27, len: .24, hold: .08, attack: .03, gain: .05 * (1 - i * .2), type: 'sawtooth', cut: 2400, echo: .6 }); },
  flurrykin(s) { const f = s.rnd(900, 1200); s.tone([f, f * 1.8, f * 1.3], { len: .15, attack: .012, gain: .06, type: 'triangle' }); s.tone([f * 1.1, f * 2], { at: .17, len: .1, attack: .01, gain: .05, type: 'triangle' }); },
  gutterfrog(s) { const k = s.rnd(.9, 1.15); for (let i = 0; i < 3; i++) s.tone([190 * k, 260 * k, 175 * k], { at: i * .21, len: .13, hold: .05, attack: .012, gain: .09, type: 'sawtooth', cut: 900, vib: [34, 18], echo: .4 }); },
  sillmarten(s, { treat }) { for (let i = 0; i < (treat ? 5 : 3); i++) { const f = s.rnd(820, 980); s.tone([f, f * 1.3, f * .9], { at: i * .1, len: .08, attack: .01, gain: .055, type: 'triangle' }); } },
  rooftern(s) { const k = s.rnd(.94, 1.08); s.tone([1900 * k, 2500 * k, 1500 * k], { len: .3, hold: .1, attack: .03, gain: .035, type: 'sawtooth', cut: 3200, echo: .6 }); s.tone([2100 * k, 1500 * k], { at: .36, len: .16, attack: .02, gain: .03, type: 'sawtooth', cut: 3200, echo: .6 }); },
  mosshare(s, { treat }) { s.tone([170, 110], { len: .09, gain: .12 }); s.tone([170, 105], { at: .15, len: .09, gain: .1 }); if (treat) s.tone([620, 780, 700], { at: .3, len: .22, attack: .03, gain: .05, type: 'triangle' }); },
  thawgoose(s) { const k = s.rnd(.93, 1.08); for (const [at, f] of [[0, 330], [.22, 440]]) s.tone([f * k * .9, f * k, f * k * .94], { at, len: .22, hold: .09, attack: .025, gain: .085, type: 'sawtooth', cut: 1500, fm: [1, .3], echo: .6 }); },
  drizzlebell(s) { const f = 1175 * [1, 1.125, 1.335, 1.5][Math.floor(s.rnd(0, 4))]; s.tone(f, { len: 1.4, attack: .01, gain: .05, echo: .7 }); s.tone(f * 2.4, { len: .4, gain: .012, echo: .6 }); bubble(s, 700, .1, .03); },
  rootpup(s, { treat }) { for (let i = 0; i < (treat ? 3 : 1); i++) s.tone([330, 460, 300], { at: i * .2, len: .13, attack: .012, gain: .09, type: 'sawtooth', cut: 1300 }); s.grains(4, .2, [900, 2200], { gain: .04, len: .02 }); },
  kitefinch(s) { let f = s.rnd(2100, 2600); for (let i = 0; i < 5; i++) { s.tone([f, f * 1.12], { at: i * .075, len: .07, attack: .01, gain: .032, type: 'triangle', echo: .5 }); f *= [1.12, .84, 1.25, .9, 1][i]; } },
  mufflox(s, { treat }) { const k = s.rnd(.94, 1.06); s.tone([104 * k, 128 * k, 118 * k, 92 * k], { len: 1.15, hold: .6, attack: .14, gain: .22, type: 'sawtooth', cut: [320, 640, 360], vib: [6, 22], echo: .15 }); s.hiss([500, 300], { at: .9, len: .5, gain: .07, attack: .1, q: .8 }); if (treat) s.tone([130 * k, 175 * k, 156 * k], { at: .8, len: .7, hold: .35, attack: .1, gain: .16, type: 'sawtooth', cut: 620, vib: [7, 30] }); },
  pipfox(s, { treat }) { const n = treat ? 4 : s.rnd(0, 1) > .5 ? 2 : 1; for (let i = 0; i < n; i++) { const f = s.rnd(760, 1000); s.tone([f, f * 1.7, f * 1.1], { at: i * .16, len: .12, attack: .01, gain: .1, type: 'triangle', fm: [1, .25], echo: .35 }); } },
  cinderwing(s) { for (let i = 0; i < 5; i++) s.hiss(s.rnd(700, 1100), { at: i * .06, len: .05, gain: .06, attack: .012, q: 1.2 }); const f = s.rnd(1050, 1300); s.tone([f, f * 1.12], { at: .1, len: .5, attack: .05, gain: .025, echo: .6 }); },
  bellyskid(s, { treat }) { const n = treat ? 4 : 2, k = s.rnd(.9, 1.12); for (let i = 0; i < n; i++) s.tone([440 * k, 620 * k, 400 * k], { at: i * .15, len: .13, attack: .012, gain: .09, type: 'sawtooth', cut: 1700, fm: [.5, .3], echo: .25 }); },
  slumberback(s) { const k = s.rnd(.95, 1.05); s.tone([58 * k, 74 * k, 66 * k, 50 * k], { len: 2.2, hold: 1.1, attack: .4, gain: .26, type: 'triangle', cut: 420, vib: [3, 20], echo: .2 }); s.hiss([260, 420, 240], { len: 2, gain: .06, attack: .6, q: 1 }); },

  // --- The flooded city
  sluice(s) { stoneGrind(s, 1.2, .24); metal(s, 230, { at: .1, len: .9, gain: .06, echo: .4 }); s.hiss([300, 1200, 700, 380], { at: .7, len: 3, hold: 1.4, attack: .6, gain: .16, q: .6, echo: .2 }); for (let i = 0; i < 9; i++) bubble(s, s.rnd(240, 620), .9 + i * .2, .05); },
  chain(s) { for (let i = 0; i < 9; i++) metal(s, s.rnd(480, 760), { at: i * .07 + s.rnd(0, .03), len: .16, gain: .06 }); s.tone([150, 60], { at: .62, len: .25, gain: .26 }); s.hiss(900, { at: .62, len: .06, gain: .14 }); },
  seamouth(s) { stoneGrind(s, 2, .34); s.tone([98, 62, 36], { at: .2, len: 2.6, hold: .8, attack: .2, gain: .16, type: 'sawtooth', cut: [700, 140] }); s.hiss([1400, 500, 200], { len: 2.4, hold: .5, attack: .1, gain: .18, q: .5 }); s.tone([80, 34], { at: 2.1, len: .9, gain: .42 }); metal(s, 130, { at: 2.12, len: 2, gain: .09, echo: .6 }); },
  welldoor(s) { stoneGrind(s, 3.4, .32); s.tone([49, 55, 49], { len: 3.8, hold: 2.4, attack: .5, gain: .18, type: 'triangle', echo: .4 }); s.bells([294, 440, 587, 880], .5, { at: 1.2, len: 2.2, gain: .06, echo: .7 }); s.tone([90, 34], { at: 3.5, len: .8, gain: .4 }); },
  towerbell(s) { for (const [k, g, len] of [[1, .13, 4], [2.02, .07, 2.8], [2.98, .05, 1.8], [4.2, .025, 1]]) s.tone(147 * k, { len, gain: g, attack: .006, echo: .7 }); },
  asker(s) { for (const [f, at] of [[294, 0], [440, .42], [392, .84]]) { s.tone([f, f], { at, len: 1.7, hold: .4, attack: .09, gain: .09, type: 'triangle', cut: 1800, echo: .7 }); s.tone(f / 2, { at, len: 1.4, hold: .3, attack: .1, gain: .06, echo: .5 }); } },
  dip(s, { out }) { s.hiss(out ? [500, 1900, 900] : [1500, 600, 240], { len: .6, gain: .2, attack: .02, q: .6 }); for (let i = 0; i < 6; i++) bubble(s, s.rnd(260, 700), .06 + i * .07, out ? .03 : .06); },
  stroke(s) { s.hiss([260, 620, 300], { len: .55, gain: .09, attack: .16, q: .9 }); if (s.rnd(0, 1) > .5) bubble(s, s.rnd(380, 720), .25, .04); },
  brine(s) { for (let i = 0; i < 3; i++) s.tone([480 + i * 90, 820 + i * 120], { at: i * .08, len: .07, gain: .09 }); s.bells([1175, 1568], .09, { at: .24, len: .3, gain: .06 }); },
  pearls(s) { for (let i = 0; i < 4; i++) s.tone(1320 + i * 220, { at: i * .07, len: .2, gain: .05, type: 'triangle', echo: .4 }); bubble(s, 560, .1, .06); bubble(s, 760, .22, .06); },
  rillotter(s, { treat }) { const n = treat ? 5 : 2 + Math.floor(s.rnd(0, 2)); for (let i = 0; i < n; i++) { const f = s.rnd(980, 1300); s.tone([f, f * 1.45, f * .95], { at: i * .13, len: .11, attack: .012, gain: .075, type: 'triangle', fm: [1, .18], echo: .3 }); } },
  tilecrab(s, { treat }) { for (const at of treat ? [0, .1, .2, .42, .52] : [0, .11, .3]) { s.hiss(2300, { at, len: .022, gain: .17, q: 5 }); s.tone([880, 700], { at, len: .04, gain: .06, type: 'triangle' }); } },
  gardenback(s, { treat }) { const k = s.rnd(.95, 1.05); s.tone([78 * k, 98 * k, 87 * k, 73 * k], { len: 1.8, hold: .9, attack: .3, gain: .24, type: 'triangle', cut: 520, vib: [3.5, 16], echo: .3 }); s.hiss([260, 480, 240], { len: 1.4, gain: .05, attack: .4, q: 1.1 }); if (treat) s.tone([117 * k, 156 * k, 131 * k], { at: 1, len: 1, hold: .4, attack: .15, gain: .17, type: 'triangle', cut: 700, vib: [5, 18] }); },
  lamplet(s) { const f = s.rnd(880, 1175); s.tone([f, f * 1.5], { len: .9, attack: .12, gain: .035, echo: .8 }); s.tone(f * 2, { at: .2, len: .7, attack: .1, gain: .014, echo: .8 }); },
  threadfin(s) { s.hiss([700, 1700, 900], { len: .22, gain: .06, attack: .03, q: 1 }); for (let i = 0; i < 3; i++) bubble(s, s.rnd(600, 1000), i * .06, .03); },

  // --- The ship, the launch and the landing
  clamps(s) { for (const at of [0, .09]) { s.tone([170, 70], { at, len: .18, gain: .3 }); s.hiss(1400, { at, len: .05, gain: .16 }); metal(s, 260, { at, len: .5, gain: .05, echo: .35 }); } },
  lid(s) { s.hiss([2600, 900], { len: .35, gain: .12, attack: .02, q: .6 }); s.tone([180, 260], { len: .34, hold: .2, attack: .04, gain: .05, type: 'sawtooth', cut: 1100 }); s.tone([210, 85], { at: .36, len: .13, gain: .26 }); s.hiss(1700, { at: .36, len: .04, gain: .13 }); },
  ignite(s) { s.hiss([180, 1500, 500], { len: 1, gain: .34, attack: .06, q: .5 }); s.tone([95, 50], { len: .7, gain: .34 }); },
  touchdown(s) { s.tone([130, 42], { len: .5, gain: .5 }); s.hiss([1200, 250], { len: .9, gain: .3, q: .5 }); metal(s, 170, { at: .02, len: .6, gain: .07 }); s.hiss([3000, 1500], { at: .25, len: .8, gain: .07, attack: .15 }); },
  dive(s) { s.hiss([200, 700, 3200], { len: 1.9, hold: 1, attack: .6, gain: .16, q: .9, echo: .3 }); for (let i = 0; i < 6; i++) s.tone([1200, 1600, 1350, 1800][i % 4], { at: .1 + i * .11, len: .06, gain: .035, type: 'triangle', echo: .4 }); },
};
// The balance between effects, set by measuring them. Anything not listed plays at 1.
export const MIX = {
  grab: 1.6, climb: 3, tap: 3, open: 2.6, close: 2.8, swoosh: 1.5, lock: 2, step: 2.3, jump: 3.6, land: 1.4, splash: 2, cancel: 3, pump: 2, paddle: 3, bubbles: 1.8, seeds: 1.4, juice: 1.3, pop: 1.7,
  munch: 3.2, skitter: 3, slurp: 1.6, hopper: 1.7, hop: 2.6, petalwing: 1.3, cricket: 1.8, peep: 2.4, rattle: 4, ship: .5, hum: .6, turbine: .8, scan: .7, wind: 1.1,
  stack: .6, freezer: .6, slumberback: .7, dig: 2, pipfox: 1.8, bellyskid: 1.8, cinderwing: 1.4, sugar: 1.3, gust: 1.5,
  duskwing: 2.6, drip: 2.2, glintmole: 1.8, hushowl: .7, emberfly: 1.5, mirror: 1.4, lamp: .55, beam: .5,
};
function stoneGrind(s, len, gain) { s.hiss([260, 420, 300], { len, hold: len * .75, attack: .08, gain, q: 1.6 }); s.grains(Math.round(len * 22), len, [500, 1500], { gain: gain * .5, len: .05, q: 2 }); s.tone([62, 74, 58], { len, hold: len * .7, attack: .08, gain: gain * .5, type: 'triangle' }); }

// Sounds that keep going. Each builds its nodes into `out` and returns tune(x), called with a value from 0 to 1.
export function buildLoop(name, ctx, out, noise) {
  const nodes = [], start = n => { n.start(0, n.buffer ? Math.random() * 2 : undefined); nodes.push(n); return n; };
  const rush = (type, f, q, gain) => { const b = ctx.createBufferSource(), k = ctx.createBiquadFilter(), g = ctx.createGain(); b.buffer = noise; b.loop = true; k.type = type; k.frequency.value = f; k.Q.value = q; g.gain.value = gain; b.connect(k).connect(g).connect(out); start(b); return { f: k.frequency, g: g.gain }; };
  const hum = (type, f, gain, cut) => { const o = ctx.createOscillator(), k = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = type; o.frequency.value = f; k.type = 'lowpass'; k.frequency.value = cut; g.gain.value = gain; o.connect(k).connect(g).connect(out); start(o); return { f: o.frequency, g: g.gain }; };
  const sway = (param, rate, depth) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = rate; g.gain.value = depth; o.connect(g).connect(param); start(o); };
  const ease = (param, v) => param.setTargetAtTime(v, ctx.currentTime, .08); let tune = () => {};
  LOOPS[name]({ rush, hum, sway, ease, tune: f => { tune = f; } });
  return { tune, stop() { for (const n of nodes) n.stop(); out.disconnect(); } };
}
export const LOOPS = {
  outflow({ rush, sway }) { const a = rush('bandpass', 620, .8, .2), b = rush('lowpass', 260, .5, .2); sway(a.f, .9, 180); sway(a.g, 2.3, .05); sway(b.g, .6, .05); },       // water leaving through a sluice
  spring({ rush, hum, sway }) { const a = rush('lowpass', 420, .7, .22), b = rush('bandpass', 1300, 1.4, .05); sway(a.g, 1.1, .08); sway(b.f, 1.7, 400); hum('sine', 52, .06, 200); },       // the sea coming in at the mouth
  wellhum({ hum, sway }) { const a = hum('triangle', 73.4, .1, 400), b = hum('sine', 147.2, .05, 900), c = hum('sine', 220.8, .02, 1200); sway(a.g, .17, .04); sway(b.g, .23, .025); sway(c.g, .11, .015); },
  ship({ rush, hum, sway }) { hum('triangle', 110, .1, 400); hum('triangle', 165.6, .05, 500); const a = rush('bandpass', 340, .8, .05); sway(a.g, .11, .02); },
  thrust({ rush, hum, sway }) { const a = rush('lowpass', 420, .6, .5); rush('bandpass', 1300, .6, .12); hum('sawtooth', 58, .1, 260); sway(a.g, 13, .09); },
  heat({ rush, sway }) { const a = rush('bandpass', 560, .5, .42), b = rush('bandpass', 2100, .7, .12); sway(a.g, 7.3, .1); sway(b.g, 11, .05); },
  wind({ rush, sway }) { const a = rush('bandpass', 420, 1.1, .13), b = rush('bandpass', 1150, 1.6, .025); sway(a.f, .13, 170); sway(a.g, .087, .06); sway(b.f, .19, 380); sway(b.g, .23, .018); },
  fall({ rush, sway }) { const a = rush('lowpass', 1500, .4, .16); rush('bandpass', 3200, .5, .06); sway(a.g, 1.7, .02); },
  stream({ rush, sway }) { const a = rush('bandpass', 900, 1.5, .16), b = rush('bandpass', 2300, 2.2, .06); sway(a.f, 1.3, 260); sway(a.g, 2.9, .05); sway(b.f, 2.1, 600); sway(b.g, 3.7, .03); },
  turbine({ rush, hum, sway }) { const a = rush('bandpass', 240, 1, .3); sway(a.g, 2.16, .12); hum('sawtooth', 73, .09, 420); hum('triangle', 147.5, .06, 600); },
  lamp({ hum, rush, sway }) { const a = hum('sawtooth', 120, .05, 900); hum('sawtooth', 120.7, .04, 1500); hum('square', 240, .012, 2600); rush('bandpass', 4200, 3, .012); sway(a.g, 7.7, .012); },       // the buzz of an everlamp
  beam({ hum, sway }) { const a = hum('sine', 660, .03, 3000), b = hum('sine', 990.8, .02, 3000); hum('triangle', 330.4, .03, 900); sway(a.g, .7, .014); sway(b.g, 1.1, .012); },
  waves({ rush, sway }) { const a = rush('lowpass', 650, .4, .2), b = rush('bandpass', 1900, .6, .03); sway(a.g, .13, .09); sway(a.f, .09, 220); sway(b.g, .17, .022); },
  gale({ rush, sway }) { const a = rush('bandpass', 620, .9, .2), b = rush('bandpass', 1700, 2.4, .035); sway(a.f, .31, 240); sway(a.g, .43, .05); sway(b.f, .23, 500); },       // wind on ERIS itself
  stack({ rush, hum, sway }) { const a = rush('bandpass', 330, 2.2, .2); sway(a.f, .4, 60); rush('bandpass', 1400, 3, .03); const b = hum('triangle', 82, .1, 300); sway(b.g, 3.1, .03); },
  fire({ rush, hum, sway }) { const a = rush('lowpass', 340, .6, .14), b = rush('bandpass', 2300, 5, .05); sway(a.g, 5.3, .05); sway(b.g, 9.7, .045); sway(b.f, 7.1, 900); hum('sine', 70, .03, 200); },
  freezer({ rush, hum, sway }) { hum('sawtooth', 55, .09, 260); const a = hum('triangle', 110.6, .07, 500), b = rush('bandpass', 260, 1.2, .2); sway(a.g, 1.4, .03); sway(b.g, 1.4, .1); },
  drone({ hum, sway }) { const a = hum('sawtooth', 98, .05, 420), b = hum('sawtooth', 146.6, .035, 520); hum('sine', 49, .08, 200); sway(a.g, 5.3, .02); sway(b.g, 6.1, .016); },       // a call horn between its notes
  lift({ hum, rush, sway }) { const a = hum('sawtooth', 65.4, .06, 300), b = hum('triangle', 98.6, .06, 500); hum('sine', 196.5, .016, 900); const c = rush('bandpass', 620, 4, .05); sway(a.g, 2.6, .035); sway(b.f, .21, 5); sway(c.f, .37, 260); },       // a gravity engine with nothing to hold it back
  gust({ rush, sway }) { const a = rush('bandpass', 760, .9, .16), b = rush('bandpass', 1700, 1.6, .05); sway(a.f, .5, 200); sway(a.g, .8, .04); sway(b.f, .7, 420); },
  gliding({ rush, sway, ease, tune }) { const a = rush('bandpass', 700, .7, .15), b = rush('bandpass', 2100, 1.4, .03); sway(a.g, 1.3, .03); tune(x => { ease(a.f, 480 + x * 620); ease(b.f, 1500 + x * 1500); }); },
  rain({ rush, sway }) { const a = rush('highpass', 2600, .4, .07), b = rush('bandpass', 1100, .6, .07); sway(a.g, .6, .015); sway(b.g, .9, .02); },
  shower({ rush, sway }) { const a = rush('highpass', 3200, .4, .055), b = rush('bandpass', 1300, .5, .06), c = rush('bandpass', 380, .7, .04); sway(a.g, .41, .014); sway(b.g, .67, .018); sway(c.g, .23, .015); },       // rain all around, for any planet
  bluster({ rush, sway }) { const a = rush('bandpass', 520, .8, .17), b = rush('bandpass', 1500, 2, .035); sway(a.f, .27, 210); sway(a.g, .37, .07); sway(b.f, .21, 480); sway(b.g, .53, .018); },       // the wind of a squall or a dust storm
  hum({ hum, sway }) { const a = hum('sawtooth', 98, .05, 700); hum('sawtooth', 98.8, .05, 700); hum('sine', 294, .03, 900); sway(a.g, .8, .02); },
  scan({ hum, rush, sway, ease, tune }) { const a = hum('triangle', 440, .06, 3000), b = hum('sine', 663, .045, 4000), c = rush('bandpass', 2600, 5, .05); sway(a.g, 11, .04); sway(b.g, 16, .025); tune(x => { ease(a.f, 440 + x * 440); ease(b.f, 663 + x * 663); ease(c.f, 2200 + x * 2400); }); },
};
