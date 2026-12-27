// The wildlife bay out in the field: the partner that walks along, what it can dig up or fetch, watching animals for the studies, and the patient.
// The partner is a model of its own, like the guests in the bay, so the animals of a planet carry on without it.
import * as T from 'three';
import ERIS from '../eris.js';
import { byId } from '../entries.js';
import { land } from '../land.js';
import { clamp, lerp, smooth } from '../level.js';
import { pose } from '../lively.js';
import { bake } from '../living.js';
import { covers, topAt } from '../physics.js';
import { sound } from '../sound.js';
import { BIG, FLIES } from '../station/seats.js';
import { ITEMS } from '../station/rules.js';
import { BUNDLES } from './bundles.js';
import { layOut } from './layout.js';
import { BETTER } from './gear.js';
import { finds } from './rules.js';
import { wear as dress } from './wear.js';
import { STUDIES, TOPICS } from './studies.js';

const { mat, add, group } = ERIS, PI = Math.PI, SWIFT = ['skitter', 'tilecrab'];       // these two walk sideways
const LEAPS = { hopper: { far: .9, sec: .55, up: 0, rest: [.35, 1.1], sound: 'hop' }, hushowl: { far: 3, sec: 1.5, up: .9, rest: [0, 0] } };       // patients that don't walk: metres and seconds of one leap, how high it carries them on top of their own pose, and the seconds between two
const NEAR = 1.7, LOST = 13, SEEK = [45, 80], CALM = 9, WATCH = 2.6, PATIENCE = 12;      // metres: how close a partner follows, when it catches up out of sight, how far a tracker smells (and with a finished study), how far a calmer reaches. Seconds to watch for one line, and at most
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), turn = (a, want, k) => { const d = want - a.yaw; a.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * k; };

