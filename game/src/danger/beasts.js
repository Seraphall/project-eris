// The hostile animals of the other five worlds: what they look like. The ridgeclaw is in nature/beasts.js, and temper.js says when they strike.
// state.fury: 0 to 1, how far into its threat one is. state.lash: 0 to 1, the blow itself.
import * as T from 'three';
import ERIS from '../eris.js';
import { lerp, smooth } from '../level.js';
import { blade, condense, merge } from '../living.js';

const { mat, add, group, loft, box, cyl } = ERIS, PI = Math.PI, ball = (r, d = 1) => new T.IcosahedronGeometry(r, d), cone = (r, h, n = 6) => new T.ConeGeometry(r, h, n), dark = () => mat('#1b1c22', { rough: .3 });
const mood = s => ({ up: s?.treat || s?.friend ? 0 : smooth(0, .5, s?.fury || 0), hot: s?.treat ? 0 : s?.fury || 0, lash: s?.lash || 0, eat: s?.treat ? 1 : 0, walked: s?.walked || 0 });
// A horn or tusk that curls: a row of rings along a bow
const horn = (r, w, turns, out, n = 9) => { const pts = [...Array(n)].map((_, i) => { const k = i / (n - 1), a = k * turns; return new T.Vector3(out * k, Math.cos(a) * r - r, -Math.sin(a) * r); }), g = new T.TubeGeometry(new T.CatmullRomCurve3(pts), n * 2, w, 5), p = g.attributes.position, c = new T.Vector3(), curve = new T.CatmullRomCurve3(pts); for (let i = 0; i < p.count; i++) { const k = Math.floor(i / 6) / (n * 2); curve.getPointAt(k, c); const s = 1 - k * .85; p.setXYZ(i, c.x + (p.getX(i) - c.x) * s, c.y + (p.getY(i) - c.y) * s, c.z + (p.getZ(i) - c.z) * s); } g.computeVertexNormals(); return g; };

