// Plays one planet: walking, aiming, scanning, using things, meeting animals, messages and saving. What is on the planet
// comes from the planet itself, such as meadow.js, night/forest.js coast/coast.js or ice/ice.js,
// or ship/ship.js, which is the ship and has no base:
//   { id, entries, treats, land, look, modelOf, dome, portraits, gauges, reach, size, words, build(env) }
// build() sets up the scene and returns { sun, pod, works, targets, life, uses(game), step(dt, game), scenery(dt, game), goal(game),
// lead(game), meters(game), health(), waterAt(x, z), ground(x, z), settle(), save(), onFriend(animal), onSkin(skin), hush(body), sky, nature }. The last five are optional:
// goal() is the line in the goal box, or [line, places()]: what ERIS points at when the player asks for the way, which is whatever that line still takes.
// nature turns on weather, visiting animals and replanting, which come from nature/worlds.js: { alive(x, z), share(layer, x, z) }, see nature/nature.js.
// hush is how far the music steps back where ERIS stands (0 to 1), and sky is the planet's clock. The music itself is in music/scores.js, under the planet's id.
// The ship also sets `hub` and `scene`, and its build() returns start, zoom, far, sees(target) and arrive().
import * as T from 'three';
import ERIS from './eris.js';
import { clamp, smooth } from './level.js';
import { enter, heightAt } from './land.js';
import { makeLimbs } from './limbs.js';
import { EMOTES, HELD, MEET, MOVES, against, dangle, glide as gliding, idle, moveOf, swim, wade } from './moves.js';
import { floorAt, makeBody, stepBody, wallAhead } from './physics.js';
import { buildDust } from './world.js';
import { buildDome } from './dome.js';
import { drawPortraits, makePortraits } from './portraits.js';
import { makeCamera } from './camera.js';
import { makeWaymarks } from './waymarks.js';
import { makeEyes } from './eyes.js';
import { keep, makeVeil } from './veil.js';
import { device } from './device.js';
import { makeInput } from './input.js';
import { PLANETS, byId } from './entries.js';
import { makePals } from './pals.js';
import { makeUI } from './ui.js';
import { landed } from './save.js';
import { complete, shipOf } from './complete.js';
import { makeNews } from './news.js';
import { learning, nearest, place } from './guide.js';
import { makeNotes } from './notes.js';
import { evidence, makeLessons } from './lessons.js';
import { nextPart } from './station/parts.js';
import { makeArrival } from './arrive.js';
import { makeTrip } from './trip.js';
import { sound } from './sound.js';
import { skyAt } from './clock.js';
import { HYBRIDS, RARES, signs } from './station/climate.js';
import { CROPS, HELPERS, ITEMS, UPGRADES, cropsOf, grows, makeKit, makeStation } from './station/rules.js';
import { buildStation, wearEmitter, wearDive, wearGlider, wearGrips, wearHeat } from './station/models.js';
import { wearLight } from './hollow/view.js';
import { makePanel } from './station/panel.js';
import { makeField } from './bay/field.js';
import { SKILL, makeBay } from './bay/rules.js';
import { GIFT } from './bay/hurts.js';
import { toTable } from './station/places.js';
import { makeCareView } from './bay/care-view.js';
import { makeTuneView } from './tune-view.js';
import { met, titleOf } from './bay/gear.js';
import { STUDIES, TOPICS } from './bay/studies.js';
import { buildNature } from './nature/nature.js';
import { buildSpots } from './garden/view.js';
import { owed, setMended } from './mend/rules.js';
import { seedsLeft } from './hollow/rules.js';
import { PONDS } from './level.js';
import { LENS, beamTo, buried, covered, inRange, tooDeep } from './sight.js';
import { makePicker, makeRing } from './pick.js';
import { HARD, fallHarm, makeSoak, makeTemper } from './battery.js';
import { makeHurt } from './hurt.js';
import { makeCharge } from './charge.js';

const WALK = 1.5, SPRINT = 4.6, $ = s => document.querySelector(s);
const READY = .6, SCAN = 1.7, SHOW = 2.6, ARM = .46;                                             // seconds until the scanner is out, until a scan ends, and for pointing. ARM: how far from a wall ERIS stands to work on it, in metres

