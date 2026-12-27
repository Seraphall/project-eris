// The frost window in the pod bay: a pane that frosts over. The frost grows into a white drawing of a plant from the log, and rubbing the glass leaves clear lines, with space showing through.
// The frost is a canvas on the pane, so whatever is drawn stays there while ERIS walks around. It is not saved.
import * as T from 'three';
import ERIS from '../eris.js';
import { random } from '../level.js';
import { bake } from '../living.js';
import { FLOOR } from './rooms.js';
import { PANE } from './fixtures.js';
import { deep, dark, shell } from './parts.js';

const { mat, add, group, box, cyl } = ERIS, W = 1024, H = Math.round(W * (PANE.y1 - PANE.y0) / PANE.w), CELL = 24, GROW = 4.6;       // CELL: how big the pieces are in which a drawing appears. GROW: seconds until it is done
const canvas = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };

// A flat drawing of a model, in white and pale blue, as wide and tall as the pane allows
function sketch(model) {
  const c = canvas(), x = c.getContext('2d'), tris = [], a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3(), n = new T.Vector3(), turn = new T.Matrix4().makeRotationX(.16).multiply(new T.Matrix4().makeRotationY(.5)), M = new T.Matrix4(), lo = [1e9, 1e9], hi = [-1e9, -1e9]; model.updateMatrixWorld(true);
  model.traverse(m => {
    if (!m.isMesh || m.isInstancedMesh || !m.material.color) return; const { position: p } = m.geometry.attributes, at = m.geometry.index, all = (at || p).count, { r, g: green, b: blue } = m.material.color, light = .75 + .25 * Math.sqrt(r * .3 + green * .6 + blue * .1); M.multiplyMatrices(turn, m.matrixWorld);
    for (let i = 0; i < all; i += 3) { [a, b, d].forEach((v, k) => v.fromBufferAttribute(p, at ? at.getX(i + k) : i + k).applyMatrix4(M)); n.copy(b).sub(a).cross(d.clone().sub(a)); if (n.lengthSq() < 1e-14) continue; n.normalize(); if (n.z < 0) { if (m.material.side !== T.DoubleSide) continue; n.negate(); } const pts = [a, b, d].map(v => [v.x, v.y]); for (const q of pts) for (const k of [0, 1]) { lo[k] = Math.min(lo[k], q[k]); hi[k] = Math.max(hi[k], q[k]); } tris.push({ pts, z: a.z + b.z + d.z, k: Math.max(0, n.x * -.35 + n.y * .6 + n.z * .7) * light }); }
  });
  const s = Math.min(W * .84 / (hi[0] - lo[0] || 1), H * .86 / (hi[1] - lo[1] || 1)), px = q => [W / 2 + (q[0] - (lo[0] + hi[0]) / 2) * s, H * .97 - (q[1] - lo[1]) * s]; x.lineJoin = 'round'; x.lineWidth = 1.6;
  for (const t of tris.sort((p, q) => p.z - q.z)) { x.beginPath(); t.pts.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](...px(q))); x.closePath(); const k = Math.min(1, t.k); x.fillStyle = `rgb(${120 + k * 135 | 0},${158 + k * 97 | 0},${190 + k * 65 | 0})`; x.fill(); x.strokeStyle = 'rgba(255,255,255,.75)'; x.stroke(); }
  return c;
}

