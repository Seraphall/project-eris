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
import { WARN, makeCare } from './care.js';
import { glide, makeHands } from './hands.js';
import { STICKS, buildProp, buildSpot, buildTool } from './props.js';

const ALL = new T.Layers(); ALL.enableAll();       // also finds what bundle.js draws

const PI = Math.PI, { group } = ERIS, el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; }, still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const REACH = [1, .9, .75, .55, .3].flatMap(k => [0, .2, .4, .6, .8, 1].map(d => [k, d]));       // where to look for the animal, if there is nothing of it at a spot: first further down, then nearer to its middle
const FINGER = 44, SLIDE = 30, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));       // pixels: how far from the middle of a place a touch may be, and how close a sliding finger has to come
// What is drawn on the three buttons for placing something. i: 0 to 2
const TILE = ['M10 44V30a22 22 0 0 1 44 0v14Z', 'M10 44V30L32 8l22 22v14Z', 'M10 44V14h44v30Z'], NAMES = { tile: ['Round tile', 'Pointed tile', 'Flat tile'], stick: ['Short piece', 'Middle piece', 'Long piece'], stone: ['Near ERIS', 'Head', 'Tail'] }, LIFTS = ['The side near ERIS lifts', 'The head side lifts', 'The tail side lifts'];
const art = d => `<svg viewBox="0 0 64 52" aria-hidden="true">${d}</svg>`, bar = (x, y, w, c = '') => `<rect class="${c}" x="${x}" y="${y}" width="${w}" height="8" rx="4"/>`, long = i => 38 * STICKS[i];
const option = (what, i) => what === 'stone' ? NAMES.stone[i] : art(what === 'tile' ? `<path d="${TILE[i]}"/>` : what === 'stick' ? bar(32 - long(i) / 2, 22, long(i)) : '');
// The same, for what it has to fit: an outline
const wanted = (what, i) => what === 'tile' ? art(`<path class="line" d="${TILE[i]}"/>`) : what === 'stick' ? art(bar(32 - long(i) / 2, 22, long(i), 'line')) : LIFTS[i];
// Where ERIS works on the big ones, because it can't reach over all of them. All of it as seen from the animal, in metres, with x toward the camera and h: half of its size.
//   eye: the middle of what the camera looks at, at: where ERIS stands, face: what ERIS turns to
const BIGS = {
  grate: { wide: .95, eye: h => [h.x * .5, h.y * .6, h.z * .5], at: () => [.5, .68], face: () => [.136, .27], side: 1, turn: 1.95 },
  cable: { eye: h => [0, h.y * 1.45, h.z * .73], at: h => [-.54, h.z * .73 - .04], face: h => [1, h.z * .73] },       // behind the antlers, so that they are in front of ERIS and not the other way round
  wool: { wide: 1, eye: h => [h.x, h.y * .8, h.z * .15], at: h => [h.x + .18, h.z * .2 + .5], face: h => [h.x * .8, 0], turn: 2 },
  stones: { side: 1, tilt: .4, eye: h => [0, h.y * 1.2, 0], at: h => [-h.x - .2, 0], face: () => [0, 0] },
  weed: { tilt: .42, eye: h => [0, h.y * 1.5, 0], at: h => [-h.x - .26, h.z * -.22], face: h => [0, h.z * -.22] },
};
// Where the loops of cable hang on an antler, from the top down, as seen from the head
const LOOPS = [[.15, .62, -.18], [.2, .47, -.17], [.19, .32, -.12], [.1, .18, -.06]], TURN = { dazzle: -1.25, tear: 1.4, hushowl: 0, foamgull: -1.1, hum: -.35 }, NEARER = { cut: .13, dazzle: .24, hum: .12, tear: .1, leg: .1, fall: .1 }, UPRIGHT = { dazzle: .2, hushowl: .2, cable: .28, weed: .16, cut: .2, singe: .14, hum: .1, cold: .14, dry: .06 }, SIDE = 1.2;       // how far from side on an animal lies, if it isn't the usual, how much nearer to the camera one lies on the table because ERIS needs the room, how far ERIS straightens up at least because of something thin, such as antlers, and how far round the big ones are turned from facing the camera, if they have no `turn` of their own
const START = [-.34, .1, .34];       // where ERIS's hand starts to reach out: to its right, over the top of the animal, and ahead. Further in or further back, the arm folds up so far that it goes through the shoulder
const LEAN = [.1, .14, .1], OVER = [0, .85, -.5], RUB = ['dry', 'silt'], WALK = 2.3;       // how a flat hand is curled, from above and from ERIS's side, what is rubbed away and not pulled off, and metres a second on the way to the animal
const TILT = [[0, .24], [-.2, 0], [.2, 0]];       // how the animal leans while it is too light on that side, in the order of `stones` in props.js: [forward, sideways]

