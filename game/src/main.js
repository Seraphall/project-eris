import './style.css';
import * as T from 'three';
import ERIS from './eris.js';
import { COURT, POND, clamp, smooth } from './level.js';
import { floorAt, makeBody, stepBody } from './physics.js';
import { buildDust, buildWorld } from './world.js';
import { makeCamera } from './camera.js';
import { makeInput } from './input.js';
import { makeUI } from './ui.js';

const WALK = 1.5, SPRINT = 4.6, $ = s => document.querySelector(s), canvas = $('#view');

function start() {
  const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), world = buildWorld(scene), dust = buildDust(scene), eris = ERIS.designs.eris(), view = makeCamera(), body = makeBody(0, 0);
  scene.add(eris.root);
  const ui = makeUI({ onSkin: n => eris.setSkin(n), onToggle: () => input.release() });
  const input = makeInput(canvas, { stick: $('#stick'), knob: $('#stick i'), jump: $('#jump'), onMenu: ui.toggle, onTouch: ui.touch });
  world.sun.shadow.mapSize.setScalar(ui.state.touch ? 1024 : 2048);

  // Open on ERIS's face, with the ruins behind
  view.yaw = Math.atan2(-COURT.x, -COURT.z);
  const me = { yaw: view.yaw + .35, phase: 0, lag: 0, crouch: 0, dip: 0, air: 0, still: 0, walked: 0, go: 0, foot: 0 };
  let clock = 0, pixels = Math.min(devicePixelRatio || 1, 2), W = 0, H = 0;

  function size() {
    const w = innerWidth, h = innerHeight; if (w === W && h === H || !w || !h) return; W = w; H = h;
    gl.setPixelRatio(pixels); gl.setSize(w, h, false); view.size(w, h);
  }
  const ground = (x, z) => {      // ground height under a foot, in ERIS's own space
    if (me.air > .02) return 0; const c = Math.cos(me.yaw), s = Math.sin(me.yaw);
    return clamp(floorAt(body.x + x * c + z * s, body.z - x * s + z * c, body.y) - body.y - me.lag, -.22, .3);
  };

  function step(dt, snap) {
    clock += dt; ERIS.uniforms.uTime.value = clock;
    const i = input.read(), menu = ui.state;
    if (!menu.open) { view.look(...i.look); view.zoom = clamp(view.zoom * 1.12 ** i.zoom, 2.2, 10); }
    const wet = body.y < POND.level - .05 && Math.hypot(body.x - POND.x, body.z - POND.z) < POND.r + 3 ? smooth(0, .4, POND.level - body.y) : 0;
    const top = (i.power < .5 ? WALK * i.power / .5 : WALK + (SPRINT - WALK) * (i.power - .5) / .5 * (i.power < .7 ? 1.75 : 1)) * (1 - wet * .45), sin = Math.sin(view.yaw), cos = Math.cos(view.yaw);
    const wish = menu.open ? { x: 0, z: 0 } : { x: (i.x * cos - i.y * sin) * top, z: (-i.x * sin - i.y * cos) * top, jump: i.jump, hold: i.hold };

    const n = Math.ceil(dt * 60 - .01) || 1; let hit = 0;
    for (let k = 0; k < n; k++) {
      const y = body.y, was = body.grounded; stepBody(body, wish, dt / n); wish.jump = false; hit = Math.max(hit, body.landed);
      if (was && body.grounded && Math.abs(body.y - y) > .1) me.lag += y - body.y;      // glide over stairs
    }
    me.lag *= Math.exp(-dt * 14); me.air = body.grounded ? 0 : me.air + dt;

    const v = Math.hypot(body.vx, body.vz), run = smooth(1.9, 3.7, v), moving = body.grounded || me.air < .06;
    if (v > .25 && (wish.x || wish.z)) { const d = Math.atan2(wish.x, wish.z) - me.yaw; me.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 11)); }
    me.go += ((moving ? smooth(.1, 1.1, v) : 0) - me.go) * (1 - Math.exp(-dt * 12)); if (me.go < .004) me.go = 0;
    if (moving) me.phase += v * dt * eris.pace(run);
    if (hit > 2) { me.dip = Math.min(.17, hit * .022); if (!wet) dust.puff(body.x, body.y, body.z, 9, Math.min(2.4, hit * .28)); }
    me.dip *= Math.exp(-dt * 7); me.crouch += (me.dip - me.crouch) * (1 - Math.exp(-dt * 26));
    const foot = Math.floor(me.phase / .62); if (foot !== me.foot) { me.foot = foot; if (moving && run > .5 && !wet) dust.puff(body.x, body.y, body.z, 3, .7); }

    if (v > .3 || !body.grounded) { me.still = 0; if (!menu.open) ui.setPose(''); if ((me.walked += dt) > 3) ui.hideHint(); } else me.still += dt;
    const act = me.air > .05 ? body.vy > 0 ? 'jump' : 'fall' : me.go > .1 ? run > .4 ? 'run' : 'go' : menu.pose || (me.still > 25 && !menu.open && !wet ? 'sit' : 'rest');

    const r = eris.root; r.position.set(body.x, body.y + me.lag, body.z); r.rotation.y = me.yaw; r.updateMatrixWorld();
    eris.update(clock, { act, go: me.go, run, dist: me.phase, dt, face: menu.face, view: view.cam.position, crouch: me.crouch, ground, rate: me.air ? 13 : 9 });
    view.update({ x: body.x, y: body.y + me.lag, z: body.z, yaw: me.yaw, speed: v }, dt, menu.touch, menu, snap);
    world.update(body, view.cam, wet * smooth(.1, 1, v) + wet * .25); dust.update(dt);
  }

  // If the device can't keep up, draw fewer pixels
  let slow = 0;
  function pace(dt) { slow = dt > 1 / 42 ? slow + dt : Math.max(0, slow - dt * 2); if (slow > 1.5 && pixels > .8) { pixels = Math.max(.75, pixels * .8); slow = 0; W = 0; } }
  let last = 0, hold = false;
  function loop(ms) {
    if (hold) return; requestAnimationFrame(loop);
    const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; if (document.hidden || !dt) return;
    pace(dt); size(); step(dt); gl.render(scene, view.cam);
  }
  size(); step(1 / 60, true); gl.render(scene, view.cam); canvas.focus({ preventScroll: true }); requestAnimationFrame(loop);
  // For automated tests: stop the clock and step by hand
  ERIS.game = { body, me, view, ui, gl, hold: () => { hold = true; }, step: (sec, dt = 1 / 60) => { for (let t = 0; t < sec - 1e-6; t += dt) step(dt); }, draw: () => { size(); gl.render(scene, view.cam); } };
}

try { start(); } catch (e) { console.error(e); const h = $('#hint'); h.className = ''; h.textContent = 'The game needs WebGL 2 to run. Try an up-to-date browser with hardware acceleration turned on.'; }
