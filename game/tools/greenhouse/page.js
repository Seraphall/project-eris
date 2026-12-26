// A page for trying the greenhouse design: turn the model, plant the beds, set their climates and cross two plants. See build.mjs.
import * as T from 'three';
import ERIS from '../../src/eris.js';
import { byId } from '../../src/entries.js';
import { MEADOW_SKY, buildDaylight } from '../../src/daylight.js';
import { COAST_SKY } from '../../src/coast/world.js';
import { ICE_SKY } from '../../src/ice/world.js';
import { SKY_SKY } from '../../src/sky/world.js';
import { CITY_SKY } from '../../src/city/world.js';
import { TALL, crop } from '../../src/station/models.js';
import { DIALS, FOUND, HYBRIDS, buildGreenhouse, hybrid, right } from '../../src/station/greenhouse.js';

const $ = s => document.querySelector(s), canvas = $('#view'), el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const PLANETS = {
  meadow: { name: 'Sedgemere', sky: MEADOW_SKY, time: .2, ground: '#86a852', wild: ['bellfern', 'threadgrass', 'thirstbulb', 'bellfern'], found: 'Sedgemere starts out bright, dry and hot.' },
  forest: { name: 'Gloamwold', sky: MEADOW_SKY, time: .8, ground: '#3a6a68', wild: ['starmoss', 'hushcap', 'nightbell', 'fern'], found: 'Gloamwold starts out far too bright, because of the lamps.' },
  coast: { name: 'Stillsound', sky: COAST_SKY, time: .24, ground: '#cdbb8e', wild: ['tidebloom', 'saltpillow', 'whisperreed', 'tidebloom'], found: 'Stillsound starts out grey, damp and cool.' },
  ice: { name: 'Hoarfell', sky: ICE_SKY, time: .22, ground: '#dfeaf2', wild: ['emberbud', 'frostlace', 'frostlace'], found: 'Hoarfell starts out grey, dry and freezing.' },
  sky: { name: 'Driftholm', sky: SKY_SKY, time: .24, ground: '#86bd74', wild: ['cloudmoss', 'tetherbloom', 'skyplum', 'cloudmoss'], found: 'Driftholm starts out bright, dry and cool.' },
  city: { name: 'Fathomstead', sky: CITY_SKY, time: .24, ground: '#93a08c', wild: ['sillbloom', 'stairmoss', 'sillbloom', 'tileweed'], found: 'Fathomstead starts out dim, soaked and cool.' },
};
const COLOUR = { light: '#ffe27a', water: '#5cc4ff', warmth: '#ff8a4a' }, NAME = { light: 'Light', water: 'Water', warmth: 'Warmth' };
// What a plant looks like when a dial is too low or too high
const SIGNS = { light: ['It is pale and stretching upward.', 'Its leaves are curling away from the lamp.'], water: ['Its leaves are hanging down.', 'It is going yellow from the bottom up.'], warmth: ['It has nearly stopped growing.', 'Its edges are turning brown.'] };

const gl = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap;
const cam = new T.PerspectiveCamera(32, 1, .1, 400), eris = ERIS.designs.eris(); eris.setSkin('silver'); ERIS.uniforms.uVeilAt.value.w = 0;       // nothing fades here
let state = { planet: 'meadow', at: 0, beds: [] }, scene, sky, green, shown = [], yaw = .5, pitch = .24, far = 1, clock = 0;
const fresh = id => { const [a, b] = crops(id); return [{ plant: a, dials: { ...FOUND[id] } }, { plant: b, dials: { ...FOUND[id] } }, { plant: '', dials: { ...FOUND[id] } }]; };
const crops = id => Object.values(HYBRIDS).find(h => h.planet === id).from, mix = id => Object.keys(HYBRIDS).find(k => HYBRIDS[k].planet === id), title = p => HYBRIDS[p]?.name || byId[p]?.name || 'Empty';
const good = b => b.plant && (HYBRIDS[b.plant] ? 3 : right(b.plant, b.dials).length), pair = () => state.beds.some(b => HYBRIDS[b.plant]) ? undefined : [[0, 1], [1, 2]].find(([a, b]) => { const p = state.beds[a], q = state.beds[b]; return p.plant && q.plant && p.plant !== q.plant && !HYBRIDS[p.plant] && !HYBRIDS[q.plant] && good(p) === 3 && good(q) === 3; });

