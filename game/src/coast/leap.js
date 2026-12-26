// How a silverskip leaps. No rendering, so the tests can use it.
// t: seconds, late: where this one is in the school's round, 0 to 1. Returns how far along it is, how high above the water and how it tilts, or null while it is under water.
export function leap(t, late) { const k = ((t * .42 + late) % 1) / .5; return k < 1 ? { along: (k - .5) * 1.9, y: Math.sin(k * Math.PI) * .93 - .25, tilt: (k - .5) * 1.9 } : null; }
