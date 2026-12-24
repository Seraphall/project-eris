// Everything the collection log can hold. Names and notes are first drafts for Koji to change.
export const ENTRIES = [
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
];
// The worlds on the planet select, in the same order as WORLDS in space.js. Only planets with `open` can be landed on.
export const PLANETS = [
  { name: 'Sedgemere', open: true, text: 'A meadow world, once full of ponds. Something down there is still drinking them dry.', done: 'A meadow world with its water back. The green can be seen from orbit.' },
  ...[1, 2, 3].map(() => ({ name: 'Uncharted world', open: false, text: 'The ship can see lights on the surface. ERIS cannot land here yet.' })),
];
export const byId = Object.fromEntries(ENTRIES.map(e => [e.id, e]));
