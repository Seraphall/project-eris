// The second planet: a forest that lived in the dark until ancient lamps came on and never went out.
// ../play.js runs it; this file says what is in it and what happens there.
import { FOREST } from '../entries.js';
import { WAITS, closest, stuck } from '../guide.js';
import { gainOf } from '../hearing.js';
import { listen } from '../listening.js';
import { warmUp } from '../sleepers.js';
import { sound } from '../sound.js';
import { BEHIND, EYES, FOLLY, FOREST_LAND, GROVES, HIGH, MIRRORS, NICHE, ROOST, SEEDS, SKYGLASS, WELL, heightAt } from './level.js';
import { makeFlock, roosted } from './flock.js';
import { makeLight } from './light.js';
import { lampAt, setLight } from './flora.js';
import { buildWorld } from './world.js';
import { buildWorks } from './works.js';
import { buildLife, modelOf } from './life.js';
import { makeVoices } from './voices.js';

const GROVE = { near: 'middle', west: 'western', east: 'eastern' };
const WOKE = { near: 'Nightbells are opening, the moonharts have noticed, and something is digging its way up near a burrow.', west: 'Something else is digging its way up near a burrow.', east: 'A hushowl has come back to hunt.' };

// A plain note wakes the flock, and its own call works as soon as ERIS knows it
const cry = kit => kit.knows('veilswift') ? sound.play('veilswift', { horns: true, gain: gainOf('veilswift') }) : sound.play('emit');
const NEEDS = { near: '', west: 'emitter', east: 'grips' };       // the tool each grove takes

