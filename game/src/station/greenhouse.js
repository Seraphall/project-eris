// The new greenhouse: three beds that each keep a climate of their own, under glass hatches. A design to go over with Koji, not used by the game yet.
// Everything a bed is set to can be read from the building: smoked or clear glass and the lamp for light, the gauge and mist for water, and the coils
// round the soil for warmth. It faces +z and stays within 2.4 of its middle, the ground offStation() in places.js keeps clear.
import * as T from 'three';
import ERIS from '../eris.js';
import { bake, blade, merge } from '../living.js';

const { mat, add, group, loft, box, cyl, shader } = ERIS, PI = Math.PI;
const shell = () => mat('#e2e7f0', { rough: .3, metal: .1, rim: .2 }), deep = () => mat('#a3abb8', { rough: .35, metal: .25 }), dark = () => mat('#2b3138', { rough: .85, rim: .3 }), glow = () => mat('#80c0ff', { glow: 1.1 }), amber = () => mat('#ffcf6a', { glow: 1.3 }), bronze = () => mat('#b98a4e', { rough: .45, metal: .35, rim: .3 }), soil = () => mat('#5b4535', { rough: 1 }), cells = () => mat('#27466f', { rough: .2, metal: .35, rim: .5 });

// A climate is three dials, each 0, 1 or 2
export const DIALS = { light: ['Dark', 'Soft', 'Bright'], water: ['Dry', 'Damp', 'Wet'], warmth: ['Cool', 'Mild', 'Hot'] };
// The colour each dial's marks light up in
const MARK = { light: '#ffe27a', water: '#5cc4ff', warmth: '#ff8a4a' }, COIL = [['#8fd8ff', .9], ['#59616c', 0], ['#ff7a3a', 1.5]];

// The three beds, from left to right as ERIS sees them. The column with the tank and the mast stands to the right of them.
const PITCH = 1.06, X = [-1.35, -1.35 + PITCH, -1.35 + 2 * PITCH], WIDE = .96, COLUMN = 1.52, TOP = .66;
// The glass seen from the side, as z and y: from the spine at the back, over the top, down to the front lip
const HINGE = [-.3, 2.36], ARC = [HINGE, [.42, 2.06], [.88, 1.45], [1, .74]], BACK = [-.98, 2.08];

// Glass whose smoke can be turned up: k from 0, clear, to 1, dark
const smoked = () => shader('varying vec3 vN,vV;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
  `varying vec3 vN,vV;uniform float k,hot;void main(){float f=pow(1.-abs(dot(normalize(vN),vV)),2.);vec3 c=mix(vec3(.52,.86,.83),vec3(.05,.07,.16),k);
    gl_FragColor=vec4(mix(c,mix(vec3(1.),vec3(.45,.5,.75),k),f*.7)+vec3(.5,.25,.08)*hot*.35,mix(.13+f*.55,.66+f*.25,k));
    #include <colorspace_fragment>
  }`, { k: { value: 0 }, hot: { value: 0 } }, { side: T.DoubleSide });
