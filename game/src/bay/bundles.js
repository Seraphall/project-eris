// Where bundles lie on each planet: [x, z, height]. They sit on what can be seen there, on top of high things that no jump and no climb gets ERIS to.
// Gliding or swimming may still get there. The test tries the jumps and climbs around each of them, so a change to a level shows up there.
const at = list => list.map(([x, z, y]) => ({ x, y, z }));
export const BUNDLES = {
  meadow: at([[3.45, 23.38, 5.05], [20.1, .35, 6.22], [26.5, -14.1, 4.3], [-16.79, 7.18, 5.2], [-15.7, 31.4, 3.2]]),       // trees and pumps
  forest: at([[-15, 13, 4.4], [18, -.5, 4.7], [-20, 2.7, 4.8], [-3, -30, 5.6], [13, -34, 5.8]]),       // standing stones
  coast: at([[-3, -13, 5.3], [29.5, -13, 5.25], [-32, -17, 4.63], [17.5, 6.5, 5.03]]),       // the horns, and the niche with the recording
  ice: at([[-8.34, 17.16, 6.08], [24.57, 16.05, 5.21], [13.46, 13, 6.02], [13.77, -7.77, 6.95], [-30.54, 10.59, 6.39]]),       // pines
  sky: at([[3.68, 26.46, 6.3], [9.52, 18.96, 8.03], [-4.49, 6.48, 7.2], [21.09, -2.22, 7.55]]),       // driftpines
  city: at([[14.36, 33.42, 5.52], [-4.34, 24.19, 6.01], [-20.11, 31.09, 5.08], [13.34, 20.72, 4.65], [-31.39, 20.48, 6.72]]),       // flat roofs
};
