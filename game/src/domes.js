// Where everything lives in the ecodomes, at the bases and in the ship's observatory. No rendering.
// Each entry of a log has a spot: [angle around the dome, distance from the middle, size, how it moves].
// Ways to move: { walk: metres a second, side: true if it walks sideways }, { fly: height } or { hop: true }.
// Walkers go round on a path of their own, and flyers on a ring in the air. Those that share a ring have the same distance and speed, or height, so they never catch up with each other.
// Nothing may touch anything else or the glass. test/domes.test.js measures the models, and says which ones do.
export const DOMES = {
  meadow: {       // Sedgemere
    belltree: [0, 0, .33], bellfern: [.5, 1.77, .72], threadgrass: [1.92, 1.94, .62], thirstbulb: [3.11, 1.78, .85], lily: [4.84, 1.57, .577], reed: [5.27, 1.91, .55],
    gate: [6.22, 1.84, .2], pump: [1.64, 1.98, .177], turbine: [5.58, 1.67, .14], tablet: [2.8, 1.23, .42], sedge: [4.26, 1.2, .6], keeper: [.26, 1.87, .3],
    asked: [2.37, 2.1, .3], given: [3.21, .36, .3], quiet: [5.74, .37, .3], kept: [5.49, 2.1, .3], hopper: [5.94, 1.29, .8, { hop: true }], heron: [1.61, 1.6, .55],
    cupsnail: [3.3, 1.44, .7], tuftling: [2.85, 1.76, .8], ridgeclaw: [4.2, 1.69, .4], sunbulb: [1.19, 1.73, .85], springbulb: [.14, 1.28, .6], cliffcup: [2.61, 1.89, .8],
    firstdam: [2.13, 1.49, .15], fallwheel: [2.54, 1.51, .3], damnote: [2.3, 1.19, .3], yearstones: [.84, 1.94, .3], latebloom: [1.75, 1.2, .7], cistern: [3.72, 1.77, .2],
    dripstar: [2.12, 1.96, .8], wellnewt: [4.04, 1.27, .9], raingauge: [1.37, 1.3, .4], lakenote: [5.73, 2.1, .3], waterwheel: [.67, 1.33, .13],
    dewback: [5.45, .69, .36, { walk: .26 }], skitter: [2.31, .69, .75, { walk: .26, side: true }], petalwing: [3.53, 1.09, .8, { fly: 1.24 }], wren: [.38, 1.09, 1, { fly: 1.24 }],
  },
  forest: {       // Gloamwold
    veilwood: [0, 0, .3], hushcap: [.62, 1.78, .75], nightbell: [1.9, 1.66, .68], starmoss: [3.38, 1.78, .9], glarevine: [5.61, 1.7, .6], lamp: [1.27, 1.85, .158],
    eye: [1.65, 2.02, .24], mirror: [4.64, 1.38, .25], well: [4.75, 1.92, .22], plate: [6.08, 1.92, .42], skyglass: [.33, 1.83, .26], cradled: [5.07, 1.55, .3],
    firstlight: [1.12, 1.91, .85], hushowl: [5.01, 2.02, .5], mistback: [2.19, 1.77, .6], capling: [4.53, 1.67, .75], rootboar: [5.27, 1.8, .36], stingbell: [2.34, 1.43, .55],
    moonbell: [4.29, 1.98, .6], ghostbell: [.91, 2, .6], crowntree: [2.66, 1.75, .192], stairfungus: [3.91, 1.64, .4], tiedlamp: [1.47, 1.74, .35], crownnote: [5.81, 2.09, .28],
    drinkroot: [3.07, 1.86, .3], mothclock: [3.15, .48, .19],
    moonhart: [6.02, .95, .32, { walk: .26 }], glintmole: [3.92, .95, .55, { walk: .26 }], duskwing: [4.28, 1.19, .645, { fly: 1.17 }], emberfly: [.09, 1.19, .688, { fly: 1.17 }], veilswift: [2.18, 1.19, .516, { fly: 1.17 }], barkling: [1.83, .95, .9, { walk: .26 }],
  },
  coast: {       // Stillsound
    windbow: [0, 0, .37], tidebloom: [6.26, 1.97, .7], saltpillow: [2.14, 1.8, .7], whisperreed: [5.16, .48, .43], seasilk: [5.93, 1.89, .7], horn: [1.31, 1.99, .15],
    stone: [1.89, 1.62, .223], sand: [2.72, 1.83, .3], beacon: [.26, .47, .052], slate: [4.39, .38, .344], barge: [4.97, 1.82, .12], ear: [.52, 1.93, .22],
    tally: [.24, 2.02, .28], sunk: [.96, 1.74, .16], catchring: [3.44, 1.96, .22], silverskip: [.07, 1.46, .35], sailback: [1.52, 1.82, .6], dunepip: [3.01, 1.96, .8],
    galewarden: [4.34, 1.79, .42], humpillow: [1.74, 1.94, .6], pearlpillow: [3.87, 1.86, .65], bellkelp: [3.18, .43, .4], quietscale: [4.63, 1.59, .13], weighbell: [1.81, .46, .28],
    covenote: [3.27, 1.6, .28], fogcatcher: [5.62, 1.76, .15],
    lullseal: [6.05, .97, .4, { walk: .15 }], knockshell: [4.48, .97, .8, { walk: .15 }], tidestilt: [2.91, .97, .34, { walk: .15 }], thrumble: [1.63, 1.49, .612, { fly: .79 }], foamgull: [4.77, 1.49, .408, { fly: .79 }], tipplover: [1.34, .97, .9, { walk: .15 }],
  },
  ice: {       // Hoarfell
    rimepine: [0, 0, .33], emberbud: [4.45, 1.82, .76], frostlace: [1.55, 1.83, .85], wakebloom: [.73, 1.44, .577], hearthmoss: [5.48, 1.9, .9], emberwell: [1.1, 1.78, .3],
    hearth: [.15, 1.56, .27], chillstack: [.49, 1.81, .121], engine: [3.44, 1.68, .125], sunbowl: [4.08, 1.74, .33], sunsled: [4.75, 1.58, .177], fifth: [1.57, 1.35, .344],
    liftarm: [5.98, 2.04, .17], thawed: [5.15, 1.31, .26], bellyskid: [1.87, 1.33, .62], slumberback: [2.85, 1.71, .26], flurrykin: [2.57, 1.91, .7], mosshare: [2.01, 2, .56],
    rimehorn: [5.77, 1.73, .36], thawlace: [6.09, 1.65, .602], dawnlace: [.71, 1.87, .75], lensleaf: [1.81, 1.92, .837], icestair: [2.21, 1.69, .17], warmtap: [.02, 2.06, .4],
    icenote: [2.4, 2, .241], bottomlily: [5.13, 1.8, .6], snowbell: [5.76, 1.3, .14],
    mufflox: [4.37, .87, .34, { walk: .21 }], pipfox: [1.23, .87, .75, { walk: .21 }], cinderwing: [4.69, .91, 1, { fly: 1.21 }], thawgoose: [.5, .91, .45, { fly: 1.21 }], glassfin: [2.59, .91, .7, { fly: 1.21 }],
  },
  sky: {       // Driftholm
    driftpine: [0, 0, .36], tetherbloom: [6.28, 1.95, .6], skyplum: [2.95, 1.96, .5], cloudmoss: [3.88, 1.93, .7], raincup: [5.34, .96, .62], lifter: [1.29, 1.93, .17],
    ballast: [2.01, 1.92, .3], callpost: [2.62, 1.92, .3], slingwheel: [4.87, .69, .19], loadchart: [3.9, .79, .28], quaynote: [4.63, 2.03, .26], loadtally: [5.36, 1.97, .4],
    mooring: [5.88, .82, .1], dripnewt: [4.84, 2.07, .7], rootpup: [3.35, 1.89, .7], thunderhare: [5.15, 1.97, .55], liftbloom: [.43, 1.98, .5], stormbloom: [.21, 2, .5],
    whistlegrass: [1.7, 1.9, .75], windring: [2.64, .76, .17], ringpost: [3.59, 2.02, .36], nestnote: [.63, 2.09, .28], kitewinch: [.77, .67, .2],
    anchorback: [1.64, 1.46, .26, { walk: .1 }], puffkit: [4.79, 1.46, .75, { walk: .1 }], ribbonray: [2.87, .99, .8, { fly: 1.22 }], cloudwhale: [4.13, .99, .1, { fly: 1.22 }], drizzlebell: [5.38, .99, .6, { fly: 1.22 }], kitefinch: [.36, .99, .7, { fly: 1.22 }],
    hoopray: [1.61, .99, .7, { fly: 1.22 }],
  },
  city: {       // Fathomstead
    lanternkelp: [0, 0, .32], sillbloom: [1.26, 1.6, .7], tileweed: [2.01, 1.63, .8], cupcoral: [3.58, 1.9, .8], stairmoss: [5.25, 1.31, 1], sluice: [6.27, 1.97, .28],
    skiff: [1.59, 1.87, .16], tidegauge: [2.61, 1.76, .2], waterlines: [3.06, 1.7, .19], worldgate: [3.3, 1.45, .12], seamouth: [4.33, 1.78, .17], welldoor: [5.17, 1.98, .16],
    lowstone: [5.5, 2, .4], shells: [5.77, 1.88, .34], asker: [.33, 1.59, .32], tilecrab: [1.63, 1.29, .8], gutterfrog: [2.78, 1.4, 1], sillmarten: [4.94, 1.66, .8],
    gateclaw: [3.88, 1.52, .36], tidelamp: [5.93, 1.53, .6], goldkelp: [6.27, 1.53, .22], tidelace: [2.87, 1.91, .5], currentgate: [.95, 1.18, .14], stillheart: [2.36, 1.76, .24],
    deepnote: [3.15, 1.07, .28], boatbasin: [.76, 1.81, .15],
    gardenback: [4.59, .62, .28, { walk: .15 }], rillotter: [1.45, .62, .6, { walk: .15 }], lamplet: [5.1, .9, 1, { fly: 1.23 }], threadfin: [.39, .9, .3, { fly: 1.23 }], rooftern: [1.96, .9, .6, { fly: 1.23 }], drifteel: [3.53, .9, .6, { fly: 1.23 }],
  },
};