// shut(x, z, y) and wet(x, z): as in nursed.js. table(): where a patient lies in the bay and where ERIS stands behind it, { at, yaw }
export function makeCareView(scene, { eris, body, shut, wet, table }) {
  const hud = el('section', { id: 'care', hidden: true, ariaLabel: 'Look after an animal' }), name = el('h1'), look = el('p'), away = el('button', { className: 'away', textContent: 'Step back' }), top = el('header', {}, el('div', {}, name, look), away), dots = el('div', { className: 'spots' }), sign = el('div', { className: 'sign' }), gauge = el('div', { className: 'gauge' }, el('i', { className: 'zone' }), el('i', { className: 'at' })), ends = el('div', { className: 'ends' }, el('span'), el('span')), fill = el('div', { className: 'fill' }, el('i')), pips = el('div', { className: 'pips' }), row = el('div', { className: 'three' }), press = el('button', { className: 'press', tabIndex: -1 }), how = el('p', { className: 'how' }), foot = el('footer', {}, sign, gauge, ends, row, el('div', { className: 'far' }, pips, fill), press, how);
  hud.append(dots, top, foot); document.body.append(hud); sign.setAttribute('role', 'status'); const fingers = new Set(); let sliding = null;
  let care = null, a = null, onDone = null, game = null, near = 0, spots = [], tool = null, sel = 0, over = 0, shake = 0, wasX = 0, drawn = '', mood = 0, slow = 0, ride = false, marked = false, clock = 0;
  let left = [], queue = [], kick = 0, was = 0, side_ = 1, flip = null, low = .8, view_ = 0, recoil = [0, 0], aside = 0, walk = 1, way = null, from = 0, go = 0, dist = 0, age = 0, spin = 0; const hands = makeHands();       // left: spots of rows that are done. queue: what the hands still have to do. walk: how far ERIS and the animal have got into place, way: where ERIS came from, from: how the animal lay
  const eye = new T.Vector3(), aim = new T.Vector3(), V = new T.Vector3(), V2 = new T.Vector3(), Q = new T.Quaternion(), M = new T.Matrix4(), UP = new T.Vector3(0, 1, 0), stand = { x: 0, y: 0, z: 0, yaw: 0 }, here = { x: 0, y: 0, z: 0, yaw: 0 }, spot = { x: 0, y: 0, z: 0, yaw: 0, az: 0, side: 1 }, ray = Object.assign(new T.Raycaster(), { layers: ALL });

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
  function touch(i, slide) { if (!care?.touch) return; const had = care.gone?.[i], s = spots[i]; if (care.kind === 'stroke' && s) sel = i; care.touch(i, slide); if (s && !had && !(care.sore > 0) && (care.gone[i] || spots[i] !== s || care.done)) queue.push({ s, t: 0 }); }

  const lies = { x: 0, z: 0 };       // on the table: from where the animal is put to the middle of the table, because the middle of its body goes there
  // --- Where everyone stands. The camera is across from ERIS, so that both faces can be seen.
  const side = (az, d) => [Math.sin(az) * d, Math.cos(az) * d];
  // How far away the camera has to be, so that the animal fits into what the text and the controls leave free
  function apart(cam, w, h) { const { half: q } = a, free = flat() ? .86 : Math.max(.35, 1 - (foot.offsetHeight + top.offsetHeight + 40) / h), tan = Math.tan(cam.fov * PI / 360), wide = ride ? BIGS[a.trouble.id].wide || .8 : Math.max(.46, Math.max(q.x, q.z) * 1.25), tall = ride ? .85 : Math.max(.6, q.y * 1.3) + (a.trouble.id === 'tether' ? .2 : 0), far = clamp(Math.max(tall / (tan * free), wide / (tan * w / h)), 1.25, a.trouble.bay ? 2.7 : 7); return far; }
  function settle() {
    const big = BIGS[a.trouble.id], { half: h } = a; ride = !!big;
    if (a.trouble.bay) { const t = table(); Object.assign(spot, { x: t.at.x, y: t.at.y, z: t.at.z, az: t.yaw, side: 1 }); const off = V.set(a.mid.x, 0, a.mid.z).applyAxisAngle(UP, turned()), [nx, nz] = side(t.yaw, NEARER[a.trouble.id] || 0); if (a.trouble.id === 'worn') off.set(0, 0, 0);       // most of that one is tail
       spot.x += nx - off.x; spot.z += nz - off.z; const [x, z] = side(t.yaw, -.68), [p, q] = side(t.yaw + PI / 2, clamp(along(), -.25, .25)); Object.assign(lies, { x: t.at.x - spot.x, z: t.at.z - spot.z }); Object.assign(stand, { x: t.at.x + x + p, y: t.floor, z: t.at.z + z + q, yaw: t.yaw }); return; }
    lies.x = lies.z = 0; const base = Math.atan2(a.x - body.x, a.z - body.z), gap = Math.max(.52, h.x + .42), tries = [0, .5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]; let best = null;
    for (const q of tries) for (const s of big?.side ? [1] : a.c.side ? [1, -1] : [-1, 1]) {
      const az = base + q; Object.assign(spot, { az, side: s }); const [x, z] = big ? local(big.at(h)) : side(az + PI, gap).map((v, i) => v + side(az + PI / 2, along())[i]), X = a.x + x, Z = a.z + z, y = land.heightAt(X, Z), far = apart(game.view.cam, innerWidth, innerHeight), [cx, cz] = side(az, far), C = { x: a.x + cx, y: a.y + (big ? .7 : .35) + far * .25, z: a.z + cz }, p = { x: a.x, y: a.y + h.y, z: a.z };
      const bad = (shut(X, Z, y) ? 3 : 0) + (Math.abs(y - a.place.y) > .35 ? 2 : 0) + (wet(X, Z) > y + .1 ? 2 : 0) + (buried(C, p) || land.heightAt(C.x, C.z) > C.y - .25 ? 3 : 0) + (covered(C, p, a.target, .5) || shut(C.x, C.z, C.y - .5, .3) ? 2 : 0) + (buried(C, { x: X, y: y + .8, z: Z }) || covered(C, { x: X, y: y + .8, z: Z }, { x: X, y: y + .8, z: Z }, .3) ? 1.5 : 0) + (land.dome && [0, .5, 1].some(k => Math.hypot(lerp(C.x, X, k) - land.dome.x, lerp(C.z, Z, k) - land.dome.z) < land.dome.r + .4) ? 3 : 0) + Math.abs(q) * .1; if (!best || bad < best.bad) best = { bad, az, s, X, Z, y };
    }
    Object.assign(spot, { x: a.x, y: a.place.y, z: a.z, az: best.az, side: best.s }); Object.assign(stand, { x: best.X, y: best.y, z: best.Z, yaw: 0 }); const [fx, fz] = big ? local(big.face(h)) : null || [best.X - a.x + Math.sin(best.az), best.Z - a.z + Math.cos(best.az)]; stand.yaw = Math.atan2(a.x + fx - best.X, a.z + fz - best.Z);
  }
  // From the way the animal sees it, with x toward the camera, to the world
  const local = ([x, z]) => { const y = turned(), s = -spot.side; return [Math.cos(y) * x * s + Math.sin(y) * z, -Math.sin(y) * x * s + Math.cos(y) * z]; };
  // How far from its middle ERIS works on it, to the camera's right
  const along = () => { const o = a.prop?.focus; if (!o) return 0; a.g.updateMatrixWorld(true); const p = a.g.worldToLocal(o.getWorldPosition(new T.Vector3())).multiplyScalar(a.size); if (a.trouble.bay) p.sub(a.mid); const y = turned() - spot.az; return clamp(p.x * Math.cos(y) + p.z * Math.sin(y), -Math.max(a.half.x, a.half.z), Math.max(a.half.x, a.half.z)); };
  // Where ERIS's hands go: the side of the animal that faces ERIS, a little right and left of its middle. ERIS moves up until they reach it.
  let up = 0, want = 0;       // how far ERIS straightens up, eased
  const robot = new T.Object3D(), AT = .38, FAR = .5, EVEN = .07, ROOM = { low: .3, high: .24, weed: .36, crust: .42, salt: .36, ring: .36, tile: .34, wool: .34 }, THICK = { ember: .11, ice: .1, fibre: .09, kelp: .09, shade: .03 };       // metres: how far ahead the hands work, and at most, how much further one may be than the other, how much room ERIS leaves for its knees and its chest (or for both, beside one whose sides bulge), and how much room what they hold takes
  function grasp() {
    up = want = UPRIGHT[a.trouble.id] || 0;
    const { half: h, trouble } = a, place = () => { robot.position.set(stand.x, stand.y, stand.z); robot.rotation.y = stand.yaw; robot.updateMatrixWorld(); }; place(); a.g.updateWorldMatrix(true, true); const mid = robot.worldToLocal(V.set(a.mid.x, a.mid.y, a.mid.z).applyAxisAngle(UP, turned()).add(a.g.position)).clone(), high = Math.min(mid.y + Math.max(h.y, .1) + .35, 1.5), fx = a.prop.focus || ride ? 0 : mid.x * .6;
    // how close ERIS's own body can get: what of the animal stands nearest in its way
    const back = ride ? -.1 : Math.min(.1, mid.z - Math.max(h.x, h.z) - .4), near = (x, y) => feel(a.lying.root, robot, [x, y, back], [0, 0, 1])?.at.z ?? 9, wall = Math.min(...[-.27, -.14, 0, .14, .27].flatMap(x => [.1, .25, .4, .55, .7, .9].map(y => near(x, y)))), low = mid.y + h.y < .5, clear = wall - (ROOM[a.trouble.id] || (low ? ROOM.low : ROOM.high));
    // from over ERIS's side down onto the animal, first at its upper half, and closer to its middle where there is nothing. What is too far in from there is touched on the side it turns to ERIS instead
    const across = x => {
      const hits = []; for (const y of [.35, .6, .1, -.2, -.5]) { const from = [x, high, Math.min(.1, mid.z - .3)], hit = feel(a.lying.root, robot, from, [0, mid.y + h.y * y - high, mid.z - from[2]]); if (hit) hits.push(hit); }
      if (!trouble.bay) for (const y of [.85, .75, .95, .65, .55, .45, .35, .25, .15]) { const hit = feel(a.lying.root, robot, [x, y, back], [0, 0, 1]); if (hit) hits.push(hit); } return hits;
    };
    // both hands about as far ahead, because ERIS can't come closer with only one of them. The last few are for something narrow, like a head
    const found = [-1, 1].map(s => [.13, .1, .07, .04, .01, -.02, -.05].flatMap(wide => across(fx + s * wide)).filter(p => trouble.bay || p.at.z - clear < FAR)), front = Math.min(...found.map(l => l[0]?.at.z ?? 9));
    const hold = found.map((l, i) => l.find(p => p.at.z < front + EVEN) || l[0] || { at: new T.Vector3(fx + (i ? .1 : -.1), mid.y, mid.z), up: new T.Vector3(0, .7, -.7) });
    const reach = Math.min(hold[0].at.z, hold[1].at.z) - AT, step = trouble.bay ? clamp(reach, 0, .17) : clamp(Math.min(reach, clear), ride ? -.35 : -.6, ride ? .15 : .9), slip = a.prop.focus || ride ? 0 : clamp((hold[0].at.x + hold[1].at.x) / 2, -.2, .2), [x, z] = side(stand.yaw, step), [sx, sz] = side(stand.yaw + PI / 2, slip); stand.x += x + sx; stand.z += z + sz; place(); a.grip = { high: (hold[0].at.y + hold[1].at.y) / 2, top: mid.y + h.y, mid: mid.z - step, spots: hold.map(({ at, up }) => { const o = a.lying.root; at.x -= slip; at.z -= step; return { at: o.worldToLocal(robot.localToWorld(at)), up: up.transformDirection(robot.matrixWorld).transformDirection(o.matrixWorld.clone().invert()) }; }) };       // kept on the animal, which may sway or lean
  }
  let away_ = 0, cover_ = 0;       // how far off the camera is and how much the controls take, both eased, because the controls change size from step to step
  let grown = 0;       // how much of the tool can be seen
  const nodes = ['hand', 'hand_scanner'].map(n => eris.root.getObjectByName(n)), palm = i => { nodes[i].updateWorldMatrix(true, false); return nodes[i].localToWorld(V2.set(0, -.04, .06)); };
  // From the world to how ERIS sees it, and no further than ERIS can reach. What is on the far side of the animal is worked on over its back
  const tops = [{ t: -9, y: 0 }, { t: -9, y: 0 }], seen = p => robot.worldToLocal(p).toArray();
  function within(p, i, over) { const q = [clamp(p[0], -.42, .42), p[1], clamp(p[2], .17, .5)]; if (over) { const c = tops[i]; if (clock - c.t > .12 || clock < c.t || Math.hypot(c.x - q[0], c.z - q[2]) > .03) { const hit = feel(a.lying.root, robot, [q[0], q[1] + .9, q[2]], [0, -1, 0]); Object.assign(c, { t: clock, x: q[0], z: q[2], y: hit ? hit.at.y : -9 }); } q[1] = Math.max(q[1], Math.min(c.y, q[1] + .3)); } return q; }
  // ERIS keeps its face and chest clear of the animal: it bends over it only as far as there is room. Rays go from behind each of them to where its front is. [node, its middle from there, half of its size, how far it moves for a metre of `up`]
  const SOLID = [['head', [0, .19, .18], [.17, .24, .2], 1.3], ['chest', [0, .17, .05], [.15, .15, .14], .75]].map(([n, ...q]) => [eris.root.getObjectByName(n), ...q]), MOST = .36; let tick = 0;
  function room(dt) {
    if (!(tick++ % 3)) {
      let need = -1; for (const [o, mid, [w, h, d], far] of SOLID) { o.updateWorldMatrix(true, false); const p = robot.worldToLocal(o.getWorldPosition(V2)).toArray().map((v, k) => v + mid[k]); for (const x of [-.85, 0, .85]) for (const y of [-.9, -.55, 0, .6]) { const deep = d * Math.sqrt(Math.max(.1, 1 - x * x * .6 - y * y * .8)), hit = feel(a.lying.root, robot, [p[0] + x * w, p[1] + y * h, p[2] - .42], [0, 0, 1]); if (hit) need = Math.max(need, (p[2] + deep + .025 - hit.at.z) / far); } }
      want = clamp(up + need, UPRIGHT[a.trouble.id] || 0, MOST);
    }
    up += (want - up) * (1 - Math.exp(-dt * (age < .4 ? 20 : want > up ? 9 : 2.5)));
  }
  // ERIS puts something in its place on the animal
  function bring(i) {
    const list = a.prop.pieces; if (!list) return; let m = list[a.prop.pick ? was : i]; if (!m) return; if (m.userData.home) { const more = m.clone(); more.userData = { flat: m.userData.flat }; more.position.copy(m.userData.home).add(V.set(0, m.geometry.boundingSphere ? m.geometry.boundingSphere.radius * .7 : .03, .05)); m.parent.add(more); m = more; }
    m.userData.home = m.position.clone(); queue.push({ m, t: 0, k: 0, set: 0 });
  }
  // What both hands do right now
  function work(dt, t) {
    const c = care, held = a.prop.work?.(c, { p: c.p ?? 0, kick, down: c.down, t }) || [], root = a.lying.root, sore = c.sore > 0, o = root, inv = M.copy(robot.matrixWorld).invert();
    root.updateWorldMatrix(true, false); const goals = a.grip.spots.map((s, i) => ({ at: within(seen(o.localToWorld(V.copy(s.at))), i), up: V.copy(s.up).transformDirection(o.matrixWorld).transformDirection(inv).toArray(), gap: sore ? .06 : .005, pace: sore ? 17 : 10 })), one = (p, keep) => { if (keep) return 0; side_ = p[0] < -.05 ? -1 : p[0] > .05 ? 1 : side_; return side_ < 0 ? 0 : 1; };
    const job = queue[0]; if (job) {
      job.t += dt; const hurry = queue.length > 1 ? 30 : 20; if (job.s) {
        const p = seen(V.copy(job.s.p)), i = one(p, !!tool), rub = RUB.includes(a.trouble.style), h = job.s.off ? .09 : 0; job.s.hand = i; goals[i] = { at: within(p, i, true).map((v, k) => v + (rub && job.s.off && k !== 1 ? (k ? Math.cos(job.t * 26) : Math.sin(job.t * 26)) * .022 : 0)), up: OVER, gap: rub ? .004 : h, pace: hurry, curl: rub ? LEAN : [.8, .85, .5] };
        if (!job.s.off && (hands.hands[i].off < .05 && job.t > .06 || job.t > .32)) { job.s.off = true; job.at = job.t; } if (job.s.off && job.t - job.at > (queue.length > 1 ? .08 : .24)) queue.shift();
      } else {
        const { m } = job, home = m.parent.localToWorld(V.copy(m.userData.home)), p = seen(home), i = job.i ??= one(p, false); goals[i] = { at: within(p, i, true), up: OVER, gap: .03 + job.set * .05, pace: 13, curl: [.6, .7, .4] }; m.visible = true; job.k = Math.min(1, job.k + dt * 6); m.scale.setScalar(Math.max(.001, job.k * (m.userData.flat ? .35 + job.set * .65 : 1))); if (m.userData.flat) m.scale.z *= m.userData.flat;       // a tile is as wide as ERIS, so it grows on the way
        if (hands.hands[i].off < .05 && job.t > .15 || job.t > .6) job.set = Math.min(1, job.set + dt * 5); m.position.lerpVectors(m.parent.worldToLocal(palm(i).clone()), m.userData.home, smooth(0, 1, job.set)); if (job.set === 1) queue.shift();
      }
    } else if (c.done && !(held.length && over < .9)) { const i = side_ < 0 ? 0 : 1, q = goals[i]; q.at = q.at.map((v, k) => v + (k === 0 ? Math.sin(t * 2.7) * .05 : 0)); q.gap = .006; }
    else if (held.length === 2) {
      const pts = held.map(q => seen(q.o.getWorldPosition(V))); flip ??= !held[0].out && !held[0].apart && pts[0][0] > pts[1][0] + .01;
      held.forEach((q, n) => { const i = flip ? 1 - n : n, s = i ? 1 : -1, p = pts[n], add = q.to || [0, 0, 0]; goals[i] = { at: within([p[0] + add[0] + (q.apart && q.out ? s * q.apart : q.apart ? (Math.sign(p[0] - (pts[0][0] + pts[1][0]) / 2) || s) * q.apart : 0), p[1] + add[1], p[2] + add[2]], i), up: q.out ? [s * .9, .35, -.25] : q.up, gap: q.gap + (sore ? .1 : 0), curl: q.curl, pace: sore ? 17 : q.pace }; if (sore && q.out) goals[i].at[0] += s * .06; });
      if (held[1].tool === undefined && held[0].tool) { goals[0] = goals[flip ? 1 : 0]; }
    } else if (held.length === 1) { const [q] = held, p = seen(q.o.getWorldPosition(V)), i = one(p, q.tool), add = q.to || [0, 0, 0]; goals[i] = { at: within(p.map((v, k) => v + add[k]), i, true), up: q.up, gap: q.gap + (tool && q.tool ? THICK[a.trouble.tool] : 0) + (sore ? .1 : 0), curl: q.curl, pace: sore ? 17 : q.pace }; }
    else if (c.kind === 'stroke' && spots[sel] && !care.gone[sel]) { const p = seen(V.copy(spots[sel].p)), i = one(p, !!tool); goals[i] = { at: within(p, i, true), up: OVER, gap: sore ? .14 : .075, pace: 9 }; }
    else if (c.kind === 'creep') { const s = goals[0], k = smooth(0, 1, c.share), at = s.at.map((v, n) => lerp([START[0], a.grip.top + START[1], START[2]][n], v, k)); goals[0] = { at: sore ? at.map((v, n) => v + [-.04, .05, -.03][n]) : at, up: OVER, gap: .01, pace: sore ? 14 : 8, curl: [.12, .2, .12] }; }
    else if (c.kind === 'place') { goals[0].gap = Math.max(goals[0].gap, .05); goals[0].pace = 9; }
    hands.step(dt, goals.map(g => ({ ...g, up: unit(g.up) }))); const [r, l] = hands.hands; low += (Math.max((r.at[1] + l.at[1]) / 2, a.trouble.bay ? a.grip.high - .05 : 0) - low) * (1 - Math.exp(-dt * 5)); const w = job || held.length || c.kind === 'stroke' ? (held.length === 2 ? (r.at[0] + l.at[0]) / 2 : hands.hands[side_ < 0 ? 0 : 1].at[0]) : 0; view_ += (w - view_) * (1 - Math.exp(-dt * 5));
  }
  const unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };
  const turned = () => spot.az + spot.side * (ride ? BIGS[a.trouble.id].turn || SIDE : PI / 2 - (TURN[a.trouble.id] ?? (a.trouble.care.kind !== 'stroke' ? .55 : .12)));       // which way the animal faces

  // The places to stroke, in front of the camera
  function mark(cam) {
    for (const s of spots) { s.dot.remove(); left.push(s); } spots = []; if (care.kind !== 'stroke' || care.done) return; const { half: h } = a, w = Math.abs(Math.sin(turned() - spot.az)) * h.z * (ride ? .72 : 1) + Math.abs(Math.cos(turned() - spot.az)) * h.x, right = V.clone().set(Math.cos(spot.az), 0, -Math.sin(spot.az)), size = a.trouble.style === 'cable' ? .62 : ride ? .42 : Math.min(h.y, w) * 1.15, head = a.g.getObjectByName('head');
    a.g.updateMatrixWorld(true); cam.updateMatrixWorld(); const mid = new T.Vector3(a.mid.x, a.mid.y, a.mid.z).applyAxisAngle(UP, turned()).add(a.g.position);
    a.trouble.spots[care.step].forEach(([x, y], i) => {
      const p = new T.Vector3(); let hit; if (a.trouble.style === 'cable') { const [u, v, n] = LOOPS[i]; head.localToWorld(p.set(u * (care.step ? 1 : -1) * spot.side, v, n)); } else for (const [k, drop] of REACH) { p.copy(mid).addScaledVector(right, x * w * spot.side * k).addScaledVector(UP, (y - drop) * h.y); ray.set(eye, V2.copy(p).sub(eye).normalize()); hit = ray.intersectObject(a.g, true)[0]; if (hit) break; } if (hit) p.copy(hit.point); else if (a.trouble.style !== 'cable') p.add(V.set(...((d) => [d[0], 0, d[1]])(side(spot.az, h.x * .3))));
      const flower = care.keep[i], g = buildSpot(scene, flower ? 'flower' : a.trouble.style, p, size, care.shade[i]); g.rotation.y = spot.az; const dot = el('i', { className: 'dot gone' }); dots.append(dot); g.scale.setScalar(.001); spots.push({ g, dot, p, sx: 0, sy: 0, k: 0, out: 0, off: false, flower });
    });
    if (care.gone[sel] || !(sel in spots)) sel = first();
  }
  const first = () => Math.max(0, order().find(i => !care.gone[i]) ?? 0), order = () => spots.map((_, i) => i).sort((p, q) => a.trouble.spots[care.step][p][0] * spot.side - a.trouble.spots[care.step][q][0] * spot.side);
  const across = by => { if (care.kind === 'place') { sel = clamp(sel + by, 0, 2); return; } const list = order().filter(i => !care.gone[i]), i = list.indexOf(sel); if (list.length) sel = list[clamp(i + by, 0, list.length - 1)]; };

  function start(actor, done) {
    a = actor; onDone = done; a.prop ||= buildProp(a); care = makeCare(a.trouble); tool = a.trouble.tool ? buildTool(scene, a.trouble.tool) : null; over = shake = mood = kick = go = dist = age = view_ = away_ = cover_ = 0; sel = up = want = tick = 0; drawn = ''; care.lock = true; fingers.clear(); sliding = null; queue = []; flip = null; recoil = [0, 0]; hands.reset(); if (a.g.parent !== scene) scene.add(a.g); a.g.visible = true; a.g.scale.setScalar(a.size);
    name.textContent = byId[a.id].name; look.textContent = a.trouble.look; press.replaceChildren(el('kbd'), el('span', { textContent: a.trouble.button })); press.firstChild.dataset.act = 'use'; how.textContent = care.how; hud.dataset.kind = care.kind; hud.hidden = false; document.body.classList.add('caring'); label(hud); slow = 0; marked = false; pips.replaceChildren(...Array.from({ length: care.steps }, () => el('i')));
    // Everything is worked out with both of them in place. In the bay the picture simply changes to that, out on the planet ERIS walks up to it.
    for (let k = 0; k < 90; k++) a.lying.pose(0, { rest: 1, laid: 1 }); from = a.g.rotation.y; settle(); aside = ride ? 0 : along(); a.g.position.set(spot.x, spot.y + a.prop.lift, spot.z); a.g.rotation.set(0, turned(), 0); a.grip = null; grasp(); low = a.grip.high; const cutTo = still() || a.trouble.bay, d = Math.hypot(stand.x - body.x, stand.z - body.z); Object.assign(here, stand);
    if (cutTo) { near = walk = 1; way = null; } else { const R = b => [Math.atan2(b.x - spot.x, b.z - spot.z), Math.hypot(b.x - spot.x, b.z - spot.z)], [w0, r0] = R(body), [w1, r1] = R(stand), turn = wrap(w1 - w0), sec = clamp(Math.max(d, Math.abs(turn) * (r0 + r1) / 2) / WALK, .3, 1.5); way = { w0, r0, r1, turn, sec, yaw: game.me.yaw, wide: Math.min(r1, Math.max(a.half.x, a.half.z) + .35) }; walk = 0; stride(0); }
    press.setAttribute('aria-label', a.trouble.button); sound.play(a.id, { at: a, gain: .7 });
  }
  function face(to, dt) { const [y, v] = glide(here.yaw, spin, here.yaw + wrap(to - here.yaw), 14, dt); here.yaw = y; spin = v; }       // turns ERIS
  // One bit of the way round the animal to where ERIS works
  function stride(dt) {
    walk = Math.min(1, walk + dt / way.sec); const k = walk * walk * (3 - 2 * walk), w = way.w0 + way.turn * k, r = Math.max(lerp(way.r0, way.r1, k), Math.min(way.wide, way.r0 + k * 9, way.r1 + (1 - k) * 9)), x = walk === 1 ? stand.x : spot.x + Math.sin(w) * r, z = walk === 1 ? stand.z : spot.z + Math.cos(w) * r, dx = x - here.x, dz = z - here.z, d = dt ? Math.hypot(dx, dz) : 0;
    const v = dt ? d / dt : 0, aim = walk < .7 && v > .3 ? Math.atan2(dx, dz) : stand.yaw; if (!dt) { here.yaw = way.yaw; spin = 0; } else face(aim, dt); go += (clamp(v / 1.2) - go) * (1 - Math.exp(-dt * 12)); dist += d; Object.assign(here, { x, z, y: walk === 1 ? stand.y : lerp(land.heightAt(x, z), stand.y, smooth(.7, 1, walk)) });
  }
  function clear() { for (const s of [...spots, ...left]) { s.g.removeFromParent(); s.dot.remove(); } spots = []; left = []; queue = []; tool?.removeFromParent(); tool = null; fingers.clear(); hud.hidden = true; document.body.classList.remove('caring'); }
  // Leaving before the end. Nothing is lost but the step ERIS was at.
  function leave() { if (!care || over) return false; const b = a; clear(); care = a = null; b.prop?.set(null, 0, 0); if (b.trouble.bay) { b.g.visible = false; near = 0; } else home(b); onDone = null; sound.play('cancel'); document.querySelector('#view').focus({ preventScroll: true }); return true; }
  // ERIS really is where it stood, once the camera backs off
  function home(b) { b.yaw = b.turn = b.g.rotation.y; if (!shut(here.x, here.z, here.y)) Object.assign(body, { x: here.x, y: here.y, z: here.z, vx: 0, vy: 0, vz: 0 }); game.me.yaw = here.yaw; }

  const SAYS = {
    good() { kick = 1; sound.play('tap', { pitch: 1.15 + care.fill * .5 }); }, step() { kick = 1; if (care.kind === 'place') bring(care.step - 1); sound.play('heart'); game.feel('happy', 1.6, .1); mark(game.view.cam); }, calm() {}, stir() { if (care.kind === 'beat') sound.play(a.id, { at: a, gain: .35, pitch: 1.1 }); }, knock() { sound.play('knock', { gain: .9 }); }, tap() { kick = 1; sound.play('tap', { pitch: 1.3 }); }, turn() { sound.play('tap', { pitch: .8, gain: .5 }); }, boom() { sound.play('boom', { gain: .5 }); shake = Math.max(shake, .3); },
    ouch() { shake = 1; queue = []; for (const s of spots) s.off = false; sound.play('cancel'); sound.play(a.id, { at: a, pitch: 1.35, wait: .05 }); game.feel('surprised', 1.3, .1); if (care.kind === 'stroke' && a.trouble.care.by === 'shade') mark(game.view.cam); }, done() { over = 1e-6; kick = 1; if (care.kind === 'place') bring(care.step - 1); mark(game.view.cam); sound.play('friend'); game.feel('love', 3.4, .2); },
  };
  // What the sign says while ERIS waits or listens
  function signs() {
    const c = care, t = a.trouble; if (c.done) return ['', '']; if (c.missed && c.sore > .5) return ['Boom!', 'stir']; if (c.sore) return ['It flinched', 'sore']; if (c.kind === 'beat' || c.kind === 'creep') return [c.calm ? t.calm : t.stir, c.calm ? 'calm' : 'stir']; if (c.kind === 'cover') return c.boom > 0 ? ['Boom!', 'stir'] : c.near < WARN ? ['Boom coming!', 'stir'] : ['Quiet', 'calm']; if (c.kind === 'echo') return [c.mine ? 'Your turn' : 'It knocks', c.mine ? 'calm' : 'stir']; return ['', ''];
  }
  function draw(cam, w, h) {
    const c = care, [text, tone] = signs(), n = [text, tone, c.step, c.lit, c.mine, c.want, String(c.options), sel, c.sore > 0].join(); hud.classList.toggle('sore', c.sore > 0);
    if (n !== drawn) {
      drawn = n; sign.dataset.tone = tone; sign.textContent = text; [...pips.children].forEach((p, i) => p.classList.toggle('on', i < c.step)); const [low, high] = c.kind === 'cover' ? ['Quiet', 'Boom'] : [a.trouble.low || '', a.trouble.high || '']; ends.children[0].textContent = low; ends.children[1].textContent = high;
      if (c.kind === 'echo' && !c.sore) sign.append(el('span', { className: 'knocks' }, ...Array.from({ length: c.beats || 3 }, (_, i) => el('i', { className: i < c.lit ? 'on' : '' }))));
      if (c.kind === 'place') { const { what } = a.trouble.care, key = `${c.step}${c.options}`; sign.innerHTML = c.done ? '' : wanted(what, c.want); sign.setAttribute('aria-label', what === 'stone' ? `Too light: ${NAMES.stone[c.want].toLowerCase()}` : `It needs: ${NAMES[what][c.want].toLowerCase()}`); if (row.dataset.key !== key) { row.dataset.key = key; row.replaceChildren(...c.options.map((k, i) => { const b = el('button', { innerHTML: option(what, k), tabIndex: -1 }); b.setAttribute('aria-label', NAMES[what][k]); b.onclick = () => touch(i); return b; })); } [...row.children].forEach((b, i) => b.classList.toggle('sel', i === sel)); }
    }
    if (c.kind === 'hold') { gauge.children[0].style.left = `${(c.zone - .15) * 100}%`; gauge.children[1].style.left = `${c.p * 100}%`; gauge.classList.toggle('in', !!c.inside); } else if (c.kind === 'cover') { gauge.children[0].style.left = `${c.soon * 100}%`; gauge.children[1].style.left = `${1.5 + c.way * 97}%`; }
    press.classList.toggle('on', c.down); fill.firstChild.style.width = `${c.fill * 100}%`;
    spots.forEach((s, i) => { V.copy(s.p).project(cam); s.sx = (V.x + 1) / 2 * w; s.sy = (1 - V.y) / 2 * h; s.dot.style.transform = `translate(${s.sx}px, ${s.sy}px)`; s.dot.className = `dot${c.gone[i] ? ' gone' : ''}${i === sel ? ' sel' : ''}`; });
  }

  return {
    get open() { return !!care; }, get actor() { return care ? a : null; }, get care() { return care; }, get table() { return !!care && a.trouble.bay; }, start, leave, touch, hud,
    // How much of the screen the controls take, so that the animal is in the middle of what is left
    get cover() { return cover_; }, get at() { return here; }, get go() { return go; }, get dist() { return dist; }, get rate() { return walk < 1 ? 8 : lerp(2, 28, smooth(0, .9, age)); }, next: by => { if (!care) return false; across(by); return true; },
    // hand: what the player does, see input.js. Runs once a frame, also while the camera goes back.
    update(dt, t, g, hand) {
      game = g; clock = t; near = clamp(near + (care && !over ? 1 : over > 1.7 && !a?.trouble.bay || !care ? -1 : 0) * dt / 1.1); if (!care) { cover_ = 0; return; } if (!away_ || !(care.sore > 0)) { const q = away_ ? 1 - Math.exp(-dt * 6) : 1; away_ += (apart(g.view.cam, innerWidth, innerHeight) - away_) * q; cover_ += ((flat() ? 0 : foot.offsetHeight + 24 - top.offsetHeight) - cover_) * (cover_ ? q : 1); }
      const c = care, i = hand || { x: 0, y: 0, power: 0 }, use = !!(i.grab || i.hold), { half: h } = a, wanted_ = c.want;
      if (walk < 1) stride(dt); else { if (!age) hands.hands.forEach((h, i) => { h.at = seen(palm(i)); }); age += dt; face(stand.yaw, dt); go *= Math.exp(-dt * 12); if (go < .01) go = 0; } was = wanted_;
      if (over) { if ((over += dt) > 2.1) { const b = a, f = onDone; clear(); care = a = null; onDone = null; over = 0; if (!b.trouble.bay) home(b); else { b.g.visible = false; near = 0; } document.querySelector('#view').focus({ preventScroll: true }); f?.(b); return; } }
      else if (near > .9 && walk === 1) {
        if (!marked) { marked = true; mark(g.view.cam); } const x = i.power > .4 ? Math.sign(Math.round(i.x)) || -Math.sign(Math.round(i.y)) : 0; if (x && x !== wasX && kinds().pick) { across(x); sound.play('tap', { gain: .4 }); } wasX = x; if (kinds().pick && (i.use || i.jump)) touch(sel); c.update(dt, kinds().press && (use || i.use || i.jump || fingers.size > 0));
      }
      for (const e of c.take()) SAYS[e]?.(); if (!care) return;
      // The animal
      const calm = c.done ? 1 : c.kind === 'beat' || c.kind === 'creep' ? +!!c.calm : c.kind === 'cover' ? +(c.near > 1) : c.kind === 'hold' ? +!!c.inside : 1; mood += (calm - mood) * Math.min(1, dt * 8); slow += dt * lerp(2.2, .5, mood) * (c.sore ? 1.6 : 1); shake = Math.max(0, shake - dt * 1.3); kick = Math.max(0, kick - dt * 2.8);
      recoil = glide(...recoil, c.sore > .55 ? 1 : 0, 9, dt); const j = still() ? 0 : Math.sin(t * 17) * .009 * shake * shake, lean = c.kind === 'place' && a.trouble.care.what === 'stone' && !c.done ? TILT[c.want] : [0, 0], [ex, ez] = side(stand.yaw, .05 * recoil[0]), turn = from + wrap(turned() - from) * (way ? smooth(0, .9, walk) : 1), glad = c.done ? smooth(.3, .8, over) * (1 - smooth(1.5, 2, over)) : 0;       // it shrinks back from ERIS, and leans into its hands once it is well
      a.prop.set(c, dt, t); a.lean ||= [0, 0]; for (const k of [0, 1]) a.lean[k] += (lean[k] - a.lean[k]) * (1 - Math.exp(-dt * 4)); const y = spot.y + a.prop.lift;
      a.g.position.set(spot.x + j + ex, y, spot.z + ez); a.g.rotation.set(a.lean[0], turn, a.lean[1] + j + Math.sin(t * 2.6) * .03 * glad, 'YXZ'); a.lying.pose(slow, { treat: c.done && over > .25 ? 'pet' : '', rest: c.kind === 'beat' ? calm : 1, laid: 1, tuck: a.id === 'knockshell' ? 1 - c.share : 0 }, dt); Object.assign(a, { x: spot.x, y, z: spot.z }); a.g.updateMatrixWorld(true);
      if (walk === 1) { work(dt, t); room(dt); }
      for (const s of [...spots, ...left]) {
        const n = spots.indexOf(s), pull = !RUB.includes(a.trouble.style); s.k += ((n >= 0 || s.off || s.flower || queue.some(q => q.s === s) ? 1 : 0) - s.k) * (1 - Math.exp(-dt * 9)); s.out = clamp(s.out + (s.off ? 1 : -1) * dt / .28); const q = smooth(0, 1, s.out); s.g.scale.setScalar(Math.max(.001, s.k * (pull ? 1 - q * q : 1 - q))); s.g.visible = s.out < 1; s.g.position.copy(s.p); if (pull && q) s.g.position.lerp(palm(s.hand || 0), q); else { s.g.position.x += j + ex; s.g.position.z += ez; }
        if (n < 0 && (s.out === 1 || s.k < .02)) { s.g.removeFromParent(); left.splice(left.indexOf(s), 1); }
      }
      // What is in ERIS's hand
      if (tool) { grown += ((c.done ? 0 : 1) - grown) * (1 - Math.exp(-dt * 8)); tool.visible = walk === 1 && grown > .02; tool.scale.setScalar(Math.max(.001, grown)); const hand = eris.root.getObjectByName('hand'), by = a.trouble.tool === 'shade'; hand.updateWorldMatrix(true, false); tool.position.set(0, -.034 - THICK[a.trouble.tool] / 2, .065); hand.localToWorld(tool.position); tool.rotation.y = by ? stand.yaw : spot.az + Math.sin(t) * .2; }
    },
    // Runs after the camera has been placed: goes up to the animal, and back again afterward. w, h: the screen
    film(view, w, h) {
      if (!near) return; const { cam } = view; if (care) {
        const { half: q, mid } = a, far = away_, tilt = a.trouble.bay ? .3 : ride ? BIGS[a.trouble.id].tilt || .2 : .26, [x, z] = side(spot.az, Math.cos(tilt) * far), big = ride && BIGS[a.trouble.id].eye(q), [sx, sz] = big ? local([big[0], big[2]]) : side(spot.az + PI / 2, aside * .3);
        aim.set(spot.x + sx + lies.x, spot.y + (ride ? big[1] : mid.y + .16) + (a.trouble.id === 'tether' ? .3 : 0), spot.z + sz + lies.z); eye.set(aim.x + x, aim.y + Math.sin(tilt) * far, aim.z + z); if (!a.trouble.bay) for (const k of [1, .8, .6, .45, .3]) eye.y = Math.max(eye.y, spot.y + .1 + (land.heightAt(spot.x + (eye.x - spot.x) * k, spot.z + (eye.z - spot.z) * k) + (k === 1 ? .25 : .08) - spot.y - .1) / k);       // over a rise in the ground
      }
      // It goes round the animal and not through it, and looks at it on the way
      const k = smooth(0, 1, near), p = V.copy(cam.position).sub(aim), q = V2.copy(eye).sub(aim), w0 = Math.atan2(p.x, p.z), turn = wrap(Math.atan2(q.x, q.z) - w0), r = lerp(Math.hypot(p.x, p.z), Math.hypot(q.x, q.z), k), bow = w0 + turn * k; cam.position.set(aim.x + Math.sin(bow) * r, aim.y + lerp(p.y, q.y, k) + Math.sin(k * PI) * Math.abs(turn) * .12, aim.z + Math.cos(bow) * r);
      M.lookAt(cam.position, aim, UP); Q.setFromRotationMatrix(M); cam.quaternion.slerp(Q, smooth(0, .45, near)); cam.updateMatrixWorld(); if (care) draw(cam, w, h);
    },
    // ERIS's place and pose while it is at it
    pose(t) {
      if (walk < 1 || !a?.grip) return; const { hands: H } = hands, far = clamp(Math.max(H[0].at[2], H[1].at[2]) - .36, 0, .16);
      return tending(t, { h: low, spots: H, gaps: [0, 0], curls: H.map(h => h.curl), one: a.trouble.tool === 'shade', lean: far - up - recoil[0] * .05, turn: view_ });
    },
  };
}
