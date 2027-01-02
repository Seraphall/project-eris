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
  // Fathomstead's three are wide and lean. Seen from above, this keeps every leaf inside the planter's rim and none over another plant.
  sillbloom: { at: [-.17, -.08], turn: .85 }, cupcoral: { at: [.27, -.18], turn: 4.04, size: .62 }, tileweed: { at: [.25, .26], turn: -1.2, size: .62 },
};
