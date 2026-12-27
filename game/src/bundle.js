// Draws many small moving parts at once. ERIS alone is about eighty meshes, and every mesh is one more order from the processor to the graphics chip, twice
// with its shadow. This copies parts of the same material into one mesh, and a table says where each part is. The parts stay in the scene and are posed as
// before; they are only no longer drawn one by one. A part marked `unseen` only casts its shadow. Whatever changes about a part (hidden, taken away, another material) is noticed in the same frame.
import * as T from 'three';

// Three.js can bend a mesh between four bones, and works all four out for every point. A part follows one place, so one is enough. Nothing else here has bones.
const ONE = {
  skinbase_vertex: 'mat4 boneMatX = getBoneMatrix( skinIndex.x );',
  skinnormal_vertex: 'objectNormal = mat3( boneMatX ) * objectNormal;',
  skinning_vertex: 'transformed = ( boneMatX * vec4( transformed, 1.0 ) ).xyz;',
};
for (const name in ONE) T.ShaderChunk[name] = `#ifdef USE_SKINNING\n${ONE[name]}\n#endif\n`;

const AWAY = 31, MOST = 1200;                            // the layer for parts that are drawn here, and the most points a part may have: large things are better drawn, or left out, by themselves
const plain = o => o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !Array.isArray(o.material) && !o.material.isShaderMaterial && !o.material.transparent && o.material.flatShading && !o.renderOrder && o.frustumCulled
  && !o.customDepthMaterial && !o.morphTargetInfluences?.length && o.layers.mask === 1 && o.geometry.attributes.position?.count <= MOST && o.geometry.drawRange.count === Infinity && !Object.hasOwn(o, 'onBeforeRender');
const needs = o => ['position', 'normal', ...(o.material.vertexColors ? ['color'] : []), ...(o.geometry.attributes.look ? ['look'] : []), ...(o.material.emissiveMap || o.material.map ? ['uv'] : [])];
const KNOWN = new Set(['position', 'normal', 'color', 'look', 'uv']);

// The parts that can be drawn together. Exported for the tests.
export function sets(scene) {
  const all = new Map(); scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (!plain(o) || o.matrixWorld.determinant() < 0 || Object.keys(o.geometry.attributes).some(a => !KNOWN.has(a)) || needs(o).some(a => !o.geometry.attributes[a])) return;
    const key = [o.material.uuid, o.castShadow, o.receiveShadow, needs(o)].join(); all.has(key) ? all.get(key).push(o) : all.set(key, [o]);
  });
  return [...all.values()].filter(list => list.length > 1);
}

// Works out where everything is, like updateMatrixWorld in three.js, but passes over what is hidden and what has not moved, which is most of a planet.
// What becomes visible again is worked out in full. The sum notices a matrix that was changed in between, such as by a pose that was only tried out.
const sum = e => e[0] + e[1] * 2 + e[2] * 3 + e[4] * 5 + e[5] * 7 + e[6] * 11 + e[8] * 13 + e[9] * 17 + e[10] * 19 + e[12] * 23 + e[13] * 29 + e[14] * 31;
export function settle(o, force = false) {
  if (!o.visible) { o.settled = null; return; }
  if (o.updateMatrixWorld !== T.Object3D.prototype.updateMatrixWorld) { o.updateMatrixWorld(force); return; }       // cameras and such have a way of their own
  const s = o.settled || (force = true, o.settled = new Float64Array(11).fill(NaN));
  if (o.matrixAutoUpdate) {
    const p = o.position, q = o.quaternion, k = o.scale;
    if (s[0] !== p.x || s[1] !== p.y || s[2] !== p.z || s[3] !== q.x || s[4] !== q.y || s[5] !== q.z || s[6] !== q.w || s[7] !== k.x || s[8] !== k.y || s[9] !== k.z || s[10] !== sum(o.matrix.elements)) {
      o.updateMatrix(); force = true; s[0] = p.x; s[1] = p.y; s[2] = p.z; s[3] = q.x; s[4] = q.y; s[5] = q.z; s[6] = q.w; s[7] = k.x; s[8] = k.y; s[9] = k.z; s[10] = sum(o.matrix.elements);
    }
  }
  if (force || o.matrixWorldNeedsUpdate) { if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); else o.matrixWorld.copy(o.matrix); o.matrixWorldNeedsUpdate = false; force = true; }
  for (const c of o.children) settle(c, force);
}

