// The old fixtures aboard, once ERIS mends them: the listening horn, the frost window and the glass tank. And the planter, which only waits for power.
// ship.js puts this in the ship. What each one takes and says is in fixtures.js.
import * as T from 'three';
import ERIS from '../eris.js';
import { PLANETS, byId } from '../entries.js';
import { health, landed } from '../save.js';
import { SCORES } from '../music/scores.js';
import { EFFECTS } from '../sfx.js';
import { sound } from '../sound.js';
import { smooth } from '../level.js';
import { ITEMS } from '../station/rules.js';
import { FISH, FIXTURES, PANE, PLANTER, STAND, makeFixtures } from './fixtures.js';
import { buildHorn, buildPlanter, buildTank } from './fixture-models.js';
import { buildFrost } from './frost.js';
import { FLOOR, roomAt } from './rooms.js';

const { group } = ERIS, el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, logOf = (save, p) => Array.isArray(save[p.id]?.log) ? save[p.id].log : [];
const fold = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

// root: where the ship's rooms are drawn. grounds: the planets, for their models. shot(planet, id): a picture for the log. power(): how many worlds have recovered
export function makeToys({ root, file, saved, grounds, shot, power }) {
  const spot = id => ({ x: (FIXTURES[id] || PLANTER).x, y: FLOOR + (FIXTURES[id] || PLANTER).y, z: (FIXTURES[id] || PLANTER).z, room: { horn: 'archive', window: 'bay' }[id] || 'dome' }), at = { horn: spot('horn'), window: spot('window'), tank: spot('tank'), planter: spot('planter') };
  const stand = (id, yaw) => { const g = group(root, [at[id].x, FLOOR, at[id].z], id); g.rotation.y = yaw; return g; }, seen = PLANETS.flatMap(p => logOf(file, p).map(id => ({ p, id }))).filter(q => byId[q.id]), inward = id => Math.atan2(-at[id].x, -10.4 - at[id].z);
  const horn = buildHorn(stand('horn', Math.PI / 2)), frost = buildFrost(root), tank = buildTank(stand('tank', inward('tank')), Object.keys(FISH).filter(id => seen.some(q => q.id === id)), id => grounds[FISH[id][0]].modelOf(id)); frost.freeze();
  let game = null, fixed = null, planter = null, playing = '', drawn = false, near = 0, bar = null, name = null, last = -1, cursor = null; const plants = seen.filter(q => byId[q.id].kind === 'Plant'), held = new Map();

  // --- The listening horn: the music of the worlds ERIS has been to, and the voices of the animals in the log
  function play(id) { playing = playing === id ? '' : id; sound.score(playing, { health: playing ? health(file, playing) : 1 }); }
  function listen() {
    const box = document.querySelector('#station'), body = box.querySelector('.body'); game.closePanel(); box.querySelector('h1').textContent = FIXTURES.horn.name; box.setAttribute('aria-label', FIXTURES.horn.name);
    const worlds = PLANETS.filter(p => p.open && SCORES[p.id] && landed(file, p.id)), voices = seen.filter(q => byId[q.id].kind === 'Animal' && EFFECTS[q.id]), buttons = worlds.map(p => { const b = el('button', { textContent: p.name }); b.onclick = () => { play(p.id); mark(); }; b.dataset.world = p.id; return b; });
    const mark = () => buttons.forEach(b => { const on = b.dataset.world === playing; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    body.replaceChildren(el('h2', { textContent: 'Music' }), worlds.length ? el('p', { className: 'note', textContent: 'Pick a world to hear its music on the ship. Pick it again for the ship\'s own.' }) : el('p', { className: 'note', textContent: 'Only a soft hum so far. It needs a world that ERIS has been to.' }), el('div', { className: 'pair' }, ...buttons),
      el('h2', { textContent: 'Voices' }), voices.length ? el('div', { className: 'grid shots' }, ...voices.map(q => { const b = el('button', { ariaLabel: `Hear the ${byId[q.id].name.toLowerCase()}` }, shot(q.p.id, q.id), byId[q.id].name); b.onclick = () => sound.play(q.id, { treat: true }); return b; })) : el('p', { className: 'note', textContent: 'Animals that ERIS has scanned can be heard here.' }));
    mark(); box.scrollTop = 0; game.ui.toggle('station', true);
  }

  // --- The frost window: the camera leans in to the pane, and a finger, the mouse, or the stick rubs the glass
  function another() { if (!plants.length) { name.textContent = 'No plants in the log yet, so there is nothing for the frost to grow into.'; return frost.freeze(); } let i = Math.floor(Math.random() * plants.length); if (i === last) i = (i + 1) % plants.length; last = i; const { p, id } = plants[i]; frost.grow(grounds[p.id].modelOf(id).g); name.textContent = byId[id].name; sound.play('reveal', { gain: .5, pitch: 1.5 }); }
  function wipe() { frost.freeze(); name.textContent = 'Rub the glass to draw.'; sound.play('tap'); }
  function lean() {
    drawn = true; cursor = null; document.body.classList.add('drawing'); if (!bar) {
      name = el('p', { role: 'status' }); const b = (text, run, main) => { const q = el('button', { textContent: text, className: main ? 'main' : '' }); q.onclick = run; return q; }; bar = el('div', { id: 'frost' }, el('div', { className: 'pane' }), name, el('nav', {}, b('Grow a plant', another, true), b('Freeze over', wipe), b('Step back', leave))); const pane = bar.firstChild, dot = el('i'); pane.append(dot);
      const spotOf = e => frost.under(e.clientX, e.clientY, innerWidth, innerHeight, game.view.cam); pane.onpointerdown = e => { pane.setPointerCapture(e.pointerId); const p = spotOf(e); held.set(e.pointerId, p); frost.rub(p, p); sound.play('step', { ground: 'snow', hard: .3, gain: .5 }); };
      pane.onpointermove = e => { if (!held.has(e.pointerId)) return; const all = e.getCoalescedEvents?.() || []; for (const q of all.length ? all : [e]) { const p = spotOf(q); frost.rub(held.get(e.pointerId), p); held.set(e.pointerId, p); } }; pane.onpointerup = pane.onpointercancel = e => held.delete(e.pointerId);
    }
    document.body.append(bar); bar.querySelector('.main').focus({ preventScroll: true }); another();
  }
  function leave() { if (!drawn) return false; drawn = false; held.clear(); bar.remove(); document.body.classList.remove('drawing'); document.querySelector('#view').focus({ preventScroll: true }); return true; }

  // --- Using them
  const word = id => FIXTURES[id].name.toLowerCase(), part = id => ITEMS[FIXTURES[id].part].name.toLowerCase();
  const broken = id => ({ get text() { return fixed.can(id) ? `Fit the ${part(id)}` : `Look at the ${word(id)}`; }, only: id, at: at[id], r: FIXTURES[id].r, on: () => !fixed.done(id), run() {
    if (!fixed.mend(id)) { game.feel('confused', 2.4, .2); return game.ui.tell(FIXTURES[id].name, fixed.look(id), { sec: 9 }); } sound.play('clamps', { at: at[id] }); sound.play(id === 'tank' ? 'bubbles' : 'windup', { at: at[id], wait: .5 }); game.feel('love', 3.4, .8); game.emote('cheer', .6); game.ui.tell(FIXTURES[id].name, FIXTURES[id].fixed, { sec: 9 }); game.store(); } });
  const works = (id, text, run) => ({ text, only: id, at: at[id], r: FIXTURES[id].r, on: () => fixed.done(id), run });
  return {
    save: () => fixed.save(), holding: () => drawn, leave, get playing() { return playing; }, frost, tank, at,
    uses(g) {
      game = g; fixed = makeFixtures(saved.fixed, g.kit); planter = buildPlanter(stand('planter', inward('planter')), g.station);
      return [broken('horn'), broken('window'), broken('tank'), works('horn', 'Listen to the horn', listen), works('window', 'Draw on the frost', lean),
        works('tank', 'Tap on the glass', () => { sound.play('bubbles', { at: at.tank }); game.feel(tank.fish ? 'love' : 'happy', 2.6, .2); if (!tank.fish) game.ui.tell(FIXTURES.tank.name, 'Clear water, and no fish yet. Those that ERIS scans turn up in here.', { sec: 6 }); }),
        { get text() { return power() ? 'Tend the planter' : 'Look at the planter'; }, only: 'planter', at: at.planter, r: PLANTER.r, on: () => true, run() { if (power()) return game.tend(); game.feel('confused', 2.2, .2); game.ui.tell(PLANTER.name, 'One round bed under a lamp. It has no power. More of the ship wakes up whenever a world recovers.', { sec: 7 }); } }];
    },
    // Where ERIS walks while the pane is open, as a speed for play.js
    steer(body, me) { if (!drawn) return null; const dx = STAND.x - body.x, dz = STAND.z - body.z, d = Math.hypot(dx, dz); if (d < .12) { me.yaw = fold(me.yaw, STAND.yaw, .08); return null; } const v = Math.min(1.5, d * 4); return { x: dx / d * v, z: dz / d * v }; },
    update(dt, t, { body, view, hand }) {
      if (!fixed) return; const room = roomAt(body.x, body.z), aft = body.z > -19 && Math.abs(body.x) < 6; horn.update(dt, t, fixed.done('horn'), !!playing); tank.update(dt, t, fixed.done('tank'), aft); planter.update(dt, t, power() > 0); frost.update(dt, fixed.done('window'), calm());
      // The arrow keys or a controller's stick move a spot over the glass, and holding jump rubs it
      if (drawn && hand) { const dot = bar.querySelector('i'), go = hand.power > .1; if (go) { const [a, b] = cursor || [.5, .5], next = [Math.min(1, Math.max(0, a + hand.x * dt * .5)), Math.min(1, Math.max(0, b - hand.y * dt * .65))]; if (hand.hold && cursor) frost.rub(cursor, next); cursor = next; } dot.hidden = !cursor; if (cursor) { const p = new T.Vector3(PANE.x + PANE.w / 2 - cursor[0] * PANE.w, FLOOR + PANE.y1 - cursor[1] * (PANE.y1 - PANE.y0), PANE.z).project(view.cam); dot.style.transform = `translate(${(p.x + 1) / 2 * innerWidth}px, ${(1 - p.y) / 2 * innerHeight}px)`; } }
      // The camera moves in front of the pane, far enough back to have all of it in view, and out again afterward
      near = Math.min(1, Math.max(0, near + (drawn ? 1 : -1) * (calm() ? 1 : dt / .9))); if (!near) return; const { cam } = view, k = smooth(0, 1, near), half = Math.tan(cam.fov * Math.PI / 360), high = PANE.y1 - PANE.y0, tall = cam.aspect < .8, far = Math.min(6.6, Math.max(PANE.w * .53 / (half * cam.aspect), high * (tall ? .6 : .88) / half));
      const eye = new T.Vector3(PANE.x + (tall ? 0 : -.1), FLOOR + (PANE.y0 + PANE.y1) / 2 - (tall ? .1 : .12), PANE.z - far); cam.position.lerp(eye, k); cam.quaternion.slerp(new T.Quaternion(0, 1, 0, 0), k); cam.updateMatrixWorld();
    },
  };
}