// wild(target): an animal that could still be befriended. at: the planet, for its water. modelOf: its models. shows(): is the base up?
export function makeField(scene, { wild, bay, kit, at, modelOf, targets, animals, crops, body, eris, reach, shows, dust, places = bay.places || layOut(land, (x, z) => at.waterAt(x, z)) }) {
  bay.places = places;      // kept in the save, because water that comes and goes would change where there is room
  const { patient } = bay, wet = (x, z) => at.waterAt(x, z), loot = finds(crops, bay.helpers), name = id => byId[id].name.toLowerCase(), any = list => list[Math.floor(Math.random() * list.length)];
  const floor = (x, z, y) => { let f = land.heightAt(x, z); for (const s of land.solids) if (!s.off && covers(s, x, z, .05)) { const q = topAt(s, x, z); if (q <= y + .4 && q > f) f = q; } return f; };
  const shut = (x, z, y, pad = .22) => land.heightAt(x, z) < -40 || land.solids.some(s => !s.off && covers(s, x, z, pad) && topAt(s, x, z) > y + .4 && s.y0 < y + .6);

  // --- Mounds and bundles
  const earth = mat('#7a5f48', { rough: 1 }), cloth = mat('#e8c78a', { rough: .9 }), cord = mat('#b98a4e', { rough: .6 }), spark = mat('#ffcf6a', { glow: 1.3 }), glint = new T.OctahedronGeometry(.11, 0);
  const mounds = places.mounds.map((p, i) => { const g = group(scene, [p.x, p.y, p.z], 'mound'); add(g, new T.IcosahedronGeometry(.34, 0), earth, [0, 0, 0]).scale.set(1.2, .42, 1); for (const [x, z, r] of [[.34, .12, .1], [-.3, .22, .13], [.06, -.36, .09]]) add(g, new T.DodecahedronGeometry(r, 0), earth, [x, .02, z]); bake(g); for (const m of g.children) m.castShadow = false; g.visible = false; return { key: 'mound' + i, g, at: { x: p.x, y: p.y + .3, z: p.z } }; });
  const bundles = BUNDLES[bay.here].map((p, i) => { const g = group(scene, [p.x, p.y, p.z], 'bundle'); add(g, new T.IcosahedronGeometry(.24, 0), cloth, [0, .18, 0]).scale.y = .85; add(g, new T.TorusGeometry(.225, .025, 4, 9), cord, [0, .18, 0], [0, .4, 0]); add(g, new T.ConeGeometry(.1, .16, 5), cloth, [0, .42, 0], [PI, 0, 0]); bake(g); const m = add(g, glint, spark, [0, .95, 0]); m.castShadow = false; g.visible = false; return { key: 'bundle' + i, g, m, at: { x: p.x, y: p.y + .3, z: p.z } }; });

  // --- The partner
  let a = null, gear = [], shown = '', ui = null, feel = () => {}, store = () => {}, clock = 0;
  const spot = { x: 0, y: -99, z: 0 };
  function appear() {      // beside and a little behind ERIS
    for (const w of [2.6, -2.6, PI, 1.6, -1.6, 0]) { const x = body.x + Math.sin(a.face + w) * 1.5, z = body.z + Math.cos(a.face + w) * 1.5; if (!shut(x, z, body.y)) { Object.assign(a, { x, z }); break; } if (w === 0) Object.assign(a, { x: body.x, z: body.z }); }
    a.y = floor(a.x, a.z, body.y + .4); a.show = 0; a.stuck = 0; a.v = 0;
  }
  function swap(id) {
    a?.g.removeFromParent(); a = null; gear = []; shown = id; if (!id) return; const made = modelOf(id), { g, pose } = made; if (kit.gear.has(id)) { dress(id, made); g.traverse(o => { if (o.name === 'gear') gear.push(o); }); } const size = BIG.includes(id) ? .85 : 1; g.scale.setScalar(size); scene.add(g); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    a = { id, g, pose, size, fly: FLIES.includes(id), seed: 3, walked: 0, yaw: 0, face: 0, v: 0, x: 0, y: 0, z: 0, show: 0, on: true, job: null, treat: '', side: SWIFT.includes(id) ? PI / 2 : 0, stuck: 0 }; appear();
  }
  // One step toward a place. It feels its way round what is in the way, and gives up after a while. Returns how far it still is.
  function walk(to, speed, dt, gap = .15) {
    const dx = to.x - a.x, dz = to.z - a.z, d = Math.hypot(dx, dz), want = d > gap ? Math.min(speed, (d - gap) * 3 + .2) : 0; a.v += (want - a.v) * (1 - Math.exp(-dt * 7)); if (d <= gap || a.v < .03) return d; const yaw = Math.atan2(dx, dz);
    for (const w of [0, .6, -.6, 1.2, -1.2, 1.9, -1.9]) { const q = yaw + w * (a.hand || 1), x = a.x + Math.sin(q) * a.v * dt, z = a.z + Math.cos(q) * a.v * dt, look = a.fly ? .1 : .3; if (!a.fly && shut(x + Math.sin(q) * look, z + Math.cos(q) * look, a.y)) continue; if (w) a.stuck += dt; else a.stuck = Math.max(0, a.stuck - dt * .5); a.x = x; a.z = z; a.walked += a.v * dt; turn(a, q + a.side, 1 - Math.exp(-dt * 8)); return d; }
    a.stuck += dt * 2; a.v = 0; a.hand = -(a.hand || 1); return d;
  }
  const rest = () => { const top = Math.max(floor(a.x, a.z, a.y), wet(a.x, a.z) - .12); return a.fly ? Math.max(top + .9, body.y + 1.25) + Math.sin(clock * 1.7) * .12 : top; };
  const more = () => bay.studied(a.id) ? 1 : 0, geared = () => kit.gear.has(a.id);
  function pay(list, n, title) {
    const k = any(list), got = n + more() * (geared() && bay.skill === 'fetch' ? 2 : 1); kit.gain(k, got); sound.play('pop'); ui.tell(title, `${got} ${ITEMS[k].name.toLowerCase()}, now in the satchel.`, { keep: false, sec: 5 }); feel('happy', 2.4, .2); store();
  }
  // What it does when it isn't just following
  const JOBS = {
    track(j, dt) {
      const t = j.to; if (t.on === false || ui.log.has(t.id) && !wild(t) || j.t > 90) return false; const d = Math.hypot(t.x - body.x, t.z - body.z), ahead = Math.min(d - 1.6, 6.5), k = Math.max(0, ahead) / (d || 1), p = { x: body.x + (t.x - body.x) * k, z: body.z + (t.z - body.z) * k };
      if (dist(a, body) < 8.5) walk(p, 4.4, dt, .5); else a.v *= Math.exp(-dt * 7); if (a.v < .2) turn(a, Math.atan2(t.x - a.x, t.z - a.z), 1 - Math.exp(-dt * 6)); if (d < 3.2 || a.stuck > 2.5) a.stuck = 0;
      if ((j.say -= dt) < 0) { j.say = 3.5; sound.play(a.id, { at: a, treat: d < 5 }); } if (d < 4 && !j.there) { j.there = true; feel('alert', 2, 0); ui.tell('It found something', `The ${name(a.id)} has stopped, and is looking right at it.`, { keep: false, sec: 5 }); } return true;
    },
    dig(j, dt) {
      const far = walk(j.to.at, 3, dt, .5); if (far > .6 && j.t < 6) return true; a.v = 0; a.treat = 'eat'; j.dug = (j.dug || 0) + dt; if ((j.say -= dt) < 0) { j.say = .45; sound.play('dig', { at: a }); dust.puff(j.to.at.x, j.to.at.y - .2, j.to.at.z, 4, 1); }
      if (j.dug < 2.2) return true; bay.empty(j.to.key); const rare = `rare_${bay.here}`; if (ITEMS[rare] && Math.random() < (geared() ? BETTER.rare : .16)) { kit.gain(rare, 1); sound.play('found'); ui.tell(ITEMS[rare].name, 'It was buried deep, and it looks different from the others. The greenhouse can grow it.', { sec: 8 }); feel('surprised', 2.6, .2); store(); } else pay(loot, 1, 'Dug up'); return false;
    },
    fetch(j, dt) {
      const out = j.phase !== 'back', to = out ? j.to.at : { x: body.x, z: body.z }, d = Math.hypot(to.x - a.x, to.z - a.z), speed = 5.2, dx = to.x - a.x, dz = to.z - a.z, go = Math.min(d, speed * dt); if (d > .01) { a.x += dx / d * go; a.z += dz / d * go; turn(a, Math.atan2(dx, dz), 1 - Math.exp(-dt * 8)); } a.v = go / dt; a.walked += go;
      j.lift = out ? j.to.at.y + .1 : lerp(j.to.at.y, body.y + 1.2, smooth(j.far || 6, 1.4, d)); if (out && d < .25) { j.wait = (j.wait || 0) + dt; a.v = 0; if (j.wait > .8) { j.phase = 'back'; j.far = Math.hypot(body.x - a.x, body.z - a.z); bay.empty(j.to.key); sound.play(a.id, { at: a, treat: true }); } } if (!out && d < 1.3) { pay(loot, geared() ? 4 : 2, 'Fetched'); return false; } return j.t < 40;
    },
  };
  const start = (kind, to) => { a.job = { kind, to, t: 0, say: 0 }; a.stuck = 0; sound.play(a.id, { at: a, treat: true }); feel('happy', 1.6, .1); };

  // --- The patient: lies where it was found, is carried to the bay, and lives near the base once it is well
  const lying = { id: patient.id, x: places.patient.x, y: places.patient.y + .4, z: places.patient.z, on: false }, sick = modelOf(patient.id), p = { id: patient.id, g: sick.g, pose: sick.pose, size: patient.size, seed: 1, walked: 0, yaw: 1, v: 0, x: lying.x, y: places.patient.y, z: lying.z, on: true, wait: 3, tx: lying.x, tz: lying.z, treat: '', hop: 0, air: 0, lift: 0 }; lying.a = p; targets.push(lying); sick.g.scale.setScalar(patient.size); let carried = false, met = false;
  const band = mat('#e8674f', { rough: .9 }), chest = eris.root.getObjectByName('chest'), lap = group(chest, [0, -.02, .3], 'lap'); scene.add(sick.g); sick.g.visible = false;
  // Walks to where it wants to be, or gets there in leaps
  function wander(dt) {
    const way = LEAPS[p.id], l = p.leap; if (l) { l.t = Math.min(1, l.t + dt / l.sec); p.x = lerp(l.x0, l.x1, l.t); p.z = lerp(l.z0, l.z1, l.t); p.lift = Math.sin(l.t * PI) * way.up; p.hop = l.t; p.air = Math.min(1, Math.min(l.t, 1 - l.t) * 8); if (l.t === 1) { p.leap = null; p.hop = p.air = p.lift = 0; p.pause = way.rest[0] + Math.random() * (way.rest[1] - way.rest[0]); } return; }
    const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz), to = Math.atan2(dx, dz), stop = () => { p.tx = p.x; p.tz = p.z; };
    if (way) {
      p.v = 0; if (p.treat || d < .25 || (p.pause = (p.pause || 0) - dt) > 0) return; turn(p, to, Math.min(1, dt * 12)); if (Math.cos(to - p.yaw) < .97) return;
      const far = Math.min(d, way.far), x = p.x + dx / d * far, z = p.z + dz / d * far; if ([.25, .5, .75, 1].some(k => shut(lerp(p.x, x, k), lerp(p.z, z, k), p.y))) return stop(); p.leap = { t: 0, sec: way.sec * Math.max(.7, far / way.far), x0: p.x, z0: p.z, x1: x, z1: z }; if (way.sound) sound.play(way.sound, { at: p, reach: 10 }); return;
    }
    p.v += ((d > .15 && !p.treat ? .5 : 0) - p.v) * Math.min(1, dt * 5); if (d <= .15) return; const x = p.x + dx / d * p.v * dt, z = p.z + dz / d * p.v * dt; if (shut(x, z, p.y)) return stop(); p.x = x; p.z = z; p.walked += p.v * dt; turn(p, to, Math.min(1, dt * 4));
  }
  const mark = add(scene, glint, spark, [lying.x, places.patient.y + 1.5, lying.z]); mark.castShadow = false; mark.visible = false; let ring = null;
  function wear() { if (ring) return; const b = new T.Box3().setFromObject(sick.g), w = patient.id === 'hopper' ? .195 : clamp((b.max.x - b.min.x) / patient.size * .22, .07, .16); ring = add(sick.g, new T.TorusGeometry(w, .022, 5, 10), band, [0, (b.max.y - b.min.y) / patient.size * .42, .02], [PI / 2, 0, 0]); sick.g.updateMatrixWorld(true); sick.g.children.find(o => o.isGroup)?.attach(ring); }       // on its body, so that it goes along in a leap
  function lift(on) { carried = on; if (on) { lap.add(sick.g); sick.g.position.set(0, -.12, 0); sick.g.rotation.set(0, PI / 2, 0); sick.g.scale.setScalar(patient.size * .72); } else { scene.add(sick.g); sick.g.scale.setScalar(patient.size); } }

  // --- Studies: watch an animal that is in the log, from a little way off and without moving
  let eyed = null, watch = 0; const notes = new Map(), spent = {};       // spent: seconds of watching each kind of animal since its last new line
  function doing(t) {      // which of the three topics it is showing right now
    const n = notes.get(t), b = t.a, near = animals.some(o => o !== b && o.on && Math.hypot(o.x - t.x, o.z - t.z) < 5) || a && dist(a, t) < 4 || Math.hypot(t.x - body.x, t.z - body.z) < 3.6, eats = b?.down || b?.treat === 'eat' || n.speed > .15, rests = !b?.down && n.speed < .1 || b?.sleep > .3 || b?.rest > .5;
    return [eats, rests, near].map((ok, i) => ok && !bay.seen(t.id, i));
  }
  const canStudy = t => !!t && t.on !== false && STUDIES[t.id] && ui.log.has(t.id) && !bay.studied(t.id) && Math.hypot(t.x - body.x, t.z - body.z) < Math.max(12, reach[t.id] || 0);
  function study(dt, me) {
    const t = me.target, ok = canStudy(t) && !me.act && !ui.state.open && !ui.telling && (body.grounded || body.swimming) && Math.hypot(body.vx, body.vz) < .4; if (!ok || t !== eyed) { eyed = ok ? t : null; watch = 0; if (eyed) notes.set(t, { x: t.x, y: t.y, z: t.z, speed: 0 }); return; }
    const n = notes.get(t), v = Math.hypot(t.x - n.x, t.y - n.y, t.z - n.z) / Math.max(dt, .001); n.speed += (Math.min(v, 6) - n.speed) * Math.min(1, dt * 2); Object.assign(n, { x: t.x, y: t.y, z: t.z }); const seen = doing(t).findIndex(Boolean); spent[t.id] = (spent[t.id] || 0) + dt;
    // Some animals never sit still, and some are always alone. Whoever keeps watching sees the rest of it too.
    const i = seen < 0 && spent[t.id] > PATIENCE ? [0, 1, 2].find(k => !bay.seen(t.id, k)) : seen; watch = i < 0 ? Math.max(0, watch - dt) : watch + dt;
    if (watch < WATCH) return; watch = 0; const r = bay.study(t.id, i); if (!r) return; spent[t.id] = 0; sound.play(r === 'page' ? 'complete' : 'found'); feel(r === 'page' ? 'love' : 'happy', 2.4, .2); const lines = bay.lines(t.id), skill = bay.helpers.includes(t.id);
    ui.tell(TOPICS[i], r === 'page' ? `${STUDIES[t.id][i]} That completes the study.${skill ? ' It is now better at its skill.' : ''}` : STUDIES[t.id][i], { keep: false, kind: `${byId[t.id].name}, ${lines} of 3`, id: t.id, sec: r === 'page' ? 9 : 6 }); store();
  }

  const uses = game => [
    { get text() { return a && bay.skill === 'track' ? `Ask the ${name(a.id)} to search` : a ? `Pet the ${name(a.id)}` : ''; }, only: 'partner', quiet: true, move: 'look', at: spot, r: 2.4, on: () => !!a && shows() && !a.job, run() {
      if (bay.skill !== 'track') { a.treat = 'pet'; a.pet = 1.8; sound.play(a.id, { at: a, treat: true }); return feel('love', 2, .2); }
      const near = ok => targets.filter(t => t.on !== false && byId[t.id] && ok(t) && (!at.sees || at.sees(t))).map(t => ({ t, d: Math.hypot(t.x - body.x, t.z - body.z) })).filter(q => q.d < SEEK[more()] + (geared() ? BETTER.seek : 0) && q.d > 1).sort((x, y) => x.d - y.d)[0], list = near(t => !ui.log.has(t.id)) || near(wild);       // with nothing left to scan close by, it looks for animals that are still wild
      if (list) { start('track', list.t); ui.tell('It has a scent', `Follow the ${name(a.id)}. It waits when ERIS falls behind.`, { keep: false, sec: 5 }); } else { a.treat = 'pet'; a.pet = 1.4; feel('confused', 2.2, .1); ui.tell('Nothing new here', `The ${name(a.id)} turned in a circle and sat down. Everything close by is in the log already, and nothing here is still wild. Or it is hiding.`, { keep: false, sec: 6 }); }
    } },
    ...mounds.map((m, i) => ({ get text() { return bay.skill === 'dig' ? `Let the ${name(bay.partner)} dig` : 'Look at the mound'; }, only: 'mound' + i, move: 'look', at: m.at, r: 2.6, on: () => shows() && bay.full(m.key) && !a?.job && m.at.y > wet(m.at.x, m.at.z), run() {
      if (bay.skill === 'dig') start('dig', m); else ui.tell('Loose earth', `Something is buried here, too deep for ERIS's hands. The ${name(bay.helpers.find(k => bay.skillOf(k) === 'dig'))} could dig it up.`, { sec: 7 }); } })),
    ...bundles.map((b, i) => ({ get text() { return bay.skill === 'fetch' && !close(b) ? `Send the ${name(bay.partner)} up` : close(b) ? 'Take the bundle' : 'Look at the bundle'; }, only: 'bundle' + i, move: 'look', at: b.at, r: 6, tall: 9, on: () => shows() && bay.full(b.key) && b.at.y > wet(b.at.x, b.at.z) && !a?.job, run() {
      if (close(b)) { bay.empty(b.key); const k = any(loot); kit.gain(k, 2); sound.play('pop'); feel('happy', 2.4, .2); ui.tell('Taken by hand', `2 ${ITEMS[k].name.toLowerCase()}, now in the satchel.`, { keep: false, sec: 5 }); return store(); }
      if (bay.skill === 'fetch') start('fetch', b); else ui.tell('Out of reach', `Something is tied up in a bundle up there. The ${name(bay.helpers.find(k => bay.skillOf(k) === 'fetch'))} could bring it down.`, { sec: 7 }); } })),
    { get text() { return bay.stage === 'free' ? `Say hello to the ${name(patient.id)}` : `Pick up the ${name(patient.id)}`; }, get move() { return bay.stage === 'free' ? 'look' : 'lift'; }, at: lying, r: 2.4, on: () => shows() && (bay.stage === 'wild' && !carried || bay.stage === 'free'), run() {
      if (bay.stage === 'free') { p.treat = 'pet'; p.pet = 2; sound.play(p.id, { at: p, treat: true }); return feel('love', 2.6, .2); }
      if (game.busy()) { feel('speechless', 2, .1); return ui.tell('Hands full', 'ERIS needs both hands to carry it. Put down what it is holding first.', { keep: false, sec: 6 }); }
      lift(true); sound.play(p.id, { at: p }); feel('speechless', 2.6, .3); ui.tell('Hurt', `${patient.found} Carry it to the wildlife bay.`, { kind: patient.name, sec: 10 }); } },
  ], close = b => Math.hypot(b.at.x - body.x, b.at.z - body.z) < 1.8 && Math.abs(b.at.y - body.y) < 1.8;

  return {
    uses, places, holding: () => carried, get partner() { return a; }, get watching() { return eyed && watch > .25 ? watch / WATCH : 0; }, drop() { if (carried) lift(false); },
    // Put the patient on the table, when ERIS comes to the bay with it
    hand() { if (!carried || !bay.lay()) return false; lift(false); sound.play('pop'); store(); return true; },
    // film: a cinematic plays, so nobody is around
    update(dt, t, game, film) {
      ({ ui, feel, store } = game); clock = t; const up = shows() && !film; if (bay.partner !== shown) swap(bay.partner); for (const o of gear) o.visible = kit.wears(shown);
      body.hush = false;
      for (const m of mounds) m.g.visible = up && bay.full(m.key) && dist(m.at, body) < 40 && m.at.y > wet(m.at.x, m.at.z);
      for (const b of bundles) { b.g.visible = up && bay.full(b.key) && b.at.y > wet(b.at.x, b.at.z) && dist(b.at, body) < 45; if (b.g.visible) { b.m.rotation.y = t * 1.6; b.m.position.y = .95 + Math.sin(t * 2.4) * .06; } }
      if (a) {
        a.g.visible = up; if (up) {
          a.face = game.me.yaw; const d = dist(a, body), away = body.gliding || body.carry || !body.grounded && Math.abs(a.y - body.y) > 3; a.show = Math.min(1, a.show + dt * 2.5);
          if (!a.job && !away && (d > LOST || Math.abs(a.y - body.y) > 3.2 && body.grounded || a.stuck > 1.6 && d > 3)) appear();
          if (a.pet > 0 && (a.pet -= dt) <= 0) a.treat = '';
          if (a.job) { a.job.t += dt; const j = a.job; if (!JOBS[j.kind](j, dt)) { a.job = null; a.treat = ''; } } else if (d > NEAR + (a.v > .1 ? 0 : .9)) walk(body, Math.max(1.6, Math.min(6.2, Math.hypot(body.vx, body.vz) * 1.08 + (d - NEAR) * .8)), dt, NEAR); else { a.v *= Math.exp(-dt * 8); a.stuck = 0; }
          const y = a.job?.lift ?? rest(); a.y += (y - a.y) * (Math.abs(y - a.y) > 4 && !a.job ? 1 : Math.min(1, dt * (a.job?.lift !== undefined ? 5 : 12))); a.g.position.set(a.x, a.y, a.z); a.g.rotation.y = a.yaw; a.g.scale.setScalar(Math.max(.01, a.size * smooth(0, 1, a.show))); if (a.life) a.life.tall = 1; pose(a, dt, t + 3, body);
          Object.assign(spot, { x: a.x, y: a.y + (a.fly ? 0 : .35), z: a.z }); body.hush = bay.skill === 'calm' && d < CALM + more() * 5 + (geared() ? BETTER.calm : 0);
        }
      }
      // The patient
      const there = up && !carried && (bay.stage === 'wild' || bay.stage === 'free'); if (!carried) { sick.g.visible = there && Math.hypot(p.x - body.x, p.z - body.z) < 50; mark.visible = there && bay.stage === 'wild'; } else { mark.visible = false; sick.g.visible = up; sick.pose?.(t * .4, 0, { walked: 0, treat: '' }); }
      lying.on = there;
      if (mark.visible) { mark.rotation.y = t * 1.6; mark.position.y = places.patient.y + 1.5 + Math.sin(t * 2.4) * .07; }
      if (sick.g.visible && !carried) {
        if (bay.stage === 'free') {
          wear(); if (p.pet > 0 && (p.pet -= dt) <= 0) p.treat = ''; if ((p.wait -= dt) < 0) { p.wait = 4 + Math.random() * 7; const w = Math.random() * 6.3, r = Math.random() * 3, x = places.patient.x + Math.cos(w) * r, z = places.patient.z + Math.sin(w) * r; if (!shut(x, z, p.y) && wet(x, z) < land.heightAt(x, z)) { p.tx = x; p.tz = z; } }
          wander(dt); p.y = land.heightAt(p.x, p.z) + p.lift; sick.g.position.set(p.x, p.y, p.z); sick.g.rotation.y = p.yaw; pose(p, dt, t, body);
        } else { p.x = places.patient.x; p.z = places.patient.z; p.y = places.patient.y; sick.g.position.set(p.x, p.y, p.z); sick.g.rotation.set(0, 1, .22 + Math.sin(t * 1.3) * .02); sick.pose?.(t * .35, 0, { walked: 0, treat: '' }); if (!met && Math.hypot(p.x - body.x, p.z - body.z) < 9 && !ui.telling && !game.me.act) { met = true; sound.play(p.id, { at: p }); feel('surprised', 2.2, .2); } }
        Object.assign(lying, { x: p.x, y: p.y + .4, z: p.z });
      }
      if (up) study(dt, game.me);
    },
  };
}
