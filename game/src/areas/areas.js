// Which area past the hills belongs to which planet
import { expand } from './view.js';
import { gorge } from './gorge-view.js';
import { crown } from './crown-view.js';
import { cove } from './cove-view.js';
import { locks } from './locks-view.js';
import { rings } from './rings-view.js';
import { deep } from './deep-view.js';
import { hide } from '../finds-view.js';
import { repair } from '../mend/view.js';
import { DOMES } from '../domes.js';
import { cellar } from '../danger/cistern-view.js';

export const AREAS = { meadow: gorge, forest: crown, coast: cove, ice: locks, sky: rings, city: deep };
const settle = planet => ({ ...planet, dome: { ...planet.dome, places: DOMES[planet.id] } });
export const extend = planet => settle(repair(cellar(hide(AREAS[planet.id] ? expand(planet, AREAS[planet.id]) : planet))));
