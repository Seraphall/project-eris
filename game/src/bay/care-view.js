// Treating a hurt animal, as the player sees it: ERIS beside the animal, a camera that comes close, and the controls at the bottom of the screen. The four moves and their rules are in care.js.
// One thumb is enough: press anywhere for the button, and touch or slide over the places on the animal. With keys and a controller it is one button, and left and right to choose.
import * as T from 'three';
import ERIS from '../eris.js';
import { byId } from '../entries.js';
import { land } from '../land.js';
import { clamp, lerp, smooth } from '../level.js';
import { tending } from '../moves.js';
import { buried, covered } from '../sight.js';
import { sound } from '../sound.js';
import { BIG } from '../station/seats.js';
import { label } from '../device.js';
import { feel } from '../touch.js';
import { makeCare } from './care.js';
import { STICKS, buildProp, buildSpot, buildTool } from './props.js';

const ALL = new T.Layers(); ALL.enableAll();       // also finds what bundle.js draws

const PI = Math.PI, { group } = ERIS, el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; }, still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const REACH = [1, .9, .75, .55, .3].flatMap(k => [0, .2, .4, .6, .8, 1].map(d => [k, d]));       // where to look for the animal, if there is nothing of it at a spot: first further down, then nearer to its middle
const FINGER = 44, SLIDE = 30, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));       // pixels: how far from the middle of a place a touch may be, and how close a sliding finger has to come
// What is drawn on the three buttons for placing something. i: 0 to 2
const TILE = ['M10 44V30a22 22 0 0 1 44 0v14Z', 'M10 44V30L32 8l22 22v14Z', 'M10 44V14h44v30Z'], NAMES = { tile: ['Round tile', 'Pointed tile', 'Flat tile'], stick: ['Short piece', 'Middle piece', 'Long piece'], stone: ['Left', 'Right', 'Back'] };
const art = d => `<svg viewBox="0 0 64 52" aria-hidden="true">${d}</svg>`, bar = (x, y, w, c = '') => `<rect class="${c}" x="${x}" y="${y}" width="${w}" height="8" rx="4"/>`, long = i => 38 * STICKS[i];
const option = (what, i) => art(what === 'tile' ? `<path d="${TILE[i]}"/>` : what === 'stick' ? bar(32 - long(i) / 2, 22, long(i)) : `<path d="${['M14 40 24 24h12l8 16Z', 'M14 40 24 24h12l8 16Z', 'M14 40 24 24h12l8 16Z'][i]}" transform="translate(${[-8, 14, 3][i]} ${[0, 0, -16][i]})"/><path class="line" d="M6 46h52"/>`);
// The same, for what it has to fit: an outline
const wanted = (what, i) => what === 'tile' ? art(`<path class="line" d="${TILE[i]}"/>`) : what === 'stick' ? art(bar(32 - long(i) / 2, 22, long(i), 'line')) : art(`<path class="line" d="${['M8 14 56 38', 'M8 38 56 14', 'M8 40h48M14 26h36M20 12h24'][i]}"/><circle cx="${[10, 54, 32][i]}" cy="${[7, 7, 6][i]}" r="4"/>`);
const TILT = [[0, .22], [0, -.22], [-.2, 0]];       // how the animal leans while it is too light on that side: [forward, sideways]

