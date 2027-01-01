// Keyboard, mouse, touch and controller, merged into one set of controls that is read once per frame. Which key or button does what is in binds.js.
import { binds } from './binds.js';
import { clamp } from './level.js';

const MOVE = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0] };
const SLOP = 9;        // pixels a finger may slip and still count as a tap
const REACH = 58;      // how far the thumb travels for full speed, in pixels
let walking = false;   // the keyboard runs, until the key for walking is pressed, and then walks until it is pressed again. Kept from one place to the next

export function makeInput(canvas, { stick, knob, jump, use, scan, pad, onTap, onAuto, onMenu, onLog, onNext, onPoint, onEyes, onTarget, onTouch, onWalk }) {
  const keys = new Set(), look = [0, 0]; let zoom = 0, pressed = false, using = false, scanning = false, held = false, off = false, stickId = null, origin = [0, 0], tilt = [0, 0], drag = null, last = [0, 0], moved = 0, began = 0;
  const fingers = new Map(), span = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };       // where each finger on the view is; two of them pinch
  const reset = () => { keys.clear(); held = false; drag = null; fingers.clear(); letGo(); };
  const letGo = () => { stickId = null; tilt = [0, 0]; stick.classList.remove('on'); knob.style.transform = ''; };
  const typing = e => e.target.closest?.('input:not([type=range]), select, textarea');

  addEventListener('keydown', e => {
    if (off || e.ctrlKey || e.metaKey || e.altKey || typing(e)) return;
    if (e.code === 'Escape') { if (!e.repeat) onMenu(false); return; }
    if (/^(Space|Enter|NumpadEnter)$/.test(e.code) && e.target.closest?.('button')) return;       // let a focused button take its own press
    if (press(e.code, e.repeat) || e.code === 'Space') e.preventDefault();
  });
  addEventListener('keyup', e => { keys.delete(e.code); });
  // What a key, a mouse button or a controller button starts. Moving and holding a jump are read from what is down.
  function act(a) {
    if (a === 'jump') pressed = true; if (a === 'use') using = true; if (a === 'scan') scanning = true; if (a === 'auto') onAuto(); if (a === 'log') onLog(); if (a === 'point') onPoint(); if (a === 'eyes') onEyes(); if (a === 'target') onTarget(); if (a === 'walk' && onWalk(!walking)) walking = !walking; if (a === 'mouse') { if (lock()) document.exitPointerLock(); else catchMouse(); }
    if (a === 'menu') onMenu(); if (a === 'close') onMenu(false, true); if (a === 'next') onNext(1); if (a === 'prev') onNext(-1);
  }
  function press(code, again) { const a = binds.actionOf('keys', code); if (!a) return false; keys.add(code); if (a === 'closer') zoom--; if (a === 'further') zoom++; if (!again) act(a); return true; }
  pad?.onPress(a => { if (!off) act(a); });
  // The mouse's other buttons can be bound like keys
  const extra = e => e.button > 0 && (e.target === canvas || lock());
  addEventListener('mousedown', e => { if (off || !extra(e)) return; e.preventDefault(); press(`Mouse${e.button}`); }); addEventListener('mouseup', e => { if (!e.button) return; keys.delete(`Mouse${e.button}`); if (extra(e)) e.preventDefault(); });
  addEventListener('blur', reset); document.addEventListener('visibilitychange', () => document.hidden && reset());

  const lock = () => document.pointerLockElement === canvas; let again = false;       // again: the mouse was locked before a menu took it, and goes back to that after
  function catchMouse() { try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* dragging still works */ } }
  // The page shows how to free the mouse for as long as it is locked
  document.addEventListener('pointerlockchange', () => document.body.classList.toggle('locked', lock()));
  canvas.addEventListener('pointerdown', e => {
    if (off) return; canvas.focus({ preventScroll: true });
    if (e.pointerType === 'mouse') { if (e.button === 0 && lock()) onTap(innerWidth / 2, innerHeight / 2); else if (e.button === 0) { drag = e.pointerId; moved = 0; canvas.setPointerCapture(e.pointerId); } return; }
    onTouch(); if (fingers.size > 1) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); if (fingers.size > 1) { moved = SLOP; return; }       // a pinch is never a tap
    drag = e.pointerId; last = [e.clientX, e.clientY]; moved = 0; began = e.timeStamp;
  });
  canvas.addEventListener('pointermove', e => {
    if (off) return;
    if (e.pointerType === 'mouse') { if (lock() || drag === e.pointerId) { look[0] += e.movementX * .0028; look[1] += e.movementY * .0024; moved += Math.abs(e.movementX) + Math.abs(e.movementY); } return; }
    if (fingers.has(e.pointerId)) { const two = fingers.size > 1, a = two && span(); fingers.set(e.pointerId, [e.clientX, e.clientY]); if (two) { const b = span(); if (a > 20 && b > 20) zoom += Math.log(a / b) / Math.log(1.12); return; } }
    // A finger has to travel a little before the camera turns, so taps stay steady
    if (e.pointerId === drag && moved < SLOP) { moved = Math.hypot(e.clientX - last[0], e.clientY - last[1]); if (moved >= SLOP) last = [e.clientX, e.clientY]; }
    else if (e.pointerId === drag) { look[0] += (e.clientX - last[0]) * .0075; look[1] += (e.clientY - last[1]) * .0055; last = [e.clientX, e.clientY]; }
  });
  const up = e => {
    if (fingers.delete(e.pointerId) && fingers.size) { [[drag, last]] = fingers; return; }       // the finger that stays goes on turning the camera
    if (e.pointerId === drag) { drag = null; if (e.type !== 'pointerup') return;
      if (e.pointerType !== 'mouse') { if (moved < SLOP && e.timeStamp - began < 450) onTap(e.clientX, e.clientY); }
      else if (moved < 4 && !onTap(e.clientX, e.clientY)) catchMouse(); }
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('lostpointercapture', up);
  // The joystick stays put. Its centre is neutral, wherever the thumb lands on it.
  const push = e => {
    if (e.pointerId !== stickId) return; let x = e.clientX - origin[0], y = e.clientY - origin[1]; const d = Math.hypot(x, y); if (d > REACH) { x *= REACH / d; y *= REACH / d; }
    tilt = [x / REACH, -y / REACH]; knob.style.transform = `translate(${x}px, ${y}px)`;
  };
  stick.addEventListener('pointerdown', e => { if (off) return; e.preventDefault(); if (stickId !== null) return; onTouch(); stickId = e.pointerId; stick.setPointerCapture(e.pointerId); const r = stick.getBoundingClientRect(); origin = [r.left + r.width / 2, r.top + r.height / 2]; stick.classList.add('on'); push(e); });
  stick.addEventListener('pointermove', push);
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) stick.addEventListener(n, e => { if (e.pointerId === stickId) letGo(); });
  canvas.addEventListener('wheel', e => { if (off) return; e.preventDefault(); zoom += Math.sign(e.deltaY) * Math.min(1, Math.abs(e.deltaY) / 60); }, { passive: false });
  addEventListener('contextmenu', e => e.preventDefault());
  jump.addEventListener('pointerdown', e => { if (off) return; e.preventDefault(); onTouch(); jump.setPointerCapture(e.pointerId); pressed = held = true; jump.classList.add('on'); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) jump.addEventListener(n, () => { held = false; jump.classList.remove('on'); });
  jump.addEventListener('click', e => { if (e.detail === 0) pressed = true; });       // keyboard or switch access


  use.addEventListener('click', () => { using = true; canvas.focus({ preventScroll: true }); }); scan.addEventListener('click', () => { scanning = true; canvas.focus({ preventScroll: true }); });

  return {
    // Stops listening while another screen has the controls, or for good once the next place takes over
    rest(on) { off = on; again = false; pressed = using = scanning = false; look[0] = look[1] = zoom = 0; pad?.take(); if (lock()) document.exitPointerLock(); reset(); },
    release() { if (lock()) { document.exitPointerLock(); again = true; } reset(); },
    // Done with what needed the pointer
    resume() { if (again && !off) catchMouse(); again = false; },
    read() {
      let x = tilt[0], y = tilt[1], power = Math.hypot(x, y); const p = pad?.take(), { feel } = binds;
      if (stickId === null) {
        x = y = 0; for (const a in MOVE) if (binds.held(keys, a)) { x += MOVE[a][0]; y += MOVE[a][1]; }
        x = clamp(x, -1, 1); y = clamp(y, -1, 1); const d = Math.hypot(x, y); if (d) { x /= d; y /= d; }
        power = d ? walking ? .6 : 1 : 0; if (!d && p) { const far = Math.hypot(...p.move); if (far) { x = p.move[0] / far; y = p.move[1] / far; power = far; } }
      } else if (power > 0) { x /= power; y /= power; power = clamp((power - .12) / .8); }
      if (p) { look[0] += p.look[0]; look[1] += p.look[1]; zoom += p.zoom; }
      const out = { x, y, power, look: [look[0] * feel.speed, look[1] * feel.speed * (feel.invert ? -1 : 1)], zoom, jump: pressed, hold: held || binds.held(keys, 'jump') || !!pad?.held('jump'), use: using, scan: scanning, grab: binds.held(keys, 'use') || !!pad?.held('use') }; look[0] = look[1] = zoom = 0; pressed = using = scanning = false; return out;
    },
  };
}
