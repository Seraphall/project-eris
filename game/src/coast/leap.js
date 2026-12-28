// How a silverskip leaps. No rendering, so the tests can use it.
// t: seconds, late: where this one is in the school's round, 0 to 1. Returns how far along it is, how high above the water and how it tilts, or null while it is under water.
export function leap(t, late) { const k = ((t * .42 + late) % 1) / .5; return k < 1 ? { along: (k - .5) * 1.9, y: Math.sin(k * Math.PI) * .93 - .25, tilt: (k - .5) * 1.9 } : null; }
// The whole school at once. beat: how far through the leap they are, 0 to 1 (same: exactly together). drift: 0 to 1, near enough to the surface to be seen.
export function together({ beat, drift = 0, same }, late, t) { const k = beat - (same ? 0 : late * .22); return k > 0 && k < 1 ? { along: (k - .5) * 1.9, y: Math.sin(k * Math.PI) * .93 - .25, tilt: (k - .5) * 1.9 } : drift > .05 ? { along: Math.sin(t * .5 + late * 6) * .2, y: drift * .34 - .3, tilt: 0 } : null; }
