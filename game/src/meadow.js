// The first planet: builds the valley, then runs it frame by frame.
import * as T from 'three';
import ERIS from './eris.js';
import { BASE, CHANNELS, GATES, PONDS, clamp, heightAt, slab, smooth } from './level.js';
import { floorAt, makeBody, stepBody } from './physics.js';
import { buildDust, buildWorld } from './world.js';
import { buildWaterworks } from './waterworks.js';
import { buildLife } from './life.js';
import { buildDome } from './dome.js';
import { spread, wetness } from './living.js';
import { makeClock } from './clock.js';
import { makeWater } from './water.js';
import { makePortraits } from './portraits.js';
import { makeCamera } from './camera.js';
import { makeInput } from './input.js';
import { ENTRIES, byId } from './entries.js';
import { makePals } from './pals.js';
import { makeUI } from './ui.js';
import { landed } from './save.js';
import { makeArrival } from './arrive.js';
import { sound } from './sound.js';
import { makeSoundscape } from './soundscape.js';

const WALK = 1.5, SPRINT = 4.6, $ = s => document.querySelector(s);
const REACH = { belltree: 7, turbine: 9, pump: 7, gate: 5.5, dewback: 6.5, petalwing: 6 };       // how far the scanner reaches, 4.8 m for the rest
const SIZE = { pod: [1.2, 1.2, 1], slab: [1.1, .4, .5], belltree: [1, 3.8, 1.5], turbine: [2.2, 2.4, 1.6], pump: [.9, 1.4, 1.4], gate: [1, .5, .8], tablet: [.5, .5, .6], dewback: [.7, .5, .5], threadgrass: [.4, .5, .4], lily: [.6, .15, .05] };       // tap area in metres: radius, up, down
const READY = .6, SCAN = 1.7, USE = .95;                                                         // seconds until the scanner is out, until a scan ends, and for a push or turn