function setScene() {
  const p = PLANETS[state.planet]; scene = new T.Scene(); sky = buildDaylight(scene, p.sky); sky.sun.shadow.mapSize.set(2048, 2048); shown = [];
  const land = new T.CircleGeometry(90, 40, 0, Math.PI * 2).rotateX(-Math.PI / 2), m = ERIS.add(scene, land, ERIS.mat(p.ground, { id: 'ground-' + state.planet, rough: 1, rim: 0 }), [0, -.19, 0]); m.castShadow = false;
  let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) { const a = rnd() * 6.283, r = 3.6 + rnd() ** .7 * 13, x = Math.sin(a) * r, z = Math.cos(a) * r; if (z > 1.5 && Math.abs(x) < 3.4 && z < 7) continue; const g = crop(p.wild[i % p.wild.length]); g.position.set(x, -.2, z); g.rotation.y = a * 3; g.scale.setScalar(.7 + rnd() * .6); scene.add(g); }
  green = buildGreenhouse(scene); eris.root.position.set(2.95, -.19, 1.05); eris.root.rotation.y = -.35; scene.add(eris.root); far = 1;
}
function plantUp() {       // puts what the state says into the beds
  state.beds.forEach((b, i) => {
    green.climate(i, b.dials, good(b) === 3); green.open(i, i === state.at && !green.busy); const was = shown[i]; if (was?.plant === b.plant) return; green.beds[i].g.clear(); shown[i] = { plant: b.plant, k: b.plant ? .1 : 0 };
    if (b.plant) for (const [x, z] of [[-.17, -.42], [.17, -.02], [-.13, .4]]) { const g = HYBRIDS[b.plant] ? hybrid(b.plant) : crop(b.plant); g.position.set(x, 0, z); g.rotation.y = x * 20 + z * 9; green.beds[i].g.add(g); }
  });
}
function desk() {
  const b = state.beds[state.at], p = PLANETS[state.planet], h = HYBRIDS[b.plant], busy = green.busy, press = (text, on, act, id) => el('button', { type: 'button', textContent: text, id, ariaPressed: String(on), disabled: busy, onclick() { act(); desk(); document.getElementById(id)?.focus({ preventScroll: true }); } });
  $('#found').textContent = p.found; $('#planets').replaceChildren(...Object.entries(PLANETS).map(([id, q]) => press(q.name, id === state.planet, () => { state = { planet: id, at: 0, beds: fresh(id) }; setScene(); }, 'planet-' + id)));
  $('#beds').replaceChildren(...state.beds.map((q, i) => { const e = press('', i === state.at, () => { state.at = i; }, 'bed-' + i), n = good(q); e.append(title(q.plant), el('small', { textContent: !q.plant ? 'Bed ' + (i + 1) : HYBRIDS[q.plant] ? 'Hybrid' : n === 3 ? 'Thriving' : `${n} of 3 right` })); return e; }));
  $('#plants').replaceChildren(...[...crops(state.planet), ''].map(k => press(k ? title(k) : 'Clear', b.plant === k, () => { b.plant = k; }, 'plant-' + (k || 'none'))));
  $('#dials').replaceChildren(...Object.entries(DIALS).map(([d, steps]) => { const row = el('div', { className: 'dial', role: 'group', ariaLabel: NAME[d] }, el('span', { textContent: NAME[d] }), ...steps.map((s, k) => press(s, b.dials[d] === k, () => { b.dials[d] = k; }, `${d}-${k}`))); row.style.setProperty('--mark', COLOUR[d]); return row; }));
  $('#clue').textContent = h ? h.job : b.plant ? `From the log: "${byId[b.plant].text}"` : 'Nothing is planted here. A hybrid needs an empty bed to come up in.'; 
  const ok = b.plant && !h ? right(b.plant, b.dials) : [], likes = b.plant && !h ? Object.keys(DIALS).filter(d => !ok.includes(d)) : []; $('#state').textContent = h ? `${h.name} is a cross between ${h.from.map(k => title(k).toLowerCase()).join(' and ')}.` : !b.plant ? '' : !likes.length ? 'It is thriving. This is the climate it likes best.' : likes.map(d => SIGNS[d][b.dials[d] < goal(b.plant, d) ? 0 : 1]).join(' ');
  const two = pair(), room = two && [0, 1, 2].find(i => !two.includes(i)), button = $('#cross'); button.disabled = busy || !two; button.textContent = busy ? 'Carrying pollen across' : two ? `Cross ${title(state.beds[two[0]].plant)} and ${title(state.beds[two[1]].plant)}` : state.beds.some(q => HYBRIDS[q.plant]) ? 'Crossed' : 'Two thriving neighbours can be crossed';
  button.onclick = () => { state.beds[room].plant = ''; green.cross(...two, () => { state.beds[room].plant = mix(state.planet); state.at = room; desk(); }); desk(); }; plantUp();
}
const goal = (plant, d) => [0, 1, 2].find(k => right(plant, { [d]: k }).includes(d));

