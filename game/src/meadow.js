// The first planet: a valley that is drying out. play.js runs it; this file says what is in it and what happens there.
import * as T from 'three';
import { CHANNELS, CLIFF, GATES, HILL, PIPE, PONDS, VALLEY, VALVES } from './level.js';
import { buildWorld } from './world.js';
import { buildWaterworks } from './waterworks.js';
import { buildLife, modelOf } from './life.js';
import { spread, wetness } from './living.js';
import { makeClock } from './clock.js';
import { makeWater } from './water.js';
import { MEADOW } from './entries.js';
import { WAITS, closest, stuck } from './guide.js';
import { sound } from './sound.js';
import { makeSoundscape } from './soundscape.js';
import { STONES, TURNERS, inside, makeHollow } from './hollow/rules.js';
import { makeThin } from './danger/thin.js';
import { buildThin } from './danger/thin-view.js';
import { buildHollow } from './hollow/view.js';

// The spot on a pond's bank that is nearest to ERIS. Measured from the middle of the pond, anything else around it would count as closer.
const bank = (p, body) => { const way = () => Math.atan2(body.x - p.x, body.z - p.z); return { get x() { return p.x + Math.sin(way()) * p.r; }, y: p.y, get z() { return p.z + Math.cos(way()) * p.r; } }; };
const NEEDS = { east: '', west: 'glider', south: 'light' };       // the tool each pond takes

