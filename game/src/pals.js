// Interacting with living things: gathering seeds and juice from plants, and feeding, petting and befriending animals.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import ERIS from './eris.js';
import { byId } from './entries.js';
import { CALL, LISTEN, calls, gainOf, reachOf } from './hearing.js';
import { facing } from './berth.js';
import { clamp, lerp, smooth } from './level.js';
import { PERCH } from './moves.js';
import { sound } from './sound.js';
import { ITEMS, TREATS } from './station/rules.js';
import { placeOn, places } from './touch.js';
import { MOMENTS } from './acts/moments.js';
import { KINDS } from './danger/temper.js';

const { mat, add, group } = ERIS, COME = 26, STAY = 7, MEET = 13, VAST = { cloudwhale: 18 }, CALMING = 2.5, QUIET = 1.2, LOUD = 3.2;                        // seconds an animal has to get here when it is called and how long it waits, and seconds before one that was offered something gives up. VAST: greeted from further away, once it has been called. CALMING: seconds next to a wild animal until it trusts ERIS, which takes moving slower than QUIET (m/s); faster than LOUD, and it starts over
const PICK = {
  threadgrass: { item: 'seeds', n: 2, text: 'Collect seeds', title: 'Threadgrass seeds', note: 'Dewbacks love these. Stand near one and offer some.' },
  thirstbulb: { item: 'juice', n: 2, text: 'Collect juice', title: 'Thirstbulb juice', note: 'Mud skitters can smell it. Offer a drop to coax one over.' },
  hushcap: { item: 'spores', n: 2, text: 'Collect spores', title: 'Hushcap spores', note: 'They glow in ERIS\'s hand and smell of soup. Something in this forest must like them.' },
  saltpillow: { item: 'berries', n: 2, text: 'Collect berries', title: 'Saltpillow berries', note: 'Sour enough to make a robot blink. Something big on this beach might like them.' },
  whisperreed: { item: 'syrup', n: 2, text: 'Collect syrup', title: 'Reed syrup', note: 'Sweet and very sticky. Knockshells will come out of their shells for a drop.' },
  tetherbloom: { item: 'fluff', n: 2, text: 'Collect fluff', title: 'Tetherbloom fluff', note: 'It tries to float out of ERIS\'s hand. Puffkits line their burrows with it.' },
  skyplum: { item: 'plums', n: 2, text: 'Collect plums', title: 'Skyplums', note: 'Hold on tight, they fall upward. Something slow and heavy would love one.' },
  emberbud: { item: 'kernels', n: 2, text: 'Collect kernels', title: 'Warm kernels', note: 'They steam a little. Something big in the north must be able to smell them from here.' },
  frostlace: { item: 'sugar', n: 2, text: 'Collect sugar', title: 'Frost sugar', note: 'It melts on the tongue, going by the look on ERIS\'s face. Pipfoxes know where to find it.' },
  sillbloom: { item: 'brine', n: 2, text: 'Collect berries', title: 'Brineberries', note: 'Salty enough to clean bronze with. Something with a garden on its back would cross a street for these.' },
  lanternkelp: { item: 'pearls', n: 2, text: 'Collect pearls', title: 'Kelp pearls', note: 'They float, and they glow. Rillotters roll them around for a while before they eat them.' },
  nightbell: { item: 'nectar', n: 2, text: 'Collect nectar', title: 'Nightbell nectar', note: 'Moonharts drink this straight from the flower. Hold some out and stand still.' },
};
// eats: what wins it over. fly: lands on the hand. small: ERIS bends down to it. treat: what it does once they are friends. far: how close ERIS has to be to a friend, or to one that stands its ground. Other wild ones have to be much closer, see reachTo. gap: about how much room it takes in front of ERIS, in metres. Where exactly it stops comes from its own model, see touch.js. hold: seconds it stays.
const PET = {
  dewback: { eats: 'seeds', offer: 'Offer seeds', again: 'Pet the dewback', likes: 'Likes threadgrass seeds', far: 6, gap: 1.72, hold: 2.8, won: 'It ate from ERIS\'s hand. This dewback won\'t run from ERIS any more, and it likes to be petted.' },
  skitter: { small: true, treat: 'wave', eats: 'juice', offer: 'Offer juice', again: 'Wave hello', likes: 'Likes thirstbulb juice', far: 4.5, gap: .66, hold: 2.6, won: 'It came right up for a drink. Wave to this skitter and it will wave back.' },
  petalwing: { fly: true, offer: 'Hold out a hand', again: 'Hold out a hand', far: 5, gap: 0, hold: 4.5, won: 'It landed on ERIS\'s hand. ERIS is holding very still.' },
  moonhart: { eats: 'nectar', offer: 'Offer nectar', again: 'Pet the moonhart', likes: 'Likes nightbell nectar', far: 6.5, gap: 1.62, hold: 3, won: 'It drank from ERIS\'s hand, and its antlers lit up. This moonhart won\'t run from ERIS any more.' },
  glintmole: { small: true, eats: 'spores', offer: 'Offer spores', again: 'Say hello', likes: 'Likes hushcap spores', far: 4.5, gap: .7, hold: 2.6, won: 'It ate every last spore and wiggled its nose. This glintmole is a friend now.' },
  duskwing: { fly: true, offer: 'Hold out a hand', again: 'Hold out a hand', far: 5, gap: 0, hold: 4.5, won: 'It landed on ERIS\'s hand to rest its wings. It has been flying for a very long time.' },
  lullseal: { eats: 'berries', offer: 'Offer berries', again: 'Pet the lullseal', likes: 'Likes saltpillow berries', far: 6.5, gap: 1.72, hold: 3, won: 'It took its flippers off its ears to eat from ERIS\'s hand. This lullseal is a friend now.' },
  knockshell: { small: true, treat: 'wave', eats: 'syrup', offer: 'Offer syrup', again: 'Knock hello', likes: 'Likes reed syrup', far: 4.5, gap: .66, hold: 2.6, won: 'It drank up and knocked twice on its shell. Knock hello and it will knock back.' },
  anchorback: { eats: 'plums', offer: 'Offer a plum', again: 'Pet the anchorback', likes: 'Likes skyplums', far: 6, gap: 1.85, hold: 3, won: 'It let go of everything else to take the plum from ERIS\'s hand. This anchorback is a friend now.' },
  puffkit: { small: true, treat: 'wave', eats: 'fluff', offer: 'Offer fluff', again: 'Wave hello', likes: 'Likes tetherbloom fluff', far: 4.5, gap: .66, hold: 2.6, won: 'It stuffed all of it into its cheeks and stayed. Wave to this puffkit and it will wave back.' },
  ribbonray: { fly: true, offer: 'Hold out a hand', again: 'Hold out a hand', far: 5, gap: 0, hold: 4.5, won: 'It landed on ERIS\'s hand, light as paper, and folded its tail around one finger.' },
  thrumble: { fly: true, offer: 'Hold out a hand', again: 'Hold out a hand', far: 5, gap: 0, hold: 4.5, won: 'It landed on ERIS\'s hand, and the hum runs all the way up ERIS\'s arm.' },
  mufflox: { eats: 'kernels', offer: 'Offer kernels', again: 'Pet the mufflox', likes: 'Likes emberbud kernels', far: 6.5, gap: 1.86, hold: 3, won: 'It ate from ERIS\'s hand, then breathed out a cloud of steam. This mufflox is a friend now.' },
  pipfox: { small: true, eats: 'sugar', offer: 'Offer sugar', again: 'Say hello', likes: 'Likes frostlace sugar', far: 4.5, gap: .78, hold: 2.6, won: 'It licked ERIS\'s hand clean and then checked the other one. This pipfox is a friend now.' },
  tuftling: { small: true, eats: 'seeds', offer: 'Offer seeds', again: 'Say hello', likes: 'Likes threadgrass seeds', far: 4.5, gap: .7, hold: 2.6, won: 'It ate half of the seeds and tucked the rest into its back. This tuftling is a friend now.' },
  rootboar: { eats: 'spores', offer: 'Offer spores', again: 'Pet the rootboar', likes: 'Likes hushcap spores', far: 7, gap: 1.75, hold: 3, won: 'It ate every spore, and then smelled ERIS\'s hand for a long time. This rootboar knows ERIS by its steps now.' },
  galewarden: { eats: 'syrup', offer: 'Offer syrup', again: 'Pet the galewarden', likes: 'Likes reed syrup', far: 7.5, gap: 1.35, hold: 3, won: 'It folded its wings and drank. This galewarden lets ERIS come right up to the nest.' },
  rimehorn: { eats: 'sugar', offer: 'Offer sugar', again: 'Pet the rimehorn', likes: 'Likes frostlace sugar', far: 7, gap: 1.8, hold: 3, won: 'It lowered its head, but only to eat. This rimehorn is a friend now.' },
  thunderhare: { eats: 'fluff', offer: 'Offer fluff', again: 'Pet the thunderhare', likes: 'Likes tetherbloom fluff', far: 6.5, gap: 1.15, hold: 3, won: 'It pressed the fluff to its chest, and the crackling stopped. This thunderhare is a friend now.' },
  gateclaw: { treat: 'wave', eats: 'pearls', offer: 'Offer pearls', again: 'Wave hello', likes: 'Likes kelp pearls', far: 7, gap: 1.6, hold: 3, won: 'The big claw opened, and took the pearl very carefully. This gateclaw is a friend now. Wave, and it waves the gate.' },
  ridgeclaw: { treat: 'wave', eats: 'juice', offer: 'Offer juice', again: 'Wave hello', likes: 'Likes thirstbulb juice', far: 7, gap: 1.5, hold: 3, won: 'It put its claws down to drink. This ridgeclaw won\'t threaten ERIS any more. Wave, and it puts them up again, this time to say hello.' },
  capling: { small: true, treat: 'wave', eats: 'spores', offer: 'Offer spores', again: 'Wave hello', likes: 'Likes hushcap spores', far: 4.5, gap: .7, hold: 2.6, won: 'It stood up, which mushrooms don\'t, and took the spores in both hands. This capling is a friend now.' },
  dunepip: { small: true, eats: 'berries', offer: 'Offer berries', again: 'Say hello', likes: 'Likes saltpillow berries', far: 4.5, gap: .7, hold: 2.6, won: 'It ate them all, then swept the crumbs away. This dunepip is a friend now.' },
  mosshare: { small: true, eats: 'kernels', offer: 'Offer kernels', again: 'Say hello', likes: 'Likes emberbud kernels', far: 4.5, gap: .76, hold: 2.6, won: 'It ate one and buried the others right there, next to ERIS\'s foot. This mosshare is a friend now.' },
  rootpup: { small: true, eats: 'fluff', offer: 'Offer fluff', again: 'Say hello', likes: 'Likes tetherbloom fluff', far: 4.5, gap: .76, hold: 2.6, won: 'It rolled in the fluff until most of it stuck. This rootpup is a friend now.' },
  sillmarten: { small: true, eats: 'brine', offer: 'Offer berries', again: 'Pet the sillmarten', likes: 'Likes brineberries', far: 4.5, gap: .8, hold: 2.6, won: 'It ate two, dropped one and went back for it. This sillmarten is a friend now.' },
  rillotter: { eats: 'pearls', offer: 'Offer pearls', again: 'Pet the rillotter', likes: 'Likes kelp pearls', small: true, far: 5, gap: .95, hold: 2.8, won: 'It rolled the pearl over its nose and back before eating it. This rillotter is a friend now.' },
  tilecrab: { small: true, treat: 'wave', eats: 'brine', offer: 'Offer berries', again: 'Wave hello', likes: 'Likes brineberries', far: 4.5, gap: .66, hold: 2.6, won: 'It lifted its tile, took the berry and put the tile down again. Then it peeked out. Wave to this tilecrab and it will wave back.' },
  gardenback: { eats: 'brine', offer: 'Offer berries', again: 'Pet the gardenback', likes: 'Likes brineberries', far: 6, gap: 2, hold: 3, won: 'It woke up just enough to eat from ERIS\'s hand. This gardenback is a friend now.' },
  lamplet: { fly: true, offer: 'Hold out a hand', again: 'Hold out a hand', far: 5.5, gap: 0, hold: 4.5, won: 'It settled on ERIS\'s hand and dimmed a little, the way something does when it rests.' },
  cinderwing: { fly: true, offer: 'Hold out a hand', again: 'Hold out a hand', far: 5, gap: 0, hold: 4.5, won: 'It landed on ERIS\'s hand. It is as warm as a cup of tea.' },
};
// The rare ones that are only met hurt, see bay/hurts.js: once they are well, they come when ERIS says hello
const RARE = { hopper: { small: true, gap: .7 }, hushowl: { gap: .95 }, foamgull: { small: true, gap: .85 }, thawgoose: { gap: 1 }, kitefinch: { small: true, gap: .7 }, rooftern: { small: true, gap: .8 } }; for (const id in RARE) Object.assign(RARE[id], { again: 'Say hello', far: 4.5, hold: 2.6 });
export const kindOf = a => a.nursed && a.hurt ? null : PET[a.id] || (a.nursed || a.helper) && RARE[a.id];       // how ERIS meets an animal, or nothing: a hurt one has to be looked after first. helper: the partner from the bay
export const BAG = Object.fromEntries(TREATS.map(k => [k, [ITEMS[k].name, ITEMS[k].colour]]));

