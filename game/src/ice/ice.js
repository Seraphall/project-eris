// The fourth planet: a world that is kept frozen by a machine that never got to finish its work.
// ../play.js runs it; this file says what is in it and what happens there.
import * as T from 'three';
import { ICEWORLD } from '../entries.js';
import { WAITS, closest, stuck } from '../guide.js';
import { makeClock } from '../clock.js';
import { smooth } from '../level.js';
import { warmAt as ventAt } from '../danger/hazards.js';
import { sound } from '../sound.js';
import { ARM, BOWL, CAVE, DRIFT, EMBERS, ICE, ICE_LAND, LAKE, LANDING, VALLEYS, gale, heightAt, ice as sheet, windOf } from './level.js';
import { makeRisers } from './gap.js';
import { makeHeat } from './heat.js';
import { buildSnow } from './snow.js';
import { bareAt, carryWarm, drawTrail, setWarm, trail, warmAt } from './flora.js';
import { buildWorld } from './world.js';
import { buildCarry, buildWorks } from './works.js';
import { buildLife, modelOf } from './life.js';
import { makeVoices } from './voices.js';

const IDS = Object.keys(VALLEYS), NEEDS = { west: '', east: 'emitter', north: 'light' }, NAME = { west: 'pine wood', east: 'lake shore', north: 'high shelf' };
const WOKE = { west: 'The snow around the fire is gone, and flowers that were only waiting are coming up through the rest of it.', east: 'The lake is open water again, with a little ice adrift on it. One of the boulders on the shore just stretched its neck.', north: 'The air over the shelf is still, and the light has brought cinderwings.' };