// shut(x, z, y) and wet(x, z): as in nursed.js. table(): where a patient lies in the bay and where ERIS stands behind it, { at, yaw }
export function makeCareView(scene, { eris, body, shut, wet, table }) {
  const hud = el('section', { id: 'care', hidden: true, ariaLabel: 'Look after an animal' }), name = el('h1'), look = el('p'), away = el('button', { className: 'away', textContent: 'Step back' }), top = el('header', {}, el('div', {}, name, look), away), dots = el('div', { className: 'spots' }), sign = el('div', { className: 'sign' }), gauge = el('div', { className: 'gauge' }, el('i', { className: 'zone' }), el('i', { className: 'at' })), ends = el('div', { className: 'ends' }, el('span'), el('span')), fill = el('div', { className: 'fill' }, el('i')), pips = el('div', { className: 'pips' }), row = el('div', { className: 'three' }), press = el('button', { className: 'press', tabIndex: -1 }), how = el('p', { className: 'how' }), foot = el('footer', {}, sign, gauge, ends, row, el('div', { className: 'far' }, pips, fill), press, how);
  hud.append(dots, top, foot); document.body.append(hud); sign.setAttribute('role', 'status'); const fingers = new Set(); let sliding = null;
  let care = null, a = null, onDone = null, game = null, near = 0, spots = [], tool = null, sel = 0, over = 0, shake = 0, wasX = 0, drawn = '', mood = 0, slow = 0, ride = false, marked = false;
  const eye = new T.Vector3(), aim = new T.Vector3(), V = new T.Vector3(), V2 = new T.Vector3(), Q = new T.Quaternion(), M = new T.Matrix4(), UP = new T.Vector3(0, 1, 0), stand = { x: 0, y: 0, z: 0, yaw: 0 }, spot = { x: 0, y: 0, z: 0, yaw: 0, az: 0, side: 1 }, ray = Object.assign(new T.Raycaster(), { layers: ALL });

  const flat = () => innerHeight <= 520;       // a phone on its side: the text and the controls are beside the animal, see #care in style.css
  const kinds = () => care && { press: ['hold', 'beat', 'echo', 'cover', 'creep'].includes(care.kind), pick: ['stroke', 'place'].includes(care.kind) };
  away.onclick = () => leave(); press.onclick = e => { if (e.detail === 0 && kinds()?.pick) touch(sel); };
  hud.addEventListener('pointerdown', e => {
    if (!care || e.target.closest('.away') || e.target.closest('.three button') || e.button > 0) return; e.preventDefault(); if (kinds().press) { fingers.add(e.pointerId); hud.setPointerCapture?.(e.pointerId); return; }
    if (care.kind !== 'stroke') return; if (e.target.closest('.press')) return touch(sel); sliding = e.pointerId; hud.setPointerCapture?.(e.pointerId); const i = closest(e, FINGER); if (i >= 0) touch(i);
  });
  hud.addEventListener('pointermove', e => { if (e.pointerId !== sliding || care?.kind !== 'stroke') return; const i = closest(e, SLIDE); if (i >= 0) touch(i, true); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) hud.addEventListener(n, e => { fingers.delete(e.pointerId); if (e.pointerId === sliding) sliding = null; });
  addEventListener('blur', () => fingers.clear());
  const closest = (e, far) => { let best = -1; spots.forEach((s, i) => { if (care.gone[i]) return; const d = Math.hypot(s.sx - e.clientX, s.sy - e.clientY); if (d < far) { far = d; best = i; } }); return best; };
  function touch(i, slide) { care?.touch?.(i, slide); }

  // --- Where everyone stands. The camera is across from ERIS, so that both faces can be seen.
  const side = (az, d) => [Math.sin(az) * d, Math.cos(az) * d];
  // How far away the camera has to be, so that the animal fits into what the text and the controls leave free
  function apart(cam, w, h) { const { half: q } = a, free = flat() ? .86 : Math.max(.35, 1 - (foot.offsetHeight + top.offsetHeight + 40) / h), tan = Math.tan(cam.fov * PI / 360), wide = ride ? q.z * .85 + .7 : Math.max(.46, Math.max(q.x, q.z) * 1.25), tall = ride ? Math.max(.95, q.y * 1.15) : Math.max(.6, q.y * 1.3) + (a.trouble.id === 'tether' ? .2 : 0), far = clamp(Math.max(tall / (tan * free), wide / (tan * w / h)), 1.25, a.trouble.bay ? 2.7 : 7); return far; }
  function settle() {
    const big = BIG.includes(a.id), { half: h } = a; ride = big;
    if (a.trouble.bay) { const t = table(); Object.assign(spot, { x: t.at.x, y: t.at.y, z: t.at.z, az: t.yaw, side: 1 }); const [x, z] = side(t.yaw, -.64); Object.assign(stand, { x: t.at.x + x, y: t.floor, z: t.at.z + z, yaw: t.yaw }); return; }
    const base = Math.atan2(a.x - body.x, a.z - body.z), gap = big ? h.z + .5 : Math.max(.52, h.x + .42), tries = [0, .5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]; let best = null;
    for (const q of tries) for (const s of a.c.side ? [1, -1] : [-1, 1]) {
      const az = base + q, w = big ? az + s * (PI / 2 - .5) : az + PI, [x, z] = side(w, gap), X = a.x + x, Z = a.z + z, y = land.heightAt(X, Z), far = apart(game.view.cam, innerWidth, innerHeight), [cx, cz] = side(az, far), C = { x: a.x + cx, y: a.y + (big ? .7 : .35) + far * .25, z: a.z + cz }, p = { x: a.x, y: a.y + h.y, z: a.z };
      const bad = (shut(X, Z, y) ? 3 : 0) + (Math.abs(y - a.place.y) > .35 ? 2 : 0) + (wet(X, Z) > y + .1 ? 2 : 0) + (buried(C, p) || land.heightAt(C.x, C.z) > C.y - .25 ? 3 : 0) + (covered(C, p, a.target, .5) || shut(C.x, C.z, C.y - .5, .3) ? 2 : 0) + (buried(C, { x: X, y: y + .8, z: Z }) || covered(C, { x: X, y: y + .8, z: Z }, { x: X, y: y + .8, z: Z }, .3) ? 1.5 : 0) + (land.dome && [0, .5, 1].some(k => Math.hypot(lerp(C.x, X, k) - land.dome.x, lerp(C.z, Z, k) - land.dome.z) < land.dome.r + .4) ? 3 : 0) + Math.abs(q) * .1; if (!best || bad < best.bad) best = { bad, az, s, X, Z, y };
    }
    Object.assign(spot, { x: a.x, y: a.place.y, z: a.z, az: best.az, side: best.s }); Object.assign(stand, { x: best.X, y: best.y, z: best.Z, yaw: Math.atan2(a.x - best.X, a.z - best.Z) });
  }
  // Where ERIS's hands go: the side of the animal that faces ERIS, a little right and left of its middle. ERIS moves up until they reach it.
  const robot = new T.Object3D(), AT = .38, FAR = .5, EVEN = .07, ROOM = { low: .3, high: .24 }, THICK = { ember: .11, ice: .1, fibre: .09, kelp: .09 };       // metres: how far ahead the hands work, and at most, how much further one may be than the other, how much room ERIS leaves for its knees and its chest, and how much room what they hold takes
  function grasp() {
    const { half: h, trouble } = a, place = () => { robot.position.set(stand.x, stand.y, stand.z); robot.rotation.y = stand.yaw; robot.updateMatrixWorld(); }; place(); a.g.updateWorldMatrix(true, true); const mid = robot.worldToLocal(V.set(a.mid.x, a.mid.y, a.mid.z).applyAxisAngle(UP, turned()).add(a.g.position)).clone(), high = Math.min(mid.y + Math.max(h.y, .1) + .35, 1.5);
    // how close ERIS's own body can get: what of the animal stands nearest in its way
    const back = Math.min(.1, mid.z - Math.max(h.x, h.z) - .4), near = (x, y) => feel(a.lying.root, robot, [x, y, back], [0, 0, 1])?.at.z ?? 9, wall = Math.min(...[-.16, 0, .16].flatMap(x => [.1, .3, .5, .7, .9].map(y => near(x, y)))), low = mid.y + h.y < .5, clear = wall - (low ? ROOM.low : ROOM.high);
    // from over ERIS's side down onto the animal, first at its upper half, and closer to its middle where there is nothing. What is too far in from there is touched on the side it turns to ERIS instead
    const across = x => {
      const hits = []; for (const y of [.35, .6, .1, -.2, -.5]) { const from = [x, high, Math.min(.1, mid.z - .3)], hit = feel(a.lying.root, robot, from, [0, mid.y + h.y * y - high, mid.z - from[2]]); if (hit) hits.push(hit); }
      if (!trouble.bay) for (const y of [.85, .75, .95, .65, .55, .45, .35, .25, .15]) { const hit = feel(a.lying.root, robot, [x, y, back], [0, 0, 1]); if (hit) hits.push(hit); } return hits;
    };
    // both hands about as far ahead, because ERIS can't come closer with only one of them. The last few are for something narrow, like a head
    const found = [-1, 1].map(s => [.13, .1, .07, .04, .01, -.02, -.05].flatMap(wide => across(mid.x * .6 + s * wide)).filter(p => trouble.bay || p.at.z - clear < FAR)), front = Math.min(...found.map(l => l[0]?.at.z ?? 9));
    const hands = found.map((l, i) => l.find(p => p.at.z < front + EVEN) || l[0] || { at: new T.Vector3(mid.x * .6 + (i ? .1 : -.1), mid.y, mid.z), up: new T.Vector3(0, .7, -.7) });
    const reach = Math.min(hands[0].at.z, hands[1].at.z) - AT, step = trouble.bay ? clamp(reach, 0, .17) : clamp(Math.min(reach, clear), -.6, .9), slip = clamp((hands[0].at.x + hands[1].at.x) / 2, -.2, .2), [x, z] = side(stand.yaw, step), [sx, sz] = side(stand.yaw + PI / 2, slip); stand.x += x + sx; stand.z += z + sz; place(); a.grip = { y: a.g.position.y, top: mid.y + h.y, mid: mid.z - step, spots: hands.map(({ at, up }) => { const o = a.lying.root; at.x -= slip; at.z -= step; return { at: o.worldToLocal(robot.localToWorld(at)), up: up.transformDirection(robot.matrixWorld).transformDirection(o.matrixWorld.clone().invert()) }; }) };       // kept on the animal, which may sway or lean
  }
  const turned = () => spot.az + spot.side * (PI / 2 - (ride ? .5 : a.trouble.care.kind === 'stroke' ? .12 : .55));       // which way the animal faces

  // The places to stroke, in front of the camera
  function mark(cam) {
    for (const s of spots) { s.g.removeFromParent(); s.dot.remove(); } spots = []; if (care.kind !== 'stroke' || care.done) return; const { half: h } = a, w = Math.abs(Math.sin(turned() - spot.az)) * h.z + Math.abs(Math.cos(turned() - spot.az)) * h.x, right = V.clone().set(Math.cos(spot.az), 0, -Math.sin(spot.az)), size = Math.min(h.y, w) * (ride ? .8 : 1.15);
    a.g.updateMatrixWorld(true); cam.updateMatrixWorld(); const mid = new T.Vector3(a.mid.x, a.mid.y, a.mid.z).applyAxisAngle(UP, turned()).add(a.g.position);
    a.trouble.spots[care.step].forEach(([x, y], i) => {
      const p = new T.Vector3(); let hit; for (const [k, drop] of REACH) { p.copy(mid).addScaledVector(right, x * w * spot.side * k).addScaledVector(UP, (y - drop) * h.y); ray.set(eye, V2.copy(p).sub(eye).normalize()); hit = ray.intersectObject(a.g, true)[0]; if (hit || a.trouble.style === 'cable') break; } if (hit) p.copy(hit.point); else p.add(V.set(...((d) => [d[0], 0, d[1]])(side(spot.az, h.x * .3))));
      const flower = care.keep[i], g = buildSpot(scene, flower ? 'flower' : a.trouble.style, p, size, care.shade[i]); g.rotation.y = spot.az; const dot = el('i', { className: 'dot gone' }); dots.append(dot); spots.push({ g, dot, p, sx: 0, sy: 0, k: 0 });
    });
    if (care.gone[sel] || !(sel in spots)) sel = first();
  }
  const first = () => Math.max(0, order().find(i => !care.gone[i]) ?? 0), order = () => spots.map((_, i) => i).sort((p, q) => a.trouble.spots[care.step][p][0] * spot.side - a.trouble.spots[care.step][q][0] * spot.side);
  const across = by => { if (care.kind === 'place') { sel = clamp(sel + by, 0, 2); return; } const list = order().filter(i => !care.gone[i]), i = list.indexOf(sel); if (list.length) sel = list[clamp(i + by, 0, list.length - 1)]; };

  function start(actor, done) {
    a = actor; onDone = done; a.prop ||= buildProp(a); care = makeCare(a.trouble); tool = a.trouble.tool ? buildTool(scene, a.trouble.tool) : null; over = shake = mood = a.reach = 0; a.grip = null; sel = 0; drawn = ''; care.lock = true; fingers.clear(); sliding = null; if (a.g.parent !== scene) scene.add(a.g); a.g.visible = true; a.g.scale.setScalar(a.size);
    name.textContent = byId[a.id].name; look.textContent = a.trouble.look; press.replaceChildren(el('kbd'), el('span', { textContent: a.trouble.button })); press.firstChild.dataset.act = 'use'; how.textContent = care.how; hud.dataset.kind = care.kind; hud.hidden = false; document.body.classList.add('caring'); label(hud); slow = 0; marked = false; near = still() ? 1 : near; pips.replaceChildren(...Array.from({ length: care.steps }, () => el('i')));
    settle(); press.setAttribute('aria-label', a.trouble.button); sound.play(a.id, { at: a, gain: .7 });
  }
  function clear() { for (const s of spots) { s.g.removeFromParent(); s.dot.remove(); } spots = []; tool?.removeFromParent(); tool = null; fingers.clear(); hud.hidden = true; document.body.classList.remove('caring'); }
  // Leaving before the end. Nothing is lost but the step ERIS was at.
  function leave() { if (!care || over) return false; const b = a; clear(); care = a = null; b.prop?.set(null, 0, 0); if (b.trouble.bay) b.g.visible = false; else home(); onDone = null; sound.play('cancel'); document.querySelector('#view').focus({ preventScroll: true }); return true; }
  // ERIS really is where it stood, once the camera backs off
  function home() { if (!shut(stand.x, stand.z, stand.y)) Object.assign(body, { x: stand.x, y: stand.y, z: stand.z, vx: 0, vy: 0, vz: 0 }); game.me.yaw = stand.yaw; }

  const SAYS = {
    good() { sound.play('tap', { pitch: 1.15 + care.fill * .5 }); }, step() { sound.play('heart'); game.feel('happy', 1.6, .1); mark(game.view.cam); }, calm() {}, stir() { if (care.kind === 'beat') sound.play(a.id, { at: a, gain: .35, pitch: 1.1 }); }, knock() { sound.play('knock', { gain: .9 }); }, tap() { sound.play('tap', { pitch: 1.3 }); }, turn() { sound.play('tap', { pitch: .8, gain: .5 }); }, boom() { sound.play('boom', { gain: .5 }); shake = Math.max(shake, .3); },
    ouch() { shake = 1; sound.play('cancel'); sound.play(a.id, { at: a, pitch: 1.35, wait: .05 }); game.feel('surprised', 1.3, .1); if (care.kind === 'stroke' && a.trouble.care.by === 'shade') mark(game.view.cam); }, done() { over = 1e-6; mark(game.view.cam); sound.play('friend'); game.feel('love', 3.4, .2); },
  };
  // What the sign says while ERIS waits or listens
  function signs() {
    const c = care, t = a.trouble; if (c.done) return ['', '']; if (c.sore) return ['It flinched', 'sore']; if (c.kind === 'beat' || c.kind === 'creep') return [c.calm ? t.calm : t.stir, c.calm ? 'calm' : 'stir']; if (c.kind === 'cover') return [c.boom > .1 ? 'Boom' : c.near < 1.2 ? 'It is coming' : 'Quiet', c.boom > .1 || c.near < 1.2 ? 'stir' : 'calm']; if (c.kind === 'echo') return [c.mine ? 'Quiet. It is listening' : 'It knocks', c.mine ? 'calm' : 'stir']; return ['', ''];
  }
  function draw(cam, w, h) {
    const c = care, [text, tone] = signs(), n = [text, tone, c.step, c.lit, c.mine, c.want, String(c.options), sel, c.sore > 0].join(); hud.classList.toggle('sore', c.sore > 0);
    if (n !== drawn) {
      drawn = n; sign.dataset.tone = tone; sign.textContent = text; [...pips.children].forEach((p, i) => p.classList.toggle('on', i < c.step)); ends.children[0].textContent = a.trouble.low || ''; ends.children[1].textContent = a.trouble.high || '';
      if (c.kind === 'echo' && !c.sore) sign.append(el('span', { className: 'knocks' }, ...Array.from({ length: c.beats || 3 }, (_, i) => el('i', { className: i < c.lit ? 'on' : '' }))));
      if (c.kind === 'place') { const { what } = a.trouble.care, key = `${c.step}${c.options}`; sign.innerHTML = c.done ? '' : wanted(what, c.want); sign.setAttribute('aria-label', what === 'stone' ? `Too light: ${NAMES.stone[c.want].toLowerCase()}` : `It needs: ${NAMES[what][c.want].toLowerCase()}`); if (row.dataset.key !== key) { row.dataset.key = key; row.replaceChildren(...c.options.map((k, i) => { const b = el('button', { innerHTML: option(what, k), tabIndex: -1 }); b.setAttribute('aria-label', NAMES[what][k]); b.onclick = () => touch(i); return b; })); } [...row.children].forEach((b, i) => b.classList.toggle('sel', i === sel)); }
    }
    if (c.kind === 'hold') { gauge.children[0].style.left = `${(c.zone - .15) * 100}%`; gauge.children[1].style.left = `${c.p * 100}%`; gauge.classList.toggle('in', !!c.inside); } else if (c.kind === 'cover') gauge.children[1].style.left = `${clamp(1 - c.near / 2.6) * 100}%`;
    press.classList.toggle('on', c.down); fill.firstChild.style.width = `${c.fill * 100}%`;
    spots.forEach((s, i) => { V.copy(s.p).project(cam); s.sx = (V.x + 1) / 2 * w; s.sy = (1 - V.y) / 2 * h; s.dot.style.transform = `translate(${s.sx}px, ${s.sy}px)`; s.dot.className = `dot${c.gone[i] ? ' gone' : ''}${i === sel ? ' sel' : ''}`; });
  }

  return {
    get open() { return !!care; }, get actor() { return care ? a : null; }, get care() { return care; }, get table() { return !!care && a.trouble.bay; }, start, leave, touch, hud,
    // How much of the screen the controls take, so that the animal is in the middle of what is left
    get cover() { return care && !flat() ? foot.offsetHeight + 24 - top.offsetHeight : 0; }, get at() { return stand; }, next: by => { if (!care) return false; across(by); return true; },
    // hand: what the player does, see input.js. Runs once a frame, also while the camera goes back.
    update(dt, t, g, hand) {
      game = g; near = clamp(near + (care && !over ? 1 : over > 1.7 || !care ? -1 : 0) * dt / .7); if (!care) return; const c = care, i = hand || { x: 0, y: 0, power: 0 }, use = !!(i.grab || i.hold), { half: h } = a;
      if (over) { if ((over += dt) > 1.9) { const b = a, f = onDone; clear(); care = a = null; onDone = null; over = 0; if (!b.trouble.bay) home(); else b.g.visible = false; document.querySelector('#view').focus({ preventScroll: true }); f?.(b); return; } }
      else if (near > .85) {
        if (!marked) { marked = true; mark(g.view.cam); } const x = i.power > .4 ? Math.sign(Math.round(i.x)) || -Math.sign(Math.round(i.y)) : 0; if (x && x !== wasX && kinds().pick) { across(x); sound.play('tap', { gain: .4 }); } wasX = x; if (kinds().pick && (i.use || i.jump)) touch(sel); c.update(dt, kinds().press && (use || i.use || i.jump || fingers.size > 0));
      }
      for (const e of c.take()) SAYS[e]?.(); if (!care) return;
      // The animal
      const flinch = c.sore > 0 ? c.sore / 1.1 : 0, calm = c.done ? 1 : c.kind === 'beat' || c.kind === 'creep' ? +!!c.calm : c.kind === 'cover' ? +(c.near > 1) : c.kind === 'hold' ? +!!c.inside : 1; mood += (calm - mood) * Math.min(1, dt * 8); slow += dt * lerp(2.2, .5, mood) * (c.sore ? 2 : 1); shake = Math.max(0, shake - dt * 1.6); const j = still() ? 0 : Math.sin(t * 38) * .02 * shake, lean = c.kind === 'place' && a.trouble.care.what === 'stone' && !c.done ? TILT[c.want] : [0, 0], [ex, ez] = side(spot.az, -.06 * flinch);
      a.prop?.set(c, dt, t); a.lean ||= [0, 0]; for (const k of [0, 1]) a.lean[k] += (lean[k] - a.lean[k]) * Math.min(1, dt * 4); const y = spot.y + (a.fly ? .06 : 0) + (a.prop?.lift || 0) + (c.done && over ? Math.abs(Math.sin(over * 6)) * .05 * (1 - smooth(.8, 1.6, over)) : 0);
      a.g.position.set(spot.x + j - ex, y, spot.z - ez); a.g.rotation.set(a.lean[0], turned(), a.lean[1] + j, 'YXZ'); if (!a.grip) { for (let k = 0; k < 90; k++) a.lying.pose(slow, { rest: 1 }); grasp(); } a.lying.pose(slow, { treat: c.done ? 'pet' : '', rest: c.kind === 'beat' ? calm : 1, tuck: a.id === 'knockshell' ? 1 - c.share : 0 }); Object.assign(a, { x: spot.x, y, z: spot.z });
      for (const [n, s] of spots.entries()) { s.k += ((c.gone[n] ? 0 : 1) - s.k) * Math.min(1, dt * 9); s.g.scale.setScalar(Math.max(.001, s.k)); s.g.position.copy(s.p).x += j; }
      // ERIS's hands, and what is in them
      const most = c.kind === 'hold' ? c.p : c.kind === 'creep' ? c.share : c.down || c.kind === 'beat' && c.fill ? 1 : c.kind === 'stroke' || c.kind === 'place' ? .5 : .2, want = c.sore ? 0 : c.done ? .1 : most; a.reach += (want - a.reach) * Math.min(1, dt * 9);
      if (tool) { tool.visible = !c.done; const hand = eris.root.getObjectByName('hand'), by = a.trouble.tool === 'shade'; hand.updateWorldMatrix(true, false); tool.position.set(0, by ? -.05 : -.034 - THICK[a.trouble.tool] / 2, by ? .06 : .065); hand.localToWorld(tool.position); if (by) tool.position.y -= .09; tool.rotation.y = spot.az + Math.sin(t) * .2; }       // in ERIS's right hand
    },
    // Runs after the camera has been placed: goes up to the animal, and back again afterward. w, h: the screen
    film(view, w, h) {
      if (!near) return; const { cam } = view; if (care) {
        const { half: q, mid } = a, far = apart(cam, w, h), tilt = a.trouble.bay ? .3 : ride ? .2 : .26, [x, z] = side(spot.az, Math.cos(tilt) * far), [sx, sz] = ride ? side(spot.az + spot.side * PI / 2, .5) : [0, 0];
        aim.set(spot.x + sx, spot.y + (ride ? q.y : mid.y + .16) + (a.trouble.id === 'tether' ? .3 : 0), spot.z + sz); eye.set(aim.x + x, aim.y + Math.sin(tilt) * far, aim.z + z); if (!a.trouble.bay) for (const k of [1, .8, .6, .45, .3]) eye.y = Math.max(eye.y, spot.y + .1 + (land.heightAt(spot.x + (eye.x - spot.x) * k, spot.z + (eye.z - spot.z) * k) + (k === 1 ? .25 : .08) - spot.y - .1) / k);       // over a rise in the ground
        M.lookAt(eye, aim, UP); Q.setFromRotationMatrix(M);
      }
      const k = smooth(0, 1, near); cam.position.lerp(eye, k); cam.quaternion.slerp(Q, k); cam.updateMatrixWorld(); if (care) draw(cam, w, h);
    },
    // ERIS's place and pose while it is at it
    pose(t) {
      if (!a.grip) return; const { spots, y, top, mid } = a.grip, up = a.g.position.y - y, off = 1 - a.reach, shade = tool && a.trouble.tool === 'shade', o = a.lying.root; o.updateWorldMatrix(true, false); const at = spots.map(s => ({ at: robot.worldToLocal(o.localToWorld(V.copy(s.at))).toArray(), up: V.copy(s.up).transformDirection(o.matrixWorld).transformDirection(M.copy(robot.matrixWorld).invert()).toArray() }));
      if (shade) at[0] = { at: [-.08, top + .16 + off * .22, clamp(mid, .3, .42)], up: [0, 1, 0] };       // held over the animal by its handle, and the other hand stays with it
      return tending(t, { h: Math.min(at[0].at[1], at[1].at[1]), spots: at, gaps: [shade ? 0 : (tool ? THICK[a.trouble.tool] : 0) + off * .09, shade ? .005 : .005 + off * .07], holds: shade });
    },
  };
}