// Heavy animals on four feet. body: rings for loft. legs: [x, z] of the front and hind pair, tall and wide.
function brute(g, { coat, pale, body: rings, belly, tall, legs, wide, hoof, neck, head: rows, dress, bound = 0 }) {
  const fur = mat(coat, { rough: .9, rim: .45 }), soft = mat(pale, { rough: .85, rim: .35 }), foot = mat(hoof, { rough: .6, rim: .3 }), body = group(g, [0, tall, 0]); add(body, loft(rings), fur); if (belly) add(body, loft(belly), soft);
  const head = group(body, neck, 'head'); add(head, loft(rows), fur);
  const feet = [[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([s, h]) => { const l = group(body, [s * legs[h][0], legs[h][2] ?? -.08, legs[h][1]]); add(l, cyl(wide * .62, wide, tall * .92, 6), fur, [0, -tall * .4, 0]); add(l, cyl(wide * .66, wide * .8, tall * .16, 6), foot, [0, -tall * .86, 0]); return l; });
  const extra = dress({ body, head, fur, soft }); condense(g);
  return (t, v, s) => {
    const m = mood(s), k = Math.min(1, v / .4), p = m.walked * 5 / tall * .8, { up, hot, lash, eat } = m, paw = Math.max(s?.paw || 0, up * (1 - lash) * Math.max(0, Math.sin(t * 7))), shiver = up * Math.sin(t * 31) * .012 * hot;
    feet.forEach((l, i) => { l.rotation.x = Math.sin(p + (i === 0 || i === 3 ? 0 : PI)) * .5 * k - (i === 1 ? paw * .7 : 0) + lash * (i < 2 ? -.9 : .8); }); body.position.y = tall + Math.abs(Math.sin(p)) * .03 * k + lash * .14 - eat * .05; body.rotation.x = up * .1 - lash * .22 + eat * .06; body.position.x = shiver; body.rotation.z = Math.sin(p) * .025 * k;
    head.rotation.x = up * .5 + eat * (.1 + Math.sin(t * 9) * .05) - lash * .55 + (up ? 0 : Math.sin(t * .8) * .06) + (s?.down ? .5 : 0); head.rotation.y = up ? 0 : Math.sin(t * .6) * .35 * (1 - k); head.position.z = neck[2] + lash * .1; extra?.(t, v, s, m);
  };
}
const eyes = (head, x, y, z, r, color) => { for (const s of [-1, 1]) add(head, ball(r, 0), color ? mat(color, { glow: .8 }) : dark(), [s * x, y, z]); };

export const FIERCE = {
  rootboar: g => brute(g, { coat: '#3a4658', pale: '#6d7f92', hoof: '#20262f', tall: .5, wide: .11, legs: [[.23, .36], [.2, -.42]], neck: [0, .1, .56],
    body: [[-.72, .2, .26, .06, .02], [-.45, .56, .56, .15, .02], [.05, .68, .72, .18, .06], [.42, .62, .7, .17, .1], [.66, .4, .46, .12, .06]], belly: [[-.4, .34, .2, .06, -.22], [.4, .4, .24, .07, -.2]],
    head: [[-.12, .4, .44, .11, .02], [.12, .38, .38, .1, -.02], [.36, .24, .24, .07, -.1], [.52, .2, .19, .05, -.13]],
    dress({ body, head, soft }) {
      const tusk = mat('#ece6cf', { rough: .5, rim: .4 }), moss = mat('#3f9c8d', { glow: .35, rough: .9 }), dot = mat('#7dfbe6', { glow: 1 }); add(head, cyl(.1, .1, .04, 8), soft, [0, -.13, .54], [PI / 2, 0, 0]); eyes(head, .15, .05, .22, .02);
      add(head, merge([-1, 1].flatMap(s => [[horn(.17, .045, 2.1, s * .08), [s * .13, -.12, .36], [2.7, 0, s * -.35]], [horn(.1, .03, 1.8, s * .05), [s * .11, -.13, .22], [2.8, 0, s * -.4]]])), tusk);
      const ears = [-1, 1].map(s => { const e = group(head, [s * .15, .18, -.02]); add(e, blade(.34, .13), soft, [0, 0, 0], [.2, s * .6, 0]); return { e, s }; });
      const UP = .28, ridge = group(body, [0, UP, 0]); add(ridge, merge([...Array(11)].map((_, i) => { const z = -.55 + i * .11; return [blade(.2 + Math.sin(i / 10 * PI) * .13, .055), [(i % 2 - .5) * .07, Math.min(.36 - Math.abs(z) * .16, .5 + z * .48) - UP, z], [-.75, 0, 0]]; })), moss); add(ridge, merge([-.3, -.05, .2, .38].map((z, i) => [ball(.04, 0), [(i % 2 - .5) * .22, .385 - Math.abs(z) * .12 - UP, z]])), dot);
      return (t, v, s, { up, hot }) => { ridge.scale.y = 1 + up * .3; for (const { e, s: q } of ears) e.rotation.set(-up * .9 + Math.sin(t * 1.9 + q * 2) * .15, 0, -q * (.7 - hot * .2 + (Math.sin(t * .7 + q) > .8 ? .35 : 0))); };
    } }),
  rimehorn: g => brute(g, { coat: '#d9e2ea', pale: '#f6f9fb', hoof: '#48525e', tall: .74, wide: .085, legs: [[.2, .34], [.19, -.4]], neck: [0, .3, .58],
    body: [[-.68, .24, .3, .07, .04], [-.42, .52, .56, .14, .02], [.05, .58, .62, .16, .02], [.4, .54, .66, .16, .06], [.64, .34, .44, .1, .16]], belly: [[-.45, .5, .3, .09, -.2], [.05, .56, .34, .1, -.24], [.5, .46, .36, .1, -.16]],
    head: [[-.12, .28, .32, .08, .02], [.1, .27, .29, .08, 0], [.32, .17, .19, .05, -.07], [.42, .12, .13, .04, -.09]],
    dress({ body, head, soft }) {
      const ice = mat('#8fd4f0', { rough: .15, rim: .8, glow: .3 }), pale = mat('#e9fbff', { rough: .2, glow: .5 }); eyes(head, .125, .06, .16, .024);
      add(head, merge([-1, 1].map(s => [horn(.23, .085, 4.6, s * .22, 13), [s * .1, .15, -.02], [.5, s * .25, 0]])), ice); add(head, merge([-1, 1].flatMap(s => [.35, .8, 1.3].map((a, i) => [cone(.03, .14, 4), [s * (.12 + i * .025), .175 - i * .06, -.06 - i * .05], [-a, 0, -s * .7]]))), pale);
      const beard = group(head, [0, -.14, .2]); add(beard, merge([-.05, 0, .05].map(x => [blade(.24, .05), [x, 0, 0], [PI, 0, x * 3]])), soft); const wool = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [ball(.15 + (i % 3) * .025, 0), [((i * 37) % 7 - 3) * .055, .26 + (i % 2) * .03, -.5 + i * .13], [i, i, 0]]); add(body, merge(wool), soft); add(body, ball(.1, 0), soft, [0, .12, -.72]);
      return t => { beard.rotation.x = Math.sin(t * 1.4) * .12; };
    } }),
  thunderhare(g) {
    const fur = mat('#6b6f9c', { rough: .9, rim: .5 }), soft = mat('#e4def5', { rough: .9, rim: .4 }), spark = mat('#f6e27a', { glow: 1 }), body = group(g, [0, .36, 0]); add(body, loft([[-.34, .2, .22, .06, .02], [-.16, .4, .42, .12, .03], [.08, .32, .34, .1, .04], [.24, .2, .24, .06, .08]]), fur); add(body, loft([[-.1, .2, .1, .03, -.15], [.18, .18, .14, .04, -.05]]), soft); add(body, ball(.11, 0), soft, [0, .1, -.36]);
    const head = group(body, [0, .17, .24], 'head'); add(head, loft([[-.1, .2, .2, .05], [.03, .23, .22, .06], [.14, .15, .14, .04, -.02], [.2, .07, .07, .02, -.03]]), fur); eyes(head, .1, .03, .09, .026); add(head, ball(.02, 0), soft, [0, -.02, .205]);
    const ears = [-1, 1].map(s => { const e = group(head, [s * .06, .1, -.04]); add(e, blade(.52, .075), fur); add(e, blade(.4, .04), spark, [0, .02, .014]); add(e, ball(.035, 0), spark, [0, .52, 0]); return { e, s }; }), hind = [-1, 1].map(s => { const l = group(body, [s * .17, -.05, -.16]); add(l, ball(.15), fur, [0, 0, 0]).scale.set(.6, 1, 1.1); add(l, box(.1, .06, .36, .02), soft, [s * .01, -.28, .06]); add(l, cyl(.05, .04, .22, 5), fur, [0, -.17, -.04], [.4, 0, 0]); return l; }), fore = [-1, 1].map(s => { const l = group(body, [s * .09, -.04, .17]); add(l, cyl(.045, .032, .3, 5), fur, [0, -.15, 0]); add(l, ball(.05, 0), soft, [0, -.29, .02]); return l; });
    const bolts = group(body), zig = merge([0, 1, 2, 3, 4].map(i => { const a = i * 1.257, x = Math.cos(a) * .27, z = Math.sin(a) * .32; return [[cone(.018, .2, 3), [x, .12, z], [Math.sin(a) * .9, 0, -Math.cos(a) * .9]], [cone(.014, .15, 3), [x * 1.3, .25, z * 1.3], [-Math.sin(a) * .8, 0, Math.cos(a) * .8]]]; }).flat()); add(bolts, zig, spark); condense(g);
    return (t, v, s) => {
      const { up, hot, lash, eat, walked } = mood(s), k = Math.min(1, v / .4), p = walked * 7, hop = Math.max(0, Math.sin(p)) * k, live = Math.sin(t * 43) > .1 - hot ? up : 0; body.position.y = .36 + hop * .14 + up * .1 + lash * .3 - eat * .03; body.rotation.x = -up * .55 + lash * .9 - hop * .15; head.rotation.x = up * .45 - lash * .4 + eat * (.3 + Math.sin(t * 11) * .08); head.rotation.y = up ? 0 : Math.sin(t * .9) * .5 * (1 - k);
      for (const { e, s: q } of ears) e.rotation.set(-.35 + up * .3 - k * .5 - lash * .9 - (s?.ears || 0) * 1.45, 0, -q * (.15 + up * .3 + (Math.sin(t * .8 + q * 2) > .9 ? .3 : 0)) + up * Math.sin(t * 37 + q) * .06); hind.forEach(l => { l.rotation.x = up * .5 - Math.sin(p) * .6 * k - lash * 1.5; }); fore.forEach((l, i) => { l.rotation.x = -up * 1.1 + Math.sin(p) * .6 * k - lash * .8 + (up ? Math.sin(t * 15 + i * PI) * .3 * up : 0); }); bolts.scale.setScalar(live > .3 ? .8 + hot * .5 + Math.sin(t * 61) * .15 : .001); bolts.rotation.y = Math.floor(t * 14) * 1.7;
    };
  },
  galewarden(g) {
    const back = mat('#3d5068', { rough: .6, rim: .45 }), pale = mat('#eef2ee', { rough: .7, rim: .4 }), wing = mat('#4f6a86', { rough: .6, rim: .4, double: true }), tip = mat('#f2b84c', { rough: .6, rim: .3, double: true }), beak = mat('#e98f3c', { rough: .45 }), body = group(g, [0, .55, 0]);
    add(body, loft([[-.44, .12, .1, .03, .06], [-.2, .42, .42, .12, .02], [.1, .5, .52, .14, .02], [.32, .3, .36, .09, .1]]), back); add(body, loft([[-.15, .3, .2, .06, -.14], [.16, .4, .32, .1, -.1], [.36, .24, .28, .07, .02]]), pale);
    const neck = group(body, [0, .16, .28]); add(neck, loft([[-.04, .24, .24, .06], [.16, .19, .19, .05], [.3, .18, .18, .05]]), pale, [0, 0, 0], [-1.05, 0, 0]); const head = group(neck, [0, .3, .16], 'head'); add(head, loft([[-.12, .17, .17, .05], [.02, .22, .21, .06], [.13, .13, .13, .04]]), pale); add(head, loft([[.1, .1, .11, .03], [.28, .07, .09, .02, -.01], [.38, .03, .08, .01, -.05]]), beak); eyes(head, .095, .035, .06, .024); const crest = group(head, [0, .08, -.06]); add(crest, merge([-.35, 0, .35].map(a => [blade(.3, .05), [Math.sin(a) * .03, 0, 0], [-.7, 0, -a]])), tip);
    const quill = (l, w, x, z, turn, s) => { const v = [[0, 0], [w, l * .3], [w * .5, l], [-w * .5, l * .8], [-w * .6, l * .2]].map(([p, q]) => { const c = Math.cos(turn), n = Math.sin(turn); return [s * (x + q * c - p * n), 0, z - q * n - p * c]; }), a = []; for (let i = 1; i < 4; i++) a.push(...v[0], ...v[i], ...v[i + 1]); const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(a, 3)); geo.computeVertexNormals(); return geo; };
    const wings = [-1, 1].map(s => { const w = group(body, [s * .2, .16, .1]), o = group(w, [s * .62, 0, 0]); add(w, merge([0, 1, 2, 3].map(i => [quill(.62, .13, i * .14, -.02, 1.1, s), [0, i * .004, 0]]).concat([[box(.66, .06, .12, .02), [s * .31, 0, .05]]])), wing); add(o, merge([0, 1, 2, 3, 4].map(i => [quill(.72 - i * .04, .1, i * .035, .02, 1.05 - i * .24, s), [0, i * .005, 0]])), wing); add(o, merge([1, 3].map(i => [quill(.3, .08, .16 + i * .06, -.34 + i * .12, 1.05 - i * .24, s), [0, i * .005 + .0035, 0]])), tip); return { w, o, s }; });
    const tail = group(body, [0, .06, -.4]); add(tail, merge([-.3, 0, .3].map(a => [box(.12, .02, .42, .005), [Math.sin(a) * -.12, 0, -.18], [0, a, 0]])), back); const pins = [-1, 1].map(s => { const l = group(body, [s * .13, -.2, 0]); add(l, cyl(.028, .035, .34, 5), beak, [0, -.17, 0]); add(l, merge([-.45, 0, .45].map(a => [cone(.028, .18, 4), [Math.sin(a) * .07, -.33, Math.cos(a) * .07], [PI / 2, 0, -a]])), beak); return l; }); condense(g);
    return (t, v, s) => {
      const { up, hot, lash, eat, walked } = mood(s), k = Math.min(1, v / .3), p = walked * 8, beat = Math.sin(t * 9) * up * (.25 + hot * .2); body.position.y = .55 + Math.abs(Math.sin(p)) * .02 * k + up * .05 + lash * .35; body.rotation.x = -up * .32 + lash * .75; pins.forEach((l, i) => { l.rotation.x = Math.sin(p + i * PI) * .5 * k + up * .32 - lash * 1.4; });
      for (const { w, o, s: q } of wings) { w.rotation.set(0, q * lerp(1.45, .12, up), q * (lerp(-.28, .75, up) + beat - lash * .9)); w.scale.setScalar(lerp(.7, 1, up)); o.rotation.set(0, q * lerp(.28, .1, up), q * (lerp(0, .25, up) + Math.sin(t * 9 - .8) * .3 * up)); }
      neck.rotation.x = lerp(0, -.15, up) + lash * .8 + eat * (1 + Math.sin(t * 5) * .15) + (up ? 0 : Math.sin(t * .7) * .05); head.rotation.x = up * .3 - lash * .3 - eat * .3; head.rotation.y = up || eat ? 0 : Math.sin(t * .5) * .7 * (1 - k); crest.rotation.x = -up * -.7 + Math.sin(t * 2) * .05; tail.rotation.x = up * -.35;
    };
  },
  gateclaw(g) {
    const shell = mat('#3f7f86', { rough: .4, rim: .55 }), pale = mat('#e4d3b0', { rough: .7, rim: .3 }), bronze = mat('#b07a40', { rough: .45, metal: .35, rim: .4 }), lamp = mat('#ffd98a', { glow: .9 }), body = group(g, [0, .4, 0]); add(body, cyl(.3, .56, .26, 9), shell, [0, .12, -.04]).scale.z = .85; add(body, cyl(.56, .42, .2, 9), pale, [0, -.1, -.04]).scale.z = .85; add(body, merge([...Array(5)].map((_, i) => { const a = i / 5 * 6.283; return [ball(.055, 0), [Math.sin(a) * .36, .16, Math.cos(a) * .3 - .04]]; })), pale); add(body, merge([[cyl(.07, .1, .16, 5), [.1, .3, -.14], [.1, 0, -.2]], [cyl(.05, .08, .22, 5), [-.08, .32, -.2], [-.15, 0, .15]]]), mat('#d9886a', { rough: .8 }));
    const stalks = [-1, 1].map(s => { const e = group(body, [s * .13, .09, .33]); add(e, cyl(.022, .03, .17, 5), shell, [0, .08, 0]); add(e, ball(.055, 1), lamp, [0, .18, 0]); add(e, ball(.028, 0), dark(), [0, .185, .045]); return { e, s }; }), legs = [-1, 1].flatMap(s => [-1, 0, 1].map(i => { const l = group(body, [s * .46, -.08, i * .22 - .08]); add(l, box(.32, .09, .1, .02), shell, [s * .13, .07, 0], [0, 0, s * .45]); add(l, cone(.06, .46, 5), shell, [s * .3, -.12, 0], [PI, 0, s * -.12]); return l; }));
    // The big claw: a ribbed plate with a wheel on it, as wide as the animal
    const arm = group(body, [-.4, 0, .26]); add(arm, box(.16, .15, .5, .04), shell, [.02, 0, .18], [0, .3, 0]); const gate = group(arm, [.2, .06, .42]); add(gate, box(.92, .66, .11, .05), bronze); add(gate, merge([-.3, -.1, .1, .3].map(x => [box(.055, .58, .05, .012), [x, 0, .065]])), shell); add(gate, new T.TorusGeometry(.14, .028, 5, 12), pale, [0, .04, .115]); add(gate, merge([0, 1, 2].map(i => [box(.26, .026, .026, .005), [0, .04, .115], [0, 0, i * 1.047]])), pale); add(gate, merge([-.36, -.18, 0, .18, .36].map(x => [cone(.05, .13, 4), [x, -.37, 0], [PI, 0, 0]])), pale);
    const small = group(body, [.44, -.02, .28]); add(small, box(.09, .08, .24, .02), shell, [0, 0, .1]); add(small, cone(.06, .22, 5), pale, [-.02, 0, .32], [PI / 2, 0, 0]); add(small, cone(.04, .18, 5), pale, [.05, .02, .29], [PI / 2, .3, 0]); condense(g);
    return (t, v, s) => {
      const { up, hot, lash, eat, walked } = mood(s), wave = s?.treat === 'wave' && s.friend ? 1 : 0, p = walked * 7, k = Math.min(1, v / .35), grind = up * hot * Math.sin(t * 34) * .02; legs.forEach((l, i) => { l.rotation.y = Math.sin(p + i * 2.1) * .32 * k; l.rotation.z = Math.max(0, Math.cos(p + i * 2.1)) * .2 * k; }); body.position.y = .4 + up * .1 + Math.abs(Math.sin(p)) * .015 * k - eat * (1 - wave) * .08; body.rotation.x = -up * .2 + lash * .4; body.position.x = grind;
      arm.rotation.x = -.05 - up * .95 + lash * 1.5 - wave * (.8 + Math.sin(t * 6) * .3) + Math.sin(t * 1.1) * .02; gate.rotation.x = up * .75 - lash * .9 + wave * .5; gate.position.x = .2 + grind * 2; const shut = s?.shut || 0; for (const l of legs) l.scale.setScalar(1 - shut * .75); body.position.y -= shut * .2; arm.position.x = -.4 + shut * .22; arm.position.z = .26 - shut * .1; small.scale.setScalar(1 - shut * .9); for (const { e } of stalks) e.scale.setScalar(1 - shut * .9);       // legs in, gate shut
      small.rotation.set(-.2 - up * .5 + Math.sin(t * 2.3) * .08, -.2 - up * .3, 0); for (const { e, s: q } of stalks) e.rotation.set(up * .4, 0, -q * (.18 + Math.sin(t * .8 + q) * .12));
    };
  },
};
// The galewarden's nest, with two eggs in it
export function nest() {
  const g = new T.Group(), twig = mat('#8a7355', { rough: 1, rim: .2 }), egg = mat('#dfeef0', { rough: .4, rim: .5 }); add(g, merge([...Array(34)].map((_, i) => { const a = i * 2.4, r = .62 + (i % 4) * .055; return [cyl(.022, .03, .62, 4), [Math.sin(a) * r, .06 + (i % 5) * .05, Math.cos(a) * r], [PI / 2, 0, a + PI / 2 + (i % 3 - 1) * .35]]; })), twig); add(g, cyl(.6, .5, .08, 10), mat('#c9b48a', { rough: 1 }), [0, .05, 0]); for (const [x, z] of [[-.13, .05], [.14, -.04]]) add(g, ball(.12, 1), egg, [x, .17, z]).scale.y = 1.25; return g;
}
