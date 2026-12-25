// Which area past the hills belongs to which planet
import { expand } from './view.js';
import { gorge } from './gorge-view.js';
import { crown } from './crown-view.js';

export const AREAS = { meadow: gorge, forest: crown };
export const extend = planet => AREAS[planet.id] ? expand(planet, AREAS[planet.id]) : planet;
