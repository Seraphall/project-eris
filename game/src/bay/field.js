// The wildlife bay out in the field: the partner that walks along, what it can dig up or fetch, and watching animals for the studies. The hurt animals are in nursed.js.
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
import { layOut, makeSpots } from './layout.js';
import { makeNursed } from './nursed.js';
import { calm } from '../nature/worlds.js';
import { BETTER } from './gear.js';
import { finds } from './rules.js';
import { wear as dress } from './wear.js';
import { STUDIES, TOPICS } from './studies.js';
import { makeStage } from '../acts/stage.js';
import { EFFECTS } from '../sfx.js';

const { mat, add, group } = ERIS, PI = Math.PI, SWIFT = ['skitter', 'tilecrab'];       // these two walk sideways
const NEAR = 1.7, LOST = 13, SEEK = [45, 80], CALM = 9;      // metres: how close a partner follows, when it catches up out of sight, how far a tracker smells (and with a finished study), how far a calmer reaches
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), turn = (a, want, k) => { const d = want - a.yaw; a.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * k; };

// wild(target): an animal that could still be befriended. at: the planet, for its water. modelOf: its models. shows(): is the base up?
export function makeField(scene, { wild, bay, kit, at, modelOf, targets, animals, crops, body, eris, reach, shows, dust, sees = () => true, busy, places = bay.places || layOut(land, (x, z) => at.waterAt(x, z), (x, z) => calm(bay.here, x, z)) }) {
  bay.places = places;      // kept in the save, because water that comes and goes would change where there is room
  const wet = (x, z) => at.waterAt(x, z), loot = finds(crops, bay.helpers), name = id => byId[id].name.toLowerCase(), any = list => list[Math.floor(Math.random() * list.length)];
  const floor = (x, z, y) => { let f = land.heightAt(x, z); for (const s of land.solids) if (!s.off && covers(s, x, z, .05)) { const q = topAt(s, x, z); if (q <= y + .4 && q > f) f = q; } return f; };
  const shut = (x, z, y, pad = .22) => land.heightAt(x, z) < -40 || land.solids.some(s => !s.off && covers(s, x, z, pad) && topAt(s, x, z) > y + .4 && s.y0 < y + .6);

  // --- Mounds and bundles
  const earth = mat('#7a5f48', { rough: 1 }), cloth = mat('#e8c78a', { rough: .9 }), cord = mat('#b98a4e', { rough: .6 }), spark = mat('#ffcf6a', { glow: 1.3 }), glint = new T.OctahedronGeometry(.11, 0);
  const mounds = places.mounds.map((p, i) => { const g = group(scene, [p.x, p.y, p.z], 'mound'); add(g, new T.IcosahedronGeometry(.34, 0), earth, [0, 0, 0]).scale.set(1.2, .42, 1); for (const [x, z, r] of [[.34, .12, .1], [-.3, .22, .13], [.06, -.36, .09]]) add(g, new T.DodecahedronGeometry(r, 0), earth, [x, .02, z]); bake(g); for (const m of g.children) m.castShadow = false; g.visible = false; return { key: 'mound' + i, g, at: { x: p.x, y: p.y + .3, z: p.z } }; });
  const bundles = BUNDLES[bay.here].map((p, i) => { const g = group(scene, [p.x, p.y, p.z], 'bundle'); add(g, new T.IcosahedronGeometry(.24, 0), cloth, [0, .18, 0]).scale.y = .85; add(g, new T.TorusGeometry(.225, .025, 4, 9), cord, [0, .18, 0], [0, .4, 0]); add(g, new T.ConeGeometry(.1, .16, 5), cloth, [0, .42, 0], [PI, 0, 0]); bake(g); const m = add(g, glint, spark, [0, .95, 0]); m.castShadow = false; g.visible = false; return { key: 'bundle' + i, g, m, at: { x: p.x, y: p.y + .3, z: p.z } }; });

  // --- The partner
  let a = null, gear = [], shown = '', ui = null, feel = () => {}, store = () => {}, clock = 0;
  const spot = { x: 0, y: -99, z: 0, get a() { return a; } };
  function appear() {      // beside and a little behind ERIS
    for (const w of [2.6, -2.6, PI, 1.6, -1.6, 0]) { const x = body.x + Math.sin(a.face + w) * 1.5, z = body.z + Math.cos(a.face + w) * 1.5; if (!shut(x, z, body.y)) { Object.assign(a, { x, z }); break; } if (w === 0) Object.assign(a, { x: body.x, z: body.z }); }
    a.y = floor(a.x, a.z, body.y + .4); a.show = 0; a.stuck = 0; a.v = 0;
  }
  function swap(id) {
    a?.g.removeFromParent(); a = null; gear = []; shown = id; if (!id) return; const made = modelOf(id), { g, pose } = made; if (kit.gear.has(id)) { dress(id, made); g.traverse(o => { if (o.name === 'gear') gear.push(o); }); } const size = BIG.includes(id) ? .85 : 1; g.scale.setScalar(size); scene.add(g); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    a = { id, g, pose, size, fly: FLIES.includes(id), seed: 3, walked: 0, yaw: 0, face: 0, v: 0, x: 0, y: 0, z: 0, show: 0, on: true, friend: true, helper: true, target: spot, call: null, near: false, job: null, treat: '', side: SWIFT.includes(id) ? PI / 2 : 0, stuck: 0 }; appear();
  }
  // One step toward a place. It feels its way round what is in the way, and gives up after a while. Returns how far it still is.
  function walk(to, speed, dt, gap = .15) {
    const dx = to.x - a.x, dz = to.z - a.z, d = Math.hypot(dx, dz), want = d > gap ? Math.min(speed, (d - gap) * 3 + .2) : 0; a.v += (want - a.v) * (1 - Math.exp(-dt * 7)); if (d <= gap || a.v < .03) return d; const yaw = Math.atan2(dx, dz);
    for (const w of [0, .6, -.6, 1.2, -1.2, 1.9, -1.9]) { const q = yaw + w * (a.hand || 1), x = a.x + Math.sin(q) * a.v * dt, z = a.z + Math.cos(q) * a.v * dt, look = a.fly ? .1 : .3; if (!a.fly && shut(x + Math.sin(q) * look, z + Math.cos(q) * look, a.y)) continue; if (w) a.stuck += dt; else a.stuck = Math.max(0, a.stuck - dt * .5); a.x = x; a.z = z; a.walked += a.v * dt; turn(a, q + a.side, 1 - Math.exp(-dt * 8)); return d; }
    a.stuck += dt * 2; a.v = 0; a.hand = -(a.hand || 1); return d;
  }
  // To where ERIS's hand waits for it, and then it stays there
  function come(to, dt) {
    const dx = to.x - a.x, dz = to.z - a.z, d = Math.hypot(dx, dz), high = a.fly ? Math.abs(to.y - a.y) : 0; if (d > .6 && !a.near && !a.fly) { walk(to, 2.8, dt); return; }
    const go = Math.min(d, dt * Math.max(.5, Math.min(2.6, d * 6))); if (d > .001) { a.x += dx / d * go; a.z += dz / d * go; } a.walked += go; a.v = 0; turn(a, to.yaw, 1 - Math.exp(-dt * 6)); a.near = d < .25 && high < .25 && Math.cos(to.yaw - a.yaw) > .9;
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

  // --- The hurt animals. Saves from before there were two of them don't know where the first one lies, so that is worked out again.
  if (!places.first) places.first = layOut(land, wet, (x, z) => calm(bay.here, x, z)).first || places.patient; let look = null; const where = () => (look ||= makeSpots(land, wet, [places.patient, places.first, ...places.mounds], (x, z) => calm(bay.here, x, z)))();
  const nursed = makeNursed(scene, { bay, modelOf, targets, body, eris, shows, wet, shut, places: where });

  // --- Studies: ERIS stands still, and the animals show what they do. Each of the three lines is a scene in acts/, and it is only written down once the player has seen it.
  const stage = makeStage(scene, { animals, modelOf, targets, solids: land.solids, floor, height: land.heightAt, wet, dust, sound: (name, o) => { if (EFFECTS[name]) sound.play(name, o); }, body, busy }), waiting = []; let still = 0, watching = 0;
  const near = p => Math.hypot(p.x - body.x, p.z - body.z) < Math.max(12, reach[p.id] || 0), canStudy = t => !!t && t.on !== false && STUDIES[t.id] && ui.log.has(t.id) && !bay.studied(t.id) && near(t), actor = t => animals.find(o => o.target === t);
  // sees(target): is it on the screen, with nothing in front of it?
  const inView = q => canStudy(q.a.target) && still > 0 && sees(q.a.target);
  function note(id, i) {
    const r = bay.study(id, i); if (!r) return; sound.play(r === 'page' ? 'complete' : 'found'); feel(r === 'page' ? 'love' : 'happy', 2.4, .2); const lines = bay.lines(id), skill = bay.helpers.includes(id);
    ui.tell(TOPICS[i], r === 'page' ? `${STUDIES[id][i]} That completes the study.${skill ? ' It is now better at its skill.' : ''}` : STUDIES[id][i], { keep: false, kind: `${byId[id].name}, ${lines} of 3`, id, sec: r === 'page' ? 9 : 6 }); store();
  }
  function study(dt, me) {
    const quiet = !me.act && !ui.state.open && (body.grounded || body.swimming) && Math.hypot(body.vx, body.vz) < .6; still = quiet ? still + dt : 0; let want = null;
    if (still > .7 && !stage.on.some(q => q.ps.some(p => p.a.target === me.target) && !bay.seen(q.id, q.line) && q.phase !== 'go')) { const t = canStudy(me.target) ? me.target : animals.map(o => o.target).filter(t => canStudy(t) && sees(t)).sort((p, q) => dist(p, body) - dist(q, body))[0], o = t && actor(t); if (o) want = { a: o, lines: [0, 1, 2].filter(i => !bay.seen(o.id, i)) }; }
    stage.update(dt, clock, { want, look: inView, calm: false, onSeen: (id, i) => { if (ui.log.has(id) && !bay.seen(id, i) && !waiting.some(q => q[0] === id && q[1] === i)) waiting.push([id, i]); } });
    const live = stage.on.find(q => q.phase !== 'go' && !q.done && canStudy(q.a.target) && !bay.seen(q.id, q.line)); watching = !live ? 0 : inView(live) ? 2 : 1; if (waiting.length && !ui.telling && !ui.state.open) note(...waiting.shift());
  }

  const uses = (game, care) => [
    { get text() { return a && bay.skill === 'track' ? `Ask the ${name(a.id)} to search` : a ? `Pet the ${name(a.id)}` : ''; }, only: 'partner', quiet: true, move: 'look', at: spot, r: 2.4, on: () => !!a && shows() && !a.job, get meet() { return bay.skill !== 'track'; }, pet: true, run() {       // petted the same way as any friend, see meet() in pals.js
      const near = ok => targets.filter(t => t.on !== false && byId[t.id] && ok(t) && (!at.sees || at.sees(t))).map(t => ({ t, d: Math.hypot(t.x - body.x, t.z - body.z) })).filter(q => q.d < SEEK[more()] + (geared() ? BETTER.seek : 0) && q.d > 1).sort((x, y) => x.d - y.d)[0], list = near(t => !ui.log.has(t.id)) || near(wild);       // with nothing left to scan close by, it looks for animals that are still wild
      if (list) { start('track', list.t); ui.tell('It has a scent', `Follow the ${name(a.id)}. It waits when ERIS falls behind.`, { keep: false, sec: 5 }); } else { a.treat = 'pet'; a.pet = 1.4; feel('confused', 2.2, .1); ui.tell('Nothing new here', `The ${name(a.id)} turned in a circle and sat down. Everything close by is in the log already, and nothing here is still wild. Or it is hiding.`, { keep: false, sec: 6 }); }
    } },
    ...mounds.map((m, i) => ({ get text() { return bay.skill === 'dig' ? `Let the ${name(bay.partner)} dig` : 'Look at the mound'; }, only: 'mound' + i, move: 'look', at: m.at, r: 2.6, on: () => shows() && bay.full(m.key) && !a?.job && m.at.y > wet(m.at.x, m.at.z), run() {
      if (bay.skill === 'dig') start('dig', m); else ui.tell('Loose earth', `Something is buried here, too deep for ERIS's hands. The ${name(bay.helpers.find(k => bay.skillOf(k) === 'dig'))} could dig it up.`, { sec: 7 }); } })),
    ...bundles.map((b, i) => ({ get text() { return bay.skill === 'fetch' && !close(b) ? `Send the ${name(bay.partner)} up` : close(b) ? 'Take the bundle' : 'Look at the bundle'; }, get quiet() { return bay.skill !== 'fetch' && !close(b); }, only: 'bundle' + i, move: 'look', at: b.at, r: 6, tall: 9, on: () => shows() && bay.full(b.key) && b.at.y > wet(b.at.x, b.at.z) && !a?.job, run() {
      if (close(b)) { bay.empty(b.key); const k = any(loot); kit.gain(k, 2); sound.play('pop'); feel('happy', 2.4, .2); ui.tell('Taken by hand', `2 ${ITEMS[k].name.toLowerCase()}, now in the satchel.`, { keep: false, sec: 5 }); return store(); }
      if (bay.skill === 'fetch') start('fetch', b); else ui.tell('Out of reach', `Something is tied up in a bundle up there. The ${name(bay.helpers.find(k => bay.skillOf(k) === 'fetch'))} could bring it down.`, { sec: 7 }); } })),
    ...nursed.uses(game, care),
  ], close = b => Math.hypot(b.at.x - body.x, b.at.z - body.z) < 1.8 && Math.abs(b.at.y - body.y) < 1.8;

  return {
    uses, places, holding: nursed.holding, nursed, shut, wet, where, get partner() { return a; }, stage, get watching() { return watching; }, drop: nursed.drop,
    // Put the patient on the table, when ERIS comes to the bay with it
    hand() { if (!nursed.hand()) return false; store(); return true; },
    // film: a cinematic plays, so nobody is around. busy: the hurt animal that is being treated right now
    update(dt, t, game, film, busy) {
      ({ ui, feel, store } = game); clock = t; const up = shows() && !film; if (bay.partner !== shown) swap(bay.partner); for (const o of gear) o.visible = kit.wears(shown);
      body.hush = false;
      for (const m of mounds) m.g.visible = up && bay.full(m.key) && dist(m.at, body) < 40 && m.at.y > wet(m.at.x, m.at.z);
      for (const b of bundles) { b.g.visible = up && bay.full(b.key) && b.at.y > wet(b.at.x, b.at.z) && dist(b.at, body) < 45; if (b.g.visible) { b.m.rotation.y = t * 1.6; b.m.position.y = .95 + Math.sin(t * 2.4) * .06; } }
      if (a) {
        a.g.visible = up; if (up) {
          a.face = game.me.yaw; const d = dist(a, body), away = body.gliding || body.carry || !body.grounded && Math.abs(a.y - body.y) > 3; a.show = Math.min(1, a.show + dt * 2.5);
          if (!a.call) a.near = false; if (!a.job && !a.call && !away && (d > LOST || Math.abs(a.y - body.y) > 3.2 && body.grounded || a.stuck > 1.6 && d > 3)) appear();
          if (a.pet > 0 && (a.pet -= dt) <= 0) a.treat = '';
          if (a.job) { a.job.t += dt; const j = a.job; if (!JOBS[j.kind](j, dt)) { a.job = null; a.treat = ''; } } else if (a.call) come(a.call, dt); else if (d > NEAR + (a.v > .1 ? 0 : .9)) walk(body, Math.max(1.6, Math.min(6.2, Math.hypot(body.vx, body.vz) * 1.08 + (d - NEAR) * .8)), dt, NEAR); else { a.v *= Math.exp(-dt * 8); a.stuck = 0; }
          const y = a.job?.lift ?? (a.fly && a.call ? a.call.y : rest()); a.y += (y - a.y) * (Math.abs(y - a.y) > 4 && !a.job ? 1 : Math.min(1, dt * (a.job?.lift !== undefined ? 5 : 12))); a.g.position.set(a.x, a.y, a.z); a.g.rotation.y = a.yaw; a.g.scale.setScalar(Math.max(.01, a.size * smooth(0, 1, a.show))); if (a.life) a.life.tall = 1; pose(a, dt, t + 3, body);
          Object.assign(spot, { x: a.x, y: a.y + (a.fly ? 0 : .35), z: a.z }); body.hush = bay.skill === 'calm' && d < CALM + more() * 5 + (geared() ? BETTER.calm : 0);
        }
      }
      nursed.update(dt, t, game, film, busy);
      if (up) study(dt, game.me); else { stage.stop(); watching = 0; }
    },
  };
}
