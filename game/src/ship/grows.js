// What grows in the planters in the navigation room: three kinds of plants from each world, the low one last because it stands in front. No rendering, so the tests can use it.
export const GROWS = {
  meadow: ['bellfern', 'threadgrass', 'thirstbulb'],
  forest: ['hushcap', 'nightbell', 'starmoss'],
  coast: ['tidebloom', 'whisperreed', 'saltpillow'],
  sky: ['tetherbloom', 'skyplum', 'cloudmoss'],
  city: ['sillbloom', 'cupcoral', 'tileweed'],
  ice: ['wakebloom', 'emberbud', 'frostlace'],
};
// How a plant stands in its planter where the usual way doesn't suit it. at: x and z from the middle, z toward the front. turn: radians, counterclockwise seen from above. size: 1 is as large as in the wild.
export const STANDS = {
  skyplum: { size: .55 },        // a wide bush, which would fill the whole planter
  // Fathomstead's three are wide and lean. Seen from above, this keeps every leaf inside the planter and none over another plant.
  sillbloom: { at: [-.25, -.14], turn: 3.25, size: .62 }, cupcoral: { at: [.2, -.14], turn: 4.17, size: .62 }, tileweed: { at: [.03, .2], turn: 5.06, size: .62 },
};