export function buildFrost(root) {
  const unit = group(root, [PANE.x, FLOOR, PANE.z - .1]), still = group(unit); add(still, box(1.5, .3, .16, .04), deep(), [0, .58, 0]); add(still, box(1.3, .16, .04, .015), dark(), [0, .58, -.08]); for (const s of [-1, 1]) add(still, cyl(.05, .05, .1, 8), shell(), [s * .58, .58, -.1], [Math.PI / 2, 0, 0]); bake(still);
  const coil = group(unit); for (let i = 0; i < 7; i++) add(coil, new T.TorusGeometry(.055, .014, 5, 12), mat('#8fd0f2', { rough: .3, metal: .4, glow: .5, rim: .5 }), [-.36 + i * .12, .58, -.1], [0, Math.PI / 2, 0]);
  const c = canvas(), x = c.getContext('2d'), map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = T.LinearFilter; map.anisotropy = 4;
  const pane = add(root, new T.PlaneGeometry(PANE.w, PANE.y1 - PANE.y0), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, color: '#dfe9f2' }), [PANE.x, FLOOR + (PANE.y0 + PANE.y1) / 2, PANE.z + .02], [0, Math.PI, 0]); pane.castShadow = pane.receiveShadow = false; pane.renderOrder = 4;
  let queue = [], art = null, t = 0;
  function freeze() {
    const rnd = random(99); queue = []; art = null; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(176,204,224,.72)'; x.fillRect(0, 0, W, H); x.lineCap = 'round';
    for (let i = 0; i < 1100; i++) { const px = rnd() * W, py = rnd() * H, a = rnd() * 6.3, l = 8 + rnd() * 30; x.strokeStyle = `rgba(255,255,255,${.06 + rnd() * .15})`; x.lineWidth = .8 + rnd() * 2; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
    map.needsUpdate = true;
  }
  // The drawing comes up from the foot of the plant, one small piece of ice after another
  function grow(model) {
    freeze(); art = sketch(model); const rnd = random(7), nx = Math.ceil(W / CELL), ny = Math.ceil(H / CELL), small = document.createElement('canvas'); small.width = nx; small.height = ny; const q = small.getContext('2d'); q.drawImage(art, 0, 0, nx, ny); const seen = q.getImageData(0, 0, nx, ny).data; t = 0;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { if (!seen[(j * nx + i) * 4 + 3] && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([p, r]) => seen[((j + r) * nx + i + p) * 4 + 3])) continue; const px = (i + .5) * CELL, py = (j + .5) * CELL; queue.push({ x: px, y: py, at: (Math.hypot((px - W / 2) * .8, H - py) / H * .8 + rnd() * .16) * GROW, a: rnd() * 6.3 }); }
    queue.sort((a, b) => a.at - b.at);
  }
  function rub(a, b) { x.globalCompositeOperation = 'destination-out'; x.lineCap = 'round'; for (const [w, k] of [[46, .3], [31, 1]]) { x.strokeStyle = `rgba(0,0,0,${k})`; x.lineWidth = w; x.beginPath(); x.moveTo(a[0] * W, a[1] * H); x.lineTo(b[0] * W + .01, b[1] * H); x.stroke(); } map.needsUpdate = true; }
  const eye = new T.Vector3(), way = new T.Vector3();
  return {
    freeze, grow, rub, get busy() { return queue.length > 0; }, canvas: c,
    // Where on the pane a point on the screen is, as a share of its width and height
    under(px, py, w, h, cam) { way.set(px / w * 2 - 1, 1 - py / h * 2, .5).unproject(cam); eye.copy(cam.position); way.sub(eye); const k = (pane.position.z - eye.z) / way.z; return [(PANE.x + PANE.w / 2 - eye.x - way.x * k) / PANE.w, (FLOOR + PANE.y1 - eye.y - way.y * k) / (PANE.y1 - PANE.y0)]; },
    update(dt, done, calm) {
      coil.visible = pane.visible = done; if (!queue.length) return; t = calm ? 99 : t + dt; const now = []; while (queue.length && queue[0].at <= t) now.push(queue.shift()); if (!now.length) return;
      x.save(); x.beginPath(); for (const p of now) { const r = CELL * .86; for (let i = 0; i < 6; i++) x[i ? 'lineTo' : 'moveTo'](p.x + Math.cos(p.a + i * 1.047) * r, p.y + Math.sin(p.a + i * 1.047) * r); x.closePath(); } x.clip();
      x.globalCompositeOperation = 'destination-out'; x.globalAlpha = .5; for (const [i, j] of [[7, 0], [-7, 0], [0, 7], [0, -7]]) x.drawImage(art, i, j); x.globalCompositeOperation = 'source-over'; x.globalAlpha = .96; x.drawImage(art, 0, 0); x.restore();
      x.globalCompositeOperation = 'source-over'; x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 1.4; x.beginPath(); for (const p of now) for (let i = 0; i < 3; i++) { const a = p.a + i * 2.1; x.moveTo(p.x, p.y); x.lineTo(p.x + Math.cos(a) * 15, p.y + Math.sin(a) * 15); } x.stroke(); map.needsUpdate = true;
    },
  };
}
