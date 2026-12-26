// Plays the scores. It is told where ERIS is and how things are there, and does the rest: gets instruments ready, brings parts in and out,
// changes from the hurt version to the healed one, rests, and steps aside for sounds that matter.
import { SCORES } from './scores.js';
import { barOf, range, read, weight } from './notes.js';
import { VOICES, cell, keyOf, sample } from './voices.js';

const FRONT = { pad: .36, bass: .85, arp: .95, line: 1.35 };       // tunes in front, held chords at the back
const AHEAD = .6;                       // seconds of music planned in advance, so a slow frame is never heard
// Sounds that carry news or a tune of their own. The music drops to `to` for `sec` seconds.
export const MOMENTS = {
  healed: [.02, 7], complete: [.2, 3.2], pondfull: [.35, 2.4], found: [.45, 1.5], friend: [.6, 1.4], answered: [.15, 3.2], horn: [.1, 1.6], stone: [.1, 1.6], boom: [.15, 3], reply: [.02, 4.5], faraway: [.05, 5], emit: [.2, 2], listen: [.25, 3],
  weigh: [.3, 4.5], sling: [.1, 4], sunlift: [.25, 3], shutter: [.4, 2.4], dawn: [.45, 1.6], lampout: [.4, 2], shatter: [.3, 2], cloudwhale: [.55, 4], callbell: [.4, 2], thunder: [.5, 3],
};

