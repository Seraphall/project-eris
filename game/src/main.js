// Starts the game and runs it: title, saves and planet select first, then the trip down, then the planet itself.
import './style.css';
import * as T from 'three';
import ERIS from './eris.js';
import { buildSpace } from './space.js';
import { play } from './play.js';
import { meadow } from './meadow.js';
import { forest } from './night/forest.js';
import { PLANETS } from './entries.js';
import { makeFront } from './front.js';
import { AUTO, health, landed, makeSaves } from './save.js';
import { sound } from './sound.js';

const GROUND = { meadow, forest };       // the planets that can be landed on
const $ = s => document.querySelector(s), canvas = $('#view'), flash = $('#flash'), skip = $('#skip');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;       // no camera flights for people who asked for less motion

function start() {
  const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap;
  const saves = makeSaves({ getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v), removeItem: k => localStorage.removeItem(k) }); sound.start(saves);
  const eris = ERIS.designs.eris(); let space = buildSpace(eris), game = null, clock = 0, busy = false, painted = {}, planet = meadow; space.state.calm = calm;

  const front = makeFront({
    saves, onGo: go, onScreen: name => { if (space.state.mode !== (name === 'planets' ? 'planets' : 'title')) space.go(name === 'planets' ? 'planets' : 'title'); }, onPick: i => { space.state.pick = i; },
    onSlot: n => { const s = saves.read(n), v = Object.hasOwn(ERIS.skins, s?.skin) ? s.skin : 'silver', ok = PLANETS.filter(p => p.open); eris.setSkin(v); document.documentElement.style.setProperty('--eye', ERIS.skins[v].Eyes); for (const p of ok) { const k = health(s, p.id); if (k !== painted[p.id]) space.setHealth(PLANETS.indexOf(p), painted[p.id] = k); } },
  });
  // --- Sound: a tap for every button that has no sound of its own, and the mute button on the title
  document.addEventListener('click', e => { const b = e.target.closest?.('button'); if (!b || b.matches('#acts *, #touch *, #open, #book, .done, #planets nav *, #mute, #card *')) return; sound.play(b.matches('.main') ? 'confirm' : 'tap'); });
  const mute = $('#mute'); mute.onclick = () => { sound.mute(); sound.play('tap'); }; sound.onVolume(v => { mute.classList.toggle('off', !v); mute.setAttribute('aria-label', v ? 'Turn sound off' : 'Turn sound on'); });
  addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) { sound.mute(); game?.tell(`Sound ${sound.volume ? 'on' : 'off'}`, 'Press M to switch it. The volume is in ERIS\'s menu.', { sec: 3 }); } });

  // --- The trip down
  function go(p) {
    if (busy) return; busy = true; planet = GROUND[p.id]; const s = saves.read(AUTO); front.show(''); front.stop(); document.body.className = 'film'; space.go(landed(s, planet.id) ? 'dive' : 'launch');
    if (calm) return land(false); skip.hidden = false; skip.focus({ preventScroll: true });
  }
  const frame = () => new Promise(r => { const t = setTimeout(r, 120); requestAnimationFrame(() => { clearTimeout(t); setTimeout(r); }); });
  async function land(film) {       // the ground is built behind the white of the atmosphere
    if (space.state.mode === 'gone') return; space.state.mode = 'gone'; skip.hidden = true; sound.loop('ship', 0); if (!film) sound.hush(); flash.style.opacity = 1; flash.classList.add('wait'); await frame();
    try {
      const old = space, made = await play(planet, { gl, eris, canvas, saves, slot: AUTO, film, breathe: frame, onReady: ready, onLeave: () => { saves.next({ to: 'planets' }); location.reload(); }, onScene: scene => { old.dispose(); scene.add(eris.root); } });
      await gl.compileAsync(made.scene, made.cam); W = 0; game = made; space = null; size(); game.step(1 / 60); draw(); await frame(); last = performance.now();
      flash.classList.remove('wait'); flash.classList.add('clear'); flash.style.opacity = 0; if (film && document.body.className.includes('film')) { skip.hidden = false; skip.focus({ preventScroll: true }); }
    } catch (e) { fail(e); }
  }
  function ready() { document.body.classList.remove('film'); skip.hidden = true; canvas.focus({ preventScroll: true }); }
  skip.onclick = () => { if (game) game.skip(); else land(false); };
  addEventListener('keydown', e => { if (e.code === 'Escape' && !skip.hidden) skip.click(); });

  // --- Swipe between planets, or tap one. ERIS reacts to a tap on the title screen.
  let from = null;
  canvas.addEventListener('pointerdown', e => { if (!game) from = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', e => {
    if (game || !from || !front.screen) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; from = null;
    if (front.screen === 'planets') { if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) front.move(front.pick - Math.sign(dx)); else if (Math.hypot(dx, dy) < 10) { const i = space.worldAt(e.clientX, e.clientY); if (i >= 0) front.move(i); } }
    else if (front.screen === 'home') { const mood = ['surprised', 'love', 'happy'][Math.floor(clock * 7) % 3]; space.react(mood); sound.chirp(mood); }
  });

  // --- Drawing. If the device can't keep up, draw fewer pixels.
  let W = 0, H = 0, pixels = Math.min(devicePixelRatio || 1, 2), slow = 0, last = 0, hold = false;
  function size() { const w = innerWidth, h = innerHeight; if (w === W && h === H || !w || !h) return; W = w; H = h; gl.setPixelRatio(pixels); gl.setSize(w, h, false); (game || space).size(w, h, pixels); }
  function pace(dt) { slow = dt > 1 / 42 ? slow + dt : Math.max(0, slow - dt * 2); if (slow > 1.5 && pixels > .8) { pixels = Math.max(.75, pixels * .8); slow = 0; W = 0; } }
  const draw = () => { size(); const v = game || space; gl.render(v.scene, v.cam); };
  function step(dt) {
    if (game) return game.step(dt); if (space.state.mode === 'gone') return; clock += dt; ERIS.uniforms.uTime.value = clock; size(); space.update(dt, clock); sound.loop('ship', space.state.mode === 'launch' ? .4 : .8);
    if (space.state.mode === 'launch' || space.state.mode === 'dive') { flash.style.opacity = space.flash(); if (space.state.t >= space.ends()) land(true); }
  }
  function loop(ms) {
    if (hold) return; requestAnimationFrame(loop); const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; if (document.hidden || dt <= 0 || !game && space.state.mode === 'gone') return;
    pace(dt); step(dt); if (game || space.state.mode !== 'gone') draw();
  }
  const next = saves.next(); if (next && saves.read(AUTO)) front.open(); else front.show('home', true);
  size(); step(1 / 60); draw(); requestAnimationFrame(loop);
  // For automated tests: stop the clock and step by hand
  ERIS.app = { front, saves, sound, space: () => space, playing: () => !!game, hold: () => { hold = true; }, step: (sec, dt = 1 / 60) => { for (let t = 0; t < sec - 1e-6; t += dt) step(dt); }, draw };
}
function fail(e) { console.error(e); sound.hush(); document.body.className = ''; flash.className = ''; flash.style.opacity = 0; $('#front').hidden = true; const h = $('#hint'); h.className = ''; h.textContent = 'The game needs WebGL 2 to run. Try an up-to-date browser with hardware acceleration turned on.'; }

try { start(); } catch (e) { fail(e); }
