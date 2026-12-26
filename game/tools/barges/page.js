// Draws the models under review on a plain ground, next to ERIS for size.
import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import ERIS from '../../src/eris.js';
import { MACHINES as coast } from '../../src/coast/works.js';
import { MACHINES as city } from '../../src/city/works.js';
import { MACHINES as night } from '../../src/night/works.js';
import { MACHINES as ice } from '../../src/ice/works.js';
import * as drafts from './drafts.js';
const now = { barge: coast.barge, sunk: coast.sunk, slate: coast.slate, beacon: coast.beacon, skiff: city.skiff, plate: night.plate, stand: night.cradled, sled: ice.sunsled };
const gl = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
const eris = ERIS.designs.eris(); eris.update(1, { act: 'rest', dist: 0, face: 'neutral' });
globalThis.shot = (which, id, { w = 1200, h = 750, yaw = .6, up = .3, far = 12, mid = 1, x = 0, z = 0, fov = 30, me = null, ground = '#d9c79c', sky = '#bcd6da', night = 0, sea = null, turn = 0 } = {}) => {
  const s = new T.Scene(); s.background = new T.Color(sky); const pm = new T.PMREMGenerator(gl); s.environment = pm.fromScene(new RoomEnvironment(), .04).texture; s.environmentIntensity = .25;
  const g = new T.Group(); (which === 'now' ? now : drafts)[id](g); g.rotation.y = turn; s.add(g); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  const k = night ? .35 : 1, sun = new T.DirectionalLight('#fff4e0', 2.5 * k); sun.position.set(6, 11, 8); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.001; sun.shadow.normalBias = .03; s.add(sun, new T.HemisphereLight('#eef6ff', '#8b8470', 1.3 * k));
  const f = new T.Mesh(new T.CircleGeometry(60, 48), new T.MeshStandardMaterial({ color: ground, roughness: 1 })); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; s.add(f);
  if (sea !== null) { const q = new T.Mesh(new T.CircleGeometry(60, 48), new T.MeshStandardMaterial({ color: '#4fa3a8', roughness: .2, transparent: true, opacity: .8 })); q.rotation.x = -Math.PI / 2; q.position.y = sea; s.add(q); }
  if (me) { eris.root.position.set(me[0], me[2] || 0, me[1]); eris.root.rotation.y = me[3] ?? yaw; s.add(eris.root); }
  ERIS.uniforms.uRim.value.set('#e4ecff'); const c = new T.PerspectiveCamera(fov, w / h, .1, 200); c.position.set(x + Math.sin(yaw) * Math.cos(up) * far, mid + Math.sin(up) * far, z + Math.cos(yaw) * Math.cos(up) * far); c.lookAt(x, mid, z);
  gl.setSize(w, h, false); gl.render(s, c); let tris = 0; g.traverse(o => { if (o.isMesh) tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; }); return [gl.domElement.toDataURL('image/jpeg', .92), Math.round(tris)];
};
ERIS.uniforms.uVeilAt.value.set(0,0,0,0); globalThis.ready = true;
