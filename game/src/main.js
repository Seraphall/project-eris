// Starts the game and runs it: the title, then the ship and its star map, then the trip down, then the planet itself.
import './style.css';
import * as T from 'three';
import ERIS from './eris.js';
import { buildSpace } from './space.js';
import { play } from './play.js';
import { USUAL } from './camera.js';
import { makeTitleSettings } from './settings.js';
import { binds } from './binds.js';
import { device, startDevice } from './device.js';
import { dress } from './cursor.js';
import { makePad } from './pad.js';
import { makeControls } from './controls.js';
import { makeMenus } from './menus.js';
import { makeFullscreen } from './fullscreen.js';
import { makeTaps } from './tap.js';
import { makeInstall } from './pwa/install.js';
import { meadow } from './meadow.js';
import { forest } from './night/forest.js';
import { coast } from './coast/coast.js';
import { sky } from './sky/sky.js';
import { city } from './city/city.js';
import { ice } from './ice/ice.js';
import { PLANETS, byId } from './entries.js';
import { enliven } from './nature/nature.js';
import { extend } from './areas/areas.js';
import { makeFront } from './front.js';
import { AUTO, domeLog, health, landed, makeSaves } from './save.js';
import { sound } from './sound.js';
import { makeShip } from './ship/ship.js';
import { recovered } from './ship/records.js';
import { makeRide } from './ride.js';
import { brief } from './brief.js';
import { END as FILM, dark, lineAt } from './intro.js';
import { MODES, makeFrames, makeShadowClock, rateOf, speed, thriftyLamps } from './thrift.js';
import { makeBundle } from './bundle.js';
import { arrived, host, nextPage } from './turn.js';

const GROUND = Object.fromEntries(Object.entries({ meadow, forest, coast, sky, ice, city }).map(([id, p]) => [id, extend(enliven(p))]));       // the planets that can be landed on
const RUMBLE = { up: { thrust: .3 }, down: { thrust: .15, heat: .5 } };       // how loud the engines and the hot air are inside the pod, on the way up and down
const $ = s => document.querySelector(s), canvas = $('#view'), flash = $('#flash'), skip = $('#skip');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;       // no camera flights for people who asked for less motion

