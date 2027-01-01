// The hurt animals out in the world: they lie where they were found, some are carried to the bay, and once they are well they walk about. Who they are is in hurts.js, and treating them in care-view.js.
// The first two of a planet stay for good and are friends, with a bandage on the heart that shows when ERIS targets them, see pals.js. The others are friends too, and leave as soon as ERIS isn't looking.
import * as T from 'three';
import ERIS from '../eris.js';
import { byId } from '../entries.js';
import { land } from '../land.js';
import { lerp } from '../level.js';
import { pose } from '../lively.js';
import { carrying } from '../moves.js';
import { sound } from '../sound.js';
import { FLIES } from '../station/seats.js';
import { cradle } from '../touch.js';
import { makeLying, tableYaw } from './lying.js';
import { buildProp } from './props.js';

const { mat, add, group } = ERIS, PI = Math.PI, SEEN = 50, FAR = 90, GONE = 30;       // metres: how far a hurt animal is drawn, how far the light over it can be seen, and how far away ERIS has to be until one that is well has left
const LEAPS = { hopper: { far: .9, sec: .55, up: 0, rest: [.35, 1.1], sound: 'hop' }, hushowl: { far: 3, sec: 1.5, up: .9, rest: [0, 0] }, mosshare: { far: .8, sec: .4, up: 0, rest: [.3, .9] }, dunepip: { far: .8, sec: .4, up: 0, rest: [.3, .9] } };       // those that don't walk: metres and seconds of one leap, how high it carries them on top of their own pose, and the seconds between two
const GROWN = { petalwing: 1.1, duskwing: 1.1, thrumble: 1.2, cinderwing: 1.25, ribbonray: 1.5, glintmole: 1.1, knockshell: 1.2, puffkit: 1.2, tilecrab: 1.15 };       // the small ones are drawn big while they are hurt, to have something to treat. Once well they are as big as the others of their kind.
const SIDEWAYS = ['skitter', 'tilecrab'], turn = (a, want, k) => { const d = want - a.yaw; a.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * k; };

