// Playing a tune back to a door that listens, as the player sees it: a camera on the rings of the door, and three buttons that look like them. The rules are in hearing.js, see makeAnswer.
// One thumb is enough. With keys and a controller it is left, right and one button. It works without sound, because a ring lights up for every note.
import * as T from 'three';
import { device, label, rich } from './device.js';
import { DOORS, makeAnswer, sing } from './hearing.js';
import { land } from './land.js';
import { clamp, smooth } from './level.js';
import { MOVES } from './moves.js';
import { buried, covered } from './sight.js';
import { sound } from './sound.js';

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; }, still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const NAMES = ['Low', 'Middle', 'High'], RINGS = ['Outer ring', 'Middle ring', 'Inner ring'], AGAIN = 3, LINGER = 1.7;       // LINGER: seconds of watching the door go down
const HOW = { touch: 'Tap a ring to play its note.', keys: '{left} {right} pick a note, {use} plays it.', pad: '{L} picks a note, {use} plays it.' };
const rings = i => `<svg viewBox="0 0 64 52" aria-hidden="true">${[23, 15, 7].map((r, k) => `<circle${k === i ? ' class="on"' : ''} cx="32" cy="26" r="${r}"/>`).join('')}</svg>`;

// body: ERIS's. sing(): ERIS is about to play a note, so it stops whatever else it does
export function makeTuneView({ body, sing: ready }) {
  const away = el('button', { className: 'away', textContent: 'Step back' }), top = el('header', {}, el('div', {}, el('h1', { textContent: 'A door that listens' }), el('p', { textContent: 'It hums, and waits to hear it back.' })), away), sign = el('div', { className: 'sign' }), row = el('div', { className: 'three' }), again = el('button', { className: 'again', textContent: 'Hear it again', tabIndex: -1 }), how = el('p', { className: 'how' }), foot = el('footer', {}, sign, row, again, how), hud = el('section', { id: 'tune', hidden: true, ariaLabel: 'Play the tune of a door' }, top, foot);
  hud.dataset.kind = 'place'; sign.setAttribute('role', 'status'); row.append(...NAMES.map((name, i) => { const b = el('button', { innerHTML: rings(i), tabIndex: -1 }, name); b.setAttribute('aria-label', `${name} note, ${RINGS[i].toLowerCase()}`); b.onclick = () => { sel = i; press(i); }; return b; })); document.body.append(hud);
  let c = null, door = null, sel = 1, near = 0, over = 0, wasX = 0, drawn = '', since = 9; const eye = new T.Vector3(), aim = new T.Vector3(), clear = new T.Vector3(), M = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0);
  const flat = () => innerHeight <= 520, view = () => document.querySelector('#view').focus({ preventScroll: true });       // flat: a phone on its side, where the controls are beside the door
  hud.addEventListener('mousedown', e => e.preventDefault());       // no button keeps the focus, or the space bar would press it as well
  away.onclick = leave; again.onclick = () => { sel = AGAIN; press(AGAIN); };
  function press(i) { if (!c || over) return; if (i === AGAIN) { if (c.again()) sound.play('tap'); } else c.play(i); }

  // Across from the door, a little to one side, where neither the land nor ERIS is in the way
  function settle(cam) {
    const { spot, at, wide } = door, tan = Math.tan(cam.fov * Math.PI / 360), far = Math.max(wide * (flat() ? 6.8 : 5.9), (wide + .3) / (tan * Math.min(1, innerWidth / innerHeight))); let best = null;
    for (const k of [1.1, .9, .75]) for (const az of [.4, -.4, .2, -.2, .7, -.7, 0]) {
      const x = Math.sin(at.yaw + az), z = Math.cos(at.yaw + az), d = far * k, C = { x: spot.x + x * d, y: spot.y + .3, z: spot.z + z * d }, bx = body.x - spot.x, bz = body.z - spot.z, along = clamp(bx * x + bz * z, 0, d), off = Math.hypot(bx - x * along, bz - z * along);
      const bad = (buried(C, spot) || land.heightAt(C.x, C.z) > C.y - .25 ? 4 : 0) + (covered(C, spot, spot, .3) ? 3 : 0) + 2.5 * smooth(wide * .6 + .55, .2, off) + Math.abs(az) * .3 + (1.1 - k); if (!best || bad < best.bad) best = { bad, C };
    }
    eye.copy(best.C); aim.copy(spot); clear.lerpVectors(aim, eye, .3); M.lookAt(eye, aim, UP); Q.setFromRotationMatrix(M);
  }
  function close() { c = null; hud.hidden = true; document.body.classList.remove('caring'); view(); }
  // Nothing is lost by leaving, the door hums again the next time
  function leave() { if (!c) return false; if (!over) { sing(door.at, []); close(); sound.play('cancel'); } return true; }

  const DO = {
    hum() { const { rings: hz } = DOORS[door.id]; sound.play('tune', { at: door.at, notes: c.notes.map(i => hz[i]), beat: c.beat }); sing(door.at, c.notes, 0, c.beat); },
    note() { since = 0; ready(); sound.play('tune', { notes: [DOORS[door.id].rings[c.last]], played: true }); sing(door.at, [c.last], 0, .45); }, wrong() { sound.play('cancel', { wait: .35 }); }, open() { over = 1e-6; hud.hidden = true; document.body.classList.remove('caring'); door.done(); },
  };
  function draw() {
    const lit = since < .4 ? c.last : -1, n = [c.part, c.got, c.mine, c.wrong, c.waits, c.done, sel, lit, device.kind].join(); if (n === drawn) return; drawn = n;
    const text = c.done ? 'It heard its tune' : c.wrong ? 'Not that one. It hums again' : c.mine ? 'Your turn' : c.waits && c.got ? 'Right. Now all of it' : 'Listen'; sign.dataset.tone = c.wrong ? 'stir' : c.mine || c.done ? 'calm' : ''; sign.replaceChildren(text);
    if (c.mine || c.done) sign.append(el('span', { className: 'knocks' }, ...c.notes.map((_, i) => el('i', { className: i < c.got ? 'on' : '' }))));
    hud.classList.toggle('sore', c.wrong); hud.classList.toggle('waits', !c.mine); [...row.children].forEach((b, i) => { b.classList.toggle('sel', i === sel); b.classList.toggle('lit', i === lit); }); again.classList.toggle('sel', sel === AGAIN); how.replaceChildren(rich(HOW[device.kind] || HOW.keys));
  }

  return {
    hud, leave, press, get open() { return !!c; }, get answer() { return c; }, get clear() { return clear; },       // clear: a point just in front of the door. What is between the camera and that is seen through, and the door is not
    get cover() { return c && !over && !flat() ? foot.offsetHeight + 24 - top.offsetHeight : 0; },
    next(by) { if (!c) return false; sel = clamp(sel + by, 0, AGAIN); return true; },
    // d: { id, at, spot, wide, done }, see listen() in listening.js
    start(d, cam) { door = d; c = makeAnswer(d.id); sel = 1; over = 0; since = 9; drawn = ''; settle(cam); if (still()) near = 1; hud.hidden = false; document.body.classList.add('caring'); draw(); label(hud); },
    // hand: what the player does, see input.js
    update(dt, hand) {
      near = clamp(near + (c ? 1 : -1) * dt / .6); since += dt; if (!c) return; if (over) { if ((over += dt) > LINGER) { over = 0; close(); } return; }
      const i = hand || { x: 0, y: 0, power: 0 }, x = i.power > .4 ? Math.sign(Math.round(i.x)) || -Math.sign(Math.round(i.y)) : 0; if (x && x !== wasX) { sel = clamp(sel + x, 0, AGAIN); sound.play('tap', { gain: .3 }); } wasX = x;
      if (i.use || i.jump) press(sel); c.update(dt); for (const e of c.take()) DO[e]?.(); if (c && !over) draw();
    },
    // What ERIS does: it sings each note with the horns on its chest
    pose: () => c && since < 1.1 ? MOVES.note.pose(.5 + since) : null,
    film({ cam }) { if (!near) return; const k = smooth(0, 1, near); cam.position.lerp(eye, k); cam.quaternion.slerp(Q, k); cam.updateMatrixWorld(); },
  };
}
