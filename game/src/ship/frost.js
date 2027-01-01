// The frost window in the pod bay: a pane that frosts over, and the minigame of drawing on it. The frost grows feathery white plants, and rubbing the glass leaves clear lines with
// space showing through. Up close it is a page of its own with the real view behind the glass. Whatever is on the glass stays there after stepping back, and in the save.
// The plants, and how a drawing is kept, are in frost-art.js.
import * as T from 'three';
import ERIS from '../eris.js';
import { random } from '../level.js';
import { bake } from '../living.js';
import { FLOOR } from './rooms.js';
import { PANE } from './fixtures.js';
import { blank, creep, fit, keepArt, poolOf, readArt, stepsOf } from './frost-art.js';
import { deep, dark, shell } from './parts.js';

const { mat, add, group, box, cyl } = ERIS, el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const RUB = 18, EDGE = 26, SPEED = 1.05, FREEZE = 2.4, FIRST = 6;       // RUB, EDGE: how wide a finger rubs, without and with its soft edge, in pixels. FREEZE: how long it takes to freeze over, in seconds, and FIRST the very first time

// --- Painting. c: a canvas, W x H. S: how many of its pixels go in one of the drawing's
function ice(c, W, H, S) {
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H); c.fillStyle = 'rgba(196,220,236,.8)'; c.fillRect(0, 0, W, H); c.lineCap = 'round'; const rnd = random(99);
  for (let i = 0; i < 900; i++) { const x = rnd() * W, y = rnd() * H, a = rnd() * 6.3, l = (6 + rnd() * 22) * S; c.strokeStyle = `rgba(255,255,255,${.06 + rnd() * .13})`; c.lineWidth = (.6 + rnd() * 1.6) * S; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
}
// One step of a plant: a piece of its stem, and a barb to either side with smaller ones on it
function barb(c, art, q) {
  const s = Math.min(art.w * 1.05, art.h * .94), at = ([x, y]) => [art.w / 2 + (x - .5) * s, art.h * .985 - (1 - y) * s], line = (x, y, X, Y) => { c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); }, [x, y] = at(q.p), v = q.last ? at(q.last) : [x, y + 1], a = Math.atan2(y - v[1], x - v[0]);
  c.globalCompositeOperation = 'source-over'; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 3; line(...v, x, y); c.strokeStyle = 'rgba(255,255,255,.8)';
  for (const k of [-1, 1]) { const l = q.b * s * (.75 + .25 * Math.sin(q.i * 2.1)), b = a + k * .95; c.lineWidth = 1.5; line(x, y, x + Math.cos(b) * l, y + Math.sin(b) * l); c.lineWidth = 1; for (const u of [.45, .72]) { const X = x + Math.cos(b) * l * u, Y = y + Math.sin(b) * l * u; for (const z of [-.8, .8]) line(X, Y, X + Math.cos(b + z) * l * .28, Y + Math.sin(b + z) * l * .28); } }
}
function rub(c, wide, x, y, X, Y) { c.globalCompositeOperation = 'destination-out'; c.lineCap = 'round'; for (const [w, k] of [[EDGE / RUB, .35], [1, 1]]) { c.strokeStyle = `rgba(0,0,0,${k})`; c.lineWidth = w * wide; c.beginPath(); c.moveTo(x, y); c.lineTo(X + .01, Y); c.stroke(); } }
// All of it at once. grown: how far the plant has come. Returns the steps that are left, and where the drawing was put.
export function paint(c, W, H, S, art, grown = 99) {
  const put = art ? fit(art, W, H) : { k: S, x: 0, y: 0 }; ice(c, W, H, S || put.k); if (!art) return { put, left: [] }; c.setTransform(put.k, 0, 0, put.k, put.x, put.y); const left = stepsOf(art.plant), upto = t => { while (left.length && left[0].t <= t) barb(c, art, left.shift()); };
  for (const l of art.lines) { upto(Math.min(l.t, grown)); for (let i = 0; i < l.p.length; i += 2) { const j = Math.max(0, i - 2); if (i || l.p.length === 2) rub(c, l.w, l.p[j], l.p[j + 1], l.p[i], l.p[i + 1]); } } upto(grown); return { put, left };
}

