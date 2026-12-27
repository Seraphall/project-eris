// The ship as the first place in the game, and the way to every other. play.js runs it like a planet; this file says what is aboard and what happens there.
// It is in the scene of space.js, which also draws the rooms, so the planets outside the windows are the real ones, and the star map opens and ERIS leans in to an ecodome without a cut.
import * as T from 'three';
import ERIS from '../eris.js';
import { clamp, lerp, smooth } from '../level.js';
import { PLANETS, SHIP } from '../entries.js';
import { health, landed } from '../save.js';
import { makePortraits } from '../portraits.js';
import { makeCues, sound } from '../sound.js';
import { bake } from '../living.js';
import { RAMP } from '../waterworks.js';
import { buildWorkshop, crop } from '../station/models.js';
import { rising } from '../moves.js';
import { mount } from '../charge.js';
import { makeToys, toyModel } from './toys.js';
import { FIXTURES } from './fixtures.js';
import { makeArchive } from './archive.js';
import { RECORDS, found, recovered } from './records.js';
import { UPGRADES } from '../station/rules.js';
import { title } from '../ask.js';
import { BED, BENCH, WALL, FLOOR, RACKS, ROOMS, SHIP_LAND, SPOTS, START, TUBS, domeAt, roomAt, seal, stuck } from './rooms.js';
import { THINGS, dark, deep, glow, doorWriting, modelOf, shell, sign } from './parts.js';

const { mat, add, group, box, cyl, span } = ERIS, PI = Math.PI, STANDBY = .22;
const FACE = { cradle: 0, starmap: 0, archive: PI / 2, droppod: -PI / 2, sealed: -PI / 2, cockpit: 0 }, HIGH = { cradle: 1.3, starmap: 1.4, archive: 1, droppod: 1.5, sealed: 1.4, cockpit: 1.5 };
const GROWS = { meadow: ['bellfern', 'threadgrass', 'thirstbulb'], forest: ['hushcap', 'nightbell', 'hushcap'], coast: ['tidebloom', 'saltpillow', 'tidebloom'], sky: ['tetherbloom', 'cloudmoss', 'skyplum'], city: ['sillbloom', 'cupcoral', 'sillbloom'], ice: ['wakebloom', 'emberbud', 'frostlace'] }, KEEPSAKE = { meadow: ['gate', .2], forest: ['lamp', .115], coast: ['horn', .15], sky: ['lifter', .16], city: ['tidegauge', .19], ice: ['hearth', .2] };       // what a recovered world adds to its planter and to the shelf in the pod bay
const WOKEN = ['', 'The hall and the archive are running on full power.', 'The pod bay is running on full power. Every open room on the ship is lit.', 'There is another bed of plants growing in the navigation room.', 'There is another bed of plants growing in the navigation room.', 'There is another bed of plants growing in the navigation room.', 'All six beds in the navigation room are growing. The writing on the sealed door has started to glow.'];

