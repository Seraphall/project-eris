// Pictures for the collection log, rendered with the game's own renderer. Things not scanned yet show as silhouettes.
import * as T from 'three';
import ERIS from './eris.js';
import { byId } from './entries.js';
import { unveiled } from './veil.js';
import { mended } from './mend/rules.js';

// modelOf(id) builds the model. bg holds a background colour for each kind.
export function makePortraits(gl, modelOf, bg = { Plant: '#cfe0b4', Animal: '#f0d9b0', 'Ancient machine': '#b5d3cf', 'Ancient writing': '#4a4668' }) {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .05, 60), dark = new T.MeshBasicMaterial({ color: '#46545a', side: T.DoubleSide }), done = {}, SIZE = 240;
  const sun = new T.DirectionalLight('#fff8ea', 2.6); sun.position.set(3, 6, 5); scene.add(sun, new T.HemisphereLight('#eef3ff', '#7b8580', 1.7));
  return (id, known) => {
    const key = id + known + mended.has(id), copy = () => { const c = document.createElement('canvas'); c.width = c.height = SIZE; c.getContext('2d').drawImage(done[key], 0, 0); return c; }; if (done[key]) return copy();
    const e = byId[id], [tall, mid, up = .3] = e.view, { g, pose } = modelOf(id), r = tall * 2.1, a = e.kind === 'Animal' ? .75 : .5; pose?.(1.2, 0, { walked: 0 }); scene.add(g);
    scene.background = new T.Color(known ? bg[e.kind] : '#1d2427'); scene.overrideMaterial = known ? null : dark;
    cam.position.set(Math.sin(a) * Math.cos(up) * r, mid + Math.sin(up) * r, Math.cos(a) * Math.cos(up) * r); cam.lookAt(0, mid, 0);
    const old = gl.getViewport(new T.Vector4()), k = gl.getPixelRatio(), px = Math.min(SIZE, gl.domElement.width, gl.domElement.height), auto = gl.shadowMap.autoUpdate; gl.shadowMap.autoUpdate = false; const rim = ERIS.uniforms.uRim.value, was = rim.clone(); rim.set('#e4ecff');       // always lit as by day
    gl.setViewport(0, 0, px / k, px / k); unveiled(() => gl.render(scene, cam)); gl.setViewport(old); gl.shadowMap.autoUpdate = auto; rim.copy(was); scene.remove(g);
    const c = done[key] = document.createElement('canvas'); c.width = c.height = SIZE; c.getContext('2d').drawImage(gl.domElement, 0, gl.domElement.height - px, px, px, 0, 0, SIZE, SIZE); return copy();
  };
}
