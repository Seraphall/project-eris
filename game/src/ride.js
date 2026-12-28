// The loading screen: ERIS inside the drop pod, on the way down to a planet or back up to the ship.
// Building a planet keeps the page busy for a second or more at a time, so nothing drawn frame by frame would move. The pod and ERIS are
// drawn once, as pictures, and only CSS animations of transform and opacity move them: browsers keep those going while the page is busy.
// Leaving a planet reloads the page. The whole screen is one element, so its HTML is handed to the new page, which shows it before
// anything else (the small script in index.html). --gone is how long it has been up, so that every animation carries on from there.
import * as T from 'three';
import ERIS from './eris.js';
import { unveiled } from './veil.js';
import { WORLDS } from './space.js';

const { mat, add, group, box, cyl } = ERIS, PI = Math.PI, KEY = 'eris.ride';
const el = (tag, className = '', ...kids) => { const e = document.createElement(tag); e.className = className; e.append(...kids); return e; };
export const LEAST = 3400;       // how long it stays at least, in milliseconds, so that there is time to read it
const HOLE = { x: 0, y: 1.14, z: -.95, r: .52 }, HAND = [[-.44, .74, .12], [.44, .74, .12]];       // the window behind ERIS, and the grips beside it
const TOP = { down: 120, up: 400 };       // kilometres

// The inside of the pod. ERIS sits in the middle of it, between two grips.
function buildCabin(tint) {
  const scene = new T.Scene(), g = group(scene), shell = mat('#c9d0db', { rough: .4, metal: .1, rim: .15 }), deep = mat('#6d7683', { rough: .5, metal: .2 }), dark = mat('#2a3139', { rough: .85 }), pad = mat('#46525f', { rough: .95, rim: .1 }), seat = mat('#8b5a3c', { rough: .9, rim: .2 }), blue = mat('#80c0ff', { glow: 1.1 }), amber = mat('#ffcf6a', { glow: 1.1 });
  const wall = new T.Shape([[-4, -1.5], [4, -1.5], [4, 4.5], [-4, 4.5]].map(p => new T.Vector2(...p))), hole = new T.Path(); hole.absarc(HOLE.x, HOLE.y, HOLE.r, 0, PI * 2, true); wall.holes.push(hole); add(g, new T.ExtrudeGeometry(wall, { depth: .12, bevelEnabled: false, curveSegments: 32 }), pad, [0, 0, HOLE.z - .12]);
  add(g, new T.TorusGeometry(HOLE.r + .06, .085, 8, 40), shell, [HOLE.x, HOLE.y, HOLE.z + .02]); add(g, new T.TorusGeometry(HOLE.r - .015, .018, 5, 40), dark, [HOLE.x, HOLE.y, HOLE.z + .06]); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2 + .26; add(g, cyl(.02, .02, .03, 6), dark, [HOLE.x + Math.sin(a) * (HOLE.r + .06), HOLE.y + Math.cos(a) * (HOLE.r + .06), HOLE.z + .11], [PI / 2, 0, 0]); }
  for (const s of [-1, 1]) {
    for (const [x, z, r] of [[1.02, -.74, .5], [1.62, -.2, .9], [2.3, .5, 1]]) { add(g, box(.16, 6, .3, .04), shell, [s * x, 1.5, z], [0, -s * r, 0]); }
    for (let i = 0; i < 6; i++) { add(g, box(.62, .56, .1, .05), pad, [s * 1.32, -.72 + i * .62, -.62], [0, -s * .72, 0]); add(g, box(.95, .56, .1, .05), pad, [s * 2.02, -.72 + i * .62, .02], [0, -s * .78, 0]); }
    add(g, box(.3, .34, .16, .04), dark, [s * 1.27, .72, -.5], [0, -s * .72, 0]); for (let i = 0; i < 3; i++) add(g, box(.05, .05, .03, .01), i === 1 ? amber : blue, [s * (1.17 + i * .07), .8, -.47 + i * .06], [0, -s * .72, 0]);
    // Grips
    const [x, y, z] = HAND[s < 0 ? 0 : 1]; add(g, cyl(.022, .022, .34, 8), amber, [x, y, z + .05]); for (const h of [-.17, .17]) add(g, box(.3, .05, .05, .015), deep, [x + s * .13, y + h, z + .02], [0, s * .35, 0]); add(g, box(.1, .5, .14, .03), deep, [x + s * .28, y, z - .04]);
    add(g, box(.09, .5, .12, .03), seat, [s * .3, .34, -.3]);
  }
  add(g, box(.62, .62, .16, .06), seat, [0, .36, -.42], [-.14, 0, 0]); add(g, box(.7, .14, .74, .05), seat, [0, -.07, -.05]); add(g, box(3.6, .5, 1.6, .06), deep, [0, -.4, .2]); add(g, box(1.9, .05, .04, .01), blue, [0, -.18, 1.01]);
  add(g, box(3.4, .2, .5, .05), shell, [0, 2.12, -.72]); add(g, box(1.1, .05, .06, .01), blue, [0, 2, -.5]); for (const x of [-.32, .32]) add(g, cyl(.03, .03, 1.6, 6), deep, [x, 2.95, -.75]);
  const out = new T.PointLight(tint, 7, 5, 1.2), key = new T.DirectionalLight('#fff1dc', 1.5), low = new T.PointLight('#80c0ff', 1.7, 4, 1.2); out.position.set(0, 1.6, -.62); key.position.set(-1.6, 3, 3.4); low.position.set(.5, .1, 1.7);
  key.castShadow = true; key.shadow.mapSize.setScalar(1024); key.shadow.normalBias = .02; Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2.4, bottom: -1.5, near: .5, far: 8 }); scene.add(out, key, key.target, low, new T.HemisphereLight('#cfe0f2', '#4a4440', .75)); return { scene, cabin: g, key };
}

