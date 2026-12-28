// What lives, falls and grows on each planet besides its puzzle. Only data, so levels and tests can use it.
//   weather: { kind: { when(now), layers, cloud, fog, far, tone, mist, splash, loops, bow, flash, wet, name, text } }  see weather.js and weatherview.js
//   plots: [x, z, plant, what grows between it if not mix] and how wide they are, see plots.js
//   light: true draws less of everything that falls
//   beasts: { id: { n, way, ... } }, see wild.js
// Nothing here is needed to heal a planet. Names and texts are first drafts for Koji to change.
import { MENDS, offMend } from '../mend/rules.js';
import { HERDS } from '../herds.js';
import { PONDS } from '../level.js';
import { STORMS, offHazard } from '../danger/hazards.js';
import { offThin } from '../danger/thin.js';
import { offPlots } from './plots.js';

const CUT = 'The living ground has been cut out here, in a neat six-sided piece, and carried away. Nothing has grown back since.';
export const WORLDS = {
  meadow: {
    weather: {
      dust: { when: w => w.health < .85 ? 1 - w.health * .7 : 0, layers: ['dust', 'leaves'], cloud: .4, fog: .4, far: 58, tone: '#e3c48c', loops: { bluster: .5 }, name: 'A dry wind', text: 'It picks up whatever the soil can no longer hold on to.' },
      rain: { when: w => w.health > .3 ? .5 + w.health : 0, layers: ['rain'], cloud: .8, fog: .35, far: 62, tone: '#a3b3b2', splash: true, loops: { shower: .8 }, bow: true, wet: 1, flash: .3, name: 'Rain', text: 'The first drops in a very long time. Somewhere up in the trees, little bells are ringing.' },
      mist: { when: w => w.health > .3 ? .35 + w.gold * 1.4 : 0, layers: [], cloud: .25, fog: .7, far: 44, tone: '#dfe6d6', mist: .8, name: 'Mist', text: 'It rises from the ponds and lies down in the grass.' },
    },
    wide: 3.1, plots: [[-14.5, 12, 'threadgrass'], [-32, -19, 'thirstbulb'], [-19, 34, 'threadgrass'], [24, 1.5, 'thirstbulb']], mix: 'bellfern', grass: '#86bb62', soil: ['#6e5945', '#7fae5c'], cut: CUT, sick: 'It is as dry as paper. Water has to reach it before anything will hold.',
    beasts: { heron: { n: 2, way: 'wade', tall: 1, pools: PONDS }, cupsnail: { n: 3, way: 'creep', kind: 'rain', tall: .25 }, tuftling: { n: HERDS.meadow.tuftling, way: 'nest', tall: .25, gait: 'hop' }, ridgeclaw: { n: HERDS.meadow.ridgeclaw, way: 'fierce', tall: .55, homes: [[37, -7], [21, 31]] } },
    reach: { heron: 9, cupsnail: 5, ridgeclaw: 9 }, size: { heron: [.45, .6, 1], cupsnail: [.35, .25, .25], tuftling: [.35, .3, .25], ridgeclaw: [.75, .6, .55] },
    dome: { heron: [1.75, 1.3, .55], cupsnail: [.2, 1.18, .7], tuftling: [3, 1.35, .8], ridgeclaw: [4.25, 1.45, .4] },
  },
  forest: {
    weather: {
      mist: { when: () => .8, layers: [], fog: .35, far: 56, tone: '#4d7a90', mist: 1, name: 'Ground mist', text: 'It comes up between the roots and glows a little wherever something is glowing under it.' },
      spores: { when: w => w.health > .2 ? .9 : 0, layers: ['spores'], tone: '#35566a', name: 'Sporefall', text: 'The hushcaps have all let go at once. It looks like snow that is still deciding where to land.' },
      stars: { when: w => w.health > .95 ? 1.1 : 0, layers: [], tone: '#35566a', meteors: true, name: 'Falling stars', text: 'Look up. They were always there, and it was only too bright to see them.' },
    },
    wide: 3.1, plots: [[-9, 27, 'hushcap'], [9, -14, 'nightbell'], [-35, -8, 'hushcap'], [25, -26, 'nightbell']], mix: 'starmoss', grass: '#39707a', soil: ['#33323f', '#2f6a58'], cut: CUT, sick: 'The lamps shine straight down on it. Nothing from this forest will root in that much light.',
    beasts: { mistback: { n: 3, way: 'creep', kind: 'mist', tall: .25 }, capling: { n: HERDS.forest.capling, way: 'nest', tall: .3 }, rootboar: { n: HERDS.forest.rootboar, way: 'fierce', tall: .6, homes: [[-27.5, -29], [17.5, 31]] }, veilswift: { n: 5, way: 'flock', from: .3, tall: .2 } },
    reach: { veilswift: 9, mistback: 5.5, rootboar: 10, stingbell: 5 }, size: { mistback: [.45, .3, .25], capling: [.35, .4, .3], veilswift: [.4, .3, .2], rootboar: [.8, .55, .6], stingbell: [.35, .4, .4] },
    dome: { mistback: [2.7, .78, .6], capling: [4.3, .82, .75], veilswift: [1.4, .75, .6, { fly: 1.5 }], rootboar: [5.3, 1.45, .36] },
  },
  coast: {
    weather: {
      fog: { when: w => .7 + w.gold * .6, layers: [], cloud: .5, fog: .6, far: 46, tone: '#cdd9da', mist: .8, name: 'Sea fog', text: 'It walks in from the water without a sound, and stops at the dunes.' },
      squall: { when: () => .9, layers: ['slant'], cloud: .85, fog: .35, far: 60, tone: '#8f9fa8', splash: true, loops: { shower: .6, bluster: .55 }, wet: 1, bow: true, flash: .45, name: 'A squall', text: 'Short, loud and salty. Something on this beach has been waiting for the wind.' },
      petals: { when: w => w.health > .7 ? .9 : 0, layers: ['petals'], tone: '#f3d6dc', loops: { bluster: .25 }, name: 'Petal wind', text: 'Half the coast is in the air, looking for the other half.' },
    },
    wide: 3.1, plots: [[-9.5, -5.5, 'saltpillow'], [-41, 8.5, 'whisperreed'], [20, -1, 'saltpillow'], [12.5, 29.5, 'whisperreed']], mix: 'tidebloom', grass: '#8fbf7c', soil: ['#8d8068', '#8fb87a'], cut: CUT, sick: 'The sand jumps with every call of the horns. Roots can\'t keep hold of ground that never lies still.',
    beasts: { sailback: { n: 3, way: 'dash', kind: 'squall', tall: .25 }, dunepip: { n: HERDS.coast.dunepip, way: 'nest', tall: .25, gait: 'hop' }, galewarden: { n: HERDS.coast.galewarden, way: 'fierce', tall: .7, roam: 1, homes: [[-27.5, 14.5], [19, 14]] }, foamgull: { n: 5, way: 'flock', from: .2, tall: .3, shore: true } },
    reach: { foamgull: 9, sailback: 7, galewarden: 10 }, size: { sailback: [.45, .4, .25], dunepip: [.35, .35, .25], foamgull: [.4, .3, .3], galewarden: [.6, .7, .6] },
    dome: { sailback: [1.75, 1.3, .6], dunepip: [2.85, 1.32, .8], foamgull: [2.2, .7, .6, { fly: 1.55 }], galewarden: [4.3, 1.45, .42] },
  },
  ice: {
    weather: {
      snow: { when: w => w.health < .95 ? 1.1 : .8, layers: ['snow'], cloud: .7, fog: .5, far: 50, tone: '#c9d6e4', name: 'Fresh snow', text: 'Big, slow flakes, straight down. Something is having a wonderful time under it.' },
      glitter: { when: w => .4 + (1 - w.night) * .5, layers: ['glitter'], tone: '#e6eef8', name: 'Diamond dust', text: 'The air itself has frozen, into pieces too small to catch.' },
      shower: { when: w => w.health > .95 ? .8 : 0, layers: ['snow', 'glitter'], cloud: .12, fog: .1, far: 80, tone: '#dcebf8', bow: true, name: 'Sunlit snow', text: 'It is snowing out of a clear sky, and every flake has a small light of its own.' },
    },
    wide: 3.1, plots: [[-24, -1.5, 'emberbud'], [9, -22, 'frostlace'], [18, 23, 'emberbud'], [-10.5, 14, 'frostlace']], mix: 'wakebloom', grass: '#8fb7a2', soil: ['#6a5a50', '#86ab98'], cut: CUT, sick: 'It is frozen as deep as the scanner can see. This will have to wait until the ground is warm.',
    beasts: { flurrykin: { n: 3, way: 'leap', kind: 'snow', tall: .2 }, mosshare: { n: HERDS.ice.mosshare, way: 'nest', tall: .3, gait: 'hop' }, rimehorn: { n: HERDS.ice.rimehorn, way: 'fierce', tall: .8, homes: [[-36.5, 11.5], [23.5, 34]] }, thawgoose: { n: 5, way: 'flock', from: .2, tall: .45 } },
    reach: { thawgoose: 9, flurrykin: 6, rimehorn: 10 }, size: { flurrykin: [.4, .3, .25], mosshare: [.4, .4, .3], thawgoose: [.45, .5, .4], rimehorn: [.75, .7, .75] },
    dome: { flurrykin: [2.7, .85, .7], mosshare: [2.9, 1.36, .7], thawgoose: [2.4, .75, .45, { fly: 1.5 }], rimehorn: [4.3, 1.45, .36] },
  },
  sky: {
    weather: {
      rain: { when: () => 1, layers: ['rain', 'lifted'], cloud: .6, fog: .3, far: 90, tone: '#a9abc6', splash: true, loops: { shower: .7 }, bow: true, wet: 1, name: 'Rain', text: 'Down here, and up over there. Where nothing has any weight, it hasn\'t made up its mind.' },
      bank: { when: () => .7, layers: [], cloud: .5, fog: .75, far: 40, tone: '#e4e4f2', mist: 1, name: 'Inside a cloud', text: 'One of them has drifted up and is passing straight through the islands. It is cold and smells of rain.' },
      seeds: { when: w => w.health > .2 ? .9 : 0, layers: ['fluff'], tone: '#f1ecdf', loops: { bluster: .3 }, name: 'Seed wind', text: 'Every tetherbloom has let go of its string.' },
    },
    wide: 2.5, plots: [[12, 17, 'tetherbloom'], [-36.5, .5, 'skyplum'], [41.5, -4.6, 'tetherbloom'], [-6, -41, 'skyplum']], mix: 'cloudmoss', grass: '#7cc272', soil: ['#75604f', '#86c67c'], cut: CUT, sick: 'The loose soil lifts off as soon as ERIS touches it. This island needs its weight back first.',
    beasts: { drizzlebell: { n: 3, way: 'drift', kind: 'rain', tall: 0 }, rootpup: { n: HERDS.sky.rootpup, way: 'nest', tall: .3 }, thunderhare: { n: HERDS.sky.thunderhare, way: 'fierce', tall: .5, roam: 1.8, homes: [[1.5, -42], [-22, -3]] }, kitefinch: { n: 5, way: 'flock', from: .2, tall: .2 } },
    reach: { kitefinch: 9, drizzlebell: 7, thunderhare: 9 }, size: { drizzlebell: [.4, .3, .5], rootpup: [.4, .35, .3], kitefinch: [.35, .25, .2], thunderhare: [.5, .55, .45] },
    dome: { drizzlebell: [2.8, .8, .6, { fly: .9 }], rootpup: [3, 1.38, .7], kitefinch: [1.2, .75, .7, { fly: 1.5 }], thunderhare: [4.3, 1.45, .55] },
  },
  // The heaviest planet to draw, so its weather is made of light and one thin layer at a time: no mist sheets, and fewer drops
  city: {
    weather: {
      rain: { when: w => w.health > .95 ? .8 : 1, layers: ['rain'], cloud: .75, fog: .3, far: 70, tone: '#9db4b6', splash: true, loops: { shower: .75 }, bow: true, wet: 1, flash: .2, name: 'Rain', text: 'It runs from roof to street and from street to sea, the way the city was built to let it.' },
      smoke: { when: w => .7 + w.gold * .5, layers: [], cloud: .35, fog: .75, far: 48, tone: '#d3dfda', name: 'Sea smoke', text: 'The far roofs go first, then the streets. The lights in the windows stay.' },
      glimmer: { when: w => w.health > .95 ? w.night * 1.8 : 0, layers: ['glimmer'], tone: '#1b4659', name: 'Glimmer', text: 'The lantern kelp has let go of its smallest floats. They come up out of the water, and keep going.' },
    },
    light: true, wide: 2.2, plots: [[24.5, -.5, 'sillbloom'], [-33.5, 9.5, 'sillbloom'], [-3.2, 14.5, 'lanternkelp', 'cupcoral'], [-10.5, -8.5, 'lanternkelp', 'cupcoral']], mix: 'stairmoss', grass: '#86bd78', soil: ['#6b6256', '#7fae72'],
    cut: 'A neat six-sided piece of paving was taken up here, and never put back. The soil under it is old, and very tired.', sick: 'The sea still comes and goes over it. Nothing will hold until the water has settled.',
    beasts: { gutterfrog: { n: 2, way: 'leap', kind: 'rain', tall: .15 }, sillmarten: { n: HERDS.city.sillmarten, way: 'nest', tall: .25, seat: MENDS.city }, gateclaw: { n: HERDS.city.gateclaw, way: 'fierce', tall: .6, homes: [[37, 19], [-38, 19]] }, rooftern: { n: 3, way: 'flock', from: .2, tall: .2 } },
    reach: { rooftern: 9, gutterfrog: 6, gateclaw: 9 }, size: { gutterfrog: [.35, .25, .2], sillmarten: [.4, .3, .25], rooftern: [.4, .3, .2], gateclaw: [.85, .65, .6] },
    dome: { gutterfrog: [2.75, 1.36, 1], sillmarten: [5, 1.4, .8], rooftern: [2.4, .75, .6, { fly: 1.55 }], gateclaw: [3.6, 1.45, .36] },
  },
};
// Is a spot clear of a planet's cut ground? Its own plants and grass stay off it.
export const uncut = (id, x, z) => offPlots(WORLDS[id], x, z) && offMend(id, x, z) && (id === 'meadow' ? offThin(x, z) : offHazard(id, x, z));       // and clear of the old machine, see mend/rules.js, and of thin ground
// A place where a hurt animal can lie in peace: with room around it to all of that, and not in the home of something that defends it
export const calm = (id, x, z) => [[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]].every(([p, q]) => uncut(id, x + p, z + q)) && Object.values(WORLDS[id].beasts).every(b => (b.homes || []).every(([p, q]) => Math.hypot(p - x, q - z) > 9)) && (id !== 'sky' || STORMS.every(p => Math.hypot(x - p.x, z - p.z) > p.r + 1.5));
