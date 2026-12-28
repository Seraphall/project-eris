// Plays the sounds in sfx.js: volume, position, and waking up on the first tap, because browsers stay silent until then.
//   sound.play('gate', { at: { x, z } })        plays once; leave out `at` for sounds that belong to ERIS or the menus
//   sound.loop('stream', .5, { at: { x, z } })  sets how loud a lasting sound is; 0 fades it out
//   sound.music('meadow', { health, night, hush })  says every frame where ERIS is and how things are there; music/band.js does the rest
//   sound.score('ending', state)                plays a piece instead of the place's own music; sound.score('') goes back
import { EFFECTS, MIX, buildLoop, makeKit } from './sfx.js';
import { makeBand } from './music/band.js';

// The mixing desk for one audio context. Works on an offline context too, which is how levels can be measured.
export function makeDesk(ctx) {
  const main = ctx.createGain(), limit = ctx.createDynamicsCompressor(), send = ctx.createGain(), echo = ctx.createConvolver(), ears = { x: 0, z: 0, yaw: 0 }, loops = {}, last = {};
  limit.threshold.value = -14; limit.ratio.value = 6; limit.attack.value = .004; limit.release.value = .2; const drive = ctx.createGain(), music = ctx.createGain(); drive.gain.value = 2.4; const damp = ctx.createBiquadFilter(); damp.type = 'lowpass'; damp.Q.value = .5; damp.frequency.value = 20000; main.connect(damp).connect(drive).connect(limit).connect(ctx.destination); music.connect(damp); let sunk = 0;       // music goes through the limiter too, so a loud effect pushes it down a little. damp takes away the high notes under water
  const n = Math.round(ctx.sampleRate * 1.6), tail = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = tail.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { low += (Math.random() * 2 - 1 - low) * .35; d[i] = low * (1 - i / n) ** 3; } }
  echo.buffer = tail; send.connect(echo).connect(main);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const kit = makeKit(ctx, noise);
  // How loud and how far to the side a place is from where ERIS stands
  function hear(at, reach) {
    if (!at) return [1, 0]; const dx = at.x - ears.x, dz = at.z - ears.z, dist = Math.hypot(dx, dz), near = Math.max(0, 1 - dist / reach);
    return [near * near, (dx * Math.cos(ears.yaw) - dz * Math.sin(ears.yaw)) / Math.max(dist, 3) * .7];
  }
  // Small horns: thin at the bottom, and loudest where a voice carries
  function brass() { const thin = ctx.createBiquadFilter(), bell = ctx.createBiquadFilter(); thin.type = 'lowshelf'; thin.frequency.value = 240; thin.gain.value = -5; bell.type = 'peaking'; bell.frequency.value = 1150; bell.Q.value = .8; bell.gain.value = 7; thin.connect(bell); return { in: thin, out: bell }; }
  return {
    main, music, loops, under(k) { if (Math.abs(k - sunk) > .03 || k !== sunk && (k < .01 || k > .99)) damp.frequency.setTargetAtTime(20000 * .045 ** (sunk = k), ctx.currentTime, .06); }, listen(x, z, yaw) { ears.x = x; ears.z = z; ears.yaw = yaw; },
    play(name, { at, reach = 22, gain = 1, pitch = 1, wait = 0, horns = false, ...more } = {}) {       // horns: played by the sound emitter
      if (!EFFECTS[name]) { console.warn(`There is no sound called ${name}`); return false; }       // a missing sound must never stop the game
      const [near, side] = hear(at, reach), level = near * gain * (MIX[name] ?? 1), t = ctx.currentTime + wait; if (level < .015 || Math.abs(t - (last[name] ?? -9)) < .03) return false; last[name] = t;
      const out = ctx.createGain(), pan = ctx.createStereoPanner(), wet = ctx.createGain(); out.gain.value = wet.gain.value = level; pan.pan.value = side; if (horns) { const b = brass(); out.connect(b.in); b.out.connect(pan); } else out.connect(pan); pan.connect(main); wet.connect(send);
      // Take it off the desk once it has ended. Browsers go on mixing a finished sound until they next tidy their memory, which can take minutes: by then thousands of silent ones use up all the time there is for sound, which gets choppy and goes out.
      const k = kit(t + .005, pitch, out, wet); EFFECTS[name](k, more); k.done(() => { pan.disconnect(); wet.disconnect(); }); return true;
    },
    loop(name, level, { at, reach = 22, tune } = {}) {
      const [near, side] = hear(at, reach); level *= near * (MIX[name] ?? 1); let l = loops[name]; if (level < .004) level = 0;
      if (!l) { if (!level) return; const out = ctx.createGain(), pan = ctx.createStereoPanner(); out.gain.value = 0; out.connect(pan).connect(main); l = loops[name] = { ...buildLoop(name, ctx, out, noise), out, pan, level: 0, side: 0, x: -1, quiet: 0 }; }
      if (tune !== undefined && Math.abs(tune - l.x) > .02) l.tune(l.x = tune);
      if (level && Math.abs(side - l.side) > .02) l.pan.pan.setTargetAtTime(l.side = side, ctx.currentTime, .08);
      if (Math.abs(level - l.level) > .012 || !level !== !l.level) { l.out.gain.setTargetAtTime(l.level = level, ctx.currentTime, .09); if (!level) l.quiet = ctx.currentTime; }
      if (!level && ctx.currentTime - l.quiet > 1.2) { l.stop(); l.pan.disconnect(); delete loops[name]; }       // silent loops cost nothing
    },
  };
}

