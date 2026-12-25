// Plays the sounds in sfx.js: volume, position, and waking up on the first tap, because browsers stay silent until then.
//   sound.play('gate', { at: { x, z } })        plays once; leave out `at` for sounds that belong to ERIS or the menus
//   sound.loop('stream', .5, { at: { x, z } })  sets how loud a lasting sound is; 0 fades it out
import { EFFECTS, MIX, buildLoop, makeKit } from './sfx.js';

// The mixing desk for one audio context. Works on an offline context too, which is how levels can be measured.
export function makeDesk(ctx) {
  const main = ctx.createGain(), limit = ctx.createDynamicsCompressor(), send = ctx.createGain(), echo = ctx.createConvolver(), ears = { x: 0, z: 0, yaw: 0 }, loops = {}, last = {};
  limit.threshold.value = -14; limit.ratio.value = 6; limit.attack.value = .004; limit.release.value = .2; const drive = ctx.createGain(); drive.gain.value = 2.4; const damp = ctx.createBiquadFilter(); damp.type = 'lowpass'; damp.Q.value = .5; damp.frequency.value = 20000; main.connect(damp).connect(drive).connect(limit).connect(ctx.destination); let sunk = 0;       // damp takes away the high notes under water
  const n = Math.round(ctx.sampleRate * 1.6), tail = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = tail.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { low += (Math.random() * 2 - 1 - low) * .35; d[i] = low * (1 - i / n) ** 3; } }
  echo.buffer = tail; send.connect(echo).connect(main);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const kit = makeKit(ctx, noise);
  // How loud and how far to the side a place is from where ERIS stands
  function hear(at, reach) {
    if (!at) return [1, 0]; const dx = at.x - ears.x, dz = at.z - ears.z, dist = Math.hypot(dx, dz), near = Math.max(0, 1 - dist / reach);
    return [near * near, (dx * Math.cos(ears.yaw) - dz * Math.sin(ears.yaw)) / Math.max(dist, 3) * .7];
  }
  return {
    main, loops, under(k) { if (Math.abs(k - sunk) > .03 || k !== sunk && (k < .01 || k > .99)) damp.frequency.setTargetAtTime(20000 * .045 ** (sunk = k), ctx.currentTime, .06); }, listen(x, z, yaw) { ears.x = x; ears.z = z; ears.yaw = yaw; },
    play(name, { at, reach = 22, gain = 1, pitch = 1, wait = 0, ...more } = {}) {
      const [near, side] = hear(at, reach), level = near * gain * (MIX[name] ?? 1), t = ctx.currentTime + wait; if (level < .015 || Math.abs(t - (last[name] ?? -9)) < .03) return; last[name] = t;
      const out = ctx.createGain(), pan = ctx.createStereoPanner(), wet = ctx.createGain(); out.gain.value = wet.gain.value = level; pan.pan.value = side; out.connect(pan).connect(main); wet.connect(send);
      EFFECTS[name](kit(t + .005, pitch, out, wet), more);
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

const KEY = 'eris.volume', LOUD = .8;
export const sound = (() => {
  let ctx = null, desk = null, store = null, volume = LOUD, before = LOUD, woken = -1e9, resting = 0; const watch = [];
  const live = () => !!desk && volume > 0 && (ctx.state === 'running' || performance.now() - woken < 1000);
  // Called on every press: the first one is allowed to start the sound, and phones sometimes need another after a call or a locked screen
  function wake() {
    if (!volume || document.hidden || ctx?.state === 'running') return;
    try { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); desk = makeDesk(ctx); desk.main.gain.value = volume; } woken = performance.now(); ctx.resume()?.catch?.(() => {}); } catch { ctx = desk = null; }
  }
  function rest() { clearTimeout(resting); if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else if (!volume) resting = setTimeout(() => ctx.suspend().catch(() => {}), 250); else wake(); }
  function setVolume(v) {
    volume = Math.min(1, Math.max(0, v)); if (volume) before = volume; store?.set(KEY, String(volume)); if (desk) desk.main.gain.setTargetAtTime(volume, ctx.currentTime, .03); rest(); for (const f of watch) f(volume);
  }
  return {
    start(saves) {
      store = saves; const kept = parseFloat(saves.get(KEY)); if (kept >= 0 && kept <= 1) volume = kept; if (volume) before = volume;
      for (const n of ['mousedown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(n, wake, true); document.addEventListener('visibilitychange', rest);
    },
    get volume() { return volume; }, setVolume, mute() { setVolume(volume ? 0 : before); }, onVolume(f) { watch.push(f); f(volume); },
    listen(x, z, yaw) { desk?.listen(x, z, yaw); }, under(k) { desk?.under(k); },       // under: how far the ears are under water, 0 to 1
    play(name, o) { if (live()) desk.play(name, o); },
    loop(name, level, o) { if (desk && ctx.state === 'running') desk.loop(name, level, o); },
    chirp(mood, wait = 0) { this.play('chirp', { mood: mood || 'neutral', wait }); },
    hush() { if (desk) for (const n of Object.keys(desk.loops)) desk.loop(n, 0); },
  };
})();

// Sounds at set moments of a filmed sequence. cues: [seconds, effect, options]. Call it with the time every frame.
export function makeCues(cues) { let i = 0; return t => { while (i < cues.length && t >= cues[i][0]) { const [, name, o] = cues[i++]; if (name === 'chirp') sound.chirp(o); else sound.play(name, o); } }; }