function size() { const w = canvas.clientWidth, h = canvas.clientHeight, px = Math.min(devicePixelRatio || 1, 2); gl.setPixelRatio(px); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); return px; }
let px = 1; new ResizeObserver(() => { px = size(); draw(0); }).observe(canvas);
function draw(dt) {
  if (!green) return; clock += dt; ERIS.uniforms.uTime.value = clock; const p = PLANETS[state.planet], w = Math.min(1, cam.aspect / 1.25), r = far * 8.6 / w ** .72;
  cam.position.set(Math.sin(yaw) * Math.cos(pitch) * r + .35, 1.15 + Math.sin(pitch) * r, Math.cos(yaw) * Math.cos(pitch) * r); cam.lookAt(.35, 1.12, 0);
  sky.update({ time: p.time, body: { x: 0, y: 0, z: 0 }, camera: cam, health: 1, yaw: 0, pixels: px }); green.update(dt, canvas.clientHeight * px * 1.7); eris.update(clock, { act: 'rest', dist: 0, dt, face: state.beds.some(b => good(b) === 3) ? 'happy' : 'neutral' });
  shown.forEach((q, i) => { const b = state.beds[i]; if (!q?.plant) return; const n = good(b); q.k += ((.52 + n * .16) - q.k) * Math.min(1, dt * 2.2); for (const c of green.beds[i].g.children) { c.scale.setScalar((TALL[b.plant] || .8) * .78 * q.k); c.rotation.x += ((3 - n) * .07 - c.rotation.x) * Math.min(1, dt * 2); } });
  gl.render(scene, cam);
}
// Dragging turns the model, and the wheel or a pinch brings it closer
const held = new Map(); let gap = 0;
canvas.onpointerdown = e => { held.set(e.pointerId, e); canvas.setPointerCapture(e.pointerId); gap = 0; };
canvas.onpointermove = e => { const was = held.get(e.pointerId); if (!was) return; held.set(e.pointerId, e); if (held.size === 2) { const [a, b] = [...held.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (gap) far = Math.min(1.7, Math.max(.45, far * gap / d)); gap = d; return; } yaw -= (e.clientX - was.clientX) * .008; pitch = Math.min(1.2, Math.max(.03, pitch + (e.clientY - was.clientY) * .005)); };
canvas.onpointerup = canvas.onpointercancel = e => { held.delete(e.pointerId); gap = 0; };
canvas.addEventListener('wheel', e => { e.preventDefault(); far = Math.min(1.7, Math.max(.45, far * Math.exp(e.deltaY * .001))); }, { passive: false });

function start(saved) {
  state = saved?.beds ? saved : { planet: 'meadow', at: 1, beds: fresh('meadow') }; setScene(); desk(); px = size(); let last = performance.now(), hold = false;
  const loop = now => { if (!hold) { const dt = Math.min(.05, (now - last) / 1000); last = now; draw(dt); } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  window.claude?.hot?.snapshot?.(() => state);
  // For taking pictures: stops the clock and steps it by hand
  window.stage = { hold() { hold = true; }, step(sec, n = 40) { for (let i = 0; i < n; i++) draw(sec / n); }, look(y, p, f) { yaw = y; pitch = p; far = f; draw(0); }, state: () => state, info: () => gl.info.render };
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
