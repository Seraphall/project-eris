// Who sits where in the wildlife bay. No rendering, so the tests can use it. The model is in bay.js.
// Where guests go: x, height over the floor, z, and the way they face
export const SEATS = { nest: [-1.02, .2, -.5, .5], pool: [1.25, .02, -.42, -.55], perch: [.78, 1.36, -1.28, -.2], mat: [-1.3, .1, 1.02, .75], mat2: [-.42, .1, 1.35, .25], table: [.16, .6, -1.12, .1], pad: [1.2, .09, 1.12, -.35] };
const SWIMS = ['lullseal', 'rillotter', 'tilecrab', 'skitter'];
export const BIG = ['dewback', 'moonhart', 'anchorback', 'mufflox', 'gardenback'];
export const FLIES = ['duskwing', 'petalwing', 'thrumble', 'ribbonray', 'cinderwing', 'lamplet'];
// Their size in the bay, so that they fit their seats
export const SIZE = { skitter: 1.2, glintmole: 1.1, sillmarten: 1.05, moonhart: .62, dewback: .72, duskwing: 1.5, petalwing: 1.5, thrumble: 1.6, lullseal: .62, knockshell: 1.5, anchorback: .52, puffkit: 1.3, ribbonray: 1.5, mufflox: .5, pipfox: 1.15, cinderwing: 1.6, rillotter: .8, tilecrab: 1.2, gardenback: .4, lamplet: 1.5, tuftling: 1.25, capling: 1.2, dunepip: 1.25, mosshare: 1, rootpup: 1.05 };
// Gives everyone who is home a seat, the big ones first. Returns { id: seat }. Whoever finds none is not on show.
export function seat(ids) {
  const free = new Set(['nest', 'pool', 'perch', 'mat', 'mat2']), out = {};
  for (const id of [...ids].sort((a, b) => BIG.includes(b) - BIG.includes(a))) {
    const want = BIG.includes(id) ? ['nest'] : FLIES.includes(id) ? ['perch'] : SWIMS.includes(id) ? ['pool', 'mat', 'mat2'] : ['mat', 'mat2', 'nest'], s = want.find(k => free.has(k));
    if (s) { free.delete(s); out[id] = s; }
  }
  return out;
}