// modelOf: the planet's models, to know how tall each animal is. kit holds the satchel. stage(): where the scenes happen, see acts/stage.js. onFriend(animal) returns a line to add to the message, if this friend means something more on its planet
export function makePals({ life, eris, ui, scene, modelOf, saved, kit, body, stage = () => null, onFriend }) {
  const { bag } = kit, told = new Set(), bare = [];
  const friends = new Set(Array.isArray(saved.friends) ? saved.friends : []); for (const a of life.all) a.friend = friends.has(a.key);
  // nursed: the first two hurt animals of the planet, which are friends once they are well. See bay/nursed.js, which hands them over.
  const nursed = [], everyone = () => [...life.all.filter(a => PET[a.id]), ...nursed], tally = id => { const kind = everyone().filter(a => a.id === id); return [kind.filter(a => a.friend).length, kind.length]; }; ui.setFriends(id => { const t = tally(id); return t[1] ? t : null; });
  const tame = life.all.filter(a => PET[a.id]), wild = () => everyone().filter(a => !a.friend);

  // Where each kind is touched. The hand waits a little to ERIS's right, and the animal comes up until its mouth or its head is there.
  const known = {}, touchOf = id => known[id] ??= places(modelOf(id)), SIDE = .15, spot = { at: new T.Vector3(), up: new T.Vector3() };
  // Once it is close, it takes the last small step, so that what is left between the two closes on its own. Works on the animal itself, because each planet has its own way of bringing it here.
  function join(m, dt) {
    const { a, touch, base } = m, root = eris.root; if (!a.near && !m.stay) { const h = touch.high * a.g.scale.y + a.y - base.y; m.spot.at[1] += (h - m.spot.at[1]) * (1 - Math.exp(-dt * 6)); return; }
    placeOn(a, touch, root, spot.at, spot.up); const k = 1 - Math.exp(-dt * (m.food ? 7 : 9)); m.spot.at[1] += (spot.at.y - m.spot.at[1]) * k; ['x', 'y', 'z'].forEach((n, i) => { m.spot.up[i] += (spot.up[n] - m.spot.up[i]) * k; });
    const far = Math.hypot(m.spot.at[0] - spot.at.x, m.spot.at[2] - spot.at.z), go = Math.min(1, dt * Math.min(4, .6 / Math.max(far, .01))), dx = (m.spot.at[0] - spot.at.x) * go, dz = (m.spot.at[2] - spot.at.z) * go, s = Math.sin(root.rotation.y), c = Math.cos(root.rotation.y), x = dx * c + dz * s, z = dz * c - dx * s;
    if (Math.hypot(m.off.x + x, m.off.z + z) > .7) return; m.off.x += x; m.off.z += z; a.x += x; a.z += z; a.walked += Math.hypot(x, z);
  }

  // What ERIS holds out, sitting in the palm
  const hand = eris.root.getObjectByName('hand'), held = Object.fromEntries(Object.keys(BAG).map(k => [k, group(hand, [0, k === 'seeds' ? -.035 : -.045, .05], k)])), at = new T.Vector3();
  for (const [x, z, r] of [[0, 0, 0], [.022, .02, 1], [-.02, .018, 2], [.004, -.024, 3]]) add(held.seeds, new T.OctahedronGeometry(.016, 0), mat(BAG.seeds[1], { glow: .25 }), [x, 0, z], [1.2, r, 0]).scale.set(1, 1.8, 1);
  for (const k of ['juice', 'nectar', 'syrup']) add(held[k], new T.IcosahedronGeometry(.032, 1), mat(BAG[k][1], { rough: .15, glow: .3 }));
  for (const [x, z, r] of [[0, 0, .02], [.028, .016, .014], [-.024, .02, .016], [.004, -.028, .012]]) add(held.spores, new T.IcosahedronGeometry(r, 0), mat(BAG.spores[1], { glow: .9 }), [x, 0, z]);
  for (const [x, z, r] of [[0, 0, .022], [.032, .014, .02], [-.026, .02, .021]]) add(held.berries, new T.IcosahedronGeometry(r, 0), mat(BAG.berries[1], { rough: .3, glow: .2 }), [x, 0, z]);
  for (const [x, z, r] of [[0, 0, .03], [.026, .014, .022], [-.022, .016, .024]]) add(held.fluff, new T.IcosahedronGeometry(r, 1), mat(BAG.fluff[1], { rough: 1, rim: .6, glow: .15 }), [x, .008, z]);
  add(held.plums, new T.IcosahedronGeometry(.034, 1), mat(BAG.plums[1], { rough: .3, rim: .4, glow: .2 }), [0, .008, 0]).scale.y = 1.15;
  for (const [x, z, r] of [[0, 0, 0], [.026, .014, 1], [-.022, .018, 2]]) add(held.kernels, new T.OctahedronGeometry(.02, 0), mat(BAG.kernels[1], { glow: .8 }), [x, 0, z], [1.2, r, 0]).scale.set(1, 1.5, 1);
  for (const [x, z, r] of [[0, 0, .017], [.024, .016, .013], [-.022, .012, .014], [.004, -.024, .012]]) add(held.sugar, new T.OctahedronGeometry(r, 0), mat(BAG.sugar[1], { rough: .2, glow: .35 }), [x, 0, z], [x * 40, z * 40, 0]);
  for (const [x, z, r] of [[0, 0, .021], [.03, .012, .018], [-.024, .02, .019], [.006, -.028, .015]]) add(held.brine, new T.IcosahedronGeometry(r, 0), mat(BAG.brine[1], { rough: .25, glow: .28 }), [x, 0, z]);
  for (const [x, z, r] of [[0, 0, .026], [.032, .016, .019], [-.024, .02, .021]]) add(held.pearls, new T.IcosahedronGeometry(r, 1), mat(BAG.pearls[1], { rough: .2, glow: .8 }), [x, .004, z]);
  for (const g of Object.values(held)) g.visible = false;

  // Little hearts that float up from a happy animal
  const shape = new T.Shape(); shape.moveTo(0, -.5); shape.bezierCurveTo(-.9, .1, -.5, .75, 0, .3); shape.bezierCurveTo(.5, .75, .9, .1, 0, -.5);
  const N = 12, puffs = [...Array(N)].map(() => ({ life: 0 })), hearts = new T.InstancedMesh(new T.ShapeGeometry(shape, 5), new T.MeshBasicMaterial({ color: '#ff7f9f', side: T.DoubleSide }), N), M = new T.Matrix4(), S = new T.Vector3(); let next = 0;
  hearts.frustumCulled = false; hearts.visible = false; scene.add(hearts);
  const love = (a, n) => { for (let i = 0; i < n; i++) puffs[next++ % N] = { life: 1 + i * .22, x: a.x + (Math.random() - .5) * .5, y: a.target.y + .2, z: a.z + (Math.random() - .5) * .5, k: .1 + Math.random() * .06 }; };

  // A friend shows a small heart over its head while it is the target, and a wild animal doesn't. It has a pale edge, to stand out from pink wings and from snow. On one that ERIS has nursed back to health, there is a small bandage on it.
  const tops = {}, topOf = id => tops[id] ??= new T.Box3().setFromObject(modelOf(id).g).max.y, tint = (g, c) => { const n = g.attributes.position.count, q = new T.Color(c); g.setAttribute('color', new T.Float32BufferAttribute(Array.from({ length: n }, () => [q.r, q.g, q.b]).flat(), 3)); return g; };
  const badge = [[1.3, -.02, '#fff4ea'], [1, 0, '#ff5f87']].map(([k, z, c]) => tint(new T.ShapeGeometry(shape, 5).scale(k, k, 1).translate(0, -.06 * (k - 1), z), c));
  const strip = (w, h, z, c) => { const p = new T.Shape(), x = (w - h) / 2; p.absarc(x, 0, h / 2, -Math.PI / 2, Math.PI / 2); p.absarc(-x, 0, h / 2, Math.PI / 2, Math.PI * 1.5); return tint(new T.ShapeGeometry(p, 5).translate(0, 0, z), c); };
  const plaster = [strip(1.12, .34, .05, '#b98a4e'), strip(1.04, .27, .09, '#ffe0b0'), tint(new T.PlaneGeometry(.3, .27).toNonIndexed().translate(0, 0, .13), '#f0bf80')].map(g => g.rotateZ(.6).translate(0, .04, 0));
  const heart = new T.Mesh(mergeGeometries(badge), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })); heart.name = 'friend'; heart.visible = false; scene.add(heart); const bandage = new T.Mesh(mergeGeometries(plaster.map(g => g.index ? g.toNonIndexed() : g)), heart.material); bandage.name = 'bandage'; heart.add(bandage); let clock = 0, over = null, grown = 0;
  function mark(dt, camera, target) {
    clock += dt; const now = target?.a?.friend && target.a.on ? target.a : null; if (now && now !== over) { over = now; grown = 0; }
    grown = Math.min(1, Math.max(0, grown + (now ? dt : -dt) * 6)); heart.visible = grown > 0 && over.g.visible; if (!heart.visible) return; bandage.visible = !!over.nursed;
    const { x, y, z } = over.g.position; heart.position.set(x, y + topOf(over.id) * over.g.scale.y + .2 + Math.sin(clock * 1.8) * .025, z); heart.quaternion.copy(camera.quaternion); heart.scale.setScalar(.13 * grown * Math.max(1, heart.position.distanceTo(camera.position) / 9));       // far away it stays big enough to see
  }

  // What the animal says when it gets here
  function greet({ a, food }) {
    const size = a.size || 1; sound.play(a.id, { at: a, pitch: size < .8 ? 1.4 : 1, treat: true, wait: food ? 1.1 : .1 }); if (food) sound.play(['juice', 'nectar', 'syrup'].includes(food) ? 'slurp' : 'munch', { at: a, wait: .2 });
  }

  // ERIS turns to where the whole animal has room, next to a tree for example. Those that land on the hand need none.
  const roomy = (a, body, yaw, gap, aside = 0) => kindOf(a).fly ? yaw : facing(a, yaw, w => ({ x: body.x + Math.sin(w) * gap - Math.cos(w) * aside, z: body.z + Math.cos(w) * gap + Math.sin(w) * aside }));

  // ERIS learns the call of a kind by listening to one of them, or by meeting one
  const place = t => t.a || t, voice = (t, o) => sound.play(t.id, { at: place(t), reach: reachOf(t.id, 20) * 2, pitch: 1 / (t.a?.size || 1) ** .8, gain: Math.max(1, gainOf(t.id) / 1.4), ...o }), comes = id => !!(PET[id] || RARE[id]); let said = null;
  function hear(t) {
    voice(t, { wait: .15 }); voice(t, { wait: 1.5 }); kit.learn(t.id); const first = kit.heard.size === 1, low = word(t.id);
    said = { sec: 2.2, title: `The ${low}'s call`, text: `${first ? 'ERIS can play back what it has listened to. ' : ''}${comes(t.id) && (PET[t.id] || t.a?.nursed) ? `From now on it can call any ${low} that is close enough to hear it.` : t.a?.beckon ? `From now on it can call the ${low} closer.` : `From now on it can call any ${low} nearby. It comes as close as it likes, and then goes back to its own day.`}` };
  }
  // Those that stay wild come over as well, each in its own way, and go home again. A few others of their kind only answer.
  function askFor(t) { sound.play(t.id, { horns: true, gain: gainOf(t.id) }); voice(t, { wait: 1.3 }); life.all.filter(a => a.id === t.id && a !== t.a && a.on && Math.hypot(a.x - body.x, a.z - body.z) < CALL).slice(0, 2).forEach((a, i) => voice({ id: a.id, a }, { wait: 2 + i * .6, gain: .7 })); }
  // Trust. A wild animal doesn't come over by itself: ERIS walks up to it and stays calm beside it for a moment, or calls it with the sound emitter. Food does the same for those that eat.
  // One that stands its ground is offered its treat from outside its circle, and a friend comes from further away.
  const trust = new WeakMap(), closeTo = t => (MOMENTS[t.id]?.gap || 1.8) + 1.2, reachTo = (a, c) => a.friend || KINDS[a.id] ? c.far : c.fly ? 3.2 : Math.max(1.9, c.gap + .9), trusts = a => (trust.get(a) || 0) >= 1 || called?.a === a;
  function winOver(dt, t) {
    const a = t && (t.a && kindOf(t.a) ? t.a : MOMENTS[t.id] ? stage()?.of(t) : null), c = a && kindOf(a); if (!a || a.friend || c && !c.fly) return; const d = Math.hypot(t.x - body.x, t.z - body.z), speed = body.hush ? 0 : Math.hypot(body.vx, body.vz), was = trust.get(a) || 0;
    if (speed > LOUD && d < 5) trust.set(a, 0); else if (speed < QUIET && d < (c ? reachTo(a, c) : closeTo(t)) + .4) trust.set(a, Math.min(1, was + dt / CALMING));
  }
  const shyOf = (t, r) => ({ text: 'Stay calm', at: t, r, on: () => false, likes: 'Stay calm beside it' });
  let coming = null; const met = new Set();
  function come(a) { coming = { a, sec: 1.5 }; }
  // What ERIS notes about it, the first time that it meets one of this kind. Meeting one teaches its call, too.
  function hello(a) {
    const taught = kit.has('emitter') && calls(byId[a.id]) && kit.learn(a.id); if (met.has(a.id) && !taught) return; met.add(a.id); ui.tell(`Hello, ${word(a.id)}`, `${MOMENTS[a.id].text}${taught ? ' ERIS knows its call now.' : ''}`, { keep: false, kind: ui.log.has(a.id) ? byId[a.id].name : '', sec: 7 });
  }
  // One that never comes near by itself, such as the cloudwhale, swims closer for a while. How close is up to its planet.
  function beckon(t) { sound.play(t.id, { horns: true, gain: gainOf(t.id) }); voice(t, { wait: 1.3 }); t.a.beckon(); ui.tell(`The ${word(t.id)} heard`, 'It is on its way. It never swims over an island, so the edge is the place to wait.', { keep: false, sec: 8 }); }
  // The sound emitter plays an animal's own call. The animal answers and comes over, and waits by ERIS for a moment, long enough to be offered something.
  let called = null; const word = id => byId[id].name.toLowerCase(), release = () => { if (!called) return; if (called.a.call === called.spot) { called.a.call = null; called.a.wait = 2; } called = null; };
  function callOver(a, body) { release(); called = { a, t: 0, stay: 0, spot: { haste: 2.2 } }; aside(body); a.call = called.spot; sound.play(a.id, { horns: true, gain: gainOf(a.id) }); voice({ id: a.id, a }, { wait: 1.3 }); }
  function aside(body) { const { a, spot } = called, c = kindOf(a), gap = c.fly ? .9 : (c.gap || 1) + .5; if (called.stay || called.yaw !== undefined && Math.hypot(spot.x - body.x, spot.z - body.z) < gap + 1.2) return; const yaw = called.yaw = roomy(a, body, Math.atan2(a.x - body.x, a.z - body.z), gap); Object.assign(spot, { x: body.x + Math.sin(yaw) * gap, y: body.y + 1.35, z: body.z + Math.cos(yaw) * gap, yaw: yaw + Math.PI, drop: 0 }); }

  return {
    // For the lessons: the closest wild animal that likes something ERIS carries, and the plants an item can be collected from now
    shy(body, far) { const a = tame.filter(a => !a.friend && a.on && !a.busy && PET[a.id].eats && bag[PET[a.id].eats] > 0).map(a => ({ a, d: Math.hypot(a.x - body.x, a.z - body.z) })).filter(q => q.d < far).sort((p, q) => p.d - q.d)[0]?.a; return a ? { name: byId[a.id].name.toLowerCase(), at: a.target } : null; },
    picked: (item, targets) => targets.filter(t => PICK[t.id]?.item === item && !t.tucked && !t.bare && t.on !== false),
    friends, wild, won: () => tame.some(a => a.friend), get total() { return tame.length + nursed.length; }, nurse(list) { nursed.push(...list); },
    // A nursed animal of this kind goes back to the others as a friend. Returns what that means on its planet, or null when all of them are friends already. The first of a kind is left out, because some of those hold something that ERIS has to earn.
    adopt(id) { const a = tame.find(a => a.id === id && !a.friend && a.key !== `${id}0`); if (!a) return null; a.friend = true; friends.add(a.key); return onFriend?.(a) || ''; },
    bond: t => !t.a || !t.a.nursed && !PET[t.id] ? '' : t.a.friend ? 'friend' : t.a.hurt ? 'hurt' : 'wild', save: () => ({ friends: [...friends] }), kinds: () => [...new Set(everyone().filter(a => a.friend).map(a => a.id))],
    // What can be done with a target, if anything
    useOf(t) {
      const p = PICK[t?.id], c = t?.a && kindOf(t.a);
      if (p) return { text: p.text, at: t, r: 2.3, on: () => !t.bare, run() {
        t.bare = 100; t.pick(false); sound.play(p.item); bare.push(t); kit.gain(p.item, p.n); if (!told.has(p.item)) { told.add(p.item); ui.tell(p.title, p.note, { sec: 6 }); }
      } };
      const own = t && !c && t.on !== false && MOMENTS[t.id] ? stage()?.of(t) : null, vast = VAST[t?.id], r0 = own ? vast || closeTo(t) : 0, next = own && Math.hypot(t.x - body.x, t.z - body.z) < r0 && Math.abs(t.y - body.y) < (vast || 3.5) && stage().can(own);
      if (next && (vast ? own.visit : trusts(own))) return { text: `Greet the ${word(t.id)}`, at: t, r: r0, tall: vast || 3.5, afloat: true, on: () => t.on !== false && stage().can(own), run() { stage().visit(own, hello, true); } };
      const shy = next && !vast ? shyOf(t, r0) : null, reach = c ? reachTo(t.a, c) : 0; if (shy && (kit.knows(t.id) || !calls(byId[t.id]))) return shy;
      if (t && kit.has('emitter') && calls(byId[t.id]) && !t.a?.hurt && !t.a?.visit && t.on !== false && called?.a !== place(t)) {
        const far = Math.hypot(t.x - body.x, t.z - body.z), ready = c && far <= reach && (!c.fly || t.a.friend || trusts(t.a)) && (t.a.friend || !c.eats || bag[c.eats] > 0);       // ready: ERIS can meet it here, which comes first
        if (!ready && !kit.knows(t.id)) return { text: `Listen to the ${word(t.id)}`, at: t, r: reachOf(t.id, LISTEN), tall: 30, on: () => t.on !== false, run() { hear(t); } };
        if (!ready && !c || c && !t.a.busy && far > reach) return { text: `Call the ${word(t.id)}`, at: t, r: reachOf(t.id, CALL), tall: 30, on: () => t.on !== false, run() { if (c) callOver(t.a, body); else if (t.a?.beckon) beckon(t); else { askFor(t); if (own) come(own); } } };
      }
      if (c && c.fly && !t.a.friend && !trusts(t.a) && t.on && Math.hypot(t.x - body.x, t.z - body.z) <= reach) return shyOf(t, reach);
      if (c) return { text: t.a.friend ? c.again : c.offer, at: t, r: reach, on: () => t.on && !t.a.busy && (t.a.friend || !c.eats || bag[c.eats] > 0), likes: !t.a.friend && c.eats && !bag[c.eats] ? c.likes : !t.a.friend && Math.hypot(t.x - body.x, t.z - body.z) > reach ? 'Move closer' : '', meet: true };
      return shy;
    },
    // Meeting an animal: ERIS holds out a hand, it comes over, and the two spend a moment together
    meet(thing, body) {
      if (called?.a === thing.at.a) called = null; else release();
      const a = thing.at.a, c = kindOf(a), food = !a.friend && c.eats, wave = c.treat === 'wave' && !food && !thing.pet, knock = wave && c.again.startsWith('Knock'), touch = c.fly || wave && !knock ? null : touchOf(a.id)[food ? 'eat' : 'pet'], size = a.size || 1, ahead = touch ? lerp(.36, .42, smooth(.25, .5, touch.high * size)) : 0;       // low down the arm doesn't reach as far
      const gap = touch ? ahead + touch.ahead * size : c.gap;
      return { kind: 'meet', t: 0, stay: 0, thing, a, c, food, yaw: roomy(a, body, Math.atan2(a.x - body.x, a.z - body.z), gap, SIDE), touch, base: body, off: { x: 0, y: 0, z: 0 }, gap,
        spot: touch && { at: [-SIDE, touch.high * size + (a.y || body.y) - body.y, ahead], up: [0, 1, 0] }, pose: c.fly ? 'perch' : knock ? 'knock' : wave ? 'wave' : food ? 'offer' : 'pet' };       // the poses are MEET in moves.js, and spot is where the hand goes
    },
    // Returns true while the meeting goes on
    step(m, dt, body, stop) {
      const { a, c } = m, end = () => { a.call = null; a.treat = ''; a.wait = 2.5; for (const g of Object.values(held)) g.visible = false; return false; };
      if (stop || !a.on || m.t > (m.stay ? MEET * 2 : MEET)) return end();       // also when it came close and was then kept away
      if (c.fly) {       // its underside comes down on the palm, whatever else moves it up and down there
        const { off } = m, { sole } = touchOf(a.id); hand.updateWorldMatrix(true, false); hand.localToWorld(at.set(...PERCH)); if (a.near) { const k = Math.min(1, dt * 5); a.g.updateWorldMatrix(false, false); a.g.localToWorld(spot.at.set(0, sole, 0)); for (const n of ['x', 'y', 'z']) off[n] = clamp(off[n] + (at[n] - spot.at[n]) * k, -.3, .3); }
        a.call = { x: at.x + off.x, y: at.y - sole * a.g.scale.y + off.y, z: at.z + off.z, yaw: m.yaw + 2.9 };       // facing ERIS, so that its wings stay out of ERIS's face
      }
      else { const s = Math.sin(m.yaw), k = Math.cos(m.yaw), x = body.x - k * SIDE, z = body.z + s * SIDE; if (m.touch) join(m, dt); a.call = { x: x + s * m.gap + m.off.x, z: z + k * m.gap + m.off.z, yaw: m.yaw + Math.PI, drop: a.y - body.y }; }
      if (a.near && m.t > .7) { if (!m.stay) { greet(m); m.taught = kit.has('emitter') && calls(byId[a.id]) && kit.learn(a.id); } m.stay += dt; a.treat = m.food ? 'eat' : m.thing.pet ? 'pet' : c.treat || 'pet'; }
      for (const n in held) held[n].visible = m.food === n && m.stay < c.hold * .7;
      if (m.stay > c.hold * .7 && !m.done) {
        m.done = true; love(a, 4); sound.play(a.friend ? 'heart' : 'friend'); if (m.food) bag[m.food]--;
        if (!a.friend) { a.friend = true; friends.add(a.key); const [n, all] = tally(a.id), more = onFriend?.(a); const learned = m.taught ? ' ERIS knows its call now.' : ''; ui.tell(n === 1 ? 'A new friend' : n === all ? `All ${all} are friends` : `Another friend, ${n} of ${all}`, `${c.won}${more ? ` ${more}` : ''}${learned}`, { kind: ui.log.has(a.id) ? byId[a.id].name : '', sec: more ? 11 : 7 }); } else if (m.taught) ui.tell(`The ${word(a.id)}'s call`, 'It said hello from right beside ERIS. ERIS knows its call now, and can play it back.', { keep: false, sec: 6 });
      }
      return m.stay > c.hold ? end() : true;
    },
    // target: what ERIS is targeting
    update(dt, camera, body, target) {
      mark(dt, camera, target); winOver(dt, target); if (coming && (coming.sec -= dt) < 0) { stage()?.visit(coming.a, hello); coming = null; } if (said && (said.sec -= dt) < 0) { ui.tell(said.title, said.text, { sec: 7 }); said = null; }
      if (called) { const { a } = called; called.t += dt; if (!a.on || a.call !== called.spot) called = null; else { aside(body); if (a.near && !called.stay) sound.play(a.id, { at: a, treat: true }); if (a.near || called.stay) called.stay += dt; if (called.stay > STAY || !called.stay && called.t > COME) release(); } }
      // Picked plants grow back once ERIS has moved on
      for (let i = bare.length; i--;) { const t = bare[i]; if ((t.bare -= dt) < 1) { t.bare = 1; if (Math.hypot(t.x - body.x, t.z - body.z) > 9) { t.bare = 0; t.pick(true); bare.splice(i, 1); } } }
      hearts.visible = false; puffs.forEach((p, i) => { let s = 0; if (p.life > 0) { hearts.visible = true; p.life -= dt * .75; p.y += dt * .45; s = p.life < 1 ? p.k * Math.sin(Math.max(0, p.life) ** .7 * Math.PI) ** .5 : 0; } M.compose(at.set(p.x || 0, p.y || 0, p.z || 0), camera.quaternion, S.setScalar(s || .0001)); hearts.setMatrixAt(i, M); }); hearts.instanceMatrix.needsUpdate = true;
    },
  };
}
