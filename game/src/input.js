// Keyboard, mouse and touch, merged into one set of controls that is read once per frame.
import { clamp } from './level.js';

const MOVE = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const SLOP = 9;        // pixels a finger may slip and still count as a tap
const REACH = 58;      // how far the thumb travels for full speed, in pixels

export function makeInput(canvas, { stick, knob, jump, use, scan, onTap, onAuto, onMenu, onLog, onTouch }) {
  const keys = new Set(), look = [0, 0]; let zoom = 0, pressed = false, using = false, scanning = false, held = false, off = false, stickId = null, origin = [0, 0], tilt = [0, 0], drag = null, last = [0, 0], moved = 0, began = 0;
  const fingers = new Map(), span = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };       // where each finger on the view is; two of them pinch
  const reset = () => { keys.clear(); held = false; drag = null; fingers.clear(); letGo(); };
  const letGo = () => { stickId = null; tilt = [0, 0]; stick.classList.remove('on'); knob.style.transform = ''; };
  const typing = e => e.target.closest?.('input:not([type=range]), select, textarea');

  addEventListener('keydown', e => {
    if (off || e.ctrlKey || e.metaKey || e.altKey || typing(e)) return;
    if (e.code === 'KeyC' && !e.repeat) return onMenu();
    if (e.code === 'KeyL' && !e.repeat) return onLog();
    if (e.code === 'Escape') return onMenu(false);
    if (e.code === 'Space' && e.target.closest?.('button')) return;       // let a focused button take its own press
    if (MOVE[e.code] || e.code === 'Space') e.preventDefault();
    if (e.code === 'Space' && !e.repeat) pressed = held = true;
    if (e.code === 'KeyT' && !e.repeat) onAuto();
    if (e.code === 'KeyE' && !e.repeat) using = true;
    if (e.code === 'KeyF' && !e.repeat) scanning = true;
    if (e.code === 'Equal' || e.code === 'NumpadAdd') zoom--;
    if (e.code === 'Minus' || e.code === 'NumpadSubtract') zoom++;
    keys.add(e.code);
  });
  addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'Space') held = false; });
  addEventListener('blur', reset); document.addEventListener('visibilitychange', () => document.hidden && reset());

  const lock = () => document.pointerLockElement === canvas;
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
      else if (moved < 4 && !onTap(e.clientX, e.clientY)) try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* dragging still works */ } }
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
    rest(on) { off = on; pressed = using = scanning = false; look[0] = look[1] = zoom = 0; if (lock()) document.exitPointerLock(); reset(); },
    release() { if (lock()) document.exitPointerLock(); reset(); },
    read() {
      let x = tilt[0], y = tilt[1], power = Math.hypot(x, y);
      if (stickId === null) {
        x = y = 0; for (const k of keys) if (MOVE[k]) { x += MOVE[k][0]; y += MOVE[k][1]; }
        x = clamp(x, -1, 1); y = clamp(y, -1, 1); const d = Math.hypot(x, y); if (d) { x /= d; y /= d; }
        power = d ? keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1 : .6 : 0;
      } else if (power > 0) { x /= power; y /= power; power = clamp((power - .12) / .8); }
      const out = { x, y, power, look: [...look], zoom, jump: pressed, hold: held, use: using, scan: scanning }; look[0] = look[1] = zoom = 0; pressed = using = scanning = false; return out;
    },
  };
}
