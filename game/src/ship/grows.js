// What grows in the planters in the navigation room: three kinds of plants from each world, the low one last because it stands in front. No rendering, so the tests can use it.
export const GROWS = {
  meadow: ['bellfern', 'threadgrass', 'thirstbulb'],
  forest: ['hushcap', 'nightbell', 'starmoss'],
  coast: ['tidebloom', 'whisperreed', 'saltpillow'],
  sky: ['tetherbloom', 'skyplum', 'cloudmoss'],
  city: ['sillbloom', 'cupcoral', 'tileweed'],
  ice: ['wakebloom', 'emberbud', 'frostlace'],
};
// How a plant stands in its planter where the usual way doesn't suit it. turn: radians, counterclockwise seen from above. size: 1 is as large as in the wild.
export const STANDS = {
  tileweed: { turn: 5.5 },       // all its leaves lean one way: out over the front, not into the sillbloom
  skyplum: { size: .55 },        // a wide bush, which would fill the whole planter
};
