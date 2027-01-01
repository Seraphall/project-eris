// Looking through ERIS's eyes: where they are, hiding the head around them, and the edge of the visor. How the player gets in and out is in camera.js.
import * as T from 'three';

export const TALL = 1.36;
const FRONT = .12, NEAR = .75, BACK = .42;       // how high the eyes are when ERIS stands, how far ahead of its middle, from how close the head is in the way, and how far it leans back on a wall, so that its own hands are in view
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export function makeEyes(eris) {
  const neck = eris.root.getObjectByName('neck'), head = eris.root.getObjectByName('head'), signs = eris.root.getObjectByName('symbols'), ghost = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });       // not drawn, but it still casts a shadow
  const at = new T.Vector3(), off = new T.Vector3(0, TALL, 0), want = new T.Vector3(), real = new Map(); let hid = false, wall = null, lying = 0;
  function hide(on) {
    if (on) neck.traverse(o => { if (!o.isMesh || real.has(o)) return; real.set(o, o.material); if (o.layers.mask === 1) o.material = ghost; else o.unseen = true; }); else if (hid) { for (const [o, m] of real) { o.material = m; o.unseen = false; } real.clear(); }       // what bundle.js draws is only marked for it
    if (on === hid) return; hid = on; if (signs) signs.visible = !on; document.body.classList.toggle('eyes', on);
  }
  const sign = document.querySelector('#lens'); let read = ''; sign.onclick = () => { back?.(); }; let back = null;       // how much the view is magnified. Tapping it goes back to no magnifying.
  return {
    // Where the camera goes. Standing and walking it keeps still, without the bobbing of the head, because that makes people queasy. When ERIS lies in the air or water, bends down or hangs on a wall, it follows the head slowly.
    at(view, body, me, dt, snap, follow) {
      const y = body.y + me.lag, g = body.grip; want.set(0, TALL - me.crouch * .5, 0);
      if (follow || g) { head.getWorldPosition(want); want.x -= body.x; want.y += .2 - y; want.z -= body.z; const far = Math.hypot(want.x, want.z), most = g ? 0 : .3; if (far > most) { want.x *= most / far; want.z *= most / far; } }
      if (g) { want.x += g.nx * BACK; want.z += g.nz * BACK; }
      off.lerp(want, snap || view.inside === 0 ? 1 : 1 - Math.exp(-dt * 7)); lying += ((g ? 0 : 1) - lying) * (snap ? 1 : 1 - Math.exp(-dt * 7));
      return at.set(body.x + off.x - Math.sin(view.yaw) * FRONT * lying, y + off.y, body.z + off.z - Math.cos(view.yaw) * FRONT * lying);
    },
    // On a wall the view turns to it, goes along round its corners, and levels out at the top. Looking around takes over at any time.
    climb(view, grip) {
      const yaw = grip && Math.atan2(grip.nx, grip.nz); if (!view.first) { wall = grip ? yaw : null; return; }
      if (grip && wall === null) view.ease = { yaw: turn(view.yaw, yaw), pitch: -.08 - view.pitch }; else if (grip && Math.abs(turn(wall, yaw)) > 1e-4) view.ease = { yaw: (view.ease?.yaw || 0) + turn(wall, yaw), pitch: view.ease?.pitch || 0 }; else if (!grip && wall !== null && view.pitch < 0) view.ease = { yaw: 0, pitch: .1 - view.pitch };
      wall = grip ? yaw : null;
    },
    // After the camera has its place for this frame
    show(view) { hide(view.inside > 0 && view.cam.position.distanceTo(head.getWorldPosition(want)) < NEAR); back = () => { view.lens = 1; }; const n = hid && view.lens > 1.04 ? view.lens.toFixed(1) : ''; if (n === read) return; read = n; sign.hidden = !n; if (n) { sign.firstElementChild.textContent = `${n}×`; sign.setAttribute('aria-label', `Magnified ${n} times. Stop magnifying`); } },
    // Gives ERIS its head back, for whatever draws it from outside next: an ecodome, a loading screen or another place. Leaning in happens in the middle of a step, so the rest of that step must not call show() again.
    off() { hide(false); read = ''; sign.hidden = true; },
  };
}
