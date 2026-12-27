// The fifth world on the star map: a land in pieces. Its gravity engines lost their ballast and never stopped lifting.
// ../play.js runs it; this file says what is in it and what happens there.
import * as T from 'three';
import { SKY } from '../entries.js';
import { WAITS, closest, stuck } from '../guide.js';
import { makeClock } from '../clock.js';
import { sound } from '../sound.js';
import { BOARDS, DOCK, ENGINES, FALL, LOOSE, SITES, SKY_LAND, WHEEL, cellAt, column, looseAt } from './level.js';
import { CELL, away, makeBallast } from './ballast.js';
import { makeBalloon } from './balloon.js';
import { setHold } from './flora.js';
import { buildWorld } from './world.js';
import { buildWorks } from './works.js';
import { buildLife, modelOf } from './life.js';
import { makeVoices } from './voices.js';

const WOKE = {
  orchard: 'Everything that was adrift comes down at once, and the bridges find their places. Ribbonrays are already circling the driftpines.',
  basin: 'The water lands in its bed, and its weight pulls the island down into line. For the first time in ages it rains here.',
  harbour: 'The stone slips into its socket, and the ground settles with a long, deep creak. At the north end, a wheel has started to glow.',
}, NEEDS = { orchard: '', basin: 'dive', harbour: 'heat' }, HOLD = 1.95;       // how close ERIS has to be to a stone to push it

