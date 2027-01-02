// The lessons and the guide. A lesson waits until its thing first becomes possible, on whichever world that is, leads the player through it once, and leaves a page in the guide.
// No rendering, so the tests can use it. All words here are first drafts for Koji to change. The guide never says who wrote it: the rule for text aboard counts here too.
// To add one: give it a place in LESSONS and, if it needs something new to go by, add that to the facts that play.js hands over in `facts()`.
import { UPGRADES } from './station/rules.js';

export const GROUPS = ['Getting around', 'The base', 'Animals', 'Tools', 'The land'];
const tool = u => ({ id: u, group: 'Tools', title: UPGRADES[u].name, had: f => f.upgrades.includes(u), done: c => c.kit.has(u), page: [UPGRADES[u].made, ...(MORE[u] || [])] });
const MORE = {
  emitter: ['Meeting an animal teaches ERIS its call as well. The log says which calls it knows.', 'A call carries about as far as ERIS can run in five seconds. Animals that stay wild come over too, and go home again after a while.', 'A door that listens hums a tune, first the start and then all of it, and ERIS plays it back. A ring lights up for each note: the outer ring is the lowest, the inner one the highest. After a wrong note the door hums again.'],
  grips: ['On the wall, jump while pushing up to reach for a higher hold, or while pushing sideways to leap along. Jump without a direction to let go.'],
  light: ['Its light also moves certain things that carry a violet mark.'],
  heat: ['Cold drafts and too much heat stop hurting ERIS.'],
  dive: ['ERIS can walk on the bottom too, and water stops draining the battery.', 'The scanner is sealed too, so ERIS can scan what lies in deep water.'],
};
const name = c => c.make ? UPGRADES[c.make].name.toLowerCase() : 'tool';

