// The third planet: a coast kept silent by a beacon that calls and calls, and scares off everything that pollinates.
// ../play.js runs it; this file says what is in it and what happens there.
import * as T from 'three';
import { COAST } from '../entries.js';
import { WAITS, closest, stuck } from '../guide.js';
import { listen } from '../listening.js';
import { makeClock } from '../clock.js';
import { smooth } from '../level.js';
import { sound } from '../sound.js';
import { BEACON, COAST_LAND, COVES, EAR, MIRROR, SEA, SLAB, STONES, TALLY, heightAt } from './level.js';
import { makeCalls } from './calls.js';
import { quietAt, setQuiet } from './flora.js';
import { buildWorld } from './world.js';
import { buildWorks } from './works.js';
import { buildLife, modelOf } from './life.js';
import { makeVoices } from './voices.js';

const NAME = { dunes: 'dunes', flats: 'tidal flats', cliffs: 'cliff cove' }, IDS = Object.keys(COVES);
const WOKE = { dunes: 'The tideblooms are opening, and something small and round has found them.', flats: 'Tidestilts are wading in from the far shallows.', cliffs: 'The lullseals have taken their flippers off their ears.' };
const LEVEL = ['low', 'middle', 'high'];

// On the flats, or on the way from there to the sand mirror, which shows what the broken horn can't
const byFlats = b => Math.hypot(b.x - COVES.flats.horn.x, b.z - COVES.flats.horn.z) < 18 || Math.hypot(b.x - MIRROR.x, b.z - MIRROR.z) < 9;

const NEEDS = { dunes: '', flats: 'heat', cliffs: 'dive' };       // the tool each cove takes

