# The game

The game opens on a ship in orbit: title, saves, planet select, then the launch and landing. ERIS lands in a meadow that is drying out. Set up a base, scan the valley, work out where the water went, and bring it back. A second planet is a night forest whose ancient lamps never switch off.

![The title screen](docs/title.jpg)

| Before | After |
| --- | --- |
| ![The dry meadow](docs/dry.jpg) | ![The meadow with its water back](docs/healed.jpg) |

![The meadow at night](docs/night.jpg)

| The forest under the lamps | The forest in the dark |
| --- | --- |
| ![Lamps lighting a grove](docs/forest-lit.jpg) | ![The same place, glowing by itself](docs/forest-dark.jpg) |

Built with [Three.js](https://threejs.org) and Vite. It runs in the browser on phones and PC, and the build is a single HTML file that can later be wrapped as a phone or desktop app.

## Run it

```
cd game
npm install
npm run dev       # also prints an address for phones on the same network
npm run build     # writes dist/index.html, one self-contained file
npm test          # movement, puzzle, save and time of day tests
```

## Controls

| | PC | Phone |
| --- | --- | --- |
| Move | WASD or arrows | Joystick; push further to run |
| Run | Shift | |
| Jump | Space, hold to go higher | Jump button, hold to go higher |
| Climb a ledge | Jump at it and keep pushing; S or away lets go | Jump at it and keep pushing; pull back to let go |
| Target | Click something | Tap something |
| Auto-target on or off | T, or ERIS's menu | ERIS's menu |
| Scan | F | Scan button |
| Interact: machines, plants, animals | E, or click the target again | Tap the target again, or the button that appears left of Jump |
| Look | Drag, or click empty ground to lock the mouse | Drag anywhere that isn't a button or the joystick |
| Zoom | Mouse wheel | |
| Close a message | Its X, or Escape | Its X |
| Collection log | L, or the book button | Book button |
| ERIS's colour, sound, saving and settings | C, or the face button | Face button |
| Sound on or off | M, or the speaker on the title | Speaker on the title |

## Before the landing

- Title: Continue, New game or Load game. The game saves by itself to the autosave as you play. "Save game" in ERIS's menu keeps a copy in one of three manual saves. Continue picks whichever save is newest, and passes over a new game that never left orbit. Starting or loading another game replaces the autosave, so the game offers to keep it first if no manual save has it. Progress from before there were saves moves into save 1.
- Planet select: swipe, tap a planet, or use the arrow buttons or keys. Sedgemere turns greener as its ponds fill. Gloamwold's lamps go out one line after another as its groves go dark. Both can be visited from the start, and each keeps its own progress in a save. The other two worlds are placeholders that match the map on the star tablet.
- The first trip plays the launch and the landing. Later trips fly the camera down to where ERIS was left. Skip or Escape ends either one, and devices set to reduce motion go straight to the planet.
- "Return to the ship" in ERIS's menu goes back to planet select.

## The observatory

A glass-roofed room on the ship keeps an ecodome for every world. Open it from planet select, or from the title with the button under the speaker.

![An ecodome in the observatory](docs/observatory.jpg)

- A dome holds everything scanned on its planet so far. Until ERIS sets up a base there, the dome is still packed in its closed drop pod. When the whole log is scanned, the dome counts as complete: its rim turns gold and sparks drift up inside.
- Drag to turn a dome, and pinch or use the mouse wheel to zoom. Tap something in it to read its note. The arrow buttons or the left and right keys go to the next dome, and the up and down keys go through what is in it.
- It shows the game in the autosave. "Start over" on a planet empties that planet's dome.
- A new planet gets its dome from the `dome` part of its own file. Nothing has to be added in `src/observatory.js`.

## Plants and animals

- Threadgrass gives seeds and thirstbulbs give juice. Picked plants grow back once ERIS has moved on.
- Dewbacks come over for seeds and mud skitters for juice. After that they are friends: dewbacks can be petted and skitters wave back.
- Petalwings, which arrive once plants recover, land on ERIS's hand.
- In the forest, hushcaps give spores and nightbells give nectar. Glintmoles come over for spores and moonharts for nectar, and duskwings land on ERIS's hand once their lamp is out.
- Moving off ends a meeting. The log counts friends, and both friends and collected items are saved. The code is in `src/pals.js`.

## Ledges

A jump that falls short of a platform catches its edge. Keep pushing toward it and ERIS climbs up. Let go of the controls and ERIS hangs there until you push, jump, or pull away to drop. From flat ground, ERIS can get up about 2.4 metres.

Only solids marked `grab: true` in a planet's level can be held: the ruins' blocks on both planets, and the fallen slab. The rules are in `src/physics.js`. While ERIS holds on, `body.grip` has the wall's direction, the edge and the climb's progress, so later climbing can build on it.

## Day and night

A day on Sedgemere lasts 12 minutes: nearly 8 with the sun up and a little over 4 of night. ERIS first lands in the morning, and the time of day is saved with the game.

- Shadows follow the sun. After dark the ringed moon lights the valley, stars come out, and ERIS carries a soft lamp in its eye colour.
- Dewbacks lie down to sleep and petalwings settle on bellferns. Both can still be scanned and befriended. Pond hoppers and crickets are louder.
- Fireflies come out over land that has its water back.
- `src/clock.js` sets the length of the day, how much of it is light, and the landing time. The colours are in `MEADOW_SKY` in `src/daylight.js`.
- To use it on another planet, make a clock with `makeClock`, call `buildDaylight(scene, colours)`, and pass the time to its `update` every frame. `makeClock({ fixed: .8 })` holds a planet at one time. A planet with its own lights can leave both files out.

## Sound

Every sound is made in code with the Web Audio API, so there are no audio files. Browsers stay silent until the first tap or key press. The volume is kept on the device.

- Sounds in the valley come from where they happen: they get louder as ERIS gets closer, and move left and right with the camera.
- The pumps and the turbine run in time with their moving parts and fall silent when the water is turned away.
- Footsteps change between dry ground, grass, stone and water. Insects and small calls return where the land is green again.
- To add a sound, write it in `EFFECTS` in `src/sfx.js` and call `sound.play('name')`. `MIX` in the same file sets the balance.

## How the meadow works

*Spoilers.* A spring feeds one stone channel. At the start, the first gate sends all of the water to a turbine, and the turbine powers a pump at every pond.

1. Turn the first gate away from the turbine, and the pumps stop.
2. Two more gates share the water between the east, west and south ponds. A full pond keeps its water while the pumps are off.
3. A fallen slab blocks the south channel until ERIS pushes it aside.

Plants recover outward from each pond as it fills. The dewback herd moves to water, and pond hoppers, petalwings and glass lilies only appear where there is some. The log has 13 entries: five plants, four animals and four ancient machines, one of them at the top of the ruins.

The ecodome at the base starts empty. A small living copy of everything ERIS scans appears in it, one by one, when ERIS comes back to the base.

Progress is saved in the browser. "Start over" in ERIS's menu clears this planet in the autosave. Manual saves stay as they are.

## How the night forest works

*Spoilers.* One side of Gloamwold never sees its star. The lamps were built to burn until dawn, so they never went out. Each of the three lit groves has a dawn eye that puts its lamps to sleep when light falls on it.

1. Climb the stepped ruins and open the moonwell's shutter. It sends a beam to the first mirror.
2. Turn the first mirror to the middle grove's eye. Lamplight drowns a beam, so the light only goes on through a grove that is already dark. The eye is clear, and the beam continues to the middle mirror.
3. The middle mirror can send the beam west or east, but not both. The eastern mirror has fallen over and has to be stood up.
4. When the western grove is dark, glintmoles come out of their burrow. Give one hushcap spores and it hands over a prism.
5. Fit the prism in the middle mirror. It splits the beam, and with all three groves dark at once the lamps shut down for good.

A grove lights up again if its beam is turned away before the end. Plants glow, flowers open and animals return wherever it is dark: moonharts to any dark grove, glintmoles in the west, a pair of hushowls in the east, and emberflies once two groves are dark. The log has 15 entries: five plants, five animals and five ancient machines.

The forest does not use the day and night cycle, because its star never rises.

## Adding a planet

`src/play.js` runs any planet. A planet is an object that says what is in it and what happens there; its shape is described at the top of that file. `src/meadow.js` and `src/night/forest.js` are the two examples. To add one:

- List its log entries in `src/entries.js` and fill in its line in `PLANETS`
- Add its id to `PLANETS` in `src/save.js`, and how far it has recovered to `health`
- Add it to `GROUND` in `src/main.js`, and give its world in `src/space.js` a set of `lush` colours

## Files

- `src/main.js`: starts the game, runs the loop and hands over from orbit to the planet
- `src/front.js`: the title, saves, planet select and observatory screens
- `src/space.js`: the ship, the planets, and the launch
- `src/flight.js`: thruster flames and re-entry heat
- `src/arrive.js`: the landing
- `src/save.js`: the autosave and three manual saves, with no rendering
- `src/play.js`: the game loop on any planet: controls, scanning, interacting, saving, and how movement drives ERIS's animation
- `src/land.js`: the ground and solid objects of the planet ERIS is on
- `src/meadow.js`: the first planet, what is in it and what happens there
- `src/night/`: the second planet. `forest.js` puts it together, `level.js` is the ground, `light.js` the puzzle (both without rendering), `flora.js` the plants and the shader that makes them glow, `world.js` the look, sky and light, `works.js` the machines and beams, `life.js` the animals and `voices.js` the sounds
- `src/level.js`: the meadow's ground shape and solid objects, with no rendering
- `src/physics.js`: walking, jumping, ledges and collisions, with no rendering
- `src/water.js`: the water puzzle, with no rendering
- `src/clock.js`: the time of day, with no rendering
- `src/daylight.js`: sky, sun, moon, stars, fog and ERIS's lamp
- `src/world.js`: ground, ruins, plants and fireflies
- `src/living.js`: plant models, and the shader that dries plants and ground or brings them back
- `src/waterworks.js`: channels, gates, pumps, turbine, ponds and the base
- `src/life.js`: the animals and how they behave
- `src/dome.js`: what lives in an ecodome, at a base or in the observatory
- `src/observatory.js`: the room on the ship with every ecodome
- `src/entries.js`: names and notes in the collection log and planet select
- `src/sfx.js`: how each sound is made, and how loud it is
- `src/sound.js`: volume, position, echo and starting on the first tap
- `src/soundscape.js`: wind, water, machines and animal calls in the meadow
- `src/portraits.js`: pictures for the log
- `src/camera.js`, `src/input.js`, `src/ui.js`: camera, controls and menu
- `src/eris.js`: loads ERIS from `../concepts/eris`, so the game and the viewer share one model

If a device can't keep up, the game lowers its drawing resolution by itself.