export const ice = {
  id: 'ice', entries: ICEWORLD, land: ICE_LAND, modelOf,
  treats: ['kernels', 'sugar'],
  marks: { west: { name: 'Pine wood', x: VALLEYS.west.x, z: VALLEYS.west.z }, east: { name: 'Lake shore', x: VALLEYS.east.x, z: VALLEYS.east.z }, north: { name: 'High shelf', x: VALLEYS.north.x, z: VALLEYS.north.z } },
  gauges: { names: { west: 'Wood', east: 'Lake', north: 'Shelf', ember: 'Ember' }, path: 'M12.6 2.5C13.4 7 19.8 9.8 19.8 17A7.8 8 0 0 1 4.2 17C4.2 13.4 6 11.8 7 9.2C8.4 10.2 8.9 11.3 9 12.6C11.4 10.3 12.8 6.7 12.6 2.5Z', colour: '#ffab5e' },       // flames that fill as the valleys thaw, and one for what is in ERIS's hand, until nothing is left to carry
  portraits: { Plant: '#cfe2ef', Animal: '#c6d8ea', 'Ancient machine': '#aebfd0', 'Ancient writing': '#46506a' },
  reach: { rimepine: 7, emberwell: 5, hearth: 5.5, chillstack: 9, engine: 8, sunbowl: 5, sunsled: 6, fifth: 5, liftarm: 6, mufflox: 6.5, cinderwing: 6, bellyskid: 8, slumberback: 7 },
  size: { rimepine: [1, 3.8, 1.4], emberwell: [1, .5, .8], hearth: [.95, 1, 1.1], chillstack: [1.4, 3.2, 2.5], engine: [2.8, 2.8, 2], sunbowl: [.9, .5, .7], sunsled: [1.3, .5, .7], fifth: [.6, .5, .8], liftarm: [1.1, 1.6, 1.3], thawed: [.8, 1, 1], 'old-ice': [.9, 1.2, .9], 'old-ice-shut': [.9, 1.2, .9], mufflox: [.85, .5, .9], pipfox: [.4, .25, .3], cinderwing: [.35, .2, .2], bellyskid: [.35, .3, .3], slumberback: [1.2, .5, .7], wakebloom: [.35, .5, .3], drift: [1.6, 1, 1.1], 'drift-shut': [1.6, 1, 1.1], risers: [1.4, .8, 1] },
  dome: { green: '#dbe8f0' },
  words: { base: 'Everything ERIS scans goes in the log and gets a place in the ecodome. It is cold here, and the only warm spot is just up ahead.', complete: 'ERIS has met everything that lives in the snow, and everything that waited under it.' },

  async build({ scene, eris, saved, breathe }) {
    const heat = makeHeat(IDS, ['east'], ['east']), sky = makeClock({ time: saved.time ?? .22 }), coils = new Set((Array.isArray(saved.coils) ? saved.coils : []).filter(id => IDS.includes(id))); heat.load(saved.heat); trail.load(saved.trail); let flurry = 0; let spread = heat.healed ? 160 : 0;      // coils: stacks that have given up a cold coil
    const lift = makeRisers(), world = buildWorld(scene); await breathe(); const works = buildWorks(scene, heat, lift), snow = buildSnow(scene, !heat.buried.east); await breathe(); const life = buildLife(scene, heat, world.found), voices = makeVoices({ heat, life }), targets = [...world.found, ...works.found, ...life.found]; await breathe();
    works.door = !!saved.door; const carry = buildCarry(scene, eris); works.held = carry.sun; let first = null, lost = 0, since = 9, blast = 0, reach = 0, shook = false, felt = 0, blew = [0, 1], rose = false, folded = 0;       // felt, blew: how much wind gets to what ERIS carries, and which way it goes
    const heap = { x: DRIFT.x, y: DRIFT.y + 1.3, z: DRIFT.z }, brink = { x: LANDING.x + 1, y: LANDING.y + .6, z: LANDING.z };
    works.ready();
    const melt = () => heat.healed ? smooth(26, 40, spread) : heat.warm.east, health = () => heat.healed ? 1 : IDS.reduce((k, id) => k + heat.warm[id], 0) / 4, lake = () => { sheet.off = melt() > .6; };
    const free = () => !heat.healed && heat.sun === 'in' && !heat.ember && !heat.open, fires = () => [EMBERS, ...IDS.filter(id => heat.lit[id]).map(id => VALLEYS[id])];
    function pick(ui, feel) { heat.take(); sound.play('ember'); feel('surprised', 1.6, .3); if (!saved.told) { saved.told = true; ui.tell('Hot, and cooling', 'An ember keeps its heat for a while in still air, and loses it in seconds in the wind. The snow around ERIS melts as long as it is warm.', { sec: 9 }); } }
    return {
      nature: { alive: (x, z) => warmAt(x, z, true), falls(kind, k) { flurry = kind === 'snow' || kind === 'shower' ? k : 0; } }, heat, snow, lift, world, sky, sun: world.sun, pod: works.pod, works, life, targets,
      settle() { setWarm(heat.warm, BOWL, spread); lake(); }, health, save: () => ({ time: sky.time, heat: heat.save(), coils: [...coils], door: works.door, told: !!saved.told, trail: trail.save() }),
      waterAt: (x, z) => sheet.off && Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 1.8 && heightAt(x, z) < ICE - .05 ? ICE - .05 : -99,
      ground: (x, z) => !sheet.off && heightAt(x, z) < ICE && Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 1 ? 'ice' : bareAt(x, z) < .5 ? 'snow' : 'grass',
      holding: () => heat.ember > 0 || heat.sun === 'held', blast: () => heat.healed ? 0 : blast,
      onSkin(skin) { world.daylight.lamp.color.set(skin.Eyes).lerp(new T.Color('#fff6e4'), .6); },
      onFriend(a) { return a.id === 'mufflox' && !heat.open ? 'It leans in whenever ERIS holds something warm, and the wind does not get past it.' : ''; },
      uses: ({ me, body, feel, kit, ui, store }) => {
        const up = () => !!me.deployed, of = id => targets.find(t => t.id === id);
        return [
          ...IDS.map(id => ({ text: 'Light the hearth', hands: true, at: works.hearth(id), r: 2.6, on: () => up() && heat.ember > 0 && !heat.lit[id] && !heat.buried[id] && !(id === 'east' && snow.falling), run() {
            heat.light(id); sound.play('catch', { at: VALLEYS[id] }); feel('love', 4, .8); const n = heat.count; ui.tell(`The ${NAME[id]} is thawing`, `The hearth has caught, and the stack has stopped. ${WOKE[id]}${n === 3 ? ' Far off in the north, a sheet of ice just broke.' : ''}`, { sec: n === 3 ? 12 : 9 }); sound.play('thaw', { wait: .6 }); if (n === 3) sound.play('shatter', { wait: 2.2 });
          } })),
          { text: 'Play a deep note', only: 'drift', at: heap, r: 5.5, on: () => up() && heat.buried.east && kit.has('emitter'), run() { heat.sweep('east'); sound.play('emit', { pitch: .4 }); sound.play('thaw', { wait: .5, pitch: .5 }); sound.play('raise', { wait: 1.1, pitch: .5 }); snow.start(); feel('surprised', 3.4, .6); ui.tell('The shelf comes down', 'One long, low note, and the snow above the shore lets go. It sweeps the hearth clean on its way past, and ends up as a wall against the wind.', { sec: 10 }); store(); } },
          { text: 'Look at the drift', only: 'drift-shut', at: { ...heap }, r: 4.2, on: () => up() && heat.buried.east && !kit.has('emitter'), run() { feel('confused', 2.6, .4); ui.tell('Under the snow', `A hearth is buried in here, and digging only makes more slide in${kit.has('heat') ? ', and so does melting' : ''}. A heavy shelf of snow hangs on the slope above. It trembles when the stack howls: a low sound, held for long enough, might bring it all down at once.`, { sec: 11 }); } },
          { text: 'Look into the gap', only: 'risers', at: brink, r: 2.8, on: () => up() && !heat.lit.north && !kit.has('light'), run() { feel('confused', 2.6, .4); ui.tell('Too wide to jump', 'Old stepping stones lie at the bottom, each with the same mark on it: a ring that isn\'t closed, around a dot. They look as if they could rise. They are waiting for a light, and an ember is not the right kind.', { sec: 11 }); } },
          { text: 'Take an ember', at: of('emberwell'), r: 2.7, on: () => up() && free(), run() { pick(ui, feel); } },
          ...IDS.map(id => ({ text: 'Take an ember', at: works.hearth(id), r: 2.6, on: () => up() && heat.lit[id] && free(), run() { pick(ui, feel); } })),
          // Two ways to get both hands free again: back into a fire, or into the snow wherever ERIS stands. The second is only offered when there is nothing else to do with the ember, and not
          // within a few steps of a hearth that could take it, so that pressing the button too early doesn't waste one.
          { text: 'Drop the ember', hands: true, quiet: true, unseen: true, inHand: true, get at() { return { x: body.x + Math.sin(me.yaw) * .4, y: body.y, z: body.z + Math.cos(me.yaw) * .4 }; }, r: 1, on: () => up() && heat.ember > 0 && !IDS.some(id => { const h = works.hearth(id); return !heat.lit[id] && !heat.buried[id] && Math.hypot(h.x - body.x, h.z - body.z) < 4.5; }), run() { carry.drop(heat.ember, body.y); heat.drop(); trail.melt(body.x + Math.sin(me.yaw) * .4, body.z + Math.cos(me.yaw) * .4, .6); sound.play('fizzle', { wait: .25 }); } },
          ...[of('emberwell'), ...IDS.map(works.hearth)].map((at, i) => ({ text: 'Return the ember', hands: true, at, r: 2.7, on: () => up() && heat.ember > 0 && (!i || heat.lit[IDS[i - 1]]), run() { heat.drop(); sound.play('ember', { pitch: .8 }); } })),
          ...IDS.map(id => ({ text: 'Take a cold coil', part: 'coil', at: works.stack(id), r: 3.4, tall: 5, on: () => up() && heat.lit[id] && heat.warm[id] > .9 && !coils.has(id), run() { coils.add(id); kit.gain('coil', 1); sound.play('raise', { at: VALLEYS[id].stack }); ui.tell('A cold coil', `Still frosty, although the stack has stopped. ERIS has ${kit.bag.coil}. The workbench on the ship can use ancient parts like this.`, { sec: 6 }); } })),
          { text: 'Lift out the last sun', at: works.take, only: 'cage', r: 2.6, on: () => up() && heat.open && heat.sun === 'in', run() { heat.lift(); since = 0; sound.play('winddown', { wait: .5 }); sound.play('sunlift'); feel('love', 6, .9); ui.tell('It was never going to get cold', 'The engine was built to run until this sun had cooled. Its needle has dropped for the first time, and it is slowing down. The sun is warm and heavy, and needs somewhere to go.', { sec: 14 }); store(); } },
          { text: 'Place the sun', hands: true, at: of('sunbowl'), r: 2.8, on: () => up() && heat.sun === 'held', run() { heat.place(); spread = .01; since = 0; feel('love', 7, 1); ui.tell('Only winter', 'The bowl fits the sun exactly. The snow stays, because it belongs here. What the engine added to it is gone, and everything underneath is waking up.', { sec: 14 }); sound.play('sunlift', { pitch: 1.2 }); sound.play('healed', { wait: 1.1, pitch: .94 }); store(); } },
          { text: 'Melt the ice', only: 'old-ice', at: { x: CAVE.x + Math.sin(CAVE.yaw) * 1.4, y: CAVE.y + 1.3, z: CAVE.z + Math.cos(CAVE.yaw) * 1.4 }, r: 3, on: () => kit.has('heat') && !works.door, run() { works.door = true; sound.play('melt', { at: CAVE }); feel('happy', 3, 1.4); ui.tell('Old ice', 'The heat core takes a while over it. This ice is far older than the snow around it.', { sec: 7 }); store(); } },
          { text: 'Try the ice', only: 'old-ice-shut', at: { x: CAVE.x + Math.sin(CAVE.yaw) * 1.4, y: CAVE.y + 1.3, z: CAVE.z + Math.cos(CAVE.yaw) * 1.4 }, r: 3, on: () => !kit.has('heat') && !works.door, run() { sound.play('knock', { at: CAVE }); feel('confused', 2.6, .5); ui.tell('Old ice', heat.healed ? 'The whole world around it has woken up, and it has not lost a drop. There is a wall behind it with something cut into it. It would take a steady heat, held close.' : 'Blue all the way through, and as hard as stone. There is a wall behind it with something cut into it. An ember would go cold long before this melts.', { sec: 9 }); } },
          { text: 'Take its hand', at: of('liftarm'), r: 2.4, on: () => up() && ui.log.has('liftarm') && body.y > ARM.y - .5, run() { works.grasp(); sound.play('servo', { pitch: .4 }); feel('love', 4, 1.2); if (!shook) { shook = true; setTimeout(() => ui.tell('A careful grip', 'The big fingers close around ERIS\'s, wait, and let go. Nothing else on this tower still moves.', { sec: 9 }), 1500); } } },
        ];
      },
      goal({ ui, kit, every, missing }) {
        const has = id => ui.log.has(id), n = heat.count, open = IDS.filter(id => !heat.lit[id] && (!NEEDS[id] || kit.has(NEEDS[id]))), cold = () => open.map(works.hearth);
        if (heat.healed) return ui.log.size === ICEWORLD.length ? 'Hoarfell is awake, and the log is complete.' : [`Hoarfell is awake. Finish the log: ${ui.log.size} of ${ICEWORLD.length}.`, missing];
        if (heat.sun === 'held') return ['Find a place that was made to hold a sun. Try the stepped ruins.', () => every('sunbowl')];
        if (heat.open) return ['Every hearth is burning. The ice on the winter engine has let go, far in the north.', () => [works.take]];
        if (stuck(NEEDS, heat.lit, kit)) return [WAITS];
        if (heat.ember) return [`Carry the ember to a cold hearth, out of the wind: ${n} of 3 burning.`, cold];
        if (n) return [`Light every hearth: ${n} of 3 burning.`, cold];
        if (has('hearth')) return ['Bring something hot to a hearth.', () => every('emberwell')];
        if (has('emberwell') || has('chillstack')) return ['Find out what used to keep the valleys warm.', () => every('hearth')];
        return ['Find out what keeps this world so cold. Scan the ancient machines.', () => every('emberwell', 'hearth', 'chillstack')];
      },
      // The first find, for a new player. What to do about it is theirs to work out.
      lead({ ui, body }) { if (['emberwell', 'hearth', 'chillstack', 'engine'].some(id => ui.log.has(id)) || heat.count || heat.ember) return null; return { at: first = closest(targets, 'emberwell', body, first), by: 'scan' }; },
      meters: ({ ui }) => ui.log.has('hearth') || heat.count || heat.ember ? heat.healed ? { west: 1, east: 1, north: 1 } : { ...heat.warm, ember: heat.sun === 'held' ? 1 : heat.ember } : null,
      step(dt, { ui, body, feel, kit }) {
        gale.k = heat.wind('north'); lift.step(dt, body, kit.has('light')); snow.update(dt); if (snow.push(body.x, body.z)) { body.vx = -6.5; body.vz = 2.5; body.grip = null; }
        if (!rose && !heat.lit.north && lift.s.some(s => s.k > .3)) { rose = true; sound.play('raise', { at: LANDING }); feel('love', 3, .4); ui.tell('They know this light', 'The marks on the stones wake up in the light of the scanner, and the stones rise. They only stay up while it shines on them.', { sec: 9 }); }
        folded -= dt; if (gale.hit) { gale.hit = false; if (folded < 0) { folded = 12; ui.tell('Too much wind', 'The stack blows right over the high shelf, and the wind folds the glider at once.', { sec: 6 }); } }
        let wind = 0; for (const id of IDS) { const w = windOf(id, body.x, body.z) * heat.wind(id); if (w > wind) { wind = w; blew = VALLEYS[id].stack.dir; } } if (life.lee(body)) wind = 0; felt = wind;
        const fire = fires().some(f => Math.hypot(f.x - body.x, f.z - body.z) < 2.8), north = windOf('north', body.x, body.z) > 0;
        if (heat.step(dt, { wind, fire, keep: kit.has('heat') })[0]) { sound.play('fizzle'); feel('speechless', 2.4, .3); lost++; const windy = wind > .2; ui.tell('The ember went cold', !windy ? 'It took too long. A burning hearth gives embers too, and may be closer than the well.' : north ? `The stack blows over all of this${lost > 1 ? '. Something large and woolly could walk on the windy side' : ''}. Only a strip in the shadow of the ridge stays calm, from the shelf all the way to the west.` : 'The wind took it. Look for places where the streaks of snow break, and wait there between gusts.', { sec: 8 }); }
        if (heat.healed && (since += dt) > .8) spread = Math.min(160, spread + dt * 12); setWarm(heat.warm, BOWL, spread); lake();
      },
      // What makes ERIS colder or warmer here, see makeTemper in battery.js
      climate: body => ({ wind: felt > .1 ? felt : 0, ember: heat.sun === 'held' ? 0 : heat.ember, fire: !heat.ember && Math.hypot(body.x - EMBERS.x, body.z - EMBERS.z) < EMBERS.r + .55 && body.y < EMBERS.y + 2, vent: ventAt(body.x, body.z) }),
      // Everything that moves by itself
      scenery(dt, { gl, clock, wake, me, body, kit, view, film }) {
        const held = heat.sun === 'held', want = film ? 0 : held ? 6.5 : Math.max(kit.has('heat') ? 1.7 : 0, heat.ember ? 1.3 + 1.6 * heat.ember : 0); reach += (want - reach) * Math.min(1, dt * 3); carryWarm(body.x, body.z, reach); trail.snow(dt, flurry); if (!film) trail.melt(body.x, body.z, reach); drawTrail();
        sky.step(dt); blast = world.update(dt, { time: sky.time, body, camera: view.cam, health: me.health, yaw: me.yaw, pixels: gl.getPixelRatio(), wake, force: heat.wind, lake: melt() }); if (life.lee(body)) blast *= .35; const { night } = world.daylight.state;
        works.update(dt, clock, me.deployed, { h: view.h, pixels: gl.getPixelRatio(), night }); life.update(dt, clock, body, night); carry.update(dt, clock, heat, me.act?.kind !== 'meet', kit.has('heat') ? 0 : felt, blew); voices.update(dt, body, view.yaw, film, night, blast);
      },
    };
  },
};
