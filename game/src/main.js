// Starts the game and runs it: the title, then the ship and its star map, then the trip down, then the planet itself.
import './style.css';
import * as T from 'three';
import ERIS from './eris.js';
import { buildSpace } from './space.js';
import { play } from './play.js';
import { makeFullscreen } from './fullscreen.js';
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

const GROUND = Object.fromEntries(Object.entries({ meadow, forest, coast, sky, ice, city }).map(([id, p]) => [id, extend(enliven(p))]));       // the planets that can be landed on
const $ = s => document.querySelector(s), canvas = $('#view'), flash = $('#flash'), skip = $('#skip');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;       // no camera flights for people who asked for less motion

function start() {
  const gl = new T.WebGLRenderer({ canvas, context: canvas.getContext('webgl2', { alpha: false, stencil: false, antialias: true, powerPreference: 'high-performance' }) || undefined }); { const c = gl.getContext(); ERIS.uniforms.uSoft.value = c.getParameter(c.SAMPLES) >= 4 ? 1 : 0; }       // the canvas itself is never see-through, whatever fades in it
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.shadowMap.autoUpdate = false;       // draw says when
  const saves = makeSaves({ getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v), removeItem: k => localStorage.removeItem(k) }); sound.start(saves);
  const eris = ERIS.designs.eris(); let space = buildSpace(eris, GROUND), game = null, hub = null, walking = false, clock = 0, busy = false, painted = {}, planet = meadow; space.state.calm = space.rooms.state.calm = calm;

  const front = makeFront({
    saves, onGo: go, onBoard: board, onScreen: name => { const mode = name === 'planets' || name === 'dome' ? name : 'title'; if (space.state.mode !== mode) space.go(mode, walking ? { from: hub.cam } : {}); walking = false; look('front'); }, onPick: (i, lap) => { space.state.pick = i; if (lap) space.lap(lap); },
    // The ecodomes: logs has what was scanned on each world. onLook(id) is about one thing in the dome that ERIS leans in to.
    onDomes: logs => space.rooms.fill(logs), onLook: id => { space.rooms.pick(id); if (id) { space.react(byId[id].kind === 'Animal' ? 'love' : 'happy', 2.2); sound.play(byId[id].kind === 'Animal' ? id : 'lock'); } },
    onSlot: n => { const s = saves.read(n), v = Object.hasOwn(ERIS.skins, s?.skin) ? s.skin : 'silver', ok = PLANETS.filter(p => p.open); eris.setSkin(v); document.documentElement.style.setProperty('--eye', ERIS.skins[v].Eyes); for (const p of ok) { const k = health(s, p.id); if (k !== painted[p.id]) space.setHealth(PLANETS.indexOf(p), painted[p.id] = k); } },
  });
  // --- Sound: a tap for every button that has no sound of its own, and the mute button on the title
  document.addEventListener('click', e => { const b = e.target.closest?.('button'); if (!b || b.matches('#acts *, #touch *, #open, #book, .done, #front nav.pager *, #mute, #card *')) return; sound.play(b.matches('.main') ? 'confirm' : 'tap'); });
  const mute = $('#mute'); mute.onclick = () => { sound.mute(); sound.play('tap'); }; sound.onVolume(() => { mute.classList.toggle('off', !sound.on); mute.setAttribute('aria-label', sound.on ? 'Turn sound off' : 'Turn sound on'); });
  addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) { sound.mute(); (game || walking && hub)?.tell(`Sound ${sound.on ? 'on' : 'off'}`, 'Press M to switch it. The volumes are in ERIS\'s menu, under Settings.', { sec: 3 }); } });

  // --- On the ship. It is built the first time ERIS walks aboard, and waits while the star map is open or ERIS leans in to an ecodome.
  function look(name) { document.body.classList.remove('front', 'film'); if (name) document.body.classList.add(name); }       // which of the screens the page is showing
  async function board(how) {
    if (busy) return; front.show(''); if (hub) { hub.resume(space.cam, space.beside()); space.go('walk'); walking = true; W = 0; ready(); return; }
    busy = true; look('film'); flash.className = 'dark wait'; flash.style.opacity = 1; await frame();
    try {
      saves.write(AUTO, { ...saves.read(AUTO), aboard: true }); const map = i => { hub.pause(); front.open(i); };
      const made = await play(makeShip({ space, grounds: GROUND, how, onMap: map, onDome: i => { hub.pause(); front.lean(i); } }), { gl, eris, canvas, saves, slot: AUTO, film: how === 'wake' && !calm, breathe: frame, onReady: ready, onLeave: () => location.reload(), onScene() {}, onMap: map });
      space.go('walk'); hub = made; walking = true; W = 0; size(); step(1 / 60); await gl.compileAsync(space.scene, hub.cam); draw(); await frame(); last = performance.now(); busy = false;
      flash.className = 'dark clear'; flash.style.opacity = 0; if (document.body.classList.contains('film')) { skip.hidden = false; skip.focus({ preventScroll: true }); }
    } catch (e) { fail(e); }
  }

  // --- The trip down
  function go(p) {
    if (busy) return; busy = true; planet = GROUND[p.id]; hub?.close(); const s = saves.read(AUTO); front.show(''); front.stop(); look('film'); const known = landed(s, planet.id); space.rooms.fill(PLANETS.map(w => domeLog(s, w.id))); space.go('launch', { quick: known });       // the launch flies past the observatory
    if (calm) return land(false); skip.hidden = false; skip.focus({ preventScroll: true });
  }
  const frame = () => new Promise(r => { const t = setTimeout(r, 120); requestAnimationFrame(() => { clearTimeout(t); setTimeout(r); }); });
  async function land(film) {       // the ground is built behind the white of the atmosphere
    if (space.state.mode === 'gone') return; space.state.mode = 'gone'; skip.hidden = true; sound.loop('ship', 0); if (!film) sound.hush(); flash.style.opacity = 1; flash.className = 'wait'; await frame();
    try {
      const old = space, made = await play(planet, { gl, eris, canvas, saves, slot: AUTO, film, breathe: frame, onReady: ready, onLeave: () => { saves.write(AUTO, { ...saves.read(AUTO), aboard: true }); saves.next({ to: 'ship' }); location.reload(); }, onScene: scene => { old.dispose(); scene.add(eris.root); } });
      await gl.compileAsync(made.scene, made.cam); W = 0; game = made; space = null; size(); game.step(1 / 60); draw(); await frame(); last = performance.now();
      flash.classList.remove('wait'); flash.classList.add('clear'); flash.style.opacity = 0; if (film && document.body.classList.contains('film')) { skip.hidden = false; skip.focus({ preventScroll: true }); }
    } catch (e) { fail(e); }
  }
  function ready() { look(''); skip.hidden = true; canvas.focus({ preventScroll: true }); }
  skip.onclick = () => { if (game || walking) (game || hub).skip(); else land(false); };
  addEventListener('keydown', e => { if (e.code === 'Escape' && !skip.hidden) skip.click(); });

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

  makeFullscreen({ button: $('#full'), toggle: $('#wide') });
  if (import.meta.env.MODE === 'pwa') makeInstall({ install: $('#install'), renew: $('#renew'), onHelp: () => front.show('getting'),
    place: () => game || busy ? '' : front.screen === 'home' ? 'title' : walking && !front.screen ? 'ship' : '', onReload: () => { if (walking) { hub.close(); saves.next({ to: 'ship' }); } } });

  // --- Drawing. If the device can't keep up, draw fewer pixels.
  let W = 0, H = 0, pixels = Math.min(devicePixelRatio || 1, 2), slow = 0, last = 0, hold = false;
  function size() { const w = innerWidth, h = innerHeight; if (w === W && h === H || !w || !h) return; W = w; H = h; gl.setPixelRatio(pixels); gl.setSize(w, h, false); (game || space).size(w, h, pixels); hub?.size(w, h); }
  function pace(dt) { slow = dt > 1 / 42 ? slow + dt : Math.max(0, slow - dt * 2); if (slow > 1.5 && pixels > .8) { pixels = Math.max(.75, pixels * .8); slow = 0; W = 0; } }
  // Shadows are drawn again only every second frame, which saves about a fifth of the work and is hard to see
  let odd = false;
  const draw = (shadows = true) => { size(); gl.shadowMap.needsUpdate = shadows; const v = game || (walking ? hub : space); gl.render(v.scene, v.cam); };
  // The music for the title and the ship, which gains a player for every world that has recovered. play.js does the planets.
  let told = -1, share = 0;
  function score() {
    const { mode } = space.state; if (mode === 'launch') return sound.music('');
    if ((told -= 1) < 0) { told = 60; const s = saves.read(AUTO), open = PLANETS.filter(p => p.open); share = s ? recovered(s) / open.length : 0; }
    sound.music(!walking && (front.screen === 'home' || front.screen === 'slots') ? 'title' : 'ship', { health: share });
  }
  function step(dt) {
    if (game) return game.step(dt); if (space.state.mode === 'gone') return; clock += dt; ERIS.uniforms.uTime.value = clock; size(); if (walking) hub.step(dt); if (walking) space.update(dt, clock, hub.cam); else space.update(dt, clock); sound.loop('ship', space.state.mode === 'launch' ? .4 : .8); score();
    if (space.state.mode === 'launch') { flash.style.opacity = space.flash(); if (space.state.t >= space.ends()) land(true); }
  }
  function loop(ms) {
    if (hold) return; requestAnimationFrame(loop); const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; if (document.hidden || dt <= 0 || !game && space.state.mode === 'gone') return;
    pace(dt); step(dt); if (game || space.state.mode !== 'gone') draw(odd = !odd);
  }
  const next = saves.next(); if (next && saves.read(AUTO)) { front.show('home', true); front.board(); } else front.show('home', true);
  size(); step(1 / 60); draw(); requestAnimationFrame(loop);
  // For automated tests: stop the clock and step by hand
  ERIS.app = { front, saves, sound, space: () => space, hub: () => hub, walking: () => walking, playing: () => !!game, hold: () => { hold = true; }, step: (sec, dt = 1 / 60) => { for (let t = 0; t < sec - 1e-6; t += dt) step(dt); }, draw };
}
function fail(e) { console.error(e); sound.hush(); document.body.className = ''; flash.className = ''; flash.style.opacity = 0; $('#front').hidden = true; const h = $('#hint'); h.className = ''; h.textContent = 'The game needs WebGL 2 to run. Try an up-to-date browser with hardware acceleration turned on.'; }

try { start(); } catch (e) { fail(e); }