// Draws into a picture of its own rather than the canvas, with a see-through background. Returns a canvas.
let table = null;
function shoot(gl, scene, cam, w, h) {
  if (!table) { table = new Uint8ClampedArray(65536); for (let i = 0; i < 65536; i++) { const v = Math.min(1, Math.max(0, T.DataUtils.fromHalfFloat(i) || 0)); table[i] = Math.round((v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055) * 255); } }
  const to = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: 4 }), raw = new Uint16Array(w * h * 4), was = gl.getRenderTarget(), color = gl.getClearColor(new T.Color()), alpha = gl.getClearAlpha();
  gl.setRenderTarget(to); gl.setClearColor('#000000', 0); gl.clear(); unveiled(() => gl.render(scene, cam)); gl.readRenderTargetPixels(to, 0, 0, w, h, raw); gl.setRenderTarget(was); gl.setClearColor(color, alpha); to.dispose();
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h; const img = x.createImageData(w, h), d = img.data;
  for (let y = 0; y < h; y++) for (let i = (h - 1 - y) * w * 4, o = y * w * 4, end = i + w * 4; i < end; i += 4, o += 4) { const a = T.DataUtils.fromHalfFloat(raw[i + 3]); if (a <= 0) continue; if (a >= .999) { d[o] = table[raw[i]]; d[o + 1] = table[raw[i + 1]]; d[o + 2] = table[raw[i + 2]]; d[o + 3] = 255; } else { for (let k = 0; k < 3; k++) d[o + k] = table[T.DataUtils.toHalfFloat(Math.min(1, T.DataUtils.fromHalfFloat(raw[i + k]) / a))]; d[o + 3] = a * 255; } }
  x.putImageData(img, 0, 0); return c;
}
const cam = new T.PerspectiveCamera(36, 1, .1, 20);
// Where the camera has to be for this screen. Upright screens have the words below ERIS, wide ones beside it.
function frameUp(w, h) {
  const tall = w / h < .8, low = h < 480; cam.fov = 36; cam.aspect = w / h; cam.position.set(0, .86, tall ? 3.9 : low ? 2.75 : 2.9); cam.lookAt(0, tall ? .82 : .8, 0); cam.setViewOffset(w, h, tall ? 0 : -w * .16, tall ? h * .13 : 0, w, h); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const p = new T.Vector3(HOLE.x, HOLE.y, HOLE.z).project(cam), e = new T.Vector3(HOLE.x, HOLE.y + HOLE.r, HOLE.z).project(cam); return { x: (p.x + 1) / 2 * w, y: (1 - p.y) / 2 * h, r: (e.y - p.y) / 2 * h + 1 };
}