export const meadow = {
  id: 'meadow', entries: MEADOW, land: VALLEY, modelOf,
  treats: ['seeds', 'juice'],
  marks: Object.fromEntries(PONDS.map(p => [p.id, { name: `${p.id[0].toUpperCase()}${p.id.slice(1)} pond`, x: p.x, z: p.z }])),
  gauges: { names: { east: 'East', west: 'West', south: 'South' }, path: 'M12 2C8 8 4 12.5 4 18a8 8 0 0 0 16 0C20 12.5 16 8 12 2Z', colour: '#6fd8e0' },
  reach: { keeper: 5.5, belltree: 7, turbine: 9, pump: 7, gate: 5.5, dewback: 6.5, petalwing: 6 },       // how far the scanner reaches, 4.8 m for the rest
  size: { asked: [.6, .7, .9], given: [.6, .7, .9], quiet: [.6, .7, .9], kept: [.6, .7, .9], keeper: [.6, .6, 1], turner0: [.5, .6, .8], turner1: [.5, .6, .8], turner2: [.5, .6, .8], spring: [1.1, .9, .8], valve0: [.5, .5, .8], valve1: [.5, .5, .8], valve2: [.5, .5, .8], valve3: [.5, .5, .8], belltree: [1, 3.8, 1.5], turbine: [2.2, 2.4, 1.6], pump: [.9, 1.4, 1.4], gate: [1, .5, .8], dewback: [.7, .5, .5], threadgrass: [.4, .5, .4], lily: [.6, .15, .05], reed: [.35, .5, .6], sedge: [.35, .4, .5] },       // tap area in metres: radius, up, down
  dome: { places: {
    belltree: [0, 0, .33], bellfern: [.5, .95, .72], threadgrass: [2.2, .95, .62], thirstbulb: [3.5, 1, .85], lily: [5, 1.05, .62], reed: [5.6, .9, .55],
    gate: [1.3, 1.75, .2], pump: [2.85, 1.75, .19], turbine: [4.15, 1.72, .14], tablet: [6.05, 1.8, .42],
    sedge: [2.75, .75, .6], keeper: [.55, 1.85, .3], asked: [2.1, 1.95, .3], given: [3.5, 1.95, .3], quiet: [4.8, 1.95, .3], kept: [5.45, 1.95, .3],
    dewback: [0, 1.42, .36, { walk: .2 }], skitter: [0, .62, .75, { walk: .32, side: true }], hopper: [5.45, 1.5, .8, { hop: true }], petalwing: [0, .7, .8, { fly: 1.25 }],
  } },
  words: { base: 'Everything ERIS scans goes in the log and gets a place in the ecodome. Look around and find out what happened here.', complete: 'ERIS has met everything that lives in this valley.' },

  async build({ scene, saved, breathe }) {
    const water = makeWater(CHANNELS, { length: PIPE.length, stops: VALVES.map(v => v.at) }), sky = makeClock({ time: saved.time }); water.load(saved.water); const taken = new Set((Array.isArray(saved.springs) ? saved.springs : []).filter(id => PONDS.some(p => p.id === id)));      // pumps that have given up a spring
    const world = buildWorld(scene); await breathe(); const works = buildWaterworks(scene, water); await breathe(); const life = buildLife(scene, water), hollow = makeHollow(saved.hollow, PONDS.map(p => p.id)), secret = buildHollow(scene, hollow, new Set(Array.isArray(saved.log) ? saved.log : [])), voices = makeSoundscape({ water, works, life }); await breathe();
    const thin = makeThin(), mud = buildThin(scene, thin); let first = null, lit = !!saved.lit, leak = -1; life.setFerns(world.found.filter(f => f.id === 'bellfern')); const targets = [...world.found, ...works.found, ...life.found, ...secret.found];
    return {
      nature: { alive: wetness }, thin, water, hollow, secret, world, sky, sun: world.sun, pod: works.pod, works, life, targets,
      settle() { for (let i = 0; i < 60; i++) spread(water.ponds, water.healed, 1); },
      save: () => ({ time: sky.time, water: water.save(), springs: [...taken], hollow: hollow.save(), lit }), health: () => PONDS.reduce((k, p) => k + water.ponds[p.id], 0) / 3, waterAt: (x, z) => Math.max(works.pondAt(x, z), secret.waterAt(x, z)), ground: (x, z) => inside(x, z) || wetness(x, z) > .5 ? 'grass' : 'dry',
      onSkin(skin) { world.daylight.lamp.color.set(skin.Eyes).lerp(new T.Color('#fff6e4'), .6); },
      uses: ({ me, body, feel, kit, ui, store }) => [
        ...Object.keys(GATES).map(id => ({ text: 'Turn the gate', at: targets.find(t => t.id === 'gate' && t.x === GATES[id].x && t.z === GATES[id].z), r: 3, on: () => !!me.deployed && Math.abs(body.y - GATES[id].y) < 1.5, run() { water.turn(id); sound.play('gate', { at: GATES[id] }); } })),
        // The spring of the west pond, up on the cliff
        { text: 'Push the rocks away', only: 'spring', at: works.springs.found.spring, r: 3, on: () => !!me.deployed && !water.spring && body.y > CLIFF.y - .5, run() { water.spring = true; sound.play('slab', { at: CLIFF }); sound.play('shatter', { at: CLIFF, wait: 1.1, pitch: .6 }); feel('angry', 1.3, .05); ui.tell('The spring is open', 'The rocks roll over the edge, and the water comes right after them.', { sec: 7 }); store(); } },
        // Valves on the buried pipe. Their handles are gone, and they only turn in the light of the light scanner.
        ...VALVES.map((v, i) => ({ get text() { return kit.has('light') ? 'Turn the valve' : 'Look at the valve'; }, only: 'valve' + i, at: works.springs.found['valve' + i], r: 2, on: () => !!me.deployed && !water.healed, run() {
          if (!kit.has('light')) { sound.play('knock', { at: v }); feel('confused', 2.4, .4); ui.tell('No handle', 'There is only a violet mark where the handle should be. It answers to a kind of light that ERIS doesn\'t have.', { sec: 8 }); return; }
          water.valve(i); works.springs.twist(i); sound.play('gate', { at: v }); sound.play('reveal', { gain: .5 }); if (!lit) { lit = true; ui.tell('It follows the light', `The mark turns with the scanner's beam, and the valve turns with it. The light also runs along the pipe under the ground, and shows where this one leads.`, { sec: 10 }); }
        } })),
        // A pump holds still for this only while the turbine is off
        ...PONDS.map(p => ({ text: 'Take a spring', part: 'spring', at: targets.find(t => t.id === 'pump' && t.x === p.pump[0] && t.z === p.pump[1]), r: 3, on: () => !!me.deployed && water.power === 0 && !taken.has(p.id), run() { taken.add(p.id); kit.gain('spring', 1); sound.play('raise', { at: { x: p.pump[0], z: p.pump[1] } }); ui.tell('A bronze spring', `The pump won't miss it. ERIS has ${kit.bag.spring}. The workbench on the ship can use ancient parts like this.`, { sec: 6 }); } })),
        // The hidden corner
        ...TURNERS.map((t, i) => ({ text: 'Turn the stone', only: 'turner' + i, at: { ...secret.turners[i] }, r: 1.9, on: () => !!me.deployed && kit.has('light') && !hollow.open, run() { const won = hollow.turn(i); sound.play('gate', { at: t }); if (!won) return; sound.play('slab', { at: t }); sound.play('complete'); feel('surprised', 4, .8); ui.tell('The blank wall sinks into the ground', 'There is green behind it.', { sec: 7 }); } })),
        { text: 'Gather sedge seeds', only: 'sedgebed', at: { ...secret.targets.keeper }, r: 4.4, on: () => !!me.deployed && !hollow.seed && inside(body.x, body.z), run() { hollow.seed = true; kit.gain('sedge', PONDS.length); sound.play('seeds'); feel('happy', 3, .4); ui.tell('Sedge seeds', 'Three, now in the satchel: one for each pond in the valley. Stand beside a full pond to plant one.', { sec: 9 }); } },
        ...PONDS.map(p => ({ text: 'Plant the sedge', only: 'sow-' + p.id, unseen: true, at: bank(p, body), r: p.r, on: () => !!me.deployed && hollow.seed && !hollow.sown.has(p.id) && water.full[p.id] && Math.hypot(p.x - body.x, p.z - body.z) < p.r + 4, run() { if (!hollow.sow(p.id, Math.atan2(body.x - p.x, body.z - p.z))) return; kit.bag.sedge--; sound.play('seeds'); sound.play('sprout', { wait: .7 }); feel('love', 4, .8); const n = hollow.sown.size; ui.tell(n === PONDS.length ? 'Sedge for every pond' : 'The sedge takes hold', n === PONDS.length ? 'The last seeds are in the ground. Once they have grown, the valley will look the way it does in the hollow.' : `The first shoots come up close by, and the rest of the bank will follow. ${n} of ${PONDS.length} ponds planted.`, { sec: 7 }); } })),
      ],
      goal({ ui, kit, body, every, missing }) {
        const has = id => ui.log.has(id), n = PONDS.filter(p => water.full[p.id]).length;
        // The hidden corner waits until the valley is well, unless ERIS is standing in it
        if (kit.has('light') && (water.healed || inside(body.x, body.z))) {
          const read = STONES.filter(s => has(s.id)).length;
          if (hollow.open ? !has('kept') : false) return ['Look around the hidden hollow.', () => every('kept')];
          if (!hollow.open) return read < STONES.length ? [`Find writing on the blank stones: ${read} of ${STONES.length} read.`, () => STONES.filter(s => !has(s.id))] : ['Set the three turning stones, past the broken ring in the north-west.', () => TURNERS];
          if (!hollow.seed) return ['Gather sedge seeds beside the tipping cup.', () => [secret.targets.keeper]];
        }
        // With seeds in the satchel, a full pond without sedge comes first, also before the valley is well
        const bare = PONDS.filter(p => water.full[p.id] && !hollow.sown.has(p.id));
        if (hollow.seed && bare.length) return [`Plant sedge seeds beside a full pond: ${hollow.sown.size} of ${PONDS.length} planted.`, () => bare];
        if (water.healed) return ui.log.size === MEADOW.length ? 'The meadow is thriving, and the log is complete.' : [`The meadow is alive again. Finish the log: ${ui.log.size} of ${MEADOW.length}.`, missing];
        if (water.power > 0 && Object.values(water.ponds).some(k => k > .05)) return ['The pumps are draining the ponds.', () => [GATES.a]];
        const near = (p, r) => Math.hypot(p.x - body.x, p.z - body.z) < r, south = () => VALVES;
        if (water.power === 0 && stuck(NEEDS, water.full, kit)) return [WAITS, () => PONDS.filter(p => !water.full[p.id])];
        if (water.power === 0 && !water.spring && (near(PONDS[1], 15) || near(HILL, 9))) return [kit.has('glider') ? 'Rocks have closed the spring on the cliff. The hill beside the pond is high enough to glide there.' : 'The west pond\'s spring is up on the cliff across the water, too far for a jump.', () => [kit.has('glider') && body.y < HILL.y - 1.5 ? HILL : CLIFF]];
        if (water.power === 0 && !water.full.south && !water.fills('south') && VALVES.some(v => near(v, 7))) return [!kit.has('light') ? 'Four valves without handles stand over a buried pipe. They need another kind of light.' : water.fed('tank') ? 'Open the valves that lead to the south pond, and shut the ones that lead away from it.' : 'The tank is dry. Send the water there first.', kit.has('light') && !water.fed('tank') ? () => [GATES.b] : south];
        if (water.power === 0) return [`Bring water back to the ponds: ${n} of 3 full.`, () => PONDS.filter(p => !water.full[p.id])];
        if (has('turbine')) return ['Stop the water that drives the turbine.', () => [GATES.a]];
        if (has('pump')) return ['Find what powers the pumps.', () => every('turbine')];
        return ['Find out why the meadow is drying. Scan the ancient machines.', () => every('pump', 'turbine')];
      },
      // The first find, for a new player. What to do about it is theirs to work out.
      lead({ ui, body }) { if (ui.log.has('pump') || ui.log.has('turbine') || water.power < 1 || water.healed) return null; return { at: first = closest(targets, 'pump', body, first), by: 'scan' }; },
      meters: ({ ui }) => ui.log.has('pump') || water.power < 1 ? water.ponds : null,
      step(dt, { ui, feel, store, kit, me, near, body, taught }) {
        // Thin ground
        for (const e of thin.step(dt, body, !!me.down)) {
          if (e.crack !== undefined) { sound.play('mudcrack', { at: thin.list[e.crack] }); if (!taught('thin')) { feel('surprised', 2, .1); ui.tell('Thin ground', 'It is hollow underneath. A plate holds for a moment, so ERIS had better keep moving.', { sec: 7, learn: 'thin' }); store(); } }
          if (e.fall) { sound.play('mudfall', { at: thin.list[e.fall[0]] }); mud.fall(e.fall); }
        }
        // Without the light scanner, a blank stone says once that there is more to it
        if (!hollow.hinted && me.deployed && !me.act && !kit.has('light') && ui.log.size > 3 && [...STONES, TURNERS[1]].some(s => near(s, 2.6))) { hollow.hinted = true; feel('confused', 2.8, .3); ui.tell('A blank stone', 'It is polished smooth, and there is nothing on it. The scanner still gets a faint echo, as if something was written here once. Another kind of light might bring it out.', { sec: 10 }); store(); }
        if (water.leak !== leak) { leak = water.leak; if (leak >= 0) sound.play('trickle', { at: VALVES[leak].end, gain: 2 }); }
        for (const e of water.step(dt)) {
          if (e.healed) { ui.tell('The meadow is alive again', 'All three ponds are full and the pumps are still. New life is moving in, so take another look around.', { sec: 12 }); feel('love', 6, 5.4); sound.play('healed'); store(); }
          else if (e.full && !water.healed) { ui.tell(`The ${e.pond} pond is full`, 'With the pumps off, the water stays. Plants nearby are recovering.'); feel('happy', 3, 1.4); sound.play('pondfull'); store(); }
        }
        spread(water.ponds, water.healed, dt);
      },
      // Everything that moves by itself
      scenery(dt, { gl, clock, wake, me, body, view, film, kit, ui }) {
        secret.update(dt, { body, wake, on: kit.has('light'), log: ui.log });
        mud.update(dt, clock); sky.step(dt); world.update({ time: sky.time, body, camera: view.cam, health: me.health, yaw: me.yaw, pixels: gl.getPixelRatio() }); const { night } = world.daylight.state;
        works.update(dt, clock, wake, me.deployed); life.update(dt, clock, body, works.pondAt, night); voices.update(dt, body, view.yaw, film, night);
      },
    };
  },
};