// id, group, title and page: what the guide shows. page is a list of paragraphs, or a function of what the player holds ('touch', 'keys' or 'pad').
// done(c): it has been learned, with or without help. had(f): an older save shows that it was. f: { friends, upgrades, planted, sent, log, hurt, based }
// steps: what to do now, first one that isn't ok yet. at(c): where the marker goes. by: the button it takes there. in: the station screen the line is shown on, instead of over the world.
// urgent: it takes the place of a lesson that is already on.
// when(c): can it start or go on? A lesson without steps only adds its page. One without done() is learned from a message, see `learn` in ui.tell().
export const LESSONS = [
  { id: 'move', group: 'Getting around', title: 'Moving and looking', had: () => true, done: () => true, quiet: true, page: kind => [
    { touch: 'The joystick moves ERIS. Drag anywhere else to look around, and pinch to zoom.', keys: '{up}{left}{down}{right} to move, {jump} to jump. ERIS runs unless {walk} is pressed, which makes it walk until {walk} is pressed again. Drag to look around, scroll to zoom. A click on empty ground locks the mouse for looking around, and {mouse} frees it.', pad: '{L} to move, {R} to look around, {jump} to jump.' }[kind],
    `${{ touch: 'Pinch', keys: 'Scroll', pad: 'Zoom' }[kind]} in as far as it goes, and then once more, to look through ERIS's eyes. From there, zooming in magnifies what is far away, and zooming out steps back.`,
    'The compass shows which way the view faces. A name such as "east pond" goes by the middle of the land, not by where the base stands.',
    'The house on the compass is the base. The places that need help show up once ERIS has been near them, and fill in when they are well again. A heart is a hurt animal. For a while after asking for the way, a gem shows where to go next.',
    'Push against a ledge in a jump and ERIS holds on to it. Push again to climb up, or pull back to let go.'] },
  { id: 'scan', group: 'Getting around', title: 'Scanning', had: f => f.log, done: c => c.log.size > 0, page: kind => [
    kind === 'touch' ? 'Tap something to target it, and press the scan button when ERIS is close.' : kind === 'pad' ? 'Look at something with {R} so that the ring is on it, and {scan} scans it when ERIS is close. {target} keeps it as the target, also when the ring moves on. {prev} and {next} pick one too.' : 'Click something to target it, and press {scan} when ERIS is close.',
    'The scanner only reaches a few steps, and its beam needs a clear way. When a rock, a wall or the edge of a platform blocks it, try from another side. It doesn\'t reach into deep water either, unless it is sealed.',
    'Every scan goes in the collection, behind the book button. What is still missing there says where to look.',
    `The box at the top says what to do next. ${{ touch: 'Hold it and ERIS points the way. On a phone, a tap folds it down or opens it.', keys: 'Click it or press {point}, and ERIS points the way.', pad: 'Press {point} and ERIS points the way.' }[kind]}`] },
  { id: 'base', group: 'The base', title: 'Setting up a base', had: f => f.based, done: c => !c.hub && c.up, page: ['The greenhouse and the wildlife bay stand beside the pod on every world, as soon as the base is set up.', 'The pod recharges ERIS, and takes it back to the ship. The base packs up and comes along.', 'What ERIS carries in its satchel goes to every world.'] },
  { id: 'friend', group: 'Animals', title: 'Making friends', had: f => f.friends, done: c => c.friends.length > 0, when: c => !c.hub && c.up && !!c.shy(), steps: [{ text: c => `ERIS has something that the ${c.shy().name} likes. Walk right up to it, slowly, and offer it.`, at: c => c.shy().at, by: 'use' }],
    page: ['Most animals like one thing best. Collect it from a plant, walk right up to the animal and offer it.', 'Animals that fly come to an open hand, once ERIS has stayed calm beside them for a moment.', 'Others can\'t become friends, but they say hello to anyone who stays calm beside them.', 'An animal only comes over from further away when ERIS plays its call, which takes the sound emitter.', 'A friend no longer runs from ERIS. It can also help from the wildlife bay.'] },
  { id: 'grow', group: 'The base', title: 'Growing plants', had: f => f.planted, done: c => !c.hub && c.station.beds.some(Boolean), when: c => !c.hub && c.up && c.canPlant(), steps: [{ text: () => 'ERIS has enough to grow something. Go to the greenhouse.', at: c => c.spots.greenhouse, by: 'use', ok: c => c.panel === 'greenhouse' }, { text: () => 'Pick a plant for one of the beds.', in: 'greenhouse' }],
    page: ['A bed takes what ERIS collects from plants, such as seeds or juice, and grows into materials for tools.', 'Plants go on growing while ERIS is away.', 'A greenhouse only grows plants of its own world. The planter on the ship takes plants from all of them.'] },
  { id: 'climate', group: 'The base', title: 'Light, water and warmth', had: f => f.planted, done: c => !c.hub && c.station.did.set, when: c => !c.hub && c.up && c.panel === 'greenhouse' && c.unhappy(), steps: [{ text: () => 'This plant wants something else. Change the light, water or warmth of its bed.', in: 'greenhouse' }],
    page: ['Every bed has its own light, water and warmth, and every plant likes one mix best. Its bed says what is wrong.', 'The closer a bed comes, the faster the plant grows. If all three are wrong, it doesn\'t grow at all.'] },
  { id: 'harvest', group: 'The base', title: 'Harvest or seedlings', had: f => f.planted, done: c => !c.hub && c.station.did.empty, when: c => !c.hub && c.up && c.station.waiting('greenhouse'), steps: [{ text: () => 'Something has grown in the greenhouse.', at: c => c.spots.greenhouse, by: 'use', ok: c => c.panel === 'greenhouse' }, { text: () => 'Harvest it for what it gives, or lift it as seedlings to plant outside.', in: 'greenhouse' }],
    page: ['A harvest gives materials or treats, and empties the bed.', 'Lifting a plant gives seedlings instead. They hold ground together that was cut bare.'] },
  { id: 'thrive', group: 'The base', title: 'Thriving plants', had: () => false, done: c => !c.hub && c.station.beds.some((_, i) => c.station.thriving(i)), page: ['A plant that is grown in the mix it likes best thrives. It gives twice as much, and a remedy for the wildlife bay. Each kind of plant gives its own.', 'Two different plants that thrive side by side can be crossed. That uses up both of them, and what comes from them needs an empty bed.'] },
  { id: 'bay', group: 'Animals', title: 'Friends in the wildlife bay', had: f => f.sent, done: c => !c.hub && (!!c.bay.partner || Object.keys(c.station.out).length > 0), when: c => !c.hub && c.up && c.helpers().length > 0, steps: [{ text: () => 'A friend is resting in the wildlife bay now. Go and see it.', at: c => c.spots.bay, by: 'use', ok: c => c.panel === 'bay' }, { text: () => 'Take a friend along, or send it out to look for something.', in: 'bay' }],
    page: ['One friend can come along with ERIS. It searches, digs, fetches or keeps shy animals calm, depending on its kind.', 'The others can be sent out. Each kind brings back something else, and some want a treat to take along.', 'Friends stay on their own world.'] },
  { id: 'watch', group: 'Animals', title: 'Watching animals', had: f => f.studied, done: c => !c.hub && Object.values(c.bay.studies).some(s => s.some(Boolean)), when: c => !c.hub && c.up && !!c.bay.partner && !!c.near(), steps: [{ text: c => `Keep the ${c.near().name} in view, and watch what it does.`, at: c => c.near().at }],
    page: ['Animals do special things now and then, all by themselves. When one has been scanned, and ERIS sees it do something special from start to end, that is an observation.', 'There are three things to see for each kind. An animal with all three is better at what it does for ERIS.'] },
  { id: 'hurt', group: 'Animals', title: 'Hurt animals', urgent: true, had: f => f.hurt, done: c => !c.hub && c.bay.stage !== 'wild', when: c => !c.hub && c.up && c.carrying(), steps: [{ text: () => 'Carry it to the wildlife bay.', at: c => c.spots.bay, by: 'use' }],
    page: ['Some hurt animals can be helped where they lie. Others have to be carried to the table in the wildlife bay, and need a remedy from a plant that thrives in the greenhouse.', 'Only the right plant helps, or a rare one. The animal heals while ERIS is away.', 'Now and then somebody new gets hurt. It will wait until ERIS finds it.'] },
  { id: 'care', group: 'Animals', title: 'Looking after an animal', had: () => false, done: c => !c.hub && !!c.bay.tended, page: ['The scan says what is wrong. How to help is for ERIS to find out.', 'When something hurts, the animal flinches. ERIS then tries that part again. Nothing ever gets worse.', 'ERIS can always step back and return later.'] },
  { id: 'fierce', group: 'Animals', title: 'Animals that stand their ground', had: () => false, page: ['Some animals don\'t run from ERIS. They put up a threat first, and strike if ERIS stays close. They never follow, so a few steps back are enough.', 'Running makes them angry from further away.', 'They like a treat as much as any other animal. Offer it from a distance, and stand still. With a friend along that keeps animals calm, they give ERIS more room and more time.'] },
  { id: 'part', group: 'Tools', title: 'Ancient parts', had: f => f.upgrades.length > 0, done: c => c.ancient(), when: c => !c.hub && c.up && !!c.loose(), steps: [{ text: () => 'This machine has stopped, and one of its parts has come loose.', at: c => c.loose(), by: 'use' }],
    page: ['A machine that has stopped can spare a part. Every tool needs at least one.', 'Parts that no tool needs any more can mend an old machine, or go into the battery.'] },
  { id: 'bench', group: 'Tools', title: 'The workbench', had: f => f.upgrades.length > 0, done: c => c.kit.upgrades.size > 0, when: c => c.hub && !!c.make, steps: [{ text: c => `Everything for the ${name(c)} is here. Go to the workbench.`, at: c => c.spots.workshop, by: 'use', ok: c => c.panel === 'workshop' }, { text: c => `The ${name(c)} can be made now.`, in: 'workshop' }],
    page: ['The workbench is in the ship\'s charging bay. It makes tools for ERIS, gear for its animal friends, and more bars for the battery.', 'It lists what each tool still needs and where that can be found. On a world, the box at the top names a part that can be had there.'] },
  ...['grips', 'emitter', 'glider', 'light', 'heat', 'dive'].map(tool),
  { id: 'battery', group: 'Getting around', title: 'The battery', urgent: true, had: f => f.tipped('battery'), when: c => !c.hub && c.up && c.low && c.taught('battery') && !c.charged, steps: [{ text: () => 'ERIS can recharge in the pod.', at: c => c.spots.pod, by: 'use' }],
    page: ['The battery never runs down by itself. Hard landings, water above the knees, too much cold or heat, angry animals and dangerous spots take from it.', 'The pod at a base fills it up, and so does the cradle on the ship.', 'When it is empty, ERIS wakes up in the cradle. Nothing it found is lost.'] },
  { id: 'thin', group: 'The land', title: 'Thin ground', had: () => false, page: ['Where dry mud has cracked into plates, the ground below may be gone. A plate carries ERIS for a moment and then breaks.', 'Keep moving, and don\'t land on it from a jump. Pale plates are the thinnest. There is always a way back up.'] },
  { id: 'stings', group: 'The land', title: 'Stingbells', had: () => false, page: ['These plants feel running steps through the ground, and lash out at whatever makes them.', 'Walk through them slowly, and they stay shut.'] },
  { id: 'waves', group: 'The land', title: 'Big waves', had: () => false, page: ['On the way out to the beacon, big waves roll right over the rocks. The sea draws back before each one.', 'Wait behind a tall rock, on the side away from the open sea, and go on when the wave has passed.'] },
  { id: 'vents', group: 'The land', title: 'Steam vents', had: () => false, page: ['It is warm beside a vent, warm enough to stand in a cold draft for a while.', 'On top of one it is far too hot. It hisses before it blows.'] },
  { id: 'bolts', group: 'The land', title: 'Lightning', had: () => false, page: ['Burnt ground marks the spots where lightning comes down. It glows under ERIS before each strike, so move away from the glow.', 'An old metal rod takes every strike near it. Right beside one, ERIS is safe.'] },
  { id: 'cables', group: 'The land', title: 'Torn cables', had: () => false, page: ['Some of the city\'s cables still carry power, but only now and then. Around one, the water is live for as long as it sparks.', 'It flickers first. Cross while it is dark. On dry ground, only the end of the cable is dangerous.'] },
  { id: 'replant', group: 'The land', title: 'Ground that was cut bare', had: () => false, page: ['Some ground lost everything that held it together. Once the land around it has recovered, seedlings can take root there.', 'Grow the right plant in the greenhouse, and lift it instead of harvesting it.', 'New animals move in when all of it has grown over.'] },
  { id: 'rings', group: 'The land', title: 'Rings of pale stones', had: () => false, page: ['Each ring has room for one plant that is a bit of two others. Cross two thriving plants in the greenhouse to get it.', 'Every world has three rings. What grows there does something for the land around it.'] },
  { id: 'mend', group: 'The land', title: 'Broken machines', had: () => false, page: ['One old machine on each world is broken, and worth mending. It takes a part from another machine.', 'Parts that a tool still needs are kept back for it.'] },
];
export const lessonOf = Object.fromEntries(LESSONS.map(l => [l.id, l]));
export const pageOf = (id, kind) => { const { page } = lessonOf[id]; return typeof page === 'function' ? page(kind) : page; };