// A flat piece of glass across the building. pts: z and y of each corner, in order
const sheet = (x, pts) => { const g = new T.ShapeGeometry(new T.Shape(pts.map(([z, y]) => new T.Vector2(z, y)))); g.rotateY(-PI / 2); g.translate(x, 0, 0); return g; };
// A strip of panes that follows a line of z and y
function curve(line, w) { const v = []; for (let i = 0; i < line.length - 1; i++) { const [[z0, y0], [z1, y1]] = [line[i], line[i + 1]], a = [-w / 2, y0, z0], b = [w / 2, y0, z0], c = [w / 2, y1, z1], d = [-w / 2, y1, z1]; v.push(...a, ...d, ...c, ...a, ...c, ...b); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; }
// A bar between two points of that line
const bar = (x, [z0, y0], [z1, y1], w = .055, h = .06) => { const l = Math.hypot(z1 - z0, y1 - y0); return [box(w, h, l + .03, .012), [x, (y0 + y1) / 2, (z0 + z1) / 2], [Math.atan2(y0 - y1, z1 - z0), 0, 0]]; };
const ribs = (x, line) => line.slice(1).map((p, i) => bar(x, line[i], p));

// Small lights that change colour, drawn as one mesh. list: what merge() takes. Returns set(i, colour, glow).
function signals(parent, list) {
  const parts = list.map(p => merge([p])), g = new T.BufferGeometry(), n = parts.map(p => p.attributes.position.count), all = n.reduce((a, b) => a + b, 0), c = new T.Color();
  const join = k => { const out = new Float32Array(all * 3); let at = 0; for (const p of parts) { out.set(p.attributes[k].array, at); at += p.attributes[k].array.length; } return new T.BufferAttribute(out, 3); };
  g.setAttribute('position', join('position')); g.setAttribute('normal', join('normal')); const color = new T.BufferAttribute(new Float32Array(all * 3), 3), look = new T.BufferAttribute(new Float32Array(all * 4), 4); g.setAttribute('color', color); g.setAttribute('look', look);
  const m = add(parent, g, ERIS.mixed()), first = n.map((_, i) => n.slice(0, i).reduce((a, b) => a + b, 0)); m.castShadow = false;
  return (i, colour, power) => { c.set(colour); for (let v = first[i]; v < first[i] + n[i]; v++) { color.setXYZ(v, c.r, c.g, c.b); look.setXYZW(v, power, .5, .1, .3); } color.needsUpdate = look.needsUpdate = true; };
}

// The parts that never move
function frame(g) {
  // Deck, on four splayed feet like the pod's
  add(g, loft([[-1.24, 3.5, .2, .06], [-1.1, 3.8, .24, .08], [.96, 3.8, .24, .08], [1.14, 3.4, .2, .06]]), deep(), [0, .06, 0]); add(g, loft([[-1.12, 3.4, .06, .02], [1.02, 3.4, .06, .02]]), dark(), [0, .18, 0]);
  for (const x of [-1.66, 1.66]) for (const z of [-.9, .8]) { add(g, box(.24, .2, .24, .05), dark(), [x, -.04, z]); add(g, cyl(.2, .26, .1, 8), deep(), [x * 1.03, -.14, z * 1.05]); }
  add(g, box(2.3, .05, .03, .005), glow(), [-.29, .08, 1.145]);
  // The spine: everything the beds need comes from here
  add(g, loft([[-1.22, 3.1, 1.8, .1], [-1.02, 3.24, 1.92, .12]]), shell(), [X[1], 1.13, 0]); add(g, box(3.3, .12, .3, .04), deep(), [X[1], 2.12, -1.06]);
  for (const x of X) {
    add(g, loft([[-.02, .8, .98, .06], [.02, .8, .98, .06]]), dark(), [x, 1.36, -1.01]); add(g, box(.5, .035, .02, .005), deep(), [x, 1.02, -.985]);
    add(g, cyl(.028, .028, 1.1, 6), bronze(), [x + .36, 1.4, -.955]); add(g, cyl(.045, .045, .07, 8), deep(), [x + .36, 1.94, -.955]);          // the water pipe, up the back and out over the bed
    add(g, box(.09, .1, .62, .025), deep(), [x, 1.93, -.7], [-.18, 0, 0]);                                                                         // the arm that holds the lamp
    // The trough: pale, with a slanted front for the marks
    add(g, loft([[-.92, WIDE, .44, .05], [.74, WIDE, .44, .05], [.96, WIDE, .3, .05, -.07]]), shell(), [x, .42, 0]); add(g, box(WIDE - .14, .06, 1.44, .01), soil(), [x, .63, -.14]);
  }
  // Solar cells on the slope behind the hatches, one panel for each bed
  const slope = Math.atan2(HINGE[1] - BACK[1], HINGE[0] - BACK[0]), mid = [(HINGE[1] + BACK[1]) / 2, (HINGE[0] + BACK[0]) / 2], deepness = Math.hypot(HINGE[1] - BACK[1], HINGE[0] - BACK[0]);
  for (const x of X) { add(g, box(PITCH - .06, .05, deepness, .015), shell(), [x, mid[0], mid[1]], [-slope, 0, 0]); const p = group(g, [x, mid[0], mid[1]]); p.rotation.x = -slope; for (const s of [-1, 1]) for (const d of [-1, 1]) add(p, box(.42, .02, deepness / 2 - .08, .005), cells(), [s * .235, .03, d * (deepness / 4 - .015)]); }
  add(g, box(PITCH * 3 + .1, .1, .1, .025), shell(), [X[1], HINGE[1], HINGE[0]]);       // the hinge rail
  // Ribs at both ends and between the beds
  for (const x of [X[0] - PITCH / 2, X[2] + PITCH / 2]) add(g, merge([...ribs(x, ARC), bar(x, BACK, HINGE), bar(x, [-.98, .74], [1, .74]), bar(x, [HINGE[0], .74], HINGE)]), shell());
  for (const x of [X[0] + PITCH / 2, X[1] + PITCH / 2]) { add(g, merge([bar(x, [-.98, 1.3], [.93, 1.3], .035, .045), ...ribs(x, ARC).slice(0, 2)]), shell()); add(g, box(.05, .5, .05, .01), shell(), [x, 1, .93]); }
  // The rail the pollen carriage runs on
  add(g, box(PITCH * 3, .04, .04, .008), bronze(), [X[1], 2.2, -.36]);
  // The column: a tank with a window, the seed drawers under it and a mast that reads the weather outside
  add(g, box(.5, .74, .9, .05), shell(), [COLUMN, .55, -.36]); for (let i = 0; i < 4; i++) { add(g, box(.38, .12, .03, .01), deep(), [COLUMN, .3 + i * .155, .1]); add(g, box(.12, .025, .03, .008), bronze(), [COLUMN, .3 + i * .155, .125]); }
  add(g, cyl(.27, .27, .1, 10), deep(), [COLUMN, .97, -.45]); add(g, cyl(.27, .27, .1, 10), deep(), [COLUMN, 1.87, -.45]); add(g, cyl(.12, .25, .14, 10), shell(), [COLUMN, 1.99, -.45]);
  for (const a of [.4, 2.5, 4.6]) add(g, cyl(.022, .022, .86, 5), deep(), [COLUMN + Math.cos(a) * .25, 1.42, -.45 + Math.sin(a) * .25]); add(g, cyl(.03, .03, .5, 6), bronze(), [COLUMN - .2, 2, -.72], [0, 0, 1.2]);
  add(g, cyl(.022, .03, .8, 6), deep(), [COLUMN, 2.4, -.45]); add(g, box(.34, .03, .03, .008), deep(), [COLUMN, 2.66, -.45], [0, .5, 0]); add(g, new T.IcosahedronGeometry(.055, 0), amber(), [COLUMN, 2.84, -.45]);
}

export const GREENHOUSE = { wide: 3.8, deep: 2.4, top: 2.95 };
export function buildGreenhouse(parent) {
  const g = group(parent, [0, 0, 0], 'greenhouse'), still = group(g); frame(still); bake(still);
  const clear = ERIS.glass('#bff3ee'), ends = [[-.98, .74], BACK, ...ARC], walls = [X[0] - PITCH / 2, X[2] + PITCH / 2].map(x => sheet(x, ends)), upper = [X[0] + PITCH / 2, X[1] + PITCH / 2].map(x => sheet(x, [[-.98, 1.3], BACK, HINGE, ARC[1], [.88, 1.45], [.91, 1.3]]));
  add(g, merge([...walls, ...upper].map(q => [q])), clear); add(g, cyl(.235, .235, .82, 10, true), clear, [COLUMN, 1.42, -.45]);
  const tank = add(g, cyl(.215, .215, .8, 10), mat('#4fb4d8', { rough: .1, glow: .35, rim: .6 }), [COLUMN, 1.42, -.45]); tank.castShadow = false;

  // Panes between the beds, which sink out of the way when two plants are crossed
  const panes = [X[0] + PITCH / 2, X[1] + PITCH / 2].map(x => add(g, sheet(x, [[-.96, .7], [-.96, 1.28], [.9, 1.28], [.9, .7]]), clear));
  // The carriage carries pollen from bed to bed
  const cart = group(g, [X[0], 2.2, -.36], 'cart'); add(cart, box(.2, .1, .14, .03), shell()); add(cart, cyl(.055, .055, .02, 8), amber(), [0, 0, .075], [PI / 2, 0, 0]); const arm = group(cart, [0, -.05, 0]); add(arm, cyl(.014, .014, 1, 5), bronze(), [0, -.5, 0]); add(arm, merge([...Array(7)].map((_, i) => [new T.ConeGeometry(.018, .12, 4), [Math.cos(i * .9) * .03, -1.03, Math.sin(i * .9) * .03], [PI + Math.sin(i * .9) * .5, 0, Math.cos(i * .9) * .5]])), mat('#ffe9a8', { glow: .8 })); bakeLimbs(cart, arm);

  const drops = [], beds = X.map((x, i) => {
    const hatch = group(g, [x, HINGE[1], HINGE[0]], 'hatch'), near = ARC.map(([z, y]) => [z - HINGE[0], y - HINGE[1]]), glass = smoked(), w = PITCH - .07;
    add(hatch, merge([-w / 2 + .025, w / 2 - .025].flatMap(s => ribs(s, near)).concat(near.slice(1).map(([z, y]) => [box(w, .045, .05, .012), [0, y, z]]), [[box(.3, .035, .05, .01), [0, near[3][1] + .1, near[3][0] + .03]]])), shell()); add(hatch, curve(near, w - .06), glass);
    // Lights: three marks for each dial on the slanted front, the lamp, and the coils along the trough
    const marks = Object.keys(DIALS).flatMap((_, d) => [0, 1, 2].map(k => [box(.066, .05 + k * .022, .02, .006), [x + (d - 1) * .29 + (k - 1) * .082, .4 + k * .011, .985]]));
    const set = signals(g, [...marks, [box(.56, .035, .3, .012), [x, 1.93, -.3]], ...[-1, 1].map(s => [box(.035, .035, 1.5, .01), [x + s * (WIDE / 2 - .065), TOP + .008, -.13]]), [box(WIDE - .1, .035, .035, .01), [x, TOP + .008, .62]], [box(.62, .03, .02, .006), [x, .29, .99]]]);
    add(still, box(.6, .05, .34, .015), deep(), [x, 1.965, -.3]);
    const ray = add(g, new T.CylinderGeometry(.3, .47, 1.22, 4, 1, true).rotateY(PI / 4), shader('varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', 'varying float h;uniform float k;void main(){gl_FragColor=vec4(1.,.92,.62,k*h*h*.42);\n#include <colorspace_fragment>\n}', { k: { value: 0 } }, { side: T.DoubleSide, blending: T.AdditiveBlending }), [x, 1.3, -.3]);
    for (let n = 0; n < 26; n++) drops.push(x + ((n * .618) % 1 - .5) * .74, n / 26, -.8 + ((n * .414) % 1) * 1.36, i);
    return { g: group(g, [x, TOP, -.1], 'bed'), hatch, glass, ray, set, dials: null, k: { light: 0, water: 0, warmth: 0 }, open: 0, want: 0 };
  });
  bake(still);
  // Mist that sinks over the wet beds
  const dg = new T.BufferGeometry(), wet = { value: new T.Vector3() }, scale = { value: 420 }; dg.setAttribute('position', new T.Float32BufferAttribute(drops.filter((_, i) => i % 4 < 3), 3)); dg.setAttribute('bed', new T.Float32BufferAttribute(drops.filter((_, i) => i % 4 === 3), 1));
  const mist = new T.Points(dg, shader('attribute float bed;uniform float uTime,size;uniform vec3 wet;varying float a;void main(){float f=fract(position.y-uTime*.16),k=bed<.5?wet.x:bed<1.5?wet.y:wet.z;vec4 m=modelViewMatrix*vec4(position.x+sin(uTime+position.y*40.)*.03,.78+f*1.05,position.z,1.);a=k*smoothstep(0.,.2,f)*smoothstep(1.,.75,f);gl_PointSize=size*.045/-m.z;gl_Position=projectionMatrix*m;}',
    'varying float a;void main(){float r=length(gl_PointCoord-.5);if(r>.5||a<.01)discard;gl_FragColor=vec4(.82,.95,1.,a*.75*smoothstep(.5,.1,r));}', { wet, size: scale })); mist.frustumCulled = false; g.add(mist);

  let cross = null;
  return {
    g, beds, top: GREENHOUSE.top,
    // dials: { light, water, warmth }, each 0 to 2. ripe lights the strip under the marks.
    climate(i, dials, ripe = false) {
      const b = beds[i], key = JSON.stringify([dials, ripe]); if (b.dials === key) return; b.dials = key; b.want3 = dials; Object.keys(DIALS).forEach((d, n) => [0, 1, 2].forEach(k => b.set(n * 3 + k, k <= dials[d] ? MARK[d] : '#3a414b', k <= dials[d] ? 1.2 : 0)));
      b.set(9, dials.light ? '#fff2c4' : '#4a5058', [0, .7, 2][dials.light]); for (const n of [10, 11, 12]) b.set(n, ...COIL[dials.warmth]); b.set(13, ripe ? '#ffcf6a' : '#59616c', ripe ? 1.5 : 0);
    },
    open(i, on) { beds[i].want = on ? 1 : 0; },
    // Crosses the plants in beds a and b, next to each other. done() runs when the carriage has been to both.
    cross(a, b, done) { cross = { a, b, t: 0, done }; },
    get busy() { return !!cross; },
    update(dt, pixels = 420) {
      scale.value = pixels; const near = (a, b, r) => a + Math.sign(b - a) * Math.min(Math.abs(b - a), dt * r);
      beds.forEach((b, i) => {
        const d = b.want3 || { light: 1, water: 1, warmth: 1 }; b.k.light = near(b.k.light, d.light, 2.4); b.k.water = near(b.k.water, d.water, 2.4); b.k.warmth = near(b.k.warmth, d.warmth, 2.4); b.open = near(b.open, b.want, 1.6);
        const e = b.open * b.open * (3 - 2 * b.open); b.hatch.rotation.x = -1.12 * e; b.glass.uniforms.k.value = Math.max(0, 1 - b.k.light); b.glass.uniforms.hot.value = Math.max(0, b.k.warmth - 1); b.ray.material.uniforms.k.value = b.k.light / 2; b.ray.visible = b.k.light > .02; wet.value.setComponent(i, Math.max(0, b.k.water - .35) / 1.65);
      });
      let down = 0, x = X[0], reach = .12;
      if (cross) {
        const c = cross, { a, b } = c, t = c.t += dt, s = ERIS.span; down = Math.min(s(t, 0, .7), 1 - s(t, 3.6, 4.3)); x = ERIS.lerp(ERIS.lerp(X[0], X[a], s(t, .1, .9)), X[b], s(t, 1.9, 2.7)); x = ERIS.lerp(x, X[0], s(t, 3.6, 4.3));
        reach = .12 + .66 * Math.max(Math.min(s(t, .9, 1.3), 1 - s(t, 1.6, 1.9)), Math.min(s(t, 2.7, 3.1), 1 - s(t, 3.3, 3.6))); if (t > 4.3) { cross = null; c.done?.(); } else panes[Math.min(a, b)].position.y = -.56 * down;
      } else for (const p of panes) p.position.y = 0;
      cart.position.x = x; arm.scale.y = reach;
    },
  };
}
// Joins the pieces of the carriage, and those of its arm
function bakeLimbs(...groups) { for (const g of groups) { const held = g.children.filter(o => o.isGroup); for (const h of held) g.remove(h); bake(g); for (const h of held) g.add(h); } }

// --- What the beds are for
// The climate each crop likes best. The clues are in the notes the log already has.
export const LIKES = {
  threadgrass: { light: 2, water: 1, warmth: 1 }, thirstbulb: { light: 2, water: 0, warmth: 2 }, hushcap: { light: 0, water: 1, warmth: 0 }, nightbell: { light: 0, water: 2, warmth: 1 },
  whisperreed: { light: 1, water: 2, warmth: 1 }, saltpillow: { light: 2, water: 1, warmth: 0 }, emberbud: { light: 1, water: 0, warmth: 0 }, frostlace: { light: 2, water: 1, warmth: 0 },
  tetherbloom: { light: 2, water: 0, warmth: 1 }, skyplum: { light: 1, water: 1, warmth: 2 }, lanternkelp: { light: 1, water: 2, warmth: 0 }, sillbloom: { light: 2, water: 0, warmth: 1 },
};
// What a bed is set to when the base is new: the planet as ERIS found it
export const FOUND = { meadow: { light: 2, water: 0, warmth: 2 }, forest: { light: 2, water: 1, warmth: 1 }, coast: { light: 1, water: 1, warmth: 0 }, ice: { light: 1, water: 0, warmth: 0 }, sky: { light: 2, water: 0, warmth: 0 }, city: { light: 1, water: 2, warmth: 0 } };
export const right = (crop, dials) => Object.keys(DIALS).filter(d => LIKES[crop][d] === dials[d]);
// One hybrid for each planet, from its two crops, with one job each. First drafts.
export const HYBRIDS = {
  springbulb: { planet: 'meadow', from: ['threadgrass', 'thirstbulb'], name: 'Springbulb', job: 'Bounces ERIS up to ledges it can\'t jump to.' },
  moonbell: { planet: 'forest', from: ['hushcap', 'nightbell'], name: 'Moonbell', job: 'Gives a glow so soft that animals follow it. A row of them leads a shy one out.' },
  humpillow: { planet: 'coast', from: ['saltpillow', 'whisperreed'], name: 'Humpillow', job: 'Hums one note when the wind blows. Shut flowers nearby open to it.' },
  thawlace: { planet: 'ice', from: ['emberbud', 'frostlace'], name: 'Thawlace', job: 'Keeps the snow off a small circle, so other plants can grow there.' },
  liftbloom: { planet: 'sky', from: ['tetherbloom', 'skyplum'], name: 'Liftbloom', job: 'Makes a column of rising air for the glider.' },
  tidelamp: { planet: 'city', from: ['lanternkelp', 'sillbloom'], name: 'Tidelamp', job: 'Lights up deep water and gives off bubbles that lift ERIS.' },
};
const fan = (n, f) => [...Array(n)].map((_, i) => f(i, i * 2.4)), ball = (r, d = 1) => new T.IcosahedronGeometry(r, d), out = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r], lean = (a, k) => [k * Math.cos(a), 0, -k * Math.sin(a)];
// Each hybrid takes its shape from one parent and its habit from the other
const SHAPES = {
  springbulb: () => [[merge([[ball(.27), [0, .5, 0], [0, 0, 0], [1.15, .62, 1.15]], ...[0, 1, 2, 3].map(i => [new T.TorusGeometry(.12 - i * .008, .026, 4, 9), [0, .08 + i * .085, 0], [PI / 2 + .12, 0, i]])]), '#c0587a', { rough: .45, rim: .4 }], [merge([...fan(9, (i, a) => [blade(.5 + (i % 3) * .1, .028), out(a, .12, 0), lean(a, .55)])]), '#8fb84e', { rim: .2 }], [merge(fan(7, (i, a) => [new T.OctahedronGeometry(.036, 0), out(a, .2, .64), [0, a, 0], [1, 1.7, 1]])), '#ffb066', { glow: .6 }]],
  moonbell: () => [[merge([[cyl(.02, .035, .85, 5), [0, .42, 0]], [cyl(.014, .02, .4, 5), [.12, .55, .03], [0, 0, -.75]], ...fan(5, (i, a) => [blade(.36, .06), out(a, .03, 0), lean(a, .9)])]), '#3b7480', { rim: .3 }], [merge([[new T.ConeGeometry(.22, .3, 7, 1, true), [0, .86, 0]], [new T.ConeGeometry(.13, .2, 7, 1, true), [.29, .66, .03]]]), '#8a7be8', { glow: .55, rim: .4, double: true }], [merge([[ball(.075), [0, .76, 0]], [ball(.045), [.29, .59, .03]]]), '#dffcff', { glow: 1.5 }]],
  humpillow: () => [[merge([[ball(.3), [0, .1, 0], [0, 0, 0], [1.05, .6, 1.05]], [ball(.2), [.27, .06, .12], [0, 1, 0], [1, .55, 1]]]), '#86c0a4', { rough: .7, rim: .3 }], [merge(fan(6, (i, a) => [cyl(.035, .026, .34 + (i % 3) * .14, 6), out(a, .06 + (i % 2) * .08, .34 + (i % 3) * .05), lean(a, .18)])), '#eadba0', { glow: .1, rim: .2 }], [merge(fan(7, (i, a) => [ball(.04, 0), out(a, .22, .2)])), '#f0756a', { glow: .35, rough: .3 }]],
  thawlace: () => [[merge(fan(8, (i, a) => [blade(.62 - (i % 3) * .1, .06), out(a, .05, .05), lean(a, .35 + (i % 3) * .3)])), '#d6efff', { rough: .12, metal: .2, rim: .7, glow: .12 }], [merge([[ball(.12), [0, .3, 0], [0, 0, 0], [1, 1.3, 1]], ...fan(6, (i, a) => [ball(.034, 0), out(a, .3, .42 + (i % 3) * .08)])]), '#ff9044', { glow: 1.25, rough: .4 }]],
  liftbloom: () => [[merge([[cyl(.022, .035, .5, 5), [0, .25, 0]], ...fan(6, (i, a) => [blade(.34, .07), out(a, .03, 0), lean(a, 1)])]), '#5f9a70', { rim: .25 }], [merge(fan(9, (i, a) => [blade(.42, .07), out(a, .07, .46), lean(a, .75)])), '#fff1d6', { glow: .25, rim: .5 }], [merge(fan(8, (i, a) => [ball(.05 + (i % 2) * .015), out(a, .1 + (i % 3) * .06, .72 + i * .065)])), '#b678e6', { glow: .5, rough: .3 }]],
  tidelamp: () => [[merge([...fan(7, (i, a) => [blade(.6 + (i % 3) * .14, .06), out(a, .06, 0), lean(a, .3 + (i % 2) * .25)]), [cyl(.02, .03, .7, 5), [0, .35, 0]]]), '#7f9c46', { rough: .5, rim: .35 }], [merge([[new T.ConeGeometry(.17, .2, 7, 1, true), [0, .86, 0], [PI, 0, 0]], [new T.ConeGeometry(.11, .14, 7, 1, true), [.17, .6, .06], [PI, 0, -.4]]]), '#fbd7e2', { glow: .25, rim: .3, double: true }], [merge([[ball(.095), [0, .93, 0]], [ball(.058), [.2, .65, .07]]]), '#ffd27a', { glow: 1.4, rough: .3 }]],
};
export function hybrid(id) { const g = new T.Group(); for (const [geo, colour, o] of SHAPES[id]()) add(g, geo, mat(colour, o)); return g; }
