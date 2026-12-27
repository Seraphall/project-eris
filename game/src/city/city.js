// The sixth planet: the drowned home of the civilization that made everything else, and the last machine it left running.
// ../play.js runs it; this file says what is in it and what happens there.
import * as T from 'three';
import { CITY, PLANETS } from '../entries.js';
import { WAITS, closest, stuck } from '../guide.js';
import { makeClock } from '../clock.js';
import { lerp, smooth } from '../level.js';
import { landed } from '../save.js';
import { listen } from '../listening.js';
import { sound } from '../sound.js';
import { ask, asking, filmed } from '../ask.js';
import { BARGE, BASE, CITY_LAND, DOOR, EAR, ICE, LEDGE, MOUTH, PILLAR, WELL, WHEELS, barge, inWell, onBarge, onTower, onWeight, sea, seaAt, setBarge, setWeight, streetAt, vents, wash, weight } from './level.js';
import { LOCKS, SLUICES, makeTide, makeWell } from './tide.js';
import { buildWorld } from './world.js';
import { buildWorks } from './works.js';
import { buildLife, modelOf } from './life.js';
import { PLANTS, soaked } from './flora.js';
import { makeVoices } from './voices.js';

const FELL = ['The sea is going down. The square at the bottom of the city is coming out of the water.', 'The sea is going down. The low street is coming out of the water.', 'The sea is going down. The middle street is coming out of the water.'];
const NEEDS = { market: '', foundry: 'grips', belfry: 'glider' };
const DUSK = .56, END = 14.5, IN = [.9, PILLAR.top + 1.75, WELL.z + 2.9];        // how long the last scene is, and where it is first seen from