// breathe() lets the screen redraw between building steps. onScene() hands ERIS over from orbit. onLeave() goes back to the planet select. film: false goes straight to playing.
export async function buildMeadow({ gl, eris, canvas, saves, slot, film, breathe, onReady, onLeave, onScene }) {
  const file = saves.read(slot) || { played: 0, skin: 'silver', meadow: {} }, saved = file.meadow, first = !landed(file), water = makeWater(CHANNELS); water.load(saved.water);
  const sky = makeClock({ time: saved.time });
  const scene = new T.Scene(), world = buildWorld(scene); await breathe(); const works = buildWaterworks(scene, water); await breathe(); const life = buildLife(scene, water), dust = buildDust(scene), garden = buildDome(scene), voices = makeSoundscape({ water, works, life }), view = makeCamera(); await breathe();
  const home = [BASE.x - 2.6, BASE.z + 4.6], spot = first ? home : [saved.x, saved.z], body = makeBody(...spot);
  onScene(scene); life.setFerns(world.found.filter(f => f.id === 'bellfern'));
  const targets = [...world.found, ...works.found, ...life.found];
  let gone = false, played = file.played, ready = false, arrival = null;
  const ui = makeUI({ store: saves, saves, onSave: n => { store(); return saves.copy(slot, n); }, skin: file.skin, onSkin: n => { eris.setSkin(n); world.daylight.lamp.color.set(ERIS.skins[n].Eyes).lerp(new T.Color('#fff6e4'), .6); if (ready) store(); }, onToggle: () => input.release(), onReset: () => { gone = true; saves.write(slot, { ...file, played, skin: ui.state.skin, meadow: {} }); onLeave(); }, onLeave: () => { store(); gone = true; onLeave(); }, portrait: makePortraits(gl) });
  const input = makeInput(canvas, { stick: $('#stick'), knob: $('#stick i'), jump: $('#jump'), use: $('#use'), scan: $('#scan'), onTap: tapAt, onAuto: () => { if (arrival) return; ui.setAuto(!ui.state.auto); sound.play('tap'); ui.tell(`Auto-target ${ui.state.auto ? 'on' : 'off'}`, ui.state.auto ? 'ERIS picks the nearest thing to scan or use.' : 'Click something to target it.', { sec: 3 }); }, onMenu: on => { if (arrival) return; if (on === false && !ui.state.open) ui.dismiss(); else ui.toggle(on === false ? '' : 'menu', on); }, onLog: () => arrival || ui.toggle('log'), onTouch: ui.touch });
  world.sun.shadow.mapSize.setScalar(ui.state.touch ? 1024 : 2048);
  for (const id of Array.isArray(saved.log) ? saved.log : []) if (Object.hasOwn(byId, id)) ui.learn(id, true);

  // Open on ERIS's face, with the valley and the waterfall behind
  const me = { yaw: .2, phase: 0, lag: 0, crouch: 0, dip: 0, air: 0, still: 0, walked: 0, go: 0, foot: 0, mood: '', moodFor: 0, deployed: saved.deployed ? 1 : 0, act: null, target: null, lock: null, poke: false, pulse: -1, health: 0 };
  let clock = 0, W = 0, H = 0, sinceSave = 0;
  view.yaw = innerWidth < innerHeight ? -.26 : -.06; if (me.deployed) { works.settle(); garden.settle(ui.log); } for (let i = 0; i < 60; i++) spread(water.ponds, water.healed, 1);

  function size(w, h) { W = w; H = h; view.size(w, h); }
  const ground = (x, z) => {      // ground height under a foot, in ERIS's own space
    if (me.air > .02) return 0; const c = Math.cos(me.yaw), s = Math.sin(me.yaw);
    return clamp(floorAt(body.x + x * c + z * s, body.z - x * s + z * c, body.y) - body.y - me.lag, -.22, .3);
  };
  const store = () => { if (!gone && !arrival) saves.write(slot, { ...file, played, skin: ui.state.skin, meadow: { time: sky.time, water: water.save(), log: [...ui.log], deployed: me.deployed, ...pals.save(), x: body.x, z: body.z } }); };
  const feel = (mood, sec, wait = .3) => { me.mood = mood; me.moodFor = sec; sound.chirp(mood, wait); };       // wait: seconds before ERIS says something about it
  // What is underfoot
  const underfoot = wet => wet ? 'water' : body.y > heightAt(body.x, body.z) + .06 ? 'stone' : wetness(body.x, body.z) > .5 ? 'grass' : 'dry';
  const near = (p, r) => Math.hypot(p.x - body.x, p.z - body.z) < r;

  const pals = makePals({ life, eris, ui, scene, saved });
  // Things ERIS can interact with. Gates can be scanned too, so they share the scan target.
  const uses = [
    { text: 'Set up base', at: { ...BASE, y: BASE.y + 1.2 }, r: 3.9, on: () => !me.deployed, run() { me.deployed = 1; sound.play('unfold'); ui.tell('Base is ready', 'Everything ERIS scans goes in the log and gets a place in the ecodome. Look around and find out what happened here.'); feel('happy', 3, 3.5); } },
    ...Object.keys(GATES).map(id => ({ text: 'Turn the gate', at: targets.find(t => t.id === 'gate' && t.x === GATES[id].x && t.z === GATES[id].z), r: 3, on: () => !!me.deployed && Math.abs(body.y - GATES[id].y) < 1.5, run() { water.turn(id); sound.play('gate', { at: GATES[id] }); } })),
    { text: 'Push the slab', at: { x: slab.x, y: slab.y1 - .5, z: slab.z }, r: 2.4, on: () => !!me.deployed && !water.cleared, run() { water.cleared = (body.x - slab.x) * slab.push[0] + (body.z - slab.z) * slab.push[1] > 0 ? -1 : 1; sound.play('slab', { at: slab }); feel('angry', 1.3, .05); } },
  ];
  const [setUp] = uses, block = uses.at(-1); Object.assign(setUp.at, { id: 'pod', only: setUp }); Object.assign(block.at, { id: 'slab', only: block });       // these two can't be scanned
  const useOf = t => t ? uses.find(u => u.at === t) || pals.useOf(t) : null, canUse = u => !!u && u.on() && near(u.at, u.r) && Math.abs(u.at.y - body.y) < 2.6;
  // What the interact button does here: the tapped thing first, then whatever is closest. With auto-target off, only the tapped thing.
  const usable = () => canUse(useOf(me.lock)) ? useOf(me.lock) : ui.state.auto || !me.deployed ? uses.find(canUse) || (canUse(useOf(me.target)) ? useOf(me.target) : null) : null;
  // The best thing to scan: close, near the middle of the view, new things first
  const to = new T.Vector3();
  function aimAt() {
    const f = view.cam.getWorldDirection(new T.Vector3()); let best = null, low = 9;
    for (const t of targets) {
      if (t.on === false) continue; const d = Math.hypot(t.x - body.x, t.z - body.z); if (d > (REACH[t.id] || 4.8) || Math.abs(t.y - body.y) > 5) continue;
      to.set(t.x, t.y, t.z).sub(view.cam.position); const off = f.angleTo(to); if (off > .62) continue;
      const score = off * 1.4 + d * .1 + (ui.log.has(t.id) ? 1.2 : 0) - (t === me.target ? .12 : 0); if (score < low) { low = score; best = t; }
    }
    return best;
  }
  // The note under a tapped target
  function tip(t) {
    const u = useOf(t); if (me.act) return me.act.kind === 'meet' && !me.act.stay ? 'Hold still' : '';
    if (t !== me.lock) return ''; if (canUse(u)) return `${ui.state.touch ? 'Tap' : 'Click'} again to ${u.text.toLowerCase()}`;
    return u?.likes && ui.log.has(t.id) && inReach(t) ? u.likes : t.only || !inReach(t) ? 'Move closer' : '';
  }
  // What was tapped on screen, if anything. Tapping targets it until something else, or empty ground, is tapped.
  // Tapping the target again interacts with it.
  const inReach = t => !t.only && Math.hypot(t.x - body.x, t.z - body.z) <= (REACH[t.id] || 4.8) && Math.abs(t.y - body.y) <= 5;
  const A = new T.Vector3(), B = new T.Vector3();
  function hidden(t) { const c = view.cam.position; for (let i = 1; i < 16; i++) { const k = i / 17, x = c.x + (t.x - c.x) * k, z = c.z + (t.z - c.z) * k; if (heightAt(x, z) > c.y + (t.y + .3 - c.y) * k) return true; } return false; }
  function tapAt(px, py) {
    if (ui.state.open || me.act || arrival) return false; const cam = view.cam, half = H / 2 / Math.tan(cam.fov * Math.PI / 360); cam.updateMatrixWorld(); let best = null, low = 99;
    for (const t of me.deployed ? [...targets, block.at] : [setUp.at]) {
      if (t.on === false || t.only && !t.only.on()) continue; const [r, up, down] = SIZE[t.id] || [.45, .3, .3], far = A.set(t.x, t.y, t.z).applyMatrix4(cam.matrixWorldInverse).z * -1; if (far < .4 || far > 45) continue;
      A.set(t.x, t.y + up, t.z).project(cam); B.set(t.x, t.y - down, t.z).project(cam); const ax = (A.x + 1) / 2 * W, ay = (1 - A.y) / 2 * H, bx = (B.x + 1) / 2 * W, by = (1 - B.y) / 2 * H, dx = bx - ax, dy = by - ay;
      const k = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)), off = Math.hypot(px - ax - dx * k, py - ay - dy * k), size = r / far * half, slack = ui.state.touch ? 20 : 8; if (off > size + slack) continue;
      const score = Math.max(0, off - size) / slack + off / (size + slack) * .5 + far * .04 + r * .25 - (t === me.lock ? .15 : 0); if (score < low && !hidden(t)) { low = score; best = t; }
    }
    if (best && best === me.lock && canUse(useOf(best))) me.poke = true; else if (best && best !== me.lock) sound.play('lock'); me.lock = best; return !!best;
  }
  function goal() {
    const has = id => ui.log.has(id), n = PONDS.filter(p => water.full[p.id]).length;
    if (!me.deployed) return 'Set up a base at the landing pod.';
    if (water.healed) return ui.log.size === ENTRIES.length ? 'The meadow is thriving, and the log is complete.' : `The meadow is alive again. Finish the log: ${ui.log.size} of ${ENTRIES.length}.`;
    if (water.power > 0 && Object.values(water.ponds).some(k => k > .05)) return 'The pumps are draining the ponds.';
    if (water.power === 0) return `Bring water back to the ponds: ${n} of 3 full.`;
    if (has('turbine')) return 'Stop the water that drives the turbine.';
    if (has('pump')) return 'Find what powers the pumps.';
    return 'Find out why the meadow is drying. Scan the ancient machines.';
  }

  // Everything that moves by itself
  function scenery(dt, wake) { sky.step(dt); world.update({ time: sky.time, body, camera: view.cam, health: me.health, yaw: me.yaw, pixels: gl.getPixelRatio() }); const { night } = world.daylight.state;
    works.update(dt, clock, wake, me.deployed); life.update(dt, clock, body, works.pondAt, night); garden.update(dt, clock, body, ui.log, works.built()); voices.update(dt, body, view.yaw, !!arrival, night); pals.update(dt, view.cam, body); dust.update(dt); }
  function arrive(dt) {
    input.read(); const a = arrival; a.step(dt, clock); const r = eris.root; r.visible = !a.hidden; r.position.set(a.x, a.y, a.z); r.rotation.y = a.yaw; r.updateMatrixWorld();
    eris.update(clock, { act: a.act, dt, dist: 0, face: a.face, view: view.cam.position, crouch: a.crouch, rate: 9, swap: .55 });
    view.update({ x: body.x, y: body.y, z: body.z, yaw: me.yaw, speed: 0 }, dt, false, ui.state); a.film(clock); scenery(dt, 0);
    if (a.over) { arrival = null; r.visible = true; store(); onReady(); if (first) ui.firstHint(); }
  }

  function step(dt, snap) {
    clock += dt; ERIS.uniforms.uTime.value = clock; if (arrival) return arrive(dt); played += dt;
    const i = input.read(), menu = ui.state;
    if (!menu.open) { view.look(...i.look); view.zoom = clamp(view.zoom * 1.12 ** i.zoom, 2.2, 10); }
    const sea = works.pondAt(body.x, body.z), wet = body.y < sea - .05 ? smooth(0, .4, sea - body.y) : 0;
    const top = (i.power < .5 ? WALK * i.power / .5 : WALK + (SPRINT - WALK) * (i.power - .5) / .5 * (i.power < .7 ? 1.75 : 1)) * (1 - wet * .45), sin = Math.sin(view.yaw), cos = Math.cos(view.yaw);
    let wish = menu.open ? { x: 0, z: 0 } : { x: (i.x * cos - i.y * sin) * top, z: (-i.x * sin - i.y * cos) * top, jump: i.jump, hold: i.hold };

    // Actions: using something holds ERIS still, and moving off cancels a scan
    const thing = me.act || menu.open || !body.grounded ? null : usable(); if (!me.act) { if (me.lock && (me.lock.on === false || me.lock.only && !me.lock.only.on() || !near(me.lock, 60))) me.lock = null; me.target = menu.open ? null : me.lock || (menu.auto && me.deployed ? aimAt() : null); }
    const doing = me.act; if (thing && (i.use || me.poke && thing.at === me.lock)) me.act = thing.meet ? pals.meet(thing, body) : { kind: 'use', t: 0, thing }; if (me.act && me.act !== doing) sound.play('servo');
    else if (me.target && i.scan && !me.act && body.grounded && inReach(me.target)) { me.act = { kind: 'scan', t: 0 }; sound.play('aim'); }
    me.poke = false; let busy = 0; const act0 = me.act;
    if (act0) {
      act0.t += dt; const p = act0.kind === 'scan' ? me.target : act0.thing.at, want = (act0.yaw ?? Math.atan2(p.x - body.x, p.z - body.z)) - (act0.kind === 'scan' ? .48 : 0) - me.yaw;      // the scanner arm points a little to ERIS's left
      if (act0.kind === 'use') { wish = { x: 0, z: 0 }; if (act0.t > .5 && !act0.done) { act0.done = true; act0.thing.run(); store(); } if (act0.t > USE) me.act = null; }
      else if (act0.kind === 'meet') { const was = act0.done; if (pals.step(act0, dt, body, i.power > .15 || i.jump || menu.open)) wish = { x: 0, z: 0 }; else me.act = null; if (act0.done && !was) store(); }
      else {
        busy = clamp((act0.t - READY) / (SCAN - READY), .001, 1);
        if (i.power > .15 || i.jump || menu.open || p.on === false || !near(p, (REACH[p.id] || 4.8) + 2)) { if (!act0.done) sound.play('cancel'); me.act = null; busy = 0; }
        else { wish = { x: 0, z: 0 }; if (act0.t >= SCAN && !act0.done) {
          act0.done = true; me.pulse = .1; if (menu.auto) me.lock = null; ERIS.uniforms.uPulseAt.value.set(p.x, p.y, p.z); ERIS.uniforms.uPulseCol.value.set(ERIS.skins[menu.skin].Eyes);
          const e = byId[p.id], fresh = ui.learn(p.id); sound.play(fresh ? 'found' : 'known'); ui.tell(e.name, e.text, { kind: e.kind + (fresh ? ', new' : ''), id: p.id, sec: 9 }); feel(e.kind === 'Animal' ? 'love' : e.kind === 'Plant' ? 'happy' : fresh ? 'surprised' : 'neutral', 2.4, fresh ? .75 : .4);
          if (fresh && ui.log.size === ENTRIES.length) setTimeout(() => { sound.play('complete'); ui.tell('Log complete', 'ERIS has met everything that lives in this valley.'); }, 9200); store();
        } if (act0.t > SCAN + .5) me.act = null; }
      }
      if (me.act) me.yaw += Math.atan2(Math.sin(want), Math.cos(want)) * (1 - Math.exp(-dt * 9));
    }

    sound.loop('scan', busy > 0 && busy < 1 ? 1 : 0, { tune: busy });

    const n = Math.ceil(dt * 60 - .01) || 1, leapt = !!body.jumped; let hit = 0;
    for (let k = 0; k < n; k++) {
      const y = body.y, was = body.grounded; stepBody(body, wish, dt / n); wish.jump = false; hit = Math.max(hit, body.landed);
      if (was && body.grounded && Math.abs(body.y - y) > .1) me.lag += y - body.y;      // glide over stairs
    }
    if (body.jumped && !leapt) sound.play('jump');
    me.lag *= Math.exp(-dt * 14); me.air = body.grounded ? 0 : me.air + dt;

    // The valley
    for (const e of water.step(dt)) {
      if (e.healed) { ui.tell('The meadow is alive again', 'All three ponds are full and the pumps are still. New life is moving in, so take another look around.', { sec: 12 }); feel('love', 6, 5.4); sound.play('healed'); store(); }
      else if (e.full && !water.healed) { ui.tell(`The ${e.pond} pond is full`, 'With the pumps off, the water stays. Plants nearby are recovering.'); feel('happy', 3, 1.4); sound.play('pondfull'); store(); }
    }
    spread(water.ponds, water.healed, dt); me.health += (PONDS.reduce((k, p) => k + water.ponds[p.id], 0) / 3 - me.health) * (snap ? 1 : 1 - Math.exp(-dt));

    const v = Math.hypot(body.vx, body.vz), run = smooth(1.9, 3.7, v), moving = body.grounded || me.air < .06;
    if (v > .25 && (wish.x || wish.z)) { const d = Math.atan2(wish.x, wish.z) - me.yaw; me.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 11)); }
    me.go += ((moving ? smooth(.1, 1.1, v) : 0) - me.go) * (1 - Math.exp(-dt * 12)); if (me.go < .004) me.go = 0;
    if (moving) me.phase += v * dt * eris.pace(run);
    if (hit > 1.2 && !snap) { const hard = clamp(hit / 6.5, .35, 1.3); if (wet) sound.play('splash', { hard }); else sound.play('land', { ground: underfoot(0), hard }); }
    if (hit > 2) { me.dip = Math.min(.17, hit * .022); if (!wet) dust.puff(body.x, body.y, body.z, 9, Math.min(2.4, hit * .28)); }
    me.dip *= Math.exp(-dt * 7); me.crouch += (me.dip - me.crouch) * (1 - Math.exp(-dt * 26));
    const foot = Math.floor(me.phase / .62); if (foot !== me.foot) { me.foot = foot; if (moving && v > .2 && hit < 1.2) sound.play('step', { ground: underfoot(wet > .1), hard: .5 + run * .5 }); if (moving && run > .5 && !wet) dust.puff(body.x, body.y, body.z, 3, .7); }

    if (v > .3 || !body.grounded || me.act) { me.still = 0; if (v > .3 && (me.walked += dt) > 3) ui.hideHint(); } else me.still += dt;
    const act = me.air > .05 ? body.vy > 0 ? 'jump' : 'fall' : me.act ? me.act.kind === 'scan' ? 'scan' : me.act.pose || 'reach' : me.go > .1 ? run > .4 ? 'run' : 'go' : me.still > 25 && !menu.open && !wet ? 'sit' : 'rest';
    me.moodFor -= dt; const face = me.moodFor > 0 ? me.mood : act === 'reach' ? 'neutral' : '';

    const r = eris.root; r.position.set(body.x, body.y + me.lag, body.z); r.rotation.y = me.yaw; r.updateMatrixWorld();
    const beam = me.act?.kind === 'scan' ? clamp(Math.hypot(me.target.x - body.x, me.target.z - body.z) - .5, .6, 5) : 1;
    eris.update(clock, { act, go: me.go, run, dist: me.phase, dt, face, view: view.cam.position, crouch: me.crouch, ground, rate: 9, swap: .55, beam });
    view.update({ x: body.x, y: body.y + me.lag, z: body.z, yaw: me.yaw, speed: v }, dt, menu.touch, menu, snap);
    if (me.pulse > 0) { me.pulse += dt * 7; if (me.pulse > 10) me.pulse = -1; } ERIS.uniforms.uPulse.value = me.pulse;
    scenery(dt, wet * smooth(.1, 1, v) + wet * .25);

    let at = null; const t = me.target; if (t) { view.cam.updateMatrixWorld(); to.set(t.x, t.y, t.z).project(view.cam); if (to.z < 1) at = [(to.x + 1) / 2 * W, (1 - to.y) / 2 * H]; }
    ui.refresh({ goalText: goal(), ponds: me.deployed && (ui.log.has('pump') || water.power < 1) ? water.ponds : null, bag: pals.bag, useText: me.act ? '' : thing?.text, target: t, ready: t && (busy > 0 || inReach(t)), locked: !!t && t === me.lock, busy, name: t ? [ui.log.has(t.id) && byId[t.id] ? byId[t.id].name : '', tip(t)].filter(Boolean).join(': ') : '', at });
    if ((sinceSave += dt) > 4) { sinceSave = 0; store(); }
  }

  size(innerWidth, innerHeight); step(1 / 60, true); played = file.played; ready = true;
  eris.root.visible = true;       // the launch hides ERIS once it is inside the pod
  if (film) { arrival = makeArrival({ how: first ? 'land' : 'back', pod: works.pod, works, dust, body, me, cam: view.cam, tall: W / H < .8 }); step(1 / 60); } else { store(); onReady(); if (first) ui.firstHint(); }
  // For automated tests
  ERIS.game = { sky, uses, pals, useOf, world, garden, body, me, view, ui, gl, water, life, targets, works, arrival: () => arrival };
  return { scene, cam: view.cam, step, size, tell: ui.tell, skip: () => arrival?.skip() };
}
