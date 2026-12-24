// Design 1: Trundle. A six-wheeled field lab with a greenhouse on its back.
ERIS.designs.trundle = function () {
  const { mat, glass, beam, loft, box, cyl, limb, add, group, lens, aim, gaze, cone, lerp, span } = ERIS, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const cream = mat('#f6ecd8'), teal = mat('#12807c'), dark = mat('#3a2b33', { rough: .8 }), metal = mat('#8d8288', { metal: .4, rough: .45 }),
    glow = mat('#7ff5e4', { glow: 1.1 }), sun = mat('#f7b733'), soil = mat('#5b3526'), leaf = mat('#3f9e62', { double: true }), panelM = mat('#1f4d6b', { metal: .3, rough: .35 });
  const root = new THREE.Group(); root.name = 'ERIS_Trundle';
  const body = group(root, [0, 0, 0], 'body');

  // Hull
  add(body, loft([[-1.05, .7, .2, .06, .02], [-.9, .98, .34, .08], [.8, .98, .34, .08], [1.08, .62, .18, .06, .04]]), dark, [0, .66, 0], [0, 0, 0], 'chassis');
  add(body, loft([[-1.08, .86, .16, .05, -.02, .9], [-.92, 1.12, .3, .08, 0, .88], [.62, 1.12, .3, .08, 0, .88], [1.0, .82, .16, .05, -.06, .85]]), cream, [0, .94, 0], [0, 0, 0], 'shell');
  add(body, box(.3, .05, .5, .02), teal, [0, 1.09, .46]);
  add(body, box(.7, .12, .06, .02), teal, [0, .92, -1.08]);
  for (const s of [-1, 1]) {
    add(body, cyl(.07, .08, .06, 8), glow, [s * .27, .78, 1.05], [Math.PI / 2, 0, 0], 'headlight');
    add(body, box(.1, .08, .04, .015), mat('#ff6b4a', { glow: .8 }), [s * .3, .8, -1.06]);
  }

  // Greenhouse: tray, seedlings, and a dome in two hinged halves
  const gh = group(body, [0, 1.09, -.36], 'greenhouse');
  add(gh, cyl(.55, .6, .16, 10), teal, [0, .06, 0]);
  add(gh, cyl(.5, .5, .04, 10), soil, [0, .15, 0]);
  const sprouts = [];
  [[0, 0, .42], [.26, .1, .26], [-.24, .16, .3], [.08, -.28, .27], [-.2, -.2, .22]].forEach(([x, z, h], i) => {
    const s = group(gh, [x, .16, z], 'seedling');
    add(s, cyl(.012, .02, h, 5), leaf, [0, h / 2, 0]);
    for (let j = 0; j < 5; j++) {
      const p = group(s, [0, h * (.55 + j * .1), 0]); p.rotation.y = j * 2.4 + i;
      add(p, new THREE.ConeGeometry(.055, .2, 4), leaf, [0, .03, .09], [1.1, 0, 0]).scale.z = .35;
    }
    if (i < 3) add(s, new THREE.IcosahedronGeometry(.05, 0), i ? sun : mat('#ff6b4a'), [0, h + .02, 0]);
    sprouts.push(s);
  });
  const gm = glass('#bff3ee'), domes = [-1, 1].map(s => {
    const h = group(gh, [s * .54, .15, 0], 'dome_half');
    add(h, new THREE.SphereGeometry(.53, 5, 4, s > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI, 0, Math.PI / 2), gm, [-s * .54, 0, 0]);
    const rib = add(h, new THREE.TorusGeometry(.535, .018, 4, 8, Math.PI), cream, [-s * .54 + s * .015, 0, 0], [0, Math.PI / 2, 0]);
    rib.castShadow = false;
    return h;
  });

  // Neck and head: one big lens and one small, so it always looks curious
  const neck = group(body, [0, 1.02, .72], 'neck');
  add(neck, cyl(.17, .21, .1, 8), dark);
  add(neck, limb(.52, .15, .12), metal, [0, .02, 0], [-Math.PI / 2 + .1, 0, 0]);
  add(neck, cyl(.08, .08, .24, 8), teal, [0, .52, .05], [0, 0, Math.PI / 2]);
  const head = group(neck, [0, .62, .08], 'head');
  add(head, loft([[-.3, .5, .26, .07, .02], [-.2, .78, .42, .1, .02], [.16, .86, .46, .1], [.24, .78, .38, .08]]), cream, [0, .12, 0], [0, 0, 0], 'skull');
  add(head, loft([[-.04, .7, .05, .02], [0, .92, .07, .03], [.3, .94, .06, .03], [.36, .8, .04, .02]]), teal, [0, .37, .04], [.1, 0, 0], 'visor');
  const big = lens(head, .2, [-.19, .12, .27], dark, glow), small = lens(head, .115, [.23, .07, .26], dark, glow);
  add(head, box(.13, .035, .04, .01), sun, [.23, .25, .25]);
  const ears = [-1, 1].map(s => {
    const e = group(head, [s * .43, .16, -.08], 'ear');
    add(e, cyl(.08, .08, .07, 8), teal, [0, 0, 0], [0, 0, Math.PI / 2]);
    add(e, limb(s > 0 ? .46 : .3, .045, .02, .01), dark, [s * .03, 0, 0], [-1.9, 0, 0]);
    return e;
  });
  add(ears[1], new THREE.IcosahedronGeometry(.045, 0), glow, [.03, .44, -.15]);
  const bm = beam('#7ff5e4'), ray = cone(head, 2.6, .55, bm, [-.19, .12, .36]);

  // Wheels on rocker arms
  const wheels = [], rubber = mat('#2b2128', { rough: .95 });
  for (const s of [-1, 1]) {
    aim(add(root, limb(.86, .1, .08), metal, [0, 0, 0], [0, 0, 0], 'rocker'), V(s * .6, .74, .12), V(s * .62, .36, .88));
    aim(add(root, limb(.55, .1, .1), metal), V(s * .6, .74, .12), V(s * .61, .62, -.42));
    aim(add(root, limb(.52, .09, .08), metal), V(s * .61, .62, -.42), V(s * .62, .36, .02));
    aim(add(root, limb(.55, .09, .08), metal), V(s * .61, .62, -.42), V(s * .62, .36, -.9));
    add(root, cyl(.1, .1, .1, 8), teal, [s * .63, .74, .12], [0, 0, Math.PI / 2]);
    for (const z of [.92, 0, -.92]) {
      const w = group(root, [s * .8, .35, z], 'wheel');
      add(w, cyl(.31, .31, .26, 12), rubber, [0, 0, 0], [0, 0, Math.PI / 2]);
      add(w, cyl(.17, .2, .3, 6), cream, [0, 0, 0], [0, 0, Math.PI / 2]);
      add(w, cyl(.07, .07, .34, 6), teal, [0, 0, 0], [0, 0, Math.PI / 2]);
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2;
        add(w, box(.28, .06, .07, .015), rubber, [0, Math.cos(a) * .325, Math.sin(a) * .325], [a, 0, 0]);
      }
      wheels.push(w);
    }
  }

  // Working arms for digging, planting and lifting
  const arms = [-1, 1].map(s => {
    const sh = group(body, [s * .4, .72, .96], 'arm');
    add(sh, cyl(.085, .085, .14, 8), teal, [0, 0, 0], [0, 0, Math.PI / 2]);
    add(sh, limb(.42, .085, .07), cream);
    const el = group(sh, [0, 0, .42], 'forearm');
    add(el, cyl(.06, .06, .11, 8), dark, [0, 0, 0], [0, 0, Math.PI / 2]);
    add(el, limb(.32, .07, .055), metal);
    for (const f of [-1, 1]) add(el, loft([[0, .035, .05, .01], [.1, .04, .07, .01, 0], [.2, .02, .03, .008]]), sun, [f * .05, 0, .3], [0, f * .28, 0], 'finger');
    return { sh, el, s };
  });

  // Base kit: side panels that fold up into work decks, a mast with a dish, and stabiliser feet
  const decks = [-1, 1].map(s => {
    const h = group(body, [s * .57, 1.06, -.3], 'deck');
    add(h, box(.05, .34, 1.02, .02), cream, [s * .03, -.17, 0]);
    for (const z of [-.25, .25]) add(h, box(.02, .27, .44, .008), panelM, [s * .063, -.17, z]);
    const h2 = group(h, [s * .03, -.34, 0], 'deck_outer');
    add(h2, box(.035, .3, 1.0, .015), panelM, [-s * .045, .16, 0]);
    return { h, h2, s };
  });
  const mast = group(body, [0, 1.0, -.98], 'mast');
  add(mast, cyl(.06, .07, .5, 6), dark, [0, .1, 0]);
  const mid = add(mast, cyl(.042, .042, .9, 6), metal), top = group(mast, [0, .4, 0], 'mast_top');
  add(top, cyl(.026, .026, .8, 6), cream, [0, -.4, 0]);
  const dish = group(top, [0, .04, 0], 'dish');
  add(dish, new THREE.CylinderGeometry(.36, .07, .13, 8, 1, true), mat('#f6ecd8', { double: true }), [0, .07, 0]);
  add(dish, cyl(.015, .015, .24, 5), dark, [0, .12, 0]); add(dish, new THREE.IcosahedronGeometry(.04, 0), glow, [0, .25, 0]);

  const rest = new THREE.Quaternion(), e = new THREE.Euler();
  function update(t, s) {   // s: { go, scan, base, dist } each eased 0..1, dist in metres
    const { go, scan, base } = s, bob = Math.sin(t * 9) * .012 * go;
    body.position.y = bob + Math.sin(t * 1.6) * .006;
    body.rotation.x = Math.sin(t * 6.3) * .012 * go;
    for (const w of wheels) w.rotation.x = s.dist / .35;
    wheels.forEach((w, i) => w.position.y = .35 + Math.max(0, Math.sin(s.dist * 1.7 + i * 1.9)) * .035 * go);
    neck.rotation.x = lerp(.02, -.16, go) + scan * .22 - base * .1;
    const blink = t % 4.7 < .13 ? .12 : 1;
    big.iris.scale.set(1 + scan * .35, 1, (1 + scan * .35) * blink); small.iris.scale.z = blink;
    e.set(.05 + Math.sin(t * .9) * .04, (.3 + Math.sin(t * .55) * .28) * (1 - go), Math.sin(t * .7) * .07 + .05); rest.setFromEuler(e);
    gaze(head, root, ERIS.target, scan * .95, rest);
    ears.forEach((x, i) => x.rotation.x = Math.sin(t * 2.1 + i) * .1 - go * .35 + scan * .3);
    ray.visible = scan > .4; bm.uniforms.k.value = span(scan, .4, 1); ray.rotation.y = t;
    for (const a of arms) {
      const dig = base * Math.sin(t * 2.2 + a.s) * .12;
      a.sh.rotation.set(lerp(.75, .3, base) + dig, a.s * lerp(-.1, .3, base), 0);
      a.el.rotation.x = lerp(-1.7, .35, base) - dig * 2;
    }
    const open = span(base, .1, .7);
    for (const d of decks) { d.h.rotation.z = d.s * open * 1.62; d.h2.rotation.z = -d.s * span(base, .5, 1) * Math.PI * .98; }
    domes[0].rotation.z = open * 1.15; domes[1].rotation.z = -open * 1.15;
    sprouts.forEach((p, i) => { p.scale.setScalar(1 + span(base, .5, 1) * .5); p.rotation.z = Math.sin(t * 1.4 + i) * .05; });
    const up = span(base, .3, 1); mid.position.y = .1 + up * .62; top.position.y = .42 + up * 1.35;
    dish.scale.set(.45 + up * .75, 1, .45 + up * .75); dish.rotation.set(up * .6, t * .5 * up, 0);
  }
  return { root, update, eye: V(0, 1.7, 1.1), focus: 1.05, size: 2.0 };
};
