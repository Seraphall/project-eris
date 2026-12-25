// What the weather does to the light, shared between the weather and each planet's sky. No rendering of its own.
// cloud: how covered the sky is. fog: how thick the air is, and far how many metres can still be seen through it. flash: distant lightning. tone: the colour of it all.
import { Color } from 'three';

export const air = { cloud: 0, fog: 0, far: 60, flash: 0, tone: new Color('#aebac0') };
// Planets set how far one can see through this, so the weather can bring it closer
export function thicken(fog, near, far) { fog.near = near + (Math.min(near, 3) - near) * air.fog; fog.far = far + (Math.min(far, air.far) - far) * air.fog; }