export const coast = {
  id: 'coast', entries: COAST, land: COAST_LAND, modelOf,
  treats: ['berries', 'syrup'],
  marks: { dunes: { name: 'Dunes', ...COVES.dunes.horn }, flats: { name: 'Flats', ...COVES.flats.horn }, cliffs: { name: 'Cliffs', ...COVES.cliffs.horn } },
  gauges: { names: { dunes: 'Dunes', flats: 'Flats', cliffs: 'Cliffs' }, path: 'M7.7 7a4.3 4.3 0 1 0 8.6 0a4.3 4.3 0 1 0 -8.6 0ZM13.03 10.87a4.3 4.3 0 1 0 8.6 0a4.3 4.3 0 1 0 -8.6 0ZM10.99 17.13a4.3 4.3 0 1 0 8.6 0a4.3 4.3 0 1 0 -8.6 0ZM4.41 17.13a4.3 4.3 0 1 0 8.6 0a4.3 4.3 0 1 0 -8.6 0ZM2.37 10.87a4.3 4.3 0 1 0 8.6 0a4.3 4.3 0 1 0 -8.6 0Z', colour: '#ff9dbb' },       // flowers that fill as the coves go quiet
  portraits: { Plant: '#cfe6dc', Animal: '#f6d9cf', 'Ancient machine': '#c9d3d8' },
  reach: { windbow: 7, horn: 7, stone: 4.5, sand: 5, beacon: 9, barge: 7, ear: 6, catchring: 6, sunk: 5.5, slate: 5, lullseal: 6.5, tidestilt: 12, thrumble: 6, silverskip: 16 },
  size: { windbow: [1, 3, 1.4], horn: [1, 2.3, 1.7], stone: [.5, .9, 1], sand: [.95, .3, .6], beacon: [2, 9, 1.4], barge: [2, .8, .9], ear: [1.1, 1, 1.3], slate: [.6, .5, .8], catchring: [1.1, 1, 1.2], sunk: [2, .8, .8], tally: [.8, 1, 1], 'tally-door': [.9, 1.2, .9], 'tally-door-shut': [.9, 1.2, .9], lullseal: [.75, .4, .5], tidestilt: [.4, .7, 1.1], thrumble: [.3, .2, .2], silverskip: [1.4, .7, .4], tidebloom: [.35, .3, .5], whisperreed: [.35, .6, .8] },
  dome: { green: '#8fc08a', places: {
    windbow: [0, 0, .42], tidebloom: [.5, .95, .7], saltpillow: [2.2, .95, .7], whisperreed: [3.5, 1, .5], seasilk: [5, 1.05, .7],
    horn: [1.25, 1.75, .15], stone: [2, 1.8, .24], sand: [2.7, 1.78, .3], beacon: [3.5, 1.72, .065], slate: [4.2, 1.8, .4], barge: [4.95, 1.72, .12], ear: [5.45, 1.78, .22], tally: [.3, 1.8, .28], sunk: [.78, 1.84, .16], catchring: [5.93, 1.86, .22],
    lullseal: [0, 1.42, .4, { walk: .1 }], knockshell: [0, .62, .8, { walk: .14 }], tidestilt: [0, 1.15, .34, { walk: .2 }], thrumble: [0, .7, .9, { fly: 1.2 }], silverskip: [6.05, 1.3, .35],
  } },
  words: { base: 'Everything ERIS scans goes in the log and gets a place in the ecodome. Every flower here is shut. Find out what is keeping them that way.', complete: 'ERIS has met everything that lives on this coast.' },

  async build({ scene, saved, breathe }) {
    const calls = makeCalls(COVES), sky = makeClock({ time: saved.time ?? .2 }), taken = new Set((Array.isArray(saved.tongues) ? saved.tongues : []).filter(id => IDS.includes(id))); calls.load(saved.calls); let spread = calls.healed ? 160 : 0;      // taken: horns that have given up a bronze tongue
    const world = buildWorld(scene); await breathe(); const works = buildWorks(scene, calls); await breathe(); const life = buildLife(scene, calls, world.found), voices = makeVoices({ calls, life, works }), targets = [...world.found, ...works.found, ...life.found]; await breathe();
    works.door = !!saved.door; let first = null, heard = !!saved.heard, warmed = !!saved.warmed, blown = 9; const done = () => IDS.filter(id => calls.quiet[id]).length, health = () => calls.healed ? 1 : IDS.reduce((k, id) => k + 1 - calls.loud[id], 0) / 4;
    return {
      nature: { alive: quietAt }, calls, world, sky, sun: world.sun, pod: works.pod, works, life, targets,
      settle() { setQuiet(calls.loud, spread); }, health, save: () => ({ time: sky.time, calls: calls.save(), tongues: [...taken], door: works.door, heard, warmed }),
      // The horns and stones are there to be listened to, so no music plays within earshot of a horn that still calls
      hush: body => IDS.reduce((k, id) => Math.max(k, Math.min(1, calls.loud[id] * 4) * smooth(38, 28, Math.hypot(COVES[id].horn.x - body.x, COVES[id].horn.z - body.z))), 0),
      waterAt: (x, z) => heightAt(x, z) < SEA ? SEA : -99, ground: (x, z) => heightAt(x, z) < .5 ? 'sand' : quietAt(x, z) > .5 ? 'grass' : 'dry',
      onSkin(skin) { world.daylight.lamp.color.set(skin.Eyes).lerp(new T.Color('#fff6e4'), .6); },
      // The first lullseal to be won over gives the note that no stone can
      onFriend(a) { if (a.id !== 'lullseal' || calls.singer) return ''; calls.singer = a.key; return calls.quiet.cliffs ? '' : 'Off it goes, hauling itself to the flat rock by the horn, and humming very, very low.'; },
      uses: ({ me, body, feel, kit, ui, store, pointAt }) => [
        { text: 'Look at the dark bowls', at: works.horns.flats.target, r: 3, on: () => !!me.deployed && !calls.quiet.flats, run() {
          ui.tell('The lights are broken', ui.log.has('sand') ? 'The horn still sounds every note, but its bowls stay dark. The sand mirror over on the ruins draws the notes instead.' : 'The horn still sounds every note, but its bowls stay dark. Over on the stepped ruins, something moves each time it calls.', { sec: 9 }); feel('confused', 1.6, .3); pointAt(targets.find(t => t.id === 'sand'));
        } },
        // The cold stone on the flats only listens to warmth
        ...STONES.filter(s => calls.isCold(s.cove, s.i)).map(s => ({ get text() { return kit.has('heat') ? 'Warm the stone' : 'Push the stone'; }, at: works.stones.find(q => q.cove === s.cove && q.i === s.i).target, r: 2.6, on: () => !!me.deployed && !calls.quiet[s.cove] && Math.abs(body.y - s.y) < 1.5, run() {
          if (!kit.has('heat')) { sound.play('knock', { at: s }); feel('confused', 2.4, .5); ui.tell('Too cold to turn', 'Old blue ice holds this stone, and its note has sunk as low as it goes. It would take a steady heat, held close.', { sec: 9 }); return; }
          const was = calls.notes[s.cove][s.i], n = calls.warm(s.cove); sound.play('ember', { at: s, pitch: .8 + calls.heat[s.cove] * .5 }); if (n !== was) { works.tuned(s.cove, s.i, n); sound.play('stone', { note: n, at: s, wait: .15 }); }
          if (!warmed) { warmed = true; ui.tell('The note is rising', 'Warmth lifts the note, and the stone cools down again by itself. It has to be right when the horn\'s call rolls over it.', { sec: 10 }); } else if (n === 2 && was !== 2) ui.tell('Too hot', 'The note went past the middle. It will come down again as the stone cools.', { sec: 6 });
        } })),
        ...STONES.filter(s => !calls.isCold(s.cove, s.i)).map(s => ({ text: 'Tune the stone', at: works.stones.find(q => q.cove === s.cove && q.i === s.i).target, r: 2.6, on: () => !!me.deployed && !calls.quiet[s.cove] && Math.abs(body.y - s.y) < 1.5, run() {
          const n = calls.tune(s.cove, s.i); works.tuned(s.cove, s.i, n); sound.play('stone', { note: n, at: s }); if (!heard) { heard = true; ui.tell(`Tuned to a ${LEVEL[n]} note`, 'Every push moves the stone to its next note. The lit band shows which one: low at the bottom, high at the top.', { sec: 8 }); }
        } })),
        ...IDS.map(id => ({ text: 'Take a bronze tongue', part: 'tongue', at: works.horns[id].target, r: 3, on: () => !!me.deployed && calls.quiet[id] && calls.loud[id] < .05 && !taken.has(id), run() { taken.add(id); kit.gain('tongue', 1); sound.play('raise', { at: COVES[id].horn }); ui.tell('A bronze tongue', `The part of the horn that did the shouting. ERIS has ${kit.bag.tongue}. The workbench on the ship can use ancient parts like this.`, { sec: 6 }); } })),
        { text: 'Answer the beacon', at: targets.find(t => t.id === 'beacon'), r: 4, on: () => !!me.deployed && calls.ready, run() { sound.chirp('neutral'); sound.play('reply', { at: BEACON, reach: 60, wait: 1 }); calls.answer(); spread = .01; blown = 0; feel('love', 7, 3.4); ui.tell('The beacon has its answer', 'ERIS gave it three small notes. The beacon gave the same three back, and stopped calling. Listen to the coast, then take another look around.', { sec: 14 }); sound.play('healed', { wait: 2.4, pitch: 1.12 }); store(); } },
        ...listen('tally-door', TALLY, { isOpen: () => works.door, onOpen: () => { works.door = true; ui.tell('The door heard its tune', 'It sinks into the ground, slowly, the way it must have done many times before.', { sec: 7 }); } }, { kit, ui, feel, store }),
        { text: 'Call into the dish', at: targets.find(t => t.id === 'ear'), r: 3, on: () => kit.has('emitter') && ui.log.has('ear') && body.y > EAR.y - .5, run() { sound.play('emit'); sound.play('faraway', { wait: 4.5 }); feel('alert', 3, 5.6); setTimeout(() => ui.tell('Something came back', 'ERIS\'s note returned from the fourth world, lower, and with one more note after it. An echo doesn\'t do that.', { sec: 11 }), 5200); } },
      ],
      goal({ ui, body, every, missing, kit }) {
        const has = id => ui.log.has(id), n = done();
        if (calls.healed) return ui.log.size === COAST.length ? 'The coast is in bloom, and the log is complete.' : [`The coast is in bloom. Finish the log: ${ui.log.size} of ${COAST.length}.`, missing];
        if (calls.ready) return ['Every horn has its answer. The beacon at the end of the spit is still waiting for one.', () => every('beacon')];
        const flatsLeft = COVES.flats.stones.every((_, i) => calls.isCold('flats', i) || calls.notes.flats[i] === COVES.flats.code[i]), cold = () => every('stone').filter(t => calls.isCold(t.cove, t.i)), sunk = () => every('stone').filter(t => STONES.find(s => s.cove === t.cove && s.i === t.i).sunk);
        if (stuck(NEEDS, calls.quiet, kit)) return [WAITS, () => [...calls.quiet.flats ? [] : cold(), ...calls.quiet.cliffs ? [] : [COVES.cliffs.horn]]];
        if (!calls.quiet.flats && flatsLeft && byFlats(body)) return [kit.has('heat') ? 'Warm the cold stone until it gives the note the horn is waiting for, and keep it there.' : 'The last stone on the flats is frozen. It needs a steady heat.', cold];
        if (!calls.quiet.cliffs && [0, 1].every(i => calls.notes.cliffs[i] === COVES.cliffs.code[i]) && Math.hypot(body.x - COVES.cliffs.horn.x, body.z - COVES.cliffs.horn.z) < 26) return [kit.has('dive') ? 'One stone answers from under the water, straight out from the cliffs. Follow its rings down.' : 'One stone answers from the sea floor. ERIS\'s hands need a seal to work down there.', kit.has('dive') ? sunk : () => [COVES.cliffs.horn]];
        if (has('horn') && has('stone') && !calls.quiet.flats && byFlats(body)) return has('sand') ? ['The sand mirror draws the notes of the horn on the flats. Tune the stones there to match.', () => every('stone').filter(t => t.cove === 'flats')] : ['The horn on the flats sounds, but its lights are broken. Something close by still moves to its notes.', () => every('sand')];
        if (n) return [`Give every horn its answer: ${n} of 3 coves quiet.`, () => every('horn').filter(t => !calls.quiet[t.key])];
        if (has('stone')) return ['Tune the stones around a horn, so they give its own notes back.', () => every('stone')];
        if (has('horn')) return ['Find something that could answer a horn.', () => every('stone')];
        return ['Find out why the flowers are shut. Scan the ancient machines.', () => every('horn')];
      },
      // The first find, for a new player. What to do about it is theirs to work out.
      lead({ ui, body }) { if (ui.log.has('horn') || ui.log.has('beacon') || done() || calls.healed) return null; return { at: first = closest(targets, 'horn', body, first), by: 'scan' }; },
      meters: ({ ui }) => ui.log.has('horn') || done() ? Object.fromEntries(IDS.map(id => [id, 1 - calls.loud[id]])) : null,
      step(dt, { ui, feel, store }) {
        calls.here = life.singing(); for (const e of calls.step(dt)) {
          if (e.call) { sound.play('horn', { note: e.note, at: COVES[e.call].horn, reach: 26 }); works.called(e.call, e.note); }
          else if (e.answer) {
            const s = STONES.find(q => q.cove === e.answer && q.i === e.i); if (e.note === null) continue;
            if (!s) sound.play('lullseal', { at: SLAB, reach: 26, treat: true }); else sound.play('stone', { note: e.note, at: s, reach: s.sunk ? 44 : 18 }); works.answered(e.answer, e.i, e.note);
          } else if (e.cooled) { const s = STONES.find(q => q.cove === e.cooled && q.i === e.i); works.tuned(e.cooled, e.i, e.note); sound.play('stone', { note: e.note, at: s, reach: 14, gain: .5 }); }
          else if (e.quiet) { sound.play('answered', { at: COVES[e.quiet].horn, reach: 70 }); ui.tell(`The ${NAME[e.quiet]} ${e.quiet === 'cliffs' ? 'is' : 'are'} quiet`, `The horn has its answer. ${WOKE[e.quiet]}`, { sec: 9 }); feel('happy', 3, 1.4); store(); }
        }
        if (calls.healed && (blown += dt) > 1.6) spread = Math.min(160, spread + dt * 13); setQuiet(calls.loud, spread);
      },
      // Everything that moves by itself
      scenery(dt, { gl, clock, wake, me, body, view, film }) {
        sky.step(dt); world.update(dt, { time: sky.time, body, camera: view.cam, health: me.health, yaw: me.yaw, pixels: gl.getPixelRatio(), wake }); const { night } = world.daylight.state;
        works.update(dt, clock, me.deployed, { h: view.h, pixels: gl.getPixelRatio(), night }); life.update(dt, clock, body, night); voices.update(dt, body, view.yaw, film, night);
      },
    };
  },
};