export const sky = {
  id: 'sky', entries: SKY, land: SKY_LAND, modelOf,
  treats: ['fluff', 'plums'],
  marks: { orchard: { name: 'Orchard', ...ENGINES.orchard }, basin: { name: 'Basin', ...ENGINES.basin }, harbour: { name: 'Harbour', ...ENGINES.harbour } },
  gauges: { names: { orchard: 'Orchard', basin: 'Basin', harbour: 'Harbour' }, path: 'M8.6 7.5a3.6 3.6 0 1 1 6.8 0H18.500L21.500 21H2.500L5.500 7.500ZM12 4.300a1.700 1.700 0 1 0 0 3.400a1.700 1.700 0 1 0 0-3.400Z', colour: '#ffcf7a' },       // weights that fill as the islands settle
  portraits: { Plant: '#d8ead6', Animal: '#f3dfd9', 'Ancient machine': '#d4cfe2' },
  reach: { driftpine: 7, lifter: 8, ballast: 4.8, callpost: 4.5, slingwheel: 7, loadchart: 5, loadtally: 4.5, quaynote: 4.5, mooring: 8, anchorback: 6.5, puffkit: 5, ribbonray: 9, cloudwhale: 46, dripnewt: 7 },
  size: { driftpine: [1, 3, 1.4], lifter: [1.1, 2, 2], ballast: [.7, .5, .6], callpost: [.4, .4, 1], slingwheel: [1.4, 1, 1.3], loadchart: [1.2, .3, .5], loadtally: [.4, .5, .7], quaynote: [.6, .7, .9], mooring: [2.4, 1.6, .7], anchorback: [1, .5, .8], puffkit: [.35, .35, .25], ribbonray: [.5, .3, .3], cloudwhale: [4, 2, 2], dripnewt: [.4, .3, .3], raincup: [.35, .3, .5], tetherbloom: [.35, .4, .8], skyplum: [.6, .5, .5], clasp: [.8, .5, .6], hanging: [2, 1.6, 1.4], burner: [.5, .4, .6], 'burner-cold': [1.2, .8, 1], cord: [.3, .3, .4] },
  dome: { green: '#93cf88', places: {
    driftpine: [0, 0, .36], tetherbloom: [.55, .95, .6], skyplum: [2.1, .95, .5], cloudmoss: [3.4, .95, .7], raincup: [4.9, 1, .62],
    lifter: [1.3, 1.75, .17], ballast: [2, 1.78, .3], callpost: [2.65, 1.78, .3], slingwheel: [3.3, 1.75, .19], loadchart: [4, 1.75, .28], quaynote: [4.65, 1.8, .26], loadtally: [5.25, 1.82, .4], mooring: [5.95, 1.7, .1],
    anchorback: [0, 1.38, .26, { walk: .06 }], puffkit: [0, .62, .75, { walk: .14 }], ribbonray: [0, .7, .8, { fly: 1.25 }], cloudwhale: [.4, .95, .1, { fly: 1.7 }], dripnewt: [4.9, .72, .7],
  } },
  words: { base: 'Everything ERIS scans goes in the log and gets a place in the ecodome. The other islands can be reached with a good jump. If ERIS falls, it is carried back up.', complete: 'ERIS has met everything that lives on these islands.' },

  async build({ scene, saved, breathe }) {
    const ballast = makeBallast(BOARDS, ['basin', 'harbour']), clock_ = makeClock({ time: saved.time ?? .2 }), taken = new Set((Array.isArray(saved.lodes) ? saved.lodes : []).filter(id => LOOSE.includes(id))), log = new Set(Array.isArray(saved.log) ? saved.log : []); ballast.load(saved.ballast); const E = 2.4 * CELL, balloon = makeBalloon({ x0: DOCK.x - E, x1: DOCK.x + E, z0: DOCK.z - E, z1: DOCK.z + E }, cellAt(DOCK, ...DOCK.start), cellAt(DOCK, ...DOCK.sockets[0])); balloon.load(saved.balloon); if (ballast.done('harbour')) balloon.land(); let nudged = 0, flown = !!saved.flown; ballast.gripped = !ballast.done('harbour') && !flown && saved.ballast?.held?.harbour !== false;       // gripped: does the anchorback still hold on to the heavy stone?       // taken: engines that have given up a lodestone
    setHold(ballast.hold); const world = buildWorld(scene); await breathe(); const works = buildWorks(scene, ballast, balloon, log), { lifts } = works; await breathe(); const life = buildLife(scene, ballast, world), voices = makeVoices({ ballast, life }), targets = [...world.found, ...works.found, ...life.found]; await breathe();
    let first = null, light = !!saved.light, pushed = !!saved.pushed; const done = () => LOOSE.filter(ballast.done).length, health = () => ballast.healed ? 1 : LOOSE.reduce((k, id) => k + ballast.hold[id], 0) / 4;
    let told = flown; const held = (id, { ui, feel, store }) => { sound.play('weigh', { at: ENGINES[id], reach: 60 }); ui.tell(`The ${id} island is held`, `The engine has its ballast back. ${WOKE[id]}`, { sec: 10 }); feel('happy', 3, 1.4); store(); };
    // The stone ERIS stands next to, and the way a push would send it
    function reach(body) {
      let best = null, low = HOLD; for (const r of works.rocks) { const d = Math.hypot(r.target.x - body.x, r.target.z - body.z); if (d < low && Math.abs(body.y - BOARDS[r.id].y) < .9 && ballast.stones[r.id][r.i].set < 0) { low = d; best = r; } }
      return best && { id: best.id, i: best.i, rock: best, dir: away(best.target.x - body.x, best.target.z - body.z) };
    }
    return {
      nature: { alive: (x, z) => 1 - looseAt(x, z), share: (id, x, z) => id === 'rain' ? 1 - looseAt(x, z) : id === 'lifted' ? looseAt(x, z) : 1 }, ballast, balloon, world, sky: clock_, sun: world.sun, pod: works.pod, works, life, targets,
      settle() { setHold(ballast.hold); world.settle(ballast.hold.basin); }, health, save: () => ({ time: clock_.time, ballast: ballast.save(), balloon: balloon.save(), flown, lodes: [...taken], light, pushed }),
      waterAt: world.waterAt, ground: (x, z) => looseAt(x, z) < .5 ? 'grass' : 'dry',
      onSkin(skin) { world.daylight.lamp.color.set(skin.Eyes).lerp(new T.Color('#fff6e4'), .6); },
      // The anchorback at the harbour lets go of its stone for a friend, or when the stone takes off
      onFriend(a) { if (a.key !== 'anchorback0' || !ballast.gripped) return ''; ballast.gripped = false; flown = true; return 'It looks at the stone it has been holding on to, and at ERIS. Then it opens its beak and lets go.'; },
      uses: ({ me, body, feel, kit, ui, store }) => [
        ...works.rocks.map(r => ({ text: 'Push the stone', at: r.target, r: HOLD, on() { const a = me.deployed && reach(body); return !!a && a.rock === r && !ballast.busy(r.id) && !!ballast.plan(r.id, r.i, a.dir); }, run() {
          if (biting(r)) { sound.play('knock', { at: r.target }); feel('confused', 2.4, .4); ui.tell('Something is holding on', 'The stone would slide, but an anchorback has its beak around the edge and its feet dug in. It doesn\'t look angry. It looks like it is afraid to let go.', { sec: 9 }); return; }
          const a = reach(body); if (!a || !ballast.push(r.id, r.i, a.dir)) return; sound.play('glide', { at: r.target }); if (!pushed) { pushed = true; ui.tell('It keeps going', 'A push sends the stone on until something stops it. The arrows show where it will end up. If it gets stuck, the bell beside the floor brings it back.', { sec: 10 }); }
        } })),
        { text: 'Open the clasp', only: 'clasp', at: lifts.clasp, r: 1.9, on: () => !!me.deployed && kit.has('dive') && !ballast.done('basin'), run() { ballast.finish('basin'); held('basin', { ui, feel, store }); sound.play('raise', { at: lifts.clasp }); sound.play('splash', { wait: 1.2, pitch: .6 }); feel('surprised', 3, .3); } },
        { text: 'Look at the water', only: 'hanging', at: lifts.foot, r: 3.6, on: () => !!me.deployed && !kit.has('dive') && !ballast.done('basin'), run() { feel('confused', 2.4, .4); ui.tell('Hanging water', 'A whole pond stands in the air, right over its own dry bed. Something bronze glints high up in the middle of it, like a clasp. The water gets into every joint, and ERIS\'s hands won\'t close in there. It takes something to seal them.', { sec: 11 }); } },
        { text: 'Warm the air', only: 'burner', at: lifts.burner, r: 1.5, on: () => !!me.deployed && kit.has('heat') && !balloon.set && body.y > lifts.burner.y - 1.5, run() { balloon.heat(); sound.play('ember', { pitch: .7 }); if (!told) { told = true; ui.tell('It wants to rise', 'Warm air lifts the balloon, and the stone with it. The wind blows a different way at each height, as the ribbons on the mast show. The cord lets warm air out.', { sec: 11 }); } } },
        { text: 'Pull the cord', only: 'cord', at: lifts.cord, r: 1.3, on: () => !!me.deployed && kit.has('heat') && balloon.warm > 0 && body.y > lifts.burner.y - 1.5, run() { balloon.vent(); sound.play('fizzle', { pitch: .8 }); } },
        { text: 'Look at the burner', only: 'burner-cold', at: lifts.burner, r: 2.8, on: () => !!me.deployed && !kit.has('heat') && !balloon.set, run() { feel('confused', 2.4, .4); ui.tell('A cold burner', 'The stone under this old balloon is far too heavy to push. Hot air would lift it, but the burner is empty, and nothing on these islands burns. It would take a steady heat, held up to it.', { sec: 10 }); } },
        ...Object.keys(BOARDS).map(id => ({ text: 'Ring the call post', at: targets.find(t => t.id === 'callpost' && t.key === id), r: 2.3, on: () => !!me.deployed && !ballast.done(id) && !ballast.busy(id) && ballast.stones[id].some((s, i) => s.set < 0 && (s.c !== BOARDS[id].stones[i][0] || s.r !== BOARDS[id].stones[i][1])), run() { works.ring(id); sound.play('callbell', { at: targets.find(t => t.id === 'callpost' && t.key === id) }); ballast.call(id); } })),
        ...LOOSE.map(id => ({ text: 'Take a lodestone', part: 'lodestone', at: targets.find(t => t.id === 'lifter' && t.key === id), r: 2.9, on: () => !!me.deployed && ballast.hold[id] > .95 && !taken.has(id), run() { taken.add(id); kit.gain('lodestone', 1); sound.play('raise', { at: ENGINES[id] }); ui.tell('A lodestone', `A splinter of the engine's old core. It is heavier on one side, and the side keeps changing. ERIS has ${kit.bag.lodestone}. The workbench on the ship can use it.`, { sec: 7 }); } })),
        { get text() { return ballast.ready ? 'Turn the harbour wheel' : 'Try the harbour wheel'; }, at: targets.find(t => t.id === 'slingwheel'), r: 3.1, on: () => !!me.deployed && !ballast.healed, run() {
          if (!ballast.heal()) { sound.play('locked', { at: WHEEL }); feel('confused', 2.2, .4); ui.tell('It won\'t turn', done() ? `The wheel gives a little and stops. ${done()} of 3 engines agree with it so far.` : 'The wheel doesn\'t move at all. Thin lines run from it toward all three engines.', { sec: 7 }); return; }
          sound.play('sling', { at: WHEEL, reach: 60 }); sound.play('healed', { wait: 2.6, pitch: .94 }); feel('love', 7, 3.6); ui.tell('The harbour is closed', 'ERIS turned the wheel until the great ring lay still. The engines have stopped pulling. Far out, the lost pieces of land are drifting home.', { sec: 14 }); store();
        } },
      ],
      goal({ ui, kit, every, missing }) {
        const has = id => ui.log.has(id), n = done(), loose = () => [...works.rocks.filter(r => !ballast.done(r.id) && ballast.stones[r.id][r.i].set < 0).map(r => r.target), ...(kit.has('dive') && !ballast.done('basin') ? [lifts.clasp] : []), ...(kit.has('heat') && !ballast.done('harbour') ? [lifts.burner] : [])];
        if (ballast.healed) return ui.log.size === SKY.length ? 'The islands hold still, and the log is complete.' : [`The islands hold still. Finish the log: ${ui.log.size} of ${SKY.length}.`, missing];
        if (ballast.ready) return ['All three engines have their ballast. The harbour wheel is waiting.', () => every('slingwheel')];
        if (stuck(NEEDS, { orchard: ballast.done('orchard'), basin: ballast.done('basin'), harbour: ballast.done('harbour') }, kit)) return [WAITS];
        if (n) return [`Give every engine its ballast back: ${n} of 3 islands held.`, loose];
        if (has('ballast')) return ['Every engine needs its ballast back. Start with a stone that slides at a push.', loose];
        if (has('lifter')) return ['Find out what the engines on the other islands are missing.', () => every('ballast')];
        return ['Find out why the land came apart. Scan the ancient machines.', () => every('lifter')];
      },
      // The first find, for a new player. What to do about it is theirs to work out.
      lead({ ui, body }) { if (ui.log.has('lifter') || done() || ballast.healed) return null; return { at: first = closest(targets, 'lifter', body, first), by: 'scan' }; },
      meters: ({ ui }) => ui.log.has('lifter') || done() ? { ...ballast.hold } : null,
      step(dt, { ui, me, body, feel, store }) {
        const came = balloon.step(dt); lifts.carry(body); if (came === 'up') { sound.play('glide', { at: lifts.target, pitch: .7 }); if (ballast.gripped) ballast.gripped = false; flown = true; } if (came === 'down') sound.play('clack', { at: lifts.target, pitch: .7 }); if (came === 'set') { ballast.finish('harbour'); sound.play('socket', { at: lifts.target, pitch: .8 }); held('harbour', { ui, feel, store }); }
        nudged -= dt; if (column.pushed) { column.pushed = false; if (nudged < 0) { nudged = 14; sound.play('splash', { pitch: 1.3 }); ui.tell('Back out again', 'The water lifts ERIS off its feet and nudges it straight back out.', { keep: false, sec: 5 }); } }
        for (const e of ballast.step(dt)) {
          const id = e.set || e.stop || e.back; if (e.held) held(e.held, { ui, feel, store }); else { const at = works.rocks.find(r => r.id === id && r.i === e.i).target; sound.play(e.set ? 'socket' : e.stop ? 'clack' : 'glide', { at }); }
        }
        setHold(ballast.hold);
        works.aim = me.deployed && body.grounded ? reach(body) : null; if (works.aim && ballast.busy(works.aim.id)) works.aim = null;
        if (!light && me.deployed && body.grounded && body.y > FALL && looseAt(body.x, body.z) > .9) { light = true; feel('surprised', 2.6, .3); ui.tell('Hardly any weight', 'Nothing on this island weighs much, ERIS included. Jumps go a long way here.', { sec: 7 }); }
      },
      // Everything that moves by itself
      scenery(dt, { gl, clock, wake, me, body, view, film, ui, kit }) {
        clock_.step(dt); world.update(dt, { time: clock_.time, clock, body, camera: view.cam, health: me.health, yaw: me.yaw, pixels: gl.getPixelRatio(), wake, held: ballast.hold.basin, gathered: works.gathered }); const { night } = world.daylight.state;
        works.update(dt, clock, me.deployed, { scanner: kit.has('light'), log: ui.log }); life.update(dt, clock, body, night); voices.update(dt, body, view.yaw, film, night); sound.loop('rain', film ? 0 : world.raining, { at: SITES.basin, reach: 34 });
      },
    };
  },
};
