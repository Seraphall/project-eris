// Which area past the hills belongs to which planet
import { expand } from './view.js';
import { gorge } from './gorge-view.js';

export const AREAS = { meadow: gorge };
export const extend = planet => AREAS[planet.id] ? expand(planet, AREAS[planet.id]) : planet;