// breathe() lets the screen redraw between building steps. onScene() hands ERIS over from orbit. onLeave(away) goes back to the ship: away(done) first plays the way off the planet, and is missing when there is nothing to play. film: false goes straight to playing. onDown() goes back to the ship after the battery ran out. onFilm() shows Skip for a scene in the middle of playing, and onReady() takes it away again.
export async function play(planet, { gl, eris, canvas, pad, saves, slot, film, breathe, onReady, onFilm, onLeave, onDown, onScene, onMap }) {
  enter(planet.land); const { id: here, entries: ENTRIES, reach: REACH, hub } = planet, BASE = planet.land.base, SIZE = { greenhouse: [1.5, 1, 1], bay: [1.5, 1, 1], pod: [1.2, 1.2, 1], tablet: [.5, .5, .6], ...planet.size };
  const file = saves.read(slot) || { played: 0, skin: 'silver' }, saved = file[here] || {}, first = !hub && !landed(file, here);
  const scene = planet.scene || new T.Scene(), at = await planet.build({ scene, eris, saved, file, breathe }), { life, targets, works } = at, dust = buildDust(scene), garden = hub ? null : buildDome(scene, { ...planet.dome, modelOf: planet.modelOf }), view = makeCamera(), veil = makeVeil(), nearer = parseFloat(saves.get('eris.zoom')); if (nearer >= 0 && nearer <= 1) view.zoom = nearer; view.peek = 0; view.enter(saves.get('eris.eyes') === 'on'); await breathe();
  const home = [BASE.x - 2.6, BASE.z + 4.6], spot = hub ? [at.start.x, at.start.z] : first || file.aboard ? home : [saved.x, saved.z], body = makeBody(...spot), kit = makeKit(file.kit); for (const [item, n] of Object.entries(owed(file))) kit.gain(item, n); kit.bag.sedge = seedsLeft(file.meadow?.hollow, PONDS.map(p => p.id)); if (hub) setMended(file);
  let played = file.played; const news = makeNews(file), tipped = id => !!saves.get(`eris.${id}`), notes = makeNotes(file, tipped);
  const nature = at.nature ? buildNature(planet, at, { scene, saved: saved.nature, kit, played: () => played, few: matchMedia('(pointer: coarse)').matches }) : null; if (nature) targets.push(...nature.targets); const rings = at.nature ? buildSpots(planet, at, { scene, saved: saved.rings, kit, played: () => played, modelOf: planet.modelOf }) : null; if (rings) targets.push(...rings.targets); await breathe();
  onScene(scene);
  let dived = false, since = -9, gone = false, ready = false, arrival = null;
  let wings = null; const fit = () => { body.climber = kit.has('grips'); body.glider = kit.has('glider') && !hub; if (kit.has('glider')) wings = wearGlider(eris); if (body.climber) wearGrips(eris); if (kit.has('emitter')) wearEmitter(eris); if (kit.has('light')) wearLight(eris); if (kit.has('heat')) wearHeat(eris); body.diver = kit.has('dive') && !hub; body.dares = !hub; if (kit.has('dive')) wearDive(eris); keep(eris.root); }; fit();
  const tied = () => !!at.hold?.() || !!care?.open || !!tunes?.open; let care = null, tunes = null;       // something keeps ERIS where it is for a moment: the planet, a hurt animal that it is treating, or a door that it plays a tune to
  const picture = makePortraits(gl, planet.modelOf, planet.portraits), ui = makeUI({ notes, onWave: () => lessons.dismiss(), onPart: () => { const p = !arrival && !tied() && spare && nearest(spare.places(), body); if (p) { game.pointAt(p); partWay(); } }, mask: eris.mask, entries: ENTRIES, treats: planet.treats, onMap, here, kit, progress: () => hub ? saves.read(slot) : { [here]: standing() }, gauges: planet.gauges, store: saves, saves, onSave: n => { store(); return saves.copy(slot, n); }, skin: file.skin, onSkin: n => { eris.setSkin(n); at.onSkin?.(ERIS.skins[n]); if (ready) store(); }, zoom: view.zoom, onZoom: k => { const was = view.eyes; view.zoom = k; if (was) ui.showEyes(false); }, onEyes: on => view.enter(on), onToggle: open => { if (open) input.release(); else if (!tied()) input.resume(); }, onReset: () => { if (arrival) return; gone = true; saves.write(slot, { ...file, played, skin: ui.state.skin, at: here, aboard: false, kit: kit.save(), news: (news.forget(here), news.save()), notes: (notes.forget(here), notes.save()), [here]: {} }); onLeave(); }, onLeave: leave, portrait: picture, isNew: id => news.has(here, id), onOpen: id => { if (news.open(here, id)) store(); }, onClear: () => { news.forget(here); store(); }, onPoint: () => { if (!arrival && !tied()) askWay(); } });
  const input = makeInput(canvas, { stick: $('#stick'), knob: $('#stick i'), jump: $('#jump'), use: $('#use'), scan: $('#scan'), onTap: tapAt, onAuto: () => { if (arrival) return; ui.setAuto(!ui.state.auto); sound.play('tap'); ui.tell(`Auto-target ${ui.state.auto ? 'on' : 'off'}`, ui.state.auto ? 'ERIS picks the nearest thing to scan or use.' : device.kind === 'pad' ? 'Put the ring on something to scan or use it. {target} keeps it as the target, and {prev} and {next} pick one.' : 'Click something to target it, or press {next}.', { keep: false, sec: 3 }); },
    // Escape closes what is open, and opens the menu when nothing is. A button for closing only closes: a message first, and then the target.
    onMenu: (on, only) => { if (arrival || at.leave?.() || care?.leave() || tunes?.leave()) return; if (on === false && !ui.state.open) { if (ui.telling) ui.dismiss(); else if (only) me.lock = null; else ui.toggle('menu', true); } else ui.toggle(on === false ? '' : 'menu', on); }, onNext: d => at.next?.() || care?.next(d) || tunes?.next(d) || nextTarget(d), onPoint: () => { if (arrival || ui.state.open || tied()) return; const p = me.act?.kind === 'point' && spare && nearest(spare.places(), body); if (p) { game.pointAt(p); partWay(); } else askWay(); }, onTarget: () => { if (arrival || ui.state.open || tied() || !free()) return; if (!me.soft || me.soft === me.lock) tapAt(W / 2, H / 2, slack()); else { sound.play('lock'); me.lock = me.soft; } }, onEyes: () => { if (arrival || ui.state.open || tied()) return; view.enter(!view.eyes); seen(); }, pad, onWalk: on => { if (arrival || ui.state.open || tied()) return false; if (!ui.telling) ui.tell(on ? 'Walking' : 'Running', on ? '{walk} goes back to running.' : '', { keep: false, sec: 2 }); return true; }, onLog: () => arrival || tied() && (hub || care?.open || tunes?.open) || ui.toggle('log'), onTouch: ui.touch });
  at.sun.shadow.map?.dispose(); at.sun.shadow.map = null; at.sun.shadow.mapSize.setScalar(ui.state.touch ? 1024 : 2048);
  for (const id of Array.isArray(saved.log) ? saved.log : []) if (ENTRIES.some(e => e.id === id)) ui.learn(id, true);

  // Open on ERIS's face, with the planet's best view behind
  const me = { yaw: at.start?.yaw ?? .2, phase: 0, lag: 0, crouch: 0, dip: 0, air: 0, still: 0, walked: 0, go: 0, foot: 0, wings: 0, bank: 0, swim: 0, stroke: 0, mood: '', moodFor: 0, deployed: hub || saved.deployed ? 1 : 0, act: null, target: null, lock: null, soft: null, poke: false, pulse: -1, health: 0, emote: null, next: null, fidget: 7, last: '', turn: 0 };
  let clock = 0, W = 0, H = 0, sinceSave = 0, glide = null, done = null;
  view.yaw = hub ? at.start.aim ?? me.yaw + Math.PI : innerWidth < innerHeight ? -.26 : -.06; if (hub) { view.usual = at.zoom; view.cam.far = at.far; } else if (me.deployed) { works.settle(); garden.settle(ui.log); } at.settle();

  // Through ERIS's eyes: see eyes.js
  const eyes = makeEyes(eris); function seen() { ui.showEyes(view.eyes); if (view.eyes && notes.tip('eyes')) ui.tell('Through ERIS\'s eyes', 'Zoom in further to see faraway things up close. Zoom out to step back.', { keep: false, sec: 7 }); }

  function size(w, h) { W = w; H = h; view.size(w, h); }
  const ground = (x, z) => {      // ground height under a foot, in ERIS's own space
    const c = Math.cos(me.yaw), s = Math.sin(me.yaw), g = body.grip;
    if (g?.climb || g?.mount) { const past = (g.x - body.x - x * c - z * s) * g.nx + (g.z - body.z + x * s - z * c) * g.nz; return Math.max(0, g.top - body.y) * smooth(-.12, .02, past); }       // lift feet over the edge
    if (me.air > .02) return 0;
    return clamp(floorAt(body.x + x * c + z * s, body.z - x * s + z * c, body.y) - body.y - me.lag, -.22, .3);
  };
  // Hands and feet on a wall or an edge, for eris.update()
  const limbs = makeLimbs();
  const rising = g => g.climb || (g.mount ? 1 - g.mount : 0);       // how far over the edge ERIS is: 1 is up there. Swinging down goes the other way
  function hold(g, dt) {
    const over = rising(g), y = body.y + me.lag, l = limbs.step(body, y, dt), c = Math.cos(me.yaw), s = Math.sin(me.yaw), [right, left, footR, footL] = l.spots.map(p => { const x = p.x - body.x, z = p.z - body.z; return [x * c - z * s, p.y - y, x * s + z * c]; });
    if (l.landed && g.t > .3 && (me.took ?? -9) < clock - .3) { me.took = clock; sound.play('grab', { gain: g.wall ? .45 : .3, pitch: .95 + Math.random() * .2 }); }
    return { at: [right, left], k: over ? 1 - smooth(.6, .9, over) : g.from && g.wall ? 1 : smooth(0, .09, g.t), feet: [footR, footL], step: smooth(0, .2, g.t) * (1 - smooth(0, .4, over)), wall: l.feet, sway: l.sway, up: l.up, side: l.side, leap: l.leap };
  }
  // --- The battery. It is full whenever ERIS wakes up in the cradle, and nothing takes from it aboard. See battery.js.
  const { battery } = kit, temper = makeTemper(), joints = makeSoak(), hurt = makeHurt(scene, eris); if (at.rested) battery.fill(); let under = 0, beeped = battery.stage > 2, sting = 0;
  // Takes n from the battery. hard: all at once, so ERIS starts. Anything else is a slow drain, which only tingles now and then: every: seconds between that
  function harm(n, { hard = false, every = 1.1 } = {}) {
    if (hub || !(n > 0) || arrival || me.down || tied() || body.carry) return; battery.drain(n); ui.sting(hard);
    if (hard || clock > sting) { sting = clock + every; sound.play('hurt', { gain: hard ? 1 : .5 }); if (hard) { feel('surprised', 1.4, .05); if (!body.swimming) hurt.burst(8); } }
    if (battery.empty) return shutdown();
    if (battery.stage > 2 && !beeped) { beeped = true; sound.play('lowpower', { wait: .5 }); if (!ui.telling) ui.tell('Battery low', me.deployed ? 'ERIS can recharge in the pod at the base.' : 'ERIS can recharge in the pod, once the base is set up.', { keep: false, sec: 6 }); }
    else if (!under && notes.tip('battery')) { ui.tell('Careful', 'That took some of the battery. It never runs down by itself, only when something hurts ERIS. The pod at the base fills it up again, and so does the cradle on the ship.', { learn: 'battery', sec: 9 }); }
  }
  // Empty. ERIS stops where it is, and everything found so far is kept.
  function shutdown() {
    ui.toggle('', false); ui.quiet(); input.rest(true); for (const l of ['scan', 'gliding']) sound.loop(l, 0); me.act = me.target = me.lock = me.emote = me.next = null; me.pulse = -1; me.down = 1e-6; Object.assign(body, { grip: null, gliding: false }); field?.drop(); sound.play('shutdown'); hurt.burst(12); document.body.classList.add('film');
  }
  const OFF = 3.3, REST = { x: 0, y: 0, power: 0, look: [0, 0], zoom: 0, jump: false, hold: false, use: false, scan: false };       // OFF: seconds from shutting down until the screen is dark
  // Into the pod at the base, or the cradle on the ship, until the battery is full. It is a short scene with a Skip button, like the others.
  function recharge() {
    input.release(); notes.tip('charge'); const from = battery.left; me.act = me.target = me.lock = me.emote = me.next = null; wings?.(0); const how = { pod: at.pod, works, body, me, view, cam: view.cam, tall: W / H < .8, pace: eris.pace(0), onFill(k) { battery.fill(Math.max(0, from + (battery.most - from) * k - battery.left)); ui.power(battery, 0); hurt.update(1 / 60, battery, true); if (k === 1) beeped = false; } };
    if (!hub) { Object.assign(body, { x: home[0], z: home[1], y: heightAt(...home), vx: 0, vy: 0, vz: 0, grip: null, gliding: false, grounded: true }); me.yaw = view.yaw = Math.PI * .1; }       // it comes out facing the camera
    document.body.classList.add('film', 'charging'); arrival = hub ? at.recharge(how) : makeCharge(how); onFilm();
  }
  const steady = () => body.carry ? body.carry.to : planet.land.fall && !body.grounded ? body.safe : body;       // never save a spot in mid-air
  // What the compass marks. Asking for the way, or tapping the line for a tool's part, marks that too.
  const way = hub ? null : makeWaymarks({ places: planet.marks, saved: saved.marks, base: () => me.deployed ? BASE : null, hurt: () => !me.deployed ? [] : field.nursed.about().filter(a => a.c.stage === 'wild' && !a.well && a.on).map(a => ({ id: `${a.key}-${a.trouble.id}`, name: `Hurt ${byId[a.id].name.toLowerCase()}`, at: a })) });
  const askWay = () => { me.ask = clock + 1.5; way?.ask(() => goal()[1]?.(), clock); };
  const partWay = () => way?.ask(() => spare?.places(), clock);
  const store = () => { if (!gone && !arrival) saves.write(slot, { ...file, played, skin: ui.state.skin, at: hub ? file.at : here, aboard: !!hub, kit: kit.save(), news: news.save(), notes: notes.save(), [here]: hub ? { ...at.save(), planter: planter.save(), log: [...ui.log] } : { ...at.save(), nature: nature?.save(), rings: rings?.save(), station: station.save(), bay: bay.save(), marks: way.save(), log: [...ui.log], deployed: me.deployed, ...pals.save(), x: steady().x, z: steady().z } }); };
  const feel = (mood, sec, wait = .3) => { me.mood = mood; me.moodFor = sec; sound.chirp(mood, wait); };       // wait: seconds before ERIS says something about it
  // Something ERIS does with its whole body, once it stands still and has its hands free: see EMOTES in moves.js
  function emote(name, wait = 0) { me.next = { name, from: clock + wait, until: clock + wait + 4 }; }
  // What is underfoot
  const underfoot = wet => wet ? 'water' : body.y > heightAt(body.x, body.z) + .06 ? 'stone' : at.ground(body.x, body.z);
  const near = (p, r) => Math.hypot(p.x - body.x, p.z - body.z) < r;

  const pals = hub ? { useOf: () => null, update() {} } : makePals({ life: nature ? { all: [...life.all, ...nature.animals] } : life, eris, ui, scene, modelOf: planet.modelOf, saved, kit, body, stage: () => field?.stage, onFriend(a) { const more = at.onFriend?.(a); if (saves.get('eris.heart')) return more; saves.set('eris.heart', 'seen'); return [more, 'Friends show a small heart when ERIS targets them, and wild animals don\'t.'].filter(Boolean).join(' '); } });       // no animals aboard
  // 100%: healed, everything scanned, the old machine mended, and every animal that can be befriended is a friend. On the ship: everything scanned, and the old fixtures mended. Said once, as soon as nothing else is going on.
  const standing = () => ({ ...at.save(), log: [...ui.log], ...pals.save?.(), ...(bay && { bay: bay.save() }) });       // the bay knows which hurt animals are well, and two of those count as friends
  const full = save => hub ? shipOf(save).done : complete(save, here); let whole = full(file), look = 0;
  function crown(dt) {
    if (whole || (look -= dt) > 0) return; look = 1; if (ui.telling || ui.state.open || me.act || hub && holding() || ui.log.size < ENTRIES.length || !hub && pals.wild().length || !full({ [here]: standing() })) return;
    whole = true; sound.play('complete'); feel('love', 5, .8); emote('cheer', .3); if (hub) ui.tell('The ship is at 100%', planet.words.whole, { sec: 12 }); else ui.tell(`${world.name} is at 100%`, `It is healed, the log is complete, the old ${at.mend.name} is running again, and every animal that can make friends with ERIS has done so.`, { sec: 12 }); store();
  }
  // --- The field station
  const station = hub ? null : makeStation(kit, () => played, saved.station, cropsOf(ENTRIES), here), planter = hub ? makeStation(kit, () => played, saved.planter, undefined, here, 1) : null, crops = cropsOf(ENTRIES), bay = hub ? null : makeBay({ here, kit, now: () => played, helpers: ENTRIES.map(e => e.id).filter(id => SKILL[id]), saved: saved.bay, places: () => field?.where() || [], healed: () => !!PLANETS.find(p => p.id === here)?.healed?.(at.save()), living: id => [...life.all, ...(nature?.animals || [])].some(a => a.id === id && (a.on || a.friend)) }), post = hub ? null : buildStation(scene, { modelOf: planet.modelOf, wears: kit.wears, station, friends: pals.kinds, planet: here, den: bay, body }); if (me.deployed) post?.settle(); if (post) targets.push(...post.targets);
  // Could ERIS see it from where it stands, whichever way it looks?
  const inSight = t => { const eye = { x: body.x, y: body.y + 1.35, z: body.z }; return !buried(eye, t) && !covered(eye, t, t, SIZE[t.id]?.[0]); };
  // The partner, what it finds, and the patient
  const field = hub ? null : makeField(scene, { wild: t => ['wild', 'hurt'].includes(pals.bond(t)), bay, kit, at, modelOf: planet.modelOf, targets, animals: [...life.all, ...(nature?.animals || []), ...(at.critters || [])], sees: t => onScreen(t) && !hidden(t), sight: inSight, busy: a => life.guard === a || !!a.onto, crops, body, eris, reach: REACH, shows: () => !!me.deployed && post.open(), dust }), holding = () => !!at.holding?.() || !!field?.holding();
  if (field) {
    pals.nurse(field.nursed.actors); field.nursed.actors[1].where = () => bay.aboard && bay.case.key === 'patient' ? post.at.bay : null;
    care = makeCareView(scene, { eris, body, shut: field.shut, wet: field.wet, table: () => post.table() }); tunes = makeTuneView({ body, sing: () => { me.act = null; } }); planet.unload = () => { care.hud.remove(); tunes.hud.remove(); };
  }
  // ERIS treats a hurt animal by hand, on the spot or on the table in the bay
  function tend(a) { ui.quiet(); ui.toggle('station', false); me.act = me.target = me.lock = me.emote = me.next = null; care.start(a, treated); }
  function treated(a) {
    const { trouble } = a, what = byId[a.id].name; if (trouble.bay) { bay.tend(); store(); game.closePanel(); panel.show('bay'); return ui.toggle('station', true); }
    const c = field.nursed.nurse(a); if (c) healed(c, trouble.better, what);
  }
  // It is well. The first two stay around as friends, and of the others one of their kind becomes a friend, if there still is a wild one.
  let thanks = null;
  function healed(c, text, what) {
    const { animal: id } = c.trouble, low = what.toLowerCase(), fixed = c.key !== 'turn', more = fixed ? null : pals.adopt(id); feel('love', 4, .3); emote('cheer', .6);
    ui.tell(`The ${low} is well`, [text, fixed ? 'It stays around here, and is a friend now.' : more === null ? '' : `This ${low} is a friend now.`, more].filter(Boolean).join(' '), { id: ui.log.has(id) ? id : undefined, sec: 10 }); if (!fixed && Math.random() < GIFT) thanks = { sec: 14, low }; store();
  }
  // Now and then one of them comes back with something
  function thank(dt) {
    if (!thanks || (thanks.sec -= dt) > 0 || ui.telling || ui.state.open || me.act || tied()) return; const lot = [[`rare_${here}`, 1], [`start_${crops[0]}`, 3], [`start_${crops[1]}`, 3], ...crops.map(k => [CROPS[k].gives, 3])], [item, n] = lot[Math.floor(Math.random() * lot.length)]; kit.gain(item, n); sound.play('pop'); feel('love', 2.6, .2);
    ui.tell('Something for ERIS', `The ${thanks.low} came by again and put something down: ${n} ${ITEMS[item].name[0].toLowerCase()}${ITEMS[item].name.slice(1)}.`, { sec: 7 }); thanks = null; store();
  }
  if (bay) ui.setStudies(id => STUDIES[id] ? TOPICS.map((t, i) => [t, bay.seen(id, i) ? STUDIES[id][i] : '']) : null);
  // Something from another planet turns up on the ship: it goes in that planet's log. Returns whether it is new.
  function jot(id) { const p = PLANETS.find(p => p.entries.some(e => e.id === id)), part = file[p.id], log = Array.isArray(part?.log) ? part.log : []; if (log.includes(id)) return false; file[p.id] = { ...part, log: [...log, id] }; news.add(p.id, id); return true; }
  const panel = makePanel($('#station'), { kit, station: station || planter, bay, friends: hub ? () => met(file) : pals.kinds, seen: id => hub ? PLANETS.some(p => file[p.id]?.log?.includes?.(id)) : ui.log.has(id), portrait: hub ? at.shot : picture,
    onGear(id) { feel('love', 3, .3); at.craft?.(id); ui.tell(titleOf(id), `The ${HELPERS[id].name.toLowerCase()} wears it from now on, in the wildlife bay and out with ERIS.`, { kind: 'New gear', sec: 6 }); },
    onCell() { feel('love', 3, .3); ui.tell('One more bar', `ERIS\'s battery has ${battery.bars} bars now.`, { keep: false, kind: 'New upgrade', sec: 6 }); }, store: () => store(), onCare() { const a = field.nursed.patient; if (a) tend(a); }, onFree(p, c) { ui.toggle('station', false); field.nursed.release(c); healed(c, p.free, p.name); }, onCraft(u) { fit(); at.craft?.(u); ui.toggle('station', false); sound.play('complete'); feel('love', 4, 1.6); emote('fitted', .3); ui.tell(UPGRADES[u].name, UPGRADES[u].made, { kind: 'New upgrade', sec: 10 }); },
    // Two plants are crossed: the screen makes way, so that the carriage can be seen at work
    onCross({ a, b, makes }) { ui.toggle('station', false); sound.play('servo'); post.green.cross(a, b, () => { sound.play('sprout'); sound.play('goal', { wait: .3 }); feel('love', 3, .5); ui.tell('Something new', `A ${HYBRIDS[makes].name.toLowerCase()} is coming up in the empty bed. It ${HYBRIDS[makes].job[0].toLowerCase()}${HYBRIDS[makes].job.slice(1)}`, { sec: 10 }); }); },
    // A rare plant is only there once, so it goes in the log even when nobody scanned it
    onTake(plant) {
      if (!RARES[plant] && !HYBRIDS[plant]) return; const e = byId[plant], fresh = hub ? jot(plant) : ui.learn(plant), kind = `${e.kind}${fresh ? ', new' : ''}`; if (fresh && !hub) news.add(here, plant);
      if (HYBRIDS[plant]) ui.tell(`${e.name} seedlings`, `${HYBRIDS[plant].job} One is enough for a ring of pale stones, and this planet has three of those.`, { kind, id: plant, sec: 10 }); else if (fresh) ui.tell(e.name, e.text, { kind, ...(!hub && { id: plant }), sec: 9 });
    } });
  const visit = (id, text) => ({ text, only: id, get hands() { return id === 'bay' && !!field?.holding(); }, at: post.at[id], r: 3.2, on: () => post.open(), run() { panel.show(id); ui.toggle('station', true); } });
  // The bay. With a patient in its arms ERIS goes up to the table, lays it down there, and only then turns to the panel
  function visitBay() {
    const plain = visit('bay', ''); let laid = false; return Object.defineProperties(plain, Object.getOwnPropertyDescriptors({
      get text() { return field.holding() ? `Lay the ${bay.patient.name.toLowerCase()} on the table` : 'Visit the wildlife bay'; }, get low() { return field.holding() ? post.table().at.y : undefined; }, get walk() { return field.holding() ? p => toTable(BASE, p) : null; },
      on: () => post.open() && (!field.holding() || toTable(BASE, body).open), run: () => { const from = field.nursed.inArms(); laid = field.hand(); if (laid) post.lay(from); else { panel.show('bay'); ui.toggle('station', true); } }, after() { if (laid) { panel.show('bay'); ui.toggle('station', true); } laid = false; },
    }));
  }
  const able = new Set(kit.able());       // upgrades ERIS already had everything for
  const game = { playBack: door => { ui.quiet(); me.lock = me.target = me.emote = me.next = null; tunes.start(door, view.cam, body); }, pointAt(p) { me.show = p; me.ask = clock + 4; }, workshop() { panel.show('workshop'); ui.toggle('station', true); }, tend() { panel.show('planter'); ui.toggle('station', true); }, closePanel() { panel.close(); }, station: station || planter, hand: null, gl, ui, me, body, kit, news, near, feel, emote, store, view, targets, get clock() { return clock; }, wake: 0, film: false, harm: (n, o) => harm(n, o), taught: id => !notes.tip(id),
    // For goal(): the things with these ids, and what the log still misses, as far as it is out right now
    every: (...ids) => targets.filter(t => ids.includes(t.id) && !t.tucked && t.on !== false), missing: () => targets.filter(t => t.on !== false && !t.tucked && byId[t.id] && !ui.log.has(t.id)) };        // what the planet gets to work with
  // Things ERIS can interact with. Some can be scanned too, and share the scan target. `only` names the ones that can't.
  const own = at.uses(game), uses = hub ? [...own, { text: 'Recharge in the cradle', at: at.cradle, r: 2.4, on: () => !battery.full && !gone, run: () => setTimeout(recharge) }] : [
    { text: 'Set up base', at: { ...BASE, y: BASE.y + 1.2 }, r: 3.9, on: () => !me.deployed, run() { me.deployed = 1; since = clock; sound.play('unfold'); ui.tell('Base is ready', planet.words.base); feel('happy', 3, 3.5); } },
    { text: 'Recharge in the pod', at: null, r: 2.7, on: () => !!me.deployed && !battery.full && clock > since + 5 && !gone, run: () => setTimeout(recharge) },
    // Not right after setting up, so a second press can't send ERIS straight home again
    { text: 'Return to ship', only: 'pod', at: null, r: 2.7, on: () => !!me.deployed && clock > since + 5 && !gone, run: () => setTimeout(leave) },
    visit('greenhouse', 'Tend the greenhouse'), visitBay(), ...field.uses(game, tend),
    ...own, ...(nature ? nature.uses(game) : []), ...(rings ? rings.uses(game) : []),
  ];
  if (!hub) uses[1].at = uses[2].at = uses[0].at;       // the pod is set up first, and is the way back after that
  // What is in `targets` can be scanned, so it has to stay one. The place of any other use can be tapped as well, while one of the uses it has is possible. Places behind a getter belong to animals, which are targets.
  const extras = uses.filter(u => Object.getOwnPropertyDescriptor(u, 'at')?.value && !targets.includes(u.at)), [setUp] = uses;
  for (const u of extras) Object.assign(u.at, { id: u.only || u.at.id || 'use', only: { on: () => extras.some(v => v.at === u.at && v.on()) } }); if (!hub) setUp.at.only = { on: () => uses.slice(0, 3).some(u => u.on()) };
  // One thing can have several uses, such as a fallen mirror that has to stand before it turns. The one that is possible now counts.
  // With something in its arms, ERIS can only do what that is for: a use that says so with `hands`. Everything else, scanning too, waits until they are free.
  const fits = u => !holding() || !!u.hands;
  // afloat: a use that hangs in deep water with nothing under it to stand on, so ERIS does it while swimming.
  const useOf = t => t ? holding() && uses.find(u => u.at === t && u.hands && u.on()) || uses.find(u => u.at === t && u.on()) || uses.find(u => u.at === t) || pals.useOf(t) : null, afloat = () => body.swimming && body.diver && !body.grounded, canUse = u => !!u && u.on() && fits(u) && !(body.swimming && !body.diver) && (u.afloat || !afloat()) && near(u.at, u.r) && Math.abs(u.at.y - body.y) < (u.tall || 2.6);
  // Domes, station buildings and stones stand close together, so what is nearest and what ERIS faces comes first. Uses of the same thing keep their order.
  const closest = (quiet = false) => { const u = uses.filter(u => !!u.quiet === quiet && canUse(u)), off = ({ at: p }) => { const dx = p.x - body.x, dz = p.z - body.z, d = Math.hypot(dx, dz); return d - (dx * Math.sin(me.yaw) + dz * Math.cos(me.yaw)) / (d || 1); }; return u.sort((a, b) => off(a) - off(b))[0]; };
  // What the interact button does here: the tapped thing first, then whatever is closest. With auto-target off, only the tapped thing.
  // What is left to do in the story comes before the patches of cut ground, and those come before a log that only wants finishing
  const goal = () => { if (!me.deployed) return ['Set up a base at the landing pod.', () => [setUp.at]]; const g = [at.goal(game)].flat(); const all = /log is complete/.test(g[0]), pets = all && friendly(); if (pets && !whole && pets[1]().length) return pets; return (all || /Finish the log/.test(g[0])) && (rings?.goal() || nature?.goal(ui, body)) || pets || g; };
  // The last thing to do on a planet: the animals that are still wild. Some only move in on replanted ground, so when none is out, the patches come first.
  const friendly = () => { const left = pals.wild(); return left.length ? [`The log is complete. Make friends: ${pals.total - left.length} of ${pals.total}.`, () => left.map(a => a.on ? a.target : a.where?.()).filter(Boolean)] : whole ? [`${world.name} is at 100%.`] : at.mend.done ? null : [`The log is complete. The old ${at.mend.name} is still broken.`, () => [at.mend.target]]; };
  // Asking for the way: ERIS points at the nearest thing it still takes. Anything else the player does ends it.
  const free = () => !me.act || me.act.kind === 'point';
  function point() {
    const { show } = me; me.ask = 0; me.show = null; const places = show ? () => [show] : goal()[1]; if (!places) return feel('happy', 2, .1); const p = nearest(places(), body);
    if (!p) { feel('confused', 2.6, .1); return ui.tell('Nothing to point at right now', 'What is left for this is hiding, or needs a little more time. The collection log says where everything lives.', { keep: false, sec: 6 }); }
    me.act = { keep: false, kind: 'point', t: 0, thing: { at: p }, pose: ['grass', 'dry', 'sand', 'snow'].includes(underfoot(at.waterAt(body.x, body.z) > body.y + .05)) ? 'point' : 'show' }; feel('alert', SHOW, .1);
  }
  // What a tapped thing is for. Some things share their place with something that can only be scanned, and a tap may get either one. inHand: a use that is about what ERIS holds, so it never belongs to a thing nearby.
  const SAME = 1.4, offer = t => { const u = useOf(t); return !t || canUse(u) ? u : uses.find(v => !v.inHand && canUse(v) && Math.hypot(v.at.x - t.x, v.at.y - t.y, v.at.z - t.z) < SAME) || u; };
  // unseen: a use with nothing there to tap, such as bare ground on a bank. It is offered with auto-target off too.
  const usable = () => canUse(offer(me.lock || me.soft)) ? offer(me.lock || me.soft) : ui.state.auto || !me.deployed ? closest() || (canUse(useOf(me.target)) ? useOf(me.target) : null) || closest(true) : uses.find(u => u.unseen && canUse(u)) || null;       // quiet: only when there is nothing else to do, such as asking the partner
  // The best thing to scan: close, near the middle of the view, new things first, and wild animals before friends
  const to = new T.Vector3(), AHEAD = 14;       // AHEAD: from how far ERIS's own eyes pick out what they look at, in metres, before magnifying
  function aimAt() {
    const f = view.cam.getWorldDirection(new T.Vector3()); let best = null, low = 9;
    for (const t of targets) {
      if (t.on === false || at.sees && !at.sees(t)) continue; const d = Math.hypot(t.x - body.x, t.z - body.z), close = inReach(t); if (!close && !(view.first && d < AHEAD * view.glass)) continue;
      to.set(t.x, t.y, t.z).sub(view.cam.position); const off = f.angleTo(to); if (off > .62) continue;
      if (view.first) { if (!close && off * view.glass > .2) continue; A.set(t.x, t.y, t.z).project(view.cam); if (Math.abs(A.x) > .92 || Math.abs(A.y) > .92) continue; }       // through ERIS's eyes: only what is on the screen, and further away what is right ahead
      const score = off * 1.4 + d * (device.kind === 'pad' ? .22 : .1) + (ui.log.has(t.id) ? 1.2 : 0) + (t.bare ? .6 : 0) + (t.a?.friend ? .4 : 0) - (t === me.target ? .12 : 0) + (close ? 0 : 1.5); if (score >= low || hidden(t)) continue; const all = score + (close && blocked(t) ? 1.3 : 0); if (all < low) { low = all; best = t; }       // what can't be scanned from here comes after what can
    }
    return best;
  }
  // The note under a tapped target
  function tip(t) {
    const u = offer(t), why = free() && inReach(t) && !canUse(u) ? TIPS[blocked(t)] : ''; if (!free()) return me.act.kind === 'meet' && !me.act.stay ? 'Hold still' : '';
    if (holding() && t === me.lock && !canUse(u)) return u && fits(u) ? 'Move closer' : 'Hands full';
    const seen = t === me.target && field?.watching(t); if (seen) return seen > 1 ? 'Watching' : 'Keep it in sight'; if (why) return why; if (t !== me.lock && t !== me.soft) return view.first && !inReach(t) ? 'Move closer' : ''; if (canUse(u)) return device.kind === 'pad' ? '' : `${ui.state.touch ? 'Tap' : 'Click'} again to ${u.text.toLowerCase()}`;       // the interact button says it already
    return u?.likes && ui.log.has(t.id) && inReach(t) ? u.likes : t.only || !inReach(t) ? 'Move closer' : '';
  }
  // What an animal is for is worked out anew each time it is asked, so two of those are compared by what they do
  const same = (a, b) => a === b || !!a && !!b && a.at === b.at && a.text === b.text;
  const onScreen = t => { A.set(t.x, t.y, t.z).project(view.cam); return A.z < 1 && Math.abs(A.x) < .95 && Math.abs(A.y) < .95; };
  // What was tapped on screen, if anything. Tapping targets it until something else, or empty ground, is tapped.
  // Tapping the target again interacts with it.
  // more: metres to spare
  const lens = () => ({ x: body.x, y: body.y + LENS, z: body.z }), inReach = (t, more) => !t.only && inRange(lens(), t, SIZE[t.id], REACH[t.id], more);
  // Why the scanner can't get at something that is close enough: 'water' when it lies too deep for a scanner without the dive seal, 'sight' when something solid is between it and ERIS, or ''
  const TIPS = { water: 'Too deep to scan', sight: 'Something is in the way' }, sight = { t: null, at: -1, why: '', aim: null }, LOST = .35;       // LOST: how long an animal may slip behind something during a scan, in seconds
  function blocked(t) {
    if (sight.t === t && sight.at === clock) return sight.why; const size = SIZE[t.id];
    const aim = beamTo(lens(), t, size), why = !body.diver && tooDeep(t, at.waterAt(t.x, t.z), size) ? 'water' : aim ? '' : 'sight'; Object.assign(sight, { t, at: clock, why, aim }); return why;       // aim: the part of it that the beam goes to
  }
  // Where the beam goes: to the part of the target that it can get to, and to its middle while something is in the way for a moment
  const beamAt = t => { blocked(t); return sight.aim || t; };
  function refuse(why) {
    sound.play('cancel'); feel('confused', 2, .1);
    if (why === 'water') ui.tell(TIPS.water, 'Deep water scatters the beam before it gets there. Sealed against the water, the scanner could work down there.', { keep: false, sec: 7 }); else ui.tell(TIPS.sight, 'The beam can\'t get through to it. Try it from another side, or from higher up.', { keep: false, sec: 5 });
  }
  const A = new T.Vector3(), B = new T.Vector3();
  // Out of sight behind the ground or something solid. p: which point of it, usually its middle
  const hidden = (t, p = t) => buried(view.cam.position, t) || covered(view.cam.position, p, t, SIZE[t.id]?.[0], veil.faded);
  // What is at a place on the screen, or null. slack: how many pixels beside a thing still count. reach: how many metres from the camera it may be. ok: leaves out what it says no to.
  function spotAt(px, py, slack, reach, ok = () => true) {
    const cam = view.cam, half = H / 2 / Math.tan(cam.fov * Math.PI / 360); cam.updateMatrixWorld(); const eye = cam.position, way = new T.Vector3(px / W * 2 - 1, 1 - py / H * 2, .5).unproject(cam).sub(eye).normalize(), hits = [];
    for (const t of me.deployed ? [...targets, ...extras.map(u => u.at)] : [setUp.at]) {
      if (t.on === false || t.only && !t.only.on() || at.sees && !at.sees(t) || !ok(t)) continue; const [r, up, down] = SIZE[t.id] || [.45, .3, .3], far = A.set(t.x, t.y, t.z).applyMatrix4(cam.matrixWorldInverse).z * -1; if (far < .4 || far > reach * Math.min(2, view.glass)) continue;
      A.set(t.x, t.y + up, t.z).project(cam); B.set(t.x, t.y - down, t.z).project(cam); const ax = (A.x + 1) / 2 * W, ay = (1 - A.y) / 2 * H, bx = (B.x + 1) / 2 * W, by = (1 - B.y) / 2 * H, dx = bx - ax, dy = by - ay;
      // An animal tapped right in its middle wins over a thing at the same place, but not over one next to it
      const k = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)), off = Math.hypot(px - ax - dx * k, py - ay - dy * k), size = r / far * half; if (off > size + slack) continue;
      const score = Math.max(0, off - size) / slack + off / (size + slack) * .5 + far * .04 + r * .25 - (t === me.lock ? .15 : 0) - (t.a ? .35 * Math.max(0, 1 - off / size) : 0), on = off <= size, p = { x: t.x, y: t.y + up - (up + down) * k, z: t.z };
      // Right on it, the finger's own line has to be free. Just beside it, the nearest part of it has to be in sight.
      if (on) { const d = Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z); p.x = eye.x + way.x * d; p.y = eye.y + way.y * d; p.z = eye.z + way.z * d; }
      if (!hidden(t, p)) hits.push({ t, score, far, r, squarely: off < size * .75 && (t.a || r <= .7) });
    }
    // What is tapped squarely hides what is well behind it. Wide things other than animals are left out: what they are made of is solid, and there can be a way to look past it or through it.
    const front = Math.min(...hits.filter(h => h.squarely).map(h => h.far + h.r)), best = hits.filter(h => h.far - h.r <= front + .3).sort((a, b) => a.score - b.score)[0]?.t || null; return best;
  }
  function tapAt(px, py, wide = ui.state.touch ? 20 : 8) {
    if (tied() || ui.state.open || !free() || arrival) return false; const { cam } = view, best = spotAt(px, py, wide, 45);
    // Before the base is up, only the pod can be targeted. Say so, or a tap on anything else seems broken.
    if (!best && !me.deployed && targets.some(t => { if (t.on === false || Math.hypot(t.x - body.x, t.z - body.z) > 25) return false; A.set(t.x, t.y, t.z).project(cam); return A.z < 1 && Math.hypot((A.x + 1) / 2 * W - px, (1 - A.y) / 2 * H - py) < 40 && !hidden(t); })) ui.tell('The base comes first', 'ERIS can scan things once the base is set up at the landing pod.', { keep: false, sec: 5 });
    if (best && best === me.lock && (canUse(offer(best)) || holding())) me.poke = true; else if (best && best !== me.lock) sound.play('lock'); me.lock = best; return !!best;
  }
  // With a controller, what the ring in the middle of the screen is on is the soft target: ERIS can scan and use it for as long as the ring is there. Pressing {target} makes it the target that stays, like a click. A target that stays comes first.
  // The ring is more forgiving than a click, and doesn't reach as far, so that the background doesn't get in the way. Animals can be picked from further off with the bumpers.
  const ring = makeRing(), AIM = 18, mark = $('#aim'), slack = () => Math.max(18, H * .035), fitting = t => !holding() || uses.some(u => u.at === t && u.hands && u.on());
  function aimRing() { me.soft = ring.over(spotAt(W / 2, H / 2, slack(), AIM, fitting), clock); mark.classList.toggle('on', !!me.soft); }
  function burdened() { sound.play('cancel'); if (clock < (me.tried ?? 0)) return; me.tried = clock + 6; feel('speechless', 2, .2); ui.tell('Hands full', `ERIS is carrying ${field?.holding() ? `the ${bay.patient.name.toLowerCase()}` : 'something'}, and can't do this until its hands are free.`, { keep: false, sec: 5 }); }
  // Without a finger or a mouse, targets are picked one after another, the closest first: what is near, and animals from as far as they can be tapped. See pick.js.
  const picker = makePicker();
  function nextTarget(by) {
    if (tied() || ui.state.open || !free() || arrival) return; const { cam } = view; cam.updateMatrixWorld(); const seen = [];
    for (const t of me.deployed ? [...targets, ...extras.map(u => u.at)] : [setUp.at]) {
      if (t.on === false || t.only && !t.only.on() || at.sees && !at.sees(t) || !fitting(t)) continue; const d = Math.hypot(t.x - body.x, t.z - body.z); if (d > (t.a ? 45 : 11)) continue;
      A.set(t.x, t.y, t.z).project(cam); if (A.z > 1 || Math.abs(A.x) > .97 || Math.abs(A.y) > .97 || hidden(t)) continue; seen.push({ t, d: Math.hypot(d, t.y - body.y - 1) });
    }
    const pick = picker(seen, me.lock || me.target, by, clock); if (!pick) return sound.play('cancel'); if (pick !== me.lock) sound.play('lock'); me.lock = pick;
  }
  // Everything that moves by itself
  // A healed world keeps its healed music, even when its ponds run low again later
  const world = PLANETS.find(p => p.id === here); let well = false, asked = 0, judged = false; const music = () => { if (!well && (asked -= 1) < 0) { asked = 20; well = !!world?.healed?.(at.save()); if (well && judged) emote('cheer', .8); judged = true; } sound.music(arrival && !arrival.leaving ? '' : here, { health: well ? 1 : Math.min(.97, at.health()), night: at.sky ? skyAt(at.sky.time).night : 0, hush: Math.max(at.hush?.(body) || 0, nature?.hush || 0) }); };
  function scenery(dt, wake) { game.wake = wake; game.film = !!arrival; field?.update(dt, clock, game, game.film, care?.actor); if (care) { care.update(dt, clock, game, game.hand); tunes.update(dt, game.hand); post.caring = care.table; if (!arrival) thank(dt); } nature?.update(dt, game); rings?.update(dt, game); at.scenery(dt, game); if (!hub) music(); if (hub) { if (!arrival) crown(dt); if (ui.state.open === 'station') panel.update(); return dust.update(dt); } garden.update(dt, clock, body, ui.log, works.built()); post.update(dt, clock, works.built(), arrival?.packed ? arrival.station : null); const tending = ui.state.open === 'station'; if (tending) panel.update(); for (const i of station.beds.keys()) post.green.open(i, tending && panel.kind === 'greenhouse');
    pals.update(dt, view.cam, body, arrival || tied() ? null : me.target); if (!arrival) crown(dt); dust.update(dt); }
  function arrive(dt) {
    input.read(); const a = arrival; a.step(dt, clock); const r = eris.root; r.visible = !a.hidden; r.position.set(a.x, a.y, a.z); r.rotation.y = a.yaw; r.updateMatrixWorld();
    eris.update(clock, { act: a.act, pose: a.pose, dt, go: a.go || 0, dist: a.dist || 0, face: a.face, shut: a.shut, still: a.still, view: view.cam.position, crouch: a.crouch, rate: 9, swap: .55 });
    view.update({ x: body.x, y: body.y, z: body.z, yaw: me.yaw, speed: 0 }, dt, false, ui.state); a.film(clock); eyes.show(view); veil.off(); scenery(dt, 0);
    if (a.over && a.leaving) { const f = done; done = null; return f?.(); }
    if (a.over) { arrival = null; r.visible = true; document.body.classList.remove('charging'); store(); onReady(); input.resume(); if (a.charging) { feel('happy', 3, .1); return; } if (first || hub) ui.firstHint(); }
  }

  // Back to the ship. The base packs itself up around ERIS wherever it was, because the scene cuts to the pod. Nothing is saved after this.
  function leave() {
    if (gone || arrival || me.down) return; eyes.off(); ui.toggle('', false); field?.drop(); store(); gone = true; if (hub) return onLeave();
    ui.quiet(); input.rest(true); for (const l of ['scan', 'gliding']) sound.loop(l, 0); const held = tied(); onLeave(held ? null : over => {
      done = over; me.act = me.target = me.lock = me.emote = me.next = null; wings?.(0); me.pulse = -1; ERIS.uniforms.uPulse.value = -1; Object.assign(body, { x: home[0], z: home[1], y: heightAt(...home), vx: 0, vy: 0, vz: 0, grip: null, carry: null, gliding: false, swimming: false, grounded: true }); me.yaw = 0; eris.root.rotation.set(0, 0, 0); if (me.deployed) { works.settle(); garden.settle(ui.log); }
      arrival = trip('leave');
    });
  }
  const trip = how => makeTrip({ how, packed: !!me.deployed, well: at.health() >= .999, pod: at.pod, works, post, garden, dust, body, me, cam: view.cam, tall: W / H < .8, pace: eris.pace(0) });

  // Where a new player is headed: what the marker shows, and which button to press once ERIS is there
  const novice = learning(file, here, PLANETS.filter(p => p.open).map(p => p.id)), eye = new T.Vector3();
  function lead(thing) {
    const first = !novice ? null : me.deployed ? at.lead(game) : { at: setUp.at, by: 'use' }, l = first || lesson; if (!l?.at) return null; const { cam } = view, p = l.at, far = Math.hypot(p.x - body.x, p.z - body.z);
    const press = !free() ? '' : l.by === 'scan' ? me.target?.id === p.id && inReach(me.target) && !holding() && !blocked(me.target) ? 'scan' : '' : l.by === 'use' ? thing?.at === p ? 'use' : '' : far < 3 ? 'jump' : '';
    eye.set(p.x, p.y, p.z).applyMatrix4(cam.matrixWorldInverse); return { press, far, lesson: !first, busy: !free(), spot: place(eye, H / 2 / Math.tan(cam.fov * Math.PI / 360), W, H, ui.room()) };
  }

  // --- Lessons, and the line that follows a tool's parts. Both are looked at a few times a second. See lessons.js and station/parts.js.
  const bed = () => post.at.greenhouse, facts = {
    hub, kit, station, bay, log: ui.log, spots: { greenhouse: post?.at.greenhouse, bay: post?.at.bay, pod: setUp.at, workshop: uses.find(u => u.only === 'workshop')?.at },
    get panel() { return ui.state.open === 'station' ? panel.kind : ''; }, get up() { return !!me.deployed && !!post?.open(); }, get friends() { return hub || !pals.won() ? [] : pals.kinds(); }, get make() { return kit.able()[0]; }, get low() { return battery.stage > 1; }, get charged() { return notes.seen('charge'); },
    taught: id => notes.has(id), helpers: () => pals.kinds().filter(k => HELPERS[k]), carrying: () => field.holding(), shy: () => pals.shy(body, 30), canPlant: () => station.beds.some(b => !b) && crops.some(station.canPlant),
    unhappy: () => station.beds.some((b, i) => b && !grows(b.crop).hybrid && station.grown(i) < 1 && signs(b.crop, station.dials[i]).length > 0), loose: () => uses.find(u => u.part && u.part !== 'lens' && u.on())?.at, ancient: () => kit.upgrades.size > 0 || ['spring', 'tongue', 'coil', 'lodestone', 'gasket', 'iris'].some(k => kit.bag[k] > 0),
    near() { const t = targets.filter(t => t.on !== false && t.a && STUDIES[t.id] && ui.log.has(t.id) && !bay.studied(t.id)).map(t => ({ t, d: Math.hypot(t.x - body.x, t.z - body.z) })).filter(q => q.d < 12).sort((a, b) => a.d - b.d)[0]?.t; return t ? { name: byId[t.id].name.toLowerCase(), at: t } : null; },
  }, where = {
    grow: (crop, grown) => grown >= 0 || station.canPlant(crop) ? [bed()] : pals.picked(CROPS[crop].uses, targets), friend: id => pals.kinds().includes(id) ? [facts.spots.bay] : pals.wild().filter(a => a.id === id && a.on).map(a => a.target),
    picked: item => pals.picked(item, targets), loose: item => uses.filter(u => u.part === item && u.on()).map(u => u.at), pod: () => [setUp.at],
  };
  const lessons = makeLessons({ notes, on: () => saves.get('eris.lessons') !== 'off', onLearn: l => { if (!l.quiet) ui.added(l.title); store(); }, facts: evidence(file, PLANETS.map(p => p.id), tipped) }); let lesson = null, spare = null, checked = 0;
  function teach(dt) {
    if ((checked += dt) < .2) return; const open = ui.state.open, leading = novice && (!me.deployed || at.lead(game)?.at);
    lesson = lessons.update(checked, facts, !!arrival || !!tied() || me.down > 0 || ui.telling || ui.hinting || !!open && open !== 'station' || !!at.holding?.() || body.swimming || body.gliding || !!body.grip || !!leading || clock < (me.puzzle || 0)); checked = 0;
    panel.teach(lesson?.in ? lesson.text : ''); spare = hub || !facts.up || leading ? null : nextPart(here, kit, station, where);
  }

  // The last steps up to something before ERIS puts its hands on it, or back from it when it stands too close to reach out. Returns where to go, or null once it is there, is held back, or the ground ends.
  function stepUp(a, p, dt) {
    a.near += dt; const dx = p.x - body.x, dz = p.z - body.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, wall = Math.min(...[-.14, .14].map(q => wallAhead({ ...body, x: body.x + uz * q, z: body.z - ux * q }, ux, uz, clamp(p.y - body.y, .3, 1.05)))), way = wall < ARM - .05 ? -1 : 1;
    a.way ??= way; const x = body.x + ux * .4 * way, z = body.z + uz * .4 * way, floor = floorAt(x, z, body.y);
    if (a.near > .65 || way !== a.way || way > 0 && (d < .5 || wall < ARM + .03) || a.near > .2 && Math.hypot(body.vx, body.vz) < .35 || Math.abs(floor - body.y) > .25 || at.waterAt(x, z) - floor > Math.max(.15, at.waterAt(body.x, body.z) - body.y + .05) || !canUse(a.thing)) { a.near = -1; body.vx *= .3; body.vz *= .3; return null; }
    const v = way > 0 ? 1.9 : -1.1; return { x: ux * v, z: uz * v };
  }
  // The way to a thing that ERIS has to stand right in front of. Returns the same as stepUp, or false when it can't get there
  function walkUp(a, to, dt) {
    a.near += dt; const dx = to.x - body.x, dz = to.z - body.z, d = Math.hypot(dx, dz) || 1; if (to.left < .07 || a.near > .6 && to.left < .25 && Math.hypot(body.vx, body.vz) < .3) { a.near = -1; a.yaw = to.yaw; body.vx *= .3; body.vz *= .3; return null; }
    if (a.near > 6 || !canUse(a.thing)) return false; a.yaw = to.left < .4 ? to.yaw : Math.atan2(dx, dz); const v = to.straight ? Math.min(1.9, .35 + to.left * 3) : 1.9; return { x: dx / d * v, z: dz / d * v };
  }
  // What ERIS's body does this frame: { act, pose, ... } for eris.update(). What the poses look like is in moves.js.
  const beasts = hub ? [] : [...life.all, ...(nature?.animals || [])];
  function bodily(dt, { i, menu, kept, v, run, wet, deep }) {
    if (care?.open) return { act: care.go > .1 ? 'go' : 'rest', pose: care.pose(clock), steady: .6 };
    const note = tunes?.pose(); if (note) return { act: 'rest', pose: note, face: 'neutral' };
    if (me.down) return body.grounded || body.swimming ? { act: 'sit', still: true } : { act: 'fall' };
    const { grip, act: does } = body.grip ? body : { act: me.act }, air = me.air > .05, busyHands = holding(), full = busyHands && (field?.nursed.arms || HELD);
    // Moments and idles give way to anything else
    const still = body.grounded && !grip && !me.act && v < .3 && i.power < .15 && !i.jump && (!menu.open || kept);
    if (me.emote && !still) { if (me.emote.name === 'doze' && me.emote.t > 3) feel('surprised', 1.2, 0); me.emote = null; }
    if (me.next && clock > me.next.until) me.next = null; if (still && me.next && clock > me.next.from && !busyHands) { me.emote = { name: me.next.name, t: 0 }; me.next = null; }
    if (me.emote) { const e = EMOTES[me.emote.name]; me.emote.t += dt; if (me.emote.t > (me.emote.sec || e.sec)) { me.emote = null; if (e.on) { me.still = 0; me.emote = { name: 'start', t: 0 }; feel('surprised', 1.2, 0); } } }
    if (me.still < .1) me.fidget = 7 + Math.random() * 4;
    else if (still && !view.first && !me.emote && !kept && !busyHands && wet < .1) {
      if (me.still > 60) me.emote = { name: 'doze', t: 0, sec: 25 + Math.random() * 30 };
      else if (me.still > me.fidget && me.still < 21) {
        const kind = nature?.weather.k > .5 ? nature.weather.kind : '', far = p => Math.hypot(p.x - body.x, p.z - body.z), close = (list, r) => nearest(list.filter(p => far(p) < r && Math.abs(p.y - body.y) < 2), body), beast = close(beasts.filter(a => a.on), 6), plant = close(targets.filter(t => byId[t.id]?.kind === 'Plant' && t.on !== false), 1.7);
        const name = idle({ rain: ['rain', 'shower', 'squall', 'snow'].includes(kind), cold: here === 'ice' && (me.health < .6 || kind === 'snow'), near: beast, plants: plant }, me.last); me.emote = { name, t: 0, look: name === 'watch' ? beast : null, turn: name === 'flower' ? plant : null }; me.last = name; me.fidget = me.still + EMOTES[name].sec + 4 + Math.random() * 5;
      }
    }
    if (grip) return { act: rising(grip) > .78 ? 'rest' : rising(grip) ? 'climb' : grip.wall ? 'wall' : 'hang' };
    if (body.gliding) return { act: 'glide', pose: gliding(clock, me.bank, body.vy < 0 && !planet.land.rise?.(body) ? smooth(1.5, .5, body.y - floorAt(body.x, body.z, body.y)) : 0) };
    if (body.swimming && air && does?.kind === 'use') { const { foot, knee } = swim(me.stroke, 0); return { act: 'swim', pose: { ...does.move.pose(does.t, does.thing.at.y - body.y), foot, knee }, face: 'neutral' }; }       // the hands work, the feet go on paddling
    if (body.swimming && air) return { act: 'swim', pose: swim(me.stroke, Math.hypot(body.vx, body.vz)) };
    if (air) return { act: body.vy > 0 && !body.carry ? 'jump' : 'fall', pose: body.carry ? dangle(clock) : busyHands ? full : undefined };
    if (does?.kind === 'scan') return { act: 'scan' };
    if (does?.kind === 'use') return does.t === 0 && does.near > 0 ? { act: me.go > .1 ? 'go' : 'rest', pose: busyHands ? full : undefined, steady: busyHands ? 1 : 0, face: 'neutral' } : { act: 'rest', pose: does.move.pose(does.t, (does.thing.low ?? does.thing.at.y) - body.y), face: 'neutral' };
    if (does?.kind === 'meet') {
      return { act: does.pose, pose: MEET[does.pose](does.t, does.spot || undefined), face: does.pose === 'wave' || does.pose === 'knock' ? 'happy' : undefined };
    }
    if (does) return { act: does.pose };
    if (me.emote) {
      const m = me.emote, e = EMOTES[m.name], to = m.turn && Math.atan2(m.turn.x - body.x, m.turn.z - body.z) - me.yaw; if (m.turn) me.yaw += Math.atan2(Math.sin(to), Math.cos(to)) * (1 - Math.exp(-dt * 6));
      const side = m.look && Math.atan2(m.look.x - body.x, m.look.z - body.z) - me.yaw; return { act: e.on || 'rest', pose: e.pose(m.t, m.look ? Math.atan2(Math.sin(side), Math.cos(side)) : 0), shut: e.shut?.(m.t), tool: e.tool?.(m.t), face: e.face };
    }
    const moving = me.go > .1, act = moving ? run > .4 ? 'run' : 'go' : me.still > 25 && !view.first && !menu.open && !wet && !busyHands ? 'sit' : 'rest';
    if (busyHands) return { act, pose: full, steady: 1 };
    if (deep > .6) return { act, pose: wade(-Math.cos(me.phase / .62 * Math.PI) * me.go), steady: .8 };
    if (under > .3 && battery.stage < 3) return { act, face: 'surprised' };
    if (battery.stage > 2) return { act, pose: moving ? { bend: [.16, 0, Math.sin(me.phase / .62 * Math.PI) * .09], ear: [0, .5] } : act === 'rest' ? { bend: [.2, 0, .07], look: [.16, 0, .06], ear: [0, .6] } : undefined, face: 'speechless' };
    const wind = moving ? Math.max(nature?.wind || 0, at.blast?.() || 0) : 0; return { act, pose: wind > .15 ? against(Math.min(1, wind)) : undefined };
  }

  let aside = false;       // the star map or an ecodome is open instead. It can open in the middle of a step, and nothing may fade or go dark after that
  function step(dt, snap) {
    clock += dt; ERIS.uniforms.uTime.value = clock; drawPortraits(); if (arrival) return arrive(dt); played += dt;
    if (me.down && (me.down += dt) > OFF + .25) { if (gone) return; battery.fill(); store(); gone = true; return onDown(); }
    const keys = input.read(), i = me.down ? REST : keys, kept = !!tied(), was = me.kept, menu = kept ? { ...ui.state, open: 'held', side: 0, bottom: care?.cover || tunes?.cover || 0 } : ui.state; if (kept !== !!was) { me.kept = kept; if (kept) input.release(); else if (!ui.state.open) input.resume(); }       // held: a planet can keep ERIS where it is for a moment
    if (!menu.open) { view.look(...i.look); if (i.zoom) { const was = view.eyes; view.zoomBy(1.12 ** i.zoom); if (view.eyes !== was) seen(); else if (!was) ui.showZoom(view.zoom); } }
    const sea = at.waterAt(body.x, body.z), wet = body.y < sea - .05 ? smooth(0, .4, sea - body.y) : 0;
    const top = (i.power < .5 ? WALK * i.power / .5 : WALK + (SPRINT - WALK) * (i.power - .5) / .5 * (i.power < .7 ? 1.75 : 1)) * (1 - wet * .45), ahead = view.first && body.grip ? Math.atan2(body.grip.nx, body.grip.nz) : view.yaw, sin = Math.sin(ahead), cos = Math.cos(ahead);       // on a wall, up stays up for the stick while ERIS looks around
    game.hand = kept ? i : null; let wish = menu.open ? { x: 0, z: 0 } : { x: (i.x * cos - i.y * sin) * top, z: (-i.x * sin - i.y * cos) * top, jump: i.jump, hold: i.hold };

    // Actions: using something holds ERIS still, and moving off cancels a scan
    if (me.ask > clock && i.power < .15 && !menu.open && body.grounded && free()) point(); else if (me.show && !(me.ask > clock)) me.show = null; if (me.act?.kind === 'point' && (i.power > .15 || i.jump || menu.open || me.act.t > SHOW)) me.act = null;
    if (device.kind !== 'pad' || menu.open || me.down) me.soft = null; else if (free()) aimRing();
    const thing = !free() || menu.open || !body.grounded && !afloat() ? null : usable(); if (free()) { if (me.lock && (me.lock.on === false || me.lock.only && !me.lock.only.on() || !near(me.lock, 60 * Math.min(2, view.glass)))) me.lock = null; me.target = menu.open ? null : me.lock || me.soft || (menu.auto && me.deployed && !holding() ? aimAt() : null); }
    const doing = me.act; if (thing && (i.use || me.poke && same(thing, offer(me.lock)))) me.act = thing.meet ? pals.meet(thing, body) : { kind: 'use', t: 0, thing, move: MOVES[moveOf(thing.text, thing.move)], near: 0 }; if (me.act && me.act !== doing) sound.play('servo');
    else if (holding() && free() && !menu.open && me.lock && (i.scan || (i.use || me.poke) && !fits(offer(me.lock) || {}))) burdened();
    else if (me.target && i.scan && free() && body.grounded && inReach(me.target) && !holding()) { const why = blocked(me.target); if (why) refuse(why); else { me.act = { kind: 'scan', t: 0, lost: 0 }; sound.play('aim'); } }
    me.poke = false; let busy = 0; const act0 = me.act;
    if (act0) {
      act0.t += dt; const p = act0.kind === 'scan' ? me.target : act0.thing.at, to = act0.kind === 'scan' && beamAt(p) || p, want = (act0.yaw ?? Math.atan2(to.x - body.x, to.z - body.z)) - (act0.kind === 'scan' ? .48 : act0.kind === 'point' ? -.46 : 0) - me.yaw;      // the scanner arm points a little to ERIS's left, and the pointing one to its right
      if (act0.kind === 'point') wish = { x: 0, z: 0 };
      else if (act0.kind === 'use') { wish = { x: 0, z: 0, hover: true }; const { move } = act0; if (move.close && act0.near >= 0 && !act0.done) { const way = act0.thing.walk?.(body), go = way ? walkUp(act0, way, dt) : stepUp(act0, p, dt); if (go === false) { me.act = null; sound.play('cancel'); } else if (go) { wish = go; act0.t = 0; } } if (me.act === act0 && act0.t > move.hit && !act0.done) { act0.done = true; if (!hub && own.includes(act0.thing)) me.puzzle = clock + 20; act0.thing.run(); if (menu.auto && me.lock?.bare) me.lock = null; store(); } if (me.act === act0 && act0.t > move.sec) { me.act = null; act0.thing.after?.(); } }
      else if (act0.kind === 'meet') { const was = act0.done; if (pals.step(act0, dt, body, i.power > .15 || i.jump || menu.open)) wish = { x: 0, z: 0 }; else me.act = null; if (act0.done && !was) store(); }
      else {
        busy = clamp((act0.t - READY) / (SCAN - READY), .001, 1); act0.lost = !act0.done && blocked(p) ? act0.lost + dt : 0;
        if (act0.lost > LOST || i.power > .15 || i.jump || menu.open || p.on === false || !inReach(p, 1.5)) { if (!act0.done) sound.play('cancel'); me.act = null; busy = 0; }
        else { wish = { x: 0, z: 0 }; if (act0.t >= SCAN && !act0.done) {
          act0.done = true; me.pulse = .1; if (menu.auto) me.lock = null; ERIS.uniforms.uPulseAt.value.set(p.x, p.y, p.z); ERIS.uniforms.uPulseCol.value.set(ERIS.skins[menu.skin].Eyes);
          const e = byId[p.id], fresh = ui.learn(p.id); if (fresh) news.add(here, p.id); sound.play(fresh ? 'found' : 'known'); ui.tell(e.name, e.text, { keep: false, kind: e.kind + (fresh ? ', new' : ''), id: p.id, sec: 9 }); feel(e.kind === 'Animal' ? 'love' : e.kind === 'Plant' ? 'happy' : fresh ? 'surprised' : 'neutral', 2.4, fresh ? .75 : .4); if (fresh) emote('found', .5);
          if (fresh && ui.log.size === ENTRIES.length) setTimeout(() => { if (whole) return; sound.play('complete'); emote('cheer'); ui.tell('Log complete', hub ? planet.words.complete : `${planet.words.complete} The ecodome is complete too, and can be visited in the ship's observatory.${pals.wild().length ? ` ${pals.wild().length === 1 ? 'One animal is' : `${pals.wild().length} animals are`} still wild.` : ''}`, { sec: 10 }); }, 9200); store();
        } if (act0.t > SCAN + .5) me.act = null; }
      }
      if (me.act) me.yaw += Math.atan2(Math.sin(want), Math.cos(want)) * (1 - Math.exp(-dt * 9));
    }

    sound.loop('scan', busy > 0 && busy < 1 ? 1 : 0, { tune: busy });

    const n = Math.ceil(dt * 60 - .01) || 1, leapt = !!body.jumped, held = body.grip, open = body.gliding, carried = body.carry; body.laden = holding(); let hit = 0;
    for (let k = 0; k < n; k++) {
      const y = body.y, was = body.grounded; stepBody(body, wish, dt / n); wish.jump = false; hit = Math.max(hit, body.landed);
      if (was && body.grounded && Math.abs(body.y - y) > .1) me.lag += y - body.y;      // glide over stairs
    }
    if (body.jumped && !leapt) sound.play('jump');
    // Wings, and being carried back up after a fall
    if (body.gliding !== open) { sound.play('wings', { shut: open }); if (!open) notes.tip('glide'); }
    if (body.carry && !carried) { sound.play('carried'); feel('surprised', 2.4, .2); if (notes.tip('fall')) { ui.tell('Caught', planet.words.caught || 'Something in the air took hold of ERIS and carried it back to where it last stood. Falling costs nothing here.', { sec: 8 }); } }
    if (body.swimming && !dived) { if (notes.tip('dive')) { ui.tell('Under water', 'Hold jump to rise, and let go to sink. ERIS can walk on the bottom too.', { sec: 8 }); } } dived = body.swimming; me.swim += clamp((body.swimming && !body.grounded ? 1 : 0) - me.swim, -dt * 3, dt * 3); if (me.swim > .5 && (me.stroke += dt * (.5 + Math.hypot(body.vx, body.vz) * .3)) > 1) { me.stroke = 0; sound.play('stroke'); }
    if (body.grounded && planet.land.rise?.(body) > 3 && !me.act && notes.tip(body.glider ? 'lift' : 'air')) { ui.tell('Rising air', body.glider ? 'Jump here and open the glider, and the air will carry ERIS up.' : 'It pushes hard enough to lift ERIS onto its toes. Something with wings could ride it a long way.', { sec: 7 }); }
    if (body.glider && !body.gliding && me.air > .45 && !notes.seen('glide') && !me.told) { me.told = true; ui.tell('Wings', 'Jump again while ERIS is in the air to open the glider.', { sec: 6 }); }
    sound.loop('gliding', body.gliding ? 1 : 0, { tune: clamp(Math.hypot(body.vx, body.vz) / 7) });
    // Water in the joints, and the weather
    const wets = body.diver || hub ? 0 : joints.step(Math.max(at.waterAt(body.x, body.z), planet.land.sea?.(body.x, body.z) ?? -99) - body.y, !body.grounded && !body.swimming && !body.grip);
    if (wets) {
      under += dt; harm(wets * dt, { every: Math.max(1.1, 3 - wets * .3) });
      if (under > .3 && !me.down) {
        if (body.swimming) { if (notes.tip('soaked')) { feel('surprised', 2, .1); ui.tell('Over its head', 'Hold jump to get back up. Down here the battery drains fast, and ERIS\'s hands won\'t close. Something would have to seal the joints.', { sec: 9 }); } }
        else if (notes.tip('knees')) { feel('surprised', 2, .1); ui.tell('Water in the joints', 'Water above the knees gets into ERIS\'s joints and drains the battery, and every joint it reaches makes that faster. Jumping doesn\'t shake it out.', { sec: 9 }); }
      }
    } else under = 0;
    if (at.climate && !care?.open) { harm(temper.step(dt, { ...at.climate(body), core: kit.has('heat') })); const side = Math.sign(temper.at), word = side < 0 ? 'cold' : 'hot'; if (Math.abs(temper.at) > .6 && !me.down && notes.tip(word)) { feel('surprised', 2, .1); if (side < 0) ui.tell('Freezing', 'The draft goes right through ERIS, and frost drains the battery. Something hot in its hand would keep it warm for a while.', { sec: 8 }); else ui.tell('Too hot', 'ERIS is heating up, and too much heat drains the battery. A cold draft cools it down, and so does letting go of the fire.', { sec: 8 }); } }
    me.wings += clamp((body.gliding ? 1 : 0) - me.wings, -dt * 5, dt * 4); wings?.(me.wings);
    me.lag *= Math.exp(-dt * 14); me.air = body.grounded ? 0 : me.air + dt;
    // Ledges
    const grip = body.grip; if (grip && grip !== held) { sound.play('grab'); me.dip = Math.max(me.dip, .05); }
    if (grip?.mount && view.first) grip.hush = true;       // through its eyes, forward turns into up on a wall, and ERIS would climb right back
    if (grip?.climb && !me.climbing) sound.play('climb'); if (held && !grip && body.grounded && me.climbing) { sound.play('step', { ground: 'stone', hard: 1 }); dust.puff(body.x, body.y, body.z, 4, .8); } me.climbing = !!grip?.climb;
    if (grip?.lunge && !me.lunge) { sound.play('jump', { gain: .7 }); sound.play('grab', { wait: .24, gain: .8 }); } me.lunge = !!grip?.lunge;
    if (body.slipped) { body.slipped = false; sound.play('cancel'); feel('surprised', 1.6, .1); if (notes.tip('slip')) { ui.tell('No hold', planet.words.slip || 'The wall gives nothing to hold on to there. Something has to change first.', { sec: 7 }); } }
    if (grip?.wall && grip.t > 1.2 && grip.went > .8 && notes.tip('wall')) { ui.tell('On the wall', 'Jump while pushing up to reach for a higher hold. Jump while pushing sideways to leap along, even over a gap. Jump without a direction to let go.', { sec: 10 }); }
    if (body.refused) { body.refused = false; if (!(clock < me.full)) { me.full = clock + 25; feel('speechless', 2, .2); ui.tell('Hands full', 'ERIS needs both hands to hold on to a ledge or a wall, and is carrying something.', { keep: false, sec: 6 }); } }
    if (!body.climber && body.lean > .35 && !me.sheer) { me.sheer = true; feel('speechless', 2.5, .2); ui.tell('Too sheer to climb', 'The wall has rows of small notches, too shallow for ERIS\'s fingers. Hooks would hold. The workbench on the ship might be able to make some.', { sec: 9 }); }
    if (grip && !grip.wall && !grip.climb && grip.t > .7 && notes.tip('hang')) { ui.tell('Hanging on', 'Push toward the ledge to climb up, or sideways to move along it. Pull back to let go.', { sec: 7 }); }

    if (!hub && !ui.telling && !ui.state.open) { const u = kit.able().find(k => !able.has(k)); if (u) { able.add(u); sound.play('found'); ui.tell('Ready to make', `ERIS has everything for the ${UPGRADES[u].name.toLowerCase()}. The workbench is on the ship, in the charging bay.`, { keep: false, sec: 9 }); } }
    at.step(dt, game); me.health += (at.health() - me.health) * (snap ? 1 : 1 - Math.exp(-dt));

    const v = Math.hypot(body.vx, body.vz), run = smooth(1.9, 3.7, v), moving = body.grounded || me.air < .06; let bank = 0;
    if (grip) { const d = Math.atan2(-grip.nx, -grip.nz) - me.yaw; me.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 20)); }
    else if (view.first && !me.act && !me.emote?.turn && !body.carry && !kept && !me.down) { const d = view.yaw + Math.PI - me.yaw, turn = Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * (body.gliding ? 5 : 14))); me.yaw += turn; bank = body.gliding ? clamp(-turn / Math.max(dt, .001) * .2, -.3, .3) : 0; }       // ERIS faces what the player looks at, and steps sideways and back
    else if (v > .25 && (wish.x || wish.z) && !body.carry && me.act?.kind !== 'use') { const d = Math.atan2(wish.x, wish.z) - me.yaw, turn = Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * (body.gliding ? 3 : 11))); me.yaw += turn; bank = body.gliding ? clamp(-turn / Math.max(dt, .001) * .32, -.5, .5) : 0; }
    me.bank += (bank - me.bank) * (1 - Math.exp(-dt * 6));
    me.go += ((moving ? smooth(.1, 1.1, v) : 0) - me.go) * (1 - Math.exp(-dt * 12)); if (me.go < .004) me.go = 0;
    if (moving) me.phase += v * dt * eris.pace(run) * (me.act?.way < 0 || view.first && body.vx * Math.sin(me.yaw) + body.vz * Math.cos(me.yaw) < -.1 ? -1 : 1);
    if (hit > 1.2 && !snap) { const hard = clamp(hit / 6.5, .35, 1.3); if (wet) sound.play('splash', { hard }); else sound.play('land', { ground: underfoot(0), hard }); }
    if (body.grounded && hit > HARD && !wet && !snap) { me.emote = { name: 'slam', t: 0 }; me.next = null; harm(fallHarm(hit), { hard: true }); }
    if (hit > 2) { me.dip = Math.min(.17, hit * .022); if (!wet) dust.puff(body.x, body.y, body.z, 9, Math.min(2.4, hit * .28)); }
    me.dip *= Math.exp(-dt * 7); me.crouch += (me.dip - me.crouch) * (1 - Math.exp(-dt * 26));
    const foot = Math.floor(me.phase / .62); if (foot !== me.foot) { me.foot = foot; if (moving && v > .2 && hit < 1.2) sound.play('step', { ground: underfoot(wet > .1), hard: .5 + run * .5 }); if (moving && run > .5 && !wet) dust.puff(body.x, body.y, body.z, 3, .7); }

    if (v > .3 || !body.grounded || me.act) { me.still = 0; if (v > .3 && (me.walked += dt) > 3) ui.hideHint(); } else me.still = menu.open ? Math.min(me.still + dt, 2) : me.still + dt;       // time in a menu is not idling, or ERIS would sit down the moment it closes
    const { act, pose, steady, shut, tool, face: wears } = bodily(dt, { i, menu, kept, v, run, wet, bank, deep: sea - body.y });
    me.moodFor -= dt; const face = me.moodFor > 0 ? me.mood : wears ?? (act === 'reach' || grip?.wall ? 'neutral' : '');

    const r = eris.root; r.position.set(body.x, body.y + me.lag, body.z); r.rotation.y = me.yaw; r.rotation.z = me.bank + Math.sin(clock * 1.3) * .05 * me.swim; if (care?.open) { const q = care.at; r.position.set(q.x, q.y, q.z); r.rotation.set(0, q.yaw, 0); } r.updateMatrixWorld();
    const spot = me.act?.kind === 'scan' ? beamAt(me.target) : null, off = spot ? Math.hypot(spot.x - body.x, spot.z - body.z) : 0, rise = spot ? spot.y - body.y - LENS : 0, beam = spot ? clamp(Math.hypot(off, rise) - .5, .6, 10) : 1, aim = spot ? Math.atan2(rise, Math.max(.3, off - .2)) : undefined;
    eris.update(clock, { off: me.down > .5 || me.down > 0 && Math.sin(clock * 40) > 0 || hurt.blink && Math.sin(clock * 70) > 0, act, pose, steady, shut, tool, aim, go: me.go, run, dist: me.phase, dt, face, view: view.cam.position, crouch: me.crouch, ...(care?.open && { go: care.go, run: 0, dist: care.dist }), ground: care?.open ? undefined : ground, rate: care?.open ? care.rate : grip || body.swimming ? 14 : me.act?.kind === 'use' || me.emote ? 18 : 9, swap: .55, beam, grip: grip && hold(grip, dt) });
    view.away = menu.open === 'menu'; eyes.climb(view, body.grip);
    view.update({ x: body.x, y: body.y + me.lag, z: body.z, yaw: me.yaw, speed: v, eye: eyes.at(view, body, me, dt, snap, !!(body.gliding || body.swimming || body.carry || me.down || care?.open || tunes?.open || me.act && ['use', 'meet'].includes(me.act.kind))) }, dt, menu.touch || device.kind === 'pad', menu, snap);       // the camera swings in behind ERIS, because one thumb has to do both looking and pressing
    if (glide) { const k = smooth(0, .9, glide.t += dt), c = view.cam; if (k === 1) { glide = null; c.fov = view.wide; } else { c.position.lerpVectors(glide.at, c.position, k); c.quaternion.slerpQuaternions(glide.to, c.quaternion.clone(), k); c.fov = glide.fov + (view.wide - glide.fov) * k; c.updateMatrixWorld(); } c.updateProjectionMatrix(); }
    care?.film(view, W, H); tunes?.film(view); if (!aside) eyes.show(view); if (aside || care?.table || view.inside > .5 && !care?.open && !tunes?.open) { veil.off(); veil.faded.clear(); } else veil.update(view.cam.position, care?.open ? care.at : tunes?.open ? tunes.clear : body, dt, snap, !!(care?.open || tunes?.open), view.inside); hurt.update(dt, battery, body.swimming, temper.at); ui.power(battery, at.climate ? temper.at : 0); if (!hub) ui.face(view.yaw, way.update(dt, clock, body, me.deployed ? at.meters(game) : null));
    if (me.pulse > 0) { me.pulse += dt * 7; if (me.pulse > 10) me.pulse = -1; } ERIS.uniforms.uPulse.value = me.pulse;
    scenery(dt, wet * smooth(.1, 1, v) + wet * .25);

    let spotted = null; const t = me.target; view.cam.updateMatrixWorld(); if (t) { to.set(t.x, t.y, t.z).project(view.cam); if (to.z < 1) spotted = [(to.x + 1) / 2 * W, (1 - to.y) / 2 * H]; }
    teach(dt); ui.refresh({ clock, lesson: lesson && !lesson.in ? lesson.text : '', part: spare?.text || '', lead: lead(thing), goalText: goal()[0], meters: me.deployed ? at.meters(game) : null, bag: kit.bag, useText: free() ? thing?.text : '', target: t, ready: t && (busy > 0 || inReach(t)) && !holding(), barred: !!t && !busy && inReach(t) && !!blocked(t), locked: !!t && t === me.lock, busy, name: t ? [ui.log.has(t.id) && byId[t.id] ? [byId[t.id].name, !hub && pals.bond(t)].filter(Boolean).join(', ') : '', tip(t)].filter(Boolean).join(': ') : '', at: spotted });
    if ((sinceSave += dt) > 4) { sinceSave = 0; store(); }
  }

  size(innerWidth, innerHeight); step(1 / 60, true); played = file.played; ready = true;
  eris.root.visible = true;       // the launch hides ERIS once it is inside the pod
  if (film) { arrival = hub ? at.arrive({ body, me, tall: W / H < .8, pace: eris.pace(0) }) : first ? makeArrival({ pod: at.pod, works, dust, body, me, cam: view.cam, tall: W / H < .8, pace: eris.pace(0) }) : trip('back'); step(1 / 60); } else { store(); onReady(); if (first || hub) ui.firstHint(); }
  // For automated tests
  ERIS.game = { blocked, care, treat: tend, battery, temper, harm, recharge, eris, tapAt, aimAt, hidden, sizes: SIZE, rings, notes, lessons, facts, part: () => spare, moves: { MOVES, EMOTES, MEET, swim, gliding, dangle, wade, against, HELD }, nature, kit, station, planter, bay, field, post, panel, uses, pals, useOf, planet: at, garden, body, me, view, veil, ui, gl, life, targets, works, arrival: () => arrival };
  // Nothing much happens: ERIS and the camera have been still for a moment, or a menu covers the view
  const calm = () => !arrival && (!!ui.state.open || me.still > 1.5 && view.idle > 1.5 && !me.act);
  return { scene, sun: at.sun, cam: view.cam, step, size, calm, tell: ui.tell, skip: () => arrival?.skip(), white: () => arrival?.white?.() || 0, dark: () => me.down ? smooth(OFF - 1.3, OFF, me.down) : 0,
    // The ship steps aside while the star map or an ecodome is open, and comes back from wherever the camera is by then. close() hands the controls to a planet.
    // at: where ERIS is by then, if it moved.
    pause() { aside = true; store(); eyes.off(); veil.off(); ui.quiet(); input.rest(true); sound.loop('scan', 0); }, resume(cam, at) { aside = false; input.rest(false); if (at) { Object.assign(body, { x: at.x, z: at.z, vx: 0, vz: 0 }); me.yaw = at.yaw; view.yaw = at.aim + Math.PI; view.pitch = .17; } view.shift = [cam.view?.offsetX || 0, cam.view?.offsetY || 0]; glide = { t: 0, at: cam.position.clone(), to: cam.quaternion.clone(), fov: cam.fov }; }, close() { store(); eyes.off(); veil.off(); gone = true; ui.quiet(); input.rest(true); } };
}