// bay: its rules. shut(x, z, y): is there something in the way? wet(x, z): how high the water stands. shows(): is the base up? places(): where the ones that keep turning up can lie.
export function makeNursed(scene, { bay, modelOf, targets, body, eris, shows, wet, shut, places }) {
  const hands = ['hand', 'hand_scanner'].map(n => eris.root.getObjectByName(n)), lap = group(eris.root, [0, .85, .25], 'lap'), palm = new T.Vector3(), was = new T.Vector3(), turned = new T.Quaternion(), glint = new T.OctahedronGeometry(.11, 0), spark = mat('#ffcf6a', { glow: 1.3 }), name = id => byId[id].name.toLowerCase();
  let carried = null, arms = null, clock = 0;       // arms: the pose that goes with what ERIS carries
  const grow = (a, k) => { const to = Math.min(a.trouble.size, GROWN[a.id] || 9); if (Math.abs(a.size - to) < .002) return; a.size = lerp(a.size, to, k); a.g.scale.setScalar(a.size); };
  function make(c, place) {
    const { trouble } = c, id = trouble.animal, { g, pose } = modelOf(id), size = trouble.size, lying = makeLying(g, id, pose, trouble.limb); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.scale.setScalar(size); g.visible = false; scene.add(g);
    const a = { id, key: c.key, c, trouble, lying, nursed: true, get hurt() { return !a.well; }, g, pose, size, seed: 1, fly: FLIES.includes(id), side: SIDEWAYS.includes(id) ? PI / 2 : 0, walked: 0, yaw: 1, v: 0, x: place.x, y: place.y, z: place.z, place, on: false, wait: 3, tx: place.x, tz: place.z, treat: '', hop: 0, air: 0, lift: 0, rest: 0, get friend() { return a.well; }, get well() { return c.stage === 'free' || a.left > 0; }, call: null, near: false, stuck: 0, say: 5, where: () => null }; if (a.well) grow(a, 1);
    a.target = { id, a, x: a.x, y: a.y + .4, z: a.z, on: false, live: true }; targets.push(a.target); if (c.stage === 'free') a.prop = null; else { lying.lie(true); a.prop = buildProp(a); } a.mark = add(scene, glint, spark, [a.x, a.y + 1.5, a.z]); a.mark.castShadow = false; a.mark.visible = false; return a;
  }
  function free(a) { a.g.removeFromParent(); a.mark.removeFromParent(); a.target.on = false; a.on = false; const i = targets.indexOf(a.target); if (i >= 0) targets.splice(i, 1); }
  const actors = [make(bay.first, bay.places.first), make(bay.cases[1], bay.places.patient)], [, sick] = actors, gone = []; let turn_ = null;
  // The ones that fly go from plant to plant like the others of their kind, and onto ERIS's hand when it is held out
  function flutter(a, dt) {
    const c = a.call; let X, Y, Z; if (c) { ({ x: X, y: Y, z: Z } = c); a.flower = null; a.near = Math.hypot(X - a.x, Y - a.y, Z - a.z) < .12; if (a.near) a.yaw = c.yaw; }
    else {
      if (!a.flower || a.wait < 0) { a.wait = 5 + Math.random() * 7; const list = targets.filter(t => byId[t.id]?.kind === 'Plant' && Math.hypot(t.x - a.place.x, t.z - a.place.z) < 7 && Math.abs(t.y - a.place.y) < 2.5), w = Math.random() * 6.3; a.flower = list[Math.floor(Math.random() * list.length)] || { x: a.place.x + Math.cos(w) * 2, z: a.place.z + Math.sin(w) * 2 }; }
      const T0 = clock + a.seed; X = a.flower.x + Math.sin(T0 * .9) * .7 + Math.sin(T0 * 2.3) * .2; Z = a.flower.z + Math.cos(T0 * .7) * .7; Y = Math.max(land.heightAt(a.x, a.z), wet(a.x, a.z), a.place.y - 1) + 1.15 + Math.sin(T0 * 1.7) * .3;
    }
    const qx = X - a.x, qy = Y - a.y, qz = Z - a.z, q = Math.hypot(qx, qy, qz), k = Math.min(1, dt * ((c ? 1.7 : .9) / Math.max(q, .01) + 1.3)); a.x += qx * k; a.y += qy * k; a.z += qz * k; if (!a.near && q > .05) turn(a, Math.atan2(qx, qz), Math.min(1, dt * 7));
  }
  // Called over by ERIS: go to the spot, then turn to face it. After half a second of being held up it squeezes past.
  function come(a, dt) {
    if (a.leap) return wander(a, dt); const { x, z, yaw, haste = 1 } = a.call, dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz), way = LEAPS[a.id]; a.tx = x; a.tz = z; a.near = d < (a.near ? .4 : .18); if (a.near) { a.v *= Math.exp(-dt * 8); return turn(a, yaw + a.side, 1 - Math.exp(-dt * 5)); }
    if (way && d > .6 && a.stuck < .5) { a.pause = Math.min(a.pause || 0, .15); a.stuck += dt; wander(a, dt); if (a.leap) a.stuck = 0; a.tx = x; a.tz = z; return; }
    a.v += (Math.min(1.2 * haste, .35 + d * 1.6) - a.v) * Math.min(1, dt * 5); turn(a, Math.atan2(dx, dz) + a.side, Math.min(1, dt * 6)); const s = Math.min(d, a.v * dt), X = a.x + dx / d * s, Z = a.z + dz / d * s; if (land.heightAt(X, Z) < -40 || a.stuck < .5 && shut(X, Z, a.y)) { a.stuck += dt; a.v = 0; return; } a.x = X; a.z = Z; a.walked += s;
  }
  // Walks to where it wants to be, or gets there in leaps
  function wander(p, dt) {
    const way = LEAPS[p.id], l = p.leap; if (l) { l.t = Math.min(1, l.t + dt / l.sec); p.x = lerp(l.x0, l.x1, l.t); p.z = lerp(l.z0, l.z1, l.t); p.lift = Math.sin(l.t * PI) * way.up; p.hop = l.t; p.air = Math.min(1, Math.min(l.t, 1 - l.t) * 8); if (l.t === 1) { p.leap = null; p.hop = p.air = p.lift = 0; p.pause = way.rest[0] + Math.random() * (way.rest[1] - way.rest[0]); } return; }
    const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz), to = Math.atan2(dx, dz), stop = () => { p.tx = p.x; p.tz = p.z; };
    if (way) {
      p.v = 0; if (p.treat || d < .25 || (p.pause = (p.pause || 0) - dt) > 0) return; turn(p, to, Math.min(1, dt * 12)); if (Math.cos(to - p.yaw) < .97) return;
      const far = Math.min(d, way.far), x = p.x + dx / d * far, z = p.z + dz / d * far; if ([.25, .5, .75, 1].some(k => shut(lerp(p.x, x, k), lerp(p.z, z, k), p.y))) return stop(); p.leap = { t: 0, sec: way.sec * Math.max(.7, far / way.far), x0: p.x, z0: p.z, x1: x, z1: z }; if (way.sound) sound.play(way.sound, { at: p, reach: 10 }); return;
    }
    p.v += ((d > .15 && !p.treat ? .5 : 0) - p.v) * Math.min(1, dt * 5); if (d <= .15) return; const x = p.x + dx / d * p.v * dt, z = p.z + dz / d * p.v * dt; if (shut(x, z, p.y)) return stop(); p.x = x; p.z = z; p.walked += p.v * dt; turn(p, to + p.side, Math.min(1, dt * 4));
  }
  // ERIS lays an animal down from the front of the table, looking in, so this is how it lies there as seen from ERIS: a long one with its nose to ERIS's right, and a wide one facing ERIS
  const facing = a => tableYaw(a.id, modelOf) - PI;
  // Wings that keep beating would go through ERIS, so they are held still in ERIS's arms: folded far enough to fit there, or else as flat as they get. Those of a wide one lie along ERIS's arms, so they only have to be flat. Returns the moment of its own pose where they are like that
  const folded = a => { const wide = !tableYaw(a.id, modelOf); let best = 0, low = 9; for (let t = 0; t < 8; t += .2) { a.lying.pose(t); a.g.updateMatrixWorld(true); const b = new T.Box3().setFromObject(a.g), deep = (b.max.z - b.min.z) / 2, bad = deep < .3 && !wide ? deep - 1 : b.max.y - b.min.y; if (bad < low) { low = bad; best = t; } } return best; };
  const held = a => a.lying.pose(a.fold === null ? clock * .4 : a.fold + Math.sin(clock * 1.3) * .03);
  // Up from the ground and into both arms. It rests on ERIS's palms, so it goes wherever they go.
  function lift(a, on) {
    carried = on ? a : null; arms = null; if (!on) { scene.add(a.g); a.g.scale.setScalar(a.size); return; }
    a.g.getWorldPosition(was); a.g.getWorldQuaternion(turned); a.g.removeFromParent(); a.g.position.set(0, 0, 0); a.g.rotation.set(0, facing(a), 0); a.g.scale.setScalar(a.size * .72); a.fold = a.fly ? folded(a) : null; held(a); a.lap = cradle(a.g); arms = carrying(a.lap); a.up = 0;
    lap.updateWorldMatrix(true, false); a.from = { at: lap.worldToLocal(was.clone()), turn: lap.getWorldQuaternion(new T.Quaternion()).invert().multiply(turned) }; a.flat = a.g.quaternion.clone(); lap.add(a.g);
  }
  function hold(a, dt) {
    lap.position.set(0, 0, 0); for (const h of hands) { h.updateWorldMatrix(true, false); lap.position.addScaledVector(eris.root.worldToLocal(h.localToWorld(palm.set(0, -.034, .055))), .5); }
    a.up = Math.min(1, a.up + dt / .35); const k = a.up * a.up * (3 - 2 * a.up); a.g.position.lerpVectors(a.from.at, palm.set(...a.lap.at), k); a.g.quaternion.slerpQuaternions(a.from.turn, a.flat, k); a.g.scale.setScalar(a.size * lerp(1, .72, k)); held(a);
  }
  const drop = () => { if (carried) lift(carried, false); }, about = () => [...actors, ...(turn_ ? [turn_] : [])], patient = () => bay.case === sick.c ? sick : turn_;
  // It is well: it gets up, what is left of the prop goes, and it starts to walk about. `x, y, z` is where it is now.
  function heal(a) { a.left = a.key === 'turn' ? .01 : 0; a.wait = 1.5; a.tx = a.x; a.tz = a.z; a.rest = 0; a.g.rotation.set(0, a.yaw, 0); }

  const nursed = {
    actors, drop, holding: () => !!carried, get arms() { return arms; }, get patient() { return patient(); }, about,
    // What ERIS can do with the hurt ones. Those that are well are met like any other animal, see pals.js. start(actor) begins to treat one on the spot.
    uses(game, start) {
      const use = get => { const pick = () => { const a = get(); return a && !a.well ? a : null; }, at = { get a() { return pick(); } }; return { get at() { return pick()?.target || NONE; }, get text() { const a = pick(); return !a ? '' : a.trouble.bay ? `Pick up the ${name(a.id)}` : `Look after the ${name(a.id)}`; }, get move() { const a = pick(); return a?.trouble.bay ? 'lift' : 'look'; }, get low() { const a = pick(); return a?.trouble.bay ? a.y + .1 : undefined; }, r: 2.4, on: () => { const a = at.a; return !!a && shows() && a.on && a !== carried; }, run() { act(at.a, game, start); } }; };
      return [use(() => actors[0]), use(() => actors[1]), use(() => turn_)];
    },
    // Where the animal in ERIS's arms is in the world, for whoever takes it over
    inArms() { if (!carried) return null; carried.g.updateWorldMatrix(true, false); return carried.g.matrixWorld.clone(); },
    hand() { if (!carried || !bay.lay()) return false; drop(); sound.play('pop'); return true; },
    // Treated on the spot. Returns the case.
    nurse(a) { const c = bay.nurse(a.key); if (!c) return null; heal(a); if (a.key === 'turn') { turn_ = null; gone.push(a); } return c; },
    // Let go from the bay. The patient is where it was found again, and the others go straight home.
    release(c) { if (c === sick.c) { Object.assign(sick, { x: sick.place.x, z: sick.place.z }); heal(sick); } else if (turn_) { free(turn_); turn_ = null; } },
    // film: a cinematic plays. busy: the animal that is being treated, which is posed there
    update(dt, t, game, film, busy) {
      clock = t; const { ui, feel } = game, up = shows() && !film; if (up && bay.turns.soon) places();       // looks for good places a little at a time
      const fresh = up ? bay.turns.update(dt) : null; if (bay.turns.case && !turn_) turn_ = make(Object.assign(bay.turns.case, { key: 'turn' }), bay.turns.case.place);
      if (fresh) { sound.play(turn_.id, { at: turn_, reach: 60 }); ui.tell('Somebody is hurt', `ERIS picked up a small sound. A ${name(turn_.id)} needs help, ${far(turn_)}.`, { sec: 8 }); feel('alert', 2.4, .2); game.store(); }
      for (const a of [...about(), ...gone]) {
        const { c } = a, wild = !a.well && c.stage === 'wild', there = up && a !== carried && (wild || a.well), d = Math.hypot(a.x - body.x, a.z - body.z); if (a === busy) { a.on = a.target.on = false; a.mark.visible = false; continue; }
        a.on = a.target.on = there; if (a === carried) { a.mark.visible = false; a.g.visible = up; hold(a, dt); continue; }
        a.g.visible = there && d < SEEN; a.mark.visible = there && wild && d < FAR; if (!there) continue;
        if (wild) {
          if (wet(a.place.x, a.place.z) > a.place.y + .05 && a.key === 'turn') { bay.turns.move(); Object.assign(a.place, c.place); a.x = a.place.x; a.z = a.place.z; }
          Object.assign(a, { x: a.place.x, z: a.place.z }); a.y = a.place.y + (a.prop?.lift || 0); a.mark.position.set(a.x, a.y + a.size * .3 + 1.1 + Math.sin(t * 2.4) * .07, a.z); a.mark.rotation.y = t * 1.6; if (!a.g.visible) continue;
          a.g.position.set(a.x, a.y, a.z); a.g.rotation.set(0, a.turn ?? 1, Math.sin(t * 1.3) * .02); a.lying.pose(t * .4, { laid: 1 }, dt); a.prop?.set(null, dt, t);
          if (!a.met && d < 9 && !ui.telling && !game.me.act) { a.met = true; sound.play(a.id, { at: a }); feel('surprised', 2.2, .2); }
        } else {
          grow(a, Math.min(1, dt * 2)); if (a.left) a.left += dt; a.wait -= dt; if (!a.call) { a.near = false; a.stuck = 0; } if ((a.say -= dt) < 0) { a.say = 6 + Math.random() * 9; if (!a.treat) sound.play(a.id, { at: a, reach: 10 }); }
          if (a.fly) flutter(a, dt); else {
            if (a.call) come(a, dt); else { if (a.wait < 0) { a.wait = 4 + Math.random() * 7; const w = Math.random() * 6.3, r = Math.random() * 3, x = a.place.x + Math.cos(w) * r, z = a.place.z + Math.sin(w) * r; if (!shut(x, z, land.heightAt(a.x, a.z)) && wet(x, z) < land.heightAt(x, z)) { a.tx = x; a.tz = z; } } wander(a, dt); }
            a.y = land.heightAt(a.x, a.z) + a.lift;
          }
          a.g.position.set(a.x, a.y, a.z); a.g.rotation.y = a.yaw; if (a.g.visible) pose(a, dt, t, body); a.lying.rise(dt); if (a.prop?.fade(dt)) a.prop = null;
          if (a.key === 'turn' && d > GONE && !a.call) { free(a); gone.splice(gone.indexOf(a), 1); }
        }
        Object.assign(a.target, { x: a.x, y: a.y + (a.fly && a.well ? 0 : .4), z: a.z });
      }
    },
  };
  const NONE = { x: 0, y: -99, z: 0, on: false };
  // Roughly where, seen from the base
  function far(a) { const { base } = land, d = Math.hypot(a.x - base.x, a.z - base.z); return d < 16 ? 'not far from the base' : d < 25 ? 'some way from the base' : 'a long way from the base'; }
  function act(a, game, start) {
    const { ui, feel } = game;
    if (!a.trouble.bay) return start(a); lift(a, true); sound.play(a.id, { at: a }); feel('speechless', 2.6, .3); ui.tell('Hurt', `${a.trouble.found} Carry it to the wildlife bay.`, { kind: byId[a.id].name, sec: 10 });
  }
  return nursed;
}
