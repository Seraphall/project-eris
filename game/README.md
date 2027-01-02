# The game

ERIS wakes up on a ship in orbit, which is the hub for every planet: walk around, pick a world on the star map, then launch and land. ERIS lands in a meadow that is drying out. Set up a base, scan the valley, work out where the water went, and bring it back. A second planet is a night forest whose ancient lamps never switch off. The third is a coast kept silent by a beacon that never stops calling, the fourth a world kept frozen by a machine that never got to finish, and the fifth a land that gravity engines pulled apart into floating islands. The sixth is a flooded city, and the way to the ending is at the bottom of it.

![The title screen](docs/title.jpg)

| Before | After |
| --- | --- |
| ![The dry meadow](docs/dry.jpg) | ![The meadow with its water back](docs/healed.jpg) |

![The meadow at night](docs/night.jpg)

| The forest under the lamps | The forest in the dark |
| --- | --- |
| ![Lamps lighting a grove](docs/forest-lit.jpg) | ![The same place, glowing by itself](docs/forest-dark.jpg) |

| The coast under the horns | The coast in bloom |
| --- | --- |
| ![Grey dunes and shut flowers](docs/coast-hushed.jpg) | ![The same dunes with everything open](docs/coast-bloom.jpg) |

| The frozen world | The same place with the engine off |
| --- | --- |
| ![Snow around a warm well](docs/ice-frozen.jpg) | ![Flowers in the snow, and pines still white](docs/ice-spring.jpg) |

| The islands adrift | The islands held |
| --- | --- |
| ![Broken bridges under a violet sky](docs/sky-adrift.jpg) | ![The bridges whole again under a clear sky](docs/sky-held.jpg) |

| The city under water | The same square, dry |
| --- | --- |
| ![Roofs standing out of a grey sea](docs/city-sunk.jpg) | ![Streets and reefs in the sun](docs/city-square.jpg) |