export function makeBand(ctx, to) {
  const LEVEL = .14, bus = ctx.createGain(), duck = ctx.createGain(), aside = ctx.createGain(), send = ctx.createGain(); bus.gain.value = LEVEL; bus.connect(duck).connect(aside).connect(to);
  // Two crossed echoes instead of a reverb: far cheaper, and the held voices are soft enough already
  const cut = ctx.createBiquadFilter(), l = ctx.createDelay(1), r = ctx.createDelay(1), back = ctx.createGain(), left = ctx.createStereoPanner(), right = ctx.createStereoPanner(); cut.type = 'lowpass'; cut.frequency.value = 2300; l.delayTime.value = .33; r.delayTime.value = .41; back.gain.value = .42; left.pan.value = -.7; right.pan.value = .7;
  send.connect(cut).connect(l).connect(r).connect(back).connect(cut); l.connect(left).connect(bus); r.connect(right).connect(bus);
  const ready = new Map(), queue = []; let work = null, now = null, want = { id: '' }, clear = 0, hushed = 0, heldBack = 0; const old = new Set();

  // --- Samples, made a few milliseconds at a time
  const buffer = key => ready.get(key);
  function order(version, beats, first) {
    const keys = []; for (const [name, set] of Object.entries(range(version, beats))) for (const m of set) { const k = keyOf(name, m); if (!ready.has(k) && !keys.includes(k)) keys.push(k); }
    for (const k of keys) { const i = queue.indexOf(k); if (i >= 0) { if (!first) continue; queue.splice(i, 1); } if (work?.key !== k) first ? queue.unshift(k) : queue.push(k); } return !keys.length;
  }
  function prepare(ms) {
    const end = performance.now() + ms;
    while (performance.now() < end) {
      if (!work) { const key = queue.shift(); if (!key) return; const [name, m] = key.split(':'); work = { key, run: sample(name, +m) }; }
      const { value, done } = work.run.next(); if (!done) continue;
      const b = ctx.createBuffer(value.sides.length, value.sides[0].length, value.rate); value.sides.forEach((s, i) => b.copyToChannel(s, i)); ready.set(work.key, b); work = null;
    }
  }

  // --- One note. A held instrument goes on until it is told to stop.
  function sound(name, midi, t, level, out) {
    const v = VOICES[name], b = buffer(keyOf(name, midi)); if (!b) return null; const src = ctx.createBufferSource(), g = ctx.createGain(), at = Math.max(t, ctx.currentTime); let sway = null; src.buffer = b; src.playbackRate.value = 2 ** ((midi - cell(name, midi)) / 12);
    level *= Math.min(1.15, 2 ** ((64 - midi) / 40)); if (v.held) { src.loop = true; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(level, at + v.attack); } else g.gain.setValueAtTime(level, at);
    if (v.sway) { sway = ctx.createOscillator(); const d = ctx.createGain(); sway.frequency.value = 4.7; d.gain.setValueAtTime(0, at); d.gain.linearRampToValueAtTime(v.sway * src.playbackRate.value, at + .7); sway.connect(d).connect(src.playbackRate); sway.start(at); }
    src.connect(g).connect(out); src.start(at, v.held ? Math.random() * b.duration : 0); src.onended = () => g.disconnect();
    return { stop(when) { const e = Math.max(when, at + (v.held ? v.attack : 0)), k = v.release || .3; g.gain.setValueAtTime(level, e); g.gain.setTargetAtTime(0, e, k / 2); src.stop(e + k * 4); sway?.stop(e + k * 4); } };
  }

  // --- A version of a score being played
  function begin(id, how, t, pass = 0) {
    const score = SCORES[id], version = score[how], out = ctx.createGain(); out.gain.value = score.level ?? 1; out.connect(bus);
    const parts = version.parts.map(p => { const g = ctx.createGain(), pan = ctx.createStereoPanner(), wet = ctx.createGain(), w = weight(p, want.health, want.night); pan.pan.value = p.pan || 0; g.gain.value = w; wet.gain.value = VOICES[p.on].wet; g.connect(pan).connect(out); pan.connect(wet); return { p, g, wet, w, on: new Map() }; });
    const wet = ctx.createGain(); wet.gain.value = score.level ?? 1; wet.connect(send); for (const q of parts) q.wet.connect(wet);
    return { id, how, score, version, out, wet, parts, t, pass, bar: 0, bars: read(version).chords.length, over: false };
  }
  function quiet(q, t) { for (const v of q.on.values()) v.stop(t); q.on.clear(); }
  function end(m, t, fade) {
    for (const n of [m.out, m.wet]) { n.gain.setValueAtTime(m.score.level ?? 1, t); n.gain.setTargetAtTime(0, t, fade / 3); } for (const q of m.parts) quiet(q, t + fade); m.gone = t + fade + 5; old.add(m);
  }
  function playBar(m) {
    const { beats, bpm } = m.score, beat = 60 / bpm;
    for (const q of m.parts) {
      const silent = q.w < .012;
      for (const e of barOf(m.version, q.p, beats, m.pass, m.bar)) {
        const t = m.t + e.at * beat;
        if (q.p.play === 'pad') { const notes = silent ? [] : e.midi; for (const [k, v] of q.on) if (!notes.includes(k)) { v.stop(t); q.on.delete(k); } for (const k of notes) if (!q.on.has(k)) { const v = sound(q.p.on, k, t, FRONT.pad, q.g); if (v) q.on.set(k, v); } }
        else if (!silent) { const late = q.p.play === 'bass' ? 0 : Math.random() * .014, v = sound(q.p.on, e.midi, t + late, e.vel * FRONT[q.p.play] * (.95 + Math.random() * .1), q.g); if (v && (VOICES[q.p.on].held || VOICES[q.p.on].release)) v.stop(t + late + e.len * beat * .97); }
      }
    }
    m.t += beats * beat; if (++m.bar < m.bars) return; m.bar = 0;
    if (++m.pass < m.version.passes) return; for (const q of m.parts) quiet(q, m.t); m.pass = 0; if (m.score.once) m.over = true; m.t += m.version.rest;
  }
  const versionOf = (id, health) => SCORES[id].hurt && health < .985 ? 'hurt' : 'well';

  function plan() {
    const t = ctx.currentTime, id = SCORES[want.id] ? want.id : ''; for (const m of old) if (t > m.gone) { m.out.disconnect(); m.wet.disconnect(); old.delete(m); }
    const how = id && versionOf(id, want.health);
    if (now && (now.id !== id || now.how !== how)) {
      const kin = id && now.score.kin && now.score.kin === SCORES[id].kin, wait = kin && (now.bar % 4 || now.pass + now.bar === 0) && !(now.t > t + 6);       // finish the phrase, unless it is resting
      if (!wait) { const healed = now.id === id && how === 'well'; if (kin && now.t < t + 6) { clear = now.t; end(now, now.t, 2.5); } else { end(now, t, healed ? 1 : 2.4); clear = t + (healed ? 6.4 : !id || SCORES[id].once ? .2 : 1.6); } now = null; if (id) want.pass = healed ? 1 : 0; }       // a world that has just healed starts with its tune
    }
    if (!now && id) { const s = SCORES[id]; if (!order(s[how], s.beats, true)) return; now = begin(id, how, Math.max(t + .12, clear), want.pass || 0); want.pass = 0; if (s.hurt && how === 'hurt') order(s.well, s.beats); for (const then of { question: ['ending'], title: ['ship', 'intro'], intro: ['ship'] }[id] || []) order(SCORES[then].well, SCORES[then].beats); }       // what comes next gets ready early
    if (!now) return;
    if (now.t < t - .05) now.t = t + .05;       // the page was busy: pick the music up from here
    for (const q of now.parts) { const w = weight(q.p, want.health, want.night); if (Math.abs(w - q.w) > .01 || !w !== !q.w) q.g.gain.setTargetAtTime(q.w = w, t, 1.4); }
    while (!now.over && now.t < t + AHEAD) playBar(now);
  }
  return {
    ready, plan, prepare, get playing() { return now && { id: now.id, how: now.how, pass: now.pass, bar: now.bar, over: now.over, next: now.t }; }, get waiting() { return queue.length + (work ? 1 : 0); }, get aside() { return hushed; },
    // health: 0 hurt to 1 well. night: 0 to 1. hush: how far the music steps back, 1 for silence
    set(id, { health = 1, night = 0, hush = 0 } = {}) { want.id = id; want.health = health; want.night = night; if (Math.abs(hush - hushed) > .01 || !hush !== !hushed) aside.gain.setTargetAtTime(1 - (hushed = hush), ctx.currentTime, .5); },
    // A sound effect with something to say
    moment(name, wait = 0) {
      const m = MOMENTS[name]; if (!m) return; const [low, sec] = m, t = ctx.currentTime + wait; if (!wait && ctx.currentTime < heldBack && low >= duck.low) { return; }       // something louder has the floor
      duck.low = low; heldBack = t + sec; duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(low, t, .09); duck.gain.setTargetAtTime(1, t + sec, .9);
    },
    stop() { if (now) { end(now, ctx.currentTime, .4); now = null; clear = 0; } },
  };
}
