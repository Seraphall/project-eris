// Everything the collection logs can hold, one list for each planet. Names and notes are first drafts for Koji to change.
import { PONDS } from './level.js';

export const MEADOW = [
  { id: 'bellfern', kind: 'Plant', name: 'Bellfern', where: 'Grows all over the valley floor.', text: 'Its cups close when the soil is dry. These have been shut for a long time.', view: [1.15, .45] },
  { id: 'belltree', kind: 'Plant', name: 'Bellcap tree', where: 'Tall and hard to miss.', text: 'Roots run deep enough to outlive a drought, but the leaves have gone brown. The little bells ring only after rain.', view: [7, 3.3] },
  { id: 'threadgrass', kind: 'Plant', name: 'Threadgrass', where: 'Tall tufts with orange seeds.', text: 'Seeds hang on until they feel damp air. Every tuft here is still holding all of its seeds.', view: [1.5, .62] },
  { id: 'thirstbulb', kind: 'Plant', name: 'Thirstbulb', where: 'Round, purple and low to the ground.', text: 'Stores water in its skin. It is rare in healthy meadows, and here it is everywhere.', view: [.95, .24] },
  { id: 'lily', kind: 'Plant', name: 'Glass lily', where: 'Floats on full ponds.', text: 'Sleeps in the mud as a seed, for centuries if it has to, and opens the day the water returns.', view: [1.35, .1, .7] },
  { id: 'dewback', kind: 'Animal', name: 'Dewback', where: 'A small herd roams the valley.', text: 'Leaf-shaped plates collect the morning dew. The herd follows water, so watch where it settles. Startles if you run, and cannot resist threadgrass seeds.', view: [2.3, .75] },
  { id: 'skitter', kind: 'Animal', name: 'Mud skitter', where: 'Near the pond beds.', text: 'Lives in cracks in the mud and tidies them with its claws. Walks sideways, always in a hurry, unless there is thirstbulb juice around.', view: [.95, .16] },
  { id: 'hopper', kind: 'Animal', name: 'Pond hopper', where: 'At the edge of a full pond.', text: 'Its call carries across the whole valley. One hopper is a sign that a pond will last.', view: [.8, .18] },
  { id: 'petalwing', kind: 'Animal', name: 'Petalwing', where: 'Flutters where plants have recovered.', text: 'Carries pollen from cup to cup. Bellferns cannot spread without it. Lands on a hand that stays still.', view: [.62, 0, .95] },
  { id: 'gate', kind: 'Ancient machine', name: 'Water gate', where: 'Where the stone channels split.', text: 'A turning disc that sends all of the water one way or the other. The fin points where it flows. Still turns easily.', view: [3.9, .6, .5] },
  { id: 'pump', kind: 'Ancient machine', name: 'Drain pump', where: 'One stands beside each pond.', text: 'Pulls water out of the pond faster than a channel can fill it. It has no engine. Power arrives through a line in the ground.', view: [4.6, 1.5] },
  { id: 'turbine', kind: 'Ancient machine', name: 'Turbine', where: 'Follow the glowing lines in the ground.', text: 'The first channel pours over this wheel, and the wheel powers every pump in the valley. If the water stopped coming here, so would the pumps.', view: [7.6, 2.6] },
  { id: 'tablet', kind: 'Ancient machine', name: 'Star tablet', where: 'At the very top of the ruins.', text: 'A map with four worlds, joined by lines. The meadow is marked with a drop of water and an arrow that points away from it, toward the others.', view: [1.75, .7] },
  // The hidden corner, which needs the light scanner. The writing is a draft: it hints at the story without settling it.
  { id: 'sedge', kind: 'Plant', name: 'Mere sedge', where: 'Somewhere that never dried out.', text: 'Blue heads that only open beside water that stays. The valley was full of it once. A few seeds would be enough to start again at a full pond.', view: [1.5, .55] },
  { id: 'keeper', kind: 'Ancient machine', name: 'Tipping cup', where: 'Somewhere that never dried out.', text: 'It fills, tips over and swings back, and that is all it does. The only ancient machine in the valley that gives water instead of taking it. It has never stopped.', view: [2.5, .95] },
  { id: 'asked', kind: 'Ancient writing', name: 'Writing at the spring', where: 'On a smooth stone where the water comes out. Too faded to see.', text: '"The valley had more water than it could use. We asked for a little." Above the words: one line, and a drop.', view: [2.3, .85, .15] },
  { id: 'given', kind: 'Ancient writing', name: 'Writing at the turbine', where: 'On a smooth stone near the turbine. Too faded to see.', text: '"The forest asked for light. We turned the river to make it." Above the words: two lines, and a closed eye.', view: [2.3, .85, .15] },
  { id: 'quiet', kind: 'Ancient writing', name: 'Writing at the ruins', where: 'On a smooth stone at the foot of the ruins. Too faded to see.', text: '"Then the shore asked for quiet. We gave it that as well." Above the words: three lines, and waves.', view: [2.3, .85, .15] },
  { id: 'kept', kind: 'Ancient writing', name: 'Writing in the hollow', where: 'Somewhere that never dried out.', text: '"Keep one corner as it was. Whoever mends the rest will need to know what it looked like." The mark above the words is the same as the one on ERIS\'s charging cradle.', view: [2.4, .92, .15] },
];
export const FOREST = [
  { id: 'veilwood', kind: 'Plant', name: 'Veilwood', where: 'Tall, with long hanging threads.', text: 'Glowing threads hang from its crown to guide moths in. Under a lamp the threads go dull, and nothing visits.', view: [7, 3.2] },
  { id: 'hushcap', kind: 'Plant', name: 'Hushcap', where: 'Glowing mushrooms, in clusters.', text: 'Swallows sound as well as shadow. Its spores drift only in the dark, and small diggers will do anything for them.', view: [1.05, .3] },
  { id: 'nightbell', kind: 'Plant', name: 'Nightbell', where: 'Opens where it is dark.', text: 'Stays shut under the lamps. In the dark it opens all the way and fills with nectar within minutes.', view: [1.3, .55] },
  { id: 'starmoss', kind: 'Plant', name: 'Starmoss', where: 'Low cushions on the forest floor.', text: 'Lights up when something walks past. Animals here read the trails that others leave in it.', view: [.8, .12, .5] },
  { id: 'glarevine', kind: 'Plant', name: 'Glarevine', where: 'Crowds around the lamps.', text: 'It cannot live without constant light, so it should not be here at all. It came with the lamps, and it withers when they go out.', view: [1.3, .4] },
  { id: 'duskwing', kind: 'Animal', name: 'Duskwing', where: 'Look up, near a lamp.', text: 'Steers by the moon. A lamp looks like a moon that never moves, so it circles until it is too tired to feed. In the dark it remembers the flowers.', view: [.72, 0, .95] },
  { id: 'moonhart', kind: 'Animal', name: 'Moonhart', where: 'Far from any light.', text: 'Antlers glow to call the herd together, which is no use beside a lamp. It returns to a grove as soon as the grove is dark. Shy, but fond of nightbell nectar.', view: [2.6, 1.05] },
  { id: 'glintmole', kind: 'Animal', name: 'Glintmole', where: 'Digs in a dark western grove.', text: 'Finds its way with a glowing nose and hoards anything that shines. One of them is guarding a glass prism. It might part with it for hushcap spores.', view: [.95, .22] },
  { id: 'hushowl', kind: 'Animal', name: 'Hushowl', where: 'Hunts over a dark eastern grove.', text: 'Flies without a sound. It cannot hunt where it can be seen, so it had not been here for as long as the lamps have.', view: [1.05, .42] },
  { id: 'emberfly', kind: 'Animal', name: 'Emberfly', where: 'Comes out when most of the forest is dark.', text: 'Each swarm blinks in its own rhythm. They stopped when they could no longer see each other, and started again within the hour.', view: [.85, 0, .4] },
  { id: 'lamp', kind: 'Ancient machine', name: 'Everlamp', where: 'The bright ones are hard to miss.', text: 'Built to burn from dusk until dawn. This side of the planet never turns toward its star, so for this lamp it has been one long night, and nobody came to switch it off.', view: [7.4, 3.2] },
  { id: 'eye', kind: 'Ancient machine', name: 'Dawn eye', where: 'A glass eye at the edge of each lit grove.', text: 'It watches for the morning and puts its lamps to sleep when light falls on it. The glass is clear, so the light carries on out of the other side.', view: [3.9, 1.5] },
  { id: 'mirror', kind: 'Ancient machine', name: 'Turning mirror', where: 'On a post, between the groves.', text: 'Passes a beam of light along to the next one. It clicks into a few fixed directions. Lamplight drowns a thin beam, so the way has to be dark.', view: [3.5, 1.4] },
  { id: 'well', kind: 'Ancient machine', name: 'Moonwell', where: 'On top of the stepped ruins.', text: 'Gathers moonlight into one beam, bright enough to pass for a sunrise. The shutter was closed the day the lamps came on.', view: [3.6, .9] },
  { id: 'plate', kind: 'Ancient machine', name: 'Second star tablet', where: 'On the ruins, one jump past the moonwell.', text: 'The same four worlds. The arrow from the meadow ends here, beside a closed eye. Another leaves for the third world, carrying a small sun.', view: [1.75, .7] },
  { id: 'skyglass', kind: 'Ancient machine', name: 'Sky glass', where: 'On the tall tower west of the base. Its walls are notched, for climbing with hooks.', text: 'A telescope as big as ERIS. Its bearings are locked, so it only ever looked at one point in the sky. That point is Sedgemere.', view: [3.6, 1.2] },
];
// Aboard the ship. No note says who else is aboard, or whether anyone is, and the cockpit's says nothing about what is inside.
export const SHIP = [
  { id: 'cradle', kind: 'Ship part', name: 'Charging cradle', where: 'In the charging bay.', text: 'It fits ERIS exactly, down to the ears. The small green mark at the top looks older than the rest of the ship.', view: [2.6, 1.1] },
  { id: 'starmap', kind: 'Ship part', name: 'Star map', where: 'In the middle of the navigation room.', text: 'Four worlds, joined by lines. The lines are not flight paths. The map shows them anyway.', view: [2.7, .95] },
  { id: 'archive', kind: 'Ship part', name: 'Archive', where: 'West of the navigation room.', text: 'Keeps every scan, and a short record of the mission. New records turn up by themselves as the work goes on.', view: [1.9, .65] },
  { id: 'droppod', kind: 'Ship part', name: 'Drop pod', where: 'In the pod bay.', text: 'Takes ERIS down to a planet, and unfolds into a base once it is there. There is room inside for one small robot and nothing else.', view: [3, 1.2] },
  { id: 'sealed', kind: 'Ship part', name: 'Sealed door', where: 'In the hall.', text: 'Stone and bronze, in a ship made of neither. Faint writing runs around the edge.', view: [3.8, 1.45] },
  { id: 'cockpit', kind: 'Ship part', name: 'Cockpit door', where: 'In the charging bay.', text: 'ERIS can open every ordinary door on the ship except this one. The scan stops at the surface.', view: [3.9, 1.5] },
];
// The worlds on the planet select, in the same order as WORLDS in space.js. Only planets with `open` can be landed on.
// id is where a save keeps the planet's progress. done is the text once it has healed. repaired counts what has been fixed so far.
const count = (o, ok) => Object.values(o || {}).filter(ok).length;
export const PLANETS = [
  { id: 'meadow', name: 'Sedgemere', open: true, entries: MEADOW, text: 'A meadow world, once full of ponds. Something down there is still drinking them dry.', done: 'A meadow world with its water back. The green can be seen from orbit.', healed: s => !!s?.water?.healed, repaired: s => ['Ponds full', s?.water?.healed ? PONDS.length : count(s?.water?.ponds, k => k >= 1), PONDS.length] },
  { id: 'forest', name: 'Gloamwold', open: true, entries: FOREST, text: 'One side of this world never sees its star, and a forest grew there that lived by its own glow. Someone left the lights on.', done: 'The lamps are out, and the forest lights itself again.', healed: s => !!s?.light?.healed, repaired: s => ['Groves dark', s?.light?.healed ? 3 : count(s?.light?.lit, k => k <= .02), 3] },
  ...[1, 2].map(() => ({ name: 'Uncharted world', open: false, text: 'The ship can see lights on the surface. ERIS cannot land here yet.' })),
];
export const byId = Object.fromEntries([...MEADOW, ...FOREST, ...SHIP].map(e => [e.id, e]));