// store: the saves, which also remember how long the last ride took. calm: nothing shakes.
export function makeRide({ store, calm }) {
  let box = document.querySelector('#ride'), way = '', since = 0, ready = null, timer = 0; const now = () => Date.now(), time = w => Math.min(12000, Math.max(LEAST, +store.get(`eris.ride.${w}`) || 4200));
  function text({ over, title, facts }) {
    const dl = el('dl'); for (const [a, b] of facts) dl.append(Object.assign(el('dt'), { textContent: a }), Object.assign(el('dd'), { textContent: b }));
    return el('div', 'brief', Object.assign(el('p'), { textContent: over }), Object.assign(el('h2'), { textContent: title }), dl);
  }
  // The height, as a scale with the pod on it
  function gauge(w) { const km = TOP[w], g = el('div', 'height'), pin = el('div', 'pin', el('i')); for (let i = 0; i <= 4; i++) { const s = el('span'); s.textContent = i === 4 ? '0 km' : `${km * (1 - i / 4)}`; s.style.top = `${i * 25}%`; g.append(s); } g.append(pin); g.setAttribute('role', 'progressbar'); g.setAttribute('aria-label', w === 'up' ? 'Climbing to the ship' : 'Descending'); return g; }
  const o = {
    get on() { return !!way; }, get way() { return way; }, get done() { return !!ready; },
    // Draws the pictures. Takes a few frames' worth of time, so it belongs at a cut. info comes from brief.js.
    prepare(to, id, info, { gl, eris }) {
      const w = innerWidth, h = innerHeight, k = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1.7e6 / (w * h))), W = Math.round(w * k), H = Math.round(h * k), world = WORLDS.find(q => q.id === id), air = info.health > .5 && world.lushSky ? world.lushSky : world.sky, land = (info.health > .5 && world.lush || world.dry), hole = frameUp(w, h);
      const { scene, cabin, key } = buildCabin(air), root = eris.root, home = root.parent, at = root.position.clone(), turn = root.rotation.clone(), seen = root.visible, rim = ERIS.uniforms.uRim.value, was = rim.clone(), auto = gl.shadowMap.autoUpdate, pulse = ERIS.uniforms.uPulse.value; gl.shadowMap.autoUpdate = false; rim.set(air); ERIS.uniforms.uPulse.value = -1;
      root.position.set(0, .01, 0); root.rotation.set(0, 0, 0); root.visible = true; const pose = face => {       // one second in, the eyes are open, not in a blink
        eris.update(1, { act: 'sit', go: 0, dist: 0, face, view: cam.position }); const head = root.getObjectByName('head'); head.rotation.x -= .5; root.updateMatrixWorld(true); };
      const pics = []; try {
        scene.add(root); pose('neutral'); scene.updateMatrixWorld(true); root.visible = false; gl.shadowMap.needsUpdate = true; const room = shoot(gl, scene, cam, W, H); pics.push(room.toDataURL('image/jpeg', .86));
        root.visible = true; cabin.visible = false; for (const f of to === 'down' ? ['surprised', 'neutral', 'happy'] : [info.health >= 1 ? 'love' : 'neutral', info.health >= 1 ? 'happy' : 'speechless', 'happy']) { pose(f); gl.shadowMap.needsUpdate = true; pics.push(shoot(gl, scene, cam, W, H).toDataURL('image/webp', .86)); }
      } catch (e) { console.warn('The pod could not be drawn', e); }
      home?.add(root); if (!home) root.removeFromParent(); root.position.copy(at); root.rotation.copy(turn); root.visible = seen; rim.copy(was); ERIS.uniforms.uPulse.value = pulse; gl.shadowMap.autoUpdate = auto; key.shadow.map?.dispose(); scene.traverse(q => { if (q !== root && !root.getObjectById(q.id)) q.geometry?.dispose(); }); eris.update(1, { act: 'rest', go: 0, dist: 0, view: cam.position });
      const img = (src, c) => { const i = el('img', c); i.setAttribute('decoding', 'sync'); i.src = src; i.alt = ''; i.draggable = false; return i; };
      const win = el('div', 'window', el('div', 'air'), el('div', 'ground'), el('div', 'space'), el('div', 'streaks', el('i')), el('div', 'glass')); win.style.cssText = `left:${hole.x}px;top:${hole.y}px;width:${hole.r * 2}px;height:${hole.r * 2}px`;
      const cabinEl = el('div', 'cabin', ...(pics[0] ? [img(pics[0], 'room')] : []), win, el('div', 'light'), el('div', 'eris', ...pics.slice(1).map((p, i) => img(p, `face f${i}`))));
      const fresh = el('div', `${to}${calm ? ' calm' : ''}`, cabinEl, el('div', 'shade'), text(info), gauge(to)); fresh.id = 'ride'; fresh.hidden = true; for (const [n, v] of [['--air', air], ['--far', land[2]], ['--near', land[4]], ['--x', `${hole.x}px`], ['--y', `${hole.y}px`]]) fresh.style.setProperty(n, v); box.replaceWith(fresh); box = fresh; way = '';
    },
    // Puts it on the screen, and is done once it covers everything
    async show(to) { way = to; since = now(); ready = null; box.style.setProperty('--gone', '0ms'); box.style.setProperty('--long', `${time(to)}ms`); box.hidden = false; document.body.classList.add('riding'); await Promise.all([...box.querySelectorAll('img')].map(i => i.decode?.().catch(() => {}))); box.classList.add('on'); await new Promise(r => setTimeout(r, calm ? 60 : 320)); },
    // What is on the screen now, for a page that has to cover the change to the next one
    carried: () => way ? { html: box.outerHTML, since } : null,
    // For the page that comes after a reload
    pack(trip) { const save = () => sessionStorage.setItem(KEY, JSON.stringify({ html: box.outerHTML, since, way, trip })); try { save(); } catch { try { box.querySelectorAll('.f1, .f2').forEach(i => i.remove()); save(); } catch { /* no room: the new page draws it again */ } } },
    // Taken over from the page before. Returns the trip it was packed for, if any.
    resume() { const r = globalThis.erisRide; if (!r) return null; delete globalThis.erisRide; box = document.querySelector('#ride'); way = r.way; since = r.since; document.body.classList.add('riding'); return r.trip; },
    // Everything is loaded. Waits until there was time to read, or for skip(). quick: no waiting.
    async finish(quick) {
      const took = now() - since; store.set(`eris.ride.${way}`, String(Math.round(took))); const wait = quick ? 0 : LEAST - took; if (wait > 0) await new Promise(r => { ready = r; timer = setTimeout(r, wait); }); clearTimeout(timer); ready = null;
      // While the page was busy its animation clock stood still, so until the next frame the pod on the scale would be read where it was seconds ago, and jump back up
      if (!quick && !document.hidden) await new Promise(r => { const t = setTimeout(r, 2000); requestAnimationFrame(() => { clearTimeout(t); r(); }); });
      const pin = box.querySelector('.pin'); if (!quick && pin?.animate) { pin.animate([{ transform: getComputedStyle(pin).transform }, { transform: way === 'up' ? 'translateY(0)' : 'translateY(100%)' }], { duration: 260, easing: 'ease-out', fill: 'forwards' }); await new Promise(r => setTimeout(r, 280)); }
    },
    skip() { ready?.(); },
    hide() { way = ''; const old = box; old.classList.remove('on'); document.body.classList.remove('riding'); setTimeout(() => { if (!way) { old.replaceChildren(); old.hidden = true; } }, calm ? 0 : 400); },
  };
  return o;
}
