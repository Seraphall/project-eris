// Design 2: Halo. A hovering probe whose ring becomes the base perimeter.
ERIS.designs.halo = function () {
  const { mat, shield, beam, loft, box, cyl, add, group, lens, gaze, cone, lerp, span } = ERIS, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const pearl = mat('#f8f3ea', { rough: .4 }), coral = mat('#ff6a55', { glow: .22 }), dark = mat('#17323a', { rough: .7 }), metal = mat('#7f9a9f', { metal: .45, rough: .4 }),
    glow = mat('#ffe08a', { glow: 1.1 }), core = mat('#ffc65c', { glow: 1.0 });
  const root = new THREE.Group(); root.name = 'ERIS_Halo';
  const hov = group(root, [0, 1.9, 0], 'hover');
  const orb = group(hov, [0, 0, 0], 'orb');

  // Core glows through the gap between two shells
  add(orb, new THREE.IcosahedronGeometry(.4, 1), core, [0, 0, 0], [0, 0, 0], 'core');
  add(orb, cyl(.47, .47, .1, 12), dark);
  const shells = [1, -1].map(s => {
    const g = group(orb, [0, 0, 0], s > 0 ? 'shell_top' : 'shell_bottom');
    const geo = new THREE.SphereGeometry(.58, 10, 4, 0, Math.PI * 2, 0, Math.PI * .46); geo.scale(1, .95, 1);
    const m = add(g, geo, pearl, [0, s * .05, 0]); if (s < 0) m.rotation.x = Math.PI;
    add(g, cyl(.585, .585, .05, 10), s > 0 ? coral : metal, [0, s * .1, 0]);
    return g;
  });
  // Crest and swept fins give it a clear front and back
  add(shells[0], loft([[-.52, .03, .1, .01, -.06], [-.25, .07, .3, .02, .08], [.12, .06, .16, .02, .06], [.3, .02, .04, .008, 0]]), coral, [0, .52, -.02], [0, 0, 0], 'crest');
  const fins = [-1, 1].map(s => {
    const f = group(shells[0], [s * .47, .3, -.16], 'fin');
    add(f, loft([[-.62, .025, .05, .01, .16], [-.3, .05, .2, .02, .08], [0, .07, .22, .02], [.1, .03, .1, .01]]), pearl);
    add(f, loft([[-.7, .02, .03, .008, .18], [-.56, .034, .09, .012, .15]]), coral);
    return { f, s };
  });
  // Face: one large eye in a dark socket
  const face = group(orb, [0, .02, 0], 'face');
  add(face, cyl(.34, .4, .16, 12), dark, [0, 0, .47], [Math.PI / 2, 0, 0], 'socket');
  const eye = lens(face, .25, [0, 0, .58], metal, glow);
  for (const s of [-1, 1]) add(face, cyl(.035, .035, .05, 6), core, [s * .3, -.17, .53], [Math.PI / 2, 0, 0]);
  const lids = [1, -1].map(s => add(face, new THREE.CylinderGeometry(.33, .33, .05, 10, 1, false, s > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI), pearl, [0, s * .24, .64], [Math.PI / 2, 0, 0], 'lid'));
  const bm = beam('#ffd98a'), ray = cone(face, 2.7, .8, bm, [0, 0, .7]);

  // Broken ring: three arcs joined by lit nodes
  const ring = group(hov, [0, 0, 0], 'ring'), arcs = [];
  for (let i = 0; i < 3; i++) {
    const a = group(ring, [0, 0, 0], 'arc'); a.rotation.y = i * Math.PI * 2 / 3;
    const arcLen = Math.PI * 2 / 3 - .34;
    const seg = 7, w = arcLen / seg;
    for (let j = 0; j < seg; j++) {
      const p = group(a); p.rotation.y = .17 + w * (j + .5);
      add(p, box(.09, j % 3 === 1 ? .2 : .15, 1.14 * w * .99, .025), j % 3 === 1 ? coral : pearl, [1.14, 0, 0]);
      add(p, box(.03, .05, 1.14 * w * .9, .01), glow, [1.085, 0, 0]);
    }
    add(a, new THREE.OctahedronGeometry(.09, 0), core, [1.14, 0, 0], [0, 0, 0], 'node');
    arcs.push(a);
  }
  // Lift engine and three soft-touch filaments
  add(shells[1], cyl(.3, .17, .16, 10), dark, [0, -.56, 0]);
  const jet = add(shells[1], cyl(.13, .13, .03, 10), glow, [0, -.65, 0]);
  const jm = beam('#ffe08a'), plume = add(shells[1], cyl(.13, .02, .6, 10, true), jm, [0, -.95, 0], [0, 0, 0], 'plume');
  const N = 5, limbs = [0, 1, 2].map(i => {
    const a = i / 3 * Math.PI * 2 + Math.PI, links = [];
    let p = group(shells[1], [Math.sin(a) * .3, -.47, Math.cos(a) * .3], 'filament'); p.rotation.y = a;
    for (let j = 0; j < N; j++) {
      const k = group(p, [0, j ? -.17 : 0, 0], 'link');
      add(k, cyl(.036 - j * .003, .028 - j * .003, .16, 5), j % 2 ? pearl : dark, [0, -.08, 0]);
      links.push(k); p = k;
    }
    for (let f = 0; f < 3; f++) { const c = group(p, [0, -.16, 0]); c.rotation.y = f * 2.1; add(c, new THREE.ConeGeometry(.018, .13, 4), coral, [0, -.05, .03], [Math.PI - .35, 0, 0], 'claw'); }
    return links;
  });
  // Base: the ring lands, widens and raises a shelter field
  const sm = shield('#ffcf7a'), dome = add(root, new THREE.IcosahedronGeometry(1, 2), sm, [0, .05, 0], [0, 0, 0], 'shelter');
  dome.visible = false;

  const rest = new THREE.Quaternion(), e = new THREE.Euler();
  function update(t, s) {
    const { go, scan, base } = s, lift = span(base, 0, .4), grow = span(base, .35, .85);
    hov.position.y = 1.9 + Math.sin(t * 1.3) * .07 + base * .12 - scan * .12;
    hov.rotation.x = go * .26; hov.rotation.z = Math.sin(t * .8) * .05;
    e.set(Math.sin(t * .8) * .06 - go * .18, (.35 + Math.sin(t * .5) * .3) * (1 - go), Math.sin(t * .6) * .08); rest.setFromEuler(e);
    gaze(orb, root, ERIS.target, scan * .95, rest);
    const gap = scan * .09 + base * .05; shells[0].position.y = gap; shells[1].position.y = -gap;
    // Ring: tilted orbit in flight, upright halo while scanning, flat on the ground for the base
    ring.rotation.set(lerp(.6 + Math.sin(t * .7) * .06, 0, lift) - go * .5 + scan * .5, 0, lerp(.1, 0, lift));
    arcs.forEach((a, i) => a.rotation.y = i * Math.PI * 2 / 3 + t * .35 + s.dist * .35);
    ring.position.y = -(hov.position.y - .1) * lift;
    ring.scale.setScalar(1 + scan * .12 + grow * .97);
    const blink = t % 5.3 < .15 ? 1 : 0, shut = Math.max(blink, 0);
    lids.forEach((l, i) => { const q = i ? -1 : 1; l.position.y = q * lerp(.31, .02, shut); l.scale.z = lerp(.35, 1, shut); });
    eye.iris.scale.set(1 + scan * .45, 1, 1 + scan * .45);
    fins.forEach(({ f, s }) => { f.rotation.y = -s * (.32 - go * .2 + scan * .3); f.rotation.x = Math.sin(t * 1.5) * .06 - scan * .3; });
    limbs.forEach((l, i) => l.forEach((k, j) => {
      k.rotation.x = -(j ? -.11 : .42) + Math.sin(t * 1.7 - j * .55 + i * 2) * .09 + go * .17 * (i ? 1 : -.8) - base * (j < 2 ? .1 : .1);
      k.rotation.z = Math.cos(t * 1.2 - j * .5 + i) * .06;
      k.scale.y = 1 + base * .16;
    }));
    jm.uniforms.k.value = .55 + go * .4 + Math.sin(t * 20) * .06; plume.scale.y = 1 + go * .5; plume.position.y = -.65 - .3 * plume.scale.y; jet.scale.y = 1;
    ray.visible = scan > .4; bm.uniforms.k.value = span(scan, .4, 1); ray.rotation.y = t * .6;
    dome.visible = grow > .02; dome.scale.setScalar(.1 + 2.5 * grow); sm.uniforms.k.value = grow * .75;
  }
  return { root, update, eye: V(0, 1.75, .8), focus: 1.55, size: 1.75 };
};
