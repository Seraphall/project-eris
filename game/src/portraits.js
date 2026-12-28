// Pictures for the collection log, rendered with the game's own renderer. Things not scanned yet show as silhouettes.
import * as T from 'three';
import ERIS from './eris.js';
import { byId } from './entries.js';
import { unveiled } from './veil.js';
import { mended } from './mend/rules.js';

// Drawing one can need new shaders, and a whole log has dozens, so they are not drawn when they are asked for: the page would stand still for seconds.
// Whoever asks gets an empty picture right away. drawPortraits() fills them in, a few each frame, once the graphics card has their shaders ready.
const AHEAD = 6, waiting = [], warming = [];
// Called once a frame, before the world is drawn, because the pictures are drawn on the same canvas. ms: how much of the frame it may take.
export function drawPortraits(ms = 5) {
  const end = performance.now() + ms; let ready;
  while ((ready = warming.findIndex(j => j.ready)) >= 0) { const [j] = warming.splice(ready, 1); attempt(j, j.draw); if (performance.now() > end) return; }
  while (waiting.length && warming.length < AHEAD) { const j = waiting.shift(); if (attempt(j, j.warm)) warming.push(j); if (performance.now() > end) return; }
}
function attempt(j, f) { try { f(); return true; } catch (e) { console.warn(`No picture of ${j.id}:`, e); return false; } }       // a missing picture must never stop the game

// modelOf(id) builds the model. bg holds a background colour for each kind.
export function makePortraits(gl, modelOf, bg = { Plant: '#cfe0b4', Animal: '#f0d9b0', 'Ancient machine': '#b5d3cf', 'Ancient writing': '#4a4668' }) {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .05, 60), dark = new T.MeshBasicMaterial({ color: '#46545a', side: T.DoubleSide }), done = {}, SIZE = 240;       // done: a picture for each key, or the job that is going to draw it
  const sun = new T.DirectionalLight('#fff8ea', 2.6); sun.position.set(3, 6, 5); scene.add(sun, new T.HemisphereLight('#eef3ff', '#7b8580', 1.7));
  const blank = color => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = SIZE; if (color) { x.fillStyle = color; x.fillRect(0, 0, SIZE, SIZE); } return c; };
  function plan(id, known, key, back) {
    const e = byId[id], [tall, mid, up = .3] = e.view, r = tall * 2.1, a = e.kind === 'Animal' ? .75 : .5; let g = null;
    const j = { id, ready: false, copies: [],
      warm() { const m = modelOf(id); g = m.g; m.pose?.(1.2, 0, { walked: 0 }); if (!known) { j.ready = true; return; } gl.compileAsync(g, cam, scene).catch(() => {}).then(() => { j.ready = true; }); },       // silhouettes all share one plain material
      draw() {
        scene.add(g); scene.background = new T.Color(back); scene.overrideMaterial = known ? null : dark;
        cam.position.set(Math.sin(a) * Math.cos(up) * r, mid + Math.sin(up) * r, Math.cos(a) * Math.cos(up) * r); cam.lookAt(0, mid, 0);
        const old = gl.getViewport(new T.Vector4()), k = gl.getPixelRatio(), px = Math.min(SIZE, gl.domElement.width, gl.domElement.height), auto = gl.shadowMap.autoUpdate; gl.shadowMap.autoUpdate = false; const rim = ERIS.uniforms.uRim.value, was = rim.clone(); rim.set('#e4ecff');       // always lit as by day
        gl.setViewport(0, 0, px / k, px / k); unveiled(() => gl.render(scene, cam)); gl.setViewport(old); gl.shadowMap.autoUpdate = auto; rim.copy(was); scene.remove(g);
        const c = done[key] = blank(); c.getContext('2d').drawImage(gl.domElement, 0, gl.domElement.height - px, px, px, 0, 0, SIZE, SIZE); for (const o of j.copies) o.getContext('2d').drawImage(c, 0, 0);
      } }; waiting.push(j); return j;
  }
  return (id, known) => {
    const key = id + known + mended.has(id), back = known ? bg[byId[id].kind] : '#1d2427', c = blank(back), there = done[key] ||= plan(id, known, key, back);
    if (there.copies) there.copies.push(c); else c.getContext('2d').drawImage(there, 0, 0); return c;
  };
}