// grounds: the planets that can be landed on, by id. how: 'wake', 'pod', or 'dock' to see the pod come in first. onMap() opens the star map, onDome(i) leans in to an ecodome.
// The words at the very end. They answer nothing, and are kept apart from the archive's records.
export const ENDING = { title: 'ERIS', text: 'Who is operating this unit? The question is cut into the wall. The space under it is polished smooth, and there is nothing on it.' };
export function makeShip({ space, grounds, how, onMap, onDome }) {
  return {
    id: 'ship', hub: true, scene: space.scene, entries: SHIP, land: SHIP_LAND, modelOf: id => toyModel(id) || modelOf(id), treats: [], gauges: { names: {}, path: '', colour: '' }, portraits: { 'Ship part': '#c3d2de' },
    reach: Object.fromEntries(SHIP.map(e => [e.id, 3.6])), size: { cradle: [.8, .9, 1], starmap: [1, .5, .9], archive: [.6, .4, .8], workshop: [1.2, 1.1, 1], droppod: [1, 1.1, 1], sealed: [1, 1, 1.2], cockpit: [1, 1.2, 1.3], listenhorn: [.6, .7, .8], frostwindow: [.9, .8, .4], glasstank: [.6, .8, .9], planter: [.6, .8, .9], ...Object.fromEntries(PLANETS.map((_, i) => ['dome' + i, [.95, .7, .7]])) }, words: { complete: 'ERIS has scanned everything aboard that can be scanned.', whole: 'Everything aboard is in the log. The horn listens, the window freezes over, and the tank holds water again.' },

    async build({ scene, saved, file, breathe }) {
      const { root, lamps } = space.aboard, at = {}, made = {}; await breathe();
      for (const id in SPOTS) { const s = SPOTS[id], g = group(root, [s.x, FLOOR, s.z], id); g.rotation.y = FACE[id]; if (id !== 'droppod') made[id] = THINGS[id](g); if (!made[id]) bake(g);       // the drop pod is the one in space.js that flies
        at[id] = { id, x: s.x, y: FLOOR + HIGH[id], z: s.z, room: s.room }; }
      const name = sign('Cockpit', .7); name.position.set(SPOTS.cockpit.x, FLOOR + 3.24, SPOTS.cockpit.z + .02); root.add(name);
      const shop = buildWorkshop(root, [BENCH.x, FLOOR, BENCH.z], -PI / 2), bench = { ...BENCH, y: FLOOR + 1.1 };
      const domes = PLANETS.map((p, i) => ({ ...domeAt(i), y: FLOOR + 1, room: 'dome' })), targets = Object.values(at);
      // --- Smaller things: racks in the archive, the shelf, planters
      const still = group(root);       // everything that never moves ends up in a few large meshes
      const racks = [], done = found({ ...file, ship: saved }).length; for (const z of RACKS) { add(still, box(7.6, 2.6, .66, .05), deep(), [-10.8, FLOOR + 1.3, z]); const s = z < -20 ? 1 : -1; for (let i = 0; i < 6; i++) { add(still, box(1, 2.2, .06, .02), dark(), [-13.8 + i * 1.2, FLOOR + 1.35, z + s * .33]); if (racks.length < RECORDS.length) racks.push(add(still, box(.72, .1, .03, .01), mat('#80c0ff', { glow: 1.1, id: 'rack' + racks.length }), [-13.8 + i * 1.2, FLOOR + 1.75, z + s * .37])); for (let k = 0; k < 5; k++) add(still, box(.72, .03, .03, .005), shell(), [-13.8 + i * 1.2, FLOOR + .5 + k * .2, z + s * .37]); } }
      add(still, box(6.4, 1.1, .6, .04), deep(), [11.2, FLOOR + .55, -25.2]); add(still, box(6.5, .07, .68, .02), shell(), [11.2, FLOOR + 1.1, -25.18]);
      const healed = PLANETS.map(p => !!p.open && landed(file, p.id) && p.healed(file[p.id]));
      PLANETS.forEach((p, i) => {
        const x = 8.65 + i * 1.02; add(still, cyl(.42, .46, .06, 16), dark(), [x, FLOOR + 1.16, -25.18]); const [tx, tz] = TUBS[i]; add(still, box(1, .5, 1, .06), shell(), [tx, FLOOR + .25, tz]); add(still, box(1.04, .05, 1.04, .01), healed[i] ? glow() : dark(), [tx, FLOOR + .42, tz]); add(still, box(.84, .06, .84, .01), mat(healed[i] ? '#4d3a2c' : '#80634a', { rough: 1 }), [tx, FLOOR + .5, tz]);
        if (!healed[i]) return; const [k, size] = KEEPSAKE[p.id], g = group(still, [x, FLOOR + 1.19, -25.18]); g.scale.setScalar(size); g.add(grounds[p.id].modelOf(k).g);
        const bed = group(root, [tx, FLOOR + .53, tz]); GROWS[p.id].forEach((c, n) => { const m = crop(c); m.position.set([-.2, .2, 0][n], 0, [-.15, -.08, .22][n]); m.rotation.y = n * 2; m.scale.setScalar(.85); bed.add(m); }); bake(bed);       // on its own, because plants sway from the ground up
      });
      bake(still);
      const hatch = add(root, box(1.86, 2.8, .12, .04), deep(), [stuck.x, 0, stuck.z]), stripe = add(hatch, box(1.7, .08, .14, .01), mat('#ffcf6a', { glow: .5 }), [0, 1.24, 0]); stripe.castShadow = false;
      await breathe();
      // Three lights are enough: they move to the rooms closest to ERIS
      const lights = [0, 1, 2].map(() => { const l = new T.PointLight('#dcefff', 0, 13, 1.35); root.add(l); return l; });

      // --- Power. Rooms wake up as worlds recover.
      const now = recovered(file); let power = Number.isInteger(saved.power) ? Math.min(saved.power, now) : now, wait = 2.6, freed = !!saved.freed || landed(file), sunk = freed ? 1 : 0, clock = 0, tried = 0, here = null, beyond = !!saved.beyond, slid = beyond ? 1 : 0; const last = !!file.city?.well?.answer;       // last: the last machine has had its answer, whichever it was
      seal.off = beyond;
      const full = id => power >= ROOMS[id].wakes, level = Object.fromEntries(Object.keys(ROOMS).map(id => [id, full(id) ? 1 : STANDBY])), cool = new T.Color('#dcefff'), warm = new T.Color('#ffab66'), tone = new T.Color(); let rise = how === 'wake' ? 0 : 1;
      stuck.off = freed; const map = made.starmap, sick = map.worlds.map(m => m.material.color.clone()), fit = ['#8db75f', '#2fb3a4', '#f09ab4', '#7fd6c0', '#b8d977', '#4fd0c0'].map(c => new T.Color(c));
      map.worlds.forEach((m, i) => { if (fit[i]) { m.material.color.copy(sick[i]).lerp(fit[i], health(file, PLANETS[i].id)); m.material.emissive.copy(m.material.color); } });
      const rows = {}, shots = (p, id) => (rows[p] ||= makePortraits(here.gl, grounds[p].modelOf, grounds[p].portraits))(id, true), archive = makeArchive(document.querySelector('#station'), shots), state = ui => ({ ...file, ship: { log: [...ui.log] } });
      const toys = makeToys({ root, file, saved, grounds, shot: shots, power: () => power }); targets.push(...toys.targets);
      racks.forEach((r, i) => { const on = i < done; r.material.emissiveIntensity = on ? 1.1 : 0; r.material.color.set(on ? '#80c0ff' : '#46545a'); });

      const reveal = () => { doorWriting().color.set('#c9b2ff'); doorWriting().emissive.set('#a583ff'); doorWriting().emissiveIntensity = 1; }; if (file.kit?.upgrades?.includes?.('light')) reveal();        // the light scanner brings it out
      // --- Past the sealed door: one bed with something from every world, a window, and a wall with a question on it
      const stoneDoor = root.getObjectByName('sealed'), wallAt = { x: WALL.x, y: FLOOR + 1.5, z: WALL.z }; {
        const g = group(root), stone = mat('#5d6b69', { rough: .9 }), pale = mat('#8c9a94', { rough: .9 }), cut = mat('#35d9b0', { glow: .9, id: 'lastwall' }); add(g, box(2.9, 2.5, .16, .05), stone, [WALL.x, FLOOR + 1.5, WALL.z + .06]); add(g, box(2.5, .5, .06, .02), pale, [WALL.x, FLOOR + .95, WALL.z + .15]); add(g, new T.TorusGeometry(.42, .035, 5, 30, PI * 1.6), cut, [WALL.x, FLOOR + 2.05, WALL.z + .17], [0, 0, .95]); for (const s of [-1, 1]) add(g, new T.SphereGeometry(.07, 8, 6), cut, [WALL.x + s * .15, FLOOR + 2.08, WALL.z + .17]); for (let i = 0; i < 11; i++) add(g, box(.09 + (i * 7 % 4) * .03, .05, .02, .004), cut, [WALL.x - 1 + i * .2, FLOOR + 1.42, WALL.z + .15]);
        add(g, box(BED.w, .45, BED.d, .05), shell(), [BED.x, FLOOR + .22, BED.z]); add(g, box(BED.w - .14, .06, BED.d - .14, .01), mat('#4d3a2c', { rough: 1 }), [BED.x, FLOOR + .46, BED.z]); bake(g);
        if (last || beyond) { const bed = group(root, [BED.x, FLOOR + .48, BED.z]); Object.keys(GROWS).forEach((p, i) => { const m = crop(GROWS[p][0]); m.position.set(-1.3 + i * .52, 0, (i % 2 - .5) * .22); m.rotation.y = i * 2; m.scale.setScalar(.8); bed.add(m); }); bake(bed); }
      }
      const BY_LIGHT = { sealed: 'The light brings out the writing around the edge: "Not before all of them are well." The door stays shut.' };
      const door = (id, title, text) => ({ text: 'Try the door', at: at[id], r: 1.9, on: () => id !== 'sealed' || !beyond && !last, run() { sound.play('locked', { at: at[id] }); here.feel(tried++ % 2 ? 'speechless' : 'confused', 2.6, .5); here.ui.tell(title, here.kit.has('light') && BY_LIGHT[id] || text, { sec: 7 }); } });
      return {
        sun: space.sun, targets, start: START[how] || START.pod, zoom: 3.7, far: 7000, reach: 3.6, sees: t => { const a = roomAt(t.x, t.z), b = here ? roomAt(here.body.x, here.body.z) : ''; return (t.room || a) === b; },
        settle() {}, save: () => ({ power, freed, beyond, ...toys.save() }), hold: toys.holding, leave: toys.leave, next: toys.next, toys,
        // A picture of an animal on any planet, for the workbench
        shot: id => shots(PLANETS.find(p => p.entries.some(e => e.id === id)).id, id), health: () => 1, waterAt: () => -99, ground: () => 'stone',
        uses(game) {
          here = game; const { ui } = game;
          return [
            { text: 'Use the star map', at: at.starmap, r: 2.1, on: () => true, run() { sound.play('confirm'); onMap(); } },
            { text: 'Read the archive', at: at.archive, r: 1.9, on: () => true, run() { game.closePanel(); archive.show(state(ui), game.news, game.store); ui.toggle('station', true); } },
            { text: 'Climb into the pod', at: at.droppod, r: 2.5, on: () => true, run() { sound.play('lid'); onMap(); } },
            { text: 'Use the workbench', only: 'workshop', at: bench, r: 2.4, on: () => true, run: game.workshop },
            ...domes.map((d, i) => ({ text: 'Lean in for a closer look', only: 'dome' + i, at: d, r: 2, on: () => true, run() { onDome(i); } })),
            { text: 'Open the sealed door', at: at.sealed, r: 2, on: () => last && !beyond, run() { beyond = true; sound.play('welldoor', { at: at.sealed, pitch: 1.2 }); game.feel('surprised', 3, 1); ui.tell('All of them are well', 'The writing goes out, one stroke at a time. Then the stone starts to sink into the deck.', { sec: 9 }); game.store(); } },
            { text: 'Read the wall', at: wallAt, only: 'wall', r: 2.3, on: () => beyond, run() { sound.play('reveal'); game.feel('neutral', 6, 1.2); game.me.lock = null; title(ENDING.title, ENDING.text); } },
            door('sealed', 'A sealed door', 'It doesn\'t move. There is writing around the edge, too faint for ERIS\'s scanner. Another kind of light might bring it out.'),
            door('cockpit', 'Locked'), ...toys.uses(game),
          ];
        },
        craft(u) { shop.craft(); if (u === 'light') reveal(); },
        goal({ ui, news, kit }) {
          if (!freed) return ui.log.has('cradle') ? ['The door is stuck halfway. Jump over it.', () => [stuck]] : ['Scan the charging cradle.', () => [at.cradle]];
          if (!landed(file)) return ['Choose a planet at the star map.', () => [at.starmap]]; if (last && !beyond) return ['The sealed door in the hall is ready to open.', () => [at.sealed]];
          if (kit.battery.stage > 1) return ['ERIS can recharge in the cradle, in the charging bay.', () => [at.cradle]];
          const [make] = kit.able(); if (make) return [`Ready to make at the workbench: ${UPGRADES[make].name.toLowerCase()}.`, () => [bench]];
          const fits = toys.left().find(toys.can); if (fits) return [`ERIS has a spare part that fits the ${FIXTURES[fits].name.toLowerCase()}.`, () => [toys.at[fits]]];
          const fresh = news.records(state(ui)).length; if (fresh > 0) return [`New in the archive: ${fresh} ${fresh === 1 ? 'record' : 'records'}.`, () => [at.archive]];
          // With every world well, what is left aboard is next
          if (now >= PLANETS.filter(p => p.open).length) {
            const todo = targets.filter(t => t.on !== false && !ui.log.has(t.id)), broken = toys.left(); if (todo.length) return [`Scan everything aboard: ${ui.log.size} of ${SHIP.length}.`, () => todo];
            if (broken.length) return [`Mend the ${broken.map(id => FIXTURES[id].name.toLowerCase()).join(broken.length > 2 ? ', ' : ' and ')}.`, () => broken.map(id => toys.at[id])];
          }
          return now >= PLANETS.filter(p => p.open).length ? ['Every world in reach has recovered. Their ecodomes are in the observatory.', () => domes] : ['Choose where to go next at the star map.', () => [at.starmap]];
        },
        // What a new player should do next, see guide.js
        lead({ ui }) { return !freed ? ui.log.has('cradle') ? { at: { x: stuck.x, y: FLOOR + 1.9, z: stuck.z }, by: 'jump' } : { at: at.cradle, by: 'scan' } : landed(file) ? null : { at: at.starmap, by: 'use' }; },
        meters: () => null,
        step(dt, { ui, body, feel, store }) {
          if (!freed && body.z > stuck.z + .5) { freed = true; stuck.off = true; sound.play('lid', { at: stuck }); feel('happy', 2.4, .3); store(); }
          if (power < now && (wait -= dt) < 0) { power = now; sound.play('windup'); feel('surprised', 2.6, .8); ui.tell('More of the ship is awake', `${WOKEN[Math.min(power, WOKEN.length - 1)]} It happened when ${PLANETS.filter((_, i) => healed[i]).at(-1).name} recovered.`, { sec: 10 }); store(); }
        },
        scenery(dt, { body, view, film, hand }) {
          slid = clamp(slid + (beyond ? dt / 3.6 : 0)); seal.off = slid > .8; stoneDoor.position.y = FLOOR - smooth(0, 1, slid) * 3.05; stoneDoor.visible = slid < 1; at.sealed.on = !beyond || !here?.ui.log.has('sealed'); if (last && !beyond) doorWriting().emissiveIntensity = 1.2 + Math.sin(clock * 2) * .6;
          clock += dt; shop.update(dt, clock, !!here?.kit.able().length); sound.listen(body.x, body.z, view.yaw); if (!film) rise = Math.min(1, rise + dt * .8);
          for (const id in level) { const want = full(id) ? 1 : STANDBY; level[id] += (want - level[id]) * (1 - Math.exp(-dt * 1.4)); const l = lamps[id], k = level[id]; l.emissive.copy(tone.copy(warm).lerp(cool, smooth(STANDBY, .9, k))); l.color.copy(l.emissive); l.emissiveIntensity = (.25 + .95 * k) * rise; }
          const rooms = Object.entries(ROOMS).filter(([, r]) => !r.low).map(([id, r]) => { const x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2; return { id, x, z, far: Math.hypot(Math.max(0, Math.abs(body.x - x) - (r.x1 - r.x0) / 2), Math.max(0, Math.abs(body.z - z) - (r.z1 - r.z0) / 2)) }; }).sort((a, b) => a.far - b.far).slice(0, 3);
          for (const l of lights) { const i = rooms.findIndex(r => r.id === l.userData.room); if (i >= 0) rooms.splice(i, 1); else l.userData.room = ''; }       // a light stays where it is while its room is close
          for (const l of lights) { if (!l.userData.room) { const r = rooms.shift(); l.userData.room = r.id; l.position.set(r.x, FLOOR + 2.7, r.z); l.intensity = 0; } const k = level[l.userData.room], want = (3 + 13 * k) * rise; l.intensity += (want - l.intensity) * (1 - Math.exp(-dt * 5)); l.color.copy(warm).lerp(cool, smooth(STANDBY, .9, k)); }
          map.holo.rotation.y = clock * .16; map.holo.position.y = 1.42 + Math.sin(clock * .9) * .02; for (const w of map.worlds) w.rotation.y = clock * .4;
          sunk = clamp(sunk + (freed ? dt / .7 : 0)); hatch.position.y = FLOOR + .72 - 1.4 - smooth(0, 1, sunk) * .85; hatch.visible = sunk < 1; space.sun.target.position.set(body.x, FLOOR, body.z); toys.update(dt, clock, { body, view, hand });
        },
        arrive: o => how === 'dock' ? dock(o) : wake(o), recharge: charge, cradle: at.cradle, rested: how === 'wake',       // rested: ERIS has been on the cradle until now
      };
      // Back from a planet: the pod comes in through the hatch, and ERIS walks down its ramp to where the player takes over
      function dock({ body, me, tall, pace }) {
        const { TOUCH, OPEN, DONE } = space.DOCK, WALK = 4.4, OUT = 6.6, END = 7.8, { x, z } = SPOTS.droppod, foot = x - RAMP.foot, rest = Math.hypot(body.x - foot, body.z - z), along = RAMP.foot + rest, turn = Math.atan2(body.x - foot, body.z - z), M = new T.Matrix4(), q = new T.Quaternion(), at = new T.Vector3(), look = new T.Vector3(), Y = new T.Vector3(0, 1, 0), to = new T.Quaternion(); let t = 0;
        const angle = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k, cue = makeCues([[.1, 'ignite', { gain: .6 }], [.4, 'clamps', { gain: .6 }], [TOUCH, 'touchdown'], [TOUCH + .1, 'clamps'], [OPEN, 'lid'], [OPEN + .4, 'chirp', 'happy'], ...[...Array(7)].map((_, i) => [WALK + .2 + i * .31, 'step', { ground: 'stone', hard: .7 }]), [DONE - .7, 'lid']]);
        const a = {
          over: false, act: 'sit', face: 'happy', crouch: 0, go: 0, dist: 0, hidden: true, x, y: FLOOR, z, yaw: -PI / 2, skip() { t = END; }, time: () => t,
          step(dt, clock) {
            t += dt; if (t < END) cue(t); const d = along * clamp((t - WALK) / (OUT - WALK)), on = Math.max(0, d - RAMP.foot) / rest; space.dock(t >= END ? 99 : t, clock);
            a.x = on > 0 ? lerp(foot, body.x, on) : x - d; a.z = lerp(z, body.z, on); a.y = FLOOR + .05 * (d < RAMP.foot) + RAMP.floor * clamp((RAMP.foot - d) / (RAMP.foot - RAMP.top)) - .2 * (1 - span(t, OPEN + .1, OPEN + .45)); if (d >= RAMP.foot) a.y = FLOOR; a.hidden = t < OPEN - .1; a.dist = d * pace;
            a.go = smooth(WALK, WALK + .2, t) * (1 - smooth(OUT - .2, OUT + .05, t)); a.act = a.go > .1 ? 'go' : t < OPEN + .15 ? 'sit' : 'rest'; a.face = t < END - .5 ? 'happy' : ''; a.yaw = angle(angle(-PI / 2, turn, smooth(RAMP.foot - .4, RAMP.foot + .4, d)), me.yaw, smooth(OUT, OUT + .5, t));
            if (t >= END) { a.over = true; a.x = body.x; a.y = body.y; a.z = body.z; a.yaw = me.yaw; } return !a.over;
          },
          film(clock) { if (a.over) return; const { cam } = here.view, k = smooth(OUT, END, t); at.copy(cam.position); to.copy(cam.quaternion); space.dock(t, clock, cam, a); cam.position.lerp(at, k); cam.quaternion.slerp(to, k).slerp(q.setFromRotationMatrix(M.lookAt(cam.position, look.set(a.x, FLOOR + 1, a.z), Y)), Math.min(1, 4 * k * (1 - k))); cam.updateMatrixWorld(); },       // looks at ERIS on the way to the player's camera
        };
        return a;
      }
      // Filling up the battery: ERIS walks to the cradle, hops on, sits until it is full and hops down again to where it stands after waking up. onFill(k): 0 to 1
      function charge({ body, me, view, tall, pace, onFill }) {
        const { x, z } = SPOTS.cradle, x0 = body.x, z0 = body.z, yaw0 = me.yaw, { wake: to } = START, { hop, from: spot, walk: far, way, face } = mount(x0 - x, z0 - z), still = hop && !far, GO = .1 + .15 * Math.abs(Math.atan2(Math.sin(way - yaw0), Math.cos(way - yaw0))), WALK = GO + far / 2.6 + still * .2, ON = WALK + hop * .5, SIT = ON + .6, FILL = SIT + .3, FULL = FILL + 1.6, UP = FULL + .3, HOP = UP + 1.1, OUT = HOP + .65, END = OUT + .9;
        const eye = new T.Vector3(), look = new T.Vector3(), q = new T.Vector3(), M = new T.Matrix4(), Y = new T.Vector3(0, 1, 0), angle = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k; let t = 0; Object.assign(body, { x: to.x, z: to.z, y: FLOOR, vx: 0, vy: 0, vz: 0, grounded: true }); me.yaw = to.yaw; view.yaw = to.aim;
        const cue = makeCues([...[...Array(Math.floor(far / 2.6 / .29))].map((_, i) => [GO + .1 + i * .29, 'step', { ground: 'stone', hard: .7 }]), ...(hop ? [[WALK, 'jump'], [ON, 'land', { ground: 'stone', hard: .5 }]] : []), [SIT, 'servo'], [FILL - .1, 'recharge'], [FULL, 'chirp', 'happy'], [UP, 'servo'], [HOP, 'jump'], [OUT, 'land', { ground: 'stone', hard: .7 }]]);
        const a = {
          charging: true, over: false, act: 'rest', face: '', crouch: 0, go: 0, dist: 0, hidden: false, x: x0, y: FLOOR, z: z0, yaw: yaw0, skip() { t = END; }, time: () => t,
          step(dt) {
            t += dt; if (t < END) cue(t); onFill(span(t, FILL, FULL)); const w = far ? clamp((t - GO) / (WALK - GO)) : 1, up = hop ? clamp((t - WALK) / (ON - WALK)) : +(t >= WALK), dip = (from, to) => span(t, from - .2, from) * (1 - span(t, from, from + .1)) * .13 + (t < to ? 0 : Math.max(0, .15 * (1 - (t - to) * 3))), j = clamp((t - HOP) / (OUT - HOP)), air = k => k > 0 && k < 1 && (k < .5 ? 'jump' : 'fall');
            a.x = t < WALK ? lerp(x0, x + spot.x, w) : t < HOP ? lerp(x + spot.x, x, up) : lerp(x, to.x, j); a.z = t < WALK ? lerp(z0, z + spot.z, w) : t < HOP ? lerp(z + spot.z, z, up) : lerp(z, to.z, j); a.y = Math.max(FLOOR + .18 * up * (1 - j) + Math.sin(up * PI) * .3 + Math.sin(j * PI) * .35, Math.hypot(a.x - x, a.z - z) < .85 ? FLOOR + .16 : FLOOR);
            a.go = far ? smooth(GO, GO + .15, t) * (1 - (hop ? smooth(WALK, WALK + .12, t) : smooth(WALK - .15, WALK, t))) : 0; a.dist = w * far * pace; a.act = air(up) || air(j) || (a.go > .1 ? 'go' : t > SIT && t < UP ? 'sit' : 'rest'); a.pose = t > UP && t < HOP - .02 ? rising(t - UP) : undefined; a.still = t > SIT && t < UP;
            a.yaw = angle(angle(angle(yaw0, way, smooth(0, GO + .1, t)), face, smooth(WALK - .2, WALK + .05, t)), 0, smooth(ON, SIT, t)); a.face = t < SIT ? 'neutral' : t < FULL ? 'speechless' : 'happy'; a.crouch = dip(HOP, OUT) + (still ? dip(WALK, ON) : hop ? Math.max(0, .15 * (1 - (t - ON) * 3)) * (t >= ON) : 0);
            if (t >= END) { a.over = true; a.x = body.x; a.y = body.y; a.z = body.z; a.yaw = me.yaw; } return !a.over;
          },
          film() {
            if (a.over) return; const { cam } = here.view, k = smooth(HOP + .3, END, t), s = tall ? 1.2 : 1; eye.set(x + 1.5 * s, FLOOR + 1.5, z + 3.3 * s); look.set(x, FLOOR + .85, z + .3);
            // Then round ERIS's side to where play goes on
            if (k > 0) { const p = cam.position, from = Math.atan2(eye.x - to.x, eye.z - to.z), yaw = angle(from, Math.atan2(p.x - to.x, p.z - to.z), k), away = lerp(Math.hypot(eye.x - to.x, eye.z - to.z), Math.hypot(p.x - to.x, p.z - to.z), k); eye.set(to.x + Math.sin(yaw) * away, lerp(eye.y, p.y, k), to.z + Math.cos(yaw) * away); look.lerp(q.set(to.x, FLOOR + 1.12, to.z), smooth(0, .35, k)); }
            cam.position.copy(eye); cam.quaternion.setFromRotationMatrix(M.lookAt(eye, look, Y)); cam.updateMatrixWorld();
          },
        };
        return a;
      }
      // Waking up: the lights come on, ERIS opens its eyes, stands and hops down from the cradle
      function wake({ body, me, tall }) {
        const UP = 3, HOP = 4.1, OUT = 4.75, END = 6.4, { x, z } = SPOTS.cradle, eye = new T.Vector3(), look = new T.Vector3(), q = new T.Vector3(), M = new T.Matrix4(), Y = new T.Vector3(0, 1, 0); let t = 0;
        const cue = makeCues([[.5, 'windup'], [1.7, 'chirp', 'neutral'], [UP, 'servo'], [UP + .4, 'chirp', 'happy'], [HOP, 'jump'], [OUT, 'land', { ground: 'stone', hard: .7 }]]);
        const a = {
          over: false, act: 'sit', face: 'speechless', crouch: 0, hidden: false, x, y: FLOOR + .18, z, yaw: 0, skip() { t = END; }, time: () => t,
          step(dt) {
            t += dt; if (t < END) cue(t); rise = t > END ? 1 : t < .5 ? 0 : Math.min(1, span(t, .5, .62) * .4 * (t < .8 || t > 1 ? 1 : .3) + span(t, 1.1, 2.6)); const j = clamp((t - HOP) / (OUT - HOP));
            a.act = t < UP ? 'sit' : j > 0 && j < 1 ? j < .5 ? 'jump' : 'fall' : 'rest'; a.pose = t > UP && t < HOP - .02 ? rising(t - UP) : undefined; a.still = t < 1.7; a.face = t < 1.7 ? 'speechless' : t < UP + .3 ? 'surprised' : t < END - .4 ? 'happy' : ''; a.z = lerp(z, body.z, j); a.y = lerp(FLOOR + .18, FLOOR, j) + Math.sin(j * PI) * .35; a.x = x; a.crouch = span(t, HOP - .25, HOP) * .13 * (t < HOP) + Math.max(0, .15 * (1 - (t - OUT) * 3)) * (j >= 1);
            if (t >= END) { a.over = true; a.x = body.x; a.y = body.y; a.z = body.z; a.yaw = me.yaw; } return !a.over;
          },
          film() {
            if (a.over) return; const { cam } = here.view, k = smooth(OUT + .2, END, t), far = lerp(tall ? 1.9 : 1.75, tall ? 3.6 : 3, smooth(1.6, UP + .6, t)) + 2 * clamp((t - HOP) / .8), turn = .42 - smooth(0, UP, t) * .2;
            look.set(a.x, FLOOR + lerp(.72, 1.05, smooth(UP, UP + .6, t)), lerp(z, body.z, clamp((t - HOP) / .8) * .6)); eye.set(x + Math.sin(turn) * far, FLOOR + 1.12, z + Math.cos(turn) * far);
            // Then round ERIS's side to where play starts, in an arc that comes a little closer on the way, to stay clear of the workbench
            if (k > 0) { const { x: bx, z: bz } = body, p = cam.position, from = Math.atan2(eye.x - bx, eye.z - bz), to = Math.atan2(p.x - bx, p.z - bz), yaw = lerp(from, to < from ? to + 2 * PI : to, k), away = lerp(Math.hypot(eye.x - bx, eye.z - bz), Math.hypot(p.x - bx, p.z - bz), k) - Math.sin(k * PI) * 1.1; eye.set(bx + Math.sin(yaw) * away, lerp(eye.y, p.y, k), bz + Math.cos(yaw) * away); look.lerp(q.set(bx, FLOOR + 1.12, bz), k); }
            cam.position.copy(eye); cam.quaternion.setFromRotationMatrix(M.lookAt(eye, look, Y)); cam.updateMatrixWorld();
          },
        };
        return a;
      }
    },
  };
}