const KEYS = { effects: 'eris.volume', music: 'eris.music' }, LOUD = { effects: .8, music: .7 };
export const sound = (() => {
  let ctx = null, desk = null, band = null, store = null, woken = -1e9, resting = 0, closed = false, piece = '', mood = {}; const volume = { ...LOUD }, before = { ...LOUD }, watch = [];
  const any = () => volume.effects > 0 || volume.music > 0, live = () => !!desk && volume.effects > 0 && (ctx.state === 'running' || performance.now() - woken < 1000);
  // Called when the page opens, which is enough where the browser lets a game make sound by itself, as for an installed one.
  // Then on every press: elsewhere the first one is allowed to start the sound, and phones sometimes need another after a call or a locked screen
  function wake() {
    if (closed || !any() || document.hidden || ctx?.state === 'running') return;
    try { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); desk = makeDesk(ctx); desk.main.gain.value = volume.effects; desk.music.gain.value = volume.music; band = makeBand(ctx, desk.music); } woken = performance.now(); ctx.resume()?.catch?.(() => {}); } catch { ctx = desk = band = null; }
  }
  function rest() { clearTimeout(resting); if (!ctx) return wake(); if (document.hidden) ctx.suspend().catch(() => {}); else if (!any()) resting = setTimeout(() => ctx.suspend().catch(() => {}), 250); else wake(); }
  function apply() { for (const k in volume) { if (volume[k]) before[k] = volume[k]; store?.set(KEYS[k], String(volume[k])); } if (desk) { desk.main.gain.setTargetAtTime(volume.effects, ctx.currentTime, .03); desk.music.gain.setTargetAtTime(volume.music, ctx.currentTime, .05); } rest(); for (const f of watch) f(volume); }
  // kind: 'effects' or 'music'
  function setVolume(kind, v) { volume[kind] = Math.min(1, Math.max(0, v)); apply(); }
  setInterval(() => {
    if (!band || ctx.state !== 'running' || !volume.music) return; band.plan(); const p = band.playing; if (piece && p?.id === piece && p.over && ctx.currentTime > p.next + 8) piece = '';       // a piece that has ended leaves a silence, then hands back
  }, 100).unref?.();       // only Node has unref: a test that loads this file can end
  return {
    start(saves) {
      store = saves; for (const k in volume) { const kept = parseFloat(saves.get(KEYS[k])); if (kept >= 0 && kept <= 1) volume[k] = kept; else if (k === 'music' && !volume.effects) volume.music = 0; if (volume[k]) before[k] = volume[k]; }       // whoever had the sound off before there was music keeps it off
      for (const n of ['mousedown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(n, wake, true); document.addEventListener('visibilitychange', rest);
    },
    wake, get on() { return any(); }, get band() { return band; }, volume: kind => volume[kind], setVolume, onVolume(f) { watch.push(f); f(volume); },
    // ms: how much of this frame may go into getting instruments ready
    // Everything off, or back to how it was
    mute() { const off = any(); for (const k in volume) volume[k] = off ? 0 : before[k]; apply(); },
    music(id, state, ms = 3) { if (!band || !volume.music) { if (band?.playing) band.stop(); return; } band.set(piece || id, piece ? mood : state); band.prepare(ms); },
    score(name = '', state = {}) { piece = name; mood = state; },
    listen(x, z, yaw) { desk?.listen(x, z, yaw); }, under(k) { desk?.under(k); },       // under: how far the ears are under water, 0 to 1
    play(name, o) { if (live() && desk.play(name, o)) band.moment(name, o?.wait); },
    // The page has just reloaded itself, halfway through a trip. Browsers that let the sound go on do so because the player pressed something on the page before; the others wait for the next press.
    carry(loops) { wake(); if (desk) for (const n in loops) desk.loop(n, volume.effects ? loops[n] : 0); },
    loop(name, level, o) { if (desk && (ctx.state === 'running' || !level)) desk.loop(name, volume.effects ? level : 0, o); },
    chirp(mood, wait = 0) { this.play('chirp', { mood: mood || 'neutral', wait }); },
    close() { closed = true; clearTimeout(resting); const old = ctx; ctx = desk = band = null; old?.close().catch(() => {}); },       // for good: another page takes over
    hush() { if (desk) for (const n of Object.keys(desk.loops)) desk.loop(n, 0); },
  };
})();

// Sounds at set moments of a filmed sequence. cues: [seconds, effect, options]. Call it with the time every frame.
export function makeCues(cues) { let i = 0; return t => { while (i < cues.length && t >= cues[i][0]) { const [, name, o] = cues[i++]; if (name === 'chirp') sound.chirp(o); else sound.play(name, o); } }; }
