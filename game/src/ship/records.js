// What the archive keeps: short notes that appear by themselves as ERIS's work goes on, plus every planet's collection log.
// They never say who writes them. Nothing in the game mentions anyone aboard, or says whether there is someone. Keep it that way.
import { PLANETS } from '../entries.js';
import { landed } from '../save.js';

const on = p => s => !!s?.[p]?.deployed, has = (p, id) => s => Array.isArray(s?.[p]?.log) && s[p].log.includes(id), well = id => s => !!PLANETS.find(p => p.id === id).healed(s?.[id]);
export const RECORDS = [
  { id: 'orbit', title: 'Orbit', on: () => true, text: 'Six worlds in range. Every one of them is damaged. ERIS is charged and ready.' },
  { id: 'mark', title: 'The cradle', on: has('ship', 'cradle'), text: 'There is a mark on the charging cradle that is not in the ship\'s plans.' },
  { id: 'dry', title: 'Sedgemere, base open', on: on('meadow'), text: 'Survey started. The ponds did not dry up. They were emptied.' },
  { id: 'map', title: 'A second map', on: has('meadow', 'tablet'), text: 'A stone tablet in Sedgemere shows four of the worlds on the star map, joined by the same lines. The other two are not on it.' },
  { id: 'water', title: 'Sedgemere, water back', on: well('meadow'), text: 'All three ponds are full. The mission is to scan and identify. Nothing in it covers repairs.' },
  { id: 'lamps', title: 'Gloamwold, base open', on: on('forest'), text: 'The lamps were built to burn until morning. On this side of the world there isn\'t one.' },
  { id: 'arrows', title: 'Arrows', on: has('forest', 'plate'), text: 'The two tablets agree. Water, then a closed eye, then a small sun. Each world hands something on to the next.' },
  { id: 'watching', title: 'The sky glass', on: has('forest', 'skyglass'), text: 'It is locked onto Sedgemere. They went on to the second world and kept looking back at the first.' },
  { id: 'silent', title: 'Stillsound, base open', on: on('coast'), text: 'The beacon asks one question over and over. It leaves a gap for the answer every time.' },
  { id: 'cargo', title: 'Cargo', on: has('coast', 'barge'), text: 'The barge on the beach carried Sedgemere\'s water. The ponds were not wasted. They were delivered.' },
  { id: 'moved', title: 'The small sun', on: has('forest', 'cradled'), text: 'Nothing rests on the stand in Gloamwold any more, and the light on Stillsound\'s beacon would fit it exactly.' },
  { id: 'grain', title: 'The casing', on: has('coast', 'beacon'), text: 'A sample from the beacon and a sample from ERIS\'s shell were compared. The instrument reported one sample.' },
  { id: 'reply', title: 'Stillsound, beacon answered', on: well('coast'), text: 'Three notes were enough. The beacon gave them back in the same voice.' },
  { id: 'frozen', title: 'Hoarfell, base open', on: on('ice'), text: 'The cold is not weather. It is being made, and every pipe that carries it runs to the same machine.' },
  { id: 'cooled', title: 'Cooled to carry', on: has('ice', 'engine'), text: 'A small sun is too hot to move. Hoarfell cooled them until they could be lifted. One went to Gloamwold and on to Stillsound. One never left.' },
  { id: 'fifthmark', title: 'A late mark', on: has('ice', 'fifth'), text: 'Hoarfell is on its own tablet and on none of the others. It was added afterwards, without a line.' },
  { id: 'joints', title: 'The lifting arm', on: has('ice', 'liftarm'), text: 'The joints of the arm were measured, and so were ERIS\'s. The proportions agree to three decimal places.' },
  { id: 'spring', title: 'Hoarfell, engine stopped', on: well('ice'), text: 'The engine shut itself off once there was nothing left to cool. It could have done that at any time.' },
  { id: 'stones', title: 'Three stones', on: s => ['asked', 'given', 'quiet'].every(id => has('meadow', id)(s)), text: 'The valley, the forest, the shore. The writing follows the arrows on the tablets, so the third world has a coast.' },
  { id: 'afterwards', title: 'Under the ice', on: has('ice', 'thawed'), text: 'The writing asks for warmth when the work is done. The engine was never told that part.' },
  { id: 'corner', title: 'One corner', on: has('meadow', 'kept'), text: 'Part of Sedgemere was walled off and left untouched, to be copied from later. The mark on the wall is the mark on the cradle.' },
  { id: 'pieces', title: 'Driftholm, base open', on: on('sky'), text: 'It was one piece of land. The edges of the islands still fit each other.' },
  { id: 'thrown', title: 'The throwing chart', on: has('sky', 'loadchart'), text: 'This world is not on the star tablets, and neither are its engines. The tablets show where the loads went. They don\'t show what sent them.' },
  { id: 'berth', title: 'The mooring', on: has('sky', 'mooring'), text: 'Four claws, spaced for a hull. The ship\'s own plans give the same four points, and no reason for them.' },
  { id: 'weight', title: 'Driftholm, held', on: well('sky'), text: 'The engines answered to ballast, and the ballast answered to ERIS. Nothing had moved it in a very long time.' },
  { id: 'drowned', title: 'Fathomstead, base open', on: on('city'), text: 'Every line on the star map ends here. The lines were never flight paths. They were deliveries.' },
  { id: 'five', title: 'Gate of five', on: has('city', 'worldgate'), text: 'The two worlds that are missing from the star tablets are on this gate. The city knew about all five.' },
  { id: 'ring', title: 'The ring and the dots', on: s => has('city', 'worldgate')(s) || has('coast', 'sunk')(s), text: 'The mark of the city is an open ring with two dots. Seen on a gate, on a barge, and on ERIS\'s own charging cradle.' },
  { id: 'highwater', title: 'Fathomstead, sea held', on: well('city'), text: 'The water was stopped below the middle street. The kelp and the coral had moved in by then, and nothing in the mission says who a city belongs to.' },
  { id: 'measure', title: 'The ninth cradle', on: has('city', 'shells'), text: 'Eight unfinished shells, and one cradle standing open. The measurements were taken twice.' },
  { id: 'lastlock', title: 'The door in the hall', on: s => !!s?.city?.well?.answer, text: 'All six worlds are well. The sealed door has let go of its lock. The log lists the reason as "answered", and nothing more.' },
  { id: 'dark', title: 'Gloamwold, lamps out', on: well('forest'), text: 'The scans were finished before the forest lit up. Stayed to watch anyway.' },
  // The areas past the hills, and what the ones who stayed behind left there
  { id: 'halfriver', title: 'Half of the river', on: has('meadow', 'damnote'), text: 'The first dam in Sedgemere was built to share the water. The pumps came later, and nothing on them can be turned down. There is an outline of a hand under the writing.' },
  { id: 'onetree', title: 'One tree', on: has('forest', 'crownnote'), text: 'The lamps of Gloamwold have no switch. One tree was taught to do without them, a lantern at a time. The same kind of outline is on the stone beside it.' },
  { id: 'level', title: 'The quiet scale', on: has('coast', 'covenote'), text: 'The bells in the cove and the horns outside were cast from the same bronze. The horns fill a whole coast. The bells were made to cancel out.' },
  { id: 'shared', title: 'Open water', on: has('ice', 'icenote'), text: 'Seven fish, in the last open water on Hoarfell. The spring under them was left off every plan of the winter engine.' },
  { id: 'steered', title: 'The missing sail', on: has('sky', 'nestnote'), text: 'Each ring at Driftholm has room for eight sails and carries seven. With all eight, the wind would never have got through, and that is how they were drawn.' },
  { id: 'gardens', title: 'The gardens', on: has('city', 'deepnote'), text: 'The heart under Fathomstead was still running when it was found. The kelp in the streets grew from what the current carried out of there.' },
  { id: 'hands', title: 'Six hands', on: s => [['meadow', 'damnote'], ['forest', 'crownnote'], ['coast', 'covenote'], ['ice', 'icenote'], ['sky', 'nestnote'], ['city', 'deepnote']].every(([p, id]) => has(p, id)(s)), text: 'The six outlines were compared. They are six different hands. When the rest moved on, one stayed behind on every world, and each of them left something running.' },
];
export const found = save => RECORDS.filter(r => r.on(save));
// How many worlds have recovered, which decides how much of the ship has power
export const recovered = save => PLANETS.filter(p => p.open && landed(save, p.id) && p.healed(save[p.id])).length;
