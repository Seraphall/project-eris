{
  const { lerp } = ERIS, $ = s => document.querySelector(s), T = THREE;
  const INFO = {
    trundle: { name: 'Trundle', kind: 'Six-wheeled field lab', plant: 'Copper urnplant',
      say: 'A small truck that carries its own greenhouse. It looks like it cares about whatever it is hauling.',
      facts: [['Moves', 'Rolls on six rocker-mounted wheels. Steep cliffs and deep water stop it.'], ['Scans', 'Leans its neck in and studies a specimen with one big lens and one small one.'], ['Repairs', 'Digs, plants and lifts with two arms, and regrows seedlings in the dome.'], ['Sets up base', 'Side panels fold out into work decks, the dome opens and a dish rises.'], ['Best for', 'Hauling parts, building bases and replanting.'], ['Harder to do', 'Tight or vertical terrain, so levels need paths or ramps.']],
      page: ['#ffdcae', '#43162a', '#0d6964', '#fff'] },
    halo: { name: 'Halo', kind: 'Hovering probe', plant: 'Lampcap fungus',
      say: 'A quiet floating eye that never leaves a footprint. The most alien of the three, and closest to the ancient machines.',
      facts: [['Moves', 'Hovers over mud, water and gaps, and tips forward to pick up speed.'], ['Scans', 'Its shells part, the ring swings upright and light spills from the core.'], ['Repairs', 'Rewires ruins and tends delicate life with three soft filaments.'], ['Sets up base', 'The ring drops to the ground, widens and raises a sheltering field.'], ['Best for', 'Fragile habitats, ruin puzzles and clean scanning.'], ['Harder to do', 'Terrain puzzles, because it can float past most obstacles.']],
      page: ['#0a3f49', '#eefaf4', '#ff8b7a', '#2a0f0c'] },
    stilt: { name: 'Stilt', kind: 'Wading walker', plant: 'Blushreed',
      say: 'A mechanical shorebird that blends in with the animals it studies. Its head holds still while its body moves, as a real bird’s does.',
      facts: [['Moves', 'Strides through shallows and over rocks on two long legs.'], ['Scans', 'Bends down and points its beak probe at the specimen.'], ['Repairs', 'Samples soil and injects treatments through the beak.'], ['Sets up base', 'Settles low and fans its wings into a solar canopy.'], ['Best for', 'Getting close to wildlife, wetlands and tall lookouts.'], ['Harder to do', 'Animation: legs need foot placement on every slope.']],
      page: ['#fff1cc', '#1f2b40', '#b93a12', '#fff'] },
  };
  const KEYS = Object.keys(INFO);
  const cv = $('#cv'), gl = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 300);
  const bots = {}, worlds = {}, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pick = 'trundle', act = 'rest', world, dist = 0, speed = 0, yaw = 1.05, pitch = .13, zoom = 1, spin = !still, last = 0;
  const k = { go: 0, scan: 0, base: 0 }, look = new T.Vector3(0, 1.1, 0), at = { r: 7, y: 1.1 };

  const bot = n => bots[n] ||= ERIS.designs[n]();
  function show(n, first) {
    pick = n; const all = n === 'all', b = all ? 'trundle' : n;
    for (const o of [...scene.children]) scene.remove(o);
    world = worlds[b] ||= ERIS.buildWorld(b); scene.add(world.scene); world.specimens.visible = !all;
    scene.fog = new T.Fog(world.biome.fog, 18, 74);
    ERIS.uniforms.uRim.value.set(world.biome.rim); ERIS.uniforms.uPulseCol.value.set(world.biome.pulse);
    KEYS.forEach((q, i) => { if (all || q === n) { const r = bot(q).root; r.position.set(0, 0, all ? [3.7, 0, -3.7][i] : 0); r.rotation.y = all ? Math.PI / 2 - .35 : 0; scene.add(r); } });
    dist = Math.round(dist / (world.step * world.R)) * world.step * world.R; speed = 0;
    yaw = all ? Math.PI / 2 : 1.05; pitch = all ? .1 : .13; zoom = 1; spin = !still && !all;
    if (all && act === 'go') act = 'rest';
    const p = (INFO[n] || INFO.trundle).page; ['--bg', '--ink', '--hot', '--on'].forEach((v, i) => document.documentElement.style.setProperty(v, p[i]));
    document.querySelectorAll('[data-pick]').forEach(e => e.setAttribute('aria-pressed', e.dataset.pick === n));
    text(n); setAct(act);
    aimCam(1);
  }
  function text(n) {
    const i = INFO[n], el = (t, s) => { const e = document.createElement(t); e.textContent = s; return e; };
    $('#name').textContent = i ? i.name : 'Side by side'; $('#kind').textContent = i ? i.kind : 'All three at the same scale';
    $('#say').textContent = i ? i.say : 'Trundle stands about as high as a person, Halo floats at head height, and Stilt looks down on both. Try each action to compare how they move.';
    const dl = $('#facts'); dl.replaceChildren();
    for (const [a, b] of i ? i.facts : KEYS.map(q => [INFO[q].name, `${INFO[q].kind}. ${INFO[q].facts[4][0]}: ${INFO[q].facts[4][1].toLowerCase()}`])) { const d = document.createElement('div'); d.append(el('dt', a), el('dd', b)); dl.append(d); }
  }
  function setAct(a) {
    act = a;
    document.querySelectorAll('[data-act]').forEach(e => { e.setAttribute('aria-pressed', e.dataset.act === a); if (e.dataset.act === 'go') e.disabled = pick === 'all'; });
  }
  document.querySelectorAll('[data-pick]').forEach(e => e.onclick = () => show(e.dataset.pick));
  document.querySelectorAll('[data-act]').forEach(e => e.onclick = () => setAct(e.dataset.act));
  $('#in').onclick = () => zoom = Math.max(.55, zoom * .85); $('#out').onclick = () => zoom = Math.min(1.7, zoom / .85);

  // Drag to turn, pinch to zoom. Vertical swipes on a phone still scroll the page.
  const pts = new Map(); let gap = 0;
  cv.onpointerdown = e => { pts.set(e.pointerId, [e.clientX, e.clientY]); cv.setPointerCapture(e.pointerId); spin = false; gap = 0; };
  cv.onpointermove = e => {
    const p = pts.get(e.pointerId); if (!p) return;
    if (pts.size === 1) { yaw -= (e.clientX - p[0]) * .008; pitch = Math.min(.9, Math.max(-.02, pitch + (e.clientY - p[1]) * .005)); }
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom = Math.min(1.7, Math.max(.55, zoom * gap / g)); gap = g; }
  };
  cv.onpointerup = cv.onpointercancel = e => { pts.delete(e.pointerId); gap = 0; };
  cv.onkeydown = e => { const d = { ArrowLeft: -.15, ArrowRight: .15 }[e.key]; if (d) { yaw += d; spin = false; e.preventDefault(); } };

  function aimCam(f) {
    const all = pick === 'all', b = all ? { focus: 1.45, size: 2.1 } : bot(pick), asp = cam.aspect;
    const wide = all ? 6.2 : b.size * (1 + k.base * .42 + k.scan * .12), half = Math.tan(cam.fov * Math.PI / 360);
    const need = Math.max((all ? 2.6 : wide * .86) / half, wide * (all ? 1 : .82) / (half * asp)) * zoom;
    at.r = lerp(at.r, need, f); at.y = lerp(at.y, b.focus - (pick === 'stilt' ? k.base * .35 : 0), f);
    look.set((all ? 0 : k.scan * .55), at.y, all ? 0 : k.scan * .7);
    const tilt = pitch + (pick === 'stilt' ? k.base * .3 : k.base * .08);
    cam.position.set(look.x + Math.sin(yaw) * Math.cos(tilt) * at.r, Math.max(.35, at.y + Math.sin(tilt) * at.r), look.z + Math.cos(yaw) * Math.cos(tilt) * at.r);
    cam.lookAt(look);
  }
  let W = 0, H = 0;
  function size() {
    const w = cv.clientWidth, h = cv.clientHeight; if (w === W && h === H || !w || !h) return;
    W = w; H = h; gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setSize(w, h, false); cam.aspect = w / h; cam.setViewOffset(w, h, 0, 22, w, h); cam.updateProjectionMatrix(); aimCam(1);
  }
  let pulse = 0;
  function step(t, dt) {
    const stop = world.step * world.R, top = 1.9;
    if (act === 'go') speed = Math.min(top, speed + dt * 1.6);
    else {     // coast to the next specimen
      const left = Math.ceil(dist / stop - 1e-4) * stop - dist;
      speed = left < .004 ? 0 : Math.min(Math.max(speed, .5), Math.max(.12, left * 1.3)); if (!speed) dist += Math.max(0, left);
    }
    const mv = Math.min(speed * dt, act === 'go' ? 9 : Math.max(0, Math.ceil(dist / stop - 1e-4) * stop - dist)); dist += mv;
    const ease = (n, to, r) => { k[n] += (to - k[n]) * (1 - Math.exp(-dt * r)); if (Math.abs(to - k[n]) < .001) k[n] = to; };
    const here = speed < .05;
    ease('go', Math.min(1, speed / 1.2), 6); ease('scan', act === 'scan' && here ? 1 : 0, 3); ease('base', act === 'base' && here ? 1 : 0, 1.9);
    pulse = k.scan > .6 && act === 'scan' ? (pulse + dt * 3.2) % 11 : 0;
    ERIS.uniforms.uTime.value = t; ERIS.uniforms.uPulse.value = pulse || -1; ERIS.uniforms.uPulseAt.value.set(pick === 'all' ? 0 : 1.2, 0, pick === 'all' ? 0 : 1.8);
    $('#log').classList.toggle('on', k.scan > .9 && pick !== 'all'); if (INFO[pick]) $('#found').textContent = INFO[pick].plant;
    if (spin) yaw = 1.05 + Math.sin(t * .22) * .3;
    world.update(t, dist);
    KEYS.forEach((q, i) => { if (pick === 'all' || q === pick) bot(q).update(t + (pick === 'all' ? i * 1.3 : 0), { ...k, dist }); });
    aimCam(1 - Math.exp(-dt * 3));
  }
  let seen = true; new IntersectionObserver(e => seen = e[0].isIntersecting).observe(cv);
  let clock = 0;
  function loop(ms) {
    if (ERIS.hold) return;
    requestAnimationFrame(loop);
    const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; if (!seen || document.hidden) return;
    clock += dt; size(); step(still ? 1 + k.base * .01 : clock, dt); gl.render(scene, cam);
  }
  // Used by the export and screenshot scripts
  ERIS.view = { show, setAct, bot, k, set: o => { if (o.yaw != null) { yaw = o.yaw; spin = false; } if (o.pitch != null) pitch = o.pitch; if (o.zoom) zoom = o.zoom; },
    shot(sec) { size(); for (let i = 0; i < sec * 20; i++) { clock += .05; step(clock, .05); } aimCam(1); gl.render(scene, cam); } };
  size(); show('trundle'); $('#wait').remove(); requestAnimationFrame(loop);
}