Built with [Three.js](https://threejs.org) and Vite. It runs in the browser on phones and PC, and the build is a single HTML file that can later be wrapped as a phone or desktop app.

## Run it

```
cd game
npm install
npm run dev       # also prints an address for phones on the same network
npm run build     # writes dist/index.html, one self-contained file
npm run build:pwa # writes dist-pwa/, the version for the web that can be installed
npm test          # movement, puzzle, ship, save, music and time of day tests
```

## Install it

Every merge to `main` that changes the game tests it and publishes `dist-pwa/` on GitHub Pages (`.github/workflows/pages.yml`). From there it can be installed: "Install" on the title in Chrome or Edge, or Share, then "Add to Home Screen" on an iPhone. It gets its own icon and window and plays without internet.

- `src/pwa/sw.js` keeps the whole game on the device. A new version is fetched in the background; "A new version is ready" then shows on the title or the ship, never on a planet, and any reload uses it.
- `src/pwa/install.js` is the Install button, updates, and asking the browser to keep the saves. It is left out of the plain build.
- All games on the same github.io address share one storage. ERIS's keys start with `eris.` and its caches with `eris-game-`; the worker leaves the rest alone.
- An installed game on an iPhone has its own saves, apart from Safari's. "Backup" on the title takes them across.

## Icon

<img src="icons/icon-192-round.png" width="96" alt="ERIS's face in front of a green planet">

The icons in `icons/` are drawn from ERIS's own model. `node tools/icon.mjs` makes them again after a change to the model; `tools/icon.html` holds the lighting and backgrounds. `icon-192-round.png` and `icon-512-round.png` are for the installed game, and have see-through rounded corners because Windows shows them as they are. The others stay square where something else does the rounding: `icon-1024.png` is for app stores, `maskable-512.png` is for Android, which cuts it to its own shape, and `apple-touch-icon.png` is for iPhones, and `favicon.png` is what browser tabs show.

## Controls

| | PC | Phone | Controller (Xbox names) |
| --- | --- | --- | --- |
| Move | WASD or arrows | Joystick; push further to run | Left stick; push further to run |
| Walk or run | Runs by itself; Shift switches to walking and back | | |
| Jump | Space, hold to go higher | Jump button, hold to go higher | A, hold to go higher |
| Climb a notched wall, with grips, or roots, without | Push against it | Push against it | Push against it |
| Leap on a wall | Space while pushing up or sideways; with no direction it lets go | Jump while pushing up or sideways; with no direction it lets go | A while pushing up or sideways; with no direction it lets go |
| Move along a ledge | Push sideways while hanging | Push sideways while hanging | Push sideways while hanging |
| Glide, with the glider | Space again in the air; once more folds the wings | Jump again in the air; once more folds the wings | A again in the air; once more folds the wings |
| Climb a ledge | Jump at it and keep pushing; S or away lets go | Jump at it and keep pushing; pull back to let go | Jump at it and keep pushing; pull back to let go |
| Target | Click something, or R for the next one | Tap something | Put the ring in the middle on it with the right stick, and press the left stick to keep it. Right bumper picks the closest thing on screen, then the next one further out; left bumper goes back |
| Auto-target on or off | T, or ERIS's menu | ERIS's menu | D-pad down, or ERIS's menu |
| Scan | F | Scan button | Y |
| Interact: machines, plants, animals | E, or click the target again | Tap the target again, or the button that appears left of Jump | X |
| Lock or free the mouse | X or the right button; clicking empty ground locks it too, and Escape frees it | | |
| Look | Drag, or move the mouse while it is locked | Drag anywhere that isn't a button or the joystick | Right stick |
| Call a far animal, with the sound emitter | Click it, then E | Tap it, then Call | Bumpers, then X |
| Zoom | Mouse wheel, + and −, or ERIS's menu | Pinch, or ERIS's menu | Triggers, or ERIS's menu |
| Through ERIS's eyes | V, or zoom in all the way and then once more | Pinch in all the way and then once more, or ERIS's menu | Right stick pressed, or zoom in all the way and then once more |
| Close a message | Its X, or Escape | Its X | B; once more lets go of the target |
| Have ERIS point the way | Q, or click the goal | Hold the goal box | D-pad up |
| Collection log | L, or the book button | Book button | View |
| ERIS's menu | C, Escape when nothing is open, or the face button | Face button | Menu |
| Sound on or off | M, or the speaker on the title | Speaker on the title | Can be set |
| Settings | The button under the speaker on the title, or ERIS's menu | The same | The same |
| Fullscreen | G, the button on the title, or ERIS's menu | Button on the title, or ERIS's menu | Can be set |

These are the defaults. "Controls", in Settings, changes any key, mouse button or controller button: pick it, then press the new one. If something else had it, the two swap, and nothing can be left without. Escape, the left mouse button and the controller's menu buttons are fixed. The page also has look speed, inverted looking and swapped sticks. All of it is kept on the device, under `eris.controls`.

In menus, the arrows, the keys for walking, the left stick and the D-pad move the highlight. A picks, B goes back, the bumpers turn to another tab and the right stick scrolls. Only the Skip button's own button, B, skips a scene.

Labels follow what was used last: keys, touch, or the buttons of an Xbox, PlayStation or Switch controller, drawn in `src/glyphs.js`. To show one in a message, write its action in braces, such as `{jump}`; the actions are in `src/binds.js`. Browsers show a page no controller until one of its buttons is pressed, and some don't let a controller start sound or fullscreen, so those may take one tap or key first.

Buttons also work while a thumb is on the joystick. Browsers don't make a click out of a second finger, so `src/tap.js` does.

The camera keeps the distance and angle you choose. Things between it and ERIS turn see-through, and so do the walls of the ship in front of the room ERIS is in. When the camera is on the other side of a wall, the rest of the ship goes dark, so that it can't be used to look into other rooms. The room past the sealed door isn't built into the ship at all until its door opens; a closed block stands there instead (`unseal` in `src/ship/parts.js`). Anything within 0.9 metres of the camera fades away completely before the camera gets to it, so that it never cuts a model open (not while treating an animal or playing to a door, where the camera is meant to be close). `src/veil.js` picks what fades, and the materials in `concepts/eris/kit.js` do the fading. Only the ground stops the camera.

Through ERIS's eyes, the stick steps sideways and back instead of turning ERIS, zooming in further magnifies up to five times, and nothing turns see-through. Auto-target only takes what is on the screen there, and also picks what is right ahead further away. The view stays there for climbing, gliding and swimming; only ERIS's menu, treating a hurt animal and the scenes show ERIS from outside. On a wall, up on the stick stays up while ERIS looks around. The camera follows the head slowly, and not at all while walking, so that it doesn't bob. `src/camera.js` has the way in and out, and `src/eyes.js` where the eyes are, what is hidden and the edge of the visor.

What stands in front of something keeps it from being targeted, by tapping, by the next-target button and by auto-target (`src/sight.js`). It works with the solids of a level, so scenery that should hide things needs a solid, and a tree's solid needs `crown`, which says where its leaves are. Things that have turned see-through can be looked through.

Scanning asks for more than that. ERIS has to be within 1.5 metres of the nearest part of the target (`inRange`, `RANGE`). Straight up and down the scanner reaches 1.5 metres further (`LIFT`), so that an owl on a lamp or a ray overhead can be scanned from right below. `reach` on a planet says how far off the middle may be, for something that should take less than that. An animal that can't be befriended has to let ERIS walk up that close, or slow down for it. The beam also has to get there from ERIS's hand (`beamTo`). The middle of the target, its top or one of its sides is enough, and the beam points at the part that it can get to. Nothing counts as see-through, and a platform that the target stands on blocks the beam like any other. What lies whole in more than a metre of water takes the dive seal (`tooDeep`), and faded writing takes the light scanner. When something close can't be scanned, its label says why, the scan button is dimmed, and pressing it explains. An animal that slips behind something during a scan ends it. Auto-target takes what can be scanned first. Interacting with things works as before.

With a controller, what the ring in the middle of the screen is on is the soft target, up to 18 metres from the camera and with auto-target off too: ERIS can scan and use it for as long as the ring is on it. Pressing the left stick makes it the hard target, which stays when the ring moves on. It works like a click: again to interact, on empty ground to let go. A hard target comes before a soft one. `makeRing` in `src/pick.js` has the rules, and `aimRing` in `src/play.js` uses them.

The order for the bumpers and R is in `src/pick.js`: everything comes up once, and after five seconds without a press it starts over with what is closest.

With something in its arms (a hurt animal, an ember or the sun), ERIS can't scan, and can only do what that thing is for. A use that fits says so with `hands: true`, and the bumpers only go through those. Anything else says "Hands full". An ember can be let go of anywhere with *Drop the ember*, which is what Interact does while there is nothing else to do with it.

From 1000 by 600 pixels, unless it is played by touch, the menus are windows in the middle, with ERIS on the left. All of that is at the end of `src/style.css`; `--stage` is the share of a window that stays clear, and `ui.js` moves the view there. A menu frees a locked mouse and locks it again after. The mouse pointer is drawn in ERIS's colours by `src/cursor.js`.

ERIS's menu has three tabs and opens on the one used last. **ERIS** has the colours, everything in the satchel (`src/station/satchel.js`), and the tools and upgrades fitted so far, while the camera looks ERIS in the face. **Trip** has how far the planet has healed, "Return to ship" and "Save game"; aboard the ship it is **Star map**. **Settings** has sound, zoom, auto-target, fullscreen, the keys and "Start over". The title opens the same Settings page without the other tabs or "Start over"; `src/settings.js` runs it in both places, so a new setting belongs there and in `#page-settings`.

The compass shows which way the view faces, on every world but not aboard the ship. On wide screens it is at the top in the middle, and on an upright phone under the battery. North is -z and east is +x everywhere, and place names go by that from the middle of the land, so a new planet has to keep to it (`src/compass.js`; `test/compass.test.js` checks the places whose names or descriptions give a direction).

Its marks are chosen in `src/waymarks.js`: the base, the places a planet is healed at (`marks` of a planet, with the ids of its meters), hurt animals, and a gem for 45 seconds after the player asks for the way with the goal box, its key, or the line for a tool's part. Places and animals only show once ERIS has been near them, and the places are kept in the save as `marks`. The name of a mark shows when it is straight ahead.

The face button shows the same expression as ERIS, blinks included, so you can see it while the camera is behind. Its outline is the colour chosen for ERIS.

## Room for the animals

Each planet's own code moves the middle of its animals. `src/berth.js` keeps the rest of them, from nose to tail, out of trees, rocks, walls, low branches and each other: it measures how much room an animal takes on its own model, and moves and turns it aside. That works for every animal that goes through `pose()` in `src/lively.js`, so a new one needs nothing. It leaves an animal alone while ERIS feeds or pets it; for that, `src/pals.js` has ERIS turn to where the whole animal has room. Mark an animal `led` when it keeps to a path or a perch of its own. Only solids count, so scenery that should not be walked through needs one.

## The wildlife bay

ERIS can walk onto the bay's deck. Friends rest there, each in a place that suits them. The rules are in `src/bay/rules.js` and the parts outside the bay in `src/bay/field.js`.

- **Partners:** one friend can come along. Each planet has one animal for each skill (`SKILL`): a tracker leads ERIS to the nearest thing that is missing from the log, a digger opens small mounds of loose earth, a fetcher brings bundles down from high places, and shy animals stay put around a calmer. Mounds and bundles fill up again after four minutes of play.
- **Studies:** there are three lines to find out about every animal (`src/bay/studies.js`), and each of them is a scene that really happens (`src/acts/`). Animals play their scenes at random while ERIS is close enough to see them, in an order that shows each of the three before one comes again. Only animals that live there take part: if a scene needs somebody who is further off, that one walks over first and goes home afterwards. A line only counts when the player has seen it: on the screen, nothing in front of it, for at least 70% of the part that matters. ERIS may walk around while it watches. A partner is better at its skill once its study is finished.
- **Adding a scene:** `src/acts/cue.js` explains how a scene is written. It is a function of time that says where everybody and everything is, so it can be tried without a planet; `test/acts.test.js` does that for all of them. A new animal needs three lines and three scenes, and a moment in `src/acts/moments.js` if it can't be befriended. Anything large that a scene uses, such as a doorstep or a stone, goes into its `set`: `src/acts/sets.js` puts those on the planet for good, in the same places every time, and the animal walks to one.
- **Hurt animals:** see [below](#hurt-animals). Some need the bay's table and a remedy from the greenhouse.
- Where mounds and hurt animals are is worked out from the land by `src/bay/layout.js`, the same way every time, and then kept in the save. Bundles have fixed places in `src/bay/bundles.js`, which no jump or climb reaches; `test/bay.test.js` tries them.

### Hurt animals

Every planet has two hurt animals from the start, not far from the base: one that ERIS helps where it lies, and one that has to be carried to the bay. Both stay around as friends. The heart that shows when ERIS targets a friend has a small bandage on it for an animal that ERIS has nursed. Once an animal is well it is met like every other friend, through `src/pals.js`: it comes when it is called, and the ones that fly land on ERIS's hand. After that more of them turn up, one at a time: about ten minutes of play apart, or soon after a later landing, and half as often once the planet is healed. Each lies somewhere else, is never the same trouble twice in a row, and waits until ERIS finds it. A wild one of its kind becomes a friend, and about one in four comes back later with something from the planet. Nothing here is needed to heal a planet or for the ending. Animals never die and never get worse.

They lie down until they are well: `src/bay/lying.js` finds the legs of any animal and folds them. Those in `STANDS` there keep standing. They keep away from hazards and from the homes of hostile animals (`calm` in `src/nature/worlds.js`).

- **Look:** the scan says what can be seen, never what to do.
- **Care:** ERIS does one thing by hand, with a close camera. There are four moves: hold something at the right distance, stroke places in the right order, wait for the right moment, and place what fits. One line under the button says what to do: `how` in `hurts.js`, or else the one for its kind in `care.js`. If it goes wrong the animal flinches and that step starts again. Everything works with one thumb, or with left, right and one button. ERIS can step back at any time.
- **Remedy:** only for those in the bay. Each of a planet's two plants helps against other troubles, and a remedy from the rare plant helps against all of them. The animal is well after a minute of play.

Who they are is in `src/bay/hurts.js`, the rules of the four moves in `src/bay/care.js`, the camera and the controls in `src/bay/care-view.js`, what is stuck to them in `src/bay/props.js`, and the animals out on the planet in `src/bay/nursed.js`. To add a trouble, add it to `TROUBLES` and, if something should be seen on the animal, to `BUILD` in `props.js`. `test/hurts.test.js` plays every one of them.

How a treatment moves: ERIS walks around the animal to its place while the camera follows, and `src/bay/hands.js` moves both hands like something with weight, so they never jump. Where they go comes from the prop: `work()` in `props.js` returns the places for the hands, and `pieces` are what ERIS puts there itself. `on()` there sticks something to the animal's skin, on the part that moves. `src/bay/lying.js` softens every change of pose, and lets a healed animal get up over most of a second. Where ERIS stands beside the big animals is `BIGS` in `care-view.js`. ERIS keeps its face and chest out of the animal by itself (`room()` there); `ROOM`, `NEARER` and `UPRIGHT` give more space beside the ones that need it. `test/treating.test.js` checks the motion.

With a patient in its arms ERIS walks to the front of the bay's table before it lays the animal down (`toTable` in `src/station/places.js`), and it only does so from the open side of the bay. ERIS carries each animal the way round it will lie on the table (`tableYaw` in `src/bay/lying.js`), so it doesn't turn on the way down. The ring of light over the table is `src/station/holo.js`. It measures the animal that lies there, so it fits every patient without a size of its own.

### Gear for partners

The workbench on the ship makes one piece of gear for each of the 24 partners, once ERIS has befriended that animal. It takes a bronze spring or a lodestone and two of something that grows on the animal's own world, and never uses up what a tool still needs. The animal wears it, in the bay and when it comes along. Gear doesn't count toward 100%.

Each piece can be hidden and shown again, at the workbench or in the wildlife bay, and the workbench can do all of them at once. That only changes how the animal looks: hidden gear still works (`kit.plain`).

| Skill | Gear | What it does |
| --- | --- | --- |
| Track | Bell collar | Finds things from 35 m further away |
| Dig | Claw caps | Half of the mounds have rare seeds, instead of one in six |
| Fetch | Light harness | Brings back twice as much from one trip |
| Calm | Weighted blanket | Keeps shy animals calm 5 m further out |

The rules are in `src/bay/gear.js`. `src/bay/wear.js` fits each piece to the model by feeling for its skin, so a new partner only needs a line in `FIT`.

## The greenhouse, hybrids and rings

- **Climates:** each of the three beds has light, water and warmth, in three steps. The climate decides how fast a plant grows: with none of the three right it won't, with one it is slow (half speed), with two average, and with all three fast (double speed). The plant shows what is wrong. With all three right, a grown plant thrives: twice the harvest, and a remedy for the wildlife bay. Each plant gives its own, and a rare plant gives one that helps any animal of its planet. The answers are `LIKES` in `src/station/climate.js`.
- **Crossing:** the planet's two crops, thriving next to each other with the third bed empty, make that planet's hybrid. It uses up both plants. The hybrid can only be lifted, for three seedlings.
- **Rings:** each planet has three rings of pale stones, `SPOTS` in `src/garden/spots.js`. A hybrid planted in one does its job there: springbulbs bounce ERIS onto pillars, moonbells bring out a shy animal, humpillows open buds, thawlace melts a drift, liftblooms lift the glider and tidelamps throw ERIS out of the water. Each leads to a seed pod with a rare seed or remedies. A pod high up also opens for an ERIS that got up to it without the hybrid, such as with the glider.
- **Rare plants:** a rare seed grows into an uncommon form of one of the planet's crops, with its own log entry.
- `node tools/greenhouse/build.mjs` builds a page for trying the building, in `tools/greenhouse/dist/`.

## Before the landing

- Title: Continue, New game or Load game. The game saves by itself to the autosave as you play. "Save game" in ERIS's menu keeps a copy in one of three manual saves. Continue picks whichever save is newest, and passes over a new game that never left orbit. Starting or loading another game replaces the autosave, so the game offers to keep it first if no manual save has it. Progress from before there were saves moves into save 1.
- A new game opens with a film of about half a minute (`src/intro.js`): Sedgemere green and whole, the sound of the ancients' machines coming on, the land drying out, the other worlds, and the ship. The camera then flies in through the window of the charging bay and stops on the exact picture that ERIS's waking up starts from, so there is no cut. Skip goes to the waking up, which has its own Skip. The words are `LINES` in the same file.
- After that a new game starts on the ship. Continue and Load game start there too, without the film: ERIS wakes up on the charging cradle, wherever the game was left. The planets keep all their progress.
- Star map: swipe, tap a planet, or use the arrow buttons or keys. The planets go round, so the last leads on to the first and back. Only the planets, the lines between them and the stars are shown, not the ship. Sedgemere turns greener as its ponds fill. Gloamwold gets its teal and violet back as its groves go dark. Stillsound turns green and pink as its coves go quiet, Hoarfell goes from grey ice to bright snow, open water and patches of moss as its hearths are lit, Driftholm loses its violet haze as its islands get their weight back, and Fathomstead's sea clears as it goes down. All six can be visited from the start, and each keeps its own progress in a save.
- The title screen shows ERIS sitting on the roof of the ship, with only stars behind.
- The first trip to a planet plays the whole launch and landing. The drop pod in the pod bay lets one of its panels down as a ramp, ERIS walks up and sits down inside, the roof of the bay slides open and the pod leaves through it. After the landing ERIS walks down the same ramp. On later trips the landing is shorter: ERIS walks out and the whole base unfolds again, ecodome included.
- While a planet or the ship loads, ERIS sits in the shaking pod, beside a short briefing on the planet. The height scale is the progress bar. It stays for at least 3.4 seconds.
- "Return to ship" in ERIS's menu, under Trip, works from anywhere on a planet. Using the drop pod does the same once the base is set up. The scene cuts to ERIS at the base, which folds up the same way it unfolded, ecodome included. ERIS climbs in, the pod flies back and docks in the pod bay. Replanted plants stay on the planet.
- Skip or Escape ends any of these scenes, and the loading screen once loading is done. Devices set to reduce motion get the loading screen without the shaking, and no scenes.

![Loading, landing, packing up, taking off and docking](docs/trips.jpg)

## The ship

The first place in the game, and the way to all the others.

![The navigation room](docs/ship.jpg)

![The title screen, the walk up the ramp and the launch](docs/launch.jpg)

- **Charging bay:** where ERIS wakes up, with the workbench across from the cradle. The way out teaches scanning and jumping.
- **Navigation:** the star map. It is also in ERIS's menu everywhere on the ship, where every planet is listed with how far it has healed.
- **Observatory:** the ecodomes, to walk between and lean in to.
- **Archive:** records of the mission and every planet's log, with a tab for the records and one for each planet ERIS has landed on. A dot marks a tab with something new in it. Records appear by themselves as the work goes on.
- **Pod bay:** climb in to choose a planet and launch. The pod that stands here is the one that flies, and it leaves through the hatch above it (`HATCH` in `src/ship/rooms.js`). A shelf holds a keepsake from each recovered world.
- **Sealed door:** in the hall. The light scanner reads its faint writing. It opens at the very end of the game; see [The ending](#the-ending).
- **Cockpit:** in the bow, behind a door in the charging bay that is locked, also for ERIS. The game never says what is inside.

Rooms on standby get full power as worlds recover, and that world's plants grow in a planter in the navigation room. The ship has a log of its own with ten entries, and [a 100% of its own](#what-100-means).

While a player is new, a marker floats over the next objective, or waits at the edge of the screen and points the way. The button it takes glows, and the goal box ticks off what is done. This lasts from the wake-up until the first find on the first planet, so it never gives away a puzzle. `src/guide.js` has the rules, and each place names its next step in `lead()`.

After that, lessons take over (`src/lessons.js`). A lesson waits until its thing first becomes possible, on whichever world that is, and shows one short line at a time with the same marker. It waits while ERIS is busy with a puzzle, goes quiet for a while when nobody follows it, and never comes back once it is done or waved away. *Lessons* in the settings turns them off. Each one leaves a page in the guide. A new system adds its own entry to `LESSONS`; one without steps only adds its page, and `ui.tell(..., { learn: id })` adds a page together with a message.

The book button opens the log with three pages: *Collection*, *Guide* and *Messages*. `ui.tell()` keeps every message for reading again, by place, unless it is given `keep: false`, which is for short confirmations and for anything the log or the archive keeps already. Pages, messages and tips that were shown belong to the save (`src/notes.js`).

The line under the goal follows the tool that a world has the parts for, and names one part that can be had right now (`src/station/parts.js`). Tapping it makes ERIS point there, and so does asking for the goal a second time while ERIS is still pointing. A use that gives an ancient part says so with `part`.

Holding the goal box makes ERIS point at the nearest thing that goal still takes, on every planet and aboard, at any time in the game. What is done already is left out. `goal()` of each place returns its line together with a function that lists those things, so a new goal needs both. Moving, or using something, ends the pointing. On phones the box folds down to two lines of the goal 8 seconds after anything in it last changed; that tap also opens it again (`makeFold` in `src/guide.js`). A use can also have ERIS point at something by itself, with `pointAt(place)`.

An entry that is picked, in the log or in the archive, opens in a window of its own over the list (`src/popout.js`). Its Close button, Escape, B or a click beside it goes back to the same place in the list.

"New" marks what has not been opened yet. "Clear all "New" tags" in the log clears that place's tags, and in the archive those of every tab, records included.

The words on the ship never say who is aboard or whether anyone is. `test/ship.test.js` checks this for the records and the ship's log.

To add a record, write it in `src/ship/records.js`. Rooms, doorways and how many recovered worlds a room needs are in `src/ship/rooms.js`. `src/ship/parts.js` draws the inside, and `src/ship/hull.js` the outside: the hull, the cockpit, the hatch over the pod bay, the stern and the tunnel to the observatory. Rooms stand half a unit apart and each draws its walls, deck and ceiling only up to the middle of that gap. Two faces in the same place flicker.

## The observatory

A glass-roofed room on the ship keeps an ecodome for every world. Walk in from the navigation room and go up to a dome. "Lean in" brings up that ecodome: ERIS bends down to the glass and the camera comes closer. There is no other way in and no separate screen for it.

![An ecodome in the observatory](docs/observatory.jpg)

- A dome holds everything scanned on its planet so far. Until ERIS sets up a base there, the dome is still packed in its closed drop pod. When the whole log is scanned, the dome counts as complete: its rim turns gold and sparks drift up inside.
- Drag to turn a dome, and pinch or use the mouse wheel to zoom. Tap something in it to read its note. The arrow keys go through what is in it. "Step back", E or Escape goes back to walking.
- Where ERIS stands and the camera looks from is `leanAt` in `src/ship/rooms.js`.
- It shows the game in the autosave. "Start over" on a planet empties that planet's dome.
- A new planet gets its dome from the `dome` part of its own file. Nothing has to be added in `src/observatory.js`.

### Fixtures and the planter

Three old fixtures aboard have each lost an ancient part. ERIS mends each with a spare one: a part that a tool still needs stays in the satchel. They are only for enjoyment, and no text says who used them before. All three and the planter can be scanned, broken or not, and count toward [the ship's 100%](#what-100-means). The bronze tongue, cold coil and old gasket can each be found three times, which is exactly enough for one tool, one [machine](#the-broken-machines) and one fixture. The dawn iris can be found three times too: for the light scanner, the kite winch and one of the extra battery bars. Nothing else may ever cost one of these; `test/toys.test.js` checks this.

- **Listening horn** (archive, bronze tongue): plays the music of any world ERIS has been to, in its healed version once that world has recovered, and the call of any animal in the logs. The music keeps playing around the ship until it is switched off or the pod launches.
- **Frost window** (pod bay, cold coil): one pane of the bay's long window, which freezes over from the bottom up once the coil is in. Up close it is a minigame on a page of its own, with the real view from that window behind the glass. The glass has the same proportions as the pane aboard on every screen, so what is drawn there is what the pane shows. The frost grows feathery white plants: four that always come up, and one for every plant in the logs. Rubbing the glass with a finger or the mouse leaves clear lines, and so does holding jump while moving with the keys or a stick. The button for the next target grows another plant. Whatever is on the glass stays there after stepping back, and in the save (`ship.frost`, kept as points).
- **Glass tank** (observatory, old gasket): fills with water, and the fish in the logs swim in it.
- **Planter** (observatory, no part needed): one bed with the same three dials as a greenhouse, for any plant from any world. It has power once the first world has recovered. A rare plant grown here goes in the log of the world it comes from.

What each fixture needs, says and where it stands is in `src/ship/fixtures.js`, `toys.js` runs them, `fixture-models.js` and `frost.js` draw them. The plants that the frost can grow are in `frost-art.js`.

## Plants and animals

- Threadgrass gives seeds and thirstbulbs give juice. Picked plants grow back once ERIS has moved on.
- Dewbacks come over for seeds and mud skitters for juice. After that they are friends: dewbacks can be petted and skitters wave back.
- Petalwings, which arrive once plants recover, land on ERIS's hand.
- In the forest, hushcaps give spores and nightbells give nectar. A picked hushcap loses the white spots on its caps and keeps its size. Glintmoles come over for spores and moonharts for nectar, and duskwings land on ERIS's hand once their lamp is out.
- A friend shows a small heart over its head while it is the target. A wild animal has none, and the words under a target say which it is. In the log, each kind that can be befriended has a row of hearts, one for each animal.
- Hands and animals really meet. `src/touch.js` finds the places from each animal's own model: where its mouth and the top of its head are, how it stands on a hand, and how it lies across both arms. The hand goes there, ERIS bends down as far as it takes, and the animal comes the last few centimetres by itself. A new animal needs no numbers for this, as long as its head is a group called `head`.
- The partner from the bay is petted the same way as any other friend.
- Moving off ends a meeting. The log counts friends, and both friends and collected items are saved. The code is in `src/pals.js`.

## What 100% means

A planet is at 100% when it is healed, everything in its log is scanned, its [broken machine](#the-broken-machines) is mended, and every animal that can be befriended is a friend: each one of them, not one of each kind. Healing a planet and the ending don't ask for any of it.

- The rule is in `src/complete.js` and works from a save alone: `complete(save, id)` for one planet, `allComplete(save)` for all six and the ship, and `progressOf(save, id)` for the numbers. ERIS's menu and the star map show them.
- How many animals can be befriended is in `src/herds.js`, which the planets read when they put them out. The other kinds, such as flocks, fish and what comes with the weather, stay wild, and a scan is enough for them.
- The ship has its own 100%: its whole log is scanned and the three [fixtures](#fixtures-and-the-planter) are mended (`shipOf(save)`). It is listed after the planets in ERIS's menu aboard and next to "Ship" on the star map. It changes nothing on a planet, but `allComplete` asks for it too.
- The first two hurt animals of a planet become friends once they are well, and count like every other friend. The ones that turn up later never count. Behaviour studies and partners' gear don't count either. Hybrids, rare plants and visiting animals do, because they are in the log.
- Once a log is complete, the goal counts the animals that are left and points at them, and then names the machine if it is still broken. A tracker from the wildlife bay finds wild animals too, when there is nothing left to scan nearby.

## The broken machines

Every planet has one small ancient machine that does nothing but please whoever stands in front of it. Each lacks an ancient part from another world.

| Planet | Machine | Missing | What it does again |
| --- | --- | --- | --- |
| Sedgemere | Water wheel, north of the base | Old gasket, Fathomstead | Waters its flower bed, one spray at a time. Dewbacks come over |
| Gloamwold | Moth clock, between the base and the western grove | Bronze spring, Sedgemere | Six metal moths fly, and emberflies join them |
| Stillsound | Fog catcher, where the spit begins | Cold coil, Hoarfell | Combs water out of the air. Two tidestilts move in |
| Hoarfell | Snow bell, south of the base | Bronze tongue, Stillsound | Rings when snow is coming. When ERIS rings it, it starts to snow. Pipfoxes come to listen |
| Driftholm | Kite winch, north of the base | Dawn iris, Gloamwold | Flies a kite that ERIS can steer, with ribbonrays around it |
| Fathomstead | Basin of boats, beside the base | Lodestone, Driftholm | Seven boats sail by themselves. Two more sillmartens move in |

- They can be found and scanned on a first visit. A part that a tool still needs can't be spent on one (`kit.spare` in `src/station/rules.js`), so there is no dead end. None of them is needed to heal a planet or for the ending, but they count toward 100%.
- Four tools used to take two ancient parts. A save that made one of them back then gets the second part back, once (`owed` in `src/mend/rules.js`).
- The code is in `src/mend/`: `rules.js` says where they stand and has no rendering, `machines.js` has the models, `entries.js` the words and `view.js` puts them in the game. They are only drawn when they are close.

## Living planets

Every planet has weather, animals that come with it, and ground to replant. The three animals add three entries to each log, and the [areas past the hills](#areas-past-the-hills) five more, on top of the counts further down. None of it is needed to heal a planet, and it all works with older saves. The code is in `src/nature/`.

![Rain, sporefall, a squall, snow and rain that falls upwards](docs/living-weather.jpg)

![A cut patch, and the same patch grown over](docs/living-patch.jpg)

- **Weather** comes and goes every few minutes, and depends on how well the planet is. Sedgemere has dry wind until it recovers, then rain and mist. Gloamwold has ground mist, sporefall and falling stars. Stillsound has sea fog, squalls and petal wind. Hoarfell has fresh snow, diamond dust and, once it is healed, snow out of a clear sky. On Driftholm the rain falls up wherever an island is loose. Fathomstead has rain, sea smoke and, once it is healed, lights that rise out of the water at night. It is the heaviest planet to draw, so its weather is kept light. None of it shows under water, and it clears while a scene plays. Fog never closes in further than about 40 metres, so machines and marks stay readable, and lightning is left out when the device asks for less motion.
- **Wildlife:** three new animals on each of them. One comes out for one kind of weather, one moves in on replanted ground and can become a friend, and the third is a flock that circles and lands every now and then. On Sedgemere the third is a heron that hunts in full ponds.
- **Replanting:** each has four six-sided patches where the living ground was cut out. In Fathomstead two of them are kelp beds in shallow water. A grown greenhouse bed can be harvested, or lifted as three seedlings, which is enough for one patch. A patch can be planted once the land around it has recovered. It takes 100 seconds of play to grow over, half that in rain, and keeps growing while ERIS is away. New friends can bring seedlings too.
- `src/nature/worlds.js` lists all of it for each planet. `buildWeather`'s `LOOKS` in `weatherview.js` says what falls.

## Battery and danger
The battery is a health bar and nothing more: it never runs down by itself. It starts with four bars of 25 and shows under the log and ERIS's face.

| What hurts | How much |
| --- | --- |
| Landing faster than 9.2 metres a second | 10, and more the faster it is, but never more than 90 |
| Water without the dive seal, by the highest joint it reaches | Knees 0.5 a second, hips 1, waist 1.5, elbows 2, shoulders 4, neck 8 |
| Being all the way under without the dive seal | 25 a second |
| Being frozen or too hot on Hoarfell without the heat core | 6 a second |
| A shove from a hostile animal | 16 to 28, by animal |
| A stingbell | 8 |
| A big wave | 18 |
| Steam from a vent | 16 |
| Lightning | 22 |
| A torn cable | 14 |

Falling builds up speed, and only the speed at which ERIS lands counts. At full gravity the heavy landing starts at a drop of 2.8 metres, and each metre past that costs 7 more. In Driftholm's light places the same drop is slow and costs nothing, and neither does landing with the glider open.

Water that is in the joints stays there during a jump, so hopping costs the same as wading. The way to the market sluice in Fathomstead costs about 6, and nothing that heals a world without the seal needs a longer wade.

On Hoarfell a full cold draft freezes ERIS in about three seconds. A carried ember, or standing right by the ember well, builds up heat, and that heat carries ERIS through a draft for a while. About twelve seconds with a fresh ember is too hot. Returning the ember to a fire or dropping it stops the heat. The heat core keeps ERIS level: neither drafts nor an ember change how warm it is. It doesn't protect from the blast of a steam vent.

Damage shows on ERIS: scuffs and soot that grow as the battery drops, frost when it is cold, a red glow when it is hot, sparks when it is hit, and a limp on the last bar. At zero ERIS shuts down and wakes in its cradle on the ship with the same scene as loading a game. Nothing is lost, and the base comes back too. Nothing may say who brings ERIS back.

*Recharge in the pod* at the base fills the battery, and so does *Recharge in the cradle* in the ship's charging bay. Both are scenes with the usual Skip button, which fills the battery at once. Going back to the ship doesn't by itself, so the damage and the bars stay until then. Loading a game always starts with a full battery, because ERIS wakes up in the cradle. The workbench makes up to four more bars out of ancient parts that no tool needs any more.

The rules are in `src/battery.js`, the sparks and the look in `src/hurt.js` and `concepts/eris/kit.js`, the pod scene in `src/charge.js` (the mast goes down and the roof opens first, because ERIS is taller than the doorway), and the cradle scene is `charge()` in `src/ship/ship.js`.

## Dangers and hostile animals

None of these is needed to heal a world, and each one gives a sign before it hurts. Every world has one danger in the land and one hostile animal, two of each kind, and befriending them counts toward 100%.

| World | Danger | What keeps ERIS safe | Animal | What upsets it |
| --- | --- | --- | --- | --- |
| Sedgemere | Thin ground | Keep moving | Ridgeclaw | Coming close, running |
| Gloamwold | Stingbells | Walk, don't run | Rootboar | Running, from far away. It hardly sees |
| Stillsound | Big waves on the way to the beacon | Stand behind a tall rock | Galewarden | Any step toward its nest |
| Hoarfell | Steam vents | Stand beside one, not on it. It is warm there, even in a draft | Rimehorn | Coming close, running |
| Driftholm | Lightning in charged spots | Leave the glowing ring, or stand right by an old rod | Thunderhare | Coming close. Quick to strike |
| Fathomstead | Torn cables | Wait until it is dark, or drain the quarter | Gateclaw | Coming close. Slow, and hits hardest |

**Hostile animals** stand their ground where others run. The ridgeclaw puts its claws up and rattles when ERIS comes within 3.8 m, or runs within 8 m. After 1.7 seconds of that it lunges and shoves ERIS away, if ERIS is still in reach. It never leaves its place to follow. Offer it a treat from outside its circle, or call it with the sound emitter, and it comes over and becomes a friend like any other animal, which counts toward 100%. A partner that calms animals makes the circle smaller, the warning longer, and running harmless. The rules are in `src/danger/temper.js`, and `fierce` in `src/nature/wild.js` moves the animal. To add one: a kind in `KINDS`, and an animal with `way: 'fierce'` and its `homes` in `src/nature/worlds.js`. An animal with `hurt` set never turns hostile.

**Thin ground** is dried mud over a hollow. A plate carries ERIS for 0.7 seconds, cracks, and then breaks with the ones around it. Running gets across, standing still or landing from a jump doesn't. The fall takes less than a bar, and a slope leads back up. The mud dries over again once ERIS is far away. Rules and places are in `src/danger/thin.js`, the look in `src/danger/thin-view.js`.

**The dry lake** in the east of Sedgemere is thin ground on a larger scale, with an old cistern under it. The grey plates are the heads of the cistern's pillars and never give way, the pale ones break in half the time, and some are gone already. Across it is a shelf with two finds, which can't be reached any other way. Whoever falls through lands in the cistern, with three more finds and a door that only opens from the inside and stays open; the goal line points to it until then. The walls are as thick as the ground around them, so nothing falls in behind. The rain gauge on the shelf really measures: rain fills it, dry weather empties it. Nothing down there is needed to heal the valley, but the five finds are part of the log. Places are in `src/danger/thin.js` (`LAKE`, `PILLARS`, `HOLES`) and `src/danger/cistern.js`, the look in `src/danger/cistern-view.js`.

**The other five dangers** are in `src/danger/hazards.js`: where they are, how long the sign lasts and what a hit costs. `hazards-view.js` draws them, and `DANGER` in `src/nature/nature.js` has the words and sounds. Trees, rocks and plants keep clear of them through `offHazard()`.

## Nothing holds ERIS for good

A body that tries to move for four seconds without footing, and gets nowhere, is carried to the last firm ground it stood on (`trapped()` in `src/physics.js`). That covers pits with only steep sides and currents that turn back on themselves. Pushing against a wall on level ground does not count.

## Keeping it light

Plants go through `scatter()` and buildings through `bake()`, both in `src/living.js`. They cut anything large into pieces of a few dozen metres, so what is behind the camera or out of reach of the sun's shadows is not drawn. Use them for a new planet too. If the frame rate stays low, `pace()` in `src/main.js` draws fewer pixels.

- Land and plants use a simpler kind of light than machines and animals (`mat()` in `concepts/eris/kit.js`), because they cover most of the screen.
- `condense()` and `bake()` join pieces of different plain materials into one mesh, with each point keeping its own look. Give a material an `id` if its colour or glow has to change later.
- Phones draw about 60 frames a second, also when the screen could do 90 or 120, because every extra frame is heat, and 30 while ERIS stands still or a menu is open. "Drawing" in the settings changes this (`MODES` in `src/thrift.js`): Cool is always 30 with fewer pixels, and Smooth, which a PC starts on, is all the screen can show.
- Shadows are drawn about 30 times a second on any screen, and half as often on Cool and while ERIS stands still.
- Small moving parts, such as the eighty pieces of ERIS, are drawn together by material (`src/bundle.js`), which leaves about half the draw calls or fewer. The parts stay in the scene and are posed as usual. What is added after the planet was built is drawn by itself. For a before and after of the same moment: `[...ERIS.app.packs.values()][0].off()` and `.on()`.
- Lamps are skipped for every pixel they don't reach. `src/thrift.js` changes three.js's own shaders for this, and a test notices when an update of three.js moves them.
- The sky is drawn after everything solid, and the clouds just before it, so only the sky that shows costs anything. A new sky needs the same `renderOrder` and `.xyww` as in `src/daylight.js`.
- Thick grass only exists around ERIS (`src/carpet.js`). It moves along with the camera and shrinks away at its edge.

To compare the looks and the cost of a change, build and then run `node tools/look.mjs out-folder` (add `--cost` for drawing times). It needs Playwright.

## The field station

Two buildings unfold beside the pod on every planet once the base is up, and the workbench is on the ship. A gold marker floats over one that has something ready.

- **Greenhouse:** three beds. They only take plants from the planet the greenhouse stands on. Threadgrass grows into fibre and thirstbulbs into resin. Hushcaps grow into glow powder and nightbells into night gum.
- **Wildlife bay:** animals befriended on that planet rest here. One can come along, and the others can be sent out. Each kind brings back something else, such as the claws that mud skitters dig up.
- **Workbench:** in the ship's charging bay. It turns materials and salvaged ancient parts into upgrades for ERIS, and lists the ones that aren't made yet. The fitted ones are in ERIS's menu. It has four tabs: tools, battery, gear for partners (folded up by world), and the materials in the satchel. A dot marks a tab where something can be made now, and it opens on the tools whenever one of them is ready. On a planet, a message says when ERIS has everything for one.

The satchel and upgrades go with ERIS to every planet. Beds and helpers belong to one planet's station and carry on, by time played, while ERIS is somewhere else.

![The field station](docs/station.jpg)

### Open planets, closed corners

Every planet can be visited in any order. One of its three objectives can be done right away, and each of the other two takes a tool that is made on another world. Each one can also have areas that need something made with materials from another planet. The first:

| Planet | Free | Takes a tool | Takes a tool |
|---|---|---|---|
| Sedgemere | East pond | West pond: glider | South pond: light scanner |
| Gloamwold | Middle grove | Western grove: sound emitter | Eastern grove: climbing grips |
| Stillsound | Dunes | Flats: heat core | Cliffs: dive seal |
| Hoarfell | Pine wood | Lake shore: sound emitter | High shelf: light scanner |
| Driftholm | Orchard | Basin: dive seal | Harbour: heat core |
| Fathomstead | Market sluice | Foundry sluice: climbing grips | Belfry sluice: glider |

Every tool can be made from what its own world gives after the free objective. `test/order.test.js` tries every order: nothing heals before the third landing, the ending takes at least nine, and there is no way to get stuck. When only blocked objectives are left on a planet, the goal box says that it has to wait.

The tools:

- **Climbing grips** need four threadgrass fibre, two bulb resin, two bronze springs from still pumps, and two shed claws. All of those come from Sedgemere, and Gloamwold's glintmoles can also find springs.
- **Light scanner** needs a clear lens from the sky glass on top of Gloamwold's tall tower. No tool is needed to get there, only jumps; see [Gloamwold](#the-jumps-up-the-tall-tower). It also takes four glow powder, two night gum and one dawn iris from the eye of a dark grove, all from Gloamwold. The other two irises go into Driftholm's kite winch and the third extra battery bar. It brings out faded writing, which opens a hidden corner of Sedgemere.
- **Sound emitter** needs four hollow cane, two salt crystals, one bronze tongue from a quiet horn and two echo shells, all from Stillsound. It plays back what ERIS has listened to. Get within 12 metres of an animal, target it and choose Listen, or meet it up close, and ERIS knows the call of its kind on every world. Played back, a call carries 20 metres: befriendable animals answer and come over to be offered something. The others come over too, play a small moment of their own (`src/acts/moments.js`) and go home again; those that live in water, on a trunk or around a pool come as close as they can. Without the emitter a wild animal never comes over. ERIS has to earn its trust: walk up to it and stay calm beside it for 2.5 seconds, after which these can be greeted where they stand, which teaches their call as well. Befriendable ones take their treat from right beside ERIS, those that fly need the same calm before they land on an open hand, and only the ones that stand their ground are offered a treat from further off. The cloudwhale has to be called first. The rules are `reachTo`, `closeTo` and `winOver` in `src/pals.js`. Fish, cupsnails and emberflies have no call (`SILENT` in `src/hearing.js`). Doors that listen each have a tune on three notes, one for each ring around the middle: the outer ring is the lowest, the inner one the highest. The door hums the first three notes and ERIS plays them back one by one, then the same with the whole tune of four or five. A wrong note only makes it hum that part again, a little slower. The tunes are `DOORS` in `src/hearing.js`, from the outside (0) in: Stillsound 2 1 0 1, Gloamwold 0 2 1 2, Sedgemere 1 0 2 0 1, Fathomstead 1 2 0 1 2. There is one on Stillsound, one at the foot of Gloamwold's eastern hills, one at Sedgemere's old headwater and one at Fathomstead's great well. The posts of Driftholm's wind rings only need to be listened to once, and then ERIS plays the whole tune at the press of a button, with one note for each ring they turn. What ERIS knows is kept in the kit (`heard`).
- The grips open the notched stack on Stillsound, with a log entry on top, and the notched tower on Hoarfell.
- **Heat core** needs four ember wax, two ice lace, one cold coil from a stopped chill stack and two live cinders, all from Hoarfell. Snow melts around ERIS, embers never cool in its hand, and old ice gives way: there is writing behind some on Hoarfell. It also wakes a ring of seeds in a clearing in Gloamwold's south-east, which adds a flower to that log.
- **Glider** needs four tether silk, two plumwood, two puffkit down and one lodestone from a steadied gravity engine, all from Driftholm. It crosses gaps no jump can, and rising air lifts it. Driftholm has an island that only it can reach. On Stillsound, a blowhole in the shallows lifts ERIS over to a rock in deep water, with a log entry on it.
- The grips also open the crane tower in Driftholm's harbour, and the light scanner reads the stone on its quay.
- **Dive seal** needs four kelp rubber, two shell lacquer, two bell glass and one old gasket from an opened sluice, all from Fathomstead. With it, water costs no battery, and ERIS's hands work down there. Without it ERIS can still sink, walk on the bottom and swim up, but not for long; see [Battery and danger](#battery-and-danger). There is a sunken barge to find off Stillsound.
- Four small finds use the rest, so that each planet has something for every tool. A **ring of seeds** in the north-west of Sedgemere wakes for the heat core. With the dive seal ERIS can sink to the bottom of a **deep hole** in the lake behind the first dam, in a dark pool beside Gloamwold's tall crowntree, and in Hoarfell's lake once it has thawed. Without the seal ERIS floats, and drifts back to the rim. They are in `src/finds.js` (no rendering) and `src/finds-view.js`, and each one is a log entry.
- Fathomstead's great well needs all of them: the light scanner, sound emitter and heat core for its three keys, the dive seal to get to them, and the grips and glider to reach the machine inside.

Items, crops, helpers and upgrades are lists in `src/station/rules.js`. An upgrade that changes how ERIS moves is switched on in `fit()` in `src/play.js`.

## The hidden corner of Sedgemere

*Spoilers.* Sedgemere can be healed without any of this.

![Writing in the scanner's light, and the garden it leads to](docs/hollow.jpg)

1. Three smooth stones look blank: at the spring, beside the turbine and at the foot of the ruins. Without the light scanner, ERIS notices once that something was written there. With it, the writing glows when ERIS is close and can be scanned.
2. Each stone shows a symbol and one, two or three lines. Past the broken ring in the north-west stand three turning stones with the same lines on them. Set to drop, closed eye and waves, they open the wall.
3. Behind it is a garden that never dried out, with a sedge that has died out in the valley, an ancient machine that gives water, and a fourth piece of writing.
4. Sedge seeds from there can be planted at each full pond. Until then they are in the satchel, and the goal line points to a full pond without sedge. The Plant button shows up to four metres from the bank, also with auto-target off, because there is nothing on the bank to tap. The sedge starts where ERIS stood and grows around the pond in 100 seconds of play on Sedgemere (`GROW` in `src/hollow/rules.js`).

The six new log entries bring the meadow's log to 20. What the writing says is in `src/entries.js`, and the two archive records about it are in `src/ship/records.js`. All of it is a draft. The layout and the rules are in `src/hollow/rules.js`; the answer to the puzzle follows from `STONES` there. To let another planet have faded writing, use `ink` and `words` in `src/hollow/view.js`.

## Areas past the hills

*Spoilers.* Every planet has one more area outside its old edge. The way in needs something made on another planet. None of them is needed to heal a planet or to reach the ending, and saves from before they existed load as they are.

![One area on each planet](docs/areas.jpg)

| Planet | Area | Takes | How it works |
| --- | --- | --- | --- |
| Sedgemere | The old headwater, north of the spring | Sound emitter, grips | Three wheels move waterfalls off the notched walls of the first dam. Turn the wheel on the ground, climb the left wall, turn that wheel, cross the middle, turn the right wheel, drop down and turn the first wheel back, climb the right wall, turn its wheel and cross back, then climb to the top. |
| Gloamwold | The last crown, south | Grips, glider | Five lanterns on giant trees are tied together with vines. Touching one also changes the ones its vines run to. The tall tree, then the highest broken one, then the third. |
| Stillsound | The cove no horn can reach, east, through a tunnel under the sea | Dive seal, light scanner | Five bells weigh 1, 2, 3, 5 and 7, which is written on their posts in faded ink. Hang 7 and 2 on one arm and the rest on the other. |
| Hoarfell | The spring that never froze, west, across a chasm | Glider, heat core | Three columns of ice share six measures of water. A tap runs until one column is empty or the other is full. Make them stand 3, 2 and 1 high, and climb. |
| Driftholm | The wind rings, east of the basin | Glider, sound emitter | Three rings of sails, each with one gap, and posts that turn them. Line up the inner ring last. The wind then rises from the middle and carries a glider to the rock above. |
| Fathomstead | The deep gardens, north of the great well | Dive seal, heat core | Currents run one way through six gates, and wheels turn some of them around. East, turn, south, west, north, turn, west, turn, north, east, middle. |

Each has a plant, an animal, two machines and a piece of writing for the log, which makes five more entries per planet. The writing was left by somebody who stayed behind there, and always ends with the outline of a hand. The archive has a record for each, and one more for all six. Names, notes and story are drafts.

`src/areas/` has two files for each area: one with where things stand and how the puzzle works, without rendering, and a `-view.js` with what it looks like. `area.js` shapes the land and `view.js` joins an area to its planet. `test/areas.test.js` checks that every way in is shut until it is opened, that nobody climbs out or gets stuck, and that every puzzle can be solved from every state it can get into. To add an area:

- Describe it (`{ id, x, z, y, r, wall, edge, pass }`), and let the planet's `level.js` call its shape, push its solids, keep trees out of it and list it in `areas`
- Give `makeGround` extra `LINES` where the area is, or the ground there will be coarse
- Add its entries to `src/areas/entries.js`, its sounds to `src/sfx.js`, and the view to `src/areas/areas.js`

## Climbing

Solids in a planet's level say how they can be climbed. Boxes and round solids both work.

- `grab: true`: the top edge can be held and climbed onto. Hanging there, ERIS can move sideways, round corners, and on to the next edge if it is close and about as high.
- `climb: true`: the sides are notched, and with the grips ERIS can hold on anywhere. Push toward the wall to go up, pull back to go down and push sideways to follow it, also round corners and all the way round a trunk. Keep the stick where it is and ERIS keeps going the same way round. Let go to hang on.
- `climb: 'free'`: roots, vines and rungs, which nobody needs grips for.
- `holds(x, y, z)`: optional, and returns false where the wall gives no hold right now, such as under running water. ERIS slips off.

Walking or running off the top of a wall ERIS can climb, it turns round, swings down over the edge and hangs there. Keep the stick where it is and it goes on down. It takes a drop of more than about 1.5 metres and free hands, and a jump still leaps off (`wallBelow` in `src/physics.js`).

A jump on a wall goes where the stick points: up reaches for a hold 1.3 metres higher, sideways leaps along the wall and over a gap of about 2 metres to the next one, and no direction leaps off. Nothing tires, so there is no meter to watch.

The rules are in `src/physics.js` and the tests in `test/climb.test.js`.

Hands and feet hold on to real spots on the wall. The right hand and left foot let go together and reach ahead, then the other two, whichever way ERIS goes. `src/limbs.js` decides where each of them is, and `eris.js` bends the arms, legs and body to match. On an edge with no wall below it, the legs hang and swing.

## Ledges

A jump that falls short of a platform catches its edge. Keep pushing toward it and ERIS climbs up. Let go of the controls and ERIS hangs there until you push, jump, or pull away to drop. From flat ground, ERIS can get up about 2.4 metres.

ERIS needs both hands for this and for climbing, so neither works while it carries something. A planet says so with `holding()`, and `body.laden` is what the rules look at.

Only solids marked `grab: true` in a planet's level can be held: the ruins' blocks on both planets, and the spring's ledge in Sedgemere. The rules are in `src/physics.js`. While ERIS holds on, `body.grip` has the wall's direction, the edge and the climb's progress.

## Day and night

A day on Sedgemere lasts 12 minutes: nearly 8 with the sun up and a little over 4 of night. ERIS first lands in the morning, and the time of day is saved with the game.

- Shadows follow the sun. After dark the ringed moon lights the valley, stars come out, and ERIS carries a soft lamp in its eye colour.
- Dewbacks lie down to sleep and petalwings settle on bellferns. Both can still be scanned and befriended. Pond hoppers and crickets are louder.
- Fireflies come out over land that has its water back.
- `src/clock.js` sets the length of the day, how much of it is light, and the landing time. The colours are in `MEADOW_SKY` in `src/daylight.js`.
- To use it on another planet, make a clock with `makeClock`, call `buildDaylight(scene, colours)`, and pass the time to its `update` every frame. `makeClock({ fixed: .8 })` holds a planet at one time. A planet with its own lights can leave both files out.

## Sound

Every sound is made in code with the Web Audio API, so there are no audio files. Browsers stay silent until the first tap or key press. Music and sound effects have their own volume in ERIS's menu, kept on the device. M and the speaker on the title turn both off and on. The trip back to the ship reloads the page, so `sound.carry()` picks the sound up again there; browsers that don't allow it wait for the next press.

- Sounds in the valley come from where they happen: they get louder as ERIS gets closer, and move left and right with the camera.
- The pumps and the turbine run in time with their moving parts and fall silent when the water is turned away.
- Footsteps change between dry ground, grass, stone and water. Insects and small calls return where the land is green again.
- To add a sound, write it in `EFFECTS` in `src/sfx.js` and call `sound.play('name')`. `MIX` in the same file sets the balance.

## Music

The music is made in code too. Each place has a score in `src/music/scores.js`, written as chords, tunes and who plays them.

- One tune runs through all of it: three notes that climb, and a fourth that answers. On a damaged world the answer is missing. Healing the world brings it back, in a fuller arrangement and usually a brighter key.
- While a world recovers, players join one by one. `from` and `till` on a part say at which health, 0 to 1. After dark, some parts give way to quieter ones (`day` and `night`).
- Aboard, every recovered world adds an instrument to the ship's music. The title and the ship share key and speed, so one leads into the other at the end of a phrase.
- After about three rounds the music rests for a while and leaves room for the world's own sounds.
- It steps aside for sounds with something to say, such as a new find (`MOMENTS` in `src/music/band.js`). On Stillsound there is no music within earshot of a horn that still calls, and no tune anywhere until the beacon has its answer, because the puzzle there is about listening.
- The instruments are worked out as short samples when they are needed, a few milliseconds per frame. Playing them takes very little: about 1% of one core on a PC.
- `intro` plays once under the film before a new game, in time with its cuts. The tune is whole while the first world is, and loses its answer as the machines come on.
- `sound.score('question')` and `sound.score('ending')` play the two pieces for the end of the game over whatever else is on. The ending plays once and hands back by itself. `sound.score('')` stops either one.
- `test/music.test.js` checks that bars are full, that long notes fit their chords and that hurt worlds never answer the tune.

A new planet gets music by adding a score under its id. Without one it stays quiet. A planet can also return `hush(body)`, from 0 to 1, for places where the music should step back.

## How the meadow works

*Spoilers.* A spring feeds one stone channel. At the start, the first gate sends all of the water to a turbine, and the turbine powers a pump at every pond.

The water runs through under the deck of a gate. Its fin points where the water goes, and the sluice on that side is up while the other is down.

1. Turn the first gate away from the turbine, and the pumps stop.
2. A second gate sends the water to the east pond or to the tank by the south pond. A full pond keeps its water while the pumps are off.
3. **West pond (glider):** it has a spring of its own, on a cliff, behind fallen rocks. ERIS glides there from the hill to the south and pushes the rocks away.
4. **South pond (light scanner):** four valves without handles sit over buried pipes. The scanner's light shows which pipe each valve is on, and turns it. The two on the main pipe have to be open and the two on the side pipes closed. The bar on a valve lies along its own pipe when it is open and across it when it is closed.

Plants recover outward from each pond as it fills. The dewback herd moves to water, and pond hoppers, petalwings, glass lilies and wickreeds only appear where there is some. The log has 14 entries that ERIS can find as it is: six plants, four animals and four ancient machines, one of them at the top of the ruins. Six more need the light scanner.

The ecodome at the base starts empty. A small living copy of everything ERIS scans appears in it, one by one, when ERIS comes back to the base.

Progress is saved in the browser. Backup, on the title, puts the autosave and the manual saves in a file or a piece of text, and restores them on any device. Restoring replaces every save there. "Start over" in ERIS's menu, at the end of Settings, clears this planet in the autosave. Manual saves stay as they are.

## How the night forest works

*Spoilers.* One side of Gloamwold never sees its star. The lamps were built to burn until dawn, so they never went out. Each of the three lit groves has a dawn eye that puts its lamps to sleep when light falls on it.

1. Climb the stepped ruins and open the moonwell's shutter. It sends a beam to the first mirror.
2. Turn the first mirror to the middle grove's eye. Lamplight drowns a beam, so the light only goes on through a grove that is already dark. The eye is clear, and the beam continues to the middle mirror.
3. The middle mirror can send the beam west or east, but not both, until it holds a prism (step 4).
   - **West (sound emitter):** a flock of veilswifts sleeps on the dawn eye. A note wakes them and they follow it, and ERIS learns their call. Playing that at the bare tree north-west of the grove, out of the lamplight, makes them land there for good. If they are left alone for twelve seconds they go back to the eye.
   - **East (climbing grips):** the mirror stands on the roof of a notched tower, high over the beam. A lever on the roof makes the tower fold into itself, which sets the mirror down at the right height.
4. As soon as the middle grove is dark, two glintmoles come out of a burrow there. Give one hushcap spores and it hands over a prism.
5. Fit the prism in the middle mirror. It splits the beam, so the far groves can be done in either order and both stay dark. This works at any point after the middle grove. With all three groves dark at once the lamps shut down for good.

A grove lights up again if its beam is turned away before the end. Plants glow, flowers open and animals return wherever it is dark: moonharts to any dark grove, two glintmoles in the middle and one in the west, a pair of hushowls in the east, and emberflies once two groves are dark. The log has 18 entries: six plants, five animals and seven ancient machines. One of the machines is on top of the tall tower, one is behind a listening door, which needs the sound emitter, and one of the plants sleeps until ERIS brings the heat core.

### The jumps up the tall tower

The sky glass and its lens are on a tower west of the base. Its walls are smooth and its edges slope, so ERIS can't hold on to it, with grips or without. Lines of light mark the way up. It starts at the front, on the side of the base:

1. Two low blocks, then a running jump to the column on the right corner.
2. On around the tower: a ledge, the column on the back corner, a ledge, the next column, and a last ledge. Jump from there onto the terrace.
3. Catch the edge of the column on the terrace, and climb up. The next ledge slides in and out of the wall. Its light blinks three times before it goes.
4. Jump to the second column, then onto another sliding ledge around the corner, and from there to the roof before it draws back.

A fall from the upper half ends on the terrace, unless ERIS leaps outward. From the terrace it can jump down at any side. `ROUTE`, `SLIDE` and `setSlider` in `src/night/level.js` hold the sizes and times, and `test/station.test.js` compares them with how far ERIS can jump.

The forest does not use the day and night cycle, because its star never rises.

## How the silent coast works

Stillsound has three coves, and a call horn in each repeats a few notes over and over. After every call it leaves a gap. The answering stones around it then sound one by one, closest to the horn first. Push a stone to change its note, and give the horn its own notes back.

Every note can be seen as well as heard, so the puzzle works with the sound off: low is orange and at the bottom, middle is yellow, high is blue and at the top, and the deep note is violet. The horn's bowls light up, rings spread over the ground, and the gem on a stone lights when its note was right.

1. **Dunes:** three stones. Low, high, middle.
2. **Flats:** four stones. This horn's lights are broken: it still sounds, but its bowls stay dark. The sand mirror on the stepped ruins draws each of its notes as a ring. Looking at the dark bowls, or asking for the way while near this horn, makes ERIS point at the mirror. High, low, middle, low.
3. **Cliffs:** three stones, then a note lower than any stone can go. Middle, high, middle. The third stone stands on the sea floor and starts on a low note, so the cove takes the dive seal. Befriend a lullseal with saltpillow berries, and it sings the deep note from the flat rock.
4. With all three coves quiet, answer the beacon at the end of the spit.

Each quiet cove blooms by itself. The log has 20 entries: five plants, five animals and ten ancient machines. Four need upgrades: the listening ear on the notched stack, the barge tally behind a listening door, the catching ring on a rock out at sea, which takes the glider, and the sunken barge on the sea floor, which takes the dive seal. None of that is needed to heal the planet.

ERIS can wade, and the current carries it back when the water gets too deep.

## How the frozen world works

Hoarfell has three valleys, each with a cold hearth and a chill stack that blows freezing wind over it. Take an ember from the well north of the base, or from a hearth that already burns, and carry it to the next hearth. An ember lasts 28 seconds in still air. Full wind puts it out in just over a second, and it warms up again beside a fire. ERIS can put it back in a fire, or drop it in the snow, where it goes out. *Drop the ember* isn't offered within 4.5 metres of a cold hearth that could take it. The streaks of snow show where the wind blows.

1. **Pine wood, west:** the wind never stops, but an old wall keeps it off. Walk along the wall, not straight across.
2. **Lake shore, east:** the wind comes in gusts, with a few seconds of calm between them. Run over the ice from one standing stone to the next. The ice is slippery. The hearth lies under a snowdrift (sound emitter): a deep note brings down the shelf of snow above it, which sweeps the hearth clear and piles up as a wall against the wind.
3. **High shelf, north:** a gap that is too wide to jump runs around it (light scanner). The stepping stones in it rise only while the scanner's light is on them. The far side is higher, and the stack's wind folds the glider. Falling in puts ERIS back on the edge, ember in hand. The air is calm in the shadow of the ridge, so come from the west. A befriended mufflox also keeps the wind off: while ERIS carries something warm, the closest friend walks beside it on the windy side.
4. With all three hearths burning, the ice in front of the winter engine breaks. Lift out the last sun and carry it to the bowl on the stepped ruins.

Each valley wakes up by itself, and the lake opens, with some ice still adrift on it. Hoarfell stays a winter world when it is healed: the wind stops, flowers come up through the snow, ice crystals grow, and bare ground only shows near a fire, around the sun bowl and in thin patches. `warmAt` in `src/ice/flora.js` says what is awake, and `bareAt` where the snow is gone.

The log has 19 entries: five plants, five animals, eight ancient machines and one piece of writing. Two need upgrades: the lifting arm on the notched tower (climbing grips) and the writing under old ice (heat core). None of that is needed to end the winter.

What ERIS melts stays melted until it snows, and then closes over in a bit more than a minute. `src/ice/trail.js` keeps a small map of the ground, which the snow shader reads with one lookup, so a long trail costs no more than a short one. The map is saved in a few hundred letters.

## How the sky islands work

*Spoilers.* Driftholm was one piece of land. Its gravity engines took the weight out of cargo so that a great ring could throw it to other worlds, and they never stopped. Three islands have engines that lost their ballast, so everything there floats: stones, plants, water and bridges.

![Gliding to the far island](docs/sky-glide.jpg)

Every engine needs its ballast back. In the orchard that is two stones on a loading floor. Push a ballast stone and it glides until a post or another stone stops it, or until it passes over an open socket and drops in. The arrow on the floor shows where a push would take it. A stone that slides off the edge comes back, and the call post sets the floor back to the start, sockets included. A stone that drops in too early can leave the other one without anything to stop against, so the order matters. The engine on the home island still works and shows what a finished one looks like.

The directions below are the floor's own: north is toward the harbour.

1. **Orchard, west:** two stones, two sockets side by side, 11 pushes. Stone A starts in the north-west corner and B in the north-east. B west (it stops against A). A south, east, south, west. B south, east, south, west (it stops against A). Now both stand over their sockets' columns: A south, B south.
2. **Basin, east (dive seal):** the pond stands in the air over its own dry bed. Swim up inside it and open the clasp near the top. The water falls into its bed, and its weight pulls the island down.
3. **Harbour, north (heat core):** one stone, too heavy to push, under an old balloon. Climb onto the deck and warm the air to rise; the cord lets warm air out. The wind blows east low down (green), north in the middle (blue) and back to the south-west high up (pink). The mast and the deck's posts show the heights in those colours, and an arrow on the deck points where the wind blows now. Marks on the floor show the way the balloon takes if it is left to cool, and a ring where the stone comes down, gold when that is in the socket (`forecast` in `src/sky/balloon.js`). The bag is see-through while ERIS is on the deck. Go high until it has gone far enough west, then sink into the middle layer, and let it down over the socket.
4. With all three islands held, turn the harbour wheel. The great ring closes and the bridges stay.

A fall is never more than a short trip. ERIS drops toward the clouds and is set down where it last stood safely, with everything it carried.

The log has 18 entries: five plants, five animals and eight ancient machines. Three need upgrades: the load tally on the crane tower (climbing grips), the quay stone (light scanner), and the star mooring on the far island (glider). None of that is needed to steady the islands.

The cloudwhale swims too far out to scan. With the sound emitter, ERIS can listen to it and then call it. It leaves its round, comes in to the nearest open edge and stays there for about 50 seconds, following ERIS along the rim. Its middle keeps 5 metres away from every island and 6 from every bridge, and its side is then within the scanner's reach from the rim, so it can't be led through the ground. `src/sky/whale.js` has the rules.

## How the flooded city works

*Spoilers.* Fathomstead is a city on a slope, under a sea that never stops coming in through an old mouth in its lowest square. Three sluices let it out again. Each open one uncovers one more street, and it doesn't matter which one it is, only how many.

1. Open the **market** sluice on the upper street. It has a wheel, and it can be closed and opened as often as you like.
2. The **foundry** sluice on the middle street takes the climbing grips. Its gate hangs from a rope that goes over a wall to a weight, and the weight is stuck at the top. Climb the wall and stand on it. ERIS rides it down, and the gate goes up.
3. The **belfry** sluice in the bell tower takes the glider. A causeway leads there from the high street. Take the end of the cable, glide out to the barge, and tie it on. When the sea drops, the barge goes down with it and pulls the sluice open. If the sea is already low, close the market sluice, let the water rise, and open it again.
4. With all three open the square is dry, and ERIS can close the sea mouth.

The foundry and the belfry can be done in either order. A gardenback sleeps on the barge's chain. It wakes up for brineberries.

The sea then settles just below the middle street, where the animals want it. If the water rises over ERIS before it has the dive seal, it can swim up and out, but the battery drains meanwhile.

![Diving to the great well](docs/city-dive.jpg)

The great well stands on the sea floor at the end of the long stair. Three keys around it open its door: one takes the light scanner, one the sound emitter and one the heat core. The well is dry inside. Climb the notched wall with the grips, open the vents on the ledge, and glide on the rising air to the pillar in the middle.

The log has 20 entries: five plants, five animals and ten finds from the city itself. The ones on the sea floor and in the well need upgrades. None of that is needed to stop the sea.

## The ending

*Spoilers.* The machine on the pillar has six small lights, one for each recovered world. When all six are on it asks one question, "Who is operating this unit?", and the player can say "I am" or say nothing. Both answers lead to the same scene, and the game never says which is right. After it, the sealed door on the ship can be opened. The game goes on afterwards.

![The last machine](docs/city-well.jpg)

Nothing in the game may settle whether there is an operator, or lean either way. The cockpit stays locked. `src/ask.js` shows the question and the last title, `finish()` in `src/city/city.js` is the scene, and the room behind the sealed door is `beyond` in `src/ship/rooms.js`.

## Adding a planet

`src/play.js` runs any planet. A planet is an object that says what is in it and what happens there; its shape is described at the top of that file. `src/meadow.js`, `src/night/forest.js`, `src/coast/coast.js`, `src/ice/ice.js`, `src/sky/sky.js` and `src/city/city.js` are the examples. To add one:

- Name the treats its plants give in `treats`, and add `stationSolids(BASE)` to its solids
- List its log entries in `src/entries.js` and fill in its line in `PLANETS`, and give each a place in the ecodome in `src/domes.js`
- Add its id to `PLANETS` in `src/save.js`, and how far it has recovered to `health`
- For weather, animals that come with it and replanting: add it to `src/nature/worlds.js` and `src/nature/entries.js`, return `nature` from `build()`, and keep its own plants off the patches with `uncut`. A planet without `nature` just goes without
- Write its music in `src/music/scores.js`, under its id
- Add it to `GROUND` in `src/main.js`, and give its world in `src/space.js` a set of `lush` colours
- In `src/ship/grows.js`, say which three plants grow in its planter, and in `src/ship/ship.js` which keepsake goes on the shelf, and write its records

## Files

- `src/main.js`: starts the game, runs the loop and hands over between the title, the ship and the planets
- `src/front.js`: the title, saves and star map, and the words beside an ecodome
- `src/ship/`: the inside of the ship. `ship.js` puts it together, `rooms.js` is the layout and `records.js` the archive's records (both without rendering), `parts.js` the rooms and things in them, `archive.js` the archive's screen, `fixtures.js` the horn, window, tank and planter (without rendering), `toys.js` what they do, and `fixture-models.js` and `frost.js` how they look
- `src/space.js`: the space around the ship, the planets, the title screen's view and the launch
- `src/flight.js`: thruster flames and re-entry heat
- `src/arrive.js`: the first landing on a planet
- `src/trip.js`: later landings, and leaving a planet
- `src/pack.js`: how the base folds and unfolds, with no rendering
- `src/ride.js`: the loading screen. The pod is drawn once as pictures that only CSS moves, because building a planet keeps the page busy. Leaving a planet reloads the page, so the screen is handed to the new page
- `src/brief.js`: the loading screen's words, with no rendering
- `src/save.js`: the autosave, three manual saves and reading and writing backups, with no rendering
- `src/complete.js`, `src/herds.js`: what counts toward 100%, with no rendering
- `src/backup.js`: the backup screen
- `src/news.js`: which log entries and records carry a "New" tag, with no rendering
- `src/play.js`: the game loop on any planet and on the ship: controls, scanning, interacting, saving, and how movement drives ERIS's animation
- `src/limbs.js`: where ERIS's hands and feet are while it climbs, with no rendering
- `src/moves.js`: what ERIS's body does while it works, plays and waits, with no rendering. `MOVES` are for the interact button: a new kind of action needs its first word in `DO` there, as well as in `DEEDS` in `ui.js`. `EMOTES` are celebrations and idles, started with `game.emote(name)`
- `src/land.js`: the ground and solid objects of the planet ERIS is on
- `src/meadow.js`: the first planet, what is in it and what happens there
- `src/night/`: the second planet. `forest.js` puts it together, `level.js` is the ground, `light.js` the puzzle (both without rendering), `flora.js` the plants and the shader that makes them glow, `world.js` the look, sky and light, `works.js` the machines and beams, `life.js` the animals and `voices.js` the sounds
- `src/coast/`: the third planet. `coast.js` puts it together, `level.js` is the ground and the sea's pull, `calls.js` the puzzle (both without rendering), `flora.js` the plants, the rings and the shader that greys everything within earshot of a horn, `world.js` the look, sea and sky, `works.js` the machines, `life.js` the animals and `voices.js` the sounds
- `src/ice/`: the fourth planet. `ice.js` puts it together, `level.js` is the ground and where the wind blows, `heat.js` the puzzle (both without rendering), `flora.js` the plants and the shader that covers everything in snow or takes it away, `world.js` the look, lake and sky, `works.js` the machines and what ERIS carries, `life.js` the animals and `voices.js` the sounds
- `src/sky/`: the fifth planet. `sky.js` puts it together, `level.js` is the islands, bridges and loading floors, `ballast.js` the puzzle (both without rendering), `flora.js` the plants and the shader that makes loose things float, `world.js` the look, clouds and sky, `works.js` the machines, `life.js` the animals and `voices.js` the sounds
- `src/city/`: the sixth planet. `city.js` puts it together, with the ending, `level.js` is the streets, the sea floor and the well, `tide.js` the puzzle and the well's locks (both without rendering), `flora.js` the plants and the shader for wet and sunken things, `world.js` the look, sea and sky, `works.js` the machines, `life.js` the animals and `voices.js` the sounds
- `src/dive.js`: diving, and what the world looks like under water, for any planet
- `src/ask.js`: a question to the player, and the last title
- `src/intro.js`: the film before a new game, its times, words and camera
- `src/sky/balloon.js`, `src/sky/lifts.js`: the harbour's balloon and the basin's hanging water. The first has no rendering
- `src/night/flock.js`, `src/ice/gap.js`, `src/ice/snow.js`: Gloamwold's sleeping flock, and Hoarfell's stepping stones and snow shelf
- `src/lens.js`: the violet mark on everything that reacts to the light scanner's light
- `src/gusts.js`, `src/gustview.js`: rising air for the glider, for any planet. The first has no rendering
- `src/listening.js`: doors that open for the sound emitter, for any planet
- `src/hearing.js`: how far calls carry, who has none, the tune of every door, and the rules for playing it back
- `src/tune-view.js`: the camera and the controls for that
- `src/sleepers.js`: seeds that wake for the heat core, for any planet
- `src/mend/`: the broken machines, see [above](#the-broken-machines)
- `src/finds.js`, `src/finds-view.js`: three deep holes in quiet water for the dive seal, and Sedgemere's ring of seeds
- `src/hollow/`: the hidden corner of the meadow. `rules.js` is the layout, the puzzle and what is saved, `pour.js` how the water of the tipping cup moves (both without rendering), and `view.js` the stones, the glowing writing, the garden and the lens ERIS wears
- `src/level.js`: the meadow's ground shape and solid objects, with no rendering
- `src/physics.js`: walking, jumping, ledges and collisions, with no rendering
- `src/water.js`: the water puzzle, with no rendering
- `src/clock.js`: the time of day, with no rendering
- `src/daylight.js`: sky, sun, moon, stars, fog and ERIS's lamp
- `src/heavens.js`: clouds and far flocks of birds
- `src/waterlook.js`: how all open water looks: ripples, reflected sky, glitter
- `src/carpet.js`: the thick grass and small flowers around ERIS
- `src/lively.js`: small movements every animal shares: slopes, turns, breathing, watching ERIS, starting and shaking
- `src/acts/`: what animals can be seen doing. One file for the scenes of each planet, `cue.js` what a scene can ask for, `props.js` the things in them, `sets.js` where the lasting ones of those stand, `moments.js` what an animal that never becomes a friend does when ERIS greets or calls it, `route.js` the way from one place to another on foot, and `stage.js`, which finds a place, borrows the animals, plays the scene and gives them back
- `src/world.js`: ground, ruins, plants and fireflies
- `src/living.js`: plant models, and the shader that dries plants and ground or brings them back
- `src/ruins.js`: close-up stonework for ancient ruins: fitted stones, paving, writing, pillars, rings, house fronts and creepers. Each world has its own colours, letters and sign at the top of the file
- `src/waterworks.js`: channels, gates, pumps, turbine, ponds and the base
- `src/life.js`: the animals and how they behave
- `src/station/`: the field station. `rules.js` is what grows, who finds what and what upgrades need, and `places.js` where the buildings at a base stand (both without rendering), `models.js` the buildings and the workshop and `panel.js` their screens
- `src/areas/`: one more area on every planet, see [Areas past the hills](#areas-past-the-hills)
- `src/nature/`: weather, visiting animals and replanting on any planet. `worlds.js` and `entries.js` are the data, `weather.js` and `plots.js` the rules (all without rendering), `weatherview.js` rain, snow, mist and rainbows, `air.js` what weather does to the light, `beasts.js` the animals' models, `wild.js` how they behave, `plotview.js` the patches, and `nature.js` puts it together
- `src/pod.js`: the drop pod and the ecodome beside it, and how they open up into a base
- `src/dome.js`: what lives in an ecodome, at a base or in the observatory. `domes.js` says where each thing stands, how big it is and how it moves. Everything in a log needs a place there, and `test/domes.test.js` checks that nothing overlaps or touches the glass
- `src/observatory.js`: the room on the ship with every ecodome
- `src/entries.js`: names and notes in the collection log and planet select
- `src/sfx.js`: how each sound is made, and how loud it is
- `src/sound.js`: volume, position, echo and starting on the first tap. Whatever plays once has to be taken off the desk when it ends, or the browser goes on mixing it
- `src/music/`: the music. `scores.js` is every piece as notes and `notes.js` reads them (both without audio), `voices.js` makes the instruments and `band.js` plays
- `src/soundscape.js`: wind, water, machines and animal calls in the meadow
- `src/turn.js`: goes on in a new page on the way back to the ship. In fullscreen the page stays and holds the next one in a frame, because a reload would end fullscreen
- `src/portraits.js`: pictures for the log, filled in over the frames after they are asked for
- `src/camera.js`, `src/input.js`, `src/ui.js`: camera, controls and menu
- `src/eyes.js`: looking through ERIS's eyes
- `src/binds.js`: which key or controller button does what, and the rules for changing it, with no rendering. A new action needs a line in `ACTIONS` and an answer in `act()` in `src/input.js`
- `src/pad.js`, `src/menus.js`: reading a controller, and moving the highlight in menus with it or with keys
- `src/controls.js`, `src/device.js`, `src/glyphs.js`: the Controls page, what the labels on screen show, and the drawings of buttons
- `src/settings.js`: the Settings page, in ERIS's menu and on the title
- `src/fullscreen.js`: fullscreen, and going back to it after the page reloads
- `src/eris.js`: loads ERIS from `../concepts/eris`, so the game and the viewer share one model

If a device can't keep up, the game lowers its drawing resolution by itself.
