// ERIS, modelled from Koji's concept art (see reference/). About 1.6 m tall, plus ears.
// The left hand folds away and becomes the scanner.
ERIS.designs.eris = function () {
  const { mat, beam, shader, box, cyl, add, group, joint, cone, lerp, span } = ERIS, V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
  // One material per recolourable part. The names are the keys used in skins.js.
  const part = (name, o) => { const m = mat(ERIS.skins.silver[name], { ...o, part: name, ...(['Shell', 'Accent', 'Hands'].includes(name) && { worn: true }) }); m.name = name; return m; };
  const suit = part('Shell', { rough: .28, metal: .1, rim: .2 }), silver = suit, deep = part('Accent', { rough: .35, metal: .25 }), steel = deep, under = part('Joints', { rough: .85, rim: .3 }),
    white = part('Hands', { rough: .3, metal: .1, rim: .2 }), cuffM = part('Hands', { rough: .3, metal: .1, rim: .2, double: true }), grey = mat('#8d95a1', { rough: .45, metal: .25 }), glow = part('Eyes', { glow: 1.1 });
  const root = new THREE.Group(); root.name = 'ERIS';

  // Rounded plate: stacked ellipses along y. Ring: [y, rx, rz, zOffset, wave(angle) => dy]. Angle 0 faces +z.
  function shell(rings, n = 12, along) {
    const R = rings.map(([y, rx, rz, oz = 0, w]) => [...Array(n)].map((_, j) => { const a = j / n * PI * 2; return [Math.sin(a) * rx, y + (w ? w(a) : 0), oz + Math.cos(a) * rz]; }));
    const v = [], tri = (...p) => p.forEach(q => along ? v.push(-q[0], q[2], q[1]) : v.push(...q));
    for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n; tri(R[i][j], R[i][k], R[i + 1][k]); tri(R[i][j], R[i + 1][k], R[i + 1][j]); }
    const mid = r => [0, 1, 2].map(i => r.reduce((s, p) => s + p[i], 0) / n), b = mid(R[0]), t = mid(R.at(-1));
    for (let j = 0; j < n; j++) { const k = (j + 1) % n; tri(b, R[0][k], R[0][j]); tri(t, R.at(-1)[j], R.at(-1)[k]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
  }
  const ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);

  // --- Torso: chest plate, waist band and pelvis, with dark seams showing the undersuit between them
  const pelvis = group(root, [0, .6, 0], 'pelvis'), P = y => y - .6;
  const vee = a => -.045 * Math.max(0, Math.cos(a)) ** 3 + .012 * Math.cos(2 * a + PI);
  add(pelvis, shell([[P(.5), .04, .05], [P(.55), .1, .085], [P(.62), .125, .098], [P(.72), .1, .082]]), under);
  add(pelvis, shell([[P(.487), .03, .045, .005], [P(.525), .075, .082, .005], [P(.575), .118, .1], [P(.63), .142, .108], [P(.685), .124, .098, 0, vee], [P(.69), .108, .085, 0, vee]], 14), suit, [0, 0, 0], [0, 0, 0], 'pelvis_plate');
  const chest = group(pelvis, [0, P(.74), 0], 'chest'), C = y => y - .74;
  add(chest, shell([[C(.68), .09, .075], [C(.76), .1, .083], [C(.86), .112, .092], [C(1.0), .1, .078], [C(1.045), .05, .05]]), under);
  add(chest, shell([[C(.7), .1, .08, 0, vee], [C(.706), .117, .094, 0, vee], [C(.76), .113, .094, 0, a => -.012 * Math.cos(a)], [C(.79), .117, .097, 0, a => -.018 * Math.cos(a)], [C(.794), .1, .08, 0, a => -.018 * Math.cos(a)]], 14), deep, [0, 0, 0], [0, 0, 0], 'waist_plate');
  add(chest, shell([[C(.808), .105, .085, 0, a => -.018 * Math.cos(a)], [C(.813), .125, .104, .002, a => -.018 * Math.cos(a)], [C(.875), .143, .12, .004], [C(.945), .148, .116], [C(.995), .125, .094, -.004], [C(1.03), .072, .064, -.008], [C(1.034), .055, .05, -.008]], 14), suit, [0, 0, 0], [0, 0, 0], 'chest_plate');
  const sockets = [-1, 1].map(s => add(chest, ball(.054), under, [s * .148, C(.965), -.004]));

  // --- Head: tapered jaw under a round skull, blank mask, crown cap, ear pods and moving ears
  const neck = group(chest, [0, C(1.012), -.012], 'neck');
  add(neck, cyl(.043, .05, .12, 10), under, [0, .035, 0]);
  add(neck, cyl(.054, .058, .022, 10), deep, [0, .012, 0]);
  const head = group(neck, [0, .09, 0], 'head');
  // Skull profile by height: [y, half width, front z, back z]
  const prof = [[-.03, .06, .11, .05], [0, .085, .14, .02], [.06, .115, .163, -.05], [.13, .148, .176, -.12], [.2, .172, .18, -.17], [.28, .186, .172, -.195], [.35, .18, .15, -.187], [.41, .153, .108, -.158], [.455, .102, .05, -.108], [.476, .035, -.01, -.05]];
  add(head, shell(prof.map(([y, w, f, b]) => [y, w, (f - b) / 2, (f + b) / 2]), 16), silver, [0, 0, 0], [0, 0, 0], 'skull');
  add(head, shell([[-.066, .04, .034, .118], [-.05, .046, .04, .118], [-.02, .062, .054, .11], [.03, .092, .075, .09]], 8), steel, [0, 0, 0], [0, 0, 0], 'chin');
  // Visor: egg-shaped screen, wide at the brow and narrow at the chin. [y, half width, front z]
  const VISOR = [[0, .056, .163], [.012, .072, .17], [.045, .091, .184], [.09, .111, .198], [.14, .131, .209], [.19, .149, .215], [.24, .162, .216], [.29, .168, .211], [.335, .163, .2], [.375, .146, .183], [.408, .117, .162], [.43, .083, .144], [.443, .04, .131]];
  function plate(grow, lift, m, name) {
    const cols = 12, v = [], rows = VISOR.map(([y, w, z], i) => [...Array(cols + 1)].map((_, j) => { const x = (j / cols * 2 - 1) * (w + grow); return [x, y + (i === 0 ? -grow : i === VISOR.length - 1 ? grow : (y - .2) * grow * 2.5), z - x * x * 4.3 + lift]; }));
    const quad = (a, b, c, d) => v.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < cols; j++) quad(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]);
    const rim = [...rows[0], ...rows.slice(1).map(r => r[cols]), ...[...rows.at(-1)].reverse().slice(1), ...rows.slice(1, -1).reverse().map(r => r[0])];
    rim.forEach((p, i) => { const q = rim[(i + 1) % rim.length], back = o => [o[0] * .96, o[1], o[2] - .045]; quad(back(p), back(q), q, p); });
    const g = new THREE.BufferGeometry(), uv = []; for (let i = 0; i < v.length; i += 3) uv.push(.5 + v[i] / (W / S), v[i + 1] / (H / S));
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    return add(head, g, m, [0, 0, 0], [0, 0, 0], name);
  }
  const { FACES, draw, W, H, S } = ERIS.faces, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const screenM = mat('#202124', { rough: .5, metal: .05, rim: .12, visor: 1 }); screenM.name = 'Screen'; screenM.emissive.set('#ffffff'); screenM.emissiveIntensity = .95; screenM.emissiveMap = tex;
  plate(.008, .003, under, 'visor_seal'); plate(0, .013, screenM, 'visor');
  for (const s of [-1, 1]) {
    // Teardrop pods reach from the jaw up toward the ears
    const pod = group(head, [s * .15, .098, -.012], 'ear_pod'); pod.rotation.set(-.78, 0, s * .16);
    add(pod, shell([[-.135, .012, .02], [-.115, .026, .044], [-.05, .042, .072], [.02, .046, .08], [.08, .04, .068], [.118, .022, .036]], 10), silver);
    add(pod, cyl(.021, .025, .012, 10), steel, [s * .043, .045, 0], [0, 0, s * -PI / 2]);
    add(head, cyl(.05, .055, .05, 10), under, [s * .165, .3, -.095], [0, 0, PI / 2], 'ear_mount');
  }
  // Ears are rigid plates on a hinge. They only turn at the base, never bend. Rows: [distance along the ear, half length, half width]
  const plates = rows => {      // six-sided, with flat faces and bevelled edges
    const v = [], R = rows.map(([y, l, w]) => [[0, l], [w, l * .5], [w, -l * .5], [0, -l], [-w, -l * .5], [-w, l * .5]].map(([x, z]) => [x, y, z])), tri = (...p) => p.forEach(q => v.push(...q));
    for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < 6; j++) { const k = (j + 1) % 6; tri(R[i][j], R[i][k], R[i + 1][k]); tri(R[i][j], R[i + 1][k], R[i + 1][j]); }
    for (let j = 1; j < 5; j++) { tri(R[0][0], R[0][j + 1], R[0][j]); tri(R.at(-1)[0], R.at(-1)[j], R.at(-1)[j + 1]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
  };
  const ears = [-1, 1].map(s => {
    const turn = group(head, [s * .196, .315, -.09]), m = group(turn, [0, 0, 0], s > 0 ? 'ear_left' : 'ear_right'); turn.rotation.y = s * -.5; turn.scale.set(.88, .82, .82);
    add(m, plates([[-.05, .04, .016], [-.03, .068, .028], [.006, .082, .031]]), silver);                                            // collar
    add(m, plates([[0, .068, .021], [.022, .074, .021]]), under);                                                                    // dark joint line
    add(m, plates([[.016, .088, .032], [.085, .098, .034], [.17, .08, .029], [.26, .045, .019], [.345, .006, .005]]), silver);       // blade
    add(m, plates([[.045, .044, .037], [.09, .05, .0385], [.165, .041, .034], [.232, .019, .0265]]), deep);                          // raised panel on both faces
    add(m, cyl(.03, .03, .078, 10), steel, [0, -.012, 0], [0, 0, PI / 2]);                                                           // hinge
    return { m, s };
  });
  function poseEar({ m, s }, lift, back) { m.rotation.set(-lerp(1.32, .12, lift) - back * .35, 0, -s * (.04 + .09 * lift)); }

  // --- Limbs, all placed by two-bone IK. Geometry runs along +z with +y toward the bend.
  const L = { arm: .2, fore: .175, thigh: .275, shin: .325 };
  const wave = k => a => k * Math.sin(a * 2 + .6);
  const arms = [-1, 1].map(s => ({ s,
    up: add(root, shell([[-.03, .03, .032], [-.014, .055, .058], [.04, .068, .07], [.1, .06, .061], [.165, .048, .048, 0, wave(.008)], [.17, .03, .03, 0, wave(.008)]], 10, 1), suit, [0, 0, 0], [0, 0, 0], 'upper_arm'),
    el: add(root, ball(.037), under, [0, 0, 0], [0, 0, 0], 'elbow'), disc: add(root, cyl(.027, .031, .088, 8), deep, [0, 0, 0], [0, 0, 0], 'elbow_disc'),
    fo: add(root, shell([[.02, .03, .03, 0, wave(.007)], [.025, .042, .043, 0, wave(.007)], [.075, .042, .042]], 10, 1), suit, [0, 0, 0], [0, 0, 0], 'forearm'),
    cuff: group(root, [0, 0, 0], 'cuff'), hand: group(root, [0, 0, 0], s > 0 ? 'hand_scanner' : 'hand') }));
  const legs = [-1, 1].map(s => ({ s,
    th: add(root, shell([[-.065, .03, .034], [-.045, .064, .07], [0, .084, .09], [.07, .085, .09], [.16, .076, .08], [.225, .068, .071, 0, wave(.02)], [.232, .054, .056, 0, wave(.02)]], 12, 1), suit, [0, 0, 0], [0, 0, 0], 'thigh'),
    kn: add(root, ball(.059), under, [0, 0, 0], [0, 0, 0], 'knee'),
    sh: add(root, shell([[-.032, .054, .056, 0, wave(.02)], [-.026, .066, .069, 0, wave(.02)], [.06, .064, .068, -.004], [.16, .048, .052, -.006], [.27, .026, .029, -.002], [.318, .014, .017], [.328, .004, .005]], 12, 1), suit, [0, 0, 0], [0, 0, 0], 'shin') }));

  // Hands: white cuff, half-sphere palm, two fingers and a thumb
  function digit(parent, len, r) {
    const a = group(parent, [0, 0, 0], 'digit'), l1 = len * .46, l2 = len * .54;
    add(a, ball(r * .95, 0), under);
    add(a, shell([[.004, r * .8, r * .8], [.012, r, r], [l1 - .004, r * .86, r * .86]], 6, 1), white);
    const b = group(a, [0, 0, l1], 'tip'); add(b, ball(r * .72, 0), under);
    add(b, shell([[.002, r * .7, r * .7], [.01, r * .86, r * .86], [l2 * .6, r * .62, r * .62], [l2, r * .14, r * .14]], 6, 1), white);
    return { a, b };
  }
  for (const m of arms) {
    m.plates = [0, 1, 2].map(i => {      // the cuff is three plates, so the scanner arm can open
      const g = group(m.cuff, [0, 0, 0], 'cuff_plate'), n = 4, arc = PI * 2 / 3 * .97, v = [];
      const ring = (z, r) => [...Array(n + 1)].map((_, j) => { const t = i * PI * 2 / 3 + j / n * arc + PI / 6; return [Math.cos(t) * r, Math.sin(t) * r, z]; });
      const R = [ring(.08, .034), ring(.084, .045), ring(.12, .045), ring(.158, .039), ring(.16, .031)];
      for (let q = 0; q < 4; q++) for (let j = 0; j < n; j++) v.push(...R[q][j], ...R[q][j + 1], ...R[q + 1][j + 1], ...R[q][j], ...R[q + 1][j + 1], ...R[q + 1][j]);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals(); add(g, geo, cuffM);
      return { g, t: i * PI * 2 / 3 + arc / 2 + PI / 6 };
    });
    add(m.cuff, cyl(.033, .033, .09, 8), under, [0, 0, .11], [PI / 2, 0, 0]);
    m.palm = group(m.hand, [0, 0, 0], 'palm');
    add(m.palm, ball(.03), under);
    add(m.palm, shell([[.012, .03, .026], [.02, .04, .033], [.042, .043, .034], [.064, .034, .027], [.074, .016, .014]], 9, 1), white);
    m.f = [digit(m.hand, .118, .0145), digit(m.hand, .11, .0145), digit(m.hand, .085, .0145)];
  }
  // Scanner: barrel, spinning collar, lens and a small readout above the wrist
  const arm = arms[1], gun = group(arm.hand, [0, 0, 0], 'scanner');
  add(gun, cyl(.036, .03, .07, 10), under, [0, 0, .015], [PI / 2, 0, 0]);
  const collar = group(gun, [0, 0, .052], 'collar');
  add(collar, cyl(.049, .045, .03, 10), white, [0, 0, 0], [PI / 2, 0, 0]);
  for (let i = 0; i < 3; i++) add(collar, box(.016, .012, .034, .003), glow, [Math.cos(i * 2.094) * .047, Math.sin(i * 2.094) * .047, 0], [0, 0, i * 2.094 + PI / 2]);
  add(gun, cyl(.034, .038, .02, 10), grey, [0, 0, .075], [PI / 2, 0, 0]);
  const iris = add(gun, new THREE.SphereGeometry(.029, 10, 4, 0, PI * 2, 0, PI / 2), glow, [0, 0, .082], [PI / 2, 0, 0], 'lens');
  const bm = beam('#8dffd8'), ray = cone(gun, 1.0, .3, bm, [0, 0, .11]);
  const holo = shader('varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', `varying vec2 u;uniform vec3 c;uniform float uTime,k;
    float leaf(vec2 p){p.x=abs(p.x);return smoothstep(.02,-.01,length(p-vec2(-.2,0.))-.32);}
    void main(){vec2 p=(u-.5)*vec2(1.4,1.);float e=step(.46,max(abs(u.x-.5),abs(u.y-.5)));float l=leaf(p+vec2(.32,0.));float v=l*(1.-smoothstep(.012,.02,abs(p.x+.32)));
      float bars=step(.0,p.x)*step(p.x,.12+.5*fract(sin(floor(u.y*7.)*12.9)*43.)*min(1.,fract(uTime*.25)*3.))*step(.35,fract(u.y*7.))*step(.14,u.y)*step(u.y,.86);
      float a=(.16+e*.7+(l-v)*.6+bars*.7)*(.85+.15*sin(u.y*90.+uTime*8.));gl_FragColor=vec4(mix(c,vec3(1.),.15),a*k);
      #include <colorspace_fragment>
    }`, { k: { value: 0 }, c: { value: new THREE.Color('#80c0ff') } }, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const screen = add(root, new THREE.PlaneGeometry(.2, .14), holo, [0, 0, 0], [0, 0, 0], 'readout');
  // A rock to rest a foot on in the pointing pose
  const rock = add(root, new THREE.DodecahedronGeometry(.15, 0), mat('#7e8f84', { rough: .95 }), [-.15, -.2, .2], [.4, .3, 0], 'rock');

  // Floating symbols that face the camera, beside the head as in the art
  const navy = mat('#164f7d', { rough: .5, glow: .25 }), pink = mat('#eaa0b7', { rough: .5, glow: .3 }), hot = mat('#f04848', { glow: .5 }), plain = mat('#ffffff', { glow: .4 });
  const fx = group(root, [0, 0, 0], 'symbols'), FX = { hearts: group(fx), bangs: group(fx), dots: group(fx), anger: group(head) };
  const ext = (sh, d) => { const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: d * .4, bevelSize: d * .4, bevelSegments: 1, curveSegments: 5 }); g.translate(0, 0, -d / 2); return g; };
  const hs = new THREE.Shape(); hs.moveTo(0, -.05); hs.bezierCurveTo(-.03, -.025, -.058, 0, -.055, .025); hs.bezierCurveTo(-.05, .055, -.012, .055, 0, .025); hs.bezierCurveTo(.012, .055, .05, .055, .055, .025); hs.bezierCurveTo(.058, 0, .03, -.025, 0, -.05);
  const hg = ext(hs, .016); [[0, 0, 1, .25], [.075, .085, .42, -.25], [-.035, -.09, .62, .7]].forEach(([x, y, k, r]) => { const m = add(FX.hearts, hg, pink, [x, y, 0], [0, 0, r]); m.scale.setScalar(k); });
  const bang = (h, w) => { const q = new THREE.Shape(); q.moveTo(-w * .42, 0); q.lineTo(w * .42, 0); q.lineTo(w, h); q.lineTo(-w, h); return ext(q, .014); };
  [[.03, .01, .15, .021, .5], [-.045, -.065, .1, .014, .82]].forEach(([x, y, h, w, r]) => { const g = group(FX.bangs, [x, y, 0]); g.rotation.z = r; add(g, bang(h, w), navy, [0, .03, 0]); add(g, ball(w * .85), navy); });
  for (let i = 0; i < 3; i++) add(FX.dots, ball(.015), navy, [i * .043 - .02, i * .02, 0]);
  const vein = (o, w) => { const q = new THREE.Shape(); q.moveTo(o, .05); q.lineTo(o, o); q.lineTo(.05, o); q.lineTo(.05, o + w); q.lineTo(o + w, o + w); q.lineTo(o + w, .05); return q; };
  const VEIN = [[.1, .392, .178, .5], [-.128, .374, .158, -.4]], vg = group(FX.anger);      // one mark that pops between the two temples
  {
    for (let i = 0; i < 4; i++) { add(vg, ext(vein(.007, .02), .004), plain, [0, 0, 0], [0, 0, i * PI / 2]); add(vg, ext(vein(.012, .01), .006), hot, [0, 0, .005], [0, 0, i * PI / 2]); } }
  for (const g of Object.values(FX)) { g.visible = false; g.traverse(o => o.castShadow = false); }

  // --- Poses in robot space. Index 0 is the right side (-x), 1 the left (+x).
  // hand: wrist position; elbow, knee: bend direction; dir, back: where the hand points and where its back faces; curl: [index, other finger, thumb]
  const base = {
    hip: [0, .62, 0], tilt: [0, 0, 0], bend: [0, 0, 0], look: [.04, 0, 0], ear: [0, .06], rock: [0],
    hand: [[-.3, .665, .05], [.3, .665, .05]], elbow: [[-.6, 0, -1], [.6, 0, -1]], dir: [[-.22, -1, .12], [.22, -1, .12]], back: [[-1, 0, .1], [1, 0, .1]],
    curl: [[.18, .3, .1], [.18, .3, .1]], foot: [[-.1, 0, -.035], [.105, 0, .04]], knee: [[-.12, 0, 1], [.12, 0, 1]],
  };
  const hipHand = s => ({ hand: [s * .196, .715, .0], elbow: [s, -.05, -.45], dir: [-s * .3, -.5, .8], back: [s * .9, .3, .3], curl: [.7, .8, .3] });
  const pr = hipHand(-1), pl = hipHand(1);
  const POSES = {
    rest: {}, go: {},
    proud: { hip: [0, .612, 0], bend: [-.1, 0, 0], look: [-.1, .12, 0], ear: [0, .1], hand: [pr.hand, pl.hand], elbow: [pr.elbow, pl.elbow], dir: [pr.dir, pl.dir], back: [pr.back, pl.back], curl: [pr.curl, pl.curl], foot: [[-.2, 0, 0], [.2, 0, 0]], knee: [[-.4, 0, 1], [.4, 0, 1]] },
    point: { hip: [.03, .605, -.02], tilt: [0, -.12, 0], bend: [-.08, -.1, 0], look: [-.04, -.25, 0], ear: [0, .1], rock: [1], hand: [[-.34, 1.03, .3], pl.hand], elbow: [[-.4, -1, 0], pl.elbow], dir: [[-.45, .16, .9], pl.dir], back: [[-.2, 1, .1], pl.back], curl: [[0, 1.45, .75], pl.curl], foot: [[-.17, .215, .2], [.17, 0, -.06]], knee: [[-.35, .5, 1], [.2, 0, 1]] },
    sit: { hip: [0, .13, -.06], tilt: [-.12, 0, 0], bend: [.42, 0, 0], look: [.42, .1, .06], ear: [0, .75], hand: [[-.07, .2, .2], [.08, .2, .21]], elbow: [[-1, -.1, -.2], [1, -.1, -.2]], dir: [[.5, -.6, .6], [-.5, -.6, .6]], back: [[-.5, .5, .7], [.5, .5, .7]], curl: [[.6, .6, .3], [.6, .6, .3]], foot: [[.13, .035, .2], [-.13, .035, .3]], knee: [[-1, .55, .5], [1, .55, .5]] },
    reach: { hip: [0, .27, -.1], tilt: [.12, -.1, 0], bend: [.3, -.08, 0], look: [.1, -.05, .05], ear: [0, 0], hand: [[-.17, .5, .4], [.18, .33, .2]], elbow: [[-.7, -.6, -.2], [1, .1, -.4]], dir: [[.05, -.3, 1], [-.35, -.55, .7]], back: [[-.1, 1, .25], [.3, .8, .5]], curl: [[.4, .55, .2], [.4, .5, .2]], foot: [[-.12, 0, .08], [.14, 0, -.02]], knee: [[-.35, .6, 1], [.4, .3, 1]] },
    scan: { hip: [0, .565, -.03], tilt: [.04, .22, 0], bend: [.1, .12, 0], look: [.2, .28, .06], ear: [0, -.1], hand: [[-.27, .7, .1], [.33, .845, .24]], elbow: [[-.8, 0, -1], [.7, -1, -.3]], dir: [[-.1, -1, .3], [.44, -.32, .85]], back: [[-1, 0, .2], [.1, 1, .4]], foot: [[-.13, 0, -.12], [.13, 0, .1]], curl: [[.5, .6, .3], [.1, .1, .1]] },
    // Meeting animals in the game: palm up to offer something, palm down to pet
    offer: { hip: [0, .58, -.02], tilt: [.06, -.1, 0], bend: [.12, -.08, 0], look: [.12, -.04, .06], ear: [0, .1], hand: [[-.17, .88, .32], [.27, .68, .06]], elbow: [[-.6, -.8, -.2], [.6, 0, -1]], dir: [[.05, .05, 1], [.22, -1, .12]], back: [[-.1, -1, .1], [1, 0, .1]], curl: [[.15, .2, .1], [.2, .3, .1]], foot: [[-.12, 0, .06], [.12, 0, -.08]], knee: [[-.2, .2, 1], [.2, .1, 1]] },
    pet: { hip: [0, .58, -.02], tilt: [.06, -.1, 0], bend: [.12, -.08, 0], look: [.12, -.04, .1], ear: [0, .1], hand: [[-.16, 1, .32], [.27, .68, .06]], elbow: [[-.7, -.7, -.2], [.6, 0, -1]], dir: [[.05, -.2, 1], [.22, -1, .12]], back: [[-.1, 1, .25], [1, 0, .1]], curl: [[.3, .4, .15], [.2, .3, .1]], foot: [[-.12, 0, .06], [.12, 0, -.08]], knee: [[-.2, .2, 1], [.2, .1, 1]] },
    // In-game movement
    run: { bend: [.1, 0, 0], look: [-.1, 0, 0], ear: [0, .2], curl: [[.9, 1, .5], [.9, 1, .5]] },     // the arms are swung from the shoulder in update()
    jump: { bend: [.04, 0, 0], look: [-.12, 0, 0], ear: [0, -.1], hand: [[-.25, .83, .2], [.25, .83, .2]], elbow: [[-.45, -.35, -1], [.45, -.35, -1]], dir: [[.12, -.15, 1], [-.12, -.15, 1]], back: [[-1, .25, 0], [1, .25, 0]], curl: [[.7, .8, .4], [.7, .8, .4]], foot: [[-.1, .2, -.2], [.105, .27, .14]] },
    // Ledges: the game pins the wrists to the edge with `grip`
    hang: { hip: [0, .66, .02], bend: [-.04, 0, 0], look: [-.2, 0, 0], ear: [0, .1], hand: [[-.17, 1.24, .2], [.17, 1.24, .2]], elbow: [[-.8, -1, -.3], [.8, -1, -.3]], dir: [[.1, -.12, 1], [-.1, -.12, 1]], back: [[0, 1, .1], [0, 1, .1]], curl: [[.5, .55, .2], [.5, .55, .2]], foot: [[-.09, .04, .02], [.1, .13, .06]], knee: [[-.5, 0, 1], [.5, 0, 1]] },
    wall: { hip: [0, .59, -.03], tilt: [.06, 0, 0], bend: [.05, 0, 0], look: [-.24, 0, 0], ear: [0, .15], hand: [[-.2, 1.12, .2], [.2, 1.12, .2]], elbow: [[-1, -.75, -.35], [1, -.75, -.35]], dir: [[.06, .35, 1], [-.06, .35, 1]], back: [[0, 1, -.3], [0, 1, -.3]], curl: [[.6, .65, .3], [.6, .65, .3]], foot: [[-.15, .18, .22], [.15, .18, .22]], knee: [[-.75, .1, .6], [.75, .1, .6]] },
    climb: { hip: [0, .6, -.02], tilt: [.2, 0, 0], bend: [.3, 0, 0], look: [-.2, 0, 0], ear: [0, .4], hand: [[-.22, .5, .16], [.22, .5, .16]], elbow: [[-1, .3, -.8], [1, .3, -.8]], dir: [[.1, -.12, 1], [-.1, -.12, 1]], back: [[0, 1, .1], [0, 1, .1]], curl: [[.3, .35, .15], [.3, .35, .15]], foot: [[-.13, .3, .06], [.1, .02, -.12]], knee: [[-.9, .3, .7], [.35, 0, 1]] },
    // Hanging under the glider: leaning forward, arms out along the wings, feet trailing
    swim: { hip: [0, .62, -.02], tilt: [.42, 0, 0], bend: [.1, 0, 0], look: [-.4, 0, 0], ear: [0, .4], hand: [[-.36, .72, .3], [.36, .72, .3]], elbow: [[-1, -.5, -.3], [1, -.5, -.3]], dir: [[-.5, -.1, .85], [.5, -.1, .85]], back: [[0, 1, .1], [0, 1, .1]], curl: [[.1, .15, .1], [.1, .15, .1]], foot: [[-.09, .14, -.34], [.09, .24, -.22]], knee: [[-.2, 0, 1], [.2, 0, 1]] },
    glide: { hip: [0, .62, -.04], tilt: [.32, 0, 0], bend: [.12, 0, 0], look: [-.5, 0, 0], ear: [0, .5], hand: [[-.42, .98, .06], [.42, .98, .06]], elbow: [[-.3, -1, -.4], [.3, -1, -.4]], dir: [[-.95, .1, .3], [.95, .1, .3]], back: [[0, 1, .1], [0, 1, .1]], curl: [[.4, .5, .25], [.4, .5, .25]], foot: [[-.1, .16, -.3], [.1, .1, -.34]], knee: [[-.25, 0, 1], [.25, 0, 1]] },
    fall: { bend: [.09, 0, 0], look: [.14, 0, 0], ear: [0, -.25], hand: [[-.275, .72, .1], [.275, .72, .1]], elbow: [[-.55, -.1, -1], [.55, -.1, -1]], dir: [[-.12, -.75, .6], [.12, -.75, .6]], back: [[-1, .1, .1], [1, .1, .1]], curl: [[.35, .45, .2], [.35, .45, .2]], foot: [[-.12, .09, -.08], [.125, .05, .1]] },
  };
  POSES.show = { ...POSES.point, hip: [.01, .615, -.01], rock: [0], foot: base.foot, knee: base.knee };       // pointing with both feet down, where no rock can come out of the ground
  const full = Object.fromEntries(Object.entries(POSES).map(([k, p]) => [k, { ...base, ...p }]));
  const copy = p => Array.isArray(p) ? p.map(copy) : p, now = Object.fromEntries(Object.entries(base).map(([k, v]) => [k, copy(v)]));
  const ease = (a, b, f) => { for (let i = 0; i < b.length; i++) Array.isArray(b[i]) ? ease(a[i], b[i], f) : a[i] += (b[i] - a[i]) * f; };

  const X = V(0, 0, 0), Y = V(0, 0, 0), Z = V(0, 0, 0), M = new THREE.Matrix4();
  function face(o, dir, up) { Z.copy(dir).normalize(); X.crossVectors(up, Z).normalize(); Y.crossVectors(Z, X); o.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); }
  const place = (o, a, b, pole) => { o.position.copy(a); face(o, Y.subVectors(b, a).clone(), pole); };
  const v3 = a => V(a[0], a[1], a[2]), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), E = new THREE.Euler();
  const rel = new THREE.Matrix4(), out = (o, p) => { rel.identity(); for (let n = o; n !== root; n = n.parent) { n.updateMatrix(); rel.premultiply(n.matrix); } return p.applyMatrix4(rel); };
  const AUTO = { rest: 'neutral', go: 'happy', scan: 'neutral', reach: 'love', point: 'alert', show: 'alert', offer: 'happy', pet: 'love', proud: 'happy', sit: 'speechless', run: 'happy', jump: 'happy', fall: 'neutral', glide: 'happy', swim: 'happy', hang: 'surprised', wall: 'neutral', climb: 'neutral' };
  const AIR = ['jump', 'fall', 'glide', 'swim', 'hang', 'wall', 'climb', 'sit'], AIM = -.32;       // AIM: how far the scan pose points down by itself
  // Recolouring: every part fades to its new colour. Works with any object shaped like the entries in skins.js.
  let skin = ERIS.skins.silver, fade = 1;
  const tint = {}; for (const [n, ms] of Object.entries({ Shell: [suit], Accent: [deep], Hands: [white, cuffM], Joints: [under], Eyes: [glow] })) tint[n] = ms.map(m => m.color).concat(n === 'Eyes' ? [glow.emissive, bm.uniforms.c.value, holo.uniforms.c.value] : []);
  const goal = new THREE.Color();
  function setSkin(v) { skin = typeof v === 'string' ? ERIS.skins[v] : v; fade = 0; drawn = ''; }
  const clampTo = (v, m) => Math.min(m, Math.max(-m, v));
  let mood = null, since = 9, drawn = '', faced = 0, spin = 0, shuffle = 0, pitch = -.32, roll = 0, nod = 0, tr = 0, dark = false, twitch = 0;
  // Gait. Walking always has a foot down. Running keeps each foot down for a shorter part of the cycle, so both leave the ground.
  const STEP = .62, reachOf = run => lerp(STEP, .66, run), down = run => lerp(1, .6, run);
  const pace = run => STEP * down(run) / reachOf(run);     // multiply distance travelled by this before adding it to `dist`, so feet don't slide
  const turn = (t, n) => (t % n + n) % n;       // how far into a round of n seconds, also before 0, where the film before a new game runs
  function update(t, s) {     // s: { act, go, dist, dt, face, view }; `pose` is laid over what `act` stands for, with any of the keys of `base`, `steady` 0..1 keeps the arms from swinging with the steps, `shut` closes the eyes, `off` turns the screen black, `tool` brings the scanner out without its beam, and `aim` is how far up it points, in radians (see game/src/moves.js); `face` is an expression or empty for automatic, `view` is the camera position; without dt the pose snaps into place. In the game: `run` 0..1 blends the gait, `crouch` is metres the hips drop, `ground(x, z)` is the ground height in robot space, `rate` is how fast poses change, `swap` is the seconds the scanner takes to come out, `beam` is its length in metres, `grip` is { at: [right, left], k, feet, step, wall, sway, up, side, leap }: it holds the wrists at points in robot space by a share k and the feet by a share step, wall says whether the feet stand on something, and the rest moves the body with them (see game/src/limbs.js)
    if (fade < 1) { fade = Math.min(1, fade + (s.dt ?? 9) * 2.5); for (const n in tint) { goal.set(skin[n]); for (const c of tint[n]) c.lerp(goal, fade); } }
    const act = full[s.act] ? s.act : 'rest', dt = s.dt ?? 9, go = s.go || 0, run = s.run || 0, T = s.pose ? { ...full[act], ...s.pose } : full[act], loose = 1 - (s.steady || 0);
    for (const key in now) ease(now[key], T[key], 1 - Math.exp(-dt * (s.rate || 7)));
    const want = act === 'scan' || s.tool ? 1 : 0; if (want) dark = act !== 'scan';     // out as a tool: no beam, nor while it folds away again
    tr += Math.sign(want - tr) * Math.min(Math.abs(want - tr), dt / (s.swap || 1.5));
    const ph = s.dist / STEP * PI, sw = -Math.cos(ph) * go * (1 + run * .5), breathe = Math.sin(t * 1.7);
    // Turning on the spot takes small steps
    const yaw = root.rotation.y, spun = Math.abs(Math.atan2(Math.sin(yaw - faced), Math.cos(yaw - faced))); faced = yaw; const turning = s.dt && spun < .5 && !AIR.includes(act) && !s.grip ? spun / dt : 0; spin = lerp(spin, Math.min(1, Math.max(0, turning - .5) / 1.6), 1 - Math.exp(-dt * 10)); if (turning) shuffle += Math.min(spun * 5.5, dt * 16);
    pitch = s.aim === undefined ? lerp(pitch, AIM, tr < .01 ? 1 : 0) : lerp(pitch, Math.min(1.15, Math.max(-1, s.aim)), 1 - Math.exp(-dt * 10));

    pelvis.position.set(now.hip[0], now.hip[1] + (Math.abs(Math.sin(ph + run * .7 * PI)) * lerp(.045, .09, run) - .07) * go - (s.crouch || 0), now.hip[2]);
    pelvis.rotation.set(now.tilt[0] + go * (.06 + run * .16), now.tilt[1] - sw * .12, now.tilt[2] + sw * .03);
    chest.rotation.set(now.bend[0] + breathe * .012 + go * .05, now.bend[1] + sw * .24, now.bend[2] - sw * .03);
    const gr = s.grip, on = gr?.feet ? gr.step : 0;
    if (on) {       // on a wall: the weight shifts over the foot that holds, the shoulders reach the other way, and a leap stretches the whole body
      pelvis.position.x += gr.sway * .03 * on; pelvis.position.y += (gr.leap * .05 - Math.abs(gr.sway) * .012) * on; pelvis.rotation.z += gr.sway * .1 * on; pelvis.rotation.y += gr.sway * .1 * on;
      chest.rotation.z -= gr.sway * .19 * on; chest.rotation.y -= gr.sway * .2 * on;
    }
    const calm = act === 'rest' && !s.pose ? 1 : .3, up = act === 'scan' ? (pitch - AIM) * tr : 0;
    neck.rotation.set(now.look[0] * .3 - up * .2, now.look[1] * .3, 0);
    head.rotation.set(now.look[0] * .7 - up * .4 - go * .08 + Math.sin(t * .9) * .03, now.look[1] * .7 - sw * .1 + (.12 + Math.sin(t * .5) * .18) * calm * (1 - go), now.look[2] + Math.sin(t * .63) * .05 * calm);

    if (on) { head.rotation.x -= clampTo(gr.up * .1, .2) * on; head.rotation.y += clampTo(gr.side * .3, .4) * on; head.rotation.z += gr.sway * .05 * on; }

    // Expression: explicit, or whatever suits the pose. Eyes squash shut for a moment on every change.
    const next = FACES[s.face] ? s.face : act === 'scan' && tr === 1 ? 'happy' : AUTO[act]; if (next !== mood) { mood = next; since = s.dt == null ? 9 : 0; } since += dt;
    const F = FACES[mood], fresh = Math.min(1, since / .16), wink = turn(t, 4.3) < .13 && !['happy', 'love', 'alert'].includes(mood) ? .08 : 1;
    const o = Math.round(Math.min(fresh, s.shut ? 0 : wink) * 8) / 8, gl = Math.round(Math.sin(t * .5) * Math.sin(t * .23) * 6) / 6, busy = { alert: 12, angry: 20, confused: 14, speechless: 5 }[mood], tick = busy ? Math.floor(t * busy) / busy : 0, key = mood + o + gl + tick + skin.Eyes + skin.Alert + !!s.off;
    if (key !== drawn) { drawn = key; draw(ctx, s.off ? '' : mood, { open: o, look: gl, t: tick, eyes: skin.Eyes, alert: skin.Alert }); tex.needsUpdate = true; }
    roll = lerp(roll, F.tilt || 0, 1 - Math.exp(-dt * 8)); nod = lerp(nod, F.nod || 0, 1 - Math.exp(-dt * 8)); head.rotation.z += roll; head.rotation.x += nod;
    head.updateWorldMatrix(true, false);
    const view = s.view ? root.worldToLocal(s.view.clone()) : V(1.5, 1.4, 3), hc = out(head, V(0, .3, 0)), to = V(view.x - hc.x, 0, view.z - hc.z).normalize();
    fx.position.set(hc.x - to.z * .27 + to.x * .1, hc.y + .14, hc.z + to.x * .27 + to.z * .1); fx.rotation.y = Math.atan2(to.x, to.z);
    const pop = since < .35 ? span(since, 0, .2) * (1 + .35 * Math.sin(span(since, .08, .35) * PI)) : 1;
    for (const [n, g] of Object.entries(FX)) { g.visible = F.fx === n && !s.off; if (g.visible && n !== 'anger') g.scale.setScalar(Math.max(.01, pop)); }
    if (F.fx === 'hearts') FX.hearts.children.forEach((h, i) => { h.position.y = [0, .085, -.09][i] + Math.sin(t * 2.2 + i * 1.7) * .012; });
    if (F.fx === 'bangs') FX.bangs.rotation.z = Math.sin(t * 22) * .05 * Math.max(0, 1 - since);
    if (F.fx === 'dots') FX.dots.children.forEach((d, i) => d.position.y = i * .02 + Math.max(0, Math.sin(t * 4 - i * .8)) * .014);
    if (F.fx === 'anger') {
      const HOP = .85, u = since % HOP, [x, y, z, ry] = VEIN[Math.floor(since / HOP) % 2];
      vg.position.set(x, y, z); vg.rotation.set(-.45, ry, .5);
      vg.scale.setScalar(Math.max(.01, .85 * span(u, 0, .13) * (1 + .4 * Math.sin(span(u, .04, .3) * PI)) * (1 - span(u, HOP - .1, HOP))));
    }

    // Ears follow the expression, turning like servos; now and then one flicks, unless `still` is set
    const m = [F.ears, now.ear[1]], flick = turn(t, 5.2); twitch = flick < .22 && !s.still ? Math.sin(flick / .22 * PI) : 0;
    ears.forEach((e, i) => { e.l = lerp(e.l ?? m[0], m[0], 1 - Math.exp(-dt * 13)); e.c = lerp(e.c ?? m[1], m[1], 1 - Math.exp(-dt * 6));
      poseEar(e, e.l + (i ? twitch * .22 : 0) - go * .1, e.c); });

    for (const l of legs) {
      const i = l.s > 0 ? 1 : 0, foot = v3(now.foot[i]);
      if (go > .01) {
        const p = (((ph / PI + i) % 2) + 2) % 2, c = down(run), half = reachOf(run) / 2, air = Math.max(0, (p - c) / (2 - c));
        const z = p < c ? lerp(half, -half, p / c) : lerp(-half, half, air * air * (3 - 2 * air));
        foot.lerp(V(l.s * .075, Math.sin(air * PI) * lerp(.13, .3, run), z - run * .06), go);
      }
      if (s.ground) foot.y += s.ground(foot.x, foot.z);
      foot.y += Math.max(0, Math.sin(shuffle + i * PI)) * .055 * spin * (1 - go);
      if (on) foot.lerp(v3(gr.feet[i]), on);
      const hip = out(pelvis, V(l.s * .083, -.035, 0)), pole = v3(now.knee[i]).lerp(V(l.s * .75, .1, .6), gr?.wall ? on : 0).normalize(), k = joint(hip, foot, L.thigh, L.shin, pole);
      place(l.th, hip, k, pole); place(l.sh, k, foot, pole); l.kn.position.copy(k);
    }
    for (const a of arms) {
      const i = a.s > 0 ? 1 : 0, sh = out(chest, V(a.s * .166, C(.968), -.004)), w = v3(now.hand[i]);
      if (act === 'rest') w.y += breathe * .004;
      w.z -= a.s * sw * .17 * loose; w.y += Math.abs(sw) * .04 * loose; w.x += Math.sin(ph * 2) * .004 * go;
      if (i && act === 'scan') w.y += Math.sin(pitch - AIM) * .16 * tr;
      if ((act === 'reach' || act === 'pet') && !i) { w.x += Math.sin(t * 2.4) * .03; w.z += Math.cos(t * 2.4) * .012; }     // stroking motion
      // Running: swing the upper arm from the shoulder with the elbow held bent, which also fixes which way the elbow points
      const pole = v3(now.elbow[i]).normalize(), d = v3(now.dir[i]); d.z -= a.s * sw * .5 * (1 - run) * loose; if (i && act === 'scan') d.y = lerp(d.y, Math.tan(pitch) * Math.hypot(d.x, d.z), tr);
      if (run * go * loose > .001) {
        const th = -.32 + a.s * Math.cos(ph) * .8, be = th + 1.55 + .2 * Math.sin(th), up = V(a.s * .2, -Math.cos(th), Math.sin(th)).normalize(), fo = V(a.s * -.16, -Math.cos(be), Math.sin(be)).normalize(), k = run * go * loose;
        const chord = up.clone().multiplyScalar(L.arm).addScaledVector(fo, L.fore), out = up.clone().multiplyScalar(L.arm); out.addScaledVector(chord, -out.dot(chord) / chord.lengthSq()).normalize();
        w.lerp(chord.add(sh), k); pole.lerp(out, k).normalize(); d.normalize().lerp(fo, k);
      }
      if (s.grip) w.lerp(v3(s.grip.at[i]), s.grip.k);
      const r = w.clone().sub(sh); if (r.length() > .372) w.copy(sh).addScaledVector(r.normalize(), .372);
      const e = joint(sh, w, L.arm, L.fore, pole);
      place(a.up, sh, e, pole); place(a.fo, e, w, pole); a.cuff.position.copy(e); a.cuff.quaternion.copy(a.fo.quaternion); a.el.position.copy(e);
      a.disc.position.copy(e); X.crossVectors(Y.subVectors(w, sh), pole).normalize(); a.disc.quaternion.setFromUnitVectors(V(0, 1, 0), X);
      a.hand.position.copy(w); face(a.hand, d, v3(now.back[i]));

      // Hand to scanner: fingers fold, the cuff opens, the palm slides back, the lens comes out, the fingers lock around it
      const k = i ? tr : 0, fold = span(k, 0, .3) * (1 - span(k, .55, .9)), open = span(k, .2, .5), lock = span(k, .5, .92), side = -a.s;
      a.palm.position.z = -.06 * open; a.palm.scale.setScalar(Math.max(.01, 1 - open));
      a.plates.forEach(p => { const o = open * .013 - span(k, .8, 1) * .005; p.g.position.set(Math.cos(p.t) * o, Math.sin(p.t) * o, -open * .012); });
      const c = now.curl[i];
      a.f.forEach((f, j) => {
        const thumb = j === 2, x = thumb ? side * .034 : (j ? -1 : 1) * side * .019;
        const ang = [.52, 2.62, 4.71][thumb ? 2 : (x > 0 ? 0 : 1)], R = .047;
        f.a.position.set(lerp(x, Math.cos(ang) * R, lock), lerp(thumb ? -.008 : 0, Math.sin(ang) * R, lock), lerp(thumb ? .03 : .066, .05, lock) - fold * .025);
        E.set(c[j] * .9 + fold * 1.5, thumb ? side * .75 : (j ? -1 : 1) * side * .13, 0); q1.setFromEuler(E);
        q2.setFromUnitVectors(V(0, 0, 1), V(Math.cos(ang) * .42, Math.sin(ang) * .42, 1).normalize());
        f.a.quaternion.copy(q1).slerp(q2, lock);
        E.set(c[j] * 1.1 + fold * 1.6, 0, 0); q1.setFromEuler(E);
        q2.setFromUnitVectors(V(0, 0, 1), V(-Math.cos(ang) * .75, -Math.sin(ang) * .75, 1).normalize().applyQuaternion(f.a.quaternion.clone().invert().multiply(f.a.quaternion)));
        f.b.quaternion.copy(q1).slerp(q2, lock);
      });
    }
    const outK = span(tr, .35, .75), lit = span(tr, .9, 1), seen = dark ? 0 : lit;
    gun.visible = outK > .01; gun.scale.setScalar(Math.max(.01, lerp(.55, 1.08, outK))); gun.position.z = lerp(-.06, 0, outK);
    collar.rotation.z = t * 2.4 * lit + outK * 3; iris.scale.setScalar(.7 + lit * .35 + Math.sin(t * 5) * .05 * lit);
    ray.visible = seen > .02; ray.scale.set(1, s.beam || 1, 1); ray.position.z = .11 + (s.beam || 1) / 2; bm.uniforms.k.value = seen; ray.rotation.y = t;
    screen.visible = seen > .02; holo.uniforms.k.value = seen * .9;
    if (screen.visible) { screen.position.copy(arm.hand.position).add(V(.02, .17, -.06)); face(screen, V(.55, .15, 1), V(0, 1, 0)); screen.scale.y = seen; }
    rock.position.y = -.2 + now.rock[0] * .29; rock.visible = now.rock[0] > .02;
  }
  setSkin('silver');
  const mask = { canvas: cv, get drawn() { return drawn; } };     // the face as last drawn, for showing it elsewhere; `drawn` changes whenever the picture does
  return { root, update, setSkin, pace, mask, focus: .86, size: 1.22, speed: 1.0, poses: ['rest', 'go', 'scan', 'reach', 'point', 'proud', 'sit'] };
};