function start() {
  thriftyLamps();
  const gl = new T.WebGLRenderer({ canvas, context: canvas.getContext('webgl2', { alpha: false, stencil: false, antialias: true, powerPreference: 'high-performance' }) || undefined }); { const c = gl.getContext(); ERIS.uniforms.uSoft.value = c.getParameter(c.SAMPLES) >= 4 ? 1 : 0; }       // the canvas itself is never see-through, whatever fades in it
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.shadowMap.autoUpdate = false;       // draw says when
  const saves = makeSaves({ getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v), removeItem: k => localStorage.removeItem(k) }); sound.start(saves); binds.load(saves); dress(ERIS.skins.silver);
  const pad = makePad(), controls = makeControls({ pad }); startDevice(); pad.onAny = () => { if (navigator.userActivation?.isActive !== false) sound.wake(); };       // some browsers don't let a controller start the sound
  const offer = () => { skip.hidden = false; skip.focus({ preventScroll: true }); };       // shows Skip, for a scene that has just started
  const ride = makeRide({ store: saves, calm }); const packed = ride.resume(); if (packed) sound.carry(RUMBLE.up); else sound.wake(); let trip = null, rushed = false, still = false, opening = false, seen = null, woke = '';       // trip: { id, film } on the way back from a planet. rushed: the player has skipped ahead. still: the world waits behind the loading screen. opening: a new game's film is on, or about to be. seen: ends the film. woke: the world on which the battery ran out, until that has been said
  const eris = ERIS.designs.eris(); let space = buildSpace(eris, GROUND), game = null, hub = null, walking = false, clock = 0, busy = false, painted = {}, planet = meadow; space.state.calm = space.rooms.state.calm = calm;

  const front = makeFront({
    saves, onGo: go, onBoard: board, onScreen: name => { const mode = name === 'planets' || name === 'dome' ? name : 'title'; if (space.state.mode !== mode) space.go(mode, walking ? { from: hub.cam } : {}); walking = false; look('front'); }, onPick: (i, lap) => { space.state.pick = i; if (lap) space.lap(lap); },
    // The ecodomes: logs has what was scanned on each world. onLook(id) is about one thing in the dome that ERIS leans in to.
    onDomes: logs => space.rooms.fill(logs), onLook: id => { space.rooms.pick(id); if (id) { space.react(byId[id].kind === 'Animal' ? 'love' : 'happy', 2.2); sound.play(byId[id].kind === 'Animal' ? id : 'lock'); } },
    onSlot: n => { const s = saves.read(n), v = Object.hasOwn(ERIS.skins, s?.skin) ? s.skin : 'silver', ok = PLANETS.filter(p => p.open); eris.setSkin(v); dress(ERIS.skins[v]); for (const p of ok) { const k = health(s, p.id); if (k !== painted[p.id]) space.setHealth(PLANETS.indexOf(p), painted[p.id] = k); } },
  });
  // --- Sound: a tap for every button that has no sound of its own, and the mute button on the title
  document.addEventListener('click', e => { const b = e.target.closest?.('button'); if (!b || b.matches('#acts *, #touch *, #open, #book, .done, #front nav.pager *, #mute, #settings, #card *, #tune *')) return; sound.play(b.matches('.main') ? 'confirm' : 'tap'); });
  const mute = $('#mute'); mute.onclick = () => { sound.mute(); sound.play('tap'); }; sound.onVolume(() => { mute.classList.toggle('off', !sound.on); mute.setAttribute('aria-label', sound.on ? 'Turn sound off' : 'Turn sound on'); });
  const hush = () => { sound.mute(); (game || walking && hub)?.tell(`Sound ${sound.on ? 'on' : 'off'}`, '{mute} switches it. The volumes are in ERIS\'s menu, under Settings.', { keep: false, sec: 3 }); };
  addEventListener('keydown', e => { if (binds.is(e.code, 'mute') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest?.('input:not([type=range]), textarea')) hush(); }); pad.onPress(a => { if (a === 'mute') hush(); });
  pad.onGone = () => (game || walking && hub)?.tell('Controller disconnected', 'Touch or the keyboard works until it is back.', { keep: false, sec: 5 });

  // --- On the ship. It is built the first time ERIS walks aboard, and waits while the star map is open or ERIS leans in to an ecodome.
  function look(name) { document.body.classList.remove('front', 'film'); if (name) document.body.classList.add(name); }       // which of the screens the page is showing
  async function board(how) {       // how: see front.js. A new game's film runs once everything aboard is built, so that nothing holds up the way from it into ERIS waking up.
    const fresh = how === 'new' && !calm; if (how === 'new') how = 'wake'; opening = fresh;
    if (busy) return; front.show(''); if (hub) { hub.resume(space.cam, space.beside()); space.go('walk'); walking = true; W = 0; ready(); return; }
    const came = trip; trip = null; busy = true; look('film'); flash.className = 'dark wait'; flash.style.opacity = 1; if (came && !ride.on) { prepare('up', came.id, brief(saves.read(AUTO), came.id, 'up'), { gl, eris }); await ride.show('up'); } await frame();
    try {
      saves.write(AUTO, { ...saves.read(AUTO), aboard: true }); const map = i => { hub.pause(); front.open(i); };
      const made = await play(makeShip({ space, grounds: GROUND, how: came?.film && !calm ? 'dock' : how, onMap: map, onDome: i => { hub.pause(); front.lean(i); } }), { gl, eris, canvas, pad, saves, slot: AUTO, film: !calm && (how === 'wake' || !!came?.film), breathe: frame, onReady: ready, onFilm: offer, onLeave: () => onward(), onScene() {}, onMap: map });
      hub = made; W = 0; size(); if (fresh) await film(); space.go('walk'); walking = true; step(1 / 60); await gl.compileAsync(space.scene, hub.cam); space.warm(gl); draw(); await frame(); await landing(!came?.film); last = performance.now(); busy = false;
      flash.className = 'dark clear'; flash.style.opacity = 0; if (document.body.classList.contains('film')) { offer(); }
    } catch (e) { fail(e); }
  }

  // The film before a new game: from the worlds to the charging bay, where ERIS wakes up. Skip goes straight to the waking up, which has its own Skip.
  const tale = $('#tale');
  async function film() {
    space.go('intro', { to: hub.cam }); await gl.compileAsync(space.scene, space.cam); flash.className = 'dark'; offer();
    await new Promise(r => { seen = r; }); seen = null; opening = false; tale.classList.remove('on'); skip.hidden = true;
  }
  function tell(t) { const words = lineAt(t); tale.classList.toggle('on', !!words); if (words && tale.textContent !== words) tale.textContent = words; flash.style.opacity = dark(t); if (t >= FILM) seen?.(); }

  // What the loading screen sounds like. Nothing steps the game while it is up, so this has a timer of its own. The way up already has the ship's music.
  const rumble = way => { for (const n of ['thrust', 'heat']) sound.loop(n, RUMBLE[way]?.[n] || 0); };
  const rumbling = setInterval(() => { if (!ride.on || document.hidden || $('#ride').hidden) return; rumble(ride.way); if (ride.way === 'up' && !game) score(30); }, 60);
  // Small parts are drawn together once a place is complete. ERIS is taken out of that while the loading screen's pictures are drawn.
  const packs = new Map(), prepare = (...a) => { for (const b of packs.values()) b.off(); ride.prepare(...a); for (const b of packs.values()) b.on(); };
  // The end of a loading screen, if there is one: everything is ready, but it stays up long enough to be read, or until Skip
  async function landing(quick) { if (!ride.on) return; still = true; const wait = ride.finish(quick); if (ride.done) { offer(); } await wait; skip.hidden = true; ride.hide(); if (quick) rumble(''); still = false; }       // quick: no scene follows that sets the engines' sound itself
  // Goes on in a new page, see turn.js. In fullscreen this one stays around it, so it has to give everything back.
  const onward = () => nextPage(() => { hold = true; clearInterval(rumbling); sound.close(); gl.dispose(); gl.forceContextLoss(); }, ride.carried());
  // --- The trip back. away(done) plays the way off the planet. The ship is a new page, because a planet can only be built once in each.
  async function home(away) {
    saves.write(AUTO, { ...saves.read(AUTO), aboard: true }); rushed = false; look('film'); prepare('up', planet.id, brief(saves.read(AUTO), planet.id, 'up'), { gl, eris }); const from = { id: planet.id, film: true };
    if (away && !calm) { offer(); await new Promise(away); }
    still = true; skip.hidden = true; sound.music(''); sound.hush(); rumble('up'); await ride.show('up'); from.film = !rushed; saves.next({ to: 'ship', trip: from }); ride.pack(from); onward();
  }

  // --- The trip down
  function go(p) {
    if (busy) return; busy = true; planet = GROUND[p.id]; hub?.close(); sound.score(''); const s = saves.read(AUTO); front.show(''); front.stop(); look('film'); rushed = false; prepare('down', planet.id, brief(s, planet.id, 'down'), { gl, eris }); const known = landed(s, planet.id); space.rooms.fill(PLANETS.map(w => domeLog(s, w.id))); space.go('launch', { quick: known });       // the launch flies past the observatory
    if (calm) return land(false); offer();
  }
  const frame = () => new Promise(r => { const t = setTimeout(r, 120); requestAnimationFrame(() => { clearTimeout(t); setTimeout(r); }); });
  async function land(film) {       // the ground is built behind the white of the atmosphere
    if (space.state.mode === 'gone') return; space.state.mode = 'gone'; skip.hidden = true; sound.loop('ship', 0); if (!film) sound.hush(); rumble('down'); flash.style.opacity = 1; flash.className = ''; await ride.show('down'); await frame();
    try {
      const old = space, made = await play(planet, { gl, eris, canvas, pad, saves, slot: AUTO, film, breathe: frame, onReady: ready, onFilm: offer, onDown: () => { saves.write(AUTO, { ...saves.read(AUTO), aboard: true }); saves.next({ to: 'ship', down: planet.id }); onward(); }, onLeave: away => { if (away !== undefined) return home(away); saves.write(AUTO, { ...saves.read(AUTO), aboard: true }); saves.next({ to: 'ship' }); onward(); }, onScene: scene => { old.dispose(); scene.add(eris.root); } });
      packs.set(made.scene, makeBundle(made.scene, made.sun)); await gl.compileAsync(made.scene, made.cam); still = true; W = 0; game = made; space = null; size(); game.step(1 / 60); draw(); await frame(); await landing(!film); last = performance.now();
      flash.classList.add('clear'); flash.style.opacity = 0; if (film && document.body.classList.contains('film')) { offer(); }
    } catch (e) { fail(e); }
  }
  function ready() { look(''); skip.hidden = true; canvas.focus({ preventScroll: true }); if (woke) { const from = woke; woke = ''; setTimeout(() => hub?.tell('Awake again', `The battery ran out on ${from}. It is full now, and everything ERIS found there is still in its satchel and its log.`, { sec: 9 })); } }
  skip.onclick = () => { if (ride.on) return ride.skip(); if (seen) { flash.style.opacity = 1; return seen(); } rushed = !!game; if (game || walking) (game || hub).skip(); else land(false); };
  addEventListener('keydown', e => { if (e.code === 'Escape' && !skip.hidden) { e.stopImmediatePropagation(); skip.click(); } });

  // --- Swipe between planets, or tap one. ERIS reacts to a tap on the title screen.
  // Leaning in to an ecodome, dragging turns the dome, two fingers or the wheel zoom, and a tap picks something in it.
  let from = null; const fingers = new Map();
  canvas.addEventListener('pointerdown', e => { if (game || walking) return; from = [e.clientX, e.clientY]; if (front.screen !== 'dome') return; if (!fingers.size) fingers.far = 0; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size > 1) fingers.far = 99; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    const was = fingers.get(e.pointerId); if (!was || front.screen !== 'dome') return; const now = [e.clientX, e.clientY], other = [...fingers].find(([id]) => id !== e.pointerId)?.[1]; fingers.set(e.pointerId, now);
    if (other) { const a = Math.hypot(was[0] - other[0], was[1] - other[1]), b = Math.hypot(now[0] - other[0], now[1] - other[1]); if (a > 20 && b > 20) space.rooms.zoomBy(b / a); return; }
    const dx = now[0] - was[0], dy = now[1] - was[1]; if ((fingers.far += Math.hypot(dx, dy)) > 9) space.rooms.drag(dx, dy);
  });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { const mine = fingers.delete(e.pointerId); if (!mine || n !== 'pointerup' || front.screen !== 'dome' || fingers.far > 9) return; front.look(space.rooms.itemAt(e.clientX, e.clientY, space.cam, innerWidth, innerHeight)); });
  canvas.addEventListener('wheel', e => { if (front.screen !== 'dome' || game || walking) return; e.preventDefault(); space.rooms.zoomBy(Math.exp(-Math.sign(e.deltaY) * Math.min(100, Math.abs(e.deltaY)) * .0016)); }, { passive: false });
  canvas.addEventListener('pointerup', e => {
    if (game || walking || !from || !front.screen) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; from = null;
    if (front.screen === 'planets') { if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) front.move(front.pick - Math.sign(dx)); else if (Math.hypot(dx, dy) < 10) { const i = space.worldAt(e.clientX, e.clientY); if (i !== null) front.move(i); } }
    else if (front.screen === 'home') { const mood = ['surprised', 'love', 'happy'][Math.floor(clock * 7) % 3]; space.react(mood); sound.chirp(mood); }
  });

  makeTaps();
  { const k = parseFloat(saves.get('eris.zoom')); makeTitleSettings({ button: $('#settings'), store: saves, zoom: k >= 0 && k <= 1 ? k : USUAL }); }
  makeFullscreen({ button: $('#full'), toggle: $('#wide'), pad });
  Object.assign(front, { look3d: (x, y) => { if (front.screen === 'dome') space.rooms.drag(x * 900, y * 700); }, zoom3d: k => { if (front.screen === 'dome') space.rooms.zoomBy(Math.exp(k)); } });
  pad.context = makeMenus({ front, controls, playing: () => (!!game || walking && !busy) && !still && !document.body.classList.contains('film') });
  if (import.meta.env.MODE === 'pwa') makeInstall({ install: $('#install'), renew: $('#renew'), onHelp: () => front.show('getting'),
    place: () => game || busy ? '' : front.screen === 'home' ? 'title' : walking && !front.screen ? 'ship' : '', onReload: () => { if (walking) { hub.close(); saves.next({ to: 'ship' }); } onward(); } });

  // --- Drawing. If the device can't keep up, draw fewer pixels.
  let W = 0, H = 0, mode = '', pixels = 1, slow = 0, last = 0, hold = false, idle = false;
  function size() { if (mode !== speed.mode) { mode = speed.mode; pixels = Math.min(devicePixelRatio || 1, MODES[mode].sharp); slow = W = 0; } const w = innerWidth, h = innerHeight; if (w === W && h === H || !w || !h) return; W = w; H = h; gl.setPixelRatio(pixels); gl.setSize(w, h, false); (game || space).size(w, h, pixels); hub?.size(w, h); }
  const frames = makeFrames(), shade = makeShadowClock();
  function pace(dt) { slow = dt > Math.max(1 / 42, frames.wanted * 1.35) ? slow + dt : Math.max(0, slow - dt * 2); if (slow > 1.5 && pixels > .8) { pixels = Math.max(.75, pixels * .8); slow = 0; W = 0; } }
  const draw = (shadows = true) => { size(); gl.shadowMap.needsUpdate = shadows; const v = game || (walking ? hub : space); packs.get(v.scene)?.before(v.cam); gl.render(v.scene, v.cam); };
  // The music for the title and the ship, which gains a player for every world that has recovered. play.js does the planets.
  let told = -1, share = 0;
  function score(ms) {       // ms: see sound.music
    const { mode } = space.state; if (mode === 'launch') return sound.music(''); if (opening) return sound.music(mode === 'intro' ? 'intro' : 'title', {}, ms);
    if ((told -= 1) < 0) { told = 60; const s = saves.read(AUTO), open = PLANETS.filter(p => p.open); share = s ? recovered(s) / open.length : 0; }
    sound.music(!walking && (front.screen === 'home' || front.screen === 'slots') ? 'title' : 'ship', { health: share }, ms);
  }
  function step(dt) {
    if (game) { game.step(dt); const w = game.white(); const k = game.dark(); if (w > 0 || k > 0) { flash.className = k ? 'dark' : ''; flash.style.opacity = w || k; } return; } if (space.state.mode === 'gone') return; clock += dt; ERIS.uniforms.uTime.value = clock; size(); if (walking) hub.step(dt); if (walking) space.update(dt, clock, hub.cam); else space.update(dt, clock); if (space.state.mode !== 'intro') sound.loop('ship', space.state.mode === 'launch' ? .4 : .8); score(); if (seen) tell(space.state.t);
    if (space.state.mode === 'launch') { flash.style.opacity = space.flash(); if (space.state.t >= space.ends()) land(true); }
  }
  function loop(ms) {
    if (hold) return; requestAnimationFrame(loop); if (!frames.next(ms, rateOf(idle = game ? game.calm() : walking && hub.calm()))) return; const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; if (!document.hidden && dt > 0) pad.poll(dt); if (still || document.hidden || dt <= 0 || !game && space.state.mode === 'gone') return;
    pace(dt); step(dt); if (game || space.state.mode !== 'gone') draw(shade(dt, speed.mode === 'cool' || idle && speed.mode !== 'smooth'));
  }
  const next = saves.next() || packed && { trip: packed }; if (next && saves.read(AUTO)) { trip = PLANETS.some(p => p.id === next.trip?.id) ? next.trip : null; if (!trip && ride.on) { ride.hide(); rumble(''); } front.show('home', true); woke = PLANETS.find(p => p.id === next.down)?.name || ''; front.board(woke ? 'wake' : undefined); } else { if (ride.on) { ride.hide(); rumble(''); } front.show('home', true); }
  size(); step(1 / 60); draw(); requestAnimationFrame(loop); arrived();
  // For automated tests: stop the clock and step by hand
  ERIS.app = { front, pad, binds, device, controls, saves, sound, space: () => space, hub: () => hub, ride, walking: () => walking, playing: () => !!game, hold: () => { hold = true; }, packs, step: (sec, dt = 1 / 60) => { for (let t = 0; t < sec - 1e-6; t += dt) step(dt); }, draw };
}
// Any error that stops the game ends here, so only blame WebGL when it really is missing
function fail(e) { console.error(e); sound.hush(); document.body.className = ''; $('#ride').hidden = true; flash.className = ''; flash.style.opacity = 0; $('#front').hidden = true; const h = $('#hint'); h.className = ''; if (!canvas.getContext('webgl2')) { h.textContent = 'The game needs WebGL 2 to run. Try an up-to-date browser with hardware acceleration turned on.'; return; }
  const again = document.createElement('button'); again.textContent = 'Reload'; again.className = 'reload'; again.onclick = () => (host ? parent : window).location.reload(); h.replaceChildren(`Something went wrong, and the game had to stop. Your saves are still there. (${e?.message || e})`, again); }

// Coming back from a planet, the loading screen is already there: let it appear before the page gets busy
const go = () => { try { start(); } catch (e) { fail(e); } };
if (globalThis.erisRide) requestAnimationFrame(() => setTimeout(go, 30)); else go();
