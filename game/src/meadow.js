// The first planet: a valley that is drying out. play.js runs it; this file says what is in it and what happens there.
import * as T from 'three';
import { CHANNELS, GATES, PONDS, VALLEY, slab } from './level.js';
import { buildWorld } from './world.js';
import { buildWaterworks } from './waterworks.js';
import { buildLife, modelOf } from './life.js';
import { spread, wetness } from './living.js';
import { makeClock } from './clock.js';
import { makeWater } from './water.js';
import { MEADOW } from './entries.js';
import { closest } from './guide.js';
import { sound } from './sound.js';
import { makeSoundscape } from './soundscape.js';

export const meadow = {
  id: 'meadow', entries: MEADOW, land: VALLEY, modelOf,
  treats: ['seeds', 'juice'],
  gauges: { names: { east: 'East', west: 'West', south: 'South' }, path: 'M12 2C8 8 4 12.5 4 18a8 8 0 0 0 16 0C20 12.5 16 8 12 2Z', colour: '#6fd8e0' },
  reach: { belltree: 7, turbine: 9, pump: 7, gate: 5.5, dewback: 6.5, petalwing: 6 },       // how far the scanner reaches, 4.8 m for the rest
  size: { slab: [1.1, .4, .5], belltree: [1, 3.8, 1.5], turbine: [2.2, 2.4, 1.6], pump: [.9, 1.4, 1.4], gate: [1, .5, .8], dewback: [.7, .5, .5], threadgrass: [.4, .5, .4], lily: [.6, .15, .05] },       // tap area in metres: radius, up, down
  dome: { places: {
    belltree: [0, 0, .33], bellfern: [.5, .95, .72], threadgrass: [2.2, .95, .62], thirstbulb: [3.5, 1, .85], lily: [5, 1.05, .62],
    gate: [1.3, 1.75, .2], pump: [2.85, 1.75, .19], turbine: [4.15, 1.72, .14], tablet: [6.05, 1.8, .42],
    dewback: [0, 1.42, .36, { walk: .2 }], skitter: [0, .62, .75, { walk: .32, side: true }], hopper: [5.45, 1.5, .8, { hop: true }], petalwing: [0, .7, .8, { fly: 1.25 }],
  } },
  words: { base: 'Everything ERIS scans goes in the log and gets a place in the ecodome. Look around and find out what happened here.', complete: 'ERIS has met everything that lives in this valley.' },

  async build({ scene, saved, breathe }) {
    const water = makeWater(CHANNELS), sky = makeClock({ time: saved.time }); water.load(saved.water); const taken = new Set((Array.isArray(saved.springs) ? saved.springs : []).filter(id => PONDS.some(p => p.id === id)));      // pumps that have given up a spring
    const world = buildWorld(scene); await breathe(); const works = buildWaterworks(scene, water); await breathe(); const life = buildLife(scene, water), voices = makeSoundscape({ water, works, life }); await breathe();
    let first = null; life.setFerns(world.found.filter(f => f.id === 'bellfern')); const targets = [...world.found, ...works.found, ...life.found];
    return {
      water, world, sky, sun: world.sun, pod: works.pod, works, life, targets,
      settle() { for (let i = 0; i < 60; i++) spread(water.ponds, water.healed, 1); },
      save: () => ({ time: sky.time, water: water.save(), springs: [...taken] }), health: () => PONDS.reduce((k, p) => k + water.ponds[p.id], 0) / 3, waterAt: works.pondAt, ground: (x, z) => wetness(x, z) > .5 ? 'grass' : 'dry',
      onSkin(skin) { world.daylight.lamp.color.set(skin.Eyes).lerp(new T.Color('#fff6e4'), .6); },
      uses: ({ me, body, feel, kit, ui }) => [
        ...Object.keys(GATES).map(id => ({ text: 'Turn the gate', at: targets.find(t => t.id === 'gate' && t.x === GATES[id].x && t.z === GATES[id].z), r: 3, on: () => !!me.deployed && Math.abs(body.y - GATES[id].y) < 1.5, run() { water.turn(id); sound.play('gate', { at: GATES[id] }); } })),
        { text: 'Push the slab', only: 'slab', at: { x: slab.x, y: slab.y1 - .5, z: slab.z }, r: 2.4, on: () => !!me.deployed && !water.cleared, run() { water.cleared = (body.x - slab.x) * slab.push[0] + (body.z - slab.z) * slab.push[1] > 0 ? -1 : 1; sound.play('slab', { at: slab }); feel('angry', 1.3, .05); } },
        // A pump holds still for this only while the turbine is off
        ...PONDS.map(p => ({ text: 'Take a spring', at: targets.find(t => t.id === 'pump' && t.x === p.pump[0] && t.z === p.pump[1]), r: 3, on: () => !!me.deployed && water.power === 0 && !taken.has(p.id), run() { taken.add(p.id); kit.gain('spring', 1); sound.play('raise', { at: { x: p.pump[0], z: p.pump[1] } }); ui.tell('A bronze spring', `The pump won't miss it. ERIS has ${kit.bag.spring}. The workshop can use ancient parts like this.`, { sec: 6 }); } })),
      ],
      goal({ ui }) {
        const has = id => ui.log.has(id), n = PONDS.filter(p => water.full[p.id]).length;
        if (water.healed) return ui.log.size === MEADOW.length ? 'The meadow is thriving, and the log is complete.' : `The meadow is alive again. Finish the log: ${ui.log.size} of ${MEADOW.length}.`;
        if (water.power > 0 && Object.values(water.ponds).some(k => k > .05)) return 'The pumps are draining the ponds.';
        if (water.power === 0) return `Bring water back to the ponds: ${n} of 3 full.`;
        if (has('turbine')) return 'Stop the water that drives the turbine.';
        if (has('pump')) return 'Find what powers the pumps.';
        return 'Find out why the meadow is drying. Scan the ancient machines.';
      },
      // The first find, for a new player. What to do about it is theirs to work out.
      lead({ ui, body }) { if (ui.log.has('pump') || ui.log.has('turbine') || water.power < 1 || water.healed) return null; return { at: first = closest(targets, 'pump', body, first), by: 'scan' }; },
      meters: ({ ui }) => ui.log.has('pump') || water.power < 1 ? water.ponds : null,
      step(dt, { ui, feel, store }) {
        for (const e of water.step(dt)) {
          if (e.healed) { ui.tell('The meadow is alive again', 'All three ponds are full and the pumps are still. New life is moving in, so take another look around.', { sec: 12 }); feel('love', 6, 5.4); sound.play('healed'); store(); }
          else if (e.full && !water.healed) { ui.tell(`The ${e.pond} pond is full`, 'With the pumps off, the water stays. Plants nearby are recovering.'); feel('happy', 3, 1.4); sound.play('pondfull'); store(); }
        }
        spread(water.ponds, water.healed, dt);
      },
      // Everything that moves by itself
      scenery(dt, { gl, clock, wake, me, body, view, film }) {
        sky.step(dt); world.update({ time: sky.time, body, camera: view.cam, health: me.health, yaw: me.yaw, pixels: gl.getPixelRatio() }); const { night } = world.daylight.state;
        works.update(dt, clock, wake, me.deployed); life.update(dt, clock, body, works.pondAt, night); voices.update(dt, body, view.yaw, film, night);
      },
    };
  },
};