// scene: with everything in it that will be there. sun: the light whose shadows are drawn.
export function makeBundle(scene, sun) {
  const parts = [], made = []; let on = true, fresh = true, stamp = 0;
  for (const list of sets(scene)) {
    const [first] = list, names = needs(first), points = list.reduce((n, o) => n + o.geometry.attributes.position.count, 0), geo = new T.BufferGeometry(), from = [], spans = [];
    for (const name of names) { const size = first.geometry.attributes[name].itemSize, all = new Float32Array(points * size); let v = 0; for (const o of list) { const a = o.geometry.attributes[name]; for (let i = 0; i < a.count; i++) for (let k = 0; k < size; k++) all[v++] = a.getComponent(i, k); } geo.setAttribute(name, new T.BufferAttribute(all, size)); }
    const which = new Uint16Array(points), order = []; let v = 0;
    for (const o of list) {
      const g = o.geometry, n = g.attributes.position.count; for (let i = v; i < v + n; i++) which[i] = parts.length;
      const start = order.length; if (g.index) for (let i = 0; i < g.index.count; i++) order.push(v + g.index.getX(i)); else for (let i = 0; i < n; i++) order.push(v + i);
      if (!g.boundingSphere) g.computeBoundingSphere(); spans.push([start, order.length]); from.push(parts.length); v += n;
      parts.push({ o, material: o.material, geometry: g, casts: o.castShadow, loose: false, seen: 0, far: 0 });
    }
    geo.setAttribute('skinIndex', new T.BufferAttribute(which, 1)); const source = Uint32Array.from(order), index = new T.BufferAttribute(new Uint32Array(order.length), 1); index.setUsage(T.DynamicDrawUsage); geo.setIndex(index);
    // A material of its own, because three.js would otherwise prepare it again at every change between a bundle and a single mesh. Colours and uniforms are shared with the original.
    const was = first.material, m = was.clone(); Object.assign(m, { color: was.color, emissive: was.emissive, userData: was.userData, onBeforeCompile: was.onBeforeCompile, customProgramCacheKey: was.customProgramCacheKey, defines: { ...was.defines } });
    const mesh = new T.SkinnedMesh(geo, m); Object.assign(mesh, { frustumCulled: false, castShadow: first.castShadow, receiveShadow: first.receiveShadow, matrixAutoUpdate: false, boundingSphere: new T.Sphere(), name: 'bundle', renderOrder: -1 });       // first, because ERIS and the base are usually in front of something
    const b = { mesh, was, version: was.version, source, index, spans, from, start: [0, 0], count: [0, 0], state: new Uint8Array(list.length).fill(9) }; made.push(b);
    // The points are sorted so that each kind of drawing takes one stretch of them, the camera's or the shadow's, and by distance, so that near parts hide the ones behind them before those cost anything
    mesh.onBeforeRender = () => geo.setDrawRange(b.start[0], b.count[0]); mesh.onBeforeShadow = () => geo.setDrawRange(b.start[1], b.count[1]);
  }
  // One table of places for all of them
  const table = new T.Skeleton([]); table.bones = parts.map(p => p.o); table.computeBoneTexture(); const places = table.boneMatrices; table.update = () => {};
  const still = new T.Matrix4(); for (const { mesh } of made) { mesh.bind(table, still); scene.add(mesh); }

  const view = new T.Frustum(), M = new T.Matrix4(), ball = new T.Sphere(), at = new T.Vector3(), way = new T.Vector3(), eye = new T.Vector3(), off = new T.Vector3();
  const shown = o => { if (o === scene) return true; if (o.bundleAt === stamp) return o.bundleShown; o.bundleAt = stamp; return o.bundleShown = o.visible && !!o.parent && shown(o.parent); };
  return {
    parts, made,
    // Before every drawing: takes over where the parts are, and leaves out what neither the camera nor the sun's shadows can see
    before(cam) {
      if (!on) return; stamp++; settle(scene, fresh); fresh = false; scene.matrixWorldAutoUpdate = false; if (!cam.parent) cam.updateMatrixWorld(); view.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem, cam.reversedDepth);
      eye.setFromMatrixPosition(cam.matrixWorld); const box = sun.shadow.camera, wide = Math.hypot(box.right, box.top); at.setFromMatrixPosition(sun.target.matrixWorld); way.setFromMatrixPosition(sun.matrixWorld).sub(at).normalize();
      parts.forEach((p, i) => {
        const { o } = p, loose = o.material !== p.material || o.geometry !== p.geometry || o.castShadow !== p.casts || p.material.transparent; if (loose !== p.loose || o.layers.mask !== (loose ? 1 : 1 << AWAY)) { p.loose = loose; o.layers.set(loose ? 0 : AWAY); }
        p.seen = 0; if (!loose && shown(o)) { ball.copy(p.geometry.boundingSphere).applyMatrix4(o.matrixWorld); p.seen = (!o.unseen && view.intersectsSphere(ball) ? 1 : 0) + (p.casts && off.copy(ball.center).sub(at).addScaledVector(way, -off.dot(way)).length() < wide + ball.radius ? 2 : 0); }
        if (p.seen) { o.matrixWorld.toArray(places, i * 16); p.far = ball.center.distanceTo(eye) - ball.radius; }
      });
      table.boneTexture.needsUpdate = true;
      for (const b of made) {
        const { mesh, was, index, source, spans, from } = b, m = mesh.material; const { state } = b; let same = true; from.forEach((i, k) => { const { seen } = parts[i]; if (state[k] !== seen) { state[k] = seen; same = false; } });
        if (!same) { let n = 0; const near = from.map((_, k) => k).sort((x, y) => parts[from[x]].far - parts[from[y]].far), ends = [1, 3, 2].map(kind => { for (const k of near) if (state[k] === kind) { const [a, z] = spans[k]; index.array.set(source.subarray(a, z), n); n += z - a; } return n; }); b.start = [0, ends[0]]; b.count = [ends[1], n - ends[0]]; mesh.visible = n > 0; index.clearUpdateRanges(); index.addUpdateRange(0, n); index.needsUpdate = true; }
        m.emissiveIntensity = was.emissiveIntensity; m.opacity = was.opacity; if (was.roughness !== undefined) { m.roughness = was.roughness; m.metalness = was.metalness; } if (b.version !== was.version) { b.version = was.version; m.defines = { ...was.defines }; m.alphaToCoverage = was.alphaToCoverage; m.needsUpdate = true; }
      }
    },
    // Puts every part back, for as long as ERIS is drawn somewhere else
    off() { on = false; scene.matrixWorldAutoUpdate = true; for (const p of parts) p.o.layers.set(0); for (const b of made) { b.mesh.visible = false; b.state.fill(9); } }, on() { on = fresh = true; },
  };
}