export const city = {
  id: 'city', entries: CITY, land: CITY_LAND, modelOf,
  treats: ['brine', 'pearls'],
  marks: { market: { name: 'Market', x: WHEELS.market.x, z: WHEELS.market.z }, foundry: { name: 'Foundry', x: WHEELS.foundry.x, z: WHEELS.foundry.z }, belfry: { name: 'Belfry', x: WHEELS.belfry.x, z: WHEELS.belfry.z } },
  gauges: { names: { market: 'Market', foundry: 'Foundry', belfry: 'Belfry' }, path: 'M12 2.500C12 2.500 3.500 12 3.500 17.500A8.500 8.500 0 0 0 20.500 17.500C20.500 12 12 2.500 12 2.500Z', colour: '#5fd8c8' },       // drops that fill as the sluices open
  portraits: { Plant: '#bfe0d8', Animal: '#b9dcd9', 'Ancient machine': '#a5bfc0', 'Ancient writing': '#3f5660' },
  reach: { lanternkelp: 7, sluice: 5.5, skiff: 6.5, tidegauge: 6, waterlines: 6, worldgate: 7, seamouth: 6, welldoor: 8, shells: 5, asker: 5, rillotter: 6.5, gardenback: 7, lamplet: 6.5, threadfin: 8 },
  size: { lanternkelp: [.6, 2.6, .9], sluice: [.8, .7, 1.1], skiff: [2, .5, .6], tidegauge: [.6, 1.8, 1.6], waterlines: [1.6, 1.5, 1.4], worldgate: [2.2, 3.2, 2.2], seamouth: [2, .5, .8], welldoor: [1.8, 1.8, 1.7], lowstone: [.7, .8, 1], shells: [.7, 1, .9], asker: [.9, .9, 1.4], cleat: [.9, .4, .9], lightkey: [.5, .4, .6], vent: [.5, .4, .7], ear: [1, 1.3, 1.2], 'ear-shut': [1, 1.3, 1.2], 'old-ice': [1, 1.3, 1], 'old-ice-shut': [1, 1.3, 1], rillotter: [.45, .3, .3], tilecrab: [.35, .2, .2], gardenback: [1.2, .7, .9], lamplet: [.35, .25, .35], threadfin: [1, .5, .5] },
  dome: { green: '#7fc4a8', places: {
    lanternkelp: [0, 0, .32], sillbloom: [.5, .95, .7], tileweed: [2.2, .95, .8], cupcoral: [3.5, 1, .8], stairmoss: [5, 1.05, 1],
    sluice: [1.2, 1.76, .28], skiff: [1.85, 1.74, .16], tidegauge: [2.5, 1.8, .2], waterlines: [3.1, 1.78, .19], worldgate: [3.7, 1.74, .12], seamouth: [4.3, 1.74, .17], welldoor: [4.85, 1.8, .16], lowstone: [5.35, 1.84, .4], shells: [5.8, 1.82, .34], asker: [.35, 1.78, .32],
    gardenback: [0, 1.36, .28, { walk: .08 }], rillotter: [0, .62, .6, { walk: .22 }], tilecrab: [1.6, 1.3, .8], lamplet: [0, .7, 1, { fly: 1.3 }], threadfin: [.4, .95, .3, { fly: 1.6 }],
  } },
  words: { base: 'Everything ERIS scans goes in the log and gets a place in the ecodome. Most of this city is under water, for now.', complete: 'ERIS has met everything that lives in the city, and everything that was left on.', caught: 'Something in the water took hold of ERIS and set it down on dry ground.' },

  async build({ scene, saved, file, breathe }) {
    const tide = makeTide(), well = makeWell(), sky = makeClock({ time: saved.time ?? .24 }), gaskets = new Set((Array.isArray(saved.gaskets) ? saved.gaskets : []).filter(id => SLUICES.includes(id))), log = new Set(Array.isArray(saved.log) ? saved.log : []); tide.load(saved.tide); well.load(saved.well); sea.y = tide.sea; setBarge(sea.y); setWeight(tide.weight); vents.on = well.air;
    const world = buildWorld(scene); await breathe(); const works = buildWorks(scene, tide, well, log); await breathe(); const life = buildLife(scene, tide), voices = makeVoices({ tide, well, life }), targets = [...world.found, ...works.found, ...life.found]; await breathe(); works.ready();
    let first = null, film = null, held = false, cable = false, stood = 0, wet = !!saved.wet, eyes = '#8fe8ff'; const others = PLANETS.filter(p => p.open && p.id !== 'city'), whole = () => others.filter(p => landed(file, p.id) && p.healed(file[p.id])).length + (tide.healed ? 1 : 0), ALL = others.length + 1;
    const health = () => tide.healed ? 1 : SLUICES.filter(id => tide.open[id]).length / 4; works.worlds = whole();
    // The answer has been given. The same thing happens whichever it was.
    function finish(game) {
      const { ui, feel, store, body, me } = game; works.eyes = eyes; feel('neutral', 6, 99); store(); sound.score('ending'); let t = 0; Object.assign(body, { x: 0, y: PILLAR.top, z: WELL.z + .75, vx: 0, vy: 0, vz: 0 }); me.yaw = Math.PI; me.act = null;
      const view = filmed(() => { t = Math.max(t, END - .6); }), at = new T.Vector3(), look = new T.Vector3();
      film = { step(dt, cam) {
        t += dt; works.rise.value = smooth(2.4, 8, t); const up = smooth(3, 8.4, t), over = smooth(7.6, 13.6, t), a = smooth(1.6, 5.4, t) * Math.PI, r = lerp(3.05, 7.2, smooth(2, 6.4, t)), mid = WELL.z - .5;
        at.set(Math.sin(a + .3) * r, lerp(IN[1], 13, up), mid + Math.cos(a + .3) * r); at.lerp(new T.Vector3(-9, 21, WELL.z - 19), over); look.set(0, lerp(PILLAR.top + 1.45, 2, up * .55), WELL.z - .9 + up * 5); look.lerp(new T.Vector3(0, -3, -8), over); cam.position.copy(at); cam.lookAt(look); cam.updateMatrixWorld();
        view.dark(Math.max(smooth(.35, 0, t) * .6, smooth(END - .8, END - .1, t))); if (t < END) return; film = null; works.rise.value = 1; view.end(); feel('neutral', 3, .6);
        ui.tell('Its light has changed', 'The machine makes the sound again, softer, and does not ask for anything else. Somewhere far above, on the ship, stone is moving.', { sec: 12 });
      } };
    }
    function question(game) {
      const { ui, feel, me } = game; held = true; works.asks = true; sound.score('question'); sound.play('asker', { at: { x: 0, z: WELL.z } }); ui.dismiss(); me.lock = null; feel('speechless', 9, 99);
      ask('Who is operating this unit?', [['I am', 'spoke'], ['Say nothing', 'silent']], a => { held = false; works.asks = false; if (!a) { sound.score(''); return; } well.reply(a); finish(game); game.emote(a, 1.2); });
    }
    function unlocked(id, game) {
      const { ui, feel, store } = game; if (!well.unlock(id)) return; const n = LOCKS.filter(well.has).length; feel('happy', 3, 1); store(); sound.play('chain', { wait: .9 });
      if (well.open) { sound.play('welldoor', { at: DOOR, reach: 60, wait: 1.4 }); ui.tell('The great well is open', 'All three keys have turned, and the door is going down. The sea stays where it is, as if it had been asked to wait outside.', { sec: 12 }); }
      else ui.tell(`${n} of 3 keys`, 'Something heavy drew back inside the wall of the great well.', { sec: 8 });
    }
    return {
      nature: { alive: () => tide.healed ? 1 : 0, grows: id => PLANTS[id].map(([geo, color, o, d]) => [geo, soaked(color, o, d)]) }, tide, well, world, sky, sun: world.sun, pod: works.pod, works, life, targets,
      settle() {}, health, save: () => ({ time: sky.time, tide: tide.save(), well: well.save(), gaskets: [...gaskets], wet }),
      shut: inWell, waterAt: seaAt, ground: (x, z) => inWell(x, z) || streetAt(x, z) >= 0 && Math.hypot(x, z) < 38 ? 'stone' : 'sand',
      onSkin(skin) { eyes = skin.Eyes; if (well.answer) works.eyes = eyes; world.daylight.lamp.color.set(skin.Eyes).lerp(new T.Color('#fff6e4'), .6); },
      onFriend(a) { if (a.key !== 'gardenback0' || tide.moved) return ''; tide.moved = true; return 'It gets up, slowly, and wanders off to look for more. There was a chain under it the whole time.'; },
      hold: () => held || !!film,
      uses(game) {
        const { me, kit, ui, feel, store, body } = game, up = () => !!me.deployed, of = id => targets.find(t => t.id === id);
        return [
          ...SLUICES.map(id => { const s = works.sluices[id], spare = () => tide.open[id] && !gaskets.has(id), wheel = id === 'market'; return { get text() { return spare() ? 'Take the old gasket' : !wheel ? 'Look at the sluice' : tide.open[id] ? 'Close the sluice' : 'Open the sluice'; }, get part() { return spare() ? 'gasket' : ''; }, at: s.target, r: 2.7, on: () => up() && (spare() || !tide.healed && (wheel || id === 'foundry' && !tide.weight)), run() {
            if (spare()) { gaskets.add(id); kit.gain('gasket', 1); sound.play('pop'); ui.tell('An old gasket', `It came loose when the gate moved. The seal still holds after all this time. ERIS has ${kit.bag.gasket}. The workbench on the ship can use it.`, { sec: 7 }); return; }
            if (!wheel) { feel('confused', 2.4, .4); ui.tell('The wheel turns, and nothing follows', `The gate hangs from a rope. It goes up over the red wall to a heavy weight, and that weight is stuck at the very top. ${kit.has('grips') ? 'A little more on top of it might be enough.' : 'The wall has notches in it, all the way up, but they are too smooth for ERIS\'s hands. It takes something to hold on with.'}`, { sec: 10 }); return; }
            const was = tide.step; if (!tide.turn()) return; works.spin(id); sound.play('sluice', { at: WHEELS[id] }); const n = tide.step; feel(n < was ? 'happy' : 'neutral', 2.6, .8);
            ui.tell(n < was ? 'The sluice is open' : 'The sluice is closed', n < was ? FELL[n] + (n ? '' : ' Something there is still letting the sea in.') : 'The sea is coming back up, and the barge with it.', { sec: 9 });
          } }; }),
          // The belfry's sluice is pulled open by the barge, when the sea takes it down
          { get text() { return kit.has('glider') ? 'Take the cable' : 'Look at the cable'; }, at: works.sluices.belfry.target, r: 2.7, on: () => up() && !tide.healed && !tide.tied && !tide.open.belfry && !cable, run() {
            if (!kit.has('glider')) { feel('confused', 2.4, .4); ui.tell('A stiff wheel', 'It would take far more than ERIS to turn it. A long cable is wound round it, made to be pulled by something heavy that goes up and down with the sea. The barge is right there, but it is much too far for a jump, and the cable doesn\'t go round by the streets. ERIS would have to cross through the air.', { sec: 12 }); return; }
            cable = true; sound.play('chain', { at: works.reel, gain: .7 }); feel('happy', 2.6, .5); ui.tell('The end of the cable', 'It runs off the wheel as ERIS walks. It is just long enough to go straight out over the water to the barge.', { sec: 8 });
          } },
          { text: 'Tie the cable', only: 'cleat', at: works.cleat, r: 3, on: () => up() && cable && onBarge(body), run() {
            if (!tide.tie()) return; cable = false; sound.play('chain', { at: BARGE }); feel('happy', 3, .8); ui.tell('Tied to the barge', `The wheel takes up the slack by itself. When the sea drops, the barge will go down with it and pull. ${tide.open.market ? 'The water has to come up a step first, or find another way out.' : 'Now the water needs a way out.'}`, { sec: 10 }); store();
          } },
          { get text() { return tide.ready ? 'Close the sea mouth' : 'Try the sea mouth'; }, at: works.mouth, r: 3.6, on: () => up() && !tide.healed, run() {
            if (!tide.heal()) { sound.play('locked', { at: MOUTH }); feel('confused', 2.4, .4); ui.tell('Too much water', 'The lips of the mouth push up against the sea and stop. They need the water all the way down first.', { sec: 7 }); return; }
            works.worlds = whole(); sound.play('seamouth', { at: MOUTH, reach: 60 }); sound.play('healed', { wait: 2.4 }); feel('love', 7, 3.2); ui.tell('The sea has stopped', 'The mouth is closed. The sluices have settled by themselves, and the water is coming back to just below the middle street. What lives here now needs it there.', { sec: 14 }); store();
          } },
          // The three keys of the great well
          { get text() { return ui.log.has('lowstone') ? 'Turn the key' : 'Try the key'; }, only: 'lightkey', at: works.keyAt.light, r: 2.3, on: () => !well.has('light'), run() {
            if (!ui.log.has('lowstone')) { sound.play('locked', { at: works.keyAt.light }); feel('confused', 2.6, .5); ui.tell('It turns, and turns back', kit.has('light') ? 'It wants to be turned a certain number of times. The stone beside it has the light of the scanner on it. Scan it.' : 'It wants to be turned a certain number of times. The stone beside it must have said how many, but nothing on it can be seen in this light.', { sec: 9 }); return; }
            sound.play('winddown', { at: works.keyAt.light, pitch: 1.6 }); unlocked('light', game);
          } },
          ...listen('ear', EAR, { isOpen: () => well.has('sound'), onOpen() { unlocked('sound', game); } }, { kit, ui, feel, store }),
          { text: 'Melt the ice', only: 'old-ice', at: { x: ICE.x, y: ICE.y + 1.2, z: ICE.z }, r: 2.9, on: () => kit.has('heat') && !well.has('heat'), run() { sound.play('melt', { at: ICE }); unlocked('heat', game); } },
          { text: 'Try the ice', only: 'old-ice-shut', at: { x: ICE.x, y: ICE.y + 1.2, z: ICE.z }, r: 2.9, on: () => !kit.has('heat') && !well.has('heat'), run() { sound.play('knock', { at: ICE }); feel('confused', 2.6, .5); ui.tell('Old ice', 'It is the same blue ice as in Hoarfell, brought here on purpose and packed around a key. The sea has not melted it. It would take a steady heat, held close.', { sec: 9 }); } },
          { text: 'Open the vents', only: 'vent', at: works.ventAt, r: 2.2, on: () => !well.air && body.y > LEDGE.top - .5, run() { well.vent(); vents.on = true; sound.play('gust', { at: LEDGE }); sound.play('sluice', { at: LEDGE, pitch: 1.4 }); feel('happy', 2.6, .8); ui.tell('Rising air', 'The floor of the well breathes out. Open wings would ride it all the way to the pillar in the middle.', { sec: 8 }); } },
          { get text() { return well.answer ? 'Listen to the machine' : 'Wake the machine'; }, at: of('asker'), r: 2.9, on: () => body.y > PILLAR.top - .4 && !asking(), run() {
            sound.play('asker', { at: { x: 0, z: WELL.z }, gain: well.answer ? .5 : .8 }); if (well.answer) { feel('neutral', 3, .8); ui.tell('It hums', 'Its light stays the same colour as ERIS\'s eyes.', { sec: 6 }); return; }
            const n = works.worlds = whole(); if (n < ALL) { feel('speechless', 3, .8); ui.tell('Six small lights', `The dark face turns toward ERIS and waits. Under it, ${n === 1 ? 'one of six lights is' : `${n || 'none'} of six lights are`} on. They look like worlds. It seems to want all of them before it goes on.`, { sec: 11 }); return; }
            question(game);
          } },
        ];
      },
      goal({ ui, body, kit, every, missing }) {
        const has = id => ui.log.has(id), n = SLUICES.filter(id => tide.open[id]).length, can = id => !tide.open[id] && (!NEEDS[id] || kit.has(NEEDS[id])), spot = { market: works.sluices.market.target, foundry: works.weightAt, belfry: tide.tied ? works.sluices.market.target : works.sluices.belfry.target }, next = () => SLUICES.filter(can).map(id => spot[id]);
        if (well.answer && !file.ship?.beyond) return ['Something has opened on the ship.', () => [BASE]];
        if (inWell(body.x, body.z) && !well.answer) return [whole() < ALL ? 'Look around in the great well.' : 'Reach the machine on the pillar.', () => every('asker')];
        if (well.open && !well.answer) return ['The great well is open, at the bottom of the long stair.', () => [DOOR]];
        if (tide.healed) { if (ui.log.size === CITY.length) return 'The city has its sea at the right height, and the log is complete.'; return kit.has('dive') && !well.answer ? ['Find out what the great well at the bottom of the stair is keeping dry.', () => LOCKS.filter(id => !well.has(id)).map(id => works.keyAt[id] || EAR)] : [`The sea has stopped rising. Finish the log: ${ui.log.size} of ${CITY.length}.`, missing]; }
        if (tide.ready) return ['The square is dry. Close the mouth the sea comes in by.', () => [works.mouth]];
        if (stuck(NEEDS, tide.open, kit)) return [WAITS];
        if (cable) return onBarge(body) ? ['Tie the cable to the barge.', () => [works.cleat]] : ['Glide out to the barge with the cable.', () => [works.cleat]];
        if (tide.tied && !tide.open.belfry && tide.still && tide.open.market && !can('foundry')) return ['The barge has to go down with the sea to pull. Close the market sluice, let the water rise, and open it again.', () => [spot.market]];
        if (n || has('sluice')) return [`Open the sluices to lower the sea: ${n} of 3.`, next];
        return ['Find out why the city is under water. Scan the ancient machines.', () => [spot.market]];
      },
      // The first find, for a new player. What to do about it is theirs to work out.
      lead({ ui, body }) { if (ui.log.has('sluice') || SLUICES.some(id => tide.open[id]) || tide.healed) return null; return { at: first = closest(targets, 'sluice', body, first), by: 'scan' }; },
      meters: ({ ui }) => ui.log.has('sluice') || SLUICES.some(id => tide.open[id]) || tide.healed ? Object.fromEntries(SLUICES.map(id => [id, tide.healed || tide.open[id] ? 1 : 0])) : null,
      step(dt, { ui, body, feel, store }) {
        // Whoever stands on the weight or the barge goes down with it
        const riding = onWeight(body), aboard = onBarge(body), was = [weight.y1, barge.y1]; stood = riding && !tide.healed ? stood + dt : 0; if (stood > .45 && tide.jolt()) { sound.play('chain', { at: works.weightAt }); feel('speechless', 2, 1); }
        const came = tide.update(dt); sea.y = tide.sea; setBarge(sea.y); setWeight(tide.weight); if (!body.grip && !body.carry) { if (riding) body.y += weight.y1 - was[0]; else if (aboard) body.y += barge.y1 - was[1]; }
        if (came) { works.spin(came); sound.play('sluice', { at: WHEELS[came], reach: 60 }); feel('happy', 3, .8); ui.tell(came === 'foundry' ? 'The weight is down' : 'The cable went tight', `${came === 'foundry' ? 'The rope has pulled the foundry\'s gate up, and it stays up.' : 'The barge has pulled the belfry\'s sluice open.'} ${FELL[tide.step]}${tide.step ? '' : ' Something there is still letting the sea in.'}`, { sec: 10 }); store(); }
        if (cable && (body.carry || body.swimming || body.y < seaAt(body.x, body.z) - .15 || body.grounded && !onTower(body) && !onBarge(body))) { cable = false; sound.play('chain', { at: works.reel, gain: .6, pitch: 1.4 }); feel('speechless', 2.2, .4); ui.tell('The cable slipped away', 'The wheel has wound it back up into the belfry. It is only long enough to go straight out over the water, from the tower to the barge.', { sec: 8 }); }
        if (inWell(body.x, body.z) && !well.open && !body.carry) wash(body);        // nobody comes in over the wall
        if (!wet && !body.diver && !body.carry && sea.y - body.y > .75 && body.grounded) { wet = true; ui.tell('Deep water', 'The streets go on down there. ERIS can go in, but water gets into every joint and drains the battery fast. Something would have to seal them against the sea.', { sec: 8 }); feel('speechless', 2, .4); }
      },
      // Everything that moves by itself
      scenery(dt, { gl, clock, wake, me, body, view, film: arriving, ui, kit }) {
        if (film) film.step(dt, view.cam); sky.step(dt); const { cam } = view;
        world.update(dt, { time: film ? DUSK : sky.time, body, camera: cam, health: me.health, yaw: me.yaw, pixels: gl.getPixelRatio(), wake, calm: works.calm }); const { night } = world.daylight.state;
        works.update(dt, clock, me.deployed, { scanner: kit.has('light'), log: ui.log, asking: !!works.asks, hand: cable ? { x: body.x + Math.sin(me.yaw) * .25, y: body.y + .85, z: body.z + Math.cos(me.yaw) * .25 } : null }); life.update(dt, clock, body, night); voices.update(dt, body, view.yaw, arriving || !!film, night, world.deep.under);
      },
    };
  },
};
