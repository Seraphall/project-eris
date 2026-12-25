// Log entries for the areas past the hills. Names and notes are first drafts for Koji to change.
// On every planet, someone stayed behind to look after things. The notes keep to what ERIS can see, and never say who sent it, or whether anyone did.
export const PLACES = {
  meadow: [
    { id: 'cliffcup', kind: 'Plant', name: 'Cliffcup', where: 'In the gorge north of the spring, wherever spray lands.', text: 'Holds its cups out for spray and never puts a root in the river. It was here before the dam, and moved onto it as soon as the mortar was dry.', view: [1.1, .3] },
    { id: 'wren', kind: 'Animal', name: 'Spraywren', where: 'Flits around the first dam.', text: 'Nests behind falling water, where nothing with fur will follow. When a fall moves, the whole family packs up and moves with it.', view: [.62, .15] },
    { id: 'firstdam', kind: 'Ancient machine', name: 'The first dam', where: 'At the end of the gorge, behind a door that listens.', text: 'It holds back a lake, and lets out exactly as much as it takes in. No pump is connected to it. The walls are notched, because somebody went up and down here every day.', view: [6.4, 1.6] },
    { id: 'fallwheel', kind: 'Ancient machine', name: 'Fall wheel', where: 'Three of them, on the first dam.', text: 'Sends one fall down one wall or another. The colour of the rim is also on the two spouts it works. The grip is worn smooth on both sides.', view: [2.2, .75] },
    { id: 'damnote', kind: 'Ancient writing', name: 'Writing on the dam', where: 'On top of the first dam. It takes hooks, and some thinking.', text: '"They asked for half of the river, and then for the rest. This wall can only ever give half. I will stay and turn the wheels, so that nobody can say it broke." Below it is the outline of an open hand.', view: [2.5, .95, .15] },
  ],
  forest: [
    { id: 'crowntree', kind: 'Plant', name: 'Crowntree', where: 'In the ring of giants, over the wall of roots to the south.', text: 'The whole forest used to stand this tall. Four of these five broke long ago. The last one is still growing, about as fast as a fingernail.', view: [7.5, 2.6] },
    { id: 'stairfungus', kind: 'Plant', name: 'Stairfungus', where: 'On the bark of the tall crowntree.', text: 'Grows one shelf at a time, always a little higher than the last. It is in no hurry, and it holds more weight than it looks.', view: [1.9, .35] },
    { id: 'barkling', kind: 'Animal', name: 'Barkling', where: 'Runs up and down the crowntrees.', text: 'Spends its life at a right angle to everything else. It goes round the sap, never through it, and is worth following for that reason.', view: [.72, .12] },
    { id: 'tiedlamp', kind: 'Ancient machine', name: 'Tied lantern', where: 'One on top of each crowntree.', text: 'A lamp from the groves, taken apart and built again by hand. It is tied to others with living vine, so that none of them can be switched off alone.', view: [2.6, .85] },
    { id: 'crownnote', kind: 'Ancient writing', name: 'Writing in the crown', where: 'On top of the tall crowntree. It can only be read in the dark.', text: '"When the others left, they left the lights on. I could not reach the switch. So I brought the trees a few lamps they could learn to do without, one evening at a time." Below it is the outline of an open hand.', view: [2.5, .95, .15] },
  ],
  coast: [
    { id: 'bellkelp', kind: 'Plant', name: 'Bellkelp', where: 'In the cove behind the eastern cliffs, where the water is deep.', text: 'Its floats are hollow, and hum when the swell goes through them. Anywhere else on this coast, the horns would have shaken them to pieces.', view: [2.8, 1.1] },
    { id: 'tipplover', kind: 'Animal', name: 'Tipplover', where: 'On the beach of the shut-in cove.', text: 'Leans forward until it falls over, eats whatever it landed on, and gets up again. It has never had to look out for anything, and it shows.', view: [.72, .2] },
    { id: 'quietscale', kind: 'Ancient machine', name: 'The quiet scale', where: 'In the middle of the hidden cove.', text: 'Every bell hangs from it by its own weight. When both arms are level the bells cancel each other out, and the air around them goes perfectly still.', view: [8, 2.9] },
    { id: 'weighbell', kind: 'Ancient machine', name: 'Weighbell', where: 'Five of them, on posts around the hidden cove.', text: 'Cast from the same bronze as the horns, by somebody who wanted the opposite. How heavy it is can be read on its post, in the right light.', view: [3.2, 1.15] },
    { id: 'covenote', kind: 'Ancient writing', name: 'Writing in the cove', where: 'Behind the slab in the cove. It moves for a level scale.', text: '"They built the horns to be heard everywhere. I walked until I found where they were wrong. If the bells hang level, nothing that lives here has to shut." Below it is the outline of an open hand.', view: [2.5, .95, .15] },
  ],
  ice: [
    { id: 'lensleaf', kind: 'Plant', name: 'Lensleaf', where: 'Around the warm spring in the western glacier.', text: 'Lets one drop of water freeze in its cup every night, and warms itself through that lens all morning. Then it drinks it.', view: [.95, .28] },
    { id: 'glassfin', kind: 'Animal', name: 'Glassfin', where: 'In the pool that never froze, across the chasm.', text: 'Clear all the way through, apart from one small red heart. The last open water on this world was enough for seven of them.', view: [.8, .1] },
    { id: 'icestair', kind: 'Ancient machine', name: 'Ice stair', where: 'Three columns at the end of the western glacier.', text: 'The more water there is under a column, the higher it stands. They share one amount between them, so none can rise unless another one sinks.', view: [6.8, 1.9] },
    { id: 'warmtap', kind: 'Ancient machine', name: 'Warm tap', where: 'Six of them, around the ice stair.', text: 'Opens when something warm touches it, and freezes shut again when the water stops. An arrow on top shows which way the water goes.', view: [2.1, .6] },
    { id: 'icenote', kind: 'Ancient writing', name: 'Writing in the glacier', where: 'On the gallery above the ice stair.', text: '"They took the warmth and called it saving. I kept a little of it down here, where it is no use to anyone but the fish. Water shared well is a stair. Water kept is only ice." Below it is the outline of an open hand.', view: [2.5, .95, .15] },
  ],
};
