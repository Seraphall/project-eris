// Design 3: Stilt. A wading walker modelled on a shorebird, with solar wings.
ERIS.designs.stilt = function () {
  const { mat, beam, loft, box, cyl, limb, add, group, lens, aim, joint, gaze, cone, lerp, span } = ERIS, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const red = mat('#ee5a2b'), white = mat('#fbf6ea'), dark = mat('#2c3140', { rough: .75 }), metal = mat('#8a93a3', { metal: .4, rough: .4 }),
    glow = mat('#9dfbff', { glow: 1.1 }), cell = mat('#23507f', { metal: .35, rough: .3, double: true }), tip = mat('#ffd23f');
  const root = new THREE.Group(); root.name = 'ERIS_Stilt';
  const body = group(root, [0, 1.95, 0], 'body');
  // Deep-chested body tapering to a tail
  add(body, loft([[-1.0, .1, .08, .02, .16], [-.72, .34, .24, .07, .1], [-.3, .62, .5, .14, .03], [.18, .72, .62, .17], [.5, .56, .52, .15, .05], [.68, .28, .28, .08, .14]]), red, [0, 0, 0], [0, 0, 0], 'hull');
  add(body, loft([[-.6, .2, .1, .04, .06], [-.25, .46, .2, .08], [.2, .54, .24, .09, -.02], [.52, .34, .2, .07, .06]]), white, [0, -.22, 0], [0, 0, 0], 'belly');
  add(body, loft([[-.62, .12, .05, .02, -.04], [-.3, .3, .08, .03], [.2, .32, .08, .03, .03], [.4, .16, .05, .02, -.02]]), dark, [0, .29, 0], [0, 0, 0], 'spine');
  for (const z of [-.18, 0, .18]) add(body, box(.09, .03, .09, .01), glow, [0, .35, z]);
  const tail = group(body, [0, .16, -.92], 'tail');
  for (const a of [-.34, 0, .34]) add(tail, loft([[-.55, .1, .018, .006], [-.4, .19, .03, .01], [0, .07, .04, .01]]), a ? dark : white, [0, 0, 0], [.1, a, 0]);

  // Wings: four solar feathers a side, folded at rest, fanned out as a canopy at base
  const wings = [-1, 1].map(s => {
    const w = group(body, [s * .36, .2, .2], 'wing');
    add(w, cyl(.12, .14, .1, 8), dark, [0, 0, 0], [0, 0, Math.PI / 2]);
    const f = [0, 1, 2, 3].map(i => {
      const p = group(w, [s * .04, .0, 0], 'feather'), L = 1.3 - i * .1;
      add(p, loft([[0, .14, .03, .01], [.25, .34, .035, .012], [L - .16, .42, .03, .01], [L, .24, .02, .008]]), i % 2 ? white : red);
      add(p, loft([[.28, .24, .012, .004], [L - .2, .31, .012, .004]]), cell, [0, .024, 0]);
      add(p, loft([[L - .12, .33, .034, .012], [L + .03, .2, .024, .008]]), dark);
      return p;
    });
    return { w, f, s };
  });

  // Legs, solved every frame with two-bone IK; the joint bends backward like a bird's
  const L1 = .92, L2 = 1.02, back = V(0, 0, -1), fwd = V(0, .3, 1);
  const legs = [-1, 1].map(s => {
    add(body, cyl(.17, .15, .16, 8), dark, [s * .3, -.12, -.02], [0, 0, Math.PI / 2], 'hip');
    const a = add(root, loft([[0, .16, .2, .05], [.14, .19, .27, .06], [.55, .1, .12, .03], [L1, .07, .08, .02]]), red, [0, 0, 0], [0, 0, 0], 'thigh');
    const b = add(root, limb(L2, .065, .05, .015), dark, [0, 0, 0], [0, 0, 0], 'shin');
    const k = add(root, cyl(.075, .075, .13, 8), tip, [0, 0, 0], [0, 0, Math.PI / 2], 'knee');
    const f = group(root, [0, 0, 0], 'foot');
    add(f, cyl(.055, .075, .09, 6), dark, [0, .05, 0]);
    const toes = [-.5, 0, .5, Math.PI].map(r => {
      const p = group(f, [0, .03, 0], 'toe'); p.rotation.y = r;
      add(p, loft([[0, .06, .05, .012], [.24, .085, .035, .01], [.34, .03, .02, .006]]), r === Math.PI ? dark : tip).scale.z = r === Math.PI ? .6 : 1; return p;
    });
    return { s, a, b, k, f, toes };
  });

  // Neck (also IK, so the head can hold still while the body bobs) and head
  const N1 = .62, N2 = .66;
  const n1 = add(root, limb(N1, .17, .12), white, [0, 0, 0], [0, 0, 0], 'neck_lower'), n2 = add(root, limb(N2, .11, .085), white, [0, 0, 0], [0, 0, 0], 'neck_upper'),
    nk = add(root, cyl(.085, .085, .14, 8), dark, [0, 0, 0], [0, 0, Math.PI / 2]);
  const head = group(root, [0, 3, 1], 'head');
  add(head, loft([[-.24, .14, .12, .03, .02], [-.1, .3, .28, .08, .02], [.12, .3, .27, .08], [.27, .15, .13, .04, -.03]]), red, [0, .04, 0], [0, 0, 0], 'skull');
  add(head, loft([[.2, .13, .1, .03], [.45, .075, .06, .02, -.01], [.86, .022, .024, .006, -.04]]), dark, [0, .01, 0], [0, 0, 0], 'probe');
  add(head, loft([[.78, .034, .034, .01, -.032], [.9, .02, .02, .005, -.044]]), tip, [0, .01, 0]);
  const eyes = [-1, 1].map(s => { const l = lens(head, .105, [s * .155, .08, .06], white, glow); l.g.rotation.y = s * 1.18; return l; });
  const plume = [-.3, 0, .3].map((r, i) => { const p = group(head, [0, .15, -.16], 'crest'); p.rotation.set(0, Math.PI + r, 0); add(p, loft([[0, .035, .03, .008], [.3, .075, .02, .006, .06], [i === 1 ? .56 : .42, .02, .012, .003, .16]]), i === 1 ? tip : dark, [0, 0, 0], [-.45, 0, 0]); return p; });
  const bm = beam('#9dfbff'), ray = cone(head, 1.7, .42, bm, [0, -.03, .88]);

  const rest = new THREE.Quaternion(), e = new THREE.Euler(), X = V(0, 0, 0);
  const STRIDE = 1.5;
  function update(t, s) {
    const { go, scan, base } = s, crouch = span(base, 0, .5), ph = s.dist / STRIDE * Math.PI;
    body.position.set(Math.sin(ph) * .05 * go, lerp(1.95, 1.22, crouch) + Math.sin(t * 1.5) * .012 + Math.abs(Math.cos(ph)) * .06 * go - scan * .16, -scan * .1);
    body.rotation.set(lerp(-.1, .06, go) + scan * .2 + crouch * .08, 0, Math.sin(ph) * .035 * go);
    root.updateMatrixWorld();
    for (const l of legs) {
      const p = (((ph / Math.PI + (l.s > 0 ? 0 : 1)) % 2) + 2) % 2;        // 0..1 on the ground, 1..2 in the air
      const air = Math.max(0, p - 1), z = p < 1 ? lerp(STRIDE / 2, -STRIDE / 2, p) : lerp(-STRIDE / 2, STRIDE / 2, air * air * (3 - 2 * air));
      const up = Math.sin(air * Math.PI);
      const foot = V(l.s * lerp(.26, .42, crouch), up * .42 * go, z * go * .72 + (1 - go) * (l.s * .12 + .04)), ank = foot.clone().add(V(0, .08, 0));
      const hip = V(l.s * .32, -.12, -.02).applyEuler(body.rotation).add(body.position);
      const kn = joint(hip, ank, L1, L2, back);
      aim(l.a, hip, kn); aim(l.b, kn, ank); l.k.position.copy(kn);
      l.f.position.copy(foot); l.f.rotation.x = up * .7 * go;
      l.toes.forEach((q, i) => q.rotation.y = [-.5, 0, .5, Math.PI][i] * (i === 3 ? 1 : 1 - up * .8 * go));
    }
    // Head holds its place in space with a small forward snap each step
    const nb = V(0, .16, .6).applyEuler(body.rotation).add(body.position), snap = Math.sin(ph * 2) * .07 * go;
    const hp = V(Math.sin(t * .5) * .05, lerp(3.02, 2.2, crouch) + Math.sin(t * 1.1) * .015, .98 + snap).lerp(V(.62, 1.95, 1.36), scan);
    const lim = hp.clone().sub(nb); if (lim.length() > 1.24) hp.copy(nb).addScaledVector(lim.normalize(), 1.24);
    const j = joint(nb, hp, N1, N2, scan > .5 ? V(0, 1, .2) : fwd);
    const jr = joint(nb, hp, N1, N2, fwd).lerp(joint(nb, hp, N1, N2, V(0, 1, .2)), scan);
    aim(n1, nb, jr); aim(n2, jr, hp); nk.position.copy(jr); head.position.copy(hp);
    e.set(.12 + Math.sin(t * .8) * .05, (.3 + Math.sin(t * .6) * .4) * (1 - go), Math.sin(t * .43) * .1); rest.setFromEuler(e);
    gaze(head, root, ERIS.target, scan * .97, rest);
    const blink = t % 3.9 < .12 ? .1 : 1; eyes.forEach(l => l.iris.scale.set(1 + scan * .3, 1, blink * (1 + scan * .3)));
    plume.forEach((p, i) => { p.rotation.y = Math.PI + (i - 1) * lerp(.2, .62, Math.max(scan, base)); p.rotation.x = Math.sin(t * 2 + i) * .05 - scan * .35; });
    tail.rotation.set(Math.sin(t * 1.3) * .06 + scan * .25, Math.sin(ph) * .12 * go, 0);
    const fan = span(base, .3, 1);
    for (const { w, f, s: q } of wings) {
      w.rotation.set(0, 0, q * fan * .2);
      f.forEach((p, i) => {
        // Direction of each feather around the hinge: backward (pi) when folded, fanned when open
        const yaw = lerp(Math.PI - .02 * i, .55 + i * .68, fan);
        p.rotation.set(0, q * yaw, 0, 'YXZ');
        p.rotation.x = lerp(.02 + i * .05, -.08, fan) + Math.sin(t * 1.2 + i * .3) * .015;
        p.rotation.z = q * lerp(1.4, 0, fan);
        p.position.y = lerp(.04 - i * .085, .03 * i, fan);
        p.scale.setScalar(1 + fan * .22);
      });
    }
    ray.visible = scan > .5; bm.uniforms.k.value = span(scan, .5, 1); ray.rotation.y = t;
  }
  return { root, update, eye: V(.6, 2, 1.8), focus: 1.82, size: 2.6 };
};
