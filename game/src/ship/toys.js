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
import { mended } from '../mend/rules.js';
import { FISH, FIXTURES, PANE, PLANTER, makeFixtures } from './fixtures.js';
import { buildHorn, buildPlanter, buildTank } from './fixture-models.js';
import { buildFrost, buildWindow } from './frost.js';
import { FLOOR, roomAt } from './rooms.js';

const { group } = ERIS, el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, logOf = (save, p) => Array.isArray(save[p.id]?.log) ? save[p.id].log : [];
// Just outside the frost window, and which way the camera looks from there
const LOOK = { from: new T.Vector3(PANE.x, FLOOR + (PANE.y0 + PANE.y1) / 2, PANE.z + .05), turn: new T.Quaternion().setFromEuler(new T.Euler(0, Math.PI - .35, 0)) };

// One of them on its own, for the pictures in the log. id: its entry. Works or not, like the real one.
const BARE = { beds: [null], dials: [{ light: 1, water: 1, warmth: 1 }], grown: () => 0 }, MODELS = { listenhorn: (g, on) => buildHorn(g).update(0, 0, on, false), frostwindow: buildWindow, glasstank: (g, on) => buildTank(g, [], () => null).update(0, 0, on, false), planter: g => buildPlanter(g, BARE).update(0, 0, true) };
export const toyModel = id => { if (!Object.hasOwn(MODELS, id)) return null; const g = new T.Group(); MODELS[id](g, mended.has(id)); return { g }; };
const show = (id, on) => mended[on ? 'add' : 'delete'](FIXTURES[id].entry);       // portraits.js draws a thing again once it is in `mended`

// root: where the ship's rooms are drawn. grounds: the planets, for their models. shot(planet, id): a picture for the log. power(): how many worlds have recovered
export function makeToys({ root, file, saved, grounds, shot, power }) {
  const spot = id => ({ id: FIXTURES[id]?.entry || id, x: (FIXTURES[id] || PLANTER).x, y: FLOOR + (FIXTURES[id] || PLANTER).y, z: (FIXTURES[id] || PLANTER).z, room: { horn: 'archive', window: 'bay' }[id] || 'dome' }), at = { horn: spot('horn'), window: spot('window'), tank: spot('tank'), planter: spot('planter') };
  const stand = (id, yaw) => { const g = group(root, [at[id].x, FLOOR, at[id].z], id); g.rotation.y = yaw; return g; }, seen = PLANETS.flatMap(p => logOf(file, p).map(id => ({ p, id }))).filter(q => byId[q.id]), inward = id => Math.atan2(-at[id].x, -10.4 - at[id].z);
  const plants = seen.filter(q => byId[q.id].kind === 'Plant').map(q => q.id);
  const horn = buildHorn(stand('horn', FIXTURES.horn.yaw)), frost = buildFrost(root, { saved: saved.frost, seen: () => plants, still: calm, sound, onChange: () => game.store(), onLeave() { game.store(); document.querySelector('#view').focus({ preventScroll: true }); } }), tank = buildTank(stand('tank', inward('tank')), Object.keys(FISH).filter(id => seen.some(q => q.id === id)), id => grounds[FISH[id][0]].modelOf(id));
  let game = null, fixed = null, planter = null, playing = '', near = 0;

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

  // --- Using them
  const word = id => FIXTURES[id].name.toLowerCase(), part = id => ITEMS[FIXTURES[id].part].name.toLowerCase();
  const broken = id => ({ get text() { return fixed.can(id) ? `Fit the ${part(id)}` : `Look at the ${word(id)}`; }, at: at[id], r: FIXTURES[id].r, on: () => !fixed.done(id), run() {
    if (!fixed.mend(id)) { game.feel('confused', 2.4, .2); return game.ui.tell(FIXTURES[id].name, fixed.look(id), { sec: 9 }); } show(id, true); sound.play('clamps', { at: at[id] }); sound.play(id === 'tank' ? 'bubbles' : 'windup', { at: at[id], wait: .5 }); game.feel('love', 3.4, .8); game.emote('cheer', .6); game.ui.tell(FIXTURES[id].name, FIXTURES[id].fixed, { sec: 9 }); game.store(); } });
  const works = (id, text, run) => ({ text, at: at[id], r: FIXTURES[id].r, on: () => fixed.done(id), run });
  return {
    save: () => ({ fixed: fixed.save(), frost: frost.save() }), holding: () => frost.open, leave: frost.leave, targets: Object.values(at), left: () => Object.keys(FIXTURES).filter(id => !fixed.done(id)), can: id => fixed.can(id), next: () => frost.open && (frost.another(), true), get playing() { return playing; }, frost, tank, at,
    uses(g) {
      game = g; fixed = makeFixtures(saved.fixed, g.kit); for (const id in FIXTURES) show(id, fixed.done(id)); planter = buildPlanter(stand('planter', inward('planter')), g.station);
      return [broken('horn'), broken('window'), broken('tank'), works('horn', 'Listen to the horn', listen), works('window', 'Draw on the frost', () => { frost.enter(); sound.play('reveal', { gain: .5, pitch: 1.5 }); }),
        works('tank', 'Tap on the glass', () => { sound.play('bubbles', { at: at.tank }); game.feel(tank.fish ? 'love' : 'happy', 2.6, .2); if (!tank.fish) game.ui.tell(FIXTURES.tank.name, 'Clear water, and no fish yet. Those that ERIS scans turn up in here.', { sec: 6 }); }),
        { get text() { return power() ? 'Tend the planter' : 'Look at the planter'; }, at: at.planter, r: PLANTER.r, on: () => true, run() { if (power()) return game.tend(); game.feel('confused', 2.2, .2); game.ui.tell(PLANTER.name, 'One round bed under a lamp. It has no power. More of the ship wakes up whenever a world recovers.', { sec: 7 }); } }];
    },
    update(dt, t, { body, view, hand }) {
      if (!fixed) return; const room = roomAt(body.x, body.z), aft = body.z > -19 && Math.abs(body.x) < 6; horn.update(dt, t, fixed.done('horn'), !!playing); tank.update(dt, t, fixed.done('tank'), aft); planter.update(dt, t, power() > 0); frost.update(dt, fixed.done('window'), hand);
      // The camera goes up to the glass and looks out, and back again afterward
      near = Math.min(1, Math.max(0, near + (frost.open ? 1 : -1) * (calm() ? 1 : dt / .5))); if (!near) return; const { cam } = view, k = smooth(0, 1, near);
      cam.position.lerp(LOOK.from, k); cam.quaternion.slerp(LOOK.turn, k); cam.updateMatrixWorld();
    },
  };
}