// Freezing over, step by step. start(c) keeps what is on the canvas now, and step(c, k) shows the new ice having come as far as k, from 0 to 1.
function makeFreezing() {
  const w = 200, h = 150, canvas = () => { const c = el('canvas'); return [c, c.getContext('2d')]; }, [old, o] = canvas(), [cold, i] = canvas(), [mask, m] = canvas(), [rim, r] = canvas(); let when = null, a, b;
  for (const c of [mask, rim]) { c.width = w; c.height = h; }
  return {
    start(c, S) { when ||= creep(w, h); a ||= m.createImageData(w, h); b ||= r.createImageData(w, h); const { width: W, height: H } = c.canvas; for (const q of [old, cold]) { q.width = W; q.height = H; } o.drawImage(c.canvas, 0, 0); ice(i, W, H, S); },
    step(c, k) {
      const { width: W, height: H } = c.canvas, soft = .035, to = k * (1 + soft); for (let n = 0; n < when.length; n++) { const v = Math.min(1, Math.max(0, (to - when[n]) / soft)); a.data[n * 4 + 3] = v * 255; b.data[n * 4] = b.data[n * 4 + 1] = b.data[n * 4 + 2] = 255; b.data[n * 4 + 3] = v * Math.max(0, 1 - (to - when[n]) / .1) * 215; } m.putImageData(a, 0, 0); r.putImageData(b, 0, 0);
      // What was there, but not where the ice has come. Then the ice, and nothing else there. Its growing edge is white.
      c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingQuality = 'high'; c.globalCompositeOperation = 'copy'; c.drawImage(cold, 0, 0); c.globalCompositeOperation = 'destination-in'; c.drawImage(mask, 0, 0, W, H); if (k < 1) { o.globalCompositeOperation = 'destination-out'; o.drawImage(mask, 0, 0, W, H); o.globalCompositeOperation = 'source-over'; c.globalCompositeOperation = 'lighter'; c.drawImage(old, 0, 0); } c.globalCompositeOperation = 'source-over'; c.drawImage(rim, 0, 0, W, H);
    },
  };
}

// The cooling unit under the pane, facing -z. Returns the coil, which is missing until ERIS fits one.
function buildUnit(unit) {
  const casing = group(unit); add(casing, box(1.5, .3, .16, .04), deep(), [0, .58, 0]); add(casing, box(1.3, .16, .04, .015), dark(), [0, .58, -.08]); for (const s of [-1, 1]) add(casing, cyl(.05, .05, .1, 8), shell(), [s * .58, .58, -.1], [Math.PI / 2, 0, 0]); bake(casing);
  const coil = group(unit); for (let i = 0; i < 7; i++) add(coil, new T.TorusGeometry(.055, .014, 5, 12), mat('#8fd0f2', { rough: .3, metal: .4, glow: .5, rim: .5 }), [-.36 + i * .12, .58, -.1], [0, Math.PI / 2, 0]); return coil;
}
// The window on its own, for its picture in the log: a frame with the unit under it, and frost once it works
export function buildWindow(g, done) {
  const unit = group(g); unit.rotation.y = Math.PI; buildUnit(unit).visible = done; const h = PANE.y1 - PANE.y0, y = (PANE.y0 + PANE.y1) / 2;
  for (const s of [-1, 1]) { add(g, box(PANE.w + .3, .15, .14, .03), shell(), [0, y + s * (h / 2 + .075), 0]); add(g, box(.15, h, .14, .03), shell(), [s * (PANE.w / 2 + .075), y, 0]); }
  add(g, box(PANE.w, h, .03, .005), mat('#14263a', { rough: .3, rim: .2 }), [0, y, -.03]); if (!done) return;
  const c = el('canvas', { width: 512, height: Math.round(512 * h / PANE.w) }), map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; paint(c.getContext('2d'), c.width, c.height, 1, blank(c.width, c.height, 'fern')); add(g, new T.PlaneGeometry(PANE.w, h), new T.MeshBasicMaterial({ map, transparent: true }), [0, y, .01]).castShadow = false;
}

