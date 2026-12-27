// Small parts drawn as one mesh have to stay where they are, and changes to a part have to show in the same frame.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { makeBundle, settle, sets } from '../src/bundle.js';

function setup(n = 4) {
  const scene = new T.Scene(), limb = new T.Group(), m = new T.MeshStandardMaterial({ flatShading: true }), sun = new T.DirectionalLight(), cam = new T.PerspectiveCamera(50, 1, .1, 100); cam.position.z = 10; sun.position.y = 20; Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 });
  scene.add(limb, sun, sun.target); const parts = [...Array(n)].map((_, i) => { const o = new T.Mesh(new T.BoxGeometry(), m); o.position.x = i - 1; o.castShadow = true; limb.add(o); return o; }); const b = makeBundle(scene, sun); return { scene, limb, parts, m, b, cam, count: (k = 0) => (b.before(cam), b.made[0].count[k]) };
}
const BOX = 36;

test('parts of one material become one mesh, and are no longer drawn alone', () => { const s = setup(); assert.equal(s.b.made.length, 1); assert.equal(s.count(), 4 * BOX); for (const p of s.parts) assert.ok(!p.layers.test(s.cam.layers)); });
test('a part is where its limb takes it', () => { const s = setup(); s.limb.position.y = 1.5; s.limb.rotation.z = .4; s.count(); s.scene.updateMatrixWorld(true); const at = s.b.made[0].mesh.skeleton.boneMatrices; s.parts.forEach((p, i) => p.matrixWorld.elements.forEach((v, k) => assert.ok(Math.abs(at[i * 16 + k] - v) < 1e-6))); });
test('hidden and removed parts are left out at once, and come back', () => { const s = setup(); s.count(); s.parts[1].visible = false; assert.equal(s.count(), 3 * BOX); s.parts[2].removeFromParent(); assert.equal(s.count(), 2 * BOX); s.parts[1].visible = true; assert.equal(s.count(), 3 * BOX); s.limb.visible = false; assert.equal(s.count(), 0); assert.equal(s.b.made[0].mesh.visible, false); });
test('a part with another material is drawn alone until it has its own again', () => { const s = setup(), [p] = s.parts; s.count(); p.material = new T.MeshStandardMaterial(); assert.equal(s.count(), 3 * BOX); assert.ok(p.layers.test(s.cam.layers)); p.material = s.m; assert.equal(s.count(), 4 * BOX); assert.ok(!p.layers.test(s.cam.layers)); });
test('what neither the camera nor a shadow can see is left out', () => { const s = setup(); s.parts[0].position.set(0, 0, 40); assert.equal(s.count(), 3 * BOX); assert.equal(s.count(1), 3 * BOX); s.parts[1].position.set(2, 0, 14); assert.equal(s.count(), 2 * BOX); s.parts[1].position.set(0, -15, -40); s.count(); assert.equal(s.count(1), 2 * BOX); });
test('the camera and the shadow each get their own parts', () => { const s = setup(); s.parts[0].position.set(0, 0, 12); s.b.before(s.cam); const [b] = s.b.made; s.cam.updateMatrixWorld(); assert.equal(s.count(), 3 * BOX); s.scene.children.find(o => o.isLight).shadow.camera.top = 30; assert.equal(s.count(1), 4 * BOX); assert.deepEqual(b.start, [0, 0]); });
test('off gives every part back', () => { const s = setup(); s.count(); s.b.off(); for (const p of s.parts) assert.ok(p.layers.test(s.cam.layers)); assert.equal(s.b.made[0].mesh.visible, false); s.b.on(); assert.equal(s.count(), 4 * BOX); });
test('see-through, mirrored and very large meshes stay as they are', () => {
  const scene = new T.Scene(), m = new T.MeshStandardMaterial({ flatShading: true }), glass = new T.MeshStandardMaterial({ flatShading: true, transparent: true }); for (let i = 0; i < 2; i++) { scene.add(new T.Mesh(new T.BoxGeometry(), glass), new T.Mesh(new T.SphereGeometry(1, 60, 60), m)); const o = new T.Mesh(new T.BoxGeometry(), m); o.scale.x = -1; scene.add(o); } assert.equal(sets(scene).length, 0);
});
test('places are right after hiding, moving and a pose that was only tried', () => {
  const scene = new T.Scene(), a = new T.Group(), b = new T.Group(); scene.add(a); a.add(b); b.position.x = 1; const x = () => (settle(scene), b.matrixWorld.elements[12]); assert.equal(x(), 1); a.position.x = 2; assert.equal(x(), 3); a.visible = false; a.position.x = 5; x(); a.visible = true; assert.equal(x(), 6);
  a.rotation.z = 1; b.updateWorldMatrix(true, false); a.rotation.z = 0; assert.equal(x(), 6); a.position.x = 9; scene.updateMatrixWorld(); a.position.x = 5; assert.equal(x(), 6);
});
test('an unseen part still casts its shadow', () => { const s = setup(); s.count(); s.parts[0].unseen = true; assert.equal(s.count(), 3 * BOX); assert.equal(s.b.made[0].count[1], 4 * BOX); s.parts[0].unseen = false; assert.equal(s.count(), 4 * BOX); });