// What an older save, from before there were lessons, shows that the player knows already
export function evidence(save, planets, tipped = () => false) {
  const parts = planets.map(p => save?.[p] || {}), any = f => parts.some(f), arr = a => Array.isArray(a) ? a : [];
  return { upgrades: arr(save?.kit?.upgrades), friends: any(p => arr(p.friends).length), planted: any(p => arr(p.station?.beds).some(Boolean)) || arr(save?.kit?.upgrades).length > 0, sent: any(p => p.bay?.partner || Object.keys(p.station?.out || {}).length) || arr(save?.kit?.upgrades).length > 0,
    log: any(p => arr(p.log).length), based: any(p => p.deployed), hurt: any(p => p.bay?.stage && p.bay.stage !== 'wild'), studied: any(p => Object.keys(p.bay?.studies || {}).length), tipped };
}

const TIRED = 30, AGAIN = 90;       // seconds a line stays on screen, and until it may come back
// notes: see notes.js. on(): are lessons switched on? onLearn(lesson) runs when one adds its page.
export function makeLessons({ notes, on, onLearn, facts }) {
  let now = null, shown = 0, line = ''; const quiet = {};       // quiet: seconds that a lesson still keeps to itself
  if (notes.old && facts) for (const l of LESSONS) if (l.had(facts)) notes.learn(l.id, true);
  const stepOf = (l, c) => l.steps.find(s => !s.ok?.(c)) || l.steps.at(-1);
  const s = {
    get id() { return now?.id || ''; },
    // busy: something else has the player's attention, so nothing new starts and nothing is shown. Returns what to show: { id, text, at, by } over the world, { id, text, in } on a station screen, or null
    update(dt, c, busy) {
      for (const l of LESSONS) if (l.done && !notes.has(l.id) && l.done(c)) { notes.learn(l.id, l.quiet); if (now === l) now = null; onLearn?.(l); }
      for (const id in quiet) if ((quiet[id] -= dt) <= 0) delete quiet[id];
      if (!on()) { now = null; return null; } const able = l => l.steps && l.when(c) && (l.id === 'battery' || !notes.has(l.id)), inside = l => stepOf(l, c).in;
      if (now && (!able(now) || quiet[now.id] > 0 && !inside(now))) now = null;
      // What can't wait takes the place of what can
      if (!c.panel && !busy && !now?.urgent) { const l = LESSONS.find(l => l.urgent && able(l) && !(quiet[l.id] > 0)); if (l) { now = l; line = ''; } }
      // On a station screen, only what belongs there. Otherwise the first one that is possible.
      if (c.panel ? !now || inside(now) !== c.panel : !now && !busy) { const l = LESSONS.find(l => able(l) && (c.panel ? inside(l) === c.panel : !inside(l) && !(quiet[l.id] > 0))); if (l !== now) { now = l || null; line = ''; } }
      if (!now) return null; const step = stepOf(now, c), text = step.text(c); if (step.in) return step.in === c.panel ? { id: now.id, text, in: step.in } : null; if (busy || c.panel) return null;
      if (line !== text) { line = text; shown = 0; } if ((shown += dt) > TIRED) { quiet[now.id] = AGAIN; now = null; line = ''; return null; }
      return { id: now.id, text, at: step.at?.(c) || null, by: step.by || '' };
    },
    // The player waved it away, so it doesn't come back. Its page is there all the same.
    dismiss() { if (!now) return; const l = now; now = null; line = ''; if (notes.learn(l.id)) onLearn?.(l); else quiet[l.id] = Infinity; },
  };
  return s;
}