// saved: what the save has. seen(): ids of the plants in the logs. still(): is less movement asked for? onChange runs whenever there is something new to save, onLeave after stepping back
export function buildFrost(root, { saved, seen, still, sound, onChange, onLeave }) {
  const coil = buildUnit(group(root, [PANE.x, FLOOR, PANE.wall - .1]));
  // The pane aboard
  const far = el('canvas', { width: 1024, height: Math.round(1024 * (PANE.y1 - PANE.y0) / PANE.w) }), map = new T.CanvasTexture(far); map.colorSpace = T.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = T.LinearFilter; map.anisotropy = 4;
  const pane = add(root, new T.PlaneGeometry(PANE.w, PANE.y1 - PANE.y0), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, color: '#dfe9f2' }), [PANE.x, FLOOR + (PANE.y0 + PANE.y1) / 2, PANE.z], [0, Math.PI, 0]); pane.castShadow = pane.receiveShadow = false; pane.renderOrder = 4;
  let art = readArt(saved), painted = false, was = null, first = 0; const freezing = makeFreezing(), hang = () => { first = 0; const c = far.getContext('2d'); paint(c, far.width, far.height, art ? 0 : 1.5, art); map.needsUpdate = true; painted = true; };

  // The page: laid out like a window of its own. The glass is a hole, and behind it is what the camera sees from there.
  let page = null, glass, near, c, put, left = [], t = 99, W = 0, H = 0, K = 1, open = false, dot, spot = null; const held = new Map();
  const at = e => { const r = near.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, inside = ([x, y]) => [(x * K - put.x) / put.k, (y * K - put.y) / put.k];
  function begin(p) { if (t < 0) { t = 0; draw(); if (!left.length) t = 99; } const [x, y] = inside(p), l = { w: Math.round(RUB * K / put.k * 10) / 10, t: left.length ? Math.round(t * 100) / 100 : 99, p: [Math.round(x), Math.round(y)] }; art.lines.push(l); rub(c, l.w, x, y, x, y); return { l, x, y }; }
  function move(h, p) { const [x, y] = inside(p); rub(c, h.l.w, h.x, h.y, x, y); h.x = x; h.y = y; const q = h.l.p, X = Math.round(x), Y = Math.round(y); if (Math.hypot(X - q.at(-2), Y - q.at(-1)) * put.k / K >= 2) q.push(X, Y); }
  function draw() { const r = paint(c, W, H, K, art, t); put = r.put; left = r.left; }
  function fresh(plant) { held.clear(); art = blank(W / K, H / K, plant); t = still() ? 99 : -FREEZE; if (t < 0) { freezing.start(c, K); left = stepsOf(plant); put = fit(art, W, H); freezing.step(c, 0); } else draw(); onChange(); }
  function another() { const pool = poolOf(seen()), i = art ? pool.indexOf(art.plant) : -1; fresh(pool[(i + 1) % pool.length]); sound.play('reveal', { gain: .5, pitch: 1.5 }); }
  function size() { const r = near.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2), w = Math.round(r.width * k), h = Math.round(r.height * k); if (w < 10 || h < 10 || w === W && h === H) return; W = near.width = w; H = near.height = h; K = k; held.clear(); spot = null; if (t < 0) t = 0; if (art) draw(); else another(); }
  function make() {
    const button = (id, text, run) => { const b = el('button', { id, textContent: text }); b.onclick = run; return b; }; near = el('canvas'); c = near.getContext('2d'); dot = el('i', { hidden: true }); glass = el('div', { className: 'glass', role: 'img', tabIndex: 0, ariaLabel: 'A frosted window. Drag across it to draw.' }, near, dot);
    page = el('section', { id: 'frost', ariaLabel: 'Frost window' }, el('header', {}, el('h1', { textContent: 'Frost window' }), el('p', { textContent: 'Rub the glass to draw. Or let the frost grow a plant.' })), el('div', { className: 'hole' }, glass), el('footer', {}, button('grow', 'Grow a plant', another), button('cover', 'Freeze over', () => { fresh(''); sound.play('tap'); }), button('back', 'Step back', leave)));
    glass.style.setProperty('--shape', PANE.w / (PANE.y1 - PANE.y0));       // as wide for its height as the pane aboard, on every screen, so that the two show the same
    glass.onpointerdown = e => { glass.setPointerCapture(e.pointerId); held.set(e.pointerId, begin(at(e))); sound.play('step', { ground: 'snow', hard: .3, gain: .5 }); };
    glass.onpointermove = e => { const h = held.get(e.pointerId); if (!h) return; const all = e.getCoalescedEvents?.() || []; for (const q of all.length ? all : [e]) move(h, at(q)); }; glass.onpointerup = glass.onpointercancel = e => { if (held.delete(e.pointerId)) onChange(); };
    new ResizeObserver(() => { if (open) size(); }).observe(glass);
  }
  function enter() { if (!page) make(); open = true; W = H = 0; document.body.classList.add('drawing'); document.body.append(page); size(); glass.focus({ preventScroll: true }); }
  function leave() { if (!open) return false; open = false; held.clear(); t = 99; left = []; hang(); document.body.classList.remove('drawing'); page.remove(); onLeave(); return true; }
  return {
    enter, leave, another, get open() { return open; }, get art() { return art; }, save: () => keepArt(art), get glass() { return glass; },
    update(dt, done, hand) {
      coil.visible = pane.visible = done; if (done && !painted) { if (was === false && !still()) { first = 1e-6; painted = true; const f = far.getContext('2d'); f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, far.width, far.height); freezing.start(f, 1.5); } else hang(); } was = done;
      if (first && !open) { first = Math.min(1, first + dt / FIRST); if (first < 1) { freezing.step(far.getContext('2d'), first); map.needsUpdate = true; } else hang(); }       // the coil has just been fitted
      if (!open) return; if (t < 0) { t += dt; if (t < 0) freezing.step(c, 1 + t / FREEZE); else { t = 0; draw(); if (!left.length) t = 99; } }
      if (left.length && t >= 0) { t = still() ? 99 : t + dt * SPEED; while (left.length && left[0].t <= t) barb(c, art, left.shift()); }
      // The arrow keys or a controller's stick move a spot over the glass, and holding jump rubs it
      if (!hand) return; const w = W / K, h = H / K; if (hand.power > .1) { spot ||= { p: [w / 2, h / 2], on: null }; spot.p = [Math.min(w, Math.max(0, spot.p[0] + hand.x * dt * 260)), Math.min(h, Math.max(0, spot.p[1] - hand.y * dt * 260))]; if (hand.hold) { if (spot.on) move(spot.on, spot.p); else spot.on = begin(spot.p); } }
      if (spot?.on && !hand.hold) { spot.on = null; onChange(); } dot.hidden = !spot; if (spot) dot.style.transform = `translate(${spot.p[0]}px, ${spot.p[1]}px)`;
    },
  };
}
