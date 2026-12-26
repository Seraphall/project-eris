// What the greenhouse's beds are for: the climate each plant likes, what two of them cross into, and the rare ones. No rendering.
// A climate is three dials, each 0, 1 or 2
export const DIALS = { light: ['Dark', 'Soft', 'Bright'], water: ['Dry', 'Damp', 'Wet'], warmth: ['Cool', 'Mild', 'Hot'] };
// The climate each crop likes best. The clues are in the notes of the log, and in how a plant looks when a dial is wrong.
export const LIKES = {
  threadgrass: { light: 2, water: 1, warmth: 1 }, thirstbulb: { light: 2, water: 0, warmth: 2 }, hushcap: { light: 0, water: 1, warmth: 0 }, nightbell: { light: 0, water: 2, warmth: 1 },
  whisperreed: { light: 1, water: 2, warmth: 1 }, saltpillow: { light: 2, water: 1, warmth: 0 }, emberbud: { light: 1, water: 0, warmth: 0 }, frostlace: { light: 2, water: 1, warmth: 0 },
  tetherbloom: { light: 2, water: 0, warmth: 1 }, skyplum: { light: 1, water: 1, warmth: 2 }, lanternkelp: { light: 1, water: 2, warmth: 0 }, sillbloom: { light: 2, water: 0, warmth: 1 },
};
// What a plant shows when a dial is too low, and when it is too high
export const SIGNS = { light: ['It is pale and stretching upward.', 'Its leaves are curling away from the lamp.'], water: ['Its leaves are hanging down.', 'It is going yellow from the bottom up.'], warmth: ['It is huddled close to the soil.', 'Its edges are turning brown.'] };
// What a bed is set to when the base is new: the planet as ERIS found it
export const FOUND = { meadow: { light: 2, water: 0, warmth: 2 }, forest: { light: 2, water: 1, warmth: 1 }, coast: { light: 1, water: 1, warmth: 0 }, ice: { light: 1, water: 0, warmth: 0 }, sky: { light: 2, water: 0, warmth: 0 }, city: { light: 1, water: 2, warmth: 0 } };
// One hybrid for each planet, from its two crops. The job is what it does once it is planted out, see spots.js.
export const HYBRIDS = {
  springbulb: { planet: 'meadow', from: ['threadgrass', 'thirstbulb'], name: 'Springbulb', job: 'Bounces ERIS up to ledges it can\'t jump to.' },
  moonbell: { planet: 'forest', from: ['hushcap', 'nightbell'], name: 'Moonbell', job: 'Gives a glow so soft that a shy animal comes out to it.' },
  humpillow: { planet: 'coast', from: ['saltpillow', 'whisperreed'], name: 'Humpillow', job: 'Hums one note when the wind blows. Shut flowers nearby open to it.' },
  thawlace: { planet: 'ice', from: ['emberbud', 'frostlace'], name: 'Thawlace', job: 'Melts the old snow in a small circle around it.' },
  liftbloom: { planet: 'sky', from: ['tetherbloom', 'skyplum'], name: 'Liftbloom', job: 'Makes a column of rising air for the glider.' },
  tidelamp: { planet: 'city', from: ['lanternkelp', 'sillbloom'], name: 'Tidelamp', job: 'Lights up deep water, and its bubbles throw ERIS out of it.' },
};
// What a rare seed grows into: an uncommon form of one of the planet's crops, which likes the same climate
export const RARES = {
  sunbulb: { planet: 'meadow', of: 'thirstbulb', name: 'Sunbulb' }, ghostbell: { planet: 'forest', of: 'nightbell', name: 'Ghostbell' }, pearlpillow: { planet: 'coast', of: 'saltpillow', name: 'Pearlpillow' },
  dawnlace: { planet: 'ice', of: 'frostlace', name: 'Dawnlace' }, stormbloom: { planet: 'sky', of: 'tetherbloom', name: 'Stormbloom' }, goldkelp: { planet: 'city', of: 'lanternkelp', name: 'Gold kelp' },
};
const on = (list, planet) => Object.keys(list).find(k => list[k].planet === planet);
export const hybridOf = planet => on(HYBRIDS, planet), rareOf = planet => on(RARES, planet);
const likes = plant => LIKES[RARES[plant]?.of || plant];
// The dials that are right for a plant. A hybrid is happy with anything.
export const right = (plant, dials) => Object.keys(DIALS).filter(d => !likes(plant) || likes(plant)[d] === dials[d]);
export const thrives = (plant, dials) => right(plant, dials).length === 3;
// How fast a plant grows, by how many of its three dials are right: none, one, two or all. rate: 1 is the time that rules.js gives.
export const GROWTH = [{ name: 'Won\'t grow', rate: 0 }, { name: 'Slow growth', rate: .5 }, { name: 'Average growth', rate: 1 }, { name: 'Fast growth', rate: 2 }];
export const growth = (plant, dials) => HYBRIDS[plant] ? GROWTH[2] : GROWTH[right(plant, dials).length];
export const signs = (plant, dials) => Object.keys(DIALS).filter(d => !right(plant, dials).includes(d)).map(d => SIGNS[d][dials[d] < likes(plant)[d] ? 0 : 1]);
export const cleanDials = (dials, planet) => Object.fromEntries(Object.keys(DIALS).map(d => [d, [0, 1, 2].includes(dials?.[d]) ? dials[d] : (FOUND[planet] || FOUND.meadow)[d]]));
