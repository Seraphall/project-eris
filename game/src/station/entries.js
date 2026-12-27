// Log entries for what only grows in the greenhouse: a hybrid and a rare plant for each planet. Names and notes are first drafts for Koji to change.
export const GROWN = {
  meadow: [
    { id: 'springbulb', kind: 'Plant', name: 'Springbulb', where: 'Comes from crossing threadgrass and thirstbulb in the greenhouse.', text: 'Fills up like a thirstbulb and coils like dry threadgrass. Anything that lands on it goes straight back up, a good deal higher than it came from.', view: [1.5, .4] },
    { id: 'sunbulb', kind: 'Plant', name: 'Sunbulb', where: 'Grows from a rare seed. Those lie in seed pods, on ledges too high to jump to.', text: 'A thirstbulb the colour of late afternoon. It keeps more sun than water, and stays warm for hours after dark.', view: [1, .26] },
  ],
  forest: [
    { id: 'moonbell', kind: 'Plant', name: 'Moonbell', where: 'Comes from crossing hushcap and nightbell in the greenhouse.', text: 'Shines about as bright as a moon behind clouds, and makes no sound at all. Even the shyest animals in the forest walk up to it.', view: [1.7, .55] },
    { id: 'ghostbell', kind: 'Plant', name: 'Ghostbell', where: 'Grows from a rare seed. Shy animals carry those around, and leave them near a moonbell.', text: 'A nightbell without any colour, which makes it the easiest flower in the forest to find. Duskwings queue for it.', view: [1.3, .55] },
  ],
  coast: [
    { id: 'humpillow', kind: 'Plant', name: 'Humpillow', where: 'Comes from crossing saltpillow and whisper reed in the greenhouse.', text: 'Wind goes in at the pipes and comes out as one low note. It is very close to the hum of a thrumble, and the flowers here do not seem to mind the difference.', view: [1.5, .4] },
    { id: 'pearlpillow', kind: 'Plant', name: 'Pearlpillow', where: 'Grows from a rare seed. Late buds hold on to those until they hear the right note.', text: 'Wraps its salt in layer after layer until it shines. The crystals under its skin ring twice for every tap.', view: [1, .18] },
  ],
  ice: [
    { id: 'thawlace', kind: 'Plant', name: 'Thawlace', where: 'Comes from crossing emberbud and frostlace in the greenhouse.', text: 'Frost on the outside, embers in the middle. The two never settle it, and the snow around it melts while they argue.', view: [1.5, .4] },
    { id: 'dawnlace', kind: 'Plant', name: 'Dawnlace', where: 'Grows from a rare seed. Those are frozen into drifts of very old snow.', text: 'Frostlace that grew under a red sky and kept the colour. It is only this pink before the sun is up, and this one never stops.', view: [1.2, .35] },
  ],
  sky: [
    { id: 'liftbloom', kind: 'Plant', name: 'Liftbloom', where: 'Comes from crossing tetherbloom and skyplum in the greenhouse.', text: 'Everything about it wants to go up. The plant stays where it is, so the air goes instead, and takes along whatever has wings.', view: [2, .6] },
    { id: 'stormbloom', kind: 'Plant', name: 'Stormbloom', where: 'Grows from a rare seed. Those drift up, and come to rest on stones that no path leads to.', text: 'A tetherbloom that took its colour from a thundercloud. The fluff crackles, and stands on end when rain is near.', view: [1.7, .7] },
  ],
  city: [
    { id: 'tidelamp', kind: 'Plant', name: 'Tidelamp', where: 'Comes from crossing lantern kelp and sillbloom in the greenhouse.', text: 'Lights up the bottom of the sea and breathes out more air than it can use. The bubbles go up in one thick column, fast enough to throw things out of the water.', view: [1.7, .55] },
    { id: 'goldkelp', kind: 'Plant', name: 'Gold kelp', where: 'Grows from a rare seed. Those wash up on top of old posts that stand in deep water.', text: 'Lantern kelp that shines all the way down its leaves. In a dark street a single one would do for the whole row of houses.', view: [3.6, 1.6] },
  ],
};
// Their places in the ecodome: [angle, distance, size]
export const GROWN_PLACES = {
  meadow: { sunbulb: [1.2, 1.05, .85], springbulb: [.15, 1.85, .6] }, forest: { stingbell: [2.25, 1.02, .55], moonbell: [3.15, 1.88, .6], ghostbell: [.8, 1.88, .6] }, coast: { humpillow: [1.2, 1.05, .6], pearlpillow: [3.85, 1.88, .65] },
  ice: { thawlace: [5.75, 1, .7], dawnlace: [.8, 1.88, .75] }, sky: { liftbloom: [5.75, 1, .5], stormbloom: [.1, 1.88, .5] }, city: { tidelamp: [5.95, 1.05, .6], goldkelp: [6.2, 1.88, .22] },
};