export const forest = {
  id: 'forest', entries: FOREST, land: FOREST_LAND, modelOf,
  treats: ['spores', 'nectar'],
  marks: Object.fromEntries(GROVES.map(g => [g.id, { name: { near: 'Middle grove', west: 'West grove', east: 'East grove' }[g.id], x: g.x, z: g.z }])),
  gauges: { names: { near: 'Middle', west: 'West', east: 'East' }, path: 'M15.5 2.5A12 12 0 1 0 22.5 19 10 10 0 0 1 15.5 2.5Z', colour: '#b9c8ff' },       // moons that fill as the groves go dark
  portraits: { Plant: '#1d3d4a', Animal: '#2c2f52', 'Ancient machine': '#39405c' },
  reach: { veilwood: 7, lamp: 8, eye: 6, mirror: 5.5, well: 5.5, skyglass: 6, moonhart: 7, duskwing: 7.5, hushowl: 9, emberfly: 6 },
  size: { veilwood: [1, 3.8, 1.5], lamp: [.7, 2.8, 2], eye: [.8, 1.2, 1.7], mirror: [.7, .9, 1.7], well: [1.1, .8, .9], lever: [.45, .5, .5], tower: [1.4, 1.4, 1.2], roost: [.9, .8, 1], skyglass: [.8, 1, 1.2], cradled: [.55, .5, .7], 'niche-door': [.9, 1.2, .9], 'niche-door-shut': [.9, 1.2, .9], moonhart: [.65, .8, .9], duskwing: [.4, .2, .2], hushowl: [.4, .3, .4], emberfly: [.5, .3, .3], nightbell: [.4, .3, .6] },
  dome: { green: '#2f6a58' },
  words: { base: 'Everything ERIS scans goes in the log and gets a place in the ecodome. It should be dark here. Find out why it isn\'t.', complete: 'ERIS has met everything that lives in this forest.' },

  async build({ scene, saved, breathe }) {
    const light = makeLight({ mirrors: MIRRORS, eyes: EYES, behind: BEHIND, well: WELL }), flock = makeFlock({ ...EYES.west, y: EYES.west.y + HIGH }, { ...ROOST, y: ROOST.y + 2.6 }, roosted(saved)); light.flown = flock.gone; light.load(saved.light); const irises = new Set((Array.isArray(saved.irises) ? saved.irises : []).filter(id => Object.hasOwn(EYES, id))); let lens = !!saved.lens;       // irises: dawn eyes that have given up theirs. lens: has ERIS taken the lens out of the sky glass?
    const world = buildWorld(scene); await breathe(); const works = buildWorks(scene, light, flock); await breathe(); const life = buildLife(scene, light, world.found), voices = makeVoices({ light, life }), targets = [...world.found, ...works.found, ...life.found]; await breathe(); works.door = !!saved.door; works.awake = !!saved.awake;
    const wild = () => light.healed ? 1 : GROVES.reduce((k, g) => k + 1 - light.lit[g.id], 0) / 3, dark = () => GROVES.filter(g => light.dark(g.id)).length;
    const mirror = k => works.mirrors[k].target, once = new Set(); let first = null;
    return {
      nature: { alive: (x, z) => 1 - lampAt(x, z) }, light, flock, world, sun: world.sun, pod: works.pod, works, life, targets,
      settle() { setLight(light.lit, wild()); }, save: () => ({ light: light.save(), flock: flock.settled, lens, irises: [...irises], door: works.door, awake: works.awake }), health: wild, waterAt: () => -99, ground: (x, z) => lampAt(x, z) > .5 ? 'dry' : 'grass',
      onSkin(skin) { world.lantern.color.set(skin.Eyes).lerp(world.sun.color.clone().set('#fff6e4'), .6); },
      // The first glintmole to be won over hands ERIS the prism
      onFriend(a) { if (a.id !== 'glintmole' || light.have || light.prism) return ''; light.have = true; sound.play('prism', { wait: .5 }); return 'It pushed its favourite treasure over to ERIS: a glass prism.'; },
      uses: (game, { me, body, feel, ui, kit, store } = game) => [
        { text: 'Fit the prism', at: mirror('m2'), r: 3, on: () => !!me.deployed && light.have && !light.stuck('m2'), run() { light.have = false; light.prism = true; sound.play('prism'); feel('love', 3, .6); ui.tell('The prism fits', 'The light splits in two and leaves in both directions, toward the west and the east.', { sec: 9 }); } },
        ...Object.keys(MIRRORS).map(k => ({ text: 'Turn the mirror', at: mirror(k), r: 3, on: () => !!me.deployed && !light.stuck(k) && !(k === 'm2' && light.have), run() { light.click(k); sound.play('mirror', { at: MIRRORS[k] }); } })),
        { text: 'Look at the mirror', at: mirror('m2'), r: 3, on: () => !!me.deployed && !light.prism && light.stuck('m2'), run() { feel('speechless', 2.2, .3); ui.tell('Held fast', 'Glarevine has grown around the post and won\'t let the mirror turn. It lives on lamplight, so it should let go once this grove is dark.', { sec: 9 }); } },
        { text: 'Pull the lever', only: 'lever', at: works.lever, r: 2.4, on: () => !!me.deployed && !light.raised && body.y > FOLLY.y + FOLLY.tall - .5, run() { light.raised = true; sound.play('raise', { at: FOLLY }); feel('surprised', 2.6, .4); ui.tell('Going down', 'The tower folds into itself, floor by floor, and carries the mirror down into the path of the light.', { sec: 8 }); store(); } },
        { text: 'Look at the tower', only: 'tower', at: works.foot, r: 3.6, on: () => !!me.deployed && !light.raised && body.y < FOLLY.y + 2, run() { feel('confused', 2.2, .3); ui.tell('A tower in the light', `The mirror is on the roof, far above any beam. The walls are cut to slide into each other, and something up there must make them do it. ${kit.has('grips') ? 'The notches are just right for climbing grips.' : 'The notches are too smooth for bare hands.'}`, { sec: 10 }); } },
        { get text() { return kit.knows('veilswift') ? 'Play their call' : 'Play a note'; }, at: works.resting, r: 7, tall: 8, on: () => !!me.deployed && kit.has('emitter') && !flock.settled && !(flock.mode === 'aloft' && flock.close), run() { cry(kit); const said = flock.note(); feel('happy', 2.4, .5); if (said === 'woken') { sound.play('veilswift', { at: works.resting, wait: 1.2, gain: 2 }); kit.learn('veilswift'); ui.tell('The flock is awake', 'The veilswifts let go of the eye and follow ERIS, calling. ERIS knows their call now, and playing it keeps them close. They need a new place to sleep, somewhere out of the lamplight.', { sec: 10 }); } } },
        { text: 'Call the flock down', only: 'roost', at: works.branch, r: 4.5, on: () => !!me.deployed && kit.has('emitter') && flock.mode === 'aloft' && flock.close, run() { cry(kit); flock.note(); feel('love', 3, .8); ui.tell('A better bed', 'One after another they land on the bare tree and fold their wings. The dawn eye is clear again.', { sec: 8 }); store(); } },
        { text: 'Look at the flock', at: works.resting, r: 4.5, tall: 4, on: () => !!me.deployed && !kit.has('emitter') && flock.mode === 'asleep', run() { feel('confused', 2.4, .3); ui.tell('Fast asleep', 'Veilswifts cover the whole eye, so no light gets in. Footsteps don\'t wake them. They only stir for a clear note, held for a long time.', { sec: 9 }); } },
        { text: 'Open the shutter', at: targets.find(t => t.id === 'well'), r: 2.8, on: () => !!me.deployed && !light.open, run() { light.open = true; sound.play('shutter', { at: WELL }); feel('surprised', 2.6, .9); ui.tell('The moonwell is awake', 'It gathers the moonlight into one beam and sends it down to a mirror near the base.', { sec: 9 }); } },
        { text: 'Take the lens', part: 'lens', at: targets.find(t => t.id === 'skyglass'), r: 2.4, on: () => !!me.deployed && !lens, run() { lens = true; kit.gain('lens', 1); sound.play('prism', { at: SKYGLASS }); feel('love', 3, .6); ui.tell('A clear lens', 'It slides out of the sky glass without a scratch. The workbench on the ship can fit it to ERIS\'s scanner.', { sec: 8 }); } },
        ...Object.keys(EYES).map(id => ({ text: 'Take a dawn iris', part: 'iris', at: targets.find(t => t.id === 'eye' && t.x === EYES[id].x && t.z === EYES[id].z), r: 3, tall: 4, on: () => !!me.deployed && light.dark(id) && !irises.has(id), run() { irises.add(id); kit.gain('iris', 1); sound.play('raise', { at: EYES[id] }); ui.tell('A dawn iris', `A spare ring from behind the glass. It still opens a little when light falls on it. ERIS has ${kit.bag.iris}. The workbench on the ship can use ancient parts like this.`, { sec: 7 }); store(); } })),
        ...listen('niche-door', NICHE, { isOpen: () => works.door, onOpen: () => { works.door = true; ui.tell('The door heard its tune', 'It sinks into the ground without a sound. Whatever it kept safe was carried away long ago.', { sec: 8 }); } }, game),
        ...warmUp(SEEDS, heightAt(SEEDS.x, SEEDS.z), { isAwake: () => works.awake, onWake: () => { works.awake = true; ui.tell('One warm day', 'The seeds take the heat core for a morning, the first they have ever felt. The whole ring is opening, from the middle outward.', { sec: 9 }); } }, { kit, ui, feel, store }),
      ],
      goal({ ui, kit, every, missing }) {
        const has = id => ui.log.has(id), n = dark(), far = light.dark('west') || light.dark('east');
        // Mirrors the light has reached that don't pass it on yet, or else the eyes still waiting for it
        const aimed = k => { const s = MIRRORS[k].stops[light.turn[k]]; return s.mirror || s.eye || k === 'm2' && light.prism; };
        const ahead = () => { const left = Object.keys(MIRRORS).filter(k => light.reached[k] && (!aimed(k) || k === 'm4' && light.fold < 1)); return left.length ? left.map(mirror) : Object.keys(EYES).filter(k => !light.dark(k)).map(k => EYES[k]); };
        if (light.healed) return ui.log.size === FOREST.length ? 'The forest is glowing, and the log is complete.' : [`The forest is dark again. Finish the log: ${ui.log.size} of ${FOREST.length}.`, missing];
        if (flock.mode === 'aloft') return ['The flock is following. Lead it to a tree out of the lamplight, and call it down.', () => [works.branch]];
        if (light.have && light.dark('near')) return ['Fit the prism into the middle mirror.', () => [mirror('m2')]];
        if (light.open && light.dark('near') && stuck(NEEDS, { near: true, west: flock.settled, east: light.raised }, kit)) return [WAITS];
        // With the prism in, the light is on its way west even while ERIS only has what the eastern grove takes
        if (light.reached.m3 && light.turn.m3 === 1 && !flock.gone && !(light.prism && !kit.has('emitter') && !light.dark('east'))) return ['A sleeping flock covers the western eye. Find a way to wake it.', () => [works.resting]];
        if (light.open && light.dark('east') && !flock.settled) return ['The flock on the western eye keeps the light out. Find a way to wake it.', () => [works.resting]];
        if (light.prism) return [`The prism splits the light. Bring it to both far groves: ${n} of 3 dark.`, ahead];
        if (light.have) return ['Darken the middle grove, then fit the prism into its mirror.', ahead];
        if (light.open) return far ? ['The beam only goes one way at a time. Find something that could split it.', () => every('glintmole')] : [n ? 'One grove is dark. Pass the light on to the groves beyond it.' : 'Turn the mirrors until the moonlight reaches a dawn eye.', ahead];
        if (has('eye')) return ['Find a light the dawn eyes would take for morning. Try the stepped ruins.', () => every('well')];
        if (has('lamp')) return ['Find what tells the lamps when to sleep.', () => every('eye')];
        return ['Find out why it is so bright. Scan the ancient machines.', () => every('lamp', 'eye')];
      },
      // The first find, for a new player. What to do about it is theirs to work out.
      lead({ ui, body }) { if (ui.log.has('lamp') || ui.log.has('eye') || light.open || light.healed) return null; return { at: first = closest(targets, 'lamp', body, first), by: 'scan' }; },
      meters: ({ ui }) => ui.log.has('lamp') || light.open ? { near: 1 - light.lit.near, west: 1 - light.lit.west, east: 1 - light.lit.east } : null,
      step(dt, { ui, body, feel, store }) {
        if (light.healed) flock.land(); if (flock.step(dt, body)) ui.tell('Back to the eye', 'The veilswifts lost interest and went back to sleep where they were. Another note will wake them.', { sec: 7 }); light.flown = flock.gone;
        for (const e of light.step(dt)) {
          if (e.eye) sound.play(e.sees ? 'dawn' : 'lampon', { at: EYES[e.eye], reach: 60 });
          else if (e.healed) { ui.tell('The forest is dark again', 'Every eye saw the morning at once, and the lamps have shut down for good. Look up, then take another look around.', { sec: 13 }); feel('love', 6, 5.4); sound.play('healed', { pitch: .75 }); store(); }
          else if (e.grove) { sound.play('lampout', { at: GROVES.find(g => g.id === e.grove), reach: 70 }); if (!light.healed && !once.has(e.grove)) { once.add(e.grove); ui.tell(`The ${GROVE[e.grove]} grove is dark`, `Its eye thinks morning has come, so the lamps went to sleep. ${WOKE[e.grove]}`, { sec: 9 }); feel('happy', 3, 1.4); } store(); }
        }
        setLight(light.lit, wild());
      },
      // Everything that moves by itself
      scenery(dt, { gl, clock, me, body, view, film }) {
        works.lens = !lens; works.update(dt, clock, me.deployed, { h: view.h, pixels: gl.getPixelRatio() }); if (!film) for (const s of works.slid) sound.play('ledge', { at: s, reach: 16 }); life.update(dt, clock, body); voices.update(dt, body, view.yaw, film);
        world.update(dt, { body, camera: view.cam, yaw: me.yaw, lit: light.lit, wild: wild(), done: light.healed ? 1 : 0 });
      },
    };
  },
};
